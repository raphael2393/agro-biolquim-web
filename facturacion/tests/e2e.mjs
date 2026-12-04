// Prueba de extremo a extremo en Chromium (computador y celular).
// Requiere el sitio servido en BASE (por defecto http://127.0.0.1:8765/facturacion/) y pdftotext.
//   python3 -m http.server 8765   (desde la raíz del repositorio)
//   node facturacion/tests/e2e.mjs [carpeta-de-salida]
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const { chromium, devices } = createRequire(import.meta.url)('playwright');

const BASE = process.env.BASE || 'http://127.0.0.1:8765/facturacion/';
const OUT = process.argv[2] || './e2e-salida';
mkdirSync(OUT, { recursive: true });
const pdfTexto = (f) => execFileSync('pdftotext', ['-layout', f, '-'], { encoding: 'utf8' });
const pdfPaginas = (f) => Number(execFileSync('pdfinfo', [f], { encoding: 'utf8' }).match(/Pages:\s+(\d+)/)[1]);
const paso = (m) => console.log('✔', m);

async function nuevoContexto(browser, opciones = {}) {
  const ctx = await browser.newContext({ acceptDownloads: true, ...opciones });
  const page = await ctx.newPage();
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.stack || e.message));
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  page.on('dialog', (d) => d.accept());
  return { ctx, page, errores };
}

async function elegirCliente(page, q) {
  await page.fill('#cliente-sel [data-q]', q);
  await page.click('#cliente-sel .sugerencias button');
}

