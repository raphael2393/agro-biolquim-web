/* Editor de documentos: ventas Colombia / Ecuador, venta de plantas y recibos de anticipo. */
import { $, $$, aviso, campo, area, selector, vincular, confirmar } from '../ui.js';
import { esc, hoyISO, clonar, dinero, fecha, esFecha, num, numero as fmtNum, diferenciaDias } from '../util.js';
import { PAISES, MONEDAS, CLASES, IMPUESTOS, REGIMENES_EC, FORMAS_PAGO, MEDIOS_PAGO, VARIEDADES, ESPECIES, PROPAGACION } from '../defaults.js';
import { calcularTotales, calcularAnticipo, entregasEstimadas } from '../calc.js';
import { construirModelo, tituloDoc, numeroDoc } from '../layout.js';
import { modeloCompleto } from '../qr.js';
import { llevaLote } from '../store.js';
import { renderHTML } from '../render-html.js';
import { descargarPDF } from '../render-pdf.js';
import { selectorCliente } from './listas.js';
import { serieDe } from '../store.js';

const itemVenta = () => ({ productoId: '', descripcion: '', presentacion: '', cantidad: 1, precio: '', descTipo: 'pct', descuento: 0, impuesto: { tipo: 'pendiente', tarifa: 0 } });
const itemPlanta = () => ({
  especie: ESPECIES[0], variedad: 'Pietro', propagacion: 'franca', ejes: 1, portainjerto: '', cantidad: '', precio: '', descTipo: 'pct', descuento: 0,
  impuesto: { tipo: 'pendiente', tarifa: 0 }, loteProduccion: '', proveedorSemilla: '', loteSemilla: '', fechaSiembra: '', fechaInjerto: '', edadDespacho: '', vivero: '',
});

function emisorPara(cfg, doc) {
  if (doc.tipo === 'anticipo') return clonar(cfg.anticipo[doc.pais]);
  return clonar(doc.pais === 'CO' ? cfg.co : cfg.ec);
}

function claseInicial(cfg, pais) {
  if (pais === 'CO') return 'factura';
  return REGIMENES_EC.find((r) => r.id === cfg.ec.regimen)?.comprobante || 'factura';
}

export function nuevoDocumento(cfg, clave) {
  const hoy = hoyISO();
  const base = { estado: 'vigente', fecha: hoy, cliente: null, observaciones: '' };
  let d;
  if (clave === 'venta-CO' || clave === 'venta-EC') {
    const pais = clave.slice(-2);
    d = { ...base, tipo: 'venta', pais, clase: claseInicial(cfg, pais), moneda: pais === 'CO' ? 'COP' : 'USD', vencimiento: hoy, formaPago: 'Contado', medioPago: 'Efectivo', items: [itemVenta()] };
  } else if (clave === 'plantas') {
    d = {
      ...base, tipo: 'plantas', pais: 'EC', clase: claseInicial(cfg, 'EC'), moneda: 'USD', vencimiento: hoy, formaPago: 'Contado', medioPago: 'Efectivo', items: [itemPlanta()],
      trazabilidad: { origen: '', destino: '', fechaEntrega: hoy, responsableRecepcion: '', registros: '', guiaRemision: '', permisos: '', transportista: '', placa: '', condicion: '' },
    };
  } else {
    d = {
      ...base, tipo: 'anticipo', pais: 'EC', moneda: 'USD', items: [itemPlanta()], referenciaPedido: '', inicioProduccion: hoy, medioPago: 'Transferencia bancaria', referenciaPago: '',
      condiciones: cfg.condicionesAnticipo, anticipo: { modo: 'valor', valor: '' }, plazos: clonar(cfg.plazos),
    };
  }
  d.emisor = emisorPara(cfg, d);
  d.vendedor = d.tipo === 'anticipo' ? d.emisor.ingeniero : d.pais === 'CO' ? cfg.co.vendedor : cfg.ec.vendedor;
  if (d.tipo === 'plantas') d.trazabilidad.origen = d.emisor.ciudad ? [d.emisor.ciudad, d.emisor.provincia].filter(Boolean).join(', ') : cfg.anticipo.EC.ubicacion;
  return d;
}

export function desglosaIVA(doc) {
  return doc.tipo !== 'anticipo' && !(doc.pais === 'EC' && doc.clase === 'notaVenta');
}

