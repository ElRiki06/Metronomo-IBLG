# Auditoría del estado actual

11 de diciembre de 2026 · hechos locales salvo indicación expresa. Base `master...origin/master`, HEAD `ff29fb9`, sin divergencia indicada por las referencias locales. No se hizo fetch. `git status -sb` inicial solo `?? MetronomoIBLG.apk`. Índice y diff rastreado sin cambios. Conservar APK ajeno sin añadirlo. Historial anterior `fcae19c` YouTube/descarga, `c515d8b` MP3, `3781f35` inicial. 90 rutas rastreadas. Sin AGENTS.md ni documentación de arquitectura rastreados. Instrucción recibida sobre Cloudflare aplicable, hay `backend/wrangler.jsonc`. Ninguna operación cloud.

## Mapa reproducible

`git ls-files`, `git log -4 --oneline`, `git status --short --branch`, `git diff --stat` y `git diff --cached --stat`. README.md describe API 22, rueda, MP3, copia de recursos, AGPL y APK debug. Queda corto sobre catálogo, backend y requisitos de WebView. El propietario reporta pruebas previas Safari y emulador de Playlists. No se extrapolan al nuevo diseño.

|Área|Archivos y papel|
|---|---|
|Raíz|package.json privado 1.0.0, package-lock.json resuelve @capacitor/core, android y cli 6.2.4, app 6.0.3 (MIT), essentia.js 0.1.3 AGPL-3.0. capacitor.config.json apunta a www, fondo #0e1014, com.setlisttempo.app. Sin bundler.|
|Empaquetado|scripts/prepare-essentia.mjs copia dos UMD, LICENSE y AUTHORS.md, escribe manifest.json con bytes y SHA-256 y NOTICE.txt en www/vendor/essentia ignorado. postinstall y prepare:essentia lo ejecutan. sync prepara y sincroniza, apk añade assembleDebug. test también escribe, se evitó.|
|Web|www/index.html 15.624 B, style.css 25.241, playlist-drag.js 6.560, app.js 50.974. Scripts clásicos al final (292–297) en ese orden JS, luego bpm/analysis.js 6.739, youtube-url.js 2.761, youtube.js 11.875 y detector.js 17.310. bpm/detector.worker.js 2.889 solo al analizar.|
|Android|android/settings.gradle y capacitor.settings.gradle, build.gradle, variables.gradle, wrapper 8.2.1, AGP 8.2.1, Java 17 en app/capacitor.build.gradle generado, AndroidX Activity 1.8.0, AppCompat 1.6.1, WebKit 1.9.0. app/build.gradle versión 1/1.0, min 22, compile y target 34. Recursos res/values, layout, xml, drawable y mipmap de lanzamiento normales, redondos y adaptativos v26.|
|Worker|backend/package.json y lock propios, Node ≥22.12, TypeScript 5.9.3, Vitest 5.1.2, Wrangler 4.170.0, types 5.20261201.1, tsconfig.json y worker-configuration.d.ts. dev/deploy/types usan Wrangler, check reúne typecheck y test. compatibility_date 2026-12-02. Estado remoto sin verificar.|
|CI|.github/workflows/build-apk.yml escucha push main/master y workflow_dispatch. Ubuntu, Node 20, Java 17, npm ci, cap sync android, assembleDebug, artefacto setlist-tempo-apk con app-debug.apk. No corre pruebas ni instala backend. Sin paso explícito de reutilización de firma.|

## Ciclo de vida web

