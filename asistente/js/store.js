/* Almacenamiento: todo se guarda primero en este dispositivo (funciona sin internet).
   Cada cambio queda en una lista de pendientes que sync.js sube a la nube cuando hay conexión.
   La clave de la IA se guarda aparte y nunca va en los respaldos ni en la nube. */
import { PORTAFOLIO } from './portafolio.js';

const CLAVE = 'asistente-agrobiolquim-v1';
const CLAVE_IA = 'asistente-agrobiolquim-ia';
const CLAVE_PEND = 'asistente-agrobiolquim-pendientes';
export const COLECCIONES = ['agricultores', 'aplicaciones', 'seguimientos', 'productos'];

const vacio = () => ({ v: 1, agricultores: [], aplicaciones: [], seguimientos: [], productos: [], ajustes: { pais: 'Ecuador', modeloIA: 'gemini-2.5-flash' } });

export const uid = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => ((Math.random() * 16) | 0).toString(16)));
const ahora = () => new Date().toISOString();

let datos = null;
let pend = null;
const oyentes = new Set();
export const alCambiar = (fn) => oyentes.add(fn);
const avisar = () => oyentes.forEach((fn) => { try { fn(); } catch { /* nada */ } });

export function cargar() {
  if (datos) return datos;
  try { datos = { ...vacio(), ...JSON.parse(localStorage.getItem(CLAVE) || 'null') }; } catch { datos = vacio(); }
  COLECCIONES.forEach((c) => { datos[c] ||= []; });
  datos.ajustes = { ...vacio().ajustes, ...(datos.ajustes || {}) };
  return datos;
}
export function guardar() { localStorage.setItem(CLAVE, JSON.stringify(datos)); }

/* ---------- Pendientes de subir a la nube: { 'coleccion|id': true } ---------- */
export function pendientes() {
  if (!pend) { try { pend = JSON.parse(localStorage.getItem(CLAVE_PEND) || '{}'); } catch { pend = {}; } }
  return pend;
}
export const marcarPendiente = (col, id) => marcar(col, id);
function marcar(col, id) { pendientes()[`${col}|${id}`] = true; localStorage.setItem(CLAVE_PEND, JSON.stringify(pend)); avisar(); }
export function desmarcar(claves) { claves.forEach((k) => delete pendientes()[k]); localStorage.setItem(CLAVE_PEND, JSON.stringify(pend)); avisar(); }
export const numPendientes = () => Object.keys(pendientes()).length;
/* Para subir: el registro actual o, si se borró, una marca de borrado. */
export function registroPendiente(clave) {
  const [col, id] = clave.split('|');
  const r = cargar()[col]?.find((x) => x.id === id);
  return { coleccion: col, id, datos: r || null, borrado: !r };
}
/* Aplicar lo que llega de la nube (no pisa lo que aún está pendiente de subir en este dispositivo). */
export function aplicarRemoto(filas) {
  const d = cargar(), p = pendientes();
  let cambio = false;
  for (const f of filas) {
    if (!COLECCIONES.includes(f.coleccion) || p[`${f.coleccion}|${f.id}`]) continue;
    const i = d[f.coleccion].findIndex((x) => x.id === f.id);
    if (f.borrado) { if (i >= 0) { d[f.coleccion].splice(i, 1); cambio = true; } continue; }
    const r = { ...f.datos, id: f.id };
    if (i >= 0) { if (JSON.stringify(d[f.coleccion][i]) !== JSON.stringify(r)) { d[f.coleccion][i] = r; cambio = true; } } else { d[f.coleccion].push(r); cambio = true; }
  }
  if (cambio) guardar();
  return cambio;
}

export const agricultor = (id) => cargar().agricultores.find((a) => a.id === id);
export const lote = (ag, loteId) => ag?.lotes.find((l) => l.id === loteId);

function upsert(lista, obj) {
  const d = cargar();
  const i = obj.id ? d[lista].findIndex((x) => x.id === obj.id) : -1;
  let id;
  if (i >= 0) { d[lista][i] = { ...d[lista][i], ...obj, editado: ahora() }; id = obj.id; }
  else { id = obj.id || uid(); d[lista].push({ ...obj, id, creado: ahora(), por: ingenieroTexto(), porId: usuarioId() }); }
  guardar(); marcar(lista, id);
  return id;
}
export const guardarAgricultor = (a) => upsert('agricultores', a);
export const guardarAplicacion = (a) => upsert('aplicaciones', a);
export const guardarSeguimiento = (s) => upsert('seguimientos', s);
export const guardarProducto = (p) => upsert('productos', p);
/* Mis productos = los guardados por el ingeniero + el portafolio Agrobiolquim (incluido en la app, no se sincroniza).
   Si el ingeniero edita un producto del portafolio (precio, carencia…), se guarda una copia propia con «catalogo»
   que reemplaza a la del portafolio. */
