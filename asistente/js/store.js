/* Almacenamiento local (en este navegador) y respaldos. La clave de la IA se guarda aparte y nunca va en los respaldos. */
const CLAVE = 'asistente-agrobiolquim-v1';
const CLAVE_IA = 'asistente-agrobiolquim-ia';

const vacio = () => ({ v: 1, agricultores: [], aplicaciones: [], seguimientos: [], productos: [], ajustes: { tecnico: 'Ing. Agr. Rafael Patiño', pais: 'Ecuador' } });

export const uid = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);

let datos = null;
export function cargar() {
  if (datos) return datos;
  try { datos = { ...vacio(), ...JSON.parse(localStorage.getItem(CLAVE) || 'null') }; } catch { datos = vacio(); }
  datos.productos ||= [];
  datos.ajustes = { ...vacio().ajustes, ...(datos.ajustes || {}) };
  return datos;
}
export function guardar() { localStorage.setItem(CLAVE, JSON.stringify(datos)); }

export const agricultor = (id) => cargar().agricultores.find((a) => a.id === id);
export const lote = (ag, loteId) => ag?.lotes.find((l) => l.id === loteId);

export function guardarAgricultor(a) {
  const d = cargar();
  const i = d.agricultores.findIndex((x) => x.id === a.id);
  if (i >= 0) d.agricultores[i] = { ...a, editado: new Date().toISOString() };
  else d.agricultores.push({ ...a, id: a.id || uid(), creado: new Date().toISOString() });
  guardar();
  return a.id || d.agricultores.at(-1).id;
}
export function borrarAgricultor(id) {
  const d = cargar();
  d.agricultores = d.agricultores.filter((a) => a.id !== id);
  d.aplicaciones = d.aplicaciones.filter((a) => a.agricultorId !== id);
  d.seguimientos = d.seguimientos.filter((a) => a.agricultorId !== id);
  guardar();
}

function upsert(lista, obj) {
  const d = cargar();
  const i = d[lista].findIndex((x) => x.id === obj.id);
  if (i >= 0) d[lista][i] = { ...d[lista][i], ...obj, editado: new Date().toISOString() };
  else d[lista].push({ ...obj, id: obj.id || uid(), creado: new Date().toISOString() });
  guardar();
}
export const guardarAplicacion = (a) => upsert('aplicaciones', a);
export const guardarSeguimiento = (s) => upsert('seguimientos', s);
export const guardarProducto = (p) => upsert('productos', p);
export const misProductos = () => cargar().productos || [];
export function borrar(lista, id) { const d = cargar(); d[lista] = d[lista].filter((x) => x.id !== id); guardar(); }

export function guardarAjustes(aj) { cargar().ajustes = { ...cargar().ajustes, ...aj }; guardar(); }

/* ---------- Respaldos ---------- */
export function respaldo() { return JSON.stringify({ app: 'asistente-agrobiolquim', fecha: new Date().toISOString(), ...cargar() }, null, 1); }
export function restaurar(texto, modo) {
  const r = JSON.parse(texto);
  if (r.app !== 'asistente-agrobiolquim' || !Array.isArray(r.agricultores)) throw new Error('El archivo no es un respaldo del Asistente Agrobiolquim.');
  const d = cargar();
  if (modo === 'reemplazar') {
    datos = { ...vacio(), agricultores: r.agricultores, aplicaciones: r.aplicaciones || [], seguimientos: r.seguimientos || [], productos: r.productos || [], ajustes: { ...vacio().ajustes, ...(r.ajustes || {}) } };
  } else {
    for (const lista of ['agricultores', 'aplicaciones', 'seguimientos', 'productos']) {
      d[lista] ||= [];
      const ids = new Set(d[lista].map((x) => x.id));
      (r[lista] || []).forEach((x) => { if (!ids.has(x.id)) d[lista].push(x); });
    }
  }
  guardar();
}

/* ---------- Clave de la IA (solo en este dispositivo) ---------- */
export const claveIA = () => localStorage.getItem(CLAVE_IA) || '';
export const guardarClaveIA = (k) => (k ? localStorage.setItem(CLAVE_IA, k.trim()) : localStorage.removeItem(CLAVE_IA));
