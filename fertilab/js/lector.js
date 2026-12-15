/* FertiLab — lector de reportes de laboratorio (suelo y foliar).
   Recibe el texto del PDF (líneas) o la respuesta de la IA y devuelve valores con su unidad, listos para revisar.
   No depende del navegador: se prueba con node. */
import { CULTIVOS } from './cultivos.js';

/* Quita tildes SIN cambiar la longitud del texto (las posiciones siguen sirviendo). */
const SIN = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ü: 'u', ñ: 'n', Á: 'A', É: 'E', Í: 'I', Ó: 'O', Ú: 'U', Ü: 'U', Ñ: 'N' };
const plano = (s) => s.replace(/[áéíóúüñÁÉÍÓÚÜÑ]/g, (c) => SIN[c]);
const blanco = (m) => ' '.repeat(m.length);

/* Parámetros: nombres (sin distinguir mayúsculas) y símbolos (distinguiendo mayúsculas). */
export const PARAMS = [
  { clave: 'acidez', nombre: 'Acidez intercambiable (Al+H)', nombres: [/acidez(?: intercambiable)?/i], simbolos: ['Al+H', 'H+Al', 'Al + H', 'H + Al'] },
  { clave: 'ph', nombre: 'pH', nombres: [/\bph\b/i], simbolos: [] },
  { clave: 'mo', nombre: 'Materia orgánica', nombres: [/materia\s+organica/i], simbolos: ['M.O.', 'M.O', 'MO', 'M. O.'] },
  { clave: 'co', nombre: 'Carbono orgánico', nombres: [/carbono\s+organico/i], simbolos: ['C.O.', 'CO'] },
  { clave: 'ce', nombre: 'Conductividad eléctrica', nombres: [/conductividad(?:\s+electrica)?/i], simbolos: ['C.E.', 'C.E', 'CE'] },
  { clave: 'nh4', nombre: 'Amonio (N-NH4)', nombres: [/amonio/i], simbolos: ['N-NH4', 'NH4+', 'NH4'] },
  { clave: 'cice', nombre: 'CICE / CIC', nombres: [/capacidad\s+de\s+intercambio(?:\s+cationico)?(?:\s+efectiva)?/i], simbolos: ['CICE', 'CICe', 'C.I.C.E.', 'C.I.C.', 'CIC'] },
  { clave: 'da', nombre: 'Densidad aparente', nombres: [/densidad\s+aparente/i], simbolos: ['Da', 'DA'] },
  { clave: 'arena', nombre: 'Arena', nombres: [/\barena\b/i], simbolos: [] },
  { clave: 'limo', nombre: 'Limo', nombres: [/\blimo\b/i], simbolos: [] },
  { clave: 'arcilla', nombre: 'Arcilla', nombres: [/\barcilla\b/i], simbolos: [] },
  { clave: 'n', nombre: 'Nitrógeno', nombres: [/nitrogeno(?:\s+total)?/i], simbolos: ['N total', 'NT', 'N'] },
  { clave: 'p', nombre: 'Fósforo', nombres: [/fosforo/i], simbolos: ['P'] },
  { clave: 'k', nombre: 'Potasio', nombres: [/potasio/i], simbolos: ['K'] },
  { clave: 'ca', nombre: 'Calcio', nombres: [/calcio/i], simbolos: ['Ca'] },
  { clave: 'mg', nombre: 'Magnesio', nombres: [/magnesio/i], simbolos: ['Mg'] },
  { clave: 'na', nombre: 'Sodio', nombres: [/sodio/i], simbolos: ['Na'] },
  { clave: 'al', nombre: 'Aluminio', nombres: [/aluminio/i], simbolos: ['Al'] },
  { clave: 'h', nombre: 'Hidrógeno', nombres: [/hidrogeno/i], simbolos: [] },
  { clave: 's', nombre: 'Azufre', nombres: [/azufre/i], simbolos: ['S'] },
  { clave: 'zn', nombre: 'Zinc', nombres: [/\bzinc\b|\bcinc\b/i], simbolos: ['Zn'] },
  { clave: 'cu', nombre: 'Cobre', nombres: [/cobre/i], simbolos: ['Cu'] },
  { clave: 'fe', nombre: 'Hierro', nombres: [/hierro/i], simbolos: ['Fe'] },
  { clave: 'mn', nombre: 'Manganeso', nombres: [/manganeso/i], simbolos: ['Mn'] },
  { clave: 'b', nombre: 'Boro', nombres: [/\bboro\b/i], simbolos: ['B'] },
];
export const nombreParam = (c) => PARAMS.find((p) => p.clave === c)?.nombre || c;
const FOLIARES = ['n', 'p', 'k', 'ca', 'mg', 's', 'fe', 'mn', 'zn', 'cu', 'b'];
const MICROS = ['fe', 'mn', 'zn', 'cu', 'b'];

