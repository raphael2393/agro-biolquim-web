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

/* ---------- Voz: transcripción del audio grabado ---------- */
export async function transcribir({ apiKey, modelo, audio }, f = fetch) {
  const cuerpo = {
    contents: [{ role: 'user', parts: [
      { inline_data: { mime_type: audio.mime, data: audio.base64 } },
      { text: 'Transcribe exactamente lo que dice este audio, en español, con buena ortografía y puntuación. Escribe los números con cifras (cédulas, celulares, dosis, porcentajes). Devuelve solo el texto, sin comillas ni comentarios. Si no se entiende nada, devuelve un texto vacío.' },
    ] }],
    generationConfig: { temperature: 0 },
  };
  const j = await llamar(apiKey, `models/${encodeURIComponent(modelo || MODELO_PREDETERMINADO)}:generateContent`, cuerpo, f);
  return (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join(' ').trim();
}

/* ---------- Voz: entender el pedido del ingeniero ---------- */
export const ACCIONES = ['nuevo_agricultor', 'registrar_aplicacion', 'seguimiento', 'buscar_agricultor', 'abrir_pantalla', 'pregunta', 'no_entendido'];
export const PANTALLAS = ['inicio', 'agricultores', 'semana', 'mapa', 'productos', 'rotacion', 'equipo', 'ajustes', 'ingeniero'];
const S_ = (extra = {}) => T('STRING', extra);
const N_ = () => T('NUMBER');
function esquemaPedido(op) {
  return T('OBJECT', {
    required: ['accion', 'entendido'],
    propertyOrdering: ['accion', 'entendido', 'agricultor', 'lote', 'aplicacion', 'seguimiento', 'busqueda', 'pantalla', 'respuesta', 'faltan'],
    properties: {
      accion: S_({ enum: ACCIONES }),
      entendido: S_(),
      agricultor: T('OBJECT', { properties: { nombre: S_(), cedula: S_(), celular: S_(), ubicacion: S_(), pais: S_({ enum: ['Ecuador', 'Colombia'] }), notas: S_() } }),
      lote: T('OBJECT', { properties: { cultivo: S_({ enum: op.cultivos }), nombre: S_(), extension: N_(), unidad: S_({ enum: ['ha', 'm²', 'cuadras', 'fanegadas', 'plantas'] }), variedad: S_() } }),
      aplicacion: T('OBJECT', { properties: {
        fecha: S_(), tipo: S_({ enum: op.tipos }), problema: S_({ enum: op.problemas }), frecuencia: S_({ enum: op.frecuencias }), dias: N_(),
        area: N_(), agua_ha: N_(), notas: S_(),
        productos: T('ARRAY', { items: T('OBJECT', { required: ['nombre'], properties: { nombre: S_(), dosis: N_(), unidad: S_({ enum: op.unidades }), base: S_({ enum: op.bases }), carencia: N_() } }) }),
      } }),
      seguimiento: T('OBJECT', { properties: { fecha: S_(), estado: S_({ enum: ['Bueno', 'Regular', 'Malo'] }), etapa: S_({ enum: op.etapas }), problemas: S_(), incidencia: N_(), observaciones: S_(), recomendaciones: S_() } }),
      busqueda: S_(),
      pantalla: S_({ enum: PANTALLAS }),
      respuesta: S_(),
      faltan: T('ARRAY', { items: S_() }),
    },
  });
}
const SISTEMA_VOZ = `Eres el asistente de voz de AgroControl, una app de campo para ingenieros agrónomos de Ecuador y Colombia. Recibes lo que el ingeniero dijo (dictado por voz, puede tener errores de transcripción) y decides qué quiere hacer:
- nuevo_agricultor: registrar un agricultor (nombre, cédula, celular, ubicación, cultivo y extensión).
- registrar_aplicacion: anotar una aplicación de productos (agricultor, cultivo, fecha, productos con dosis, frecuencia).
- seguimiento: anotar la visita semanal (estado, etapa, plagas o enfermedades observadas, incidencia, observaciones, recomendaciones).
- buscar_agricultor: ver o buscar a un agricultor.
- abrir_pantalla: ir a una pantalla de la app (agenda/inicio, agricultores, historial de la semana, mapa o ruta, productos, rotación, equipo, ajustes, ingeniero).
- pregunta: una consulta técnica agronómica; responde en "respuesta".
- no_entendido: si no se entiende.
Reglas:
- Usa solo lo que el ingeniero dijo. No inventes datos: deja vacío lo que no dijo y anótalo en "faltan" (en palabras sencillas).
- "entendido": una frase corta que resuma lo que entendiste, para que el ingeniero lo confirme.
- Fechas en formato AAAA-MM-DD. "hoy", "ayer", "el lunes" se calculan desde la fecha de hoy que se te entrega.
- Números con cifras. Cédulas y celulares solo con dígitos (corrige "cero nueve nueve..." a 099...).
- El nombre del agricultor escríbelo como en la lista de agricultores registrados si es el mismo (aunque el dictado lo escriba distinto).
- Dosis: "dos kilos por caneca" = dosis 2, unidad kg, base 200L; "100 cc por bomba" = base 20L; "por hectárea" = ha; "por litro" = L1; "por 100 litros" = 100L. "Centímetros cúbicos" o "c.c." = cc; "mililitros" = ml; "gramos" = g.
- Frecuencia: "cada 8 días" o "cada semana" = semanal; "cada 15 días" = quincenal; "cada mes" = mensual; otro número de días = personalizada con "dias".
- Tipo: fungicidas, insecticidas, acaricidas y bactericidas = proteccion; foliares, bioestimulantes y abonos = nutricion; drench al suelo = suelo.
- Para "pregunta": responde como ingeniero agrónomo, en español sencillo, máximo 8 frases, con manejo integrado; nombra grupos FRAC o IRAC cuando sirva y recuerda respetar la etiqueta y la carencia. Si depende del registro en el país, dilo.`;

export async function interpretar({ apiKey, modelo, texto, ctx, opciones }, f = fetch) {
  const cuerpo = {
    systemInstruction: { parts: [{ text: SISTEMA_VOZ }] },
    contents: [{ role: 'user', parts: [{ text: `Datos de la app:\n${JSON.stringify(ctx, null, 1)}\n\nLo que dijo el ingeniero:\n"""${texto}"""` }] }],
    generationConfig: { temperature: 0.2, responseMimeType: 'application/json', responseSchema: esquemaPedido(opciones) },
  };
  const j = await llamar(apiKey, `models/${encodeURIComponent(modelo || MODELO_PREDETERMINADO)}:generateContent`, cuerpo, f);
  if (j.promptFeedback?.blockReason) throw new ErrorIA('Gemini no pudo procesar este pedido. Dígalo de otra forma.');
  const c = j.candidates?.[0];
  if (!c) throw new ErrorIA('Gemini no devolvió respuesta. Intente de nuevo.');
  const t = (c.content?.parts || []).map((p) => p.text || '').join('\n');
  let r;
  try { r = extraerJSON(t); } catch { r = { accion: 'pregunta', entendido: '', respuesta: t }; }
  if (!ACCIONES.includes(r.accion)) r.accion = 'no_entendido';
  return r;
}

export const mensajeError = (e) => e?.message || String(e);
