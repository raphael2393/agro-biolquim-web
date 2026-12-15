/* FertiLab — complemento con productos Agro Biolquim según el diagnóstico.
   Solo productos de nutrición y bioestimulación (los fungicidas e insecticidas no se recomiendan desde un análisis de suelo).
   Composición y dosis tomadas de las fichas del catálogo (index.html, arreglo P). */

export const WHATSAPP = { Ecuador: '593959432050', Colombia: '573233986209' };

export const PRODUCTOS = {
  'humiroot': { nombre: 'Humiroot', tipo: 'Bio-activador de suelo y raíz (húmicos, fúlvicos, algas)', dosis: '250 mL por tanque de 200 L', via: 'Al suelo (drench) en la zona de raíces' },
  'vitalhumic-k3': { nombre: 'VitalHumic K-3', tipo: 'Húmicos y fúlvicos 250 g/L + K + algas', dosis: '500 mL por tanque de 200 L', via: 'Al suelo o foliar cada 15–20 días' },
  'proroot': { nombre: 'Proroot', tipo: 'Enraizador: P₂O₅ 55% + N 11% + auxinas', dosis: '100 g por tanque de 200 L', via: 'Drench a la siembra o trasplante' },
  'total-green': { nombre: 'Total-Green', tipo: 'Zn 3% · B 2% · Mg 2% · Mn 1% · Fe 1% + algas y quitosano', dosis: '250 mL por tanque de 200 L', via: 'Foliar' },
  'frutaliv': { nombre: 'Frutaliv', tipo: 'P₂O₅ 160 g/L · K₂O 210 g/L · B · Mo + aminoácidos', dosis: '500 mL por tanque de 200 L', via: 'Foliar en floración, cuaje y llenado' },
  'titan-fruit': { nombre: 'Titan Fruit', tipo: 'K₂O 7,5% · P₂O₅ 3,5% + citoquininas', dosis: '250 mL por tanque de 200 L', via: 'Foliar en cuaje y engorde' },
  'botamisol': { nombre: 'Botamisol', tipo: 'Aminoácidos libres 45% · N 17%', dosis: '500 g por tanque de 200 L', via: 'Foliar' },
  'estimul-mix': { nombre: 'Estimul Mix', tipo: 'Aminoácidos totales 80%', dosis: '500 g por tanque de 200 L', via: 'Foliar o fertirriego' },
  'vital-protec': { nombre: 'Vital Protec', tipo: 'Inductor de resistencia (salicílico, jasmonatos, quitinas)', dosis: '250 mL por tanque de 200 L', via: 'Foliar antes y durante el estrés' },
  'alga-800': { nombre: 'Alga 800', tipo: 'Ácido algínico 30% · K₂O 20% · Fe, B, Zn', dosis: '250 g por tanque de 200 L', via: 'Foliar' },
  'citogrower': { nombre: 'Citogrower', tipo: 'Citoquininas + P₂O₅ 72 g/L + K₂O 60 g/L', dosis: '250 mL por tanque de 200 L', via: 'Foliar en brotación y cuaje' },
};

/* Reglas: cada una mira el resultado del análisis y propone un producto con su motivo. */
export function complementos(R, ctx) {
  const out = new Map();
  const pon = (id, motivo, prioridad) => {
    const p = out.get(id);
    if (p) { p.motivos.push(motivo); p.prioridad = Math.max(p.prioridad, prioridad); } else out.set(id, { id, ...PRODUCTOS[id], motivos: [motivo], prioridad });
  };
  const s = ctx.s; const c = ctx.c;
  const fila = (k) => R.suelo.filas.find((f) => f.clave === k);
  const bajoSuelo = (k) => { const f = fila(k); return f && f.nivel != null && f.nivel <= 1; };
  const lim = new Set(R.foliar.limitantes.map((x) => x.n));
  const absorcion = R.integrado.filter((x) => x.dx.startsWith('Problema de absorción')).map((x) => x.nombre.toLowerCase());
  const fruto = c.perenne || ['tomate', 'tomate_inv', 'pimiento', 'fresa', 'pina', 'maracuya', 'granadilla', 'cana'].includes(c.id);

  if (bajoSuelo('mo')) pon('humiroot', 'Materia orgánica baja: los húmicos mejoran la estructura y retienen nutrientes', 3);
  if (absorcion.length) pon('humiroot', `Problema de absorción de ${absorcion.join(', ')}: activar raíz y vida del suelo`, 4);
  if (R.suelo.satAl != null && R.suelo.satAl > c.alMax) pon('humiroot', 'Aluminio tóxico: los ácidos húmicos y fúlvicos protegen la raíz mientras actúa la cal', 3);
  if (bajoSuelo('p') || ctx.d.tipoSuelo === 'andisol' || (s.ph != null && s.ph < 5.3)) pon('proroot', 'Fósforo bajo o fijado: P soluble localizado en la raíz al inicio', 3);
  if (bajoSuelo('k') && c.perenne) pon('vitalhumic-k3', 'Potasio bajo en cultivo perenne: K con húmicos para mejor llenado', 2);
  const micros = ['Zn', 'B', 'Mg', 'Mn', 'Fe'].filter((n) => lim.has(n) || R.foliares.some((f) => f.n === n));
  if (micros.length) pon('total-green', `Corrige en una sola mezcla: ${micros.join(', ')} (puede reemplazar a las sales sueltas del programa foliar)`, 4);
  if (lim.has('K') || lim.has('P') || (fruto && (bajoSuelo('k') || bajoSuelo('b')))) pon('frutaliv', 'P y K foliares con boro y molibdeno para floración y llenado', 3);
  if (R.foliares.some((f) => f.n === 'Mo')) pon('frutaliv', 'Aporta molibdeno (suelo ácido)', 3);
  if (lim.has('N')) pon('botamisol', 'Nitrógeno bajo en hoja: aminoácidos de rápida absorción', 3);
  const salino = (s.ce != null && ((c.ce && s.ce > c.ce[0]) || s.ce > 2)) || (R.suelo.psi != null && R.suelo.psi > 7);
  if (salino) { pon('vital-protec', 'Salinidad o sodio: inductor de tolerancia al estrés', 3); pon('estimul-mix', 'Aminoácidos para recuperar a la planta del estrés salino', 2); }
  if (fruto && !out.has('frutaliv')) pon('titan-fruit', 'Cultivo de fruto: cuaje y engorde', 1);
  if (!out.size) pon('estimul-mix', 'Mantener vigor en las etapas de mayor demanda', 1);
  return [...out.values()].sort((a, b) => b.prioridad - a.prioridad).slice(0, 5).map((p) => ({ ...p, url: `../productos/${p.id}/` }));
}
