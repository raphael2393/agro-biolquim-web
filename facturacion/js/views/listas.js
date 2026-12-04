/* Clientes y catálogo de productos. */
import { $, $$, modal, aviso, confirmar, campo, selector, vincular } from '../ui.js';
import { esc, normalizar, soloDigitos, clonar, dinero } from '../util.js';
import { TIPOS_ID, PAISES, IMPUESTOS, nombreImpuesto } from '../defaults.js';

/* ======================= CLIENTES ======================= */

export function buscarDuplicados(lista, c) {
  const id = soloDigitos(c.numId);
  const nom = normalizar(c.nombre);
  const porId = id ? lista.filter((x) => x.id !== c.id && soloDigitos(x.numId) === id) : [];
  const porNombre = nom ? lista.filter((x) => x.id !== c.id && normalizar(x.nombre) === nom && !porId.includes(x)) : [];
  return { porId, porNombre };
}

export function filtrarClientes(lista, q) {
  const n = normalizar(q);
  const d = soloDigitos(q);
  if (!n) return lista;
  return lista.filter((c) => normalizar(c.nombre).includes(n) || (d && soloDigitos(c.numId).includes(d)) || normalizar(c.ciudad).includes(n));
}

/** Formulario de cliente en ventana. Resuelve con el cliente guardado o null. */
export function editarCliente(ctx, cliente = {}, { pais } = {}) {
  return new Promise((ok) => {
    const c = clonar({ tipoId: pais === 'EC' ? 'CC' : 'CC', pais: pais || 'CO', ...cliente });
    let guardado = null;
    const m = modal(
      c.id ? 'Editar cliente' : 'Nuevo cliente',
      `<form class="formulario rejilla" novalidate>
        ${campo('Nombre o razón social', 'nombre', c.nombre, { req: true, clase: 'ancho', attrs: 'autocomplete="off"' })}
        ${selector('Tipo de identificación', 'tipoId', c.tipoId, TIPOS_ID)}
        ${campo('Número de identificación', 'numId', c.numId, { req: true, attrs: 'autocomplete="off"' })}
        ${campo('Celular', 'celular', c.celular, { tipo: 'tel', attrs: 'inputmode="tel"' })}
        ${campo('Correo', 'correo', c.correo, { tipo: 'email' })}
        ${campo('Dirección', 'direccion', c.direccion, { clase: 'ancho' })}
        ${campo('Ciudad', 'ciudad', c.ciudad)}
        ${campo('Departamento o provincia', 'region', c.region)}
        ${selector('País', 'pais', c.pais, Object.entries(PAISES).map(([id, nombre]) => ({ id, nombre })))}
        ${campo('Lugar de entrega', 'lugarEntrega', c.lugarEntrega)}
        <p class="error ancho" data-msg role="alert"></p>
        <div class="acciones ancho"><button type="button" class="btn" data-cerrar>Cancelar</button><button class="btn primario">Guardar cliente</button></div>
      </form>`,
      { alCerrar: () => ok(guardado) }
    );
    const form = m.el.querySelector('form');
    vincular(form, c);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const msg = form.querySelector('[data-msg]');
      c.nombre = (c.nombre || '').trim();
      c.numId = (c.numId || '').trim();
      if (!c.nombre) return (msg.textContent = 'Escriba el nombre o la razón social.');
      if (!c.numId) return (msg.textContent = 'Escriba el número de identificación.');
      if (c.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.correo)) return (msg.textContent = 'El correo no tiene un formato válido.');
      const lista = await ctx.store.list('clientes');
      const dup = buscarDuplicados(lista, c);
      if (dup.porId.length) return (msg.textContent = `Ya existe un cliente con la identificación ${c.numId}: ${dup.porId[0].nombre}. Búsquelo en la lista en lugar de crearlo de nuevo.`);
      if (dup.porNombre.length && !(await confirmar('Posible duplicado', `Ya hay un cliente llamado "${dup.porNombre[0].nombre}" (identificación ${dup.porNombre[0].numId}). ¿Guardar de todos modos?`, { si: 'Guardar' }))) return;
      try {
        guardado = await ctx.store.save('clientes', c);
        aviso('Cliente guardado.');
        m.cerrar(guardado);
      } catch (err) {
        msg.textContent = err.message;
      }
    });
  });
}

