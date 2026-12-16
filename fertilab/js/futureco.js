/* FertiLab — portafolio Futureco Bioscience (España) como referencia para corregir lo que muestra el análisis.
   Composición: «Garantías» de las fichas de futurecobioscience.com. Dosis: tabla «Dosis según el cultivo»
   de cada ficha técnica (PDF). Nombre en Colombia y Ecuador: «Otras marcas comerciales» de cada ficha;
   si la ficha no da un nombre local, se usa el nombre de España. Consultado en diciembre de 2026. */

const URL = 'https://www.futurecobioscience.com/p/';

export const CATEGORIAS = [
  ['corrector', 'Correctores de carencias'],
  ['bioestimulante', 'Bioestimulantes de crecimiento (aminoácidos y algas)'],
  ['fruto', 'Floración, cuaje, llenado y calidad del fruto'],
  ['raiz', 'Raíz y suelo'],
  ['estres', 'Estrés: sequía, calor, sol y golpes'],
  ['defensa', 'Defensas y control biológico'],
  ['otro', 'Coadyuvantes y poscosecha'],
];

const ETQ = 'según la etiqueta del registro local; la ficha española no trae tabla de dosis';

export const FUTURECO = {
  // Correctores de carencias
  'defender-ca': { cat: 'corrector', nombre: 'Defender Ca', local: { Colombia: 'Nutristim Ca', Ecuador: 'Vitalem Ca' }, comp: 'CaO 14% + L-aminoácidos libres 6% + N 1%', dosis: 'Hortalizas 3–6 L/ha (1–2 aplicaciones en crecimiento y 2–3 tras el cuaje); frutales 5–10 L/ha cada 20 días desde el cuaje', para: 'Calcio' },
  'defender-calbor': { cat: 'corrector', nombre: 'Defender Calbor', comp: 'CaO 3,5% + B 1% + aminoácidos libres 5% + N 2,5%', dosis: 'Foliar en prefloración, floración y cuaje — ' + ETQ, para: 'Calcio y boro' },
  'defender-calmag': { cat: 'corrector', nombre: 'Defender Calmag', comp: 'CaO 5% + MgO 5% + aminoácidos 2,4% + polisacáridos 20%', dosis: 'Hortalizas y papa 300–400 cc/100 L; frutales 200 cc/100 L en máxima demanda', para: 'Calcio y magnesio' },
  'defender-b': { cat: 'corrector', nombre: 'Defender B', local: { Ecuador: 'Vitalem B' }, comp: 'Boro (B) 11%', dosis: 'Foliar 200–300 g/100 L en prefloración y floración; maíz desde 8–10 hojas', para: 'Boro' },
  'defender-active-mg': { cat: 'corrector', nombre: 'Defender Active Mg', local: { Colombia: 'Nutristim Active Mg', Ecuador: 'Vitalem Active Mg' }, comp: 'Mg 20% + activadores fisiológicos (metabolitos de fermentación)', dosis: 'Foliar 100–150 g/100 L con síntomas o en máxima demanda', para: 'Magnesio' },
  'defender-mg': { cat: 'corrector', nombre: 'Defender Mg', local: { Ecuador: 'Vitalem Mg' }, comp: 'Magnesio soluble', dosis: 'Suelo 2–4 L/ha o foliar desde brotes de 20 cm y con fruto formado', para: 'Magnesio' },
  'defender-active-zn': { cat: 'corrector', nombre: 'Defender Active Zn', local: { Colombia: 'Nutristim Active Zn', Ecuador: 'Vitalem Active Zn' }, comp: 'Zn 27% + MgO 3% (metabolitos de fermentación)', dosis: 'Foliar 250–750 mL/ha en brotación, desarrollo vegetativo y prefloración', para: 'Zinc' },
  'defender-zinc': { cat: 'corrector', nombre: 'Defender Zinc', comp: 'Zinc soluble', dosis: 'Foliar 250–750 mL/ha (dosis del ensayo de la ficha)', para: 'Zinc' },
  'defender-mz': { cat: 'corrector', nombre: 'Defender Mz', comp: 'Mn 5% + Zn 3%', dosis: '2–4 L/ha (200–300 cc/100 L) en brotación y desarrollo vegetativo', para: 'Manganeso y zinc' },
  'defender-mn': { cat: 'corrector', nombre: 'Defender Mn', comp: 'Manganeso soluble', dosis: 'Foliar ' + ETQ, para: 'Manganeso' },
  'defender-ecoactive-mn': { cat: 'corrector', nombre: 'Defender Ecoactive Mn', comp: 'Mn 12,5% (100% complejado con ácido heptaglucónico) + metabolitos de Bacillus', dosis: 'Foliar ' + ETQ, para: 'Manganeso' },
  'defender-cu': { cat: 'corrector', nombre: 'Defender Cu', comp: 'Cu 4% + Cu complejado con lignosulfonato 3%', dosis: 'Hortalizas 100–120 cc/100 L; frutales 100–150 cc/100 L', para: 'Cobre' },
  'defender-ecoactive-cu': { cat: 'corrector', nombre: 'Defender Ecoactive Cu', comp: 'Cu 13% (complejado con ácido heptaglucónico) + surfactinas de Bacillus atrophaeus', dosis: 'Foliar ' + ETQ, para: 'Cobre' },
  'ecobrex-blue': { cat: 'corrector', nombre: 'Ecobrex Blue', comp: 'Cu quelatado con EDTA 14,5% + N 7% (microgránulos)', dosis: ETQ, para: 'Cobre (quelato)' },
  'defender-fe': { cat: 'corrector', nombre: 'Defender Fe', comp: 'Fe 5,2% + L-aminoácidos 16%', dosis: 'Foliar 200–400 cc/100 L (2–4 L/ha) cada 15 días en desarrollo vegetativo', para: 'Hierro (foliar)' },
  'master': { cat: 'corrector', nombre: 'Master', comp: 'Fe 6,5% 100% quelatado con EDDHA', dosis: 'Al suelo o riego: hortalizas 3–6 kg/ha; aguacate y cítricos 5–60 g/planta', para: 'Hierro en suelos de pH alto' },
  'golden-fer': { cat: 'corrector', nombre: 'Golden Fer', comp: 'Fe 6,5% quelatado EDDHA (orto-orto 4,8%), certificado orgánico', dosis: 'Al suelo ' + ETQ, para: 'Hierro (agricultura orgánica)' },
  'diamond-fer': { cat: 'corrector', nombre: 'Diamond Fer', comp: 'Fe 6% 100% quelatado con EDDHSA', dosis: 'Al suelo; frutales 40 g/árbol (dosis del ensayo de la ficha)', para: 'Hierro en suelos calcáreos' },
  'ecoquel-micromix': { cat: 'corrector', nombre: 'Ecoquel Micromix', comp: 'Fe 6% + Mn 2,5% + Zn 1,2% + Cu 0,6% + B 0,5% (quelatos HGA) + aminoácidos 2%', dosis: 'Foliar 0,1% (1 kg/1000 L); riego 0,7–1,2 kg/ha por semana; hidroponía 1,5–3 kg/1000 L', para: 'Varios micronutrientes a la vez' },
  'defender-complex': { cat: 'corrector', nombre: 'Defender Complex', comp: 'MgO 4,6% + Fe 1,5% + Mn 1,5% + B, Cu, Mo, Zn', dosis: '1–2 L/ha (100–200 mL/100 L), 3–4 aplicaciones durante el cultivo', para: 'Magnesio y micronutrientes' },
  'defender-mo': { cat: 'corrector', nombre: 'Defender Mo', comp: 'Mo 7% + B 1% + aminoácidos 10%', dosis: '0,5 L/ha (50 cc/100 L) con buena masa foliar', para: 'Molibdeno' },
  'defender-k': { cat: 'corrector', nombre: 'Defender K', local: { Ecuador: 'Vitalem K' }, comp: 'K₂O 25% + ácidos tricarboxílicos 40%', dosis: 'Foliar 3–5 L/ha, 3–4 aplicaciones desde fruto formado, cada 10–15 días', para: 'Potasio (llenado)' },
  'defender-p': { cat: 'corrector', nombre: 'Defender P', comp: 'P₂O₅ 20% + N 5% + K₂O 5% + microelementos', dosis: 'Foliar 300–400 cc/100 L', para: 'Fósforo (foliar)' },
  'defender-si': { cat: 'corrector', nombre: 'Defender Si', comp: 'SiO₂ 18% + K₂O 8%', dosis: 'Foliar o riego según la deficiencia del análisis — ' + ETQ, para: 'Silicio: paredes más fuertes contra hongos' },
  // Bioestimulantes de crecimiento
  'botamisol-45': { cat: 'bioestimulante', nombre: 'Botamisol 45', comp: 'L-aminoácidos libres 45% + N 18%', dosis: 'Hortalizas 2 kg/ha (3–4 tratamientos tras el trasplante); frutales 3 kg/ha en brotación, raleo y engorde; papa 1 kg/ha', para: 'Vigor y recuperación (aminoácidos)' },
  'botamisol-pro-80': { cat: 'bioestimulante', nombre: 'Botamisol Pro 80', comp: 'L-aminoácidos libres 80% + N 13,5%', dosis: 'Hortalizas 1 kg/ha (3–4 tratamientos); frutales 1,5 kg/ha; cereales 1 kg/ha con los fitosanitarios; plátano 0,5 kg/ha', para: 'Máxima carga de aminoácidos a dosis baja' },
  'vitalem-24': { cat: 'bioestimulante', nombre: 'Vitalem 24', comp: 'Aminoácidos libres 24% + N 4%', dosis: 'Foliar o al suelo ' + ETQ, para: 'Aminoácidos (foliar y suelo)' },
  'vitalem-forte': { cat: 'bioestimulante', nombre: 'Vitalem Forte', comp: 'L-aminoácidos libres 12% + N 2%', dosis: 'Hortalizas 5–10 L/ha (3–4 aplicaciones tras el trasplante); frutales 10 L/ha en brotación, cuaje y engorde', para: 'Crecimiento en todas las fases' },
  'algaliv': { cat: 'bioestimulante', nombre: 'Algaliv', comp: 'Extracto de Ascophyllum nodosum + P₂O₅ 7% + K₂O 10% + Fe, Mn, Zn EDTA', dosis: '150–250 cc/100 L cada 15–20 días desde la brotación', para: 'Crecimiento vegetativo y antiestrés (algas)' },
  'algaliv-duo': { cat: 'bioestimulante', nombre: 'Algaliv DUO', comp: 'Laminaria digitata 10% + Ecklonia maxima 10% + K 3% + B, Fe, Mn, Mo, Zn', dosis: 'Hortalizas de fruto 2–3 L/ha desde 4–5 hojas cada 15–20 días; de hoja 1–2 L/ha; de raíz y tubérculo 2–4 L/ha a los 30 y 60 días', para: 'Desarrollo del fruto y recuperación tras estrés', url: 'extracto-de-algas-laminariales' },
  'sincronitza': { cat: 'bioestimulante', nombre: 'Sincronitza', comp: 'N 16% + Ca 2,5% + L-aminoácidos 2,2%', dosis: '3–6 L/ha, una vez, 35 días antes de la brotación (solo frutales caducifolios con reposo invernal)', para: 'Brotación uniforme (clima templado)' },
  // Floración, cuaje y fruto
  'ecormon': { cat: 'fruto', nombre: 'Ecormon', local: { Colombia: 'Frudestim', Ecuador: 'Frudestim' }, comp: 'Mo 4% + L-aminoácidos 6% + N 3% + P₂O₅ 5% + K₂O 5%', dosis: 'Tomate y pimiento 1–1,5 L/ha (70–100 cc/100 L), 2–3 aplicaciones cada 15–20 días; frutales subtropicales 1,5–2,5 L/ha (100–200 cc/100 L), 3 aplicaciones de floración a fruto formado', para: 'Cuaje de frutos' },
  'citogrower': { cat: 'fruto', nombre: 'Citogrower', comp: 'Citoquininas 1% + L-aminoácidos 2,5% + P₂O₅ 6% + K₂O 5%', dosis: '1–2 L/ha (100–200 cc/100 L), 15 días antes de la floración; repetir en cuaje para tamaño', para: 'Más yemas, flores y frutos más grandes y parejos (citoquininas)' },
  'citoliv': { cat: 'fruto', nombre: 'Citoliv', comp: 'L-aminoácidos 2,5% + P₂O₅ 4% + K₂O 6% + ácido algínico 1% + manitol', dosis: '50–100 cc/100 L, 2 aplicaciones en crecimiento del fruto (dosis del ensayo de la ficha)', para: 'Fruto uniforme y firme' },
  'treeset': { cat: 'fruto', nombre: 'Treeset', comp: 'Zn 8,5% + B 4% + Cu 0,5% + aminoácidos 5% + N 5%', dosis: 'Foliar 100–300 g/100 L (2–3 kg/ha) en prefloración', para: 'Floración y cuaje (Zn y B)' },
  'vital-power': { cat: 'fruto', nombre: 'Vital Power', comp: 'L-aminoácidos 12% + N 6% + P₂O₅ 0,6% + B 0,6%', dosis: 'Foliar 200–300 mL/100 L en prefloración y floración, cada 20 días', para: 'Polen viable y cuaje' },
  'frutaliv': { cat: 'fruto', nombre: 'Frutaliv', comp: 'P₂O₅ 12% + K₂O 16% + B 0,5% + Mo + aminoácidos 4%', dosis: 'Hortalizas 4–6 L/ha (200 cc/100 L) cada 20 días; brócoli y coliflor 4 L/ha cada 10 días desde la 2.ª semana', para: 'Llenado del fruto' },
  'cromaliv': { cat: 'fruto', nombre: 'Cromaliv', comp: 'L-aminoácidos 4,5% + K₂O 8% + N 1,5% + Fe-EDTA', dosis: '200 mL/100 L al inicio de la maduración (antes del cambio de color); repetir cada 15–20 días', para: 'Color de la fruta' },
  'masbrix': { cat: 'fruto', nombre: 'Masbrix', comp: 'B 7% (complejado con etanolamina) + lisina 3% + N 3,5% + auxinas 4%', dosis: 'Foliar en maduración ' + ETQ, para: 'Más azúcares (°Brix)' },
  // Raíz y suelo
  'bioradicante': { cat: 'raiz', nombre: 'Bioradicante', local: { Colombia: 'ImproRoot', Ecuador: 'ImproRoot' }, comp: 'L-aminoácidos 10,5% + Fe 4,5% + Mn 1% + B, Mo, Zn', dosis: 'Hortalizas 2–3 L/ha al trasplante y cada 2 semanas (3–4 aplicaciones); fresa 2 L/ha cada 3 semanas; árboles 10–15 cc/árbol', para: 'Raíz nueva' },
  'radisan-pro': { cat: 'raiz', nombre: 'RadiSan Pro', comp: 'Ácido glutámico 13,5% + glicina 4,5% + metionina 1,2% + triptófano (precursor de auxinas)', dosis: 'Riego ' + ETQ, para: 'Enraizante' },
  'fosmobac': { cat: 'raiz', nombre: 'Fosmobac', comp: 'Pseudomonas lutea B2549 + Azospirillum irakense B2655 (solubilizadores de fósforo)', dosis: 'Al suelo o por riego en la siembra — ' + ETQ, para: 'Fósforo retenido en el suelo', url: 'fosmobac-solubilizador-de-fosforo' },
  'humipower': { cat: 'raiz', nombre: 'Humipower', comp: 'Extracto húmico 65% (húmicos 60%, fúlvicos 5%) de leonardita + K 9,5%', dosis: 'Al suelo ' + ETQ, para: 'Materia orgánica muy baja' },
  'vigoral-mol-12-12': { cat: 'raiz', nombre: 'Vigoral Mol 12-12', comp: 'Ácidos húmicos 12% + fúlvicos 12% + K₂O 6% + N 3%', dosis: 'Al suelo: hortalizas 10–15 L/ha (6 aplicaciones); frutales 20–25 L/ha (4 aplicaciones)', para: 'Materia orgánica' },
  'vigoral-mol': { cat: 'raiz', nombre: 'Vigoral Mol', comp: 'Materia orgánica 35% + N orgánico 2% + K₂O 5%', dosis: 'Al suelo: hortalizas 10–15 L/ha (6 aplicaciones); frutales 20–25 L/ha (4 aplicaciones)', para: 'Suelos degradados' },
  'naturmic': { cat: 'raiz', nombre: 'Naturmic', comp: 'Ácidos húmicos 12% + fúlvicos 3% + K₂O 4%', dosis: 'Al suelo ' + ETQ, para: 'Acondicionador de suelo' },
  'bioterra': { cat: 'raiz', nombre: 'Bioterra', comp: 'MgO 1% + Fe 1% + Mn 0,6% + Zn 0,5% + B, Mo', dosis: 'Al suelo ' + ETQ, para: 'Acondicionador de suelo con micronutrientes' },
  'ecosalt': { cat: 'raiz', nombre: 'Ecosalt', comp: 'CaO 10% + lignosulfonatos 20%', dosis: 'Al suelo o riego: 10 L/ha a los 15 días del trasplante y luego 20 L/ha cada 5–20 días (no mezclar con fósforo)', para: 'Salinidad y sodio' },
  // Estrés
  'fitomaat-sl': { cat: 'estres', nombre: 'Fitomaat SL', comp: 'Glicina-betaína 40% + prolina 6% + N 5% + Zn 0,5%', dosis: 'Hortalizas 3–4 L/ha en floración y formación de frutos (cada 15 días); papa 3–4 L/ha al inicio de la tuberización; cítricos 2–3 L/ha; frutales 4–6 L/ha', para: 'Sequía y calor' },
  'fitomaat-wg': { cat: 'estres', nombre: 'Fitomaat WG', comp: 'Glicina-betaína 80% + prolina 10% + antioxidantes', dosis: 'Hortalizas 2 kg/ha en floración y formación de frutos; cítricos 1 kg/ha', para: 'Sequía y calor (polvo concentrado)', url: 'fitomaat-wg-glicina-betaina' },
  'hydromaat': { cat: 'estres', nombre: 'Hydromaat', comp: 'Ensifer meliloti B2352 (mín. 1×10¹¹ UFC/mL)', dosis: '3 L/ha antes del periodo seco; con estrés, al inicio y repetir a los 7–10 días', para: 'Estrés hídrico (biológico)', url: 'estres-hidrico-en-las-plantas' },
  'cropstim': { cat: 'estres', nombre: 'Cropstim', comp: 'L-aminoácidos 6% (prolina) + AATC 2,5% + ATC 2,5%', dosis: 'Foliar tras el estrés ' + ETQ, para: 'Recuperación tras helada, granizo o fitotoxicidad' },
  'ultra-v': { cat: 'estres', nombre: 'Ultra V', local: { Colombia: 'Solar Protect', Ecuador: 'Solar Protect' }, comp: 'L-aminoácidos 6% + ácidos grasos insaturados + Zn 0,5% + B', dosis: '300–400 mL/100 L (3–4 L/ha), preventivo cada 12–20 días con sol fuerte', para: 'Golpe de sol y radiación', url: 'ultra-v-protector-solar-para-plantas' },
  // Defensas y biológicos
  'fosfimax-40-20': { cat: 'defensa', nombre: 'Fosfimax 40-20', comp: 'Fosfito: P₂O₅ 40% + K₂O 20%', dosis: 'Foliar 500 mL/200 L (3–4 L/ha), 2–3 veces en brotación y en poscosecha', para: 'Defensas (fosfito)' },
  'fosfimax-30-20': { cat: 'defensa', nombre: 'Fosfimax 30-20', comp: 'Fosfito: P₂O₅ 30% + K₂O 20%', dosis: 'Foliar 3–4 L/ha desde brotes de 10–15 cm, cada 15–20 días', para: 'Defensas (fosfito)' },
  'fosfimax-cu': { cat: 'defensa', nombre: 'Fosfimax Cu', local: { Colombia: 'Alfositol PK + Cu' }, comp: 'Fosfito: P₂O₅ 23% + K₂O 20% + Cu-EDTA 2,6%', dosis: 'Foliar 300–400 mL/200 L (0,4–1,6 L/ha según la etapa)', para: 'Defensas con cobre' },
  'fosfimax-ca': { cat: 'defensa', nombre: 'Fosfimax Ca', comp: 'Fosfito: P₂O₅ 11% + Ca 5,5%', dosis: 'Foliar 200–300 cc/100 L en máxima demanda de calcio o riesgo de hongos', para: 'Defensas con calcio' },
  'fosfimax-mg': { cat: 'defensa', nombre: 'Fosfimax Mg', comp: 'Fosfito: P₂O₅ 40% + Mg 10%', dosis: 'Foliar 200–300 cc/100 L, aplicaciones periódicas', para: 'Defensas con magnesio' },
  'fosfimax-zn': { cat: 'defensa', nombre: 'Fosfimax Zn', comp: 'Fosfito: P₂O₅ 20% + Zn 5%', dosis: 'Foliar 100–150 cc/100 L, aplicaciones periódicas', para: 'Defensas con zinc' },
  'topcure': { cat: 'defensa', nombre: 'TopCure', comp: 'Extracto de cítricos 40% + L-aminoácidos 6% (orgánico)', dosis: '1,5–2 L/ha (dosis de los ensayos de la ficha)', para: 'Activa defensas (resistencia sistémica)' },
  'bestcure': { cat: 'defensa', nombre: 'BestCure', comp: 'Extracto estabilizado de Citrus × aurantium 40%', dosis: '1–1,5 L/ha', para: 'Hongos y bacterias (biológico)' },
  'nofly': { cat: 'defensa', nombre: 'NoFly', comp: 'Cordyceps (Isaria) fumosorosea FE 9901, 2×10⁹ esporas/g', dosis: 'Foliar 200–250 g/100 L, 3–4 aplicaciones, con humedad alta y sin sol fuerte', para: 'Mosca blanca, trips, áfidos y ácaros (biológico)' },
  // Coadyuvantes y poscosecha
  'phenomaat': { cat: 'otro', nombre: 'Phenomaat', comp: 'Ácidos policarboxílicos 37,5% + tensoactivo 2% + N 2%', dosis: 'En el tanque ' + ETQ, para: 'Coadyuvante: corrige agua dura y pH, mejora la cobertura' },
  'biolasting': { cat: 'otro', nombre: 'Biolasting', comp: 'Extractos de Citrus aurantium y C. reticulata 50% + N 1%', dosis: 'Poscosecha ' + ETQ, para: 'Conservación poscosecha' },
};

