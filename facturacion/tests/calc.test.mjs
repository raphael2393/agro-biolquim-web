// Pruebas de cálculos, fechas, consecutivos y respaldos.  Ejecutar:  node --test facturacion/tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcularLinea, calcularTotales, calcularAnticipo, entregasEstimadas, plazoDias } from '../js/calc.js';
import { sumarDias, diferenciaDias, dinero, redondear, esFecha } from '../js/util.js';
import { LocalStore, validarRespaldo } from '../js/store.js';
import { code128B } from '../js/barcode.js';
import { nuevoDocumento, validar, calcular, desglosaIVA } from '../js/views/editor.js';
import { configuracionInicial } from '../js/defaults.js';
import { construirModelo } from '../js/layout.js';

class Memoria {
  constructor() { this.m = new Map(); }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
}

test('línea con descuento porcentual e IVA', () => {
  const l = calcularLinea({ cantidad: 3, precio: 10000, descTipo: 'pct', descuento: 10, impuesto: { tipo: 'gravado', tarifa: 19 } }, 'COP');
  assert.equal(l.bruto, 30000);
  assert.equal(l.descuento, 3000);
  assert.equal(l.base, 27000);
  assert.equal(l.iva, 5130);
  assert.equal(l.total, 32130);
});

test('descuento por valor no supera el bruto; USD con 2 decimales', () => {
  const l = calcularLinea({ cantidad: 2, precio: 0.35, descTipo: 'valor', descuento: 5 }, 'USD');
  assert.equal(l.bruto, 0.7);
  assert.equal(l.descuento, 0.7);
  assert.equal(l.base, 0);
  const l2 = calcularLinea({ cantidad: 3, precio: 0.333, descTipo: 'pct', descuento: 0 }, 'USD');
  assert.equal(l2.bruto, 1);
});

test('tarifa cero, exento, excluido y por definir quedan separados y sin IVA', () => {
  const items = [
    { cantidad: 1, precio: 100, impuesto: { tipo: 'excluido' } },
    { cantidad: 1, precio: 200, impuesto: { tipo: 'exento' } },
    { cantidad: 1, precio: 300, impuesto: { tipo: 'pendiente' } },
    { cantidad: 1, precio: 400, impuesto: { tipo: 'gravado', tarifa: 19 } },
    { cantidad: 1, precio: 500, impuesto: { tipo: 'gravado', tarifa: 5 } },
  ];
  const t = calcularTotales(items, 'COP');
  assert.deepEqual(t.bases, { excluido: 100, exento: 200, pendiente: 300, 'gravado-19': 400, 'gravado-5': 500 });
  assert.deepEqual(t.ivas, { 19: 76, 5: 25 });
  assert.equal(t.iva, 101);
  assert.equal(t.total, 1601);
  assert.equal(t.pendientes, 1);
});

test('nota de venta (sin desglose) no calcula IVA aunque el producto sea gravado', () => {
  const t = calcularTotales([{ cantidad: 2, precio: 10, impuesto: { tipo: 'gravado', tarifa: 15 } }], 'USD', { desglosaIVA: false });
  assert.equal(t.iva, 0);
  assert.equal(t.total, 20);
  assert.deepEqual(t.bases, { sinDesglose: 20 });
});

test('anticipo por valor y por porcentaje; validaciones', () => {
  const a = calcularAnticipo(1250000, 'pct', 40, 'COP');
  assert.equal(a.abono, 500000);
  assert.equal(a.saldo, 750000);
  assert.ok(a.valido);
  const b = calcularAnticipo(1000.5, 'valor', 300.25, 'USD');
  assert.equal(b.saldo, 700.25);
  assert.equal(calcularAnticipo(100, 'valor', 0, 'USD').valido, false);
  assert.equal(calcularAnticipo(100, 'valor', 100.01, 'USD').valido, false);
  assert.equal(calcularAnticipo(100, 'valor', 100, 'USD').valido, true);
  assert.equal(calcularAnticipo(100, 'pct', 33.333, 'USD').abono, 33.33);
});

test('fechas: cambio de mes, de año y bisiesto', () => {
  assert.equal(sumarDias('2026-12-15', 30), '2027-01-14');
  assert.equal(sumarDias('2028-02-10', 45), '2028-03-26');
  assert.equal(sumarDias('2027-02-10', 45), '2027-03-27');
  assert.equal(sumarDias('2026-11-01', 70), '2027-01-10');
  assert.equal(diferenciaDias('2026-12-25', '2027-01-04'), 10);
  assert.equal(esFecha('2027-02-29'), false);
  assert.equal(esFecha('2028-02-29'), true);
});

test('plazos y entrega completa en pedidos mixtos', () => {
  const plazos = { franca1: 30, franca2: 45, injertada: 70 };
  assert.equal(plazoDias({ propagacion: 'franca', ejes: 1 }, plazos), 30);
  assert.equal(plazoDias({ propagacion: 'franca', ejes: '2' }, plazos), 45);
  assert.equal(plazoDias({ propagacion: 'injertada', ejes: 2 }, plazos), 70);
  const e = entregasEstimadas([{ propagacion: 'franca', ejes: 1 }, { propagacion: 'injertada', ejes: 2 }, { propagacion: 'franca', ejes: 2 }], '2026-12-01', plazos);
  assert.deepEqual(e.porItem.map((x) => x.fecha), ['2026-12-31', '2027-02-09', '2027-01-15']);
  assert.equal(e.completa, '2027-02-09');
});

