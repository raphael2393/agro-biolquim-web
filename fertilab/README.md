# FertiLab — Intérprete de análisis de suelo y foliar

*Interpreta tu suelo. Nutre con precisión.*
**Creada por Ing. Agr. Rafael Patiño.**

Aplicación web (celular y computador, en español) que convierte el reporte del laboratorio en una recomendación lista para el campo. Estática, sin compilación, instalable como app y funciona sin internet.

Dirección una vez publicada: `https://raphael2393.github.io/agro-biolquim-web/fertilab/`

## Qué hace

| Paso | Detalle |
|---|---|
| Carga del reporte | Suba el **PDF del laboratorio**: se lee en el equipo, sin internet (pdf.js), reconociendo filas o tablas, unidades (ppm, meq/100 g, %, g/kg, µS/cm, P₂O₅, carbono orgánico), método, agricultor, finca, lote, fecha y cultivo. Para **fotos o PDF escaneados** se usa IA (Gemini, la misma clave de AgroControl, en *Ajustes*). Entiende reportes en filas, en tablas, en formato vertical y con **varias muestras en columnas** (se elige la muestra). Siempre se muestra una tabla para revisar y corregir antes de interpretar. |
| Control de calidad | **Corrige solo** (y avisa) las bases en ppm leídas como cmol/kg, el foliar en g/kg en vez de % y los micronutrientes en %; detecta texturas que no suman 100, CICE menor que las bases, Al con pH alto, y avisa lo que falta pedir (Al, CE, bases). |
| Suelo | Niveles (muy bajo a muy alto) según el método del laboratorio: Olsen modificado (Ecuador) o Bray II / Mehlich 3 + DTPA (Colombia). pH frente al óptimo del cultivo, saturación de Al frente a su tolerancia, saturación de bases, PSI, CE con pérdida de rendimiento (Maas y Hoffman), clase textural USDA y relaciones Ca/Mg, Mg/K y (Ca+Mg)/K. |
| Enmiendas | Cal por el método de Cochrane (con PRNT del material, profundidad y densidad aparente; dolomita si falta Mg), yeso para suelos sódicos o con Ca bajo, azufre en suelos alcalinos. |
| Necesidad | N, P₂O₅, K₂O, MgO, CaO y S en kg/ha según el cultivo, el rendimiento meta, el nivel del suelo, la materia orgánica, el andisol, el pH y el foliar. Cada dosis explica cómo se calculó. |
| Programa | Productos comerciales en kg/ha, sacos por hectárea y para el lote, costo con el precio del saco, reparto por etapa del cultivo y gramos por planta en perennes. Elige la fuente de K según la sensibilidad al cloro y la salinidad. |
| Foliar | Rangos de suficiencia por cultivo, desviación del óptimo (DOP), orden de limitantes, índice de desbalance y relaciones N/S, N/K, K/Mg, K/Ca, Fe/Mn. |
| Diagnóstico integrado | Cruza suelo y hoja: deficiencia confirmada, problema de absorción (con sus causas), reserva baja o exceso. |
| Foliares de corrección | Producto, dosis por litro y por tanque de 200 L, frecuencia y precauciones. |
| Plan de manejo nutricional | Índice de fertilidad FertiLab (0–100) con el factor que más limita (ley del mínimo), calendario con fechas desde la siembra (encalado, cada abonada con sus productos, foliares sin mezclar calcio con sulfatos, muestreo foliar, control del pH y nuevo análisis), descarga al calendario del celular (.ics con aviso un día antes) y metas medibles para el próximo análisis. |
| Fórmulas completas | Alternativa del mismo programa con fórmulas del mercado (10-30-10, 12-24-12, 13-26-6, 8-20-20, triple 15, triple 17, 17-6-18-2, 25-4-24) y sus complementos, con el % de N-P-K que cubre la fórmula. |
| Portafolio Futureco Bioscience | Según el análisis (Ca, Mg, B, Zn, Mn, Cu, Fe, Mo, K, P retenido, materia orgánica, sales, raíz y fenología) recomienda correctores y bioestimulantes de Futureco Bioscience con su composición y dosis tomadas de las fichas técnicas oficiales, y el nombre comercial en Colombia o Ecuador cuando la empresa lo indica (Nutristim, Vitalem, ImproRoot, Frudestim, Alfositol). También aparecen en el programa sanitario (Fosfimax, NoFly, BestCure). Datos en `js/futureco.js`. |
| Programa Futureco por etapa | Para cada cultivo asigna productos Futureco a su etapa (siembra, vegetativo, prefloración, cuaje, llenado, maduración y situaciones de estrés) con la dosis de la ficha y el nombre de Colombia o Ecuador (Frudestim, Citogrower, Botamisol, Nutristim/Vitalem Active Zn, Nutristim/Vitalem Ca, ImproRoot, Solar Protect…). Marca «corrige» cuando el análisis muestra la carencia y «preventivo» cuando lo pide la etapa; agrega los correctores que falten. Va en el informe y en el PDF. |
| Catálogo Futureco (`#/futureco`) | Los 64 productos de Futureco con nombre en España, Colombia y Ecuador, composición, uso y dosis de la ficha, con buscador. |
| Complemento Agro Biolquim | Según el diagnóstico (MO baja, P fijado, Al tóxico, problema de absorción, micronutrientes, P-K en llenado, salinidad) recomienda hasta 5 productos Agro Biolquim con su motivo, dosis, enlace a la ficha y pedido por WhatsApp al número del país. Reglas en `js/agrobiolquim.js`. |
| Mejores moléculas del mercado | Selector «Químicos ecuatorianos / Químicos colombianos»: para cada necesidad (encalado, materia orgánica, N, P, K, Mg, Ca, S y cada foliar) hasta 3 moléculas ordenadas por eficiencia, con ventajas, cuidados y ejemplos comerciales. Datos en `js/mercado.js`. Las fórmulas completas también cambian según el país. |
| Evolución del lote | Con «Nuevo análisis de este lote», el informe compara hasta 5 análisis del mismo agricultor y lote (pH, Al, MO, P, K, Ca, Mg, S, Zn, B e índice) y dice si cada uno mejora o empeora frente al óptimo del cultivo. |
| Papa por labores | Fertilización en siembra, retape (30 días), alzada de tierra (60 días) y aporque (120 días), con fecha de cada labor. |
| Sanidad por labor | Papa (sarna polvosa, rizoctoniasis, nematodos, lancha, gusano blanco y polilla guatemalteca), maíz, tomate bajo invernadero y de campo, aguacate Hass, mango, tomate de árbol y granadilla. En cada labor las opciones van **de la más eficaz a la alternativa**, sean de Agro Biolquim o del mercado de Ecuador o Colombia, y el programa se cruza con el análisis (sales, drenaje, pH, Ca, K, B, Zn, N en hoja). Datos en `js/sanidad.js`. |
| Fenología por cultivo | Tomate bajo invernadero con fertirriego por etapa y dosis por semana (N:K creciente); aguacate y mango por fenología (en mango sin N antes de la inducción floral); tomate de árbol y granadilla con 4 abonadas al año. |
| Informe | **PDF del plan descargable** (generado en el teléfono con jsPDF, sin internet) y botón para compartirlo por WhatsApp, imprimir, resumen por WhatsApp, historial, duplicar para otro lote, respaldo. |

28 cultivos con datos propios y una opción «Otro cultivo». Los datos están en `js/cultivos.js`; los rangos y fertilizantes en `js/rangos.js`; el cálculo en `js/motor.js`; la lectura de reportes en `js/lector.js` y `js/ia.js`. pdf.js (Mozilla, Apache-2.0) está en `vendor/pdfjs/`.

## Pruebas

```
npm test                                  # motor de cálculo
python3 -m http.server 8766 --directory ..  # en otra terminal
npm run e2e                               # navegador, escritorio y celular
```

Al cambiar archivos suba `VERSION` en `sw.js`.
