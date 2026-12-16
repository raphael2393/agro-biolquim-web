/* FertiLab — pantallas. Creada por Ing. Agr. Rafael Patiño. */
import { CULTIVOS, GENERICO, cultivo } from './cultivos.js';
import { analizar } from './motor.js';
import { FERT, NUTRIENTES } from './rangos.js';
import { leerTexto, agruparLineas, desdeIA, aEntrada, nombreParam } from './lector.js';
import { WHATSAPP } from './agrobiolquim.js';
import { crearPDF, nombreArchivo } from './pdf.js';
import { catalogoFutureco, FUTURECO } from './futureco.js';
import { leerConIA, claveIA, guardarClaveIA, modeloIA, guardarModeloIA } from './ia.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = (x, d = 0) => (x == null || !Number.isFinite(x) ? '—' : x.toLocaleString('es-EC', { maximumFractionDigits: d, minimumFractionDigits: 0 }));
const AUTOR = 'Ing. Agr. Rafael Patiño';
const K_AN = 'fertilab.analisis', K_BOR = 'fertilab.borrador', K_PRE = 'fertilab.precios';
const leer = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const guardar = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const analisis = () => leer(K_AN, []);
const sumarDias = (iso, n) => { const f = new Date(`${iso}T12:00:00Z`); f.setUTCDate(f.getUTCDate() + n); return f.toISOString().slice(0, 10); };
const hoy = () => new Date().toISOString().slice(0, 10);
function toast(t) { const el = Object.assign(document.createElement('div'), { className: 'toast', textContent: t }); $('#toasts').append(el); setTimeout(() => el.remove(), 3200); }

/* ---------- Definición de campos ---------- */
const SUELO = [
  ['Reacción y materia orgánica', [['ph', 'pH (agua 1:2,5)', ''], ['mo', 'Materia orgánica', '%'], ['ce', 'Conductividad eléctrica (CE)', 'dS/m'], ['nh4', 'Amonio N-NH4', 'ppm']]],
  ['Macronutrientes', [['p', 'Fósforo (P)', 'ppm'], ['s', 'Azufre (S)', 'ppm'], ['k', 'Potasio (K)', 'u'], ['ca', 'Calcio (Ca)', 'u'], ['mg', 'Magnesio (Mg)', 'u'], ['na', 'Sodio (Na)', 'u']]],
  ['Acidez e intercambio', [['al', 'Aluminio intercambiable (Al)', 'cmol/kg'], ['h', 'Hidrógeno (H)', 'cmol/kg'], ['cice', 'CICE (si la reporta)', 'cmol/kg']]],
  ['Micronutrientes', [['zn', 'Zinc (Zn)', 'ppm'], ['cu', 'Cobre (Cu)', 'ppm'], ['fe', 'Hierro (Fe)', 'ppm'], ['mn', 'Manganeso (Mn)', 'ppm'], ['b', 'Boro (B)', 'ppm']]],
  ['Textura y densidad', [['arena', 'Arena', '%'], ['limo', 'Limo', '%'], ['arcilla', 'Arcilla', '%'], ['da', 'Densidad aparente', 'g/cm³']]],
];
const FOLIAR = ['N', 'P', 'K', 'Ca', 'Mg', 'S', 'Fe', 'Mn', 'Zn', 'Cu', 'B'];
const OPCIONES = [
  ['fuenteN', 'Fuente de nitrógeno', [['', 'Automática'], ['urea', 'Urea'], ['nitrato_amonio', 'Nitrato de amonio'], ['sulfato_amonio', 'Sulfato de amonio']]],
  ['fuenteP', 'Fuente de fósforo', [['', 'Automática (DAP; MAP si pH > 7,3)'], ['dap', 'DAP 18-46-0'], ['map', 'MAP 11-52-0'], ['sft', 'Superfosfato triple 0-46-0']]],
  ['fuenteK', 'Fuente de potasio', [['auto', 'Automática (según cloro y sales)'], ['kcl', 'Cloruro de potasio'], ['k2so4', 'Sulfato de potasio'], ['kno3', 'Nitrato de potasio'], ['sulpomag', 'Sulpomag + complemento']]],
  ['fuenteMg', 'Fuente de magnesio', [['', 'Kieserita'], ['sulfato_mg', 'Sulfato de magnesio'], ['sulpomag', 'Sulpomag']]],
  ['fuenteCa', 'Fuente de calcio soluble', [['', 'Automática (nitrato en hortalizas, yeso en campo)'], ['yeso', 'Yeso agrícola'], ['nitrato_calcio', 'Nitrato de calcio']]],
  ['cal', 'Material de encalado', [['auto', 'Automático (dolomita si falta Mg)'], ['calcita', 'Carbonato de calcio'], ['dolomita', 'Cal dolomita'], ['hidratada', 'Cal hidratada'], ['viva', 'Cal viva']]],
];
const EJEMPLO = {
  datos: { agricultor: 'Ejemplo: Juan Pérez', finca: 'La Esperanza', lote: 'Lote 3', fecha: hoy(), laboratorio: 'Laboratorio de suelos', cultivo: 'papa', rend: '35', area: '2', metodo: 'olsen', tipoSuelo: 'andisol' },
  suelo: { ph: '5.1', mo: '6.2', ce: '0.4', nh4: '28', p: '8', s: '9', k: '0.25', ca: '3.5', mg: '0.6', na: '0.05', al: '1.1', zn: '1.5', cu: '3.1', fe: '120', mn: '8', b: '0.3', arena: '42', limo: '38', arcilla: '20' },
  unidades: {}, foliar: { N: '4.2', P: '0.22', K: '3.5', Ca: '1.2', Mg: '0.2', S: '0.3', Fe: '90', Mn: '60', Zn: '18', Cu: '9', B: '20' }, opciones: {},
};
const vacio = () => ({ datos: { fecha: hoy(), metodo: 'olsen', tipoSuelo: 'mineral', cultivo: 'banano', area: '1' }, suelo: {}, unidades: {}, foliar: {}, opciones: {} });