const prod = (id, pais) => {
  const p = FUTURECO[id];
  const local = p.local?.[pais];
  return { id, ...p, nombrePais: local || p.nombre, enPais: Boolean(local), url: URL + (p.url || id) + '/' };
};

/* Reglas: cada una mira el análisis y propone el corrector o bioestimulante de Futureco que corresponde. */
export function futureco(R, ctx, pais) {
  const p = pais === 'Colombia' ? 'Colombia' : 'Ecuador';
  const out = new Map();
  const pon = (id, motivo, prioridad) => {
    const x = out.get(id);
    if (x) { x.motivos.push(motivo); x.prioridad = Math.max(x.prioridad, prioridad); } else out.set(id, { ...prod(id, p), motivos: [motivo], prioridad });
  };
  const { s, f, c } = ctx;
  const fila = (k) => R.suelo.filas.find((x) => x.clave === k);
  const bajo = (k) => { const x = fila(k); return x && x.nivel != null && x.nivel <= 1; };
  const hb = (n) => f[n] != null && c.foliar[n] && f[n] < c.foliar[n][0];
  const falta = (k, n) => bajo(k) || hb(n);
  const absorcion = R.integrado.some((x) => x.dx.startsWith('Problema de absorción'));
  const fruto = c.perenne || ['tomate', 'tomate_inv', 'pimiento', 'fresa', 'maracuya', 'granadilla', 'pina', 'papa'].includes(c.id);
  const ph = s.ph;

  // Calcio, magnesio y boro
  const ca = falta('ca', 'Ca'); const mg = falta('mg', 'Mg'); const b = falta('b', 'B');
  if (ca && b) pon('defender-calbor', 'Calcio y boro bajos a la vez: un solo producto para los dos', 5);
  else if (ca && mg) pon('defender-calmag', 'Calcio y magnesio bajos a la vez', 5);
  else if (ca) pon('defender-ca', fruto ? 'Calcio bajo: previene pudrición apical, rajado y frutos blandos' : 'Calcio bajo', 5);
  if (b && !ca) pon('defender-b', 'Boro bajo: cuaje y calidad del fruto', 4);
  if (mg && !(ca && !b)) pon('defender-active-mg', 'Magnesio bajo', 4);
  // Micronutrientes
  const zn = falta('zn', 'Zn'); const mn = falta('mn', 'Mn');
  if (zn && mn) pon('defender-mz', 'Manganeso y zinc bajos a la vez', 4);
  else if (zn) pon('defender-active-zn', 'Zinc bajo', 4);
  else if (mn) pon('defender-ecoactive-mn', 'Manganeso bajo', 3);
  if (falta('cu', 'Cu')) pon('defender-ecoactive-cu', 'Cobre bajo', 3);
  if (falta('fe', 'Fe') || (ph != null && ph > 7.5)) pon(ph != null && ph > 7.3 ? 'master' : 'defender-fe', ph != null && ph > 7.3 ? 'pH alto: el hierro solo se absorbe quelatado con EDDHA aplicado al suelo' : 'Hierro bajo: corrección foliar', 4);
  if (ph != null && ph < 5.5 && ['frejol', 'soya', 'arveja', 'brocoli', 'tomate', 'tomate_inv'].includes(c.id)) pon('defender-mo', 'Suelo ácido: el molibdeno no está disponible (clave en leguminosas, brócoli y tomate)', 3);
  // Potasio y fósforo
  if (hb('K') || (bajo('k') && fruto)) pon('defender-k', 'Potasio bajo: llenado y calidad del fruto (complementa el K al suelo)', 3);
  if (bajo('p') || ctx.d.tipoSuelo === 'andisol' || (ph != null && ph < 5.3)) pon('fosmobac', 'Fósforo bajo o retenido por el suelo: bacterias que liberan el P fijado', 4);
  if (hb('P')) pon('defender-p', 'Fósforo bajo en hoja', 3);
  // Suelo: materia orgánica, sales, raíz
  const mo = fila('mo');
  if (mo && mo.nivel != null && mo.nivel === 0) pon('humipower', 'Materia orgánica muy baja: húmicos concentrados de leonardita', 4);
  else if (mo && mo.nivel != null && mo.nivel <= 1) pon('vigoral-mol-12-12', 'Materia orgánica baja: húmicos y fúlvicos que retienen nutrientes', 3);
  const salino = (s.ce != null && ((c.ce && s.ce > c.ce[0]) || s.ce > 2)) || (R.suelo.psi != null && R.suelo.psi > 7);
  if (salino) pon('ecosalt', 'Salinidad o sodio: calcio con lignosulfonatos que desplaza el sodio', 5);
  if (absorcion || (R.suelo.satAl != null && R.suelo.satAl > c.alMax)) pon('bioradicante', absorcion ? 'Problema de absorción: reactivar raíz nueva' : 'Aluminio tóxico: raíz nueva mientras actúa la cal', 4);
  // Fenología del cultivo
  if (fruto && (zn || b)) pon('treeset', 'Zn y B en prefloración para mejor cuaje', 3);
  if (fruto && !out.has('defender-k')) pon('frutaliv', 'Llenado del fruto (P, K, B y Mo)', 2);
  if (['tomate', 'tomate_inv', 'pimiento', 'frejol', 'arveja', 'brocoli'].includes(c.id) && ph != null && ph < 5.8) pon('ecormon', 'Cuaje con molibdeno en suelo ácido', 2);
  // Defensas (relacionadas con el programa sanitario)
  if (['aguacate', 'mango', 'tomate_arbol', 'granadilla', 'papa'].includes(c.id)) pon(c.id === 'papa' ? 'fosfimax-cu' : 'fosfimax-40-20', c.id === 'aguacate' ? 'Fosfito para la pudrición de raíz (Phytophthora): base del manejo' : c.id === 'papa' ? 'Fosfito con cobre: refuerzo contra lancha junto con los fungicidas' : 'Fosfito: defensas contra hongos de raíz y fruto', 2);
  if (c.id === 'tomate_inv' || c.id === 'tomate') pon('nofly', 'Biológico contra mosca blanca y trips para rotar con los químicos', 2);

  return { pais: p, lista: [...out.values()].sort((a, b2) => b2.prioridad - a.prioridad).slice(0, 8) };
}

