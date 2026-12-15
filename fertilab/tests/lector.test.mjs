import test from 'node:test';
import assert from 'node:assert/strict';
import { leerTexto, aEntrada, desdeIA, agruparLineas, cultivoDeTexto } from '../js/lector.js';
import { analizar } from '../js/motor.js';

const val = (r, c) => r.valores.find((v) => v.clave === c)?.valor;

test('reporte de suelo en filas (formato Ecuador, comas decimales)', () => {
  const r = leerTexto(`LABORATORIO DE SUELOS Y AGUAS
Propietario: María Chávez    Finca: San José
Lote: 2   Cultivo: Cacao CCN-51
Fecha de muestreo: 05/10/2026
Método: Olsen modificado pH 8,5
pH (1:2,5)   5,4   Ácido
Materia Orgánica   %   3,1   M
Fósforo P   ppm   6,0   B
Potasio K   meq/100 g   0,18   B
Calcio Ca   meq/100 g   5,2   M
Magnesio Mg   meq/100 g   1,1   M
Aluminio Al   meq/100 g   0,40
Ca/Mg   4,7
Saturación de Al %   6
Zn   ppm   1,1   B
B   ppm   0,22   B`.split('\n'));
  assert.equal(r.tipo, 'suelo');
  assert.equal(r.datos.cultivo, 'cacao'); assert.equal(r.datos.lote, '2'); assert.equal(r.datos.fecha, '2026-10-05'); assert.equal(r.datos.metodo, 'olsen');
  assert.equal(val(r, 'ph'), 5.4); assert.equal(val(r, 'p'), 6); assert.equal(val(r, 'k'), 0.18); assert.equal(val(r, 'al'), 0.4); assert.equal(val(r, 'b'), 0.22);
  assert.equal(r.valores.filter((v) => v.clave === 'ca').length, 1, 'Ca/Mg no debe pisar al calcio');
});

test('tabla con encabezados, fila de unidades y valores (formato foliar)', () => {
  const r = leerTexto(`RESULTADOS DE ANÁLISIS FOLIAR
Cliente: Hda. Santa Rita   Cultivo: Banano
N     P     K     Ca    Mg    S
%     %     %     %     %     %
2,85  0,19  3,10  0,62  0,28  0,24
Fe    Mn    Zn    Cu    B
mg/kg mg/kg mg/kg mg/kg mg/kg
95    410   14    7     12`.split('\n'));
  assert.equal(r.tipo, 'foliar');
  const e = aEntrada(r.valores);
  assert.deepEqual(e.foliar, { N: '2.85', P: '0.19', K: '3.1', Ca: '0.62', Mg: '0.28', S: '0.24', Fe: '95', Mn: '410', Zn: '14', Cu: '7', B: '12' });
});

test('conversiones: ppm de bases, µS/cm, P2O5, carbono orgánico y acidez', () => {
  const r = leerTexto(`Potasio (K) mg/kg 195,5
Calcio (Ca) mg/kg 1002
Conductividad eléctrica µS/cm 850
Fósforo disponible (P2O5) ppm 22,9
Carbono orgánico % 2,0
Acidez intercambiable (Al+H) meq/100g 0,9`.split('\n'));
  const e = aEntrada(r.valores);
  assert.equal(e.unidades.k, 'ppm'); assert.equal(e.suelo.k, '195.5');
  assert.equal(e.suelo.ce, '0.85'); assert.equal(e.suelo.p, '10'); assert.equal(e.suelo.mo, '3.448'); assert.equal(e.suelo.al, '0.9');
  const R = analizar({ datos: { cultivo: 'maiz' }, suelo: e.suelo, unidades: e.unidades, foliar: {} });
  assert.equal(R.suelo.filas.find((f) => f.clave === 'k').valor, 0.5);
});

test('foliar en g/kg y micronutrientes en % se corrigen', () => {
  const e = aEntrada([{ clave: 'n', grupo: 'foliar', valor: 28, unidad: 'gkg' }, { clave: 'zn', grupo: 'foliar', valor: 0.0025, unidad: 'pct' }]);
  assert.equal(e.foliar.N, '2.8'); assert.equal(e.foliar.Zn, '25');
});