- `www/index.html:5–146,288` mantiene cuatro secciones. `style.css:1–46,78,216–285,288–475` usa tema naranja/cian y fuentes del sistema, raíz fija, #main desplazable, .view limitada a 520 px, dial hasta 300 o 230 en baja altura, modal 420/88%, safe areas parciales, navegación oculta en detector y algunas reglas de movimiento reducido. A 360 × 740 observé rueda a 100 Andante, cinco ajustes, cuatro puntos, compás, sonido, TAP/Iniciar y detector antes del pliegue. Guardar y descargar requieren scroll.
- `www/app.js:1–116,659–692,1076–1178` es una IIFE con estado compartido. Al inicio buildTicks, renderBeats, renderAll, updatePlayBtn, incluso listas invisibles. Delegación por closest de data-m, data-tab, data-step, data-action y listeners directos de búsqueda, orden, compás y sonido. showTab cancela arrastre, guarda scroll de playlists, llama onLeave del detector, activa clases/aria-current y vuelve a pintar Biblioteca o Playlists. Pone otros scroll a cero. onBack vía App resuelve modal, arrastre, detector, detalle, procedencia de Biblioteca, metro y exitApp. Sin pila web ni observador general de pausa.
- `app.js:694–816` openModal conserva disparador y scroll al encadenar, reemplaza #modal-card y modalApi, asocia título/pregunta, mueve foco y aísla #app con inert y aria-hidden. focusin y Tab contienen foco, Escape y fondo cierran, visualViewport ajusta selector. closeModal limpia y vuelve al disparador conectado. Hay focos diferidos de BPM y detector que compiten con cierres rápidos. `817–914` formulario, menú, confirmación y alta desde Biblioteca. `390–438` filtra al escribir, ordena y sustituye todas las filas. focusLibrarySong recupera el botón tras render.
- `app.js:294–349,438–595` separa playlist abierta y lista cargada. playFromList carga sin iniciar, enfoca título, stepList sin bucle. syncListIndex conserva índice si coincide o busca primera aparición. loadSong cambia BPM y compás sin parar, reduce beatIdx módulo longitud. renderPlaylists usa diccionario sin prototipo y distingue índice, detalle, edición, vacíos y cargada por índice o primer ID. refreshPlaylist sincroniza, guarda, repinta y restaura foco/scroll.
- `playlist-drag.js:4–153` acopla asa a dos padres y data-position. Umbral 5 px, clon oculto a lectores, filas físicas provisionales, rAF y borde de 56 px para autoscroll hasta 20 px por cuadro. finish valida área, restaura o llama commit una vez. Pointer/captura o touch/ratón, cancelación por segundo contacto, blur, resize, ocultación y pérdida de captura. Cambiar envoltorios o aplicar transform durante el gesto afecta la geometría.
- `app.js:581–658,915–1032` mueve por splice y corrige índice activo. Deshacer LIFO por lista durante 15 s desde última retirada, vecinos, conteo previo y detached para reconectar. deleteSong invalida entradas. Selector ordenado con búsqueda normalizada, checks persistentes entre filtros y protección de duplicados. La sugerencia de copia es única, el nombre elegido puede repetirse. Eliminar lista mantiene canciones.

## Estado y audio observados

`app.js:29–104,201–245,800–815,1034–1073` normaliza al leer, descarta campos no enumerados, recorta cadenas, convierte IDs y poda referencias. save captura excepción sin avisar. saveSoon espera 250 ms. Importar JSON agrega IDs faltantes sin exigir versión, hace búsquedas lineales por elemento, poda y guarda tras mutar. Exportar copia texto por Clipboard o execCommand. El test `tests/playlists.browser.cjs:472–488` exige claves exactas, playlist sin extras en legado y conserva el ID literal `__proto__`. Ver contrato [05](05-DATA-AND-AUDIO-CONTRACTS.md).

