/* FertiLab — programa sanitario por labor de campo: papa, maíz (duro y suave) y tomate bajo invernadero.
   Criterio: en cada labor las opciones se ordenan por eficacia técnica. «La mejor» marca la de más respaldo
   para esa plaga en ese momento, sea de Agro Biolquim o del mercado. Los productos Agro Biolquim solo
   aparecen donde de verdad están entre las mejores opciones.
   Dosis de Agro Biolquim: las de sus fichas (catálogo del sitio). Moléculas del mercado: «dosis de la etiqueta»,
   porque cambian con la marca y el registro de cada país.
   Además se cruza con el análisis: lo que el suelo o la hoja dicen sobre el riesgo sanitario. */
import { PAISES } from './mercado.js';

/* ---------- Productos Agro Biolquim (fichas en ../productos/<id>/) ---------- */
export const ABQ = {
  'luffy': { nombre: 'Luffy', ia: 'Azoxistrobina 250 g/L + tebuconazol 125 g/L (FRAC 11 + 3)', dosis: '100 cc por tanque de 200 L' },
  'pyrazol-pro': { nombre: 'Pyrazol Pro', ia: 'Piraclostrobina 133 g/L + epoxiconazol 50 g/L (FRAC 11 + 3)', dosis: '250 cc por tanque de 200 L' },
  'rafaga': { nombre: 'Ráfaga', ia: 'Lufenurón 500 g/kg + benzoato de emamectina 50 g/kg (IRAC 15 + 6)', dosis: 'Según etiqueta (consultar al asesor)' },
  'lorfos': { nombre: 'Lorfos', ia: 'Lufenurón 400 g/kg + benzoato de emamectina 100 g/kg (IRAC 15 + 6)', dosis: '100 g por tanque de 200 L' },
  'incipio': { nombre: 'Incipio', ia: 'Isocicloseram 200 g/L (IRAC 30)', dosis: '100 cc por tanque de 200 L' },
  'jelfer': { nombre: 'Jelfer', ia: 'Fenpiroximato 50 g/L (IRAC 21A)', dosis: '250 cc por tanque de 200 L' },
  'bakteryn-cu': { nombre: 'Bakteryn-Cu', ia: 'Oxicloruro de cobre 450 g/kg + kasugamicina 20 g/kg', dosis: '250 g por tanque de 200 L' },
  'tierra-diatomeas': { nombre: 'Tierra de Diatomeas', ia: 'Sílice amorfa 100% natural (control físico)', dosis: 'Espolvoreo directo; suelo 100–200 g/m²' },
  'vital-protec': { nombre: 'Vital Protec', ia: 'Ácido salicílico, jasmonatos y quitinas (inductor de defensas)', dosis: '250 cc por tanque de 200 L' },
  'humiroot': { nombre: 'Humiroot', ia: 'Bio-activador de suelo y raíz (húmicos, fúlvicos, algas)', dosis: '250 cc por tanque de 200 L' },
  'proroot': { nombre: 'Proroot', ia: 'Enraizador: P, N, ANA, AIB y fúlvicos', dosis: '100 g por tanque de 200 L' },
  'sulfok-plus': { nombre: 'SulfoK Plus', ia: 'Azufre 25%, K₂O 20%, P₂O₅ 15%, sílice 6%', dosis: '250 cc por tanque de 200 L' },
};

/* ---------- Moléculas del mercado (ej: ejemplos comerciales; texto o { Ecuador, Colombia }) ---------- */
const Q = {
  // Papa
  fluazinam: { m: 'Fluazinam 500 SC (FRAC 29)', ej: 'Shirlan®, Frowncide® y genéricos' },
  pencycuron: { m: 'Pencycuron (específico para Rhizoctonia)', ej: 'Monceren®' },
  fludioxonil: { m: 'Fludioxonil (tratamiento de semilla, FRAC 12)', ej: 'Maxim®, Celest®' },
  azoxi: { m: 'Azoxistrobina al fondo del surco (FRAC 11)', ej: 'Amistar® y genéricos' },
  trichoderma: { m: 'Trichoderma harzianum / asperellum (biológico)', ej: 'Varias marcas registradas' },
  fluopyram: { m: 'Fluopyram (nematicida SDHI)', ej: 'Velum® Prime, Verango®' },
  oxamyl: { m: 'Oxamyl (solo si está registrado para el cultivo)', ej: 'Vydate® L' },
  paecilo: { m: 'Purpureocillium (Paecilomyces) lilacinum + Pochonia (biológicos)', ej: 'Varias marcas registradas' },
  baculo: { m: 'Baculovirus phthorimaea (biológico para semilla en bodega)', ej: { Ecuador: 'Baculovirus del INIAP', Colombia: 'Matapol® (AGROSAVIA)' } },
  bt: { m: 'Bacillus thuringiensis var. kurstaki (biológico)', ej: 'Dipel®, Javelin® y otros' },
  clorantra: { m: 'Clorantraniliprol (IRAC 28)', ej: 'Coragen®, Altacor®' },
  spineto: { m: 'Spinetoram / spinosad (IRAC 5)', ej: 'Radiant®, Success®' },
  feromona: { m: 'Trampas con feromona sexual de Tecia solanivora', ej: 'Trampa de agua o pegante con cápsula de feromona', sinDosis: true },
  // Maíz
  maximxl: { m: 'Fludioxonil + metalaxil-M (tratamiento de semilla)', ej: 'Maxim® XL' },
  tiametoxamTS: { m: 'Tiametoxam en tratamiento de semilla (IRAC 4A)', ej: 'Cruiser® 350 FS' },
  ciantraTS: { m: 'Ciantraniliprol en tratamiento de semilla (IRAC 28)', ej: 'Fortenza® (si está registrado en su país)' },
  lambda: { m: 'Lambda-cihalotrina (IRAC 3A, contacto)', ej: 'Karate® Zeon y genéricos' },
  neonic: { m: 'Acetamiprid o imidacloprid (IRAC 4A)', ej: 'Varias marcas' },
  parasitoides: { m: 'Trichogramma pretiosum y Telenomus remus (parasitoides de huevos)', ej: 'Laboratorios de control biológico', sinDosis: true },
  priaxor: { m: 'Fluxapyroxad + piraclostrobina (SDHI + estrobilurina)', ej: 'Priaxor®' },
  fox: { m: 'Protioconazol + trifloxistrobina (+ bixafen)', ej: 'Fox®, Fox® Xpro' },
  amistarxtra: { m: 'Azoxistrobina + ciproconazol', ej: 'Amistar® Xtra' },
  pirimifos: { m: 'Pirimifós-metil (protector de grano almacenado)', ej: 'Actellic®' },
  fosfina: { m: 'Fosfina (fumigación de grano; solo personal capacitado y en lugar hermético)', ej: 'Phostoxin®, Gastoxin®' },
  // Tomate bajo invernadero
  previcur: { m: 'Propamocarb + fosetil (drench a la plántula)', ej: 'Previcur® Energy' },
  durivo: { m: 'Clorantraniliprol + tiametoxam en drench al trasplante', ej: 'Durivo®, Voliam® Flexi' },
  ciantra: { m: 'Ciantraniliprol (IRAC 28)', ej: 'Benevia®, Verimark®' },
  spirotet: { m: 'Spirotetramat (IRAC 23, sistémico)', ej: 'Movento®' },
  sivanto: { m: 'Flupiradifurona (IRAC 4D)', ej: 'Sivanto® Prime' },
  piriprox: { m: 'Piriproxifen (regulador de crecimiento, IRAC 7C)', ej: 'Varias marcas' },
  indoxacarb: { m: 'Indoxacarb (IRAC 22A)', ej: 'Avaunt®' },
  abamectina: { m: 'Abamectina (IRAC 6)', ej: 'Vertimec® y genéricos' },
  spiromesifen: { m: 'Spiromesifen (IRAC 23)', ej: 'Oberon®' },
  zorvec: { m: 'Oxatiapiprolina (FRAC 49) en mezcla', ej: 'Zorvec® (en sus mezclas registradas)' },
  mandipro: { m: 'Mandipropamid (FRAC 40)', ej: 'Revus®' },
  fluopicolide: { m: 'Fluopicolide + propamocarb', ej: 'Infinito®' },
  switch: { m: 'Ciprodinil + fludioxonil (FRAC 9 + 12)', ej: 'Switch®' },
  fenhexamid: { m: 'Fenhexamid (FRAC 17)', ej: 'Teldor®' },
  bellis: { m: 'Boscalid + piraclostrobina (FRAC 7 + 11)', ej: 'Bellis®' },
  luna: { m: 'Fluopyram + tebuconazol (FRAC 7 + 3)', ej: 'Luna® Experience' },
  azufre: { m: 'Azufre mojable (FRAC M2)', ej: 'Varias marcas' },
  bacillus: { m: 'Bacillus subtilis / amyloliquefaciens (biológico)', ej: 'Serenade® y otras' },
  feromonaTuta: { m: 'Trampas con feromona de Tuta absoluta', ej: 'Trampa delta o de agua con cápsula', sinDosis: true },
  // Papa: lancha y gusano blanco
  mancozeb: { m: 'Mancozeb (protector multisitio, FRAC M3)', ej: 'Dithane® y genéricos' },
  clorotalonil: { m: 'Clorotalonil (protector multisitio, FRAC M5)', ej: 'Bravo® y genéricos' },
  cimoxanil: { m: 'Cimoxanil + mancozeb (FRAC 27 + M3)', ej: 'Curzate® M8' },
  dimetomorf: { m: 'Dimetomorf (FRAC 40) en mezcla con protector', ej: 'Forum®, Acrobat® MZ' },
  propinebIprova: { m: 'Iprovalicarb + propineb (FRAC 40 + M3)', ej: 'Positron® Duo' },
  beauveria: { m: 'Beauveria bassiana / Metarhizium anisopliae (biológicos)', ej: 'Varias marcas registradas' },
  engeo: { m: 'Tiametoxam + lambda-cihalotrina (IRAC 4A + 3A)', ej: 'Engeo®' },
  trampasFollaje: { m: 'Trampas de follaje para gusano blanco (refugios de hojas de papa tratadas, en el borde del lote)', ej: '20–30 refugios por hectárea', sinDosis: true },
  // Frutales
  fosfito: { m: 'Fosfito de potasio / fosetil-aluminio (FRAC P07)', ej: 'Aliette® y fosfitos registrados' },
  metalaxil: { m: 'Metalaxil-M en drench (FRAC 4)', ej: 'Ridomil Gold®' },
  cobre: { m: 'Hidróxido u oxicloruro de cobre (FRAC M1)', ej: 'Kocide®, Cupravit® y genéricos' },
  procloraz: { m: 'Procloraz (FRAC 3)', ej: 'Sportak®' },
  amistarTop: { m: 'Azoxistrobina + difenoconazol (FRAC 11 + 3)', ej: 'Amistar® Top' },
  difeno: { m: 'Difenoconazol (FRAC 3)', ej: 'Score® y genéricos' },
  aceite: { m: 'Aceite agrícola parafínico', ej: 'Varias marcas' },
  cebo: { m: 'Cebo tóxico de spinosad con proteína (en manchas, no en cobertura)', ej: 'GF-120® NF' },
  mcphail: { m: 'Trampas McPhail con proteína hidrolizada (monitoreo de mosca de la fruta)', ej: '2–4 trampas por hectárea', sinDosis: true },
  hidrotermico: { m: 'Tratamiento hidrotérmico del fruto (46 °C, 60–90 min según el tamaño)', ej: 'Planta empacadora certificada', sinDosis: true },
  cromaticas: { m: 'Trampas cromáticas: amarillas (mosca blanca, minador) y azules (trips)', ej: 'Láminas pegantes', sinDosis: true },
};

