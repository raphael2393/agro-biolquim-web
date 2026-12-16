/* FertiLab — motor de interpretación y recomendación. Sin dependencias del navegador (se prueba con node). */
import { cultivo as buscarCultivo } from './cultivos.js';
import { NIVELES, PERFILES, MO, CICE, EQ, nivel, clasePH, claseTextural, grupoTextura, FERT, FORMULAS, CALES, FOLIAR, NUTRIENTES, ANTAGONISMOS } from './rangos.js';
import { complementos } from './agrobiolquim.js';
import { moleculas } from './mercado.js';
import { sanidad } from './sanidad.js';
import { futureco, programaFutureco } from './futureco.js';

const num = (v) => { if (v === '' || v == null) return null; const n = typeof v === 'number' ? v : Number(String(v).replace(',', '.')); return Number.isFinite(n) ? n : null; };
const r1 = (x) => Math.round(x * 10) / 10;
const r2 = (x) => Math.round(x * 100) / 100;
const r5 = (x) => Math.round(x / 5) * 5;
const lim = (x, a, b) => Math.min(b, Math.max(a, x));
const mid = ([a, b]) => (a + b) / 2;
const fx = (x) => String(r2(x)).replace('.', ',');
const FACTOR_NIVEL = [1.5, 1.25, 1, 0.6, 0.25];
const FACTOR_MO = [1.2, 1.1, 1, 0.9, 0.8];

/* ---------- Lectura y control de calidad de los datos ---------- */
export function normalizar(entrada) {
  const d = { ...entrada.datos };
  const c = buscarCultivo(d.cultivo);
  const s = {}; const u = entrada.unidades || {};
  for (const [k, v] of Object.entries(entrada.suelo || {})) s[k] = num(v);
  for (const k of ['k', 'ca', 'mg', 'na', 'al']) if (s[k] != null && u[k] === 'ppm') s[k] = s[k] / EQ[k];
  // Unidades confundidas evidentes: se corrigen solas y se avisa (antes salía «dato dudoso» y la recomendación quedaba en duda)
  const corr = [];
  const LIM = { k: [5, 'Potasio'], ca: [60, 'Calcio'], mg: [25, 'Magnesio'], na: [15, 'Sodio'] };
  for (const [k, [tope, nom]] of Object.entries(LIM)) {
    if (s[k] != null && s[k] > tope && u[k] !== 'ppm') { const antes = s[k]; s[k] = s[k] / EQ[k]; corr.push(`${nom} ${antes} venía en ppm (mg/kg): se pasó a ${fx(s[k])} cmol/kg.`); }
  }
  const f = {};
  for (const [k, v] of Object.entries(entrada.foliar || {})) f[k] = num(v);
  const FGK = { N: 8, P: 1.5, K: 10, Ca: 8 };
  for (const [k, tope] of Object.entries(FGK)) if (f[k] != null && f[k] > tope) { const antes = f[k]; f[k] = r2(f[k] / 10); corr.push(`${NUTRIENTES[k]} foliar ${antes} venía en g/kg: se pasó a ${String(f[k]).replace('.', ',')}%.`); }
  for (const m of ['Fe', 'Mn', 'Zn', 'Cu', 'B']) if (f[m] != null && f[m] > 0 && f[m] < 0.5) { const antes = f[m]; f[m] = Math.round(f[m] * 10000); corr.push(`${NUTRIENTES[m]} foliar ${antes} venía en %: se pasó a ${f[m]} mg/kg.`); }
  const rend = num(d.rend) ?? c.ref;
  const area = num(d.area) ?? 1;
  const dens = num(d.dens) ?? c.dens;
  const prof = num(d.prof) ?? (c.perenne ? 30 : 20);
  const necesidadManual = d.cultivo === 'otro' ? { N: num(d.nN), P: num(d.nP), K: num(d.nK) } : null;
  return { d: { ...d, rend, area, dens, prof, metodo: d.metodo === 'mehlich' ? 'mehlich' : 'olsen' }, c, s, f, op: entrada.opciones || {}, necesidadManual, corr };
}

export function validar({ s, f, c, d, corr = [] }) {
  const av = [];
  const a = (tipo, texto) => av.push({ tipo, texto });
  for (const x of corr) a('aviso', `Corregido automáticamente: ${x} Confirme con el reporte del laboratorio.`);
  if (s.ph != null && (s.ph < 3 || s.ph > 10)) a('error', `pH ${s.ph} fuera de lo posible en un suelo agrícola (3 a 10). Revise el dato.`);
  if (s.k != null && s.k > 5) a('error', `Potasio ${r2(s.k)} cmol/kg es demasiado alto: ¿lo copió en ppm (mg/kg)? Elija la unidad «ppm»: 1 cmol/kg de K = 391 ppm.`);
  if (s.ca != null && s.ca > 60) a('error', `Calcio ${r1(s.ca)} cmol/kg es improbable: ¿está en ppm? 1 cmol/kg de Ca = 200 ppm.`);
  if (s.mg != null && s.mg > 25) a('error', `Magnesio ${r1(s.mg)} cmol/kg es improbable: ¿está en ppm? 1 cmol/kg de Mg = 122 ppm.`);
  if (s.al != null && s.al > 0.3 && s.ph != null && s.ph > 6) a('aviso', 'Hay aluminio intercambiable con pH mayor de 6: es poco común. Confirme con el laboratorio.');
  if (s.al === 0 && s.ph != null && s.ph < 4.8) a('aviso', 'pH menor de 4,8 sin aluminio intercambiable es raro (salvo suelos orgánicos). Confirme el dato.');
  if (s.ph != null && s.ph < 5.5 && s.al == null) a('falta', 'Falta el aluminio intercambiable: con pH menor de 5,5 es indispensable para calcular bien la cal. La cal se estimó solo con el pH.');
  if (s.arena != null && s.arcilla != null) {
    const suma = s.arena + s.arcilla + (s.limo ?? (100 - s.arena - s.arcilla));
    if (Math.abs(suma - 100) > 2) a('error', `Arena + limo + arcilla suman ${r1(suma)}%, deben sumar 100%.`);
  }
  const bases = (s.ca ?? 0) + (s.mg ?? 0) + (s.k ?? 0) + (s.na ?? 0);
  if (s.cice != null && bases > 0 && s.cice < bases * 0.85) a('aviso', `La CICE informada (${r1(s.cice)}) es menor que la suma de bases (${r1(bases)}): revise unidades o pida la corrección.`);
  if (s.p != null && s.p > 300) a('aviso', `Fósforo ${s.p} ppm es muy alto: confirme si el valor está en ppm de P (no kg/ha ni P2O5).`);
  if (s.mo != null && s.mo > 30) a('aviso', 'Materia orgánica mayor de 30%: es un suelo orgánico (turba). Las dosis de cal y P de esta app son para suelos minerales.');
  if (s.ce == null) a('falta', 'Sin conductividad eléctrica (CE) no se puede descartar salinidad. Pídala en zonas secas o con riego.');
  if (s.k == null || s.ca == null || s.mg == null) a('falta', 'Faltan bases (K, Ca o Mg): las relaciones entre cationes y la elección de la cal quedan incompletas.');
  // Foliar: errores típicos de unidades
  if (f.N != null && f.N > 8) a('error', `N foliar ${f.N}: parece estar en g/kg. Divida para 10 para pasarlo a %.`);
  if (f.K != null && f.K > 10) a('error', `K foliar ${f.K}: parece estar en g/kg. Divida para 10 para pasarlo a %.`);
  for (const m of ['Fe', 'Mn', 'Zn', 'Cu', 'B']) if (f[m] != null && f[m] > 0 && f[m] < 0.5) a('error', `${NUTRIENTES[m]} foliar ${f[m]}: parece estar en %. Multiplique por 10 000 para pasarlo a mg/kg (ppm).`);
  if (Object.values(f).some((v) => v != null)) a('info', `Compare solo hojas tomadas como indica la guía: ${c.hoja}`);
  if (d.rend > c.max) a('aviso', `El rendimiento meta (${d.rend} ${c.unidad}) está por encima de lo alcanzable normalmente (${c.max}). La dosis puede quedar exagerada.`);
  return av;
}