export async function vistaClientes(ctx) {
  const main = $('#main');
  let q = '';
  const pintar = async () => {
    const lista = (await ctx.store.list('clientes')).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    const vis = filtrarClientes(lista, q);
    $('#lista-clientes').innerHTML = vis.length
      ? vis
          .map(
            (c) => `<article class="fila-card">
        <div><b>${esc(c.nombre)}</b><small>${esc(TIPOS_ID.find((t) => t.id === c.tipoId)?.nombre || c.tipoId)} ${esc(c.numId)} · ${esc(PAISES[c.pais] || '')}</small>
        <small>${esc([c.celular, c.correo].filter(Boolean).join(' · '))}</small><small>${esc([c.direccion, c.ciudad, c.region].filter(Boolean).join(', '))}</small></div>
        <div class="acciones-fila"><button class="btn chico" data-editar="${c.id}">Editar</button><button class="btn chico peligro-suave" data-borrar="${c.id}">Eliminar</button></div>
      </article>`
          )
          .join('')
      : `<p class="vacio">${lista.length ? 'Ningún cliente coincide con la búsqueda.' : 'Aún no hay clientes. Cree el primero.'}</p>`;
    $('#cuenta-clientes').textContent = `${vis.length} de ${lista.length}`;
  };
  main.innerHTML = `<section class="panel">
    <div class="titulo-fila"><h1>Clientes</h1><button class="btn primario" id="nuevo-cliente">+ Nuevo cliente</button></div>
    <label class="buscador"><span class="sr">Buscar cliente</span><input type="search" id="q-clientes" placeholder="Buscar por nombre o identificación…" autocomplete="off"></label>
    <p class="muted">Mostrando <span id="cuenta-clientes"></span></p>
    <div id="lista-clientes" class="lista"></div>
  </section>`;
  $('#q-clientes').addEventListener('input', (e) => {
    q = e.target.value;
    pintar();
  });
  $('#nuevo-cliente').onclick = async () => (await editarCliente(ctx)) && pintar();
  $('#lista-clientes').addEventListener('click', async (e) => {
    const ed = e.target.closest('[data-editar]');
    const bo = e.target.closest('[data-borrar]');
    if (ed) {
      const c = await ctx.store.get('clientes', ed.dataset.editar);
      if (await editarCliente(ctx, c)) pintar();
    }
    if (bo) {
      const c = await ctx.store.get('clientes', bo.dataset.borrar);
      if (await confirmar('Eliminar cliente', `¿Eliminar a "${c.nombre}"? Los documentos ya emitidos conservan sus datos.`, { si: 'Eliminar', peligro: true })) {
        await ctx.store.remove('clientes', c.id);
        aviso('Cliente eliminado.');
        pintar();
      }
    }
  });
  await pintar();
}

/** Selector de cliente para los documentos. */
export function selectorCliente(ctx, cont, { pais, valor, alElegir }) {
  const pintarElegido = (c) => {
    cont.innerHTML = c
      ? `<div class="cliente-elegido"><div><b>${esc(c.nombre)}</b><small>${esc(TIPOS_ID.find((t) => t.id === c.tipoId)?.nombre || '')} ${esc(c.numId)}</small><small>${esc([c.celular, c.ciudad, c.lugarEntrega].filter(Boolean).join(' · '))}</small></div>
         <div class="acciones-fila"><button type="button" class="btn chico" data-cambiar>Cambiar</button>${c.id ? '<button type="button" class="btn chico" data-act>Actualizar datos</button>' : ''}</div></div>`
      : `<div class="buscador-cliente">
          <input type="search" placeholder="Buscar cliente por nombre o identificación…" data-q autocomplete="off" aria-label="Buscar cliente">
          <button type="button" class="btn" data-nuevo>+ Nuevo cliente</button>
          <div class="sugerencias" data-sug role="listbox"></div></div>`;
    if (!c) {
      const inp = cont.querySelector('[data-q]');
      const sug = cont.querySelector('[data-sug]');
      const buscar = async () => {
        const lista = await ctx.store.list('clientes');
        const res = filtrarClientes(lista, inp.value).slice(0, 8);
        sug.innerHTML = res.length
          ? res.map((x) => `<button type="button" role="option" data-id="${x.id}"><b>${esc(x.nombre)}</b> <small>${esc(x.numId)} · ${esc(x.ciudad || '')}</small></button>`).join('')
          : `<p class="muted">${lista.length ? 'Sin coincidencias.' : 'No hay clientes registrados.'} Use “Nuevo cliente”.</p>`;
      };
      inp.addEventListener('input', buscar);
      inp.addEventListener('focus', buscar);
      sug.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-id]');
        if (!b) return;
        const x = await ctx.store.get('clientes', b.dataset.id);
        alElegir(x);
        pintarElegido(x);
      });
      cont.querySelector('[data-nuevo]').onclick = async () => {
        const x = await editarCliente(ctx, { nombre: inp.value && !/^\d+$/.test(inp.value) ? inp.value : '', numId: /^\d+$/.test(inp.value) ? inp.value : '' }, { pais });
        if (x) {
          alElegir(x);
          pintarElegido(x);
        }
      };
    } else {
      cont.querySelector('[data-cambiar]').onclick = () => {
        alElegir(null);
        pintarElegido(null);
        cont.querySelector('[data-q]')?.focus();
      };
      const act = cont.querySelector('[data-act]');
      if (act)
        act.onclick = async () => {
          const actual = (await ctx.store.get('clientes', c.id)) || c;
          const x = await editarCliente(ctx, actual);
          if (x) {
            alElegir(x);
            pintarElegido(x);
          }
        };
    }
  };
  pintarElegido(valor);
}