|Autoridad actual|Efecto comprobado|
|---|---|
|state, persistedBpm, run, playlistView|BPM visible y durable pueden diferir. Catálogo limpia current/list, taps y beatIdx, impide guardar canción. Dial y pasos heredan transitoriedad. TAP efectivo, entrada manual, carga y MP3 vuelven a persistir. MP3 usa setBpm y no borra explícitamente la canción.|
|`app.js:116–198`|Un AudioContext perezoso. resume sin esperar resolución. playing inicia 80 ms adelante. setInterval cada 25 ms llena 120 ms sobre currentTime. Triángulo 1500/1000 Hz, ganancia pico 1/0,65 a 3 ms y caída exponencial a 55 ms, fin 70 ms. Silencio omite oscilador. Primera posición acentuada. nextNoteTime suma 60/BPM. flashQ se consume en drawLoop rAF.|
|`app.js:201–291,351–389`|Cambios no reescriben audio ya programado. TAP usa hasta ocho marcas Date.now, reinicia con pausa >2000 ms, vibración 8 ms. Dial 24 marcas, atan2 relativo con corrección de ±180, ratón/touch separados. renderMetro actualiza también contexto, compás y lista.|
|Puente|MainActivity.java solo extiende BridgeActivity. AndroidManifest.xml principal declara INTERNET, FileProvider privado, allowBackup, singleTask y configChanges, sin bloqueo de orientación, servicio, foco o motor. Plugin App integrado. JSExport.java instalado genera Capacitor.Plugins y addListener. Bridge.java fija valores por defecto 60 para WebView Android y 10 para proveedor Huawei, escalas distintas. No se inspeccionó manifiesto fusionado.|
|Parada|stop limpia timer, cola visual y wake de navegador. No retiene fuentes agendadas para cortarlas ni cancela rAF por ID. La promesa wake puede terminar después de parar. Sin propietario nativo que garantice continuidad.|

**Hipótesis a reproducir** bajo carga, scheduler puede recuperar plazos vencidos en ráfaga, un clic quedar tras stop y un reinicio rápido duplicar drawLoop. No se midió salida acústica. Ocultar la Activity puede suspender JS. La mera presencia de wakeLock no garantiza audio.

## Detectores y fronteras

- `bpm/detector.js:25–119,145–219,238–396,431–502` inicializa controles, open/close retorna a metro, onLeave resetea, setSource cancela o esconde el otro origen. FileReader, OfflineAudioContext 44.100 Hz, secuencia de petición, temporizador 30 s y limpieza de lectura, contexto si admite close y Worker. `analysis.js:8–22,55–149` 1–300 s, hasta 12 MiB, energía por segundos y mezcla mono de hasta 529.200 muestras transferidas. Se decodifica todo antes de reducir. Estéreo float32 a 5 min y 44,1 kHz representa ~101 MiB solo PCM. La selección recorre señal en hilo UI.
- `detector.worker.js:4–90` importScripts local, WASM embebido y Core, RhythmExtractor2013 multifeature con parámetros 250/40, evidencia confianza ≥2 y pico ≥0,0001, resultado entero, no-pulse/error y liberación de vectores. La confianza no es porcentaje.
- `youtube-url.js:9–87` lista cerrada, watch, shorts y enlace corto, máximo 2048, ID de 11. `youtube.js:72–230,321–369` secuencia, aborto, 15 s, valida título, artista, origen y BPM positivo o null. `backend/src/index.ts:108–180` GET /api/health, OPTIONS y POST /api/bpm/youtube. http.ts restringe CORS incluyendo orígenes locales y redes privadas, no-store. env.ts y errors.ts tipan bindings y fallos. validation.ts exige JSON limitado a 1024 B con videoId. Limitadores IP 4 y ubicación 8 por 60 s según configuración. sonovault.ts consulta enlaces y luego pista, 5 s por petición por defecto, límite 64 KiB, errores normalizados. No tratar CORS como autenticación. No llamar al servicio en pruebas.
- `jscpd.cmd --reporters ai --summary --ignore "**/vendor/**" www` dio 4 clones, 1,2%. detector.js 471–478/485–502 frente a youtube.js 284–291/299–316, youtube.js 186–191/210–215 e index.html 210–216/259–265. Compartir estilo/estado visual del análisis en 8.1. Conservar por separado validación, cierre y mensajes de cada flujo. No justifica una reescritura.

## Evaluación parcial de accesibilidad

Referencia [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/) y [guía de interfaces](https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md). Exploración de la SPA anterior. Muestra dirigida de metrónomo, Biblioteca poblada, índice, detalle, edición, selector vacío por filtro, formularios y detector. Sin muestra aleatoria ni motor AccessLint disponible. Inspección directa de código, árboles de accesibilidad de Playwright y suite de teclado. Sin subagentes. No constituye certificación.

