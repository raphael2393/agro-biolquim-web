/* Cálculos puros (sin pantalla): fechas, semanas, agenda y rotación de ingredientes activos. */
import { MOA, MOLS, LOW_RISK, ACARICIDAS, FRECUENCIAS, CULTIVOS } from './datos.js';

/* ---------- Fechas (cadenas AAAA-MM-DD, aritmética en UTC: sin errores por horario) ---------- */
const aUTC = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const deUTC = (ms) => new Date(ms).toISOString().slice(0, 10);
export const hoyISO = (ahora = new Date()) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${ahora.getFullYear()}-${p(ahora.getMonth() + 1)}-${p(ahora.getDate())}`;
};
export const sumarDias = (iso, dias) => deUTC(aUTC(iso) + dias * 86400000);
export const difDias = (desde, hasta) => Math.round((aUTC(hasta) - aUTC(desde)) / 86400000);

/* Semana ISO 8601 (lunes a domingo). Devuelve { anio, semana, lunes, domingo, clave }. */
export function semanaISO(iso) {
  const t = aUTC(iso);
  const dow = (new Date(t).getUTCDay() + 6) % 7; // 0 = lunes
  const lunes = t - dow * 86400000;
  const jueves = lunes + 3 * 86400000;
  const anio = new Date(jueves).getUTCFullYear();
  const semana = Math.floor((jueves - Date.UTC(anio, 0, 1)) / (7 * 86400000)) + 1;
  return { anio, semana, lunes: deUTC(lunes), domingo: deUTC(lunes + 6 * 86400000), clave: `${anio}-S${String(semana).padStart(2, '0')}` };
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const fechaCorta = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MESES[m - 1]} ${y}`; };
export const fechaLarga = (iso) => `${DIAS[new Date(aUTC(iso)).getUTCDay()]} ${fechaCorta(iso)}`;
export const rangoSemana = (s) => `${fechaCorta(s.lunes).replace(/ \d{4}$/, '')} – ${fechaCorta(s.domingo)}`;

/* ---------- Frecuencia y próxima aplicación ---------- */
export function diasDeFrecuencia(frecuencia, diasPersonalizados) {
  const f = FRECUENCIAS[frecuencia];
  if (!f) return null;
  if (f.dias) return f.dias;
  const n = Math.round(Number(diasPersonalizados));
  return n >= 1 && n <= 365 ? n : null;
}

/* Frecuencia sugerida según cultivo y tipo de aplicación. */
export function frecuenciaSugerida(cultivo, tipo) {
  const c = CULTIVOS[cultivo] || CULTIVOS['Otro cultivo'];
  return tipo === 'proteccion' ? c.p : c.n;
}

export function proximaFecha(apl) {
  if (apl.sinProxima) return null;
  const d = diasDeFrecuencia(apl.frecuencia, apl.dias);
  return d ? sumarDias(apl.fecha, d) : null;
}

/* Agenda: por cada agricultor + lote + tipo, la aplicación más reciente define la próxima fecha. */
export function agenda(aplicaciones, hoy) {
  const ultimas = new Map();
  for (const a of aplicaciones) {
    const k = `${a.agricultorId}|${a.loteId}|${a.tipo}`;
    const prev = ultimas.get(k);
    if (!prev || a.fecha > prev.fecha || (a.fecha === prev.fecha && (a.creado || '') > (prev.creado || ''))) ultimas.set(k, a);
  }
  const out = [];
  for (const a of ultimas.values()) {
    const prox = proximaFecha(a);
    if (!prox) continue;
    const faltan = difDias(hoy, prox);
    out.push({ apl: a, proxima: prox, faltan, estado: faltan < 0 ? 'vencida' : faltan === 0 ? 'hoy' : faltan <= 7 ? 'semana' : 'programada' });
  }
  return out.sort((x, y) => x.proxima.localeCompare(y.proxima));
}

/* ---------- Normalización para la búsqueda rápida ---------- */
export const normal = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
export function buscar(agricultores, q) {
  const n = normal(q);
  if (!n) return [...agricultores].sort((a, b) => normal(a.nombre).localeCompare(normal(b.nombre)));
  const partes = n.split(/\s+/);
  const dig = n.replace(/\D/g, '');
  return agricultores
    .map((a) => {
      const nom = normal(a.nombre);
      let p = 0;
      if (partes.every((x) => nom.includes(x))) p = nom.startsWith(n) ? 3 : 2;
      else if (dig.length >= 3 && (String(a.cedula || '').replace(/\D/g, '').includes(dig) || String(a.celular || '').replace(/\D/g, '').includes(dig))) p = 1;
      return [p, a];
    })
    .filter(([p]) => p > 0)
    .sort((x, y) => y[0] - x[0] || normal(x[1].nombre).localeCompare(normal(y[1].nombre)))
    .map(([, a]) => a);
}

/* ---------- Productos e ingredientes activos ---------- */
const MOL_MAP = Object.fromEntries(MOLS.flatMap(([, l]) => l));
const CLASE_MOL = Object.fromEntries(MOLS.flatMap(([clase, l]) => l.map(([n]) => [n, clase])));

