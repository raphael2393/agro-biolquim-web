import test from 'node:test';
import assert from 'node:assert/strict';
import { analizar, formular, alternativasFormula } from '../js/motor.js';
import { claseTextural } from '../js/rangos.js';
import { CULTIVOS } from '../js/cultivos.js';
import { FUTURECO, catalogoFutureco } from '../js/futureco.js';

const base = (suelo, extra = {}) => ({ datos: { cultivo: 'maiz', rend: 8, area: 1, metodo: 'olsen', ...extra }, suelo, foliar: extra.foliar || {} });

test('todos los cultivos tienen datos completos y rangos ordenados', () => {
  for (const c of CULTIVOS) {
    for (const n of ['N', 'P', 'K', 'Mg', 'Ca', 'S']) assert.ok(c.base[n] >= 0, `${c.id} base ${n}`);
    for (const [n, [a, b]] of Object.entries(c.foliar)) assert.ok(a < b, `${c.id} ${n}`);
    const suma = (k) => c.fr.reduce((t, a) => t + a[k], 0);
    for (const k of ['N', 'P', 'K', 'O']) assert.ok(Math.abs(suma(k) - 100) < 0.01, `${c.id} reparto ${k} = ${suma(k)}`);
  }
});

test('clase textural USDA', () => {
  assert.equal(claseTextural(40, 20), 'Franco');
  assert.equal(claseTextural(90, 5), 'Arenoso');
  assert.equal(claseTextural(20, 50), 'Arcilloso');
  assert.equal(claseTextural(65, 10), 'Franco arenoso');
});

test('encalado por Cochrane con aluminio tóxico', () => {
  const r = analizar(base({ ph: 4.8, al: 2, ca: 1, mg: 0.3, k: 0.2 }));
  const cal = r.enmiendas.lista.find((e) => e.tipo === 'cal');
  // 1,8 × (2 − 0,2 × 3,3) + (2 − 1,3) = 3,112 cmol → 3,11 t CaCO3 (20 cm, Da 1,25 → ×1,25) / PRNT 0,95 (dolomita por Mg bajo)
  assert.ok(cal, 'debe recomendar cal');
  assert.match(cal.producto, /dolomita/i);
  assert.ok(Math.abs(cal.tha - (3.112 * 1.25) / 0.95) < 0.15, `t/ha ${cal.tha}`);
});

test('sin cal cuando el Al está dentro de lo tolerado', () => {
  const r = analizar(base({ ph: 5.6, al: 0.1, ca: 6, mg: 1.5, k: 0.4 }));
  assert.equal(r.enmiendas.lista.filter((e) => e.tipo === 'cal').length, 0);
});

test('corrige solas las unidades confundidas y avisa (ya no deja el análisis como dudoso)', () => {
  const r = analizar(base({ ph: 6, k: 150, ca: 5, mg: 1 }, { foliar: { N: 32, Zn: 0.002 } }));
  assert.equal(r.calidad.filter((a) => a.tipo === 'error').length, 0);
  const av = r.calidad.filter((a) => a.tipo === 'aviso').map((a) => a.texto).join(' ');
  assert.match(av, /Potasio 150 venía en ppm/); assert.match(av, /g\/kg/); assert.match(av, /Zinc/);
  assert.equal(r.suelo.filas.find((f) => f.clave === 'k').valor, 0.38);
  assert.ok(!r.resumen.some((x) => /dudos|revise/i.test(x)));
});

test('papa: fertilización por labor (siembra, retape 30 d, alzada de tierra 60 d, aporque 120 d)', () => {
  const r = analizar({ datos: { cultivo: 'papa', rend: 30, area: 2, pais: 'Ecuador', inicio: '2027-01-10' }, suelo: { ph: 5.4, mo: 6, p: 10, k: 0.2, ca: 4, mg: 0.9, al: 0.4 }, foliar: {} });
  assert.deepEqual(r.plan.map((a) => a.dia), [0, 30, 60, 120]);
  assert.match(r.plan[1].etapa, /Retape/); assert.match(r.plan[2].etapa, /Alzada de tierra/); assert.match(r.plan[3].etapa, /Aporque/);
  const ev = r.calendario.eventos.filter((e) => e.tipo === 'suelo');
  assert.deepEqual(ev.map((e) => e.fecha), ['2027-01-10', '2027-02-09', '2027-03-11', '2027-05-10']);
});

