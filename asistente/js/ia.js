/* Recomendación de rotación con IA: Gemini (Google), API REST "generateContent".
   La clave la guarda el usuario en Ajustes (solo en este dispositivo). Se crea gratis en aistudio.google.com. */
const API = 'https://generativelanguage.googleapis.com/v1beta';
export const MODELO_PREDETERMINADO = 'gemini-2.5-flash';

const T = (type, extra = {}) => ({ type, ...extra });
const ESQUEMA = T('OBJECT', {
  required: ['resumen', 'alertas', 'plan', 'opciones_mercado', 'buenas_practicas'],
  propertyOrdering: ['resumen', 'alertas', 'plan', 'opciones_mercado', 'buenas_practicas'],
  properties: {
    resumen: T('STRING'),
    alertas: T('ARRAY', { items: T('STRING') }),
    plan: T('ARRAY', { items: T('OBJECT', {
      required: ['orden', 'fecha_sugerida', 'producto', 'ingrediente_activo', 'grupo', 'dosis_referencia', 'motivo'],
      properties: { orden: T('INTEGER'), fecha_sugerida: T('STRING'), producto: T('STRING'), ingrediente_activo: T('STRING'), grupo: T('STRING'), dosis_referencia: T('STRING'), motivo: T('STRING') },
    }) }),
    opciones_mercado: T('ARRAY', { items: T('OBJECT', {
      required: ['ingrediente_activo', 'grupo', 'ejemplos_comerciales', 'nota'],
      properties: { ingrediente_activo: T('STRING'), grupo: T('STRING'), ejemplos_comerciales: T('STRING'), nota: T('STRING') },
    }) }),
    buenas_practicas: T('ARRAY', { items: T('STRING') }),
  },
});
const FORMA_TEXTO = `{"resumen": "...", "alertas": ["..."], "plan": [{"orden": 1, "fecha_sugerida": "AAAA-MM-DD", "producto": "...", "ingrediente_activo": "...", "grupo": "FRAC 7", "dosis_referencia": "...", "motivo": "..."}], "opciones_mercado": [{"ingrediente_activo": "...", "grupo": "...", "ejemplos_comerciales": "...", "nota": "..."}], "buenas_practicas": ["..."]}`;

const SISTEMA = `Eres un asistente técnico agrícola para Ecuador y Colombia. Ayudas a un ingeniero agrónomo a planear la rotación de ingredientes activos para un agricultor concreto, siguiendo los grupos de modo de acción FRAC (fungicidas y bactericidas) e IRAC (insecticidas y acaricidas).

Reglas:
- No repitas el mismo grupo de modo de acción de riesgo en aplicaciones consecutivas, ni lo uses en más de un tercio del programa. Alterna sistémicos con multisitio o inductores de resistencia.
- Prefiere primero los productos propios que maneja el ingeniero (se te entregan con su ingrediente activo y grupo), cuando encajen; completa con ingredientes activos del mercado de otros grupos.
- Solo menciona ingredientes activos y marcas que existan y que normalmente tengan registro para ese cultivo en el país indicado (ICA en Colombia, Agrocalidad en Ecuador). Si no estás seguro del registro o de la marca, dilo en la nota.
- La dosis es de referencia: indica "según etiqueta" si no la sabes con certeza. Nunca sugieras superar la dosis de etiqueta ni el número máximo de aplicaciones, y recuerda el periodo de carencia.
- Escribe en español sencillo, frases cortas, pensando en el agricultor.
- Las fechas sugeridas siguen el intervalo indicado a partir de la próxima fecha programada, en formato AAAA-MM-DD.`;

const pedido = (ctx) => `Datos del caso (preparados por la aplicación):
${JSON.stringify(ctx, null, 1)}

Prepara un plan de rotación para las próximas ${ctx.numero_aplicaciones} aplicaciones de protección contra "${ctx.problema}" en este lote, considerando lo que ya se aplicó, las alertas del análisis local y las mejores opciones del mercado.`;

