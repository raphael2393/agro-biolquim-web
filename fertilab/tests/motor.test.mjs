import test from 'node:test';
import assert from 'node:assert/strict';
import { analizar, formular } from '../js/motor.js';
import { claseTextural } from '../js/rangos.js';
import { CULTIVOS } from '../js/cultivos.js';

const base = (suelo, extra = {}) => ({ datos: { cultivo: 'maiz', rend: 8, area: 1, metodo: 'olsen', ...extra }, suelo, foliar: extra.foliar || {} });

test('todos los cultivos tienen datos completos y rangos ordenados', () => {
  for (const c of CULTIVOS) {
    for (const n of ['N', 'P', 'K', 'Mg', 'Ca', 'S']) assert.ok(c.base[n] >= 0, `${c.id} base ${n}`);
    for (const [n, [a, b]] of Object.entries(c.foliar)) assert.ok(a < b, `${c.id} ${n}`);
    const suma = (k) => c.fr.reduce((t, a) => t + a[k], 0);
    for (const k of ['N', 'P', 'K', 'O']) assert.ok(Math.abs(suma(k) - 100) < 0.01, `${c.id} reparto ${k} = ${suma(k)}`);
  }
});

test('clase textural USDA', () => {
  assert.equal(claseTextural(40, 20), 'Franco');
  assert.equal(claseTextural(90, 5), 'Arenoso');
  assert.equal(claseTextural(20, 50), 'Arcilloso');
  assert.equal(claseTextural(65, 10), 'Franco arenoso');
});

test('encalado por Cochrane con aluminio tóxico', () => {
  const r = analizar(base({ ph: 4.8, al: 2, ca: 1, mg: 0.3, k: 0.2 }));
  const cal = r.enmiendas.lista.find((e) => e.tipo === 'cal');
  // 1,8 × (2 − 0,2 × 3,3) + (2 − 1,3) = 3,112 cmol → 3,11 t CaCO3 (20 cm, Da 1,25 → ×1,25) / PRNT 0,95 (dolomita por Mg bajo)
  assert.ok(cal, 'debe recomendar cal');
  assert.match(cal.producto, /dolomita/i);
  assert.ok(Math.abs(cal.tha - (3.112 * 1.25) / 0.95) < 0.15, `t/ha ${cal.tha}`);
});

test('sin cal cuando el Al está dentro de lo tolerado', () => {
  const r = analizar(base({ ph: 5.6, al: 0.1, ca: 6, mg: 1.5, k: 0.4 }));
  assert.equal(r.enmiendas.lista.filter((e) => e.tipo === 'cal').length, 0);
});

test('detecta unidades confundidas', () => {
  const r = analizar(base({ ph: 6, k: 150, ca: 5, mg: 1 }, { foliar: { N: 32, Zn: 0.002 } }));
  const err = r.calidad.filter((a) => a.tipo === 'error').map((a) => a.texto).join(' ');
  assert.match(err, /Potasio/); assert.match(err, /g\/kg/); assert.match(err, /Zinc/);
});

test('ppm se convierten a cmol/kg', () => {
  const r = analizar({ ...base({ ph: 6, k: 195.5, ca: 1002, mg: 243.2 }), unidades: { k: 'ppm', ca: 'ppm', mg: 'ppm' } });
  const k = r.suelo.filas.find((f) => f.clave === 'k');
  assert.equal(k.valor, 0.5);
  assert.equal(r.suelo.filas.find((f) => f.clave === 'ca').valor, 5);
});

test('el nivel del suelo cambia la dosis de P y K', () => {
  const bajo = analizar(base({ ph: 6.2, p: 4, k: 0.08 })).necesidad.kg;
  const alto = analizar(base({ ph: 6.2, p: 60, k: 1.2 })).necesidad.kg;
  assert.ok(bajo.P > alto.P * 3); assert.ok(bajo.K > alto.K * 3);
});

test('cultivo sensible al cloro usa sulfato de potasio', () => {
  const r = analizar({ datos: { cultivo: 'papa', rend: 30, area: 1 }, suelo: { ph: 5.8, k: 0.15 }, foliar: {} });
  assert.ok(r.formula.productos.some((p) => p.id === 'k2so4'));
  assert.ok(!r.formula.productos.some((p) => p.id === 'kcl'));
});

test('la formulación entrega lo pedido', () => {
  const nec = { N: 150, P: 60, K: 90, Mg: 30, Ca: 0, S: 20 };
  const f = formular(nec, { c: { cl: false, ce: null }, s: { ph: 6 }, op: {} });
  for (const k of ['P', 'K', 'Mg', 'S']) assert.ok(f.real[k] >= nec[k] - 3, `${k} ${f.real[k]}`);
  assert.ok(Math.abs(f.real.N - nec.N) <= 5, `N ${f.real.N}`);
});

test('el reparto por etapas suma el total de cada producto', () => {
  const r = analizar(base({ ph: 6, p: 8, k: 0.15, mg: 0.5, s: 6 }, { dens: 60000 }));
  for (const p of r.formula.productos.filter((x) => x.id !== 'urea')) {
    const suma = r.plan.reduce((t, a) => t + (a.items.find((i) => i.id === p.id)?.kg || 0), 0);
    assert.ok(Math.abs(suma - p.kg) <= r.plan.length, `${p.id}: ${suma} vs ${p.kg}`);
  }
});

test('diagnóstico integrado separa falta en el suelo de problema de absorción', () => {
  const r = analizar({ datos: { cultivo: 'banano', rend: 50, area: 1 }, suelo: { ph: 6, k: 0.9, ca: 8, mg: 1, zn: 0.5 }, foliar: { K: 2.5, Zn: 12 } });
  const k = r.integrado.find((x) => x.n === 'K'); const zn = r.integrado.find((x) => x.n === 'Zn');
  assert.match(k.dx, /absorción/); assert.match(zn.dx, /confirmada/);
  assert.ok(r.foliares.some((f) => f.n === 'K') && r.foliares.some((f) => f.n === 'Zn'));
});

test('salinidad: pérdida estimada y alerta', () => {
  const r = analizar({ datos: { cultivo: 'frejol', rend: 2 }, suelo: { ph: 7.9, ce: 3, na: 3, ca: 8, mg: 3, k: 0.5 }, foliar: {} });
  assert.ok(r.suelo.alertas.some((a) => /38%/.test(a)), r.suelo.alertas.join('|'));
  assert.ok(r.foliares.some((f) => f.n === 'Fe'), 'pH alto pide Fe foliar');
});