test('la cantidad de plantas no se multiplica por los ejes', () => {
  const t = calcularTotales([{ cantidad: 1000, precio: 0.5, ejes: 2, propagacion: 'franca' }], 'USD');
  assert.equal(t.cantidad, 1000);
  assert.equal(t.total, 500);
});

test('formato de moneda', () => {
  assert.equal(dinero(1234567, 'COP'), '$ 1.234.567 COP');
  assert.equal(dinero(1234.5, 'USD'), 'US$ 1,234.50');
  assert.equal(redondear(2.675, 'USD'), 2.68);
});

test('consecutivos: empiezan en 10000, no cambian al editar y son independientes', async () => {
  const s = new LocalStore('real', new Memoria());
  await s.init();
  const d1 = await s.saveDocument({ tipo: 'venta', items: [] });
  const d2 = await s.saveDocument({ tipo: 'plantas', items: [] });
  const a1 = await s.saveDocument({ tipo: 'anticipo', items: [] });
  assert.deepEqual([d1.numero, d2.numero, a1.numero], [10000, 10001, 10000]);
  const ed = await s.saveDocument({ ...d1, numero: 99999, observaciones: 'editado' });
  assert.equal(ed.numero, 10000);
  assert.equal((await s.list('documentos')).length, 3);
  assert.equal(await s.peekNext('venta'), 10002);
  await assert.rejects(() => s.remove('documentos', d1.id));
});

test('respaldo: exportar, restaurar reemplazando y no repetir consecutivos', async () => {
  const a = new LocalStore('real', new Memoria());
  await a.init();
  await a.save('clientes', { nombre: 'Uno', numId: '1' });
  for (let i = 0; i < 3; i++) await a.saveDocument({ tipo: 'venta', items: [] });
  const data = JSON.parse(JSON.stringify(await a.exportAll()));
  const b = new LocalStore('real', new Memoria());
  await b.init();
  await b.importAll(data, { reemplazar: true });
  assert.equal((await b.list('clientes')).length, 1);
  assert.equal(await b.peekNext('venta'), 10003);
  const n = await b.saveDocument({ tipo: 'venta', items: [] });
  assert.equal(n.numero, 10003);
  // combinar un respaldo ajeno con números ocupados por otros documentos debe fallar
  const c = new LocalStore('real', new Memoria());
  await c.init();
  await c.saveDocument({ tipo: 'venta', items: [] });
  await assert.rejects(() => c.importAll(data, { reemplazar: false }), /repetido/);
  assert.throws(() => validarRespaldo({ app: 'otra' }));
});

test('demostración y datos reales están separados', async () => {
  const mem = new Memoria();
  const real = new LocalStore('real', mem);
  const demo = new LocalStore('demo', mem);
  await real.init();
  await demo.init();
  await demo.saveDocument({ tipo: 'venta', items: [] });
  assert.equal((await real.list('documentos')).length, 0);
  assert.equal(await real.peekNext('venta'), 10000);
  assert.ok((await demo.list('clientes')).length > 0);
  assert.equal((await real.list('clientes')).length, 0);
});

test('la moneda no cambia el país ni el receptor del anticipo', () => {
  const cfg = configuracionInicial();
  const d = nuevoDocumento(cfg, 'anticipo');
  const emisor = JSON.stringify(d.emisor);
  d.moneda = 'COP';
  d.cliente = { nombre: 'X', numId: '1' };
  d.items[0] = { ...d.items[0], cantidad: 100, precio: 500 };
  d.anticipo = { modo: 'pct', valor: 50 };
  assert.deepEqual(validar(d, cfg), []);
  assert.equal(d.pais, 'EC');
  assert.equal(JSON.stringify(d.emisor), emisor);
  assert.equal(d.emisor.receptor, 'Ing. Rafael Patiño Ortega');
  assert.equal(d.anticipo.saldo, 25000);
  const M = construirModelo({ ...d, numero: 10000 });
  assert.equal(M.numero, 'ANT-10000');
  assert.ok(M.avisos.some((a) => /ejemplo/.test(a)), 'la dirección de ejemplo se advierte');
});

test('Ecuador: nota de venta sin desglose y control según régimen', () => {
  const cfg = configuracionInicial();
  cfg.ec.regimen = 'rimpe_popular';
  const d = nuevoDocumento(cfg, 'venta-EC');
  assert.equal(d.clase, 'notaVenta');
  assert.equal(desglosaIVA(d), false);
  d.clase = 'factura';
  d.cliente = { nombre: 'X' };
  d.items[0] = { ...d.items[0], descripcion: 'A', cantidad: 1, precio: 1 };
  assert.ok(validar(d, cfg).some((e) => /nota de venta/.test(e)));
});

test('código de barras Code 128: estructura válida', () => {
  const m = code128B('AGB-V-10000-CO');
  assert.equal(m.length, (1 + 14 + 1) * 11 + 13);
  assert.ok(m.startsWith('11010010000')); // Start B
  assert.ok(m.endsWith('1100011101011')); // Stop
});

test('modelo de venta con plantas incluye anexo de trazabilidad', () => {
  const cfg = configuracionInicial();
  const d = nuevoDocumento(cfg, 'plantas');
  d.cliente = { nombre: 'Finca' };
  d.items[0] = { ...d.items[0], cantidad: 500, precio: 0.4, fechaSiembra: '2026-11-01' };
  d.trazabilidad.fechaEntrega = '2026-12-01';
  calcular(d);
  const M = construirModelo({ ...d, numero: 10001 });
  assert.ok(M.anexo);
  assert.equal(M.anexo.tabla.filas[0][9], '30 días');
  assert.equal(M.totales.at(-1)[1], 'US$ 200.00');
});
