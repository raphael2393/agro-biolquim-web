import test from 'node:test';
import assert from 'node:assert/strict';
import { textoPDF, nombreArchivo } from '../js/pdf.js';

test('el texto del PDF queda en letras que la fuente puede dibujar', () => {
  assert.equal(textoPDF('P₂O₅ ≥ 20 → 🥇 Ñame · sí – ok'), 'P2O5 >= 20 -> Ñame · sí – ok');
  assert.equal(textoPDF('🛡️ Sanidad'), 'Sanidad');
});

test('nombre del archivo sin tildes ni espacios', () => {
  const R = { ctx: { datos: { lote: 'Lote 3 Páramo', fecha: '2026-12-01' }, cultivo: { id: 'papa', nombre: 'Papa' } } };
  assert.equal(nombreArchivo(R), 'FertiLab_Papa_Lote-3-Paramo_2026-12-01.pdf');
});
