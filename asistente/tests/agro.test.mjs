import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../js/agro.js';
import * as CL from '../js/clima.js';

test('lee dosis escritas a mano', () => {
  assert.deepEqual(A.leerDosisTexto('100 cc / 200 L'), { valor: 100, unidad: 'cc', base: '200L' });
  assert.deepEqual(A.leerDosisTexto('1,5 L/ha'), { valor: 1.5, unidad: 'L', base: 'ha' });
  assert.deepEqual(A.leerDosisTexto('2 kg por hectárea'), { valor: 2, unidad: 'kg', base: 'ha' });
  assert.deepEqual(A.leerDosisTexto('50 g por bomba'), { valor: 50, unidad: 'g', base: '20L' });
  assert.deepEqual(A.leerDosisTexto('5 cc por litro'), { valor: 5, unidad: 'cc', base: 'L1' });
  assert.equal(A.leerDosisTexto('según etiqueta'), null);
  assert.equal(A.textoDosis({ valor: 100, unidad: 'cc', base: '200L' }), '100 cc por caneca de 200 L');
});

test('hectáreas solo con conversión exacta', () => {
  assert.equal(A.hectareas({ extension: 2.5, unidad: 'ha' }), 2.5);
  assert.equal(A.hectareas({ extension: 5000, unidad: 'm²' }), 0.5);
  assert.equal(A.hectareas({ extension: 3, unidad: 'cuadras' }), null);
  assert.equal(A.hectareas({ extension: '', unidad: 'ha' }), null);
});

test('mezcla: cantidades, bombas y costos', () => {
  const pu = A.precioPorUnidad({ envaseCantidad: 250, envaseUnidad: 'cc', precioEnvase: 12 });
  assert.deepEqual(pu, { precio: 48, unidad: 'L' });
  const m = A.calcularMezcla({ area: 2, aguaHa: 400, bomba: 20, productos: [
    { nombre: 'Fungi', dosis: { valor: 100, unidad: 'cc', base: '200L' }, precio: pu },
    { nombre: 'Foliar', dosis: { valor: 1, unidad: 'kg', base: 'ha' }, precio: { precio: 10, unidad: 'kg' } },
    { nombre: 'Sin precio', dosis: { valor: 5, unidad: 'g', base: '20L' } },
  ] });
  assert.equal(m.agua, 800);
  assert.equal(m.tanques, 40);
  assert.equal(m.productos[0].total, 0.4); // 100 cc × 800/200 = 400 cc
  assert.equal(m.productos[0].unidad, 'L');
  assert.ok(Math.abs(m.productos[0].porTanque.cantidad - 10) < 1e-9); // 10 cc por bomba de 20 L
  assert.ok(Math.abs(m.productos[0].costo - 19.2) < 1e-9);
  assert.equal(m.productos[1].total, 2);
  assert.ok(Math.abs(m.productos[1].porTanque.cantidad - 50) < 1e-9); // 1 kg/ha × 2 ha en 40 bombas = 50 g
  assert.equal(m.productos[1].porTanque.unidad, 'g');
  assert.deepEqual(A.medible(2.5, 'L'), { cantidad: 2.5, unidad: 'L' });
  assert.equal(m.productos[2].costo, null);
  assert.equal(m.costoCompleto, false);
  assert.ok(Math.abs(m.costoTotal - 39.2) < 1e-9);
  assert.ok(Math.abs(m.costoHa - 19.6) < 1e-9);
  // Sin área: dosis por hectárea no se puede calcular y se avisa
  const s = A.calcularMezcla({ aguaTotal: 200, bomba: 200, productos: [{ nombre: 'X', dosis: { valor: 1, unidad: 'L', base: 'ha' } }] });
  assert.equal(s.productos[0].total, null);
  assert.equal(s.faltan.length, 1);
  assert.equal(s.tanques, 1);
});

