/* Convierte un documento guardado en un "modelo de impresión" neutral.
   Lo usan tanto la vista previa HTML como el generador de PDF, para que
   ambos muestren exactamente los mismos datos. */
import { dinero, fecha, fechaLarga, numero as fmtNum, diferenciaDias } from './util.js';
import { APP, PAISES, nombreClase, nombreImpuesto, TIPOS_ID, REGIMENES_EC, PROPAGACION, descripcionPlanta } from './defaults.js';
import { entregasEstimadas, tipoPlazo } from './calc.js';

export function numeroDoc(doc) {
  if (doc.numero == null) return null;
  return doc.tipo === 'anticipo' ? `ANT-${doc.numero}` : `N.º ${doc.numero}`;
}

export function codigoInterno(doc) {
  if (doc.numero == null) return null;
  return `AGB-${doc.tipo === 'anticipo' ? 'ANT' : 'V'}-${doc.numero}-${doc.pais}`;
}

export function tituloDoc(doc) {
  if (doc.tipo === 'anticipo') return 'Recibo de anticipo — Plantulación';
  if (doc.tipo === 'plantas') return `${nombreClase(doc.pais, doc.clase)} — Venta de plantas`;
  return nombreClase(doc.pais, doc.clase);
}

const tipoId = (t) => TIPOS_ID.find((x) => x.id === t)?.nombre || t || '';
const f = (filas) => filas.filter((r) => r && r[1] !== undefined && r[1] !== null && String(r[1]).trim() !== '');

function etiquetaIVA(pais, linea) {
  if (linea.tipo === 'gravado') return `${fmtNum(linea.tarifa, linea.tarifa % 1 ? 2 : 0)} %`;
  return { exento: 'Exento', excluido: 'Excluido', tarifa0: '0 %', noObjeto: 'No objeto', pendiente: 'Por definir', sinDesglose: '—' }[linea.tipo] || '—';
}

function bloqueCliente(cliente) {
  const c = cliente || {};
  return {
    titulo: 'Cliente',
    filas: f([
      ['Nombre / razón social', c.nombre],
      ['Identificación', c.numId ? `${tipoId(c.tipoId)} ${c.numId}` : ''],
      ['Celular', c.celular],
      ['Correo', c.correo],
      ['Dirección', c.direccion],
      ['Ciudad', [c.ciudad, c.region].filter(Boolean).join(', ')],
      ['Lugar de entrega', c.lugarEntrega],
    ]),
  };
}

function bloqueEmisor(doc) {
  const e = doc.emisor || {};
  if (doc.tipo === 'anticipo') {
    const ej = e.ejemplos || {};
    return {
      titulo: 'Recibe el anticipo',
      filas: f([
        ['Nombre', e.receptor],
        ['Identificación', e.identificacion],
        ['Ubicación', e.ubicacion],
        ['Dirección', e.direccion ? e.direccion + (ej.direccion ? ' (dato de ejemplo)' : '') : ''],
        ['Contacto', e.telefonos],
      ]),
    };
  }
  if (doc.pais === 'CO') {
    return {
      titulo: 'Emisor',
      filas: f([
        ['Marca', e.marca],
        ['Razón social', e.razonSocial],
        ['NIT', e.nit],
        ['Dirección', e.direccion],
        ['Ciudad', [e.ciudad, e.departamento].filter(Boolean).join(', ')],
        ['Contacto', e.telefono],
        ['Correo', e.correo],
        ['Régimen', e.regimen],
        ['Responsabilidades', e.responsabilidades],
        ['Resolución / autorización', e.resolucion],
      ]),
    };
  }
  return {
    titulo: 'Emisor',
    filas: f([
      ['Emisor', e.emisor],
      ['Razón social', e.razonSocial],
      ['RUC', e.ruc],
      ['Dirección', e.direccion],
      ['Ciudad', [e.ciudad, e.provincia].filter(Boolean).join(', ')],
      ['Contacto', e.telefonos],
      ['Correo', e.correo],
      ['Régimen', REGIMENES_EC.find((r) => r.id === e.regimen)?.nombre],
      ['Obligado a llevar contabilidad', e.obligadoContabilidad],
      ['Establecimiento / punto de emisión', e.establecimiento || e.puntoEmision ? `${e.establecimiento || '—'} / ${e.puntoEmision || '—'}` : ''],
    ]),
  };
}

