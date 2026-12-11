/* Fotos del seguimiento: se reducen (máx. 1280 px, JPEG) y se guardan en IndexedDB, que admite mucho más
   que el almacenamiento normal. Cada foto es un registro de la colección "fotos" que se sincroniza como los demás. */
import * as S from './store.js';

const DB = 'asistente-agrobiolquim-fotos', ST = 'fotos';
let dbP = null;
function db() {
  if (!globalThis.indexedDB) return Promise.reject(new Error('Este navegador no permite guardar fotos.'));
  return (dbP ||= new Promise((ok, mal) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(ST, { keyPath: 'id' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => { dbP = null; mal(r.error); };
  }));
}
async function tx(modo, fn) {
  const d = await db();
  return new Promise((ok, mal) => {
    const t = d.transaction(ST, modo), st = t.objectStore(ST);
    let res;
    const req = fn(st);
    if (req) req.onsuccess = () => { res = req.result; };
    t.oncomplete = () => ok(res);
    t.onerror = () => mal(t.error);
    t.onabort = () => mal(t.error || new Error('No se pudo guardar la foto (¿memoria llena?).'));
  });
}
export const obtener = (id) => tx('readonly', (st) => st.get(id));
const poner = (f) => tx('readwrite', (st) => st.put(f));
const quitar = (id) => tx('readwrite', (st) => st.delete(id));

/* Reduce una imagen del celular a JPEG; devuelve "data:image/jpeg;base64,…". */
export async function comprimir(archivo, max = 1280, calidad = 0.72) {
  if (!/^image\//.test(archivo.type || '')) throw new Error('El archivo no es una imagen.');
  let fuente, ancho, alto;
  if (globalThis.createImageBitmap) {
    try { fuente = await createImageBitmap(archivo, { imageOrientation: 'from-image' }); } catch { fuente = await createImageBitmap(archivo); }
    ancho = fuente.width; alto = fuente.height;
  } else {
    const url = URL.createObjectURL(archivo);
    fuente = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error('No se pudo leer la imagen.')); i.src = url; });
    ancho = fuente.naturalWidth; alto = fuente.naturalHeight; URL.revokeObjectURL(url);
  }
  const k = Math.min(1, max / Math.max(ancho, alto));
  const c = document.createElement('canvas');
  c.width = Math.round(ancho * k); c.height = Math.round(alto * k);
  c.getContext('2d').drawImage(fuente, 0, 0, c.width, c.height);
  fuente.close?.();
  return c.toDataURL('image/jpeg', calidad);
}

export async function guardar(dataUrl, seguimientoId) {
  const id = S.uid();
  await poner({ id, seguimientoId, data: dataUrl, creado: new Date().toISOString() });
  S.marcarPendiente('fotos', id);
  return id;
}
export async function borrar(id) { await quitar(id).catch(() => {}); S.marcarPendiente('fotos', id); }

/* Para la sincronización. */
export async function registroPendiente(clave) {
  const id = clave.split('|')[1];
  const f = await obtener(id).catch(() => null);
  return { coleccion: 'fotos', id, datos: f ? { seguimientoId: f.seguimientoId, data: f.data, creado: f.creado } : null, borrado: !f };
}
export async function aplicarRemoto(filas) {
  for (const f of filas) {
    if (f.borrado) await quitar(f.id).catch(() => {});
    else if (f.datos?.data) await poner({ id: f.id, seguimientoId: f.datos.seguimientoId, data: f.datos.data, creado: f.datos.creado });
  }
}