test('papa: sanidad con desinfección de semilla, productos Agro Biolquim y moléculas por país', () => {
  const datos = { cultivo: 'papa', rend: 30, area: 1, inicio: '2027-01-10' };
  const ec = analizar({ datos: { ...datos, pais: 'Ecuador' }, suelo: { ph: 5.5 }, foliar: {} }).sanidad;
  const co = analizar({ datos: { ...datos, pais: 'Colombia' }, suelo: { ph: 5.5 }, foliar: {} }).sanidad;
  assert.deepEqual(ec.plagas.map((p) => p.id), ['spongospora', 'rhizoctonia', 'nematodos', 'lancha', 'gusano_blanco', 'tecia']);
  assert.match(ec.etapas[0].labor, /Desinfección de semilla/);
  const todo = JSON.stringify(ec);
  for (const m of ['Fluazinam', 'Pencycuron', 'Fluopyram', 'Baculovirus', 'Clorantraniliprol', 'feromona']) assert.ok(todo.includes(m), m);
  for (const id of ['luffy', 'lorfos', 'incipio', 'rafaga', 'tierra-diatomeas']) assert.ok(ec.etapas.some((e) => e.opciones.some((x) => x.origen === 'abq' && x.id === id)), id);
  assert.ok(ec.etapas[0].opciones.find((q) => q.id === 'fluazinam').mejor, 'fluazinam es lo mejor para Spongospora');
  assert.match(JSON.stringify(co), /Matapol/); assert.match(co.registro, /ICA/); assert.match(ec.registro, /Agrocalidad/);
  assert.equal(analizar(base({ ph: 6 }, { cultivo: 'cacao' })).sanidad, null, 'cultivos sin programa no lo muestran');
});

test('sanidad: en cada labor van primero las mejores opciones, sean o no de Agro Biolquim', () => {
  for (const cultivo of ['papa', 'maiz', 'maiz_suave', 'tomate', 'tomate_inv', 'aguacate', 'mango', 'tomate_arbol', 'granadilla']) {
    const S = analizar({ datos: { cultivo, rend: 10, area: 1 }, suelo: { ph: 6 }, foliar: {} }).sanidad;
    assert.ok(S, cultivo);
    for (const e of S.etapas) {
      const k = e.opciones.findIndex((x) => !x.mejor);
      if (k >= 0) assert.ok(e.opciones.slice(k).every((x) => !x.mejor), `${cultivo} · ${e.labor}: una «mejor» quedó detrás de una alternativa`);
      if (e.opciones.length) assert.ok(e.opciones[0].mejor, `${cultivo} · ${e.labor}: sin mejor opción`);
      for (const x of e.opciones) assert.ok(x.origen === 'mercado' ? x.m && x.ej : x.nombre && x.dosis, `${cultivo} · ${x.id}`);
    }
  }
});

test('maíz: cogollero con umbral, tratamiento de semilla, foliares en V8 y floración, bodega', () => {
  const S = analizar(base({ ph: 5.2, k: 0.1, al: 1.5, ca: 1, mg: 0.3, zn: 0.5 })).sanidad;
  assert.equal(S.titulo, 'Maíz');
  assert.deepEqual(S.plagas.map((p) => p.id), ['cogollero', 'suelo', 'chicharrita', 'foliares', 'bodega']);
  const t = JSON.stringify(S);
  for (const m of ['20% de plantas con daño fresco', 'Tiametoxam', 'Fludioxonil + metalaxil-M', 'Fluxapyroxad', 'Pyrazol Pro', 'Lorfos', 'Fosfina']) assert.ok(t.includes(m), m);
  assert.ok(S.alertas.some((a) => /pudrición de tallo/.test(a)), 'K bajo → pudrición de tallo');
  assert.ok(S.alertas.some((a) => /Aluminio tóxico/.test(a)));
  assert.ok(S.alertas.some((a) => /Zinc bajo/.test(a)));
});

