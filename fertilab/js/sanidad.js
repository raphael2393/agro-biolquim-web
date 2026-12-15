/* FertiLab — programa sanitario por labor de campo (por ahora: papa).
   Desinfección de semilla y control de sarna polvosa (Spongospora), rizoctoniasis (Rhizoctonia),
   nematodos y polilla guatemalteca (Tecia solanivora), con productos Agro Biolquim y moléculas del mercado.
   Las dosis de Agro Biolquim son las de sus fichas (catálogo del sitio). Para las moléculas del mercado
   se indica «dosis de la etiqueta»: cambian según la marca y el registro de cada país. */
import { PAISES } from './mercado.js';

/* Productos Agro Biolquim que sirven en sanidad de papa (fichas en ../productos/<id>/) */
export const ABQ = {
  'luffy': { nombre: 'Luffy', ia: 'Azoxistrobina 250 g/L + tebuconazol 125 g/L (FRAC 11 + 3)', dosis: '100 cc por tanque de 200 L' },
  'rafaga': { nombre: 'Ráfaga', ia: 'Lufenurón 500 g/kg + benzoato de emamectina 50 g/kg (IRAC 15 + 6)', dosis: 'Según etiqueta (consultar al asesor)' },
  'lorfos': { nombre: 'Lorfos', ia: 'Lufenurón 400 g/kg + benzoato de emamectina 100 g/kg (IRAC 15 + 6)', dosis: '100 g por tanque de 200 L' },
  'incipio': { nombre: 'Incipio', ia: 'Isocicloseram 200 g/L (IRAC 30)', dosis: '100 cc por tanque de 200 L' },
  'tierra-diatomeas': { nombre: 'Tierra de Diatomeas', ia: 'Sílice amorfa 100% natural (control físico)', dosis: 'Espolvoreo directo sobre la semilla en bodega; suelo 100–200 g/m²' },
  'vital-protec': { nombre: 'Vital Protec', ia: 'Ácido salicílico, jasmonatos y quitinas (inductor de defensas)', dosis: '250 cc por tanque de 200 L' },
  'humiroot': { nombre: 'Humiroot', ia: 'Bio-activador de suelo y raíz (húmicos, fúlvicos, algas)', dosis: '250 cc por tanque de 200 L' },
  'proroot': { nombre: 'Proroot', ia: 'Enraizador: P, N, ANA, AIB y fúlvicos', dosis: '100 g por tanque de 200 L' },
  'sulfok-plus': { nombre: 'SulfoK Plus', ia: 'Azufre 25%, K₂O 20%, P₂O₅ 15%, sílice 6%', dosis: '250 cc por tanque de 200 L' },
};
const abq = (id, uso) => ({ id, ...ABQ[id], uso, url: `../productos/${id}/` });

/* Moléculas del mercado. «mejor: true» marca la opción con más respaldo técnico para esa plaga. */
const Q = {
  fluazinam: { m: 'Fluazinam 500 SC (FRAC 29)', ej: 'Shirlan®, Frowncide® y genéricos' },
  pencycuron: { m: 'Pencycuron (específico para Rhizoctonia)', ej: 'Monceren®' },
  fludioxonil: { m: 'Fludioxonil (tratamiento de semilla, FRAC 12)', ej: 'Maxim®, Celest®' },
  azoxi: { m: 'Azoxistrobina al fondo del surco (FRAC 11)', ej: 'Amistar® y genéricos' },
  flutolanil: { m: 'Flutolanil (FRAC 7)', ej: 'Moncut®' },
  trichoderma: { m: 'Trichoderma harzianum / asperellum (biológico)', ej: 'Varias marcas registradas' },
  fluopyram: { m: 'Fluopyram (nematicida SDHI)', ej: 'Velum® Prime, Verango®' },
  oxamyl: { m: 'Oxamyl (solo si está registrado para papa en su país)', ej: 'Vydate® L' },
  paecilo: { m: 'Purpureocillium (Paecilomyces) lilacinum + Pochonia (biológicos)', ej: 'Varias marcas registradas' },
  baculo: { m: 'Baculovirus phthorimaea (biológico para semilla en bodega)', ej: { Ecuador: 'Baculovirus del INIAP', Colombia: 'Matapol® (AGROSAVIA)' } },
  bt: { m: 'Bacillus thuringiensis var. kurstaki (biológico)', ej: 'Dipel®, Javelin® y otros' },
  clorantra: { m: 'Clorantraniliprol (IRAC 28)', ej: 'Coragen®, Altacor®' },
  spineto: { m: 'Spinetoram / spinosad (IRAC 5)', ej: 'Radiant®, Success®' },
  feromona: { m: 'Trampas con feromona sexual de Tecia solanivora', ej: 'Trampa de agua o pegante con cápsula de feromona' },
};
const qm = (id, uso, mejor = false) => ({ id, ...Q[id], uso, mejor });