|Gravedad y base|Criterio, evidencia y siguiente control|
|---|---|
|Seria ●|2.1.1 y 4.1.2. app.js:414 genera div pulsable load-song sin semántica ni teclado. En ambos árboles solo texto y botón Opciones. Convertir en botón y probar Enter/Espacio en 6.1.|
|Seria ●|4.1.2. index.html:106 #sort figura como combobox sin nombre en ambos árboles. Asociar etiqueta en 6.1.|
|Moderada ◐|index.html:31 rueda anunciada como imagen. Ya hay alternativas. Revisar 2.5.7 y control de valor con lector en 3.1. style.css:28,227 y app.js:735 requieren reflujo y foco no oculto con teclado real.|
|Moderada ◐|app.js:618 caducidad de Deshacer, revisar tiempo suficiente y posible recuperación según 2.2.1. No cambiar duración sin decisión. app.js:107 toast y 733 errores, verificar 4.1.3.|
|Humana ○|TalkBack en Android y VoiceOver en Safari, foco al cerrar, anuncios, precisión táctil y legibilidad durante ensayo.|

Balance sobre los 55 criterios A/AA de referencia, 2 fallos verificados, 0 aprobados globalmente, 53 indeterminados por cobertura parcial, 0 declarados no aplicables. Los éxitos de flujos individuales se registran aparte.

## Evidencia experimental

Windows, Node 24.21.0, Playwright externo 1.64.0. Comandos en [07](07-QA-AND-COMPATIBILITY.md). 29/29 Node. Chromium 156.0.8078.4 pasó 24 de 25, omite MP3 sin variable. WebKit 27.2 Windows, binario 2368 forzado frente a 2370 esperado, 23 de 25, omite además CDP táctil. Cero fallos en esas ejecuciones. Primer intento Chromium bloqueado en loopback por sandbox, repetición autorizada. YouTube interceptado. Ensayo adicional en memoria de MP3 sintético 14 s a 120 BPM. Tras permitir rutas locales anidadas en el interceptor, Chromium cargó Worker y ambos UMD, detectó y aplicó 120. WebKit sin AudioContext ni OfflineAudioContext mostró error de soporte. No equivale a Safari.

Backend sin node_modules, tsc y vitest locales ausentes, no ejecutados los cuatro archivos de backend/test (cors, handler, sonovault y validation). Android sin ejecutar. ExampleUnitTest es plantilla y ExampleInstrumentedTest espera com.getcapacitor.app, distinto del real. No hay evidencia de precisión nativa ni de tablet real.

|Motor y canciones|loadEventEnd / último LCP observado (ms)|Elementos al inicio|Biblioteca p50 / p95 ms|rAF p95 / máximo ms|
|---|---|---:|---|---|
|Chromium 0|209,8 / 208|271|2,1 / 14,2|16,7 / 16,8|
|Chromium 1000|251,9 / 204|7268|103,7 / 168,5|200 / 216,6|
|WebKit 0|130 / 238|271|3 / 21|17 / 33|
|WebKit 1000|152 / 200|7268|282 / 331|315 / 342|

Una carga por celda a 360 × 740, respuestas locales interceptadas, sin limitación de CPU. Diez entradas programáticas showTab con lectura de offsetHeight y veinte intervalos rAF de ida y vuelta, rango más próximo. Chromium informó 0 y 10 tareas largas respectivamente durante cambios, una de 50 ms al cargar 1000. Sin comparación válida de long tasks en WebKit. Ocho recursos al inicio, sin Essentia. Son costes de JS y layout forzado, no INP ni FPS físicos. Sin traza persistida, CLS de campo, memoria retenida, batería ni medición en hardware. Prioridad alta a evitar render oculto y reconstrucción completa, media a invalidar solo datos cambiados. No atribuir estas cifras a animaciones futuras.
