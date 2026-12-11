/* Recomendación de rotación con IA (Claude, de Anthropic).
   Se llama directamente desde el navegador con la clave que el usuario guarda en Ajustes (solo en este dispositivo). */
import Anthropic from '../vendor/anthropic-sdk.mjs';

export const MODELO = 'claude-opus-5-5';

const ESQUEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['resumen', 'alertas', 'plan', 'opciones_mercado', 'buenas_practicas'],
  properties: {
    resumen: { type: 'string' },
    alertas: { type: 'array', items: { type: 'string' } },
    plan: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        required: ['orden', 'fecha_sugerida', 'producto', 'ingrediente_activo', 'grupo', 'dosis_referencia', 'motivo'],
        properties: {
          orden: { type: 'integer' }, fecha_sugerida: { type: 'string' }, producto: { type: 'string' },
          ingrediente_activo: { type: 'string' }, grupo: { type: 'string' }, dosis_referencia: { type: 'string' }, motivo: { type: 'string' },
        },
      },
    },
    opciones_mercado: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        required: ['ingrediente_activo', 'grupo', 'ejemplos_comerciales', 'nota'],
        properties: { ingrediente_activo: { type: 'string' }, grupo: { type: 'string' }, ejemplos_comerciales: { type: 'string' }, nota: { type: 'string' } },
      },
    },
    buenas_practicas: { type: 'array', items: { type: 'string' } },
  },
};

const SISTEMA = `Eres un asistente técnico agrícola para Ecuador y Colombia. Ayudas a un ingeniero agrónomo a planear la rotación de ingredientes activos para un agricultor concreto, siguiendo los grupos de modo de acción FRAC (fungicidas y bactericidas) e IRAC (insecticidas y acaricidas).

Reglas:
- No repitas el mismo grupo de modo de acción de riesgo en aplicaciones consecutivas, ni lo uses en más de un tercio del programa. Alterna sistémicos con multisitio o inductores de resistencia.
- Prefiere primero los productos propios que maneja el técnico (se te entregan con su ingrediente activo y grupo), cuando encajen; completa con ingredientes activos del mercado de otros grupos.
- Solo menciona ingredientes activos y marcas que existan y que normalmente tengan registro para ese cultivo en el país indicado (ICA en Colombia, Agrocalidad en Ecuador). Si no estás seguro del registro o de la marca, dilo en la nota.
- La dosis es de referencia: indica "según etiqueta" si no la sabes con certeza. Nunca sugieras superar la dosis de etiqueta ni el número máximo de aplicaciones, y recuerda el periodo de carencia.
- Escribe en español sencillo, frases cortas, pensando en el agricultor.
- Las fechas sugeridas siguen el intervalo indicado a partir de la próxima fecha programada, en formato AAAA-MM-DD.`;

function construirPedido(ctx) {
  return `Datos del caso (preparados por la aplicación):
${JSON.stringify(ctx, null, 1)}

Prepara un plan de rotación para las próximas ${ctx.numero_aplicaciones} aplicaciones de protección contra "${ctx.problema}" en este lote, considerando lo que ya se aplicó, las alertas del análisis local y las mejores opciones del mercado.`;
}

function extraerJSON(texto) {
  const m = texto.match(/```(?:json)?\s*([\s\S]*?)```/) || texto.match(/(\{[\s\S]*\})/);
  return JSON.parse(m ? m[1] : texto);
}

export async function recomendar({ apiKey, ctx, buscarWeb, pais }) {
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
  const pedido = construirPedido(ctx) + (buscarWeb
    ? '\n\nUsa la búsqueda web para confirmar nombres comerciales disponibles en el país. Responde SOLO con un bloque ```json que siga exactamente este esquema:\n' + JSON.stringify(ESQUEMA)
    : '');
  const messages = [{ role: 'user', content: pedido }];
  const params = {
    model: MODELO,
    max_tokens: 16000,
    system: SISTEMA,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: buscarWeb ? { effort: 'medium' } : { effort: 'medium', format: { type: 'json_schema', schema: ESQUEMA } },
  };
  if (buscarWeb) {
    params.tools = [{ type: 'web_search_20260318', name: 'web_search', max_uses: 5, user_location: { type: 'approximate', country: pais === 'Colombia' ? 'CO' : 'EC' } }];
  }

  let resp;
  for (let i = 0; i < 4; i++) {
    resp = await client.beta.messages.create({ ...params, messages });
    if (resp.stop_reason !== 'pause_turn') break;
    messages.push({ role: 'assistant', content: resp.content });
  }
  if (resp.stop_reason === 'refusal') throw new Error('La IA no pudo responder esta consulta. Revise los datos e intente de nuevo.');
  if (resp.stop_reason === 'max_tokens') throw new Error('La respuesta de la IA quedó incompleta. Intente con menos aplicaciones.');
  const texto = resp.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n');
  try { return extraerJSON(texto); } catch { return { resumen: texto, alertas: [], plan: [], opciones_mercado: [], buenas_practicas: [] }; }
}

export function mensajeError(e) {
  if (e instanceof Anthropic.AuthenticationError) return 'La clave de la IA no es válida. Revísela en Ajustes.';
  if (e instanceof Anthropic.PermissionDeniedError) return 'La clave no tiene permiso para usar este modelo.';
  if (e instanceof Anthropic.RateLimitError) return 'Demasiadas consultas seguidas. Espere un minuto e intente de nuevo.';
  if (e instanceof Anthropic.APIConnectionError) return 'Sin conexión a internet. La recomendación local (abajo) sí funciona sin internet.';
  if (e instanceof Anthropic.APIError) return `Error del servicio de IA (${e.status ?? ''}): ${e.message}`;
  return e?.message || String(e);
}