/* ======================= PRODUCTOS ======================= */

const CLAVES_PRECIO = [
  ['CO-COP', 'Colombia — precio en COP'],
  ['CO-USD', 'Colombia — precio en USD'],
  ['EC-USD', 'Ecuador — precio en USD'],
  ['EC-COP', 'Ecuador — precio en COP'],
];

export function editarProducto(ctx, producto = {}) {
  return new Promise((ok) => {
    const p = clonar({
      tipo: 'producto',
      activo: true,
      precios: {},
      impuesto: { CO: { tipo: 'pendiente', tarifa: 0 }, EC: { tipo: 'pendiente', tarifa: 0 } },
      ...producto,
    });
    let guardado = null;
    const imp = (pais) => `
      <fieldset class="ancho"><legend>Impuesto en ${PAISES[pais]}</legend><div class="rejilla">
        ${selector('Tratamiento', `impuesto.${pais}.tipo`, p.impuesto[pais].tipo, IMPUESTOS[pais])}
        ${campo('Tarifa de IVA (%)', `impuesto.${pais}.tarifa`, p.impuesto[pais].tarifa || '', { tipo: 'number', ayuda: 'Solo para productos gravados. Verifique la tarifa vigente.', attrs: `data-tarifa="${pais}"` })}
      </div></fieldset>`;
    const m = modal(
      p.id ? 'Editar producto o servicio' : 'Nuevo producto o servicio',
      `<form class="formulario rejilla" novalidate>
        ${campo('Nombre', 'nombre', p.nombre, { req: true, clase: 'ancho' })}
        ${campo('Presentación', 'presentacion', p.presentacion, { ayuda: 'Ej.: 1 L, 4 L, 25 kg, bandeja de 128' })}
        ${selector('Tipo', 'tipo', p.tipo, [{ id: 'producto', nombre: 'Producto' }, { id: 'servicio', nombre: 'Servicio' }])}
        <fieldset class="ancho"><legend>Precios (cada uno por separado; no se convierten entre monedas)</legend><div class="rejilla">
          ${CLAVES_PRECIO.map(([k, l]) => campo(l, `precios.${k}`, p.precios[k] ?? '', { tipo: 'number', ayuda: 'Vacío = sin precio registrado' })).join('')}
        </div></fieldset>
        ${imp('CO')}${imp('EC')}
        <label class="campo chequeo ancho"><input type="checkbox" data-k="activo" ${p.activo !== false ? 'checked' : ''}> <span>Activo (aparece al elaborar documentos)</span></label>
        <p class="error ancho" data-msg role="alert"></p>
        <div class="acciones ancho"><button type="button" class="btn" data-cerrar>Cancelar</button><button class="btn primario">Guardar</button></div>
      </form>`,
      { ancho: 720, alCerrar: () => ok(guardado) }
    );
    const form = m.el.querySelector('form');
    const tarifas = () => {
      for (const pais of ['CO', 'EC']) {
        const inp = form.querySelector(`[data-tarifa="${pais}"]`);
        inp.disabled = p.impuesto[pais].tipo !== 'gravado';
        if (inp.disabled) inp.value = '';
      }
    };
    vincular(form, p, (k) => k.endsWith('.tipo') && tarifas());
    tarifas();
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const msg = form.querySelector('[data-msg]');
      p.nombre = (p.nombre || '').trim();
      if (!p.nombre) return (msg.textContent = 'Escriba el nombre del producto.');
      for (const [k] of CLAVES_PRECIO) p.precios[k] = p.precios[k] === '' || p.precios[k] == null ? null : Number(p.precios[k]);
      for (const pais of ['CO', 'EC']) {
        const i = p.impuesto[pais];
        if (i.tipo === 'gravado' && !(Number(i.tarifa) > 0)) return (msg.textContent = `Indique la tarifa de IVA para ${PAISES[pais]} o cambie el tratamiento.`);
        if (i.tipo !== 'gravado') i.tarifa = 0;
      }
      const lista = await ctx.store.list('productos');
      const dup = lista.find((x) => x.id !== p.id && normalizar(x.nombre) === normalizar(p.nombre) && normalizar(x.presentacion) === normalizar(p.presentacion));
      if (dup) return (msg.textContent = 'Ya existe un producto con ese nombre y presentación.');
      guardado = await ctx.store.save('productos', p);
      aviso('Producto guardado.');
      m.cerrar();
    });
  });
}