export const PLAGAS = [
  { id: 'spongospora', nombre: 'Sarna polvosa', cientifico: 'Spongospora subterranea',
    mejor: 'Semilla sana + fluazinam a la semilla y al fondo del surco + suelo sin encharcamiento en la tuberización.',
    claves: ['Infecta en suelo frío y húmedo desde el inicio de la tuberización (alzada de tierra): no encharcar.', 'Sus esporas viven más de 10 años en el suelo: rotar 4–5 años sin solanáceas.', 'Transmite el virus PMTV (mop-top): no siembre semilla con pústulas.'] },
  { id: 'rhizoctonia', nombre: 'Rizoctoniasis (costra negra y chancro del tallo)', cientifico: 'Rhizoctonia solani',
    mejor: 'Pencycuron o fludioxonil a la semilla + azoxistrobina al fondo del surco (Luffy).',
    claves: ['Siembre con semilla brotada y no muy profunda: el brote lento en suelo frío es el que se pudre.', 'Coseche a tiempo: dejar la papa madura en el suelo aumenta la costra negra.'] },
  { id: 'nematodos', nombre: 'Nematodos (quiste y falso nudo)', cientifico: 'Globodera spp. · Nacobbus aberrans',
    mejor: 'Fluopyram al fondo del surco a la siembra + biológicos + rotación y materia orgánica.',
    claves: ['Antes de sembrar, pida un análisis nematológico del suelo para saber si hace falta nematicida.', 'No use carbofurano ni otros productos prohibidos en Ecuador y Colombia.'] },
  { id: 'tecia', nombre: 'Polilla guatemalteca', cientifico: 'Tecia solanivora',
    mejor: 'Semilla limpia tratada en bodega + trampas con feromona + aporque alto y oportuno + insecticidas rotando el grupo IRAC.',
    claves: ['La larva entra al tubérculo por grietas del suelo o tubérculos destapados: el aporque alto es el mejor control.', 'Rote grupos IRAC distintos en cada aplicación: retape 6+15 (Lorfos) → alzada 30 (Incipio) o 28 → aporque 6+15 (Ráfaga) o 28.', 'Coseche a tiempo y no deje papa en el campo ni en la bodega sin proteger.'] },
];

