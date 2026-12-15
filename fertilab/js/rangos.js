/* FertiLab — rangos de interpretación del suelo, fertilizantes, enmiendas y productos foliares. */

export const NIVELES = ['Muy bajo', 'Bajo', 'Medio', 'Alto', 'Muy alto'];

/* Umbrales [t0, t1, t2, t3]: < t0 muy bajo · < t1 bajo · < t2 medio · < t3 alto · ≥ t3 muy alto. */
const CATIONES = { k: [0.1, 0.2, 0.4, 0.8], ca: [1.5, 3, 6, 12], mg: [0.4, 0.9, 2, 4] };
export const PERFILES = {
  olsen: {
    nombre: 'Olsen modificado (Ecuador: INIAP, Agrocalidad y similares)',
    p: [5, 10, 20, 40], s: [5, 10, 20, 40], nh4: [10, 20, 40, 80],
    zn: [1, 2, 7, 15], cu: [0.5, 1, 4, 10], fe: [10, 20, 40, 150], mn: [2, 5, 15, 50], b: [0.25, 0.5, 1, 2], ...CATIONES,
  },
  mehlich: {
    nombre: 'Bray II / Mehlich 3 + DTPA (Colombia e internacional)',
    p: [8, 15, 30, 60], s: [5, 10, 20, 40], nh4: [10, 20, 40, 80],
    zn: [0.5, 1, 3, 8], cu: [0.2, 0.5, 2, 5], fe: [2.5, 4.5, 15, 60], mn: [0.6, 1.2, 10, 40], b: [0.25, 0.5, 1, 2], ...CATIONES,
  },
};
export const MO = [1.5, 3, 5, 10];
export const CICE = [5, 10, 20, 40];

/* Pesos equivalentes para pasar de ppm (mg/kg) a cmol(+)/kg. */
export const EQ = { k: 391, ca: 200.4, mg: 121.6, na: 230, al: 89.9 };

export function nivel(v, u) {
  if (v == null || !u) return null;
  let i = 0; while (i < 4 && v >= u[i]) i++;
  return i;
}

export function clasePH(ph) {
  if (ph < 4.5) return 'Extremadamente ácido';
  if (ph < 5.1) return 'Muy fuertemente ácido';
  if (ph < 5.6) return 'Fuertemente ácido';
  if (ph < 6.1) return 'Moderadamente ácido';
  if (ph < 6.6) return 'Ligeramente ácido';
  if (ph <= 7.3) return 'Neutro';
  if (ph <= 7.8) return 'Ligeramente alcalino';
  if (ph <= 8.4) return 'Moderadamente alcalino';
  return 'Fuertemente alcalino';
}

/* Clase textural USDA a partir de % de arena y arcilla. */
export function claseTextural(arena, arcilla) {
  const limo = 100 - arena - arcilla;
  if (limo + 1.5 * arcilla < 15) return 'Arenoso';
  if (limo + 2 * arcilla < 30) return 'Arenoso franco';
  if (arcilla >= 40 && arena <= 45 && limo < 40) return 'Arcilloso';
  if (arcilla >= 40 && limo >= 40) return 'Arcillo limoso';
  if (arcilla >= 35 && arena > 45) return 'Arcillo arenoso';
  if (arcilla >= 27 && arcilla < 40 && arena <= 20) return 'Franco arcillo limoso';
  if (arcilla >= 27 && arcilla < 40 && arena > 20 && arena <= 45) return 'Franco arcilloso';
  if (arcilla >= 20 && arcilla < 35 && limo < 28 && arena > 45) return 'Franco arcillo arenoso';
  if (limo >= 80 && arcilla < 12) return 'Limoso';
  if ((limo >= 50 && arcilla >= 12 && arcilla < 27) || (limo >= 50 && limo < 80 && arcilla < 12)) return 'Franco limoso';
  if (arcilla >= 7 && arcilla < 27 && limo >= 28 && limo < 50 && arena <= 52) return 'Franco';
  return 'Franco arenoso';
}
export const grupoTextura = (clase) => (/^Arenoso/.test(clase) ? 'gruesa' : /Arcill/.test(clase) ? 'fina' : 'media');

