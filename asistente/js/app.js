/* AgroControl — pantallas y rutas. */
import * as S from './store.js';
import * as C from './calc.js';
import { MOA, MOLS, LOW_RISK, FRECUENCIAS, TIPOS, PROBLEMAS, CULTIVOS } from './datos.js';
import { NUBE } from './config.js';
import { Nube } from './sync.js';
import * as A from './agro.js';
import * as F from './fotos.js';
import * as CL from './clima.js';
import * as V from './voz.js';
import { PORTAFOLIO, imagenPortafolio, fichaPortafolio } from './portafolio.js';
import { $, $$, esc, toast, confirmar, descargar } from './ui.js';

const nube = new Nube(NUBE);
export const FIRMA = 'Creada por Ing. Rafael Patiño';

const main = $('#main');
const hoy = () => C.hoyISO();
const opts = (obj, sel) => Object.entries(obj).map(([k, v]) => `<option value="${esc(k)}"${k === sel ? ' selected' : ''}>${esc(typeof v === 'string' ? v : v.t)}</option>`).join('');
const chip = (g) => `<span class="moa ${LOW_RISK(g) ? 'bajo' : ''}" title="${esc(MOA[g] || '')}">${esc(g.replace('INDUCTOR', 'Inductor').replace('FISICO', 'Físico'))}</span>`;
const telWA = (cel, pais) => {
  let n = String(cel || '').replace(/\D/g, '');
  if (!n) return '';
  if (n.startsWith('0')) n = n.slice(1);
  if (n.length <= 10) n = (pais === 'Colombia' ? '57' : '593') + n;
  return n;
};
const linkWA = (cel, pais, msg) => `https://wa.me/${telWA(cel, pais)}?text=${encodeURIComponent(msg)}`;
const linkMapa = (gps) => `https://www.google.com/maps?q=${gps.lat},${gps.lng}`;
const nombreLote = (l) => l ? `${l.nombre ? l.nombre + ' · ' : ''}${l.cultivo}${l.extension ? ` · ${l.extension} ${l.unidad || 'ha'}` : ''}` : '(lote eliminado)';
const resumenProductos = (a) => (a.productos || []).map((p) => `${p.nombre}${p.dosis ? ` (${p.dosis})` : ''}`).join(' + ') || 'Sin productos';
const ESTADOS = { vencida: ['Vencida', 'rojo'], hoy: ['Hoy', 'dorado'], semana: ['Esta semana', 'verde'], programada: ['Programada', ''] };

/* Opciones de producto: mis productos + ingredientes activos del mercado + otro. */
const productoOpts = (sel = '') => {
  const mp = [...S.misProductos()].sort((a, b) => a.nombre.localeCompare(b.nombre));
  const op = (m) => `<option value="p:${m.id}"${sel === 'p:' + m.id ? ' selected' : ''}>${esc(m.nombre)}${m.ingrediente ? ` (${esc(m.ingrediente.length > 60 ? m.ingrediente.slice(0, 58) + '…' : m.ingrediente)})` : ''}</option>`;
  const propios = mp.filter((m) => !m.catalogo), agb = mp.filter((m) => m.catalogo);
  return `<option value="">— Elegir producto —</option>
  ${propios.length ? `<optgroup label="Mis productos">${propios.map(op).join('')}</optgroup>` : ''}
  ${agb.length ? `<optgroup label="Portafolio Agrobiolquim">${agb.map(op).join('')}</optgroup>` : ''}
  ${MOLS.map(([g, l]) => `<optgroup label="${g} del mercado (ingrediente activo)">${l.map(([n]) => `<option value="m:${esc(n)}"${sel === 'm:' + n ? ' selected' : ''}>${esc(n)}</option>`).join('')}</optgroup>`).join('')}
  <option value="x"${sel === 'x' ? ' selected' : ''}>Otro producto (escribir)…</option>`; };
const grupoOpts = (sel = '') => `<option value="">Grupo (si lo sabe)</option>${Object.entries(MOA).map(([g, t]) => `<option value="${g}"${g === sel ? ' selected' : ''}>${g} · ${esc(t)}</option>`).join('')}`;


/* Logo del sitio con los círculos de nutrientes girando alrededor. */
const el = (t, a, c = '') => `<div class="el ${c}" style="--a:${a}deg"><span>${t}</span></div>`;
const ORBITA = `<div class="orbita" aria-hidden="true">
  <div class="anillo"></div><div class="anillo a2"></div><div class="anillo a3"></div>
  <div class="giro">${[['N', 0], ['P', 40, 'lima'], ['K', 80], ['Ca', 120, 'tierra'], ['Mg', 160], ['S', 200, 'lima'], ['Fe', 240], ['Zn', 280, 'tierra'], ['B', 320, 'lima']].map(([t, a, c]) => el(t, a, c)).join('')}</div>
  <div class="giro inv">${[['Si', 20, 'chico lima'], ['Mn', 110, 'chico'], ['C', 200, 'chico tierra'], ['B9', 290, 'chico']].map(([t, a, c]) => el(t, a, c)).join('')}</div>
  <div class="nucleo"><img src="img/logo.png" alt="" width="512" height="512"></div>
</div>`;

