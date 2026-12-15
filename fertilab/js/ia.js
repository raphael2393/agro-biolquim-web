/* FertiLab — lectura de reportes escaneados o fotografiados con IA (Gemini, de Google).
   Usa la misma clave que AgroControl (se guarda solo en este dispositivo). Se crea gratis en aistudio.google.com. */
import { CLAVES_IA } from './lector.js';

const API = 'https://generativelanguage.googleapis.com/v1beta';
export const MODELO = 'gemini-2.5-flash';
const K_CLAVE = 'asistente-agrobiolquim-ia';
const K_MODELO = 'fertilab.modeloIA';
export const claveIA = () => localStorage.getItem(K_CLAVE) || '';
export const guardarClaveIA = (k) => (k ? localStorage.setItem(K_CLAVE, k.trim()) : localStorage.removeItem(K_CLAVE));
export const modeloIA = () => localStorage.getItem(K_MODELO) || MODELO;
export const guardarModeloIA = (m) => (m ? localStorage.setItem(K_MODELO, m.trim()) : localStorage.removeItem(K_MODELO));

const T = (type, extra = {}) => ({ type, ...extra });
const ESQUEMA = T('OBJECT', {
  required: ['tipo', 'datos', 'valores', 'observaciones'],
  propertyOrdering: ['tipo', 'datos', 'valores', 'observaciones'],
  properties: {
    tipo: T('STRING', { enum: ['suelo', 'foliar'] }),
    datos: T('OBJECT', { properties: { agricultor: T('STRING'), finca: T('STRING'), lote: T('STRING'), cultivo: T('STRING'), fecha: T('STRING'), laboratorio: T('STRING'), metodo: T('STRING') } }),
    valores: T('ARRAY', { items: T('OBJECT', {
      required: ['parametro', 'matriz', 'valor', 'unidad', 'texto_original'],
      properties: { parametro: T('STRING', { enum: CLAVES_IA }), matriz: T('STRING', { enum: ['suelo', 'foliar'] }), valor: T('NUMBER'), unidad: T('STRING'), texto_original: T('STRING') },
    }) }),
    observaciones: T('ARRAY', { items: T('STRING') }),
  },
});

const SISTEMA = `Eres un técnico de laboratorio de suelos y tejidos vegetales. Transcribes reportes de análisis de suelo o foliar (de Ecuador, Colombia u otro país) a datos estructurados.
Reglas estrictas:
- Copia SOLO los valores medidos de la muestra, exactamente como aparecen. Nunca inventes ni estimes un valor que no esté escrito.
- No copies rangos de referencia, interpretaciones (bajo, medio, alto), relaciones (Ca/Mg, Mg/K), porcentajes de saturación ni sumas de bases.
- Si el reporte trae varias muestras, toma solo la primera y dilo en "observaciones".
- "unidad" es la unidad tal como aparece (ppm, mg/kg, meq/100 g, cmol/kg, %, g/kg, dS/m, µS/cm, g/cm3). Si el fósforo se reporta como P2O5, escribe "P2O5" en la unidad.
- "parametro" usa estas claves: ph, mo (materia orgánica), co (carbono orgánico), ce (conductividad eléctrica), nh4 (amonio), n (nitrógeno), p, k, ca, mg, na, al (aluminio), h (hidrógeno), acidez (acidez intercambiable Al+H), cice (CIC o CICE), s, zn, cu, fe, mn, b, arena, limo, arcilla, da (densidad aparente).
- "matriz" es "foliar" si el valor es de hoja o tejido vegetal, "suelo" si es de suelo.
- "fecha" en formato AAAA-MM-DD (preferir la fecha de muestreo). "metodo": el método de extracción de fósforo o micronutrientes (Olsen, Bray, Mehlich, DTPA) si aparece.
- En "observaciones" anota lo que no se pudo leer o lo que parezca dudoso. Si el documento no es un análisis de suelo ni foliar, devuelve "valores" vacío y explícalo.`;

export class ErrorIA extends Error {}

export async function leerConIA({ base64, mime }, f = fetch) {
  const apiKey = claveIA();
  if (!apiKey) throw new ErrorIA('Para leer reportes escaneados o fotos se necesita la clave de Gemini (gratis). Escríbala en «Ajustes de IA».');
  const cuerpo = {
    systemInstruction: { parts: [{ text: SISTEMA }] },
    contents: [{ role: 'user', parts: [{ inline_data: { mime_type: mime, data: base64 } }, { text: 'Transcribe este reporte de laboratorio.' }] }],
    generationConfig: { temperature: 0, responseMimeType: 'application/json', responseSchema: ESQUEMA },
  };
  let r;
  try {
    r = await f(`${API}/models/${encodeURIComponent(modeloIA())}:generateContent`, { method: 'POST', headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });
  } catch { throw new ErrorIA('Sin conexión a internet. Los PDF con texto se leen sin internet; los escaneados y las fotos necesitan conexión.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const m = j.error?.message || '';
    if (/api key not valid|API_KEY_INVALID/i.test(m)) throw new ErrorIA('La clave de Gemini no es válida. Revísela en «Ajustes de IA».');
    if (r.status === 429) throw new ErrorIA('Se alcanzó el límite de consultas de Gemini. Espere un minuto e intente de nuevo.');
    if (r.status === 404) throw new ErrorIA('Ese modelo de Gemini no está disponible para su clave. Cámbielo en «Ajustes de IA».');
    if (r.status === 413 || /too large|exceeds/i.test(m)) throw new ErrorIA('El archivo es demasiado grande para la IA. Pruebe con una foto o un PDF de menos páginas.');
    if (r.status >= 500) throw new ErrorIA('Gemini está ocupado. Intente de nuevo en un minuto.');
    throw new ErrorIA(`Error de Gemini (${r.status}): ${m}`);
  }
  const c = j.candidates?.[0];
  if (!c) throw new ErrorIA('Gemini no devolvió respuesta. Intente de nuevo.');
  const texto = (c.content?.parts || []).map((p) => p.text || '').join('');
  try { return JSON.parse(texto.replace(/^```(?:json)?|```$/g, '')); } catch { throw new ErrorIA('La IA respondió en un formato inesperado. Intente de nuevo.'); }
}