test('tomate bajo invernadero: Tuta, mosca blanca, hongos y la pudrición apical según el análisis', () => {
  const R = analizar({ datos: { cultivo: 'tomate_inv', rend: 150, area: 0.2, pais: 'Colombia' }, suelo: { ph: 5.6, ca: 2, k: 1.2, mg: 1, ce: 3.4, b: 0.2 }, foliar: { N: 5.8 } });
  const S = R.sanidad;
  assert.equal(S.titulo, 'Tomate bajo invernadero');
  const t = JSON.stringify(S);
  for (const m of ['Tuta absoluta', 'Ciantraniliprol', 'Spirotetramat', 'Oxatiapiprolina', 'Ciprodinil + fludioxonil', 'Injerto', 'Bakteryn-Cu', 'Jelfer']) assert.ok(t.includes(m), m);
  const tizon = S.etapas.find((e) => /Llenado/.test(e.labor)).opciones[0];
  assert.equal(tizon.id, 'zorvec'); assert.ok(tizon.mejor);
  const a = S.alertas.join(' ');
  for (const m of ['pudrición apical', 'CE de 3,4', 'Fusarium', 'Nitrógeno alto', 'Boro bajo']) assert.ok(a.includes(m), m);
  assert.ok(R.calendario.eventos.some((e) => e.tipo === 'sanidad' && e.dias === -20));
});

test('ppm se convierten a cmol/kg', () => {
  const r = analizar({ ...base({ ph: 6, k: 195.5, ca: 1002, mg: 243.2 }), unidades: { k: 'ppm', ca: 'ppm', mg: 'ppm' } });
  const k = r.suelo.filas.find((f) => f.clave === 'k');
  assert.equal(k.valor, 0.5);
  assert.equal(r.suelo.filas.find((f) => f.clave === 'ca').valor, 5);
});

test('el nivel del suelo cambia la dosis de P y K', () => {
  const bajo = analizar(base({ ph: 6.2, p: 4, k: 0.08 })).necesidad.kg;
  const alto = analizar(base({ ph: 6.2, p: 60, k: 1.2 })).necesidad.kg;
  assert.ok(bajo.P > alto.P * 3); assert.ok(bajo.K > alto.K * 3);
});

test('cultivo sensible al cloro usa sulfato de potasio', () => {
  const r = analizar({ datos: { cultivo: 'papa', rend: 30, area: 1 }, suelo: { ph: 5.8, k: 0.15 }, foliar: {} });
  assert.ok(r.formula.productos.some((p) => p.id === 'k2so4'));
  assert.ok(!r.formula.productos.some((p) => p.id === 'kcl'));
});

test('la formulación entrega lo pedido', () => {
  const nec = { N: 150, P: 60, K: 90, Mg: 30, Ca: 0, S: 20 };
  const f = formular(nec, { c: { cl: false, ce: null }, s: { ph: 6 }, op: {} });
  for (const k of ['P', 'K', 'Mg', 'S']) assert.ok(f.real[k] >= nec[k] - 3, `${k} ${f.real[k]}`);
  assert.ok(Math.abs(f.real.N - nec.N) <= 5, `N ${f.real.N}`);
});

test('el reparto por etapas suma el total de cada producto', () => {
  const r = analizar(base({ ph: 6, p: 8, k: 0.15, mg: 0.5, s: 6 }, { dens: 60000 }));
  for (const p of r.formula.productos.filter((x) => x.id !== 'urea')) {
    const suma = r.plan.reduce((t, a) => t + (a.items.find((i) => i.id === p.id)?.kg || 0), 0);
    assert.ok(Math.abs(suma - p.kg) <= r.plan.length, `${p.id}: ${suma} vs ${p.kg}`);
  }
});

test('diagnóstico integrado separa falta en el suelo de problema de absorción', () => {
  const r = analizar({ datos: { cultivo: 'banano', rend: 50, area: 1 }, suelo: { ph: 6, k: 0.9, ca: 8, mg: 1, zn: 0.5 }, foliar: { K: 2.5, Zn: 12 } });
  const k = r.integrado.find((x) => x.n === 'K'); const zn = r.integrado.find((x) => x.n === 'Zn');
  assert.match(k.dx, /absorción/); assert.match(zn.dx, /confirmada/);
  assert.ok(r.foliares.some((f) => f.n === 'K') && r.foliares.some((f) => f.n === 'Zn'));
});

