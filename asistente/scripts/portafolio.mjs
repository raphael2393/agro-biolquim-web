/* Genera js/portafolio.js con el portafolio Agrobiolquim de la página web (arreglo P de ../index.html).
   Uso: node scripts/portafolio.mjs   (volver a ejecutarlo cuando cambie el catálogo de la página). */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { textoDosis } from '../js/agro.js';

const raiz = fileURLToPath(new URL('..', import.meta.url));
export function leerCatalogo(html = readFileSync(`${raiz}../index.html`, 'utf8')) {
  const i = html.indexOf('const P = [');
  if (i < 0) throw new Error('No se encontró el catálogo (const P = [) en index.html');
  let j = html.indexOf('[', i), d = 0;
  for (; j < html.length; j++) { if (html[j] === '[') d++; else if (html[j] === ']' && --d === 0) break; }
  return JSON.parse(JSON.stringify(vm.runInNewContext(`(${html.slice(html.indexOf("[", i), j + 1)})`, {})));
}

/* Datos agronómicos que la página no trae: tipo en la app, grupo FRAC/IRAC e ingrediente activo. */
const EXTRA = {
  'pyrazol-pro': { tipo: 'proteccion', grupos: ['FRAC 11', 'FRAC 3'], usos: ['hongos'], ingrediente: 'Piraclostrobina 133 g/L + epoxiconazol 50 g/L' },
  luffy: { tipo: 'proteccion', grupos: ['FRAC 11', 'FRAC 3'], usos: ['hongos'], ingrediente: 'Azoxistrobina 250 g/L + tebuconazol 125 g/L' },
  rafaga: { tipo: 'proteccion', grupos: ['IRAC 15', 'IRAC 6'], usos: ['insectos'], ingrediente: 'Lufenurón 500 g/kg + benzoato de emamectina 50 g/kg' },
  lorfos: { tipo: 'proteccion', grupos: ['IRAC 15', 'IRAC 6'], usos: ['insectos'], ingrediente: 'Lufenurón 400 g/kg + benzoato de emamectina 100 g/kg' },
  jelfer: { tipo: 'proteccion', grupos: ['IRAC 21A'], usos: ['acaros'], ingrediente: 'Fenpiroximato 50 g/L' },
  incipio: { tipo: 'proteccion', grupos: ['IRAC 30'], usos: ['insectos', 'acaros'], ingrediente: 'Isocicloseram 200 g/L' },
  'bakteryn-cu': { tipo: 'proteccion', grupos: ['FRAC M01', 'FRAC 24'], usos: ['bacterias', 'hongos'], ingrediente: 'Oxicloruro de cobre 450 g/kg + kasugamicina 20 g/kg' },
  'sulfok-plus': { tipo: 'proteccion', grupos: ['FRAC M02'], usos: ['hongos', 'bacterias'], ingrediente: 'Azufre 25 % + K₂O 20 % + P₂O₅ 15 % + sílice 6 %' },
  'vital-protec': { tipo: 'proteccion', grupos: ['INDUCTOR'], usos: ['hongos', 'bacterias'], ingrediente: 'Ácido salicílico 5 % + jasmonatos + quitinas' },
  'tierra-diatomeas': { tipo: 'proteccion', grupos: ['FISICO'], usos: ['insectos', 'hongos'], ingrediente: 'Tierra de diatomeas 100 % (sílice amorfa)' },
  humiroot: { tipo: 'suelo' }, proroot: { tipo: 'suelo' },
  'estimul-mix': { ingrediente: 'Aminoácidos totales 80 % (treonina, ácido glutámico, alanina, lisina…)' },
  greenpega: { tipo: 'otro', ingrediente: 'Coadyuvante: polyether-polymethylsiloxane 1000 g/L' },
};

const envase = (pk) => {
  if (!pk?.size) return { envaseCantidad: null, envaseUnidad: 'L' };
  if (pk.unit === 'ml') return pk.size >= 1000 ? { envaseCantidad: pk.size / 1000, envaseUnidad: 'L' } : { envaseCantidad: pk.size, envaseUnidad: 'ml' };
  return pk.size >= 1000 ? { envaseCantidad: pk.size / 1000, envaseUnidad: 'kg' } : { envaseCantidad: pk.size, envaseUnidad: 'g' };
};
const dosis = (d) => {
  const u = d?.unit === 'g' ? 'g' : 'cc';
  if (d?.per200 > 0) return { valor: d.per200, unidad: u, base: '200L' };
  if (Array.isArray(d?.perL) && d.perL[0] > 0) return d.perL[0] < 5 ? { valor: d.perL[0] * 100, unidad: u, base: '100L' } : { valor: d.perL[0], unidad: u, base: 'L1' };
  return null;
};
const composicion = (p) => p.comp.slice(0, 4).map(([n, v]) => (v === '✓' ? n : `${n} ${v}`)).join(' · ');

export function convertir(P) {
  return P.map((p) => {
    const x = EXTRA[p.id] || {};
    const tipo = x.tipo || 'nutricion';
    return {
      id: `agb-${p.id}`, catalogo: p.id, nombre: p.name, marca: 'Agrobiolquim', tipo,
      ingrediente: x.ingrediente || composicion(p), grupos: x.grupos || [], usos: x.usos || [],
      dosisN: dosis(p.dose), dosis: dosis(p.dose) ? textoDosis(dosis(p.dose)) : (p.dose?.text || ''), dosisNota: p.dose?.sub || '',
      descripcion: p.type, uso: p.short, organico: !!p.organic,
      ...envase(p.pack), presentacion: p.pack?.label || '',
      precioEnvase: null, carencia: null, reingreso: null, toxicidad: '',
      notas: [p.dose?.text && `Dosis de la ficha: ${p.dose.text}${p.dose.sub ? ` (${p.dose.sub})` : ''}.`, tipo === 'proteccion' ? 'Revise en la etiqueta la carencia, el reingreso y la categoría toxicológica.' : ''].filter(Boolean).join(' '),
    };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const lista = convertir(leerCatalogo());
  const js = `/* Portafolio Agrobiolquim: generado desde la página web (../index.html) con scripts/portafolio.mjs. No editar a mano. */
export const PORTAFOLIO = ${JSON.stringify(lista, null, 1)};
export const imagenPortafolio = (catalogo) => \`../assets/productos/mini/\${catalogo}.webp\`;
export const fichaPortafolio = (catalogo) => \`../productos/\${catalogo}/\`;
`;
  writeFileSync(`${raiz}js/portafolio.js`, js);
  console.log(`js/portafolio.js: ${lista.length} productos`);
}