test('carencia y reingreso', () => {
  const apl = { fecha: '2026-12-01', loteId: 'l1', productos: [{ nombre: 'A', carencia: 7, reingreso: 12 }, { nombre: 'B', carencia: 21, reingreso: 48 }] };
  const s = A.seguridad(apl);
  assert.equal(s.carencia, 21); assert.equal(s.cosechaDesde, '2026-12-22'); assert.equal(s.productoCarencia, 'B');
  assert.equal(s.reingreso, 48); assert.equal(s.reingresoDesde, '2026-12-03');
  assert.equal(A.seguridad({ fecha: '2026-12-01', productos: [{ nombre: 'C' }] }).cosechaDesde, null);
  const c = A.cosechaSeguraLote([apl, { fecha: '2026-12-10', loteId: 'l1', productos: [{ carencia: 3 }] }, { fecha: '2026-12-10', loteId: 'l2', productos: [{ carencia: 90 }] }], 'l1', '2026-12-11');
  assert.equal(c.fecha, '2026-12-22'); assert.equal(c.faltan, 11); assert.equal(c.bloqueado, true);
  assert.equal(A.cosechaSeguraLote([apl], 'l1', '2026-12-30').bloqueado, false);
});

test('ruta de visitas por cercanía', () => {
  const p = (id, lat, lng) => ({ id, gps: { lat, lng } });
  const { orden, total } = A.ordenarRuta([p('lejos', 0, 1), p('cerca', 0, 0.1), p('medio', 0, 0.5)], { lat: 0, lng: 0 });
  assert.deepEqual(orden.map((x) => x.id), ['cerca', 'medio', 'lejos']);
  assert.ok(Math.abs(total - A.distanciaKm({ lat: 0, lng: 0 }, { lat: 0, lng: 1 })) < 1e-6);
  assert.ok(Math.abs(A.distanciaKm({ lat: 0, lng: 0 }, { lat: 1, lng: 0 }) - 111.19) < 0.1);
  const link = A.linkRuta(orden, { lat: 0, lng: 0 });
  assert.match(link, /origin=0,0&destination=0,1&waypoints=0%2C0\.1%7C0%2C0\.5/);
  const muchos = Array.from({ length: 14 }, (_, i) => p(String(i), 0, i / 10));
  const l2 = A.linkRuta(A.ordenarRuta(muchos).orden);
  assert.equal(decodeURIComponent(l2.split('waypoints=')[1].split('&')[0]).split('|').length, 9);
});

test('consejo de clima para aplicar', () => {
  assert.equal(CL.consejo({ codigo: 1, lluviaProb: 10, lluviaMm: 0, vientoKmh: 6, tMax: 24, tMin: 12 }).nivel, 'ok');
  assert.equal(CL.consejo({ codigo: 61, lluviaProb: 80, lluviaMm: 12, vientoKmh: 6, tMax: 24, tMin: 12 }).nivel, 'no');
  assert.equal(CL.consejo({ codigo: 61, lluviaProb: 80, lluviaMm: 12, vientoKmh: 6, tMax: 24, tMin: 12 }, 'suelo').nivel, 'precaucion');
  assert.equal(CL.consejo({ codigo: 2, lluviaProb: 45, lluviaMm: 1, vientoKmh: 6, tMax: 24, tMin: 12 }).nivel, 'precaucion');
  assert.equal(CL.consejo({ codigo: 2, lluviaProb: 0, lluviaMm: 0, vientoKmh: 25, tMax: 24, tMin: 12 }).nivel, 'no');
  assert.equal(CL.consejo({ codigo: 0, lluviaProb: 0, lluviaMm: 0, vientoKmh: 5, tMax: 33, tMin: 20 }).nivel, 'precaucion');
  assert.equal(CL.icono(0), '☀️');
});

test('pronóstico: pide Open-Meteo, guarda copia y la usa sin internet', async () => {
  const mem = new Map();
  globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  let urls = [];
  const resp = { daily: { time: ['2026-12-11', '2026-12-12'], weather_code: [1, 61], temperature_2m_max: [25, 22], temperature_2m_min: [12, 11], precipitation_sum: [0, 8], precipitation_probability_max: [5, 85], wind_speed_10m_max: [8, 10] } };
  const p = await CL.pronostico({ lat: -0.2, lng: -78.5 }, async (u) => { urls.push(u); return { ok: true, json: async () => resp }; });
  assert.match(urls[0], /api\.open-meteo\.com\/v1\/forecast\?latitude=-0\.2&longitude=-78\.5/);
  assert.equal(p.dias[1].lluviaProb, 85);
  assert.equal(CL.diaDe(p, '2026-12-12').codigo, 61);
  // Segunda vez: desde la copia guardada, sin red
  const q = await CL.pronostico({ lat: -0.2, lng: -78.5 }, async () => { throw new TypeError('offline'); });
  assert.equal(q.deCache, true);
  assert.equal(urls.length, 1);
  // Sin GPS
  assert.equal(await CL.pronostico(null), null);
});