/* ---------- Suelo ---------- */
export function interpretarSuelo({ s, c, d }) {
  const P = PERFILES[d.metodo];
  const filas = [];
  const fila = (clave, nombre, valor, unidad, niv, extra = '') => { if (valor != null) filas.push({ clave, nombre, valor: r2(valor), unidad, nivel: niv, etiqueta: niv == null ? '' : NIVELES[niv], extra }); };
  // Capacidad de intercambio efectiva
  const sumaBases = (s.ca ?? 0) + (s.mg ?? 0) + (s.k ?? 0) + (s.na ?? 0);
  const acidez = (s.al ?? 0) + (s.h ?? 0);
  const cice = s.cice ?? (sumaBases > 0 ? sumaBases + acidez : null);
  const satAl = cice && s.al != null ? (s.al / cice) * 100 : null;
  const psi = cice && s.na != null ? (s.na / cice) * 100 : null;
  const sat = cice ? { ca: s.ca != null ? (s.ca / cice) * 100 : null, mg: s.mg != null ? (s.mg / cice) * 100 : null, k: s.k != null ? (s.k / cice) * 100 : null } : {};

  if (s.ph != null) {
    const ok = s.ph >= c.ph[0] && s.ph <= c.ph[1];
    filas.push({ clave: 'ph', nombre: 'pH', valor: s.ph, unidad: '', nivel: s.ph < c.ph[0] ? 1 : s.ph > c.ph[1] ? 3 : 2, etiqueta: clasePH(s.ph), extra: ok ? `Dentro del óptimo del cultivo (${c.ph[0]}–${c.ph[1]})` : `Óptimo del cultivo: ${c.ph[0]}–${c.ph[1]}` });
  }
  fila('mo', 'Materia orgánica', s.mo, '%', nivel(s.mo, MO));
  fila('nh4', 'Amonio (N-NH4)', s.nh4, 'ppm', nivel(s.nh4, P.nh4));
  fila('p', 'Fósforo (P)', s.p, 'ppm', nivel(s.p, P.p), d.tipoSuelo === 'andisol' ? 'Suelo de ceniza volcánica: alta fijación de P' : '');
  fila('s', 'Azufre (S)', s.s, 'ppm', nivel(s.s, P.s));
  fila('k', 'Potasio (K)', s.k, 'cmol/kg', nivel(s.k, P.k), sat.k != null ? `${r1(sat.k)}% de la CICE (ideal 3–7%)` : '');
  fila('ca', 'Calcio (Ca)', s.ca, 'cmol/kg', nivel(s.ca, P.ca), sat.ca != null ? `${r1(sat.ca)}% de la CICE (ideal 60–75%)` : '');
  fila('mg', 'Magnesio (Mg)', s.mg, 'cmol/kg', nivel(s.mg, P.mg), sat.mg != null ? `${r1(sat.mg)}% de la CICE (ideal 10–20%)` : '');
  if (s.al != null) filas.push({ clave: 'al', nombre: 'Aluminio (Al)', valor: r2(s.al), unidad: 'cmol/kg', nivel: satAl == null ? (s.al > 0.5 ? 3 : 2) : satAl > c.alMax ? 4 : satAl > c.alMax / 2 ? 3 : 2, etiqueta: satAl == null ? '' : satAl > c.alMax ? 'Tóxico para el cultivo' : satAl > c.alMax / 2 ? 'Cerca del límite' : 'Sin problema', extra: satAl != null ? `Saturación de Al ${r1(satAl)}% (el cultivo tolera hasta ${c.alMax}%)` : '' });
  if (s.na != null) filas.push({ clave: 'na', nombre: 'Sodio (Na)', valor: r2(s.na), unidad: 'cmol/kg', nivel: psi == null ? null : psi >= 15 ? 4 : psi >= 7 ? 3 : 2, etiqueta: psi == null ? '' : psi >= 15 ? 'Suelo sódico' : psi >= 7 ? 'Riesgo de sodio' : 'Normal', extra: psi != null ? `PSI ${r1(psi)}% (problema desde 15%)` : '' });
  if (cice != null) fila('cice', s.cice != null ? 'CICE' : 'CICE (calculada: bases + acidez)', cice, 'cmol/kg', nivel(cice, CICE), cice < 5 ? 'Retiene pocos nutrientes: fraccionar más' : '');
  fila('zn', 'Zinc (Zn)', s.zn, 'ppm', nivel(s.zn, P.zn));
  fila('cu', 'Cobre (Cu)', s.cu, 'ppm', nivel(s.cu, P.cu));
  fila('fe', 'Hierro (Fe)', s.fe, 'ppm', nivel(s.fe, P.fe));
  fila('mn', 'Manganeso (Mn)', s.mn, 'ppm', nivel(s.mn, P.mn));
  fila('b', 'Boro (B)', s.b, 'ppm', nivel(s.b, P.b));
  if (s.ce != null) {
    const n = s.ce < 2 ? 2 : s.ce < 4 ? 3 : 4;
    filas.push({ clave: 'ce', nombre: 'Conductividad eléctrica (CE)', valor: s.ce, unidad: 'dS/m', nivel: n, etiqueta: s.ce < 2 ? 'No salino' : s.ce < 4 ? 'Ligeramente salino' : s.ce < 8 ? 'Moderadamente salino' : 'Fuertemente salino', extra: c.ce ? `El cultivo pierde rendimiento desde ${c.ce[0]} dS/m` : '' });
  }
  let textura = null;
  if (s.arena != null && s.arcilla != null) {
    const clase = claseTextural(s.arena, s.arcilla);
    textura = { clase, grupo: grupoTextura(clase), arena: s.arena, arcilla: s.arcilla, limo: r1(100 - s.arena - s.arcilla) };
  } else if (d.textura) textura = { clase: { gruesa: 'Gruesa (arenosa)', media: 'Media (franca)', fina: 'Fina (arcillosa)' }[d.textura], grupo: d.textura };

  // Relaciones entre cationes
  const rel = [];
  const ratio = (nombre, v, a, b, bajo, alto) => { if (v != null && Number.isFinite(v)) rel.push({ nombre, valor: r1(v), ideal: `${a}–${b}`, estado: v < a ? 'Bajo' : v > b ? 'Alto' : 'Adecuado', texto: v < a ? bajo : v > b ? alto : 'Equilibrada.' }); };
  if (s.ca != null && s.mg) ratio('Ca/Mg', s.ca / s.mg, 3, 6, 'Falta Ca respecto al Mg: el suelo puede compactarse; preferir cal calcítica o yeso.', 'Falta Mg respecto al Ca: usar cal dolomita o fuentes de Mg.');
  if (s.mg != null && s.k) ratio('Mg/K', s.mg / s.k, 3, 15, 'Exceso relativo de K: riesgo de deficiencia de Mg inducida. Subir Mg y moderar K.', 'Falta K respecto al Mg: la planta puede mostrar deficiencia de K aunque el análisis diga «medio».');
  if (s.ca != null && s.mg != null && s.k) ratio('(Ca+Mg)/K', (s.ca + s.mg) / s.k, 10, 40, 'Potasio dominante: vigilar Ca y Mg en hoja y fruto.', 'Potasio deficiente respecto a Ca y Mg: reforzar la potasa.');

  const ph = s.ph;
  const alertas = [];
  if (ph != null && ph < 5.5) alertas.push('Suelo ácido: el fósforo se fija con Fe y Al y bajan Ca, Mg y Mo disponibles; el Al y el Mn pueden ser tóxicos para la raíz.');
  if (ph != null && ph > 7.5) alertas.push('Suelo alcalino: bajan Fe, Mn, Zn, Cu, B y P disponibles. Usar fuentes ácidas (sulfato de amonio, MAP) y micronutrientes quelatados o foliares. No encalar.');
  if (psi != null && psi >= 15) alertas.push(`Suelo sódico (PSI ${r1(psi)}%): dispersa la arcilla y sella el suelo. Aplicar yeso y lavar con buen drenaje.`);
  if (c.ce && s.ce != null && s.ce > c.ce[0]) alertas.push(`La salinidad (${s.ce} dS/m) supera el umbral del cultivo (${c.ce[0]} dS/m): pérdida estimada de rendimiento ${r1(Math.min(100, c.ce[1] * (s.ce - c.ce[0])))}%. Evitar el cloruro de potasio y fertilizantes de alto índice salino; lavar sales.`);
  else if (!c.ce && s.ce != null && s.ce > 2) alertas.push(`CE de ${s.ce} dS/m: este cultivo es sensible a sales. Evitar el cloruro de potasio y lavar sales con riego.`);
  if (textura?.grupo === 'gruesa') alertas.push('Textura gruesa: el N y el K se lavan; fraccionar en más aplicaciones pequeñas.');
  if (d.tipoSuelo === 'andisol') alertas.push('Andisol (ceniza volcánica): fija mucho fósforo. Aplicar el P localizado y junto con materia orgánica; las dosis de P van aumentadas.');

  return { filas, cice: cice == null ? null : r2(cice), satAl: satAl == null ? null : r1(satAl), psi: psi == null ? null : r1(psi), sat, textura, relaciones: rel, alertas, perfil: P.nombre };
}

