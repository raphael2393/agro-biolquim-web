/* Prueba en navegador de punta a punta, con internet simulado (Gemini, Supabase, Open-Meteo y mapas falsos).
   Uso: python3 -m http.server 8765 --directory ..   y luego   node tests/e2e.mjs [carpeta-capturas] */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE || 'http://localhost:8765/asistente/';
const out = process.argv[2];
const FOTO = fileURLToPath(new URL('../img/icon-192.png', import.meta.url));
const PNG = readFileSync(fileURLToPath(new URL('../img/favicon.png', import.meta.url)));
const browser = await chromium.launch();
const errores = [];
const falla = (m) => { throw new Error(m); };

/* Pronóstico simulado: 10 días desde el 11 de diciembre; el 12 llueve fuerte. */
const CLIMA = (() => {
  const time = Array.from({ length: 10 }, (_, i) => `2026-12-${String(11 + i).padStart(2, '0')}`);
  return { daily: { time, weather_code: time.map((_, i) => (i === 1 ? 63 : 1)), temperature_2m_max: time.map(() => 24), temperature_2m_min: time.map(() => 11),
    precipitation_sum: time.map((_, i) => (i === 1 ? 14 : 0)), precipitation_probability_max: time.map((_, i) => (i === 1 ? 90 : 10)), wind_speed_10m_max: time.map(() => 7) } };
})();
const DX = { resumen: 'Lesiones compatibles con tizón tardío.', urgencia: 'alta', posibles: [{ nombre: 'Tizón tardío (Phytophthora infestans)', tipo: 'hongo', confianza: 'media', senales: 'Manchas aceitosas con borde clorótico' }], acciones: ['Retirar hojas afectadas', 'Aplicar un FRAC 40 o 43 rotando'], confirmar_en_campo: ['Ver esporulación blanca en el envés'] };
const PLAN = { resumen: 'Rotar fuera de FRAC 11 y 3.', alertas: ['Se repitió FRAC 11'], plan: [{ orden: 1, fecha_sugerida: '2026-12-18', producto: 'Mancozeb', ingrediente_activo: 'Mancozeb', grupo: 'FRAC M03', dosis_referencia: 'según etiqueta', motivo: 'Multisitio' }],
  opciones_mercado: [{ ingrediente_activo: 'Fluopyram', grupo: 'FRAC 7', ejemplos_comerciales: 'Ejemplo', nota: 'Verificar registro' }], buenas_practicas: ['Respetar carencia'] };

