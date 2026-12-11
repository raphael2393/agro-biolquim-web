/* Sincronización con Supabase (sin librerías: API REST de autenticación y de datos).
   - Sube los cambios pendientes de este dispositivo.
   - Baja los cambios hechos en otros dispositivos desde la última vez.
   Se ejecuta al abrir la app, al volver la conexión, poco después de cada cambio y cada minuto. */
import * as S from './store.js';

const CLAVE_SESION = 'asistente-agrobiolquim-sesion';
const CLAVE_CURSOR = 'asistente-agrobiolquim-cursor';
const TABLA = 'asistente_registros';

export class Nube {
  constructor(cfg, f = globalThis.fetch.bind(globalThis)) {
    this.url = (cfg.SUPABASE_URL || '').replace(/\/+$/, '');
    this.key = cfg.SUPABASE_ANON_KEY || '';
    this.fetch = f;
    this.estado = { fase: 'inactiva', error: '', ultima: null };
    this.oyentes = new Set();
    this.corriendo = null;
  }
  get activa() { return !!(this.url && this.key); }
  sesion() { try { return JSON.parse(localStorage.getItem(CLAVE_SESION) || 'null'); } catch { return null; } }
  _guardarSesion(s) { s ? localStorage.setItem(CLAVE_SESION, JSON.stringify(s)) : localStorage.removeItem(CLAVE_SESION); }
  _emitir(cambio) { Object.assign(this.estado, cambio); this.oyentes.forEach((fn) => fn(this.estado)); }
  alCambiar(fn) { this.oyentes.add(fn); }

  async _auth(ruta, cuerpo) {
    const r = await this.fetch(`${this.url}/auth/v1/${ruta}`, { method: 'POST', headers: { apikey: this.key, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(traducir(j.error_description || j.msg || j.message || j.error || `Error ${r.status}`));
    return j;
  }
  _tomar(j) {
    if (!j.access_token) return null;
    const s = { access_token: j.access_token, refresh_token: j.refresh_token, expira: Date.now() + (j.expires_in || 3600) * 1000, correo: j.user?.email || '' };
    this._guardarSesion(s);
    return s;
  }
  async entrar(correo, clave) { return this._tomar(await this._auth('token?grant_type=password', { email: correo, password: clave })); }
  async registrar(correo, clave) {
    const j = await this._auth('signup', { email: correo, password: clave });
    return this._tomar(j) || 'confirmar';
  }
  salir() { this._guardarSesion(null); localStorage.removeItem(CLAVE_CURSOR); this._emitir({ fase: 'inactiva' }); }

  async _token() {
    let s = this.sesion();
    if (!s) throw new Error('sin-sesion');
    if (Date.now() > s.expira - 60000) {
      try { s = this._tomar(await this._auth('token?grant_type=refresh_token', { refresh_token: s.refresh_token })); }
      catch (e) { if (/refresh|token|inválid|invalid/i.test(e.message)) this._guardarSesion(null); throw e; }
    }
    return s.access_token;
  }
  async _rest(metodo, consulta, cuerpo, extra = {}) {
    const t = await this._token();
    const r = await this.fetch(`${this.url}/rest/v1/${TABLA}${consulta}`, {
      method: metodo,
      headers: { apikey: this.key, Authorization: `Bearer ${t}`, 'Content-Type': 'application/json', ...extra },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.message || `Error ${r.status} de la nube`); }
    return r.status === 204 ? null : r.json().catch(() => null);
  }

  /* Un ciclo completo: subir pendientes y bajar novedades. */
  sincronizar() {
    if (!this.activa || !this.sesion()) return Promise.resolve(false);
    if (this.corriendo) return this.corriendo;
    if (globalThis.navigator && navigator.onLine === false) { this._emitir({ fase: 'sin-internet' }); return Promise.resolve(false); }
    this._emitir({ fase: 'sincronizando', error: '' });
    this.corriendo = (async () => {
      try {
        // 1. Subir
        const claves = Object.keys(S.pendientes());
        for (let i = 0; i < claves.length; i += 200) {
          const lote = claves.slice(i, i + 200);
          const filas = lote.map(S.registroPendiente).map((r) => ({ id: r.id, coleccion: r.coleccion, datos: r.datos || {}, borrado: r.borrado }));
          await this._rest('POST', '?on_conflict=id', filas, { Prefer: 'resolution=merge-duplicates,return=minimal' });
          S.desmarcar(lote);
        }
        // 2. Bajar (con 10 s de margen por relojes y transacciones simultáneas; aplicar dos veces no hace daño)
        let cursor = localStorage.getItem(CLAVE_CURSOR) || '1970-01-01T00:00:00Z', cambio = false;
        for (;;) {
          const desde = new Date(new Date(cursor).getTime() - 10000).toISOString();
          const filas = await this._rest('GET', `?select=id,coleccion,datos,borrado,servidor_at&servidor_at=gt.${encodeURIComponent(desde)}&order=servidor_at.asc&limit=1000`);
          if (!filas?.length) break;
          cambio = S.aplicarRemoto(filas) || cambio;
          const ult = filas.at(-1).servidor_at;
          if (ult === cursor || filas.length < 1000) { cursor = ult; break; }
          cursor = ult;
        }
        localStorage.setItem(CLAVE_CURSOR, cursor);
        this._emitir({ fase: 'al-dia', ultima: new Date().toISOString(), cambio });
        return cambio;
      } catch (e) {
        const sinRed = e instanceof TypeError || (globalThis.navigator && navigator.onLine === false);
        this._emitir({ fase: e.message === 'sin-sesion' ? 'inactiva' : sinRed ? 'sin-internet' : 'error', error: sinRed ? '' : e.message });
        return false;
      } finally { this.corriendo = null; }
    })();
    return this.corriendo;
  }

  /* Arranca la sincronización automática. alTraer() se llama cuando llegan datos de otro dispositivo. */
  iniciar(alTraer) {
    if (!this.activa) return;
    const ciclo = async () => { if (await this.sincronizar()) alTraer?.(); };
    let t;
    S.alCambiar(() => { clearTimeout(t); t = setTimeout(ciclo, 1500); });
    addEventListener('online', ciclo);
    addEventListener('offline', () => this._emitir({ fase: 'sin-internet' }));
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') ciclo(); });
    setInterval(ciclo, 60000);
    ciclo();
  }
}

function traducir(m) {
  if (/invalid login|invalid_grant|invalid credentials/i.test(m)) return 'Correo o contraseña incorrectos.';
  if (/email not confirmed/i.test(m)) return 'Falta confirmar el correo: revise su bandeja de entrada.';
  if (/already registered|already exists/i.test(m)) return 'Ese correo ya tiene cuenta: use «Entrar».';
  if (/password/i.test(m) && /6|short|least/i.test(m)) return 'La contraseña debe tener al menos 6 caracteres.';
  if (/signups not allowed/i.test(m)) return 'El registro de cuentas nuevas está desactivado. Pida al administrador que le cree la cuenta.';
  return m;
}