import { FUTURECO } from './futureco.js';
const fut = (id, uso, mejor = false) => ({ origen: 'futureco', id, ...FUTURECO[id], uso, mejor, url: `https://www.futurecobioscience.com/p/${FUTURECO[id].url || id}/` });
const abq = (id, uso, mejor = false) => ({ origen: 'abq', id, ...ABQ[id], uso, mejor, url: `../productos/${id}/` });
const mq = (id, uso, mejor = false) => ({ origen: 'mercado', id, ...Q[id], uso, mejor });

/* ---------- PAPA ---------- */
export const PLAGAS = [
  { id: 'spongospora', nombre: 'Sarna polvosa', cientifico: 'Spongospora subterranea',
    mejor: 'Semilla sana + fluazinam a la semilla y al fondo del surco + suelo sin encharcamiento en la tuberización.',
    claves: ['Infecta en suelo frío y húmedo desde el inicio de la tuberización (alzada de tierra): no encharcar.', 'Sus esporas viven más de 10 años en el suelo: rotar 4–5 años sin solanáceas.', 'Transmite el virus PMTV (mop-top): no siembre semilla con pústulas.'] },
  { id: 'rhizoctonia', nombre: 'Rizoctoniasis (costra negra y chancro del tallo)', cientifico: 'Rhizoctonia solani',
    mejor: 'Pencycuron o fludioxonil a la semilla + azoxistrobina al fondo del surco (Luffy o Amistar).',
    claves: ['Siembre con semilla brotada y no muy profunda: el brote lento en suelo frío es el que se pudre.', 'Coseche a tiempo: dejar la papa madura en el suelo aumenta la costra negra.'] },
  { id: 'nematodos', nombre: 'Nematodos (quiste y falso nudo)', cientifico: 'Globodera spp. · Nacobbus aberrans',
    mejor: 'Fluopyram al fondo del surco a la siembra + biológicos + rotación y materia orgánica.',
    claves: ['Antes de sembrar, pida un análisis nematológico del suelo para saber si hace falta nematicida.', 'No use carbofurano ni otros productos prohibidos en Ecuador y Colombia.'] },
  { id: 'lancha', nombre: 'Lancha (tizón tardío)', cientifico: 'Phytophthora infestans',
    mejor: 'Protector (mancozeb o clorotalonil) desde la emergencia + sistémicos de distinto grupo FRAC en las épocas de lluvia: cimoxanil, dimetomorf, mandipropamid, fluopicolide + propamocarb u oxatiapiprolina.',
    claves: ['Es la enfermedad que más pérdidas causa: con lluvias, neblina y noches frescas aplique cada 7 días; en seco, cada 10–14 días.', 'Rote el grupo FRAC: nunca más de 2 sistémicos seguidos del mismo grupo; el protector va siempre en la mezcla.', 'Use variedades con resistencia y elimine plantas voluntarias y residuos de cosecha.'] },
  { id: 'gusano_blanco', nombre: 'Gusano blanco', cientifico: 'Premnotrypes vorax',
    mejor: 'Rotación + trampas de follaje en el borde desde la siembra + Beauveria al suelo + insecticida a los adultos en la emergencia del cultivo.',
    claves: ['Los adultos caminan desde los lotes vecinos de papa: el borde del lote es donde más daño hay.', 'Revise los refugios cada semana: más de 1 adulto por refugio justifica aplicar.'] },
  { id: 'tecia', nombre: 'Polilla guatemalteca', cientifico: 'Tecia solanivora',
    mejor: 'Semilla limpia tratada en bodega + trampas con feromona + aporque alto y oportuno + insecticidas rotando el grupo IRAC.',
    claves: ['La larva entra al tubérculo por grietas del suelo o tubérculos destapados: el aporque alto es el mejor control.', 'Rote grupos IRAC distintos en cada aplicación: retape 28 (clorantraniliprol) o 6+15 (Lorfos) → alzada 30 (Incipio) o 5 → aporque el grupo que no se usó.', 'Coseche a tiempo y no deje papa en el campo ni en la bodega sin proteger.'] },
];