for (const vista of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
  const ctx = await browser.newContext({ viewport: vista, permissions: ['geolocation'], serviceWorkers: 'block', geolocation: { latitude: -0.2299, longitude: -78.5249 }, acceptDownloads: true });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2026-12-11T09:00:00-05:00'));
  page.on('pageerror', (e) => { errores.push(e.message); console.error('PAGEERROR', e.message); });
  page.on('console', (m) => { if (m.type() === 'error' && !/tile\.openstreetmap/.test(m.text())) errores.push(m.text()); });
  const pedidosIA = [];
  await page.route('https://generativelanguage.googleapis.com/**', async (r) => {
    const cuerpo = JSON.parse(r.request().postData());
    pedidosIA.push(cuerpo);
    const dx = JSON.stringify(cuerpo).includes('inline_data');
    await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(dx ? DX : PLAN) }] } }] }) });
  });
  let climaPedidos = 0;
  await page.route('https://api.open-meteo.com/**', (r) => { climaPedidos++; return r.fulfill({ contentType: 'application/json', body: JSON.stringify(CLIMA) }); });
  await page.route('https://tile.openstreetmap.org/**', (r) => r.fulfill({ contentType: 'image/png', body: PNG }));
  // Nube simulada (Supabase falso): registros, autenticación y funciones del equipo
  const nubeFilas = new Map(); let reloj = Date.parse('2026-12-11T10:00:00Z');
  let equipo = null, quitado = null;
  const miembros = [{ user_id: 'u1', rol: 'admin', nombre: 'Ing. Rafael Patiño', correo: 'ing@agro.ec', unido: '2026-12-11' }, { user_id: 'u2', rol: 'ingeniero', nombre: 'Ing. Ana Ruiz', correo: 'ana@agro.ec', unido: '2026-12-11' }];
  const poner = (x) => nubeFilas.set(x.id, { ...x, servidor_at: new Date(reloj += 1000).toISOString() });
  await page.route('**/asistente/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: "export const NUBE = { SUPABASE_URL: 'https://falso.supabase.co', SUPABASE_ANON_KEY: 'anon' };" }));
  await page.route('https://falso.supabase.co/**', async (r) => {
    const q = r.request(), u = new URL(q.url()), json = (b) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(b) });
    if (u.pathname.startsWith('/auth/')) return json({ access_token: 'tok', refresh_token: 'ref', expires_in: 3600, user: { id: 'u1', email: 'ing@agro.ec' } });
    if (u.pathname === '/rest/v1/rpc/asistente_mi_membresia') return json(equipo);
    if (u.pathname === '/rest/v1/rpc/asistente_crear_equipo') { const a = JSON.parse(q.postData()); equipo = { id: 'e1', nombre: a.p_nombre, codigo: 'ABC234', rol: 'admin' }; return json(equipo); }
    if (u.pathname === '/rest/v1/rpc/asistente_quitar_miembro') { quitado = JSON.parse(q.postData()).p_user; return r.fulfill({ status: 204, body: '' }); }
    if (u.pathname.startsWith('/rest/v1/rpc/')) return r.fulfill({ status: 204, body: '' });
    if (u.pathname === '/rest/v1/asistente_miembros') return json(miembros.filter((m) => m.user_id !== quitado));
    if (q.method() === 'POST') { for (const x of JSON.parse(q.postData())) poner(x); return r.fulfill({ status: 201, body: '' }); }
    const desde = (u.searchParams.get('servidor_at') || 'gt.1970-01-01T00:00:00Z').slice(3);
    return json([...nubeFilas.values()].filter((x) => x.servidor_at > desde).sort((a, b) => a.servidor_at.localeCompare(b.servidor_at)));
  });

  // 1. Registro del ingeniero y bienvenida
  await page.goto(BASE);
  await page.evaluate(() => { localStorage.clear(); indexedDB.deleteDatabase('asistente-agrobiolquim-fotos'); });
  await page.reload();
  await page.waitForSelector('select[name=titulo]');
  await page.fill('[name=nombre]', 'Rafael Patiño');
  await page.click('button[type=submit]');
  await page.waitForSelector('.bienvenida');
  if (!(await page.textContent('.bienvenida')).includes('Bienvenido, Ingeniero Rafael Patiño')) falla('Falta la bienvenida');
  await page.click('.bienvenida');
  await page.waitForSelector('.bienvenida', { state: 'detached' });
  if (!(await page.textContent('.portada')).includes('Creada por Ing. Rafael Patiño')) falla('Falta la firma');
  // El registro del ingeniero está a la vista en el menú y se puede cambiar
  if (vista.width < 820) await page.click('#menu-btn');
  await page.click('.nav >> text=Registro del ingeniero');
  await page.waitForSelector('select[name=titulo]');
  await page.selectOption('[name=titulo]', 'Ingeniera agrónoma');
  await page.fill('[name=nombre]', 'Ana Ruiz');
  await page.click('button[type=submit]');
  await page.waitForSelector('.bienvenida');
  if (!(await page.textContent('.bienvenida')).includes('Bienvenida, Ingeniera Ana Ruiz')) falla('No cambió el ingeniero');
  await page.click('.bienvenida');
  await page.waitForSelector('.bienvenida', { state: 'detached' });
  await page.click('.cambiar-ing');
  await page.selectOption('[name=titulo]', 'Ingeniero');
  await page.fill('[name=nombre]', 'Rafael Patiño');
  await page.click('button[type=submit]');
  await page.click('.bienvenida');
  await page.waitForSelector('.bienvenida', { state: 'detached' });
  if (!(await page.textContent('.portada')).includes('Bienvenido, Ingeniero Rafael Patiño')) falla('No volvió al ingeniero');

  // 2. Nube y clave de IA
  await page.goto(BASE + '#/ajustes');
  await page.fill('[name=correo]', 'ing@agro.ec');
  await page.fill('[name=clave]', 'secreta1');
  await page.click('#entrar');
  await page.waitForSelector('#sync-ya');
  await page.evaluate(() => localStorage.setItem('asistente-agrobiolquim-ia', 'AIza-prueba'));

  // 3. Productos propios con dosis, carencia y precio
  await page.goto(BASE + '#/productos/nuevo');
  await page.fill('[name=nombre]', 'Fungi Uno');
  await page.fill('[name=ingrediente]', 'Azoxistrobina');
  await page.click('#usar-g');
  await page.check('[name=usos][value=hongos]');
  await page.fill('[name=dValor]', '100');
  await page.selectOption('[name=dUnidad]', 'cc');
  await page.selectOption('[name=dBase]', '200L');
  await page.fill('[name=carencia]', '14');
  await page.fill('[name=reingreso]', '24');
  await page.fill('[name=envaseCantidad]', '1');
  await page.selectOption('[name=envaseUnidad]', 'L');
  await page.fill('[name=precioEnvase]', '40');
  if (!(await page.textContent('#ppu')).includes('40 por L')) falla('Precio por litro mal calculado');
  if (out) await page.screenshot({ path: `${out}/producto-form-${vista.width}.png`, fullPage: true });
  await page.click('button[type=submit]');
  await page.waitForSelector('.fila-ag');
  await page.goto(BASE + '#/productos/nuevo');
  await page.fill('[name=nombre]', 'Cobre Plus');
  await page.selectOption('[name=g1]', 'FRAC M01');
  await page.check('[name=usos][value=hongos]');
  await page.fill('[name=carencia]', '7');
  await page.click('button[type=submit]');
  await page.waitForSelector('text=Cobre Plus');
  if (!(await page.textContent('main')).includes('carencia 14 d')) falla('La lista no muestra la carencia');

  // 4. Agricultor con GPS
  await page.goto(BASE + '#/agricultor/nuevo');
  await page.fill('[name=nombre]', 'José Pérez');
  await page.fill('[name=cedula]', '1712345678');
  await page.fill('[name=celular]', '0991234567');
  await page.fill('[name=ubicacion]', 'San José de Minas, Pichincha');
  await page.click('#btn-gps');
  await page.waitForSelector('#gps-txt a');
  await page.selectOption('[name=cultivo]', 'Tomate de mesa');
  await page.fill('[name=extension]', '1.5');
  await page.click('button[type=submit]');
  await page.waitForSelector('.lote-t');
  const agId = page.url().split('#/agricultor/')[1];
  // Clima de 7 días en la ficha
  await page.waitForSelector('#clima-finca .dia');
  if ((await page.$$('#clima-finca .dia')).length !== 7) falla('El clima de la finca no muestra 7 días');
  if (!(await page.textContent('#clima-finca')).includes('No aplicar')) falla('El clima no avisa la lluvia fuerte');

  // 5. Dos aplicaciones con el mismo grupo: mezcla, costos, carencia, clima y aviso de rotación
  const idFungi = await page.evaluate(() => JSON.parse(localStorage.getItem('asistente-agrobiolquim-v1')).productos.find((p) => p.nombre === 'Fungi Uno').id);
  let aplId = null;
  for (const [fecha, ref] of [['2026-12-01', 'm:Azoxistrobina'], ['2026-12-12', 'p:' + idFungi]]) {
    await page.goto(BASE + `#/agricultor/${agId}`);
    await page.click('.lote-t >> text=💧 Aplicación');
    await page.fill('[name=fecha]', fecha);
    await page.selectOption('#prods [name=ref]', ref);
    if (!ref.startsWith('p:')) await page.fill('#prods [name=dValor]', '100');
    if (await page.inputValue('[name=area]') !== '1.5') falla('No tomó el área del lote');
    if (await page.inputValue('[name=agua]') !== '600') falla('Agua total mal calculada');
    const mz = await page.textContent('#mezcla');
    if (!mz.includes('30') || !mz.includes('bombas') || !mz.includes('10 cc') || !mz.includes('300 cc')) falla('Mezcla mal calculada: ' + mz);
    const prox = await page.textContent('#prox');
    if (!prox.includes(fecha === '2026-12-01' ? '8 dic 2026' : '19 dic 2026')) falla('Próxima fecha incorrecta: ' + prox);
    if (ref.startsWith('p:')) {
      if (await page.inputValue('#prods [name=carencia]') !== '14') falla('No copió la carencia del producto');
      if (!mz.includes('$12')) falla('Costo mal calculado: ' + mz);
      if (!(await page.textContent('#seguridad')).includes('26 dic 2026')) falla('Fecha de cosecha segura incorrecta');
      if (!(await page.textContent('#aviso-rot')).includes('Repite')) falla('Falta aviso de rotación');
      await page.waitForSelector('#clima-apl .alerta');
      if (!(await page.textContent('#clima-apl')).includes('lluvia')) falla('Falta el clima del día de aplicación');
      if (out) await page.screenshot({ path: `${out}/aplicacion-${vista.width}.png`, fullPage: true });
    }
    await page.click('button[type=submit]');
    await page.waitForSelector('#receta');
    aplId = page.url().split('#/aplicacion/')[1];
  }
  // 6. Receta en PDF y por WhatsApp
  const [descarga] = await Promise.all([page.waitForEvent('download'), page.click('#receta')]);
  if (!/^receta-jose-perez-2026-12-12\.pdf$/.test(descarga.suggestedFilename())) falla('Nombre de receta: ' + descarga.suggestedFilename());
  const pdf = readFileSync(await descarga.path());
  if (pdf.subarray(0, 4).toString() !== '%PDF' || pdf.length < 5000) falla('La receta no es un PDF válido');
  if (out) (await import('node:fs')).writeFileSync(`${out}/receta-${vista.width}.pdf`, pdf);
  const wa = decodeURIComponent(await page.getAttribute('#wa-receta', 'href'));
  if (!wa.includes('Receta de aplicación') || !wa.includes('10 cc por bomba') || !wa.includes('No cosechar antes del')) falla('Texto de WhatsApp incompleto: ' + wa);

  // 7. Ficha: carencia por lote
  await page.goto(BASE + `#/agricultor/${agId}`);
  await page.waitForSelector('.lote-t');
  if (!(await page.textContent('.lote-t')).includes('No cosechar hasta el sábado 26 dic 2026')) falla('Falta el aviso de carencia en el lote');

  // 8. Seguimiento con foto y diagnóstico con IA
  await page.click('.lote-t >> text=📝 Seguimiento');
  await page.fill('[name=problemas]', 'Tizón tardío');
  await page.setInputFiles('#in-foto', FOTO);
  await page.waitForSelector('#fotos .foto img[src^="data:image/jpeg"]');
  await page.click('#btn-dx');
  await page.waitForSelector('.dx-res .causa');
  const pedidoDx = pedidosIA.at(-1);
  if (!pedidoDx.contents[0].parts[0].inline_data?.data) falla('La foto no se envió a Gemini');
  await page.click('#usar-dx');
  if (!(await page.inputValue('[name=recomendaciones]')).includes('Retirar hojas afectadas')) falla('No copió las acciones');
  if (out) await page.screenshot({ path: `${out}/seguimiento-${vista.width}.png`, fullPage: true });
  await page.click('button[type=submit]');
  await page.waitForSelector('.fotos-mini img[src^="data:image/jpeg"]');
  if (!(await page.textContent('main')).includes('IA: Tizón tardío')) falla('El historial no muestra el diagnóstico');
  const hist = await page.textContent('main');
  if (!hist.includes('Semana 50') || !hist.includes('Semana 49')) falla('Historial semanal incompleto');
  if (out) await page.screenshot({ path: `${out}/ficha-${vista.width}.png`, fullPage: true });

  // 9. Inicio: lotes en carencia, clima en la agenda y búsqueda
  await page.goto(BASE + '#/');
  await page.waitForSelector('.carencias');
  await page.waitForSelector('.clima-ag.ok', { state: 'attached' });
  await page.fill('#q', 'jose');
  await page.waitForSelector('#res .fila-ag');
  if (out) await page.screenshot({ path: `${out}/inicio-${vista.width}.png`, fullPage: true });

  // 10. Rotación con IA
  await page.click('#res .fila-ag');
  await page.click('.lote-t >> text=🔄 Rotación');
  await page.waitForSelector('.alerta.alta');
  const rot = await page.textContent('#local');
  if (!rot.includes('Cobre Plus') || !rot.includes('evitar ahora')) falla('Rotación no usa mis productos');
  await page.uncheck('#web');
  await page.click('#btn-ia');
  await page.waitForSelector('#ia-res table');
  if (pedidosIA.at(-1).generationConfig?.responseMimeType !== 'application/json') falla('Pedido a la IA incorrecto');

  // 11. Eliminar un producto con el cuadro de confirmación propio
  await page.goto(BASE + '#/productos');
  await page.click('text=Cobre Plus');
  await page.click('#borrar');
  await page.click('.dialogo [data-r="1"]');
  await page.waitForSelector('.fila-ag');
  if ((await page.textContent('main')).includes('Cobre Plus')) falla('No se eliminó el producto');

  // 12. La foto también sube a la nube
  await page.waitForFunction(() => document.querySelector('#chip-sync')?.textContent.includes('Al día'));
  if (![...nubeFilas.values()].some((x) => x.coleccion === 'fotos' && x.datos.data?.startsWith('data:image/jpeg'))) falla('La foto no se subió');

  // 13. Sin internet: se registra igual y se sube al volver la conexión
  const antes = nubeFilas.size;
  await ctx.setOffline(true);
  await page.goto(BASE + `#/agricultor/${agId}`);
  await page.click('.lote-t >> text=📝 Seguimiento');
  await page.fill('[name=problemas]', 'Registrado sin señal');
  await page.click('button[type=submit]');
  await page.waitForFunction(() => document.querySelector('#chip-sync').textContent.includes('Sin internet'));
  if (nubeFilas.size !== antes) falla('No debía subir sin internet');
  await ctx.setOffline(false);
  await page.waitForFunction(() => document.querySelector('#chip-sync').textContent.includes('Al día'), null, { timeout: 15000 });
  if (![...nubeFilas.values()].some((x) => x.datos.problemas === 'Registrado sin señal')) falla('No se subió al volver internet');

  // 14. Mapa y ruta de visitas
  await page.goto(BASE + '#/mapa');
  await page.waitForSelector('#mapa path.leaflet-interactive');
  if (!(await page.textContent('#ruta')).includes('próximos 7 días')) falla('La ruta de 7 días no debía incluir la visita del 19');
  await page.selectOption('#ventana', '14');
  await page.waitForSelector('.ruta li');
  const ruta = await page.getAttribute('.ruta + p + .pie-form a', 'href');
  if (!ruta.includes('destination=-0.2299,-78.5249')) falla('Enlace de ruta incorrecto: ' + ruta);
  await page.click('#desde-aqui');
  await page.waitForFunction(() => document.querySelector('.pie-form a[href*="origin="]'));
  if (out) await page.screenshot({ path: `${out}/mapa-${vista.width}.png`, fullPage: true });

  // 15. Equipo: crear, recibir el trabajo de una compañera y verlo en el panel
  await page.goto(BASE + '#/ajustes');
  await page.fill('#eq-nombre', 'Zona Norte');
  await page.click('#crear-eq');
  await page.waitForSelector('#eq-cod');
  if ((await page.textContent('#eq-cod')) !== 'ABC234') falla('No muestra el código del equipo');
  const agAna = { id: 'ag-ana', coleccion: 'agricultores', borrado: false, datos: { nombre: 'María Toapanta', cedula: '1700000001', pais: 'Ecuador', gps: { lat: -0.1, lng: -78.4 }, lotes: [{ id: 'l-ana', cultivo: 'Papa', extension: 2, unidad: 'ha' }], creado: '2026-12-09T12:00:00Z', por: 'Ing. Ana Ruiz', porId: 'u2' } };
  const apAna = { id: 'ap-ana', coleccion: 'aplicaciones', borrado: false, datos: { agricultorId: 'ag-ana', loteId: 'l-ana', fecha: '2026-12-10', tipo: 'proteccion', problema: 'hongos', frecuencia: 'semanal', area: 2, aguaHa: 300, costo: 25, productos: [{ nombre: 'Mancozeb', grupos: ['FRAC M03'], carencia: 7 }], creado: '2026-12-10T12:00:00Z', por: 'Ing. Ana Ruiz', porId: 'u2' } };
  poner(agAna); poner(apAna);
  await page.click('#sync-ya');
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('asistente-agrobiolquim-v1')).agricultores.some((a) => a.id === 'ag-ana'));
  await page.goto(BASE + '#/equipo');
  await page.waitForSelector('text=Ing. Ana Ruiz');
  const fila = await page.textContent('.tabla-equipo tr:has-text("Ana Ruiz")');
  if (!fila.includes('$25') || !fila.includes('ana@agro.ec')) falla('Panel del equipo incompleto: ' + fila);
  await page.click('.tabla-equipo >> text=Ing. Ana Ruiz');
  await page.waitForSelector('text=Trabajo de Ing. Ana Ruiz');
  if (!(await page.textContent('main')).includes('María Toapanta')) falla('No muestra el detalle del ingeniero');
  if (out) await page.screenshot({ path: `${out}/equipo-${vista.width}.png`, fullPage: true });
  await page.click('.quitar-m');
  await page.click('.dialogo [data-r="1"]');
  await page.waitForFunction(() => !document.querySelector('.quitar-m'));
  if (quitado !== 'u2') falla('No se pidió quitar al miembro');

  await page.goto(BASE + '#/semana?f=2026-12-08');
  await page.waitForSelector('.nav-semana');
  if (climaPedidos > 3) falla(`Demasiadas consultas de clima (${climaPedidos}): la copia guardada no se usa`);
  await ctx.close();
}
await browser.close();
if (errores.length) { console.error('Errores en la página:', errores); process.exit(1); }
console.log('E2E OK');
