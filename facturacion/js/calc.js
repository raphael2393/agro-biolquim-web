/* Cálculos puros (sin DOM): líneas, totales, impuestos, anticipos y plazos.
   Se prueban en tests/calc.test.mjs. */
import { num, redondear, sumarDias, esFecha } from './util.js';

/**
 * Calcula una línea.
 * item: { cantidad, precio, descTipo: 'pct'|'valor', descuento, impuesto: {tipo, tarifa} }
 * opciones.desglosaIVA = false para notas de venta (Ecuador) y recibos de anticipo.
 */
export function calcularLinea(item, moneda, { desglosaIVA = true } = {}) {
  const cantidad = Math.max(0, num(item.cantidad));
  const precio = Math.max(0, num(item.precio));
  const bruto = redondear(cantidad * precio, moneda);
  let descuento;
  if (item.descTipo === 'valor') descuento = redondear(num(item.descuento), moneda);
  else descuento = redondear((bruto * Math.min(100, Math.max(0, num(item.descuento)))) / 100, moneda);
  descuento = Math.min(Math.max(0, descuento), bruto);
  const base = redondear(bruto - descuento, moneda);
  const imp = item.impuesto || { tipo: 'pendiente', tarifa: 0 };
  const tipo = desglosaIVA ? imp.tipo || 'pendiente' : 'sinDesglose';
  const tarifa = tipo === 'gravado' ? Math.max(0, num(imp.tarifa)) : 0;
  const iva = tipo === 'gravado' ? redondear((base * tarifa) / 100, moneda) : 0;
  return { cantidad, precio, bruto, descuento, base, tipo, tarifa, iva, total: redondear(base + iva, moneda) };
}

/** Totales del documento, con las bases separadas por tratamiento tributario. */
export function calcularTotales(items, moneda, opciones = {}) {
  const lineas = (items || []).map((it) => calcularLinea(it, moneda, opciones));
  const t = {
    moneda,
    desglosaIVA: opciones.desglosaIVA !== false,
    lineas,
    bruto: 0,
    descuentos: 0,
    subtotal: 0,
    bases: {}, // { 'gravado-19': n, tarifa0: n, exento: n, excluido: n, noObjeto: n, pendiente: n, sinDesglose: n }
    ivas: {}, // { '19': n }
    iva: 0,
    total: 0,
    cantidad: 0,
    pendientes: 0,
  };
  for (const l of lineas) {
    t.bruto += l.bruto;
    t.descuentos += l.descuento;
    t.subtotal += l.base;
    t.iva += l.iva;
    t.cantidad += l.cantidad;
    const clave = l.tipo === 'gravado' ? `gravado-${l.tarifa}` : l.tipo;
    t.bases[clave] = redondear((t.bases[clave] || 0) + l.base, moneda);
    if (l.tipo === 'gravado') t.ivas[l.tarifa] = redondear((t.ivas[l.tarifa] || 0) + l.iva, moneda);
    if (l.tipo === 'pendiente' && l.base > 0) t.pendientes++;
  }
  for (const k of ['bruto', 'descuentos', 'subtotal', 'iva']) t[k] = redondear(t[k], moneda);
  t.total = redondear(t.subtotal + t.iva, moneda);
  return t;
}

/**
 * Anticipo: modo 'valor' (valor fijo) o 'pct' (porcentaje del total).
 * Abono porcentual = total × porcentaje ÷ 100. Saldo = total − abono.
 */
export function calcularAnticipo(total, modo, valor, moneda) {
  const tot = redondear(total, moneda);
  let abono;
  let pct;
  if (modo === 'pct') {
    pct = num(valor);
    abono = redondear((tot * pct) / 100, moneda);
  } else {
    abono = redondear(valor, moneda);
    pct = tot > 0 ? (abono / tot) * 100 : 0;
  }
  const errores = [];
  if (!(tot > 0)) errores.push('El total del pedido debe ser mayor que cero.');
  if (!(abono > 0)) errores.push('El abono debe ser mayor que cero.');
  if (abono > tot) errores.push('El abono no puede superar el total del pedido.');
  return { total: tot, abono, pct: Math.round(pct * 100) / 100, saldo: redondear(tot - abono, moneda), errores, valido: errores.length === 0 };
}

/** Días de espera según el tipo de planta. La cantidad de ejes no multiplica la cantidad. */
export function plazoDias(item, plazos) {
  if (item.propagacion === 'injertada') return num(plazos.injertada);
  return Number(item.ejes) === 2 ? num(plazos.franca2) : num(plazos.franca1);
}

export function tipoPlazo(item) {
  if (item.propagacion === 'injertada') return 'Injertada';
  return Number(item.ejes) === 2 ? 'Franca de doble eje' : 'Franca de un eje';
}

/** Fechas estimadas por partida y entrega completa (el plazo más largo). */
export function entregasEstimadas(items, inicio, plazos) {
  if (!esFecha(inicio)) return { porItem: (items || []).map(() => null), completa: null, mixto: false };
  const porItem = (items || []).map((it) => {
    const dias = plazoDias(it, plazos);
    return { dias, fecha: sumarDias(inicio, dias), tipo: tipoPlazo(it) };
  });
  const fechas = porItem.map((x) => x.fecha).sort();
  const tipos = new Set(porItem.map((x) => x.tipo));
  return { porItem, completa: fechas.length ? fechas[fechas.length - 1] : null, mixto: tipos.size > 1 };
}