/* Une los fragmentos de texto del PDF en líneas (misma página y misma altura), de izquierda a derecha. */
export function agruparLineas(items) {
  const filas = [];
  for (const it of items.filter((i) => i.str && i.str.trim())) {
    const tol = Math.max(2, (it.h || 10) * 0.45);
    let f = filas.find((x) => x.pagina === it.pagina && Math.abs(x.y - it.y) <= tol);
    if (!f) { f = { pagina: it.pagina, y: it.y, items: [] }; filas.push(f); }
    f.items.push(it);
  }
  filas.sort((a, b) => a.pagina - b.pagina || b.y - a.y);
  return filas.map((f) => {
    f.items.sort((a, b) => a.x - b.x);
    let s = ''; let fin = null;
    for (const it of f.items) {
      if (fin != null) s += it.x - fin > (it.h || 10) * 0.9 ? '   ' : it.x - fin > 0.5 ? ' ' : '';
      s += it.str; fin = it.x + (it.w || it.str.length * (it.h || 10) * 0.5);
    }
    return s.replace(/\s+$/, '');
  });
}

/* Busca los parámetros dentro de una línea: devuelve [{clave, ini, fin}] sin solaparse. */
function etiquetas(linea) {
  const p = plano(linea);
  const hallados = [];
  const libre = (i, j) => !hallados.some((h) => i < h.fin && j > h.ini);
  for (const par of PARAMS) {
    for (const re of par.nombres) {
      const g = new RegExp(re.source, 'gi'); let m;
      while ((m = g.exec(p))) if (libre(m.index, m.index + m[0].length)) hallados.push({ clave: par.clave, ini: m.index, fin: m.index + m[0].length, nombre: true });
    }
  }
  for (const par of PARAMS) {
    for (const sim of par.simbolos) {
      let i = -1;
      while ((i = p.indexOf(sim, i + 1)) !== -1) {
        const antes = p[i - 1] || ' '; const despues = p[i + sim.length] || ' ';
        if (/[A-Za-z0-9]/.test(antes) || /[A-Za-z0-9°º]/.test(despues)) continue;
        if (sim === 'N' && /^\s*(°|º|o\.|ro\.)/.test(p.slice(i + 1))) continue;
        if (libre(i, i + sim.length)) hallados.push({ clave: par.clave, ini: i, fin: i + sim.length });
      }
    }
  }
  // Las relaciones (Ca/Mg, Mg/K…) y saturaciones (% Sat. Al) no son valores del parámetro.
  return hallados.filter((h) => {
    const antes = p.slice(Math.max(0, h.ini - 18), h.ini).toLowerCase();
    const despues = p.slice(h.fin, h.fin + 3);
    if (/satur|sat\.|relac|\/\s*$|\+\s*$/.test(antes)) return false;
    if (/^\s*[/+]/.test(despues) && h.clave !== 'acidez') return false;
    return true;
  }).sort((a, b) => a.ini - b.ini);
}