const PAPA = {
  titulo: 'Papa',
  plagas: PLAGAS,
  etapas: [
    { d: -1, labor: 'Desinfección de semilla (1 día antes de sembrar)', objetivo: 'Llevar al campo semilla limpia de Spongospora, Rhizoctonia y polilla.',
      practicas: ['Use semilla certificada o seleccionada de 40–60 g, brotada (brotes de 1–2 cm), sin pústulas de sarna, sin costra negra y sin galerías de polilla. Descarte la que tenga síntomas.', 'Inmersión de 5 a 10 minutos en sacos de malla (o aspersión sobre la semilla extendida en lona) con el caldo; deje secar a la sombra antes de sembrar.', 'Renueve el caldo cuando se ensucie con tierra.'],
      opciones: [mq('fluazinam', 'Spongospora (sarna polvosa): la mejor molécula', true), mq('pencycuron', 'Rhizoctonia: específico y muy eficaz', true), mq('baculo', 'Polilla guatemalteca en semilla almacenada', true),
        abq('luffy', 'Rhizoctonia y hongos de la semilla (alternativa de amplio espectro)'), mq('fludioxonil', 'Rhizoctonia y Fusarium (alternativa)'), abq('tierra-diatomeas', 'Polilla: espolvorear la semilla que espera en bodega'), abq('vital-protec', 'Complemento: activa las defensas del brote')] },
    { d: 0, labor: 'Siembra (fondo del surco)', objetivo: 'Proteger la raíz y el brote los primeros 30 días.',
      practicas: ['Aplique dirigido al fondo del surco y sobre la semilla, antes de tapar, junto con el fertilizante de siembra (sin que el abono toque la semilla).', 'Instale trampas con feromona: 4 a 6 por hectárea para monitorear la polilla desde la siembra.'],
      opciones: [mq('fluazinam', 'Spongospora: al fondo del surco', true), mq('fluopyram', 'Nematodos: la mejor opción a la siembra', true), abq('luffy', 'Rhizoctonia: azoxistrobina en el surco', true), mq('feromona', 'Monitoreo de la polilla', true), mq('trampasFollaje', 'Gusano blanco: instalar en el borde del lote', true), mq('beauveria', 'Gusano blanco: biológico al suelo'),
        mq('azoxi', 'Rhizoctonia en el surco (alternativa)'), mq('trichoderma', 'Biológico contra Rhizoctonia'), mq('paecilo', 'Biológico contra nematodos'), mq('oxamyl', 'Nematodos (alternativa, alta toxicidad)'),
        abq('humiroot', 'Complemento: raíz fuerte y suelo vivo'), abq('proroot', 'Complemento: enraizamiento rápido de la semilla')] },
    { d: 30, labor: 'Retape (30 días)', objetivo: 'Cubrir tallos y estolones; cortar el ciclo de la polilla.',
      practicas: ['Revise las trampas cada semana: si las capturas suben, aplique insecticida dirigido a la base de la planta antes de retapar.', 'Lancha: desde la emergencia, protector cada 7 días con lluvia o neblina y cada 10–14 días en seco.', 'Revise tallos con chancro (lesiones cafés en la base): si los hay, repita fungicida dirigido al cuello.'],
      opciones: [mq('mancozeb', 'Lancha: inicie la protección desde la emergencia (cada 7–14 días según la lluvia)', true), mq('clorantra', 'Polilla: larvas recién nacidas (IRAC 28)', true), mq('engeo', 'Gusano blanco: adultos en la emergencia, si hay más de 1 por refugio', true), abq('lorfos', 'Polilla (IRAC 6 + 15): dirigido a la base de la planta'), mq('clorotalonil', 'Lancha: protector alternativo'), mq('bt', 'Polilla: biológico, sin carencia larga'), abq('luffy', 'Chancro del tallo (Rhizoctonia), solo si se ve')] },
    { d: 60, labor: 'Alzada de tierra (60 días, inicio de tuberización)', objetivo: 'Momento crítico de la sarna polvosa y de la entrada de la polilla.',
      practicas: ['No encharque: la sarna polvosa infecta al tubérculo recién formado en suelo húmedo y frío. Abra drenajes y riegue liviano.', 'Suba bien la tierra para que ningún estolón ni tubérculo quede destapado.'],
      opciones: [mq('cimoxanil', 'Lancha: sistémico de contacto y curativo corto en época lluviosa', true), mq('fluazinam', 'Spongospora: refuerzo dirigido al cuello si hubo lluvias fuertes', true), abq('incipio', 'Polilla: grupo IRAC 30 para rotar (confirme que la etiqueta incluya papa)', true), mq('spineto', 'Polilla: alternativa de otro grupo IRAC'), abq('sulfok-plus', 'Complemento: azufre y potasio en la tuberización')] },
    { d: 85, labor: 'Floración (80–90 días)', objetivo: 'Máximo follaje: el momento de mayor riesgo de lancha.',
      practicas: ['Con lluvias, aplique cada 7 días rotando sistémicos de distinto grupo FRAC, siempre con protector.', 'Revise el envés de las hojas de abajo: manchas con borde claro y pelusa blanca son lancha activa.'],
      opciones: [mq('zorvec', 'Lancha: la molécula más eficaz, en las épocas de más presión', true), mq('mandipro', 'Lancha (FRAC 40)', true), mq('fluopicolide', 'Lancha (alternativa con acción sistémica)'), mq('dimetomorf', 'Lancha (alternativa FRAC 40; no seguido de mandipropamid)'), fut('fosfimax-cu', 'Lancha: fosfito con cobre como refuerzo de las defensas (no reemplaza al fungicida)'), mq('propinebIprova', 'Lancha (alternativa)')] },
    { d: 120, labor: 'Aporque (120 días, llenado de tubérculos)', objetivo: 'Tapar los tubérculos: el aporque alto es el mejor control de la polilla.',
      practicas: ['Aporque alto: deje 20 a 25 cm de tierra sobre los tubérculos y sin grietas.', 'Última aplicación contra polilla con un grupo IRAC distinto al anterior. Respete el periodo de carencia antes de cosechar.'],
      opciones: [mq('clorantra', 'Polilla: si no se usó en el retape', true), mq('cimoxanil', 'Lancha: protección hasta que el follaje empiece a secarse', true), abq('rafaga', 'Polilla (IRAC 6 + 15): si en el retape se usó clorantraniliprol'), mq('bt', 'Polilla: cerca de la cosecha')] },
    { d: null, labor: 'Cosecha y bodega', objetivo: 'Que la semilla del próximo ciclo no lleve la plaga.',
      practicas: ['Coseche apenas la piel esté firme: dejar la papa en el suelo aumenta polilla y costra negra.', 'Recoja todos los tubérculos y residuos del lote; no deje papa tirada.', 'Guarde la semilla en luz difusa, con trampas de feromona dentro de la bodega.'],
      opciones: [mq('baculo', 'Semilla en bodega: el mejor control biológico de la polilla', true), abq('tierra-diatomeas', 'Espolvorear la semilla almacenada (control físico)'), mq('bt', 'Semilla en bodega (alternativa)')] },
  ],
};