export function calcular(doc) {
  doc.totales = calcularTotales(doc.items, doc.moneda, { desglosaIVA: desglosaIVA(doc) });
  if (doc.tipo === 'anticipo') {
    const a = calcularAnticipo(doc.totales.total, doc.anticipo.modo, doc.anticipo.valor, doc.moneda);
    doc.anticipo = { modo: doc.anticipo.modo, valor: doc.anticipo.valor, total: a.total, abono: a.abono, pct: a.pct, saldo: a.saldo };
    return a.errores;
  }
  return [];
}

export function validar(doc, cfg) {
  const e = [];
  const erroresAnticipo = calcular(doc);
  if (!doc.cliente?.nombre) e.push('Seleccione o cree el cliente.');
  if (!esFecha(doc.fecha)) e.push('La fecha de elaboración no es válida.');
  if (doc.tipo !== 'anticipo' && doc.vencimiento && (!esFecha(doc.vencimiento) || doc.vencimiento < doc.fecha)) e.push('La fecha de vencimiento no puede ser anterior a la fecha de elaboración.');
  if (!doc.items.length) e.push('Agregue al menos una partida.');
  doc.items.forEach((it, i) => {
    const n = `Partida ${i + 1}`;
    if (doc.tipo === 'venta' && !String(it.descripcion || '').trim()) e.push(`${n}: escriba la descripción.`);
    if (!(num(it.cantidad) > 0)) e.push(`${n}: la cantidad debe ser mayor que cero.`);
    if (doc.tipo !== 'venta' && num(it.cantidad) > 0 && !Number.isInteger(num(it.cantidad))) e.push(`${n}: la cantidad de plantas debe ser un número entero.`);
    if (!(num(it.precio) > 0)) e.push(`${n}: ingrese el precio unitario.`);
    if (it.descTipo === 'pct' && (num(it.descuento) < 0 || num(it.descuento) > 100)) e.push(`${n}: el descuento debe estar entre 0 % y 100 %.`);
    if (it.descTipo === 'valor' && num(it.descuento) > num(it.cantidad) * num(it.precio)) e.push(`${n}: el descuento supera el valor de la partida.`);
    if (it.impuesto?.tipo === 'gravado' && desglosaIVA(doc) && !(num(it.impuesto.tarifa) > 0)) e.push(`${n}: indique la tarifa de IVA.`);
    if (doc.tipo !== 'venta' && !it.variedad) e.push(`${n}: indique la variedad.`);
    if (it.fechaSiembra && it.fechaInjerto && it.fechaInjerto < it.fechaSiembra) e.push(`${n}: la fecha de injerto es anterior a la de siembra.`);
  });
  if (doc.tipo === 'anticipo') {
    e.push(...erroresAnticipo);
    if (doc.anticipo.modo === 'pct' && (num(doc.anticipo.valor) <= 0 || num(doc.anticipo.valor) > 100)) e.push('El porcentaje de anticipo debe estar entre 0 y 100.');
    if (!esFecha(doc.inicioProduccion)) e.push('Indique la fecha de inicio de producción o espera.');
  }
  if (doc.pais === 'EC' && doc.tipo !== 'anticipo') {
    const comp = REGIMENES_EC.find((r) => r.id === doc.emisor?.regimen)?.comprobante;
    if (comp && ['factura', 'notaVenta'].includes(doc.clase) && doc.clase !== comp)
      e.push(`Según el régimen configurado (${REGIMENES_EC.find((r) => r.id === doc.emisor.regimen).nombre}) corresponde emitir ${comp === 'factura' ? 'factura' : 'nota de venta'}.`);
  }
  return [...new Set(e)];
}

/* ====================================================================== */