test('respuesta de la IA', () => {
  const r = desdeIA({ tipo: 'suelo', datos: { agricultor: 'Luis', cultivo: 'café arábigo', fecha: '2026-09-01', metodo: 'Bray II' }, valores: [
    { parametro: 'ph', matriz: 'suelo', valor: 5.1, unidad: '', texto_original: 'pH 5,1' }, { parametro: 'p', matriz: 'suelo', valor: '12,5', unidad: 'ppm', texto_original: 'P 12,5' },
    { parametro: 'inventado', matriz: 'suelo', valor: 3, unidad: '', texto_original: '' }], observaciones: ['Dos muestras: se tomó la primera'] });
  assert.equal(r.datos.cultivo, 'cafe'); assert.equal(r.datos.metodo, 'mehlich');
  assert.equal(r.valores.length, 2); assert.equal(val(r, 'p'), 12.5); assert.equal(r.avisos.length, 1);
});

test('agrupar fragmentos del PDF en líneas', () => {
  const l = agruparLineas([{ str: 'pH', x: 50, y: 700, h: 10, pagina: 1 }, { str: '5,6', x: 300, y: 701, h: 10, pagina: 1 }, { str: 'Fósforo', x: 50, y: 680, h: 10, pagina: 1 }, { str: '12', x: 300, y: 680, h: 10, pagina: 1 }]);
  assert.equal(l.length, 2); assert.match(l[0], /^pH\s+5,6$/);
  assert.equal(val(leerTexto(l), 'p'), 12);
});

test('cultivos por nombre comercial', () => {
  assert.equal(cultivoDeTexto('Naranja Valencia'), 'citricos'); assert.equal(cultivoDeTexto('Tomate de árbol'), 'tomate_arbol'); assert.equal(cultivoDeTexto('Maíz suave'), 'maiz_suave'); assert.equal(cultivoDeTexto('Kikuyo'), 'pasto');
});

test('plan de manejo: calendario, índice y metas', () => {
  const R = analizar({ datos: { cultivo: 'maiz', rend: 8, inicio: '2027-01-15' }, suelo: { ph: 4.9, al: 1.8, ca: 1.2, mg: 0.3, k: 0.1, p: 4, mo: 2 }, foliar: {} });
  const ev = R.calendario.eventos;
  assert.equal(ev[0].tipo, 'enmienda'); assert.equal(ev[0].fecha, '2026-12-01');
  assert.ok(ev.some((e) => e.tipo === 'suelo' && e.fecha === '2027-02-09'), 'V4–V6 a los 25 días');
  assert.ok(ev.some((e) => /Nuevo análisis/.test(e.titulo)));
  assert.ok(R.indice.valor < 60); assert.ok(R.metas.some((m) => /aluminio/i.test(m.que)));
});

test('formato Colombia (cmol(+)/kg, Bray II, Olsen-EDTA)', () => {
  const r = leerTexto(`AGROSAVIA - Laboratorio Química de Suelos
Nombre del productor: Andrés Gómez   Municipio: Pasto
Cultivo: Papa
pH (Agua 1:1)  5,32
Materia orgánica (Walkley-Black) %  9,8
Fósforo (Bray II) mg/kg  14,2
Aluminio intercambiable cmol(+)/kg  0,62
Calcio intercambiable cmol(+)/kg  4,10
Potasio intercambiable cmol(+)/kg  0,31
CICE cmol(+)/kg  6,03
Zinc (Olsen-EDTA) mg/kg  3,2`.split('\n'));
  assert.equal(r.datos.metodo, 'mehlich'); assert.equal(r.datos.agricultor, 'Andrés Gómez');
  assert.equal(val(r, 'ph'), 5.32); assert.equal(val(r, 'p'), 14.2); assert.equal(val(r, 'al'), 0.62); assert.equal(val(r, 'cice'), 6.03); assert.equal(val(r, 'zn'), 3.2);
});

test('formato vertical (nombre arriba, resultado abajo)', () => {
  const r = leerTexto(['Parámetro: pH', 'Resultado: 6,1', 'Parámetro: Fósforo', 'Resultado: 18 ppm']);
  assert.equal(val(r, 'ph'), 6.1); assert.equal(val(r, 'p'), 18);
});

test('varias muestras en columnas: se elige la columna', () => {
  const t = ['Identificación     M-1     M-2     M-3', 'pH                 5,6     6,2     4,9', 'P ppm              12      30      5'];
  assert.deepEqual(leerTexto(t).muestras, ['M-1', 'M-2', 'M-3']);
  assert.equal(val(leerTexto(t), 'ph'), 5.6);
  assert.equal(val(leerTexto(t, { columna: 1 }), 'p'), 30);
});