/* Fertilizantes: % de N, P2O5 (P), K2O (K), MgO (Mg), CaO (Ca), S y micronutrientes. */
export const FERT = {
  urea: { nombre: 'Urea', N: 46 },
  nitrato_amonio: { nombre: 'Nitrato de amonio', N: 33.5 },
  sulfato_amonio: { nombre: 'Sulfato de amonio', N: 21, S: 24 },
  dap: { nombre: 'Fosfato diamónico (DAP 18-46-0)', N: 18, P: 46 },
  map: { nombre: 'Fosfato monoamónico (MAP 11-52-0)', N: 11, P: 52 },
  sft: { nombre: 'Superfosfato triple (0-46-0)', P: 46, Ca: 18 },
  kcl: { nombre: 'Cloruro de potasio (muriato 0-0-60)', K: 60, cl: true },
  k2so4: { nombre: 'Sulfato de potasio (0-0-50-18S)', K: 50, S: 18 },
  kno3: { nombre: 'Nitrato de potasio (13-0-44)', N: 13, K: 44 },
  kieserita: { nombre: 'Kieserita (sulfato de magnesio granulado)', Mg: 25, S: 20 },
  sulfato_mg: { nombre: 'Sulfato de magnesio (sal de Epsom)', Mg: 16, S: 13 },
  sulpomag: { nombre: 'Sulpomag (K-Mag 0-0-22-18MgO-22S)', K: 22, Mg: 18, S: 22 },
  nitrato_calcio: { nombre: 'Nitrato de calcio', N: 15.5, Ca: 26 },
  yeso: { nombre: 'Yeso agrícola (sulfato de calcio)', Ca: 32, S: 18 },
  azufre: { nombre: 'Azufre elemental (90%)', S: 90 },
  borax: { nombre: 'Bórax (11% B)', B: 11 },
  sulfato_zn: { nombre: 'Sulfato de zinc monohidratado (35% Zn)', Zn: 35, S: 17 },
  sulfato_cu: { nombre: 'Sulfato de cobre (25% Cu)', Cu: 25, S: 12 },
  // Fórmulas completas comunes en Ecuador y Colombia
  f_10_30_10: { nombre: 'Fórmula 10-30-10', N: 10, P: 30, K: 10, formula: true, paises: ['Ecuador', 'Colombia'] },
  f_12_24_12: { nombre: 'Fórmula 12-24-12', N: 12, P: 24, K: 12, formula: true, paises: ['Ecuador'] },
  f_13_26_6: { nombre: 'Fórmula 13-26-6', N: 13, P: 26, K: 6, formula: true, paises: ['Colombia'] },
  f_8_20_20: { nombre: 'Fórmula 8-20-20', N: 8, P: 20, K: 20, formula: true, paises: ['Ecuador'] },
  f_15_15_15: { nombre: 'Fórmula 15-15-15 (triple 15)', N: 15, P: 15, K: 15, formula: true, paises: ['Ecuador', 'Colombia'] },
  f_17_17_17: { nombre: 'Fórmula 17-17-17 (triple 17)', N: 17, P: 17, K: 17, formula: true, paises: ['Colombia'] },
  f_17_6_18_2: { nombre: 'Fórmula 17-6-18-2 (MgO)', N: 17, P: 6, K: 18, Mg: 2, formula: true, paises: ['Colombia'] },
  f_25_4_24: { nombre: 'Fórmula 25-4-24', N: 25, P: 4, K: 24, formula: true, paises: ['Colombia'] },
};
export const FORMULAS = Object.keys(FERT).filter((k) => FERT[k].formula);

/* Materiales de encalado: poder relativo de neutralización total (PRNT, %) y aporte de CaO y MgO. */
export const CALES = {
  calcita: { nombre: 'Carbonato de calcio (cal agrícola)', prnt: 90, Ca: 50, Mg: 0 },
  dolomita: { nombre: 'Cal dolomita', prnt: 95, Ca: 30, Mg: 18 },
  hidratada: { nombre: 'Cal hidratada (apagada)', prnt: 120, Ca: 70, Mg: 0 },
  viva: { nombre: 'Óxido de calcio (cal viva)', prnt: 150, Ca: 85, Mg: 0 },
};

