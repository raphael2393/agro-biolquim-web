/* Prueba de punta a punta en navegador.
   Uso: python3 -m http.server 8766 --directory ..   y luego   node tests/e2e.mjs [carpeta-capturas] */
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE || 'http://localhost:8766/fertilab/';
const out = process.argv[2];
const browser = await chromium.launch();
const errores = [];
for (const vista of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
  const ctx = await browser.newContext({ viewport: vista, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  page.on('dialog', (d) => d.accept());
  const tag = vista.width > 800 ? 'pc' : 'cel';
  await page.goto(BASE);
  await page.getByRole('heading', { name: 'FertiLab' }).waitFor();
  if (!(await page.textContent('body')).includes('Ing. Agr. Rafael Patiño')) throw new Error('Falta la firma del autor');
  if (out) await page.screenshot({ path: `${out}/inicio-${tag}.png`, fullPage: true });
  await page.click('text=＋ Nuevo análisis');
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
  await ctx.close();
}
await browser.close();
if (errores.length) { console.error(errores); process.exit(1); }
console.log('e2e OK');
