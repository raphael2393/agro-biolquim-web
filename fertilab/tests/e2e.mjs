/* Prueba de punta a punta en navegador.
   Uso: python3 -m http.server 8766 --directory ..   y luego   node tests/e2e.mjs [carpeta-capturas] */
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE || 'http://localhost:8766/fertilab/';
const out = process.argv[2];
const browser = await chromium.launch();
const errores = [];
/* PDF de prueba con el formato típico de un laboratorio (tabla), generado por el propio navegador. */
const REPORTE = `<html><body style="font-family:Arial;font-size:12px;padding:30px">
<h2>LABORATORIO DE SUELOS, FOLIARES Y AGUAS</h2><p>REPORTE DE ANÁLISIS DE SUELO &nbsp; N° 8841</p>
<table style="width:100%"><tr><td>Propietario: Rosa Quishpe</td><td>Finca: El Rosal</td></tr><tr><td>Lote: 7</td><td>Cultivo: Maíz duro</td></tr><tr><td>Fecha de muestreo: 02/12/2026</td><td>Método: Olsen modificado</td></tr></table>
<table border="1" cellpadding="4" style="border-collapse:collapse;margin-top:16px;width:100%"><tr><th>Parámetro</th><th>Unidad</th><th>Resultado</th><th>Interpretación</th></tr>
${[['pH', '', '5,0', 'Ácido'], ['Materia orgánica', '%', '2,4', 'B'], ['Fósforo (P)', 'ppm', '6', 'B'], ['Azufre (S)', 'ppm', '14', 'M'], ['Potasio (K)', 'meq/100 g', '0,12', 'B'], ['Calcio (Ca)', 'meq/100 g', '2,1', 'B'],
  ['Magnesio (Mg)', 'meq/100 g', '0,35', 'MB'], ['Aluminio (Al)', 'meq/100 g', '1,6', ''], ['Zinc (Zn)', 'ppm', '1,4', 'B'], ['Cobre (Cu)', 'ppm', '2,2', 'M'], ['Hierro (Fe)', 'ppm', '95', 'A'], ['Manganeso (Mn)', 'ppm', '6', 'M'], ['Boro (B)', 'ppm', '0,4', 'B']]
  .map((f) => `<tr>${f.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></body></html>`;
const PDF = await (async () => { const p = await browser.newPage(); await p.setContent(REPORTE); const b = await p.pdf({ format: 'A4' }); await p.close(); return b; })();
const IA = { tipo: 'foliar', datos: { agricultor: 'Rosa Quishpe', cultivo: 'Maíz', fecha: '2026-12-02' }, valores: [{ parametro: 'n', matriz: 'foliar', valor: 2.3, unidad: '%', texto_original: 'N 2,3 %' }, { parametro: 'zn', matriz: 'foliar', valor: 12, unidad: 'mg/kg', texto_original: 'Zn 12' }], observaciones: [] };
for (const vista of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
  const ctx = await browser.newContext({ viewport: vista, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  page.on('dialog', (d) => d.accept());
  const tag = vista.width > 800 ? 'pc' : 'cel';
  await page.route('https://generativelanguage.googleapis.com/**', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(IA) }] } }] }) }));
  await page.goto(BASE);
  await page.getByRole('heading', { name: 'FertiLab' }).waitFor();
  if (!(await page.textContent('body')).includes('Ing. Agr. Rafael Patiño')) throw new Error('Falta la firma del autor');
  if (out) await page.screenshot({ path: `${out}/inicio-${tag}.png`, fullPage: true });
  await page.click('text=＋ Escribir el análisis');
  await page.click('#ejemplo');
  await page.getByRole('tab', { name: /suelo/ }).click();
  if (await page.inputValue('#f-ph') !== '5.1') throw new Error('No cargó el ejemplo');
  if (out) await page.screenshot({ path: `${out}/form-suelo-${tag}.png`, fullPage: true });
  await page.click('text=Interpretar y recomendar');
  await page.getByRole('heading', { name: 'Informe de interpretación' }).waitFor();
  const txt = await page.textContent('main');
  for (const s of ['Interpretación del suelo', 'Programa de fertilización', 'Diagnóstico foliar', 'Diagnóstico integrado', 'Programa foliar', 'Sulfato de potasio', 'Problema de absorción']) if (!txt.includes(s)) throw new Error(`Falta en el informe: ${s}`);
  await page.fill('[data-precio="dap"]', '42');
  if (!/\$/.test(await page.textContent('#costo-total'))) throw new Error('No calcula el costo');
  if (out) await page.screenshot({ path: `${out}/informe-${tag}.png`, fullPage: true });
  await page.click('text=Historial');
  await page.getByText('Ejemplo: Juan Pérez').first().waitFor();
  await page.click('text=Guía de muestreo');
  await page.getByText('Muestra foliar').first().waitFor();
  // Carga del PDF del laboratorio (lector local, sin internet)
  await page.goto(`${BASE}#/nuevo`);
  await page.setInputFiles('#archivo', { name: 'reporte.pdf', mimeType: 'application/pdf', buffer: PDF });
  await page.getByText('Revise lo que se leyó').waitFor({ timeout: 20000 });
  const filas = await page.locator('#revision tbody tr').count();
  if (filas < 13) throw new Error(`El lector encontró solo ${filas} valores del PDF`);
  if (await page.inputValue('#revision tbody tr:nth-child(5) input[data-val]') !== '0,12') throw new Error('Potasio mal leído');
  if (out) await page.screenshot({ path: `${out}/carga-${tag}.png`, fullPage: true });
  await page.click('#usar-interpretar');
  await page.getByRole('heading', { name: 'Informe de interpretación' }).waitFor();
  const inf = await page.textContent('main');
  for (const s of ['Rosa Quishpe', 'Maíz duro', 'Encalado', 'Plan de manejo nutricional', 'Índice de fertilidad', 'Metas para el próximo análisis', 'Complemento Agro Biolquim', 'Alternativa con fórmula completa', 'Mejores moléculas del mercado', 'Químicos ecuatorianos']) if (!inf.includes(s)) throw new Error(`Falta tras cargar el PDF: ${s}`);
  if (out) await page.screenshot({ path: `${out}/plan-${tag}.png`, fullPage: true });
  // Selector de mercado: químicos ecuatorianos / colombianos
  await page.getByRole('heading', { name: 'Mejores moléculas del mercado' }).waitFor();
  await page.click('[data-pais="Colombia"]');
  await page.getByText('Químicos colombianos:').waitFor();
  if (!(await page.textContent('main')).includes('ICA')) throw new Error('No cambió al mercado colombiano');
  if (out) await page.locator('h2#mercado + .acciones + p + .tabla-cont').screenshot({ path: `${out}/mercado-${tag}.png` });
  // Segundo análisis del mismo lote → evolución
  await page.click('#seguimiento');
  await page.setInputFiles('#archivo', { name: 'reporte.pdf', mimeType: 'application/pdf', buffer: PDF });
  await page.getByText('Revise lo que se leyó').waitFor({ timeout: 20000 });
  await page.fill('#revision tbody tr:nth-child(1) input[data-val]', '5,9');
  await page.click('#usar-interpretar');
  await page.getByRole('heading', { name: /Evolución del lote/ }).waitFor();
  const filaPH = await page.locator('h2:has-text("Evolución del lote") + p + .tabla-cont tbody tr').first().textContent();
  if (!/5,9\s*mejora/.test(filaPH.replace(/[↑↓→●]/g, '').replace(/\s+/g, ' '))) throw new Error(`La evolución no marca la mejora del pH: ${filaPH}`);
  if (out) await page.locator('h2:has-text("Evolución del lote") + p + .tabla-cont').screenshot({ path: `${out}/evolucion-${tag}.png` });
  // Foto leída con IA (respuesta simulada)
  await page.goto(`${BASE}#/ajustes`);
  await page.fill('#clave', 'clave-de-prueba'); await page.click('#guardar-ia');
  await page.goto(`${BASE}#/nuevo`);
  await page.setInputFiles('#archivo', { name: 'foto.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64') });
  await page.getByText('Revise lo que se leyó · IA').waitFor({ timeout: 10000 });
  await page.click('#usar');
  await page.getByRole('tab', { name: /foliar/ }).waitFor();
  if (await page.inputValue('#f-Zn') !== '12') throw new Error('No pasó el valor leído por IA al formulario');
  // Papa: potasio escrito en ppm sin marcar la unidad (antes salía «dudoso»), labores, sanidad y PDF
  const PAPA = { id: 'papa1', creado: '2026-12-15T10:00:00Z', entrada: { datos: { agricultor: 'Luis Chicaiza', finca: 'San José', lote: 'Lote 2', cultivo: 'papa', variedad: 'Superchola', rend: 35, area: 2, pais: 'Ecuador', fecha: '2026-12-01', inicio: '2027-01-10', metodo: 'olsen', tipoSuelo: 'andisol' }, suelo: { ph: '5,3', mo: '7', p: '14', k: '120', ca: '4,2', mg: '0,8', al: '0,5' }, foliar: {}, unidades: {}, opciones: {} } };
  await page.evaluate((r) => localStorage.setItem('fertilab.analisis', JSON.stringify([r])), PAPA);
  await page.goto(`${BASE}#/informe/papa1`);
  await page.getByRole('heading', { name: 'Sanidad y desinfección de semilla' }).waitFor();
  const tp = await page.textContent('main');
  for (const x of ['Retape (30 días)', 'Alzada de tierra (60 días', 'Aporque (120 días', 'día 120', 'Corregido automáticamente: Potasio 120', 'Sarna polvosa', 'Spongospora subterranea', 'Rhizoctonia', 'Nematodos', 'Polilla guatemalteca', 'Fluazinam', 'Luffy', 'Lorfos', 'Incipio', 'Sanidad: Desinfección de semilla']) if (!tp.includes(x)) throw new Error(`Falta en el informe de papa: ${x}`);
  if (/Antes de aplicar, revise|dato\(s\) dudoso/i.test(tp) || await page.locator('.avisos li.error').count()) throw new Error('El informe de papa sigue marcando datos dudosos');
  if (out) await page.locator('h2#sanidad').screenshot({ path: `${out}/sanidad-tit-${tag}.png` });
  if (out) await page.locator('.tarjeta.san').first().screenshot({ path: `${out}/sanidad-${tag}.png` });
  const [descarga] = await Promise.all([page.waitForEvent('download'), page.click('#pdf')]);
  if (!/^FertiLab_Papa_Lote-2_2026-12-01\.pdf$/.test(descarga.suggestedFilename())) throw new Error(`Nombre de PDF: ${descarga.suggestedFilename()}`);
  const dir = mkdtempSync(join(tmpdir(), 'fl-')); const ruta = join(dir, 'plan.pdf'); await descarga.saveAs(ruta);
  if (out) writeFileSync(`${out}/plan-papa-${tag}.pdf`, await (await import('node:fs/promises')).readFile(ruta));
  const tpdf = execFileSync('pdftotext', ['-layout', ruta, '-'], { encoding: 'utf8' });
  for (const x of ['FertiLab', 'Creada por Ing. Agr. Rafael Patiño', 'Luis Chicaiza', 'Plan de fertilización por labor', 'Retape (30 días)', 'Alzada de tierra', 'Aporque (120 días', 'Desinfección de semilla', 'Fluazinam', 'Agro Biolquim', 'Polilla guatemalteca', 'Calendario del plan', 'Recibí conforme', 'P2O5']) if (!tpdf.includes(x)) throw new Error(`Falta en el PDF: ${x}`);
  // Tomate bajo invernadero y maíz: programa sanitario con alertas del análisis
  await page.evaluate(() => localStorage.setItem('fertilab.analisis', JSON.stringify([
    { id: 'tom1', creado: '2026-12-15T10:00:00Z', entrada: { datos: { agricultor: 'Prueba', lote: 'Invernadero 1', cultivo: 'tomate_inv', rend: 150, area: 0.2, pais: 'Colombia', inicio: '2027-02-01' }, suelo: { ph: '5,6', ca: '2', k: '1,2', mg: '1', ce: '3,4' }, foliar: {}, unidades: {}, opciones: {} } },
    { id: 'mai1', creado: '2026-12-15T10:00:00Z', entrada: { datos: { agricultor: 'Prueba', lote: 'Lote 5', cultivo: 'maiz', rend: 9, area: 3, pais: 'Ecuador', inicio: '2027-01-05' }, suelo: { ph: '5,8', k: '0,12', ca: '4', mg: '1' }, foliar: {}, unidades: {}, opciones: {} } }])));
  await page.goto(`${BASE}#/informe/tom1`);
  await page.getByRole('heading', { name: /Sanidad.*Tomate bajo invernadero/ }).waitFor();
  const tt = await page.textContent('main');
  for (const x of ['Lo que dice su análisis sobre la sanidad', 'pudrición apical', 'Tuta absoluta', 'Oxatiapiprolina', 'Preparación del invernadero', 'la mejor', 'kg/ha por semana', 'Fertirriego: 20 semanas', 'Corrección con el portafolio Futureco Bioscience', 'Nutristim Ca', 'NoFly', 'Programa Futureco por etapa del cultivo (Colombia)', 'Frudestim', 'Citogrower', 'Botamisol Pro 80', 'ImproRoot', 'Cromaliv', 'Solar Protect', 'corrige', 'preventivo']) if (!tt.includes(x)) throw new Error(`Falta en tomate: ${x}`);
  if (out) await page.locator('.alerta-san').screenshot({ path: `${out}/tomate-alertas-${tag}.png` });
  if (out) await page.locator('h2#programa-futureco').screenshot({ path: `${out}/programa-tit-${tag}.png` });
  if (out) await page.locator('h2#programa-futureco ~ .tarjeta.san').nth(2).screenshot({ path: `${out}/programa-flor-${tag}.png` });
  if (out) await page.locator('.tarjeta.san').nth(5).screenshot({ path: `${out}/tomate-llenado-${tag}.png` });
  const [dt] = await Promise.all([page.waitForEvent('download'), page.click('#pdf')]);
  const rt = join(mkdtempSync(join(tmpdir(), 'fl-')), 't.pdf'); await dt.saveAs(rt);
  if (out) writeFileSync(`${out}/plan-tomate-${tag}.pdf`, await (await import('node:fs/promises')).readFile(rt));
  const tpt = execFileSync('pdftotext', ['-layout', rt, '-'], { encoding: 'utf8' });
  for (const x of ['Tomate bajo invernadero', 'LA MEJOR', 'Tuta absoluta', 'pudrición apical', 'Futureco Bioscience', 'Nutristim Ca', 'Programa Futureco por etapa', 'Frudestim', 'Citogrower', 'PREVENTIVO', 'CORRIGE']) if (!tpt.includes(x)) throw new Error(`Falta en el PDF de tomate: ${x}`);
  await page.goto(`${BASE}#/informe/mai1`);
  await page.getByRole('heading', { name: /Sanidad.*Maíz/ }).waitFor();
  const tm = await page.textContent('main');
  for (const x of ['Gusano cogollero', '20% de plantas con daño fresco', 'pudrición de tallo', 'Pyrazol Pro', 'Floración (VT–R1', 'Programa Futureco por etapa del cultivo (Ecuador)', 'Vitalem Active Zn', 'Botamisol Pro 80']) if (!tm.includes(x)) throw new Error(`Falta en maíz: ${x}`);
  if (out) await page.locator('.tarjeta.san').nth(4).screenshot({ path: `${out}/maiz-v8-${tag}.png` });
  // Catálogo completo Futureco
  await page.goto(`${BASE}#/futureco/Colombia`);
  await page.getByRole('heading', { name: 'Portafolio Futureco Bioscience' }).waitFor();
  const nf = await page.locator('#catFut tr.fila-cat').count();
  if (nf !== 64) throw new Error(`El catálogo tiene ${nf} productos`);
  const tc = await page.textContent('main');
  for (const x of ['Nutristim Active Zn', 'Vitalem Active Zn', 'Frudestim', 'Citogrower', 'Botamisol 45', 'ImproRoot', 'Solar Protect', 'Nutristim Ca', 'Vitalem Ca']) if (!tc.includes(x)) throw new Error(`Falta en el catálogo: ${x}`);
  await page.fill('#buscaFut', 'cuaje');
  const vis = await page.locator('#catFut tr.fila-cat:not([hidden])').count();
  if (!(vis > 0 && vis < 64)) throw new Error(`Búsqueda del catálogo: ${vis}`);
  if (out) await page.screenshot({ path: `${out}/catalogo-${tag}.png` });
  await ctx.close();
}
await browser.close();
if (errores.length) { console.error(errores); process.exit(1); }
console.log('e2e OK');