/* ---------- Enmiendas: cal (Cochrane, 1980) y yeso ---------- */
export function enmiendas({ s, c, d, op }, interp) {
  const out = [];
  const da = s.da ?? (d.tipoSuelo === 'andisol' ? 0.8 : interp.textura?.grupo === 'gruesa' ? 1.45 : interp.textura?.grupo === 'fina' ? 1.15 : 1.25);
  const prof = d.prof;
  const masa = 0.05 * prof * da; // t de CaCO3 por cada cmol/kg a neutralizar
  const mgBajo = (s.mg != null && nivel(s.mg, PERFILES[d.metodo].mg) <= 1) || (s.ca != null && s.mg ? s.ca / s.mg > 6 : false);
  const elegida = CALES[op.cal && op.cal !== 'auto' ? op.cal : mgBajo ? 'dolomita' : 'calcita'];
  let caco3 = 0; let metodo = '';
  if (s.al != null && interp.cice) {
    const cm = (s.ca ?? 0) + (s.mg ?? 0);
    const cmol = 1.8 * (s.al - (c.alMax / 100) * (s.al + cm)) + (cm < 2 ? 2 - cm : 0);
    if (cmol > 0) { caco3 = cmol * masa; metodo = `Cochrane: 1,8 × [Al − ${c.alMax}% × (Al+Ca+Mg)] ${cm < 2 ? '+ (2 − Ca − Mg)' : ''} = ${r2(cmol)} cmol/kg; capa de ${prof} cm, densidad aparente ${da} g/cm³`; }
  } else if (s.ph != null && s.ph < 5.5) {
    const f = interp.textura?.grupo === 'gruesa' ? 1.2 : interp.textura?.grupo === 'fina' ? 2.8 : 2.0;
    caco3 = (5.8 - s.ph) * f * (prof / 20);
    metodo = 'Estimación solo con pH y textura (falta el aluminio): confirmar con Al intercambiable';
  }
  if (c.id === 'pina' && s.ph != null && s.ph >= 5.0) { caco3 = Math.min(caco3, 0); }
  if (caco3 > 0.15) {
    const t = (caco3 * 100) / elegida.prnt;
    const tRed = Math.round(t * 10) / 10;
    const partes = tRed > 3 ? Math.ceil(tRed / 3) : 1;
    out.push({ tipo: 'cal', producto: elegida.nombre, tha: tRed, total: r1(tRed * d.area), sacos: Math.ceil((tRed * 1000) / 50), aporte: { Ca: tRed * 1000 * elegida.Ca / 100, Mg: tRed * 1000 * elegida.Mg / 100 },
      cuando: [`Al voleo e incorporada ${c.perenne ? 'en la zona de raíces (corona o calle), sin enterrar profundo' : 'con la preparación del suelo'}, 30 a 60 días antes de fertilizar.`, partes > 1 ? `Dividir en ${partes} aplicaciones (máximo 3 t/ha cada una) separadas 4 a 6 meses.` : '', 'No mezclar con urea ni con fertilizantes amoniacales (pérdida de N).'].filter(Boolean).join(' '),
      porque: `${metodo}. ${elegida.nombre} con PRNT ${elegida.prnt}%.${elegida === CALES.dolomita ? ' Se eligió dolomita porque el Mg está bajo o la relación Ca/Mg es alta.' : ''}` });
  }
  if (interp.psi != null && interp.psi > 10) {
    const cmolNa = s.na - (7 / 100) * interp.cice;
    if (cmolNa > 0) {
      const t = r1(cmolNa * 0.086 * prof * da * 1.2);
      out.push({ tipo: 'yeso', producto: FERT.yeso.nombre, tha: t, total: r1(t * d.area), sacos: Math.ceil((t * 1000) / 50), aporte: { Ca: t * 1000 * 0.32, S: t * 1000 * 0.18 },
        cuando: 'Al voleo, incorporado, seguido de riegos de lavado con buen drenaje.', porque: `Reemplazar el sodio hasta bajar el PSI de ${interp.psi}% a 7% (se suma 20% por eficiencia).` });
    }
  }
  // Yeso para subsuelo ácido o Ca bajo con pH aceptable
  if (!out.some((e) => e.tipo === 'cal') && s.ca != null && nivel(s.ca, PERFILES[d.metodo].ca) <= 1 && (s.ph ?? 6) >= 5.5 && c.base.Ca === 0) {
    out.push({ tipo: 'yeso', producto: FERT.yeso.nombre, tha: 0.5, total: r1(0.5 * d.area), sacos: 10, aporte: { Ca: 160, S: 90 },
      cuando: 'Al voleo, sin necesidad de incorporar.', porque: 'El calcio está bajo pero el pH no justifica encalar: el yeso aporta Ca y S sin subir el pH.' });
  }
  if (s.ph != null && s.ph > 7.8) out.push({ tipo: 'nota', producto: 'Azufre elemental (corrección localizada)', tha: null, cuando: 'En banda o en la corona de los árboles, 300–500 kg/ha, con humedad; el efecto tarda 2 a 4 meses.', porque: 'Bajar el pH alrededor de la raíz para liberar Fe, Mn, Zn y P. No intente bajar el pH de todo el lote si hay carbonatos libres (efervescencia con ácido).' });
  return { lista: out, da, elegida: elegida.nombre };
}

