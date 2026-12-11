import { test } from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k), clear: () => mem.clear() };
const S = await import('../js/store.js');
const ia = await import('../js/ia.js');

test('al iniciar sesión lo local queda a nombre de la cuenta; al salir del equipo se quitan los datos ajenos', () => {
  S.guardarAjustes({ ingeniero: { titulo: 'Ingeniero', abrev: 'Ing.', nombre: 'Rafael Patiño' } });
  const mio = S.guardarAgricultor({ nombre: 'Mío', cedula: '1', lotes: [] });
  assert.equal(S.agricultor(mio).porId, '');
  S.adoptarSinDueno('u1');
  assert.equal(S.agricultor(mio).porId, 'u1');
  assert.equal(S.agricultor(mio).por, 'Ing. Rafael Patiño');
  S.aplicarRemoto([{ coleccion: 'agricultores', id: 'ajeno', datos: { nombre: 'De Ana', porId: 'u2', lotes: [] } }]);
  assert.ok(S.agricultor('ajeno'));
  assert.equal(S.quitarAjenos('u1'), 1);
  assert.equal(S.agricultor('ajeno'), undefined);
  assert.ok(S.agricultor(mio));
  assert.equal(S.pendientes()['agricultores|ajeno'], undefined);
});

test('diagnóstico con Gemini: envía las fotos y lee la respuesta', async () => {
  let cuerpo;
  const r = await ia.diagnosticar({ apiKey: 'k', modelo: 'gemini-2.5-flash', ctx: { cultivo: 'Papa' }, fotos: ['data:image/jpeg;base64,QUJD', 'no-es-foto'] }, async (url, o) => {
    cuerpo = JSON.parse(o.body);
    assert.match(url, /gemini-2\.5-flash:generateContent$/);
    return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify({ resumen: 'Tizón', urgencia: 'alta', posibles: [{ nombre: 'Tizón', tipo: 'hongo', confianza: 'media', senales: 'x' }], acciones: ['a'], confirmar_en_campo: ['b'] }) }] } }] }) };
  });
  assert.deepEqual(cuerpo.contents[0].parts[0], { inline_data: { mime_type: 'image/jpeg', data: 'QUJD' } });
  assert.equal(cuerpo.contents[0].parts.length, 2);
  assert.equal(cuerpo.generationConfig.responseMimeType, 'application/json');
  assert.equal(r.posibles[0].tipo, 'hongo');
});