async function guardarYDescargar(page, nombre) {
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#guardar-pdf')]);
  const ruta = `${OUT}/${nombre}`;
  await dl.saveAs(ruta);
  await page.waitForURL(/#\/doc\//);
  return ruta;
}

const browser = await chromium.launch();
try {
  /* ======================= COMPUTADOR ======================= */
  const { ctx, page, errores } = await nuevoContexto(browser, { viewport: { width: 1366, height: 900 } });
  await page.goto(BASE);
  await page.waitForSelector('.tarjetas');
  assert.match(await page.textContent('.resumen'), /N\.º 10000/);
  await page.screenshot({ path: `${OUT}/01-inicio.png` });
  paso('inicio');

  // Cliente nuevo y detección de duplicado
  await page.goto(BASE + '#/clientes');
  await page.click('#nuevo-cliente');
  await page.fill('.modal [data-k="nombre"]', 'Finca El Roble S.A.S.');
  await page.selectOption('.modal [data-k="tipoId"]', 'NIT');
  await page.fill('.modal [data-k="numId"]', '901.234.567-1');
  await page.fill('.modal [data-k="celular"]', '3001112233');
  await page.fill('.modal [data-k="ciudad"]', 'Rionegro');
  await page.fill('.modal [data-k="region"]', 'Antioquia');
  await page.fill('.modal [data-k="lugarEntrega"]', 'Vereda La Mosca');
  await page.click('.modal button.primario');
  await page.waitForSelector('.modal', { state: 'detached' });
  await page.click('#nuevo-cliente');
  await page.fill('.modal [data-k="nombre"]', 'Otro nombre');
  await page.fill('.modal [data-k="numId"]', '9012345671');
  await page.click('.modal button.primario');
  assert.match(await page.textContent('.modal [data-msg]'), /Ya existe un cliente/);
  await page.click('.modal [data-cerrar]');
  await page.fill('#q-clientes', '901234');
  assert.equal(await page.locator('#lista-clientes .fila-card').count(), 1);
  paso('clientes y duplicados');

  // Precio de catálogo e IVA por país
  await page.goto(BASE + '#/productos');
  await page.locator('tr', { hasText: 'VitalHumic K-3' }).locator('[data-editar]').click();
  await page.fill('.modal [data-k="presentacion"]', '1 L');
  await page.fill('.modal [data-k="precios.CO-COP"]', '85000');
  await page.selectOption('.modal [data-k="impuesto.CO.tipo"]', 'gravado');
  await page.fill('.modal [data-k="impuesto.CO.tarifa"]', '19');
  await page.click('.modal button.primario');
  await page.waitForSelector('.modal', { state: 'detached', timeout: 5000 }).catch(async (e) => {
    throw new Error('Producto no guardado: ' + (await page.textContent('.modal [data-msg]')));
  });
  assert.match(await page.textContent('#lista-productos'), /\$ 85\.000 COP/);
  paso('catálogo');

  // Venta Colombia
  await page.goto(BASE + '#/nuevo/venta-CO');
  await elegirCliente(page, 'Roble');
  await page.selectOption('[data-k="items.0.productoId"]', { label: 'VitalHumic K-3 (1 L)' });
  await page.fill('[data-k="items.0.cantidad"]', '3');
  await page.fill('[data-k="items.0.descuento"]', '10');
  await page.click('[data-accion="agregar"]');
  await page.fill('[data-k="items.1.descripcion"]', 'Asesoría técnica en campo');
  await page.fill('[data-k="items.1.precio"]', '120000');
  await page.selectOption('[data-k="items.1.impuesto.tipo"]', 'excluido');
  await page.fill('[data-k="observaciones"]', 'Entrega en finca.');
  await page.waitForTimeout(300);
  // 3 × 85.000 = 255.000 − 10 % = 229.500; IVA 19 % = 43.605; + 120.000 excluido = 393.105
  assert.match(await page.textContent('#resumen-total'), /\$ 393\.105 COP/);
  await page.screenshot({ path: `${OUT}/02-venta-co-editor.png`, fullPage: false });
  const pdfCO = await guardarYDescargar(page, 'venta-co.pdf');
  let t = pdfTexto(pdfCO);
  for (const s of ['AGROBIOLQUIM', 'Biotecnología agrícola avanzada', 'N.º 10000', '1085636585-7', 'Finca El Roble', '393.105', 'Base excluida', 'IVA 19 %', 'AGB-V-10000-CO', 'Página 1 de 1', 'DIAN'])
    assert.ok(t.includes(s), `PDF venta CO debe contener "${s}"`);
  assert.ok(t.includes('LT-00001'), 'PDF venta CO debe contener el lote LT-00001');
  assert.ok(t.includes('Escanee para ver el documento'), 'PDF con código QR');
  await page.screenshot({ path: `${OUT}/03-venta-co-visor.png`, fullPage: true });
  paso('venta Colombia + PDF');

  // El enlace del QR abre el documento
  const enlaceQR = await page.getAttribute('#b-qr', 'href');
  assert.match(enlaceQR, /\/facturacion\/ver\.html#z/);
  const visor = await ctx.newPage();
  await visor.goto(enlaceQR);
  await visor.waitForSelector('.hoja');
  const tv = await visor.textContent('.hoja');
  for (const s of ['N.º 10000', 'LT-00001', 'Finca El Roble', '393.105', 'VitalHumic K-3']) assert.ok(tv.includes(s), `el visor del QR debe mostrar "${s}"`);
  await visor.screenshot({ path: `${OUT}/03b-visor-qr.png`, fullPage: true });
  await visor.close();
  writeFileSync(`${OUT}/qr-venta-co.txt`, enlaceQR);
  paso('QR abre la factura');

  // Editar sin cambiar el número
  const urlDoc = page.url();
  await page.click('a:has-text("Editar")');
  await page.fill('[data-k="observaciones"]', 'Entrega en finca. Editado.');
  await page.click('#guardar');
  await page.waitForURL(urlDoc);
  assert.match(await page.textContent('h1'), /N\.º 10000/);
  paso('edición conserva el número');

  // Venta Ecuador en COP: el emisor sigue siendo Ecuador
  await page.goto(BASE + '#/nuevo/venta-EC');
  await page.selectOption('[data-k="moneda"]', 'COP');
  await page.click('#cliente-sel [data-nuevo]');
  await page.fill('.modal [data-k="nombre"]', 'Agrícola Tabacundo Cía. Ltda.');
  await page.selectOption('.modal [data-k="tipoId"]', 'RUC');
  await page.fill('.modal [data-k="numId"]', '1790011223001');
  await page.selectOption('.modal [data-k="pais"]', 'EC');
  await page.click('.modal button.primario');
  await page.waitForSelector('.cliente-elegido');
  await page.fill('[data-k="items.0.descripcion"]', 'HumiRoot');
  await page.fill('[data-k="items.0.cantidad"]', '2');
  await page.fill('[data-k="items.0.precio"]', '50000');
  const pdfEC = await guardarYDescargar(page, 'venta-ec-cop.pdf');
  t = pdfTexto(pdfEC);
  for (const s of ['N.º 10001', 'LT-00002', 'Rafael Patiño', '0959432050', 'Pesos colombianos (COP)', 'Ecuador', 'SRI', '100.000 COP']) assert.ok(t.includes(s), `PDF venta EC debe contener "${s}"`);
  assert.ok(!t.includes('1085636585-7'), 'el NIT colombiano no debe aparecer en el documento de Ecuador');
  paso('venta Ecuador en COP');

  // Venta de plantas con trazabilidad
  await page.goto(BASE + '#/nuevo/plantas');
  await elegirCliente(page, 'Tabacundo');
  await page.fill('[data-k="items.0.variedad"]', 'Pietro');
  await page.selectOption('[data-k="items.0.propagacion"]', 'injertada');
  await page.selectOption('[data-k="items.0.ejes"]', '2');
  await page.fill('[data-k="items.0.portainjerto"]', 'Maxifort');
  await page.fill('[data-k="items.0.cantidad"]', '1000');
  await page.fill('[data-k="items.0.precio"]', '0.45');
  await page.fill('[data-k="items.0.loteProduccion"]', 'LP-2026-11');
  await page.fill('[data-k="items.0.proveedorSemilla"]', 'Semillas Andinas');
  await page.fill('[data-k="items.0.loteSemilla"]', 'S-778');
  await page.fill('[data-k="items.0.fechaSiembra"]', '2026-09-20');
  await page.fill('[data-k="items.0.fechaInjerto"]', '2026-10-05');
  await page.click('[data-accion="agregar"]');
  await page.fill('[data-k="items.1.variedad"]', 'Eterei');
  await page.fill('[data-k="items.1.cantidad"]', '500');
  await page.fill('[data-k="items.1.precio"]', '0.30');
  await page.fill('[data-k="items.1.descuento"]', '5');
  await page.fill('[data-k="trazabilidad.destino"]', 'Cayambe, Pichincha');
  await page.fill('[data-k="trazabilidad.fechaEntrega"]', '2026-12-01');
  await page.fill('[data-k="trazabilidad.transportista"]', 'Transportes Norte');
  await page.fill('[data-k="trazabilidad.placa"]', 'PBA-1234');
  await page.fill('[data-k="trazabilidad.condicion"]', 'Plantas sanas, sustrato húmedo.');
  await page.waitForTimeout(300);
  // 1000 × 0,45 = 450 ; 500 × 0,30 = 150 − 5 % = 142,50 ; total 592,50
  assert.match(await page.textContent('#resumen-total'), /US\$ 592\.50/);
  const pdfPl = await guardarYDescargar(page, 'venta-plantas.pdf');
  t = pdfTexto(pdfPl);
  for (const s of ['N.º 10002', 'LT-00003', 'ANEXO DE TRAZABILIDAD', 'Maxifort', 'LP-2026-11', 'PBA-1234', '72 días', 'doble eje']) assert.ok(t.includes(s), `PDF plantas debe contener "${s}"`);
  const np = pdfPaginas(pdfPl);
  assert.ok(np >= 2 && t.includes(`Página ${np} de ${np}`), `páginas numeradas (${np})`);
  await page.screenshot({ path: `${OUT}/04-plantas-visor.png`, fullPage: true });
  paso('venta de plantas + anexo');

  // Recibo de anticipo Ecuador en COP con porcentaje
  await page.goto(BASE + '#/nuevo/anticipo');
  await page.selectOption('[data-k="moneda"]', 'COP');
  await elegirCliente(page, 'Roble');
  await page.fill('[data-k="referenciaPedido"]', 'PED-88');
  await page.fill('[data-k="inicioProduccion"]', '2026-12-10');
  await page.fill('[data-k="items.0.variedad"]', 'Pietro');
  await page.fill('[data-k="items.0.cantidad"]', '2000');
  await page.fill('[data-k="items.0.precio"]', '900');
  await page.click('[data-accion="agregar"]');
  await page.fill('[data-k="items.1.variedad"]', 'Eterei');
  await page.selectOption('[data-k="items.1.propagacion"]', 'injertada');
  await page.fill('[data-k="items.1.cantidad"]', '1000');
  await page.fill('[data-k="items.1.precio"]', '2500');
  await page.fill('[data-k="items.1.descuento"]', '10');
  await page.selectOption('[data-k="anticipo.modo"]', 'pct');
  await page.fill('[data-k="anticipo.valor"]', '40');
  await page.fill('[data-k="referenciaPago"]', 'TRX-5521');
  await page.waitForTimeout(300);
  // 1.800.000 + 2.250.000 = 4.050.000 ; abono 40 % = 1.620.000 ; saldo 2.430.000
  const res = await page.textContent('#resumen-total');
  assert.match(res, /4\.050\.000/);
  assert.match(res, /1\.620\.000/);
  assert.match(res, /2\.430\.000/);
  const entregas = await page.textContent('[data-entregas]');
  assert.match(entregas, /09\/01\/2027/); // franca 1 eje: 30 días
  assert.match(entregas, /18\/02\/2027/); // injertada: 70 días → completa
  await page.screenshot({ path: `${OUT}/05-anticipo-editor.png` });
  const pdfAnt = await guardarYDescargar(page, 'anticipo.pdf');
  t = pdfTexto(pdfAnt);
  for (const s of ['ANT-10000', 'Ing. Rafael Patiño Ortega', 'Tabacundo, Pichincha, Ecuador', 'Calle Sucre 123 (dato de ejemplo)', 'ING. Agr. Rafael Patiño', 'Firma del cliente', '1.620.000', '2.430.000', 'Abono recibido (40 %)', 'TRX-5521', '18 de febrero de 2027', 'no constituyen una firma electrónica'])
    assert.ok(t.includes(s), `PDF anticipo debe contener "${s}"`);
  await page.screenshot({ path: `${OUT}/06-anticipo-visor.png`, fullPage: true });
  paso('recibo de anticipo + PDF');

  // Validación: abono mayor que el total
  await page.goto(BASE + '#/nuevo/anticipo');
  await elegirCliente(page, 'Roble');
  await page.fill('[data-k="items.0.cantidad"]', '10');
  await page.fill('[data-k="items.0.precio"]', '1');
  await page.fill('[data-k="anticipo.valor"]', '11');
  await page.click('#guardar');
  assert.match(await page.textContent('#errores'), /no puede superar el total/);
  paso('validación del abono');

  // Historial
  await page.goto(BASE + '#/historial');
  await page.fill('#filtros [name="q"]', 'ANT-10000');
  await page.waitForTimeout(100);
  assert.equal(await page.locator('#lista-docs tbody tr').count(), 1);
  await page.fill('#filtros [name="q"]', '');
  await page.waitForTimeout(100);
  const acum = await page.textContent('#acumulados');
  assert.match(acum, /Abonos: \$ 1\.620\.000 COP/);
  assert.match(acum, /Ventas: US\$ 592\.50/);
  await page.screenshot({ path: `${OUT}/07-historial.png`, fullPage: true });
  paso('historial y acumulados por moneda');

  // Respaldo
  await page.goto(BASE + '#/respaldos');
  const [bk] = await Promise.all([page.waitForEvent('download'), page.click('#exportar')]);
  await bk.saveAs(`${OUT}/respaldo.json`);
  paso('respaldo exportado');

  // Demostración separada
  await page.goto(BASE + '#/');
  await page.click('#entrar-demo');
  await page.waitForSelector('#banda-demo:not([hidden])');
  await page.goto(BASE + '#/nuevo/venta-CO');
  await elegirCliente(page, 'DEMO');
  await page.fill('[data-k="items.0.descripcion"]', 'Producto demo');
  await page.fill('[data-k="items.0.precio"]', '1000');
  await page.click('#guardar');
  await page.waitForURL(/#\/doc\//);
  assert.match(await page.textContent('.hoja'), /DEMOSTRACIÓN/);
  await page.click('#salir-demo');
  await page.waitForSelector('#banda-demo[hidden]', { state: 'attached' });
  await page.goto(BASE + '#/historial');
  assert.equal(await page.locator('#lista-docs tbody tr').count(), 4);
  paso('demostración no altera los datos reales');

  // Persistencia tras recargar
  await page.reload();
  await page.goto(BASE + '#/clientes');
  assert.equal(await page.locator('#lista-clientes .fila-card').count(), 2);
  paso('persistencia');

  // Anular
  await page.goto(BASE + '#/historial');
  await page.click('#lista-docs a:has-text("N.º 10001")');
  await page.click('#b-anular');
  await page.click('.modal [data-si]');
  await page.waitForSelector('.hoja.anulado');
  paso('anulación');

  assert.deepEqual(errores, [], 'sin errores en la consola');
  await ctx.close();

  /* ======================= CELULAR ======================= */
  const m = await nuevoContexto(browser, { ...devices['Pixel 7'] });
  await m.page.goto(BASE);
  await m.page.waitForSelector('.tarjetas');
  await m.page.screenshot({ path: `${OUT}/m1-inicio.png` });
  await m.page.click('#menu-btn');
  await m.page.screenshot({ path: `${OUT}/m2-menu.png` });
  await m.page.click('#nav a[data-r="anticipo"]');
  await m.page.click('#cliente-sel [data-nuevo]');
  await m.page.fill('.modal [data-k="nombre"]', 'Productor Móvil');
  await m.page.fill('.modal [data-k="numId"]', '1712345678');
  await m.page.click('.modal button.primario');
  await m.page.waitForSelector('.cliente-elegido');
  await m.page.fill('[data-k="items.0.cantidad"]', '300');
  await m.page.fill('[data-k="items.0.precio"]', '0.5');
  await m.page.fill('[data-k="anticipo.valor"]', '50');
  await m.page.screenshot({ path: `${OUT}/m3-anticipo-form.png`, fullPage: true });
  await m.page.click('[data-pest="vista"]');
  await m.page.screenshot({ path: `${OUT}/m4-anticipo-vista.png`, fullPage: true });
  const [mdl] = await Promise.all([m.page.waitForEvent('download'), m.page.click('#guardar-pdf')]);
  await mdl.saveAs(`${OUT}/movil-anticipo.pdf`);
  t = pdfTexto(`${OUT}/movil-anticipo.pdf`);
  assert.ok(t.includes('ANT-10000') && t.includes('US$ 100.00'), 'PDF desde el celular');
  await m.page.waitForURL(/#\/doc\//);
  await m.page.screenshot({ path: `${OUT}/m5-visor.png`, fullPage: true });
  const anchoDoc = await m.page.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(anchoDoc <= 412 + 1, `sin desbordamiento horizontal (${anchoDoc}px)`);
  assert.deepEqual(m.errores, []);
  paso('celular: anticipo, vista previa y PDF');
  await m.ctx.close();
} finally {
  await browser.close();
}
console.log('\nTodas las pruebas de extremo a extremo pasaron.');