/* ---------- MAÍZ (duro y suave) ---------- */
const MAIZ = {
  titulo: 'Maíz',
  plagas: [
    { id: 'cogollero', nombre: 'Gusano cogollero', cientifico: 'Spodoptera frugiperda',
      mejor: 'Monitoreo semanal y aplicación al cogollo con el umbral: emamectina + lufenurón (Lorfos) o clorantraniliprol, rotando grupos IRAC; parasitoides de huevos.',
      claves: ['Umbral: 20% de plantas con daño fresco (V2–V6) o 30% (V7–V10). Revise 20 plantas en 5 puntos del lote.', 'Aplique dirigido al cogollo, temprano en la mañana o al final de la tarde, con boquilla de cono y buen volumen.', 'Rote: 6+15 (Lorfos) → 28 (clorantraniliprol) → 5 (spinetoram). No repita el mismo grupo seguido.'] },
    { id: 'suelo', nombre: 'Plagas de suelo y trozadores', cientifico: 'Agrotis spp. · gusano alambre · gallina ciega',
      mejor: 'Semilla tratada con tiametoxam (o ciantraniliprol) + control dirigido a la base si hay plantas cortadas.',
      claves: ['Revise plantas cortadas a ras del suelo en la primera semana: más de 5% de plantas trozadas justifica aplicar.', 'Prepare el suelo con 3–4 semanas de anticipación para que las larvas no tengan alimento al sembrar.'] },
    { id: 'chicharrita', nombre: 'Chicharrita y achaparramiento', cientifico: 'Dalbulus maidis (transmite el achaparramiento)',
      mejor: 'Semilla tratada con tiametoxam + control temprano (V1–V8) del insecto + no sembrar escalonado junto a maíz viejo.',
      claves: ['El daño lo hace la enfermedad que transmite: proteger las primeras 4 semanas es lo que cuenta.', 'Elimine maíz voluntario y siembre el lote en la misma época que los vecinos.'] },
    { id: 'foliares', nombre: 'Enfermedades foliares', cientifico: 'Complejo mancha de asfalto (Phyllachora maydis), mancha gris (Cercospora), roya, tizón (Exserohilum)',
      mejor: 'Dos aplicaciones de mezcla triazol + estrobilurina (+ SDHI): en V8–V10 y en floración (VT–R1), si hay síntomas en las hojas bajas o época lluviosa.',
      claves: ['El momento que más rinde es proteger la hoja de la mazorca y las de arriba en floración.', 'Use híbridos tolerantes a mancha de asfalto en la Costa y rote con otro cultivo.'] },
    { id: 'bodega', nombre: 'Gorgojos del grano almacenado', cientifico: 'Sitophilus zeamais · Prostephanus truncatus',
      mejor: 'Grano seco (13% de humedad o menos) + silo o saco hermético; fosfina solo con personal capacitado.',
      claves: ['La humedad del grano es el control más barato: seque antes de guardar.'] },
  ],
  etapas: [
    { d: -1, labor: 'Tratamiento de semilla', objetivo: 'Proteger la germinación y las primeras 3–4 semanas de hongos del suelo, plagas de suelo y chicharrita.',
      practicas: ['Si la semilla de híbrido ya viene tratada, no la vuelva a tratar: revise en la etiqueta del saco qué trae.', 'Para semilla propia (maíz suave), trate en un tambor o funda grande con el caldo de la etiqueta y siembre el mismo día o al siguiente.'],
      opciones: [mq('tiametoxamTS', 'Plagas de suelo y chicharrita las primeras semanas', true), mq('maximxl', 'Hongos de semilla y damping-off (Fusarium, Pythium)', true), mq('ciantraTS', 'Trozadores y cogollero temprano (alternativa)')] },
    { d: 0, labor: 'Siembra', objetivo: 'Emergencia pareja y sin plantas trozadas.',
      practicas: ['Siembre con el suelo húmedo y a la profundidad uniforme (3–5 cm) para que emerja parejo: las plantas atrasadas son las que más se pierden.'],
      opciones: [mq('parasitoides', 'Liberar Trichogramma o Telenomus desde la emergencia (control biológico del cogollero)', true), mq('trichoderma', 'Biológico para raíz sana en suelos con historial de pudriciones')] },
    { d: 12, labor: 'Emergencia a V3 (10–15 días)', objetivo: 'Vigilar trozadores, cogollero temprano y chicharrita.',
      practicas: ['Monitoreo semanal: 20 plantas en 5 puntos del lote. Anote % de plantas trozadas, % con daño fresco de cogollero y presencia de chicharrita.', 'Trozadores: aplique dirigido a la base de la planta al final de la tarde.'],
      opciones: [mq('lambda', 'Trozadores: dirigido a la base (contacto rápido)', true), abq('lorfos', 'Cogollero si pasa el umbral (20% de plantas con daño fresco)', true), mq('neonic', 'Chicharrita si la semilla no venía tratada')] },
    { d: 25, labor: 'V4–V6 (25 días)', objetivo: 'Momento de mayor daño del cogollero.',
      practicas: ['Si pasa el umbral (20%), aplique al cogollo con un grupo IRAC distinto al de la aplicación anterior.', 'Aproveche la abonada de V4–V6 para revisar el lote.'],
      opciones: [mq('clorantra', 'Cogollero: larvas medianas y grandes (IRAC 28)', true), abq('lorfos', 'Cogollero (IRAC 6 + 15), si no se usó en la aplicación anterior', true), mq('spineto', 'Cogollero (IRAC 5), para rotar'), mq('bt', 'Cogollero en larvas pequeñas (biológico)')] },
    { d: 40, labor: 'V8–V10 (40 días, antes de cerrar calles)', objetivo: 'Última entrada cómoda al lote: cogollero tardío y primera protección de las hojas.',
      practicas: ['Umbral del cogollero: 30% de plantas con daño fresco.', 'Si hay manchas en las hojas bajas o viene época lluviosa, aplique la primera protección foliar.'],
      opciones: [mq('priaxor', 'Mancha de asfalto, mancha gris y roya (3 modos de acción en el programa)', true), abq('pyrazol-pro', 'Mancha gris, roya y tizón (estrobilurina + triazol)', true), abq('luffy', 'Roya y manchas (alternativa)'), mq('amistarxtra', 'Roya y manchas (alternativa)'), abq('incipio', 'Cogollero (IRAC 30) para rotar')] },
    { d: 58, labor: 'Floración (VT–R1, 55–60 días)', objetivo: 'Proteger la hoja de la mazorca y las de arriba; gusano de la mazorca.',
      practicas: ['Segunda aplicación foliar con un fungicida distinto al de V8–V10 (rotar los grupos FRAC).', 'En maíz suave (choclo), revise el gusano de la mazorca (Helicoverpa) cuando salgan los pelos y respete la carencia antes de cosechar el choclo.'],
      opciones: [mq('fox', 'Mancha de asfalto y mancha gris (rotación con lo usado en V8–V10)', true), abq('pyrazol-pro', 'Si en V8–V10 se usó Priaxor u otra mezcla', true), mq('clorantra', 'Gusano de la mazorca (Helicoverpa zea)'), abq('lorfos', 'Gusano de la mazorca (alternativa)')] },
    { d: null, labor: 'Cosecha y almacenamiento', objetivo: 'Grano sano en la bodega.',
      practicas: ['Coseche con el grano a 18–20% de humedad y séquelo a 13% o menos antes de guardar.', 'Limpie la bodega y elimine el grano viejo antes de meter la nueva cosecha.', 'Use silos o sacos herméticos: sin oxígeno, el gorgojo no se desarrolla.'],
      opciones: [mq('fosfina', 'Gorgojos: la más eficaz, en lugar hermético y solo por personal capacitado', true), mq('pirimifos', 'Protección del grano por varios meses'), abq('tierra-diatomeas', 'Grano para semilla o consumo en pequeñas cantidades (control físico)')] },
  ],
};

