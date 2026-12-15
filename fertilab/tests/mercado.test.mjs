import test from 'node:test';
import assert from 'node:assert/strict';
import { analizar } from '../js/motor.js';

const caso = (pais, extra = {}) => analizar({ datos: { cultivo: 'papa', rend: 30, pais, ...extra.datos }, suelo: { ph: 5.0, mo: 2, p: 6, k: 0.15, ca: 2, mg: 0.4, al: 1.2, zn: 1, b: 0.3, ...extra.suelo }, foliar: { K: 3, Zn: 15, B: 18 } });

test('mejores moléculas: cada necesidad trae hasta 3 opciones ordenadas', () => {
  const r = caso('Ecuador');
  const titulos = r.mercado.grupos.map((g) => g.titulo);
  for (const t of ['Encalado', 'Fósforo al suelo', 'Potasio al suelo', 'Zinc foliar', 'Boro foliar']) assert.ok(titulos.includes(t), t);
  for (const g of r.mercado.grupos) { assert.ok(g.opciones.length >= 1 && g.opciones.length <= 3); assert.deepEqual(g.opciones.map((o) => o.puesto), g.opciones.map((_, i) => i + 1)); }
});

test('cultivo sensible al cloro: no se propone cloruro de potasio', () => {
  const k = caso('Ecuador').mercado.grupos.find((g) => g.titulo === 'Potasio al suelo');
  assert.ok(!k.opciones.some((o) => /Cloruro/.test(o.molecula)));
});

test('el país cambia las fórmulas y el registro sanitario', () => {
  const ec = caso('Ecuador'); const co = caso('Colombia');
  assert.equal(ec.mercado.registro, 'Agrocalidad'); assert.equal(co.mercado.registro, 'ICA');
  assert.ok(ec.alternativas.every((a) => !['f_25_4_24', 'f_17_6_18_2', 'f_13_26_6', 'f_17_17_17'].includes(a.id)));
  assert.ok(co.alternativas.every((a) => !['f_8_20_20', 'f_12_24_12'].includes(a.id)));
});

test('suelo alcalino: hierro EDDHA y sin DAP', () => {
  const r = analizar({ datos: { cultivo: 'citricos', rend: 30 }, suelo: { ph: 8.1, p: 5, fe: 1 }, foliar: { Fe: 40 } });
  assert.match(r.mercado.grupos.find((g) => g.titulo === 'Hierro foliar').opciones[0].molecula, /EDDHA/);
  assert.ok(!r.mercado.grupos.find((g) => g.titulo === 'Fósforo al suelo').opciones.some((o) => /DAP/.test(o.molecula)));
});

test('se mantienen los productos Agro Biolquim', () => {
  assert.ok(caso('Colombia').complementos.length > 0);
});
