# Instalador Android del Asistente Agrobiolquim

App Android (Trusted Web Activity) que abre
https://raphael2393.github.io/agro-biolquim-web/asistente/ en Chrome, a pantalla
completa y con su propio ícono. No guarda datos propios: usa los mismos datos de
la app web en ese celular.

El APK ya compilado está en `asistente/descargas/Agrobiolquim.apk` y se descarga
desde la app (Ajustes → Instalador para Android).

## Volver a compilar

Requiere JDK 17 o más nuevo y el SDK de Android (plataforma 35, build-tools 35).

```bash
cd android
echo "sdk.dir=/ruta/al/android-sdk" > local.properties
export AGB_KEYSTORE=/ruta/agrobiolquim.keystore AGB_KEYSTORE_PASS='la-clave'
gradle assembleRelease      # APK: app/build/outputs/apk/release/app-release.apk
gradle bundleRelease        # AAB para Google Play: app/build/outputs/bundle/release/
```

La llave de firma (`agrobiolquim.keystore`) **no** va en el repositorio. Guárdela:
las actualizaciones deben firmarse con la misma llave para instalarse encima.
Suba `versionCode` en `app/build.gradle` en cada versión nueva.

## Pantalla completa sin barra de dirección

Chrome muestra una barra pequeña con la dirección hasta que el sitio confirme que
la app es suya. Para quitarla hay que publicar en
`https://raphael2393.github.io/.well-known/assetlinks.json` (repositorio
`raphael2393.github.io`):

```json
[{"relation":["delegate_permission/common.handle_all_urls"],
  "target":{"namespace":"android_app","package_name":"ec.agrobiolquim.asistente",
    "sha256_cert_fingerprints":["2B:DE:83:1D:0B:A8:CE:C6:D0:96:5D:3E:4F:53:6F:F3:79:70:F9:C3:79:74:34:55:79:DA:33:5F:7B:81:CF:E3"]}}]
```

Si la app se sube a Google Play con firma de Google, agregue también la huella
que muestra Play Console (Configuración → Integridad de la app).
