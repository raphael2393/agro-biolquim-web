/* FertiLab — PDF del plan de manejo (se genera en el teléfono, sin internet, con jsPDF + autoTable). */
const AUTOR = 'Ing. Agr. Rafael Patiño';
const VERDE = [27, 94, 32]; const VERDE_CLARO = [232, 245, 233]; const GRIS = [90, 90, 90];

let carga = null;
function cargarJsPDF() {
  if (window.jspdf?.jsPDF?.API?.autoTable) return Promise.resolve(window.jspdf.jsPDF);
  const script = (src) => new Promise((ok, mal) => { const s = Object.assign(document.createElement('script'), { src, onload: ok, onerror: () => mal(new Error(`No se pudo cargar ${src}`)) }); document.head.append(s); });
  carga ??= script('vendor/jspdf/jspdf.umd.min.js').then(() => script('vendor/jspdf/jspdf.plugin.autotable.min.js')).then(() => window.jspdf.jsPDF);
  return carga;
}

/* Las fuentes estándar del PDF solo tienen letras latinas: se cambian subíndices, flechas y emojis. */
const CP1252 = new Set('€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ');
export function textoPDF(t) {
  return String(t ?? '')
    .replace(/[₀-₉]/g, (c) => String(c.charCodeAt(0) - 0x2080))
    .replace(/[⁰⁴-⁹]/g, (c) => `^${c.charCodeAt(0) - 0x2070}`)
    .replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/[→⇒]/g, '->').replace(/←/g, '<-').replace(/≈/g, '~').replace(/✓/g, 'sí')
    .replace(/[^\n\t -ÿ]/g, (c) => (CP1252.has(c) ? c : ''))
    .replace(/ {2,}/g, ' ').trim();
}
const nf = (x, d = 0) => (x == null || !Number.isFinite(x) ? '—' : x.toLocaleString('es-EC', { maximumFractionDigits: d, minimumFractionDigits: 0 }));
const sumar = (iso, dias) => { const f = new Date(`${iso}T12:00:00Z`); f.setUTCDate(f.getUTCDate() + dias); return f.toISOString().slice(0, 10); };
const fCorta = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('es-EC', { day: 'numeric', month: 'short', year: 'numeric' });

export function nombreArchivo(R) {
  const d = R.ctx.datos; const c = R.ctx.cultivo;
  const partes = ['FertiLab', c.id === 'otro' ? (d.nombreCultivo || 'cultivo') : c.nombre, d.lote || d.finca || d.agricultor || '', d.fecha || ''];
  return `${partes.filter(Boolean).map((x) => String(x).normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\w-]+/g, '-')).join('_').replace(/-+/g, '-')}.pdf`;
}