/* ---------- Necesidad de nutrientes (kg/ha) ---------- */
export function necesidades(ctx, interp, enm, foliar) {
  const { s, c, d, necesidadManual } = ctx;
  const P = PERFILES[d.metodo];
  const fRend = lim(0.4 + 0.6 * (d.rend / c.ref), 0.5, 1.8);
  const base = { ...c.base };
  if (necesidadManual) for (const k of ['N', 'P', 'K']) if (necesidadManual[k] != null) base[k] = necesidadManual[k];
  const fRendUsado = necesidadManual ? 1 : fRend;
  const res = {};
  const nivelDe = (clave, u) => nivel(s[clave], u);
  const folEstado = (n) => foliar?.filas.find((x) => x.n === n)?.cod;
  const explica = (n, partes, kg) => { res[n] = { kg: Math.max(0, r5(kg)), razones: partes.filter(Boolean) }; };

  // Nitrógeno
  {
    const nMo = nivelDe('mo', MO); const nNh4 = nivelDe('nh4', P.nh4);
    let f = 1; const raz = [`Base del cultivo ${base.N} kg/ha${fRendUsado !== 1 ? ` × ${fx(fRendUsado)} por rendimiento meta` : ''}`];
    const leg = ['frejol', 'soya', 'arveja'].includes(c.id);
    if (!leg && nMo != null) { f = FACTOR_MO[nMo]; raz.push(`materia orgánica ${NIVELES[nMo].toLowerCase()} (× ${fx(f)})`); }
    if (!leg && nNh4 != null) { const g = FACTOR_MO[nNh4]; f = nMo != null ? (f + g) / 2 : g; raz.push(`amonio ${NIVELES[nNh4].toLowerCase()}`); }
    const fe = folEstado('N');
    if (fe === 'def' || fe === 'bajo') { f *= 1.1; raz.push('hoja baja en N (+10%)'); }
    if (fe === 'exceso') { f *= 0.7; raz.push('hoja con exceso de N (−30%)'); }
    f = Math.min(f, 1.3);
    if (leg) raz.push('leguminosa: el resto lo fija la bacteria (inocular)');
    explica('N', raz, base.N * fRendUsado * f);
  }
  // Fósforo, potasio, magnesio y azufre según nivel del suelo
  const porNivel = (n, clave, umbral, extra) => {
    const nv = nivelDe(clave, umbral);
    let f = nv == null ? 1 : FACTOR_NIVEL[nv];
    const raz = [`Base ${base[n]} kg/ha${fRendUsado !== 1 ? ` × ${fx(fRendUsado)} por rendimiento` : ''}`, nv == null ? 'sin dato de suelo: dosis de un suelo medio' : `suelo ${NIVELES[nv].toLowerCase()} (× ${fx(f)})`];
    if (extra) f = extra(f, raz, nv);
    const fe = folEstado(n);
    if ((fe === 'def' || fe === 'bajo') && (nv == null || nv <= 1)) { f *= 1.15; raz.push('hoja baja: deficiencia confirmada (+15%)'); }
    if (f > 1.6) { f = 1.6; raz.push('tope de corrección por ciclo (× 1,6): el resto se corrige el ciclo siguiente'); }
    if (fe === 'exceso' || (fe === 'alto' && nv != null && nv >= 3)) { f *= 0.5; raz.push('hoja alta y suelo alto (−50%)'); }
    explica(n, raz, base[n] * fRendUsado * f);
  };
  porNivel('P', 'p', P.p, (f, raz, nv) => {
    if (d.tipoSuelo === 'andisol' && (nv == null || nv <= 2)) { raz.push('andisol: fija P (× 1,25)'); f *= 1.25; }
    if (s.ph != null && s.ph < 5.3 && (nv == null || nv <= 2)) { raz.push('pH muy ácido: fijación (× 1,1)'); f *= 1.1; }
    return f;
  });
  porNivel('K', 'k', P.k, (f, raz, nv) => {
    if (nv != null && nv >= 2 && nv <= 3 && interp.sat.k != null && interp.sat.k < 3) { raz.push(`el K es solo ${r1(interp.sat.k)}% de la CICE: se trata como un nivel menor`); return FACTOR_NIVEL[nv - 1]; }
    const mgk = s.mg != null && s.k ? s.mg / s.k : null;
    if (mgk != null && mgk < 3 && nv >= 3) { raz.push('relación Mg/K baja: se modera el K'); return f * 0.8; }
    return f;
  });
  porNivel('Mg', 'mg', P.mg, (f, raz) => {
    const mgk = s.mg != null && s.k ? s.mg / s.k : null;
    if (mgk != null && mgk < 3) { raz.push('relación Mg/K menor de 3 (× 1,25)'); f = Math.max(f, 1) * 1.25; }
    return f;
  });
  porNivel('S', 's', P.s, (f, raz) => { if ((s.mo ?? 0) > 8) { raz.push('materia orgánica alta aporta S (× 0,8)'); f *= 0.8; } return f; });
  // Calcio
  {
    const nv = nivelDe('ca', P.ca);
    let kg = base.Ca * fRendUsado * (nv == null ? 1 : FACTOR_NIVEL[nv]);
    const raz = [base.Ca ? `Base ${base.Ca} kg/ha de CaO (cultivo exigente en Ca)` : 'Cultivo sin dosis fija de Ca', nv == null ? '' : `suelo ${NIVELES[nv].toLowerCase()}`];
    const cal = enm.lista.find((e) => e.tipo === 'cal' || e.tipo === 'yeso');
    if (cal) { kg = base.Ca ? kg * 0.5 : 0; raz.push(`la ${cal.tipo === 'cal' ? 'cal' : 'enmienda'} aporta ${Math.round(cal.aporte.Ca)} kg/ha de CaO${base.Ca ? '; se deja 50% soluble para la fructificación' : ''}`); }
    else if (!base.Ca && nv != null && nv <= 1) { kg = nv === 0 ? 150 : 100; raz.push('Ca del suelo bajo: se agrega una fuente de Ca'); }
    explica('Ca', raz, kg);
  }
  // Descontar el Mg de la dolomita (se cuenta la mitad: se disuelve despacio)
  const dol = enm.lista.find((e) => e.tipo === 'cal' && e.aporte.Mg > 0);
  if (dol && res.Mg.kg > 0) {
    const desc = dol.aporte.Mg * 0.5;
    res.Mg.razones.push(`la dolomita aporta ~${Math.round(desc)} kg/ha de MgO el primer año`);
    res.Mg.kg = Math.max(0, r5(res.Mg.kg - desc));
  }
  return { kg: Object.fromEntries(Object.entries(res).map(([k, v]) => [k, v.kg])), detalle: res, fRend: r2(fRendUsado) };
}

/* ---------- Micronutrientes al suelo ---------- */
export function microsSuelo({ s, d, c }) {
  const P = PERFILES[d.metodo];
  const out = [];
  const nb = nivel(s.b, P.b), nz = nivel(s.zn, P.zn), ncu = nivel(s.cu, P.cu);
  if (nb != null && nb <= 1) out.push({ id: 'borax', kg: nb === 0 ? 20 : 12, porque: `Boro ${NIVELES[nb].toLowerCase()} en el suelo` });
  if (nz != null && nz <= 1 && (s.ph ?? 6) <= 7.3) out.push({ id: 'sulfato_zn', kg: nz === 0 ? 25 : 15, porque: `Zinc ${NIVELES[nz].toLowerCase()} en el suelo` });
  if (ncu != null && ncu <= 1 && (s.ph ?? 6) <= 7.3) out.push({ id: 'sulfato_cu', kg: ncu === 0 ? 10 : 5, porque: `Cobre ${NIVELES[ncu].toLowerCase()} en el suelo` });
  return out.map((m) => ({ ...m, nombre: FERT[m.id].nombre, sacos: r1(m.kg / 25), cuando: c.perenne ? 'Mezclado con la primera aplicación del año, en la zona de raíces.' : 'Con la fertilización de siembra, bien repartido (nunca concentrado junto a la semilla).' }));
}