/* ---------- Programa Futureco por etapa del cultivo ----------
   Cada cultivo recibe sus productos en la etapa en que la planta los aprovecha (dosis de las fichas).
   Encima se marca lo que el análisis pide corregir y se agregan los correctores que falten. */

const it = (id, dosis, porque) => ({ id, dosis, porque });
const TIPO = {
  papa: 'papa', maiz: 'cereal', maiz_suave: 'cereal', arroz: 'cereal', frejol: 'leguminosa', soya: 'leguminosa', arveja: 'leguminosa',
  tomate: 'hortFruto', tomate_inv: 'hortFruto', pimiento: 'hortFruto', brocoli: 'hortHoja', lechuga: 'hortHoja', cebolla: 'hortHoja',
  fresa: 'berries', mora: 'berries', aguacate: 'frutal', mango: 'frutal', citricos: 'frutal', tomate_arbol: 'frutal', granadilla: 'frutal', maracuya: 'frutal',
  banano: 'musacea', platano: 'musacea', cacao: 'industrial', cafe: 'industrial', palma: 'industrial', pina: 'pina', cana: 'cana', rosa: 'flor', pasto: 'pasto',
};

function etapasBase(c) {
  const id = c.id;
  const inv = id === 'tomate_inv';
  switch (TIPO[id] || 'general') {
    case 'papa': return [
      { clave: 'siembra', fase: 'Siembra', cuando: 'Día 0, al fondo del surco junto a la desinfección de la semilla', items: [it('bioradicante', '2–3 L/ha en drench al surco', 'Raíz y estolones desde el inicio')] },
      { clave: 'veg', fase: 'Retape', cuando: 'Día 30', items: [it('botamisol-45', '1 kg/ha foliar (3–4 tratamientos en el ciclo)', 'Vigor tras la emergencia'), it('algaliv-duo', '2–4 L/ha (1.ª de 2 aplicaciones: 30 y 60 días)', 'Algas para cultivos de tubérculo')] },
      { clave: 'flor', fase: 'Alzada de tierra · inicio de tuberización', cuando: 'Día 60', items: [it('fitomaat-sl', '3–4 L/ha al principio de la formación de tubérculos', 'Más tubérculos cuajados aunque falte agua'), it('algaliv-duo', '2–4 L/ha (2.ª aplicación)', 'Formación de tubérculos'), it('defender-calmag', '300–400 cc/100 L', 'Calcio y magnesio para piel firme y menos corazón hueco'), it('botamisol-45', '1 kg/ha', 'Segunda dosis de aminoácidos')] },
      { clave: 'fruto', fase: 'Llenado del tubérculo', cuando: 'Días 75–110', items: [it('defender-k', '3–5 L/ha, 2–3 aplicaciones cada 10–15 días', 'Potasio para tamaño, materia seca y calidad de fritura'), it('botamisol-45', '1 kg/ha', 'Última dosis de aminoácidos')] },
      { clave: 'madur', fase: 'Aporque y maduración', cuando: 'Día 120 hasta la cosecha', items: [] },
    ];
    case 'cereal': return [
      { clave: 'siembra', fase: 'Siembra', cuando: 'Día 0', items: [] },
      { clave: 'veg', fase: id === 'arroz' ? 'Macollamiento' : 'V4–V6 (4 a 6 hojas)', cuando: 'Días 20–30', items: [it('botamisol-pro-80', '1 kg/ha junto con el herbicida o el insecticida', 'Aminoácidos que evitan el bajón por fitotoxicidad'), it('defender-active-zn', '250–750 mL/ha', id === 'arroz' ? 'El arroz es muy sensible a la falta de zinc' : 'El maíz es el cereal más sensible a la falta de zinc (define el número de hileras)')] },
      { clave: 'flor', fase: id === 'arroz' ? 'Primordio floral' : 'V8–V10 (8 a 10 hojas)', cuando: 'Días 35–50', items: [it('defender-b', '200–300 g/100 L desde las 8–10 hojas', 'Boro para mazorca bien granada')] },
      { clave: 'fruto', fase: id === 'arroz' ? 'Floración' : 'Floración (VT–R1)', cuando: id === 'arroz' ? 'Días 65–80' : 'Días 55–70', items: [it('vital-power', '200–300 mL/100 L en prefloración', 'Polen viable: menos granos vacíos')] },
      { clave: 'madur', fase: 'Llenado de grano', cuando: 'Después de la floración', items: [] },
    ];
    case 'leguminosa': return [
      { clave: 'siembra', fase: 'Siembra', cuando: 'Día 0 (con inoculante de Rhizobium)', items: [] },
      { clave: 'veg', fase: 'Desarrollo vegetativo', cuando: 'Días 15–30', items: [it('botamisol-pro-80', '1 kg/ha', 'Vigor sin exceso de nitrógeno')] },
      { clave: 'flor', fase: 'Prefloración y floración', cuando: 'Días 30–50', items: [it('vital-power', '200–300 mL/100 L', 'Menos caída de flores'), it('defender-b', '200–300 g/100 L', 'Boro para cuaje de vainas')] },
      { clave: 'fruto', fase: 'Llenado de vainas', cuando: 'Días 50–80', items: [] },
    ];
    case 'hortFruto': return [
      { clave: 'siembra', fase: 'Trasplante', cuando: inv ? 'Días 0–30 (cada 2 semanas)' : 'Días 0–30 (cada 2 semanas)', items: [it('bioradicante', '2–3 L/ha al trasplante y cada 2 semanas (3–4 aplicaciones)', 'Raíz nueva y prendimiento parejo'), it(inv ? 'botamisol-pro-80' : 'botamisol-45', inv ? '1 kg/ha, 3–4 tratamientos después del trasplante' : '2 kg/ha, 3–4 tratamientos después del trasplante', 'Vigor y recuperación del estrés del trasplante')] },
      { clave: 'veg', fase: 'Crecimiento vegetativo', cuando: 'Días 15–40', items: [it('algaliv-duo', '2–3 L/ha desde 4–5 hojas, cada 15–20 días', 'Algas que preparan la floración'), it('defender-ca', '3–6 L/ha, 1–2 aplicaciones en crecimiento', 'Calcio temprano: previene la pudrición apical')] },
      { clave: 'flor', fase: inv ? 'Prefloración y floración (repetir en cada racimo)' : 'Prefloración y floración', cuando: inv ? 'Desde el día 35, cada 15–20 días' : 'Días 35–60', items: [it('citogrower', '1–2 L/ha (100–200 cc/100 L) 15 días antes de la floración', 'Citoquininas: más flores por racimo y frutos parejos'), it('ecormon', '1–1,5 L/ha (70–100 cc/100 L), 2–3 aplicaciones cada 15–20 días', 'Cuaje de frutos (molibdeno + aminoácidos)'), it('vital-power', '200–300 mL/100 L', 'Polen viable con calor o frío'), it('defender-b', '200–300 g/100 L en prefloración y floración', 'Boro para el tubo polínico')] },
      { clave: 'fruto', fase: 'Cuaje y llenado del fruto', cuando: inv ? 'Desde el primer cuaje, todo el ciclo' : 'Días 60–110', items: [it('defender-ca', '3–6 L/ha, 2–3 aplicaciones después del cuaje', 'Fruto firme, sin pudrición apical'), it('frutaliv', '4–6 L/ha (200 cc/100 L) cada 20 días', 'Engorde del fruto (P, K, B, Mo)')] },
      { clave: 'madur', fase: 'Maduración y color', cuando: inv ? 'Cada racimo al pintar' : 'Días 90–150', items: [it('cromaliv', '200 mL/100 L al inicio de la maduración; repetir cada 15–20 días', 'Color rojo parejo'), it('defender-k', '3–5 L/ha cada 10–15 días', 'Potasio: sabor, °Brix y vida de anaquel')] },
    ];
    case 'hortHoja': {
      const bro = id === 'brocoli'; const ceb = id === 'cebolla';
      return [
        { clave: 'siembra', fase: 'Trasplante', cuando: 'Días 0–7', items: [it('bioradicante', '2 L/ha al trasplante y cada 3 semanas (3 aplicaciones)', 'Prendimiento'), ...(ceb ? [] : [it('ecormon', '2 L/ha (100–200 cc/100 L) una vez, 5–7 días después del trasplante', 'Arranque del cultivo (dosis de la ficha para lechuga y coliflor)')])] },
        { clave: 'veg', fase: 'Crecimiento de hojas', cuando: 'Días 15–40', items: [it('botamisol-45', '2 kg/ha, 3–4 tratamientos', 'Crecimiento rápido de hojas'), it('algaliv-duo', ceb ? '2–4 L/ha a los 30 y 60 días' : '1–2 L/ha desde los 15 días del trasplante', 'Algas'), ...(bro ? [it('defender-mo', '0,5 L/ha (50 cc/100 L)', 'Molibdeno: evita la «cola de látigo» del brócoli')] : [])] },
        { clave: 'fruto', fase: ceb ? 'Formación del bulbo' : bro ? 'Formación de la pella' : 'Formación de la cabeza', cuando: 'Días 40 a cosecha', items: ceb ? [it('defender-k', '3–5 L/ha cada 10–15 días', 'Potasio: bulbo firme y que se guarda')] : [it('frutaliv', '4 L/ha (200–300 cc/100 L), mínimo 3 aplicaciones cada 10 días', 'Llenado de la pella o la cabeza'), it('defender-ca', '3–5 L/ha, 2–3 aplicaciones', bro ? 'Calcio: evita el tallo hueco y la pella blanda' : 'Calcio: evita la quemadura de borde (tipburn)'), ...(bro ? [it('defender-b', '200–300 g/100 L', 'Boro: evita el tallo hueco')] : [])] },
      ];
    }
    case 'berries': return [
      { clave: 'siembra', fase: id === 'fresa' ? 'Trasplante y brotación' : 'Poda y brotación', cuando: 'Inicio de ciclo', items: [it('bioradicante', '2 L/ha cada 3 semanas (4–5 aplicaciones)', 'Raíz nueva'), it('algaliv', '150–250 cc/100 L desde la brotación, cada 15–20 días', 'Brotación vigorosa')] },
      { clave: 'veg', fase: 'Crecimiento', cuando: 'Antes de la floración', items: [it('botamisol-pro-80', '0,5 kg/ha, 3 tratamientos en el ciclo', 'Aminoácidos a dosis baja')] },
      { clave: 'flor', fase: 'Prefloración y floración', cuando: 'Cada flujo de floración', items: [it('ecormon', '1–1,5 L/ha (70–100 cc/100 L), 3–4 aplicaciones cada 15 días desde la prefloración', 'Cuaje de frutos'), it('vital-power', '200–300 mL/100 L', 'Polen viable'), it('defender-b', '200–300 g/100 L', 'Boro: menos frutos deformes')] },
      { clave: 'fruto', fase: 'Cuaje y llenado', cuando: 'Después de cada cuaje', items: [it('defender-ca', '3–6 L/ha, 2–3 aplicaciones después del cuaje', 'Fruto firme y que aguanta el transporte'), it('frutaliv', '4–6 L/ha cada 20 días', 'Tamaño de fruto')] },
      { clave: 'madur', fase: 'Color', cuando: 'Al empezar a pintar', items: [it('cromaliv', '200 mL/100 L; repetir cada 15–20 días', 'Color uniforme')] },
    ];
    case 'frutal': {
      const sub = ['aguacate', 'mango', 'citricos'].includes(id);
      return [
        { clave: 'siembra', fase: 'Poscosecha, poda y raíz', cuando: 'Al terminar la cosecha o el pico de producción', items: [it('bioradicante', '10–15 cc/árbol por riego o drench', 'Renovar raíz absorbente'), it('botamisol-45', '3 kg/ha', 'Recuperar reservas tras la cosecha')] },
        { clave: 'veg', fase: 'Brotación', cuando: 'Cada flujo vegetativo', items: [it('algaliv', '150–250 cc/100 L cada 15–20 días', 'Brote vigoroso'), ...(sub ? [it('defender-active-zn', '250–750 mL/ha en brotación', id === 'aguacate' ? 'Zinc preventivo: el aguacate lo pide en cada brote (hoja pequeña si falta)' : 'Zinc preventivo para hojas y brotes normales')] : [])] },
        { clave: 'flor', fase: 'Prefloración', cuando: '15–30 días antes de la flor', items: [it('citogrower', '1–2 L/ha (100–200 cc/100 L) 15 días antes de la floración', 'Citoquininas: más yemas florales y cuaje parejo'), it('treeset', '100–300 g/100 L (2–3 kg/ha)', 'Zinc y boro para la flor')] },
        { clave: 'cuaje', fase: 'Floración y cuaje', cuando: 'De flor abierta a fruto formado', items: [it('ecormon', sub ? '1,5–2,5 L/ha (100–200 cc/100 L), 3 aplicaciones de la floración a la formación del fruto' : '1,5–2,5 L/ha (100–200 cc/100 L), 3 aplicaciones en floración y cuaje', 'Retener el fruto cuajado'), it('vital-power', '200–300 mL/100 L', 'Polen viable')] },
        { clave: 'fruto', fase: 'Crecimiento del fruto', cuando: 'Desde fruto cuajado', items: [it('defender-ca', '5–10 L/ha, cada 20 días después del cuaje', 'Calcio: fruta firme, sin rajado y con más vida poscosecha'), it('frutaliv', '4–6 L/ha cada 20 días', 'Engorde del fruto')] },
        { clave: 'madur', fase: 'Maduración', cuando: '30–45 días antes de la cosecha', items: [it('defender-k', '3–5 L/ha, 3–4 aplicaciones cada 10–15 días', 'Potasio: tamaño, sabor y materia seca'), ...(['mango', 'tomate_arbol'].includes(id) ? [it('cromaliv', '200 mL/100 L antes del cambio de color', 'Color de la fruta')] : []), ...(['mango', 'granadilla', 'maracuya', 'citricos'].includes(id) ? [it('masbrix', 'Foliar en maduración (según etiqueta)', 'Más azúcares (°Brix)')] : [])] },
      ];
    }
    case 'musacea': return [
      { clave: 'siembra', fase: 'Siembra o resiembra', cuando: 'Al sembrar el hijo', items: [it('bioradicante', '10–15 cc/planta en drench', 'Raíz del hijo')] },
      { clave: 'veg', fase: 'Crecimiento del hijo', cuando: 'Cada 30–45 días', items: [it('botamisol-pro-80', '0,5 kg/ha (2 veces al año)', 'Aminoácidos'), it('defender-active-zn', '250–750 mL/ha', 'Zinc preventivo: hojas anchas y racimo grande')] },
      { clave: 'fruto', fase: 'Prefloración y llenado del racimo', cuando: 'De hoja bandera a cosecha', items: [it('defender-ca', '4–6 L/ha, 3 aplicaciones en el ciclo', 'Calcio: dedos firmes y menos maduración prematura'), it('defender-k', '3–5 L/ha', 'Potasio: llenado de dedos')] },
    ];
    case 'industrial': return [
      { clave: 'siembra', fase: id === 'palma' ? 'Plateo y raíz' : 'Poscosecha y poda', cuando: 'Al cerrar la cosecha', items: [it('botamisol-45', '3 kg/ha', 'Recuperar reservas')] },
      { clave: 'veg', fase: 'Brotación', cuando: 'Inicio de lluvias', items: [it('defender-active-zn', '250–750 mL/ha', id === 'cafe' ? 'Zinc preventivo: el café lo necesita para entrenudos y hojas normales' : 'Zinc preventivo'), it('algaliv', '150–250 cc/100 L', 'Brote vigoroso')] },
      { clave: 'flor', fase: 'Prefloración', cuando: '15–30 días antes de la floración', items: [it('treeset', '100–300 g/100 L (2–3 kg/ha)', 'Zinc y boro para la flor')] },
      { clave: 'cuaje', fase: 'Floración y cuaje', cuando: 'Floración principal', items: [it('vital-power', '200–300 mL/100 L', 'Polen viable'), it('ecormon', '1,5–2,5 L/ha, 3 aplicaciones de la floración a fruto formado', 'Retener frutos (dosis para cultivos subtropicales)')] },
      { clave: 'fruto', fase: 'Llenado', cuando: 'Desarrollo del fruto o grano', items: [it('defender-k', '3–5 L/ha', 'Potasio: llenado y peso')] },
    ];
    case 'pina': return [
      { clave: 'siembra', fase: 'Siembra', cuando: 'Día 0', items: [it('bioradicante', '2–3 L/ha en drench', 'Raíz del hijuelo')] },
      { clave: 'veg', fase: 'Crecimiento vegetativo', cuando: 'Meses 2–8', items: [it('botamisol-45', '2 kg/ha cada 60 días', 'Vigor'), it('defender-active-zn', '250–750 mL/ha', 'Zinc preventivo')] },
      { clave: 'fruto', fase: 'Después de la inducción floral', cuando: 'Llenado del fruto', items: [it('defender-ca', '4–6 L/ha, 3 aplicaciones', 'Fruta firme'), it('defender-k', '3–5 L/ha', 'Peso y acidez equilibrada')] },
      { clave: 'madur', fase: 'Maduración', cuando: '30 días antes de la cosecha', items: [it('masbrix', 'Foliar en maduración (según etiqueta)', 'Más azúcares (°Brix)')] },
    ];
    case 'cana': return [
      { clave: 'siembra', fase: 'Siembra o rebrote', cuando: 'Mes 0–1', items: [] },
      { clave: 'veg', fase: 'Macollamiento', cuando: 'Meses 2–4', items: [it('botamisol-45', '2 kg/ha', 'Más tallos por cepa'), it('defender-active-zn', '250–750 mL/ha', 'Zinc preventivo')] },
      { clave: 'madur', fase: 'Maduración', cuando: '2 meses antes del corte', items: [it('masbrix', 'Foliar en maduración (según etiqueta)', 'Más concentración de sacarosa')] },
    ];
    case 'flor': return [
      { clave: 'siembra', fase: 'Pinch o corte', cuando: 'Después de cada corte', items: [it('bioradicante', '2–3 L/ha por riego', 'Raíz activa')] },
      { clave: 'veg', fase: 'Brotación de basales y tallos', cuando: 'Semanas 1–4', items: [it('citogrower', '1–2 L/ha (100–200 cc/100 L)', 'Citoquininas: más brotes basales y yemas'), it('botamisol-pro-80', '1 kg/ha, 3–4 tratamientos', 'Tallo largo y grueso')] },
      { clave: 'fruto', fase: 'Botón (arroz) a punto de corte', cuando: 'Semanas 5–10', items: [it('defender-ca', '3–6 L/ha', 'Tallo firme y botón que dura en florero')] },
    ];
    case 'pasto': return [
      { clave: 'veg', fase: 'Rebrote después de cada corte o pastoreo', cuando: '7–10 días después de sacar los animales', items: [it('botamisol-pro-80', '1 kg/ha, 10 días después de cada corte', 'Rebrote rápido')] },
    ];
    default: return [
      { clave: 'siembra', fase: 'Siembra o trasplante', cuando: 'Día 0', items: [it('bioradicante', '2–3 L/ha al trasplante y cada 2 semanas', 'Raíz nueva')] },
      { clave: 'veg', fase: 'Crecimiento', cuando: 'Primer tercio del ciclo', items: [it('vitalem-forte', '5–10 L/ha, 3–4 aplicaciones', 'Aminoácidos')] },
      { clave: 'flor', fase: 'Floración', cuando: 'Mitad del ciclo', items: [it('vital-power', '200–300 mL/100 L', 'Polen y cuaje')] },
      { clave: 'fruto', fase: 'Llenado', cuando: 'Último tercio', items: [it('frutaliv', '4–6 L/ha cada 20 días', 'Llenado')] },
    ];
  }
}

