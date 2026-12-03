/* Utilidades generales: formato, fechas, texto. Sin dependencias del navegador
   salvo donde se indica, para poder probarlas con Node. */

export const DECIMALES = { COP: 0, USD: 2 };

export function num(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (v === null || v === undefined) return 0;
  const s = String(v).trim().replace(/\s/g, '');
  if (!s) return 0;
  const n = Number(s.replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}

/** Redondea según la moneda (COP sin decimales, USD con 2). */
export function redondear(v, moneda = 'COP') {
  const d = DECIMALES[moneda] ?? 2;
  const f = 10 ** d;
  return Math.round((num(v) + Number.EPSILON) * f) / f;
}

function agrupar(entero, sep) {
  return entero.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
}

/** COP: "$ 1.234.567 COP" · USD: "US$ 1,234.56" */
export function dinero(v, moneda = 'COP') {
  const n = redondear(v, moneda);
  const neg = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  if (moneda === 'USD') {
    const [e, d] = abs.toFixed(2).split('.');
    return `${neg}US$ ${agrupar(e, ',')}.${d}`;
  }
  return `${neg}$ ${agrupar(abs.toFixed(0), '.')} COP`;
}

export function numero(v, dec = 0) {
  const n = num(v);
  const [e, d] = Math.abs(n).toFixed(dec).split('.');
  return (n < 0 ? '-' : '') + agrupar(e, '.') + (d ? ',' + d : '');
}

/* ---------- Fechas (siempre texto AAAA-MM-DD, calculadas en UTC) ---------- */

export function hoyISO(d = new Date()) {
  const p = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function esFecha(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return false;
  const [y, m, d] = iso.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

export function sumarDias(iso, dias) {
  if (!esFecha(iso)) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + Math.trunc(num(dias))));
  return t.toISOString().slice(0, 10);
}

export function diferenciaDias(desde, hasta) {
  if (!esFecha(desde) || !esFecha(hasta)) return null;
  const a = Date.UTC(...desde.split('-').map((x, i) => (i === 1 ? x - 1 : +x)));
  const b = Date.UTC(...hasta.split('-').map((x, i) => (i === 1 ? x - 1 : +x)));
  return Math.round((b - a) / 86400000);
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export function fecha(iso) {
  if (!esFecha(iso)) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function fechaLarga(iso) {
  if (!esFecha(iso)) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} de ${MESES[m - 1]} de ${y}`;
}

/* ---------- Texto ---------- */

export function normalizar(s) {
  return String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

export function soloDigitos(s) {
  return String(s ?? '').replace(/[^0-9a-z]/gi, '').toUpperCase();
}

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function uid() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

export function clonar(o) {
  return o === undefined ? undefined : JSON.parse(JSON.stringify(o));
}
