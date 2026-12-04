/* Vista previa HTML del documento (también se usa para imprimir). */
import { esc } from './util.js';
import { barcodeSVG } from './barcode.js';
import { qrSVG } from './qr.js';

const LOGO = 'img/logo-ui.png';

function filas(rows) {
  return `<dl class="kv">${rows.map(([l, v]) => `<dt>${esc(l)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;
}

function tabla(t, clase = '') {
  const th = t.cols.map((c) => `<th class="a-${c.a}" style="width:${c.w}%">${esc(c.h)}</th>`).join('');
  const tr = t.filas.map((r) => `<tr>${r.map((v, i) => `<td class="a-${t.cols[i].a}" data-h="${esc(t.cols[i].h)}">${esc(v)}</td>`).join('')}</tr>`).join('');
  return `<div class="tabla-wrap"><table class="items ${clase}"><thead><tr>${th}</tr></thead><tbody>${tr || `<tr><td colspan="${t.cols.length}" class="vacio">Sin partidas</td></tr>`}</tbody></table></div>`;
}

export function renderHTML(M) {
  const avisos = M.avisos.map((a) => `<p class="aviso">${esc(a)}</p>`).join('');
  const secciones = M.secciones
    .map((s) => `<section class="sec"><h4>${esc(s.titulo)}</h4>${s.filas ? filas(s.filas) : `<p class="texto">${esc(s.texto)}</p>`}</section>`)
    .join('');
  const firmas = M.firmas
    ? `<div class="firmas">${M.firmas.map((fm) => `<div class="firma"><div class="linea"></div><strong>${esc(fm.rol)}</strong><span>${esc(fm.nombre)}</span>${fm.detalle ? `<span>${esc(fm.detalle)}</span>` : ''}</div>`).join('')}</div><p class="nota-firmas">${esc(M.notaFirmas)}</p>`
    : '';
  const anexo = M.anexo
    ? `<section class="anexo"><h3>${esc(M.anexo.titulo)}</h3><p class="sub">${esc(M.anexo.subtitulo)}</p>${M.anexo.filas.length ? filas(M.anexo.filas) : ''}${tabla(M.anexo.tabla, 'chica')}</section>`
    : '';
  return `
  <article class="hoja${M.anulado ? ' anulado' : ''}">
    <header class="hoja-cab">
      <img src="${LOGO}" alt="Logo Agrobiolquim" class="hoja-logo">
      <h2 class="hoja-marca">${esc(M.marca)}</h2>
      <p class="hoja-eslogan">${esc(M.eslogan)}</p>
    </header>
    <div class="hoja-titulo"><span>${esc(M.titulo)}</span><b>${esc(M.numero)}${M.lote ? ` · Lote ${esc(M.lote)}` : ''}</b></div>
    ${avisos}
    <div class="meta">${M.meta.map(([l, v]) => `<div><span>${esc(l)}</span><b>${esc(v)}</b></div>`).join('')}</div>
    <div class="partes">${M.bloques.map((b) => `<section class="sec"><h4>${esc(b.titulo)}</h4>${filas(b.filas)}</section>`).join('')}</div>
    ${tabla(M.tabla)}
    <table class="totales">${M.totales.map(([l, v, b]) => `<tr class="${b ? 'fuerte' : ''}"><th>${esc(l)}</th><td>${esc(v)}</td></tr>`).join('')}</table>
    ${secciones}
    ${firmas}
    <footer class="hoja-pie">
      <div class="codigos">
      ${M.codigo ? `<div class="codigo">${barcodeSVG(M.codigo)}<small>Código interno: ${esc(M.codigo)}${M.lote ? ` · Lote ${esc(M.lote)}` : ''} — no es autorización tributaria</small></div>` : ''}
      ${M.qr ? `<div class="codigo-qr">${qrSVG(M.qr)}<small>Escanee para ver el documento</small></div>` : M.borrador ? '<div class="codigo-qr pendiente"><small>El código QR, el número y el lote se generan al guardar.</small></div>' : ''}
      </div>
      <p>${esc(M.pie)}</p>
    </footer>
    ${anexo}
  </article>`;
}
