/* Generación del PDF con jsPDF + AutoTable (incluidos en /vendor, funcionan sin internet).
   Tamaño carta, páginas numeradas, encabezado en las páginas de continuación. */
import { barras } from './barcode.js';
import { matrizQR } from './qr.js';

const VERDE = [11, 74, 44];
const VERDE_CLARO = [232, 242, 234];
const DORADO = [176, 132, 36];
const GRIS = [90, 98, 94];
const ROJO = [170, 30, 30];
const MARGEN = 14;

let logoCache = null;
async function logo() {
  if (logoCache) return logoCache;
  const r = await fetch('img/logo-doc.jpg');
  const b = await r.blob();
  logoCache = await new Promise((ok, mal) => {
    const fr = new FileReader();
    fr.onload = () => ok(fr.result);
    fr.onerror = mal;
    fr.readAsDataURL(b);
  });
  return logoCache;
}

/* Las fuentes estándar del PDF usan Latin-1: se reemplazan los signos que no lo admiten. */
function limpiar(s) {
  return String(s ?? '')
    .replace(/[—–]/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/…/g, '...')
    .replace(/ | /g, ' ')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '');
}
function limpiarModelo(o) {
  if (typeof o === 'string') return limpiar(o);
  if (Array.isArray(o)) return o.map(limpiarModelo);
  if (o && typeof o === 'object') return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, limpiarModelo(v)]));
  return o;
}