/* ---------- Rutas ---------- */
const rutas = [
  [/^#\/?$/, inicio], [/^#\/nuevo(\?cargar)?$/, (c) => formulario(null, !!c)], [/^#\/editar\/(.+)$/, (id) => formulario(id)],
  [/^#\/informe\/(.+)$/, informe], [/^#\/historial$/, historial], [/^#\/guia$/, guia], [/^#\/ajustes$/, ajustes], [/^#\/futureco(?:\/(Colombia|Ecuador))?$/, portafolio],
];
function ir() {
  const h = location.hash || '#/';
  for (const [re, fn] of rutas) { const m = h.match(re); if (m) { fn(...m.slice(1)); break; } }
  const r = (h.split('/')[1] || 'inicio').replace(/\?.*/, '');
  $$('.cab nav a').forEach((a) => a.classList.toggle('activo', a.dataset.r === (r === '' ? 'inicio' : r)));
  window.scrollTo(0, 0);
}
addEventListener('hashchange', ir);

/* ---------- Portafolio Futureco completo ---------- */
function portafolio(paisRuta) {
  const pais = paisRuta || (leer(K_BOR, {})?.datos?.pais === 'Colombia' ? 'Colombia' : 'Ecuador');
  const otro = pais === 'Colombia' ? 'Ecuador' : 'Colombia';
  const C = catalogoFutureco();
  const n = C.reduce((a, g) => a + g.productos.length, 0);
  $('#main').innerHTML = `<h1>Portafolio Futureco Bioscience</h1>
    <p class="muted">Los ${n} productos de Futureco Bioscience (España) con su nombre comercial en Colombia y Ecuador cuando la empresa lo indica en la ficha. El informe de cada análisis los usa por etapa del cultivo. Composición y dosis de las fichas técnicas oficiales.</p>
    <div class="acciones"><a class="btn ${pais === 'Colombia' ? 'primario' : ''}" href="#/futureco/Colombia">🇨🇴 Colombia</a><a class="btn ${pais === 'Ecuador' ? 'primario' : ''}" href="#/futureco/Ecuador">🇪🇨 Ecuador</a><input id="buscaFut" type="search" placeholder="Buscar: zinc, cuaje, Frudestim…" aria-label="Buscar producto" style="flex:1;min-width:12rem"></div>
    <div id="catFut">${C.map((g) => `<section class="grupo-fut"><h2>${esc(g.titulo)}</h2>${tabla(['Producto (España)', `Nombre en ${pais}`, `Nombre en ${otro}`, 'Composición', 'Para qué', 'Dosis de la ficha'], g.productos.map((p) => `<tr class="fila-cat"><td><a href="${p.url}" target="_blank" rel="noopener"><b>${esc(p.nombre)}</b></a></td>${[pais, otro].map((k) => { const n = k === 'Colombia' ? p.colombia : p.ecuador; return `<td>${n !== p.nombre ? `<b>${esc(n)}</b>` : esc(n)}</td>`; }).join('')}<td>${esc(p.comp)}</td><td>${esc(p.para)}</td><td>${esc(p.dosis)}</td></tr>`))}</section>`).join('')}</div>
    <p class="nota">En negrita, el nombre comercial propio del país. Confirme el registro vigente en ${pais === 'Colombia' ? 'el ICA' : 'Agrocalidad'} y pida precio a Agro Biolquim.</p>
    <div class="acciones"><a class="btn lima" href="https://wa.me/${WHATSAPP[pais]}?text=${encodeURIComponent('Hola Agro Biolquim, quiero información de los productos Futureco.')}" target="_blank" rel="noopener">Consultar por WhatsApp (${pais})</a></div>`;
  const sinTilde = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  $('#buscaFut').addEventListener('input', (e) => {
    const q = sinTilde(e.target.value);
    $$('#catFut tr.fila-cat').forEach((tr) => { tr.hidden = Boolean(q) && !sinTilde(tr.textContent).includes(q); });
    $$('#catFut .grupo-fut').forEach((g) => { g.hidden = !g.querySelector('tr.fila-cat:not([hidden])'); });
  });
}

/* ---------- Inicio ---------- */
function inicio() {
  const n = analisis().length;
  $('#main').innerHTML = `
  <section class="portada">
    <div>
      <h1>FertiLab</h1>
      <p class="lema">Interpreta tu suelo. Nutre con precisión.</p>
      <p>Ingrese el análisis de suelo y el foliar tal como vienen del laboratorio. FertiLab revisa que los datos tengan sentido, los interpreta para su cultivo y le entrega en segundos la cal, el programa de fertilización en sacos y por planta, y los foliares de corrección.</p>
      <div class="acciones"><a class="btn lima" href="#/nuevo?cargar">📄 Cargar PDF o foto del análisis</a><a class="btn" href="#/nuevo">＋ Escribir el análisis</a><a class="btn" href="#/historial">Historial (${n})</a><a class="btn" href="#/guia">Cómo tomar la muestra</a><a class="btn" href="#/futureco">Portafolio Futureco</a></div>
      <p class="firma">Creada por <b>${AUTOR}</b></p>
    </div>
    <img src="img/icon-512.png" alt="Logotipo de FertiLab: matraz de laboratorio con una hoja sobre capas de suelo" width="240" height="240">
  </section>
  <div class="pasos">
    <div class="paso"><b>0. Lectura del reporte</b>Suba el PDF del laboratorio (o una foto): FertiLab encuentra cada valor, su unidad y el método, y se los muestra para revisar antes de interpretar.</div>
    <div class="paso"><b>1. Control de calidad</b>Detecta unidades confundidas (ppm por cmol, g/kg por %), datos imposibles y lo que falta pedir al laboratorio.</div>
    <div class="paso"><b>2. Interpretación</b>Niveles del suelo según el método del laboratorio, saturación de Al, relaciones Ca/Mg/K, salinidad, sodio y textura.</div>
    <div class="paso"><b>3. Diagnóstico foliar</b>Rangos de suficiencia del cultivo, desviación del óptimo (DOP), orden de nutrientes limitantes y cruce con el suelo.</div>
    <div class="paso"><b>4. Recomendación</b>Cal o yeso en t/ha, nutrientes en kg/ha, productos en sacos, reparto por etapa y g/planta, y foliares por tanque de 200 L.</div>
    <div class="paso"><b>5. Plan de manejo nutricional</b>Índice de fertilidad con el factor que más limita, calendario con fechas (enmiendas, abonadas, foliares y muestreos) y metas medibles para el próximo análisis.</div>
  </div>
  <p class="nota">${CULTIVOS.length} cultivos con datos propios (banano, cacao, café, papa, maíz, arroz, palma, hortalizas, frutales, flores, pastos…) y una opción para cualquier otro cultivo.</p>`;
}

/* ---------- Formulario ---------- */
let entrada = null; let editando = null;
function campo(nombre, etiqueta, valor, extra = '', ayuda = '') {
  return `<div class="campo"><label for="f-${nombre}">${etiqueta}</label>${extra || `<input id="f-${nombre}" name="${nombre}" value="${esc(valor)}">`}${ayuda ? `<small>${ayuda}</small>` : ''}</div>`;
}
const numInput = (grupo, k, v) => `<input id="f-${k}" data-g="${grupo}" name="${k}" inputmode="decimal" autocomplete="off" value="${esc(v ?? '')}">`;

let importada = null;
function formulario(id, abrirCarga = false) {
  editando = id || null;
  entrada = importada || (id ? structuredClone(analisis().find((a) => a.id === id)?.entrada || vacio()) : leer(K_BOR, null) || vacio());
  const vieneDeCarga = !!importada; importada = null;
  const d = entrada.datos;
  const opts = [...new Set(CULTIVOS.map((c) => c.grupo))].map((g) => `<optgroup label="${g}">${CULTIVOS.filter((c) => c.grupo === g).map((c) => `<option value="${c.id}">${c.nombre}</option>`).join('')}</optgroup>`).join('') + `<option value="otro">${GENERICO.nombre}</option>`;
  $('#main').innerHTML = `
  <h1>${id ? 'Editar análisis' : 'Nuevo análisis'}</h1>
  <section class="tarjeta carga" id="carga">
    <h2 style="margin-top:0">📄 Cargar el reporte del laboratorio</h2>
    <p class="muted">PDF del laboratorio (se lee en el celular, sin internet) o foto / PDF escaneado (se lee con IA, necesita internet). Después revise los valores antes de interpretar.</p>
    <div class="acciones" style="margin:.4rem 0">
      <label class="btn primario">Elegir PDF o foto<input type="file" id="archivo" accept="application/pdf,image/*" hidden></label>
      <button class="btn" type="button" id="leer-ia" hidden>🤖 Leer con IA</button>
      <a class="btn chico" href="#/ajustes">Ajustes de IA</a>
    </div>
    <p id="carga-estado" class="muted" aria-live="polite"></p>
    <div id="revision"></div>
  </section>
  <p class="muted">${vieneDeCarga ? '<b>Valores cargados del reporte.</b> Revise cada pestaña y complete lo que falte (rendimiento meta, área). ' : ''}Copie los valores tal como están en el reporte del laboratorio. Deje en blanco lo que no tenga. Se guarda solo mientras escribe.</p>
  <div class="pestanas" role="tablist">
    <button role="tab" aria-selected="true" data-t="datos">1 · Lote y cultivo</button>
    <button role="tab" aria-selected="false" data-t="suelo">2 · Análisis de suelo</button>
    <button role="tab" aria-selected="false" data-t="foliar">3 · Análisis foliar</button>
    <button role="tab" aria-selected="false" data-t="opciones">4 · Fertilizantes</button>
  </div>
  <form id="form" novalidate>
    <section class="tarjeta" data-p="datos">
      <fieldset><legend>Agricultor y lote</legend><div class="rejilla">
        ${campo('agricultor', 'Agricultor', d.agricultor)}${campo('finca', 'Finca', d.finca)}${campo('lote', 'Lote', d.lote)}
        ${campo('ubicacion', 'Ubicación', d.ubicacion)}${campo('pais', 'País', '', `<select id="f-pais" name="pais"><option>Ecuador</option><option>Colombia</option></select>`)}${campo('fecha', 'Fecha del análisis', '', `<input id="f-fecha" name="fecha" type="date" value="${esc(d.fecha)}">`)}${campo('laboratorio', 'Laboratorio / n.º de muestra', d.laboratorio)}
      </div></fieldset>
      <fieldset><legend>Cultivo y meta</legend><div class="rejilla">
        ${campo('cultivo', 'Cultivo', '', `<select id="f-cultivo" name="cultivo">${opts}</select>`)}
        <div id="otro-cultivo" class="campo" hidden><label for="f-nombreCultivo">Nombre del cultivo</label><input id="f-nombreCultivo" name="nombreCultivo" value="${esc(d.nombreCultivo)}"></div>
        ${campo('variedad', 'Variedad / edad', d.variedad)}
        ${campo('rend', 'Rendimiento meta', '', `<input id="f-rend" name="rend" inputmode="decimal" value="${esc(d.rend ?? '')}">`, '<span id="u-rend"></span>')}
        ${campo('area', 'Área del lote (ha)', '', `<input id="f-area" name="area" inputmode="decimal" value="${esc(d.area ?? '')}">`)}
        ${campo('dens', 'Plantas por hectárea', '', `<input id="f-dens" name="dens" inputmode="numeric" value="${esc(d.dens ?? '')}">`, '<span id="u-dens">Para calcular gramos por planta</span>')}
        ${campo('inicio', 'Siembra o inicio del programa', '', `<input id="f-inicio" name="inicio" type="date" value="${esc(d.inicio ?? '')}">`, 'Para poner fechas al plan de manejo')}
      </div>
      <div id="necesidad-otro" class="rejilla" hidden style="margin-top:.8rem">
        ${campo('nN', 'Necesidad N (kg/ha)', d.nN)}${campo('nP', 'Necesidad P₂O₅ (kg/ha)', d.nP)}${campo('nK', 'Necesidad K₂O (kg/ha)', d.nK)}
      </div></fieldset>
      <fieldset><legend>Suelo y laboratorio</legend><div class="rejilla">
        ${campo('metodo', 'Método de extracción del laboratorio', '', `<select id="f-metodo" name="metodo"><option value="olsen">Olsen modificado (Ecuador)</option><option value="mehlich">Bray II / Mehlich 3 + DTPA (Colombia)</option></select>`, 'Cambia los rangos de P y micronutrientes')}
        ${campo('tipoSuelo', 'Origen del suelo', '', `<select id="f-tipoSuelo" name="tipoSuelo"><option value="mineral">Mineral (Costa, valles, Amazonía)</option><option value="andisol">Ceniza volcánica / andisol (Sierra)</option></select>`)}
        ${campo('textura', 'Textura al tacto (si no hay granulometría)', '', `<select id="f-textura" name="textura"><option value="">—</option><option value="gruesa">Arenosa (suelta)</option><option value="media">Franca</option><option value="fina">Arcillosa (pegajosa)</option></select>`)}
        ${campo('prof', 'Profundidad de muestreo (cm)', '', `<input id="f-prof" name="prof" inputmode="numeric" value="${esc(d.prof ?? '')}" placeholder="20 anual · 30 perenne">`)}
      </div></fieldset>
    </section>
    <section class="tarjeta" data-p="suelo" hidden>
      ${SUELO.map(([t, cs]) => `<fieldset><legend>${t}</legend><div class="rejilla">${cs.map(([k, n, u]) => campo(k, n, '', u === 'u'
        ? `<div class="con-unidad">${numInput('suelo', k, entrada.suelo[k])}<select data-u="${k}" aria-label="Unidad de ${n}"><option value="cmol">cmol/kg (meq/100 g)</option><option value="ppm">ppm (mg/kg)</option></select></div>`
        : numInput('suelo', k, entrada.suelo[k]), u === 'u' ? '' : u)).join('')}</div></fieldset>`).join('')}
      <p class="nota">Si su laboratorio da meq/100 g, es lo mismo que cmol/kg. Si da el K, Ca, Mg o Na en ppm, cambie la unidad y FertiLab convierte.</p>
    </section>
    <section class="tarjeta" data-p="foliar" hidden>
      <p class="muted" id="hoja-guia"></p>
      <div class="rejilla">${FOLIAR.map((n) => campo(n, `${NUTRIENTES[n]} (${n})`, '', numInput('foliar', n, entrada.foliar[n]), `<span data-rango="${n}"></span>`)).join('')}</div>
      <p class="nota">Macronutrientes en % de materia seca; micronutrientes en mg/kg (ppm). Si el laboratorio da g/kg, divida para 10.</p>
    </section>
    <section class="tarjeta" data-p="opciones" hidden>
      <div class="rejilla">${OPCIONES.map(([k, n, ops]) => campo(k, n, '', `<select id="f-${k}" data-g="opciones" name="${k}">${ops.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>`)).join('')}</div>
      <p class="nota">Lo automático ya considera la sensibilidad al cloro, la salinidad y el pH. Cambie solo si tiene otra fuente disponible o más barata.</p>
    </section>
    <div class="barra-fija">
      <button class="btn primario" type="submit">Interpretar y recomendar →</button>
      <button class="btn" type="button" id="ejemplo">Cargar un ejemplo</button>
      <button class="btn peligro" type="button" id="limpiar">Limpiar</button>
    </div>
  </form>`;
  const form = $('#form');
  for (const [k, v] of Object.entries(d)) { const el = form.elements[k]; if (el && el.tagName === 'SELECT' && v != null) el.value = v; }
  for (const [k, v] of Object.entries(entrada.opciones)) if (form.elements[k]) form.elements[k].value = v;
  for (const [k, v] of Object.entries(entrada.unidades)) { const el = $(`[data-u="${k}"]`); if (el) el.value = v; }
  $$('.pestanas button').forEach((b) => b.addEventListener('click', () => {
    $$('.pestanas button').forEach((x) => x.setAttribute('aria-selected', x === b));
    $$('[data-p]').forEach((s) => { s.hidden = s.dataset.p !== b.dataset.t; });
  }));
  const pintarCultivo = () => {
    const c = cultivo(form.elements.cultivo.value);
    $('#u-rend').textContent = `${c.unidad}${c.id !== 'otro' ? ` · referencia ${String(c.ref).replace('.', ',')}` : ''}`;
    form.elements.rend.placeholder = c.id !== 'otro' ? c.ref : '';
    form.elements.dens.placeholder = c.dens ?? '';
    $('#otro-cultivo').hidden = c.id !== 'otro'; $('#necesidad-otro').hidden = c.id !== 'otro';
    $('#hoja-guia').innerHTML = `<b>Muestra foliar para ${esc(c.nombre)}:</b> ${esc(c.hoja)}`;
    for (const n of FOLIAR) { const [a, b] = c.foliar[n]; $(`[data-rango="${n}"]`).textContent = `Suficiencia: ${String(a).replace('.', ',')}–${String(b).replace('.', ',')} ${['Fe', 'Mn', 'Zn', 'Cu', 'B'].includes(n) ? 'mg/kg' : '%'}`; }
  };
  pintarCultivo();
  const leerForm = () => {
    const e = { datos: {}, suelo: {}, foliar: {}, unidades: {}, opciones: {} };
    for (const el of form.elements) {
      if (!el.name) continue;
      const g = el.dataset.g || 'datos';
      if (el.value !== '') e[g][el.name] = el.value.trim();
    }
    $$('[data-u]').forEach((s) => { if (s.value !== 'cmol') e.unidades[s.dataset.u] = s.value; });
    return e;
  };
  form.addEventListener('input', () => { entrada = leerForm(); if (!editando) guardar(K_BOR, entrada); });
  form.addEventListener('change', (ev) => { if (ev.target.name === 'cultivo') pintarCultivo(); entrada = leerForm(); if (!editando) guardar(K_BOR, entrada); });
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    entrada = leerForm();
    registrar(entrada);
  });
  $('#ejemplo').addEventListener('click', () => { guardar(K_BOR, EJEMPLO); editando = null; formulario(); toast('Ejemplo cargado: papa en suelo de ceniza volcánica.'); });
  $('#limpiar').addEventListener('click', () => { localStorage.removeItem(K_BOR); formulario(); });
  prepararCarga(leerForm);
  if (abrirCarga) { $('#carga').scrollIntoView(); $('#archivo').click?.(); }
}

function registrar(e) {
  if (!Object.values(e.suelo).length && !Object.values(e.foliar).length) { toast('Ingrese al menos un dato del análisis de suelo o foliar.'); return; }
  const lista = analisis();
  const id = editando || `a${Date.now().toString(36)}`;
  const reg = { id, creado: editando ? lista.find((a) => a.id === id)?.creado : new Date().toISOString(), actualizado: new Date().toISOString(), entrada: e };
  guardar(K_AN, [reg, ...lista.filter((a) => a.id !== id)]);
  if (!editando) localStorage.removeItem(K_BOR);
  location.hash = `#/informe/${id}`;
}

/* ---------- Carga del reporte (PDF o foto) ---------- */
let pdfjs = null;
async function textoDePDF(buf) {
  if (!pdfjs) {
    pdfjs = await import('../vendor/pdfjs/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
  }
  const doc = await pdfjs.getDocument({ data: buf, isEvalSupported: false }).promise;
  const items = [];
  for (let n = 1; n <= Math.min(doc.numPages, 6); n++) {
    const pag = await doc.getPage(n);
    const tc = await pag.getTextContent();
    for (const it of tc.items) if (it.str) items.push({ str: it.str, x: it.transform[4], y: it.transform[5], w: it.width, h: Math.abs(it.transform[3]) || it.height || 10, pagina: n });
  }
  return agruparLineas(items);
}
const aBase64 = (blob) => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = mal; r.readAsDataURL(blob); });
async function achicarImagen(file) {
  const img = await createImageBitmap(file).catch(() => null);
  if (!img || Math.max(img.width, img.height) <= 2200) return file;
  const k = 2200 / Math.max(img.width, img.height);
  const cv = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  return new Promise((ok) => cv.toBlob((b) => ok(b || file), 'image/jpeg', 0.88));
}

