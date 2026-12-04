/* Visor del código QR: muestra el documento con los datos que trae el enlace. */
import { decodificar } from './qr.js';
import { esc, dinero, fechaLarga, numero as fmtNum } from './util.js';
import { APP, PAISES } from './defaults.js';

const cont = document.getElementById('ver');

function filasKV(rows) {
  return `<dl class="kv">${rows.filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '').map(([l, v]) => `<dt>${esc(l)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;
}

function pintar(d) {
  const m = d.m === 'USD' ? 'USD' : 'COP';
  const $ = (v) => dinero(Number(v) || 0, m);
  document.title = `${d.c} ${d.n} — Agrobiolquim`;
  const filas = (d.i || [])
    .map(([desc, cant, precio, descu, valor], i) => `<tr><td class="a-c" data-h="#">${i + 1}</td><td data-h="Descripción">${esc(desc)}</td><td class="a-r" data-h="Cantidad">${fmtNum(cant, cant % 1 ? 2 : 0)}</td><td class="a-r" data-h="Precio unit.">${$(precio)}</td><td class="a-r" data-h="Descuento">${descu ? $(descu) : '—'}</td><td class="a-r" data-h="Valor">${$(valor)}</td></tr>`)
    .join('');
  let totales = '';
  if (d.a) {
    totales = `<tr class="fuerte"><th>Valor total del pedido</th><td>${$(d.a[0])}</td></tr><tr class="fuerte"><th>Abono recibido</th><td>${$(d.a[1])}</td></tr><tr class="fuerte"><th>Saldo pendiente</th><td>${$(d.a[2])}</td></tr>`;
  } else if (d.s) {
    const [bruto, descs, iva, total, desglosa] = d.s;
    totales = `<tr><th>Subtotal bruto</th><td>${$(bruto)}</td></tr>${descs ? `<tr><th>Descuentos</th><td>- ${$(descs)}</td></tr>` : ''}${desglosa ? `<tr><th>IVA</th><td>${$(iva)}</td></tr>` : '<tr><th colspan="2">Sin desglose de IVA</th></tr>'}<tr class="fuerte"><th>TOTAL</th><td>${$(total)}</td></tr>`;
  }
  cont.innerHTML = `
    <article class="hoja${d.x ? ' anulado' : ''}">
      <header class="hoja-cab">
        <img src="img/logo-ui.png" alt="Logo Agrobiolquim" class="hoja-logo">
        <h2 class="hoja-marca">${esc(APP.marca)}</h2>
        <p class="hoja-eslogan">${esc(APP.eslogan)}</p>
      </header>
      <div class="hoja-titulo"><span>${esc(String(d.c).toUpperCase())}</span><b>${esc(d.n)}${d.l ? ` · Lote ${esc(d.l)}` : ''}</b></div>
      ${d.x ? '<p class="estado mal">DOCUMENTO ANULADO</p>' : ''}
      ${d.d ? '<p class="estado mal">DOCUMENTO DE DEMOSTRACIÓN — SIN VALIDEZ</p>' : ''}
      <div class="meta">
        ${[['Número', d.n], ['Lote', d.l], ['Fecha', fechaLarga(d.f)], ['País', PAISES[d.p]], ['Moneda', m === 'USD' ? 'Dólares (USD)' : 'Pesos colombianos (COP)']]
          .filter(([, v]) => v)
          .map(([l, v]) => `<div><span>${esc(l)}</span><b>${esc(v)}</b></div>`)
          .join('')}
      </div>
      <div class="partes">
        <section class="sec"><h4>${d.t === 'anticipo' ? 'Recibe el anticipo' : 'Emisor'}</h4>${filasKV([['Nombre', d.e?.[0]], ['Identificación', d.e?.[1]]])}</section>
        <section class="sec"><h4>Cliente</h4>${filasKV([['Nombre', d.k?.[0]], ['Identificación', d.k?.[1]]])}</section>
      </div>
      <div class="tabla-wrap"><table class="items"><thead><tr><th style="width:5%">#</th><th>Descripción</th><th>Cantidad</th><th>Precio unit.</th><th>Descuento</th><th>Valor</th></tr></thead><tbody>${filas}</tbody></table></div>
      ${d.r ? `<p class="muted">Y ${d.r} partida(s) más: consulte el PDF del documento.</p>` : ''}
      <table class="totales">${totales}</table>
      <footer class="hoja-pie">
        <p>Código interno: ${esc(d.g)}</p>
        <p>Datos contenidos en el código QR del documento. Es un documento comercial de Agrobiolquim; ${
          d.t === 'anticipo' ? 'no es una factura ni un comprobante electrónico.' : d.p === 'CO' ? 'no es una factura electrónica validada por la DIAN.' : 'no es un comprobante electrónico autorizado por el SRI.'
        } Para confirmar su autenticidad, compare con el documento original.</p>
      </footer>
    </article>`;
}

(async () => {
  const codigo = location.hash.slice(1);
  if (!codigo) {
    cont.innerHTML = '<section class="panel"><h1>Sin documento</h1><p>Abra esta página escaneando el código QR impreso en un documento de Agrobiolquim.</p></section>';
    return;
  }
  try {
    pintar(await decodificar(codigo));
  } catch (e) {
    console.error(e);
    cont.innerHTML = '<section class="panel"><h1>No se pudo leer el código</h1><p class="error">El código QR está incompleto o dañado. Escanéelo de nuevo o solicite el documento original.</p></section>';
  }
})();
