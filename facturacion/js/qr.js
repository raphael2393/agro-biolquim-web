/* Código QR del documento.
   El QR contiene un enlace a ver.html con los datos principales del documento
   comprimidos dentro del propio enlace (después de "#"). Así, al escanearlo con
   cualquier lector o con la cámara del celular, se abre la factura aunque los
   datos estén guardados solo en este navegador. Lo que va después de "#" no se
   envía al servidor web. El QR NO es una autorización tributaria. */
import qrcode from '../vendor/qrcode.mjs';
import { construirModelo, numeroDoc, codigoInterno, tituloDoc } from './layout.js';
import { descripcionPlanta, TIPOS_ID } from './defaults.js';
import { NUBE } from './config.js';

const LIMITE_URL = 1400; // por encima, el QR impreso se vuelve demasiado denso para leerlo bien

const corto = (s, n) => {
  s = String(s ?? '').trim();
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
};
const ident = (tipo, num) => (num ? `${TIPOS_ID.find((t) => t.id === tipo)?.nombre || tipo || ''} ${num}`.trim() : '');

function emisor(doc) {
  const e = doc.emisor || {};
  if (doc.tipo === 'anticipo') return [e.receptor, e.identificacion];
  if (doc.pais === 'CO') return [e.razonSocial || e.marca, e.nit ? 'NIT ' + e.nit : ''];
  return [e.razonSocial || e.emisor, e.ruc ? 'RUC ' + e.ruc : ''];
}

/** Datos mínimos del documento (claves cortas para que el QR sea pequeño). */
export function datosQR(doc, maxItems = Infinity) {
  const t = doc.totales || { lineas: [] };
  const items = doc.items.map((it, i) => {
    const l = t.lineas[i] || {};
    const desc = doc.tipo === 'venta' ? [it.descripcion, it.presentacion].filter(Boolean).join(' — ') : descripcionPlanta(it);
    return [corto(desc, 70), l.cantidad ?? it.cantidad, l.precio ?? it.precio, l.descuento || 0, l.base ?? 0];
  });
  const p = {
    v: 1,
    t: doc.tipo,
    c: tituloDoc(doc),
    n: numeroDoc(doc),
    p: doc.pais,
    m: doc.moneda,
    f: doc.fecha,
    e: emisor(doc),
    k: [corto(doc.cliente?.nombre, 80), ident(doc.cliente?.tipoId, doc.cliente?.numId)],
    i: items.slice(0, maxItems),
    g: codigoInterno(doc),
  };
  if (items.length > maxItems) p.r = items.length - maxItems;
  if (doc.lote) p.l = doc.lote;
  if (doc.tipo === 'anticipo') p.a = [doc.anticipo.total, doc.anticipo.abono, doc.anticipo.saldo];
  else p.s = [t.bruto, t.descuentos, t.iva, t.total, t.desglosaIVA ? 1 : 0];
  if (doc.estado === 'anulado') p.x = 1;
  if (doc.demo) p.d = 1;
  return p;
}

/* ---------- Codificación base64url, comprimida cuando el navegador lo permite ---------- */
function aB64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function deB64(s) {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}
async function transformar(bytes, stream) {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
}

export async function codificar(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  if (typeof CompressionStream === 'function') {
    try {
      return 'z' + aB64(await transformar(bytes, new CompressionStream('deflate-raw')));
    } catch {}
  }
  return 'j' + aB64(bytes);
}

export async function decodificar(s) {
  const tipo = s[0];
  let bytes = deB64(s.slice(1));
  if (tipo === 'z') bytes = await transformar(bytes, new DecompressionStream('deflate-raw'));
  else if (tipo !== 'j') throw new Error('Código no reconocido');
  return JSON.parse(new TextDecoder().decode(bytes));
}

export function baseVisor() {
  if (NUBE.URL_VISOR) return NUBE.URL_VISOR;
  return new URL('ver.html', globalThis.location?.href || 'https://raphael2393.github.io/agro-biolquim-web/facturacion/').href.split('#')[0];
}

/** Enlace que abre el documento. Si es muy largo, resume las partidas. */
export async function urlQR(doc, base = baseVisor()) {
  let max = Infinity;
  for (;;) {
    const url = base + '#' + (await codificar(datosQR(doc, max)));
    if (url.length <= LIMITE_URL || max === 0) return url;
    max = max === Infinity ? Math.max(0, doc.items.length - 1) : max - 1;
  }
}

/** Matriz de módulos del QR (true = oscuro). */
export function matrizQR(texto) {
  const q = qrcode(0, texto.length > 900 ? 'L' : 'M');
  q.addData(texto, 'Byte');
  q.make();
  const n = q.getModuleCount();
  const filas = [];
  for (let r = 0; r < n; r++) {
    const fila = [];
    for (let c = 0; c < n; c++) fila.push(q.isDark(r, c));
    filas.push(fila);
  }
  return filas;
}

export function qrSVG(texto) {
  const m = matrizQR(texto);
  const n = m.length;
  const q = 4; // zona de silencio
  let d = '';
  m.forEach((fila, r) => fila.forEach((osc, c) => osc && (d += `M${c + q} ${r + q}h1v1h-1z`)));
  return `<svg class="qr" viewBox="0 0 ${n + q * 2} ${n + q * 2}" shape-rendering="crispEdges" role="img" aria-label="Código QR del documento" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}

/** Modelo de impresión con el QR listo (solo documentos guardados). */
export async function modeloCompleto(doc, opciones) {
  const M = construirModelo(doc, opciones);
  if (doc.numero != null) M.qr = await urlQR(doc);
  return M;
}
