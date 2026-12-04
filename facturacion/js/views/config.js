/* Configuración de la empresa por país y respaldos. */
import { $, $$, aviso, confirmar, campo, area, selector, vincular, descargarArchivo } from '../ui.js';
import { esc, clonar, hoyISO, fechaLarga } from '../util.js';
import { REGIMENES_EC } from '../defaults.js';
import { validarRespaldo } from '../store.js';

export async function vistaConfiguracion(ctx) {
  const c = clonar(await ctx.recargarConfig());
  const ej = (perfil, k) => !!c.anticipo[perfil].ejemplos?.[k];
  const pintar = () => {
    $('#form-config').innerHTML = `
    <fieldset id="cfg-co"><legend>🇨🇴 Colombia — documentos de venta</legend><div class="rejilla">
      ${campo('Marca', 'co.marca', c.co.marca)}
      ${campo('Razón social / nombre legal', 'co.razonSocial', c.co.razonSocial)}
      ${campo('NIT', 'co.nit', c.co.nit)}
      ${campo('Dirección exacta', 'co.direccion', c.co.direccion)}
      ${campo('Ciudad', 'co.ciudad', c.co.ciudad)}
      ${campo('Departamento', 'co.departamento', c.co.departamento)}
      ${campo('Teléfono de contacto', 'co.telefono', c.co.telefono, { tipo: 'tel' })}
      ${campo('Correo', 'co.correo', c.co.correo, { tipo: 'email' })}
      ${campo('Vendedor', 'co.vendedor', c.co.vendedor)}
      ${campo('Régimen tributario', 'co.regimen', c.co.regimen, { ayuda: 'Según el RUT. Ej.: responsable de IVA, régimen simple.' })}
      ${campo('Responsabilidades (RUT)', 'co.responsabilidades', c.co.responsabilidades)}
      ${campo('Resolución de facturación', 'co.resolucion', c.co.resolucion, { ayuda: 'Solo si existe una resolución real de la DIAN.' })}
    </div></fieldset>

    <fieldset id="cfg-ec"><legend>🇪🇨 Ecuador — documentos de venta</legend><div class="rejilla">
      ${campo('Emisor', 'ec.emisor', c.ec.emisor)}
      ${campo('Nombre legal / razón social', 'ec.razonSocial', c.ec.razonSocial)}
      ${campo('RUC', 'ec.ruc', c.ec.ruc)}
      ${campo('Dirección', 'ec.direccion', c.ec.direccion)}
      ${campo('Ciudad', 'ec.ciudad', c.ec.ciudad)}
      ${campo('Provincia', 'ec.provincia', c.ec.provincia)}
      ${campo('Correo', 'ec.correo', c.ec.correo, { tipo: 'email' })}
      ${campo('Teléfonos de contacto', 'ec.telefonos', c.ec.telefonos)}
      ${selector('Régimen tributario', 'ec.regimen', c.ec.regimen, REGIMENES_EC, { ayuda: 'Define si corresponde factura o nota de venta. Confírmelo con el SRI.' })}
      ${selector('Obligado a llevar contabilidad', 'ec.obligadoContabilidad', c.ec.obligadoContabilidad, [{ id: '', nombre: 'Sin indicar' }, 'SÍ', 'NO'])}
      ${campo('Establecimiento', 'ec.establecimiento', c.ec.establecimiento, { attrs: 'inputmode="numeric" maxlength="3"' })}
      ${campo('Punto de emisión', 'ec.puntoEmision', c.ec.puntoEmision, { attrs: 'inputmode="numeric" maxlength="3"' })}
      ${campo('Vendedor', 'ec.vendedor', c.ec.vendedor)}
    </div></fieldset>

    ${['EC', 'CO']
      .map(
        (p) => `<fieldset id="cfg-ant-${p}"><legend>${p === 'EC' ? '🇪🇨' : '🇨🇴'} Recibos de anticipo — perfil ${p === 'EC' ? 'Ecuador' : 'Colombia'}</legend>
      <p class="muted">Estos datos no cambian al elegir pesos o dólares en el recibo.</p><div class="rejilla">
      ${campo('Recibe el anticipo', `anticipo.${p}.receptor`, c.anticipo[p].receptor)}
      ${campo('Identificación de quien recibe', `anticipo.${p}.identificacion`, c.anticipo[p].identificacion)}
      ${campo('Ubicación', `anticipo.${p}.ubicacion`, c.anticipo[p].ubicacion)}
      ${campo('Dirección', `anticipo.${p}.direccion`, c.anticipo[p].direccion, { ejemplo: ej(p, 'direccion') })}
      ${campo('Contactos', `anticipo.${p}.telefonos`, c.anticipo[p].telefonos)}
      ${campo('Ingeniero encargado', `anticipo.${p}.ingeniero`, c.anticipo[p].ingeniero)}
      ${ej(p, 'direccion') ? `<label class="campo chequeo ancho"><input type="checkbox" data-confirmar="${p}"> <span>La dirección “${esc(c.anticipo[p].direccion)}” es real (quitar la marca de ejemplo)</span></label>` : ''}
      </div></fieldset>`
      )
      .join('')}

    <fieldset id="cfg-plazos"><legend>🌱 Plazos de entrega (días calendario)</legend><div class="rejilla">
      ${campo('Franca de un eje', 'plazos.franca1', c.plazos.franca1, { tipo: 'number', attrs: 'step="1"' })}
      ${campo('Franca de doble eje', 'plazos.franca2', c.plazos.franca2, { tipo: 'number', attrs: 'step="1"' })}
      ${campo('Injertada', 'plazos.injertada', c.plazos.injertada, { tipo: 'number', attrs: 'step="1"' })}
      ${area('Condiciones predeterminadas del recibo de anticipo', 'condicionesAnticipo', c.condicionesAnticipo, { clase: 'ancho', filas: 3 })}
    </div></fieldset>`;
  };

  $('#main').innerHTML = `<section class="panel">
    <div class="titulo-fila"><h1>Configuración de la empresa por país</h1></div>
    <p class="muted">Los cambios se aplican a los documentos nuevos. Los documentos guardados conservan los datos con que se emitieron.</p>
    <nav class="saltos"><a href="#cfg-co">Colombia</a><a href="#cfg-ec">Ecuador</a><a href="#cfg-ant-EC">Anticipo Ecuador</a><a href="#cfg-ant-CO">Anticipo Colombia</a><a href="#cfg-plazos">Plazos</a></nav>
    <form id="form-config" class="formulario" novalidate></form>
    <div class="barra-guardar"><div class="resumen-total" id="cfg-estado">Sin cambios</div><div class="acciones"><button class="btn primario" id="cfg-guardar">Guardar configuración</button></div></div>
  </section>`;
  pintar();
  const form = $('#form-config');
  form.addEventListener('click', (e) => {
    const a = e.target.closest('.saltos a');
    if (a) e.preventDefault();
  });
  $$('.saltos a').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    document.querySelector(a.getAttribute('href'))?.scrollIntoView({ behavior: 'smooth' });
  }));
  vincular(form, c, (k) => {
    const m = k.match(/^anticipo\.(EC|CO)\.(\w+)$/);
    if (m && c.anticipo[m[1]].ejemplos?.[m[2]]) c.anticipo[m[1]].ejemplos[m[2]] = false; // al escribir un dato real deja de ser ejemplo
    $('#cfg-estado').textContent = 'Cambios sin guardar';
  });
  form.addEventListener('change', (e) => {
    const p = e.target.dataset?.confirmar;
    if (p) {
      c.anticipo[p].ejemplos.direccion = !e.target.checked;
      $('#cfg-estado').textContent = 'Cambios sin guardar';
    }
  });
  $('#cfg-guardar').onclick = async () => {
    for (const k of ['franca1', 'franca2', 'injertada']) {
      const v = Number(c.plazos[k]);
      if (!Number.isInteger(v) || v < 1 || v > 365) return aviso('Los plazos deben ser números enteros de días (1 a 365).', 'error');
      c.plazos[k] = v;
    }
    await ctx.store.saveConfig(c);
    await ctx.recargarConfig();
    $('#cfg-estado').textContent = 'Guardado';
    aviso('Configuración guardada.');
    pintar();
  };
}

