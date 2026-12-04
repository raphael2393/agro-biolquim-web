/* Historial de documentos y visor de un documento guardado. */
import { $, $$, aviso, confirmar } from '../ui.js';
import { esc, dinero, fecha, normalizar, soloDigitos } from '../util.js';
import { PAISES, nombreClase } from '../defaults.js';
import { numeroDoc, tituloDoc } from '../layout.js';
import { modeloCompleto } from '../qr.js';
import { renderHTML } from '../render-html.js';
import { descargarPDF, pdfBlob } from '../render-pdf.js';

const numeroLoteSimple = (l) => (/^LT-(\d+)$/.exec(l || '') || [])[1] * 1 || null;

export function filtrarDocumentos(docs, f) {
  const q = normalizar(f.q);
  const qd = soloDigitos(f.q);
  return docs.filter((d) => {
    if (f.tipo && d.tipo !== f.tipo) return false;
    if (f.pais && d.pais !== f.pais) return false;
    if (f.moneda && d.moneda !== f.moneda) return false;
    if (f.estado && (d.estado || 'vigente') !== f.estado) return false;
    if (f.desde && d.fecha < f.desde) return false;
    if (f.hasta && d.fecha > f.hasta) return false;
    if (!q) return true;
    const ant = q.match(/^ant-?\s*(\d+)$/);
    if (ant) return d.tipo === 'anticipo' && String(d.numero).includes(ant[1]);
    return (
      normalizar(d.cliente?.nombre).includes(q) ||
      (qd && soloDigitos(d.cliente?.numId).includes(qd)) ||
      String(d.numero).includes(q) ||
      normalizar(numeroDoc(d)).includes(q) ||
      normalizar(d.referenciaPedido).includes(q) ||
      normalizar(d.lote).includes(q) ||
      (/^\d+$/.test(q) && String(numeroLoteSimple(d.lote)) === String(Number(q)))
    );
  });
}

export function acumulados(docs) {
  const r = {};
  for (const mon of ['COP', 'USD']) {
    const v = docs.filter((d) => d.moneda === mon && d.estado !== 'anulado');
    r[mon] = {
      ventas: v.filter((d) => d.tipo !== 'anticipo').reduce((s, d) => s + (d.totales?.total || 0), 0),
      pedidos: v.filter((d) => d.tipo === 'anticipo').reduce((s, d) => s + (d.anticipo?.total || 0), 0),
      abonos: v.filter((d) => d.tipo === 'anticipo').reduce((s, d) => s + (d.anticipo?.abono || 0), 0),
      saldos: v.filter((d) => d.tipo === 'anticipo').reduce((s, d) => s + (d.anticipo?.saldo || 0), 0),
      n: v.length,
    };
  }
  return r;
}

const TIPOS = { venta: 'Venta', plantas: 'Venta de plantas', anticipo: 'Anticipo' };

