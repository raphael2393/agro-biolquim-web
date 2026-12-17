import test from 'node:test';
import assert from 'node:assert/strict';

/* localStorage en memoria para Node */
const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
globalThis.addEventListener = () => {};

const S = await import('../js/store.js');
const { Nube } = await import('../js/sync.js');

/* Servidor falso que imita Supabase: autenticación y la tabla asistente_registros. */
function servidorFalso() {
  const filas = new Map(); let reloj = Date.parse('2026-12-11T10:00:00Z'); const llamadas = [];
  const f = async (url, op = {}) => {
    const u = new URL(url); llamadas.push(`${op.method} ${u.pathname}`);
    const json = (status, cuerpo) => ({ ok: status < 400, status, json: async () => cuerpo });
    if (u.pathname === '/auth/v1/token') {
      const b = JSON.parse(op.body);
      if (b.password === 'malaclave') return json(400, { error_description: 'Invalid login credentials' });
      return json(200, { access_token: 'tok', refresh_token: 'ref', expires_in: 3600, user: { email: b.email || 'x@y.z' } });
    }
    if (op.headers?.Authorization !== 'Bearer tok') return json(401, { message: 'JWT' });
    if (op.method === 'POST') {
      for (const r of JSON.parse(op.body)) filas.set(r.id, { ...r, servidor_at: new Date(reloj += 1000).toISOString() });
      return { ok: true, status: 201, json: async () => null };
    }
    const desde = decodeURIComponent(u.searchParams.get('servidor_at').slice(3));
    return json(200, [...filas.values()].filter((r) => r.servidor_at > desde).sort((a, b) => a.servidor_at.localeCompare(b.servidor_at)));
  };
  return { f, filas, llamadas, cambiarRemoto: (r) => filas.set(r.id, { ...r, servidor_at: new Date(reloj += 1000).toISOString() }) };
}

test('guarda sin internet, marca pendientes y los sube al sincronizar', async () => {
  const srv = servidorFalso();
  const nube = new Nube({ SUPABASE_URL: 'https://p.supabase.co/', SUPABASE_ANON_KEY: 'anon' }, srv.f);
  await assert.rejects(nube.entrar('a@b.c', 'malaclave'), /incorrectos/);
  await nube.entrar('a@b.c', 'secreta');

  S.guardarAjustes({ ingeniero: { titulo: 'Ingeniero', abrev: 'Ing.', nombre: 'Rafael Patiño' } });
  const id = S.guardarAgricultor({ nombre: 'José', cedula: '1', lotes: [] });
  S.guardarProducto({ nombre: 'Cobre', tipo: 'proteccion', grupos: ['FRAC M01'] });
  assert.equal(S.numPendientes(), 2);
  assert.equal(S.agricultor(id).por, 'Ing. Rafael Patiño');

  assert.equal(await nube.sincronizar(), false); // no había nada nuevo de otros
  assert.equal(S.numPendientes(), 0);
  assert.equal(srv.filas.size, 2);
  assert.equal(srv.filas.get(id).datos.nombre, 'José');
  assert.equal(nube.estado.fase, 'al-dia');

  // Otro dispositivo crea un registro y borra el producto: llegan aquí
  srv.cambiarRemoto({ id: 'b2', coleccion: 'agricultores', datos: { nombre: 'María', cedula: '2', lotes: [] }, borrado: false });
  const idProd = S.productosGuardados()[0].id;
  srv.cambiarRemoto({ id: idProd, coleccion: 'productos', datos: {}, borrado: true });
  assert.equal(await nube.sincronizar(), true);
  assert.ok(S.agricultor('b2'));
  assert.equal(S.productosGuardados().length, 0);

  // Un cambio local pendiente no se pisa con lo que viene de la nube
  S.guardarAgricultor({ id: 'b2', nombre: 'María Gómez' });
  srv.cambiarRemoto({ id: 'b2', coleccion: 'agricultores', datos: { nombre: 'Otro nombre' }, borrado: false });
  await nube.sincronizar();
  assert.equal(srv.filas.get('b2').datos.nombre, 'María Gómez');

  // Borrar un agricultor sube marcas de borrado
  S.borrarAgricultor(id);
  await nube.sincronizar();
  assert.equal(srv.filas.get(id).borrado, true);
});

test('sin conexión queda en espera y no pierde los pendientes', async () => {
  const nube = new Nube({ SUPABASE_URL: 'https://p.supabase.co', SUPABASE_ANON_KEY: 'anon' }, async () => { throw new TypeError('Failed to fetch'); });
  localStorage.setItem('asistente-agrobiolquim-sesion', JSON.stringify({ access_token: 'tok', refresh_token: 'r', expira: Date.now() + 3600e3 }));
  S.guardarSeguimiento({ agricultorId: 'b2', loteId: 'x', fecha: '2026-12-11' });
  const n = S.numPendientes();
  assert.ok(n > 0);
  assert.equal(await nube.sincronizar(), false);
  assert.equal(nube.estado.fase, 'sin-internet');
  assert.equal(S.numPendientes(), n);
});

test('Gemini: arma el pedido y lee la respuesta JSON', async () => {
  const ia = await import('../js/ia.js');
  let pedido;
  const f = async (url, op) => {
    pedido = { url, op, cuerpo: op.body ? JSON.parse(op.body) : null };
    if (url.includes('/models?')) return { ok: true, status: 200, json: async () => ({ models: [
      { name: 'models/gemini-2.5-flash', displayName: 'Gemini 2.5 Flash', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/text-embedding-004', supportedGenerationMethods: ['embedContent'] }] }) };
    return { ok: true, status: 200, json: async () => ({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: '{"resumen":"Rotar","alertas":[],"plan":[{"orden":1}],"opciones_mercado":[],"buenas_practicas":[]}' }] },
      groundingMetadata: { groundingChunks: [{ web: { uri: 'https://ejemplo.ec', title: 'Ejemplo' } }] } }] }) };
  };
  assert.deepEqual(await ia.modelos('k', f), [{ id: 'gemini-2.5-flash', nombre: 'Gemini 2.5 Flash' }]);
  const r = await ia.recomendar({ apiKey: 'k', modelo: 'gemini-2.5-flash', ctx: { pais: 'Ecuador', problema: 'Hongos', numero_aplicaciones: 3 }, buscarWeb: false }, f);
  assert.match(pedido.url, /models\/gemini-2\.5-flash:generateContent$/);
  assert.equal(pedido.op.headers['x-goog-api-key'], 'k');
  assert.equal(pedido.cuerpo.generationConfig.responseMimeType, 'application/json');
  assert.equal(r.resumen, 'Rotar');
  assert.equal(r.fuentes[0].url, 'https://ejemplo.ec');
  await ia.recomendar({ apiKey: 'k', ctx: { pais: 'Colombia', numero_aplicaciones: 2 }, buscarWeb: true }, f);
  assert.deepEqual(pedido.cuerpo.tools, [{ google_search: {} }]);
  assert.equal(pedido.cuerpo.generationConfig.responseMimeType, undefined);
  const malo = async () => ({ ok: false, status: 400, json: async () => ({ error: { message: 'API key not valid. Please pass a valid API key.', status: 'INVALID_ARGUMENT' } }) });
  await assert.rejects(ia.recomendar({ apiKey: 'x', ctx: { numero_aplicaciones: 1 } }, malo), /no es válida/);
});
