# Setlist Tempo

App Android para músicos:

- **Metrónomo** con rueda (gira con el dedo, 120 BPM por vuelta), botones ±1 / ±5, escribir el BPM a mano y botón **TAP**.
- **Biblioteca** de canciones con tempo, compás, artista y notas. Búsqueda (por título, artista o BPM) y orden.
- **Playlists / setlists**: reordenar, reproducir y avanzar de canción con ‹ › (cada canción carga su tempo).
- **Detector de BPM**: elige un MP3 (máx. 12 MB / 5 min), analiza el fragmento de 12 s con más energía sin subir el audio y aplica el tempo al metrónomo. Permite ÷2 / ×2.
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

Todo el código de la interfaz está en `www/` (`index.html`, `style.css`, `app.js` y `bpm/`, sin bundler).
Después de cambiar algo: `npx cap sync android` y vuelve a compilar.
También puedes probarla rápido en el navegador: `python -m http.server 8000 --directory www` y abre `http://localhost:8000` (el Worker del detector necesita HTTP, no `file://`).

## Detector de BPM

El análisis usa `essentia.js` 0.1.3 (`RhythmExtractor2013` en modo `multifeature`) dentro de un Web Worker, con el audio decodificado localmente. Para mantenerlo rápido, elige el fragmento de 12 s con más energía de la canción (evita intros silenciosas y breakdowns) y lo convierte a mono 44.1 kHz antes de enviarlo al Worker. Si el audio dura menos de 12 s, analiza la canción completa.

El resultado, el metrónomo, la biblioteca y las playlists usan siempre **BPM enteros** (redondeo al entero más cercano), incluidos los atajos ÷2 / ×2. El análisis tiene un límite de **30 segundos**: si se supera, se cancela la lectura, se cierra el contexto de decodificación, se termina el Worker y se muestra un error. No hay CDN ni se envía audio a ningún servidor.

`npm install` (o `npm ci`) copia los archivos necesarios desde `node_modules` a `www/vendor/essentia` mediante `scripts/prepare-essentia.mjs`; esa carpeta está ignorada por Git. Para ejecutar las pruebas: `npm test`.

Essentia.js se distribuye bajo **AGPL-3.0**. Conserva `www/vendor/essentia/LICENSE`, `AUTHORS.md` y `NOTICE.txt`; si distribuyes la app, cumple la licencia.

## Notas

- El APK generado es de **depuración** (firmado con la llave debug): sirve para instalar directo. Para publicar en Google Play hay que generar un APK/AAB firmado con tu propia llave.
- Para cambiar nombre o paquete: `capacitor.config.json` (`appName`, `appId`) y luego `npx cap sync android`. El ícono es el predeterminado de Capacitor; se puede reemplazar con `@capacitor/assets`.