export async function vistaHistorial(ctx) {
  const docs = (await ctx.store.list('documentos')).sort((a, b) => (b.fecha + b.creado).localeCompare(a.fecha + a.creado));
  const f = JSON.parse(sessionStorage.getItem('agb.filtros') || '{}');
  $('#main').innerHTML = `<section class="panel">
    <div class="titulo-fila"><h1>Historial de documentos</h1></div>
    <form id="filtros" class="filtros">
      <label class="buscador ancho"><span class="sr">Buscar</span><input type="search" name="q" value="${esc(f.q || '')}" placeholder="Cliente, identificación, número (10000, ANT-10000) o lote (LT-00001)…" autocomplete="off"></label>
      <label><span>Tipo</span><select name="tipo"><option value="">Todos</option>${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}" ${f.tipo === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label><span>País</span><select name="pais"><option value="">Todos</option>${Object.entries(PAISES).map(([k, v]) => `<option value="${k}" ${f.pais === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label><span>Moneda</span><select name="moneda"><option value="">Todas</option><option ${f.moneda === 'COP' ? 'selected' : ''}>COP</option><option ${f.moneda === 'USD' ? 'selected' : ''}>USD</option></select></label>
      <label><span>Estado</span><select name="estado"><option value="">Todos</option><option value="vigente" ${f.estado === 'vigente' ? 'selected' : ''}>Vigentes</option><option value="anulado" ${f.estado === 'anulado' ? 'selected' : ''}>Anulados</option></select></label>
      <label><span>Desde</span><input type="date" name="desde" value="${esc(f.desde || '')}"></label>
      <label><span>Hasta</span><input type="date" name="hasta" value="${esc(f.hasta || '')}"></label>
      <button type="reset" class="btn chico">Limpiar</button>
    </form>
    <div id="acumulados" class="resumen"></div>
    <div id="lista-docs"></div>
  </section>`;
  const form = $('#filtros');
  const pintar = () => {
    const fx = Object.fromEntries(new FormData(form));
    sessionStorage.setItem('agb.filtros', JSON.stringify(fx));
    const vis = filtrarDocumentos(docs, fx);
    const ac = acumulados(vis);
    $('#acumulados').innerHTML = ['COP', 'USD']
      .map(
        (m) => `<div class="caja"><h3>Acumulado ${m} <small>(${ac[m].n} vigentes)</small></h3>
        <p>Ventas: <b>${dinero(ac[m].ventas, m)}</b></p><p>Pedidos con anticipo: <b>${dinero(ac[m].pedidos, m)}</b></p>
        <p>Abonos: <b>${dinero(ac[m].abonos, m)}</b></p><p>Saldos pendientes: <b>${dinero(ac[m].saldos, m)}</b></p></div>`
      )
      .join('');
    $('#lista-docs').innerHTML = vis.length
      ? `<div class="tabla-wrap"><table class="tabla historial"><thead><tr><th>Número</th><th>Lote</th><th>Tipo</th><th>Fecha</th><th>Cliente</th><th>País</th><th>Moneda</th><th class="a-r">Total</th><th class="a-r">Abono</th><th class="a-r">Saldo</th><th></th></tr></thead><tbody>
        ${vis
          .map((d) => {
            const total = d.tipo === 'anticipo' ? d.anticipo?.total : d.totales?.total;
            return `<tr class="${d.estado === 'anulado' ? 'anulado' : ''}">
            <td data-h="Número"><a href="#/doc/${d.id}"><b>${esc(numeroDoc(d))}</b></a>${d.estado === 'anulado' ? ' <small class="chip rojo">anulado</small>' : ''}</td>
            <td data-h="Lote">${esc(d.lote || '—')}</td>
            <td data-h="Tipo">${esc(d.tipo === 'anticipo' ? 'Anticipo' : nombreClase(d.pais, d.clase) + (d.tipo === 'plantas' ? ' (plantas)' : ''))}</td>
            <td data-h="Fecha">${fecha(d.fecha)}</td>
            <td data-h="Cliente">${esc(d.cliente?.nombre)}<br><small>${esc(d.cliente?.numId)}</small></td>
            <td data-h="País">${esc(PAISES[d.pais])}</td><td data-h="Moneda">${d.moneda}</td>
            <td data-h="Total" class="a-r">${dinero(total || 0, d.moneda)}</td>
            <td data-h="Abono" class="a-r">${d.tipo === 'anticipo' ? dinero(d.anticipo.abono, d.moneda) : '—'}</td>
            <td data-h="Saldo" class="a-r">${d.tipo === 'anticipo' ? dinero(d.anticipo.saldo, d.moneda) : '—'}</td>
            <td class="acciones-fila"><a class="btn chico" href="#/doc/${d.id}">Abrir</a><button class="btn chico" data-pdf="${d.id}">PDF</button></td></tr>`;
          })
          .join('')}</tbody></table></div>`
      : `<p class="vacio">${docs.length ? 'Ningún documento coincide con los filtros.' : 'Aún no hay documentos guardados.'}</p>`;
  };
  form.addEventListener('input', pintar);
  form.addEventListener('reset', () => setTimeout(pintar));
  form.addEventListener('submit', (e) => e.preventDefault());
  $('#lista-docs').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-pdf]');
    if (!b) return;
    b.disabled = true;
    try {
      await descargarPDF(await modeloCompleto(docs.find((d) => d.id === b.dataset.pdf)));
    } catch (err) {
      aviso('No se pudo generar el PDF: ' + err.message, 'error');
    } finally {
      b.disabled = false;
    }
  });
  pintar();
}

export async function vistaDocumento(ctx, id) {
  const doc = await ctx.store.get('documentos', id);
  if (!doc) throw new Error('El documento no existe.');
  const M = await modeloCompleto(doc);
  const anulado = doc.estado === 'anulado';
  $('#main').innerHTML = `<section class="panel visor">
    <div class="titulo-fila"><h1>${esc(tituloDoc(doc))} ${esc(numeroDoc(doc))}${doc.lote ? ` <small class="chip">Lote ${esc(doc.lote)}</small>` : ''}</h1>
      <div class="acciones">
        <button class="btn dorado" id="b-pdf">⬇ Descargar PDF</button>
        <button class="btn" id="b-imprimir">🖨 Imprimir</button>
        ${navigator.canShare ? '<button class="btn" id="b-compartir">Compartir PDF</button>' : ''}
        ${anulado ? '' : `<a class="btn" href="#/editar/${doc.id}">Editar</a>`}
        ${M.qr ? `<a class="btn" id="b-qr" href="${esc(M.qr)}" target="_blank" rel="noopener">Abrir enlace del QR</a>` : ''}
        <a class="btn" href="#/duplicar/${doc.id}">Duplicar</a>
        ${anulado ? '' : '<button class="btn peligro-suave" id="b-anular">Anular</button>'}
      </div></div>
    <p class="muted">Guardado el ${fecha(doc.creado?.slice(0, 10))}${doc.actualizado && doc.actualizado !== doc.creado ? ` · última edición ${fecha(doc.actualizado.slice(0, 10))}` : ''}. Los datos del emisor y del cliente se conservan tal como se guardaron.</p>
    <div class="vista-previa sola">${renderHTML(M)}</div>
  </section>`;
  $('#b-pdf').onclick = async (e) => {
    e.target.disabled = true;
    try {
      await descargarPDF(M);
    } catch (err) {
      console.error(err);
      aviso('No se pudo generar el PDF: ' + err.message, 'error');
    } finally {
      e.target.disabled = false;
    }
  };
  $('#b-imprimir').onclick = () => {
    $('#impresion').innerHTML = renderHTML(M);
    window.print();
  };
  const comp = $('#b-compartir');
  if (comp)
    comp.onclick = async () => {
      try {
        const file = new File([await pdfBlob(M)], M.nombreArchivo, { type: 'application/pdf' });
        if (navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: M.nombreArchivo });
        else aviso('Este dispositivo no permite compartir archivos. Use "Descargar PDF".', 'info');
      } catch (err) {
        if (err.name !== 'AbortError') aviso(err.message, 'error');
      }
    };
  const an = $('#b-anular');
  if (an)
    an.onclick = async () => {
      if (!(await confirmar('Anular documento', `¿Anular ${numeroDoc(doc)}? El número no se reutiliza y el documento queda en el historial marcado como anulado.`, { si: 'Anular', peligro: true }))) return;
      await ctx.store.saveDocument({ ...doc, estado: 'anulado', anuladoEl: new Date().toISOString() });
      aviso('Documento anulado.');
      vistaDocumento(ctx, id);
    };
}
