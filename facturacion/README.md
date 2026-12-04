# Agrobiolquim — Facturación y Plantulación

Aplicación web (celular y computador, en español) para gestionar clientes, productos, ventas de plantas y recibos de anticipo para **Colombia** y **Ecuador**, con vista previa, PDF, historial y respaldos.

Dirección una vez publicada: `https://raphael2393.github.io/agro-biolquim-web/facturacion/`

> **Importante.** La aplicación prepara **documentos comerciales y PDF**. No está conectada con la DIAN ni con el SRI: no emite facturas electrónicas, no genera CUFE, claves de acceso ni sellos oficiales. El código de barras identifica el documento dentro de la aplicación y no demuestra autorización tributaria.

## Funciones

| Módulo | Qué hace |
|---|---|
| Facturación Colombia | Factura de venta, cotización, remisión o cuenta de cobro. IVA por producto (gravado con tarifa configurable, exento, excluido o por definir). |
| Documentos de venta Ecuador | Factura, nota de venta o proforma, en USD o COP con los datos del emisor ecuatoriano. El tipo permitido depende del régimen configurado (general / RIMPE emprendedor → factura; RIMPE negocio popular → nota de venta). La nota de venta no discrimina IVA. |
| Venta de plantas | Tomate Pietro, Eterei u otra variedad; franca o injertada; uno o dos ejes; portainjerto; pedidos mixtos. La cantidad son plantas individuales (los ejes no la multiplican). El PDF agrega un **anexo de trazabilidad** (lotes, semilla, siembra, injerto, edad al despacho, vivero, origen, destino, transportista, placa, guía, permisos, condición). |
| Recibos de anticipo | Perfil Ecuador o Colombia; moneda COP o USD sin cambiar el receptor. Abono por valor o porcentaje, saldo, plazos de entrega por partida y entrega completa (plazo más largo). Firmas del ingeniero encargado y del cliente. Consecutivo propio `ANT-10000`. |
| Clientes | Registro, búsqueda por nombre o identificación, detección de duplicados. |
| Catálogo | VitalHumic K-3, TotalGreen, HumiRoot y PegaGreen (sin precios: se registran a mano). Precios separados por país y moneda, nunca convertidos. |
| Historial | Búsqueda por cliente, identificación o número; filtros; acumulados separados en COP y USD; abrir, volver a descargar el PDF, imprimir, compartir, editar, duplicar, anular. |
| Configuración | Datos de la empresa por país, perfiles de anticipo, plazos (30 / 45 / 70 días) y condiciones. Los datos de ejemplo (p. ej. "Calle Sucre 123") se marcan como ejemplo en pantalla y en el PDF hasta confirmarlos. |
| Respaldos | Exportar y restaurar (combinar o reemplazar) un archivo `.json`. |
| Vista de demostración | Datos ficticios guardados aparte; no toca ventas ni consecutivos reales. |

**Código QR y lote en cada documento.** Al guardar, cada documento recibe su número consecutivo y un código QR; las facturas y documentos de venta (incluida la venta de plantas) reciben además un **número de lote** (`LT-00001`, `LT-00002`…). El número y el lote nunca se repiten y no cambian al editar. El QR abre `ver.html` con los datos del documento contenidos en el propio enlace (después de `#`, que no se envía al servidor). Por eso funciona aun en modo local, sin nube. El botón **"Abrir enlace del QR"** del visor muestra lo que verá quien lo escanee. Los recibos de anticipo tienen su consecutivo `ANT-` y QR, pero no lote.

Reglas que la aplicación garantiza:

- Lotes `LT-00001` en adelante, uno por documento de venta, únicos (también en la nube: índice único y asignación en el servidor). Los documentos guardados antes de esta función reciben su lote al abrir la app, en orden de creación.
- Consecutivos desde **10000**, independientes para ventas y anticipos; un documento guardado conserva su número al editarlo; los documentos no se borran, se **anulan**.
- Cada documento guarda una copia de los datos del emisor y del cliente; cambiar la configuración después no altera documentos ya emitidos.
- Total = Σ (cantidad × precio − descuento) [+ IVA si aplica]; abono porcentual = total × % ÷ 100; saldo = total − abono; el abono debe ser mayor que cero y no superar el total.
- Fechas en días calendario, correctas al cambiar de mes o de año (incluidos años bisiestos).

## Estructura

