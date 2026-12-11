import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/calc.js';

test('sumar días cruza meses, años y bisiestos', () => {
  assert.equal(C.sumarDias('2026-12-28', 7), '2027-01-04');
  assert.equal(C.sumarDias('2028-02-20', 15), '2028-03-06');
  assert.equal(C.sumarDias('2026-01-31', 30), '2026-03-02');
});
test('semana ISO', () => {
  assert.deepEqual(C.semanaISO('2026-12-11'), { anio: 2026, semana: 50, lunes: '2026-12-07', domingo: '2026-12-13', clave: '2026-S50' });
  assert.equal(C.semanaISO('2027-01-01').semana, 53);
  assert.equal(C.semanaISO('2027-01-04').semana, 1);
});
test('próxima fecha por frecuencia', () => {
  assert.equal(C.proximaFecha({ fecha: '2026-12-11', frecuencia: 'semanal' }), '2026-12-18');
  assert.equal(C.proximaFecha({ fecha: '2026-12-11', frecuencia: 'quincenal' }), '2026-12-26');
  assert.equal(C.proximaFecha({ fecha: '2026-12-11', frecuencia: 'mensual' }), '2027-01-10');
  assert.equal(C.proximaFecha({ fecha: '2026-12-11', frecuencia: 'personalizada', dias: 10 }), '2026-12-21');
  assert.equal(C.proximaFecha({ fecha: '2026-12-11', frecuencia: 'semanal', sinProxima: true }), null);
  assert.equal(C.frecuenciaSugerida('Café', 'proteccion'), 'mensual');
  assert.equal(C.frecuenciaSugerida('Tomate de mesa', 'proteccion'), 'semanal');
});
test('agenda usa la aplicación más reciente de cada lote y tipo', () => {
  const aps = [
    { id: 1, agricultorId: 'a', loteId: 'l', tipo: 'proteccion', fecha: '2026-12-01', frecuencia: 'semanal' },
    { id: 2, agricultorId: 'a', loteId: 'l', tipo: 'proteccion', fecha: '2026-12-08', frecuencia: 'semanal' },
    { id: 3, agricultorId: 'a', loteId: 'l', tipo: 'nutricion', fecha: '2026-11-20', frecuencia: 'quincenal' },
  ];
  const ag = C.agenda(aps, '2026-12-11');
  assert.equal(ag.length, 2);
  assert.deepEqual(ag.map((x) => [x.apl.id, x.proxima, x.estado]), [[3, '2026-12-05', 'vencida'], [2, '2026-12-15', 'semana']]);
});
test('búsqueda rápida sin tildes, por nombre o cédula', () => {
  const ags = [{ nombre: 'José Pérez', cedula: '1712345678' }, { nombre: 'María Gómez', cedula: '0102030405' }];
  assert.equal(C.buscar(ags, 'jose')[0].nombre, 'José Pérez');
  assert.equal(C.buscar(ags, 'gomez maria')[0].nombre, 'María Gómez');
  assert.equal(C.buscar(ags, '0102')[0].nombre, 'María Gómez');
  assert.equal(C.buscar(ags, 'xyz').length, 0);
});
test('rotación: detecta repetición y evita el grupo, con productos propios', () => {
  const mis = [
    { id: 'a1', nombre: 'Fungi Uno', ingrediente: 'Azoxistrobina + tebuconazol', tipo: 'proteccion', grupos: ['FRAC 11', 'FRAC 3'], usos: ['hongos'] },
    { id: 'a2', nombre: 'Cobre Plus', ingrediente: 'Hidróxido de cobre', tipo: 'proteccion', grupos: ['FRAC M01'], usos: ['hongos', 'bacterias'] },
    { id: 'a3', nombre: 'Larvicida', ingrediente: 'Clorantraniliprol', tipo: 'proteccion', grupos: ['IRAC 28'], usos: ['insectos'] },
    { id: 'a4', nombre: 'Foliar', tipo: 'nutricion', grupos: [] },
  ];
  assert.equal(C.describirRef('p:a1', mis).nombre, 'Fungi Uno');
  assert.equal(C.describirRef('p:no-existe', mis), null);
  const hist = [
    { tipo: 'proteccion', problema: 'hongos', fecha: '2026-12-08', productos: [C.describirRef('p:a1', mis)] },
    { tipo: 'proteccion', problema: 'hongos', fecha: '2026-12-01', productos: [C.describirRef('m:Azoxistrobina')] },
  ];
  const r = C.rotacion({ historial: hist, problema: 'hongos', misProductos: mis });
  assert.ok(r.alertas.some((a) => a.nivel === 'alta' && a.texto.includes('FRAC 11')));
  assert.ok(r.bloqueados.includes('FRAC 11') && r.bloqueados.includes('FRAC 3'));
  assert.deepEqual(r.evitar.map((x) => x.nombre), ['Fungi Uno']);
  assert.deepEqual(r.propios.map((x) => x.nombre), ['Cobre Plus']);
  assert.ok(!r.mercado.some((m) => m.grupo === 'FRAC 11' || m.grupo === 'FRAC 3'));
  assert.ok(r.mercado.some((m) => m.grupo === 'FRAC M03'));
  assert.equal(C.rotacion({ historial: [], problema: 'hongos' }).propios.length, 0);
  const ac = C.rotacion({ historial: [], problema: 'acaros' });
  assert.ok(ac.mercado.every((m) => m.moleculas.every((x) => ['Abamectina', 'Fenpiroximato', 'Spirodiclofen', 'Hexitiazox', 'Etoxazol', 'Clorfenapir', 'Spirotetramat', 'Azufre'].includes(x))));
});