/* Productos foliares de corrección: dosis en g (o mL) por litro de agua. */
export const FOLIAR = {
  N: { prod: 'Urea bajo biuret (46% N)', min: 5, max: 10, u: 'g/L', nota: 'No pasar de 10 g/L en hortalizas jóvenes.' },
  P: { prod: 'Fosfato monopotásico (MKP 0-52-34)', min: 5, max: 10, u: 'g/L', nota: 'No mezclar con calcio.' },
  K: { prod: 'Nitrato de potasio (13-0-44) o MKP', min: 10, max: 15, u: 'g/L', nota: 'En llenado de fruto dar prioridad al K.' },
  Ca: { prod: 'Nitrato de calcio (o cloruro de calcio 3–5 g/L)', min: 5, max: 10, u: 'g/L', nota: 'Nunca en la misma mezcla con sulfatos ni fosfatos. Dirigir al fruto.' },
  Mg: { prod: 'Sulfato de magnesio (16% MgO)', min: 10, max: 20, u: 'g/L', nota: '' },
  S: { prod: 'Sulfato de magnesio o sulfato de potasio', min: 5, max: 10, u: 'g/L', nota: '' },
  Fe: { prod: 'Quelato de hierro (EDTA o DTPA, 6–13% Fe)', min: 0.5, max: 1, u: 'g/L', nota: 'En suelos alcalinos el hierro al suelo debe ser quelato EDDHA.' },
  Mn: { prod: 'Sulfato de manganeso (31% Mn)', min: 2, max: 4, u: 'g/L', nota: '' },
  Zn: { prod: 'Sulfato de zinc (35% Zn) o quelato de zinc 1–2 g/L', min: 3, max: 5, u: 'g/L', nota: 'Con sulfato, añadir la mitad de su peso de urea para evitar quemaduras.' },
  Cu: { prod: 'Quelato o sulfato de cobre (25% Cu)', min: 0.5, max: 1.5, u: 'g/L', nota: 'Margen estrecho entre dosis útil y tóxica: no repetir más de 2 veces.' },
  B: { prod: 'Ácido bórico (17% B) u octoborato de sodio (20,5% B)', min: 1, max: 2, u: 'g/L', nota: 'Nunca más de 2 g/L: el boro es tóxico con poco exceso.' },
};

export const NUTRIENTES = {
  N: 'Nitrógeno', P: 'Fósforo', K: 'Potasio', Ca: 'Calcio', Mg: 'Magnesio', S: 'Azufre',
  Fe: 'Hierro', Mn: 'Manganeso', Zn: 'Zinc', Cu: 'Cobre', B: 'Boro',
};

/* Qué puede impedir que la planta tome cada nutriente aunque el suelo lo tenga. */
export const ANTAGONISMOS = {
  N: 'falta de humedad, suelo frío o encharcado, poca materia orgánica activa',
  P: 'pH menor de 5,5 (fijación con Fe y Al) o mayor de 7,5 (con Ca), suelos de ceniza volcánica, raíces dañadas',
  K: 'exceso de Ca y Mg en el suelo, compactación, sequía',
  Ca: 'exceso de K, Mg, NH4 o Na; riego irregular; mucha humedad relativa (poca transpiración)',
  Mg: 'exceso de K, Ca o NH4; suelos ácidos lavados',
  S: 'poca materia orgánica, uso continuo de fórmulas sin azufre',
  Fe: 'pH alto, exceso de P, Mn, Cu o Zn, encharcamiento, bicarbonatos en el agua',
  Mn: 'pH alto, exceso de Fe, mucha materia orgánica, encalado reciente',
  Zn: 'exceso de P, pH alto, encalado reciente, suelos fríos',
  Cu: 'mucha materia orgánica, exceso de N, P o Zn',
  B: 'pH alto o encalado reciente, sequía, exceso de Ca, suelos arenosos lavados',
};
