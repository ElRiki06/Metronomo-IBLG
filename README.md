# Setlist Tempo

App Android para músicos:

- **Metrónomo** con rueda (gira con el dedo, 120 BPM por vuelta), botones ±1 / ±5, escribir el BPM a mano y botón **TAP**.
- **Biblioteca** de canciones con tempo, compás, artista y notas. Búsqueda (por título, artista o BPM) y orden.
- **Playlists / setlists**: reordenar, reproducir y avanzar de canción con ‹ › (cada canción carga su tempo).
- Funciona sin internet. Los datos se guardan en el teléfono; hay **Respaldo** (copiar/pegar JSON) para pasarlos a otro dispositivo.

Compatible con **Android 5.1 (API 22) en adelante**.

## Obtener el APK (la forma más fácil: GitHub Actions)

1. Crea un repositorio en GitHub y sube todo este proyecto (sin `node_modules`; ya está en `.gitignore`).
2. Entra a la pestaña **Actions → Build APK → Run workflow** (también corre solo en cada push a `main`).
3. Al terminar, descarga el artefacto **setlist-tempo-apk** → contiene `app-debug.apk`.
4. Cópialo al teléfono, ábrelo y permite "instalar apps de orígenes desconocidos".

## Compilar en tu PC

Requisitos: Node 18+, JDK 17 y Android SDK (o Android Studio).

```bash
npm install
npx cap sync android
cd android && ./gradlew assembleDebug      # Windows: gradlew.bat assembleDebug
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```

O abre la carpeta `android/` con Android Studio (`npx cap open android`).

## Editar la app

Todo el código de la interfaz está en `www/` (`index.html`, `style.css`, `app.js`, sin dependencias).
Después de cambiar algo: `npx cap sync android` y vuelve a compilar.
También puedes probarla rápido abriendo `www/index.html` en el navegador de la PC.

## Notas

- El APK generado es de **depuración** (firmado con la llave debug): sirve para instalar directo. Para publicar en Google Play hay que generar un APK/AAB firmado con tu propia llave.
- Para cambiar nombre o paquete: `capacitor.config.json` (`appName`, `appId`) y luego `npx cap sync android`. El ícono es el predeterminado de Capacitor; se puede reemplazar con `@capacitor/assets`.