test('salinidad: pérdida estimada y alerta', () => {
  const r = analizar({ datos: { cultivo: 'frejol', rend: 2 }, suelo: { ph: 7.9, ce: 3, na: 3, ca: 8, mg: 3, k: 0.5 }, foliar: {} });
  assert.ok(r.suelo.alertas.some((a) => /38%/.test(a)), r.suelo.alertas.join('|'));
  assert.ok(r.foliares.some((f) => f.n === 'Fe'), 'pH alto pide Fe foliar');
});

test('alternativa con fórmula completa: nunca pasa la necesidad y la completa', () => {
  const nec = { N: 275, P: 85, K: 315, Mg: 75, Ca: 0, S: 35 };
  const alt = alternativasFormula(nec, { c: { cl: false, ce: null }, s: { ph: 5.5 }, op: {}, d: { pais: 'Colombia' } });
  assert.ok(alt.length >= 2);
  for (const a of alt) {
    const real = { N: 0, P: 0, K: 0 };
    for (const p of a.productos) for (const k of Object.keys(real)) real[k] += ({ f_25_4_24: { N: 25, P: 4, K: 24 }, f_17_6_18_2: { N: 17, P: 6, K: 18 }, f_17_17_17: { N: 17, P: 17, K: 17 }, f_15_15_15: { N: 15, P: 15, K: 15 }, f_8_20_20: { N: 8, P: 20, K: 20 } }[p.id]?.[k] || { dap: { N: 18, P: 46 }, kcl: { K: 60 }, urea: { N: 46 }, sulfato_amonio: { N: 21 } }[p.id]?.[k] || 0) * p.kg / 100;
    for (const k of ['N', 'P', 'K']) assert.ok(real[k] >= nec[k] * 0.93, `${a.nombre} ${k}: ${real[k]}`);
  }
  assert.equal(alt[0].id, 'f_25_4_24');
});

test('complemento Agro Biolquim según el diagnóstico', () => {
  const r = analizar({ datos: { cultivo: 'cacao', rend: 1.5 }, suelo: { ph: 5.1, mo: 1.2, p: 4, k: 0.1, ca: 3, mg: 0.6, ce: 0.3 }, foliar: { Zn: 12, B: 15, K: 1.0 } });
  const ids = r.complementos.map((p) => p.id);
  assert.ok(ids.includes('total-green') && ids.includes('humiroot') && ids.includes('proroot') && ids.includes('frutaliv'), ids.join());
  assert.ok(r.complementos.every((p) => p.url.startsWith('../productos/')));
});

test('tomate bajo invernadero: fertirriego por etapa con dosis semanal y N:K creciente', () => {
  const R = analizar({ datos: { cultivo: 'tomate_inv', rend: 150, area: 0.1 }, suelo: { ph: 6.3, k: 0.6, ca: 8, mg: 2, p: 30 }, foliar: {} });
  assert.deepEqual(R.plan.map((a) => a.sem), [4, 4, 6, 20]);
  assert.deepEqual(R.plan.map((a) => a.dia), [0, 30, 60, 100]);
  const nk = R.plan.map((a) => a.nutr.K / a.nutr.N);
  assert.ok(nk[0] < nk[2] && nk[2] <= nk[3], `N:K debe subir: ${nk}`);
  assert.equal(analizar({ datos: { cultivo: 'tomate', rend: 60, area: 1 }, suelo: { ph: 6.3 }, foliar: {} }).sanidad.titulo, 'Tomate de campo');
});

test('papa: lancha y gusano blanco en el programa sanitario', () => {
  const S = analizar({ datos: { cultivo: 'papa', rend: 30, area: 1 }, suelo: { ph: 5.4 }, foliar: { N: 6.2 } }).sanidad;
  assert.ok(S.plagas.some((p) => p.id === 'lancha') && S.plagas.some((p) => p.id === 'gusano_blanco'));
  const flor = S.etapas.find((e) => /Floración/.test(e.labor));
  assert.equal(flor.d, 85); assert.equal(flor.opciones[0].id, 'zorvec');
  assert.ok(S.alertas.some((a) => /lancha/.test(a)), 'N alto en hoja → lancha');
});