// Qué carencia corrige cada producto del programa (para marcarlo «corrige» en vez de «preventivo»).
const CORRIGE = {
  'defender-ca': ['ca'], 'defender-calbor': ['ca', 'b'], 'defender-calmag': ['ca', 'mg'], 'defender-b': ['b'], 'treeset': ['zn', 'b'],
  'defender-active-mg': ['mg'], 'defender-active-zn': ['zn'], 'defender-mz': ['zn', 'mn'], 'defender-ecoactive-mn': ['mn'], 'defender-ecoactive-cu': ['cu'],
  'defender-fe': ['fe'], 'master': ['fe'], 'defender-mo': ['mo'], 'ecormon': ['mo'], 'defender-k': ['k'], 'frutaliv': ['k'], 'fosmobac': ['p'], 'defender-p': ['p'],
  'humipower': ['mo_org'], 'vigoral-mol-12-12': ['mo_org'], 'ecosalt': ['sal'], 'bioradicante': ['raiz'],
};
const NOMBRE_DEF = { ca: 'calcio bajo', b: 'boro bajo', zn: 'zinc bajo', mg: 'magnesio bajo', mn: 'manganeso bajo', cu: 'cobre bajo', fe: 'hierro bajo o pH alto', mo: 'suelo ácido (molibdeno no disponible)', k: 'potasio bajo', p: 'fósforo bajo o retenido', mo_org: 'materia orgánica baja', sal: 'salinidad o sodio', raiz: 'problema de absorción o aluminio' };