/* Construye el documento. Devuelve el objeto jsPDF (para guardar o compartir). */
export async function crearPDF(R, { todos = [] } = {}) {
  const JsPDF = await cargarJsPDF();
  const doc = new JsPDF({ unit: 'mm', format: 'a4' });
  const T = textoPDF;
  const d = R.ctx.datos; const c = R.ctx.cultivo;
  const nomCultivo = c.id === 'otro' ? (d.nombreCultivo || 'Otro cultivo') : c.nombre;
  const area = d.area || 1;
  const W = doc.internal.pageSize.getWidth(); const H = doc.internal.pageSize.getHeight(); const M = 14;
  let y = 0;

  // Cabecera
  doc.setFillColor(...VERDE); doc.rect(0, 0, W, 26, 'F');
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.text('FertiLab', M, 13);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.text(T('Plan de fertilización y manejo del cultivo'), M, 20);
  doc.setFontSize(9); doc.text(T(`Creada por ${AUTOR}`), W - M, 13, { align: 'right' }); doc.text(T(`Generado: ${fCorta(new Date().toISOString().slice(0, 10))}`), W - M, 20, { align: 'right' });
  doc.setTextColor(0, 0, 0); y = 32;

  const titulo = (t) => {
    y += 3;
    if (y > H - 40) { doc.addPage(); y = 18; }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12.5); doc.setTextColor(...VERDE); doc.text(T(t), M, y);
    doc.setDrawColor(...VERDE); doc.setLineWidth(0.4); doc.line(M, y + 1.6, W - M, y + 1.6); doc.setTextColor(0, 0, 0); y += 6;
  };
  const sub = (t) => { y += 1.5; if (y > H - 30) { doc.addPage(); y = 18; } doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.text(T(t), M, y); y += 5; };
  const parrafo = (t, { color = null, size = 9.5, sangria = 0 } = {}) => {
    doc.setFont('helvetica', 'normal'); doc.setFontSize(size); if (color) doc.setTextColor(...color);
    for (const l of doc.splitTextToSize(T(t), W - 2 * M - sangria)) { if (y > H - 18) { doc.addPage(); y = 18; } doc.text(l, M + sangria, y); y += size * 0.45; }
    doc.setTextColor(0, 0, 0); y += 1.5;
  };
  const vinetas = (lista) => lista.forEach((t) => {
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
    const ls = doc.splitTextToSize(T(t), W - 2 * M - 5);
    ls.forEach((l, i) => { if (y > H - 18) { doc.addPage(); y = 18; } if (i === 0) doc.text('•', M + 1, y); doc.text(l, M + 5, y); y += 4.3; });
    y += 0.6;
  });
  const tabla = (head, body, extra = {}) => {
    doc.autoTable({ startY: y, head: [head.map(T)], body: body.map((r) => r.map((x) => (typeof x === 'object' && x !== null ? { ...x, content: T(x.content) } : T(x)))), margin: { left: M, right: M, top: 16, bottom: 16 },
      styles: { font: 'helvetica', fontSize: 8.6, cellPadding: 1.6, valign: 'top', lineColor: [210, 210, 210], lineWidth: 0.1 },
      headStyles: { fillColor: VERDE, textColor: 255, fontStyle: 'bold' }, alternateRowStyles: { fillColor: [248, 250, 248] }, ...extra });
    y = doc.lastAutoTable.finalY + 5;
  };

  // Datos del lote
  tabla(['Dato', 'Valor', 'Dato', 'Valor'], [
    ['Agricultor', d.agricultor || '—', 'Cultivo', `${nomCultivo}${d.variedad ? ` (${d.variedad})` : ''}`],
    ['Finca / lote', [d.finca, d.lote].filter(Boolean).join(' · ') || '—', 'Meta', `${nf(d.rend, 1)} ${c.unidad}`],
    ['Área', `${nf(area, 2)} ha`, 'Análisis', `${d.fecha || '—'} ${d.laboratorio || ''}`],
    ['País', d.pais || 'Ecuador', 'Inicio del plan (día 0)', fCorta(R.calendario.inicio)],
  ], { columnStyles: { 0: { fontStyle: 'bold', fillColor: VERDE_CLARO, cellWidth: 28 }, 2: { fontStyle: 'bold', fillColor: VERDE_CLARO, cellWidth: 32 } }, alternateRowStyles: {} });

  titulo('Resumen del ingeniero'); vinetas(R.resumen);
  const avisos = R.calidad.filter((a) => a.tipo === 'error' || a.tipo === 'aviso');
  if (avisos.length) { sub('Control de calidad del análisis'); vinetas(avisos.map((a) => `${a.tipo === 'error' ? 'REVISAR: ' : ''}${a.texto}`)); }

  if (R.enmiendas.lista.length) {
    titulo('Enmiendas (antes de sembrar)');
    tabla(['Producto', 't/ha', 'Para el lote', 'Cuándo y cómo'], R.enmiendas.lista.map((x) => [x.producto, x.tha != null ? nf(x.tha, 1) : '—', x.tha != null ? `${nf(x.tha * area, 1)} t` : '—', `${x.cuando}${x.porque ? ` ${x.porque}` : ''}`]), { columnStyles: { 1: { halign: 'right', cellWidth: 14 }, 2: { halign: 'right', cellWidth: 22 } } });
  }

  titulo('Programa de fertilización al suelo (total del ciclo)');
  const F = R.formula;
  tabla(['Producto', 'kg/ha', 'Sacos 50 kg/ha', `Sacos para ${nf(area, 2)} ha`], [...todos.map((p) => [p.nombre, nf(p.kg), nf(p.kg / 50, 1), nf((p.kg * area) / 50, 1)]),
    [{ content: 'Total', styles: { fontStyle: 'bold' } }, { content: nf(todos.reduce((t, p) => t + p.kg, 0)), styles: { fontStyle: 'bold' } }, nf(todos.reduce((t, p) => t + p.kg, 0) / 50, 1), nf((todos.reduce((t, p) => t + p.kg, 0) * area) / 50, 1)]],
  { columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } } });
  parrafo(`Aporte real (kg/ha): N ${F.real.N} · P2O5 ${F.real.P} · K2O ${F.real.K} · MgO ${F.real.Mg} · CaO ${F.real.Ca} · S ${F.real.S}.`, { color: GRIS, size: 8.8 });

  titulo('Plan de fertilización por labor');
  const dens = d.dens; const sem = R.plan.some((a) => a.sem);
  const filas = [];
  R.plan.forEach((a, i) => {
    const fecha = a.dia != null ? fCorta(sumar(R.calendario.inicio, a.dia)) : '—';
    const items = a.items.length ? a.items : [{ nombre: 'Sin productos en esta labor', kg: null, gPlanta: null }];
    items.forEach((it, k) => {
      const fila = [];
      if (k === 0) fila.push({ content: `${i + 1}. ${a.etapa}`, rowSpan: items.length, styles: { fontStyle: 'bold' } }, { content: a.dia != null ? `Día ${a.dia}\n${fecha}` : '—', rowSpan: items.length });
      fila.push(it.nombre, it.kg != null ? nf(it.kg) : '', it.kg != null ? nf(it.kg * area, 1) : '');
      if (sem) fila.push(it.kg != null && a.sem ? nf(it.kg / a.sem, 1) : '');
      else if (dens) fila.push(it.gPlanta != null ? nf(it.gPlanta) : '');
      filas.push(fila);
    });
    filas.push([{ content: `Total de la labor ${i + 1}: ${nf(a.total)} kg/ha · ${nf((a.total * area) / 50, 1)} sacos para el lote${a.sem ? ` · fertirriego en ${a.sem} semanas` : ''}`, colSpan: sem || dens ? 6 : 5, styles: { fillColor: VERDE_CLARO, fontStyle: 'italic' } }]);
  });
  tabla(['Labor', 'Cuándo', 'Producto', 'kg/ha', 'kg lote', ...(sem ? ['kg/ha por semana'] : dens ? ['g/planta'] : [])], filas, { columnStyles: { 0: { cellWidth: 42 }, 1: { cellWidth: 24 }, 3: { halign: 'right', cellWidth: 16 }, 4: { halign: 'right', cellWidth: 18 }, 5: { halign: 'right', cellWidth: 16 } } });
  if (R.micros.length) parrafo(`Micronutrientes al suelo (en la primera labor): ${R.micros.map((m) => `${m.nombre} ${m.kg} kg/ha`).join('; ')}.`, { size: 9 });
  parrafo('Aplique con el suelo húmedo, tape o incorpore la urea, y no mezcle nitrato de calcio con sulfatos ni fosfatos.', { color: GRIS, size: 8.8 });

  if (R.foliares.length) {
    titulo('Programa foliar de corrección');
    tabla(['Nutriente', 'Producto', 'Dosis', 'Tanque 200 L', 'Frecuencia'], R.foliares.map((f) => [f.nombre, f.prod, f.dosis, f.tanque, f.apps]));
  }

  if (R.futureco?.lista.length) {
    titulo(`Corrección con el portafolio Futureco Bioscience (${R.futureco.pais})`);
    tabla(['Producto', 'Composición', 'Por qué', 'Dosis de la ficha'], R.futureco.lista.map((p) => [`${p.nombrePais}${p.enPais ? `\n(${p.nombre} en España)` : ''}`, p.comp, p.motivos.join('\n'), p.dosis]), { columnStyles: { 0: { cellWidth: 32, fontStyle: 'bold' } } });
  }

  const PF = R.programaFut;
  if (PF?.etapas.length) {
    titulo(`Programa Futureco por etapa del cultivo (${PF.pais})`);
    parrafo(`CORRIGE = el análisis mostró ${PF.deficiencias.length ? PF.deficiencias.join(', ') : 'esa carencia'}. PREVENTIVO = lo pide la etapa aunque el análisis esté bien. Dosis de las fichas técnicas.`, { color: GRIS, size: 9 });
    const filasP = [];
    const pon = (fase, items) => items.forEach((x, k) => {
      const fila = [];
      if (k === 0) fila.push({ content: fase, rowSpan: items.length, styles: { fontStyle: 'bold' } });
      fila.push(`${x.nombrePais}${x.enPais ? `\n(${x.nombre} en España)` : ''}`, `${x.tipo === 'corrige' ? `CORRIGE: ${x.corrige.join(', ')}` : 'PREVENTIVO'}\n${x.porque}`, x.dosis);
      filasP.push(fila);
    });
    PF.etapas.forEach((e) => pon(`${e.fase}\n${e.cuando}`, e.items));
    if (PF.estres.length) pon('Cuando ocurra (cualquier etapa)', PF.estres);
    if (y > H - 80) { doc.addPage(); y = 18; }
    tabla(['Etapa', 'Producto', 'Por qué', 'Dosis'], filasP, { rowPageBreak: 'avoid', columnStyles: { 0: { cellWidth: 38 }, 1: { cellWidth: 34, fontStyle: 'bold' } } });
    parrafo(`No mezcle calcio con fosfatos ni Ecosalt con fósforo. Confirme el registro vigente en ${PF.pais === 'Colombia' ? 'el ICA' : 'Agrocalidad'}.`, { color: GRIS, size: 8.8 });
  }

  const S = R.sanidad;
  if (S) {
    titulo(`Sanidad y desinfección de semilla (${S.titulo})`);
    parrafo('En cada labor las opciones van de la más eficaz a la alternativa: primero «la mejor», sea de Agro Biolquim o del mercado.', { color: GRIS, size: 9 });
    if (S.alertas.length) { sub('Lo que dice su análisis sobre la sanidad'); vinetas(S.alertas); }
    tabla(['Plaga o enfermedad', 'Lo mejor para controlarla'], S.plagas.map((p) => [`${p.nombre}\n(${p.cientifico})`, `${p.mejor}\n${p.claves.map((k) => `- ${k}`).join('\n')}`]), { columnStyles: { 0: { cellWidth: 46, fontStyle: 'bold' } } });
    for (const et of S.etapas) {
      const cuando = et.d != null ? ` · día ${et.d} · ${fCorta(sumar(R.calendario.inicio, et.d))}` : '';
      sub(`${et.labor}${cuando}`);
      parrafo(et.objetivo, { color: GRIS, size: 9 });
      vinetas(et.practicas);
      if (et.opciones.length) tabla(['Opción', 'Producto o molécula', 'Para qué', 'Dosis o ejemplo'], et.opciones.map((x) => {
        const orig = `${x.mejor ? 'LA MEJOR\n' : ''}${x.origen === 'abq' ? 'Agro Biolquim' : x.origen === 'futureco' ? 'Futureco' : `Mercado ${S.pais}`}`;
        return x.origen === 'abq' || x.origen === 'futureco'
          ? [{ content: orig, styles: { textColor: VERDE, fontStyle: 'bold' } }, `${x.nombre}\n${x.ia}`, x.uso, x.dosis]
          : [{ content: orig, styles: x.mejor ? { fontStyle: 'bold' } : {} }, x.m, x.uso, `${x.ej}${x.sinDosis ? '' : ' · dosis de la etiqueta'}`];
      }), { columnStyles: { 0: { cellWidth: 28 }, 1: { cellWidth: 52 } } });
    }
    parrafo(S.nota, { color: GRIS, size: 8.8 });
  }

  titulo('Calendario del plan');
  tabla(['Fecha', 'Día', 'Actividad'], R.calendario.eventos.map((ev) => [fCorta(ev.fecha), String(ev.dias), `${ev.titulo}${ev.detalle.length ? `\n${ev.detalle.slice(0, 6).map((x) => `- ${x}`).join('\n')}` : ''}`]), { columnStyles: { 0: { cellWidth: 26 }, 1: { cellWidth: 12, halign: 'right' } } });

  if (R.metas.length) { titulo('Metas para el próximo análisis'); tabla(['Indicador', 'Hoy', 'Meta'], R.metas.map((m) => [m.que, m.hoy, m.meta])); }

  // Firmas
  if (y > H - 45) { doc.addPage(); y = 30; } else y += 14;
  doc.setDrawColor(120, 120, 120); doc.line(M + 5, y, M + 75, y); doc.line(W - M - 75, y, W - M - 5, y);
  doc.setFontSize(9.5); doc.setFont('helvetica', 'bold'); doc.text(T(AUTOR), M + 40, y + 5, { align: 'center' }); doc.text(T(d.agricultor || 'Agricultor'), W - M - 40, y + 5, { align: 'center' });
  doc.setFont('helvetica', 'normal'); doc.setTextColor(...GRIS); doc.text('Ingeniero agrónomo', M + 40, y + 9.5, { align: 'center' }); doc.text('Recibí conforme', W - M - 40, y + 9.5, { align: 'center' }); doc.setTextColor(0, 0, 0);

  // Pie de página
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i); doc.setFontSize(8); doc.setTextColor(...GRIS);
    doc.text(T(`FertiLab · creada por ${AUTOR} · ${nomCultivo}${d.lote ? ` · ${d.lote}` : ''}`), M, H - 8);
    doc.text(`Página ${i} de ${n}`, W - M, H - 8, { align: 'right' });
  }
  return doc;
}
