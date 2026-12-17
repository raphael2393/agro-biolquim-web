# AgroControl (antes «Asistente Agrobiolquim»)

Aplicación web (celular y computador, en español) para el trabajo de campo del ingeniero: registro de agricultores, aplicaciones con cálculo automático de la próxima fecha, dosis y costos, fecha segura de cosecha, receta en PDF, fotos con diagnóstico por IA, clima antes de aplicar, mapa de fincas con ruta de visitas, equipo de ingenieros y rotación de ingredientes activos con inteligencia artificial (Gemini) y **asistente por voz** que llena los formularios. Funciona sin internet y sincroniza sola cuando vuelve la conexión.

*Creada por Ing. Rafael Patiño.*

Dirección una vez publicada: `https://raphael2393.github.io/agro-biolquim-web/asistente/`

## Funciones

| Pantalla | Qué hace |
|---|---|
| Ingeniero | La primera vez pide registrar al ingeniero que usará la app en ese dispositivo (título, nombre, celular, país). Cada vez que se abre muestra «Bienvenido, Ingeniero …». Su nombre va en los recordatorios y en las aplicaciones que registre. Se cambia en *Ajustes*. |
| Inicio y agenda | Logo con los nutrientes girando (igual que el sitio web). Búsqueda rápida por nombre (sin importar tildes), cédula o celular. Aplicaciones vencidas, de hoy y de los próximos 7 días, con botón para registrar y recordatorio por WhatsApp al agricultor. |
| Agricultores | Nombre, cédula (no se repite), celular, país, ubicación escrita y **ubicación GPS** del celular (enlace a Google Maps). Varios cultivos por agricultor, cada uno con extensión (ha, m², cuadras, fanegadas o plantas), variedad y fecha de siembra. |
| Registrar aplicación | Fecha, tipo (protección, nutrición, suelo), problema y productos (de *Mis productos*, ingredientes activos del mercado u otro). **Dosis** por hectárea, por litro, por bomba de 20 L, por 100 L o por caneca de 200 L; **área** (se toma del lote), **agua por hectárea** y **capacidad de la bomba**. La app calcula el agua total, cuántas bombas salen, **cuánto llevar de cada producto y cuánto echar en cada bomba**, y el **costo** (total y por hectárea). Frecuencia **semanal, quincenal, mensual u otro intervalo**, sugerida según el cultivo; muestra la **próxima fecha** y avisa si se repite el modo de acción. |
| Fecha segura de cosecha | Con la **carencia** (días) y el **reingreso** (horas) de cada producto, la app dice desde qué fecha se puede cosechar y cuándo se puede entrar al lote. La ficha marca «No cosechar hasta…» en cada lote y el inicio lista los **lotes en periodo de carencia**. |
| Receta en PDF | Desde la aplicación guardada: receta con logo, datos del ingeniero y del agricultor, preparación de la mezcla (por bomba y total), carencia, reingreso, próxima fecha, recomendaciones de seguridad y líneas de firma. En el celular se comparte directo por WhatsApp; en el computador se descarga. También hay un resumen por WhatsApp en texto. |
| Clima antes de aplicar | Pronóstico de 10 días de la finca (según su GPS; servicio gratuito Open-Meteo). Al registrar una aplicación avisa si ese día hay lluvia, viento fuerte, calor o helada; la ficha muestra 7 días con «Apto / Cuidado / No aplicar» y la agenda indica el clima del día programado. Queda guardado para consultarlo sin señal. |
| Seguimiento semanal | Visita de la semana: estado, etapa del cultivo, plagas observadas, incidencia, observaciones, recomendaciones y **hasta 4 fotos** (se reducen y se guardan en el celular; se sincronizan con la nube). **Diagnóstico con IA**: Gemini mira las fotos y los datos del lote y propone posibles causas, qué revisar en campo y qué hacer; con un toque se copian las acciones o se abre la rotación para ese problema. |
| Historial | En la ficha de cada agricultor, todo agrupado por semana (semana ISO), con fotos, diagnóstico, costo y fecha de cosecha segura. «Historial de la semana» muestra todos los agricultores, con navegación entre semanas y descarga a Excel (CSV). |
| Mapa y ruta | Mapa de las fincas con GPS, de color según la aplicación más urgente. **Ruta de visitas** de los próximos 7, 14 o 30 días ordenada por cercanía (desde su ubicación si quiere), con kilómetros y botón para abrirla en Google Maps. Sin internet no se ve el fondo del mapa, pero la ruta sí funciona. |
| Equipo de ingenieros | Con la nube activa: el administrador crea un equipo y recibe un **código de 6 letras**; cada ingeniero se une con ese código. Todos ven los agricultores del equipo y el administrador ve en *Trabajo del equipo* las aplicaciones, seguimientos, agricultores nuevos, hectáreas y costo de cada ingeniero por semana, mes o total, con el detalle de cada uno. Puede quitar miembros (lo que registraron se conserva). |
| Rotación con IA | Análisis local (sin internet) con los grupos FRAC/IRAC: repeticiones, grupos a evitar, sus productos y los ingredientes activos del mercado de otros grupos. Además, **plan con IA** (Gemini, de Google): plan de las próximas aplicaciones con fechas, mejores opciones del mercado y buenas prácticas; opcionalmente busca en internet las marcas disponibles en el país. Se puede enviar al agricultor por WhatsApp. |
| Mis productos | Los productos que maneja el ingeniero: nombre comercial, ingrediente activo, grupos FRAC/IRAC, usos, dosis de etiqueta, carencia, reingreso, categoría toxicológica, presentación y precio (la app calcula el precio por litro o kilo). |
| Portafolio Agrobiolquim | Los 23 productos de la página web vienen incluidos en *Mis productos*, con foto, composición, dosis, presentación, enlace a la ficha técnica y, en los de protección, su grupo FRAC / IRAC. Aparecen en el selector de cada aplicación (dosis automática) y en la rotación. Al tocar uno se le agrega el **precio** y la **carencia** de la etiqueta: queda guardada una copia propia que reemplaza a la del portafolio («Volver a la ficha original» la deshace). Se puede ocultar. El catálogo se genera desde la página con `node scripts/portafolio.mjs`; una prueba avisa si la página cambió y falta regenerarlo. |
| Voz (🎙️ Hablar con la IA) | Botón 🎙️ arriba en todas las pantallas. Se toca el micrófono, se dice el pedido y la app lo escribe; Gemini lo entiende y **llena el formulario** (nuevo agricultor, aplicación con productos y dosis, seguimiento), busca agricultores, abre pantallas o **responde consultas técnicas** (con opción de escucharlas en voz alta). Nada se guarda sin que el ingeniero lo revise. Además, los campos de texto (notas, observaciones, recomendaciones, buscadores, nombre, ubicación) tienen un botón 🎤 para dictar. |
| Ajustes | Ingeniero, sesión de la nube, equipo, clave y modelo de Gemini, respaldos (descargar / restaurar). |