export function programaFutureco(R, ctx, pais) {
  const p = pais === 'Colombia' ? 'Colombia' : 'Ecuador';
  const { s, f, c } = ctx;
  const fila = (k) => R.suelo.filas.find((x) => x.clave === k);
  const bajo = (k) => { const x = fila(k); return x && x.nivel != null && x.nivel <= 1; };
  const hb = (n) => f[n] != null && c.foliar[n] && f[n] < c.foliar[n][0];
  const ph = s.ph;
  const mo = fila('mo');
  const def = new Set();
  for (const [k, n] of [['ca', 'Ca'], ['mg', 'Mg'], ['b', 'B'], ['zn', 'Zn'], ['mn', 'Mn'], ['cu', 'Cu'], ['fe', 'Fe'], ['k', 'K'], ['p', 'P']]) if (bajo(k) || hb(n)) def.add(k);
  if (ph != null && ph > 7.5) def.add('fe');
  if (ph != null && ph < 5.5 && ['frejol', 'soya', 'arveja', 'brocoli', 'tomate', 'tomate_inv', 'pimiento', 'cafe'].includes(c.id)) def.add('mo');
  if (ctx.d.tipoSuelo === 'andisol' || (ph != null && ph < 5.3)) def.add('p');
  if (mo && mo.nivel != null && mo.nivel <= 1) def.add('mo_org');
  if ((s.ce != null && ((c.ce && s.ce > c.ce[0]) || s.ce > 2)) || (R.suelo.psi != null && R.suelo.psi > 7)) def.add('sal');
  if (R.integrado.some((x) => x.dx.startsWith('Problema de absorción')) || (R.suelo.satAl != null && R.suelo.satAl > c.alMax)) def.add('raiz');

  const etapas = etapasBase(c).map((e) => ({ ...e, items: e.items.map((x) => ({ ...x })) }));
  const buscar = (...claves) => { for (const k of claves) { const e = etapas.find((x) => x.clave === k); if (e) return e; } return etapas[etapas.length - 1]; };
  const tiene = (id) => etapas.some((e) => e.items.some((x) => x.id === id));
  const agrega = (claves, x) => { if (!tiene(x.id)) buscar(...claves).items.unshift({ ...x, nuevo: true }); };
  const fruto = ['hortFruto', 'berries', 'frutal', 'musacea', 'industrial', 'pina', 'papa'].includes(TIPO[c.id]);
  const dz = (id) => (c.perenne ? (id === 'master' ? 'Aguacate y cítricos 5–60 g/planta al suelo' : null) : null);

  // Correctores que el análisis pide y el programa base no trae
  if (def.has('mo_org')) agrega(['siembra'], it(mo.nivel === 0 ? 'humipower' : 'vigoral-mol-12-12', mo.nivel === 0 ? FUTURECO.humipower.dosis : c.perenne ? '20–25 L/ha al suelo, 4 aplicaciones al año' : '10–15 L/ha al suelo, 6 aplicaciones en el ciclo', 'Húmicos que retienen nutrientes y agua'));
  if (def.has('p')) agrega(['siembra'], it('fosmobac', FUTURECO.fosmobac.dosis, 'Bacterias que liberan el fósforo fijado por el suelo'));
  if (def.has('sal')) agrega(['siembra'], it('ecosalt', FUTURECO.ecosalt.dosis, 'Calcio con lignosulfonatos que desplaza el sodio'));
  if (def.has('raiz')) agrega(['siembra'], it('bioradicante', c.perenne ? '10–15 cc/árbol' : '2–3 L/ha cada 2 semanas', 'Raíz nueva mientras se corrige el suelo'));
  if (def.has('zn') && def.has('mn')) agrega(['veg'], it('defender-mz', FUTURECO['defender-mz'].dosis, 'Manganeso y zinc en un solo producto'));
  else if (def.has('zn')) agrega(['veg'], it('defender-active-zn', FUTURECO['defender-active-zn'].dosis, 'Zinc'));
  else if (def.has('mn')) agrega(['veg'], it('defender-ecoactive-mn', FUTURECO['defender-ecoactive-mn'].dosis, 'Manganeso'));
  if (def.has('mg')) agrega(['veg'], def.has('ca') && !fruto ? it('defender-calmag', FUTURECO['defender-calmag'].dosis, 'Calcio y magnesio') : it('defender-active-mg', FUTURECO['defender-active-mg'].dosis, 'Magnesio: hoja verde y fotosíntesis'));
  if (def.has('cu')) agrega(['veg'], it('defender-ecoactive-cu', FUTURECO['defender-ecoactive-cu'].dosis, 'Cobre'));
  if (def.has('fe')) agrega(['veg'], ph != null && ph > 7.3 ? it('master', dz('master') || FUTURECO.master.dosis, 'Con pH alto el hierro solo entra quelatado con EDDHA al suelo') : it('defender-fe', FUTURECO['defender-fe'].dosis, 'Hierro foliar'));
  if (def.has('mo')) agrega(['veg'], it('defender-mo', FUTURECO['defender-mo'].dosis, 'Molibdeno: en suelo ácido no está disponible'));
  if (def.has('b')) agrega(['flor', 'cuaje', 'fruto'], def.has('ca') ? it('defender-calbor', FUTURECO['defender-calbor'].dosis, 'Calcio y boro juntos para la flor') : it('defender-b', TIPO[c.id] === 'cereal' ? '200–300 g/100 L desde las 8–10 hojas' : '200–300 g/100 L en prefloración y floración', 'Boro para la flor y el cuaje'));
  if (def.has('ca')) agrega(['fruto', 'cuaje', 'veg'], it('defender-ca', FUTURECO['defender-ca'].dosis, 'Calcio'));
  if (def.has('k')) agrega(['madur', 'fruto'], it('defender-k', FUTURECO['defender-k'].dosis, 'Potasio para llenado'));

  // Situaciones de estrés: se usan cuando ocurren, en cualquier etapa
  const estres = [];
  const est = (id, dosis, cuando) => { if (!tiene(id)) estres.push({ id, dosis, porque: cuando }); };
  const dFito = TIPO[c.id] === 'papa' ? '3–4 L/ha al inicio de la tuberización' : c.id === 'citricos' ? '2–3 L/ha' : c.perenne ? '4–6 L/ha en crecimiento del fruto' : '3–4 L/ha en floración y formación de frutos, cada 15 días';
  est('fitomaat-sl', dFito, 'Veranillo, calor o riego insuficiente: mantiene el cuaje y el llenado');
  est('hydromaat', '3 L/ha antes del periodo seco; repetir a los 7–10 días si hay estrés', 'Sequía prevista (preventivo biológico)');
  if (TIPO[c.id] !== 'pasto') est('cropstim', FUTURECO.cropstim.dosis, 'Después de helada, granizo o una quemadura por agroquímicos');
  if (fruto || TIPO[c.id] === 'hortHoja' || TIPO[c.id] === 'flor') est('ultra-v', '300–400 mL/100 L (3–4 L/ha) cada 12–20 días con sol fuerte', 'Radiación alta de altura o golpe de sol en el fruto');
  est('phenomaat', FUTURECO.phenomaat.dosis, 'Agua de aspersión dura o alcalina: mejora el efecto de todo lo anterior');

  const fin = (x) => {
    const P = FUTURECO[x.id];
    const corr = (CORRIGE[x.id] || []).filter((k) => def.has(k));
    return { ...x, nombre: P.nombre, nombrePais: P.local?.[p] || P.nombre, enPais: Boolean(P.local?.[p]), comp: P.comp, url: URL + (P.url || x.id) + '/', corrige: corr.map((k) => NOMBRE_DEF[k]), tipo: corr.length ? 'corrige' : 'preventivo' };
  };
  return {
    pais: p,
    etapas: etapas.filter((e) => e.items.length).map((e) => ({ fase: e.fase, cuando: e.cuando, items: e.items.map(fin) })),
    estres: estres.map(fin),
    deficiencias: [...def].map((k) => NOMBRE_DEF[k]),
  };
}

// Catálogo completo para la página «Portafolio Futureco»
export function catalogoFutureco() {
  return CATEGORIAS.map(([k, titulo]) => ({ cat: k, titulo, productos: Object.entries(FUTURECO).filter(([, v]) => v.cat === k).map(([id, v]) => ({ id, ...v, url: URL + (v.url || id) + '/', colombia: v.local?.Colombia || v.nombre, ecuador: v.local?.Ecuador || v.nombre })) }));
}
