# Asistente Agrobiolquim

Aplicación web (celular y computador, en español) para el trabajo de campo del ingeniero: registro de agricultores, aplicaciones con cálculo automático de la próxima fecha, historial semanal y rotación de ingredientes activos con inteligencia artificial (Gemini). Funciona sin internet y sincroniza sola cuando vuelve la conexión.

*Creada por Ing. Rafael Patiño.*

Dirección una vez publicada: `https://raphael2393.github.io/agro-biolquim-web/asistente/`

## Funciones

| Pantalla | Qué hace |
|---|---|
| Ingeniero | La primera vez pide registrar al ingeniero que usará la app en ese dispositivo (título, nombre, celular, país). Cada vez que se abre muestra «Bienvenido, Ingeniero …». Su nombre va en los recordatorios y en las aplicaciones que registre. Se cambia en *Ajustes*. |
| Inicio y agenda | Logo con los nutrientes girando (igual que el sitio web). Búsqueda rápida por nombre (sin importar tildes), cédula o celular. Aplicaciones vencidas, de hoy y de los próximos 7 días, con botón para registrar y recordatorio por WhatsApp al agricultor. |
| Agricultores | Nombre, cédula (no se repite), celular, país, ubicación escrita y **ubicación GPS** del celular (enlace a Google Maps). Varios cultivos por agricultor, cada uno con extensión (ha, m², cuadras, fanegadas o plantas), variedad y fecha de siembra. |
| Registrar aplicación | Fecha, tipo (protección, nutrición, suelo), problema, productos del catálogo, ingredientes activos del mercado u otro producto, dosis y litros de agua. Frecuencia **semanal, quincenal, mensual u otro intervalo**, sugerida según el cultivo y editable por el técnico. Muestra la **fecha de la próxima aplicación** y avisa si se repite el modo de acción de la aplicación anterior. |
| Seguimiento semanal | Visita de la semana: estado, etapa del cultivo, plagas observadas, incidencia, observaciones y recomendaciones. |
| Historial | En la ficha de cada agricultor, todo agrupado por semana (semana ISO). «Historial de la semana» muestra todos los agricultores, con navegación entre semanas y descarga a Excel (CSV). |
| Rotación con IA | Análisis local (sin internet) con los grupos FRAC/IRAC: repeticiones, grupos a evitar, sus productos y los ingredientes activos del mercado de otros grupos. Además, **plan con IA** (Gemini, de Google): plan de las próximas aplicaciones con fechas, mejores opciones del mercado y buenas prácticas; opcionalmente busca en internet las marcas disponibles en el país. Se puede enviar al agricultor por WhatsApp. |
| Mis productos | Los productos que maneja el ingeniero: nombre comercial, ingrediente activo, grupos FRAC/IRAC, usos y dosis. |
| Ajustes | Ingeniero, sesión de la nube, clave y modelo de Gemini, respaldos (descargar / restaurar). |

## Inteligencia artificial (Gemini)

1. Crear una clave gratis en `aistudio.google.com/apikey` (el plan gratuito tiene un límite de consultas por día; para más, se activa la facturación en Google Cloud).
2. En la app: *Ajustes → Inteligencia artificial (Gemini) → Guardar clave*. Con «Probar clave y ver modelos» se elige el modelo (por defecto `gemini-2.5-flash`).

La clave queda **solo en ese dispositivo** (no va en los respaldos ni en la nube) y la app llama a Gemini directamente desde el navegador; úsela solo en equipos propios. Con «Buscar en internet» Gemini consulta Google para confirmar marcas comerciales y muestra las fuentes.

Las recomendaciones (locales o de la IA) son orientativas: el ingeniero debe validarlas, respetar la etiqueta, la dosis máxima, el periodo de carencia y el registro ICA / Agrocalidad del producto para el cultivo.

## Sin internet y sincronización

Todo se guarda **primero en el dispositivo**, así que se puede registrar en el campo sin señal. La cabecera muestra el estado: «📱 Solo local», «📴 Sin internet (n)» con los cambios en espera, «🔄 Sincronizando», «✅ Al día».

Si la nube está configurada y se inició sesión, la app sube los cambios y baja los de otros dispositivos **en cuanto vuelve la conexión**, al abrirla, unos segundos después de cada cambio y cada minuto. Un cambio que aún no se ha subido nunca se pisa con lo que llega de la nube. Los borrados también se sincronizan.

### Activar la nube (Supabase; puede ser el mismo proyecto de facturación)

1. En Supabase → **SQL Editor**, ejecutar `asistente/supabase/schema.sql` (crea la tabla `asistente_registros` con seguridad por cuenta).
2. En **Authentication → URL Configuration** agregar la dirección publicada de `/asistente/`.
3. Copiar *Project URL* y *anon public key* en `asistente/js/config.js`. Nunca la *service_role key*.
4. Publicar. En cada celular: *Ajustes → Sincronización → Entrar* (la primera vez con internet). Todos los dispositivos que entren con la misma cuenta comparten los datos; los datos que ya había en el celular se suben al iniciar sesión.

Sin nube configurada, los datos quedan solo en ese navegador: use *Ajustes → Respaldos*.

## Pruebas

```
cd asistente
npm test                                          # fechas, semanas, agenda, búsqueda, rotación, sincronización, Gemini
python3 -m http.server 8765 --directory ..        # en otra terminal
NODE_PATH=$(npm root -g) node tests/e2e.mjs /tmp/capturas   # navegador, computador y celular (nube y Gemini simulados, prueba sin internet)
```