## Instalar como app

- **Android y computador (Chrome o Edge):** la app muestra el botón **📲 Instalar app** en el inicio y en *Ajustes*. Queda con su ícono en la pantalla de inicio, se abre a pantalla completa, funciona sin internet y tiene accesos directos (mantener presionado el ícono): Registrar aplicación, Seguimiento, Nuevo agricultor y Mapa.
- **iPhone (Safari):** *Compartir → Agregar a inicio*.
- **Instalador Android (APK):** en el celular, *Ajustes → 🤖 Instalador para Android → Descargar instalador*, abrir `AgroControl.apk` y permitir *Instalar apps desconocidas*. Enlace directo: https://raphael2393.github.io/agro-biolquim-web/asistente/descargas/AgroControl.apk. El proyecto Android está en [`android/`](../android/README.md).

### Publicarla en Google Play (opcional)

La app ya cumple lo que pide Google para empaquetar una app web (manifiesto completo, íconos adaptables, capturas, funcionamiento sin internet). Pasos:

1. Crear una cuenta de desarrollador en **play.google.com/console** (pago único de 25 USD; Google pide verificar identidad).
2. En **pwabuilder.com** pegar `https://raphael2393.github.io/agro-biolquim-web/asistente/` → *Package for stores* → **Android** → *Generate*. Nombre del paquete sugerido: `ec.agrobiolquim.asistente`. Descarga un .zip con el archivo **.aab**, la **llave de firma** (guárdela: sin ella no se puede actualizar la app) y `assetlinks.json`.
3. En Play Console: *Crear app* → subir el .aab en *Producción* (o primero en *Prueba interna*), llenar la ficha (descripción, capturas de `img/captura-*.png`, ícono `img/icon-512.png`), la política de privacidad y el cuestionario de contenido.
4. Para que se abra sin la barra de dirección, `assetlinks.json` debe estar en `https://raphael2393.github.io/.well-known/assetlinks.json`, es decir, en un repositorio llamado `raphael2393.github.io`. Sin eso funciona igual, pero muestra una barra pequeña arriba.

Las actualizaciones de la app web llegan solas a la app de Play Store: solo hay que volver a subir el .aab si cambia el ícono o el nombre.

