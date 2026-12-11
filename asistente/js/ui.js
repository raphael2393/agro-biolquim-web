/* Utilidades de pantalla compartidas por los módulos. */
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function toast(t, tipo = '') {
  const el = document.createElement('div');
  el.className = `toast ${tipo}`; el.textContent = t;
  $('#toasts').append(el); setTimeout(() => el.remove(), 3500);
}
/* Cuadro de confirmación propio (funciona también donde el navegador bloquea confirm). */
export function confirmar(texto, si = 'Sí, continuar') {
  return new Promise((ok) => {
    const d = document.createElement('div');
    d.className = 'dialogo'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-modal', 'true');
    d.innerHTML = `<div class="dialogo-caja"><p>${esc(texto)}</p><div class="pie-form"><button class="btn peligro" data-r="1">${esc(si)}</button><button class="btn" data-r="0">Cancelar</button></div></div>`;
    const fin = (r) => { d.remove(); document.removeEventListener('keydown', tecla); ok(r); };
    const tecla = (e) => { if (e.key === 'Escape') fin(false); };
    d.addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (b) fin(b.dataset.r === '1'); else if (e.target === d) fin(false); });
    document.addEventListener('keydown', tecla);
    document.body.append(d); d.querySelector('[data-r="0"]').focus();
  });
}
export function descargar(nombre, contenido, tipo) {
  const blob = contenido instanceof Blob ? contenido : new Blob([contenido], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: nombre });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
/* Carga una sola vez un script o una hoja de estilos de /vendor (quedan guardados para usar sin internet). */
const cargados = new Map();
export function cargarRecurso(src) {
  if (!cargados.has(src)) {
    cargados.set(src, new Promise((ok, mal) => {
      const css = src.endsWith('.css');
      const el = css ? Object.assign(document.createElement('link'), { rel: 'stylesheet', href: src }) : Object.assign(document.createElement('script'), { src });
      el.onload = ok; el.onerror = () => { cargados.delete(src); mal(new Error(`No se pudo cargar ${src}`)); };
      document.head.append(el);
    }));
  }
  return cargados.get(src);
}
/* Compartir un archivo (WhatsApp, correo…) o, si el equipo no puede, descargarlo. */
export async function compartirArchivo(blob, nombre, texto) {
  const file = new File([blob], nombre, { type: blob.type });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: nombre, text: texto }); return 'compartido'; } catch (e) { if (e?.name === 'AbortError') return 'cancelado'; }
  }
  descargar(nombre, blob);
  return 'descargado';
}
