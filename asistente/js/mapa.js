/* Mapa de fincas (Leaflet + OpenStreetMap) y ruta de visitas de la semana. */
import * as S from './store.js';
import * as C from './calc.js';
import * as A from './agro.js';
import { $, esc, toast, cargarRecurso } from './ui.js';

const COLOR = { vencida: '#c0392b', hoy: '#b08424', semana: '#1f7a4a', programada: '#5b8def', ninguna: '#8a948f' };
const TEXTO = { vencida: 'Aplicación vencida', hoy: 'Aplicación hoy', semana: 'Aplicación esta semana', programada: 'Programada más adelante', ninguna: 'Sin aplicaciones programadas' };
const ORDEN = ['vencida', 'hoy', 'semana', 'programada', 'ninguna'];

/* Estado más urgente de cada agricultor según la agenda. */
export function estadosPorAgricultor(aplicaciones, hoy) {
  const r = new Map();
  for (const it of C.agenda(aplicaciones, hoy)) {
    const id = it.apl.agricultorId, act = r.get(id);
    if (!act || ORDEN.indexOf(it.estado) < ORDEN.indexOf(act.estado) || (it.estado === act.estado && it.proxima < act.proxima)) r.set(id, { estado: it.estado, proxima: it.proxima });
  }
  return r;
}