test('aguacate, mango, tomate de árbol y granadilla: fenología, sanidad y alertas del análisis', () => {
  const ag = analizar({ datos: { cultivo: 'aguacate', rend: 12, area: 1 }, suelo: { ph: 5.6, arena: 20, limo: 30, arcilla: 50, ce: 1.8, b: 0.1 }, foliar: {} });
  assert.match(ag.plan[1].etapa, /Prefloración/);
  assert.equal(ag.sanidad.etapas[0].opciones[0].id, 'fosfito');
  assert.ok(ag.sanidad.alertas.some((a) => /Phytophthora/.test(a)) && ag.sanidad.alertas.some((a) => /sales/.test(a)));
  const mg = analizar({ datos: { cultivo: 'mango', rend: 15, area: 1 }, suelo: { ph: 6.5 }, foliar: { N: 1.9 } });
  assert.equal(mg.plan[1].nutr.N, 0, 'sin N antes de la inducción floral');
  assert.ok(mg.sanidad.alertas.some((a) => /floración/.test(a)));
  assert.ok(JSON.stringify(mg.sanidad).includes('GF-120'));
  const ta = analizar({ datos: { cultivo: 'tomate_arbol', rend: 30, area: 1 }, suelo: { ph: 5.8, arena: 70, limo: 20, arcilla: 10 }, foliar: {} });
  assert.ok(ta.sanidad.alertas.some((a) => /nematodos/.test(a)));
  assert.ok(ta.sanidad.plagas.some((p) => /Neoleucinodes/.test(p.cientifico)));
  const gr = analizar({ datos: { cultivo: 'granadilla', rend: 18, area: 1 }, suelo: { ph: 5.2, arcilla: 45, arena: 25, limo: 30, ca: 1 }, foliar: {} });
  assert.equal(gr.plan.length, 4);
  assert.ok(gr.sanidad.alertas.some((a) => /secadera/.test(a)) && gr.sanidad.alertas.some((a) => /rajado/.test(a)));
  assert.ok(gr.sanidad.plagas.some((p) => p.id === 'secadera'));
});

test('Futureco: correctores según el análisis, con el nombre comercial de cada país', () => {
  const base2 = { suelo: { ph: 5.2, mo: 1, ca: 1.5, mg: 0.4, k: 0.1, b: 0.2, zn: 0.8, p: 5, ce: 3 }, foliar: {} };
  const co = analizar({ datos: { cultivo: 'tomate_inv', rend: 150, area: 0.1, pais: 'Colombia' }, ...base2 }).futureco;
  const ec = analizar({ datos: { cultivo: 'tomate_inv', rend: 150, area: 0.1, pais: 'Ecuador' }, ...base2 }).futureco;
  const ids = co.lista.map((p) => p.id);
  for (const id of ['defender-calbor', 'ecosalt', 'defender-active-mg', 'defender-active-zn', 'fosmobac']) assert.ok(ids.includes(id), id);
  assert.equal(co.lista.find((p) => p.id === 'defender-active-mg').nombrePais, 'Nutristim Active Mg');
  assert.equal(ec.lista.find((p) => p.id === 'defender-active-mg').nombrePais, 'Vitalem Active Mg');
  for (const p of co.lista) assert.ok(p.comp && p.dosis && p.motivos.length && p.url.startsWith('https://www.futurecobioscience.com/p/'), p.id);
  // Solo Ca bajo → Defender Ca (Nutristim Ca en Colombia); pH alto → hierro EDDHA (Master)
  const ca = analizar({ datos: { cultivo: 'tomate', rend: 60, area: 1, pais: 'Colombia' }, suelo: { ph: 6.3, ca: 2, mg: 1.2, k: 0.5, b: 1, zn: 3, mo: 4, p: 30 }, foliar: {} }).futureco;
  assert.equal(ca.lista[0].nombrePais, 'Nutristim Ca');
  const alc = analizar({ datos: { cultivo: 'aguacate', rend: 12, area: 1 }, suelo: { ph: 7.9 }, foliar: {} }).futureco;
  assert.ok(alc.lista.some((p) => p.id === 'master'));
  const S = analizar({ datos: { cultivo: 'aguacate', rend: 12, area: 1 }, suelo: { ph: 6 }, foliar: {} }).sanidad;
  assert.ok(S.etapas[0].opciones.some((x) => x.origen === 'futureco' && x.id === 'fosfimax-40-20' && x.mejor));
});