/* ---------- Formulación: de kg de nutriente a kg de producto ---------- */
export function formular(nec, { c, s, op }) {
  const q = {}; // kg de producto/ha
  let { N, P, K, Mg, Ca, S } = nec;
  const add = (id, kg) => { if (kg > 0.01) q[id] = (q[id] || 0) + kg; };
  const aporta = (id, kg) => { const f = FERT[id]; N -= (f.N || 0) * kg / 100; P -= (f.P || 0) * kg / 100; K -= (f.K || 0) * kg / 100; Mg -= (f.Mg || 0) * kg / 100; Ca -= (f.Ca || 0) * kg / 100; S -= (f.S || 0) * kg / 100; };
  const usa = (id, kg) => { if (kg > 0.01) { add(id, kg); aporta(id, kg); } };
  // 1. Fósforo
  const fP = op.fuenteP || ((s.ph ?? 6) > 7.3 ? 'map' : 'dap');
  if (P > 0) usa(fP, (P * 100) / FERT[fP].P);
  // 2. Calcio soluble (antes del K por si es nitrato de calcio)
  const fCa = op.fuenteCa || (c.hort ? 'nitrato_calcio' : 'yeso');
  if (Ca > 0) usa(fCa, (Ca * 100) / FERT[fCa].Ca);
  // 3. Potasio
  const salino = c.ce && s.ce != null && s.ce > c.ce[0] * 0.75;
  let fK = op.fuenteK && op.fuenteK !== 'auto' ? op.fuenteK : (c.cl || salino ? 'k2so4' : 'kcl');
  if (fK === 'sulpomag' && K > 0) { const kg = Math.min((K * 100) / 22, Mg > 0 ? (Mg * 100) / 18 : Infinity); usa('sulpomag', kg); fK = c.cl || salino ? 'k2so4' : 'kcl'; }
  if (K > 0) usa(fK, (K * 100) / FERT[fK].K);
  // 4. Magnesio
  const fMg = op.fuenteMg || 'kieserita';
  if (Mg > 0) usa(fMg, (Mg * 100) / FERT[fMg].Mg);
  // 5. Azufre: primero sulfato de amonio (sin pasarse de N), luego yeso o azufre
  if (S > 0 && N > 0) { const kg = Math.min((S * 100) / 24, (N * 100) / 21); usa('sulfato_amonio', kg); }
  if (S > 0.5) usa((s.ph ?? 6) > 7.3 ? 'azufre' : 'yeso', (S * 100) / FERT[(s.ph ?? 6) > 7.3 ? 'azufre' : 'yeso'].S);
  // 6. Nitrógeno restante
  const fN = op.fuenteN || ((s.ph ?? 6) > 7.3 ? 'sulfato_amonio' : 'urea');
  if (N > 0) usa(fN, (N * 100) / FERT[fN].N);
  const productos = Object.entries(q).map(([id, kg]) => ({ id, nombre: FERT[id].nombre, kg: r5(kg) || Math.ceil(kg) })).filter((p) => p.kg > 0);
  // Aporte real y diferencias
  const real = { N: 0, P: 0, K: 0, Mg: 0, Ca: 0, S: 0 };
  for (const p of productos) for (const k of Object.keys(real)) real[k] += (FERT[p.id][k] || 0) * p.kg / 100;
  for (const k of Object.keys(real)) real[k] = Math.round(real[k]);
  const avisos = [];
  if (real.N > nec.N * 1.15 + 5) avisos.push(`El fósforo y las demás fuentes ya aportan ${real.N} kg de N (se pedían ${nec.N}). Si quiere evitarlo use superfosfato triple como fuente de P.`);
  return { productos, real, avisos, fuentes: { fP, fK, fN, fCa, fMg } };
}


/* ---------- Alternativa con fórmulas completas del mercado ---------- */
export function alternativasFormula(nec, ctx) {
  const npk = ['N', 'P', 'K'];
  const total = npk.reduce((t, k) => t + nec[k], 0);
  if (!total) return [];
  const alt = [];
  const pais = ctx.d?.pais === 'Colombia' ? 'Colombia' : 'Ecuador';
  for (const id of FORMULAS) {
    const f = FERT[id];
    if (f.paises && !f.paises.includes(pais)) continue;
    if (npk.some((k) => f[k] && !nec[k])) continue; // no meter un nutriente que no hace falta
    const kg = Math.min(...npk.filter((k) => f[k]).map((k) => (nec[k] * 100) / f[k]));
    if (!(kg > 20)) continue;
    const kgR = r5(kg);
    const resto = { ...nec };
    for (const k of Object.keys(resto)) resto[k] = Math.max(0, resto[k] - ((f[k] || 0) * kgR) / 100);
    const comp = formular(resto, ctx);
    const cubre = npk.reduce((t, k) => t + Math.min(nec[k], ((f[k] || 0) * kgR) / 100), 0) / total;
    const productos = [{ id, nombre: f.nombre, kg: kgR }, ...comp.productos.filter((p) => p.kg >= 10)];
    alt.push({ id, nombre: f.nombre, kg: kgR, cubre: Math.round(cubre * 100), productos, totalKg: productos.reduce((t, p) => t + p.kg, 0) });
  }
  return alt.sort((a, b) => b.cubre - a.cubre || a.totalKg - b.totalKg).slice(0, 3);
}

/* ---------- Fraccionamiento ---------- */
const CLAVE_FR = { N: 'N', P: 'P', K: 'K', Mg: 'O', Ca: 'O', S: 'O' };
const motorDe = (id) => { const f = FERT[id]; if (id === 'urea' || id === 'nitrato_amonio') return 'N'; if (f.P) return 'P'; if (f.K) return 'K'; if (f.Mg || f.Ca) return 'O'; if (f.S) return 'O'; if (f.N) return 'N'; return 'O'; };
export function fraccionar(formula, { c, d }, textura) {
  let fr = c.fr;
  const nombresN = ['urea', 'nitrato_amonio'];
  if (textura?.grupo === 'gruesa' && fr.length <= 3 && !c.perenne) {
    // En arenas se agrega un reparto más de N y K
    fr = [...fr.slice(0, -1), { ...fr[fr.length - 1], N: fr[fr.length - 1].N / 2, K: fr[fr.length - 1].K / 2, e: `${fr[fr.length - 1].e} (1.ª mitad)` }, { e: '15 días después (2.ª mitad, suelo arenoso)', N: fr[fr.length - 1].N / 2, P: 0, K: fr[fr.length - 1].K / 2, O: 0 }];
  }
  const fijos = formula.productos.filter((p) => !nombresN.includes(p.id));
  const nTotal = formula.real.N;
  const apps = fr.map((a) => {
    const items = fijos.map((p) => ({ id: p.id, nombre: p.nombre, kg: (p.kg * (a[motorDe(p.id)] || 0)) / 100 }));
    const nFijo = items.reduce((t, it) => t + ((FERT[it.id].N || 0) * it.kg) / 100, 0);
    const nMeta = (nTotal * a.N) / 100;
    const fuenteN = formula.productos.find((p) => nombresN.includes(p.id));
    if (fuenteN) items.push({ id: fuenteN.id, nombre: fuenteN.nombre, kg: (Math.max(0, nMeta - nFijo) * 100) / FERT[fuenteN.id].N });
    const lista = items.filter((it) => it.kg >= 0.5).map((it) => ({ ...it, kg: Math.round(it.kg), gPlanta: d.dens ? Math.round((it.kg * 1000) / d.dens) : null }));
    const total = lista.reduce((t, it) => t + it.kg, 0);
    return { etapa: a.e, dia: a.d ?? null, sem: a.sem ?? null, items: lista, total, gPlanta: d.dens ? Math.round((total * 1000) / d.dens) : null, nutr: { N: a.N, P: a.P, K: a.K } };
  });
  return apps;
}