function prepararCarga(leerForm) {
  const estado = (t) => { $('#carga-estado').innerHTML = t; };
  let archivo = null;
  const conIA = async () => {
    if (!archivo) return;
    if (!claveIA()) { estado('Para leer fotos o PDF escaneados escriba primero la clave de Gemini en <a href="#/ajustes">Ajustes de IA</a> (es gratis).'); return; }
    estado('🤖 Leyendo el reporte con IA… (10 a 30 segundos)');
    try {
      const esImg = archivo.type.startsWith('image/');
      const blob = esImg ? await achicarImagen(archivo) : archivo;
      if (blob.size > 15e6) throw new Error('El archivo pesa más de 15 MB: envíe solo las páginas del análisis o una foto.');
      const j = await leerConIA({ base64: await aBase64(blob), mime: esImg ? (blob.type || 'image/jpeg') : 'application/pdf' });
      mostrarRevision(desdeIA(j), 'IA (Gemini)', leerForm);
      estado('✅ Leído con IA. Revise cada valor con el reporte en la mano: la IA puede equivocarse.');
    } catch (e) { estado(`⛔ ${esc(e.message)}`); }
  };
  $('#leer-ia').addEventListener('click', conIA);
  $('#archivo').addEventListener('change', async (ev) => {
    archivo = ev.target.files[0]; if (!archivo) return;
    $('#revision').innerHTML = ''; $('#leer-ia').hidden = false;
    if (archivo.type.startsWith('image/')) { estado('Es una foto: se lee con IA.'); await conIA(); return; }
    estado('Leyendo el PDF en este equipo…');
    try {
      const lineas = await textoDePDF(await archivo.arrayBuffer());
      const r = leerTexto(lineas);
      if (r.valores.length >= 4) { mostrarRevision(r, 'lector de FertiLab (sin internet)', leerForm, (col) => leerTexto(lineas, { columna: col })); estado(`✅ Se encontraron ${r.valores.length} valores. Si falta alguno o la tabla del laboratorio es compleja, pruebe «Leer con IA».`); }
      else if (claveIA()) { estado(`El PDF ${lineas.length ? 'tiene poco texto legible' : 'es una imagen escaneada'}: se lee con IA…`); await conIA(); }
      else estado(`El PDF ${lineas.length ? 'tiene poco texto legible' : 'es una imagen escaneada (no tiene texto)'}. Para leerlo use «Leer con IA» (configure la clave en <a href="#/ajustes">Ajustes de IA</a>) o escriba los valores abajo.`);
    } catch (e) { estado(`⛔ No se pudo abrir el PDF (${esc(e.message)}). ¿Está protegido con contraseña? Pruebe con una foto.`); }
  });
}

function mostrarRevision(r, fuente, leerForm, releer) {
  const grupos = r.valores;
  const d = r.datos;
  const filasDatos = [['agricultor', 'Agricultor'], ['finca', 'Finca'], ['lote', 'Lote'], ['fecha', 'Fecha'], ['laboratorio', 'Laboratorio'], ['cultivoTexto', 'Cultivo en el reporte']].filter(([k]) => d[k]);
  $('#revision').innerHTML = `
    <h3>Revise lo que se leyó · ${esc(fuente)}</h3>
    <p class="muted">Tipo de análisis: <b>${r.tipo === 'foliar' ? 'foliar' : 'de suelo'}</b>${d.metodo ? ` · método: <b>${d.metodo === 'olsen' ? 'Olsen modificado' : 'Bray / Mehlich / DTPA'}</b>` : ''}${d.cultivo ? ` · cultivo reconocido: <b>${esc(cultivo(d.cultivo).nombre)}</b>` : ''}. Corrija cualquier número y desmarque lo que no corresponda.</p>
    ${r.muestras?.length > 1 && releer ? `<div class="campo" style="max-width:320px;margin-bottom:.6rem"><label for="muestra">Muestra a interpretar</label><select id="muestra">${r.muestras.map((m, i) => `<option value="${i}"${i === r.columna ? ' selected' : ''}>${esc(m)}</option>`).join('')}</select></div>` : ''}
    ${filasDatos.length ? `<p class="chips">${filasDatos.map(([k, n]) => `<span class="chip">${n}: <b>${esc(d[k])}</b></span>`).join('')}</p>` : ''}
    ${r.avisos.length ? `<ul class="avisos">${r.avisos.map((a) => `<li class="aviso">${esc(a)}</li>`).join('')}</ul>` : ''}
    ${tabla(['Usar', 'Parámetro', 'Valor', 'Unidad leída', 'Es de', 'Texto del reporte'], grupos.map((v, i) => `<tr><td><input type="checkbox" data-usar="${i}" checked aria-label="Usar ${esc(nombreParam(v.clave))}" style="min-height:auto;width:auto"></td><td><b>${esc(nombreParam(v.clave))}</b>${v.nota ? `<span class="det">${esc(v.nota)}</span>` : ''}</td><td><input data-val="${i}" value="${String(v.valor).replace('.', ',')}" inputmode="decimal" style="width:90px;min-height:36px"></td><td>${esc({ cmol: 'cmol/kg (meq)', ppm: 'ppm (mg/kg)', pct: '%', gkg: 'g/kg', dSm: 'dS/m', uScm: 'µS/cm', gcm3: 'g/cm³' }[v.unidad] || '—')}${v.p2o5 ? ' (P₂O₅)' : ''}</td><td><select data-grupo="${i}" style="min-height:36px;width:auto"><option value="suelo"${v.grupo === 'suelo' ? ' selected' : ''}>Suelo</option><option value="foliar"${v.grupo === 'foliar' ? ' selected' : ''}>Hoja</option></select></td><td class="det">${esc(v.original)}</td></tr>`))}
    <div class="acciones"><button class="btn primario" type="button" id="usar">Pasar estos valores al formulario</button><button class="btn" type="button" id="usar-interpretar">Pasar e interpretar de una vez</button></div>`;
  const aplicar = (interpretar) => {
    const elegidos = grupos.map((v, i) => ({ ...v, valor: Number(String($(`[data-val="${i}"]`).value).replace(',', '.')), grupo: $(`[data-grupo="${i}"]`).value }))
      .filter((v, i) => $(`[data-usar="${i}"]`).checked && Number.isFinite(v.valor));
    const conv = aEntrada(elegidos);
    const e = leerForm();
    const quitarUnidades = Object.keys(conv.suelo).filter((k) => ['k', 'ca', 'mg', 'na'].includes(k));
    for (const k of quitarUnidades) delete e.unidades[k];
    Object.assign(e.suelo, conv.suelo); Object.assign(e.foliar, conv.foliar); Object.assign(e.unidades, conv.unidades);
    for (const k of ['agricultor', 'finca', 'lote', 'fecha', 'laboratorio', 'metodo']) if (d[k]) e.datos[k] = d[k];
    if (d.cultivo) e.datos.cultivo = d.cultivo;
    if (conv.notas.length) toast(conv.notas.join(' · '));
    if (!editando) guardar(K_BOR, e);
    if (interpretar) { registrar(e); return; }
    importada = e; formulario(editando);
    $$('.pestanas button')[r.tipo === 'foliar' ? 2 : 1]?.click();
    toast(`Se pasaron ${elegidos.length} valores. Complete rendimiento meta y área en «Lote y cultivo».`);
  };
  $('#usar').addEventListener('click', () => aplicar(false));
  $('#muestra')?.addEventListener('change', (ev) => { const r2 = releer(Number(ev.target.value)); mostrarRevision(r2, fuente, leerForm, releer); });
  $('#usar-interpretar').addEventListener('click', () => aplicar(true));
}

