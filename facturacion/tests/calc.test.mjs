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

/* ---------------- Lotes y código QR ---------------- */
import { formatoLote } from '../js/store.js';
import { datosQR, codificar, decodificar, urlQR, matrizQR } from '../js/qr.js';

test('lotes: uno por documento de venta, consecutivos, nunca repetidos ni cambiados al editar', async () => {
  const s = new LocalStore('real', new Memoria());
  await s.init();
  assert.equal(await s.peekNext('lote'), 'LT-00001');
  const a = await s.saveDocument({ tipo: 'venta', items: [], lote: 'LT-99999' }); // un lote enviado a mano se ignora
  const b = await s.saveDocument({ tipo: 'plantas', items: [] });
  const ant = await s.saveDocument({ tipo: 'anticipo', items: [] });
  assert.deepEqual([a.lote, b.lote, ant.lote], ['LT-00001', 'LT-00002', undefined]);
  const ed = await s.saveDocument({ ...a, lote: 'LT-00050', numero: 1 });
  assert.equal(ed.lote, 'LT-00001');
  assert.equal(ed.numero, 10000);
  const c = await s.saveDocument({ tipo: 'venta', items: [] });
  assert.equal(c.lote, 'LT-00003');
  assert.equal(c.numero, 10002);
  const lotes = (await s.list('documentos')).map((d) => d.lote).filter(Boolean);
  assert.equal(new Set(lotes).size, lotes.length);
});

test('lotes: documentos antiguos sin lote reciben uno al abrir la app', async () => {
  const mem = new Memoria();
  const s = new LocalStore('real', mem);
  await s.init();
  const viejos = [
    { id: 'a', tipo: 'venta', numero: 10000, creado: '2026-12-01T10:00:00Z', items: [] },
    { id: 'b', tipo: 'anticipo', numero: 10000, creado: '2026-12-01T11:00:00Z', items: [] },
    { id: 'c', tipo: 'plantas', numero: 10001, creado: '2026-12-02T10:00:00Z', items: [] },
  ];
  mem.setItem('agb.real.documentos', JSON.stringify(viejos));
  await new LocalStore('real', mem).init();
  const docs = await s.list('documentos');
  assert.deepEqual(docs.map((d) => d.lote), ['LT-00001', undefined, 'LT-00002']);
  assert.equal((await s.saveDocument({ tipo: 'venta', items: [] })).lote, 'LT-00003');
});

test('lotes: respaldo con lote repetido se rechaza', () => {
  assert.throws(() => validarRespaldo({ app: 'agrobiolquim-facturacion', documentos: [{ id: '1', tipo: 'venta', numero: 10000, lote: 'LT-00001' }, { id: '2', tipo: 'venta', numero: 10001, lote: 'LT-00001' }] }), /lote/);
  assert.equal(formatoLote(7), 'LT-00007');
});

test('QR: el enlace contiene el documento y se decodifica igual', async () => {
  const cfg = configuracionInicial();
  const d = nuevoDocumento(cfg, 'venta-EC');
  d.cliente = { nombre: 'Agrícola Ñandú Cía. Ltda.', tipoId: 'RUC', numId: '1790011223001' };
  d.items[0] = { ...d.items[0], descripcion: 'HumiRoot', cantidad: 2, precio: 12.5 };
  calcular(d);
  Object.assign(d, { numero: 10005, lote: 'LT-00006' });
  const url = await urlQR(d, 'https://ejemplo.com/facturacion/ver.html');
  assert.ok(url.startsWith('https://ejemplo.com/facturacion/ver.html#z'));
  const p = await decodificar(url.split('#')[1]);
  assert.equal(p.n, 'N.º 10005');
  assert.equal(p.l, 'LT-00006');
  assert.equal(p.m, 'USD');
  assert.equal(p.k[0], 'Agrícola Ñandú Cía. Ltda.');
  assert.deepEqual(p.s.slice(0, 4), [25, 0, 0, 25]);
  assert.deepEqual(await decodificar(await codificar({ a: 'ñ' })), { a: 'ñ' });
  assert.ok(matrizQR(url).length >= 21);
});

test('QR: documentos con muchas partidas se resumen para que el código siga siendo legible', async () => {
  const cfg = configuracionInicial();
  const d = nuevoDocumento(cfg, 'venta-CO');
  d.cliente = { nombre: 'X' };
  d.items = Array.from({ length: 60 }, (_, i) => ({ descripcion: `Producto número ${i} con una descripción bastante larga ${Math.random()}`, cantidad: i + 1, precio: 1000 + i, descTipo: 'pct', descuento: 0 }));
  calcular(d);
  d.numero = 10010;
  const url = await urlQR(d, 'https://ejemplo.com/v.html');
  assert.ok(url.length <= 1400, `longitud ${url.length}`);
  const p = await decodificar(url.split('#')[1]);
  assert.equal(p.i.length + p.r, 60);
  assert.equal(p.s[3], d.totales.total);
});