/* ---------- Foliar ---------- */
export function interpretarFoliar({ f, c }) {
  const filas = [];
  for (const n of Object.keys(c.foliar)) {
    const v = f[n]; if (v == null) continue;
    const [a, b] = c.foliar[n];
    const ref = (a + b) / 2;
    const dop = Math.round((v / ref - 1) * 100);
    const cod = v < a * 0.75 ? 'def' : v < a ? 'bajo' : v <= b ? 'ok' : v <= b * 1.5 ? 'alto' : 'exceso';
    const etiqueta = { def: 'Deficiente', bajo: 'Bajo (deficiencia oculta)', ok: 'Suficiente', alto: 'Alto', exceso: 'Excesivo' }[cod];
    filas.push({ n, nombre: NUTRIENTES[n], valor: v, unidad: ['Fe', 'Mn', 'Zn', 'Cu', 'B'].includes(n) ? 'mg/kg' : '%', rango: [a, b], dop, cod, etiqueta });
  }
  const orden = [...filas].sort((x, y) => x.dop - y.dop);
  const limitantes = orden.filter((x) => x.cod === 'def' || x.cod === 'bajo');
  const ibk = filas.length ? Math.round(filas.reduce((t, x) => t + Math.abs(x.dop), 0) / filas.length) : null;
  // Relaciones en la hoja frente a la relación óptima del cultivo
  const rel = [];
  const par = (x, y, texto) => {
    if (f[x] == null || f[y] == null || !f[y]) return;
    const opt = mid(c.foliar[x]) / mid(c.foliar[y]);
    const v = f[x] / f[y];
    const desv = (v / opt - 1) * 100;
    rel.push({ nombre: `${x}/${y}`, valor: r2(v), optimo: r2(opt), estado: desv > 35 ? 'Alto' : desv < -35 ? 'Bajo' : 'Adecuado', texto: desv > 35 ? texto[0] : desv < -35 ? texto[1] : 'Equilibrada.' });
  };
  par('N', 'S', ['Falta azufre para aprovechar el nitrógeno (proteínas): agregar S.', 'Nitrógeno bajo respecto al azufre.']);
  par('N', 'K', ['Exceso de N respecto a K: más follaje y menos llenado, más plagas y enfermedades.', 'Potasio alto respecto al N.']);
  par('K', 'Mg', ['Potasio desplaza al magnesio: reforzar Mg.', 'Magnesio alto respecto a K: reforzar K.']);
  par('K', 'Ca', ['Potasio compite con el calcio: vigilar firmeza y desórdenes por Ca.', 'Calcio alto respecto a K.']);
  par('Fe', 'Mn', ['Hierro alto respecto al Mn: posible deficiencia de Mn.', 'Manganeso alto respecto al Fe: posible clorosis férrica inducida por Mn (suelos ácidos).']);
  return { filas, orden, limitantes, ibk, relaciones: rel };
}

/* ---------- Diagnóstico integrado suelo + hoja ---------- */
const SUELO_DE = { N: 'mo', P: 'p', K: 'k', Ca: 'ca', Mg: 'mg', S: 's', Fe: 'fe', Mn: 'mn', Zn: 'zn', Cu: 'cu', B: 'b' };
export function integrar(sueloI, foliarI) {
  const out = [];
  for (const h of foliarI.filas) {
    const fs = sueloI.filas.find((x) => x.clave === SUELO_DE[h.n]);
    const ns = fs?.nivel;
    const hojaBaja = h.cod === 'def' || h.cod === 'bajo';
    const hojaAlta = h.cod === 'alto' || h.cod === 'exceso';
    let dx; let accion; let grav;
    if (hojaBaja && ns != null && ns <= 1) { dx = 'Deficiencia confirmada (suelo y hoja bajos)'; accion = 'Corregir al suelo con el programa y dar foliares de rescate mientras actúa.'; grav = 3; }
    else if (hojaBaja && ns != null && ns >= 2) { dx = 'Problema de absorción: el suelo tiene, la planta no lo toma'; accion = `Revisar: ${ANTAGONISMOS[h.n]}. Corregir por vía foliar; subir la dosis al suelo no resuelve.`; grav = 3; }
    else if (hojaBaja) { dx = 'Hoja baja (sin dato de suelo para comparar)'; accion = 'Aplicar foliar y confirmar con análisis de suelo.'; grav = 2; }
    else if (h.cod === 'ok' && ns != null && ns <= 1) { dx = 'La planta compensa, pero la reserva del suelo es baja'; accion = 'Mantener la fertilización al suelo para no caer en deficiencia en el próximo ciclo.'; grav = 1; }
    else if (hojaAlta && ns != null && ns >= 3) { dx = 'Exceso en hoja y suelo'; accion = 'Reducir o suspender este nutriente y vigilar los que compiten con él.'; grav = 2; }
    else if (hojaAlta) { dx = 'Contenido alto en hoja'; accion = h.n === 'Cu' || h.n === 'Mn' || h.n === 'Fe' || h.n === 'Zn' ? 'Puede ser residuo de fungicidas o polvo: lavar la muestra la próxima vez. No aplicar más.' : 'No aplicar más de este nutriente en este ciclo.'; grav = 1; }
    else { dx = 'Equilibrado'; accion = 'Mantener.'; grav = 0; }
    out.push({ n: h.n, nombre: h.nombre, hoja: h.etiqueta, suelo: fs ? fs.etiqueta : '—', dx, accion, grav });
  }
  return out.sort((a, b) => b.grav - a.grav);
}

/* ---------- Programa foliar ---------- */
export function programaFoliar(ctx, sueloI, foliarI) {
  const { s, d, c } = ctx;
  const P = PERFILES[d.metodo];
  const pedir = new Map();
  for (const h of foliarI.limitantes) pedir.set(h.n, h.cod === 'def' ? 'Deficiente en hoja' : 'Bajo en hoja');
  // Sin análisis foliar: prevenir micronutrientes bajos en el suelo o bloqueados por el pH
  const nivelS = (k) => nivel(s[k], P[k]);
  for (const [n, k] of [['Zn', 'zn'], ['B', 'b'], ['Mn', 'mn'], ['Fe', 'fe'], ['Cu', 'cu']]) {
    const nv = nivelS(k);
    if (!pedir.has(n) && nv != null && nv <= 1) pedir.set(n, `${NIVELES[nv]} en el suelo`);
  }
  if ((s.ph ?? 0) > 7.5) for (const n of ['Fe', 'Mn', 'Zn']) if (!pedir.has(n)) pedir.set(n, 'pH alto: baja disponibilidad');
  if (['brocoli', 'frejol', 'soya', 'arveja'].includes(c.id) && (s.ph ?? 7) < 5.8) pedir.set('Mo', 'Suelo ácido: el molibdeno se bloquea (nodulación / cola de látigo)');
  const lista = [];
  for (const [n, por] of pedir) {
    if (n === 'Mo') { lista.push({ n, nombre: 'Molibdeno', por, prod: 'Molibdato de sodio (39% Mo)', dosis: '0,25–0,5 g/L', tanque: '50–100 g por 200 L', apps: '1–2 aplicaciones antes de floración', nota: '' }); continue; }
    const fo = FOLIAR[n]; if (!fo) continue;
    const g200 = fo.max * 200 >= 1000 ? `${String(r1(fo.min * 0.2)).replace('.', ',')}–${String(r1(fo.max * 0.2)).replace('.', ',')} kg por tanque de 200 L` : `${r1(fo.min * 200)}–${r1(fo.max * 200)} g por tanque de 200 L`;
    const urgente = foliarI.filas.find((x) => x.n === n)?.cod === 'def';
    lista.push({ n, nombre: NUTRIENTES[n], por, prod: fo.prod, dosis: `${String(fo.min).replace('.', ',')}–${String(fo.max).replace('.', ',')} ${fo.u}`, tanque: g200, apps: urgente ? '3 aplicaciones cada 10–15 días' : '2 aplicaciones cada 15–21 días', nota: fo.nota });
  }
  return lista;
}