/* ---------- Ajustes de IA ---------- */
function ajustes() {
  $('#main').innerHTML = `<h1>Ajustes de IA</h1>
  <div class="tarjeta"><p>La IA (Gemini, de Google) solo se usa para leer <b>fotos y PDF escaneados</b>. Los PDF con texto se leen en el equipo, sin internet y sin clave. La interpretación y la recomendación siempre las hace FertiLab, no la IA.</p>
  <ol class="guia"><li>Entre a <b>aistudio.google.com</b> con su cuenta de Google.</li><li>Toque <b>Get API key → Create API key</b> (es gratis) y cópiela.</li><li>Péguela aquí. Es la misma clave de AgroControl: si ya la puso allí, ya funciona aquí.</li></ol>
  <div class="rejilla"><div class="campo"><label for="clave">Clave de Gemini</label><input id="clave" type="password" autocomplete="off" value="${esc(claveIA())}" placeholder="AIza…"></div>
  <div class="campo"><label for="modelo">Modelo</label><input id="modelo" value="${esc(modeloIA())}"><small>Recomendado: gemini-2.5-flash</small></div></div>
  <div class="acciones"><button class="btn primario" id="guardar-ia">Guardar</button><button class="btn peligro" id="borrar-ia">Borrar clave</button></div>
  <p class="nota">La clave se guarda solo en este dispositivo. El reporte se envía a Google únicamente cuando usted toca «Leer con IA» o sube una foto.</p></div>`;
  $('#guardar-ia').addEventListener('click', () => { guardarClaveIA($('#clave').value); guardarModeloIA($('#modelo').value); toast('Ajustes guardados.'); history.back(); });
  $('#borrar-ia').addEventListener('click', () => { guardarClaveIA(''); $('#clave').value = ''; toast('Clave borrada.'); });
}

/* ---------- Informe ---------- */
const etq = (n, t) => (n == null ? esc(t || '—') : `<span class="etq n${n}">${esc(t)}</span>`);
const escala = (n) => (n == null ? '' : `<span class="escala" aria-hidden="true">${[0, 1, 2, 3, 4].map((i) => `<i class="${i === n ? `on n${n}` : ''}"></i>`).join('')}</span>`);
const COD = { def: 0, bajo: 1, ok: 2, alto: 3, exceso: 4 };
const tabla = (cab, filas, pie = '') => `<div class="tabla-cont"><table><thead><tr>${cab.map((c) => `<th${c.startsWith('#') ? ' class="num"' : ''}>${c.replace('#', '')}</th>`).join('')}</tr></thead><tbody>${filas.join('')}</tbody>${pie}</table></div>`;