/* ---------- TOMATE BAJO INVERNADERO ---------- */
const TOMATE = {
  titulo: 'Tomate bajo invernadero',
  plagas: [
    { id: 'tuta', nombre: 'Polilla del tomate (minador)', cientifico: 'Tuta absoluta',
      mejor: 'Malla antiinsecto + trampas con feromona + rotación de clorantraniliprol / ciantraniliprol, spinetoram, emamectina + lufenurón (Lorfos) e indoxacarb.',
      claves: ['Retire y destruya hojas minadas y frutos dañados en fundas cerradas.', 'Rote el grupo IRAC en cada aplicación; no más de 2 seguidas del mismo grupo.'] },
    { id: 'mosca', nombre: 'Mosca blanca y virus', cientifico: 'Bemisia tabaci · Trialeurodes vaporariorum',
      mejor: 'Malla de 50 mesh + plántula sana + ciantraniliprol o spirotetramat contra ninfas; trampas amarillas.',
      claves: ['Controle las ninfas (envés de las hojas de abajo), no solo los adultos.', 'Elimine malezas dentro y alrededor del invernadero: son hospederas.'] },
    { id: 'trips', nombre: 'Trips y ácaros', cientifico: 'Frankliniella occidentalis · Tetranychus urticae · Aculops lycopersici',
      mejor: 'Trips: spinetoram o isocicloseram (Incipio). Ácaros: abamectina, spiromesifen o fenpiroximato (Jelfer), alternando.',
      claves: ['Los ácaros suben con calor y ambiente seco: revise el envés con lupa cada semana.', 'Trampas azules para trips.'] },
    { id: 'hongos', nombre: 'Tizón tardío, moho gris y oídio', cientifico: 'Phytophthora infestans · Botrytis cinerea · Leveillula taurica',
      mejor: 'Ventilación y riego por goteo (hoja seca) + fungicida específico para cada uno: oxatiapiprolina o mandipropamid (tizón), ciprodinil + fludioxonil (Botrytis), azufre o fluopyram + tebuconazol (oídio).',
      claves: ['La humedad relativa alta de la noche es la que dispara tizón y Botrytis: ventile al amanecer.', 'Haga los deshojes y podas con tijera limpia en días secos.'] },
    { id: 'raiz', nombre: 'Raíz: nematodos, Fusarium y damping-off', cientifico: 'Meloidogyne spp. · Fusarium oxysporum · Pythium · Rhizoctonia',
      mejor: 'Injerto sobre portainjerto resistente + biosolarización + fluopyram al trasplante si hay nematodos.',
      claves: ['El injerto es la herramienta más eficaz contra nematodos y Fusarium en invernaderos con historial.', 'No reutilice sustrato ni bandejas sin desinfectar.'] },
    { id: 'bacterias', nombre: 'Bacterias', cientifico: 'Clavibacter michiganensis · Pseudomonas · Xanthomonas',
      mejor: 'Semilla y plántula sanas + desinfección de herramientas + cobre con kasugamicina (Bakteryn-Cu) de forma preventiva.',
      claves: ['Desinfecte tijeras entre plantas (amonio cuaternario o hipoclorito al 1%).'] },
  ],
  etapas: [
    { d: -20, labor: 'Preparación del invernadero (20 días antes)', objetivo: 'Empezar con el invernadero limpio de plagas y del inóculo del ciclo anterior.',
      practicas: ['Saque y destruya los restos del cultivo anterior; deje 2–3 semanas de vacío sanitario.', 'Biosolarización: incorpore materia orgánica, riegue a capacidad de campo y cubra con plástico transparente 4–6 semanas en la época más soleada.', 'Revise que la malla antiinsecto (50 mesh) y la doble puerta no tengan roturas.', 'Pida un análisis nematológico si hubo plantas con agallas en las raíces.'],
      opciones: [mq('cromaticas', 'Detectar mosca blanca, minador y trips desde el primer día', true), mq('fluopyram', 'Nematodos (al trasplante, si el análisis lo confirma)', true), mq('paecilo', 'Biológico contra nematodos'), abq('humiroot', 'Complemento: reactivar la vida del suelo después de la solarización')] },
    { d: -1, labor: 'Plántula (1 día antes del trasplante)', objetivo: 'Que la plántula llegue protegida al suelo.',
      practicas: ['Compre plántula de vivero certificado; rechace plántulas con insectos, manchas o raíz café.', 'Drench en la bandeja el día anterior al trasplante.'],
      opciones: [mq('durivo', 'Mosca blanca, Tuta y trips las primeras 3–4 semanas', true), mq('previcur', 'Pythium y Phytophthora de raíz (damping-off)', true), mq('trichoderma', 'Biológico para la raíz'), abq('proroot', 'Complemento: enraizamiento rápido al trasplante')] },
    { d: 0, labor: 'Trasplante', objetivo: 'Raíz sana y plantas sin plagas en las primeras semanas.',
      practicas: ['Trasplante en la tarde y riegue de inmediato.', 'Instale trampas con feromona de Tuta (2–4 por invernadero para monitorear) y trampas amarillas y azules (1 cada 20–30 m²).'],
      opciones: [mq('feromonaTuta', 'Monitoreo de Tuta absoluta', true), mq('fluopyram', 'Nematodos: en el riego de trasplante si hay historial', true), abq('humiroot', 'Complemento: raíz y suelo')] },
    { d: 21, labor: 'Establecimiento (3 semanas)', objetivo: 'Cortar a tiempo mosca blanca, trips y Tuta.',
      practicas: ['Revise 20 plantas por invernadero cada semana: envés de hojas bajas (ninfas de mosca blanca), flores (trips) y minas en hojas (Tuta).', 'Aplique solo donde haya focos, salvo virus en la zona.'],
      opciones: [mq('ciantra', 'Mosca blanca, Tuta y trips a la vez (IRAC 28)', true), mq('spirotet', 'Ninfas de mosca blanca (sistémico de dos vías)', true), abq('incipio', 'Trips y ácaros (IRAC 30); confirme que la etiqueta incluya tomate'), mq('sivanto', 'Mosca blanca adulta (alternativa)'), mq('piriprox', 'Huevos y ninfas de mosca blanca (regulador de crecimiento)'), fut('nofly', 'Mosca blanca, trips y ácaros: biológico para rotar con los químicos')] },
    { d: 45, labor: 'Floración y cuaje (45 días)', objetivo: 'Proteger flores y primeros racimos: Botrytis, oídio, Tuta y ácaros.',
      practicas: ['Ventile al amanecer para secar el follaje; la humedad nocturna dispara la Botrytis.', 'Riegue por goteo con frecuencia y volumen regulares: el riego irregular causa pudrición apical.'],
      opciones: [mq('switch', 'Botrytis (moho gris) en flores y tallos', true), mq('azufre', 'Oídio: preventivo (no con más de 30 °C ni junto a aceites)', true), abq('lorfos', 'Tuta absoluta (IRAC 6 + 15)', true), mq('luna', 'Oídio y Botrytis (alternativa)'), mq('spineto', 'Tuta y trips (IRAC 5)'), abq('jelfer', 'Ácaros (IRAC 21A)'), abq('sulfok-plus', 'Oídio: azufre con potasio (preventivo)')] },
    { d: 75, labor: 'Llenado de frutos (75 días)', objetivo: 'Racimos sanos hasta la cosecha.',
      practicas: ['Si hay noches frías y húmedas, proteja contra tizón tardío antes de ver manchas.', 'Retire hojas viejas y enfermas debajo del racimo que se está cosechando.'],
      opciones: [mq('zorvec', 'Tizón tardío: la molécula más eficaz', true), mq('mandipro', 'Tizón tardío (alternativa)'), mq('fluopicolide', 'Tizón tardío (alternativa con acción en raíz)'), mq('bellis', 'Botrytis, oídio y tizón temprano (Alternaria)'), abq('luffy', 'Tizón temprano (Alternaria) y oídio'), mq('abamectina', 'Ácaros y Tuta (IRAC 6)'), mq('spiromesifen', 'Ácaros y mosca blanca (IRAC 23)'), mq('indoxacarb', 'Tuta (IRAC 22A) para rotar'), abq('bakteryn-cu', 'Bacterias (Clavibacter, Pseudomonas, Xanthomonas): preventivo')] },
    { d: 100, labor: 'Cosecha continua (desde los 90–100 días)', objetivo: 'Controlar sin dejar residuos en el fruto.',
      practicas: ['Use solo productos de carencia corta (revise la etiqueta) y coseche antes de aplicar.', 'Lleve un registro de cada aplicación: producto, dosis, fecha y carencia.'],
      opciones: [mq('bacillus', 'Botrytis: biológico, sin carencia larga', true), fut('bestcure', 'Botrytis y bacterias: biológico de extracto cítrico, sin carencia larga'), fut('nofly', 'Mosca blanca y trips cerca de la cosecha (biológico)'), mq('bt', 'Tuta: biológico, sin carencia larga', true), mq('azufre', 'Oídio y ácaros (carencia corta)'), abq('vital-protec', 'Complemento: defensas de la planta, sin residuos')] },
    { d: null, labor: 'Fin del ciclo', objetivo: 'Que el próximo cultivo no herede las plagas.',
      practicas: ['Arranque las plantas y sáquelas del invernadero en fundas cerradas: Tuta y mosca blanca siguen vivas en los restos.', 'Cierre el invernadero 2–3 semanas antes del próximo trasplante (vacío sanitario).'],
      opciones: [] },
  ],
};

/* ---------- AGUACATE HASS (día 0 = poscosecha) ---------- */
const AGUACATE = {
  titulo: 'Aguacate Hass',
  plagas: [
    { id: 'phytophthora', nombre: 'Pudrición de raíz (tristeza)', cientifico: 'Phytophthora cinnamomi',
      mejor: 'Drenaje y siembra en camellón + patrón tolerante + mulch orgánico + fosfito de potasio (inyección al tronco o foliar) 2–3 veces al año.',
      claves: ['Ninguna molécula salva un árbol con raíces encharcadas: el drenaje es el control principal.', 'El fosfito actúa activando la defensa del árbol; el metalaxil se reserva para árboles jóvenes con síntomas.'] },
    { id: 'antracnosis', nombre: 'Antracnosis y muerte descendente', cientifico: 'Colletotrichum gloeosporioides · Lasiodiplodia theobromae',
      mejor: 'Cobre en prefloración y cuaje + azoxistrobina o procloraz en llenado + poda sanitaria con pasta cicatrizante.',
      claves: ['El hongo entra en floración y cuaje pero se ve en el fruto maduro: proteger temprano.', 'Coseche con tijera dejando 1 cm de pedúnculo y sin golpear el fruto.'] },
    { id: 'trips_acaros', nombre: 'Trips y ácaros', cientifico: 'Frankliniella spp. · Heliothrips · Oligonychus spp.',
      mejor: 'Trips en floración y cuaje: spinetoram. Ácaros: abamectina o fenpiroximato (Jelfer), rotando, más aceite agrícola.',
      claves: ['El trips raya la piel del fruto pequeño (cicatriz que baja la calidad de exportación).', 'No aplique insecticidas de amplio espectro en plena floración: mata polinizadores.'] },
    { id: 'barrenadores', nombre: 'Barrenadores del fruto y la semilla', cientifico: 'Stenoma catenifer · Heilipus lauri',
      mejor: 'Recolección y destrucción semanal de frutos caídos + monitoreo + control según el programa oficial (plagas cuarentenarias).',
      claves: ['Son plagas que cierran mercados de exportación: reporte su presencia al ICA o a Agrocalidad.'] },
  ],
  etapas: [
    { d: 0, labor: 'Poscosecha y poda', objetivo: 'Limpiar el árbol y proteger la raíz antes del nuevo flujo.',
      practicas: ['Poda sanitaria: retire ramas secas y con muerte descendente; selle los cortes de más de 2 cm.', 'Revise que no haya agua estancada al pie del árbol; mantenga 10–15 cm de mulch sin tocar el tronco.'],
      opciones: [mq('fosfito', 'Phytophthora: inyección al tronco o foliar (la base del manejo)', true), fut('fosfimax-40-20', 'Phytophthora: fosfito de potasio en brotación y poscosecha', true), mq('cobre', 'Cortes de poda y antracnosis: preventivo', true), mq('metalaxil', 'Phytophthora: drench solo en árboles jóvenes con síntomas'), abq('humiroot', 'Complemento: raíz nueva después de la cosecha')] },
    { d: 60, labor: 'Prefloración y floración', objetivo: 'Flores sanas y cuaje sin trips.',
      practicas: ['Monitoree trips sacudiendo panículas sobre una hoja blanca: más de 5 trips por panícula justifica aplicar.', 'No aplique insecticidas de amplio espectro en plena floración (abejas).'],
      opciones: [mq('cobre', 'Antracnosis en panículas: preventivo', true), mq('spineto', 'Trips en floración (menor efecto sobre abejas aplicado al atardecer)', true), mq('azufre', 'Ácaros y oídio de la panícula (preventivo)'), abq('luffy', 'Antracnosis y oídio de la panícula (alternativa sistémica)')] },
    { d: 120, labor: 'Cuaje', objetivo: 'Fruto pequeño sin cicatrices de trips ni manchas.',
      practicas: ['Revise frutos de 1–3 cm: el daño de trips se ve como piel corchosa.', 'Si hay ácaros (bronceado en el haz de las hojas), aplique con buena cobertura al envés.'],
      opciones: [mq('amistarTop', 'Antracnosis: sistémico en cuaje', true), mq('spineto', 'Trips en frutos pequeños', true), abq('jelfer', 'Ácaros (IRAC 21A)'), mq('abamectina', 'Ácaros (IRAC 6), para rotar'), mq('aceite', 'Ácaros y escamas (no con azufre)')] },
    { d: 200, labor: 'Llenado del fruto y precosecha', objetivo: 'Fruto limpio y con vida poscosecha.',
      practicas: ['Recoja y destruya cada semana los frutos caídos (barrenadores).', 'Respete la carencia de cada producto antes de cosechar.'],
      opciones: [mq('procloraz', 'Antracnosis poscosecha: la más eficaz antes de la cosecha', true), abq('pyrazol-pro', 'Antracnosis y manchas del fruto (alternativa)'), mq('fosfito', 'Phytophthora: segunda aplicación del año', true), mq('spirotet', 'Escamas y ácaros (sistémico)')] },
  ],
};

