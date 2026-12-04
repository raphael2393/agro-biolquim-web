/* Almacenamiento.
   - LocalStore: guarda en el navegador (localStorage). Espacios separados para
     datos reales ("real") y para la demostración ("demo").
   - CloudStore: Supabase (inicio de sesión, base de datos Postgres con RLS,
     consecutivos atómicos en el servidor). Se activa al llenar js/config.js. */
import { configuracionInicial, productosIniciales, datosDemo, CONSECUTIVO_INICIAL, APP } from './defaults.js';
import { uid, clonar } from './util.js';

const COLECCIONES = ['clientes', 'productos', 'documentos'];

function fusionar(base, extra) {
  if (Array.isArray(base) || typeof base !== 'object' || base === null) return extra === undefined ? base : extra;
  const out = { ...base };
  for (const k of Object.keys(extra || {})) {
    out[k] = typeof base[k] === 'object' && base[k] !== null && !Array.isArray(base[k]) ? fusionar(base[k], extra[k]) : extra[k];
  }
  return out;
}

export function serieDe(doc) {
  return doc.tipo === 'anticipo' ? 'anticipo' : 'venta';
}

function maxNumero(docs, serie) {
  return docs.filter((d) => serieDe(d) === serie && Number.isFinite(d.numero)).reduce((m, d) => Math.max(m, d.numero), CONSECUTIVO_INICIAL - 1);
}

/** Valida y normaliza un respaldo antes de restaurarlo. */
export function validarRespaldo(data) {
  if (!data || typeof data !== 'object') throw new Error('El archivo no es un respaldo válido.');
  if (data.app !== 'agrobiolquim-facturacion') throw new Error('El archivo no corresponde a un respaldo de Agrobiolquim.');
  for (const c of COLECCIONES) {
    if (data[c] !== undefined && !Array.isArray(data[c])) throw new Error(`La sección "${c}" del respaldo está dañada.`);
    for (const o of data[c] || []) if (!o || typeof o !== 'object' || !o.id) throw new Error(`Hay un registro sin identificador en "${c}".`);
  }
  const vistos = new Set();
  for (const d of data.documentos || []) {
    if (d.numero == null) continue;
    const k = serieDe(d) + ':' + d.numero;
    if (vistos.has(k)) throw new Error(`El respaldo tiene el número ${d.numero} repetido.`);
    vistos.add(k);
  }
  return data;
}

/* ======================================================================== */

export class LocalStore {
  constructor(espacio = 'real', storage = globalThis.localStorage) {
    this.espacio = espacio;
    this.tipo = 'local';
    this.s = storage;
    this.p = `agb.${espacio}.`;
  }
  _leer(k, def) {
    try {
      const v = this.s.getItem(this.p + k);
      return v ? JSON.parse(v) : def;
    } catch {
      return def;
    }
  }
  _escribir(k, v) {
    try {
      this.s.setItem(this.p + k, JSON.stringify(v));
    } catch (e) {
      throw new Error('No se pudo guardar: el almacenamiento del navegador está lleno o bloqueado. Exporte un respaldo.');
    }
  }
  async _bloqueo(fn) {
    if (globalThis.navigator?.locks?.request) return navigator.locks.request(this.p + 'lock', fn);
    return fn();
  }

  async init() {
    if (!this._leer('iniciado', false)) {
      this._escribir('config', configuracionInicial());
      this._escribir('productos', productosIniciales().map((p) => ({ ...p, id: uid(), creado: new Date().toISOString(), actualizado: new Date().toISOString() })));
      this._escribir('clientes', []);
      this._escribir('documentos', []);
      this._escribir('contadores', { venta: CONSECUTIVO_INICIAL, anticipo: CONSECUTIVO_INICIAL });
      if (this.espacio === 'demo') {
        const ahora = new Date().toISOString();
        this._escribir('clientes', datosDemo().clientes.map((c) => ({ ...c, id: uid(), creado: ahora, actualizado: ahora })));
      }
      this._escribir('iniciado', true);
    }
    try {
      await globalThis.navigator?.storage?.persist?.();
    } catch {}
  }

