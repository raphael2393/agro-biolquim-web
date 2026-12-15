/* FertiLab — mejores moléculas (fuentes de nutrientes) disponibles en el mercado de Ecuador y Colombia.
   Para cada necesidad del análisis se ordenan las moléculas de la más eficiente a la más económica.
   Los ejemplos comerciales son orientativos: confirme el registro vigente (Agrocalidad en Ecuador, ICA en Colombia)
   y la disponibilidad en su zona antes de recomendarlos. */

export const PAISES = {
  Ecuador: { bandera: '🇪🇨', titulo: 'Químicos ecuatorianos', registro: 'Agrocalidad', donde: 'almacenes agropecuarios y distribuidores de fertilizantes del país (por ejemplo Agripac, Fertisa, Ecuaquímica o Delcorp)' },
  Colombia: { bandera: '🇨🇴', titulo: 'Químicos colombianos', registro: 'ICA', donde: 'almacenes agropecuarios y casas de fertilizantes del país (por ejemplo Yara Colombia, Monómeros, Colinagro o Microfertiza)' },
};

/* m: molécula · v: ventaja · o: cuidado · ej: ejemplos comerciales por país (EC, CO; si falta, sirve para ambos). */
const M = {
  N: [
    { m: 'Urea con inhibidor de ureasa (NBPT)', v: 'Pierde mucho menos amoníaco al aire cuando no se puede tapar o incorporar.', o: 'Cuesta algo más que la urea común.', ej: { EC: 'Urea con NBPT (varias marcas)', CO: 'Urea con NBPT (varias marcas)' } },
    { m: 'Nitrato de amonio cálcico (CAN 27%)', v: 'Sin pérdidas por volatilización; aporta Ca; ideal en clima frío y suelos alcalinos.', o: 'Menos N por saco.', ej: { EC: 'YaraBela (Yara)', CO: 'YaraBela (Yara)' } },
    { m: 'Sulfato de amonio (21% N, 24% S)', v: 'Aporta azufre y acidifica: la mejor fuente de N en suelos alcalinos.', o: 'Acidifica: evitar en suelos muy ácidos sin encalar.' },
    { m: 'Urea perlada (46% N)', v: 'La fuente más barata por kg de N.', o: 'Tapar o incorporar; nunca con cal.' },
  ],
  Nfol: [
    { m: 'Urea bajo biuret (< 0,3% biuret)', v: 'Rápida y económica por vía foliar.', o: 'No pasar de 10 g/L en plantas jóvenes.' },
    { m: 'Aminoácidos libres de hidrólisis enzimática', v: 'Aportan N y ayudan a salir del estrés (frío, sequía, fitotoxicidad).', o: 'Más caros por unidad de N.' },
  ],
  P: [
    { m: 'Fosfato monoamónico MAP (11-52-0)', v: 'Más P por saco y menos daño a la semilla; la mejor opción en suelos con pH mayor de 7.', o: '' },
    { m: 'Fosfatos con azufre y zinc en el mismo gránulo', v: 'Reparte P, S y Zn de forma pareja; útil en suelos que fijan P.', o: 'Consultar disponibilidad.', ej: { EC: 'MicroEssentials SZ (Mosaic)', CO: 'MicroEssentials SZ (Mosaic)' } },
    { m: 'Fosfato diamónico DAP (18-46-0)', v: 'El más disponible y económico.', o: 'No ponerlo en contacto con la semilla; en suelos alcalinos pierde amoníaco.' },
    { m: 'Superfosfato triple (0-46-0)', v: 'Sin N y con calcio; bueno en suelos de ceniza volcánica mezclado con materia orgánica.', o: '' },
  ],
  Pfol: [
    { m: 'Fosfato monopotásico MKP (0-52-34)', v: 'P y K de máxima pureza, sin cloro ni sodio.', o: 'No mezclar con calcio.', ej: { EC: 'Haifa MKP, Krista MKP (Yara)', CO: 'Haifa MKP, Krista MKP (Yara)' } },
    { m: 'MAP técnico soluble (12-61-0)', v: 'P soluble más barato.', o: 'No mezclar con calcio.' },
  ],
  K: [
    { m: 'Cloruro de potasio (0-0-60)', v: 'El más barato por kg de K₂O.', o: 'No usar en cultivos sensibles al cloro ni en suelos salinos.' },
    { m: 'Sulfato de potasio (0-0-50-18S)', v: 'Sin cloro, aporta azufre: para papa, fresa, aguacate, cebolla, flores y suelos salinos.', o: 'Más caro.' },
    { m: 'Sulfato doble de potasio y magnesio (K, Mg y S)', v: 'Corrige a la vez K, Mg y S, sin cloro.', o: '', ej: { EC: 'Patentkali (K+S), Sulpomag', CO: 'Patentkali (K+S), Sulpomag' } },
  ],
  Kfol: [
    { m: 'Nitrato de potasio soluble (13-0-46)', v: 'K y N de rápida absorción; el estándar en llenado de fruto.', o: '', ej: { EC: 'Ultrasol K (SQM), Haifa Multi-K, Krista K (Yara)', CO: 'Ultrasol K (SQM), Haifa Multi-K, Krista K (Yara)' } },
    { m: 'Fosfato monopotásico MKP (0-52-34)', v: 'Cuando falta P y K a la vez (floración).', o: 'No mezclar con calcio.' },
    { m: 'Sulfato de potasio soluble', v: 'Sin nitrógeno: para el final del llenado (no estimula follaje).', o: '', ej: { EC: 'SoluPotasse (Tessenderlo)', CO: 'SoluPotasse (Tessenderlo)' } },
  ],
  Mg: [
    { m: 'Kieserita (sulfato de magnesio monohidratado)', v: 'Mg y S solubles al suelo, efecto rápido.', o: '', ej: { EC: 'ESTA Kieserit (K+S)', CO: 'ESTA Kieserit (K+S)' } },
    { m: 'Cal dolomita', v: 'Corrige acidez y aporta Mg barato.', o: 'Lenta: actúa en meses.' },
  ],
  Mgfol: [
    { m: 'Nitrato de magnesio', v: 'La forma foliar de Mg más rápida y menos fitotóxica.', o: '', ej: { EC: 'Haifa Magnisal', CO: 'Haifa Magnisal' } },
    { m: 'Sulfato de magnesio heptahidratado (sal de Epsom)', v: 'Económico y compatible con casi todo.', o: '', ej: { EC: 'Krista MgS (Yara)', CO: 'Krista MgS (Yara)' } },
  ],
  Ca: [
    { m: 'Yeso agrícola (sulfato de calcio)', v: 'Aporta Ca y S sin subir el pH; baja el Al del subsuelo.', o: '' },
    { m: 'Nitrato de calcio soluble', v: 'Ca soluble para fertirriego en hortalizas y flores.', o: 'Nunca con sulfatos ni fosfatos en el mismo tanque.', ej: { EC: 'YaraLiva Calcinit, Haifa Cal', CO: 'YaraLiva Calcinit, Haifa Cal' } },
  ],
  Cafol: [
    { m: 'Nitrato de calcio con boro', v: 'Calcio y boro juntos para cuaje y firmeza.', o: '', ej: { EC: 'YaraLiva Nitrabor', CO: 'YaraLiva Nitrabor' } },
    { m: 'Cloruro de calcio de grado foliar', v: 'Más calcio por litro, el más eficaz contra la pudrición apical y el bitter pit.', o: 'Contiene cloro: no en horas de calor.', ej: { EC: 'YaraVita Stopit', CO: 'YaraVita Stopit' } },
    { m: 'Calcio complejado con aminoácidos', v: 'Buena penetración y menor riesgo de quemadura.', o: 'Más caro por unidad de Ca.' },
  ],
  S: [
    { m: 'Sulfato de amonio', v: 'S y N; acidificante.', o: '' },
    { m: 'Yeso agrícola', v: 'S y Ca sin cambiar el pH.', o: '' },
    { m: 'Azufre elemental (90%)', v: 'Libera S despacio y baja el pH en suelos alcalinos.', o: 'Tarda 2 a 4 meses.' },
  ],
  Zn: [
    { m: 'Óxido de zinc en suspensión concentrada (≈ 700 g/L)', v: 'Más zinc por litro, larga duración en la hoja y poco riesgo de quemadura.', o: '', ej: { EC: 'YaraVita Zintrac', CO: 'YaraVita Zintrac' } },
    { m: 'Zinc quelatado con EDTA (14–15% Zn)', v: 'Absorción rápida y compatible con la mayoría de mezclas.', o: '', ej: { EC: 'Rexolin Zn y otros quelatos EDTA', CO: 'Rexolin Zn y otros quelatos EDTA' } },
    { m: 'Sulfato de zinc monohidratado (35% Zn)', v: 'El más barato; también sirve al suelo (10–25 kg/ha).', o: 'Puede quemar: agregar la mitad de su peso de urea.' },
  ],
  B: [
    { m: 'Boroetanolamina (B líquido 10–15%)', v: 'Entra y se mueve mejor en la planta, con menor riesgo de toxicidad.', o: '', ej: { EC: 'YaraVita Bortrac', CO: 'YaraVita Bortrac' } },
    { m: 'Octaborato de sodio tetrahidratado (20,5% B)', v: 'Muy soluble; sirve foliar y en fertirriego.', o: '', ej: { EC: 'Solubor (U.S. Borax)', CO: 'Solubor (U.S. Borax)' } },
    { m: 'Ácido bórico (17% B)', v: 'Económico.', o: 'Acidifica el caldo; nunca más de 2 g/L.' },
    { m: 'Bórax o ulexita al suelo (10–15% B)', v: 'Corrección de fondo de 1 a 2 kg de B/ha.', o: 'Repartir parejo: el exceso es tóxico.' },
  ],
  Fe: [
    { m: 'Quelato de hierro EDDHA (6% Fe)', v: 'El único que se mantiene en suelos alcalinos (pH 7–9): al suelo o en fertirriego.', o: 'Caro; no sirve foliar.', ej: { EC: 'Sequestrene 138 Fe y otros EDDHA', CO: 'Sequestrene 138 Fe y otros EDDHA' } },
    { m: 'Quelato de hierro DTPA (11% Fe)', v: 'Estable hasta pH 7,5; foliar o fertirriego.', o: '' },
    { m: 'Quelato de hierro EDTA (13% Fe)', v: 'Foliar en suelos ácidos o neutros.', o: 'Pierde eficacia con pH mayor de 6,5.' },
  ],
  Mn: [
    { m: 'Carbonato de manganeso en suspensión', v: 'Alta concentración y residualidad en la hoja.', o: '', ej: { EC: 'YaraVita Mantrac', CO: 'YaraVita Mantrac' } },
    { m: 'Manganeso quelatado con EDTA', v: 'Rápido y compatible.', o: '' },
    { m: 'Sulfato de manganeso (31% Mn)', v: 'Económico.', o: '' },
  ],
  Cu: [
    { m: 'Cobre quelatado con EDTA', v: 'Nutrición sin riesgo de quemadura.', o: '' },
    { m: 'Sulfato de cobre pentahidratado (25% Cu)', v: 'Económico; también al suelo (5–10 kg/ha).', o: 'Margen estrecho: no repetir más de 2 veces.' },
  ],
  Mo: [
    { m: 'Molibdato de sodio (39% Mo)', v: 'Pocos gramos por hectárea; clave en leguminosas y crucíferas en suelos ácidos.', o: '' },
  ],
  cal: [
    { m: 'Cal dolomita (CaCO₃·MgCO₃)', v: 'Neutraliza acidez y aporta Mg: la mejor si el Mg está bajo.', o: 'Lenta.' },
    { m: 'Carbonato de calcio (calcita)', v: 'Neutraliza acidez cuando el Mg está bien.', o: '' },
    { m: 'Cal hidratada', v: 'Efecto rápido.', o: 'Cáustica: no aplicar sobre el cultivo; más cara.' },
  ],
  organico: [
    { m: 'Ácidos húmicos y fúlvicos de leonardita', v: 'Mejoran la retención de nutrientes, la raíz y la eficiencia del fertilizante.', o: 'No reemplazan a la materia orgánica: la complementan.' },
    { m: 'Compost o bocashi maduro (2–5 t/ha)', v: 'Sube la materia orgánica de verdad y alimenta la vida del suelo.', o: 'Debe estar bien descompuesto.' },
  ],
};