/* ---------- MANGO (día 0 = poscosecha) ---------- */
const MANGO = {
  titulo: 'Mango',
  plagas: [
    { id: 'antracnosis', nombre: 'Antracnosis', cientifico: 'Colletotrichum gloeosporioides',
      mejor: 'Floración protegida cada 7–10 días rotando procloraz, azoxistrobina y cobre + tratamiento hidrotérmico del fruto.',
      claves: ['La floración con lluvia o rocío es el momento crítico: una panícula quemada no da fruto.', 'El fruto se infecta pequeño y la mancha aparece al madurar: por eso la protección es temprana.'] },
    { id: 'oidio', nombre: 'Oídio (cenicilla)', cientifico: 'Oidium mangiferae',
      mejor: 'Azufre en la salida de la panícula y en plena floración; triazol si hay mucha presión.',
      claves: ['Aparece con días secos y noches frescas en la floración.'] },
    { id: 'mosca', nombre: 'Mosca de la fruta', cientifico: 'Anastrepha spp. · Ceratitis capitata',
      mejor: 'Trampas McPhail + cebo tóxico de spinosad en manchas cada 7 días desde que el fruto cambia de color + recolección de frutos caídos.',
      claves: ['Umbral habitual: 0,14 moscas por trampa por día (MTD) para empezar el cebo.', 'Entierre o embolse los frutos caídos: de ahí sale la siguiente generación.'] },
    { id: 'otras', nombre: 'Trips, escamas y muerte descendente', cientifico: 'Selenothrips · Aulacaspis · Lasiodiplodia theobromae',
      mejor: 'Trips en floración: spinetoram. Escamas: aceite + spirotetramat. Muerte descendente: poda sanitaria y cobre en los cortes.',
      claves: ['Pode ramas secas 20 cm por debajo de la lesión y queme los restos.'] },
  ],
  etapas: [
    { d: 0, labor: 'Poscosecha y poda', objetivo: 'Copa abierta y limpia antes del flujo vegetativo.',
      practicas: ['Poda de formación y sanitaria: abra el centro de la copa para que entre luz y aire.', 'Selle los cortes grandes y queme ramas con muerte descendente.'],
      opciones: [mq('cobre', 'Cortes de poda y muerte descendente', true), mq('aceite', 'Escamas y cochinillas en ramas'), mq('spirotet', 'Escamas (sistémico)')] },
    { d: 90, labor: 'Maduración de brotes e inducción floral', objetivo: 'Brotes maduros y floración pareja.',
      practicas: ['Inducción floral cuando los brotes tengan 4–6 meses: nitrato de potasio foliar al 2–4% (según la zona); el paclobutrazol al suelo se aplica 3–4 meses antes, solo con asesoría.', 'No aplique nitrógeno en esta etapa: retrasa la floración.'],
      opciones: [mq('azufre', 'Oídio y ácaros: preventivo antes de la floración', true), abq('sulfok-plus', 'Complemento: azufre y potasio preventivos en brotes')] },
    { d: 120, labor: 'Floración', objetivo: 'Panículas sanas: aquí se decide la cosecha.',
      practicas: ['Con lluvia o rocío, proteja cada 7–10 días rotando grupos FRAC.', 'Aplique al atardecer para no afectar a los polinizadores.'],
      opciones: [mq('procloraz', 'Antracnosis de la panícula', true), mq('azufre', 'Oídio en la panícula', true), mq('amistarTop', 'Antracnosis y oídio (sistémico) para rotar'), abq('luffy', 'Antracnosis y oídio (alternativa)'), mq('spineto', 'Trips en la panícula')] },
    { d: 150, labor: 'Cuaje', objetivo: 'Frutos pequeños sin antracnosis.',
      practicas: ['Siga la protección cada 10–15 días mientras haya lluvias.', 'Instale trampas McPhail (2–4 por hectárea) y revíselas cada semana.'],
      opciones: [mq('cobre', 'Antracnosis en fruto pequeño (preventivo)', true), mq('mcphail', 'Monitoreo de mosca de la fruta', true), abq('pyrazol-pro', 'Antracnosis (alternativa sistémica)')] },
    { d: 200, labor: 'Llenado y cosecha', objetivo: 'Fruto sin mosca ni manchas.',
      practicas: ['Cebo tóxico en manchas cada 7 días cuando pase el umbral o cuando el fruto cambie de color.', 'Recoja y entierre los frutos caídos.', 'Coseche con pedúnculo y lleve el fruto a la sombra; el tratamiento hidrotérmico reduce la antracnosis y es obligatorio para exportar.'],
      opciones: [mq('cebo', 'Mosca de la fruta: el mejor control en campo', true), mq('hidrotermico', 'Antracnosis y mosca en poscosecha', true), mq('procloraz', 'Antracnosis antes de la cosecha (respete la carencia)')] },
  ],
};

