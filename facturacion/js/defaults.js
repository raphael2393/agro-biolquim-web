/* Datos iniciales, catálogos fijos y etiquetas. */

export const APP = {
  nombre: 'Agrobiolquim — Facturación y Plantulación',
  marca: 'AGROBIOLQUIM',
  eslogan: 'Biotecnología agrícola avanzada',
  versionDatos: 1,
};

export const PAISES = { CO: 'Colombia', EC: 'Ecuador' };
export const MONEDAS = { COP: 'Pesos colombianos (COP)', USD: 'Dólares (USD)' };

/* Primer número de cada consecutivo. */
export const CONSECUTIVO_INICIAL = 10000;
export const SERIES = { venta: 'Ventas', anticipo: 'Anticipos' };

/* ---------- Tratamientos tributarios ----------
   Se mantienen separados: tarifa cero, exento, excluido, no objeto y "por definir".
   Ninguno se aplica de forma automática: cada producto se configura a mano. */
export const IMPUESTOS = {
  CO: [
    { id: 'pendiente', nombre: 'Por definir (sin IVA calculado)', tarifa: false },
    { id: 'gravado', nombre: 'Gravado con IVA (tarifa configurable)', tarifa: true },
    { id: 'exento', nombre: 'Exento (tarifa 0 %, con derecho a devolución)', tarifa: false },
    { id: 'excluido', nombre: 'Excluido (no causa IVA)', tarifa: false },
  ],
  EC: [
    { id: 'pendiente', nombre: 'Por definir (sin IVA calculado)', tarifa: false },
    { id: 'gravado', nombre: 'Gravado con IVA (tarifa configurable)', tarifa: true },
    { id: 'tarifa0', nombre: 'Tarifa 0 % de IVA', tarifa: false },
    { id: 'noObjeto', nombre: 'No objeto de IVA', tarifa: false },
    { id: 'exento', nombre: 'Exento de IVA', tarifa: false },
  ],
};

export function nombreImpuesto(pais, id) {
  return (IMPUESTOS[pais] || []).find((x) => x.id === id)?.nombre || 'Por definir';
}

/* ---------- Clases de documento ---------- */
export const CLASES = {
  CO: [
    { id: 'factura', nombre: 'Factura de venta' },
    { id: 'cotizacion', nombre: 'Cotización' },
    { id: 'remision', nombre: 'Remisión' },
    { id: 'cuentaCobro', nombre: 'Cuenta de cobro' },
  ],
  EC: [
    { id: 'factura', nombre: 'Factura' },
    { id: 'notaVenta', nombre: 'Nota de venta' },
    { id: 'proforma', nombre: 'Proforma' },
  ],
};

/* Regímenes de Ecuador y el comprobante que corresponde a cada uno.
   Debe confirmarse con el SRI según el RUC real del contribuyente. */
export const REGIMENES_EC = [
  { id: 'sin_definir', nombre: 'Sin definir (confirmar con el SRI)', comprobante: null },
  { id: 'general', nombre: 'Régimen general', comprobante: 'factura' },
  { id: 'rimpe_emprendedor', nombre: 'RIMPE — Emprendedor', comprobante: 'factura' },
  { id: 'rimpe_popular', nombre: 'RIMPE — Negocio popular', comprobante: 'notaVenta' },
];

export function nombreClase(pais, id) {
  return (CLASES[pais] || []).find((x) => x.id === id)?.nombre || 'Documento de venta';
}

export const TIPOS_ID = [
  { id: 'CC', nombre: 'Cédula' },
  { id: 'NIT', nombre: 'NIT' },
  { id: 'RUC', nombre: 'RUC' },
  { id: 'PAS', nombre: 'Pasaporte' },
  { id: 'CE', nombre: 'Cédula de extranjería' },
];

export const FORMAS_PAGO = ['Contado', 'Crédito'];
export const MEDIOS_PAGO = ['Efectivo', 'Transferencia bancaria', 'Depósito', 'Tarjeta', 'Cheque', 'Nequi / Daviplata', 'Otro'];

/* ---------- Plantas ---------- */
export const VARIEDADES = ['Pietro', 'Eterei'];
export const ESPECIES = ['Tomate (Solanum lycopersicum)'];
export const PROPAGACION = {
  franca: 'Franca (raíz propia)',
  injertada: 'Injertada',
};

