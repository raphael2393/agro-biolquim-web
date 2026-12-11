/* Receta de aplicación en PDF (jsPDF + AutoTable, incluidos en /vendor: funcionan sin internet). */
import { cargarRecurso, compartirArchivo } from './ui.js';
import { fechaLarga, fechaCorta } from './calc.js';
import { fmt, medible } from './agro.js';

const VERDE = [11, 74, 44], VERDE_CLARO = [232, 242, 234], DORADO = [176, 132, 36], GRIS = [90, 98, 94], ROJO = [170, 30, 30];
const M = 14;

/* Las fuentes estándar del PDF usan Latin-1: se cambian los signos que no admite. */
export const limpiar = (s) => String(s ?? '')
  .replace(/[—–]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/…/g, '...').replace(/[\u202f\u2009]/g, ' ')
  .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '').trim();

let logoCache = null;
async function logo() {
  if (logoCache) return logoCache;
  const b = await (await fetch('img/logo.png')).blob();
  logoCache = await new Promise((ok, mal) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = mal; fr.readAsDataURL(b); });
  return logoCache;
}

export async function receta(d) {
  await cargarRecurso('vendor/jspdf.umd.min.js');
  await cargarRecurso('vendor/jspdf.plugin.autotable.min.js');
  const { jsPDF } = globalThis.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'letter' });
  const autoTable = (o) => (doc.autoTable ? doc.autoTable(o) : (globalThis.jspdf_autotable?.autoTable || globalThis.autoTable)(doc, o));
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), ancho = W - M * 2;
  const L = limpiar;
  const { apl, ag, ingeniero: ing } = d;
  let y = 12;

  // Encabezado
  try { doc.addImage(await logo(), 'PNG', M, y - 2, 22, 22); } catch { /* sin logo */ }
  doc.setTextColor(...VERDE); doc.setFont('helvetica', 'bold'); doc.setFontSize(17);
  doc.text('RECETA DE APLICACIÓN', M + 26, y + 6);
  doc.setFontSize(10); doc.setFont('helvetica', 'normal'); doc.setTextColor(...GRIS);
  doc.text(L(`Asistente Agrobiolquim - ${fechaLarga(apl.fecha)}`), M + 26, y + 12);
  if (ing) doc.text(L(`${ing.titulo || ''} ${ing.nombre}${ing.celular ? ' - Cel. ' + ing.celular : ''}`), M + 26, y + 17);
  y += 24;
  doc.setDrawColor(...DORADO); doc.setLineWidth(0.8); doc.line(M, y, W - M, y); y += 4;

  // Datos del agricultor y del lote
  const g = ag?.gps ? `${ag.gps.lat.toFixed(5)}, ${ag.gps.lng.toFixed(5)}` : '';
  autoTable({
    startY: y, margin: { left: M, right: M }, theme: 'plain', styles: { fontSize: 9.5, cellPadding: 1.2, textColor: [30, 30, 30] },
    columnStyles: { 0: { fontStyle: 'bold', textColor: VERDE, cellWidth: 30 }, 2: { fontStyle: 'bold', textColor: VERDE, cellWidth: 26 } },
    body: [
      ['Agricultor', L(ag?.nombre), 'Cédula', L(ag?.cedula)],
      ['Celular', L(ag?.celular || '-'), 'Ubicación', L([ag?.ubicacion, ag?.pais].filter(Boolean).join(', ') || '-')],
      ['Cultivo / lote', L(d.loteTexto), 'GPS', L(g || '-')],
      ['Labor', L(d.tipo + (d.problema ? ' - ' + d.problema : '')), 'Área', apl.area ? `${fmt(apl.area)} ha` : '-'],
    ],
  });
  y = doc.lastAutoTable.finalY + 4;

  // Agua y mezcla
  const m = d.mezcla;
  doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(...VERDE);
  doc.text('Preparación de la mezcla', M, y + 3); y += 5;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(30, 30, 30);
  const agua = m.agua ? `Agua total: ${fmt(m.agua, 0)} L${apl.aguaHa ? ` (${fmt(apl.aguaHa, 0)} L/ha)` : ''}${m.tanques ? ` - ${m.tanques} bomba(s) de ${fmt(m.aguaPorTanque, 0)} L` : ''}` : 'Agua: según calibración del equipo';
  doc.text(L(agua), M, y + 3); y += 5;
  autoTable({
    startY: y, margin: { left: M, right: M }, styles: { fontSize: 9, cellPadding: 1.6, valign: 'middle' },
    headStyles: { fillColor: VERDE, textColor: 255, fontStyle: 'bold' }, alternateRowStyles: { fillColor: VERDE_CLARO },
    head: [['Producto', 'Ingrediente activo / grupo', 'Dosis', 'Por bomba', 'Total a llevar', 'Carencia']],
    body: (apl.productos || []).map((p, i) => {
      const r = m.productos[i] || {};
      return [L(p.nombre), L([p.ingrediente, (p.grupos || []).join(' ')].filter(Boolean).join(' - ') || '-'), L(p.dosis || 'Según etiqueta'),
        r.porTanque ? L(`${fmt(r.porTanque.cantidad, 1)} ${r.porTanque.unidad}`) : '-', r.total != null ? L(`${fmt(medible(r.total, r.unidad).cantidad, 2)} ${medible(r.total, r.unidad).unidad}`) : '-', p.carencia != null ? `${p.carencia} días` : '-'];
    }),
  });
  y = doc.lastAutoTable.finalY + 5;

  // Seguridad y próxima aplicación
  const sg = d.seguridad;
  const caja = (lineas, color) => {
    const txt = doc.splitTextToSize(lineas.map(L).join('\n'), ancho - 6);
    const alto = txt.length * 4.4 + 4;
    if (y + alto > H - 40) { doc.addPage(); y = 16; }
    doc.setFillColor(...color.fondo); doc.setDrawColor(...color.borde); doc.setLineWidth(0.4);
    doc.roundedRect(M, y, ancho, alto, 2, 2, 'FD');
    doc.setTextColor(...color.texto); doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5);
    doc.text(txt, M + 3, y + 5);
    y += alto + 3;
  };
  const avisos = [];
  if (sg.cosechaDesde) avisos.push(`NO COSECHAR ANTES DEL ${fechaLarga(sg.cosechaDesde).toUpperCase()} (carencia de ${sg.carencia} días${sg.productoCarencia ? ' por ' + sg.productoCarencia : ''}).`);
  if (sg.reingreso) avisos.push(`No entrar al lote sin equipo de protección durante ${sg.reingreso} horas después de aplicar${sg.reingreso >= 24 ? ` (hasta el ${fechaCorta(sg.reingresoDesde)})` : ''}.`);
  if (avisos.length) caja(avisos, { fondo: [253, 236, 234], borde: ROJO, texto: ROJO });
  if (d.proxima) caja([`Próxima aplicación: ${fechaLarga(d.proxima)}.`], { fondo: [252, 246, 230], borde: DORADO, texto: [110, 80, 10] });

  // Indicaciones
  const ind = [
    ...(apl.notas ? [`Indicaciones del ingeniero: ${apl.notas}`] : []),
    'Lea la etiqueta antes de usar. No supere la dosis indicada.',
    'Prepare la mezcla en este orden: agua hasta la mitad, polvos mojables, suspensiones, líquidos, aceites y al final coadyuvantes; complete con agua y agite.',
    'Use guantes, mascarilla, gafas, botas y ropa de manga larga. No coma, beba ni fume mientras aplica.',
    'Aplique temprano en la mañana o al final de la tarde, sin lluvia y con poco viento. No aplique cerca de fuentes de agua.',
    'Haga triple lavado de los envases, perfórelos y entréguelos en el punto de acopio. Lávese y cambie de ropa al terminar.',
  ];
  doc.setTextColor(30, 30, 30); doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5);
  if (y > H - 70) { doc.addPage(); y = 16; }
  doc.text('Recomendaciones', M, y + 3); y += 6;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
  for (const t of ind) {
    const txt = doc.splitTextToSize('- ' + L(t), ancho);
    if (y + txt.length * 4.2 > H - 40) { doc.addPage(); y = 16; }
    doc.text(txt, M, y); y += txt.length * 4.2 + 0.8;
  }

  // Firmas
  y = Math.max(y + 16, H - 44);
  if (y > H - 30) { doc.addPage(); y = 40; }
  doc.setDrawColor(...GRIS); doc.setLineWidth(0.3);
  doc.line(M, y, M + 75, y); doc.line(W - M - 75, y, W - M, y);
  doc.setFontSize(9); doc.setTextColor(...GRIS);
  doc.text(L(ing ? `${ing.titulo || ''} ${ing.nombre}` : 'Ingeniero responsable'), M, y + 4.5);
  doc.text('Ingeniero responsable', M, y + 9);
  doc.text(L(ag?.nombre || 'Agricultor'), W - M - 75, y + 4.5);
  doc.text(L(`Recibido - C.I. ${ag?.cedula || ''}`), W - M - 75, y + 9);

  // Pie en todas las páginas
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i);
    doc.setFontSize(8); doc.setTextColor(...GRIS);
    doc.text(L(`Asistente Agrobiolquim - ${d.firma}`), M, H - 8);
    doc.text(`Página ${i} de ${n}`, W - M, H - 8, { align: 'right' });
  }

  const nombre = `receta-${String(ag?.nombre || 'agricultor').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${apl.fecha}.pdf`;
  const blob = doc.output('blob');
  if (d.soloBlob) return blob;
  return compartirArchivo(blob, nombre, `Receta de aplicación para ${ag?.nombre || ''}`);
}