/* ---------- TOMATE DE ÁRBOL (producción continua) ---------- */
const TOMATE_ARBOL = {
  titulo: 'Tomate de árbol',
  plagas: [
    { id: 'antracnosis', nombre: 'Antracnosis (ojo de pollo)', cientifico: 'Colletotrichum acutatum',
      mejor: 'Recolección de frutos enfermos + protector (mancozeb o cobre) alternado con azoxistrobina + difenoconazol o Luffy cada 10–15 días en lluvias.',
      claves: ['Es la enfermedad que más fruto daña: retire cada semana los frutos con manchas negras hundidas y sáquelos del lote.', 'Poda de aireación: copa abierta y sin ramas tocando el suelo.'] },
    { id: 'virosis', nombre: 'Virosis y pulgones', cientifico: 'Myzus persicae · Aphis gossypii (transmiten PLRV, PVY y otros virus)',
      mejor: 'Plántula de vivero sano + control temprano de pulgones + eliminar plantas con mosaico.',
      claves: ['No hay producto que cure un virus: se previene controlando al pulgón desde el vivero.'] },
    { id: 'pasador', nombre: 'Pasador del fruto', cientifico: 'Neoleucinodes elegantalis',
      mejor: 'Recolección de frutos perforados + Bt o clorantraniliprol en frutos pequeños, rotando con emamectina + lufenurón (Lorfos).',
      claves: ['La larva entra al fruto recién cuajado: la protección se hace en cuaje, no en el fruto grande.'] },
    { id: 'nematodos', nombre: 'Nematodos del nudo', cientifico: 'Meloidogyne spp.',
      mejor: 'Plantas injertadas sobre patrón tolerante + materia orgánica + biológicos; fluopyram si el análisis lo confirma.',
      claves: ['En suelos arenosos y en lotes viejos de solanáceas el riesgo es mayor.'] },
    { id: 'raiz', nombre: 'Pudriciones de raíz y cuello', cientifico: 'Phytophthora · Fusarium',
      mejor: 'Drenaje + no amontonar tierra en el cuello + fosfito o metalaxil-M en focos.',
      claves: ['Retire y queme plantas muertas y encale el hoyo antes de resembrar.'] },
  ],
  etapas: [
    { d: 0, labor: 'Inicio de lluvias (brotación)', objetivo: 'Copa limpia y raíz protegida al empezar las lluvias.',
      practicas: ['Poda sanitaria y de aireación; retire frutos momificados y ramas secas.', 'Revise el cuello de la planta: sin tierra acumulada ni encharcamiento.'],
      opciones: [mq('mancozeb', 'Antracnosis: protector al iniciar lluvias', true), mq('fosfito', 'Phytophthora del cuello y raíz (preventivo)'), mq('neonic', 'Pulgones en los brotes nuevos (solo si hay colonias)'), abq('humiroot', 'Complemento: raíz')] },
    { d: 90, labor: 'Floración', objetivo: 'Flores y frutos recién cuajados sin antracnosis ni pasador.',
      practicas: ['Proteja cada 10–15 días con lluvia, alternando protector y sistémico.', 'Aplique al atardecer para cuidar a los polinizadores.'],
      opciones: [abq('luffy', 'Antracnosis: azoxistrobina + tebuconazol', true), mq('amistarTop', 'Antracnosis: azoxistrobina + difenoconazol', true), mq('bt', 'Pasador en frutos recién cuajados (biológico)', true), mq('sivanto', 'Pulgones (alternativa con menor efecto sobre abejas)')] },
    { d: 180, labor: 'Cuaje y llenado', objetivo: 'Frutos sanos hasta la cosecha.',
      practicas: ['Recolecte cada semana frutos con manchas o perforados y sáquelos del lote en fundas.'],
      opciones: [mq('clorantra', 'Pasador del fruto (IRAC 28)', true), mq('cobre', 'Antracnosis: protector alternado', true), abq('lorfos', 'Pasador (IRAC 6 + 15) para rotar'), abq('pyrazol-pro', 'Antracnosis (alternativa sistémica)'), abq('jelfer', 'Ácaros, si aparecen en época seca')] },
    { d: 270, labor: 'Cosecha continua', objetivo: 'Controlar sin dejar residuos en el fruto.',
      practicas: ['Use productos de carencia corta y coseche antes de aplicar.'],
      opciones: [mq('bt', 'Pasador: biológico sin carencia larga', true), mq('cobre', 'Antracnosis (protector)'), abq('vital-protec', 'Complemento: defensas de la planta')] },
  ],
};

/* ---------- GRANADILLA (producción continua) ---------- */
const GRANADILLA = {
  titulo: 'Granadilla',
  plagas: [
    { id: 'secadera', nombre: 'Secadera', cientifico: 'Fusarium solani (Nectria haematococca)',
      mejor: 'Plántula sana, buen drenaje y no herir raíces ni el cuello + Trichoderma al trasplante y cada 4 meses. Ninguna molécula cura una planta con secadera.',
      claves: ['Arranque y queme la planta enferma con su raíz, y encale el hoyo.', 'Desinfecte herramientas entre plantas y no use guadaña junto al tallo.'] },
    { id: 'antracnosis_rona', nombre: 'Antracnosis y roña', cientifico: 'Colletotrichum spp. · Cladosporium spp.',
      mejor: 'Protector (mancozeb o clorotalonil) alternado con azoxistrobina + triazol (Amistar Top o Luffy) en floración y frutos pequeños.',
      claves: ['La roña deja costras en la cáscara que bajan la calidad: proteja el fruto recién cuajado.', 'Poda de renovación para airear el emparrado.'] },
    { id: 'bacteriosis', nombre: 'Bacteriosis', cientifico: 'Xanthomonas axonopodis pv. passiflorae',
      mejor: 'Cobre con kasugamicina (Bakteryn-Cu) preventivo en lluvias + herramientas desinfectadas.',
      claves: ['Las manchas aceitosas en hojas avanzan rápido con lluvia y viento.'] },
    { id: 'dasiops', nombre: 'Mosca del botón floral y del fruto', cientifico: 'Dasiops spp. · Anastrepha spp.',
      mejor: 'Recoger botones y frutos caídos + cebo tóxico de spinosad + trampas McPhail.',
      claves: ['Los botones florales caídos llevan las larvas: recójalos cada semana.'] },
    { id: 'trips_acaros', nombre: 'Trips, ácaros y chinches', cientifico: 'Neohydatothrips · Tetranychus · Leptoglossus',
      mejor: 'Trips: spinetoram o isocicloseram (Incipio). Ácaros: fenpiroximato (Jelfer) o abamectina. Chinches: recolección y control focal.',
      claves: ['No aplique insecticidas en plena floración: los abejorros polinizan la granadilla.'] },
  ],
  etapas: [
    { d: 0, labor: 'Inicio de lluvias (brotación y poda)', objetivo: 'Raíz protegida y emparrado aireado.',
      practicas: ['Poda de renovación y limpieza; saque ramas enfermas del lote.', 'Revise el drenaje y el plato de la planta: sin agua estancada.'],
      opciones: [mq('trichoderma', 'Secadera: al plato de la planta (preventivo)', true), abq('bakteryn-cu', 'Bacteriosis: preventivo en lluvias', true), mq('mancozeb', 'Antracnosis y roña: protector'), abq('humiroot', 'Complemento: raíz')] },
    { d: 90, labor: 'Floración', objetivo: 'Botones y flores sanos.',
      practicas: ['Recoja botones florales caídos (Dasiops).', 'Aplique al atardecer y nunca en flores abiertas con abejorros trabajando.'],
      opciones: [abq('luffy', 'Antracnosis y roña en botones y frutos recién cuajados', true), mq('amistarTop', 'Antracnosis y roña (alternativa)', true), mq('cebo', 'Mosca del botón floral (Dasiops)', true), abq('incipio', 'Trips (IRAC 30)'), mq('spineto', 'Trips (alternativa)')] },
    { d: 180, labor: 'Cuaje y llenado', objetivo: 'Fruto limpio, sin roña ni mosca.',
      practicas: ['Proteja cada 15 días con lluvia, alternando protector y sistémico.', 'Instale trampas McPhail (2–4 por hectárea).'],
      opciones: [mq('clorotalonil', 'Roña y antracnosis: protector', true), mq('mcphail', 'Monitoreo de moscas de la fruta', true), abq('jelfer', 'Ácaros en época seca'), abq('pyrazol-pro', 'Antracnosis (alternativa sistémica)'), abq('bakteryn-cu', 'Bacteriosis si hay manchas aceitosas'), fut('fosfimax-cu', 'Defensas con fosfito y cobre (bacteriosis y hongos)')] },
    { d: 270, labor: 'Cosecha continua', objetivo: 'Controlar sin residuos en el fruto.',
      practicas: ['Coseche con tijera y pedúnculo; no deje frutos sobremaduros en la planta.'],
      opciones: [mq('trichoderma', 'Secadera: refuerzo cada 4 meses', true), mq('cebo', 'Moscas de la fruta (cebo, no en cobertura)'), abq('vital-protec', 'Complemento: defensas de la planta')] },
  ],
};

const TOMATE_CAMPO = { ...TOMATE, titulo: 'Tomate de campo', etapas: TOMATE.etapas.filter((e) => e.d !== -20).map((e) => ({ ...e, practicas: e.practicas.map((t) => t.replace(/por invernadero/g, 'por lote').replace(/el invernadero/g, 'el lote').replace(/Ventile al amanecer para secar el follaje; /, '')) })) };
const PROGRAMAS = { papa: PAPA, maiz: MAIZ, maiz_suave: MAIZ, tomate_inv: TOMATE, tomate: TOMATE_CAMPO, aguacate: AGUACATE, mango: MANGO, tomate_arbol: TOMATE_ARBOL, granadilla: GRANADILLA };
export const CULTIVOS_SANIDAD = Object.keys(PROGRAMAS);