test('Futureco: catálogo completo de 64 productos con nombres de Colombia y Ecuador', () => {
  const C = catalogoFutureco();
  const todos = C.flatMap((g) => g.productos);
  assert.equal(todos.length, 64);
  assert.equal(Object.keys(FUTURECO).length, 64);
  for (const p of todos) assert.ok(p.nombre && p.comp && p.dosis && p.para && p.url.startsWith('https://www.futurecobioscience.com/p/'), p.id);
  const by = (id) => todos.find((p) => p.id === id);
  assert.equal(by('ecormon').colombia, 'Frudestim'); assert.equal(by('ecormon').ecuador, 'Frudestim');
  assert.equal(by('defender-active-zn').colombia, 'Nutristim Active Zn'); assert.equal(by('defender-active-zn').ecuador, 'Vitalem Active Zn');
  assert.equal(by('defender-ca').colombia, 'Nutristim Ca'); assert.equal(by('defender-ca').ecuador, 'Vitalem Ca');
  assert.equal(by('bioradicante').colombia, 'ImproRoot'); assert.equal(by('ultra-v').ecuador, 'Solar Protect');
  for (const id of ['citogrower', 'botamisol-45', 'botamisol-pro-80', 'cromaliv', 'masbrix', 'fitomaat-sl', 'hydromaat', 'algaliv-duo']) assert.ok(by(id), id);
});

test('Futureco: programa por etapa usa Frudestim, Citogrower, Botamisol y Nutristim Active Zn aunque el análisis esté bien', () => {
  const ok = { ph: 6.2, mo: 4, p: 40, k: 0.6, ca: 10, mg: 2, zn: 4, b: 1, cu: 3, fe: 80, mn: 15 };
  const tom = analizar({ datos: { cultivo: 'tomate_inv', rend: 150, area: 0.1, pais: 'Colombia' }, suelo: ok, foliar: {} }).programaFut;
  const nombres = tom.etapas.flatMap((e) => e.items.map((x) => x.nombrePais));
  for (const n of ['Frudestim', 'Citogrower', 'Botamisol Pro 80', 'ImproRoot', 'Nutristim Ca', 'Cromaliv']) assert.ok(nombres.includes(n), n);
  assert.ok(tom.etapas.flatMap((e) => e.items).every((x) => x.tipo === 'preventivo'));
  assert.ok(tom.estres.some((x) => x.nombrePais === 'Solar Protect'));
  const ag = analizar({ datos: { cultivo: 'aguacate', rend: 12, area: 1, pais: 'Ecuador' }, suelo: ok, foliar: {} }).programaFut;
  const agn = ag.etapas.flatMap((e) => e.items.map((x) => x.nombrePais));
  for (const n of ['Vitalem Active Zn', 'Citogrower', 'Frudestim', 'Botamisol 45', 'Vitalem Ca', 'Vitalem K']) assert.ok(agn.includes(n), n);
  const mz = analizar({ datos: { cultivo: 'maiz', rend: 8, area: 1, pais: 'Colombia' }, suelo: ok, foliar: {} }).programaFut;
  assert.ok(mz.etapas.flatMap((e) => e.items).some((x) => x.nombrePais === 'Nutristim Active Zn'));
  // Con carencias: se marca «corrige» y se agregan los correctores que faltan
  const papa = analizar({ datos: { cultivo: 'papa', rend: 30, area: 1, pais: 'Colombia', tipoSuelo: 'andisol' }, suelo: { ph: 5.2, mg: 0.4, zn: 0.8, b: 0.2, p: 8, mo: 8 }, foliar: {} }).programaFut;
  const pi = papa.etapas.flatMap((e) => e.items);
  assert.equal(papa.etapas[0].fase, 'Siembra');
  assert.ok(pi.some((x) => x.nombrePais === 'Nutristim Active Zn' && x.tipo === 'corrige'));
  assert.ok(pi.some((x) => x.id === 'fosmobac' && x.tipo === 'corrige'));
  assert.ok(pi.some((x) => x.id === 'fitomaat-sl') && !papa.estres.some((x) => x.id === 'fitomaat-sl'));
  // Todos los cultivos tienen programa
  for (const c of CULTIVOS) { const r = analizar({ datos: { cultivo: c.id, rend: c.ref, area: 1 }, suelo: { ph: 6 }, foliar: {} }).programaFut; assert.ok(r.etapas.length >= 1 && r.etapas.every((e) => e.items.length), c.id); }
});
