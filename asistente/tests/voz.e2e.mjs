/* Prueba en el navegador de la voz: dictado (simulado), Gemini (simulado) y llenado de formularios.
   Uso: servir la raíz del repositorio en :8765 y ejecutar  node tests/voz.e2e.mjs [carpeta-capturas] */
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE || 'http://localhost:8765/asistente/';
const out = process.argv[2];
const errores = [];
const falla = (m) => { throw new Error(m); };

const DATOS = { v: 1,
  agricultores: [{ id: 'a1', nombre: 'José Pérez', cedula: '1712345678', celular: '0991234567', pais: 'Ecuador', ubicacion: 'San José de Minas', lotes: [{ id: 'l1', cultivo: 'Tomate de mesa', nombre: '', extension: 1.5, unidad: 'ha' }], creado: '2026-12-01T12:00:00Z' }],
  aplicaciones: [], seguimientos: [], productos: [],
  ajustes: { pais: 'Ecuador', modeloIA: 'gemini-2.5-flash', ingeniero: { titulo: 'Ingeniero', abrev: 'Ing.', nombre: 'Rafael Patiño', celular: '', pais: 'Ecuador' }, aguaHa: 400, bomba: 20 } };

/* Lo que "entiende" Gemini según lo dicho. */
function respuestaVoz(dicho) {
  if (/aplicaci/i.test(dicho)) return { accion: 'registrar_aplicacion', entendido: 'Aplicación para José Pérez en tomate con Mancozeb 2 kg por caneca, semanal.', agricultor: { nombre: 'José Pérez' }, lote: { cultivo: 'Tomate de mesa' },
    aplicacion: { fecha: '2026-12-11', tipo: 'proteccion', problema: 'hongos', frecuencia: 'semanal', productos: [{ nombre: 'Mancozeb', dosis: 2, unidad: 'kg', base: '200L' }, { nombre: 'Fungi Nuevo', dosis: 50, unidad: 'cc', base: '20L', carencia: 7 }] }, faltan: [] };
  if (/nuevo agricultor/i.test(dicho)) return { accion: 'nuevo_agricultor', entendido: 'Nuevo agricultor Juan Quishpe con papa.', agricultor: { nombre: 'Juan Quishpe', cedula: '17-1234-5679', celular: '099 765 4321', ubicacion: 'Cayambe' }, lote: { cultivo: 'Papa', extension: 2, unidad: 'ha' }, faltan: [] };
  if (/seguimiento/i.test(dicho)) return { accion: 'seguimiento', entendido: 'Seguimiento de José Pérez.', agricultor: { nombre: 'Jose Peres' }, seguimiento: { estado: 'Regular', etapa: 'Floración', problemas: 'trips', incidencia: 20, observaciones: 'Hojas plateadas' }, faltan: [] };
  if (/mapa/i.test(dicho)) return { accion: 'abrir_pantalla', entendido: 'Abrir el mapa.', pantalla: 'mapa' };
  return { accion: 'pregunta', entendido: 'Consulta sobre tizón tardío.', respuesta: 'Rote a un fungicida FRAC 40 con mancozeb.\nRespete la carencia.' };
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
const page = await ctx.newPage();
await page.clock.setFixedTime(new Date('2026-12-11T09:00:00-05:00'));
page.on('pageerror', (e) => errores.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
await page.addInitScript((d) => {
  if (!sessionStorage.getItem('iniciado')) { localStorage.setItem('asistente-agrobiolquim-v1', d); sessionStorage.setItem('iniciado', '1'); }
  sessionStorage.setItem('agb-no-instalar', '1');
  /* Dictado simulado: dice lo que esté en window.__dicho. */
  window.__dicho = '';
  window.SpeechRecognition = class {
    start() {
      window.__lang = this.lang;
      const t = window.__dicho, mitad = t.slice(0, Math.ceil(t.length / 2));
      const res = (txt, fin) => { const r = [{ transcript: txt }]; r.isFinal = fin; return r; };
      setTimeout(() => this.onresult?.({ resultIndex: 0, results: [res(mitad, false)] }), 50);
      setTimeout(() => { this.onresult?.({ resultIndex: 0, results: [res(t, true)] }); if (!this.continuous) this.onend?.(); }, 120);
    }
    stop() { setTimeout(() => this.onend?.(), 10); }
  };
}, JSON.stringify(DATOS));
const pedidos = [];
await page.route('https://generativelanguage.googleapis.com/**', async (r) => {
  const url = r.request().url();
  if (url.includes('/models?')) { await r.fulfill({ json: { models: [{ name: 'models/gemini-2.5-flash', displayName: 'Gemini 2.5 Flash', supportedGenerationMethods: ['generateContent'] }] } }); return; }
  const cuerpo = JSON.parse(r.request().postData());
  pedidos.push(cuerpo);
  const dicho = /"""([\s\S]*)"""/.exec(cuerpo.contents[0].parts.at(-1).text)?.[1] || '';
  await r.fulfill({ json: { candidates: [{ content: { parts: [{ text: JSON.stringify(respuestaVoz(dicho)) }] } }] } });
});

// 1. Sin Gemini: la pantalla de voz invita a conectarlo y Ajustes muestra los pasos
await page.goto(BASE + '#/voz');
await page.waitForSelector('#hablar');
if (!(await page.textContent('main')).includes('Conectar Gemini paso a paso')) falla('Falta el aviso para conectar Gemini');
await page.click('a[href="#/ajustes?gemini"]');
await page.waitForSelector('#sec-gemini .pasos');
if (!(await page.textContent('#sec-gemini')).includes('Gemini aún no está conectado')) falla('Ajustes no indica que falta Gemini');
await page.fill('#clave', 'AIzaPRUEBA123');
await page.click('#g-clave');
await page.waitForSelector('#sec-gemini .estado-ia.ok');
if (await page.evaluate(() => localStorage.getItem('asistente-agrobiolquim-ia')) !== 'AIzaPRUEBA123') falla('No se guardó la clave');
if (out) await page.screenshot({ path: `${out}/voz-ajustes.png`, fullPage: true });

// 2. Botón de voz en la cabecera y dictado + Gemini → formulario de aplicación lleno
await page.click('.cab-voz');
await page.waitForSelector('#hablar');
await page.evaluate(() => { window.__dicho = 'registrar aplicación a José Pérez en el tomate con mancozeb dos kilos por caneca cada 8 días'; });
await page.click('#hablar');
await page.waitForSelector('.entendido');
if (await page.evaluate(() => window.__lang) !== 'es-EC') falla('El dictado no usa español de Ecuador');
if (!(await page.inputValue('#voz-texto')).startsWith('Registrar aplicación a José Pérez')) falla('No se transcribió lo dicho');
const pv = pedidos.at(-1);
if (!pv.systemInstruction.parts[0].text.includes('asistente de voz')) falla('No se usó el asistente de voz');
if (!pv.contents[0].parts[0].text.includes('José Pérez') || pv.contents[0].parts[0].text.includes('1712345678')) falla('El contexto debe llevar nombres y no cédulas');
if (!pv.generationConfig.responseSchema.properties.lote.properties.cultivo.enum.includes('Papa')) falla('Esquema sin cultivos');
if (out) await page.screenshot({ path: `${out}/voz-entendido.png`, fullPage: true });
await page.click('text=Abrir el formulario lleno');
await page.waitForSelector('.voz-aviso');
const f1 = await page.evaluate(() => { const f = document.querySelector('#f'); const r = [...document.querySelectorAll('#prods .prod')].map((p) => ({ ref: p.querySelector('[name=ref]').value, otro: p.querySelector('[name=otro]').value, v: p.querySelector('[name=dValor]').value, u: p.querySelector('[name=dUnidad]').value, b: p.querySelector('[name=dBase]').value, c: p.querySelector('[name=carencia]').value })); return { ag: f.elements.ag.value, lote: f.elements.lote.value, fecha: f.elements.fecha.value, frec: f.elements.frecuencia.value, prods: r }; });
if (f1.ag !== 'a1' || f1.lote !== 'l1' || f1.fecha !== '2026-12-11' || f1.frec !== 'semanal') falla('Aplicación mal llenada: ' + JSON.stringify(f1));
if (f1.prods[0].ref !== 'm:Mancozeb' || f1.prods[0].v !== '2' || f1.prods[0].u !== 'kg' || f1.prods[0].b !== '200L') falla('Producto 1 mal llenado: ' + JSON.stringify(f1.prods[0]));
if (f1.prods[1].ref !== 'x' || f1.prods[1].otro !== 'Fungi Nuevo' || f1.prods[1].b !== '20L' || f1.prods[1].c !== '7') falla('Producto 2 mal llenado: ' + JSON.stringify(f1.prods[1]));
if (!(await page.textContent('#mezcla')).includes('Mancozeb')) falla('No se calculó la mezcla');
if (out) await page.screenshot({ path: `${out}/voz-aplicacion.png`, fullPage: true });
await page.click('button[type=submit]');
await page.waitForURL(/#\/aplicacion\/[^n]/);
// El borrador se usa una sola vez
await page.goto(BASE + '#/aplicacion/nueva?voz=1');
await page.waitForSelector('#f');
if (await page.$('.voz-aviso')) falla('El borrador de voz se reutilizó');

// 3. Nuevo agricultor por voz
await page.goto(BASE + '#/voz');
await page.waitForSelector('#hablar');
await page.fill('#voz-texto', 'nuevo agricultor Juan Quishpe cédula 1712345679 con dos hectáreas de papa');
await page.click('#entender');
await page.click('text=Abrir el formulario lleno');
await page.waitForSelector('.voz-aviso');
const f2 = await page.evaluate(() => { const f = document.querySelector('#f'); return { n: f.elements.nombre.value, c: f.elements.cedula.value, cel: f.elements.celular.value, u: f.elements.ubicacion.value, cult: f.querySelector('[name=cultivo]').value, ext: f.querySelector('[name=extension]').value }; });
if (f2.n !== 'Juan Quishpe' || f2.c !== '1712345679' || f2.cel !== '0997654321' || f2.cult !== 'Papa' || f2.ext !== '2' || f2.u !== 'Cayambe') falla('Agricultor mal llenado: ' + JSON.stringify(f2));

// 4. Seguimiento por voz: el nombre mal dictado se encuentra igual
await page.goto(BASE + '#/voz');
await page.waitForSelector('#hablar');
await page.fill('#voz-texto', 'seguimiento de jose peres regular trips 20 por ciento');
await page.click('#entender');
await page.waitForSelector('.entendido');
await page.click('text=Abrir el formulario lleno');
await page.waitForSelector('.voz-aviso');
const f3 = await page.evaluate(() => { const f = document.querySelector('#f'); return { ag: f.elements.ag.value, e: f.elements.estado.value, et: f.elements.etapa.value, p: f.elements.problemas.value, i: f.elements.incidencia.value, o: f.elements.observaciones.value }; });
if (f3.ag !== 'a1' || f3.e !== 'Regular' || f3.et !== 'Floración' || f3.p !== 'trips' || f3.i !== '20' || f3.o !== 'Hojas plateadas') falla('Seguimiento mal llenado: ' + JSON.stringify(f3));

// 5. Micrófono en los campos: dictar en Observaciones agrega el texto
if (!(await page.$('.con-mic.area textarea[name=observaciones]'))) falla('Falta el micrófono en Observaciones');
await page.evaluate(() => { window.__dicho = 'también hay pulgón'; });
await page.click('.con-mic:has(textarea[name=observaciones]) .mic');
await page.waitForFunction(() => document.querySelector('[name=observaciones]').value.includes('pulgón'));
await page.click('.con-mic:has(textarea[name=observaciones]) .mic'); // parar
if (await page.inputValue('[name=observaciones]') !== 'Hojas plateadas también hay pulgón') falla('Dictado mal agregado: ' + await page.inputValue('[name=observaciones]'));
if (out) await page.screenshot({ path: `${out}/voz-seguimiento.png`, fullPage: true });
// En el buscador el dictado reemplaza y busca
await page.goto(BASE + '#/agricultores');
await page.waitForSelector('.con-mic input#q');
await page.evaluate(() => { window.__dicho = 'josé'; });
await page.click('.con-mic:has(#q) .mic');
await page.waitForSelector('#res .fila-ag');

// 6. Pregunta técnica: respuesta y lectura
await page.goto(BASE + '#/voz');
await page.waitForSelector('#hablar');
await page.click('.ejemplos summary');
await page.click('.ejemplo >> nth=3');
await page.waitForSelector('#respuesta-ia');
if (!(await page.textContent('#respuesta-ia')).includes('FRAC 40')) falla('No se mostró la respuesta');
if (!(await page.$('#leer'))) falla('Falta el botón para escuchar la respuesta');
if (out) await page.screenshot({ path: `${out}/voz-pregunta.png`, fullPage: true });

// 7. Abrir pantalla
await page.fill('#voz-texto', 'abrir el mapa');
await page.click('#entender');
await page.click('text=Ir a Mapa y ruta de visitas');
await page.waitForURL(/#\/mapa$/);

const reales = errores.filter((e) => !/tile\.openstreetmap|api\.open-meteo|Failed to load resource/.test(e));
if (reales.length) falla('Errores en la página: ' + reales.join(' | '));
await browser.close();
console.log('VOZ OK');
