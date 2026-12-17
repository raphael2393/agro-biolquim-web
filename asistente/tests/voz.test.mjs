import test from 'node:test';
import assert from 'node:assert/strict';
import { transcribir, interpretar } from '../js/ia.js';
import { unir, idioma } from '../js/voz.js';

const falsoFetch = (respuesta, guardar) => async (url, op) => { guardar?.({ url, cuerpo: op.body ? JSON.parse(op.body) : null, headers: op.headers }); return { ok: true, status: 200, json: async () => respuesta }; };
const OP = { cultivos: ['Papa'], tipos: ['proteccion'], problemas: ['hongos'], frecuencias: ['semanal'], unidades: ['kg'], bases: ['200L'], etapas: ['Floración'] };

test('transcribir envía el audio a Gemini y devuelve el texto', async () => {
  let p;
  const t = await transcribir({ apiKey: 'k', audio: { mime: 'audio/ogg', base64: 'QUJD' } }, falsoFetch({ candidates: [{ content: { parts: [{ text: ' Hola ingeniero ' }] } }] }, (x) => { p = x; }));
  assert.equal(t, 'Hola ingeniero');
  assert.deepEqual(p.cuerpo.contents[0].parts[0], { inline_data: { mime_type: 'audio/ogg', data: 'QUJD' } });
  assert.equal(p.headers['x-goog-api-key'], 'k');
});

test('interpretar usa el esquema con las opciones de la app', async () => {
  let p;
  const r = await interpretar({ apiKey: 'k', texto: 'nuevo agricultor', ctx: { hoy: '2026-12-11' }, opciones: OP },
    falsoFetch({ candidates: [{ content: { parts: [{ text: JSON.stringify({ accion: 'nuevo_agricultor', entendido: 'ok', lote: { cultivo: 'Papa' } }) }] } }] }, (x) => { p = x; }));
  assert.equal(r.accion, 'nuevo_agricultor');
  const esq = p.cuerpo.generationConfig.responseSchema;
  assert.deepEqual(esq.properties.lote.properties.cultivo.enum, ['Papa']);
  assert.deepEqual(esq.properties.seguimiento.properties.etapa.enum, ['Floración']);
  assert.match(p.cuerpo.contents[0].parts[0].text, /"""nuevo agricultor"""/);
});

test('interpretar: acción desconocida y texto libre', async () => {
  const r1 = await interpretar({ apiKey: 'k', texto: 'x', ctx: {}, opciones: OP }, falsoFetch({ candidates: [{ content: { parts: [{ text: '{"accion":"bailar"}' }] } }] }));
  assert.equal(r1.accion, 'no_entendido');
  const r2 = await interpretar({ apiKey: 'k', texto: 'x', ctx: {}, opciones: OP }, falsoFetch({ candidates: [{ content: { parts: [{ text: 'Use mancozeb.' }] } }] }));
  assert.equal(r2.accion, 'pregunta');
  assert.equal(r2.respuesta, 'Use mancozeb.');
});

test('unir el texto dictado e idioma por país', () => {
  assert.equal(unir('', 'hola'), 'Hola');
  assert.equal(unir('Hojas secas', 'también trips'), 'Hojas secas también trips');
  assert.equal(unir('Listo.', 'otra cosa'), 'Listo. Otra cosa');
  assert.equal(idioma('Colombia'), 'es-CO');
  assert.equal(idioma('Ecuador'), 'es-EC');
});