export async function vistaEditor(ctx, { nuevo, id, duplicar }) {
  const cfg = await ctx.recargarConfig();
  let doc;
  if (id) {
    doc = clonar(await ctx.store.get('documentos', id));
    if (!doc) throw new Error('El documento no existe.');
    if (doc.estado === 'anulado') throw new Error('Este documento está anulado y no se puede editar.');
  } else if (duplicar) {
    const src = await ctx.store.get('documentos', duplicar);
    if (!src) throw new Error('El documento no existe.');
    doc = clonar(src);
    for (const k of ['id', 'numero', 'lote', 'creado', 'actualizado', 'totales', 'anuladoEl']) delete doc[k];
    doc.estado = 'vigente';
    doc.fecha = hoyISO();
    if (doc.vencimiento) doc.vencimiento = doc.fecha;
    doc.emisor = emisorPara(cfg, doc);
    if (doc.tipo === 'anticipo') {
      doc.plazos = clonar(cfg.plazos);
      doc.referenciaPago = '';
    }
  } else doc = nuevoDocumento(cfg, nuevo);
  if (ctx.modo === 'demo') doc.demo = true;

  const guardado = doc.numero != null;
  const productos = (await ctx.store.list('productos')).filter((p) => p.activo !== false).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  const siguiente = guardado ? null : await ctx.store.peekNext(serieDe(doc));
  const siguienteLote = !guardado && llevaLote(doc) ? await ctx.store.peekNext('lote') : null;
  const esPlanta = doc.tipo !== 'venta';

  const main = $('#main');
  main.innerHTML = `
    <section class="editor">
      <div class="titulo-fila">
        <div><h1>${esc(guardado ? `Editar ${tituloDoc(doc).toLowerCase()} ${numeroDoc(doc)}` : tituloDoc(doc))}</h1>
        <p class="muted numeracion">${
          guardado
            ? `Número ${esc(numeroDoc(doc))}${doc.lote ? ` · Lote ${esc(doc.lote)}` : ''} (no cambian al editar)`
            : `Al guardar se asigna el ${doc.tipo === 'anticipo' ? 'recibo ANT-' : 'N.º '}${siguiente}${siguienteLote ? ` y el lote ${siguienteLote}` : ''}, con su código QR. La numeración nunca se repite.`
        }</p></div>
        <div class="pestanas" role="tablist">
          <button type="button" role="tab" class="activa" data-pest="form" aria-selected="true">Formulario</button>
          <button type="button" role="tab" data-pest="vista" aria-selected="false">Vista previa</button>
        </div>
      </div>
      <div class="editor-cuerpo">
        <form id="form-doc" class="formulario" novalidate></form>
        <aside class="vista-previa" id="vista" aria-label="Vista previa del documento"></aside>
      </div>
      <div class="barra-guardar">
        <div id="resumen-total" class="resumen-total"></div>
        <div class="acciones">
          <button type="button" class="btn" id="cancelar">Cancelar</button>
          <button type="button" class="btn primario" id="guardar">${guardado ? 'Guardar cambios' : 'Guardar'}</button>
          <button type="button" class="btn dorado" id="guardar-pdf">Guardar y descargar PDF</button>
        </div>
      </div>
    </section>`;

  const form = $('#form-doc');
  const vista = $('#vista');
  let t = null;
  const refrescar = () => {
    clearTimeout(t);
    t = setTimeout(() => {
      if (!form.isConnected) return; // el usuario ya salió del editor
      calcular(doc);
      const M = construirModelo(doc, { siguienteNumero: siguiente, siguienteLote });
      vista.innerHTML = renderHTML(M);
      const tot = doc.totales;
      $('#resumen-total').innerHTML =
        doc.tipo === 'anticipo'
          ? `Total <b>${dinero(doc.anticipo.total, doc.moneda)}</b> · Abono <b>${dinero(doc.anticipo.abono, doc.moneda)}</b> · Saldo <b>${dinero(doc.anticipo.saldo, doc.moneda)}</b>`
          : `Total <b>${dinero(tot.total, doc.moneda)}</b>${tot.iva ? ` · IVA ${dinero(tot.iva, doc.moneda)}` : ''}`;
      tot.lineas.forEach((l, i) => {
        const el = form.querySelector(`[data-total-linea="${i}"]`);
        if (el) el.textContent = dinero(l.base, doc.moneda) + (l.iva ? ` + IVA ${dinero(l.iva, doc.moneda)}` : '');
      });
      const ab = form.querySelector('[data-calc-anticipo]');
      if (ab) {
        const a = calcularAnticipo(tot.total, doc.anticipo.modo, doc.anticipo.valor, doc.moneda);
        ab.innerHTML = `Total del pedido: <b>${dinero(a.total, doc.moneda)}</b> · Abono: <b>${dinero(a.abono, doc.moneda)}</b>${doc.anticipo.modo === 'valor' && a.total ? ` (${fmtNum(a.pct, 2)} %)` : ''} · Saldo pendiente: <b>${dinero(a.saldo, doc.moneda)}</b>${
          a.errores.length && (num(doc.anticipo.valor) || a.abono) ? `<br><span class="error">${esc(a.errores.join(' '))}</span>` : ''
        }`;
      }
      const ent = form.querySelector('[data-entregas]');
      if (ent) {
        const e = entregasEstimadas(doc.items, doc.inicioProduccion, doc.plazos);
        ent.innerHTML = e.completa
          ? `<ul>${e.porItem.map((x, i) => `<li>Partida ${i + 1} (${esc(x.tipo)}, ${x.dias} días): <b>${fecha(x.fecha)}</b></li>`).join('')}</ul>${e.porItem.length > 1 ? `<p>Entrega completa estimada: <b>${fecha(e.completa)}</b> (plazo más largo)</p>` : ''}`
          : '<p class="muted">Indique la fecha de inicio para calcular las entregas.</p>';
      }
    }, 120);
  };

  const pintar = () => {
    const y = window.scrollY;
    form.innerHTML = formHTML(doc, cfg, productos, guardado);
    selectorCliente(ctx, form.querySelector('#cliente-sel'), {
      pais: doc.pais,
      valor: doc.cliente,
      alElegir: (c) => {
        doc.cliente = c ? clonar(c) : null;
        ctx.sucio = true;
        refrescar();
      },
    });
    window.scrollTo(0, y);
    refrescar();
  };

  vincular(form, doc, (k, el, tipoEvento) => {
    ctx.sucio = true;
    // Las listas disparan "input" y "change": se procesan una sola vez.
    if (el.tagName === 'SELECT' && tipoEvento === 'input') return;
    let estructural = false;
    let m;
    if (k === 'pais' && !guardado) {
      doc.emisor = emisorPara(cfg, doc);
      if (doc.tipo !== 'anticipo') {
        doc.clase = claseInicial(cfg, doc.pais);
        doc.vendedor = doc.pais === 'CO' ? cfg.co.vendedor : cfg.ec.vendedor;
      } else doc.vendedor = doc.emisor.ingeniero;
      doc.items.forEach((it) => (it.impuesto = impuestoProducto(productos, it, doc.pais)));
      estructural = true;
    }
    if (k === 'moneda') {
      doc.items.forEach((it) => (it.precio = precioCatalogo(productos, it, doc) ?? ''));
      if (doc.tipo === 'anticipo' && doc.anticipo.modo === 'valor') doc.anticipo.valor = '';
      aviso('Moneda cambiada: los precios no se convierten. Se cargaron los del catálogo donde existen; revise los demás.', 'info');
      estructural = true;
    }
    if ((m = k.match(/^items\.(\d+)\.productoId$/))) {
      const it = doc.items[+m[1]];
      const p = productos.find((x) => x.id === it.productoId);
      if (p) {
        it.descripcion = p.nombre;
        it.presentacion = p.presentacion || '';
        const pr = precioCatalogo(productos, it, doc);
        it.precio = pr ?? '';
        it.impuesto = impuestoProducto(productos, it, doc.pais);
        if (pr == null) aviso(`"${p.nombre}" no tiene precio registrado para ${PAISES[doc.pais]} en ${doc.moneda}. Escríbalo en la partida.`, 'info');
      }
      estructural = true;
    }
    if (/^items\.\d+\.(propagacion|ejes|descTipo|impuesto\.tipo)$/.test(k) || ['clase', 'anticipo.modo'].includes(k)) estructural = true;
    if (/impuesto\.tipo$/.test(k)) {
      const i = +k.split('.')[1];
      if (doc.items[i].impuesto.tipo !== 'gravado') doc.items[i].impuesto.tarifa = 0;
    }
    if (estructural && tipoEvento === 'change') pintar();
    else refrescar();
  });

  form.addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-accion]');
    if (!b) return;
    const a = b.dataset.accion;
    if (a === 'agregar') {
      const ultimo = doc.items[doc.items.length - 1];
      const nuevoIt = esPlanta ? { ...itemPlanta(), ...(ultimo ? { especie: ultimo.especie, precio: '', impuesto: clonar(ultimo.impuesto) } : {}) } : itemVenta();
      doc.items.push(nuevoIt);
      ctx.sucio = true;
      pintar();
      form.querySelectorAll('.item')[doc.items.length - 1]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (a === 'quitar') {
      const i = +b.dataset.i;
      if (doc.items.length === 1) return aviso('El documento debe tener al menos una partida.', 'error');
      doc.items.splice(i, 1);
      ctx.sucio = true;
      pintar();
    }
    if (a === 'emisor') {
      if (await confirmar('Actualizar datos del emisor', 'Se reemplazarán los datos del emisor de este documento por los de la configuración actual. ¿Continuar?')) {
        doc.emisor = emisorPara(cfg, doc);
        if (doc.tipo === 'anticipo') doc.plazos = clonar(cfg.plazos);
        ctx.sucio = true;
        pintar();
      }
    }
  });

  $$('.pestanas [data-pest]').forEach((b) =>
    b.addEventListener('click', () => {
      $$('.pestanas [data-pest]').forEach((x) => {
        x.classList.toggle('activa', x === b);
        x.setAttribute('aria-selected', String(x === b));
      });
      main.querySelector('.editor').dataset.ver = b.dataset.pest;
    })
  );

  const guardar = async (pdf) => {
    const errores = validar(doc, cfg);
    const caja = form.querySelector('#errores');
    if (errores.length) {
      caja.innerHTML = `<b>Revise lo siguiente:</b><ul>${errores.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
      caja.hidden = false;
      main.querySelector('.editor').dataset.ver = 'form';
      caja.scrollIntoView({ behavior: 'smooth', block: 'center' });
      aviso('El documento tiene datos incompletos.', 'error');
      return;
    }
    caja.hidden = true;
    const botones = $$('.barra-guardar button');
    botones.forEach((x) => (x.disabled = true));
    try {
      calcular(doc);
      const g = await ctx.store.saveDocument(doc);
      ctx.sucio = false;
      aviso(`${g.tipo === 'anticipo' ? 'Recibo' : 'Documento'} ${numeroDoc(g)} guardado.`);
      if (pdf) {
        try {
          await descargarPDF(await modeloCompleto(g));
        } catch (err) {
          console.error(err);
          aviso('Se guardó, pero no se pudo generar el PDF: ' + err.message, 'error');
        }
      }
      ctx.ir(`#/doc/${g.id}`);
    } catch (err) {
      console.error(err);
      aviso(err.message, 'error');
    } finally {
      botones.forEach((x) => (x.disabled = false));
    }
  };
  $('#guardar').onclick = () => guardar(false);
  $('#guardar-pdf').onclick = () => guardar(true);
  $('#cancelar').onclick = () => history.length > 1 ? history.back() : ctx.ir('#/');

  pintar();
}

