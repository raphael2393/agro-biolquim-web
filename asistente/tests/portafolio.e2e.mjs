/* Prueba en el navegador del portafolio Agrobiolquim dentro de «Mis productos».
   Uso: servir la raíz del repositorio en :8765 y ejecutar  node tests/portafolio.e2e.mjs [carpeta-capturas] */
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE || 'http://localhost:8765/asistente/';
const out = process.argv[2];
const errores = [];
const falla = (m) => { throw new Error(m); };

const DATOS = { v: 1,
  agricultores: [{ id: 'a1', nombre: 'José Pérez', cedula: '1712345678', celular: '0991234567', pais: 'Ecuador', lotes: [{ id: 'l1', cultivo: 'Tomate de mesa', extension: 1, unidad: 'ha' }], creado: '2026-12-01T12:00:00Z' }],
  aplicaciones: [], seguimientos: [], productos: [{ id: 'p-mio', nombre: 'Mi Cobre', ingrediente: 'Hidróxido de cobre', tipo: 'proteccion', grupos: ['FRAC M01'], usos: ['hongos'] }],
  ajustes: { pais: 'Ecuador', modeloIA: 'gemini-2.5-flash', ingeniero: { titulo: 'Ingeniero', abrev: 'Ing.', nombre: 'Rafael Patiño', pais: 'Ecuador' }, aguaHa: 400, bomba: 20 } };

const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage();
await page.clock.setFixedTime(new Date('2026-12-11T09:00:00-05:00'));
page.on('pageerror', (e) => errores.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
await page.addInitScript((d) => {
  if (!sessionStorage.getItem('iniciado')) { localStorage.setItem('asistente-agrobiolquim-v1', d); sessionStorage.setItem('iniciado', '1'); }
  sessionStorage.setItem('agb-no-instalar', '1');
}, JSON.stringify(DATOS));

// 1. Lista: 23 del portafolio + el propio, con fotos
await page.goto(BASE + '#/productos');
await page.waitForSelector('.alerta.portafolio');
await page.waitForFunction(() => document.querySelectorAll('#lp .fila-ag').length === 24);
await page.waitForFunction(() => [...document.querySelectorAll('#lp .foto-prod img')].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 15000 }).catch(() => falla('Hay fotos del portafolio que no cargan'));
if (await page.locator('#lp .foto-prod').count() !== 23) falla('Faltan productos del portafolio');
if (out) await page.screenshot({ path: `${out}/portafolio-lista.png`, fullPage: true });
await page.click('.chip-f[data-f=mios]');
if (await page.locator('#lp .fila-ag').count() !== 1) falla('Filtro «Míos» incorrecto');
await page.click('.chip-f[data-f=agb]');
await page.fill('#qp', 'fungicida');
if (!(await page.textContent('#lp')).includes('Pyrazol Pro')) falla('La búsqueda no encuentra Pyrazol Pro');