const RE_NUM = /(?<![\w.,/:\-])([<>≤]?\s?)(\d+(?:[.,]\d+)?)(?![\d])/g;
function limpiar(linea) {
  return plano(linea)
    .replace(/\d{1,2}[/\-.]\d{1,2}[/\-.]\d{2,4}/g, blanco) // fechas
    .replace(/\b\d{4}-\d{2}-\d{2}\b/g, blanco)
    .replace(/\b1\s*:\s*\d+(?:[.,]\d+)?/g, blanco) // relación suelo:agua
    .replace(/(olsen|acetato|extract|kcl|cloruro)[^\d\n]{0,30}ph\s*\d+(?:[.,]\d+)?/gi, blanco)
    .replace(/\b100\s*(?:g|ml|gr|cc|cm3)\b/gi, blanco); // «meq/100 g»
}
function unidadDe(seg) {
  const s = seg.toLowerCase();
  if (/µs\/cm|us\/cm|μs\/cm|umhos/.test(s)) return 'uScm';
  if (/ds\/m|ms\/cm|mmhos/.test(s)) return 'dSm';
  if (/meq|cmol/.test(s)) return 'cmol';
  if (/g\/kg|g kg/.test(s) && !/mg\/kg|mg kg/.test(s)) return 'gkg';
  if (/ppm|mg\/kg|mg kg|µg\/g|ug\/g|mg\/l/.test(s)) return 'ppm';
  if (/g\/cm/.test(s)) return 'gcm3';
  if (/%/.test(s)) return 'pct';
  return '';
}