function precioCatalogo(productos, it, doc) {
  const p = productos.find((x) => x.id === it.productoId);
  const v = p?.precios?.[`${doc.pais}-${doc.moneda}`];
  return v == null || v === '' ? null : Number(v);
}

function impuestoProducto(productos, it, pais) {
  const p = productos.find((x) => x.id === it.productoId);
  return clonar(p?.impuesto?.[pais] || { tipo: 'pendiente', tarifa: 0 });
}

/* ---------------------------- Formulario ---------------------------- */

function formHTML(doc, cfg, productos, guardado) {
  const paises = Object.entries(PAISES).map(([id, nombre]) => ({ id, nombre }));
  const monedas = Object.entries(MONEDAS).map(([id, nombre]) => ({ id, nombre }));
  const desglosa = desglosaIVA(doc);
  let cab = '';

  if (doc.tipo === 'anticipo') {
    cab += guardado
      ? `<p class="dato-fijo">Perfil del recibo: <b>${PAISES[doc.pais]}</b></p>`
      : selector('Perfil del recibo (datos del receptor)', 'pais', doc.pais, paises.map((p) => ({ ...p, nombre: `Recibo con datos de ${p.nombre}` })));
  } else if (doc.tipo === 'plantas') {
    cab += guardado ? `<p class="dato-fijo">País del emisor: <b>${PAISES[doc.pais]}</b></p>` : selector('País del emisor', 'pais', doc.pais, paises);
  }
  if (doc.tipo !== 'anticipo') {
    let clases = CLASES[doc.pais];
    let ayuda = '';
    if (doc.pais === 'EC') {
      const reg = REGIMENES_EC.find((r) => r.id === doc.emisor?.regimen);
      ayuda = reg?.comprobante
        ? `Régimen configurado: ${reg.nombre} → corresponde ${reg.comprobante === 'factura' ? 'factura' : 'nota de venta'}.`
        : 'Régimen tributario sin definir en Configuración: confirme con el SRI si corresponde factura o nota de venta.';
      if (reg?.comprobante) clases = clases.filter((c) => !['factura', 'notaVenta'].includes(c.id) || c.id === reg.comprobante);
    }
    cab += selector('Tipo de documento', 'clase', doc.clase, clases, { ayuda });
  }
  cab += selector('Moneda', 'moneda', doc.moneda, monedas, { ayuda: 'La moneda no cambia el país ni los datos del emisor.' });
  cab += campo('Fecha de elaboración', 'fecha', doc.fecha, { tipo: 'date', req: true });
  if (doc.tipo !== 'anticipo') cab += campo('Fecha de vencimiento', 'vencimiento', doc.vencimiento, { tipo: 'date' });
  cab += campo(doc.tipo === 'anticipo' ? 'Ingeniero encargado' : 'Vendedor', 'vendedor', doc.vendedor);
  if (doc.tipo === 'anticipo') {
    cab += campo('Referencia del pedido', 'referenciaPedido', doc.referenciaPedido);
    cab += campo('Inicio de producción o espera', 'inicioProduccion', doc.inicioProduccion, { tipo: 'date', req: true, ayuda: 'Desde esta fecha se cuentan los días calendario.' });
  }

  const e = doc.emisor || {};
  const resumenEmisor =
    doc.tipo === 'anticipo'
      ? `${esc(e.receptor)} · ${esc(e.ubicacion)}${e.direccion ? ' · ' + esc(e.direccion) : ''}${e.ejemplos?.direccion ? ' <em class="chip-ejemplo">dirección de ejemplo</em>' : ''} · ${esc(e.telefonos)}`
      : doc.pais === 'CO'
        ? `${esc(e.marca)} · NIT ${esc(e.nit)} · ${esc(e.ciudad)}, ${esc(e.departamento)} · ${esc(e.telefono)}`
        : `${esc(e.emisor)}${e.ruc ? ' · RUC ' + esc(e.ruc) : ' · <em class="chip-ejemplo">RUC sin registrar</em>'} · ${esc(e.telefonos)}`;

  const items = doc.items.map((it, i) => (doc.tipo === 'venta' ? itemVentaHTML(it, i, doc, productos, desglosa) : itemPlantaHTML(it, i, doc, desglosa))).join('');

  let pago = '';
  if (doc.tipo === 'anticipo') {
    pago = `<fieldset><legend>Anticipo recibido</legend><div class="rejilla">
      ${selector('Forma de ingresar el abono', 'anticipo.modo', doc.anticipo.modo, [{ id: 'valor', nombre: 'Valor fijo' }, { id: 'pct', nombre: 'Porcentaje del total' }])}
      ${campo(doc.anticipo.modo === 'pct' ? 'Porcentaje de anticipo (%)' : `Abono recibido (${doc.moneda})`, 'anticipo.valor', doc.anticipo.valor, { tipo: 'number', req: true })}
      ${selector('Medio de pago', 'medioPago', doc.medioPago, MEDIOS_PAGO)}
      ${campo('Referencia del pago', 'referenciaPago', doc.referenciaPago, { ayuda: 'N.º de transferencia, comprobante, etc.' })}
      <p class="calc ancho" data-calc-anticipo></p></div></fieldset>
      <fieldset><legend>Plazos de entrega estimados</legend>
        <p class="muted">Franca de un eje: ${doc.plazos.franca1} días · Franca de doble eje: ${doc.plazos.franca2} días · Injertada: ${doc.plazos.injertada} días (editables en Configuración).</p>
        <div data-entregas></div></fieldset>
      ${area('Condiciones', 'condiciones', doc.condiciones, { filas: 3 })}`;
  } else {
    pago = `<fieldset><legend>Pago</legend><div class="rejilla">
      ${selector('Forma de pago', 'formaPago', doc.formaPago, FORMAS_PAGO)}
      ${selector('Medio de pago', 'medioPago', doc.medioPago, MEDIOS_PAGO)}</div></fieldset>`;
  }

  const tr = doc.trazabilidad;
  const traz =
    doc.tipo === 'plantas'
      ? `<fieldset><legend>Despacho y trazabilidad (anexo del PDF)</legend><div class="rejilla">
      ${campo('Origen', 'trazabilidad.origen', tr.origen)}
      ${campo('Destino', 'trazabilidad.destino', tr.destino)}
      ${campo('Fecha de entrega', 'trazabilidad.fechaEntrega', tr.fechaEntrega, { tipo: 'date' })}
      ${campo('Responsable de recepción', 'trazabilidad.responsableRecepcion', tr.responsableRecepcion)}
      ${campo('Registros (ICA / Agrocalidad u otros)', 'trazabilidad.registros', tr.registros, { ayuda: 'Solo cuando correspondan.' })}
      ${campo('Guía de remisión', 'trazabilidad.guiaRemision', tr.guiaRemision)}
      ${campo('Permisos', 'trazabilidad.permisos', tr.permisos)}
      ${campo('Transportista', 'trazabilidad.transportista', tr.transportista)}
      ${campo('Placa del vehículo', 'trazabilidad.placa', tr.placa)}
      ${area('Condición observada al despacho', 'trazabilidad.condicion', tr.condicion, { filas: 2, clase: 'ancho' })}
    </div></fieldset>`
      : '';

  return `
    <div id="errores" class="caja-errores" role="alert" hidden></div>
    ${doc.demo ? '<p class="aviso-demo">Documento de demostración: se guarda aparte y no afecta los datos reales.</p>' : ''}
    <fieldset><legend>Datos del documento</legend><div class="rejilla">${cab}</div>
      <div class="emisor-resumen"><span><b>${doc.tipo === 'anticipo' ? 'Recibe' : 'Emisor'}:</b> ${resumenEmisor}</span>${guardado ? '<button type="button" class="btn chico" data-accion="emisor">Usar datos actuales de Configuración</button>' : '<a class="btn chico" href="#/configuracion">Editar en Configuración</a>'}</div>
    </fieldset>
    <fieldset><legend>Cliente</legend><div id="cliente-sel"></div></fieldset>
    <fieldset><legend>${doc.tipo === 'venta' ? 'Productos y servicios' : 'Plantas'}</legend>
      ${doc.tipo !== 'venta' ? '<p class="muted">La cantidad es el número de plantas individuales; el número de ejes no la multiplica. Puede combinar varias clases de plantas en el mismo pedido.</p>' : ''}
      <div class="items">${items}</div>
      <button type="button" class="btn" data-accion="agregar">+ Agregar ${doc.tipo === 'venta' ? 'producto' : 'clase de planta'}</button>
    </fieldset>
    ${pago}
    ${traz}
    ${area('Observaciones', 'observaciones', doc.observaciones, { filas: 3 })}`;
}