export async function pantallaMapa(main, { hoy, nombreLote }) {
  const d = S.cargar();
  const est = estadosPorAgricultor(d.aplicaciones, hoy);
  const conGps = d.agricultores.filter((a) => a.gps && Number.isFinite(a.gps.lat));
  const sinGps = d.agricultores.length - conGps.length;
  let ventana = Number(sessionStorage.getItem('agb-ventana-ruta')) || 7;
  const pendientes = () => conGps.filter((a) => { const e = est.get(a.id); return e && e.proxima <= C.sumarDias(hoy, ventana); });
  main.innerHTML = `
    <h1>Mapa de fincas</h1>
    <p class="muted">${conGps.length} finca(s) con GPS${sinGps ? ` · ${sinGps} sin ubicación (tómela desde la ficha, estando en la finca)` : ''}. El color indica la aplicación más urgente.</p>
    <div class="leyenda">${ORDEN.map((k) => `<span><i style="background:${COLOR[k]}"></i>${TEXTO[k]}</span>`).join('')}</div>
    <div id="mapa" class="mapa" role="region" aria-label="Mapa de fincas"></div>
    <p id="mapa-aviso" class="muted"></p>
    <section class="tarjeta">
      <h2>🚗 Ruta de visitas</h2>
      <p class="muted">Fincas con aplicaciones vencidas o próximas, ordenadas por cercanía.</p>
      <div class="pie-form">
        <label>Incluir las de los próximos<select id="ventana">${[7, 14, 30].map((n) => `<option value="${n}"${n === ventana ? ' selected' : ''}>${n} días</option>`).join('')}</select></label>
        <button class="btn" id="desde-aqui" type="button">📍 Salir desde mi ubicación</button>
      </div>
      <div id="ruta"></div>
    </section>`;
  let salida = null, mapa = null, capaRuta = null, L = null;

  const pintarRuta = () => {
    const { orden, total } = A.ordenarRuta(pendientes().map((a) => ({ id: a.id, nombre: a.nombre, gps: a.gps, estado: est.get(a.id) })), salida);
    $('#ruta').innerHTML = !orden.length ? `<p class="vacio">No hay fincas con GPS que visitar en los próximos ${ventana} días.</p>` : `
      <ol class="ruta">${orden.map((p) => { const ag = S.agricultor(p.id); return `<li><a href="#/agricultor/${p.id}"><b>${esc(p.nombre)}</b></a> <span class="etq" style="background:${COLOR[p.estado.estado]};color:#fff">${esc(C.fechaCorta(p.estado.proxima))}</span><small>${esc((ag.lotes || []).map(nombreLote).join(' · '))}${p.km ? ` · ${A.fmt(p.km, 1)} km desde la anterior` : ''}</small></li>`; }).join('')}</ol>
      <p>Recorrido aproximado en línea recta: <b>${A.fmt(total, 1)} km</b>.</p>
      <div class="pie-form"><a class="btn primario" target="_blank" rel="noopener" href="${A.linkRuta(orden, salida)}">Abrir la ruta en Google Maps</a></div>
      ${orden.length > 10 ? '<p class="muted">Google Maps admite hasta 10 paradas: se abren las primeras 10.</p>' : ''}`;
    if (mapa && L) {
      capaRuta?.remove();
      const pts = [...(salida ? [salida] : []), ...orden.map((p) => p.gps)].map((g) => [g.lat, g.lng]);
      capaRuta = pts.length > 1 ? L.polyline(pts, { color: '#b08424', weight: 3, dashArray: '6 6' }).addTo(mapa) : null;
    }
  };
  pintarRuta();
  $('#ventana').onchange = (e) => { ventana = Number(e.target.value); sessionStorage.setItem('agb-ventana-ruta', ventana); pintarRuta(); };
  $('#desde-aqui').onclick = () => {
    if (!navigator.geolocation) { toast('Este dispositivo no permite tomar la ubicación', 'error'); return; }
    navigator.geolocation.getCurrentPosition((p) => {
      salida = { lat: p.coords.latitude, lng: p.coords.longitude };
      if (mapa && L) L.circleMarker([salida.lat, salida.lng], { radius: 7, color: '#000', fillColor: '#fff', fillOpacity: 1, weight: 2 }).addTo(mapa).bindPopup('Usted está aquí');
      pintarRuta(); toast('Ruta calculada desde su ubicación', 'ok');
    }, () => toast('No se pudo obtener su ubicación', 'error'), { enableHighAccuracy: true, timeout: 15000 });
  };

  if (!conGps.length) { $('#mapa').innerHTML = '<p class="vacio">Aún no hay fincas con ubicación GPS.</p>'; return; }
  try {
    await Promise.all([cargarRecurso('vendor/leaflet/leaflet.css'), cargarRecurso('vendor/leaflet/leaflet.js')]);
    L = globalThis.L;
    if (!document.body.contains($('#mapa'))) return; // el usuario ya cambió de pantalla
    mapa = L.map('mapa', { scrollWheelZoom: false });
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; colaboradores de <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(mapa);
    let fallos = 0;
    tiles.on('tileerror', () => { if (++fallos === 3) $('#mapa-aviso').textContent = 'Sin internet no se ve el fondo del mapa, pero los puntos y la ruta sí funcionan.'; });
    const marcas = conGps.map((a) => {
      const e = est.get(a.id), k = e?.estado || 'ninguna';
      return L.circleMarker([a.gps.lat, a.gps.lng], { radius: 9, color: '#fff', weight: 2, fillColor: COLOR[k], fillOpacity: 0.95 })
        .addTo(mapa)
        .bindPopup(`<b>${esc(a.nombre)}</b><br>${esc((a.lotes || []).map((l) => l.cultivo).join(', '))}<br>${e ? `${esc(TEXTO[k])}: ${esc(C.fechaCorta(e.proxima))}` : esc(TEXTO.ninguna)}<br><a href="#/agricultor/${a.id}">Ver ficha</a> · <a target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${a.gps.lat},${a.gps.lng}">Cómo llegar</a>`);
    });
    const grupo = L.featureGroup(marcas);
    if (marcas.length === 1) mapa.setView(marcas[0].getLatLng(), 14); else mapa.fitBounds(grupo.getBounds().pad(0.2));
    pintarRuta();
  } catch {
    $('#mapa').innerHTML = '<p class="vacio">No se pudo cargar el mapa. La ruta de abajo sí funciona.</p>';
  }
}
