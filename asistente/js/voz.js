/* Voz: dictado en los campos de texto y lectura en voz alta.
   1) Dictado del celular (Chrome/Android, Safari/iPhone): el texto aparece mientras habla.
   2) Si el navegador no dicta, se graba el audio y Gemini lo transcribe (requiere la clave en Ajustes).
   Las dos formas necesitan internet. */

const Reconocedor = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition || null;
export const dictadoNativo = () => !!Reconocedor;
export const grabacionPosible = () => !!(globalThis.MediaRecorder && navigator.mediaDevices?.getUserMedia);

/* Idioma del dictado según el país del ingeniero. */
export const idioma = (pais) => (pais === 'Colombia' ? 'es-CO' : 'es-EC');

const ERRORES = {
  'not-allowed': 'Permita el uso del micrófono para esta app (en el candado o en Ajustes del celular).',
  'service-not-allowed': 'El dictado no está permitido en este navegador. Use Chrome o conecte Gemini en Ajustes.',
  'audio-capture': 'No se encontró un micrófono.',
  network: 'El dictado necesita internet.',
  'no-speech': 'No se escuchó nada. Toque el micrófono y hable cerca del celular.',
  'language-not-supported': 'El dictado en español no está disponible en este navegador.',
};
export const mensajeError = (codigo) => ERRORES[codigo] || 'No se pudo usar el micrófono.';

/* Dictado nativo. alTexto(textoFinalAcumulado, textoParcial). Devuelve { parar() }. */
export function escuchar({ lang = 'es-EC', continuo = false, alTexto, alError, alTerminar }) {
  const r = new Reconocedor();
  r.lang = lang; r.interimResults = true; r.continuous = continuo; r.maxAlternatives = 1;
  let final = '', parado = false;
  r.onresult = (e) => {
    let parcial = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const t = e.results[i][0].transcript;
      if (e.results[i].isFinal) final = [final, t.trim()].filter(Boolean).join(' '); else parcial += t;
    }
    alTexto?.(final, parcial.trim());
  };
  r.onerror = (e) => { if (e.error !== 'aborted') alError?.(e.error); };
  r.onend = () => {
    // En modo continuo Chrome corta tras un silencio largo: se reanuda hasta que el usuario pare.
    if (continuo && !parado) { try { r.start(); return; } catch { /* sigue */ } }
    alTerminar?.(final);
  };
  r.start();
  return { parar() { parado = true; try { r.stop(); } catch { /* ya paró */ } } };
}

/* Grabación de audio para transcribir con Gemini. Devuelve { parar(): Promise<{mime, base64}> }. */
export async function grabar() {
  const flujo = await navigator.mediaDevices.getUserMedia({ audio: true });
  const tipo = ['audio/ogg;codecs=opus', 'audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find((t) => MediaRecorder.isTypeSupported?.(t)) || '';
  const rec = new MediaRecorder(flujo, tipo ? { mimeType: tipo } : undefined);
  const trozos = [];
  rec.ondataavailable = (e) => { if (e.data.size) trozos.push(e.data); };
  rec.start();
  return {
    parar: () => new Promise((ok, mal) => {
      rec.onstop = async () => {
        flujo.getTracks().forEach((t) => t.stop());
        const blob = new Blob(trozos, { type: rec.mimeType || tipo || 'audio/webm' });
        if (!blob.size) { mal(new Error('No se grabó audio.')); return; }
        ok({ mime: blob.type.split(';')[0], base64: await aBase64(blob) });
      };
      rec.stop();
    }),
  };
}
const aBase64 = (blob) => new Promise((ok, mal) => {
  const fr = new FileReader();
  fr.onload = () => ok(String(fr.result).split(',')[1] || '');
  fr.onerror = () => mal(fr.error);
  fr.readAsDataURL(blob);
});

/* Une dos trozos de texto dictado con un espacio y corrige mayúscula inicial. */
export function unir(a, b) {
  const x = String(a || '').trimEnd(), y = String(b || '').trim();
  if (!y) return x;
  if (!x) return y.charAt(0).toUpperCase() + y.slice(1);
  return /[.!?]$/.test(x) ? `${x} ${y.charAt(0).toUpperCase()}${y.slice(1)}` : `${x} ${y}`;
}

/* Lectura en voz alta (respuestas de la IA). */
export const lecturaPosible = () => !!globalThis.speechSynthesis;
export function leer(texto, lang = 'es-EC') {
  if (!lecturaPosible()) return false;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(String(texto || '').replace(/[*_#•]/g, ' '));
  u.lang = lang; u.rate = 1;
  const v = speechSynthesis.getVoices().find((x) => x.lang?.toLowerCase().startsWith(lang.toLowerCase())) || speechSynthesis.getVoices().find((x) => /^es/i.test(x.lang || ''));
  if (v) u.voice = v;
  speechSynthesis.speak(u);
  return true;
}
export const callar = () => globalThis.speechSynthesis?.cancel();