function descuentoHTML(it, i, doc) {
  return `${selector('Tipo de descuento', `items.${i}.descTipo`, it.descTipo, [{ id: 'pct', nombre: 'Porcentaje (%)' }, { id: 'valor', nombre: `Valor (${doc.moneda})` }])}
    ${campo(it.descTipo === 'valor' ? `Descuento (${doc.moneda})` : 'Descuento (%)', `items.${i}.descuento`, it.descuento, { tipo: 'number' })}`;
}

function impuestoHTML(it, i, doc, desglosa) {
  if (!desglosa) return '';
  const imp = it.impuesto || { tipo: 'pendiente' };
  return `${selector('IVA', `items.${i}.impuesto.tipo`, imp.tipo, IMPUESTOS[doc.pais])}
    ${imp.tipo === 'gravado' ? campo('Tarifa IVA (%)', `items.${i}.impuesto.tarifa`, imp.tarifa || '', { tipo: 'number', req: true }) : ''}`;
}

function itemVentaHTML(it, i, doc, productos, desglosa) {
  const ops = [{ id: '', nombre: '— Descripción libre —' }, ...productos.map((p) => ({ id: p.id, nombre: p.nombre + (p.presentacion ? ` (${p.presentacion})` : '') }))];
  if (it.productoId && !productos.some((p) => p.id === it.productoId)) ops.push({ id: it.productoId, nombre: `${it.descripcion} (ya no está en el catálogo)` });
  return `<div class="item"><header><b>Partida ${i + 1}</b><button type="button" class="btn chico peligro-suave" data-accion="quitar" data-i="${i}" aria-label="Quitar partida ${i + 1}">Quitar</button></header>
    <div class="rejilla">
      ${selector('Producto del catálogo', `items.${i}.productoId`, it.productoId, ops, { clase: 'ancho' })}
      ${campo('Descripción', `items.${i}.descripcion`, it.descripcion, { req: true })}
      ${campo('Presentación', `items.${i}.presentacion`, it.presentacion)}
      ${campo('Cantidad', `items.${i}.cantidad`, it.cantidad, { tipo: 'number', req: true })}
      ${campo(`Precio unitario (${doc.moneda})`, `items.${i}.precio`, it.precio, { tipo: 'number', req: true })}
      ${descuentoHTML(it, i, doc)}
      ${impuestoHTML(it, i, doc, desglosa)}
    </div><p class="total-linea">Valor: <b data-total-linea="${i}"></b></p></div>`;
}