/* Lee las líneas de texto de un reporte. */
const RE_MUESTRA = /^(?:m|muestra|mx|lote|l|n°|no\.?|#)\s*[-#.]?\s*\d{1,4}[a-z]?$/i;
function muestrasDe(lineas) {
  for (const l of lineas) {
    const tk = l.trim().split(/\s{2,}|\t/).map((x) => x.trim()).filter(Boolean);
    const m = tk.filter((x) => RE_MUESTRA.test(x));
    if (m.length >= 2) return m;
  }
  return [];
}
export function leerTexto(lineas, { columna = 0 } = {}) {
  const texto = lineas.join('\n');
  const muestras = muestrasDe(lineas);
  const col = Math.min(columna, Math.max(0, muestras.length - 1));
  const tp = plano(texto).toLowerCase();
  const tipo = /an[a]lisis\s+(foliar|de\s+tejido|vegetal|de\s+hoja)|tejido\s+vegetal|muestra\s+foliar|\bforaje|\bfoliar\b/.test(tp) && !/analisis\s+de\s+suelo/.test(tp) ? 'foliar' : 'suelo';
  const valores = []; const avisos = [];
  let multiples = 0;
  const poner = (clave, valor, unidad, original, extra = {}) => {
    if (valores.some((v) => v.clave === clave)) return;
    valores.push({ clave, valor, unidad, original: original.trim().replace(/\s+/g, ' ').slice(0, 120), ...extra });
  };
  for (let i = 0; i < lineas.length; i++) {
    const original = lineas[i];
    const lim = limpiar(original);
    const ets = etiquetas(lim);
    if (!ets.length) continue;
    const nums = [...lim.matchAll(RE_NUM)].map((m) => ({ pos: m.index + m[1].length, txt: m[2], menor: /[<≤]/.test(m[1]) }));
    if (!nums.length && ets.length >= 3) {
      // Encabezado de tabla: los valores vienen en la línea siguiente, en el mismo orden (puede haber una fila de unidades)
      let filaUni = null;
      for (let j = i + 1; j < Math.min(i + 4, lineas.length); j++) {
        const lj = limpiar(lineas[j]);
        if (etiquetas(lj).length >= 2) break;
        const nj = [...lj.matchAll(RE_NUM)].map((m) => m[2]);
        if (!nj.length) { const tk = lj.trim().split(/\s+/); if (tk.length === ets.length) filaUni = tk.map(unidadDe); continue; }
        if (nj.length >= ets.length) {
          const uni = unidadDe(lim);
          // Si la fila trae un nombre o código de muestra al inicio, se alinea por el final
          const off = nj.length - ets.length;
          ets.forEach((e, k) => poner(e.clave, Number(nj[k + off].replace(',', '.')), filaUni?.[k] || unidadDe(lim.slice(e.ini, ets[k + 1]?.ini ?? lim.length)) || uni, `${original} → ${lineas[j]}`));
          i = j; break;
        }
      }
      continue;
    }
    if (!nums.length && ets.length === 1 && i + 1 < lineas.length) {
      // Formato vertical: el nombre en una línea y el resultado en la siguiente
      const sig = limpiar(lineas[i + 1]);
      const ns = [...sig.matchAll(RE_NUM)];
      if (ns.length && !etiquetas(sig).length) {
        poner(ets[0].clave, Number(ns[0][2].replace(',', '.')), unidadDe(sig) || unidadDe(lim), `${original} → ${lineas[i + 1]}`);
        i++;
      }
      continue;
    }
    ets.forEach((e, k) => {
      const hasta = ets[k + 1]?.ini ?? lim.length;
      const dentro = nums.filter((n) => n.pos >= e.fin && n.pos < hasta);
      if (!dentro.length) return;
      if (dentro.length > 2 && ets.length === 1 && !muestras.length) multiples++;
      const n = muestras.length > 1 && ets.length === 1 && dentro.length >= muestras.length ? dentro[dentro.length - muestras.length + col] : dentro[0];
      const seg = lim.slice(e.ini, hasta);
      const uni = unidadDe(seg.slice(0, Math.max(0, dentro[0].pos - e.ini) + dentro[0].txt.length + 12));
      poner(e.clave, Number(n.txt.replace(',', '.')), uni, original, n.menor ? { nota: 'Valor «menor que»: está bajo el límite de detección' } : {});
      if (e.clave === 'p' && /p2o5/i.test(seg)) valores.find((v) => v.clave === 'p').p2o5 = true;
    });
  }
  if (muestras.length > 1) avisos.push(`El reporte trae ${muestras.length} muestras (${muestras.join(', ')}): se leyó «${muestras[col]}». Puede elegir otra arriba de la tabla.`);
  if (multiples >= 3) avisos.push('Algunas filas traen varios números (otras muestras o rangos de referencia): se tomó el primer valor de cada fila. Revíselo.');
  return { tipo, muestras, columna: col, datos: datosDe(lineas), valores: valores.map((v) => ({ ...v, grupo: tipo === 'foliar' && FOLIARES.includes(v.clave) ? 'foliar' : 'suelo' })), avisos };
}

/* Datos del encabezado: agricultor, finca, lote, fecha, laboratorio, cultivo y método. */
const CORTE = /\s{2,}|\s+(?=(?:finca|hacienda|predio|lote|parcela|fecha|cultivo|provincia|canton|cedula|ruc|c\.i\.|telefono|codigo|muestra|ubicacion)\b)/i;
const CULT = [
  [/tomate\s+de\s+arbol/, 'tomate_arbol'], [/tomate.*(invernadero|bajo cubierta|hidroponi)|invernadero.*tomate/, 'tomate_inv'], [/granadilla/, 'granadilla'], [/maiz\s+(suave|choclo)|choclo/, 'maiz_suave'], [/\bmaiz/, 'maiz'], [/banano|banana/, 'banano'], [/platano/, 'platano'],
  [/cacao/, 'cacao'], [/\bcafe/, 'cafe'], [/palma/, 'palma'], [/\bcana\b|cana de azucar/, 'cana'], [/\bpapa\b|patata/, 'papa'], [/arroz/, 'arroz'],
  [/frejol|frijol|poroto/, 'frejol'], [/\bsoya|soja/, 'soya'], [/arveja/, 'arveja'], [/tomate/, 'tomate'], [/pimiento|\baji\b/, 'pimiento'], [/brocoli|coliflor/, 'brocoli'],
  [/cebolla/, 'cebolla'], [/lechuga/, 'lechuga'], [/fresa|frutilla/, 'fresa'], [/\bmora\b/, 'mora'], [/maracuya/, 'maracuya'], [/\bpina\b/, 'pina'], [/mango/, 'mango'],
  [/aguacate|palta/, 'aguacate'], [/citric|naranja|mandarina|limon|toronja/, 'citricos'], [/\brosa|flor de corte/, 'rosa'], [/pasto|kikuyo|raigras|ryegrass|brachiaria|potrero/, 'pasto'],
];
export function cultivoDeTexto(t) { const p = plano(String(t || '')).toLowerCase(); return CULT.find(([re]) => re.test(p))?.[1] || null; }

function datosDe(lineas) {
  const d = {};
  const buscar = (re) => { for (const l of lineas) { const p = plano(l); const m = p.match(re); if (m) { const ini = m.index + m[0].length; const resto = l.slice(ini).replace(/^\s*[:\-.]?\s*/, ''); const v = resto.split(CORTE)[0].trim(); if (v.length >= 1) return v.slice(0, 60); } } return null; };
  d.agricultor = buscar(/\b(propietario|cliente|agricultor|productor|solicitante|remitente|nombre del (cliente|productor|agricultor))\b/i);
  d.finca = buscar(/\b(finca|hacienda|predio|propiedad)\b/i);
  d.lote = buscar(/\b(lote|parcela|bloque)\b/i);
  const cult = buscar(/\bcultivo\b/i);
  if (cult) { d.cultivoTexto = cult; d.cultivo = cultivoDeTexto(cult); }
  const lab = lineas.find((l) => /laboratorio/i.test(l));
  if (lab) d.laboratorio = lab.trim().replace(/\s+/g, ' ').slice(0, 70);
  const fechas = [];
  for (const l of lineas) {
    const p = plano(l).toLowerCase();
    for (const m of p.matchAll(/(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})|(\d{4})-(\d{2})-(\d{2})/g)) {
      let [y, mo, da] = m[4] ? [m[4], m[5], m[6]] : [m[3], m[2], m[1]];
      if (y.length === 2) y = `20${y}`;
      if (+mo > 12 && +da <= 12) [mo, da] = [da, mo];
      if (+mo >= 1 && +mo <= 12 && +da >= 1 && +da <= 31) fechas.push({ f: `${y}-${String(mo).padStart(2, '0')}-${String(da).padStart(2, '0')}`, pri: /muestreo|toma|recep|ingreso/.test(p) ? 0 : /fecha/.test(p) ? 1 : 2 });
    }
  }
  if (fechas.length) d.fecha = fechas.sort((a, b) => a.pri - b.pri)[0].f;
  const tp = plano(lineas.join(' ')).toLowerCase();
  if (/mehlich|bray|dtpa/.test(tp)) d.metodo = 'mehlich'; else if (/olsen/.test(tp)) d.metodo = 'olsen';
  return Object.fromEntries(Object.entries(d).filter(([, v]) => v != null));
}

