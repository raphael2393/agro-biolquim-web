/* Cálculos agronómicos puros: superficie, agua, dosis, cantidades, costos, carencia y reingreso. */
import { sumarDias, difDias } from './calc.js';

/* ---------- Unidades ---------- */
export const UNIDADES = { cc: 'cc', ml: 'ml', L: 'L', g: 'g', kg: 'kg' };
/* Base de la dosis: por hectárea o por un volumen de agua. */
export const BASES = { ha: 'por hectárea', 'L1': 'por litro de agua', '20L': 'por bomba de 20 L', '100L': 'por 100 L de agua', '200L': 'por caneca de 200 L' };
const LITROS_BASE = { L1: 1, '20L': 20, '100L': 100, '200L': 200 };
/* A unidad comercial: líquidos a litros, sólidos a kilos. */
const A_BASE = { cc: [0.001, 'L'], ml: [0.001, 'L'], L: [1, 'L'], g: [0.001, 'kg'], kg: [1, 'kg'] };
export const enBase = (valor, unidad) => { const c = A_BASE[unidad]; return c ? { cantidad: valor * c[0], unidad: c[1] } : null; };

const num = (x) => { const n = Number(String(x ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
const redondear = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

/* Cantidad fácil de medir en el campo: menos de 1 L o 1 kg se expresa en cc o g. */
export function medible(cantidad, unidad) {
  if (unidad === 'L' && cantidad < 1) return { cantidad: cantidad * 1000, unidad: 'cc' };
  if (unidad === 'kg' && cantidad < 1) return { cantidad: cantidad * 1000, unidad: 'g' };
  return { cantidad, unidad };
}

/* Superficie del lote en hectáreas (solo cuando la conversión es exacta). */
export function hectareas(lote) {
  const e = num(lote?.extension);
  if (!e || e <= 0) return null;
  if ((lote.unidad || 'ha') === 'ha') return e;
  if (lote.unidad === 'm²') return e / 10000;
  return null; // cuadras y fanegadas varían por región: el ingeniero escribe el área en hectáreas
}

/* Texto de una dosis: "100 cc por caneca de 200 L". */
export function textoDosis(d) {
  if (!d || !num(d.valor)) return '';
  return `${fmt(num(d.valor))} ${d.unidad} ${BASES[d.base] || ''}`.trim();
}
export const fmt = (n, d = 2) => (n == null ? '' : redondear(n, d).toLocaleString('es', { maximumFractionDigits: d }));

/* Precio por unidad comercial (L o kg) a partir del envase: 250 cc a $12 → $48 por L. */
export function precioPorUnidad(p) {
  const c = num(p?.envaseCantidad), pr = num(p?.precioEnvase);
  if (!c || !pr || c <= 0 || pr < 0) return null;
  const b = enBase(c, p.envaseUnidad);
  return b ? { precio: pr / b.cantidad, unidad: b.unidad } : null;
}

/* Cálculo de una aplicación:
   area (ha), aguaHa (L/ha), bomba (L de la bomba o tanque), aguaTotal (L, si no hay área).
   productos: [{ nombre, dosis: {valor, unidad, base}, precio: {precio, unidad} }] */
export function calcularMezcla({ area, aguaHa, bomba, aguaTotal, productos }) {
  const ha = num(area), lha = num(aguaHa), cap = num(bomba);
  const agua = ha && lha ? ha * lha : num(aguaTotal);
  const out = { agua: agua || null, tanques: agua && cap ? Math.ceil(agua / cap - 1e-9) : null, aguaPorTanque: cap || null, productos: [], costoTotal: 0, costoCompleto: true, faltan: [] };
  for (const p of productos || []) {
    const d = p.dosis || {}, v = num(d.valor);
    const r = { nombre: p.nombre, total: null, unidad: null, porTanque: null, costo: null };
    if (v && v > 0 && A_BASE[d.unidad]) {
      let cantidad = null; // en la unidad de la dosis
      if (d.base === 'ha') cantidad = ha ? v * ha : null;
      else if (LITROS_BASE[d.base]) cantidad = agua ? (v * agua) / LITROS_BASE[d.base] : null;
      if (cantidad != null) {
        const b = enBase(cantidad, d.unidad);
        r.total = b.cantidad; r.unidad = b.unidad;
        // Por tanque: misma unidad que la dosis (más fácil de medir en el campo)
        if (cap && agua) r.porTanque = medible((cantidad * Math.min(cap, agua)) / agua, d.unidad);
        if (p.precio?.precio != null && p.precio.unidad === b.unidad) r.costo = b.cantidad * p.precio.precio;
      } else out.faltan.push(d.base === 'ha' ? `${p.nombre}: falta el área en hectáreas` : `${p.nombre}: falta el agua total`);
    }
    if (r.costo == null) out.costoCompleto = false; else out.costoTotal += r.costo;
    out.productos.push(r);
  }
  out.costoHa = ha && out.costoTotal ? out.costoTotal / ha : null;
  return out;
}

/* ---------- Carencia (días antes de cosechar) y reingreso (horas antes de entrar al lote) ---------- */
export function seguridad(apl) {
  const car = Math.max(0, ...(apl.productos || []).map((p) => num(p.carencia) || 0));
  const rei = Math.max(0, ...(apl.productos || []).map((p) => num(p.reingreso) || 0));
  return {
    carencia: car, reingreso: rei,
    cosechaDesde: car ? sumarDias(apl.fecha, car) : null,
    reingresoDesde: rei ? sumarDias(apl.fecha, Math.ceil(rei / 24)) : null,
    productoCarencia: car ? (apl.productos || []).find((p) => (num(p.carencia) || 0) === car)?.nombre : null,
  };
}

/* Por lote: la fecha más lejana de cosecha segura entre todas sus aplicaciones. */
export function cosechaSeguraLote(aplicaciones, loteId, hoy) {
  let peor = null;
  for (const a of aplicaciones) {
    if (a.loteId !== loteId) continue;
    const s = seguridad(a);
    if (s.cosechaDesde && (!peor || s.cosechaDesde > peor.fecha)) peor = { fecha: s.cosechaDesde, producto: s.productoCarencia, aplicacion: a };
  }
  if (!peor) return null;
  const faltan = difDias(hoy, peor.fecha);
  return { ...peor, faltan, bloqueado: faltan > 0 };
}

/* Lee una dosis escrita a mano: "100 cc / 200 L", "1,5 L/ha", "2 kg por ha", "50 g / bomba 20 L", "5 cc por litro". */
export function leerDosisTexto(t) {
  const s = String(t || '').toLowerCase().replace(/,/g, '.').replace(/\s+/g, ' ').trim();
  const m = /(\d+(?:\.\d+)?)\s*(cc|ml|cm3|l|lt|lts|litros?|g|gr|gramos?|kg|kilos?)\b(.*)$/.exec(s);
  if (!m) return null;
  const U = { cc: 'cc', cm3: 'cc', ml: 'ml', l: 'L', lt: 'L', lts: 'L', litro: 'L', litros: 'L', g: 'g', gr: 'g', gramo: 'g', gramos: 'g', kg: 'kg', kilo: 'kg', kilos: 'kg' };
  const resto = m[3];
  let base = null;
  if (/\bha\b|hect/.test(resto)) base = 'ha';
  else {
    const l = /(\d+(?:\.\d+)?)\s*(?:l|lt|lts|litros?)\b/.exec(resto);
    const n = l ? Number(l[1]) : /bomba/.test(resto) ? 20 : /caneca|tanque/.test(resto) ? 200 : /litro|\bl\b/.test(resto) ? 1 : null;
    base = { 1: 'L1', 20: '20L', 100: '100L', 200: '200L' }[n] || null;
  }
  return base ? { valor: Number(m[1]), unidad: U[m[2]], base } : null;
}

/* ---------- Ruta de visitas ---------- */
export function distanciaKm(a, b) {
  const R = 6371, rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
/* Vecino más cercano desde el punto de salida (o desde el primero). puntos: [{gps, ...}] */
export function ordenarRuta(puntos, salida) {
  const resto = puntos.filter((p) => p.gps);
  const orden = [];
  let actual = salida || resto[0]?.gps, total = 0;
  if (!salida && resto.length) { orden.push({ ...resto[0], km: 0 }); resto.splice(0, 1); }
  while (resto.length) {
    let mejor = 0, dmin = Infinity;
    resto.forEach((p, i) => { const d = distanciaKm(actual, p.gps); if (d < dmin) { dmin = d; mejor = i; } });
    const p = resto.splice(mejor, 1)[0];
    total += dmin; orden.push({ ...p, km: dmin }); actual = p.gps;
  }
  return { orden, total };
}
/* Enlace de Google Maps con la ruta (máximo 9 paradas intermedias). */
export function linkRuta(orden, salida) {
  if (!orden.length) return '';
  const c = (g) => `${g.lat},${g.lng}`;
  const pts = orden.slice(0, 10).map((p) => p.gps);
  const destino = pts[pts.length - 1], medio = pts.slice(0, -1).slice(0, 9);
  return `https://www.google.com/maps/dir/?api=1${salida ? `&origin=${c(salida)}` : ''}&destination=${c(destino)}${medio.length ? `&waypoints=${encodeURIComponent(medio.map(c).join('|'))}` : ''}&travelmode=driving`;
}
