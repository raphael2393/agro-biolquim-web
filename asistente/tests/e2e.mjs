/* Prueba en navegador: registrar agricultor, aplicaciones, seguimiento, buscar, rotación local e IA (respuesta simulada).
   Uso: python3 -m http.server 8765 --directory ..   y luego   node tests/e2e.mjs [carpeta-capturas] */
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE || 'http://localhost:8765/asistente/';
const out = process.argv[2];
const browser = await chromium.launch();
const errores = [];
for (const vista of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
  const ctx = await browser.newContext({ viewport: vista, permissions: ['geolocation'], geolocation: { latitude: -0.2299, longitude: -78.5249 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  let pedidoIA = null;
  await page.route('https://api.anthropic.com/**', async (r) => {
    pedidoIA = JSON.parse(r.request().postData());
    await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({
      id: 'msg_x', type: 'message', role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 },
      content: [{ type: 'text', text: JSON.stringify({ resumen: 'Rotar fuera de FRAC 11 y 3.', alertas: ['Se repitió FRAC 11'], plan: [{ orden: 1, fecha_sugerida: '2026-12-18', producto: 'Mancozeb', ingrediente_activo: 'Mancozeb', grupo: 'FRAC M03', dosis_referencia: 'según etiqueta', motivo: 'Multisitio' }], opciones_mercado: [{ ingrediente_activo: 'Fluopyram', grupo: 'FRAC 7', ejemplos_comerciales: 'Ejemplo', nota: 'Verificar registro' }], buenas_practicas: ['Respetar carencia'] }) }],
    }) });
  });
  await page.goto(BASE);
  await page.evaluate(() => localStorage.clear());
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
  for (const [fecha, ref] of [['2026-12-01', 'm:Azoxistrobina'], ['2026-12-08', 'p:luffy']]) {
    await page.click('.lote-t >> text=💧 Aplicación');
    await page.fill('[name=fecha]', fecha);
    await page.selectOption('#prods [name=ref]', ref);
    await page.fill('#prods [name=dosis]', '100 cc / 200 L');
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
  await page.evaluate(() => localStorage.setItem('asistente-agrobiolquim-ia', 'sk-ant-prueba'));
  await page.uncheck('#web');
  await page.click('#btn-ia');
  await page.waitForSelector('#ia-res table');
  if (!pedidoIA || pedidoIA.model !== 'claude-opus-5-5' || !pedidoIA.output_config?.format) throw new Error('Pedido a la IA incorrecto');
  if (out) await page.screenshot({ path: `${out}/rotacion-${vista.width}.png`, fullPage: true });
  await page.goto(BASE + '#/semana?f=2026-12-08');
  await page.waitForSelector('.nav-semana');
  await ctx.close();
}
await browser.close();
if (errores.length) { console.error('Errores en la página:', errores); process.exit(1); }
console.log('E2E OK');