/* ---------- Lo que dice el análisis sobre el riesgo sanitario ---------- */
function alertas(id, ctx, info) {
  const { s, f, c } = ctx;
  const out = [];
  const nivel = (k) => info.suelo?.filas.find((x) => x.clave === k)?.nivel;
  const bajo = (k) => { const n = nivel(k); return n != null && n <= 1; };
  const encala = info.enm?.lista.some((x) => x.tipo === 'cal');
  const hojaBaja = (n) => f[n] != null && c.foliar[n] && f[n] < c.foliar[n][0];
  const hojaAlta = (n) => f[n] != null && c.foliar[n] && f[n] > c.foliar[n][1];
  if (id === 'papa') {
    if (encala || (s.ph != null && s.ph > 5.8)) out.push('La sarna común (Streptomyces) aumenta con pH mayor de 5,5–6,0 y con cal recién aplicada. Encale con 2–3 meses de anticipación (mejor en el cultivo anterior) y no busque subir el pH más de lo que indica el plan.');
    if (bajo('ca')) out.push('Calcio bajo: piel del tubérculo más débil y más pudriciones blandas en bodega. El calcio del plan también es parte de la sanidad.');
    if (bajo('k')) out.push('Potasio bajo: tubérculos más sensibles a golpes, manchas internas y pudriciones. Cumpla el K del plan en siembra y alzada de tierra.');
  }
  if (id === 'maiz' || id === 'maiz_suave') {
    if (bajo('k')) out.push('Potasio bajo: más pudrición de tallo y acame al final del ciclo. Corregir el K es parte del control sanitario.');
    if (info.suelo?.satAl != null && info.suelo.satAl > c.alMax) out.push('Aluminio tóxico: raíz corta y dañada, más pudriciones de raíz y tallo. Haga el encalado del plan antes de sembrar.');
    if (bajo('zn') || hojaBaja('Zn')) out.push('Zinc bajo: las franjas blancas en hojas jóvenes se confunden con virosis o daño de chicharrita. Aplique el Zn del plan en V4–V6 antes de culpar a una plaga.');
  }
  if (id === 'tomate' || id === 'tomate_inv') {
    const relK = info.suelo?.relaciones.find((r) => r.nombre.includes('/K'));
    if (bajo('ca') || hojaBaja('Ca') || relK?.estado === 'Bajo') out.push('Riesgo de pudrición apical (culo negro): no es una enfermedad, es falta de calcio en el fruto. No se cura con fungicidas: aplique el calcio del plan, no exceda el potasio y riegue con frecuencia regular.');
    if (s.ce != null && s.ce > (c.ce?.[0] ?? 2.5)) out.push(`CE de ${String(s.ce).replace('.', ',')} dS/m: las sales dañan la raíz (más Pythium y Fusarium) y aumentan la pudrición apical. Lave sales con riegos más largos y menos frecuentes antes del trasplante.`);
    if (s.ph != null && s.ph < 6) out.push('pH bajo: favorece la marchitez por Fusarium. Llevar el pH a 6,0–6,5 con la cal del plan reduce el riesgo.');
    if (hojaAlta('N')) out.push('Nitrógeno alto en hoja: tejido blando que atrae mosca blanca, minador y Botrytis. Baje el N del fertirriego hasta normalizar.');
    if (bajo('b') || hojaBaja('B')) out.push('Boro bajo: mal cuaje y frutos huecos o deformes, que se confunden con daño de trips o ácaros. Aplique el boro del plan antes de aplicar insecticidas.');
  }
  const fina = info.suelo?.textura?.grupo === 'fina' || (s.arcilla != null && s.arcilla > 40);
  const gruesa = info.suelo?.textura?.grupo === 'gruesa' || (s.arena != null && s.arena >= 60);
  if (id === 'papa' && hojaAlta('N')) out.push('Nitrógeno alto en hoja: follaje tierno y denso que favorece la lancha. No agregue más N y acorte el intervalo de los fungicidas.');
  if (id === 'aguacate') {
    if ((s.ce != null && s.ce > 1.3) || (info.suelo?.psi != null && info.suelo.psi > 5) || hojaAlta('Na')) out.push('El aguacate es muy sensible a las sales y al sodio: quemazón de bordes en las hojas y raíces débiles, más expuestas a Phytophthora. Riegue con agua de buena calidad y no use cloruro de potasio.');
    if (fina) out.push('Suelo arcilloso: alto riesgo de pudrición de raíz por Phytophthora. Siembre en camellón, abra drenajes y use fosfito de forma preventiva.');
    if (bajo('ca') || hojaBaja('Ca')) out.push('Calcio bajo: fruto con menos vida poscosecha y más antracnosis al madurar. Cumpla el calcio del plan.');
    if (bajo('b') || bajo('zn') || hojaBaja('B') || hojaBaja('Zn')) out.push('Boro o zinc bajos: mal cuaje y caída de frutos. Aplique Zn y B foliar en prefloración, antes de culpar a una plaga.');
    if (hojaAlta('N')) out.push('Nitrógeno alto en hoja: más brotes tiernos que compiten con el fruto y más antracnosis. Baje el N del próximo ciclo.');
  }
  if (id === 'mango') {
    if (hojaAlta('N')) out.push('Nitrógeno alto en hoja: retrasa o impide la floración y aumenta la antracnosis. No aplique N antes de la inducción floral.');
    if (bajo('ca') || bajo('b') || hojaBaja('Ca') || hojaBaja('B')) out.push('Calcio o boro bajos: colapso interno y nariz blanda del fruto, que se confunden con enfermedad. Aplique el Ca y el B del plan en cuaje.');
    if (s.ph != null && s.ph > 7.5) out.push('pH alto: clorosis por falta de hierro y zinc; las ramas débiles son más atacadas por muerte descendente.');
  }
  if (id === 'tomate_arbol' || id === 'granadilla') {
    if (fina) out.push(`Suelo arcilloso: más ${id === 'granadilla' ? 'secadera (Fusarium)' : 'pudrición de raíz y cuello'}. Siembre en montículo, abra drenajes y no amontone tierra en el cuello.`);
    if (bajo('ca') || bajo('b') || hojaBaja('Ca') || hojaBaja('B')) out.push('Calcio o boro bajos: rajado y frutos deformes que se confunden con daño de plagas. Cumpla el Ca y el B del plan en floración y cuaje.');
    if (id === 'tomate_arbol' && gruesa) out.push('Suelo arenoso: más riesgo de nematodos del nudo. Use plantas injertadas y materia orgánica.');
    if (s.ph != null && s.ph < 5.5) out.push('pH bajo: raíces más expuestas a Fusarium. La cal del plan ayuda a prevenirlo.');
  }
  if (bajo('k') && !['papa', 'maiz', 'maiz_suave'].includes(id)) out.push('Potasio bajo: tejidos más blandos y más enfermedades del fruto. Corregir el K es parte del control sanitario.');
  if (bajo('mo') && id !== 'tomate' && id !== 'tomate_inv') out.push('Materia orgánica baja: menos vida del suelo que compita con los patógenos de raíz. Los biológicos (Trichoderma) funcionan mejor con materia orgánica.');
  return out;
}

export function sanidad(ctx, pais, info = {}) {
  const prog = PROGRAMAS[ctx.c.id];
  if (!prog) return null;
  const p = pais === 'Colombia' ? 'Colombia' : 'Ecuador';
  const P = PAISES[p];
  const ej = (x) => (x.ej == null ? '' : typeof x.ej === 'string' ? x.ej : x.ej[p]);
  // La mejor opción primero (sea de Agro Biolquim o del mercado); después las alternativas en su orden.
  const ordenar = (l) => [...l.filter((x) => x.mejor), ...l.filter((x) => !x.mejor)].map((x) => ({ ...x, ej: ej(x), ...(x.origen === 'futureco' ? { nombre: x.local?.[p] || x.nombre, ia: x.comp } : {}) }));
  return {
    cultivo: ctx.c.id, titulo: prog.titulo, pais: p, bandera: P.bandera, registro: P.registro, donde: P.donde,
    plagas: prog.plagas,
    etapas: prog.etapas.map((e) => ({ ...e, opciones: ordenar(e.opciones) })),
    alertas: alertas(ctx.c.id, ctx, info),
    nota: `Antes de aplicar lea la etiqueta: dosis, compatibilidad, equipo de protección y periodo de carencia. Los nombres comerciales son ejemplos; confirme el registro vigente para ${prog.titulo.toLowerCase()} en ${P.registro}.`,
  };
}
