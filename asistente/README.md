# Asistente Agrobiolquim

Aplicación web (celular y computador, en español) para el trabajo de campo del técnico: registro de agricultores, aplicaciones con cálculo automático de la próxima fecha, historial semanal y rotación de ingredientes activos con inteligencia artificial.

Dirección una vez publicada: `https://raphael2393.github.io/agro-biolquim-web/asistente/`

## Funciones

| Pantalla | Qué hace |
|---|---|
| Inicio y agenda | Logo con los nutrientes girando (igual que el sitio web). Búsqueda rápida por nombre (sin importar tildes), cédula o celular. Aplicaciones vencidas, de hoy y de los próximos 7 días, con botón para registrar y recordatorio por WhatsApp al agricultor. |
| Agricultores | Nombre, cédula (no se repite), celular, país, ubicación escrita y **ubicación GPS** del celular (enlace a Google Maps). Varios cultivos por agricultor, cada uno con extensión (ha, m², cuadras, fanegadas o plantas), variedad y fecha de siembra. |
| Registrar aplicación | Fecha, tipo (protección, nutrición, suelo), problema, productos del catálogo, ingredientes activos del mercado u otro producto, dosis y litros de agua. Frecuencia **semanal, quincenal, mensual u otro intervalo**, sugerida según el cultivo y editable por el técnico. Muestra la **fecha de la próxima aplicación** y avisa si se repite el modo de acción de la aplicación anterior. |
| Seguimiento semanal | Visita de la semana: estado, etapa del cultivo, plagas observadas, incidencia, observaciones y recomendaciones. |
| Historial | En la ficha de cada agricultor, todo agrupado por semana (semana ISO). «Historial de la semana» muestra todos los agricultores, con navegación entre semanas y descarga a Excel (CSV). |
| Rotación con IA | Análisis local (sin internet) con los grupos FRAC/IRAC: repeticiones, grupos a evitar, productos del catálogo y ingredientes activos del mercado de otros grupos. Además, **plan con IA** (Claude, de Anthropic): plan de las próximas aplicaciones con fechas, mejores opciones del mercado y buenas prácticas; opcionalmente busca en internet las marcas disponibles en el país. Se puede enviar al agricultor por WhatsApp. |
| Ajustes | Técnico responsable, país, clave de la IA y respaldos (descargar / restaurar). |

## Inteligencia artificial

1. Crear una clave en `console.anthropic.com` → API Keys (el consumo se paga allí).
2. En la app: *Ajustes → Inteligencia artificial → Guardar clave*.

La clave queda **solo en ese dispositivo** (no va en los respaldos) y la app llama a la API directamente desde el navegador; úsela solo en equipos propios. Modelo: `claude-opus-5-5`, con respaldo automático del servidor si el modelo rechaza la consulta. El SDK oficial de Anthropic va incluido en `vendor/` (licencia MIT) para que no haga falta compilar.

Las recomendaciones (locales o de la IA) son orientativas: el técnico debe validarlas, respetar la etiqueta, la dosis máxima, el periodo de carencia y el registro ICA / Agrocalidad del producto para el cultivo.

## Datos

Se guardan en el navegador (modo local, funciona sin internet una vez abierta). Para pasarlos a otro equipo: *Ajustes → Descargar respaldo* y luego *Restaurar*. Haga respaldos con frecuencia.

## Pruebas

```
cd asistente
npm test                                          # fechas, semanas, agenda, búsqueda, rotación
python3 -m http.server 8765 --directory ..        # en otra terminal
NODE_PATH=$(npm root -g) node tests/e2e.mjs /tmp/capturas   # navegador, computador y celular (IA simulada)
```