```
facturacion/
  index.html            interfaz
  css/app.css           estilos (verde institucional, blanco, dorado; móvil e impresión)
  js/app.js             arranque, menú, rutas, inicio de sesión
  js/config.js          conexión a la nube (vacío = modo local)
  js/store.js           almacenamiento local y en la nube (Supabase)
  js/calc.js            cálculos (líneas, IVA, anticipos, plazos)
  js/layout.js          datos que se imprimen en cada documento
  js/render-html.js     vista previa / impresión
  js/render-pdf.js      PDF (carta, páginas numeradas, anexo)
  js/barcode.js         código de barras interno (Code 128)
  js/views/             pantallas (editor, clientes/productos, historial, configuración)
  vendor/               jsPDF y jsPDF-AutoTable (MIT), incluidos para funcionar sin internet
  supabase/schema.sql   base de datos en la nube con seguridad por cuenta
  tests/                pruebas automáticas
  sw.js, manifest       instalable como app y uso sin conexión
```

No requiere compilación ni dependencias: son archivos estáticos.

## Uso local / instalación

1. Desde la raíz del repositorio: `python3 -m http.server 8080`
2. Abrir `http://localhost:8080/facturacion/`.
3. En el celular, con la página publicada en HTTPS, usar "Agregar a pantalla de inicio" para instalarla como app.

En **modo local** (sin nube) los datos quedan **solo en ese navegador**. Para pasarlos a otro dispositivo, use *Respaldos → Descargar* y luego *Restaurar* en el otro equipo. Haga respaldos con frecuencia.

## Publicación (GitHub Pages)

La carpeta se publica junto con el sitio: al fusionar en `main`, queda en `/facturacion/`. No se enlaza desde el sitio público y tiene `noindex`.

## Activar la nube (acceso desde varios dispositivos)

Se usa [Supabase](https://supabase.com) (PostgreSQL + inicio de sesión). Pasos:

1. Crear un proyecto en Supabase.
2. En **SQL Editor**, pegar y ejecutar `supabase/schema.sql`. Crea las tablas, las políticas de seguridad por filas (cada cuenta solo ve sus datos), los consecutivos atómicos y la protección del número de los documentos.
3. En **Authentication → URL Configuration**, poner como *Site URL* la dirección publicada de `/facturacion/`. En **Authentication → Providers → Email** decidir si se exige confirmar el correo. Si solo usted usará la app, desactive el registro público (*Allow new users to sign up*) después de crear su cuenta.
4. En **Project Settings → API**, copiar *Project URL* y *anon public key* en `js/config.js`:
   ```js
   export const NUBE = { SUPABASE_URL: 'https://xxxx.supabase.co', SUPABASE_ANON_KEY: 'eyJ...' };
   ```
   La *anon key* es pública por diseño; **nunca** ponga la *service_role key*.
5. Publicar. La app pedirá iniciar sesión. Para subir los datos que ya tenga en el navegador: antes de activar la nube, descargue un respaldo; después, inicie sesión y use *Restaurar → Combinar*.
6. Copias de seguridad: los planes pagos de Supabase hacen copias diarias automáticas; además puede descargar respaldos `.json` desde la app en cualquier momento.

Si ya había ejecutado una versión anterior de `schema.sql`, vuelva a ejecutarlo: agrega los lotes sin borrar datos.

Cómo se evitan consecutivos y lotes repetidos con varios dispositivos: el número lo asigna el servidor con la función `crear_documento`, que bloquea la fila del contador durante la transacción; además hay una restricción única `(cuenta, serie, número)`. Se probó con tres sesiones simultáneas creando 180 documentos: ningún número repetido ni salto.

Limitación actual del modo nube: requiere internet (no guarda sin conexión).

## Pruebas

```
cd facturacion
npm test                       # cálculos, fechas, consecutivos, respaldos (Node 18+)
python3 -m http.server 8765 --directory ..   # en otra terminal
node tests/e2e.mjs /tmp/salida # navegador: flujo completo en computador y celular (Playwright + pdftotext)
```

## Lo que falta para la emisión fiscal oficial

Para emitir comprobantes electrónicos válidos se necesita una integración aparte, con datos reales del contribuyente:

- **Colombia (DIAN):** habilitación como facturador electrónico, resolución de numeración, certificado de firma digital, XML UBL 2.1, CUFE, envío y validación previa por la DIAN (directamente o mediante un proveedor tecnológico autorizado), representación gráfica con QR.
- **Ecuador (SRI):** RUC y régimen confirmados, certificado de firma electrónica, XML del comprobante, clave de acceso de 49 dígitos, envío a los servicios web de recepción y autorización del SRI, RIDE.
- Verificar con un contador las tarifas de IVA vigentes de cada producto (insumos agrícolas, plantas, servicios) antes de habilitar la emisión. La aplicación no aplica ninguna tarifa automáticamente: cada producto inicia como "Por definir".

Mientras tanto, los PDF llevan una leyenda que indica que no son comprobantes electrónicos.
