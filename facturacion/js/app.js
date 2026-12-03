/* Arranque, menú, rutas e inicio de sesión. */
import { NUBE } from './config.js';
import { crearStore } from './store.js';
import { $, $$, aviso } from './ui.js';
import { esc, dinero, fechaLarga } from './util.js';
import { vistaEditor } from './views/editor.js';
import { vistaClientes, vistaProductos } from './views/listas.js';
import { vistaHistorial, vistaDocumento } from './views/historial.js';
import { vistaConfiguracion, vistaRespaldos } from './views/config.js';

const modo = localStorage.getItem('agb.modo') === 'demo' ? 'demo' : 'real';

export const ctx = {
  modo,
  store: crearStore(NUBE, modo),
  config: null,
  sucio: false, // hay cambios sin guardar en el editor
  async recargarConfig() {
    ctx.config = await ctx.store.getConfig();
    return ctx.config;
  },
  ir(hash) {
    location.hash = hash;
  },
};

const RUTAS = [
  [/^#?\/?$/, () => vistaInicio(), 'inicio'],
  [/^#\/nuevo\/(venta-CO|venta-EC|plantas|anticipo)$/, (m) => vistaEditor(ctx, { nuevo: m[1] }), (m) => m[1]],
  [/^#\/editar\/([\w-]+)$/, (m) => vistaEditor(ctx, { id: m[1] }), 'historial'],
  [/^#\/duplicar\/([\w-]+)$/, (m) => vistaEditor(ctx, { duplicar: m[1] }), 'historial'],
  [/^#\/doc\/([\w-]+)$/, (m) => vistaDocumento(ctx, m[1]), 'historial'],
  [/^#\/clientes$/, () => vistaClientes(ctx), 'clientes'],
  [/^#\/productos$/, () => vistaProductos(ctx), 'productos'],
  [/^#\/historial$/, () => vistaHistorial(ctx), 'historial'],
  [/^#\/configuracion$/, () => vistaConfiguracion(ctx), 'configuracion'],
  [/^#\/respaldos$/, () => vistaRespaldos(ctx), 'respaldos'],
];

let rutaPrevia = location.hash;
async function enrutar() {
  if (ctx.sucio && !confirm('Hay cambios sin guardar en el documento. ¿Desea salir sin guardar?')) {
    history.replaceState(null, '', rutaPrevia || '#/');
    return;
  }
  ctx.sucio = false;
  rutaPrevia = location.hash;
  const h = location.hash || '#/';
  const main = $('#main');
  cerrarMenu();
  for (const [re, fn, nav] of RUTAS) {
    const m = h.match(re);
    if (!m) continue;
    const activo = typeof nav === 'function' ? nav(m) : nav;
    $$('#nav a').forEach((a) => a.classList.toggle('activo', a.dataset.r === activo));
    try {
      await fn(m);
    } catch (e) {
      console.error(e);
      main.innerHTML = `<section class="panel"><h1>No se pudo abrir esta sección</h1><p class="error">${esc(e.message)}</p><a class="btn" href="#/">Volver al inicio</a></section>`;
    }
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    return;
  }
  main.innerHTML = `<section class="panel"><h1>Página no encontrada</h1><a class="btn" href="#/">Ir al inicio</a></section>`;
}

window.addEventListener('beforeunload', (e) => {
  if (ctx.sucio) {
    e.preventDefault();
    e.returnValue = '';
  }
});

/* ---------- Inicio ---------- */
async function vistaInicio() {
  const [docs, clientes, sigV, sigA] = await Promise.all([ctx.store.list('documentos'), ctx.store.list('clientes'), ctx.store.peekNext('venta'), ctx.store.peekNext('anticipo')]);
  const vig = docs.filter((d) => d.estado !== 'anulado');
  const sum = (mon, f) => vig.filter((d) => d.moneda === mon).reduce((s, d) => s + f(d), 0);
  const ventas = (mon) => sum(mon, (d) => (d.tipo !== 'anticipo' ? d.totales?.total || 0 : 0));
  const abonos = (mon) => sum(mon, (d) => (d.tipo === 'anticipo' ? d.anticipo?.abono || 0 : 0));
  const saldos = (mon) => sum(mon, (d) => (d.tipo === 'anticipo' ? d.anticipo?.saldo || 0 : 0));
  const ultimo = localStorage.getItem(`agb.${ctx.modo}.ultimoRespaldo`);
  const tarjetas = [
    ['#/nuevo/venta-CO', '🇨🇴', 'Facturación Colombia', 'Factura, cotización, remisión o cuenta de cobro.'],
    ['#/nuevo/venta-EC', '🇪🇨', 'Ventas Ecuador', 'Factura, nota de venta o proforma, en USD o COP.'],
    ['#/nuevo/plantas', '🌱', 'Venta de plantas', 'Tomate Pietro, Eterei; franca o injertada; con trazabilidad.'],
    ['#/nuevo/anticipo', '🧾', 'Recibo de anticipo', 'Abono para plantulación, saldo y fechas de entrega.'],
    ['#/clientes', '👥', 'Clientes', `${clientes.length} registrados.`],
    ['#/historial', '🗂️', 'Historial', `${docs.length} documentos guardados.`],
  ];
  $('#main').innerHTML = `
    <section class="inicio">
      <div class="hero">
        <img src="img/logo-ui.png" alt="Logo Agrobiolquim" width="96" height="96">
        <div><h1>AGROBIOLQUIM</h1><p class="eslogan">Biotecnología agrícola avanzada</p><p>Facturación y plantulación para Colombia y Ecuador.</p></div>
      </div>
      <div class="tarjetas">${tarjetas.map(([h, i, t, d]) => `<a class="tarjeta" href="${h}"><span class="ic" aria-hidden="true">${i}</span><b>${t}</b><small>${esc(d)}</small></a>`).join('')}</div>
      <div class="resumen">
        <div class="caja"><h3>Próximos consecutivos</h3><p>Ventas: <b>N.º ${sigV}</b></p><p>Anticipos: <b>ANT-${sigA}</b></p></div>
        <div class="caja"><h3>Acumulado en COP</h3><p>Ventas: <b>${dinero(ventas('COP'), 'COP')}</b></p><p>Abonos recibidos: <b>${dinero(abonos('COP'), 'COP')}</b></p><p>Saldos de anticipos: <b>${dinero(saldos('COP'), 'COP')}</b></p></div>
        <div class="caja"><h3>Acumulado en USD</h3><p>Ventas: <b>${dinero(ventas('USD'), 'USD')}</b></p><p>Abonos recibidos: <b>${dinero(abonos('USD'), 'USD')}</b></p><p>Saldos de anticipos: <b>${dinero(saldos('USD'), 'USD')}</b></p></div>
      </div>
      <div class="nota-modo">${
        ctx.store.tipo === 'nube'
          ? '☁️ Sus datos se guardan en la nube y están disponibles desde cualquier dispositivo con su cuenta.'
          : `💻 Sus datos se guardan <b>solo en este navegador</b>. Para usarlos en otro dispositivo exporte un respaldo o active la nube (ver README). Último respaldo: <b>${ultimo ? fechaLarga(ultimo.slice(0, 10)) : 'nunca'}</b>. <a href="#/respaldos">Hacer respaldo</a>`
      }</div>
      <p class="nota-legal">Esta aplicación prepara documentos comerciales y PDF. No está conectada con la DIAN ni con el SRI: no emite facturas electrónicas, no genera CUFE ni claves de acceso.</p>
    </section>`;
}

/* ---------- Menú móvil ---------- */
function cerrarMenu() {
  document.body.classList.remove('menu-abierto');
  $('#menu-btn').setAttribute('aria-expanded', 'false');
}
$('#menu-btn').addEventListener('click', () => {
  const abierto = document.body.classList.toggle('menu-abierto');
  $('#menu-btn').setAttribute('aria-expanded', String(abierto));
});
document.addEventListener('click', (e) => {
  if (document.body.classList.contains('menu-abierto') && !e.target.closest('#nav, #menu-btn')) cerrarMenu();
});

/* ---------- Demostración ---------- */
$('#entrar-demo').addEventListener('click', () => {
  localStorage.setItem('agb.modo', 'demo');
  location.hash = '#/';
  location.reload();
});
$('#salir-demo').addEventListener('click', () => {
  localStorage.removeItem('agb.modo');
  location.hash = '#/';
  location.reload();
});

/* ---------- Inicio de sesión (solo con nube) ---------- */
function pantallaLogin() {
  return new Promise((listo) => {
    document.body.classList.add('sin-sesion');
    $('#main').innerHTML = `
      <section class="panel login">
        <img src="img/logo-ui.png" alt="Logo Agrobiolquim" width="88" height="88">
        <h1>Iniciar sesión</h1>
        <p>Ingrese con su cuenta para ver sus clientes y documentos desde cualquier dispositivo.</p>
        <form id="f-login" class="formulario">
          <label class="campo"><span>Correo</span><input type="email" name="correo" autocomplete="username" required></label>
          <label class="campo"><span>Contraseña</span><input type="password" name="clave" autocomplete="current-password" minlength="8" required></label>
          <div class="acciones"><button class="btn primario" name="accion" value="entrar">Entrar</button><button class="btn" name="accion" value="registrar">Crear cuenta</button></div>
          <button type="button" class="enlace" id="olvido">Olvidé mi contraseña</button>
          <p id="login-msg" class="error" role="alert"></p>
        </form>
      </section>`;
    const f = $('#f-login');
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const accion = e.submitter?.value || 'entrar';
      const correo = f.correo.value.trim();
      const clave = f.clave.value;
      $('#login-msg').textContent = '';
      try {
        if (accion === 'registrar') {
          const r = await ctx.store.registrar(correo, clave);
          if (!r.session) {
            $('#login-msg').textContent = 'Cuenta creada. Revise su correo para confirmarla y luego inicie sesión.';
            return;
          }
        } else await ctx.store.entrar(correo, clave);
        document.body.classList.remove('sin-sesion');
        listo();
      } catch (err) {
        $('#login-msg').textContent = /invalid/i.test(err.message) ? 'Correo o contraseña incorrectos.' : err.message;
      }
    });
    $('#olvido').addEventListener('click', async () => {
      const correo = f.correo.value.trim();
      if (!correo) return ($('#login-msg').textContent = 'Escriba su correo primero.');
      try {
        await ctx.store.recuperar(correo);
        $('#login-msg').textContent = 'Le enviamos un correo para restablecer la contraseña.';
      } catch (err) {
        $('#login-msg').textContent = err.message;
      }
    });
  });
}

async function arrancar() {
  if (ctx.modo === 'demo') {
    $('#banda-demo').hidden = false;
    document.body.classList.add('demo');
  }
  $('#modo').textContent = ctx.modo === 'demo' ? 'Demostración' : ctx.store.tipo === 'nube' ? 'Nube' : 'Este dispositivo';
  $('#entrar-demo').hidden = ctx.modo === 'demo';
  try {
    if (ctx.store.tipo === 'nube') {
      if (!(await ctx.store.sesion())) await pantallaLogin();
      $('#cerrar-sesion').hidden = false;
      $('#cerrar-sesion').onclick = async () => {
        await ctx.store.salir();
        location.reload();
      };
    }
    await ctx.store.init();
    await ctx.recargarConfig();
  } catch (e) {
    console.error(e);
    $('#main').innerHTML = `<section class="panel"><h1>No se pudo iniciar</h1><p class="error">${esc(e.message)}</p><p>Revise la conexión a internet o la configuración de la nube.</p></section>`;
    return;
  }
  window.addEventListener('hashchange', enrutar);
  enrutar();
}

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

arrancar().catch((e) => aviso(e.message, 'error'));