## Inteligencia artificial (Gemini)

1. En la app: *Ajustes → Inteligencia artificial (Gemini) → 🔑 Abrir Google AI Studio* y entrar con la cuenta de Google.
2. *Create API key* y copiar la clave (empieza con `AIza`). El plan gratuito tiene un límite de consultas por día; para más, se activa la facturación en Google Cloud.
3. De vuelta en la app: *📋 Pegar → Conectar Gemini*. La app prueba la clave antes de guardarla y elige un modelo disponible (por defecto `gemini-2.5-flash`); con «Probar conexión y ver modelos» se puede cambiar.

**Voz:** el dictado usa el reconocimiento de voz del celular (Chrome en Android, Safari en iPhone; español de Ecuador o Colombia según el país del ingeniero). Si el navegador no dicta, la app graba el audio y Gemini lo transcribe. Las dos formas necesitan internet. Para entender el pedido, Gemini recibe lo dicho, la fecha, los nombres de los agricultores con sus cultivos y los nombres de «Mis productos» (no cédulas ni celulares).

La clave queda **solo en ese dispositivo** (no va en los respaldos ni en la nube) y la app llama a Gemini directamente desde el navegador; úsela solo en equipos propios. Con «Buscar en internet» Gemini consulta Google para confirmar marcas comerciales y muestra las fuentes.

Las recomendaciones (locales o de la IA) son orientativas: el ingeniero debe validarlas, respetar la etiqueta, la dosis máxima, el periodo de carencia y el registro ICA / Agrocalidad del producto para el cultivo.

## Sin internet y sincronización

Todo se guarda **primero en el dispositivo**, así que se puede registrar en el campo sin señal. La cabecera muestra el estado: «📱 Solo local», «📴 Sin internet (n)» con los cambios en espera, «🔄 Sincronizando», «✅ Al día».

Si la nube está configurada y se inició sesión, la app sube los cambios y baja los de otros dispositivos **en cuanto vuelve la conexión**, al abrirla, unos segundos después de cada cambio y cada minuto. Un cambio que aún no se ha subido nunca se pisa con lo que llega de la nube. Los borrados también se sincronizan.

### Activar la nube (Supabase; puede ser el mismo proyecto de facturación)

1. En Supabase → **SQL Editor**, ejecutar `asistente/supabase/schema.sql` (crea las tablas `asistente_registros`, `asistente_equipos` y `asistente_miembros` con seguridad por cuenta y por equipo). Se puede volver a ejecutar sin perder datos: también actualiza una versión anterior.
2. En **Authentication → URL Configuration** agregar la dirección publicada de `/asistente/`.
3. Copiar *Project URL* y *anon public key* en `asistente/js/config.js`. Nunca la *service_role key*.
4. Publicar. En cada celular: *Ajustes → Sincronización → Entrar* (la primera vez con internet). Todos los dispositivos que entren con la misma cuenta comparten los datos; los datos que ya había en el celular se suben al iniciar sesión.
5. Para trabajar con varios ingenieros: el administrador crea el equipo en *Ajustes → Equipo de ingenieros* y comparte el código; cada ingeniero crea su propia cuenta y se une con el código.

Sin nube configurada, los datos quedan solo en ese navegador: use *Ajustes → Respaldos*.

## Pruebas

```
cd asistente
npm test                                          # fechas, agenda, rotación, dosis, costos, carencia, ruta, clima, sincronización, equipo, Gemini, voz
python3 -m http.server 8765 --directory ..        # en otra terminal
NODE_PATH=$(npm root -g) node tests/e2e.mjs /tmp/capturas   # navegador, computador y celular (nube, Gemini, clima y mapa simulados; prueba sin internet)
NODE_PATH=$(npm root -g) node tests/voz.e2e.mjs /tmp/capturas   # voz: dictado y Gemini simulados, formularios llenados por voz
NODE_PATH=$(npm root -g) node tests/portafolio.e2e.mjs /tmp/capturas   # portafolio: fotos, ficha, precio, dosis y costo en una aplicación
```

Las reglas de seguridad de la base de datos se prueban en un PostgreSQL vacío: `supabase/pruebas/stub.sql` (imita lo mínimo de Supabase), luego `schema.sql` y `supabase/pruebas/prueba.sql` (todas las filas deben salir `t`).

Librerías incluidas en `vendor/` (funcionan sin internet): jsPDF y jsPDF-AutoTable (MIT) para la receta, y Leaflet 1.9.4 (BSD-2) para el mapa. El fondo del mapa es de OpenStreetMap.