/* ---------- Índice de fertilidad FertiLab (0–100) y factor más limitante (ley del mínimo) ---------- */
const PUNTAJE_NIVEL = [25, 60, 100, 90, 70];
export function indiceFertilidad({ s, c }, suelo) {
  const comp = [];
  const add = (nombre, puntaje, peso) => comp.push({ nombre, puntaje: Math.round(lim(puntaje, 0, 100)), peso });
  if (s.ph != null) add('pH', 100 - 50 * Math.max(0, c.ph[0] - s.ph, s.ph - c.ph[1]), 2);
  if (suelo.satAl != null) add('Aluminio', suelo.satAl > c.alMax ? 100 - 2.5 * (suelo.satAl - c.alMax) : 100, 1.5);
  const pesos = { mo: 1, p: 1.5, k: 1.5, ca: 1, mg: 1, s: 0.5, zn: 0.5, b: 0.5, cu: 0.3, mn: 0.3, fe: 0.3 };
  for (const f of suelo.filas) {
    if (pesos[f.clave] == null || f.nivel == null) continue;
    const pt = f.clave === 'mo' ? [40, 70, 100, 100, 90][f.nivel] : PUNTAJE_NIVEL[f.nivel];
    add(f.nombre.replace(/ \(.+\)/, ''), pt, pesos[f.clave]);
  }
  if (s.ce != null && c.ce) add('Salinidad', 100 - Math.max(0, c.ce[1] * (s.ce - c.ce[0])), 1);
  if (suelo.psi != null) add('Sodio', suelo.psi > 15 ? 30 : suelo.psi > 7 ? 70 : 100, 1);
  for (const r of suelo.relaciones) add(`Relación ${r.nombre}`, r.estado === 'Adecuado' ? 100 : 65, 0.5);
  if (comp.length < 3) return null;
  const pt = comp.reduce((t, x) => t + x.puntaje * x.peso, 0) / comp.reduce((t, x) => t + x.peso, 0);
  const minimo = [...comp].sort((a, b) => a.puntaje - b.puntaje)[0];
  const v = Math.round(pt);
  return { valor: v, clase: v >= 85 ? 'Alta' : v >= 70 ? 'Media-alta' : v >= 50 ? 'Media' : v >= 30 ? 'Baja' : 'Muy baja', limitante: minimo.puntaje < 90 ? minimo : null, componentes: comp };
}

/* ---------- Metas medibles para el próximo análisis ---------- */
export function metas({ s, c, d }, suelo, foliar) {
  const P = PERFILES[d.metodo];
  const out = [];
  const coma = (x) => String(x).replace('.', ',');
  if (s.ph != null && s.ph < c.ph[0]) out.push({ que: 'pH', hoy: coma(s.ph), meta: `≥ ${coma(c.ph[0])}` });
  if (s.ph != null && s.ph > c.ph[1]) out.push({ que: 'pH', hoy: coma(s.ph), meta: `≤ ${coma(c.ph[1])} (alrededor de la raíz)` });
  if (suelo.satAl != null && suelo.satAl > c.alMax) out.push({ que: 'Saturación de aluminio', hoy: `${coma(suelo.satAl)}%`, meta: `< ${c.alMax}%` });
  const u = { p: 'ppm', s: 'ppm', k: 'cmol/kg', ca: 'cmol/kg', mg: 'cmol/kg', zn: 'ppm', cu: 'ppm', fe: 'ppm', mn: 'ppm', b: 'ppm' };
  for (const f of suelo.filas) if (u[f.clave] && f.nivel != null && f.nivel <= 1) out.push({ que: f.nombre, hoy: `${coma(f.valor)} ${f.unidad}`, meta: `≥ ${coma(P[f.clave][1])} ${u[f.clave]} (nivel medio)` });
  for (const r of suelo.relaciones) if (r.estado !== 'Adecuado') out.push({ que: `Relación ${r.nombre}`, hoy: coma(r.valor), meta: r.ideal.replace('–', ' a ') });
  if (suelo.psi != null && suelo.psi > 7) out.push({ que: 'Sodio intercambiable (PSI)', hoy: `${coma(suelo.psi)}%`, meta: '< 7%' });
  if (s.ce != null && c.ce && s.ce > c.ce[0]) out.push({ que: 'Conductividad eléctrica', hoy: `${coma(s.ce)} dS/m`, meta: `< ${coma(c.ce[0])} dS/m` });
  for (const h of foliar.limitantes) out.push({ que: `${h.nombre} en hoja`, hoy: `${coma(h.valor)} ${h.unidad}`, meta: `${coma(h.rango[0])} a ${coma(h.rango[1])} ${h.unidad}` });
  return out;
}