function informe(id) {
  const reg = analisis().find((a) => a.id === id);
  if (!reg) { $('#main').innerHTML = '<p class="vacio">No se encontró el análisis. <a href="#/historial">Ver historial</a></p>'; return; }
  const R = analizar(reg.entrada);
  const d = R.ctx.datos; const c = R.ctx.cultivo;
  const nomCultivo = c.id === 'otro' ? (d.nombreCultivo || 'Otro cultivo') : c.nombre;
  const precios = leer(K_PRE, {});
  const area = d.area;
  const secc = [];

  secc.push(`<div class="inf-cab">
    <div class="marca"><img src="img/icon-192.png" alt="" width="52" height="52"><div><h1 style="margin:0">Informe de interpretación</h1><div class="muted">FertiLab · creada por ${AUTOR}</div></div></div>
    <dl><dt>Agricultor</dt><dd>${esc(d.agricultor || '—')}</dd><dt>Finca / lote</dt><dd>${esc([d.finca, d.lote].filter(Boolean).join(' · ') || '—')}</dd>
    <dt>Cultivo</dt><dd>${esc(nomCultivo)}${d.variedad ? ` (${esc(d.variedad)})` : ''}</dd><dt>Meta</dt><dd>${nf(d.rend, 1)} ${esc(c.unidad)} · ${nf(area, 2)} ha</dd>
    <dt>Análisis</dt><dd>${esc(d.fecha || '')} ${esc(d.laboratorio || '')}</dd></dl></div>`);
  secc.push(`<div class="acciones no-imp"><button class="btn primario" id="pdf">📄 Descargar PDF del plan</button><button class="btn" id="pdf-compartir" hidden>📤 Compartir PDF</button><button class="btn" id="imprimir">🖨️ Imprimir</button><button class="btn" id="wa">Enviar resumen por WhatsApp</button><a class="btn" href="#/editar/${id}">Editar datos</a><button class="btn" id="seguimiento">Nuevo análisis de este lote</button><button class="btn" id="duplicar">Duplicar para otro lote</button></div>`);
  secc.push(`<section class="resumen"><b>Resumen del ingeniero</b><ul>${R.resumen.map((p) => `<li>${esc(p)}</li>`).join('')}</ul><a class="no-imp" href="#plan" id="ir-plan">Ver el plan de manejo nutricional con fechas ↓</a></section>`);

  if (R.calidad.length) {
    const ic = { error: '⛔', aviso: '⚠️', falta: '📋', info: 'ℹ️' };
    secc.push(`<h2>1. Control de calidad del análisis</h2><ul class="avisos">${R.calidad.map((a) => `<li class="${a.tipo}">${ic[a.tipo]} ${esc(a.texto)}</li>`).join('')}</ul>`);
  }

  // Suelo
  if (R.suelo.filas.length) {
    secc.push(`<h2>2. Interpretación del suelo</h2><p class="muted">Rangos: ${esc(R.suelo.perfil)}.${R.suelo.textura ? ` Textura: <b>${esc(R.suelo.textura.clase)}</b>${R.suelo.textura.arena != null ? ` (arena ${nf(R.suelo.textura.arena)}%, limo ${nf(R.suelo.textura.limo)}%, arcilla ${nf(R.suelo.textura.arcilla)}%)` : ''}.` : ''}</p>`);
    secc.push(tabla(['Parámetro', '#Valor', 'Unidad', 'Nivel', 'Comentario'], R.suelo.filas.map((f) => `<tr><td>${esc(f.nombre)}</td><td class="num"><b>${nf(f.valor, 2)}</b></td><td>${esc(f.unidad)}</td><td>${etq(f.nivel, f.etiqueta)}${escala(f.nivel)}</td><td>${esc(f.extra)}</td></tr>`)));
    if (R.suelo.relaciones.length) secc.push(`<h3>Relaciones entre bases</h3>${tabla(['Relación', '#Valor', 'Ideal', 'Estado', 'Qué significa'], R.suelo.relaciones.map((r) => `<tr><td>${r.nombre}</td><td class="num"><b>${nf(r.valor, 1)}</b></td><td>${r.ideal}</td><td>${etq(r.estado === 'Adecuado' ? 2 : r.estado === 'Bajo' ? 1 : 3, r.estado)}</td><td>${esc(r.texto)}</td></tr>`))}`);
    if (R.suelo.alertas.length) secc.push(`<ul class="avisos" style="margin-top:.8rem">${R.suelo.alertas.map((a) => `<li class="aviso">${esc(a)}</li>`).join('')}</ul>`);
  }

  // Enmiendas
  secc.push('<h2>3. Enmiendas (corrección de acidez, calcio y sodio)</h2>');
  if (R.enmiendas.lista.length) {
    secc.push(R.enmiendas.lista.map((e) => `<div class="tarjeta aplic"><b>${esc(e.producto)}</b>${e.tha != null ? `<div class="kpis"><div class="kpi"><small>Dosis</small><b>${nf(e.tha, 1)}</b> <span>t/ha</span></div><div class="kpi"><small>Para ${nf(area, 2)} ha</small><b>${nf(e.total, 1)}</b> <span>t</span></div><div class="kpi"><small>Sacos de 50 kg/ha</small><b>${nf(e.sacos)}</b></div></div>` : ''}<p><b>Cómo:</b> ${esc(e.cuando)}</p><p class="det">Por qué: ${esc(e.porque)}</p></div>`).join(''));
  } else secc.push(`<p class="tarjeta">No necesita cal ni yeso: ${R.suelo.satAl != null ? `la saturación de aluminio (${nf(R.suelo.satAl, 1)}%) está dentro de lo que tolera el cultivo (${cultivo(c.id).alMax}%)` : 'el pH y las bases no lo justifican'}.</p>`);

  // Necesidad
  const N = R.necesidad;
  secc.push(`<h2>4. Necesidad de nutrientes</h2><p class="muted">Para ${nf(d.rend, 1)} ${esc(c.unidad)}${c.perenne ? ' (dosis anual)' : ' (dosis por ciclo)'}.</p>`);
  const etN = { N: 'N', P: 'P₂O₅', K: 'K₂O', Mg: 'MgO', Ca: 'CaO', S: 'S' };
  secc.push(`<div class="kpis">${Object.entries(etN).map(([k, t]) => `<div class="kpi"><small>${t}</small><b>${nf(N.kg[k])}</b> <span>kg/ha</span></div>`).join('')}</div>`);
  secc.push(tabla(['Nutriente', '#kg/ha', 'Cómo se calculó'], Object.entries(etN).map(([k, t]) => `<tr><td>${t}</td><td class="num"><b>${nf(N.kg[k])}</b></td><td class="det" style="margin:0">${esc(N.detalle[k].razones.join(' · '))}</td></tr>`)));

  // Programa
  const F = R.formula;
  const filaProd = (p) => { const pr = precios[p.id] ?? ''; return `<tr data-prod="${p.id}" data-kg="${p.kg}"><td>${esc(p.nombre)}</td><td class="num"><b>${nf(p.kg)}</b></td><td class="num">${nf(p.kg / 50, 1)}</td><td class="num">${nf((p.kg * area) / 50, 1)}</td><td class="num"><input class="precio" data-precio="${p.id}" inputmode="decimal" value="${esc(pr)}" aria-label="Precio por saco de ${esc(p.nombre)}" placeholder="$"></td><td class="num costo"></td></tr>`; };
  const todos = [...F.productos, ...R.micros.map((m) => ({ id: m.id, nombre: m.nombre, kg: m.kg }))];
  secc.push(`<h2>5. Programa de fertilización al suelo</h2>`);
  secc.push(tabla(['Producto', '#kg/ha', '#Sacos 50 kg/ha', `#Sacos para ${nf(area, 2)} ha`, '#Precio saco', '#Costo lote'], todos.map(filaProd), `<tfoot><tr><td>Total</td><td class="num">${nf(todos.reduce((t, p) => t + p.kg, 0))}</td><td class="num">${nf(todos.reduce((t, p) => t + p.kg, 0) / 50, 1)}</td><td class="num">${nf((todos.reduce((t, p) => t + p.kg, 0) * area) / 50, 1)}</td><td></td><td class="num" id="costo-total"></td></tr></tfoot>`));
  secc.push(`<p class="muted">Aporte real del programa (kg/ha): N ${F.real.N} · P₂O₅ ${F.real.P} · K₂O ${F.real.K} · MgO ${F.real.Mg} · CaO ${F.real.Ca} · S ${F.real.S}. Escriba el precio del saco y FertiLab calcula el costo (queda guardado).</p>`);
  if (F.avisos.length) secc.push(`<ul class="avisos">${F.avisos.map((a) => `<li class="info">${esc(a)}</li>`).join('')}</ul>`);
  if (R.alternativas.length) {
    secc.push(`<details class="tarjeta"><summary>Alternativa con fórmula completa del mercado (${esc(R.alternativas[0].nombre.replace('Fórmula ', ''))} y otras)</summary>
      <p class="muted">Misma necesidad de nutrientes, armada con una fórmula completa y sus complementos. «Cubre» es la parte del N-P-K que pone la fórmula. ${cultivo(c.id).cl ? '<b>Cultivo sensible al cloro:</b> pida la fórmula hecha con sulfato de potasio.' : ''}</p>
      ${tabla(['Opción', 'Productos (kg/ha)', '#Total kg/ha', '#Sacos para el lote', '#Cubre N-P-K'], R.alternativas.map((a) => `<tr><td><b>${esc(a.nombre)}</b></td><td>${a.productos.map((p) => `${esc(p.nombre.split(' (')[0])}: <b>${nf(p.kg)}</b>`).join('<br>')}</td><td class="num">${nf(a.totalKg)}</td><td class="num">${nf((a.totalKg * area) / 50, 1)}</td><td class="num">${a.cubre}%</td></tr>`))}
      <p class="nota">La fórmula se aplica en la primera fertilización (lleva el fósforo); los complementos siguen el reparto por etapa de arriba.</p></details>`);
  }
  if (R.micros.length) secc.push(`<p class="nota">Micronutrientes al suelo: ${R.micros.map((m) => `${esc(m.nombre)} ${m.kg} kg/ha (${esc(m.porque.toLowerCase())})`).join('; ')}. ${esc(R.micros[0].cuando)}</p>`);

  // Fraccionamiento
  secc.push(`<h3>Reparto por etapa${d.dens ? ` (${nf(d.dens)} plantas/ha)` : ''}</h3>`);
  secc.push(R.plan.map((a, i) => `<div class="tarjeta aplic"><b>Aplicación ${i + 1}: ${esc(a.etapa)}</b> <span class="muted">${a.dia != null ? `· día ${a.dia} ` : ''}· ${nf(a.total)} kg/ha · ${nf((a.total * area) / 50, 1)} sacos para el lote${a.gPlanta != null ? ` · <b>${nf(a.gPlanta)} g/planta</b>` : ''}</span>
    ${a.sem ? `<p class="muted">Fertirriego: ${a.sem} semanas. Divida en dosis semanales (o 2–3 veces por semana) según la columna «por semana».</p>` : ''}
    ${a.items.length ? tabla(['Producto', '#kg/ha', '#kg para el lote', ...(a.sem ? ['#kg/ha por semana', '#kg lote por semana'] : []), ...(d.dens && !a.sem ? ['#g/planta'] : [])], a.items.map((it) => `<tr><td>${esc(it.nombre)}</td><td class="num">${nf(it.kg)}</td><td class="num">${nf(it.kg * area, 1)}</td>${a.sem ? `<td class="num"><b>${nf(it.kg / a.sem, 1)}</b></td><td class="num">${nf((it.kg * area) / a.sem, 2)}</td>` : ''}${d.dens && !a.sem ? `<td class="num">${nf(it.gPlanta)}</td>` : ''}</tr>`)) : '<p class="muted">Sin productos en esta etapa.</p>'}</div>`).join(''));
  secc.push(`<p class="nota">Mezcle solo productos compatibles (no junte nitrato de calcio con sulfatos ni fosfatos; no mezcle urea con cal). Aplique con el suelo húmedo y tape o incorpore la urea. ${esc(c.notas || '')}</p>`);

  // Foliar
  if (R.foliar.filas.length) {
    const ancho = (v) => Math.min(50, Math.abs(v) / 2);
    secc.push(`<h2>6. Diagnóstico foliar</h2><p class="muted">Hoja de referencia: ${esc(c.hoja)}</p>`);
    secc.push(`<div class="kpis"><div class="kpi"><small>Índice de desbalance (promedio |DOP|)</small><b>${nf(R.foliar.ibk)}</b> <span>${R.foliar.ibk <= 15 ? 'balanceado' : R.foliar.ibk <= 30 ? 'desbalance moderado' : 'desbalance fuerte'}</span></div><div class="kpi"><small>Orden de limitantes</small><b style="font-size:1.05rem">${R.foliar.limitantes.length ? R.foliar.limitantes.map((x) => x.n).join(' > ') : 'Ninguno'}</b></div></div>`);
    secc.push(`<h3>Desviación del óptimo (DOP, %) — negativo falta, positivo sobra</h3><div class="dop" role="img" aria-label="Desviación de cada nutriente respecto al óptimo del cultivo">${R.foliar.orden.map((f) => `<div class="dop-fila" title="${esc(f.nombre)}: ${f.valor} ${f.unidad} (suficiencia ${f.rango[0]}–${f.rango[1]}) · DOP ${f.dop}%"><span>${esc(f.nombre)}</span><span class="dop-pista"><span class="dop-barra ${f.dop < 0 ? 'neg' : 'pos'} bg${COD[f.cod]}" style="width:${ancho(f.dop)}%"></span></span><span class="num"><b>${f.dop > 0 ? '+' : ''}${f.dop}%</b></span></div>`).join('')}<div class="dop-eje"><span></span><span><span>−100%</span><span>0 = óptimo</span><span>+100%</span></span><span></span></div></div>`);
    secc.push(tabla(['Nutriente', '#Valor', 'Suficiencia', '#DOP', 'Estado'], R.foliar.filas.map((f) => `<tr><td>${esc(f.nombre)}</td><td class="num"><b>${f.valor}</b> ${f.unidad}</td><td>${f.rango[0]}–${f.rango[1]}</td><td class="num">${f.dop > 0 ? '+' : ''}${f.dop}%</td><td>${etq(COD[f.cod], f.etiqueta)}</td></tr>`)));
    if (R.foliar.relaciones.length) secc.push(`<h3>Relaciones en la hoja</h3>${tabla(['Relación', '#Valor', '#Óptimo del cultivo', 'Estado', 'Interpretación'], R.foliar.relaciones.map((r) => `<tr><td>${r.nombre}</td><td class="num">${nf(r.valor, 2)}</td><td class="num">${nf(r.optimo, 2)}</td><td>${etq(r.estado === 'Adecuado' ? 2 : r.estado === 'Bajo' ? 1 : 3, r.estado)}</td><td>${esc(r.texto)}</td></tr>`))}`);
    secc.push(`<h2>7. Diagnóstico integrado suelo + hoja</h2>`);
    secc.push(tabla(['Nutriente', 'Hoja', 'Suelo', 'Diagnóstico', 'Qué hacer'], R.integrado.map((x) => `<tr><td><b>${esc(x.nombre)}</b></td><td>${esc(x.hoja)}</td><td>${esc(x.suelo)}</td><td>${etq(x.grav >= 3 ? 0 : x.grav === 2 ? 1 : 2, x.dx)}</td><td>${esc(x.accion)}</td></tr>`)));
  }

  // Programa foliar
  secc.push(`<h2>${R.foliar.filas.length ? '8' : '6'}. Programa foliar de corrección</h2>`);
  if (R.foliares.length) {
    secc.push(tabla(['Nutriente', 'Motivo', 'Producto', 'Dosis', 'Tanque 200 L', 'Frecuencia'], R.foliares.map((f) => `<tr><td><b>${esc(f.nombre)}</b></td><td>${esc(f.por)}</td><td>${esc(f.prod)}${f.nota ? `<span class="det">${esc(f.nota)}</span>` : ''}</td><td>${esc(f.dosis)}</td><td>${esc(f.tanque)}</td><td>${esc(f.apps)}</td></tr>`)));
    secc.push('<p class="nota">Volumen orientativo: 200–400 L/ha según el tamaño del cultivo. Ajustar el pH del caldo a 5,5–6,5, aplicar en horas frescas (antes de las 10 h o después de las 16 h), con adherente, y hacer prueba de compatibilidad en un frasco antes de mezclar en el tanque.</p>');
  } else secc.push('<p class="tarjeta">No se necesitan foliares de corrección con los datos ingresados.</p>');

  // Mejores moléculas del mercado (Ecuador / Colombia)
  {
    const Mk = R.mercado;
    secc.push(`<h2 id="mercado">Mejores moléculas del mercado</h2>
      <div class="acciones no-imp" role="group" aria-label="Mercado">${['Ecuador', 'Colombia'].map((p) => `<button class="btn${Mk.pais === p ? ' primario' : ''}" data-pais="${p}" aria-pressed="${Mk.pais === p}">${p === 'Ecuador' ? '🇪🇨 Químicos ecuatorianos' : '🇨🇴 Químicos colombianos'}</button>`).join('')}</div>
      <p class="muted">${Mk.bandera} <b>${esc(Mk.titulo)}</b>: para cada necesidad de este análisis, las moléculas ordenadas de la más eficiente a la más económica. Se consiguen en ${esc(Mk.donde)}. Los nombres comerciales son ejemplos: confirme el registro vigente en ${esc(Mk.registro)} y la dosis de la etiqueta.</p>
      ${Mk.grupos.length ? tabla(['Necesidad', 'Puesto', 'Molécula', 'Por qué', 'Ejemplo comercial'], Mk.grupos.flatMap((g) => g.opciones.map((o, i) => `<tr>${i === 0 ? `<td rowspan="${g.opciones.length}"><b>${esc(g.titulo)}</b><span class="det">${esc(g.motivo)}</span></td>` : ''}<td class="num">${o.puesto === 1 ? '🥇' : o.puesto === 2 ? '🥈' : '🥉'}</td><td><b>${esc(o.molecula)}</b></td><td>${esc(o.ventaja)}${o.cuidado ? `<span class="det">Cuidado: ${esc(o.cuidado)}</span>` : ''}</td><td>${esc(o.ejemplo || 'Genérico (varias marcas)')}</td></tr>`))) : '<p class="tarjeta">No hay necesidades que corregir con productos.</p>'}`);
  }

  // Sanidad por labor (papa, maíz, tomate bajo invernadero): opciones ordenadas por eficacia
  if (R.sanidad) {
    const S = R.sanidad;
    const fl = (dd) => new Date(`${sumarDias(R.calendario.inicio, dd)}T12:00:00`).toLocaleDateString('es-EC', { day: 'numeric', month: 'short' });
    const fila = (x) => x.origen === 'futureco'
      ? `<tr class="fila-fut"><td>${x.mejor ? '<span class="etq n2">la mejor</span>' : ''}<b>Futureco</b></td><td><a href="${x.url}" target="_blank" rel="noopener"><b>${esc(x.nombre)}</b></a><span class="det">${esc(x.ia)}</span></td><td>${esc(x.uso)}</td><td>${esc(x.dosis)}</td></tr>`
      : x.origen === 'abq'
      ? `<tr class="fila-abq"><td>${x.mejor ? '<span class="etq n2">la mejor</span>' : ''}<b>Agro Biolquim</b></td><td><a href="${x.url}" target="_blank" rel="noopener"><b>${esc(x.nombre)}</b></a><span class="det">${esc(x.ia)}</span></td><td>${esc(x.uso)}</td><td>${esc(x.dosis)}</td></tr>`
      : `<tr><td>${x.mejor ? '<span class="etq n2">la mejor</span>' : ''}${S.bandera} Mercado</td><td><b>${esc(x.m)}</b></td><td>${esc(x.uso)}</td><td>${esc(x.ej)}${x.sinDosis ? '' : '<span class="det">Dosis de la etiqueta</span>'}</td></tr>`;
    secc.push(`<h2 id="sanidad">Sanidad y desinfección de semilla · ${esc(S.titulo)}</h2>
      <p class="muted">${S.bandera} Programa por labor. En cada labor las opciones van <b>de la más eficaz a la alternativa</b>: primero «la mejor», sea de <b>Agro Biolquim</b> o del <b>mercado de ${esc(S.pais)}</b> (cambie el país con los botones de «Mejores moléculas del mercado»).</p>
      ${S.alertas.length ? `<div class="tarjeta alerta-san"><b>🔎 Lo que dice su análisis sobre la sanidad</b><ul>${S.alertas.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></div>` : ''}
      ${tabla(['Plaga o enfermedad', 'Lo mejor para controlarla', 'Claves de manejo'], S.plagas.map((p) => `<tr><td><b>${esc(p.nombre)}</b><span class="det"><i>${esc(p.cientifico)}</i></span></td><td><b>${esc(p.mejor)}</b></td><td><ul class="det-lista">${p.claves.map((k) => `<li>${esc(k)}</li>`).join('')}</ul></td></tr>`))}
      ${S.etapas.map((et) => `<div class="tarjeta aplic san"><b>🛡️ ${esc(et.labor)}</b> <span class="muted">${et.d != null ? `· día ${et.d} · ${fl(et.d)}` : ''}</span><p class="muted">${esc(et.objetivo)}</p>
        <ul>${et.practicas.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        ${et.opciones.length ? tabla(['Opción', 'Producto o molécula', 'Para qué', 'Dosis o ejemplo'], et.opciones.map(fila)) : ''}</div>`).join('')}
      <p class="nota">${esc(S.nota)}</p>`);
  }

  // Portafolio Futureco Bioscience como referencia
  if (R.futureco?.lista.length) {
    const Fu = R.futureco;
    const msgF = `Hola Agro Biolquim, según el análisis de FertiLab (${nomCultivo}${d.lote ? `, ${d.lote}` : ''}) me interesan estos productos Futureco: ${Fu.lista.map((p) => p.nombrePais).join(', ')}. ¿Tienen disponibilidad y precio?`;
    secc.push(`<h2 id="futureco">Corrección con el portafolio Futureco Bioscience</h2><p class="muted">Correctores y bioestimulantes de Futureco Bioscience (España) que responden a lo que mostró este análisis, con el nombre comercial en ${esc(Fu.pais)} cuando la empresa lo indica. Composición y dosis de las fichas técnicas oficiales; confirme el registro vigente en ${Fu.pais === 'Colombia' ? 'el ICA' : 'Agrocalidad'}.</p>
      ${tabla(['Producto', 'Composición', 'Por qué (según su análisis)', 'Dosis de la ficha'], Fu.lista.map((p) => `<tr><td><a href="${p.url}" target="_blank" rel="noopener"><b>${esc(p.nombrePais)}</b></a>${p.enPais ? `<span class="det">${esc(p.nombre)} en España</span>` : ''}</td><td>${esc(p.comp)}</td><td>${p.motivos.map((m) => esc(m)).join('<br>')}</td><td>${esc(p.dosis)}</td></tr>`))}
      <div class="acciones no-imp"><a class="btn" href="https://wa.me/${WHATSAPP[Fu.pais]}?text=${encodeURIComponent(msgF)}" target="_blank" rel="noopener">Consultar estos productos por WhatsApp (${Fu.pais})</a></div>`);
  }

  // Programa Futureco por etapa del cultivo
  if (R.programaFut?.etapas.length) {
    const PF = R.programaFut;
    const filaP = (x) => `<tr class="fila-fut"><td><a href="${x.url}" target="_blank" rel="noopener"><b>${esc(x.nombrePais)}</b></a>${x.enPais ? `<span class="det">${esc(x.nombre)} en España</span>` : ''}<span class="det">${esc(x.comp)}</span></td><td>${x.tipo === 'corrige' ? `<span class="etq n0">corrige</span> ${esc(x.corrige.join(', '))}<br>` : '<span class="etq n2">preventivo</span><br>'}${esc(x.porque)}</td><td>${esc(x.dosis)}</td></tr>`;
    const todos = [...new Set(PF.etapas.flatMap((e) => e.items.map((x) => x.nombrePais)))];
    const msgP = `Hola Agro Biolquim, según FertiLab (${nomCultivo}${d.lote ? `, ${d.lote}` : ''}) necesito el programa Futureco: ${todos.join(', ')}. ¿Tienen disponibilidad y precio?`;
    secc.push(`<h2 id="programa-futureco">Programa Futureco por etapa del cultivo (${esc(PF.pais)})</h2>
      <p class="muted">Cada producto va en la etapa en que el cultivo lo aprovecha, con el nombre comercial de ${esc(PF.pais)} y la dosis de la ficha técnica. <b>Corrige</b> = el análisis mostró ${PF.deficiencias.length ? esc(PF.deficiencias.join(', ')) : 'la carencia indicada'}; <b>preventivo</b> = lo pide la etapa aunque el análisis esté bien. <a class="no-imp" href="#/futureco/${PF.pais}">Ver los ${Object.keys(FUTURECO).length} productos Futureco</a>.</p>
      ${PF.etapas.map((e) => `<div class="tarjeta aplic san"><b>🌱 ${esc(e.fase)}</b> <span class="muted">· ${esc(e.cuando)}</span>${tabla(['Producto', 'Por qué', 'Dosis'], e.items.map(filaP))}</div>`).join('')}
      ${PF.estres.length ? `<div class="tarjeta aplic san"><b>⚡ Cuando ocurra (cualquier etapa)</b>${tabla(['Producto', 'Situación', 'Dosis'], PF.estres.map(filaP))}</div>` : ''}
      <p class="nota">No mezcle calcio con fosfatos ni Ecosalt con fósforo en el mismo tanque; haga una prueba de compatibilidad en un volumen pequeño. Confirme el registro vigente en ${PF.pais === 'Colombia' ? 'el ICA' : 'Agrocalidad'}.</p>
      <div class="acciones no-imp"><a class="btn" href="https://wa.me/${WHATSAPP[PF.pais]}?text=${encodeURIComponent(msgP)}" target="_blank" rel="noopener">Pedir el programa por WhatsApp (${PF.pais})</a></div>`);
  }

  // Complemento Agro Biolquim
  if (R.complementos.length) {
    const pais = d.pais === 'Colombia' ? 'Colombia' : 'Ecuador';
    const msg = `Hola Agro Biolquim, según el análisis de FertiLab (${nomCultivo}${d.lote ? `, ${d.lote}` : ''}) necesito: ${R.complementos.map((p) => p.nombre).join(', ')}. ¿Me ayudan con precio y disponibilidad?`;
    secc.push(`<h2>Complemento Agro Biolquim recomendado</h2><p class="muted">Bioestimulantes y nutrición foliar que refuerzan el programa según lo que mostró este análisis.</p>
      <div class="comp-grid">${R.complementos.map((p) => `<div class="tarjeta comp"><b>${esc(p.nombre)}</b><span class="muted">${esc(p.tipo)}</span><ul>${p.motivos.map((m) => `<li>${esc(m)}</li>`).join('')}</ul><p><b>Dosis:</b> ${esc(p.dosis)} · ${esc(p.via)}</p><a class="no-imp" href="${p.url}" target="_blank" rel="noopener">Ver ficha técnica →</a></div>`).join('')}</div>
      <div class="acciones no-imp"><a class="btn lima" href="https://wa.me/${WHATSAPP[pais]}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">Pedir estos productos por WhatsApp (${pais})</a></div>`);
  }

  // Plan de manejo nutricional
  const evo = evolucion(reg, R);
  const nPlan = (R.foliar.filas.length ? 9 : 7) + (evo ? 1 : 0);
  if (evo) secc.push(`<h2>${nPlan - 1}. Evolución del lote</h2><p class="muted">${evo.n} análisis de ${esc(d.agricultor || '')} · ${esc([d.finca, d.lote].filter(Boolean).join(' · '))}. La flecha compara con el análisis anterior; «mejora» significa que se acerca al óptimo del cultivo.</p>${evo.html}`);
  secc.push(`<h2 id="plan">${nPlan}. Plan de manejo nutricional</h2>`);
  if (R.indice) {
    const I = R.indice; const ni = I.valor >= 85 ? 2 : I.valor >= 70 ? 3 : I.valor >= 50 ? 1 : 0;
    secc.push(`<div class="kpis"><div class="kpi"><small>Índice de fertilidad FertiLab</small><b>${I.valor}</b> <span>/ 100 · ${etq(ni, I.clase)}</span><div class="medidor" aria-hidden="true"><i class="bg${ni}" style="width:${I.valor}%"></i></div></div>
      <div class="kpi"><small>Factor que más limita (ley del mínimo)</small><b style="font-size:1.1rem">${I.limitante ? esc(I.limitante.nombre) : 'Ninguno importante'}</b> <span>${I.limitante ? `puntaje ${I.limitante.puntaje}/100: corregirlo primero rinde más que subir lo demás` : ''}</span></div></div>`);
    secc.push(`<details class="no-imp"><summary>Ver cómo se calculó el índice</summary>${tabla(['Componente', '#Puntaje', '#Peso'], [...I.componentes].sort((a, b) => a.puntaje - b.puntaje).map((x) => `<tr><td>${esc(x.nombre)}</td><td class="num">${x.puntaje}</td><td class="num">${String(x.peso).replace('.', ',')}</td></tr>`))}</details>`);
  }
  const C = R.calendario;
  const ICO = { enmienda: '🪨', suelo: '🌱', foliar: '💧', monitoreo: '🔬', sanidad: '🛡️' };
  const fLarga = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('es-EC', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  secc.push(`<h3>Calendario${d.inicio ? '' : ' (inicio supuesto: 30 días después del análisis; ponga la fecha real en «Editar datos»)'}</h3><p class="muted">Día 0 = ${fLarga(C.inicio)} (siembra o inicio del programa).</p>
    <ol class="crono">${C.eventos.map((ev) => `<li class="ev-${ev.tipo}"><div class="ev-fecha"><b>${fLarga(ev.fecha)}</b><span>día ${ev.dias > 0 ? '+' : ''}${ev.dias}</span></div><div><b>${ICO[ev.tipo]} ${esc(ev.titulo)}</b>${ev.detalle.length ? `<ul>${ev.detalle.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div></li>`).join('')}</ol>
    <div class="acciones no-imp"><button class="btn" id="ics">📅 Agregar al calendario del celular</button></div>`);
  if (R.metas.length) secc.push(`<h3>Metas para el próximo análisis</h3>${tabla(['Indicador', 'Hoy', 'Meta'], R.metas.map((m) => `<tr><td>${esc(m.que)}</td><td>${esc(m.hoy)}</td><td><b>${esc(m.meta)}</b></td></tr>`))}<p class="nota">Si en el próximo análisis las metas no se mueven, el problema no es la dosis: revise drenaje, compactación, raíces y la forma de aplicar.</p>`);

  secc.push(`<div class="firmas"><div>${AUTOR}<br><span class="muted">Ingeniero agrónomo</span></div><div>${esc(d.agricultor || 'Agricultor')}<br><span class="muted">Recibí conforme</span></div></div>
    <p class="muted" style="text-align:center;margin-top:1.5rem">Generado con FertiLab — creada por ${AUTOR}. Repita el análisis de suelo cada 1–2 años y el foliar en cada ciclo para ajustar el programa.</p>`);

  $('#main').innerHTML = secc.join('');
  const recalcular = () => {
    let tot = 0; let falta = false;
    $$('tr[data-prod]').forEach((tr) => {
      const p = Number(String(precios[tr.dataset.prod] ?? '').replace(',', '.'));
      const c2 = p > 0 ? (Number(tr.dataset.kg) * area / 50) * p : null;
      if (c2 == null) falta = true; else tot += c2;
      $('.costo', tr).textContent = c2 == null ? '—' : `$${nf(c2, 2)}`;
    });
    $('#costo-total').textContent = tot ? `$${nf(tot, 2)}${falta ? ' *' : ''}` : '—';
  };
  $$('[data-precio]').forEach((i) => i.addEventListener('input', () => { precios[i.dataset.precio] = i.value; guardar(K_PRE, precios); recalcular(); }));
  recalcular();
  $('#imprimir').addEventListener('click', () => print());
  const hacerPDF = async (boton) => {
    const txt = boton.textContent; boton.disabled = true; boton.textContent = 'Preparando PDF…';
    try { return await crearPDF(R, { todos }); } catch (err) { toast(`No se pudo crear el PDF: ${err.message}`); return null; } finally { boton.disabled = false; boton.textContent = txt; }
  };
  $('#pdf').addEventListener('click', async (ev) => { const doc = await hacerPDF(ev.currentTarget); if (doc) { doc.save(nombreArchivo(R)); toast('PDF descargado: búsquelo en «Descargas».'); } });
  const compartir = $('#pdf-compartir');
  if (navigator.canShare?.({ files: [new File([''], 'x.pdf', { type: 'application/pdf' })] })) {
    compartir.hidden = false;
    compartir.addEventListener('click', async (ev) => {
      const doc = await hacerPDF(ev.currentTarget); if (!doc) return;
      const archivo = new File([doc.output('blob')], nombreArchivo(R), { type: 'application/pdf' });
      try { await navigator.share({ files: [archivo], title: `Plan FertiLab — ${nomCultivo}` }); } catch (err) { if (err.name !== 'AbortError') doc.save(archivo.name); }
    });
  }
  $$('[data-pais]').forEach((b) => b.addEventListener('click', () => {
    const lista = analisis(); const a = lista.find((x) => x.id === id); a.entrada.datos.pais = b.dataset.pais; guardar(K_AN, lista);
    informe(id); $('#mercado').scrollIntoView();
  }));
  $('#ir-plan')?.addEventListener('click', (ev) => { ev.preventDefault(); $('#plan').scrollIntoView({ behavior: 'smooth' }); });
  $('#ics').addEventListener('click', () => {
    const f = (iso) => iso.replaceAll('-', '');
    const lim = (s) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FertiLab//Ing. Agr. Rafael Patino//ES', ...R.calendario.eventos.flatMap((ev, i) => {
      const fin = new Date(`${ev.fecha}T12:00:00Z`); fin.setUTCDate(fin.getUTCDate() + 1);
      return ['BEGIN:VEVENT', `UID:${id}-${i}@fertilab`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, `DTSTART;VALUE=DATE:${f(ev.fecha)}`, `DTEND;VALUE=DATE:${f(fin.toISOString().slice(0, 10))}`,
        `SUMMARY:${lim(`${ev.titulo} · ${d.lote || nomCultivo}`)}`, `DESCRIPTION:${lim([`${nomCultivo} · ${d.agricultor || ''}`, ...ev.detalle].join('\n'))}`, 'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:FertiLab', 'END:VALARM', 'END:VEVENT'];
    }), 'END:VCALENDAR'].join('\r\n');
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    Object.assign(document.createElement('a'), { href: url, download: `plan-${(d.lote || nomCultivo).replace(/\W+/g, '-')}.ics` }).click(); setTimeout(() => URL.revokeObjectURL(url), 4000);
  });
  $('#wa').addEventListener('click', () => {
    const t = [`*FertiLab — ${nomCultivo}*`, `${d.agricultor || ''} ${d.lote ? `· ${d.lote}` : ''}`.trim(), '', ...R.resumen.map((p) => `• ${p}`), '', '*Productos por hectárea:*',
      ...todos.map((p) => `• ${p.nombre}: ${p.kg} kg (${nf(p.kg / 50, 1)} sacos)`), ...(R.foliares.length ? ['', '*Foliares:*', ...R.foliares.map((f) => `• ${f.nombre}: ${f.prod}, ${f.dosis}`)] : []),
      ...(R.complementos.length ? ['', '*Complemento Agro Biolquim:*', ...R.complementos.map((p) => `• ${p.nombre}: ${p.dosis}`)] : []),
      '', '*Calendario:*', ...R.calendario.eventos.map((ev) => `• ${ev.fecha}: ${ev.titulo}`), '', `_${AUTOR}_`].join('\n');
    open(`https://wa.me/?text=${encodeURIComponent(t)}`, '_blank', 'noopener');
  });
  $('#seguimiento').addEventListener('click', () => {
    const e = structuredClone(reg.entrada); e.datos.fecha = hoy(); e.datos.laboratorio = ''; e.datos.inicio = ''; e.suelo = {}; e.foliar = {}; e.unidades = {};
    guardar(K_BOR, e); location.hash = '#/nuevo'; toast('Mismo agricultor, lote y cultivo. Cargue el nuevo análisis: el informe mostrará la evolución del lote.');
  });
  $('#duplicar').addEventListener('click', () => {
    const e = structuredClone(reg.entrada); e.datos.lote = ''; e.suelo = {}; e.foliar = {}; e.unidades = {};
    guardar(K_BOR, e); location.hash = '#/nuevo'; toast('Se copiaron agricultor, cultivo y opciones. Ingrese el análisis del nuevo lote.');
  });
}

/* ---------- Evolución del lote: compara con análisis anteriores del mismo lote ---------- */
const clave = (d) => [d.agricultor, d.finca, d.lote].map((x) => String(x || '').normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase()).join('|');
function evolucion(reg, R) {
  const d = reg.entrada.datos;
  if (!d.lote && !d.finca) return null;
  const k = clave(d);
  const mismos = analisis().filter((a) => clave(a.entrada.datos) === k);
  if (mismos.length < 2) return null;
  const orden = mismos.map((a) => ({ a, R: a.id === reg.id ? R : analizar(a.entrada) })).sort((x, y) => String(x.a.entrada.datos.fecha || x.a.creado).localeCompare(String(y.a.entrada.datos.fecha || y.a.creado)) || String(x.a.creado).localeCompare(String(y.a.creado))).slice(-5);
  const c = cultivo(d.cultivo);
  // Distancia al óptimo: 0 = ideal. Sirve para decir si el cambio es mejora.
  const distNivel = (n) => (n == null ? null : n === 2 ? 0 : n === 3 ? 0.3 : n < 2 ? 2 - n : n - 3 + 0.3);
  const filas = [
    ['pH', (x) => x.ctx.datos && x.suelo.filas.find((f) => f.clave === 'ph')?.valor, (v) => Math.max(0, c.ph[0] - v, v - c.ph[1]), 1],
    ['Saturación de Al (%)', (x) => x.suelo.satAl, (v) => Math.max(0, v - c.alMax), 1],
    ...['mo', 'p', 'k', 'ca', 'mg', 's', 'zn', 'b'].map((cl) => [null, (x) => x.suelo.filas.find((f) => f.clave === cl), null, 2, cl]),
    ['Índice de fertilidad', (x) => x.indice?.valor, (v) => 100 - v, 0],
  ];
  const fmt = (v, dec) => (v == null ? '—' : nf(v, dec));
  const cuerpo = [];
  for (const [nombre, get, dist, dec, cl] of filas) {
    let vals; let distF; let titulo = nombre;
    if (cl) {
      const fs = orden.map((o) => get(o.R));
      if (fs.every((f) => !f)) continue;
      titulo = `${fs.find(Boolean).nombre} (${fs.find(Boolean).unidad})`;
      vals = fs.map((f) => f?.valor ?? null); distF = (i) => distNivel(fs[i]?.nivel);
    } else {
      vals = orden.map((o) => get(o.R) ?? null);
      if (vals.every((v) => v == null)) continue;
      distF = (i) => (vals[i] == null ? null : dist(vals[i]));
    }
    const n = vals.length - 1; let tend = '';
    const ant = [...vals.keys()].slice(0, n).reverse().find((i) => vals[i] != null);
    if (vals[n] != null && ant != null) {
      const dd = distF(n) - distF(ant);
      const flecha = vals[n] > vals[ant] ? '↑' : vals[n] < vals[ant] ? '↓' : '→';
      tend = Math.abs(dd) < 1e-9 ? `${flecha} sin cambio` : dd < 0 ? `${flecha} <span class="etq n2">mejora</span>` : `${flecha} <span class="etq n0">empeora</span>`;
    }
    cuerpo.push(`<tr><td>${esc(titulo)}</td>${vals.map((v) => `<td class="num">${fmt(v, dec)}</td>`).join('')}<td>${tend}</td></tr>`);
  }
  const cab = ['Indicador', ...orden.map((o) => `#${o.a.entrada.datos.fecha || o.a.creado.slice(0, 10)}${o.a.id === reg.id ? ' (este)' : ''}`), 'Tendencia'];
  return { n: mismos.length, html: tabla(cab, cuerpo) };
}

/* ---------- Historial ---------- */
function historial() {
  const lista = analisis();
  $('#main').innerHTML = `<h1>Historial de análisis</h1><p class="muted">Se guardan en este dispositivo. Descargue un respaldo de vez en cuando.</p>
  <div class="acciones"><a class="btn primario" href="#/nuevo">＋ Nuevo análisis</a><button class="btn" id="respaldo">Descargar respaldo</button><label class="btn">Restaurar respaldo<input type="file" id="restaurar" accept="application/json" hidden></label></div>
  <input id="buscar" type="search" placeholder="Buscar por agricultor, finca, lote o cultivo" aria-label="Buscar" style="margin-bottom:.8rem">
  <div class="historial" id="lista"></div>`;
  const pintar = (q = '') => {
    const nq = q.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    const f = lista.filter((a) => { const d = a.entrada.datos; return [d.agricultor, d.finca, d.lote, cultivo(d.cultivo).nombre, d.nombreCultivo].join(' ').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().includes(nq); });
    $('#lista').innerHTML = f.length ? f.map((a) => { const d = a.entrada.datos; return `<div class="hist"><div><b>${esc(d.agricultor || 'Sin nombre')}</b> · ${esc(d.cultivo === 'otro' ? d.nombreCultivo || 'Otro' : cultivo(d.cultivo).nombre)}<div class="muted">${esc([d.finca, d.lote].filter(Boolean).join(' · '))} · análisis ${esc(d.fecha || '')}</div></div><div class="acciones" style="margin:0"><a class="btn chico primario" href="#/informe/${a.id}">Ver informe</a><a class="btn chico" href="#/editar/${a.id}">Editar</a><button class="btn chico peligro" data-borrar="${a.id}">Borrar</button></div></div>`; }).join('') : '<p class="vacio">Todavía no hay análisis guardados.</p>';
  };
  pintar();
  $('#buscar').addEventListener('input', (e) => pintar(e.target.value));
  $('#lista').addEventListener('click', (e) => {
    const b = e.target.closest('[data-borrar]'); if (!b) return;
    if (!confirm('¿Borrar este análisis? No se puede deshacer.')) return;
    guardar(K_AN, analisis().filter((a) => a.id !== b.dataset.borrar)); historial();
  });
  $('#respaldo').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ app: 'FertiLab', fecha: new Date().toISOString(), analisis: analisis(), precios: leer(K_PRE, {}) }, null, 1)], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: `fertilab-respaldo-${hoy()}.json` }).click(); setTimeout(() => URL.revokeObjectURL(url), 4000);
  });
  $('#restaurar').addEventListener('change', async (e) => {
    try {
      const j = JSON.parse(await e.target.files[0].text());
      if (!Array.isArray(j.analisis)) throw new Error();
      const ids = new Set(j.analisis.map((a) => a.id));
      guardar(K_AN, [...j.analisis, ...analisis().filter((a) => !ids.has(a.id))]);
      if (j.precios) guardar(K_PRE, { ...leer(K_PRE, {}), ...j.precios });
      toast(`Se restauraron ${j.analisis.length} análisis.`); historial();
    } catch { toast('El archivo no es un respaldo de FertiLab.'); }
  });
}