function avisoLegal(doc) {
  if (doc.tipo === 'anticipo') return 'Recibo de anticipo generado por la aplicación Agrobiolquim. No es una factura ni un comprobante electrónico.';
  return doc.pais === 'CO'
    ? 'Documento comercial generado por la aplicación Agrobiolquim. No es una factura electrónica validada por la DIAN y no tiene CUFE.'
    : 'Documento comercial generado por la aplicación Agrobiolquim. No es un comprobante electrónico autorizado por el SRI y no tiene clave de acceso.';
}

export function construirModelo(doc, { siguienteNumero = null, siguienteLote = null } = {}) {
  const m = doc.moneda;
  const t = doc.totales;
  const borrador = doc.numero == null;
  const M = {
    marca: APP.marca,
    eslogan: APP.eslogan,
    titulo: tituloDoc(doc).toUpperCase(),
    numero: borrador ? (siguienteNumero ? `Borrador (próximo ${doc.tipo === 'anticipo' ? 'ANT-' : 'N.º '}${siguienteNumero})` : 'Borrador') : numeroDoc(doc),
    borrador,
    anulado: doc.estado === 'anulado',
    pais: PAISES[doc.pais],
    meta: [],
    bloques: [bloqueEmisor(doc), bloqueCliente(doc.cliente)],
    tabla: null,
    totales: [],
    secciones: [],
    avisos: [],
    firmas: null,
    anexo: null,
    codigo: codigoInterno(doc),
    pie: avisoLegal(doc),
    lote: doc.lote || null,
    nombreArchivo: `${doc.tipo === 'anticipo' ? 'Anticipo' : doc.tipo === 'plantas' ? 'Venta-plantas' : 'Venta'}-${borrador ? 'borrador' : doc.numero}${doc.lote ? '-' + doc.lote : ''}-${doc.pais}.pdf`,
  };

  M.meta = f([
    ['Lote', doc.tipo === 'anticipo' ? '' : doc.lote || (borrador ? (siguienteLote ? `${siguienteLote} (se asigna al guardar)` : 'Se asigna al guardar') : '')],
    ['Fecha', fechaLarga(doc.fecha)],
    ['Vence', doc.tipo !== 'anticipo' ? fecha(doc.vencimiento) : ''],
    ['País', PAISES[doc.pais]],
    ['Moneda', m === 'USD' ? 'Dólares (USD)' : 'Pesos colombianos (COP)'],
    ['Vendedor', doc.vendedor],
    ['Forma de pago', doc.formaPago],
    ['Medio de pago', doc.tipo !== 'anticipo' ? doc.medioPago : ''],
  ]);

  if (doc.tipo === 'anticipo') return modeloAnticipo(doc, M);

  const desglosa = t.desglosaIVA;
  const cols = [
    { h: '#', a: 'c', w: 4 },
    { h: doc.tipo === 'plantas' ? 'Descripción de las plantas' : 'Descripción', a: 'l', w: 40 },
    { h: doc.tipo === 'plantas' ? 'Plantas' : 'Cant.', a: 'r', w: 9 },
    { h: doc.tipo === 'plantas' ? 'Precio por planta' : 'Precio unit.', a: 'r', w: 15 },
    { h: 'Descuento', a: 'r', w: 12 },
  ];
  if (desglosa) cols.push({ h: 'IVA', a: 'c', w: 8 });
  cols.push({ h: 'Valor', a: 'r', w: 16 });
  const filas = doc.items.map((it, i) => {
    const l = t.lineas[i];
    let desc = doc.tipo === 'plantas' ? descripcionPlanta(it) : it.descripcion || '';
    if (doc.tipo !== 'plantas' && it.presentacion) desc += ` — ${it.presentacion}`;
    if (doc.tipo === 'plantas' && it.loteProduccion) desc += ` · Lote ${it.loteProduccion}`;
    const fila = [String(i + 1), desc, fmtNum(l.cantidad, l.cantidad % 1 ? 2 : 0), dinero(l.precio, m), l.descuento ? dinero(l.descuento, m) + (it.descTipo !== 'valor' && it.descuento ? ` (${fmtNum(it.descuento, it.descuento % 1 ? 2 : 0)} %)` : '') : '—'];
    if (desglosa) fila.push(etiquetaIVA(doc.pais, l));
    fila.push(dinero(l.base, m));
    return fila;
  });
  M.tabla = { cols, filas };

  M.totales.push(['Subtotal bruto', dinero(t.bruto, m)]);
  if (t.descuentos) M.totales.push(['Descuentos', '- ' + dinero(t.descuentos, m)]);
  if (desglosa) {
    const nombres = { tarifa0: 'Base tarifa 0 %', exento: 'Base exenta', excluido: 'Base excluida', noObjeto: 'Base no objeto de IVA', pendiente: 'Base con IVA por definir' };
    for (const [k, v] of Object.entries(t.bases)) {
      if (k.startsWith('gravado-')) M.totales.push([`Base gravada ${fmtNum(+k.slice(8), +k.slice(8) % 1 ? 2 : 0)} %`, dinero(v, m)]);
      else M.totales.push([nombres[k] || k, dinero(v, m)]);
    }
    for (const [tar, v] of Object.entries(t.ivas)) M.totales.push([`IVA ${fmtNum(+tar, +tar % 1 ? 2 : 0)} %`, dinero(v, m)]);
    M.totales.push(['TOTAL', dinero(t.total, m), true]);
  } else {
    M.totales.push(['Subtotal', dinero(t.subtotal, m)]);
    M.totales.push(['TOTAL', dinero(t.total, m), true]);
    M.avisos.push('Nota de venta: el valor total no discrimina IVA.');
  }
  if (desglosa && t.pendientes) M.avisos.push('Hay productos con tratamiento tributario por definir: no se calculó IVA sobre ellos. Verifique antes de entregar el documento.');

  if (doc.observaciones) M.secciones.push({ titulo: 'Observaciones', texto: doc.observaciones });

  if (doc.tipo === 'plantas') {
    M.firmas = [
      { rol: 'Despacha', nombre: doc.vendedor || '' },
      { rol: 'Recibe', nombre: doc.trazabilidad?.responsableRecepcion || doc.cliente?.nombre || '' },
    ];
    M.anexo = anexoTrazabilidad(doc);
  }
  comunes(doc, M);
  return M;
}

