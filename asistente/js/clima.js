/* Pronóstico del tiempo por finca (Open-Meteo: gratuito, sin clave) y consejo para aplicar.
   Se guarda una copia por finca para consultarla sin internet. */
const API = 'https://api.open-meteo.com/v1/forecast';
const CLAVE = 'asistente-agrobiolquim-clima';
const VIGENCIA = 3 * 3600 * 1000; // 3 horas

const cache = () => { try { return JSON.parse(localStorage.getItem(CLAVE) || '{}'); } catch { return {}; } };
const claveGps = (g) => `${g.lat.toFixed(3)},${g.lng.toFixed(3)}`;

/* Devuelve { dias: [{fecha, lluviaProb, lluviaMm, vientoKmh, tMax, tMin, codigo}], actualizado, deCache } o null. */
export async function pronostico(gps, f = fetch) {
  if (!gps || !Number.isFinite(gps.lat) || !Number.isFinite(gps.lng)) return null;
  const c = cache(), k = claveGps(gps), guardado = c[k];
  if (guardado && Date.now() - Date.parse(guardado.actualizado) < VIGENCIA) return { ...guardado, deCache: true };
  try {
    const u = `${API}?latitude=${gps.lat}&longitude=${gps.lng}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max&forecast_days=10&timezone=auto`;
    const r = await f(u);
    if (!r.ok) throw new Error(`clima ${r.status}`);
    const j = await r.json(), d = j.daily;
    const dias = d.time.map((fecha, i) => ({ fecha, codigo: d.weather_code[i], tMax: d.temperature_2m_max[i], tMin: d.temperature_2m_min[i], lluviaMm: d.precipitation_sum[i], lluviaProb: d.precipitation_probability_max[i], vientoKmh: d.wind_speed_10m_max[i] }));
    const nuevo = { dias, actualizado: new Date().toISOString() };
    // Guardar solo las 30 fincas más recientes
    const todo = { ...c, [k]: nuevo };
    const claves = Object.keys(todo).sort((a, b) => Date.parse(todo[b].actualizado) - Date.parse(todo[a].actualizado)).slice(0, 30);
    try { localStorage.setItem(CLAVE, JSON.stringify(Object.fromEntries(claves.map((x) => [x, todo[x]])))); } catch { /* sin espacio: no pasa nada */ }
    return nuevo;
  } catch {
    return guardado ? { ...guardado, deCache: true, viejo: true } : null;
  }
}

export const diaDe = (p, fecha) => p?.dias.find((d) => d.fecha === fecha) || null;

export function icono(cod) {
  if (cod == null) return '❔';
  if (cod === 0) return '☀️';
  if (cod <= 2) return '🌤️';
  if (cod === 3) return '☁️';
  if (cod <= 48) return '🌫️';
  if (cod <= 57) return '🌦️';
  if (cod <= 67 || (cod >= 80 && cod <= 82)) return '🌧️';
  if (cod <= 77 || (cod >= 85 && cod <= 86)) return '🌨️';
  return '⛈️';
}

/* Consejo agronómico para aplicar ese día. nivel: 'ok' | 'precaucion' | 'no' */
export function consejo(dia, tipo = 'proteccion') {
  if (!dia) return null;
  const avisos = [];
  let nivel = 'ok';
  const sube = (n) => { if (n === 'no' || (n === 'precaucion' && nivel === 'ok')) nivel = n; };
  if (dia.codigo >= 95) { sube('no'); avisos.push('Tormenta prevista: no aplicar.'); }
  if ((dia.lluviaProb ?? 0) >= 70 || (dia.lluviaMm ?? 0) >= 10) {
    sube(tipo === 'suelo' ? 'precaucion' : 'no');
    avisos.push(tipo === 'suelo' ? 'Lluvia fuerte: el drench puede lavarse; aplique con suelo húmedo pero sin encharcamiento.' : 'Lluvia muy probable: el producto foliar puede lavarse. Cambie el día o aplique temprano con adherente si el producto lo permite.');
  } else if ((dia.lluviaProb ?? 0) >= 40 || (dia.lluviaMm ?? 0) >= 3) {
    sube('precaucion'); avisos.push('Posible lluvia: aplique temprano en la mañana y use adherente; los sistémicos necesitan 2 a 6 h sin lluvia (ver etiqueta).');
  }
  if ((dia.vientoKmh ?? 0) >= 20) { sube('no'); avisos.push(`Viento fuerte (${Math.round(dia.vientoKmh)} km/h): alta deriva, no aplicar.`); }
  else if ((dia.vientoKmh ?? 0) >= 12) { sube('precaucion'); avisos.push(`Viento moderado (${Math.round(dia.vientoKmh)} km/h): aplique en las horas más calmadas y con boquilla antideriva.`); }
  if ((dia.tMax ?? 0) >= 30) { sube('precaucion'); avisos.push(`Calor (${Math.round(dia.tMax)} °C): aplique antes de las 9 a. m. o después de las 4 p. m. para evitar evaporación y quemaduras.`); }
  if ((dia.tMin ?? 99) <= 2) { sube('precaucion'); avisos.push(`Riesgo de helada (${Math.round(dia.tMin)} °C): evite aplicar sobre follaje mojado al amanecer.`); }
  if (!avisos.length) avisos.push('Buen día para aplicar.');
  return { nivel, avisos };
}