export async function vistaProductos(ctx) {
  const main = $('#main');
  const pintar = async () => {
    const lista = (await ctx.store.list('productos')).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    const precio = (p, k) => (p.precios?.[k] != null ? dinero(p.precios[k], k.slice(3)) : '<span class="muted">—</span>');
    $('#lista-productos').innerHTML = lista.length
      ? `<div class="tabla-wrap"><table class="tabla"><thead><tr><th>Producto</th><th>Presentación</th><th>CO · COP</th><th>CO · USD</th><th>EC · USD</th><th>EC · COP</th><th>IVA Colombia</th><th>IVA Ecuador</th><th></th></tr></thead><tbody>
        ${lista
          .map(
            (p) => `<tr class="${p.activo === false ? 'inactivo' : ''}"><td data-h="Producto"><b>${esc(p.nombre)}</b>${p.tipo === 'servicio' ? ' <small class="chip">servicio</small>' : ''}${p.activo === false ? ' <small class="chip">inactivo</small>' : ''}</td><td data-h="Presentación">${esc(p.presentacion || '—')}</td>
          <td data-h="CO · COP">${precio(p, 'CO-COP')}</td><td data-h="CO · USD">${precio(p, 'CO-USD')}</td><td data-h="EC · USD">${precio(p, 'EC-USD')}</td><td data-h="EC · COP">${precio(p, 'EC-COP')}</td>
          <td data-h="IVA Colombia">${esc(nombreImpuesto('CO', p.impuesto?.CO?.tipo).split(' (')[0])}${p.impuesto?.CO?.tipo === 'gravado' ? ' ' + p.impuesto.CO.tarifa + ' %' : ''}</td>
          <td data-h="IVA Ecuador">${esc(nombreImpuesto('EC', p.impuesto?.EC?.tipo).split(' (')[0])}${p.impuesto?.EC?.tipo === 'gravado' ? ' ' + p.impuesto.EC.tarifa + ' %' : ''}</td>
          <td class="acciones-fila"><button class="btn chico" data-editar="${p.id}">Editar</button><button class="btn chico peligro-suave" data-borrar="${p.id}">Eliminar</button></td></tr>`
          )
          .join('')}</tbody></table></div>`
      : '<p class="vacio">No hay productos.</p>';
  };
  main.innerHTML = `<section class="panel">
    <div class="titulo-fila"><h1>Catálogo de productos</h1><button class="btn primario" id="nuevo-producto">+ Nuevo producto o servicio</button></div>
    <p class="muted">Los precios de Colombia y Ecuador se registran por separado y nunca se convierten entre monedas. El tratamiento de IVA se define producto por producto; “Por definir” no calcula IVA.</p>
    <div id="lista-productos"></div>
  </section>`;
  $('#nuevo-producto').onclick = async () => (await editarProducto(ctx)) && pintar();
  $('#lista-productos').addEventListener('click', async (e) => {
    const ed = e.target.closest('[data-editar]');
    const bo = e.target.closest('[data-borrar]');
    if (ed && (await editarProducto(ctx, await ctx.store.get('productos', ed.dataset.editar)))) pintar();
    if (bo) {
      const p = await ctx.store.get('productos', bo.dataset.borrar);
      if (await confirmar('Eliminar producto', `¿Eliminar "${p.nombre}"? Los documentos ya emitidos no cambian.`, { si: 'Eliminar', peligro: true })) {
        await ctx.store.remove('productos', p.id);
        pintar();
      }
    }
  });
  await pintar();
}
