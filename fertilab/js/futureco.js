/* FertiLab — portafolio Futureco Bioscience (España) como referencia para corregir lo que muestra el análisis.
   Composición: «Garantías» de las fichas de futurecobioscience.com. Dosis: tabla «Dosis según el cultivo»
   de cada ficha técnica (PDF). Nombre en Colombia y Ecuador: «Otras marcas comerciales» de cada ficha;
   si la ficha no da un nombre local, se usa el nombre de España. Consultado en diciembre de 2026. */

const URL = 'https://www.futurecobioscience.com/p/';

export const FUTURECO = {
  'defender-ca': { nombre: 'Defender Ca', local: { Colombia: 'Nutristim Ca', Ecuador: 'Vitalem Ca' }, comp: 'CaO 14% + L-aminoácidos libres 6% + N 1%', dosis: 'Foliar 0,2–0,4% (200–400 cc/100 L); 8–10 L/ha en total, repartidos cada 15 días desde el cuaje', para: 'Calcio' },
  'defender-calbor': { nombre: 'Defender Calbor', comp: 'CaO 3,5% + B 1% + aminoácidos libres 5% + N 2,5%', dosis: 'Foliar en prefloración, floración y cuaje (dosis de la ficha técnica)', para: 'Calcio y boro' },
  'defender-calmag': { nombre: 'Defender Calmag', comp: 'CaO 5% + MgO 5% + aminoácidos 2,4% + polisacáridos 20%', dosis: 'Foliar o fertirriego (dosis de la ficha técnica)', para: 'Calcio y magnesio' },
  'defender-b': { nombre: 'Defender B', local: { Ecuador: 'Vitalem B' }, comp: 'Boro (B) 11%', dosis: 'Foliar 150–300 g/100 L en prefloración, floración y cuaje', para: 'Boro' },
  'defender-active-mg': { nombre: 'Defender Active Mg', local: { Colombia: 'Nutristim Active Mg', Ecuador: 'Vitalem Active Mg' }, comp: 'Mg 20% + activadores fisiológicos (metabolitos de fermentación)', dosis: 'Foliar 100–200 g/100 L cuando aparezcan síntomas o en máxima demanda', para: 'Magnesio' },
  'defender-active-zn': { nombre: 'Defender Active Zn', local: { Colombia: 'Nutristim Active Zn', Ecuador: 'Vitalem Active Zn' }, comp: 'Zn 27% + MgO 3% (metabolitos de fermentación)', dosis: 'Foliar 250–750 mL/ha en brotación y prefloración', para: 'Zinc' },
  'defender-mz': { nombre: 'Defender Mz', comp: 'Mn 5% + Zn 3%', dosis: '2–4 L/ha (200–300 cc/100 L) en brotación y desarrollo vegetativo', para: 'Manganeso y zinc' },
  'defender-ecoactive-mn': { nombre: 'Defender Ecoactive Mn', comp: 'Mn 12,5% (100% complejado con ácido heptaglucónico)', dosis: 'Foliar (dosis de la ficha técnica)', para: 'Manganeso' },
  'defender-ecoactive-cu': { nombre: 'Defender Ecoactive Cu', comp: 'Cu 13% (complejado con ácido heptaglucónico) + surfactinas de Bacillus atrophaeus', dosis: 'Foliar (dosis de la ficha técnica)', para: 'Cobre' },
  'defender-fe': { nombre: 'Defender Fe', comp: 'Fe 5,2% + L-aminoácidos 16%', dosis: 'Foliar 200–400 cc/100 L (2–4 L/ha) cada 15 días en desarrollo vegetativo', para: 'Hierro (foliar)' },
  'master': { nombre: 'Master', comp: 'Fe 6,5% 100% quelatado con EDDHA', dosis: 'Al suelo o riego: hortalizas 3–6 kg/ha; aguacate y cítricos 5–60 g/planta', para: 'Hierro en suelos de pH alto' },
  'defender-mo': { nombre: 'Defender Mo', comp: 'Mo 7% + B 1% + aminoácidos 10%', dosis: '0,5 L/ha (50 cc/100 L) con buena masa foliar', para: 'Molibdeno' },
  'ecormon': { nombre: 'Ecormon', local: { Colombia: 'Frudestim', Ecuador: 'Frudestim' }, comp: 'Mo 4% + L-aminoácidos 6% + N 3% + P₂O₅ 5% + K₂O 5%', dosis: 'Foliar 50 cc/100 L en floración y cuaje (4 aplicaciones)', para: 'Cuaje (con molibdeno)' },
  'defender-k': { nombre: 'Defender K', local: { Ecuador: 'Vitalem K' }, comp: 'K₂O 25% + ácidos tricarboxílicos 40%', dosis: 'Foliar 2–5 L/ha en llenado del fruto, cada 10–20 días', para: 'Potasio (llenado)' },
  'defender-p': { nombre: 'Defender P', comp: 'P₂O₅ 20% + N 5% + K₂O 5% + microelementos', dosis: 'Foliar 300–400 cc/100 L', para: 'Fósforo (foliar)' },
  'fosmobac': { nombre: 'Fosmobac', comp: 'Pseudomonas lutea B2549 + Azospirillum irakense B2655 (solubilizadores de fósforo)', dosis: 'Al suelo o por riego (dosis de la ficha técnica)', para: 'Fósforo retenido en el suelo', url: 'fosmobac-solubilizador-de-fosforo' },
  'vigoral-mol-12-12': { nombre: 'Vigoral Mol 12-12', comp: 'Ácidos húmicos 12% + fúlvicos 12% + K₂O 6% + N 3%', dosis: 'Al suelo: hortalizas 10–15 L/ha (6 aplicaciones); frutales 20–25 L/ha (4 aplicaciones)', para: 'Materia orgánica' },
  'humipower': { nombre: 'Humipower', comp: 'Extracto húmico 65% (húmicos 60%, fúlvicos 5%) de leonardita + K 9,5%', dosis: 'Al suelo (dosis de la ficha técnica)', para: 'Materia orgánica muy baja' },
  'ecosalt': { nombre: 'Ecosalt', comp: 'CaO 10% + lignosulfonatos 20%', dosis: 'Al suelo o riego: 10 L/ha a los 15 días del trasplante y luego 20 L/ha cada 5–20 días (no mezclar con fósforo)', para: 'Salinidad y sodio' },
  'bioradicante': { nombre: 'Bioradicante', local: { Colombia: 'ImproRoot', Ecuador: 'ImproRoot' }, comp: 'L-aminoácidos 10,5% + Fe 4,5% + Mn 1% + B, Mo, Zn', dosis: 'Fertirriego 2–3 L/ha (3–4 aplicaciones); árboles 10–15 cc/árbol', para: 'Raíz' },
  'treeset': { nombre: 'Treeset', comp: 'Zn 8,5% + B 4% + Cu 0,5% + aminoácidos 5% + N 5%', dosis: 'Foliar 100–300 g/100 L (2–3 kg/ha) en prefloración', para: 'Floración y cuaje (Zn y B)' },
  'vital-power': { nombre: 'Vital Power', comp: 'L-aminoácidos 12% + N 6% + B 0,6%', dosis: 'Foliar 200–300 mL/100 L en prefloración y floración, cada 20 días', para: 'Polen y cuaje' },
  'frutaliv': { nombre: 'Frutaliv', comp: 'P₂O₅ 12% + K₂O 16% + B 0,5% + Mo + aminoácidos 4%', dosis: 'Foliar 200–300 cc/100 L (4–6 L/ha) cada 10–20 días desde el cuaje', para: 'Llenado del fruto' },
  'fosfimax-40-20': { nombre: 'Fosfimax 40-20', comp: 'Fosfito: P₂O₅ 40% + K₂O 20%', dosis: 'Foliar 500 mL/200 L (3–4 L/ha), 2–3 veces en brotación y en poscosecha', para: 'Defensas (fosfito)' },
  'fosfimax-cu': { nombre: 'Fosfimax Cu', local: { Colombia: 'Alfositol PK + Cu' }, comp: 'Fosfito: P₂O₅ 23% + K₂O 20% + Cu-EDTA 2,6%', dosis: 'Foliar 300–400 mL/200 L (0,4–1,6 L/ha según la etapa)', para: 'Defensas con cobre' },
  'nofly': { nombre: 'NoFly', comp: 'Cordyceps (Isaria) fumosorosea FE 9901, 2×10⁹ esporas/g', dosis: 'Foliar 200–250 g/100 L, 3–4 aplicaciones, con humedad alta y sin sol fuerte', para: 'Mosca blanca, trips, áfidos y ácaros (biológico)' },
  'bestcure': { nombre: 'BestCure', comp: 'Extracto estabilizado de Citrus × aurantium 40%', dosis: '1–1,5 L/ha', para: 'Hongos y bacterias (biológico)' },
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