// 2. Ficha de Pyrazol Pro: foto, ficha técnica y guardar precio y carencia
await page.click('#lp a:has-text("Pyrazol Pro")');
await page.waitForSelector('.ficha-agb img');
if (await page.getAttribute('.ficha-agb a', 'href') !== '../productos/pyrazol-pro/') falla('Enlace a la ficha técnica incorrecto');
const f0 = await page.evaluate(() => { const f = document.querySelector('#f'); return { g1: f.elements.g1.value, g2: f.elements.g2.value, d: f.elements.dValor.value, env: f.elements.envaseCantidad.value, u: f.elements.envaseUnidad.value }; });
if (f0.g1 !== 'FRAC 11' || f0.g2 !== 'FRAC 3' || f0.d !== '250' || f0.env !== '1' || f0.u !== 'L') falla('Ficha mal cargada: ' + JSON.stringify(f0));
if (await page.$('#borrar')) falla('Un producto del portafolio no debe poder eliminarse');
if (out) await page.screenshot({ path: `${out}/portafolio-ficha.png`, fullPage: true });
await page.fill('[name=precioEnvase]', '38');
await page.fill('[name=carencia]', '14');
await page.fill('[name=reingreso]', '24');
await page.click('button[type=submit]');
await page.waitForURL(/#\/productos$/);
await page.fill('#qp', 'pyrazol');
const filas = await page.locator('#lp .fila-ag').allTextContents();
if (filas.length !== 1 || !filas[0].includes('$38') || !filas[0].includes('carencia 14')) falla('No quedó una sola copia con precio: ' + JSON.stringify(filas));
const guardados = await page.evaluate(() => JSON.parse(localStorage.getItem('asistente-agrobiolquim-v1')).productos);
if (guardados.length !== 2 || guardados[1].catalogo !== 'pyrazol-pro') falla('No se guardó la copia propia');

// 3. Aplicación con productos del portafolio: dosis, carencia y costo automáticos
await page.goto(BASE + '#/aplicacion/nueva?ag=a1&lote=l1');
await page.waitForSelector('#prods .prod');
const grupos = await page.$$eval('#prods [name=ref] optgroup', (gs) => gs.map((g) => g.label));
if (grupos[0] !== 'Mis productos' || grupos[1] !== 'Portafolio Agrobiolquim') falla('Grupos del selector: ' + grupos.join(', '));
const idPyr = guardados[1].id;
await page.selectOption('#prods [name=ref]', `p:${idPyr}`);
const fila = await page.evaluate(() => { const r = document.querySelector('#prods .prod'); const g = (n) => r.querySelector(`[name=${n}]`).value; return { v: g('dValor'), u: g('dUnidad'), b: g('dBase'), c: g('carencia'), ri: g('reingreso') }; });
if (fila.v !== '250' || fila.u !== 'cc' || fila.b !== '200L' || fila.c !== '14' || fila.ri !== '24') falla('No se llenó la dosis: ' + JSON.stringify(fila));
await page.click('#mas-prod');
await page.selectOption('#prods .prod:nth-child(2) [name=ref]', 'p:agb-total-green');
if (await page.inputValue('#prods .prod:nth-child(2) [name=dValor]') !== '250') falla('No se llenó la dosis de Total-Green');
const mezcla = await page.textContent('#mezcla');
if (!mezcla.includes('$19')) falla('Costo de Pyrazol Pro mal calculado (1 ha × 400 L/ha → 500 cc a $38/L = $19): ' + mezcla);
if (!(await page.textContent('#aviso-rot')).includes('FRAC 11')) falla('No muestra los grupos de la mezcla');
if (!(await page.textContent('#seguridad')).includes('Pyrazol Pro')) falla('No avisa la carencia');
if (out) await page.screenshot({ path: `${out}/portafolio-aplicacion.png`, fullPage: true });
await page.click('button[type=submit]');
await page.waitForURL(/#\/aplicacion\/[^n]/);

// 4. Volver a la ficha original
await page.goto(BASE + `#/productos/${idPyr}`);
await page.click('#borrar');
await page.click('.dialogo [data-r="1"]');
await page.waitForURL(/#\/productos$/);
if (await page.evaluate(() => JSON.parse(localStorage.getItem('asistente-agrobiolquim-v1')).productos.length) !== 1) falla('No se borró la copia propia');
await page.fill('#qp', 'pyrazol');
if (await page.locator('#lp .fila-ag').count() !== 1) falla('Pyrazol Pro debe volver al portafolio');

// 5. Ocultar el portafolio
await page.fill('#qp', '');
await page.uncheck('#ver-agb');
await page.waitForFunction(() => document.querySelectorAll('#lp .fila-ag').length === 1);
await page.check('#ver-agb');

const reales = errores.filter((e) => !/tile\.openstreetmap|api\.open-meteo|Failed to load resource/.test(e));
if (reales.length) falla('Errores en la página: ' + reales.join(' | '));
await browser.close();
console.log('PORTAFOLIO OK');
