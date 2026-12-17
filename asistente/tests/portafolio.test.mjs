import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { leerCatalogo, convertir } from '../scripts/portafolio.mjs';
import { PORTAFOLIO } from '../js/portafolio.js';
import { MOA } from '../js/datos.js';
import * as C from '../js/calc.js';

const raiz = fileURLToPath(new URL('../../', import.meta.url));

test('el portafolio de la app está al día con la página web', () => {
  assert.deepEqual(PORTAFOLIO, convertir(leerCatalogo()), 'Ejecute: node scripts/portafolio.mjs');
  assert.equal(PORTAFOLIO.length, 23);
});

test('cada producto tiene foto, ficha, grupos válidos y dosis', () => {
  for (const p of PORTAFOLIO) {
    assert.ok(existsSync(`${raiz}assets/productos/mini/${p.catalogo}.webp`), `falta foto de ${p.nombre}`);
    assert.ok(existsSync(`${raiz}productos/${p.catalogo}/index.html`), `falta ficha de ${p.nombre}`);
    for (const g of p.grupos) assert.ok(MOA[g], `${p.nombre}: grupo desconocido ${g}`);
    if (p.tipo === 'proteccion') assert.ok(p.grupos.length, `${p.nombre} sin grupo FRAC/IRAC`);
    assert.ok(p.dosis, `${p.nombre} sin dosis`);
  }
  const pyr = PORTAFOLIO.find((p) => p.catalogo === 'pyrazol-pro');
  assert.deepEqual(pyr.grupos, ['FRAC 11', 'FRAC 3']);
  assert.deepEqual(pyr.dosisN, { valor: 250, unidad: 'cc', base: '200L' });
});

test('las aplicaciones con un producto del portafolio se leen aunque el ingeniero lo haya editado', () => {
  const propio = { id: 'u-1', catalogo: 'luffy', nombre: 'Luffy', ingrediente: 'x', grupos: ['FRAC 11', 'FRAC 3'] };
  const d = C.describirRef('p:agb-luffy', [propio, ...PORTAFOLIO.filter((p) => p.catalogo !== 'luffy')]);
  assert.equal(d.nombre, 'Luffy');
  assert.deepEqual(d.grupos, ['FRAC 11', 'FRAC 3']);
});