function anexoTrazabilidad(doc) {
  const tr = doc.trazabilidad || {};
  const general = f([
    ['Origen', tr.origen],
    ['Destino', tr.destino],
    ['Fecha de entrega', fechaLarga(tr.fechaEntrega)],
    ['Responsable de recepción', tr.responsableRecepcion],
    ['Registros (ICA / Agrocalidad u otros)', tr.registros],
    ['Guía de remisión', tr.guiaRemision],
    ['Permisos', tr.permisos],
    ['Transportista', tr.transportista],
    ['Placa', tr.placa],
    ['Condición observada al despacho', tr.condicion],
  ]);
  const cols = [
    { h: '#', a: 'c', w: 3 },
    { h: 'Especie / variedad', a: 'l', w: 12 },
    { h: 'Propagación', a: 'l', w: 11 },
    { h: 'Portainjerto', a: 'l', w: 10 },
    { h: 'Plantas', a: 'r', w: 7 },
    { h: 'Lote de producción', a: 'l', w: 9 },
    { h: 'Semilla (proveedor / lote)', a: 'l', w: 12 },
    { h: 'Siembra', a: 'c', w: 9 },
    { h: 'Injerto', a: 'c', w: 9 },
    { h: 'Edad al despacho', a: 'c', w: 9 },
    { h: 'Vivero / proveedor', a: 'l', w: 9 },
  ];
  const filas = doc.items.map((it, i) => {
    let edad = it.edadDespacho;
    if (!edad && it.fechaSiembra && tr.fechaEntrega) {
      const d = diferenciaDias(it.fechaSiembra, tr.fechaEntrega);
      if (d != null && d >= 0) edad = `${d} días`;
    }
    return [
      String(i + 1),
      [it.especie?.split(' (')[0], it.variedad].filter(Boolean).join(' '),
      `${PROPAGACION[it.propagacion] || ''}, ${Number(it.ejes) === 2 ? 'doble eje' : 'un eje'}`,
      it.propagacion === 'injertada' ? it.portainjerto || '—' : 'No aplica',
      fmtNum(it.cantidad),
      it.loteProduccion || '—',
      [it.proveedorSemilla, it.loteSemilla].filter(Boolean).join(' / ') || '—',
      fecha(it.fechaSiembra) || '—',
      it.propagacion === 'injertada' ? fecha(it.fechaInjerto) || '—' : 'No aplica',
      edad ? String(edad) : '—',
      it.vivero || '—',
    ];
  });
  return { titulo: 'ANEXO DE TRAZABILIDAD', subtitulo: `Documento ${numeroDoc(doc) || '(borrador)'}${doc.lote ? ' · Lote ' + doc.lote : ''} · ${doc.cliente?.nombre || ''}`, filas: general, tabla: { cols, filas } };
}