/* Respuesta de la IA (JSON) → mismo formato que leerTexto. */
export function desdeIA(j) {
  const tipo = j.tipo === 'foliar' ? 'foliar' : 'suelo';
  const claves = new Set(PARAMS.map((p) => p.clave));
  const valores = [];
  for (const v of j.valores || []) {
    const clave = String(v.parametro || '').toLowerCase();
    const valor = typeof v.valor === 'number' ? v.valor : Number(String(v.valor).replace(',', '.').replace(/[<>≤\s]/g, ''));
    if (!claves.has(clave) || !Number.isFinite(valor) || valores.some((x) => x.clave === clave && x.grupo === (v.matriz === 'foliar' ? 'foliar' : 'suelo'))) continue;
    const grupo = (v.matriz || tipo) === 'foliar' && FOLIARES.includes(clave) ? 'foliar' : 'suelo';
    valores.push({ clave, valor, unidad: unidadDe(String(v.unidad || '')) || '', original: String(v.texto_original || '').slice(0, 120), grupo, ...(/p2o5/i.test(v.unidad || '') ? { p2o5: true } : {}) });
  }
  const d = j.datos || {};
  const datos = Object.fromEntries(Object.entries({ agricultor: d.agricultor, finca: d.finca, lote: d.lote, laboratorio: d.laboratorio, fecha: /^\d{4}-\d{2}-\d{2}$/.test(d.fecha || '') ? d.fecha : null,
    cultivoTexto: d.cultivo, cultivo: cultivoDeTexto(d.cultivo), metodo: /mehlich|bray|dtpa/i.test(d.metodo || '') ? 'mehlich' : /olsen/i.test(d.metodo || '') ? 'olsen' : null }).filter(([, v]) => v));
  return { tipo, datos, valores, avisos: (j.observaciones || []).filter(Boolean) };
}