  async getConfig() {
    return fusionar(configuracionInicial(), this._leer('config', {}));
  }
  async saveConfig(c) {
    this._escribir('config', c);
    return c;
  }
  async list(col) {
    return this._leer(col, []);
  }
  async get(col, id) {
    return (await this.list(col)).find((x) => x.id === id) || null;
  }
  async save(col, obj) {
    return this._bloqueo(async () => {
      const lista = this._leer(col, []);
      const ahora = new Date().toISOString();
      const o = { ...obj, id: obj.id || uid(), actualizado: ahora, creado: obj.creado || ahora };
      const i = lista.findIndex((x) => x.id === o.id);
      if (i >= 0) lista[i] = o;
      else lista.push(o);
      this._escribir(col, lista);
      return o;
    });
  }
  async remove(col, id) {
    if (col === 'documentos') throw new Error('Los documentos no se eliminan: se anulan para conservar el consecutivo.');
    return this._bloqueo(async () => this._escribir(col, this._leer(col, []).filter((x) => x.id !== id)));
  }

  async peekNext(serie) {
    const c = this._leer('contadores', {});
    return Math.max(c[serie] ?? CONSECUTIVO_INICIAL, maxNumero(this._leer('documentos', []), serie) + 1);
  }

  /** Guarda un documento. Si es nuevo le asigna el siguiente consecutivo;
      si ya existe, conserva su número y serie originales. */
  async saveDocument(doc) {
    return this._bloqueo(async () => {
      const docs = this._leer('documentos', []);
      const ahora = new Date().toISOString();
      const previo = doc.id ? docs.find((x) => x.id === doc.id) : null;
      const d = { ...doc, id: doc.id || uid(), actualizado: ahora, creado: previo?.creado || ahora };
      if (previo) {
        d.numero = previo.numero;
        d.tipo = previo.tipo;
        docs[docs.indexOf(previo)] = d;
      } else {
        const serie = serieDe(d);
        const c = this._leer('contadores', {});
        const n = Math.max(c[serie] ?? CONSECUTIVO_INICIAL, maxNumero(docs, serie) + 1);
        d.numero = n;
        c[serie] = n + 1;
        docs.push(d);
        this._escribir('contadores', c);
      }
      this._escribir('documentos', docs);
      return d;
    });
  }

  async exportAll() {
    return {
      app: 'agrobiolquim-facturacion',
      version: APP.versionDatos,
      exportado: new Date().toISOString(),
      espacio: this.espacio,
      config: await this.getConfig(),
      contadores: this._leer('contadores', {}),
      clientes: await this.list('clientes'),
      productos: await this.list('productos'),
      documentos: await this.list('documentos'),
    };
  }

  /** reemplazar=true borra lo actual; false combina por identificador. */
  async importAll(data, { reemplazar = false } = {}) {
    validarRespaldo(data);
    return this._bloqueo(async () => {
      for (const col of COLECCIONES) {
        const actual = reemplazar ? [] : this._leer(col, []);
        const mapa = new Map(actual.map((x) => [x.id, x]));
        for (const o of data[col] || []) mapa.set(o.id, o);
        const lista = [...mapa.values()];
        if (col === 'documentos') {
          const vistos = new Map();
          for (const d of lista) {
            const k = serieDe(d) + ':' + d.numero;
            if (vistos.has(k) && vistos.get(k) !== d.id) throw new Error(`Al combinar, el número ${d.numero} quedaría repetido. Use "Reemplazar todo".`);
            vistos.set(k, d.id);
          }
        }
        this._escribir(col, lista);
      }
      if (data.config) this._escribir('config', fusionar(configuracionInicial(), data.config));
      const docs = this._leer('documentos', []);
      const c = reemplazar ? {} : this._leer('contadores', {});
      for (const serie of ['venta', 'anticipo']) {
        c[serie] = Math.max(c[serie] ?? CONSECUTIVO_INICIAL, data.contadores?.[serie] ?? CONSECUTIVO_INICIAL, maxNumero(docs, serie) + 1);
      }
      this._escribir('contadores', c);
      this._escribir('iniciado', true);
    });
  }

  /** Solo para la demostración: vuelve a empezar desde cero. */
  async reiniciar() {
    if (this.espacio !== 'demo') throw new Error('Solo se puede reiniciar la demostración.');
    for (const k of ['iniciado', 'config', 'clientes', 'productos', 'documentos', 'contadores']) this.s.removeItem(this.p + k);
    await this.init();
  }
}

/* ======================================================================== */

