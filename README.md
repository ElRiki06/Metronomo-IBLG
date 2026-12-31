# Setlist Tempo

Setlist Tempo es una app Android para músicos que necesitan preparar y ejecutar un set con tempos claros. Reúne metrónomo, biblioteca de canciones, playlists y detección de BPM en una sola interfaz pensada para uso rápido en ensayo o escenario.

> Estado del proyecto: en rediseño activo (Studio Edition). La base funcional ya existe, pero la experiencia visual y algunos flujos internos siguen evolucionando.

## Qué hace

- **Metrónomo práctico**: ajuste por rueda, botones de ±1 / ±5, entrada manual de BPM y tap tempo.
- **Biblioteca de canciones**: guarda título, artista, BPM, compás y notas; permite buscar y ordenar.
- **Playlists para setlists**: organiza canciones, reordena, reproduce desde una lista y navega con anterior/siguiente.
- **Detección local de BPM desde MP3**: analiza el archivo en el dispositivo (sin subir audio) usando Essentia.js en un Web Worker. Toma un fragmento de alta energía para acelerar el análisis y permite ajustar el resultado con ×2 / ÷2.
- **Consulta de BPM por enlace de YouTube**: busca el tempo en un catálogo externo a través de un backend propio en Cloudflare Workers. El resultado se aplica a la sesión actual y no se guarda en la biblioteca.
- **Respaldo local**: exportación/importación en JSON para mover datos entre dispositivos.
- **Uso offline-first**: la biblioteca, playlists y el metrónomo funcionan sin conexión. Solo la consulta por YouTube y enlaces externos requieren internet.

## Stack

- **Frontend**: HTML, CSS y JavaScript vanilla (sin bundler), servido desde `www/`.
- **App móvil**: Capacitor 6 + Android (minSdk 22, target/compileSdk 34).
- **Audio/análisis**: Web Audio API para el metrónomo y Essentia.js 0.1.3 para detección local de BPM.
- **Backend opcional**: Cloudflare Worker (`backend/`) en TypeScript para la consulta de BPM por YouTube/Sonovault.
- **CI**: GitHub Actions compila un APK debug instalable.

## Estructura del proyecto

```text
.
├── www/                  # UI web (entrada principal de la app)
│   ├── app.js            # Orquestación de estado, vistas y acciones
│   ├── audio/            # Motor de reproducción/tempo
│   ├── bpm/              # Detección local y consulta YouTube
│   ├── core/             # Datos, música y preferencias
│   ├── ui/               # Shell, navegación, sheets, motion, dial
│   └── views/            # Vistas
├── android/              # Proyecto Android/Capacitor
├── backend/              # Worker de Cloudflare para lookup de BPM
├── tests/                # Pruebas Node para lógica web
├── scripts/              # Utilidades de build/preparación
└── .github/workflows/    # CI para APK debug
```

## Desarrollo local

### Requisitos

- Node.js 20+ (recomendado)
- npm
- Para Android: JDK 17 y Android SDK / Android Studio

### Instalar dependencias

```bash
npm ci
```

`npm ci` ejecuta la preparación de Essentia.js y copia los archivos necesarios a `www/vendor/essentia/` (esa carpeta está ignorada en Git).

### Probar en navegador

```bash
python -m http.server 8000 --directory www
```

Abre `http://localhost:8000`.

> La detección local de BPM usa Web Worker, así que conviene probar por HTTP y no con `file://`.

## Pruebas

Frontend/lógica web:

```bash
npm test
```

Backend (requiere dependencias instaladas en `backend/`):

```bash
cd backend
npm ci
npm test
```

## Compilar APK (debug)

```bash
npm run apk
```

Salida esperada:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

También puedes abrir `android/` en Android Studio después de sincronizar:

```bash
npm run sync
```

## Backend de BPM por YouTube

El frontend consulta el endpoint configurado en `www/bpm/youtube.js`. El backend vive en `backend/` y expone:

- `POST /api/bpm/youtube` con `{ "videoId": "..." }`
- `GET /api/health`

Configuración local (no commitear secretos):

```bash
cd backend
# crear .dev.vars o .env local con:
# SONOVAULT_API_KEY=...
npm run dev
```

Notas de seguridad del backend:

- CORS restringido a orígenes locales/Capacitor.
- Validación estricta del body (`videoId` de 11 caracteres).
- Rate limiting por IP y global.
- Sin almacenamiento de secretos en el repositorio.

## Privacidad y seguridad

- El análisis de BPM desde archivo se hace localmente en el dispositivo/navegador.
- No se sube el MP3 a servidores propios.
- La biblioteca y preferencias se guardan en almacenamiento local.
- El respaldo JSON se genera bajo demanda por el usuario.
- No hay claves API dentro de `www/` ni en el código cliente versionado.
- Los archivos locales sensibles (`.env`, keystores, APKs locales, propiedades locales de Android, etc.) están ignorados por Git.

## Notas de distribución

- El APK de CI es de depuración (debug), útil para pruebas internas.
- Para publicar en tienda se requiere un flujo de firma release separado y gestión segura de credenciales.
- El package/app ID actual es `com.setlisttempo.app`.

## Licencias de terceros

Essentia.js se distribuye bajo AGPL-3.0. Este repositorio conserva los avisos de licencia en `www/vendor/essentia/` cuando se preparan los assets (`LICENSE`, `AUTHORS.md`, `NOTICE.txt`). Si distribuyes la app, asegúrate de cumplir con los términos de la licencia correspondiente.
