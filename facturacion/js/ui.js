/* Piezas de interfaz reutilizables: campos, ventanas, avisos. */
import { esc } from './util.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function aviso(msg, tipo = 'ok') {
  const t = document.createElement('div');
  t.className = `toast ${tipo}`;
  t.setAttribute('role', tipo === 'error' ? 'alert' : 'status');
  t.textContent = msg;
  $('#toasts').append(t);
  setTimeout(() => t.classList.add('fuera'), tipo === 'error' ? 6000 : 3200);
  setTimeout(() => t.remove(), tipo === 'error' ? 6600 : 3800);
}

/** Abre una ventana modal. Devuelve {el, cerrar}. */
export function modal(titulo, html, { ancho = 640, alCerrar } = {}) {
  const fondo = document.createElement('div');
  fondo.className = 'modal-fondo';
  fondo.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="${esc(titulo)}" style="max-width:${ancho}px">
      <header><h3>${esc(titulo)}</h3><button type="button" class="btn-icono" data-cerrar aria-label="Cerrar">✕</button></header>
      <div class="modal-cuerpo">${html}</div></div>`;
  document.body.append(fondo);
  document.body.classList.add('con-modal');
  const cerrar = (v) => {
    fondo.remove();
    if (!$('.modal-fondo')) document.body.classList.remove('con-modal');
    alCerrar?.(v);
  };
  fondo.addEventListener('click', (e) => {
    if (e.target === fondo || e.target.closest('[data-cerrar]')) cerrar();
  });
  fondo.addEventListener('keydown', (e) => e.key === 'Escape' && cerrar());
  // Enfoca el primer campo solo si el usuario todavía no ha empezado a escribir en otro.
  requestAnimationFrame(() => {
    if (fondo.contains(document.activeElement)) return;
    (fondo.querySelector('input,select,textarea,button:not([data-cerrar])') || fondo.querySelector('button'))?.focus();
  });
  return { el: fondo, cerrar };
}

export function confirmar(titulo, mensaje, { si = 'Aceptar', no = 'Cancelar', peligro = false } = {}) {
  return new Promise((ok) => {
    let resp = false;
    const m = modal(titulo, `<p class="confirmar-msg">${esc(mensaje)}</p>
      <div class="acciones"><button type="button" class="btn" data-no>${esc(no)}</button><button type="button" class="btn ${peligro ? 'peligro' : 'primario'}" data-si>${esc(si)}</button></div>`, { ancho: 460, alCerrar: () => ok(resp) });
    m.el.querySelector('[data-si]').onclick = () => {
      resp = true;
      m.cerrar();
    };
    m.el.querySelector('[data-no]').onclick = () => m.cerrar();
  });
}

/* ---------- Generadores de campos ----------
   Todos los campos llevan data-k con la ruta del dato (p. ej. "cliente.nombre"). */
export function campo(etq, k, v, { tipo = 'text', ayuda = '', req = false, attrs = '', clase = '', ejemplo = false } = {}) {
  const id = 'f-' + k.replace(/[^a-z0-9]/gi, '-') + '-' + Math.random().toString(36).slice(2, 6);
  const extra = tipo === 'number' ? ' inputmode="decimal" step="any" min="0"' : '';
  return `<label class="campo ${clase}" for="${id}"><span>${esc(etq)}${req ? ' <b class="req">*</b>' : ''}${ejemplo ? ' <em class="chip-ejemplo">dato de ejemplo</em>' : ''}</span>
    <input id="${id}" type="${tipo}" data-k="${esc(k)}" value="${esc(v ?? '')}"${extra} ${req ? 'required' : ''} ${attrs}>${ayuda ? `<small>${ayuda}</small>` : ''}</label>`;
}

export function area(etq, k, v, { filas = 3, clase = '', ayuda = '' } = {}) {
  return `<label class="campo ${clase}"><span>${esc(etq)}</span><textarea data-k="${esc(k)}" rows="${filas}">${esc(v ?? '')}</textarea>${ayuda ? `<small>${ayuda}</small>` : ''}</label>`;
}

export function selector(etq, k, v, opciones, { clase = '', ayuda = '', attrs = '' } = {}) {
  const ops = opciones.map((o) => (typeof o === 'string' ? { id: o, nombre: o } : o));
  return `<label class="campo ${clase}"><span>${esc(etq)}</span><select data-k="${esc(k)}" ${attrs}>${ops
    .map((o) => `<option value="${esc(o.id)}" ${String(o.id) === String(v ?? '') ? 'selected' : ''}>${esc(o.nombre)}</option>`)
    .join('')}</select>${ayuda ? `<small>${ayuda}</small>` : ''}</label>`;
}

export function leerRuta(obj, ruta) {
  return ruta.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

export function escribirRuta(obj, ruta, valor) {
  const ks = ruta.split('.');
  let o = obj;
  ks.slice(0, -1).forEach((k, i) => {
    if (o[k] == null || typeof o[k] !== 'object') o[k] = /^\d+$/.test(ks[i + 1]) ? [] : {};
    o = o[k];
  });
  o[ks[ks.length - 1]] = valor;
}

/** Lee el valor de un control según su tipo. */
export function valorDe(el) {
  if (el.type === 'checkbox') return el.checked;
  if (el.type === 'number') return el.value === '' ? '' : Number(el.value);
  return el.value;
}

/** Vincula los campos [data-k] de un contenedor a un objeto. */
export function vincular(cont, obj, alCambiar) {
  const h = (e) => {
    const el = e.target.closest('[data-k]');
    if (!el || !cont.contains(el)) return;
    escribirRuta(obj, el.dataset.k, valorDe(el));
    alCambiar?.(el.dataset.k, el, e.type);
  };
  cont.addEventListener('input', h);
  cont.addEventListener('change', h);
}

export function descargarArchivo(nombre, contenido, tipo = 'application/json') {
  const blob = contenido instanceof Blob ? contenido : new Blob([contenido], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