export class CloudStore {
  constructor(cfg) {
    this.cfg = cfg;
    this.tipo = 'nube';
    this.espacio = 'real';
  }
  async conectar() {
    if (this.sb) return this.sb;
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
    this.sb = createClient(this.cfg.SUPABASE_URL, this.cfg.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
    return this.sb;
  }
  _ok({ data, error }) {
    if (error) throw new Error(error.message || 'Error de conexión con la base de datos.');
    return data;
  }
  async sesion() {
    await this.conectar();
    return this._ok(await this.sb.auth.getSession()).session;
  }
  async entrar(correo, clave) {
    await this.conectar();
    return this._ok(await this.sb.auth.signInWithPassword({ email: correo, password: clave }));
  }
  async registrar(correo, clave) {
    await this.conectar();
    return this._ok(await this.sb.auth.signUp({ email: correo, password: clave }));
  }
  async recuperar(correo) {
    await this.conectar();
    return this._ok(await this.sb.auth.resetPasswordForEmail(correo, { redirectTo: location.href.split('#')[0] }));
  }
  async salir() {
    await this.conectar();
    await this.sb.auth.signOut();
  }

  async init() {
    await this.conectar();
    const fila = this._ok(await this.sb.from('configuracion').select('datos').maybeSingle());
    if (!fila) {
      await this.saveConfig(configuracionInicial());
      const ahora = new Date().toISOString();
      const prods = productosIniciales().map((p) => ({ id: uid(), datos: { ...p, creado: ahora, actualizado: ahora } }));
      this._ok(await this.sb.from('productos').insert(prods.map((p) => ({ id: p.id, datos: { ...p.datos, id: p.id } }))));
    }
  }
  async getConfig() {
    const fila = this._ok(await this.sb.from('configuracion').select('datos').maybeSingle());
    return fusionar(configuracionInicial(), fila?.datos || {});
  }
  async saveConfig(c) {
    this._ok(await this.sb.from('configuracion').upsert({ datos: c, actualizado: new Date().toISOString() }, { onConflict: 'user_id' }));
    return c;
  }
  async list(col) {
    const filas = this._ok(await this.sb.from(col).select('id, datos').order('creado', { ascending: true }));
    return filas.map((f) => ({ ...f.datos, id: f.id }));
  }
  async get(col, id) {
    const f = this._ok(await this.sb.from(col).select('id, datos').eq('id', id).maybeSingle());
    return f ? { ...f.datos, id: f.id } : null;
  }
  async save(col, obj) {
    const ahora = new Date().toISOString();
    const o = { ...obj, id: obj.id || uid(), actualizado: ahora, creado: obj.creado || ahora };
    this._ok(await this.sb.from(col).upsert({ id: o.id, datos: o, actualizado: ahora }));
    return o;
  }
  async remove(col, id) {
    if (col === 'documentos') throw new Error('Los documentos no se eliminan: se anulan para conservar el consecutivo.');
    this._ok(await this.sb.from(col).delete().eq('id', id));
  }
  async peekNext(serie) {
    const n = this._ok(await this.sb.rpc('ver_siguiente_consecutivo', { p_serie: serie }));
    return Number(n);
  }
  async saveDocument(doc) {
    const ahora = new Date().toISOString();
    if (doc.id && (await this.get('documentos', doc.id))) {
      // El servidor (trigger) impide cambiar serie y número.
      const d = { ...doc, actualizado: ahora };
      const f = this._ok(await this.sb.from('documentos').update({ datos: d, actualizado: ahora }).eq('id', doc.id).select('id, numero, datos').single());
      return { ...f.datos, id: f.id, numero: f.numero };
    }
    const id = doc.id || uid();
    const d = { ...doc, id, creado: ahora, actualizado: ahora };
    const numero = this._ok(await this.sb.rpc('crear_documento', { p_id: id, p_serie: serieDe(d), p_datos: d }));
    return { ...d, numero: Number(numero) };
  }
  async exportAll() {
    return {
      app: 'agrobiolquim-facturacion',
      version: APP.versionDatos,
      exportado: new Date().toISOString(),
      espacio: 'nube',
      config: await this.getConfig(),
      clientes: await this.list('clientes'),
      productos: await this.list('productos'),
      documentos: await this.list('documentos'),
    };
  }
  async importAll(data) {
    validarRespaldo(data);
    if (data.config) await this.saveConfig(fusionar(configuracionInicial(), data.config));
    for (const col of ['clientes', 'productos']) {
      const filas = (data[col] || []).map((o) => ({ id: o.id, datos: o }));
      if (filas.length) this._ok(await this.sb.from(col).upsert(filas));
    }
    const docs = data.documentos || [];
    if (docs.length) this._ok(await this.sb.rpc('restaurar_documentos', { p_docs: docs.map((d) => ({ id: d.id, serie: serieDe(d), numero: d.numero, datos: d })) }));
  }
}

export function crearStore(cfg, modo) {
  if (modo === 'demo') return new LocalStore('demo');
  if (cfg?.SUPABASE_URL && cfg?.SUPABASE_ANON_KEY) return new CloudStore(cfg);
  return new LocalStore('real');
}

export { clonar };