export async function generarPDF(modelo) {
  const M = limpiarModelo(modelo);
  const { jsPDF } = globalThis.jspdf;
  const autoTable = globalThis.autoTable || globalThis.jspdf_autotable?.autoTable;
  const doc = new jsPDF({ unit: 'mm', format: 'letter' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const ancho = W - MARGEN * 2;
  const limite = H - 22; // espacio para el pie
  const margenTabla = { left: MARGEN, right: MARGEN, top: 22, bottom: 24 };
  let y = 10;

  const asegurar = (alto) => {
    if (y + alto > limite) {
      doc.addPage();
      y = 22;
    }
  };

  /* ---- Encabezado centrado: logo, marca y eslogan ---- */
  const img = await logo();
  doc.addImage(img, 'JPEG', W / 2 - 12, y, 24, 24);
  y += 29;
  doc.setFont('helvetica', 'bold').setFontSize(18).setTextColor(...VERDE);
  doc.text(M.marca, W / 2, y, { align: 'center' });
  y += 5.5;
  doc.setFont('helvetica', 'italic').setFontSize(9.5).setTextColor(...DORADO);
  doc.text(M.eslogan, W / 2, y, { align: 'center' });
  y += 3;
  doc.setDrawColor(...DORADO).setLineWidth(0.6).line(W / 2 - 30, y, W / 2 + 30, y);
  y += 4;

  /* ---- Barra de título ---- */
  doc.setFillColor(...VERDE).rect(MARGEN, y, ancho, 10, 'F');
  doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor(255, 255, 255);
  const tit = doc.splitTextToSize(M.titulo, ancho * 0.62);
  doc.text(tit[0], MARGEN + 3, y + 6.6);
  doc.text(M.numero + (M.lote ? '   ·   Lote ' + M.lote : ''), W - MARGEN - 3, y + 6.6, { align: 'right' });
  y += 13;

  /* ---- Avisos ---- */
  for (const a of M.avisos) {
    const lineas = doc.setFont('helvetica', 'bold').setFontSize(8.5).splitTextToSize(a, ancho - 6);
    const alto = lineas.length * 3.8 + 3;
    asegurar(alto);
    doc.setDrawColor(...ROJO).setLineWidth(0.3).setFillColor(253, 240, 240).rect(MARGEN, y, ancho, alto, 'FD');
    doc.setTextColor(...ROJO).text(lineas, MARGEN + 3, y + 4.4);
    y += alto + 2;
  }

  const estiloBase = { font: 'helvetica', fontSize: 8.5, textColor: [30, 36, 33], cellPadding: 1.6, lineColor: [215, 222, 216], lineWidth: 0.1, overflow: 'linebreak' };

  /* ---- Datos generales (3 pares por fila) ---- */
  const meta = [];
  for (let i = 0; i < M.meta.length; i += 3) {
    const fila = [];
    for (let j = 0; j < 3; j++) {
      const par = M.meta[i + j];
      fila.push({ content: par ? par[0] : '', styles: { fontStyle: 'bold', textColor: GRIS } }, par ? par[1] : '');
    }
    meta.push(fila);
  }
  autoTable(doc, {
    startY: y,
    margin: margenTabla,
    theme: 'plain',
    styles: { ...estiloBase, lineWidth: 0 },
    columnStyles: { 0: { cellWidth: 20 }, 2: { cellWidth: 22 }, 4: { cellWidth: 24 } },
    body: meta,
  });
  y = doc.lastAutoTable.finalY + 2;

  /* ---- Emisor / cliente lado a lado ---- */
  const texto = (b) => b.filas.map(([l, v]) => `${l}: ${v}`).join('\n') || '-';
  autoTable(doc, {
    startY: y,
    margin: margenTabla,
    theme: 'grid',
    styles: estiloBase,
    headStyles: { fillColor: VERDE_CLARO, textColor: VERDE, fontStyle: 'bold' },
    head: [M.bloques.map((b) => b.titulo)],
    body: [M.bloques.map(texto)],
    columnStyles: { 0: { cellWidth: ancho / 2 }, 1: { cellWidth: ancho / 2 } },
  });
  y = doc.lastAutoTable.finalY + 4;

  /* ---- Partidas ---- */
  const tablaItems = (t, extra = {}) => {
    const total = t.cols.reduce((s, c) => s + c.w, 0);
    const columnStyles = {};
    t.cols.forEach((c, i) => (columnStyles[i] = { cellWidth: (c.w / total) * ancho, halign: { l: 'left', r: 'right', c: 'center' }[c.a] }));
    autoTable(doc, {
      startY: y,
      margin: margenTabla,
      theme: 'striped',
      styles: { ...estiloBase, ...(extra.styles || {}) },
      headStyles: { fillColor: VERDE, textColor: 255, fontStyle: 'bold', halign: 'center' },
      alternateRowStyles: { fillColor: [246, 249, 246] },
      head: [t.cols.map((c) => c.h)],
      body: t.filas.length ? t.filas : [[{ content: 'Sin partidas', colSpan: t.cols.length, styles: { halign: 'center' } }]],
      columnStyles,
      showHead: 'everyPage',
    });
    y = doc.lastAutoTable.finalY + 3;
  };
  tablaItems(M.tabla);

  /* ---- Totales (a la derecha) ---- */
  const anchoTot = 92;
  autoTable(doc, {
    startY: y,
    margin: { ...margenTabla, left: W - MARGEN - anchoTot },
    theme: 'plain',
    tableWidth: anchoTot,
    styles: { ...estiloBase, lineWidth: 0, cellPadding: 1.3 },
    columnStyles: { 0: { halign: 'right', textColor: GRIS }, 1: { halign: 'right', cellWidth: 38 } },
    body: M.totales.map(([l, v, b]) => [
      { content: l, styles: b ? { fontStyle: 'bold', textColor: VERDE, fontSize: 9.5 } : {} },
      { content: v, styles: b ? { fontStyle: 'bold', textColor: VERDE, fontSize: 9.5, fillColor: VERDE_CLARO } : {} },
    ]),
    rowPageBreak: 'avoid',
    pageBreak: 'auto',
  });
  y = doc.lastAutoTable.finalY + 4;

  /* ---- Secciones ---- */
  for (const s of M.secciones) {
    // Evita que el título de una sección quede solo al final de la página.
    doc.setFont('helvetica', 'normal').setFontSize(estiloBase.fontSize);
    const alto = s.filas ? 9 + s.filas.length * 6.2 : 9 + doc.splitTextToSize(s.texto, ancho - 4).length * 4.2;
    asegurar(Math.min(alto, 60));
    autoTable(doc, {
      startY: y,
      margin: margenTabla,
      theme: 'grid',
      styles: estiloBase,
      headStyles: { fillColor: VERDE_CLARO, textColor: VERDE, fontStyle: 'bold' },
      head: [[{ content: s.titulo, colSpan: s.filas ? 2 : 1 }]],
      body: s.filas ? s.filas.map(([l, v]) => [{ content: l, styles: { fontStyle: 'bold', textColor: GRIS, cellWidth: 52 } }, v]) : [[s.texto]],
    });
    y = doc.lastAutoTable.finalY + 3;
  }

  /* ---- Firmas ---- */
  if (M.firmas) {
    asegurar(34);
    y += 16;
    const w = (ancho - 20) / 2;
    M.firmas.forEach((fm, i) => {
      const x = MARGEN + i * (w + 20);
      doc.setDrawColor(60, 60, 60).setLineWidth(0.3).line(x, y, x + w, y);
      doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(...VERDE).text(fm.rol, x + w / 2, y + 4.5, { align: 'center' });
      doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(30, 36, 33);
      if (fm.nombre) doc.text(doc.splitTextToSize(fm.nombre, w)[0], x + w / 2, y + 8.8, { align: 'center' });
      if (fm.detalle) doc.text(fm.detalle, x + w / 2, y + 12.6, { align: 'center' });
    });
    y += 16;
    doc.setFont('helvetica', 'italic').setFontSize(7.5).setTextColor(...GRIS).text(M.notaFirmas, W / 2, y, { align: 'center' });
    y += 4;
  }

  /* ---- Código QR y código de barras interno ---- */
  if (M.codigo) {
    const lado = 32; // mm del QR impreso
    asegurar(M.qr ? lado + 10 : 20);
    y += 2;
    const xTexto = M.qr ? MARGEN + (ancho - lado - 6) / 2 : W / 2;
    const { barras: bs, modulos } = barras(M.codigo);
    const modulo = Math.min(0.33, 70 / modulos);
    const x0 = xTexto - (modulos * modulo) / 2;
    const yb = M.qr ? y + 6 : y;
    doc.setFillColor(0, 0, 0);
    for (const b of bs) doc.rect(x0 + b.x * modulo, yb, b.w * modulo, 11, 'F');
    doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(...GRIS);
    doc.text(`Código interno: ${M.codigo}${M.lote ? ' · Lote ' + M.lote : ''}`, xTexto, yb + 14.5, { align: 'center' });
    doc.text('Identifica el documento; no es autorización tributaria.', xTexto, yb + 18, { align: 'center' });
    if (M.qr) {
      const m = matrizQR(M.qr);
      const t = lado / m.length;
      const xq = W - MARGEN - lado;
      doc.setFillColor(0, 0, 0);
      m.forEach((fila, r) => {
        let c = 0;
        while (c < fila.length) {
          if (!fila[c]) { c++; continue; }
          let fin = c;
          while (fin < fila.length && fila[fin]) fin++;
          doc.rect(xq + c * t, y + r * t, (fin - c) * t + 0.01, t + 0.01, 'F');
          c = fin;
        }
      });
      doc.setFontSize(7).text('Escanee para ver el documento', xq + lado / 2, y + lado + 3.5, { align: 'center' });
      y += lado + 6;
    } else y += 17;
  }

  /* ---- Anexo de trazabilidad ---- */
  if (M.anexo) {
    doc.addPage();
    y = 22;
    doc.setFont('helvetica', 'bold').setFontSize(13).setTextColor(...VERDE).text(M.anexo.titulo, W / 2, y, { align: 'center' });
    y += 5;
    doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(...GRIS).text(M.anexo.subtitulo, W / 2, y, { align: 'center' });
    y += 5;
    if (M.anexo.filas.length) {
      autoTable(doc, {
        startY: y,
        margin: margenTabla,
        theme: 'grid',
        styles: estiloBase,
        head: [[{ content: 'Datos del despacho', colSpan: 2 }]],
        headStyles: { fillColor: VERDE_CLARO, textColor: VERDE, fontStyle: 'bold' },
        body: M.anexo.filas.map(([l, v]) => [{ content: l, styles: { fontStyle: 'bold', textColor: GRIS, cellWidth: 62 } }, v]),
      });
      y = doc.lastAutoTable.finalY + 4;
    }
    tablaItems(M.anexo.tabla, { styles: { fontSize: 7, cellPadding: 1.1 } });
  }

  /* ---- Pie y numeración en todas las páginas ---- */
  const n = doc.getNumberOfPages();
  for (let p = 1; p <= n; p++) {
    doc.setPage(p);
    if (p > 1) {
      doc.setFont('helvetica', 'bold').setFontSize(8.5).setTextColor(...VERDE);
      doc.text(`${M.marca} · ${M.titulo}`, MARGEN, 12);
      doc.text(M.numero, W - MARGEN, 12, { align: 'right' });
      doc.setDrawColor(...DORADO).setLineWidth(0.3).line(MARGEN, 14, W - MARGEN, 14);
    }
    doc.setDrawColor(210, 214, 210).setLineWidth(0.2).line(MARGEN, H - 17, W - MARGEN, H - 17);
    doc.setFont('helvetica', 'normal').setFontSize(7).setTextColor(...GRIS);
    doc.text(doc.splitTextToSize(M.pie, ancho - 30), MARGEN, H - 13);
    doc.text(`Página ${p} de ${n}`, W - MARGEN, H - 13, { align: 'right' });
    if (M.anulado) {
      doc.saveGraphicsState();
      doc.setGState(new doc.GState({ opacity: 0.18 }));
      doc.setFont('helvetica', 'bold').setFontSize(70).setTextColor(200, 30, 30);
      doc.text('ANULADO', W / 2, H / 2, { align: 'center', angle: 30 });
      doc.restoreGraphicsState();
    }
  }
  return doc;
}

export async function descargarPDF(modelo) {
  const doc = await generarPDF(modelo);
  doc.save(modelo.nombreArchivo);
  return doc;
}

export async function pdfBlob(modelo) {
  const doc = await generarPDF(modelo);
  return doc.output('blob');
}