/* Valores revisados → campos del formulario, con conversión de unidades. */
export function aEntrada(valores) {
  const suelo = {}; const foliar = {}; const unidades = {}; const notas = [];
  const fmt = (x) => String(Math.round(x * 1000) / 1000);
  for (const v of valores) {
    let x = v.valor;
    if (v.grupo === 'foliar') {
      const k = v.clave === 'n' ? 'N' : v.clave.length === 1 ? v.clave.toUpperCase() : v.clave[0].toUpperCase() + v.clave.slice(1);
      if (!['N', 'P', 'K', 'Ca', 'Mg', 'S', 'Fe', 'Mn', 'Zn', 'Cu', 'B'].includes(k)) continue;
      if (MICROS.includes(v.clave)) { if (v.unidad === 'pct') { x *= 10000; notas.push(`${k} foliar pasado de % a mg/kg`); } }
      else if (v.unidad === 'gkg') { x /= 10; notas.push(`${k} foliar pasado de g/kg a %`); }
      else if (v.unidad === 'ppm' && x > 100) { x /= 10000; notas.push(`${k} foliar pasado de mg/kg a %`); }
      foliar[k] = fmt(x);
      continue;
    }
    switch (v.clave) {
      case 'co': if (!valores.some((w) => w.clave === 'mo' && w.grupo === 'suelo')) { suelo.mo = fmt(x * 1.724); notas.push('Materia orgánica calculada del carbono orgánico (× 1,724)'); } break;
      case 'ce': suelo.ce = fmt(v.unidad === 'uScm' ? x / 1000 : x); if (v.unidad === 'uScm') notas.push('CE pasada de µS/cm a dS/m'); break;
      case 'k': case 'ca': case 'mg': case 'na': suelo[v.clave] = fmt(x); if (v.unidad === 'ppm') unidades[v.clave] = 'ppm'; break;
      case 'al': suelo.al = fmt(v.unidad === 'ppm' ? x / 89.9 : x); break;
      case 'acidez': if (!valores.some((w) => w.clave === 'al')) { suelo.al = fmt(x); notas.push('No hay Al separado: se usó la acidez intercambiable (Al+H) como aluminio'); } break;
      case 'p': suelo.p = fmt(v.p2o5 ? x / 2.29 : x); if (v.p2o5) notas.push('Fósforo pasado de P₂O₅ a P (÷ 2,29)'); break;
      case 'n': break;
      default: if (['ph', 'mo', 'nh4', 's', 'h', 'cice', 'zn', 'cu', 'fe', 'mn', 'b', 'arena', 'limo', 'arcilla', 'da'].includes(v.clave)) suelo[v.clave] = fmt(x);
    }
  }
  return { suelo, foliar, unidades, notas };
}

export const CLAVES_IA = PARAMS.map((p) => p.clave);
export const CULTIVOS_IDS = CULTIVOS.map((c) => c.id);