/* ---------- Plan de manejo nutricional: calendario con fechas ---------- */
const sumar = (iso, dias) => { const t = new Date(`${iso}T12:00:00Z`); t.setUTCDate(t.getUTCDate() + Math.round(dias)); return t.toISOString().slice(0, 10); };
export function calendario(ctx, { enm, plan, foliares, micros, san = null }) {
  const { c, d } = ctx;
  const inicio = /^\d{4}-\d{2}-\d{2}$/.test(d.inicio || '') ? d.inicio : /^\d{4}-\d{2}-\d{2}$/.test(d.fecha || '') ? sumar(d.fecha, 30) : new Date().toISOString().slice(0, 10);
  const ev = [];
  const e = (dias, tipo, titulo, detalle = []) => ev.push({ dias, fecha: sumar(inicio, dias), tipo, titulo, detalle });
  const ciclo = c.perenne ? 365 : (c.ciclo || 120);
  for (const x of enm.lista) {
    if (x.tipo === 'cal') e(c.perenne ? -30 : -45, 'enmienda', `Encalado: ${String(x.tha).replace('.', ',')} t/ha de ${x.producto.toLowerCase()}`, [x.cuando]);
    if (x.tipo === 'yeso') e(c.perenne ? -20 : -30, 'enmienda', `Yeso agrícola: ${String(x.tha).replace('.', ',')} t/ha`, [x.cuando]);
    if (x.tipo === 'nota') e(-15, 'enmienda', x.producto, [x.cuando]);
  }
  const dias = c.fr.map((a) => a.d ?? 0);
  plan.forEach((a, i) => {
    const di = dias[i] ?? (dias[dias.length - 1] + 15);
    const det = a.items.map((it) => `${it.nombre}: ${it.kg} kg/ha${it.gPlanta != null ? ` (${it.gPlanta} g/planta)` : ''}`);
    if (i === 0 && micros.length) det.push(...micros.map((m) => `${m.nombre}: ${m.kg} kg/ha`));
    e(di, 'suelo', `Fertilización ${i + 1}: ${a.etapa}`, det);
  });
  if (san) for (const et of san.etapas) {
    const det = et.opciones.filter((x) => x.mejor || x.origen === 'abq').map((x) => `${x.origen === 'abq' ? `Agro Biolquim · ${x.nombre}` : x.m}: ${x.uso}${x.mejor ? ' (la mejor)' : ''}`);
    e(et.d ?? ciclo, 'sanidad', `Sanidad: ${et.labor}`, det);
  }
  if (c.fr === undefined || c.id === 'pasto') e(40, 'suelo', 'Repetir la misma dosis después de cada pastoreo', ['Ajustar a la frecuencia real de pastoreo (30–45 días).']);
  // Foliares: se reparten desde el día 20 (anuales) o 15 (perennes); el calcio nunca va con sulfatos ni fosfatos
  const ini = c.perenne ? 15 : 20;
  const porDia = new Map();
  for (const f of foliares) {
    const n = /3 aplic/.test(f.apps) ? 3 : /1–2/.test(f.apps) ? 2 : 2;
    const paso = /10–15/.test(f.apps) ? 12 : 18;
    for (let k = 0; k < n; k++) {
      const dd = Math.min(ini + k * paso + (f.n === 'Ca' ? 3 : 0), ciclo - 15);
      if (!porDia.has(dd)) porDia.set(dd, []);
      porDia.get(dd).push(`${f.nombre}: ${f.prod.split(' (')[0]} ${f.dosis}`);
    }
  }
  for (const [dd, lista] of [...porDia].sort((a, b) => a[0] - b[0])) e(dd, 'foliar', `Aplicación foliar (${lista.length} nutriente${lista.length > 1 ? 's' : ''})`, lista);
  e(c.perenne ? 150 : Math.round(ciclo * 0.45), 'monitoreo', 'Muestreo foliar de control', [c.hoja, 'Ingrese el resultado en FertiLab para ver si el plan está funcionando.']);
  if (enm.lista.some((x) => x.tipo === 'cal')) e(c.perenne ? 150 : 90, 'monitoreo', 'Verificar pH y aluminio después del encalado', ['Muestra de suelo 0–20 cm en 3 a 5 puntos.']);
  e(c.perenne ? 365 : ciclo + 15, 'monitoreo', 'Nuevo análisis de suelo', [c.perenne ? 'Mismo lote, misma época y profundidad que este análisis.' : 'Después de la cosecha y antes de la próxima siembra.']);
  return { inicio, eventos: ev.sort((a, b) => a.dias - b.dias) };
}

/* ---------- Análisis completo ---------- */
export function analizar(entrada) {
  const ctx = normalizar(entrada);
  const calidad = validar(ctx);
  const suelo = interpretarSuelo(ctx);
  const hayFoliar = Object.values(ctx.f).some((v) => v != null);
  const foliar = hayFoliar ? interpretarFoliar(ctx) : { filas: [], orden: [], limitantes: [], ibk: null, relaciones: [] };
  const enm = enmiendas(ctx, suelo);
  const nec = necesidades(ctx, suelo, enm, foliar);
  const formula = formular(nec.kg, ctx);
  const micros = microsSuelo(ctx);
  const plan = fraccionar(formula, ctx, suelo.textura);
  const integrado = hayFoliar ? integrar(suelo, foliar) : [];
  const foliares = programaFoliar(ctx, suelo, foliar);
  const alternativas = alternativasFormula(nec.kg, ctx);
  const indice = indiceFertilidad(ctx, suelo);
  const resumen = resumir({ ctx, suelo, foliar, enm, nec, formula, integrado, calidad, micros, indice });
  const san = sanidad(ctx, ctx.d.pais, { suelo, enm, foliar });
  const cal = calendario(ctx, { enm, plan, foliares, micros, san });
  const R = { ctx: { datos: ctx.d, cultivo: { id: ctx.c.id, nombre: ctx.c.nombre, unidad: ctx.c.unidad, ref: ctx.c.ref, hoja: ctx.c.hoja, notas: ctx.c.notas, perenne: ctx.c.perenne } }, calidad, suelo, foliar, enmiendas: enm, necesidad: nec, formula, micros, plan, integrado, foliares, resumen, indice, metas: metas(ctx, suelo, foliar), calendario: cal, alternativas };
  R.complementos = complementos(R, ctx);
  R.mercado = moleculas(R, ctx, ctx.d.pais);
  R.sanidad = san;
  R.futureco = futureco(R, ctx, ctx.d.pais);
  R.programaFut = programaFutureco(R, ctx, ctx.d.pais);
  return R;
}

function resumir({ ctx, suelo, foliar, enm, nec, formula, integrado, calidad, micros, indice }) {
  const pts = [];
  if (indice) pts.push(`Índice de fertilidad FertiLab: ${indice.valor}/100 (${indice.clase.toLowerCase()})${indice.limitante ? `; el factor que más limita es ${indice.limitante.nombre.toLowerCase()}` : ''}.`);
  const errores = calidad.filter((x) => x.tipo === 'error').length;
  if (errores) pts.push(`⚠️ Antes de aplicar, revise ${errores === 1 ? 'este dato' : `estos ${errores} datos`} (ver «Control de calidad»): ${calidad.filter((x) => x.tipo === 'error').map((x) => x.texto.split(':')[0].split('. ')[0]).join('; ')}.`);
  const lim = suelo.filas.filter((x) => x.nivel != null && x.nivel <= 1 && !['al', 'na', 'ce', 'ph', 'cice'].includes(x.clave)).map((x) => x.nombre.replace(/ \(.+\)/, ''));
  if (suelo.filas.find((x) => x.clave === 'ph')) pts.push(`pH ${ctx.s.ph} (${suelo.filas.find((x) => x.clave === 'ph').etiqueta.toLowerCase()}).`);
  if (suelo.satAl != null && suelo.satAl > ctx.c.alMax) pts.push(`Aluminio tóxico: ${suelo.satAl}% de saturación (tolera ${ctx.c.alMax}%).`);
  if (lim.length) pts.push(`Suelo bajo en: ${lim.join(', ')}.`);
  const cal = enm.lista.find((e) => e.tipo === 'cal');
  if (cal) pts.push(`Encalar con ${String(cal.tha).replace('.', ',')} t/ha de ${cal.producto.toLowerCase()}.`);
  const yeso = enm.lista.find((e) => e.tipo === 'yeso');
  if (yeso) pts.push(`Aplicar ${String(yeso.tha).replace('.', ',')} t/ha de yeso agrícola.`);
  const k = nec.kg;
  pts.push(`Necesidad: ${k.N} N – ${k.P} P₂O₅ – ${k.K} K₂O – ${k.Mg} MgO – ${k.Ca} CaO – ${k.S} S (kg/ha) para ${ctx.d.rend} ${ctx.c.unidad}.`);
  if (micros.length) pts.push(`Micronutrientes al suelo: ${micros.map((m) => `${m.kg} kg/ha de ${m.nombre.split(' (')[0].toLowerCase()}`).join(', ')}.`);
  if (foliar.limitantes.length) pts.push(`Hoja: limita ${foliar.limitantes.map((x) => x.nombre.toLowerCase()).join(' > ')}.`);
  const absor = integrado.filter((x) => x.dx.startsWith('Problema de absorción'));
  if (absor.length) pts.push(`Problema de absorción (no de dosis) en: ${absor.map((x) => x.nombre.toLowerCase()).join(', ')}.`);
  return pts;
}

export { NIVELES };