/* Un producto aplicado se guarda como { ref: 'p:id' | 'm:Molécula' | 'x', nombre, ingrediente, grupos[], dosis }. */
/* misProductos: productos que registra el técnico { id, nombre, ingrediente, grupos[], usos[], tipo, dosis }. */
export function describirRef(ref, misProductos = []) {
  if (!ref) return null;
  if (ref.startsWith('p:')) {
    const id = ref.slice(2);
    const m = misProductos.find((x) => x.id === id) || (id.startsWith('agb-') ? misProductos.find((x) => x.catalogo === id.slice(4)) : null);
    return m ? { ref, nombre: m.nombre, ingrediente: m.ingrediente || '', grupos: [...(m.grupos || [])] } : null;
  }
  if (ref.startsWith('m:')) { const n = ref.slice(2); return { ref, nombre: n, ingrediente: n, grupos: [...(MOL_MAP[n] || [])] }; }
  return null;
}

export const gruposDe = (apl) => [...new Set((apl.productos || []).flatMap((p) => p.grupos || []))];

/* ---------- Motor de rotación (funciona sin internet) ----------
   historial: aplicaciones de protección del lote, de la más reciente a la más antigua. */
export function rotacion({ historial, problema, misProductos = [] }) {
  const prot = historial.filter((a) => a.tipo === 'proteccion' && (!problema || problema === 'otro' || !a.problema || a.problema === problema || a.problema === 'otro'));
  const ult = prot.slice(0, 2);
  const g1 = ult[0] ? gruposDe(ult[0]) : [];
  const g2 = ult[1] ? gruposDe(ult[1]) : [];
  const recientes = [...new Set([...g1, ...g2])];
  const bloqueados = recientes.filter((g) => !LOW_RISK(g));
  const alertas = [];

  const repetidos = g1.filter((g) => g2.includes(g) && !LOW_RISK(g));
  if (repetidos.length) alertas.push({ nivel: 'alta', texto: `Las dos últimas aplicaciones repitieron ${repetidos.map((g) => `${g} (${MOA[g] || ''})`).join(', ')}. En la próxima es obligatorio cambiar de modo de acción.` });

  // Conteo en las últimas 6 aplicaciones (límite práctico: no más de 2 seguidas ni de 1/3 del total por grupo de riesgo).
  const cuenta = {};
  prot.slice(0, 6).forEach((a) => gruposDe(a).forEach((g) => { cuenta[g] = (cuenta[g] || 0) + 1; }));
  Object.entries(cuenta).forEach(([g, n]) => {
    if (n >= 3 && !LOW_RISK(g)) alertas.push({ nivel: 'media', texto: `${g} (${MOA[g] || ''}) se usó ${n} veces en las últimas ${Math.min(6, prot.length)} aplicaciones. Riesgo de resistencia: deje descansar ese grupo.` });
  });
  if (prot.length && !prot.slice(0, 4).some((a) => gruposDe(a).some(LOW_RISK))) {
    alertas.push({ nivel: 'info', texto: 'No hay productos multisitio ni inductores de resistencia en las últimas aplicaciones. Incluir uno (cobre, azufre, mancozeb, inductor) ayuda a frenar la resistencia.' });
  }

  // Productos propios registrados por el técnico (solo los de protección que sirven para este problema).
  const propios = [], evitar = [];
  misProductos.forEach((m) => {
    if (m.tipo !== 'proteccion' || !(m.grupos || []).length) return;
    const usos = m.usos || [];
    if (problema && problema !== 'otro' && usos.length && !usos.includes(problema)) return;
    const choque = m.grupos.filter((g) => bloqueados.includes(g));
    const item = { ref: `p:${m.id}`, nombre: m.nombre, ingrediente: m.ingrediente || '', grupos: m.grupos, dosis: m.dosis || '', choque };
    (choque.length ? evitar : propios).push(item);
  });
  propios.sort((a, b) => (LOW_RISK(a.grupos[0]) - LOW_RISK(b.grupos[0])) || a.nombre.localeCompare(b.nombre));

  // Opciones del mercado: ingredientes activos de otro grupo, agrupados por modo de acción.
  const clases = { hongos: ['Fungicidas'], bacterias: ['Bactericidas', 'Fungicidas'], insectos: ['Insecticidas y acaricidas'], acaros: ['Insecticidas y acaricidas'], otro: ['Fungicidas', 'Insecticidas y acaricidas'] }[problema || 'otro'];
  const porGrupo = {};
  Object.entries(MOL_MAP).forEach(([mol, gs]) => {
    if (!clases.includes(CLASE_MOL[mol])) return;
    if (problema === 'acaros' && !ACARICIDAS.includes(mol)) return;
    if (problema === 'bacterias' && CLASE_MOL[mol] === 'Fungicidas' && !gs.some((g) => g === 'FRAC M01')) return;
    if (gs.some((g) => bloqueados.includes(g))) return;
    const g = gs[0];
    (porGrupo[g] ||= { grupo: g, modo: MOA[g] || '', multisitio: LOW_RISK(g), moleculas: [] }).moleculas.push(mol);
  });
  const mercado = Object.values(porGrupo).sort((a, b) => (b.multisitio - a.multisitio) || a.grupo.localeCompare(b.grupo, 'es', { numeric: true }));

  return { recientes, bloqueados, alertas, propios, evitar, mercado, ultimas: ult };
}