/* ---------- Guía de muestreo ---------- */
function guia() {
  $('#main').innerHTML = `<h1>Guía para un análisis que sirva</h1>
  <p class="muted">Una recomendación nunca es mejor que la muestra. El 80% de los errores de fertilización viene de muestras mal tomadas o mal leídas.</p>
  <div class="tarjeta guia"><h2>Muestra de suelo</h2><ol>
    <li><b>Un lote = una muestra</b>: divida la finca en lotes parejos (mismo cultivo, color, pendiente y manejo). Máximo 5–10 ha por muestra.</li>
    <li>Tome <b>15 a 20 submuestras</b> caminando en zigzag; evite caminos, bordes, sitios de quema, abono o donde se puso cal o fertilizante hace poco.</li>
    <li>Profundidad: <b>0–20 cm</b> en cultivos de ciclo corto y pastos; <b>0–30 cm</b> en perennes, en la zona de goteo de la copa o frente al hijo en musáceas.</li>
    <li>Limpie la hojarasca de la superficie; use pala recta o barreno limpio (sin óxido si va a medir micronutrientes). Mezcle en un balde plástico limpio y saque <b>1 kg</b>.</li>
    <li>Tome la muestra <b>2 a 3 meses antes de sembrar o fertilizar</b>, y al menos 2 meses después de la última aplicación de cal o fertilizante.</li>
    <li>Rotule: agricultor, finca, lote, cultivo, fecha y profundidad. Pida: pH, MO, P, K, Ca, Mg, S, micronutrientes, <b>Al intercambiable</b> (si el pH es menor de 5,5), CE (zonas secas o con riego) y textura.</li>
  </ol></div>
  <div class="tarjeta guia"><h2>Muestra foliar</h2><ol>
    <li>Tome <b>la hoja indicada para cada cultivo</b> y en la etapa indicada: otra hoja u otra edad dan valores que no se pueden comparar con los rangos.</li>
    <li><b>25 a 50 hojas</b> por lote, de plantas sanas y representativas; no mezcle plantas enfermas con sanas (si quiere comparar, haga dos muestras).</li>
    <li>No muestree hasta <b>15–20 días después</b> de una aplicación foliar o de fungicidas con Cu, Mn o Zn.</li>
    <li>Lleve las hojas en bolsa de papel, sin lavar con detergente, y entréguelas al laboratorio en menos de 24–48 horas (o séquelas a la sombra).</li>
    <li>Lo ideal es tomar <b>suelo y hoja del mismo lote y el mismo mes</b>: así FertiLab puede separar falta en el suelo de problema de absorción.</li>
  </ol>
  <h3>Hoja de referencia por cultivo</h3>
  ${tabla(['Cultivo', 'Qué hoja tomar'], [...CULTIVOS].sort((a, b) => a.nombre.localeCompare(b.nombre)).map((c) => `<tr><td><b>${esc(c.nombre)}</b></td><td>${esc(c.hoja)}</td></tr>`))}</div>
  <div class="tarjeta guia"><h2>Errores de lectura que FertiLab revisa</h2><ul>
    <li>Bases en ppm leídas como cmol/kg (o al revés): 1 cmol/kg = 391 ppm de K, 200 ppm de Ca, 122 ppm de Mg, 230 ppm de Na.</li>
    <li>meq/100 g es lo mismo que cmol/kg.</li>
    <li>Fósforo en ppm de P, no de P₂O₅ (P₂O₅ = P × 2,29) ni en kg/ha (kg/ha ≈ ppm × 2 en 20 cm).</li>
    <li>Foliar en g/kg en lugar de % (divida para 10) y micronutrientes en % en lugar de mg/kg (multiplique por 10 000).</li>
    <li>Rangos de P y micronutrientes distintos según el método del laboratorio (Olsen modificado frente a Bray II, Mehlich 3 o DTPA).</li>
  </ul></div>`;
}

ir();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