function itemPlantaHTML(it, i, doc, desglosa) {
  const inj = it.propagacion === 'injertada';
  const completo = doc.tipo === 'plantas';
  const lista = (id, ops) => `<datalist id="${id}">${ops.map((o) => `<option value="${esc(o)}">`).join('')}</datalist>`;
  let edadAuto = '';
  if (completo && it.fechaSiembra && doc.trazabilidad?.fechaEntrega) {
    const d = diferenciaDias(it.fechaSiembra, doc.trazabilidad.fechaEntrega);
    if (d != null && d >= 0) edadAuto = `Calculada: ${d} días (siembra → entrega)`;
  }
  return `<div class="item planta"><header><b>Partida ${i + 1}</b><button type="button" class="btn chico peligro-suave" data-accion="quitar" data-i="${i}" aria-label="Quitar partida ${i + 1}">Quitar</button></header>
    <div class="rejilla">
      ${campo('Especie', `items.${i}.especie`, it.especie, { attrs: `list="dl-esp-${i}"` })}${lista(`dl-esp-${i}`, ESPECIES)}
      ${campo('Variedad', `items.${i}.variedad`, it.variedad, { req: true, attrs: `list="dl-var-${i}"`, ayuda: 'Pietro, Eterei u otra' })}${lista(`dl-var-${i}`, VARIEDADES)}
      ${selector('Tipo de propagación', `items.${i}.propagacion`, it.propagacion, Object.entries(PROPAGACION).map(([id, nombre]) => ({ id, nombre })))}
      ${selector('Número de ejes', `items.${i}.ejes`, String(it.ejes), [{ id: '1', nombre: 'Un eje' }, { id: '2', nombre: 'Doble eje' }])}
      ${inj ? campo('Portainjerto', `items.${i}.portainjerto`, it.portainjerto) : ''}
      ${campo('Cantidad de plantas', `items.${i}.cantidad`, it.cantidad, { tipo: 'number', req: true, attrs: 'step="1"' })}
      ${campo(`Precio por planta (${doc.moneda})`, `items.${i}.precio`, it.precio, { tipo: 'number', req: true })}
      ${descuentoHTML(it, i, doc)}
      ${impuestoHTML(it, i, doc, desglosa)}
      ${
        completo
          ? `${campo('Lote de producción', `items.${i}.loteProduccion`, it.loteProduccion)}
      ${campo('Proveedor de semilla', `items.${i}.proveedorSemilla`, it.proveedorSemilla)}
      ${campo('Lote de semilla', `items.${i}.loteSemilla`, it.loteSemilla)}
      ${campo('Fecha de siembra', `items.${i}.fechaSiembra`, it.fechaSiembra, { tipo: 'date' })}
      ${inj ? campo('Fecha de injerto', `items.${i}.fechaInjerto`, it.fechaInjerto, { tipo: 'date' }) : ''}
      ${campo('Edad al despacho', `items.${i}.edadDespacho`, it.edadDespacho, { ayuda: edadAuto || 'Vacío = se calcula con la fecha de siembra y la de entrega.' })}
      ${campo('Vivero o proveedor', `items.${i}.vivero`, it.vivero)}`
          : ''
      }
    </div><p class="total-linea">Valor: <b data-total-linea="${i}"></b></p></div>`;
}