/* ======================= RESPALDOS ======================= */

export async function vistaRespaldos(ctx) {
  const ultimo = localStorage.getItem(`agb.${ctx.modo}.ultimoRespaldo`);
  const local = ctx.store.tipo === 'local';
  $('#main').innerHTML = `<section class="panel">
    <h1>Respaldos</h1>
    ${ctx.modo === 'demo' ? '<p class="aviso-demo">Está en la vista de demostración: estos respaldos contienen solo datos ficticios.</p>' : ''}
    <div class="resumen">
      <div class="caja"><h3>Exportar respaldo</h3>
        <p>Descarga un archivo con clientes, productos, documentos, configuración y consecutivos.</p>
        <p class="muted">Último respaldo desde este navegador: <b>${ultimo ? fechaLarga(ultimo.slice(0, 10)) : 'nunca'}</b></p>
        <button class="btn primario" id="exportar">⬇ Descargar respaldo</button></div>
      <div class="caja"><h3>Restaurar respaldo</h3>
        <p>Elija un archivo de respaldo de Agrobiolquim (.json).</p>
        <input type="file" id="archivo" accept="application/json,.json">
        <div id="previa"></div></div>
    </div>
    ${local ? '<p class="nota-modo">💡 Sus datos están solo en este navegador. Si borra los datos del navegador o cambia de equipo, los perderá si no tiene un respaldo. Guarde el archivo en un lugar seguro (correo, Drive) o active la versión en la nube.</p>' : '<p class="nota-modo">☁️ Sus datos están en la nube. Este respaldo es una copia adicional bajo su control.</p>'}
    ${ctx.modo === 'demo' ? '<button class="btn peligro-suave" id="reiniciar-demo">Reiniciar la demostración</button>' : ''}
  </section>`;

  $('#exportar').onclick = async () => {
    const data = await ctx.store.exportAll();
    descargarArchivo(`agrobiolquim-respaldo${ctx.modo === 'demo' ? '-DEMO' : ''}-${hoyISO()}.json`, JSON.stringify(data, null, 1));
    localStorage.setItem(`agb.${ctx.modo}.ultimoRespaldo`, new Date().toISOString());
    aviso('Respaldo descargado.');
  };

  $('#archivo').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const previa = $('#previa');
    let data;
    try {
      data = validarRespaldo(JSON.parse(await file.text()));
    } catch (err) {
      previa.innerHTML = `<p class="error">${esc(err instanceof SyntaxError ? 'El archivo no es un JSON válido.' : err.message)}</p>`;
      return;
    }
    if (data.espacio === 'demo' && ctx.modo !== 'demo') {
      previa.innerHTML = '<p class="error">Este respaldo es de la vista de demostración y no se puede restaurar sobre los datos reales.</p>';
      return;
    }
    previa.innerHTML = `<p>Respaldo del <b>${fechaLarga(String(data.exportado).slice(0, 10))}</b>: ${data.clientes?.length || 0} clientes, ${data.productos?.length || 0} productos, ${data.documentos?.length || 0} documentos.</p>
      <div class="acciones"><button class="btn" id="combinar">Combinar con los datos actuales</button>${local ? '<button class="btn peligro" id="reemplazar">Reemplazar todo</button>' : ''}</div>`;
    const hacer = async (reemplazar) => {
      const msg = reemplazar ? 'Se borrarán los datos actuales de este navegador y se cargarán los del respaldo. ¿Continuar?' : 'Se agregarán y actualizarán los registros del respaldo. ¿Continuar?';
      if (!(await confirmar('Restaurar respaldo', msg, { si: 'Restaurar', peligro: reemplazar }))) return;
      try {
        await ctx.store.importAll(data, { reemplazar });
        await ctx.recargarConfig();
        aviso('Respaldo restaurado.');
        ctx.ir('#/historial');
      } catch (err) {
        aviso(err.message, 'error');
      }
    };
    $('#combinar').onclick = () => hacer(false);
    const r = $('#reemplazar');
    if (r) r.onclick = () => hacer(true);
  };

  const rd = $('#reiniciar-demo');
  if (rd)
    rd.onclick = async () => {
      if (await confirmar('Reiniciar demostración', 'Se borrarán solo los datos de demostración.', { si: 'Reiniciar' })) {
        await ctx.store.reiniciar();
        await ctx.recargarConfig();
        aviso('Demostración reiniciada.');
        ctx.ir('#/');
      }
    };
}