class ErrorIA extends Error {}

async function llamar(apiKey, ruta, cuerpo, f = fetch) {
  let r;
  try {
    r = await f(`${API}/${ruta}`, { method: cuerpo ? 'POST' : 'GET', headers: { 'x-goog-api-key': apiKey, ...(cuerpo ? { 'Content-Type': 'application/json' } : {}) }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
  } catch { throw new ErrorIA('Sin conexión a internet. La recomendación local (arriba) sí funciona sin internet.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const m = j.error?.message || '', st = j.error?.status || '';
    if (/api key not valid|API_KEY_INVALID/i.test(m)) throw new ErrorIA('La clave de Gemini no es válida. Revísela en Ajustes.');
    if (r.status === 429 || st === 'RESOURCE_EXHAUSTED') throw new ErrorIA('Se alcanzó el límite de consultas de Gemini. Espere un momento o revise su cuota en Google AI Studio.');
    if (r.status === 404) throw new ErrorIA('Ese modelo de Gemini no está disponible para su clave. Elija otro en Ajustes.');
    if (r.status === 403) throw new ErrorIA('La clave no tiene permiso para usar Gemini (revise que la API esté habilitada en su proyecto).');
    if (r.status >= 500) throw new ErrorIA('Gemini está ocupado en este momento. Intente de nuevo en un minuto.');
    throw new ErrorIA(`Error de Gemini (${r.status}): ${m}`);
  }
  return j;
}

/* Lista los modelos de Gemini que puede usar la clave (para elegir en Ajustes). */
export async function modelos(apiKey, f = fetch) {
  const j = await llamar(apiKey, 'models?pageSize=200', null, f);
  return (j.models || [])
    .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent') && /gemini/i.test(m.name) && !/embedding|image|tts|audio|live/i.test(m.name))
    .map((m) => ({ id: m.name.replace(/^models\//, ''), nombre: m.displayName || m.name }));
}

function extraerJSON(texto) {
  const m = texto.match(/```(?:json)?\s*([\s\S]*?)```/) || texto.match(/(\{[\s\S]*\})/);
  return JSON.parse(m ? m[1] : texto);
}

export async function recomendar({ apiKey, modelo, ctx, buscarWeb }, f = fetch) {
  const cuerpo = {
    systemInstruction: { parts: [{ text: SISTEMA }] },
    contents: [{ role: 'user', parts: [{ text: pedido(ctx) + (buscarWeb ? `\n\nUsa la búsqueda de Google para confirmar nombres comerciales disponibles en ${ctx.pais}. Responde SOLO con un objeto JSON con esta forma:\n${FORMA_TEXTO}` : '') }] }],
    generationConfig: buscarWeb ? { temperature: 0.4 } : { temperature: 0.4, responseMimeType: 'application/json', responseSchema: ESQUEMA },
    ...(buscarWeb ? { tools: [{ google_search: {} }] } : {}),
  };
  const j = await llamar(apiKey, `models/${encodeURIComponent(modelo || MODELO_PREDETERMINADO)}:generateContent`, cuerpo, f);
  if (j.promptFeedback?.blockReason) throw new ErrorIA('Gemini no pudo responder esta consulta. Revise los datos e intente de nuevo.');
  const c = j.candidates?.[0];
  if (!c) throw new ErrorIA('Gemini no devolvió respuesta. Intente de nuevo.');
  if (c.finishReason === 'MAX_TOKENS') throw new ErrorIA('La respuesta quedó incompleta. Intente con menos aplicaciones.');
  const texto = (c.content?.parts || []).map((p) => p.text || '').join('\n');
  let r;
  try { r = extraerJSON(texto); } catch { r = { resumen: texto, alertas: [], plan: [], opciones_mercado: [], buenas_practicas: [] }; }
  r.fuentes = (c.groundingMetadata?.groundingChunks || []).map((g) => g.web).filter((w) => w?.uri).slice(0, 8).map((w) => ({ titulo: w.title || w.uri, url: w.uri }));
  return r;
}

/* ---------- Diagnóstico de campo con fotos ---------- */
const ESQUEMA_DX = T('OBJECT', {
  required: ['resumen', 'posibles', 'acciones', 'confirmar_en_campo', 'urgencia'],
  propertyOrdering: ['resumen', 'urgencia', 'posibles', 'acciones', 'confirmar_en_campo'],
  properties: {
    resumen: T('STRING'),
    urgencia: T('STRING', { enum: ['baja', 'media', 'alta'] }),
    posibles: T('ARRAY', { items: T('OBJECT', {
      required: ['nombre', 'tipo', 'confianza', 'senales'],
      properties: { nombre: T('STRING'), tipo: T('STRING', { enum: ['hongo', 'bacteria', 'virus', 'insecto', 'acaro', 'nematodo', 'nutricion', 'fisiologico', 'otro'] }), confianza: T('STRING', { enum: ['baja', 'media', 'alta'] }), senales: T('STRING') },
    }) }),
    acciones: T('ARRAY', { items: T('STRING') }),
    confirmar_en_campo: T('ARRAY', { items: T('STRING') }),
  },
});
const SISTEMA_DX = `Eres un fitopatólogo y entomólogo de campo que apoya a un ingeniero agrónomo en Ecuador y Colombia. Miras las fotos y los datos del lote y propones posibles causas del problema, de la más a la menos probable (máximo 4).
Reglas:
- Sé prudente: una foto no basta para un diagnóstico seguro. Indica la confianza y qué revisar en campo para confirmarlo (envés de la hoja, tallo, raíz, distribución en el lote, lupa, laboratorio).
- Considera también causas no parasitarias: deficiencias o excesos nutricionales, fitotoxicidad por mezclas, quemaduras de sol, encharcamiento, heladas.
- En "acciones" da pasos concretos y de manejo integrado: culturales primero; si hace falta control químico, nombra el grupo FRAC o IRAC adecuado, sin repetir los grupos usados recientemente en el lote, y recuerda respetar la etiqueta y la carencia.
- Si las fotos no muestran una planta o no se ve el problema, dilo en el resumen.
- Español sencillo y frases cortas.`;

/* fotos: ["data:image/jpeg;base64,..."] (máx. 4) */
export async function diagnosticar({ apiKey, modelo, ctx, fotos }, f = fetch) {
  const partes = (fotos || []).slice(0, 4).map((u) => { const m = /^data:([^;]+);base64,(.*)$/.exec(u); return m ? { inline_data: { mime_type: m[1], data: m[2] } } : null; }).filter(Boolean);
  const cuerpo = {
    systemInstruction: { parts: [{ text: SISTEMA_DX }] },
    contents: [{ role: 'user', parts: [...partes, { text: `Datos del lote y la visita:\n${JSON.stringify(ctx, null, 1)}\n\n${partes.length ? `Mira las ${partes.length} foto(s).` : 'No hay fotos: usa solo la descripción.'} ¿Qué puede ser y qué recomiendas?` }] }],
    generationConfig: { temperature: 0.3, responseMimeType: 'application/json', responseSchema: ESQUEMA_DX },
  };
  const j = await llamar(apiKey, `models/${encodeURIComponent(modelo || MODELO_PREDETERMINADO)}:generateContent`, cuerpo, f);
  if (j.promptFeedback?.blockReason) throw new ErrorIA('Gemini no pudo analizar estas fotos. Pruebe con otras.');
  const c = j.candidates?.[0];
  if (!c) throw new ErrorIA('Gemini no devolvió respuesta. Intente de nuevo.');
  const texto = (c.content?.parts || []).map((p) => p.text || '').join('\n');
  try { return extraerJSON(texto); } catch { return { resumen: texto, urgencia: 'media', posibles: [], acciones: [], confirmar_en_campo: [] }; }
}

export const mensajeError = (e) => e?.message || String(e);
