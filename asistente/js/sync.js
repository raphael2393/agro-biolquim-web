/* Sincronización con Supabase (sin librerías: API REST de autenticación y de datos).
   - Sube los cambios pendientes de este dispositivo.
   - Baja los cambios hechos en otros dispositivos desde la última vez.
   Se ejecuta al abrir la app, al volver la conexión, poco después de cada cambio y cada minuto. */
import * as S from './store.js';
import * as F from './fotos.js';

const CLAVE_SESION = 'asistente-agrobiolquim-sesion';
const CLAVE_CURSOR = 'asistente-agrobiolquim-cursor';
const TABLA = 'asistente_registros';
const CLAVE_EQUIPO = 'asistente-agrobiolquim-equipo';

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
    const prev = this.sesion() || {};
    const s = { access_token: j.access_token, refresh_token: j.refresh_token, expira: Date.now() + (j.expires_in || 3600) * 1000, correo: j.user?.email || prev.correo || '', uid: j.user?.id || prev.uid || '' };
    this._guardarSesion(s);
    return s;
  }
  async entrar(correo, clave) { return this._tomar(await this._auth('token?grant_type=password', { email: correo, password: clave })); }
  async registrar(correo, clave) {
    const j = await this._auth('signup', { email: correo, password: clave });
    return this._tomar(j) || 'confirmar';
  }
  salir() { this._guardarSesion(null); localStorage.removeItem(CLAVE_CURSOR); localStorage.removeItem(CLAVE_EQUIPO); this._emitir({ fase: 'inactiva' }); }

  async _token() {
    let s = this.sesion();
    if (!s) throw new Error('sin-sesion');
    if (Date.now() > s.expira - 60000) {
      try { s = this._tomar(await this._auth('token?grant_type=refresh_token', { refresh_token: s.refresh_token })); }
      catch (e) { if (/refresh|token|inválid|invalid/i.test(e.message)) this._guardarSesion(null); throw e; }
    }
    return s.access_token;
  }
  async _rest(metodo, consulta, cuerpo, extra = {}, recurso = TABLA) {
    const t = await this._token();
    const r = await this.fetch(`${this.url}/rest/v1/${recurso}${consulta}`, {
      method: metodo,
      headers: { apikey: this.key, Authorization: `Bearer ${t}`, 'Content-Type': 'application/json', ...extra },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.message || `Error ${r.status} de la nube`); }
    return r.status === 204 ? null : r.json().catch(() => null);
  }

  /* ---------- Equipo de ingenieros ---------- */
  async _rpc(nombre, args = {}) { return this._rest('POST', '', args, {}, `rpc/${nombre}`); }
  equipo() { try { return JSON.parse(localStorage.getItem(CLAVE_EQUIPO) || 'null'); } catch { return null; } }
  _guardarEquipo(e) { e ? localStorage.setItem(CLAVE_EQUIPO, JSON.stringify(e)) : localStorage.removeItem(CLAVE_EQUIPO); }
  async refrescarEquipo() {
    const antes = this.equipo(), e = await this._rpc('asistente_mi_membresia');
    this._guardarEquipo(e);
    if (antes && !e) S.quitarAjenos(this.sesion()?.uid); // el administrador lo quitó del equipo
    return e;
  }
  /* Al entrar a un equipo se baja de nuevo todo, para recibir lo de los compañeros. */
  async crearEquipo(nombre, miNombre) { await this.sincronizar(); const e = await this._rpc('asistente_crear_equipo', { p_nombre: nombre, p_mi_nombre: miNombre }); this._guardarEquipo(e); localStorage.removeItem(CLAVE_CURSOR); await this.sincronizar(); return e; }
  async unirseEquipo(codigo, miNombre) { await this.sincronizar(); const e = await this._rpc('asistente_unirse_equipo', { p_codigo: codigo, p_mi_nombre: miNombre }); this._guardarEquipo(e); localStorage.removeItem(CLAVE_CURSOR); await this.sincronizar(); return e; }
  async salirEquipo() { await this.sincronizar(); await this._rpc('asistente_salir_equipo'); this._guardarEquipo(null); S.quitarAjenos(this.sesion()?.uid); localStorage.removeItem(CLAVE_CURSOR); }
  async quitarMiembro(uid) { await this._rpc('asistente_quitar_miembro', { p_user: uid }); }
  async actualizarNombre(miNombre) { if (this.equipo()) await this._rpc('asistente_actualizar_nombre', { p_mi_nombre: miNombre }); }
  async miembros() { return (await this._rest('GET', '?select=user_id,rol,nombre,correo,unido&order=unido.asc', null, {}, 'asistente_miembros')) || []; }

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
        const datosK = claves.filter((k) => !k.startsWith('fotos|')), fotosK = claves.filter((k) => k.startsWith('fotos|'));
        const lotes = [];
        for (let i = 0; i < datosK.length; i += 200) lotes.push(datosK.slice(i, i + 200));
        for (let i = 0; i < fotosK.length; i += 4) lotes.push(fotosK.slice(i, i + 4)); // las fotos pesan: de a 4
        for (const lote of lotes) {
          const regs = await Promise.all(lote.map((k) => (k.startsWith('fotos|') ? F.registroPendiente(k) : S.registroPendiente(k))));
          const filas = regs.map((r) => ({ id: r.id, coleccion: r.coleccion, datos: r.datos || {}, borrado: r.borrado }));
          await this._rest('POST', '?on_conflict=id', filas, { Prefer: 'resolution=merge-duplicates,return=minimal' });
          S.desmarcar(lote);
        }
        // 2. Bajar (con 10 s de margen por relojes y transacciones simultáneas; aplicar dos veces no hace daño)
        let cursor = localStorage.getItem(CLAVE_CURSOR) || '1970-01-01T00:00:00Z', cambio = false;
        for (;;) {
          const desde = new Date(new Date(cursor).getTime() - 10000).toISOString();
          const filas = await this._rest('GET', `?select=id,coleccion,datos,borrado,servidor_at&servidor_at=gt.${encodeURIComponent(desde)}&order=servidor_at.asc&limit=1000`);
          if (!filas?.length) break;
          cambio = S.aplicarRemoto(filas.filter((f) => f.coleccion !== 'fotos')) || cambio;
          const fotos = filas.filter((f) => f.coleccion === 'fotos' && !S.pendientes()[`fotos|${f.id}`]);
          if (fotos.length) { await F.aplicarRemoto(fotos); cambio = true; }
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
    const ciclo = async () => {
      if (await this.sincronizar()) alTraer?.();
      // La membresía puede cambiar desde otro equipo (por ejemplo, si el administrador lo quita)
      if (this.estado.fase === 'al-dia' && Date.now() - (this._eqT || 0) > 300000) { this._eqT = Date.now(); this.refrescarEquipo().then(() => this._emitir({})).catch(() => {}); }
    };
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