function modeloAnticipo(doc, M) {
  const m = doc.moneda;
  const t = doc.totales;
  const a = doc.anticipo;
  const ent = entregasEstimadas(doc.items, doc.inicioProduccion, doc.plazos || {});
  M.tabla = {
    cols: [
      { h: '#', a: 'c', w: 4 },
      { h: 'Variedad y tipo de planta', a: 'l', w: 34 },
      { h: 'Cantidad', a: 'r', w: 10 },
      { h: 'Precio unit.', a: 'r', w: 14 },
      { h: 'Descuento', a: 'r', w: 12 },
      { h: 'Valor', a: 'r', w: 14 },
      { h: 'Entrega estimada', a: 'c', w: 12 },
    ],
    filas: doc.items.map((it, i) => {
      const l = t.lineas[i];
      const e = ent.porItem[i];
      return [
        String(i + 1),
        descripcionPlanta(it),
        fmtNum(l.cantidad),
        dinero(l.precio, m),
        l.descuento ? dinero(l.descuento, m) : '—',
        dinero(l.base, m),
        e ? `${fecha(e.fecha)} (${e.dias} días)` : '—',
      ];
    }),
  };
  if (t.descuentos) {
    M.totales.push(['Subtotal', dinero(t.bruto, m)]);
    M.totales.push(['Descuentos', '- ' + dinero(t.descuentos, m)]);
  }
  M.totales.push(['Valor total del pedido', dinero(a.total, m), true]);
  M.totales.push([`Abono recibido${a.modo === 'pct' ? ` (${fmtNum(a.pct, a.pct % 1 ? 2 : 0)} %)` : ''}`, dinero(a.abono, m), true]);
  M.totales.push(['Saldo pendiente', dinero(a.saldo, m), true]);

  M.secciones.push({
    titulo: 'Pago y pedido',
    filas: f([
      ['Referencia del pedido', doc.referenciaPedido],
      ['Medio de pago', doc.medioPago],
      ['Referencia del pago', doc.referenciaPago],
      ['Inicio de producción', fechaLarga(doc.inicioProduccion)],
      [ent.porItem.length > 1 ? 'Entrega completa estimada' : 'Entrega estimada', ent.completa ? fechaLarga(ent.completa) + (ent.porItem.length > 1 ? ' (plazo más largo)' : '') : ''],
    ]),
  });
  if (ent.porItem.length && doc.inicioProduccion) {
    const p = doc.plazos || {};
    M.secciones.push({ titulo: 'Plazos de espera', texto: `Días calendario desde el inicio de producción. Franca de un eje: ${p.franca1} días · Franca de doble eje: ${p.franca2} días · Injertada: ${p.injertada} días.` });
  }
  if (doc.condiciones) M.secciones.push({ titulo: 'Condiciones', texto: doc.condiciones });
  if (doc.observaciones) M.secciones.push({ titulo: 'Observaciones', texto: doc.observaciones });

  M.firmas = [
    { rol: 'Ingeniero encargado', nombre: doc.emisor?.ingeniero || '' },
    { rol: 'Firma del cliente', nombre: doc.cliente?.nombre || '', detalle: doc.cliente?.numId ? `${tipoId(doc.cliente.tipoId)} ${doc.cliente.numId}` : '' },
  ];
  comunes(doc, M);
  return M;
}

function comunes(doc, M) {
  if (doc.emisor?.ejemplos && Object.values(doc.emisor.ejemplos).some(Boolean)) M.avisos.push('Este documento contiene datos de ejemplo del emisor. Confírmelos en Configuración antes de entregarlo.');
  if (M.firmas) M.notaFirmas = 'Los nombres impresos identifican a quien debe firmar; no constituyen una firma electrónica.';
  if (M.anulado) M.avisos.unshift('DOCUMENTO ANULADO');
  if (doc.demo) M.avisos.unshift('DOCUMENTO DE DEMOSTRACIÓN — SIN VALIDEZ');
}

export { tipoPlazo };