export function descripcionPlanta(it) {
  const especie = it.especie ? it.especie.split(' (')[0].toLowerCase() : 'tomate';
  const partes = [
    it.propagacion === 'injertada' ? 'injertada' : 'franca (raíz propia)',
    Number(it.ejes) === 2 ? 'doble eje' : 'un eje',
  ];
  if (it.propagacion === 'injertada' && it.portainjerto) partes.push('portainjerto ' + it.portainjerto);
  return `Planta de ${especie}${it.variedad ? ' ' + it.variedad : ''}, ${partes.join(', ')}`;
}

/* ---------- Configuración inicial ----------
   "ejemplos" marca los campos con datos ficticios: se muestran como ejemplo
   en pantalla y en el PDF hasta que el usuario los confirme o cambie. */
export function configuracionInicial() {
  return {
    version: APP.versionDatos,
    co: {
      marca: 'Agrobiolquim',
      razonSocial: '',
      nit: '1085636585-7',
      direccion: '',
      ciudad: 'Medellín',
      departamento: 'Antioquia',
      telefono: '3233986209',
      correo: '',
      vendedor: 'Ing. Rafael Patiño',
      regimen: '',
      responsabilidades: '',
      resolucion: '',
    },
    ec: {
      emisor: 'Rafael Patiño',
      razonSocial: '',
      ruc: '',
      direccion: '',
      ciudad: '',
      provincia: '',
      correo: '',
      telefonos: '0959432050 / 0988570564',
      regimen: 'sin_definir',
      obligadoContabilidad: '',
      establecimiento: '001',
      puntoEmision: '001',
      vendedor: 'Ing. Rafael Patiño',
    },
    anticipo: {
      EC: {
        receptor: 'Ing. Rafael Patiño Ortega',
        identificacion: '',
        ubicacion: 'Tabacundo, Pichincha, Ecuador',
        direccion: 'Calle Sucre 123',
        telefonos: '0959432050 / 0988570564',
        ingeniero: 'ING. Agr. Rafael Patiño',
        ejemplos: { direccion: true },
      },
      CO: {
        receptor: 'Ing. Rafael Patiño',
        identificacion: 'NIT 1085636585-7',
        ubicacion: 'Medellín, Antioquia, Colombia',
        direccion: '',
        telefonos: '3233986209',
        ingeniero: 'ING. Agr. Rafael Patiño',
        ejemplos: {},
      },
    },
    plazos: { franca1: 30, franca2: 45, injertada: 70 },
    condicionesAnticipo:
      'El anticipo separa la producción del pedido indicado. Las fechas de entrega son estimadas y se cuentan en días calendario desde el inicio de producción. El saldo pendiente se cancela al momento de la entrega.',
  };
}

export function productosIniciales() {
  const base = (nombre) => ({
    nombre,
    presentacion: '',
    tipo: 'producto',
    precios: { 'CO-COP': null, 'CO-USD': null, 'EC-USD': null, 'EC-COP': null },
    impuesto: { CO: { tipo: 'pendiente', tarifa: 0 }, EC: { tipo: 'pendiente', tarifa: 0 } },
    activo: true,
  });
  return ['VitalHumic K-3', 'TotalGreen', 'HumiRoot', 'PegaGreen'].map(base);
}

/* Datos de la vista de demostración: claramente ficticios y guardados aparte. */
export function datosDemo() {
  return {
    clientes: [
      { nombre: 'Cliente de Ejemplo S.A.S. (DEMO)', tipoId: 'NIT', numId: '900000000-0', celular: '3000000000', correo: 'demo@ejemplo.com', direccion: 'Calle Falsa 123', ciudad: 'Rionegro', region: 'Antioquia', lugarEntrega: 'Finca La Demo', pais: 'CO' },
      { nombre: 'Productor de Ejemplo (DEMO)', tipoId: 'CC', numId: '1700000000', celular: '0990000000', correo: '', direccion: 'Av. Ejemplo s/n', ciudad: 'Cayambe', region: 'Pichincha', lugarEntrega: 'Invernadero 2', pais: 'EC' },
    ],
  };
}