const FOLIAR_DE = { N: 'Nfol', P: 'Pfol', K: 'Kfol', Mg: 'Mgfol', Ca: 'Cafol', S: 'S', Fe: 'Fe', Mn: 'Mn', Zn: 'Zn', Cu: 'Cu', B: 'B', Mo: 'Mo' };
const NOMBRE = { N: 'Nitrógeno', P: 'Fósforo', K: 'Potasio', Mg: 'Magnesio', Ca: 'Calcio', S: 'Azufre', Fe: 'Hierro', Mn: 'Manganeso', Zn: 'Zinc', Cu: 'Cobre', B: 'Boro', Mo: 'Molibdeno' };

/* Grupos de necesidad que sale del análisis, cada uno con sus mejores moléculas para el país elegido. */
export function moleculas(R, ctx, pais = 'Ecuador') {
  const cod = pais === 'Colombia' ? 'CO' : 'EC';
  const grupos = [];
  const usados = new Set();
  const add = (clave, titulo, motivo, filtro = () => true) => {
    if (usados.has(clave) || !M[clave]) return; usados.add(clave);
    const ops = M[clave].filter(filtro).slice(0, 3).map((x, i) => ({ puesto: i + 1, molecula: x.m, ventaja: x.v, cuidado: x.o, ejemplo: x.ej?.[cod] || '' }));
    grupos.push({ clave, titulo, motivo, opciones: ops });
  };
  const { s, c } = ctx;
  const alcalino = (s.ph ?? 6) > 7.3;
  const salino = (s.ce != null && ((c.ce && s.ce > c.ce[0]) || s.ce > 2));
  // Enmiendas
  const cal = R.enmiendas.lista.find((e) => e.tipo === 'cal');
  if (cal) add('cal', 'Encalado', `Se necesitan ${String(cal.tha).replace('.', ',')} t/ha para corregir la acidez (recomendado: ${cal.producto.toLowerCase()}).`);
  const fila = (k) => R.suelo.filas.find((f) => f.clave === k);
  const absorcion = R.integrado.some((x) => x.dx.startsWith('Problema de absorción'));
  if ((fila('mo')?.nivel ?? 2) <= 1 || absorcion) add('organico', 'Materia orgánica y raíz', absorcion ? 'Hay nutrientes que el suelo tiene pero la planta no toma.' : 'La materia orgánica está baja.');
  // Programa al suelo
  const k = R.necesidad.kg;
  if (k.N > 0) add('N', 'Nitrógeno al suelo', `${k.N} kg/ha de N.`, (x) => (alcalino ? true : !/Sulfato de amonio/.test(x.m) || (s.ph ?? 6) > 5.5));
  if (k.P > 0) add('P', 'Fósforo al suelo', `${k.P} kg/ha de P₂O₅.`, (x) => !(alcalino && /DAP/.test(x.m)));
  if (k.K > 0) add('K', 'Potasio al suelo', `${k.K} kg/ha de K₂O.`, (x) => !((c.cl || salino) && /Cloruro/.test(x.m)));
  if (k.Mg > 0) add('Mg', 'Magnesio al suelo', `${k.Mg} kg/ha de MgO.`, (x) => !(alcalino && /dolomita/.test(x.m)));
  if (k.Ca > 0) add('Ca', 'Calcio', `${k.Ca} kg/ha de CaO.`, (x) => (c.hort ? true : !/Nitrato/.test(x.m)));
  if (k.S > 0 && (fila('s')?.nivel ?? 2) <= 1) add('S', 'Azufre', `${k.S} kg/ha de S.`, (x) => (alcalino ? true : !/elemental/.test(x.m)));
  // Foliares
  for (const f of R.foliares) {
    const clave = FOLIAR_DE[f.n]; if (!clave) continue;
    add(clave, `${NOMBRE[f.n]} foliar`, f.por, (x) => !(f.n === 'Fe' && !alcalino && /EDDHA/.test(x.m)) && !(f.n === 'B' && /suelo/.test(x.m)));
  }
  return { pais, ...PAISES[pais === 'Colombia' ? 'Colombia' : 'Ecuador'], grupos };
}
