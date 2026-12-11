/* Prueba en navegador: registrar agricultor, aplicaciones, seguimiento, buscar, rotación local e IA (respuesta simulada).
   Uso: python3 -m http.server 8765 --directory ..   y luego   node tests/e2e.mjs [carpeta-capturas] */
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE || 'http://localhost:8765/asistente/';
const out = process.argv[2];
const browser = await chromium.launch();
const errores = [];
for (const vista of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
  const ctx = await browser.newContext({ viewport: vista, permissions: ['geolocation'], serviceWorkers: 'block', geolocation: { latitude: -0.2299, longitude: -78.5249 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  let pedidoIA = null;
  await page.route('https://generativelanguage.googleapis.com/**', async (r) => {
    pedidoIA = JSON.parse(r.request().postData());
    await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify({
      resumen: 'Rotar fuera de FRAC 11 y 3.', alertas: ['Se repitió FRAC 11'], plan: [{ orden: 1, fecha_sugerida: '2026-12-18', producto: 'Mancozeb', ingrediente_activo: 'Mancozeb', grupo: 'FRAC M03', dosis_referencia: 'según etiqueta', motivo: 'Multisitio' }],
      opciones_mercado: [{ ingrediente_activo: 'Fluopyram', grupo: 'FRAC 7', ejemplos_comerciales: 'Ejemplo', nota: 'Verificar registro' }], buenas_practicas: ['Respetar carencia'] }) }] } }] }) });
  });
  // Nube simulada (Supabase falso) para probar la sincronización
  const nubeFilas = new Map(); let reloj = Date.parse('2026-12-11T10:00:00Z');
  await page.route('**/asistente/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: "export const NUBE = { SUPABASE_URL: 'https://falso.supabase.co', SUPABASE_ANON_KEY: 'anon' };" }));
  await page.route('https://falso.supabase.co/**', async (r) => {
    const q = r.request(), u = new URL(q.url());
    if (u.pathname.startsWith('/auth/')) return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ access_token: 'tok', refresh_token: 'ref', expires_in: 3600, user: { email: 'ing@agro.ec' } }) });
    if (q.method() === 'POST') { for (const x of JSON.parse(q.postData())) nubeFilas.set(x.id, { ...x, servidor_at: new Date(reloj += 1000).toISOString() }); return r.fulfill({ status: 201, body: '' }); }
    return r.fulfill({ contentType: 'application/json', body: '[]' });
  });
  await page.goto(BASE);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('select[name=titulo]');
  await page.fill('[name=nombre]', 'Rafael Patiño');
  await page.click('button[type=submit]');
  await page.waitForSelector('.bienvenida');
  if (!(await page.textContent('.bienvenida')).includes('Bienvenido, Ingeniero Rafael Patiño')) throw new Error('Falta la bienvenida');
  await page.click('.bienvenida');
  await page.waitForSelector('.bienvenida', { state: 'detached' });
  if (!(await page.textContent('.portada')).includes('Ing. Rafael Patiño')) throw new Error('Falta la firma');
  // Iniciar sesión en la nube (simulada)
  await page.goto(BASE + '#/ajustes');
  await page.fill('[name=correo]', 'ing@agro.ec');
  await page.fill('[name=clave]', 'secreta1');
  await page.click('#entrar');
  await page.waitForSelector('#sync-ya');
  // Producto propio
  await page.goto(BASE + '#/productos/nuevo');
  await page.fill('[name=nombre]', 'Fungi Uno');
  await page.fill('[name=ingrediente]', 'Azoxistrobina');
  await page.click('#usar-g');
  await page.check('[name=usos][value=hongos]');
  await page.fill('[name=dosis]', '100 cc / 200 L');
  await page.click('button[type=submit]');
  await page.waitForSelector('.fila-ag');
  await page.goto(BASE + '#/productos/nuevo');
  await page.fill('[name=nombre]', 'Cobre Plus');
  await page.selectOption('[name=g1]', 'FRAC M01');
  await page.check('[name=usos][value=hongos]');
  await page.click('button[type=submit]');
  await page.waitForSelector('text=Cobre Plus');
  if (out) await page.screenshot({ path: `${out}/productos-${vista.width}.png`, fullPage: true });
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
  // Dos aplicaciones con el mismo grupo (para que salte la alerta)
  const idFungi = await page.evaluate(() => JSON.parse(localStorage.getItem('asistente-agrobiolquim-v1')).productos.find((p) => p.nombre === 'Fungi Uno').id);
  for (const [fecha, ref] of [['2026-12-01', 'm:Azoxistrobina'], ['2026-12-08', 'p:' + idFungi]]) {
    await page.click('.lote-t >> text=💧 Aplicación');
    await page.fill('[name=fecha]', fecha);
    await page.selectOption('#prods [name=ref]', ref);
    if (!ref.startsWith('p:')) await page.fill('#prods [name=dosis]', '100 cc / 200 L');
    const prox = await page.textContent('#prox');
    if (!prox.includes(fecha === '2026-12-01' ? '8 dic 2026' : '15 dic 2026')) throw new Error('Próxima fecha incorrecta: ' + prox);
    if (fecha === '2026-12-08' && !(await page.textContent('#aviso-rot')).includes('Repite')) throw new Error('Falta aviso de rotación');
    await page.click('button[type=submit]');
    await page.waitForSelector('.lote-t');
  }
  await page.click('.lote-t >> text=📝 Seguimiento');
  await page.fill('[name=problemas]', 'Tizón tardío');
  await page.click('button[type=submit]');
  await page.waitForSelector('.lote-t');
  const hist = await page.textContent('main');
  if (!hist.includes('Semana 50') || !hist.includes('Semana 49')) throw new Error('Historial semanal incompleto');
  if (out) await page.screenshot({ path: `${out}/ficha-${vista.width}.png`, fullPage: true });
  // Búsqueda rápida
  await page.goto(BASE + '#/');
  await page.fill('#q', 'jose');
  await page.waitForSelector('.fila-ag');
  if (out) await page.screenshot({ path: `${out}/inicio-${vista.width}.png`, fullPage: true });
  // Rotación
  await page.click('.fila-ag');
  await page.click('.lote-t >> text=🔄 Rotación');
  await page.waitForSelector('.alerta.alta');
  const rot = await page.textContent('#local');
  if (!rot.includes('Cobre Plus') || !rot.includes('evitar ahora')) throw new Error('Rotación no usa mis productos');
  await page.evaluate(() => localStorage.setItem('asistente-agrobiolquim-ia', 'AIza-prueba'));
  await page.uncheck('#web');
  await page.click('#btn-ia');
  await page.waitForSelector('#ia-res table');
  if (!pedidoIA || pedidoIA.generationConfig?.responseMimeType !== 'application/json') throw new Error('Pedido a la IA incorrecto');
  if (out) await page.screenshot({ path: `${out}/rotacion-${vista.width}.png`, fullPage: true });
  // Eliminar un producto con el cuadro de confirmación propio
  await page.goto(BASE + '#/productos');
  await page.click('text=Cobre Plus');
  await page.click('#borrar');
  await page.click('.dialogo [data-r="1"]');
  await page.waitForSelector('.fila-ag');
  if ((await page.textContent('main')).includes('Cobre Plus')) throw new Error('No se eliminó el producto');
  // Sin internet: se registra igual y se sube al volver la conexión
  await page.waitForFunction(() => document.querySelector('#chip-sync')?.textContent.includes('Al día'));
  const antes = nubeFilas.size;
  await ctx.setOffline(true);
  await page.goto(BASE + '#/agricultores');
  await page.click('.fila-ag');
  await page.click('.lote-t >> text=📝 Seguimiento');
  await page.fill('[name=problemas]', 'Registrado sin señal');
  await page.click('button[type=submit]');
  await page.waitForFunction(() => document.querySelector('#chip-sync').textContent.includes('Sin internet'));
  if (out) await page.screenshot({ path: `${out}/sin-internet-${vista.width}.png` });
  if (nubeFilas.size !== antes) throw new Error('No debía subir sin internet');
  await ctx.setOffline(false);
  await page.waitForFunction(() => document.querySelector('#chip-sync').textContent.includes('Al día'), null, { timeout: 15000 });
  if (![...nubeFilas.values()].some((x) => x.datos.problemas === 'Registrado sin señal')) throw new Error('No se subió al volver internet');
  await page.goto(BASE + '#/semana?f=2026-12-08');
  await page.waitForSelector('.nav-semana');
  await ctx.close();
}
await browser.close();
if (errores.length) { console.error('Errores en la página:', errores); process.exit(1); }
console.log('E2E OK');