/* ============================================================ Rutas */
const RUTAS = [
  [/^#\/?$/, inicio, 'inicio'],
  [/^#\/agricultores$/, listaAgricultores, 'agricultores'],
  [/^#\/agricultor\/nuevo(?:\?.*)?$/, () => formAgricultor(), 'agricultores'],
  [/^#\/agricultor\/([^/]+)\/editar$/, (id) => formAgricultor(id), 'agricultores'],
  [/^#\/agricultor\/([^/?]+)(?:\?.*)?$/, fichaAgricultor, 'agricultores'],
  [/^#\/aplicacion\/nueva(?:\?.*)?$/, () => formAplicacion(), 'aplicacion'],
  [/^#\/aplicacion\/([^/?]+)$/, (id) => formAplicacion(id), 'aplicacion'],
  [/^#\/seguimiento\/nuevo(?:\?.*)?$/, () => formSeguimiento(), 'seguimiento'],
  [/^#\/seguimiento\/([^/?]+)$/, (id) => formSeguimiento(id), 'seguimiento'],
  [/^#\/rotacion(?:\?.*)?$/, rotacion, 'rotacion'],
  [/^#\/productos$/, listaProductos, 'productos'],
  [/^#\/productos\/nuevo$/, () => formProducto(), 'productos'],
  [/^#\/productos\/([^/?]+)$/, (id) => formProducto(id), 'productos'],
  [/^#\/semana(?:\?.*)?$/, semana, 'semana'],
  [/^#\/mapa$/, () => import('./mapa.js').then((m) => m.pantallaMapa(main, { hoy: hoy(), nombreLote })), 'mapa'],
  [/^#\/equipo(?:\?.*)?$/, panelEquipo, 'equipo'],
  [/^#\/ajustes(?:\?.*)?$/, ajustes, 'ajustes'],
  [/^#\/voz$/, pantallaVoz, 'voz'],
  [/^#\/ingeniero$/, () => registroIngeniero(true), 'ingeniero'],
];
const params = () => new URLSearchParams(location.hash.split('?')[1] || '');

function ruta() {
  detenerDictado(); V.callar();
  if (!S.ingeniero()) { registroIngeniero(false); return; }
  const h = location.hash || '#/';
  for (const [re, fn, nav] of RUTAS) {
    const m = h.match(re);
    if (m) {
      $$('.nav a').forEach((a) => a.classList.toggle('activo', a.dataset.r === nav));
      document.body.classList.remove('nav-abierta');
      fn(...m.slice(1).map(decodeURIComponent));
      main.focus({ preventScroll: true }); window.scrollTo(0, 0);
      return;
    }
  }
  location.hash = '#/';
}
window.addEventListener('hashchange', ruta);

/* ============================================================ Inicio */
function tarjetaAgenda(it) {
  const a = it.apl, ag = S.agricultor(a.agricultorId), l = S.lote(ag, a.loteId);
  if (!ag) return '';
  const [et, cl] = ESTADOS[it.estado];
  const cuando = it.faltan < 0 ? `hace ${-it.faltan} día${it.faltan === -1 ? '' : 's'}` : it.faltan === 0 ? 'hoy' : `en ${it.faltan} día${it.faltan === 1 ? '' : 's'}`;
  const msg = `Hola ${ag.nombre}, le saluda ${S.ingenieroTexto() || 'su técnico'}. Le recuerdo que la próxima aplicación de ${TIPOS[a.tipo].split(' (')[0].toLowerCase()} en su cultivo de ${l?.cultivo || ''} está programada para el ${C.fechaLarga(it.proxima)}.\nÚltima aplicación (${C.fechaCorta(a.fecha)}): ${resumenProductos(a)}.`;
  return `<article class="tarjeta agenda ${cl}">
    <div class="ag-fecha"><b>${esc(C.fechaCorta(it.proxima))}</b><span class="etq ${cl}">${et} · ${cuando}</span></div>
    <div class="ag-cuerpo">
      <a href="#/agricultor/${ag.id}"><b>${esc(ag.nombre)}</b></a>
      <small>${esc(nombreLote(l))} · ${esc(TIPOS[a.tipo].split(' (')[0])} · ${esc(FRECUENCIAS[a.frecuencia]?.t || '')}</small>
      <small class="muted">Última: ${esc(resumenProductos(a))}</small>
      ${ag.gps && it.faltan <= 9 ? `<small class="clima-ag" data-ag="${ag.id}" data-f="${it.proxima}" data-tipo="${a.tipo}"></small>` : ''}
    </div>
    <div class="ag-acc">
      <a class="btn chico primario" href="#/aplicacion/nueva?ag=${ag.id}&lote=${a.loteId}&tipo=${a.tipo}&desde=${a.id}">Registrar</a>
      ${ag.celular ? `<a class="btn chico wa" href="${linkWA(ag.celular, ag.pais, msg)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}
    </div>
  </article>`;
}

function inicio() {
  const d = S.cargar();
  const ag = C.agenda(d.aplicaciones, hoy());
  const urg = ag.filter((x) => x.estado !== 'programada');
  const s = C.semanaISO(hoy());
  const enSemana = (f) => f >= s.lunes && f <= s.domingo;
  main.innerHTML = `
    <section class="portada">
      ${ORBITA}
      <div><p class="saludo">${esc(saludo())} <a class="cambiar-ing" href="#/ingeniero" title="Registrar o cambiar el ingeniero">✏️</a></p><h1>AgroControl</h1>
      <p class="muted">${esc(C.fechaLarga(hoy()))} · Semana ${s.semana}</p>
      <p class="lema">Agricultores, aplicaciones y rotación de ingredientes activos en un solo lugar.</p>
      <p class="firma">${FIRMA}</p></div>
    </section>
    <div id="instalar"></div>
    ${nube.activa && !nube.sesion() ? '<div class="alerta media">☁️ Sus datos están solo en este dispositivo. <a href="#/ajustes">Inicie sesión</a> para sincronizarlos con la nube.</div>' : ''}
    <div class="buscador grande">
      <input id="q" type="search" placeholder="🔎 Buscar agricultor por nombre, cédula o celular" autocomplete="off" aria-label="Buscar agricultor">
      <div id="res" class="resultados"></div>
    </div>
    <div class="acciones-rapidas">
      <a class="btn primario" href="#/agricultor/nuevo">＋ Nuevo agricultor</a>
      <a class="btn" href="#/aplicacion/nueva">💧 Registrar aplicación</a>
      <a class="btn" href="#/seguimiento/nuevo">📝 Seguimiento semanal</a>
      <a class="btn" href="#/rotacion">🔄 Rotación con IA</a>
      <a class="btn voz-btn" href="#/voz">🎙️ Hablar con la IA</a>
    </div>
    <div class="cifras">
      <div><b>${d.agricultores.length}</b><span>Agricultores</span></div>
      <div><b>${ag.filter((x) => x.estado === 'vencida').length}</b><span>Aplicaciones vencidas</span></div>
      <div><b>${ag.filter((x) => x.estado === 'hoy' || x.estado === 'semana').length}</b><span>Próximos 7 días</span></div>
      <div><b>${d.aplicaciones.filter((a) => enSemana(a.fecha)).length}</b><span>Aplicadas esta semana</span></div>
    </div>
    ${(() => {
      const car = d.agricultores.flatMap((x) => (x.lotes || []).map((l) => ({ ag: x, l, c: A.cosechaSeguraLote(d.aplicaciones, l.id, hoy()) }))).filter((x) => x.c?.bloqueado).sort((p, q) => p.c.faltan - q.c.faltan);
      return car.length ? `<h2>🚫 Lotes en periodo de carencia</h2><div class="carencias">${car.map(({ ag: x, l, c }) => `<a class="evento" href="#/agricultor/${x.id}"><span class="ico">🧺</span><span><b>${esc(x.nombre)} · ${esc(nombreLote(l))}</b><small>No cosechar hasta el <b>${esc(C.fechaLarga(c.fecha))}</b> · faltan ${c.faltan} día${c.faltan === 1 ? '' : 's'}${c.producto ? ' · ' + esc(c.producto) : ''}</small></span></a>`).join('')}</div>` : '';
    })()}
    <h2>Próximas aplicaciones</h2>
    ${urg.length ? urg.map(tarjetaAgenda).join('') : `<p class="vacio">${d.aplicaciones.length ? 'No hay aplicaciones pendientes en los próximos 7 días.' : 'Aún no hay aplicaciones registradas. Registre un agricultor y luego su primera aplicación: la app calculará la fecha de la siguiente.'}</p>`}
    ${ag.length > urg.length ? `<details class="mas"><summary>Ver ${ag.length - urg.length} programadas más adelante</summary>${ag.filter((x) => x.estado === 'programada').map(tarjetaAgenda).join('')}</details>` : ''}`;
  enlazarBuscador($('#q'), $('#res'), 6);
  $('#q').focus();
  pintarInstalar();
  climaAgenda();
}
/* Clima del día programado en cada tarjeta de la agenda (una consulta por finca). */
function climaAgenda() {
  const porAg = new Map();
  $$('.clima-ag').forEach((el) => { const id = el.dataset.ag; if (!porAg.has(id)) porAg.set(id, []); porAg.get(id).push(el); });
  for (const [id, els] of porAg) {
    const ag = S.agricultor(id);
    if (!ag?.gps) continue;
    CL.pronostico(ag.gps).then((p) => {
      if (!p) return;
      els.forEach((el) => {
        const f = el.dataset.f < hoy() ? hoy() : el.dataset.f, dia = CL.diaDe(p, f);
        if (!dia) return;
        const k = CL.consejo(dia, el.dataset.tipo);
        el.className = `clima-ag ${k.nivel}`; el.title = k.avisos.join(' ');
        el.textContent = `${CL.icono(dia.codigo)} ${f === hoy() ? 'Hoy' : C.fechaCorta(f)}: ${k.nivel === 'ok' ? 'buen día para aplicar' : k.avisos[0]}`;
      });
    });
  }
}

function filaAgricultor(a) {
  const l = a.lotes || [];
  return `<a class="fila-ag" href="#/agricultor/${a.id}">
    <span class="avatar">${esc((a.nombre || '?').trim().split(/\s+/).slice(0, 2).map((x) => x[0]).join('').toUpperCase())}</span>
    <span><b>${esc(a.nombre)}</b><small>C.I. ${esc(a.cedula || '—')} · ${esc(a.celular || 'sin celular')}${a.ubicacion ? ' · ' + esc(a.ubicacion) : ''}</small>
    <small>${l.map((x) => esc(x.cultivo)).join(', ') || 'Sin cultivos'}</small></span></a>`;
}
function enlazarBuscador(input, cont, max) {
  const pintar = () => {
    const r = C.buscar(S.cargar().agricultores, input.value);
    if (!input.value.trim() && max) { cont.innerHTML = ''; return; }
    cont.innerHTML = r.length ? r.slice(0, max || 9999).map(filaAgricultor).join('') : `<p class="vacio">Ningún agricultor coincide con "${esc(input.value)}". <a href="#/agricultor/nuevo">Registrarlo</a></p>`;
  };
  input.addEventListener('input', pintar);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const f = cont.querySelector('a.fila-ag'); if (f) location.hash = f.getAttribute('href'); } });
  pintar();
}

/* ============================================================ Agricultores */
function listaAgricultores() {
  main.innerHTML = `
    <div class="titulo"><h1>Agricultores</h1><a class="btn primario" href="#/agricultor/nuevo">＋ Nuevo</a></div>
    <div class="buscador"><input id="q" type="search" placeholder="🔎 Buscar por nombre, cédula o celular" aria-label="Buscar agricultor" autocomplete="off"></div>
    <div id="res" class="resultados lista"></div>`;
  enlazarBuscador($('#q'), $('#res'), 0);
  $('#q').focus();
}

function filaLote(l = {}) {
  return `<fieldset class="lote" data-id="${esc(l.id || '')}">
    <div class="rejilla">
      <label>Cultivo<select name="cultivo" required>${Object.keys(CULTIVOS).map((c) => `<option${c === l.cultivo ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
      <label>Nombre del lote (opcional)<input name="lnombre" value="${esc(l.nombre || '')}" placeholder="Ej. Lote 1, Invernadero"></label>
      <label>Extensión<span class="doble"><input name="extension" type="number" step="0.01" min="0" inputmode="decimal" value="${esc(l.extension ?? '')}" placeholder="0,0">
        <select name="unidad">${['ha', 'm²', 'cuadras', 'fanegadas', 'plantas'].map((u) => `<option${u === (l.unidad || 'ha') ? ' selected' : ''}>${u}</option>`).join('')}</select></span></label>
      <label>Variedad (opcional)<input name="variedad" value="${esc(l.variedad || '')}"></label>
      <label>Fecha de siembra / trasplante<input name="siembra" type="date" value="${esc(l.siembra || '')}"></label>
    </div>
    <button type="button" class="btn chico peligro quitar-lote">Quitar cultivo</button>
  </fieldset>`;
}

function formAgricultor(id) {
  const a = id ? S.agricultor(id) : null;
  if (id && !a) { location.hash = '#/agricultores'; return; }
  const aj = S.cargar().ajustes;
  let x = a || { pais: aj.pais, lotes: [{}] };
  const vz = a ? null : borradorVoz('nuevo_agricultor');
  if (vz) {
    const g = vz.r.agricultor || {}, lo = vz.r.lote || {};
    x = { ...x, nombre: g.nombre || '', cedula: String(g.cedula || '').replace(/\D/g, ''), celular: String(g.celular || '').replace(/[^\d+]/g, ''), ubicacion: g.ubicacion || '', pais: g.pais || x.pais, notas: g.notas || '',
      lotes: [{ cultivo: CULTIVOS[lo.cultivo] ? lo.cultivo : undefined, nombre: lo.nombre || '', extension: lo.extension ?? '', unidad: lo.unidad || 'ha', variedad: lo.variedad || '' }] };
  }
  main.innerHTML = `
    <h1>${a ? 'Editar agricultor' : 'Nuevo agricultor'}</h1>
    ${vz ? AVISO_VOZ : ''}
    <form id="f" class="tarjeta formulario" novalidate>
      <div class="rejilla">
        <label>Nombre completo *<input name="nombre" required value="${esc(x.nombre || '')}" autocomplete="off"></label>
        <label>Número de cédula *<input name="cedula" required inputmode="numeric" value="${esc(x.cedula || '')}" autocomplete="off"></label>
        <label>Número de celular<input name="celular" type="tel" inputmode="tel" value="${esc(x.celular || '')}" placeholder="099 123 4567"></label>
        <label>País<select name="pais">${opts({ Ecuador: 'Ecuador', Colombia: 'Colombia' }, x.pais)}</select></label>
        <label class="ancho">Ubicación (vereda, parroquia, municipio, provincia)<input name="ubicacion" value="${esc(x.ubicacion || '')}"></label>
      </div>
      <div class="gps">
        <button type="button" class="btn" id="btn-gps">📍 Tomar ubicación GPS</button>
        <span id="gps-txt" class="muted">${x.gps ? `Lat ${x.gps.lat.toFixed(6)}, Lng ${x.gps.lng.toFixed(6)}${x.gps.precision ? ` (±${Math.round(x.gps.precision)} m)` : ''} · <a href="${linkMapa(x.gps)}" target="_blank" rel="noopener">Ver en mapa</a>` : 'Sin ubicación GPS. Tómela estando en la finca.'}</span>
      </div>
      <h3>Cultivos y extensión</h3>
      <div id="lotes">${(x.lotes?.length ? x.lotes : [{}]).map(filaLote).join('')}</div>
      <button type="button" class="btn chico" id="mas-lote">＋ Agregar otro cultivo / lote</button>
      <label class="ancho">Notas<textarea name="notas" rows="2">${esc(x.notas || '')}</textarea></label>
      <p id="err" class="error" role="alert"></p>
      <div class="pie-form">
        <button class="btn primario" type="submit">Guardar</button>
        <a class="btn" href="${a ? '#/agricultor/' + a.id : '#/agricultores'}">Cancelar</a>
        ${a ? '<button type="button" class="btn peligro" id="borrar">Eliminar agricultor</button>' : ''}
      </div>
    </form>`;
  let gps = x.gps || null;
  $('#mas-lote').onclick = () => $('#lotes').insertAdjacentHTML('beforeend', filaLote({}));
  $('#lotes').addEventListener('click', async (e) => {
    if (!e.target.closest('.quitar-lote')) return;
    if ($$('#lotes .lote').length === 1) { toast('Debe quedar al menos un cultivo'); return; }
    const fs = e.target.closest('.lote');
    if (fs.dataset.id && S.cargar().aplicaciones.some((ap) => ap.loteId === fs.dataset.id) && !await confirmar('Este cultivo tiene aplicaciones registradas. ¿Quitarlo de todos modos? (las aplicaciones se conservan)')) return;
    fs.remove();
  });
  $('#btn-gps').onclick = () => {
    if (!navigator.geolocation) { toast('Este dispositivo no permite tomar la ubicación', 'error'); return; }
    $('#gps-txt').textContent = 'Buscando señal GPS…';
    navigator.geolocation.getCurrentPosition(
      (p) => {
        gps = { lat: p.coords.latitude, lng: p.coords.longitude, precision: p.coords.accuracy, fecha: new Date().toISOString() };
        $('#gps-txt').innerHTML = `Lat ${gps.lat.toFixed(6)}, Lng ${gps.lng.toFixed(6)} (±${Math.round(gps.precision)} m) · <a href="${linkMapa(gps)}" target="_blank" rel="noopener">Ver en mapa</a>`;
      },
      (er) => { $('#gps-txt').textContent = er.code === 1 ? 'Permiso de ubicación negado. Actívelo en el navegador.' : 'No se pudo obtener la ubicación. Intente al aire libre.'; },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
    );
  };
  if (a) $('#borrar').onclick = async () => {
    if (!await confirmar(`¿Eliminar a ${a.nombre} con todo su historial? Esta acción no se puede deshacer.`)) return;
    for (const sg of S.cargar().seguimientos.filter((x) => x.agricultorId === a.id)) for (const fid of sg.fotos || []) await F.borrar(fid);
    S.borrarAgricultor(a.id); toast('Agricultor eliminado'); location.hash = '#/agricultores';
  };
  $('#f').onsubmit = (e) => {
    e.preventDefault();
    const f = e.target, v = (n) => f.elements[n].value.trim();
    const cedula = v('cedula').replace(/\s/g, '');
    if (!v('nombre') || !cedula) { $('#err').textContent = 'Escriba el nombre y el número de cédula.'; return; }
    const dup = S.cargar().agricultores.find((o) => o.id !== a?.id && String(o.cedula).replace(/\D/g, '') === cedula.replace(/\D/g, ''));
    if (dup) { $('#err').innerHTML = `Ya existe un agricultor con esa cédula: <a href="#/agricultor/${dup.id}">${esc(dup.nombre)}</a>.`; return; }
    const lotes = $$('#lotes .lote').map((fs) => {
      const g = (n) => fs.querySelector(`[name=${n}]`).value.trim();
      return { id: fs.dataset.id || S.uid(), cultivo: g('cultivo'), nombre: g('lnombre'), extension: g('extension') ? Number(g('extension')) : null, unidad: g('unidad'), variedad: g('variedad'), siembra: g('siembra') };
    });
    const nuevo = { ...(a || {}), nombre: v('nombre'), cedula, celular: v('celular'), pais: v('pais'), ubicacion: v('ubicacion'), gps, lotes, notas: v('notas') };
    const nid = S.guardarAgricultor(nuevo);
    toast('Agricultor guardado', 'ok');
    location.hash = `#/agricultor/${nid}`;
  };
}

/* Línea de tiempo agrupada por semana (aplicaciones + seguimientos). */
function historialSemanal(agId) {
  const d = S.cargar(), ag = S.agricultor(agId);
  const ev = [
    ...d.aplicaciones.filter((a) => a.agricultorId === agId).map((a) => ({ t: 'apl', f: a.fecha, o: a })),
    ...d.seguimientos.filter((s) => s.agricultorId === agId).map((s) => ({ t: 'seg', f: s.fecha, o: s })),
  ].sort((x, y) => y.f.localeCompare(x.f) || (y.o.creado || '').localeCompare(x.o.creado || ''));
  if (!ev.length) return '<p class="vacio">Sin registros todavía. Use «Registrar aplicación» o «Seguimiento semanal».</p>';
  const grupos = new Map();
  ev.forEach((e) => { const s = C.semanaISO(e.f); if (!grupos.has(s.clave)) grupos.set(s.clave, { s, items: [] }); grupos.get(s.clave).items.push(e); });
  return [...grupos.values()].map(({ s, items }) => `
    <section class="semana-bloque">
      <h3>Semana ${s.semana} · ${s.anio} <small>${esc(C.rangoSemana(s))}</small></h3>
      ${items.map((e) => {
        const l = S.lote(ag, e.o.loteId);
        if (e.t === 'apl') {
          const a = e.o, p = C.proximaFecha(a);
          return `<a class="evento apl" href="#/aplicacion/${a.id}"><span class="ico">💧</span><span>
            <b>${esc(C.fechaCorta(a.fecha))} · ${esc(TIPOS[a.tipo].split(' (')[0])}${a.problema && a.tipo === 'proteccion' ? ' · ' + esc(PROBLEMAS[a.problema]) : ''}</b>
            <small>${esc(nombreLote(l))}</small>
            <small>${esc(resumenProductos(a))} ${C.gruposDe(a).map(chip).join('')}</small>
            <small class="muted">${esc(FRECUENCIAS[a.frecuencia]?.t || '')}${p ? ` · próxima: ${esc(C.fechaCorta(p))}` : ' · fin del programa'}${a.tecnico ? ` · ${esc(a.tecnico)}` : ''}${a.costo ? ` · $${esc(A.fmt(a.costo))}` : ''}</small>
            ${(() => { const sg = A.seguridad(a); return sg.cosechaDesde ? `<small class="${sg.cosechaDesde > hoy() ? 'rojo-t' : 'muted'}">🧺 Cosecha segura desde ${esc(C.fechaCorta(sg.cosechaDesde))}</small>` : ''; })()}</span></a>`;
        }
        const s2 = e.o;
        return `<a class="evento seg" href="#/seguimiento/${s2.id}"><span class="ico">📝</span><span>
          <b>${esc(C.fechaCorta(s2.fecha))} · Seguimiento · estado ${esc(s2.estado || '—')}</b>
          <small>${esc(nombreLote(l))}${s2.etapa ? ' · ' + esc(s2.etapa) : ''}</small>
          ${s2.problemas ? `<small>Observado: ${esc(s2.problemas)}${s2.incidencia ? ` (${esc(s2.incidencia)} %)` : ''}</small>` : ''}
          ${s2.observaciones ? `<small class="muted">${esc(s2.observaciones)}</small>` : ''}
          ${s2.diagnostico?.posibles?.length ? `<small>🔬 IA: ${esc(s2.diagnostico.posibles.map((x) => x.nombre).slice(0, 2).join(' o '))}</small>` : ''}
          ${(s2.fotos || []).length ? `<span class="fotos-mini">${s2.fotos.slice(0, 4).map((fid) => `<span class="foto"><img data-foto="${esc(fid)}" alt="Foto del seguimiento"></span>`).join('')}</span>` : ''}</span></a>`;
      }).join('')}
    </section>`).join('');
}

function fichaAgricultor(id) {
  const a = S.agricultor(id);
  if (!a) { location.hash = '#/agricultores'; return; }
  const ag = C.agenda(S.cargar().aplicaciones.filter((x) => x.agricultorId === id), hoy());
  const total = (a.lotes || []).filter((l) => l.unidad === 'ha').reduce((s, l) => s + (Number(l.extension) || 0), 0);
  main.innerHTML = `
    <a class="volver" href="#/agricultores">← Agricultores</a>
    <div class="titulo"><h1>${esc(a.nombre)}</h1><a class="btn chico" href="#/agricultor/${id}/editar">✏️ Editar</a></div>
    <div class="tarjeta datos">
      <div><span>Cédula</span><b>${esc(a.cedula)}</b></div>
      <div><span>Celular</span><b>${a.celular ? `<a href="tel:${esc(a.celular)}">${esc(a.celular)}</a>` : '—'}</b></div>
      <div><span>Ubicación</span><b>${esc(a.ubicacion || '—')}${a.pais ? `, ${esc(a.pais)}` : ''}</b></div>
      <div><span>GPS</span><b>${a.gps ? `<a href="${linkMapa(a.gps)}" target="_blank" rel="noopener">📍 ${a.gps.lat.toFixed(5)}, ${a.gps.lng.toFixed(5)}</a>` : '—'}</b></div>
      ${total ? `<div><span>Extensión total</span><b>${total.toLocaleString('es')} ha</b></div>` : ''}
      ${a.notas ? `<div class="ancho"><span>Notas</span><b>${esc(a.notas)}</b></div>` : ''}
    </div>
    <h2>Cultivos</h2>
    <div class="lotes-lista">${(a.lotes || []).map((l) => {
      const pend = ag.filter((x) => x.apl.loteId === l.id);
      return `<article class="tarjeta lote-t">
        <b>${esc(l.cultivo)}${l.nombre ? ` · ${esc(l.nombre)}` : ''}</b>
        <small>${l.extension ? `${esc(l.extension)} ${esc(l.unidad || 'ha')}` : 'Extensión sin registrar'}${l.variedad ? ` · ${esc(l.variedad)}` : ''}${l.siembra ? ` · sembrado ${esc(C.fechaCorta(l.siembra))} (${C.difDias(l.siembra, hoy())} días)` : ''}</small>
        ${pend.map((x) => `<small class="etq ${ESTADOS[x.estado][1]}">Próxima ${esc(TIPOS[x.apl.tipo].split(' (')[0].toLowerCase())}: ${esc(C.fechaLarga(x.proxima))}</small>`).join('')}
        ${badgeCarencia(l.id)}
        <div class="acc">
          <a class="btn chico primario" href="#/aplicacion/nueva?ag=${id}&lote=${l.id}">💧 Aplicación</a>
          <a class="btn chico" href="#/seguimiento/nuevo?ag=${id}&lote=${l.id}">📝 Seguimiento</a>
          <a class="btn chico" href="#/rotacion?ag=${id}&lote=${l.id}">🔄 Rotación</a>
        </div></article>`;
    }).join('')}</div>
    ${a.gps ? '<h2>Clima en la finca</h2><div id="clima-finca" class="clima-tira"><p class="muted">🌦️ Consultando el pronóstico…</p></div>' : ''}
    <h2>Historial semanal</h2>
    ${historialSemanal(id)}`;
  pintarFotos(main);
  if (a.gps) CL.pronostico(a.gps).then((p) => {
    const c = $('#clima-finca'); if (!c) return;
    if (!p) { c.innerHTML = '<p class="muted">Pronóstico no disponible sin internet.</p>'; return; }
    c.innerHTML = p.dias.slice(0, 7).map((d) => { const k = CL.consejo(d); return `<div class="dia ${k.nivel}" title="${esc(k.avisos.join(' '))}"><b>${esc(C.fechaCorta(d.fecha).split(' ').slice(0, 2).join(' '))}</b><span class="ico-clima">${CL.icono(d.codigo)}</span><small>${Math.round(d.tMin)}–${Math.round(d.tMax)} °C</small><small>💧 ${d.lluviaProb ?? '—'} %</small><small>🌬️ ${Math.round(d.vientoKmh)} km/h</small><small class="apto">${k.nivel === 'ok' ? '✅ Apto' : k.nivel === 'no' ? '⛔ No aplicar' : '⚠️ Cuidado'}</small></div>`; }).join('') + (p.viejo ? '<p class="muted ancho">Pronóstico guardado (sin internet).</p>' : '');
  });
}
function badgeCarencia(loteId) {
  const c = A.cosechaSeguraLote(S.cargar().aplicaciones, loteId, hoy());
  if (!c?.bloqueado) return '';
  return `<small class="etq rojo">🚫 No cosechar hasta el ${esc(C.fechaLarga(c.fecha))} (${c.faltan} día${c.faltan === 1 ? '' : 's'}${c.producto ? ' · ' + esc(c.producto) : ''})</small>`;
}
/* Rellena las miniaturas <img data-foto="id"> con las fotos guardadas en el dispositivo. */
function pintarFotos(raiz) {
  $$('img[data-foto]', raiz).forEach((img) => {
    F.obtener(img.dataset.foto).then((f) => { if (f?.data) img.src = f.data; else img.closest('.foto')?.classList.add('sin-foto'); }).catch(() => img.closest('.foto')?.classList.add('sin-foto'));
  });
}

/* ============================================================ Aplicación */
/* Datos del producto propio para la mezcla: dosis de etiqueta, carencia, reingreso y precio. */
const datosPropio = (ref) => {
  const m = ref?.startsWith('p:') ? S.producto(ref.slice(2)) : null;
  if (!m) return null;
  return { dosisN: m.dosisN || A.leerDosisTexto(m.dosis), carencia: m.carencia ?? null, reingreso: m.reingreso ?? null, precio: A.precioPorUnidad(m), toxicidad: m.toxicidad || '' };
};
function filaProducto(p = {}) {
  let ref = p.ref || '';
  if (ref.startsWith('p:')) { const pr = S.producto(ref.slice(2)); ref = pr && S.misProductos().some((m) => m.id === pr.id) ? `p:${pr.id}` : 'x'; }
  const dz = p.dosisN || A.leerDosisTexto(p.dosis);
  const textoViejo = !p.dosisN && p.dosis && !A.leerDosisTexto(p.dosis) ? p.dosis : '';
  return `<div class="prod" data-ref="${esc(ref)}">
    <div class="prod-l1">
      <select name="ref" aria-label="Producto">${productoOpts(ref)}</select>
      <input name="otro" placeholder="Nombre comercial e ingrediente activo" value="${esc(ref === 'x' ? p.nombre : '')}" ${ref === 'x' ? '' : 'hidden'}>
      <select name="grupo" aria-label="Grupo de modo de acción" ${ref === 'x' ? '' : 'hidden'}>${grupoOpts(ref === 'x' ? (p.grupos || [])[0] : '')}</select>
      <button type="button" class="btn-icono quitar-prod" aria-label="Quitar producto">✕</button>
    </div>
    <div class="prod-l2">
      <label>Dosis<input name="dValor" type="number" step="any" min="0" inputmode="decimal" value="${esc(dz?.valor ?? '')}" placeholder="0"></label>
      <label>Unidad<select name="dUnidad">${opts(A.UNIDADES, dz?.unidad || 'cc')}</select></label>
      <label>Por<select name="dBase">${opts(A.BASES, dz?.base || '200L')}</select></label>
      <label>Carencia (días)<input name="carencia" type="number" min="0" max="365" inputmode="numeric" value="${esc(p.carencia ?? '')}" placeholder="—"></label>
      <label>Reingreso (h)<input name="reingreso" type="number" min="0" max="720" inputmode="numeric" value="${esc(p.reingreso ?? '')}" placeholder="—"></label>
    </div>
    <input type="hidden" name="dTexto" value="${esc(textoViejo)}">
    ${textoViejo ? `<small class="muted">Dosis anotada antes: ${esc(textoViejo)}</small>` : ''}
  </div>`;
}
const numero = (v) => { const n = Number(String(v ?? '').replace(',', '.')); return String(v ?? '').trim() !== '' && Number.isFinite(n) ? n : null; };
const leerProductos = () => $$('#prods .prod').map((r) => {
  const g = (n) => r.querySelector(`[name=${n}]`).value.trim();
  const ref = g('ref');
  if (!ref) return null;
  const valor = numero(g('dValor'));
  const dosisN = valor > 0 ? { valor, unidad: g('dUnidad'), base: g('dBase') } : null;
  const propio = datosPropio(ref);
  const extra = { dosisN, dosis: dosisN ? A.textoDosis(dosisN) : g('dTexto'), carencia: numero(g('carencia')), reingreso: numero(g('reingreso')), precio: propio?.precio || null, toxicidad: propio?.toxicidad || '' };
  if (ref === 'x') {
    const nombre = g('otro'), gr = g('grupo');
    return nombre ? { ref, nombre, ingrediente: '', grupos: gr ? [gr] : [], ...extra } : null;
  }
  const dsc = C.describirRef(ref, S.misProductos());
  return dsc ? { ...dsc, ...extra } : null;
}).filter(Boolean);

/* Tabla de la mezcla: cuánto llevar de cada producto, por bomba, y el costo. */
function tablaMezcla(apl) {
  const m = A.calcularMezcla({ area: apl.area, aguaHa: apl.aguaHa, bomba: apl.bomba, aguaTotal: apl.agua, productos: (apl.productos || []).map((p) => ({ nombre: p.nombre, dosis: p.dosisN, precio: p.precio })) });
  return { m, html: !(apl.productos || []).length ? '' : `
    <div class="mezcla">
      <p>${m.agua ? `💧 Agua total: <b>${A.fmt(m.agua, 0)} L</b>` : 'Indique el área y el agua por hectárea (o el agua total) para calcular la mezcla.'}${m.tanques ? ` · <b>${m.tanques}</b> ${m.tanques === 1 ? 'bomba' : 'bombas'} de ${A.fmt(m.aguaPorTanque, 0)} L` : ''}</p>
      <div class="tabla-env"><table><thead><tr><th>Producto y dosis</th><th>Total a llevar</th><th>Por bomba</th><th>Costo</th></tr></thead><tbody>
        ${(apl.productos || []).map((p, i) => { const r = m.productos[i]; return `<tr><td><b>${esc(p.nombre)}</b><small>${esc(p.dosis || 'sin dosis')}</small></td><td>${r.total != null ? (({ cantidad: q, unidad: u }) => `${A.fmt(q, 2)} ${u}`)(A.medible(r.total, r.unidad)) : '—'}</td><td>${r.porTanque ? `${A.fmt(r.porTanque.cantidad, 1)} ${r.porTanque.unidad}` : '—'}</td><td>${r.costo != null ? '$' + A.fmt(r.costo) : '—'}</td></tr>`; }).join('')}
      </tbody></table></div>
      ${m.costoTotal ? `<p>💲 Costo de productos: <b>$${A.fmt(m.costoTotal)}</b>${m.costoHa ? ` · <b>$${A.fmt(m.costoHa)}</b> por hectárea` : ''}${m.costoCompleto ? '' : ' <small class="muted">(faltan precios de algunos productos)</small>'}</p>` : '<p class="muted">Para ver el costo, registre la presentación y el precio en «Mis productos».</p>'}
      ${m.faltan.map((t) => `<p class="muted">• ${esc(t)}</p>`).join('')}
    </div>` };
}
function avisoSeguridad(apl) {
  const sg = A.seguridad(apl);
  if (!sg.carencia && !sg.reingreso) return '<p class="muted">Sin carencia ni reingreso indicados. Anótelos desde la etiqueta para saber cuándo se puede cosechar.</p>';
  return `<div class="alerta seguridad">
    ${sg.carencia ? `🧺 <b>Cosecha segura desde el ${esc(C.fechaLarga(sg.cosechaDesde))}</b> (carencia de ${sg.carencia} días${sg.productoCarencia ? ` por ${esc(sg.productoCarencia)}` : ''}).<br>` : ''}
    ${sg.reingreso ? `🚷 No entrar al lote sin protección durante <b>${sg.reingreso} horas</b> después de aplicar${sg.reingreso >= 24 ? ` (hasta el ${esc(C.fechaCorta(sg.reingresoDesde))})` : ''}.` : ''}
  </div>`;
}
function climaHTML(p, fecha, tipo) {
  if (!p) return '';
  const d = CL.diaDe(p, fecha);
  if (!d) return `<p class="muted">🌦️ El pronóstico solo cubre los próximos 10 días.</p>`;
  const c = CL.consejo(d, tipo);
  return `<div class="alerta clima-${c.nivel}">${CL.icono(d.codigo)} <b>${esc(C.fechaCorta(fecha))}:</b> lluvia ${d.lluviaProb ?? '—'} % (${A.fmt(d.lluviaMm, 1)} mm) · viento ${Math.round(d.vientoKmh)} km/h · ${Math.round(d.tMin)}–${Math.round(d.tMax)} °C<br>${c.avisos.map(esc).join('<br>')}${p.viejo ? '<br><small>Pronóstico guardado (sin internet).</small>' : ''}</div>`;
}

function selectorAgricultorLote(agId, loteId) {
  const d = S.cargar();
  const ag = S.agricultor(agId);
  return `
    <label>Agricultor *<select name="ag" required><option value="">— Elegir —</option>${[...d.agricultores].sort((x, y) => x.nombre.localeCompare(y.nombre)).map((a) => `<option value="${a.id}"${a.id === agId ? ' selected' : ''}>${esc(a.nombre)} · ${esc(a.cedula)}</option>`).join('')}</select></label>
    <label>Cultivo / lote *<select name="lote" required>${(ag?.lotes || []).map((l) => `<option value="${l.id}"${l.id === loteId ? ' selected' : ''}>${esc(nombreLote(l))}</option>`).join('')}</select></label>`;
}
function enlazarAgLote(f, alCambiar) {
  f.elements.ag.addEventListener('change', () => {
    const ag = S.agricultor(f.elements.ag.value);
    f.elements.lote.innerHTML = (ag?.lotes || []).map((l) => `<option value="${l.id}">${esc(nombreLote(l))}</option>`).join('');
    alCambiar?.();
  });
  f.elements.lote.addEventListener('change', () => alCambiar?.());
}

function formAplicacion(id) {
  const d = S.cargar(), p = params();
  const a = id ? d.aplicaciones.find((x) => x.id === id) : null;
  if (id && !a) { location.hash = '#/'; return; }
  if (!d.agricultores.length) { main.innerHTML = '<h1>Registrar aplicación</h1><p class="vacio">Primero registre un agricultor. <a href="#/agricultor/nuevo">Nuevo agricultor</a></p>'; return; }
  const desde = p.get('desde') ? d.aplicaciones.find((x) => x.id === p.get('desde')) : null;
  const aj = d.ajustes;
  const x = a ? { ...a } : {
    agricultorId: p.get('ag') || '', loteId: p.get('lote') || '', fecha: hoy(), tipo: p.get('tipo') || desde?.tipo || 'proteccion',
    problema: desde?.problema || 'hongos', frecuencia: desde?.frecuencia || '', dias: desde?.dias || '', tecnico: S.ingenieroTexto(),
    area: desde?.area ?? '', aguaHa: desde?.aguaHa || aj.aguaHa || 400, bomba: desde?.bomba || aj.bomba || 20, agua: desde?.agua || '', productos: [{}],
  };
  // Aplicaciones antiguas guardaban solo el agua total
  const vz = a ? null : borradorVoz('registrar_aplicacion');
  if (vz) {
    const ap = vz.r.aplicacion || {};
    Object.assign(x, { agricultorId: vz.agId || '', loteId: vz.loteId || '', fecha: fechaValida(ap.fecha) || hoy(), notas: ap.notas || '' });
    if (TIPOS[ap.tipo]) x.tipo = ap.tipo;
    if (PROBLEMAS[ap.problema]) x.problema = ap.problema;
    if (FRECUENCIAS[ap.frecuencia]) { x.frecuencia = ap.frecuencia; x.dias = ap.frecuencia === 'personalizada' ? ap.dias || '' : ''; }
    if (ap.area > 0) x.area = ap.area;
    if (ap.agua_ha > 0) x.aguaHa = ap.agua_ha;
    if ((ap.productos || []).length) x.productos = ap.productos.filter((q) => q?.nombre).map(productoDeVoz);
  }
  if (a && a.aguaHa == null && a.area == null) x.aguaHa = '';
  if (a && a.bomba == null) x.bomba = aj.bomba || 20;
  main.innerHTML = `
    <h1>${a ? 'Aplicación registrada' : 'Registrar aplicación'}</h1>
    ${vz ? AVISO_VOZ : ''}
    ${a ? `<div class="acciones-rapidas">
      <button class="btn primario" id="receta" type="button">📄 Receta en PDF</button>
      ${S.agricultor(a.agricultorId)?.celular ? `<a class="btn wa" id="wa-receta" target="_blank" rel="noopener" href="#">WhatsApp</a>` : ''}
      <a class="btn" href="#/aplicacion/nueva?ag=${a.agricultorId}&lote=${a.loteId}&tipo=${a.tipo}&desde=${a.id}">↻ Registrar la siguiente</a>
    </div>` : ''}
    <form id="f" class="tarjeta formulario" novalidate>
      <div class="rejilla">
        ${selectorAgricultorLote(x.agricultorId, x.loteId)}
        <label>Fecha de aplicación *<input name="fecha" type="date" required value="${esc(x.fecha)}"></label>
        <label>Tipo<select name="tipo">${opts(TIPOS, x.tipo)}</select></label>
        <label id="lbl-prob">Problema a controlar<select name="problema">${opts(PROBLEMAS, x.problema)}</select></label>
      </div>
      <div id="clima-apl"></div>
      <h3>Área y agua</h3>
      <div class="rejilla">
        <label>Área a aplicar (ha)<input name="area" type="number" step="any" min="0" inputmode="decimal" value="${esc(x.area ?? '')}" placeholder="0,0"></label>
        <label>Agua por hectárea (L/ha)<input name="aguaHa" type="number" step="any" min="0" inputmode="decimal" value="${esc(x.aguaHa ?? '')}" placeholder="400"></label>
        <label>Bomba o tanque (litros)<input name="bomba" type="number" min="1" inputmode="numeric" list="bombas" value="${esc(x.bomba ?? '')}" placeholder="20"><datalist id="bombas">${[16, 20, 25, 200, 400, 600, 1000, 2000].map((n) => `<option value="${n}">`).join('')}</datalist></label>
        <label>Agua total (litros)<input name="agua" type="number" step="any" min="0" inputmode="decimal" value="${esc(x.agua ?? '')}" placeholder="200"></label>
      </div>
      <h3>Productos de la mezcla</h3>
      <div id="prods">${(x.productos?.length ? x.productos : [{}]).map(filaProducto).join('')}</div>
      <button type="button" class="btn chico" id="mas-prod">＋ Agregar producto a la mezcla</button>
      <div id="aviso-rot"></div>
      <div id="mezcla"></div>
      <div id="seguridad"></div>
      <h3>Frecuencia recomendada por el técnico</h3>
      <div class="rejilla">
        <label>Repetir<select name="frecuencia">${opts(FRECUENCIAS, x.frecuencia)}</select></label>
        <label id="lbl-dias">Cada cuántos días<input name="dias" type="number" min="1" max="365" value="${esc(x.dias || '')}"></label>
        <label>Recomendado por<input name="tecnico" value="${esc(x.tecnico || '')}"></label>
      </div>
      <label class="check"><input type="checkbox" name="sinProxima" ${x.sinProxima ? 'checked' : ''}> Es la última de este programa (no programar la siguiente)</label>
      <p id="sug" class="muted"></p>
      <div id="prox" class="proxima"></div>
      <label class="ancho">Notas e indicaciones para el agricultor<textarea name="notas" rows="2">${esc(x.notas || '')}</textarea></label>
      <p id="err" class="error" role="alert"></p>
      <div class="pie-form">
        <button class="btn primario" type="submit">${a ? 'Guardar cambios' : 'Guardar aplicación'}</button>
        <a class="btn" href="javascript:history.back()">Cancelar</a>
        ${a ? '<button type="button" class="btn peligro" id="borrar">Eliminar</button>' : ''}
      </div>
    </form>`;
  const f = $('#f');
  let frecTocada = !!x.frecuencia, areaTocada = x.area !== '' && x.area != null, pron = null, pronAg = null;
  const leerForm = () => {
    const v = (n) => f.elements[n].value.trim();
    const area = numero(v('area')), aguaHa = numero(v('aguaHa'));
    return {
      ...(a || {}), agricultorId: v('ag'), loteId: v('lote'), fecha: v('fecha'), tipo: v('tipo'),
      problema: v('tipo') === 'proteccion' ? v('problema') : '', area, aguaHa, bomba: numero(v('bomba')),
      agua: area && aguaHa ? Math.round(area * aguaHa) : numero(v('agua')), productos: leerProductos(),
      frecuencia: v('frecuencia'), dias: v('frecuencia') === 'personalizada' ? Number(v('dias')) : null,
      tecnico: v('tecnico'), sinProxima: f.elements.sinProxima.checked, notas: v('notas'),
    };
  };
  const pedirClima = () => {
    const ag = S.agricultor(f.elements.ag.value);
    if (pronAg === ag?.id) return;
    pronAg = ag?.id; pron = null;
    if (!ag?.gps) { $('#clima-apl').innerHTML = ag ? '<p class="muted">🌦️ Tome la ubicación GPS del agricultor para ver el clima antes de aplicar.</p>' : ''; return; }
    $('#clima-apl').innerHTML = '<p class="muted">🌦️ Consultando el pronóstico…</p>';
    CL.pronostico(ag.gps).then((r) => { if (pronAg !== ag.id) return; pron = r; actual(); });
  };
  const actual = () => {
    const ag = S.agricultor(f.elements.ag.value), l = S.lote(ag, f.elements.lote.value);
    const tipo = f.elements.tipo.value;
    $('#lbl-prob').hidden = tipo !== 'proteccion';
    if (!areaTocada) { const h = A.hectareas(l); f.elements.area.value = h ?? ''; }
    const area = numero(f.elements.area.value), aguaHa = numero(f.elements.aguaHa.value);
    f.elements.agua.readOnly = !!(area && aguaHa);
    if (area && aguaHa) f.elements.agua.value = Math.round(area * aguaHa);
    const sug = C.frecuenciaSugerida(l?.cultivo, tipo);
    if (!frecTocada) f.elements.frecuencia.value = sug;
    $('#sug').textContent = l ? `Sugerencia para ${l.cultivo.toLowerCase()} (${tipo === 'proteccion' ? 'protección' : 'nutrición'}): ${FRECUENCIAS[sug].t.toLowerCase()}. El técnico puede cambiarla.` : '';
    $('#lbl-dias').hidden = f.elements.frecuencia.value !== 'personalizada';
    const borr = leerForm();
    const prox = borr.fecha ? C.proximaFecha(borr) : null;
    $('#prox').innerHTML = borr.sinProxima ? '<b>Fin del programa:</b> no se programará otra aplicación.' : prox ? `📅 Próxima aplicación: <b>${esc(C.fechaLarga(prox))}</b> (${C.diasDeFrecuencia(borr.frecuencia, borr.dias)} días)` : 'Indique la fecha y la frecuencia para calcular la próxima aplicación.';
    $('#mezcla').innerHTML = tablaMezcla(borr).html;
    $('#seguridad').innerHTML = borr.productos.length && borr.fecha ? avisoSeguridad(borr) : '';
    if (ag?.gps && pron) $('#clima-apl').innerHTML = climaHTML(pron, borr.fecha, tipo);
    else if (ag?.gps && pronAg === ag.id && !pron && !$('#clima-apl').textContent.includes('Consultando')) $('#clima-apl').innerHTML = '<p class="muted">🌦️ Pronóstico no disponible sin internet.</p>';
    // Aviso de rotación en vivo
    const gs = [...new Set(borr.productos.flatMap((q) => q.grupos))];
    const previas = S.cargar().aplicaciones.filter((o) => o.id !== a?.id && o.loteId === f.elements.lote.value && o.tipo === 'proteccion' && o.fecha <= (borr.fecha || hoy())).sort((m, n) => n.fecha.localeCompare(m.fecha));
    const choque = previas[0] ? gs.filter((g) => !LOW_RISK(g) && C.gruposDe(previas[0]).includes(g)) : [];
    $('#aviso-rot').innerHTML = tipo === 'proteccion' && choque.length
      ? `<div class="alerta alta">⚠️ Repite ${choque.map(chip).join(' ')} (${esc(choque.map((g) => MOA[g]).join(', '))}) de la aplicación anterior (${esc(C.fechaCorta(previas[0].fecha))}: ${esc(resumenProductos(previas[0]))}). Conviene rotar a otro modo de acción. <a href="#/rotacion?ag=${f.elements.ag.value}&lote=${f.elements.lote.value}">Ver opciones</a></div>`
      : gs.length ? `<p class="muted">Modos de acción de la mezcla: ${gs.map(chip).join(' ')}</p>` : '';
  };
  enlazarAgLote(f, () => { areaTocada = false; pedirClima(); actual(); });
  f.elements.frecuencia.addEventListener('change', () => { frecTocada = true; });
  f.elements.area.addEventListener('input', () => { areaTocada = true; });
  f.addEventListener('input', actual);
  f.addEventListener('change', (e) => {
    if (e.target.name === 'ref') {
      const r = e.target.closest('.prod'), otro = e.target.value === 'x';
      r.querySelector('[name=otro]').hidden = !otro; r.querySelector('[name=grupo]').hidden = !otro;
      const pr = datosPropio(e.target.value);
      if (pr) {
        const put = (n, val) => { r.querySelector(`[name=${n}]`).value = val ?? ''; };
        put('dValor', pr.dosisN?.valor); if (pr.dosisN) { put('dUnidad', pr.dosisN.unidad); put('dBase', pr.dosisN.base); }
        put('carencia', pr.carencia); put('reingreso', pr.reingreso);
      }
    }
    actual();
  });
  $('#mas-prod').onclick = () => { $('#prods').insertAdjacentHTML('beforeend', filaProducto()); };
  $('#prods').addEventListener('click', (e) => { if (e.target.closest('.quitar-prod')) { if ($$('#prods .prod').length > 1) e.target.closest('.prod').remove(); else e.target.closest('.prod').outerHTML = filaProducto(); actual(); } });
  if (a) {
    $('#borrar').onclick = async () => { if (await confirmar('¿Eliminar esta aplicación?')) { S.borrar('aplicaciones', a.id); toast('Aplicación eliminada'); location.hash = `#/agricultor/${a.agricultorId}`; } };
    $('#receta').onclick = () => hacerReceta(a);
    const ag = S.agricultor(a.agricultorId);
    if ($('#wa-receta')) $('#wa-receta').href = linkWA(ag.celular, ag.pais, textoReceta(a));
  }
  pedirClima();
  actual();
  f.onsubmit = (e) => {
    e.preventDefault();
    const reg = leerForm();
    if (!reg.agricultorId || !reg.loteId) { $('#err').textContent = 'Elija el agricultor y el cultivo.'; return; }
    if (!reg.fecha) { $('#err').textContent = 'Indique la fecha.'; return; }
    if (!reg.productos.length) { $('#err').textContent = 'Agregue al menos un producto.'; return; }
    if (reg.frecuencia === 'personalizada' && !C.diasDeFrecuencia('personalizada', reg.dias) && !reg.sinProxima) { $('#err').textContent = 'Indique cada cuántos días (1 a 365).'; return; }
    if ([reg.area, reg.aguaHa, reg.bomba, reg.agua].some((n) => n != null && n < 0)) { $('#err').textContent = 'Revise las cantidades: no pueden ser negativas.'; return; }
    const mz = tablaMezcla(reg).m;
    reg.costo = mz.costoTotal || null;
    const nid = S.guardarAplicacion(reg);
    if (reg.aguaHa || reg.bomba) S.guardarAjustes({ aguaHa: reg.aguaHa || aj.aguaHa, bomba: reg.bomba || aj.bomba });
    const prox = C.proximaFecha(reg);
    toast(prox ? `Guardada. Próxima aplicación: ${C.fechaLarga(prox)}` : 'Aplicación guardada', 'ok');
    location.hash = a ? `#/agricultor/${reg.agricultorId}` : `#/aplicacion/${nid}`;
  };
}

/* Texto corto de la receta para WhatsApp. */
function textoReceta(a) {
  const ag = S.agricultor(a.agricultorId), l = S.lote(ag, a.loteId), m = tablaMezcla(a).m, sg = A.seguridad(a), prox = C.proximaFecha(a);
  return [
    `*Receta de aplicación* — ${C.fechaLarga(a.fecha)}`,
    `Agricultor: ${ag?.nombre || ''} · ${nombreLote(l)}`,
    `${TIPOS[a.tipo].split(' (')[0]}${a.problema ? ' · ' + PROBLEMAS[a.problema] : ''}`,
    m.agua ? `Agua: ${A.fmt(m.agua, 0)} L${m.tanques ? ` (${m.tanques} bombas de ${A.fmt(m.aguaPorTanque, 0)} L)` : ''}` : '',
    ...(a.productos || []).map((p, i) => { const r = m.productos[i]; return `• ${p.nombre}: ${p.dosis || 'según etiqueta'}${r?.porTanque ? ` → ${A.fmt(r.porTanque.cantidad, 1)} ${r.porTanque.unidad} por bomba` : ''}${r?.total != null ? ` (total ${A.fmt(A.medible(r.total, r.unidad).cantidad, 2)} ${A.medible(r.total, r.unidad).unidad})` : ''}`; }),
    sg.cosechaDesde ? `🧺 No cosechar antes del ${C.fechaLarga(sg.cosechaDesde)} (carencia ${sg.carencia} días).` : '',
    sg.reingreso ? `🚷 No entrar al lote sin protección durante ${sg.reingreso} horas.` : '',
    prox ? `📅 Próxima aplicación: ${C.fechaLarga(prox)}.` : '',
    a.notas ? `Indicaciones: ${a.notas}` : '',
    'Use guantes, mascarilla, gafas y ropa de manga larga. Haga triple lavado de los envases.',
    `— ${S.ingenieroTexto() || a.tecnico || ''}`,
  ].filter(Boolean).join('\n');
}
async function hacerReceta(a) {
  const btn = $('#receta'); if (btn) { btn.disabled = true; btn.textContent = 'Preparando PDF…'; }
  try {
    const R = await import('./receta.js');
    const ag = S.agricultor(a.agricultorId), l = S.lote(ag, a.loteId);
    const r = await R.receta({ apl: a, ag, lote: l, mezcla: tablaMezcla(a).m, seguridad: A.seguridad(a), proxima: C.proximaFecha(a), ingeniero: S.ingeniero(), tipo: TIPOS[a.tipo].split(' (')[0], problema: a.problema ? PROBLEMAS[a.problema] : '', loteTexto: nombreLote(l), firma: FIRMA });
    toast(r === 'compartido' ? 'Receta compartida' : r === 'cancelado' ? 'Envío cancelado' : 'Receta descargada', 'ok');
  } catch (e) { toast('No se pudo crear el PDF: ' + (e?.message || e), 'error'); }
  finally { if (btn) { btn.disabled = false; btn.textContent = '📄 Receta en PDF'; } }
}

/* ============================================================ Seguimiento semanal */
const ETAPAS = ['Semillero / vivero', 'Trasplante / establecimiento', 'Crecimiento vegetativo', 'Floración', 'Cuajado / fructificación', 'Llenado / engorde', 'Cosecha', 'Poscosecha / renovación'];
const MAX_FOTOS = 4;
const TIPO_A_PROBLEMA = { hongo: 'hongos', bacteria: 'bacterias', insecto: 'insectos', acaro: 'acaros' };
function formSeguimiento(id) {
  const d = S.cargar(), p = params();
  const s = id ? d.seguimientos.find((x) => x.id === id) : null;
  if (id && !s) { location.hash = '#/'; return; }
  if (!d.agricultores.length) { main.innerHTML = '<h1>Seguimiento semanal</h1><p class="vacio">Primero registre un agricultor. <a href="#/agricultor/nuevo">Nuevo agricultor</a></p>'; return; }
  let x = s || { agricultorId: p.get('ag') || '', loteId: p.get('lote') || '', fecha: hoy(), estado: 'Bueno' };
  const vz = s ? null : borradorVoz('seguimiento');
  if (vz) {
    const g = vz.r.seguimiento || {};
    x = { ...x, agricultorId: vz.agId || '', loteId: vz.loteId || '', fecha: fechaValida(g.fecha) || hoy(), estado: ['Bueno', 'Regular', 'Malo'].includes(g.estado) ? g.estado : x.estado,
      etapa: ETAPAS.includes(g.etapa) ? g.etapa : '', problemas: g.problemas || '', incidencia: g.incidencia ?? '', observaciones: g.observaciones || '', recomendaciones: g.recomendaciones || '' };
  }
  const segId = s?.id || S.uid();
  // Fotos: las ya guardadas (ids) y las nuevas de esta visita (aún sin guardar)
  let fotos = (s?.fotos || []).map((fid) => ({ id: fid, data: null }));
  let diagnostico = s?.diagnostico || null;
  main.innerHTML = `
    <h1>Seguimiento semanal</h1>
    ${vz ? AVISO_VOZ : ''}
    <p class="muted">Registro de la visita de la semana: estado del cultivo, lo observado y fotos. Queda en el historial semanal del agricultor.</p>
    <form id="f" class="tarjeta formulario" novalidate>
      <div class="rejilla">
        ${selectorAgricultorLote(x.agricultorId, x.loteId)}
        <label>Fecha de la visita<input name="fecha" type="date" value="${esc(x.fecha)}"></label>
        <label>Estado general<select name="estado">${['Bueno', 'Regular', 'Malo'].map((e) => `<option${e === x.estado ? ' selected' : ''}>${e}</option>`).join('')}</select></label>
        <label>Etapa del cultivo<select name="etapa"><option value="">—</option>${ETAPAS.map((e) => `<option${e === x.etapa ? ' selected' : ''}>${e}</option>`).join('')}</select></label>
        <label>Plagas o enfermedades observadas<input name="problemas" value="${esc(x.problemas || '')}" placeholder="Ej. manchas en hojas, trips"></label>
        <label>Incidencia aproximada (%)<input name="incidencia" type="number" min="0" max="100" value="${esc(x.incidencia ?? '')}"></label>
      </div>
      <label class="ancho">Observaciones<textarea name="observaciones" rows="3">${esc(x.observaciones || '')}</textarea></label>
      <h3>📷 Fotos del cultivo</h3>
      <p class="muted">Hasta ${MAX_FOTOS} fotos: hoja por el haz y el envés, tallo o fruto afectado y una vista del lote. Se guardan reducidas en este dispositivo y se sincronizan con la nube.</p>
      <div id="fotos" class="fotos"></div>
      <label class="btn" id="btn-foto">📷 Tomar o elegir foto<input type="file" id="in-foto" accept="image/*" capture="environment" multiple hidden></label>
      <section class="dx">
        <h3>🔬 Diagnóstico con IA (Gemini)</h3>
        <p class="muted">Gemini mira las fotos y los datos del lote y sugiere posibles causas y qué revisar. Es una ayuda: el diagnóstico lo confirma el ingeniero en campo.</p>
        <button type="button" class="btn" id="btn-dx">Analizar con IA</button>
        <div id="dx-out">${diagnostico ? pintarDx(diagnostico) : ''}</div>
      </section>
      <label class="ancho">Recomendaciones dadas<textarea name="recomendaciones" rows="3">${esc(x.recomendaciones || '')}</textarea></label>
      <p id="err" class="error" role="alert"></p>
      <div class="pie-form">
        <button class="btn primario" type="submit">Guardar seguimiento</button>
        <a class="btn" href="javascript:history.back()">Cancelar</a>
        ${s ? '<button type="button" class="btn peligro" id="borrar">Eliminar</button>' : ''}
      </div>
    </form>`;
  const f = $('#f');
  enlazarAgLote(f);
  const pintarLista = () => {
    $('#fotos').innerHTML = fotos.map((ft, i) => `<span class="foto"><img ${ft.data ? `src="${ft.data}"` : `data-foto="${esc(ft.id)}"`} alt="Foto ${i + 1}"><button type="button" class="btn-icono quitar-foto" data-i="${i}" aria-label="Quitar foto ${i + 1}">✕</button></span>`).join('') || '<p class="muted">Sin fotos.</p>';
    pintarFotos($('#fotos'));
    $('#btn-foto').hidden = fotos.length >= MAX_FOTOS;
  };
  pintarLista();
  $('#in-foto').onchange = async (e) => {
    const files = [...e.target.files].slice(0, MAX_FOTOS - fotos.length);
    e.target.value = '';
    for (const file of files) {
      try { fotos.push({ id: null, data: await F.comprimir(file) }); } catch (er) { toast(er.message, 'error'); }
    }
    pintarLista();
  };
  $('#fotos').addEventListener('click', (e) => { const b = e.target.closest('.quitar-foto'); if (b) { fotos.splice(Number(b.dataset.i), 1); pintarLista(); } });
  $('#btn-dx').onclick = async () => {
    const key = S.claveIA();
    if (!key) { $('#dx-out').innerHTML = '<div class="alerta media">Falta la clave de Gemini. Agréguela en <a href="#/ajustes">Ajustes</a>.</div>'; return; }
    const ag = S.agricultor(f.elements.ag.value), l = S.lote(ag, f.elements.lote.value);
    if (!l) { toast('Elija el agricultor y el cultivo'); return; }
    const datos = [];
    for (const ft of fotos) { const dd = ft.data || (await F.obtener(ft.id).catch(() => null))?.data; if (dd) datos.push(dd); }
    if (!datos.length && !f.elements.problemas.value.trim() && !f.elements.observaciones.value.trim()) { toast('Agregue al menos una foto o describa lo observado'); return; }
    const btn = $('#btn-dx'); btn.disabled = true; btn.textContent = 'Analizando…';
    $('#dx-out').innerHTML = '<p class="cargando">⏳ Gemini está mirando las fotos…</p>';
    const ultimas = S.cargar().aplicaciones.filter((o) => o.loteId === l.id).sort((m, n) => n.fecha.localeCompare(m.fecha)).slice(0, 4);
    const ctx = { pais: ag.pais, ubicacion: ag.ubicacion, cultivo: l.cultivo, variedad: l.variedad, dias_desde_siembra: l.siembra ? C.difDias(l.siembra, hoy()) : null, etapa: f.elements.etapa.value, estado_general: f.elements.estado.value, observado: f.elements.problemas.value, incidencia_pct: f.elements.incidencia.value, observaciones: f.elements.observaciones.value, aplicaciones_recientes: ultimas.map((o) => ({ fecha: o.fecha, productos: (o.productos || []).map((q) => `${q.nombre} (${(q.grupos || []).join(' ')})`) })) };
    try {
      const ia = await import('./ia.js');
      diagnostico = { ...(await ia.diagnosticar({ apiKey: key, modelo: S.cargar().ajustes.modeloIA, ctx, fotos: datos })), fecha: new Date().toISOString() };
      $('#dx-out').innerHTML = pintarDx(diagnostico);
    } catch (er) {
      const ia = await import('./ia.js').catch(() => null);
      $('#dx-out').innerHTML = `<div class="alerta alta">${esc(ia ? ia.mensajeError(er) : 'No se pudo cargar el módulo de IA (¿sin internet?).')}</div>`;
    } finally { btn.disabled = false; btn.textContent = 'Analizar con IA'; }
  };
  $('#dx-out').addEventListener('click', (e) => {
    if (e.target.id === 'usar-dx' && diagnostico) {
      const t = f.elements.recomendaciones;
      t.value = [t.value.trim(), ...(diagnostico.acciones || []).map((x2) => '• ' + x2)].filter(Boolean).join('\n');
      toast('Acciones copiadas a las recomendaciones', 'ok');
    }
    if (e.target.id === 'rot-dx') {
      const prob = TIPO_A_PROBLEMA[diagnostico?.posibles?.[0]?.tipo] || 'hongos';
      location.hash = `#/rotacion?ag=${f.elements.ag.value}&lote=${f.elements.lote.value}&prob=${prob}`;
    }
  });
  if (s) $('#borrar').onclick = async () => {
    if (!await confirmar('¿Eliminar este seguimiento y sus fotos?')) return;
    for (const fid of s.fotos || []) await F.borrar(fid);
    S.borrar('seguimientos', s.id); location.hash = `#/agricultor/${s.agricultorId}`;
  };
  f.onsubmit = async (e) => {
    e.preventDefault();
    const v = (n) => f.elements[n].value.trim();
    if (!v('ag') || !v('lote')) { $('#err').textContent = 'Elija el agricultor y el cultivo.'; return; }
    const inc = v('incidencia') ? Number(v('incidencia')) : null;
    if (inc != null && (inc < 0 || inc > 100)) { $('#err').textContent = 'La incidencia va de 0 a 100 %.'; return; }
    const boton = f.querySelector('[type=submit]'); boton.disabled = true;
    try {
      const ids = [];
      for (const ft of fotos) ids.push(ft.id || await F.guardar(ft.data, segId));
      for (const fid of s?.fotos || []) if (!ids.includes(fid)) await F.borrar(fid);
      const reg = { ...(s || {}), id: segId, agricultorId: v('ag'), loteId: v('lote'), fecha: v('fecha') || hoy(), estado: v('estado'), etapa: v('etapa'), problemas: v('problemas'), incidencia: inc, observaciones: v('observaciones'), recomendaciones: v('recomendaciones'), fotos: ids, diagnostico };
      S.guardarSeguimiento(reg);
      toast('Seguimiento guardado', 'ok');
      location.hash = `#/agricultor/${reg.agricultorId}`;
    } catch (er) { $('#err').textContent = 'No se pudieron guardar las fotos: ' + (er?.message || er); boton.disabled = false; }
  };
}
function pintarDx(r) {
  return `<div class="dx-res">
    <p><b>Urgencia: ${esc(r.urgencia || '—')}.</b> ${esc(r.resumen)}</p>
    ${(r.posibles || []).length ? `<h4>Posibles causas</h4><div class="causas">${r.posibles.map((x, i) => `<div class="causa"><b>${i + 1}. ${esc(x.nombre)}</b> <span class="etq ${x.confianza === 'alta' ? '' : x.confianza === 'media' ? 'dorado' : 'gris'}">confianza ${esc(x.confianza)}</span><small>${esc(x.tipo)} · ${esc(x.senales)}</small></div>`).join('')}</div>` : ''}
    ${(r.confirmar_en_campo || []).length ? `<h4>Para confirmar en campo</h4><ul>${r.confirmar_en_campo.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
    ${(r.acciones || []).length ? `<h4>Qué hacer</h4><ul>${r.acciones.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
    <p class="nota">Generado por IA (Gemini). Una foto no basta para un diagnóstico seguro: confírmelo en campo o con laboratorio.</p>
    <div class="pie-form"><button type="button" class="btn chico" id="usar-dx">Copiar acciones a las recomendaciones</button>${TIPO_A_PROBLEMA[r.posibles?.[0]?.tipo] ? '<button type="button" class="btn chico" id="rot-dx">🔄 Ver rotación para este problema</button>' : ''}</div>
  </div>`;
}

/* ============================================================ Resumen de la semana (todos los agricultores) */
function semana() {
  const d = S.cargar();
  const base = params().get('f') || hoy();
  const s = C.semanaISO(base);
  const en = (f) => f >= s.lunes && f <= s.domingo;
  const apl = d.aplicaciones.filter((a) => en(a.fecha)).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const seg = d.seguimientos.filter((a) => en(a.fecha)).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const prog = C.agenda(d.aplicaciones, hoy()).filter((x) => en(x.proxima));
  const fila = (a, ico, txt, href) => { const ag = S.agricultor(a.agricultorId); return ag ? `<a class="evento" href="${href}"><span class="ico">${ico}</span><span><b>${esc(C.fechaCorta(a.fecha))} · ${esc(ag.nombre)}</b><small>${esc(nombreLote(S.lote(ag, a.loteId)))}</small><small class="muted">${esc(txt)}</small></span></a>` : ''; };
  main.innerHTML = `
    <h1>Historial de la semana</h1>
    <div class="nav-semana">
      <a class="btn chico" href="#/semana?f=${C.sumarDias(s.lunes, -7)}">← Anterior</a>
      <b>Semana ${s.semana} · ${s.anio}<small>${esc(C.rangoSemana(s))}</small></b>
      <a class="btn chico" href="#/semana?f=${C.sumarDias(s.lunes, 7)}">Siguiente →</a>
    </div>
    <div class="cifras"><div><b>${apl.length}</b><span>Aplicaciones hechas</span></div><div><b>${seg.length}</b><span>Seguimientos</span></div><div><b>${prog.length}</b><span>Programadas</span></div><div><b>${new Set([...apl, ...seg].map((x) => x.agricultorId)).size}</b><span>Agricultores atendidos</span></div></div>
    <h2>Programadas para esta semana</h2>
    ${prog.length ? prog.map(tarjetaAgenda).join('') : '<p class="vacio">Nada programado.</p>'}
    <h2>Aplicaciones registradas</h2>
    ${apl.length ? apl.map((a) => fila(a, '💧', resumenProductos(a), `#/aplicacion/${a.id}`)).join('') : '<p class="vacio">Ninguna.</p>'}
    <h2>Seguimientos</h2>
    ${seg.length ? seg.map((a) => fila(a, '📝', `Estado ${a.estado}${a.problemas ? ' · ' + a.problemas : ''}`, `#/seguimiento/${a.id}`)).join('') : '<p class="vacio">Ninguno.</p>'}
    <div class="pie-form"><button class="btn" id="csv">⬇️ Descargar la semana (Excel / CSV)</button></div>`;
  climaAgenda();
  $('#csv').onclick = () => {
    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const filas = [['Tipo', 'Fecha', 'Agricultor', 'Cédula', 'Cultivo', 'Detalle', 'Grupos', 'Próxima', 'Hectáreas', 'Costo', 'Cosecha segura desde', 'Registró']];
    apl.forEach((a) => { const ag = S.agricultor(a.agricultorId); filas.push(['Aplicación', a.fecha, ag?.nombre, ag?.cedula, S.lote(ag, a.loteId)?.cultivo, resumenProductos(a), C.gruposDe(a).join(' '), C.proximaFecha(a) || '', a.area ?? '', a.costo != null ? a.costo.toFixed(2) : '', A.seguridad(a).cosechaDesde || '', a.por || a.tecnico || '']); });
    seg.forEach((a) => { const ag = S.agricultor(a.agricultorId); filas.push(['Seguimiento', a.fecha, ag?.nombre, ag?.cedula, S.lote(ag, a.loteId)?.cultivo, `${a.estado}; ${a.problemas || ''}; ${a.observaciones || ''}`, '', '', '', '', '', a.por || '']); });
    descargar(`semana-${s.clave}.csv`, '﻿' + filas.map((r) => r.map(q).join(';')).join('\r\n'), 'text/csv');
  };
}

/* ============================================================ Rotación (local + IA) */
function rotacion() {
  const d = S.cargar(), p = params();
  if (!d.agricultores.length) { main.innerHTML = '<h1>Rotación de ingredientes activos</h1><p class="vacio">Primero registre un agricultor y sus aplicaciones.</p>'; return; }
  main.innerHTML = `
    <h1>Rotación de ingredientes activos</h1>
    <p class="muted">Analiza las aplicaciones registradas del lote, detecta repeticiones del mismo modo de acción (FRAC / IRAC) y propone con qué rotar. El análisis local funciona sin internet; el plan con IA necesita internet y la clave en Ajustes.</p>
    <form id="f" class="tarjeta formulario">
      <div class="rejilla">
        ${selectorAgricultorLote(p.get('ag') || '', p.get('lote') || '')}
        <label>Problema<select name="problema">${opts(PROBLEMAS, p.get('prob') || 'hongos')}</select></label>
        <label>Aplicaciones a planear<select name="n">${[2, 3, 4, 6].map((n) => `<option${n === 4 ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      </div>
    </form>
    <div id="local"></div>
    <section class="tarjeta ia">
      <h2>🤖 Plan con inteligencia artificial</h2>
      <p class="muted">Usa Gemini (Google) con el historial de este lote, sus productos y las alertas de arriba. Es una guía para el técnico: confirme siempre el registro del producto en el país, la dosis de la etiqueta y el periodo de carencia.</p>
      <label class="check"><input type="checkbox" id="web" checked> Buscar en internet las marcas comerciales disponibles en el país (más lento)</label>
      <button class="btn primario" id="btn-ia" type="button">Generar plan con IA</button>
      <div id="ia-out"></div>
    </section>`;
  const f = $('#f');
  let ctxActual = null;
  const pintar = () => {
    const ag = S.agricultor(f.elements.ag.value), l = S.lote(ag, f.elements.lote.value);
    const problema = f.elements.problema.value;
    if (!ag || !l) { $('#local').innerHTML = '<p class="vacio">Elija el agricultor y el cultivo.</p>'; ctxActual = null; return; }
    const hist = d.aplicaciones.filter((a) => a.loteId === l.id).sort((a, b) => b.fecha.localeCompare(a.fecha) || (b.creado || '').localeCompare(a.creado || ''));
    const r = C.rotacion({ historial: hist, problema, misProductos: S.misProductos() });
    const sig = C.agenda(hist.filter((a) => a.tipo === 'proteccion'), hoy())[0];
    const frec = hist.find((a) => a.tipo === 'proteccion')?.frecuencia || C.frecuenciaSugerida(l.cultivo, 'proteccion');
    const dias = C.diasDeFrecuencia(frec, hist.find((a) => a.tipo === 'proteccion')?.dias) || 7;
    ctxActual = {
      pais: ag.pais || d.ajustes.pais, ubicacion: ag.ubicacion, cultivo: l.cultivo, variedad: l.variedad, extension: l.extension ? `${l.extension} ${l.unidad}` : 'sin dato',
      dias_desde_siembra: l.siembra ? C.difDias(l.siembra, hoy()) : null, problema: PROBLEMAS[problema], numero_aplicaciones: Number(f.elements.n.value),
      hoy: hoy(), proxima_aplicacion_programada: sig?.proxima || hoy(), intervalo_dias: dias,
      historial_aplicaciones: hist.slice(0, 10).map((a) => ({ fecha: a.fecha, tipo: TIPOS[a.tipo], problema: a.problema ? PROBLEMAS[a.problema] : '', productos: (a.productos || []).map((q) => ({ nombre: q.nombre, ingrediente_activo: q.ingrediente, grupos: q.grupos, dosis: q.dosis })) })),
      ultimos_seguimientos: d.seguimientos.filter((s) => s.loteId === l.id).sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 3).map((s) => ({ fecha: s.fecha, estado: s.estado, etapa: s.etapa, observado: s.problemas, incidencia: s.incidencia })),
      grupos_a_evitar_en_la_proxima: r.bloqueados, alertas_locales: r.alertas.map((x) => x.texto),
      productos_propios_disponibles: r.propios.map((c) => ({ producto: c.nombre, ingrediente_activo: c.ingrediente, grupos: c.grupos, dosis: c.dosis })),
    };
    $('#local').innerHTML = `
      <section class="tarjeta">
        <h2>Análisis local</h2>
        <p><b>Últimas aplicaciones de protección:</b></p>
        ${r.ultimas.length ? r.ultimas.map((a) => `<p class="muted">${esc(C.fechaCorta(a.fecha))}: ${esc(resumenProductos(a))} ${C.gruposDe(a).map(chip).join(' ')}</p>`).join('') : '<p class="muted">No hay aplicaciones de protección registradas para este problema en este lote.</p>'}
        ${sig ? `<p>📅 Próxima aplicación programada: <b>${esc(C.fechaLarga(sig.proxima))}</b></p>` : ''}
        ${r.alertas.map((x) => `<div class="alerta ${x.nivel}">${x.nivel === 'info' ? '💡' : '⚠️'} ${esc(x.texto)}</div>`).join('')}
        ${r.bloqueados.length ? `<p>Evite en la próxima aplicación: ${r.bloqueados.map(chip).join(' ')}</p>` : ''}
        <h3>Mis productos para rotar</h3>
        <div class="recs">${r.propios.length ? r.propios.map((c) => `<div class="rec"><b>${esc(c.nombre)}</b> ${c.grupos.map(chip).join(' ')}<small>${esc(c.ingrediente)}${c.dosis ? ' · ' + esc(c.dosis) : ''}</small></div>`).join('') : `<p class="muted">${S.misProductos().length ? 'Ninguno de sus productos tiene otro modo de acción para este problema.' : 'Aún no ha registrado productos.'} <a href="#/productos/nuevo">Agregar producto</a></p>`}</div>
        ${r.evitar.length ? `<h3>De mis productos, evitar ahora</h3>${r.evitar.map((c) => `<p class="muted">✕ <b>${esc(c.nombre)}</b>: repite ${c.choque.map(chip).join(' ')}</p>`).join('')}` : ''}
        <h3>Ingredientes activos del mercado (otros grupos)</h3>
        <div class="tabla-env"><table><thead><tr><th>Grupo</th><th>Modo de acción</th><th>Ingredientes activos</th></tr></thead><tbody>
          ${r.mercado.map((m) => `<tr><td>${chip(m.grupo)}</td><td>${esc(m.modo)}</td><td>${esc(m.moleculas.join(', '))}</td></tr>`).join('')}
        </tbody></table></div>
        <p class="nota">Orientativo, basado en los códigos FRAC/IRAC. No reemplaza la etiqueta: respete la dosis máxima, el número de aplicaciones permitidas y el periodo de carencia; verifique el registro ICA / Agrocalidad para el cultivo.</p>
      </section>`;
  };
  enlazarAgLote(f, pintar);
  f.addEventListener('change', pintar);
  pintar();

  $('#btn-ia').onclick = async () => {
    if (!ctxActual) { toast('Elija el agricultor y el cultivo'); return; }
    const key = S.claveIA();
    if (!key) { $('#ia-out').innerHTML = '<div class="alerta media">Falta la clave de Gemini. Agréguela en <a href="#/ajustes">Ajustes</a>.</div>'; return; }
    const btn = $('#btn-ia'); btn.disabled = true; btn.textContent = 'Pensando… (puede tardar 1 a 2 minutos)';
    $('#ia-out').innerHTML = '<p class="cargando">⏳ Analizando el historial y las opciones del mercado…</p>';
    try {
      const ia = await import('./ia.js');
      const r = await ia.recomendar({ apiKey: key, modelo: S.cargar().ajustes.modeloIA, ctx: ctxActual, buscarWeb: $('#web').checked });
      $('#ia-out').innerHTML = pintarIA(r, ctxActual);
      $('#copiar-ia')?.addEventListener('click', () => navigator.clipboard?.writeText($('#ia-res').innerText).then(() => toast('Plan copiado', 'ok')));
    } catch (e) {
      const ia = await import('./ia.js').catch(() => null);
      $('#ia-out').innerHTML = `<div class="alerta alta">${esc(ia ? ia.mensajeError(e) : 'No se pudo cargar el módulo de IA (¿sin internet?).')}</div>`;
    } finally { btn.disabled = false; btn.textContent = 'Generar plan con IA'; }
  };
}

function pintarIA(r, ctx) {
  const ag = S.agricultor($('#f').elements.ag.value);
  const plan = (r.plan || []).map((x) => `<tr><td>${esc(x.orden)}</td><td>${esc(x.fecha_sugerida)}</td><td><b>${esc(x.producto)}</b><small>${esc(x.ingrediente_activo)}</small></td><td>${esc(x.grupo)}</td><td>${esc(x.dosis_referencia)}</td><td>${esc(x.motivo)}</td></tr>`).join('');
  const texto = `Plan de rotación — ${ctx.cultivo} (${ctx.problema})\n${S.ingenieroTexto() ? 'Recomienda: ' + S.ingenieroTexto() + '\n' : ''}${(r.plan || []).map((x) => `${x.orden}. ${x.fecha_sugerida}: ${x.producto} (${x.ingrediente_activo}, ${x.grupo}) — ${x.dosis_referencia}`).join('\n')}`;
  return `<div id="ia-res">
    <p>${esc(r.resumen)}</p>
    ${(r.alertas || []).map((a) => `<div class="alerta media">⚠️ ${esc(a)}</div>`).join('')}
    ${plan ? `<h3>Plan propuesto</h3><div class="tabla-env"><table><thead><tr><th>#</th><th>Fecha</th><th>Producto</th><th>Grupo</th><th>Dosis</th><th>Por qué</th></tr></thead><tbody>${plan}</tbody></table></div>` : ''}
    ${(r.opciones_mercado || []).length ? `<h3>Mejores opciones del mercado</h3><div class="tabla-env"><table><thead><tr><th>Ingrediente activo</th><th>Grupo</th><th>Marcas de ejemplo</th><th>Nota</th></tr></thead><tbody>${r.opciones_mercado.map((o) => `<tr><td>${esc(o.ingrediente_activo)}</td><td>${esc(o.grupo)}</td><td>${esc(o.ejemplos_comerciales)}</td><td>${esc(o.nota)}</td></tr>`).join('')}</tbody></table></div>` : ''}
    ${(r.buenas_practicas || []).length ? `<h3>Buenas prácticas</h3><ul>${r.buenas_practicas.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
    ${(r.fuentes || []).length ? `<h3>Fuentes consultadas</h3><ul class="fuentes">${r.fuentes.map((x) => `<li><a href="${esc(/^https?:/.test(x.url) ? x.url : '#')}" target="_blank" rel="noopener">${esc(x.titulo)}</a></li>`).join('')}</ul>` : ''}
    <p class="nota">Generado por IA (Gemini). Debe validarlo el ingeniero antes de aplicarlo.</p>
  </div>
  <div class="pie-form">
    <button class="btn chico" id="copiar-ia" type="button">📋 Copiar</button>
    ${ag?.celular ? `<a class="btn chico wa" target="_blank" rel="noopener" href="${linkWA(ag.celular, ag.pais, texto)}">Enviar al agricultor por WhatsApp</a>` : ''}
  </div>`;
}

/* ============================================================ Mis productos */
function listaProductos() {
  const mp = [...S.misProductos()].sort((a, b) => a.nombre.localeCompare(b.nombre));
  const nAgb = mp.filter((m) => m.catalogo).length;
  const filtro = S.verPortafolio() ? sessionStorage.getItem('agb-filtro-prod') || 'todos' : 'todos';
  main.innerHTML = `
    <div class="titulo"><h1>Mis productos</h1><a class="btn primario" href="#/productos/nuevo">＋ Nuevo producto</a></div>
    <p class="muted">Los productos que usted maneja, con su ingrediente activo y su grupo FRAC / IRAC. La app los usa al registrar aplicaciones, para calcular la mezcla y los costos y para recomendar la rotación.</p>
    ${S.verPortafolio() ? `<div class="alerta portafolio"><img src="img/logo.png" alt="" width="40" height="40"><span><b>Portafolio Agrobiolquim incluido (${PORTAFOLIO.length} productos)</b> con composición, dosis y presentación de la página web. Toque un producto para ver la ficha y agregarle su <b>precio</b> y la <b>carencia</b> de la etiqueta.</span></div>` : ''}
    <div class="filtros" role="group" aria-label="Filtrar productos" ${S.verPortafolio() ? '' : 'hidden'}>${[['todos', `Todos (${mp.length})`], ['agb', `Portafolio Agrobiolquim (${nAgb})`], ['mios', `Míos (${mp.length - nAgb})`]].map(([k, t]) => `<button type="button" class="chip-f${k === filtro ? ' activo' : ''}" data-f="${k}">${t}</button>`).join('')}</div>
    <div class="buscador"><input id="qp" type="search" placeholder="🔎 Buscar producto, ingrediente o uso" aria-label="Buscar producto"></div>
    <div id="lp" class="resultados"></div>
    <label class="check"><input type="checkbox" id="ver-agb" ${S.verPortafolio() ? 'checked' : ''}> Mostrar el portafolio Agrobiolquim en mis productos</label>`;
  let f = filtro;
  const pintar = () => {
    const q = C.normal($('#qp').value);
    const r = mp.filter((m) => (f === 'todos' || (f === 'agb') === !!m.catalogo) && (!q || C.normal(`${m.nombre} ${m.ingrediente} ${m.descripcion || ''} ${m.uso || ''}`).includes(q)));
    $('#lp').innerHTML = r.map((m) => `<a class="fila-ag" href="#/productos/${m.id}">${m.catalogo ? `<span class="avatar foto-prod"><img src="${imagenPortafolio(m.catalogo)}" alt="" loading="lazy"></span>` : `<span class="avatar">${m.tipo === 'proteccion' ? '🛡️' : '🌱'}</span>`}
      <span><b>${esc(m.nombre)}</b>${m.catalogo ? ' <span class="etq agb">Agrobiolquim</span>' : ''}<small>${esc(m.descripcion || m.ingrediente || 'Sin ingrediente activo')} ${(m.grupos || []).map(chip).join(' ')}</small>
      <small>${esc(TIPOS[m.tipo]?.split(' (')[0] || '')}${(m.usos || []).length ? ' · ' + esc(m.usos.map((u) => PROBLEMAS[u]).join(', ')) : ''}${m.dosis ? ' · ' + esc(m.dosis) : ''}${m.carencia != null ? ` · carencia ${esc(m.carencia)} d` : ''}${m.precioEnvase != null ? ` · $${esc(A.fmt(m.precioEnvase))}` : ''}</small></span></a>`).join('') || `<p class="vacio">${mp.length ? 'Ningún producto coincide.' : 'Aún no hay productos. Use «Nuevo producto» para agregar el primero.'}</p>`;
  };
  main.querySelector('.filtros').addEventListener('click', (e) => {
    const b = e.target.closest('[data-f]'); if (!b) return;
    f = b.dataset.f; sessionStorage.setItem('agb-filtro-prod', f);
    $$('.chip-f').forEach((x) => x.classList.toggle('activo', x === b)); pintar();
  });
  $('#ver-agb').onchange = (e) => { S.guardarAjustes({ portafolio: e.target.checked }); listaProductos(); };
  $('#qp').addEventListener('input', pintar); pintar();
}

function formProducto(id) {
  const m = id ? S.producto(id) : null;
  if (id && !m) { location.hash = '#/productos'; return; }
  const virtual = S.esDelPortafolio(m);
  const x = m || { tipo: 'proteccion', grupos: [], usos: [] };
  const dz = x.dosisN || A.leerDosisTexto(x.dosis);
  const molOpts = MOLS.flatMap(([, l]) => l.map(([n]) => `<option value="${esc(n)}">`)).join('');
  main.innerHTML = `
    <a class="volver" href="#/productos">← Mis productos</a>
    <h1>${m ? (m.catalogo ? esc(m.nombre) : 'Editar producto') : 'Nuevo producto'}</h1>
    ${m?.catalogo ? `<div class="tarjeta ficha-agb">
      <img src="${imagenPortafolio(m.catalogo)}" alt="Envase de ${esc(m.nombre)}" width="120" height="120">
      <div><span class="etq agb">Portafolio Agrobiolquim</span>${m.organico ? ' <span class="etq">Orgánico</span>' : ''}
        <p><b>${esc(m.descripcion || '')}</b></p><p class="muted">${esc(m.uso || '')}</p>
        ${m.dosisNota ? `<p class="muted">Dosis: ${esc(m.dosis || '')} · ${esc(m.dosisNota)}</p>` : ''}${m.presentacion ? `<p class="muted">Presentación: ${esc(m.presentacion)}</p>` : ''}
        <a class="btn chico" href="${fichaPortafolio(m.catalogo)}" target="_blank" rel="noopener">📄 Ver ficha técnica</a></div>
    </div>
    <p class="muted">${virtual ? 'Complete el <b>precio</b> y, en los productos de protección, la <b>carencia</b> y el <b>reingreso</b> de la etiqueta, y toque «Guardar producto»: quedará en sus productos con esos datos.' : 'Usted ya guardó este producto con sus datos (precio, carencia…).'}</p>` : ''}
    <form id="f" class="tarjeta formulario" novalidate>
      <div class="rejilla">
        <label>Nombre comercial *<input name="nombre" required value="${esc(x.nombre || '')}"></label>
        <label>Ingrediente activo<input name="ingrediente" list="mols" value="${esc(x.ingrediente || '')}" placeholder="Ej. Azoxistrobina + tebuconazol"><datalist id="mols">${molOpts}</datalist></label>
        <label>Tipo<select name="tipo">${opts(TIPOS, x.tipo)}</select></label>
        <label>Casa comercial<input name="marca" value="${esc(x.marca || '')}"></label>
      </div>
      <div id="bloque-prot">
        <h3>Grupo de modo de acción</h3>
        <p class="muted">Indispensable para la rotación. Está en la etiqueta («Grupo FRAC 11», «Grupo IRAC 28»…). Si la mezcla tiene dos ingredientes, elija los dos grupos.</p>
        <div class="rejilla">
          <label>Grupo 1<select name="g1">${grupoOpts((x.grupos || [])[0])}</select></label>
          <label>Grupo 2 (si tiene)<select name="g2">${grupoOpts((x.grupos || [])[1])}</select></label>
        </div>
        <p id="sug-g" class="muted"></p>
        <h3>Sirve para</h3>
        <div class="checks">${Object.entries(PROBLEMAS).filter(([k]) => k !== 'otro').map(([k, t]) => `<label class="check"><input type="checkbox" name="usos" value="${k}" ${(x.usos || []).includes(k) ? 'checked' : ''}> ${esc(t)}</label>`).join('')}</div>
      </div>
      <h3>Dosis de etiqueta</h3>
      <div class="rejilla">
        <label>Cantidad<input name="dValor" type="number" step="any" min="0" inputmode="decimal" value="${esc(dz?.valor ?? '')}" placeholder="100"></label>
        <label>Unidad<select name="dUnidad">${opts(A.UNIDADES, dz?.unidad || 'cc')}</select></label>
        <label>Por<select name="dBase">${opts(A.BASES, dz?.base || '200L')}</select></label>
      </div>
      <h3>Seguridad (de la etiqueta)</h3>
      <div class="rejilla">
        <label>Periodo de carencia (días antes de cosechar)<input name="carencia" type="number" min="0" max="365" inputmode="numeric" value="${esc(x.carencia ?? '')}" placeholder="Ej. 14"></label>
        <label>Reingreso al lote (horas)<input name="reingreso" type="number" min="0" max="720" inputmode="numeric" value="${esc(x.reingreso ?? '')}" placeholder="Ej. 24"></label>
        <label>Categoría toxicológica<select name="toxicidad">${opts({ '': '—', 'I': 'I · Extremadamente tóxico (rojo)', 'II': 'II · Altamente tóxico (amarillo)', 'III': 'III · Moderadamente tóxico (azul)', 'IV': 'IV · Ligeramente tóxico (verde)' }, x.toxicidad || '')}</select></label>
      </div>
      <h3>Presentación y precio (para calcular costos)</h3>
      <div class="rejilla">
        <label>Contenido del envase<span class="doble"><input name="envaseCantidad" type="number" step="any" min="0" inputmode="decimal" value="${esc(x.envaseCantidad ?? '')}" placeholder="1"><select name="envaseUnidad">${opts(A.UNIDADES, x.envaseUnidad || 'L')}</select></span></label>
        <label>Precio del envase ($)<input name="precioEnvase" type="number" step="0.01" min="0" inputmode="decimal" value="${esc(x.precioEnvase ?? '')}" placeholder="0,00"></label>
        <p class="muted" id="ppu"></p>
      </div>
      <label class="ancho">Notas (registro, precauciones, compatibilidad)<textarea name="notas" rows="2">${esc(x.notas || '')}</textarea></label>
      <p id="err" class="error" role="alert"></p>
      <div class="pie-form">
        <button class="btn primario" type="submit">Guardar producto</button>
        <a class="btn" href="#/productos">Cancelar</a>
        ${m && !virtual ? `<button type="button" class="btn peligro" id="borrar">${m.catalogo ? 'Volver a la ficha original' : 'Eliminar'}</button>` : ''}
      </div>
    </form>`;
  const f = $('#f');
  const MOLM = Object.fromEntries(MOLS.flatMap(([, l]) => l));
  const actual = () => {
    $('#bloque-prot').hidden = f.elements.tipo.value !== 'proteccion';
    // Sugerir grupos a partir del ingrediente activo escrito
    const ing = C.normal(f.elements.ingrediente.value);
    const gs = [...new Set(Object.entries(MOLM).filter(([n]) => ing && ing.includes(C.normal(n).split(' ')[0])).flatMap(([, g]) => g))];
    const html = gs.length ? `Según el ingrediente activo: ${gs.map(chip).join(' ')} <button type="button" class="btn chico" id="usar-g" data-g="${esc(gs.join('|'))}">Usar</button>` : '';
    if ($('#sug-g').innerHTML !== html) $('#sug-g').innerHTML = html; // sin redibujar si no cambió (el clic no se pierde)
    const pu = A.precioPorUnidad({ envaseCantidad: f.elements.envaseCantidad.value, envaseUnidad: f.elements.envaseUnidad.value, precioEnvase: f.elements.precioEnvase.value });
    $('#ppu').textContent = pu ? `Equivale a $${A.fmt(pu.precio)} por ${pu.unidad}.` : '';
  };
  f.addEventListener('input', actual); f.addEventListener('change', actual); actual();
  $('#sug-g').addEventListener('click', (e) => { const b = e.target.closest('#usar-g'); if (!b) return; const gs = b.dataset.g.split('|'); f.elements.g1.value = gs[0] || ''; f.elements.g2.value = gs[1] || ''; });
  if (m && !virtual) $('#borrar').onclick = async () => {
    if (!await confirmar(m.catalogo ? `¿Borrar sus datos de ${m.nombre} (precio, carencia…) y volver a la ficha del portafolio?` : `¿Eliminar ${m.nombre}? Las aplicaciones ya registradas lo conservan.`, m.catalogo ? 'Sí, volver a la ficha' : 'Sí, eliminar')) return;
    S.borrar('productos', m.id); toast(m.catalogo ? 'Se restauró la ficha del portafolio' : 'Producto eliminado'); location.hash = '#/productos';
  };
  f.onsubmit = async (e) => {
    e.preventDefault();
    const v = (n) => f.elements[n].value.trim();
    if (!v('nombre')) { $('#err').textContent = 'Escriba el nombre comercial.'; return; }
    const prot = v('tipo') === 'proteccion';
    const grupos = prot ? [...new Set([v('g1'), v('g2')].filter(Boolean))] : [];
    if (prot && !grupos.length && !await confirmar('No indicó el grupo de modo de acción: la app no podrá tenerlo en cuenta en la rotación. ¿Guardar igual?')) return;
    const nOrNull = (n) => (v(n) === '' ? null : Number(v(n).replace(',', '.')));
    const dosisN = nOrNull('dValor') > 0 ? { valor: nOrNull('dValor'), unidad: v('dUnidad'), base: v('dBase') } : null;
    const base = virtual ? { catalogo: m.catalogo, descripcion: m.descripcion, uso: m.uso, dosisNota: m.dosisNota, presentacion: m.presentacion, organico: m.organico } : (m || {});
    S.guardarProducto({ ...base, nombre: v('nombre'), ingrediente: v('ingrediente'), tipo: v('tipo'), dosisN, dosis: dosisN ? A.textoDosis(dosisN) : (m?.dosis || ''), marca: v('marca'), grupos,
      usos: prot ? $$('[name=usos]:checked', f).map((c) => c.value) : [], notas: v('notas'),
      carencia: nOrNull('carencia'), reingreso: nOrNull('reingreso'), toxicidad: v('toxicidad'),
      envaseCantidad: nOrNull('envaseCantidad'), envaseUnidad: v('envaseUnidad'), precioEnvase: nOrNull('precioEnvase') });
    toast('Producto guardado', 'ok');
    location.hash = '#/productos';
  };
}

/* ============================================================ Ingeniero: registro y bienvenida */
const TITULOS = { 'Ingeniero': 'Ing.', 'Ingeniera': 'Ing.', 'Ingeniero agrónomo': 'Ing. Agr.', 'Ingeniera agrónoma': 'Ing. Agr.', 'Técnico': 'Téc.', 'Técnica': 'Téc.' };
const femenino = (t) => /a$|agrónoma/.test(t || '');
function saludo() {
  const i = S.ingeniero();
  if (!i) return '';
  const t = (i.titulo || 'Ingeniero').split(' ')[0];
  return `${femenino(i.titulo) ? 'Bienvenida' : 'Bienvenido'}, ${t} ${i.nombre}`;
}
function registroIngeniero(editar) {
  const i = S.ingeniero() || { titulo: 'Ingeniero', pais: S.cargar().ajustes.pais };
  document.body.classList.toggle('sin-ingeniero', !S.ingeniero());
  main.innerHTML = `
    <section class="portada registro">${ORBITA}
      <div><h1>${editar ? 'Datos del ingeniero' : 'Bienvenido a AgroControl'}</h1>
      <p class="lema">${editar ? 'Estos datos aparecen en el saludo, en los recordatorios y en las aplicaciones que registre.' : 'Antes de empezar, registre al ingeniero que va a usar la aplicación en este dispositivo.'}</p>
      <p class="firma">${FIRMA}</p></div>
    </section>
    <form id="f" class="tarjeta formulario" novalidate>
      <div class="rejilla">
        <label>Título<select name="titulo">${Object.keys(TITULOS).map((t) => `<option${t === i.titulo ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
        <label>Nombre completo *<input name="nombre" required autocomplete="name" value="${esc(i.nombre || '')}"></label>
        <label>Celular<input name="celular" type="tel" inputmode="tel" value="${esc(i.celular || '')}"></label>
        <label>País<select name="pais">${opts({ Ecuador: 'Ecuador', Colombia: 'Colombia' }, i.pais || 'Ecuador')}</select></label>
      </div>
      <p id="err" class="error" role="alert"></p>
      <div class="pie-form"><button class="btn primario" type="submit">${editar ? 'Guardar' : 'Empezar'}</button>${editar ? '<a class="btn" href="javascript:history.back()">Cancelar</a>' : ''}</div>
    </form>`;
  $('#f').onsubmit = (e) => {
    e.preventDefault();
    const f = e.target, nombre = f.nombre.value.trim().replace(/\s+/g, ' ');
    if (nombre.length < 3) { $('#err').textContent = 'Escriba su nombre completo.'; return; }
    S.guardarAjustes({ ingeniero: { titulo: f.titulo.value, abrev: TITULOS[f.titulo.value], nombre, celular: f.celular.value.trim(), pais: f.pais.value }, pais: f.pais.value });
    document.body.classList.remove('sin-ingeniero');
    nube.actualizarNombre(S.ingenieroTexto()).catch(() => {});
    pintarCabecera();
    if (editar) { toast('Datos del ingeniero guardados', 'ok'); bienvenida(); location.hash = '#/'; } else { bienvenida(); location.hash = '#/'; ruta(); }
  };
}
/* Pantalla de bienvenida al abrir la app. */
function bienvenida() {
  if (!S.ingeniero()) return;
  const d = document.createElement('div');
  d.className = 'bienvenida'; d.setAttribute('role', 'status');
  d.innerHTML = `${ORBITA}<p class="b-saludo">${esc(saludo())}</p><p class="b-app">AgroControl</p><p class="firma">${FIRMA}</p>`;
  document.body.append(d);
  const cerrar = () => { d.classList.add('fuera'); setTimeout(() => d.remove(), 450); };
  d.addEventListener('click', cerrar);
  setTimeout(cerrar, 2200);
}

/* ============================================================ Estado de la nube en la cabecera */
function pintarCabecera() {
  $('#cab-ing').textContent = S.ingenieroTexto();
  const chip = $('#chip-sync'), n = S.numPendientes(), e = nube.estado;
  if (!nube.activa || !nube.sesion()) {
    chip.textContent = navigator.onLine === false ? '📴 Sin internet' : '📱 Solo local'; chip.className = 'chip-sync';
    chip.title = nube.activa ? 'Inicie sesión en Ajustes para sincronizar' : 'La nube no está configurada';
    return;
  }
  const [t, c] = navigator.onLine === false || e.fase === 'sin-internet' ? [`📴 Sin internet${n ? ` (${n})` : ''}`, 'off']
    : e.fase === 'sincronizando' ? ['🔄 Sincronizando', '']
    : e.fase === 'error' ? ['⚠️ Error de nube', 'err']
    : n ? [`⏫ ${n} por subir`, ''] : ['✅ Al día', 'ok'];
  chip.textContent = t; chip.className = `chip-sync ${c}`; chip.title = (n ? `${n} cambio(s) guardados en este equipo, se subirán al volver internet. ` : '') + (e.error || (e.ultima ? `Última sincronización: ${new Date(e.ultima).toLocaleString('es')}` : ''));
}

/* ============================================================ Ajustes y respaldos */
function ajustes() {
  const aj = S.cargar().ajustes, i = S.ingeniero();
  const k = S.claveIA();
  const ses = nube.sesion();
  main.innerHTML = `
    <h1>Ajustes</h1>
    <section class="tarjeta formulario">
      <h2>👷 Ingeniero de este dispositivo</h2>
      <p><b>${esc(i?.titulo || '')} ${esc(i?.nombre || '')}</b>${i?.celular ? ` · ${esc(i.celular)}` : ''}${i?.pais ? ` · ${esc(i.pais)}` : ''}</p>
      <div class="pie-form"><a class="btn" href="#/ingeniero">✏️ Cambiar datos del ingeniero</a></div>
    </section>
    <section class="tarjeta formulario">
      <h2>📲 Instalar como app</h2>
      ${instalada() ? '<p>✅ Está usando la app instalada.</p>' : `<p class="muted">Instalada, se abre desde la pantalla de inicio como cualquier app, a pantalla completa y sin internet. En Chrome (Android o computador) use el botón; en iPhone, <b>Compartir → Agregar a inicio</b>.</p>
      <div id="instalar"></div>${pedidoInstalar ? '' : '<div class="pie-form"><button type="button" class="btn primario" data-instalar>Instalar app</button></div>'}`}
    </section>
    ${enApk() ? '' : `<section class="tarjeta formulario">
      <h2>🤖 Instalador para Android (APK)</h2>
      <p class="muted">Otra forma de instalarla en un celular Android, como un archivo instalador. Los datos son los mismos de la app web.</p>
      <ol class="pasos">
        <li>Toque <b>Descargar instalador</b> (con el celular, en Chrome).</li>
        <li>Abra el archivo <b>AgroControl.apk</b> desde la notificación o desde <b>Descargas</b>.</li>
        <li>Si el celular lo pide, permita <b>Instalar apps desconocidas</b> para Chrome y toque <b>Instalar</b>.</li>
      </ol>
      <div class="pie-form">${linkApk('btn primario')}</div>
    </section>`}
    <section class="tarjeta formulario">
      <h2>☁️ Sincronización con la nube</h2>
      ${!nube.activa ? `<p class="muted">La nube no está configurada: los datos se guardan solo en este dispositivo. Para usar varios celulares, llene <code>asistente/js/config.js</code> con los datos de Supabase (ver instrucciones en <code>asistente/README.md</code>).</p>`
      : ses ? `<p>Sesión iniciada como <b>${esc(ses.correo)}</b>. La app guarda primero en este dispositivo (funciona sin internet) y sube y baja los cambios en cuanto hay conexión.</p>
        <p class="muted" id="est-sync"></p>
        <div class="pie-form"><button class="btn primario" id="sync-ya" type="button">🔄 Sincronizar ahora</button><button class="btn peligro" id="salir" type="button">Cerrar sesión</button></div>`
      : `<p class="muted">Inicie sesión una vez (con internet) para que sus datos se guarden también en la nube y lleguen a sus otros dispositivos. Después la app funciona aunque no haya señal.</p>
        <form id="f-nube" class="rejilla" novalidate>
          <label>Correo<input name="correo" type="email" autocomplete="email" required></label>
          <label>Contraseña<input name="clave" type="password" autocomplete="current-password" required minlength="6"></label>
        </form>
        <p id="err-nube" class="error" role="alert"></p>
        <div class="pie-form"><button class="btn primario" id="entrar" type="button">Entrar</button><button class="btn" id="crear" type="button">Crear cuenta</button></div>`}
    </section>
    ${nube.activa && ses ? seccionEquipo() : ''}
    <section class="tarjeta formulario" id="sec-gemini">
      <h2>🤖 Inteligencia artificial (Gemini)</h2>
      <p class="estado-ia ${k ? 'ok' : ''}">${k ? '✅ <b>Gemini está conectado</b> en este dispositivo.' : '⚪ <b>Gemini aún no está conectado.</b>'}</p>
      <p class="muted">Gemini, de Google, entiende lo que usted dice por voz y llena los formularios, responde consultas técnicas, sugiere la rotación de productos y analiza fotos de plagas y enfermedades.</p>
      ${k ? '' : `<ol class="pasos">
        <li>Toque <a class="btn chico" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">🔑 Abrir Google AI Studio</a> y entre con su cuenta de Google (la de Gmail).</li>
        <li>Acepte las condiciones si se lo pide y toque <b>Create API key</b> (Crear clave de API). Si le pide un proyecto, elija el que aparece.</li>
        <li>Toque el botón de <b>copiar</b> junto a la clave (normalmente empieza con <b>AIza</b>).</li>
        <li>Vuelva a esta pantalla, toque <b>📋 Pegar</b> y luego <b>Conectar Gemini</b>.</li>
      </ol>`}
      <p class="muted">Es gratis, con un límite de consultas por día. La clave se guarda <b>solo en este dispositivo</b> y nunca va en los respaldos ni en la nube. En cada celular se conecta una vez.</p>
      <label>Clave de Gemini<span class="doble"><input id="clave" type="password" autocomplete="off" spellcheck="false" placeholder="AIza..." value="${k ? '••••••••' + esc(k.slice(-4)) : ''}"><button type="button" class="btn" id="pegar">📋 Pegar</button></span></label>
      <label>Modelo<select id="modelo"><option value="${esc(aj.modeloIA)}">${esc(aj.modeloIA)}</option></select></label>
      <p id="est-ia" class="muted"></p>
      <div class="pie-form"><button class="btn primario" id="g-clave" type="button">${k ? 'Cambiar clave' : 'Conectar Gemini'}</button>${k ? '<button class="btn" id="probar" type="button">Probar conexión y ver modelos</button><a class="btn" href="#/voz">🎙️ Hablar con la IA</a><button class="btn peligro" id="b-clave" type="button">Desconectar</button>' : ''}</div>
    </section>
    <section class="tarjeta formulario">
      <h2>💾 Respaldos</h2>
      <p class="muted">Descargue un respaldo con frecuencia, sobre todo si no usa la nube.</p>
      <div class="pie-form">
        <button class="btn primario" id="desc" type="button">⬇️ Descargar respaldo</button>
        <label class="btn">⬆️ Restaurar (combinar)<input type="file" id="rest-c" accept=".json,application/json" hidden></label>
        <label class="btn peligro">Restaurar (reemplazar todo)<input type="file" id="rest-r" accept=".json,application/json" hidden></label>
      </div>
    </section>
    <p class="firma centro">AgroControl · ${FIRMA}</p>`;
  pintarInstalar();
  // Nube
  const estSync = () => { const e = $('#est-sync'); if (e) e.textContent = `${S.numPendientes()} cambio(s) por subir · ${nube.estado.ultima ? 'última sincronización: ' + new Date(nube.estado.ultima).toLocaleString('es') : 'aún no sincroniza'}${nube.estado.error ? ' · ' + nube.estado.error : ''}`; };
  estSync();
  $('#sync-ya')?.addEventListener('click', async () => { await nube.sincronizar(); estSync(); toast(nube.estado.fase === 'al-dia' ? 'Sincronizado' : nube.estado.fase === 'sin-internet' ? 'Sin internet: se sincronizará al volver la conexión' : 'No se pudo sincronizar', nube.estado.fase === 'al-dia' ? 'ok' : 'error'); });
  $('#salir')?.addEventListener('click', async () => {
    const n = S.numPendientes();
    if (!await confirmar(n ? `Hay ${n} cambio(s) sin subir a la nube. Si cierra la sesión quedarán solo en este dispositivo. ¿Cerrar sesión?` : '¿Cerrar la sesión de la nube en este dispositivo?', 'Cerrar sesión')) return;
    nube.salir(); pintarCabecera(); ajustes();
  });
  const acceso = (crear) => async () => {
    const f = $('#f-nube'), correo = f.correo.value.trim(), clave = f.clave.value;
    if (!correo || clave.length < 6) { $('#err-nube').textContent = 'Escriba el correo y una contraseña de al menos 6 caracteres.'; return; }
    $('#err-nube').textContent = '';
    try {
      const r = crear ? await nube.registrar(correo, clave) : await nube.entrar(correo, clave);
      if (r === 'confirmar') { $('#err-nube').textContent = 'Cuenta creada. Revise su correo para confirmarla y luego use «Entrar».'; return; }
      // Los datos que ya estaban en este dispositivo se suben a la cuenta.
      S.adoptarSinDueno(nube.sesion()?.uid);
      S.restaurar(S.respaldo(), 'reemplazar');
      await nube.refrescarEquipo().catch(() => null);
      toast('Sesión iniciada. Sincronizando…', 'ok');
      await nube.sincronizar(); pintarCabecera(); ajustes();
    } catch (er) { $('#err-nube').textContent = er instanceof TypeError ? 'Sin internet: para iniciar sesión la primera vez se necesita conexión.' : er.message; }
  };
  enlazarEquipo();
  $('#entrar')?.addEventListener('click', acceso(false));
  $('#crear')?.addEventListener('click', acceso(true));
  // IA
  $('#modelo').onchange = (e) => { S.guardarAjustes({ modeloIA: e.target.value }); toast('Modelo guardado', 'ok'); };
  $('#pegar').onclick = async () => {
    try { const t = (await navigator.clipboard.readText()).trim(); if (!t) throw new Error(); $('#clave').value = t; $('#clave').type = 'text'; toast('Clave pegada', 'ok'); }
    catch { $('#clave').value = ''; $('#clave').focus(); toast('Mantenga presionado el campo de la clave y elija «Pegar».'); }
  };
  $('#clave').addEventListener('focus', (e) => { if (e.target.value.startsWith('••')) e.target.value = ''; });
  $('#g-clave').onclick = async () => {
    const v = $('#clave').value.replace(/\s/g, '');
    if (!v || v.startsWith('••')) { toast('Pegue la clave completa'); $('#clave').focus(); return; }
    const btn = $('#g-clave'); btn.disabled = true; $('#est-ia').textContent = '⏳ Conectando con Gemini…';
    try {
      const ia = await import('./ia.js');
      const ms = await ia.modelos(v);
      S.guardarClaveIA(v);
      if (ms.length && !ms.some((m) => m.id === aj.modeloIA)) S.guardarAjustes({ modeloIA: (ms.find((m) => /flash/.test(m.id) && !/lite|preview|exp/.test(m.id)) || ms[0]).id });
      toast('✅ Gemini conectado', 'ok'); ajustes();
    } catch (er) {
      const msg = er?.message || String(er);
      if (/internet/i.test(msg)) { S.guardarClaveIA(v); toast('Clave guardada. Se probará cuando haya internet.'); ajustes(); return; }
      $('#est-ia').textContent = '⚠️ ' + msg; btn.disabled = false;
    }
  };
  $('#b-clave')?.addEventListener('click', async () => { if (!await confirmar('¿Desconectar Gemini de este dispositivo? Se borra la clave guardada.', 'Desconectar')) return; S.guardarClaveIA(''); toast('Gemini desconectado'); ajustes(); });
  if (params().has('gemini')) setTimeout(() => { $('#sec-gemini')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 50);
  $('#probar')?.addEventListener('click', async () => {
    $('#est-ia').textContent = 'Probando…';
    try {
      const ia = await import('./ia.js');
      const ms = await ia.modelos(S.claveIA());
      if (!ms.length) { $('#est-ia').textContent = 'La clave funciona, pero no se encontraron modelos Gemini.'; return; }
      const act = aj.modeloIA;
      $('#modelo').innerHTML = (ms.some((m) => m.id === act) ? [] : [{ id: act, nombre: `${act} (no disponible)` }]).concat(ms).map((m) => `<option value="${esc(m.id)}"${m.id === act ? ' selected' : ''}>${esc(m.nombre)} · ${esc(m.id)}</option>`).join('');
      $('#est-ia').textContent = `✅ La clave funciona. ${ms.length} modelos disponibles: elija uno en la lista.`;
    } catch (er) { $('#est-ia').textContent = '⚠️ ' + (er?.message || er); }
  });
  // Respaldos
  $('#desc').onclick = () => descargar(`asistente-agrobiolquim-${hoy()}.json`, S.respaldo(), 'application/json');
  const rest = (modo) => async (e) => {
    const file = e.target.files[0]; if (!file) return;
    if (modo === 'reemplazar' && !await confirmar('Esto borrará los datos actuales y los cambiará por los del archivo (también en la nube, si tiene sesión). ¿Continuar?')) return;
    try { S.restaurar(await file.text(), modo); toast('Respaldo restaurado', 'ok'); location.hash = '#/'; } catch (er) { toast(er.message, 'error'); }
  };
  $('#rest-c').onchange = rest('combinar');
  $('#rest-r').onchange = rest('reemplazar');
}

/* ============================================================ Equipo de ingenieros */
const ROLES = { admin: 'Administrador', ingeniero: 'Ingeniero del equipo' };
function seccionEquipo() {
  const eq = nube.equipo();
  return `<section class="tarjeta formulario" id="sec-equipo">
    <h2>👥 Equipo de ingenieros</h2>
    ${eq ? `<p>Equipo <b>${esc(eq.nombre)}</b> · su rol: <b>${esc(ROLES[eq.rol] || eq.rol)}</b></p>
      ${eq.rol === 'admin' ? `<p>Código para invitar a sus ingenieros: <b class="codigo" id="eq-cod">${esc(eq.codigo)}</b> <button type="button" class="btn chico" id="copiar-cod">📋 Copiar</button></p>
      <p class="muted">Cada ingeniero instala la app, crea su cuenta e ingresa este código en Ajustes. Usted verá todo lo que registren; ellos ven los agricultores del equipo.</p>` : '<p class="muted">Sus registros los ve también el administrador del equipo.</p>'}
      <div class="pie-form"><a class="btn primario" href="#/equipo">📊 Ver el trabajo del equipo</a><button type="button" class="btn peligro" id="salir-eq">Salir del equipo</button></div>`
    : `<p class="muted">Cree un equipo para que sus ingenieros registren en sus celulares y usted vea el trabajo de todos, o únase con el código que le dio su administrador.</p>
      <div class="rejilla">
        <label>Nombre del equipo<input id="eq-nombre" placeholder="Ej. Zona Norte" maxlength="60"></label>
        <div class="pie-form"><button type="button" class="btn primario" id="crear-eq">Crear equipo (seré el administrador)</button></div>
        <label>Código de invitación<input id="eq-codigo" placeholder="ABC123" maxlength="6" autocapitalize="characters" autocomplete="off"></label>
        <div class="pie-form"><button type="button" class="btn" id="unir-eq">Unirme al equipo</button></div>
      </div>`}
    <p id="err-eq" class="error" role="alert"></p>
  </section>`;
}
function enlazarEquipo() {
  if (!$('#sec-equipo')) return;
  const err = (e) => { $('#err-eq').textContent = e instanceof TypeError ? 'Se necesita internet para esto.' : (e?.message || String(e)); };
  const antes = JSON.stringify(nube.equipo());
  nube.refrescarEquipo().then((e) => { if (JSON.stringify(e) !== antes && location.hash === '#/ajustes') ajustes(); }).catch(() => {});
  $('#copiar-cod')?.addEventListener('click', () => navigator.clipboard?.writeText(nube.equipo()?.codigo || '').then(() => toast('Código copiado', 'ok')));
  $('#crear-eq')?.addEventListener('click', async () => {
    const n = $('#eq-nombre').value.trim();
    if (n.length < 3) { $('#err-eq').textContent = 'Escriba el nombre del equipo.'; return; }
    try { await nube.crearEquipo(n, S.ingenieroTexto()); toast('Equipo creado. Comparta el código con sus ingenieros.', 'ok'); ajustes(); } catch (e) { err(e); }
  });
  $('#unir-eq')?.addEventListener('click', async () => {
    const c = $('#eq-codigo').value.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(c)) { $('#err-eq').textContent = 'El código tiene 6 letras o números.'; return; }
    try { const e = await nube.unirseEquipo(c, S.ingenieroTexto()); toast(`Ahora es parte de ${e.nombre}`, 'ok'); ajustes(); } catch (e) { err(e); }
  });
  $('#salir-eq')?.addEventListener('click', async () => {
    const eq = nube.equipo();
    if (!await confirmar(eq.rol === 'admin' ? 'Si sale, el equipo se elimina (primero quite a los demás miembros). Sus propios datos se conservan. ¿Salir?' : 'Dejará de ver los agricultores del equipo en este dispositivo; los suyos se conservan. ¿Salir del equipo?', 'Salir del equipo')) return;
    try { await nube.salirEquipo(); toast('Salió del equipo'); ajustes(); } catch (e) { err(e); }
  });
}

const CLAVE_MIEMBROS = 'asistente-agrobiolquim-miembros';
function panelEquipo() {
  const eq = nube.equipo(), ses = nube.sesion();
  if (!nube.activa || !ses || !eq) {
    const i = S.ingeniero();
    main.innerHTML = `<h1>Equipo de ingenieros</h1>
      <section class="tarjeta formulario"><h2>👷 Ingeniero de este dispositivo</h2>
        <p><b>${esc(i?.titulo || '')} ${esc(i?.nombre || '')}</b>${i?.celular ? ` · ${esc(i.celular)}` : ''}</p>
        <div class="pie-form"><a class="btn primario" href="#/ingeniero">✏️ Registrar o cambiar el ingeniero</a></div></section>
      <p class="vacio">El equipo sirve para que varios ingenieros, cada uno en su celular, trabajen juntos y el administrador vea el trabajo de todos. Para eso se necesita la nube: inicie sesión y cree o únase a un equipo en <a href="#/ajustes">Ajustes</a>.</p>`;
    return;
  }
  const per = params().get('p') || 'semana', sel = params().get('u') || '';
  let miembros = []; try { miembros = JSON.parse(localStorage.getItem(CLAVE_MIEMBROS) || '[]'); } catch { /* nada */ }
  const s = C.semanaISO(hoy()), mes = hoy().slice(0, 7);
  const enPeriodo = (f) => per === 'todo' || (per === 'mes' ? (f || '').startsWith(mes) : f >= s.lunes && f <= s.domingo);
  const d = S.cargar();
  const quien = (r) => r.porId || `sin:${r.por || 'Sin cuenta'}`;
  const filas = new Map();
  const fila = (k) => { if (!filas.has(k)) filas.set(k, { k, agricultores: 0, aplicaciones: 0, seguimientos: 0, ha: 0, costo: 0, ultima: '' }); return filas.get(k); };
  miembros.forEach((m) => fila(m.user_id));
  d.agricultores.filter((x) => enPeriodo((x.creado || '').slice(0, 10))).forEach((x) => { const r = fila(quien(x)); r.agricultores++; r.ultima = [r.ultima, (x.creado || '').slice(0, 10)].sort().pop(); });
  d.aplicaciones.filter((x) => enPeriodo(x.fecha)).forEach((x) => { const r = fila(quien(x)); r.aplicaciones++; r.ha += Number(x.area) || 0; r.costo += Number(x.costo) || 0; r.ultima = [r.ultima, x.fecha].sort().pop(); });
  d.seguimientos.filter((x) => enPeriodo(x.fecha)).forEach((x) => { const r = fila(quien(x)); r.seguimientos++; r.ultima = [r.ultima, x.fecha].sort().pop(); });
  const nombreDe = (k) => {
    const m = miembros.find((x) => x.user_id === k);
    if (m) return m.nombre || m.correo || 'Ingeniero';
    if (k.startsWith('sin:')) return k.slice(4);
    const r = [...d.aplicaciones, ...d.seguimientos, ...d.agricultores].find((x) => x.porId === k);
    return r?.por || 'Ingeniero (ya no está en el equipo)';
  };
  const lista = [...filas.values()].sort((a, b) => (b.aplicaciones + b.seguimientos) - (a.aplicaciones + a.seguimientos));
  const tot = lista.reduce((t, r) => ({ ap: t.ap + r.aplicaciones, sg: t.sg + r.seguimientos, ag: t.ag + r.agricultores, ha: t.ha + r.ha }), { ap: 0, sg: 0, ag: 0, ha: 0 });
  const esAdmin = eq.rol === 'admin';
  const detalle = sel ? (() => {
    const ap = d.aplicaciones.filter((x) => quien(x) === sel && enPeriodo(x.fecha)).map((x) => ({ f: x.fecha, h: `#/aplicacion/${x.id}`, i: '💧', t: resumenProductos(x), ag: x.agricultorId }));
    const sg = d.seguimientos.filter((x) => quien(x) === sel && enPeriodo(x.fecha)).map((x) => ({ f: x.fecha, h: `#/seguimiento/${x.id}`, i: '📝', t: `Seguimiento · estado ${x.estado}${x.problemas ? ' · ' + x.problemas : ''}`, ag: x.agricultorId }));
    const ev = [...ap, ...sg].sort((a, b) => b.f.localeCompare(a.f));
    return `<section class="tarjeta"><h2>Trabajo de ${esc(nombreDe(sel))}</h2>${ev.length ? ev.map((e) => { const ag = S.agricultor(e.ag); return `<a class="evento" href="${e.h}"><span class="ico">${e.i}</span><span><b>${esc(C.fechaCorta(e.f))} · ${esc(ag?.nombre || '')}</b><small class="muted">${esc(e.t)}</small></span></a>`; }).join('') : '<p class="vacio">Sin registros en este periodo.</p>'}</section>`;
  })() : '';
  main.innerHTML = `
    <h1>Trabajo del equipo</h1>
    <p class="muted">Equipo <b>${esc(eq.nombre)}</b>${esAdmin ? ` · código <b class="codigo">${esc(eq.codigo)}</b>` : ''}. Datos de este dispositivo, sincronizados con la nube.</p>
    <div class="nav-semana">${[['semana', 'Esta semana'], ['mes', 'Este mes'], ['todo', 'Todo']].map(([k, t]) => `<a class="btn chico ${k === per ? 'primario' : ''}" href="#/equipo?p=${k}">${t}</a>`).join('')}</div>
    <div class="cifras"><div><b>${tot.ap}</b><span>Aplicaciones</span></div><div><b>${tot.sg}</b><span>Seguimientos</span></div><div><b>${tot.ag}</b><span>Agricultores nuevos</span></div><div><b>${A.fmt(tot.ha, 1)}</b><span>Hectáreas aplicadas</span></div></div>
    <div class="tabla-env"><table class="tabla-equipo"><thead><tr><th>Ingeniero</th><th>Aplicaciones</th><th>Seguimientos</th><th>Agric. nuevos</th><th>Hectáreas</th><th>Costo productos</th><th>Última actividad</th>${esAdmin ? '<th></th>' : ''}</tr></thead><tbody>
      ${lista.map((r) => { const m = miembros.find((x) => x.user_id === r.k); return `<tr class="${r.k === sel ? 'sel' : ''}"><td><a href="#/equipo?p=${per}&u=${encodeURIComponent(r.k)}"><b>${esc(nombreDe(r.k))}</b></a>${m ? `<small>${esc(ROLES[m.rol] || m.rol)}${m.correo ? ' · ' + esc(m.correo) : ''}</small>` : ''}</td><td>${r.aplicaciones}</td><td>${r.seguimientos}</td><td>${r.agricultores}</td><td>${A.fmt(r.ha, 1)}</td><td>${r.costo ? '$' + A.fmt(r.costo) : '—'}</td><td>${r.ultima ? esc(C.fechaCorta(r.ultima)) : '—'}</td>${esAdmin ? `<td>${m && m.user_id !== ses.uid ? `<button type="button" class="btn chico peligro quitar-m" data-u="${esc(m.user_id)}" data-n="${esc(m.nombre || m.correo)}">Quitar</button>` : ''}</td>` : ''}</tr>`; }).join('')}
    </tbody></table></div>
    <p id="est-eq" class="muted"></p>
    ${detalle}`;
  $('.tabla-equipo').addEventListener('click', async (e) => {
    const b = e.target.closest('.quitar-m'); if (!b) return;
    if (!await confirmar(`¿Quitar a ${b.dataset.n} del equipo? Lo que ya registró se conserva en el equipo.`, 'Quitar')) return;
    try { await nube.quitarMiembro(b.dataset.u); toast('Miembro quitado', 'ok'); localStorage.setItem(CLAVE_MIEMBROS, JSON.stringify(miembros.filter((m) => m.user_id !== b.dataset.u))); panelEquipo(); } catch (er) { toast(er?.message || String(er), 'error'); }
  });
  nube.miembros().then((ms) => {
    const nuevo = JSON.stringify(ms);
    if (nuevo !== JSON.stringify(miembros)) { localStorage.setItem(CLAVE_MIEMBROS, nuevo); if (location.hash.startsWith('#/equipo')) panelEquipo(); }
  }).catch(() => { const e = $('#est-eq'); if (e) e.textContent = 'Sin internet: se muestran los últimos datos guardados del equipo.'; });
}

/* ============================================================ Voz */
const LANG = () => V.idioma(S.cargar().ajustes.pais);
const CAMPOS_VOZ = 'textarea, input[type=search], input[name=nombre], input[name=ubicacion], input[name=problemas], input[name=lnombre], input[name=variedad], input[data-voz]';
/* Agrega el botón 🎤 a los campos de texto de la pantalla. */
function microfonos(raiz = main) {
  if (!V.dictadoNativo() && !V.grabacionPosible()) return;
  raiz.querySelectorAll(CAMPOS_VOZ).forEach((c) => {
    if (c.dataset.mic || c.type === 'password' || c.hidden || c.dataset.noVoz !== undefined || c.closest('.con-mic')) return;
    c.dataset.mic = '1';
    const foco = document.activeElement === c;
    const w = document.createElement('span');
    w.className = `con-mic${c.tagName === 'TEXTAREA' ? ' area' : ''}`;
    c.replaceWith(w); w.append(c);
    w.insertAdjacentHTML('beforeend', '<button type="button" class="mic" aria-label="Dictar por voz" title="Dictar por voz">🎤</button>');
    if (foco) c.focus({ preventScroll: true });
  });
}
new MutationObserver(() => microfonos()).observe(main, { childList: true, subtree: true });

let dictado = null; // { boton, parar }
function detenerDictado() { const d = dictado; dictado = null; d?.parar(); }
const titulo = (t) => t.replace(/(^|\s)(\p{L})/gu, (m, e, l) => e + l.toUpperCase());
const avisar = (campo) => { campo.dispatchEvent(new Event('input', { bubbles: true })); campo.dispatchEvent(new Event('change', { bubbles: true })); };
/* Dictado en un campo. opciones.reemplazar: borra lo que había; opciones.alFinal(texto): al terminar. */
async function dictarEn(campo, boton, opciones = {}) {
  if (dictado) { const mismo = dictado.boton === boton; detenerDictado(); if (mismo) return; }
  const area = campo.tagName === 'TEXTAREA';
  const reemplazar = opciones.reemplazar ?? !area;
  const base = reemplazar ? '' : campo.value;
  const marcar = (estado) => { boton.classList.toggle('activo', estado === 'oyendo'); boton.classList.toggle('pensando', estado === 'pensando'); opciones.alEstado?.(estado); };
  const poner = (t) => { campo.value = V.unir(base, campo.name === 'nombre' ? titulo(t) : t); avisar(campo); };
  if (V.dictadoNativo()) {
    let ultimo = '';
    marcar('oyendo');
    const ctl = V.escuchar({
      lang: LANG(), continuo: opciones.continuo ?? area,
      alTexto: (fin, parc) => { ultimo = [fin, parc].filter(Boolean).join(' '); poner(ultimo); },
      alError: (e) => toast(V.mensajeError(e), 'error'),
      alTerminar: (fin) => { if (dictado?.ctl === ctl) dictado = null; marcar(''); if (fin || ultimo) poner(fin || ultimo); opciones.alFinal?.(campo.value); },
    });
    dictado = { boton, ctl, parar: () => ctl.parar() };
    return;
  }
  // Sin dictado en el navegador: se graba y Gemini transcribe.
  const key = S.claveIA();
  if (!key) { toast('Este navegador no dicta. Conecte Gemini en Ajustes para transcribir su voz.', 'error'); return; }
  let rec;
  try { rec = await V.grabar(); } catch { toast(V.mensajeError('not-allowed'), 'error'); return; }
  marcar('oyendo'); toast('Grabando… toque otra vez para terminar');
  dictado = { boton, parar: async () => {
    marcar('pensando');
    try {
      const audio = await rec.parar();
      const ia = await import('./ia.js');
      const t = await ia.transcribir({ apiKey: key, modelo: S.cargar().ajustes.modeloIA, audio });
      if (t) poner(t); else toast('No se entendió el audio. Intente de nuevo.');
      opciones.alFinal?.(campo.value);
    } catch (er) { toast(er?.message || 'No se pudo transcribir', 'error'); } finally { marcar(''); }
  } };
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('.con-mic > .mic');
  if (b) { e.preventDefault(); dictarEn(b.parentElement.querySelector('input, textarea'), b); }
});

/* Borrador que deja la voz para el formulario siguiente (se usa una sola vez). */
const CLAVE_BORRADOR = 'agb-voz';
function borradorVoz(accion) {
  if (params().get('voz') !== '1') return null;
  try {
    const b = JSON.parse(sessionStorage.getItem(CLAVE_BORRADOR) || 'null');
    sessionStorage.removeItem(CLAVE_BORRADOR);
    return b?.accion === accion ? b : null;
  } catch { return null; }
}
const AVISO_VOZ = '<div class="alerta voz-aviso">🎙️ Datos llenados por voz con Gemini. <b>Revíselos</b> antes de guardar.</div>';
const fechaValida = (f) => (/^\d{4}-\d{2}-\d{2}$/.test(f || '') ? f : '');
const sinTildes = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
function agricultorDeVoz(ag = {}) {
  const lista = S.cargar().agricultores;
  const ced = String(ag.cedula || '').replace(/\D/g, '');
  if (ced) { const x = lista.find((a) => String(a.cedula).replace(/\D/g, '') === ced); if (x) return x; }
  if (!ag.nombre) return null;
  const n = sinTildes(ag.nombre);
  return lista.find((a) => sinTildes(a.nombre) === n) || C.buscar(lista, ag.nombre)[0] || parecido(lista, n);
}
/* Nombre parecido (errores de dictado: «Peres» por «Pérez», «Quispe» por «Quishpe»). */
function distancia(a, b) {
  const d = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0]; d[0] = i;
    for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; }
  }
  return d[b.length];
}
function parecido(lista, n) {
  const pal = n.split(/\s+/).filter((w) => w.length > 2);
  if (!pal.length) return null;
  let mejor = null, mejorPuntos = Infinity;
  for (const a of lista) {
    const suyas = sinTildes(a.nombre).split(/\s+/);
    let total = 0;
    for (const w of pal) {
      const dmin = Math.min(...suyas.map((x) => distancia(w, x)));
      if (dmin > (w.length <= 5 ? 1 : 2)) { total = Infinity; break; }
      total += dmin;
    }
    if (total < mejorPuntos) { mejor = a; mejorPuntos = total; }
  }
  return mejor;
}
function loteDeVoz(ag, lote = {}) {
  const ls = ag?.lotes || [];
  if (!ls.length) return null;
  if (lote.nombre) { const x = ls.find((l) => sinTildes(l.nombre) && sinTildes(l.nombre) === sinTildes(lote.nombre)); if (x) return x; }
  if (lote.cultivo) { const x = ls.find((l) => l.cultivo === lote.cultivo); if (x) return x; }
  return ls[0];
}
function productoDeVoz(p) {
  const n = sinTildes(p.nombre);
  const mp = S.misProductos();
  const propio = mp.find((m) => sinTildes(m.nombre) === n) || mp.find((m) => n && (sinTildes(m.nombre).includes(n) || n.includes(sinTildes(m.nombre))));
  const mol = !propio && MOLS.flatMap(([, l]) => l).find(([nm]) => sinTildes(nm).split(/[\s/]+/).some((w) => w.length > 4 && n.includes(w)));
  const ref = propio ? `p:${propio.id}` : mol ? `m:${mol[0]}` : 'x';
  const dosisN = p.dosis > 0 ? { valor: p.dosis, unidad: A.UNIDADES[p.unidad] ? p.unidad : 'cc', base: A.BASES[p.base] ? p.base : '200L' } : (propio ? datosPropio(ref)?.dosisN || null : null);
  return { ref, nombre: p.nombre, grupos: [], dosisN, carencia: p.carencia ?? (propio?.carencia ?? null), reingreso: propio?.reingreso ?? null };
}
const NOMBRES_PANTALLA = { inicio: ['#/', 'Inicio y agenda'], agricultores: ['#/agricultores', 'Agricultores'], semana: ['#/semana', 'Historial de la semana'], mapa: ['#/mapa', 'Mapa y ruta de visitas'], productos: ['#/productos', 'Mis productos'], rotacion: ['#/rotacion', 'Rotación con IA'], equipo: ['#/equipo', 'Equipo de ingenieros'], ajustes: ['#/ajustes', 'Ajustes'], ingeniero: ['#/ingeniero', 'Registro del ingeniero'] };
const EJEMPLOS_VOZ = [
  'Nuevo agricultor Juan Quishpe, cédula 1712345678, celular 0991234567, en Cayambe, tiene 2 hectáreas de papa',
  'Registrar aplicación a José Pérez en el tomate con Mancozeb 2 kilos por caneca y Cimoxanil 100 gramos por caneca, cada 8 días',
  'Seguimiento de María Toapanta: estado regular, en floración, trips con 20 por ciento de incidencia, recomendé monitorear con trampas azules',
  '¿Qué puedo aplicar para el tizón tardío en papa sin repetir estrobilurinas?',
  'Abrir el mapa de visitas',
];

function pantallaVoz() {
  const key = S.claveIA();
  const puede = V.dictadoNativo() || (V.grabacionPosible() && key);
  main.innerHTML = `
    <h1>🎙️ Hablar con AgroControl</h1>
    <p class="muted">Toque el micrófono y diga lo que necesita. La app escribe lo que usted dice y Gemini lo entiende: llena el formulario para que usted lo revise y lo guarde, o responde su consulta técnica.</p>
    ${key ? '' : '<div class="alerta media">🤖 Para que Gemini entienda sus pedidos, conéctelo una sola vez: <a href="#/ajustes?gemini">Conectar Gemini paso a paso</a>. Sin Gemini puede dictar y buscar agricultores.</div>'}
    <section class="tarjeta voz">
      <button type="button" class="mic-grande" id="hablar" ${puede ? '' : 'disabled'} aria-label="Tocar para hablar"><span aria-hidden="true">🎤</span></button>
      <p id="voz-estado" class="centro muted">${puede ? 'Toque el micrófono y hable' : 'Este navegador no permite dictar. Escriba su pedido abajo o use Chrome.'}</p>
      <label class="ancho">Lo que usted dijo (puede corregirlo o escribirlo)<textarea id="voz-texto" rows="4" data-no-voz placeholder="Ej. Registrar aplicación a José Pérez en el tomate con Mancozeb, 2 kilos por caneca, cada 8 días"></textarea></label>
      <div class="pie-form"><button class="btn primario" id="entender" type="button">✨ Entender con Gemini</button><button class="btn" id="voz-borrar" type="button">Borrar</button></div>
    </section>
    <div id="voz-res" aria-live="polite"></div>
    <details class="mas ejemplos"><summary>💡 Ejemplos de lo que puede decir</summary><ul>${EJEMPLOS_VOZ.map((t) => `<li><button type="button" class="enlace ejemplo">${esc(t)}</button></li>`).join('')}</ul></details>`;
  const txt = $('#voz-texto'), est = $('#voz-estado'), res = $('#voz-res');
  const estados = { oyendo: '🔴 Escuchando… hable ahora. Toque otra vez para terminar.', pensando: '⏳ Transcribiendo…', '': puede ? 'Toque el micrófono y hable' : est.textContent };
  $('#hablar').onclick = () => {
    res.innerHTML = '';
    dictarEn(txt, $('#hablar'), { reemplazar: true, continuo: false, alEstado: (e) => { est.textContent = estados[e] ?? ''; }, alFinal: (t) => { if (t.trim()) entender(); } });
  };
  $('#voz-borrar').onclick = () => { detenerDictado(); txt.value = ''; res.innerHTML = ''; txt.focus(); };
  $('#entender').onclick = () => { detenerDictado(); entender(); };
  main.querySelector('.ejemplos').addEventListener('click', (e) => { const b = e.target.closest('.ejemplo'); if (b) { txt.value = b.textContent; entender(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
  res.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ir]');
    if (b) { sessionStorage.setItem(CLAVE_BORRADOR, b.dataset.borrador || ''); location.hash = b.dataset.ir; }
    if (e.target.closest('#leer')) V.leer($('#respuesta-ia')?.textContent, LANG()) || toast('Este celular no puede leer en voz alta');
  });

  async function entender() {
    const texto = txt.value.trim();
    if (!texto) { toast('Diga o escriba su pedido'); return; }
    if (!S.claveIA()) { pintarLocal(texto); return; }
    const btn = $('#entender'); btn.disabled = true; btn.textContent = 'Pensando…';
    res.innerHTML = '<p class="cargando">⏳ Gemini está entendiendo su pedido…</p>';
    const d = S.cargar();
    const ctx = {
      hoy: hoy(), dia: new Date(hoy() + 'T12:00').toLocaleDateString('es', { weekday: 'long' }), pais: d.ajustes.pais, ingeniero: S.ingenieroTexto(),
      agricultores_registrados: d.agricultores.slice(0, 400).map((a) => ({ nombre: a.nombre, cultivos: (a.lotes || []).map((l) => l.nombre ? `${l.cultivo} (${l.nombre})` : l.cultivo) })),
      mis_productos: S.misProductos().map((m) => m.nombre),
    };
    const opciones = { cultivos: Object.keys(CULTIVOS), tipos: Object.keys(TIPOS), problemas: Object.keys(PROBLEMAS), frecuencias: Object.keys(FRECUENCIAS), unidades: Object.keys(A.UNIDADES), bases: Object.keys(A.BASES), etapas: ETAPAS };
    try {
      const ia = await import('./ia.js');
      pintarPedido(await ia.interpretar({ apiKey: S.claveIA(), modelo: d.ajustes.modeloIA, texto, ctx, opciones }));
    } catch (er) {
      res.innerHTML = `<div class="alerta alta">${esc(er?.message || 'No se pudo consultar a Gemini (¿sin internet?).')}</div>`;
    } finally { btn.disabled = false; btn.textContent = '✨ Entender con Gemini'; }
  }
  function pintarLocal(texto) {
    const r = C.buscar(S.cargar().agricultores, texto).slice(0, 6);
    res.innerHTML = `<div class="alerta media">Sin Gemini la app no puede entender pedidos. <a href="#/ajustes?gemini">Conecte Gemini</a> para llenar formularios por voz.</div>
      ${r.length ? `<h2>Agricultores que coinciden</h2><div class="resultados">${r.map(filaAgricultor).join('')}</div>` : ''}`;
  }
  function boton(texto, ir, borrador, cls = 'btn primario') {
    return `<button type="button" class="${cls}" data-ir="${esc(ir)}" data-borrador="${esc(borrador ? JSON.stringify(borrador) : '')}">${texto}</button>`;
  }
  function pintarPedido(r) {
    const faltan = (r.faltan || []).filter(Boolean);
    const cab = `<p class="entendido">✅ <b>Entendí:</b> ${esc(r.entendido || '—')}</p>`;
    const pieFaltan = faltan.length ? `<p class="muted">Falta: ${esc(faltan.join(', '))}. Puede completarlo en el formulario.</p>` : '';
    const fila = (k, v) => (v || v === 0 ? `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>` : '');
    const ag = r.agricultor || {}, lo = r.lote || {}, ap = r.aplicacion || {}, sg = r.seguimiento || {};
    const existente = agricultorDeVoz(ag);
    let html = '';
    if (r.accion === 'nuevo_agricultor') {
      html = `${cab}<div class="tarjeta datos">${fila('Nombre', ag.nombre)}${fila('Cédula', ag.cedula)}${fila('Celular', ag.celular)}${fila('Ubicación', ag.ubicacion)}${fila('Cultivo', lo.cultivo)}${fila('Extensión', lo.extension ? `${lo.extension} ${lo.unidad || 'ha'}` : '')}</div>${pieFaltan}
        ${existente && ag.cedula && String(existente.cedula).replace(/\D/g, '') === String(ag.cedula).replace(/\D/g, '') ? `<div class="alerta media">Ya existe un agricultor con esa cédula: <a href="#/agricultor/${existente.id}">${esc(existente.nombre)}</a>.</div>` : ''}
        <div class="pie-form">${boton('📝 Abrir el formulario lleno', '#/agricultor/nuevo?voz=1', { accion: 'nuevo_agricultor', r })}</div>`;
    } else if (r.accion === 'registrar_aplicacion' || r.accion === 'seguimiento') {
      const apl = r.accion === 'registrar_aplicacion';
      const l = existente ? loteDeVoz(existente, lo) : null;
      const prods = (ap.productos || []).map((p) => `${p.nombre}${p.dosis ? ` ${p.dosis} ${p.unidad || ''} ${A.BASES[p.base] || ''}` : ''}`).join(' + ');
      const detalle = apl
        ? `${fila('Fecha', ap.fecha && C.fechaLarga(ap.fecha))}${fila('Tipo', TIPOS[ap.tipo]?.split(' (')[0])}${fila('Problema', PROBLEMAS[ap.problema])}${fila('Productos', prods)}${fila('Frecuencia', ap.frecuencia === 'personalizada' && ap.dias ? `cada ${ap.dias} días` : FRECUENCIAS[ap.frecuencia]?.t)}${fila('Área', ap.area ? `${ap.area} ha` : '')}`
        : `${fila('Fecha', sg.fecha && C.fechaLarga(sg.fecha))}${fila('Estado', sg.estado)}${fila('Etapa', sg.etapa)}${fila('Observado', sg.problemas)}${fila('Incidencia', sg.incidencia != null ? `${sg.incidencia} %` : '')}${fila('Observaciones', sg.observaciones)}${fila('Recomendaciones', sg.recomendaciones)}`;
      html = `${cab}<div class="tarjeta datos">${fila('Agricultor', existente ? existente.nombre : ag.nombre)}${fila('Cultivo', l ? nombreLote(l) : lo.cultivo)}${detalle}</div>${pieFaltan}`;
      if (existente) html += `<div class="pie-form">${boton('📝 Abrir el formulario lleno', apl ? '#/aplicacion/nueva?voz=1' : '#/seguimiento/nuevo?voz=1', { accion: r.accion, r, agId: existente.id, loteId: l?.id || '' })}</div>`;
      else html += `<div class="alerta media">No encontré a «${esc(ag.nombre || 'ese agricultor')}» entre sus agricultores.</div><div class="pie-form">${boton('＋ Registrarlo primero', '#/agricultor/nuevo?voz=1', { accion: 'nuevo_agricultor', r })}${boton('Abrir el formulario sin agricultor', apl ? '#/aplicacion/nueva?voz=1' : '#/seguimiento/nuevo?voz=1', { accion: r.accion, r, agId: '', loteId: '' }, 'btn')}</div>`;
    } else if (r.accion === 'buscar_agricultor') {
      const q = r.busqueda || ag.nombre || ag.cedula || '';
      const lista = C.buscar(S.cargar().agricultores, q).slice(0, 8);
      html = `${cab}${lista.length ? `<div class="resultados">${lista.map(filaAgricultor).join('')}</div>` : `<p class="vacio">Ningún agricultor coincide con «${esc(q)}».</p>`}`;
    } else if (r.accion === 'abrir_pantalla' && NOMBRES_PANTALLA[r.pantalla]) {
      const [ir, nom] = NOMBRES_PANTALLA[r.pantalla];
      html = `${cab}<div class="pie-form">${boton(`Ir a ${esc(nom)}`, ir, null)}</div>`;
    } else if (r.accion === 'pregunta' && r.respuesta) {
      html = `<div class="tarjeta respuesta-ia"><h2>🤖 Respuesta de Gemini</h2><div id="respuesta-ia">${esc(r.respuesta).split(/\n+/).map((p) => `<p>${p}</p>`).join('')}</div>
        <p class="nota">Respuesta generada por IA: confírmela con la etiqueta del producto y su criterio técnico.</p>
        ${V.lecturaPosible() ? '<div class="pie-form"><button type="button" class="btn" id="leer">🔊 Escuchar respuesta</button></div>' : ''}</div>`;
    } else {
      html = `<div class="alerta media">No entendí bien el pedido. Dígalo de nuevo, por ejemplo: «Registrar aplicación a José Pérez con Mancozeb 2 kilos por caneca».</div>`;
    }
    res.innerHTML = html;
  }
}

/* ============================================================ Instalar como app */
let pedidoInstalar = null;
const instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const esIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
/* Instalador para Android (APK): abre esta misma app en Chrome, a pantalla completa. */
const APK = 'descargas/AgroControl.apk';
const esAndroid = () => /android/i.test(navigator.userAgent);
if (new URLSearchParams(location.search).get('origen') === 'android' || document.referrer.startsWith('android-app://')) sessionStorage.setItem('agb-apk', '1');
const enApk = () => sessionStorage.getItem('agb-apk') === '1';
const linkApk = (cls = 'btn') => `<a class="${cls}" href="${APK}" download="AgroControl.apk">⬇️ Descargar instalador (APK)</a>`;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pedidoInstalar = e; pintarInstalar(); });
addEventListener('appinstalled', () => { pedidoInstalar = null; toast('App instalada. Ábrala desde la pantalla de inicio.', 'ok'); pintarInstalar(); });
function bloqueInstalar() {
  if (instalada() || enApk()) return '';
  if (pedidoInstalar) return `<div class="instalar"><span>📲 Instale el Asistente en este dispositivo: se abre como una app, con su ícono, y funciona sin internet.</span><button type="button" class="btn primario" data-instalar>Instalar app</button>${esAndroid() && !location.hash.startsWith('#/ajustes') ? linkApk() : ''}<button type="button" class="btn-icono" data-no-instalar aria-label="Ahora no">✕</button></div>`;
  if (esAndroid() && !location.hash.startsWith('#/ajustes')) return `<div class="instalar"><span>📲 Instale el Asistente en este celular: descargue el instalador y ábralo.</span>${linkApk('btn primario')}<button type="button" class="btn-icono" data-no-instalar aria-label="Ahora no">✕</button></div>`;
  if (esIOS()) return '<div class="instalar"><span>📲 Para instalarla en el iPhone: toque <b>Compartir</b> (el cuadrito con flecha) y luego <b>Agregar a inicio</b>.</span><button type="button" class="btn-icono" data-no-instalar aria-label="Ahora no">✕</button></div>';
  return '';
}
function pintarInstalar() {
  const c = $('#instalar'); if (!c) return;
  c.innerHTML = sessionStorage.getItem('agb-no-instalar') && !location.hash.startsWith('#/ajustes') ? '' : bloqueInstalar();
}
document.addEventListener('click', async (e) => {
  if (e.target.closest('[data-instalar]')) {
    if (!pedidoInstalar) { toast('En Chrome: toque ⋮ y luego «Instalar app» o «Agregar a pantalla principal».'); return; }
    pedidoInstalar.prompt();
    const r = await pedidoInstalar.userChoice.catch(() => null);
    if (r?.outcome === 'accepted') pedidoInstalar = null;
    pintarInstalar();
  }
  if (e.target.closest('[data-no-instalar]')) { sessionStorage.setItem('agb-no-instalar', '1'); pintarInstalar(); }
});

/* ============================================================ Arranque */
$('#menu-btn').onclick = () => { const ab = document.body.classList.toggle('nav-abierta'); $('#menu-btn').setAttribute('aria-expanded', ab); };
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
addEventListener('online', pintarCabecera);
addEventListener('offline', pintarCabecera);
S.alCambiar(pintarCabecera);
nube.alCambiar(pintarCabecera);
/* Si llegan datos de otro dispositivo, se vuelve a pintar la pantalla, salvo que se esté llenando un formulario. */
nube.iniciar(() => { if (!/nuev|editar|aplicacion\/|seguimiento\/|productos\/|ingeniero|ajustes/.test(location.hash)) ruta(); });
pintarCabecera();
bienvenida();
ruta();