export const productosGuardados = () => cargar().productos || [];
export const verPortafolio = () => cargar().ajustes.portafolio !== false;
export function misProductos() {
  const propios = productosGuardados();
  if (!verPortafolio()) return propios;
  const cubiertos = new Set(propios.map((p) => p.catalogo).filter(Boolean));
  return [...propios, ...PORTAFOLIO.filter((p) => !cubiertos.has(p.catalogo))];
}
export const esDelPortafolio = (p) => !!p?.id?.startsWith('agb-');
export function producto(id) {
  if (!id) return null;
  const g = productosGuardados();
  const x = g.find((p) => p.id === id);
  if (x) return x;
  if (!id.startsWith('agb-')) return null;
  const cat = id.slice(4);
  return g.find((p) => p.catalogo === cat) || PORTAFOLIO.find((p) => p.id === id) || null;
}

export function borrar(lista, id) {
  const d = cargar(); d[lista] = d[lista].filter((x) => x.id !== id); guardar(); marcar(lista, id);
}
export function borrarAgricultor(id) {
  const d = cargar();
  for (const col of ['aplicaciones', 'seguimientos']) d[col].filter((a) => a.agricultorId === id).forEach((a) => borrar(col, a.id));
  borrar('agricultores', id);
}

/* Cuenta de la nube de este dispositivo (para saber quién registró cada dato en un equipo). */
export function usuarioId() { try { return JSON.parse(localStorage.getItem('asistente-agrobiolquim-sesion') || 'null')?.uid || ''; } catch { return ''; } }

/* Al iniciar sesión: lo que se registró antes en este dispositivo queda a nombre de esta cuenta. */
export function adoptarSinDueno(uid) {
  if (!uid) return;
  const d = cargar();
  COLECCIONES.forEach((c) => d[c].forEach((x) => { if (!x.porId) { x.porId = uid; x.por ||= ingenieroTexto(); marcar(c, x.id); } }));
  guardar();
}
/* Al salir de un equipo: quita de este dispositivo lo que registraron los compañeros (sigue en la nube, en el equipo). */
export function quitarAjenos(uid) {
  if (!uid) return 0;
  const d = cargar(), p = pendientes();
  let n = 0;
  for (const c of COLECCIONES) {
    d[c] = d[c].filter((x) => {
      const ajeno = x.porId && x.porId !== uid;
      if (ajeno) { n++; delete p[`${c}|${x.id}`]; }
      return !ajeno;
    });
  }
  guardar(); localStorage.setItem(CLAVE_PEND, JSON.stringify(p)); avisar();
  return n;
}

/* ---------- Ajustes y el ingeniero que usa la app (propios de este dispositivo) ---------- */
export function guardarAjustes(aj) { cargar().ajustes = { ...cargar().ajustes, ...aj }; guardar(); }
export const ingeniero = () => cargar().ajustes.ingeniero || null;
export function ingenieroTexto() {
  const i = ingeniero();
  return i ? `${i.abrev ? i.abrev + ' ' : ''}${i.nombre}` : '';
}

/* ---------- Respaldos ---------- */
export function respaldo() { return JSON.stringify({ app: 'asistente-agrobiolquim', fecha: ahora(), ...cargar() }, null, 1); }
export function restaurar(texto, modo) {
  const r = JSON.parse(texto);
  if (r.app !== 'asistente-agrobiolquim' || !Array.isArray(r.agricultores)) throw new Error('El archivo no es un respaldo de AgroControl.');
  const d = cargar();
  if (modo === 'reemplazar') {
    COLECCIONES.forEach((c) => d[c].forEach((x) => marcar(c, x.id)));
    COLECCIONES.forEach((c) => { d[c] = r[c] || []; });
    COLECCIONES.forEach((c) => d[c].forEach((x) => marcar(c, x.id)));
  } else {
    for (const c of COLECCIONES) {
      const ids = new Set(d[c].map((x) => x.id));
      (r[c] || []).forEach((x) => { if (!ids.has(x.id)) { d[c].push(x); marcar(c, x.id); } });
    }
  }
  guardar();
}

/* ---------- Clave de la IA (solo en este dispositivo) ---------- */
export const claveIA = () => localStorage.getItem(CLAVE_IA) || '';
export const guardarClaveIA = (k) => (k ? localStorage.setItem(CLAVE_IA, k.trim()) : localStorage.removeItem(CLAVE_IA));