export function sanidad(ctx, pais) {
  if (ctx.c.id !== 'papa') return null;
  const p = pais === 'Colombia' ? 'Colombia' : 'Ecuador';
  const P = PAISES[p];
  const ej = (x) => (typeof x.ej === 'string' ? x.ej : x.ej[p]);
  const fin = (l) => l.map((x) => ({ ...x, ej: x.ej ? ej(x) : '' }));
  const etapas = [
    { d: -1, labor: 'Desinfección de semilla (1 día antes de sembrar)', objetivo: 'Llevar al campo semilla limpia de Spongospora, Rhizoctonia y polilla.',
      practicas: ['Use semilla certificada o seleccionada de 40–60 g, brotada (brotes de 1–2 cm), sin pústulas de sarna, sin costra negra y sin galerías de polilla. Descarte la dudosa.', 'Inmersión de 5 a 10 minutos en sacos de malla (o aspersión sobre la semilla extendida en lona) con el caldo; deje secar a la sombra antes de sembrar.', 'Renueve el caldo cuando se ensucie con tierra.'],
      abq: [abq('luffy', 'Rhizoctonia y hongos de la semilla'), abq('vital-protec', 'Activa las defensas del brote'), abq('tierra-diatomeas', 'Polilla: espolvorear la semilla que espera en bodega')],
      quimicos: fin([qm('fluazinam', 'Spongospora (sarna polvosa): la mejor molécula', true), qm('pencycuron', 'Rhizoctonia: específico y muy eficaz', true), qm('fludioxonil', 'Rhizoctonia y Fusarium (alternativa)'), qm('baculo', 'Polilla guatemalteca en semilla almacenada', true)]) },
    { d: 0, labor: 'Siembra (fondo del surco)', objetivo: 'Proteger la raíz y el brote los primeros 30 días.',
      practicas: ['Aplique dirigido al fondo del surco y sobre la semilla, antes de tapar, junto con el fertilizante de siembra (sin que el abono toque la semilla).', 'Instale trampas con feromona: 4 a 6 por hectárea para monitorear la polilla desde la siembra.'],
      abq: [abq('luffy', 'Rhizoctonia: azoxistrobina en el surco'), abq('humiroot', 'Raíz fuerte y suelo vivo'), abq('proroot', 'Enraizamiento rápido de la semilla')],
      quimicos: fin([qm('fluazinam', 'Spongospora: al fondo del surco', true), qm('fluopyram', 'Nematodos: la mejor opción a la siembra', true), qm('azoxi', 'Rhizoctonia en el surco'), qm('trichoderma', 'Biológico contra Rhizoctonia'), qm('paecilo', 'Biológico contra nematodos'), qm('oxamyl', 'Nematodos (alternativa, alta toxicidad)'), qm('feromona', 'Monitoreo de la polilla', true)]) },
    { d: 30, labor: 'Retape (30 días)', objetivo: 'Cubrir tallos y estolones; cortar el ciclo de la polilla.',
      practicas: ['Revise las trampas cada semana: si las capturas suben, aplique insecticida dirigido a la base de la planta antes de retapar.', 'Revise tallos con chancro (lesiones cafés en la base): si los hay, repita fungicida dirigido al cuello.'],
      abq: [abq('lorfos', 'Polilla (IRAC 6 + 15): dirigido a la base de la planta'), abq('luffy', 'Chancro del tallo (Rhizoctonia), solo si se ve'), abq('vital-protec', 'Defensas de la planta')],
      quimicos: fin([qm('clorantra', 'Polilla: larvas recién nacidas', true), qm('bt', 'Polilla: biológico, sin carencia larga')]) },
    { d: 60, labor: 'Alzada de tierra (60 días, inicio de tuberización)', objetivo: 'Momento crítico de la sarna polvosa y de la entrada de la polilla.',
      practicas: ['No encharque: la sarna polvosa infecta al tubérculo recién formado en suelo húmedo y frío. Abra drenajes y riegue liviano.', 'Suba bien la tierra para que ningún estolón ni tubérculo quede destapado.'],
      abq: [abq('incipio', 'Polilla: grupo IRAC 30 para rotar (confirme que la etiqueta incluya papa)'), abq('sulfok-plus', 'Azufre y potasio con acción preventiva'), abq('vital-protec', 'Defensas en la tuberización')],
      quimicos: fin([qm('fluazinam', 'Spongospora: refuerzo dirigido al cuello si hubo lluvias fuertes', true), qm('spineto', 'Polilla: alternativa de otro grupo IRAC')]) },
    { d: 120, labor: 'Aporque (120 días, llenado de tubérculos)', objetivo: 'Tapar los tubérculos: el aporque alto es el mejor control de la polilla.',
      practicas: ['Aporque alto: deje 20 a 25 cm de tierra sobre los tubérculos y sin grietas.', 'Última aplicación contra polilla con un grupo IRAC distinto al anterior. Respete el periodo de carencia antes de cosechar.'],
      abq: [abq('rafaga', 'Polilla (IRAC 6 + 15): vuelve a rotar después de Incipio')],
      quimicos: fin([qm('clorantra', 'Polilla: si no se usó en el retape', true), qm('bt', 'Polilla: cerca de la cosecha')]) },
    { d: null, labor: 'Cosecha y bodega', objetivo: 'Que la semilla del próximo ciclo no lleve la plaga.',
      practicas: ['Coseche apenas la piel esté firme: dejar la papa en el suelo aumenta polilla y costra negra.', 'Recoja todos los tubérculos y residuos del lote; no deje papa tirada.', 'Guarde la semilla en luz difusa, con trampas de feromona dentro de la bodega.'],
      abq: [abq('tierra-diatomeas', 'Espolvorear la semilla almacenada contra la polilla')],
      quimicos: fin([qm('baculo', 'Semilla en bodega: el mejor control biológico de la polilla', true), qm('bt', 'Semilla en bodega (alternativa)')]) },
  ];
  return {
    pais: p, bandera: P.bandera, registro: P.registro, donde: P.donde, plagas: PLAGAS, etapas,
    nota: `Antes de aplicar lea la etiqueta: dosis, compatibilidad, equipo de protección y periodo de carencia. Los nombres comerciales son ejemplos; confirme el registro vigente para papa en ${P.registro}.`,
  };
}
