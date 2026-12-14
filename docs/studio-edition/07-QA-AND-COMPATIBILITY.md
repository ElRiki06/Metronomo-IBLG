# Calidad, compatibilidad y publicación

Las cifras de [01](01-CURRENT-STATE-AUDIT.md) son observaciones. Los umbrales siguientes son propuestas de aceptación, no promesas. Fecha de investigación 11 de diciembre de 2026. Revalidar versiones al integrarlas sin actualizar silenciosamente.

## Dependencias y coste

Se consultaron paquetes npm exactos en memoria, cotejando shasum del tarball y nombres/tamaños sin instalarlos. B = bytes sin comprimir de los archivos seleccionados salvo indicación. Congelar SHA-256 y texto de licencia en 1.1. No confundir tamaño de paquete, JS en ejecución, método DEX y variación real de APK.

|Pieza y referencia primaria|Distribución y licencia|Compatibilidad y prueba obligatoria|
|---|---|---|
|[Capacitor 6 Android](https://capacitorjs.com/docs/v6/android) y [App](https://capacitorjs.com/docs/v6/apis/app)|core/android/cli 6.2.4 y app 6.0.3 MIT ya presentes. Sin nuevos bytes de esas versiones. Java 17, min 22.|Puente inyectado observado en fuente. Medir getInfo, backButton, appStateChange y reconexión en 24/34/reciente. El valor 60 de Bridge.java no certifica las bibliotecas.|
|[Anime.js 3.2.2](https://github.com/juliangarnier/anime/tree/v3.2.2)|Candidato inicial. Cotejar MIT del artefacto exacto, notices, formato clásico local, bytes y SHA-256 en 1.1. Tamaño y disponibilidad efectiva pendientes.|Ejecutar prueba de parseo y uso real en WebView de Android 7 y reciente y Safari objetivo. Verificar global, carga offline y degradación CSS/FLIP propio con el script ausente.|
|[lucide-static 0.468.0](https://registry.npmjs.org/lucide-static/0.468.0), [licencia](https://lucide.dev/license/)|SVG individuales, ISC con atribución MIT de Feather según corresponda. Siete iconos de playlist 385–747 B cada uno. Copiar solo selección, objetivo ≤24 KiB. El paquete completo descomprimido mide 30.957.951 B.|Sprite inline de símbolos locales revisados, use con href y xlink:href para motores antiguos, o clonar SVG local conocido. Sin runtime de iconos, nombres accesibles incluso si falla render.|
|[Nunito 5.2.5](https://registry.npmjs.org/@fontsource%2Fnunito/5.2.5) de [Fontsource](https://fontsource.org/fonts/nunito/use)|files/nunito-latin-{500,700,800}-normal.woff2 16.504 + 16.312 + 16.488 = 49.304 B. OFL-1.1 con LICENSE.|Estáticas para evitar depender de ejes variables. Validar ñ, tildes, cifras, fuentes ausentes y fallback para otros alfabetos.|
|[Haptics 6.0.2](https://registry.npmjs.org/@capacitor%2Fhaptics/6.0.2), [API v6](https://capacitorjs.com/docs/v6/apis/haptics)|MIT, tarball 13.428 B, 72.447 B expandido. peer core ^6.0.0, Java 17, min heredado/22. Manifiesto de plugin aporta VIBRATE. No copiar dist/plugin.js de 4.258 B.|Fuente Haptics.java distingue pre26, 26+ y VibratorManager 31+. Verificar plugin sincronizado, ausencia de vibrador y política del SO. Medir delta nativo con artefactos de CI comparables.|
|[Keep Awake](https://developer.android.com/develop/background-work/background-tasks/awake/screen-on), [AudioTrack](https://developer.android.com/reference/android/media/AudioTrack)|APIs del sistema, sin paquete nuevo ni CDN. Java local. Builder disponible desde 23, contador de underruns desde 24.|Mantener min 22 mediante guardas y constructor legado si se alcanza API 22. Ruta de pantalla de Activity separada del [bloqueo de CPU de audio](https://developer.android.com/develop/background-work/background-tasks/awake).|
|[Essentia.js 0.1.3](https://mtg.github.io/essentia.js/docs/api/) y [licencia](https://github.com/MTG/essentia.js/blob/master/LICENSE)|AGPL-3.0. UMD WASM 2.562.470 B + Core 43.155 B, ya incluidos mediante postinstall. No cargar al inicio.|Requiere WebAssembly en Worker, FileReader y decodificación MP3. Sin soporte mostrar error localizado. Revisar obligaciones de distribución y fuente correspondiente antes de combinar y distribuir.|
|[Wrangler](https://developers.cloudflare.com/workers/wrangler/configuration/) y [Sonovault](https://sonovault.now/bpm-key-api)|Versiones del Worker en 01, proveedor remoto sin SDK móvil, rutas v1 actuales. Cero paquete extra en cliente.|Pruebas sin tráfico externo. Nunca enviar audio. No asumir disponibilidad remota por tests simulados.|

Medir Anime.js, fuentes e imágenes por separado y el delta de APK contra el mismo workflow y variante. No reutilizar tamaños del candidato descartado.

### Puerta temprana para dependencias web

En 1.1, antes de agregar o conectar una dependencia, fijar versiones mínima y representativa del WebView con evidencia del banco aprobado, además de Safari objetivo. Registrar versión de proveedor y motor, hash y artefacto exacto que se entregaría. Verificar parseo como script clásico, APIs disponibles, arranque y uso offline, registro de plugins, orden de carga, CSP y degradación cuando falle o falte cada script. Ejecutar un smoke en el WebView mínimo existente y en Safari objetivo cuando estén disponibles. Para Essentia incluir Worker, WASM, carga local y detector. Para animación, comprobar app operable con transición instantánea. Inspección de sintaxis y Chromium actual aportan evidencia preliminar. Si el motor mínimo o la licencia quedan indeterminados, mantener el adaptador opcional fuera de integración y continuar las tareas independientes. No cambiar el SDK ni instalar herramientas sin permiso.

## Cobertura por entorno

|Banco|Qué comprobar|Estado de este corte|
|---|---|---|
|Chromium Windows y WebKit Windows|Suite de interacción, regresión, accesibilidad estructural y métricas|Ejecución parcial en 01. WebKit sin Web Audio, binario de revisión distinta.|
|Safari real, macOS e iPhone o iPad|Activación por gesto, decodificación, VoiceOver, teclado, área segura, giro, historial, wake opcional|Pendiente. Antecedente de Playlists del propietario.|
|API 24 y 25, emulador y al menos un equipo físico API 24|Registrar proveedor/versión WebView real, probar mínimo disponible y actualizado compatible, servicios legacy, vibración, foco, memoria y audio bloqueado|Pendiente. Huawei HTTPS excluido.|
|API 26–30 emulada y muestra real disponible|Canal, inicio FGS, AudioFocusRequest, salida cableada y llamadas|Pendiente|
|API 31–32, 33 y 34|Inicio restringido en fondo, PendingIntent, notificación denegada, controles multimedia, tipo y permisos FGS, receptores|Pendiente|
|API 35, 36 y versión reciente disponible, al menos una física reciente|Foco, recortes, edge-to-edge según target, bloqueo, batería y restricciones del fabricante|Pendiente. Ejecutar con target real 34. Regla de foco para target ≥35 no implica cambiar target.|
|API 22–23|Inspección de guardas y smoke si hay dispositivo, sin elevar minSdk|Fuera del objetivo de certificación 24+|

Probar WebView antiguo sin optional chaining en scripts críticos, flex sin gap, altura sin dvh, sin ResizeObserver, inert, dialog completo, pointer capture, AbortController, visualViewport, wakeLock ni backdrop-filter. Desactivar por separado, mantener rutas Touch Events/ratón, foco manual, tamaño por resize, token de solicitud y fondo opaco. Forzar reducción con CSS y matchMedia. No deducir versión de WebView de la de Android. [WebView en Android](https://developer.chrome.com/docs/webview), [cambios 34](https://developer.android.com/about/versions/14/behavior-changes-14) y [foco](https://developer.android.com/media/optimize/audio-focus).

## Comandos y evidencia

Ejecutar en raíz con PowerShell, dependencias ya presentes y datos sintéticos. Revisar previamente que SETLIST_CAPTURES y SETLIST_MP3 no apunten a datos personales. No usar npx con descarga automática. En entorno autorizado de implementación correr además npm test sabiendo que prepara vendor. El script test actual usa una lista fija. En cada Q0 comparar el inventario de tests con las suites ejecutadas. Ejecutar todos los tests unitarios nuevos con el patrón de descubrimiento y listar explícitamente suites de navegador nuevas por motor. Registrar las omisiones. En la primera ficha futura autorizada para cambiar el runner, incorporar descubrimiento de unitarios sin absorber suites que requieran navegador, JVM o red.

```powershell
git status --short --branch
git diff --check
git diff --cached --check
node --test tests/analysis.test.js tests/essentia.test.js tests/youtube-url.test.js tests/main-page.test.js
node --test --test-reporter=spec "tests/*.test.js"
# Si Playwright es externo, indicar su carpeta instalada y el cache ya disponible
$env:SETLIST_PLAYWRIGHT = "$HOME/AppData/Local/npm-cache/_npx/257a462f87570f9c/node_modules/playwright"
$env:PLAYWRIGHT_BROWSERS_PATH = "$HOME/AppData/Local/ms-playwright"
$env:SETLIST_ENGINE = "chromium"
node --test tests/playlists.browser.cjs
$env:SETLIST_ENGINE = "webkit"
node --test tests/playlists.browser.cjs
# Solo si existen dependencias de backend, con fetch inyectado o simulado
npm --prefix backend run check
```

No continuar tras un comando fallido sin anotar su salida. La ruta local es orientativa. Si el WebKit esperado no está, no instalar por cuenta propia. Para reproducir el sondeo especial del corte con SETLIST_ENGINE=webkit y las rutas anteriores, solo en esta máquina, usar en proceso aislado el siguiente ajuste efímero. No sustituye la prueba con la versión correspondiente.

```powershell
$env:SETLIST_ENGINE="webkit"; node -e "const w=require(process.env.SETLIST_PLAYWRIGHT).webkit, launch=w.launch.bind(w); w.launch=()=>launch({executablePath:process.env.PLAYWRIGHT_BROWSERS_PATH+'/webkit-2368/Playwright.exe'});require('./tests/playlists.browser.cjs')"
```

Nuevos tests web bajo tests/studio.browser.cjs, ejecutar `node --test tests/studio.browser.cjs` por motor con servidor de la suite reutilizado, rutas externas bloqueadas desde contexto y mocks registrados antes de navegar. Para JVM, desde android, `.\gradlew.bat --offline :app:testDebugUnitTest` con entorno previamente preparado y sin ensamblar APK. Para físicos usar **exclusivamente APK de Actions del SHA correspondiente** tras autorización. Sin compilar androidTest local. Si falta sincronización nativa o wrapper en caché, registrar bloqueo. No presentar pruebas de Java puro como evidencia de audio. En dispositivo de prueba autorizado registrar `adb shell dumpsys webviewupdate`, `adb shell dumpsys media_session`, `adb shell dumpsys meminfo com.setlisttempo.app` y `adb shell dumpsys gfxinfo com.setlisttempo.app framestats` filtrando información privada. Complementar con Perfetto, trazas de WebView y medición acústica.

## Catálogo de pruebas

Cada código denota una batería, no una prueba existente salvo Q0. TDD para cambios, especificar aserción que fallaría, comprobar rojo por causa prevista, implementar mínimo, verde, refactor y repetir suite completa. Para paridad heredada caracterizar primero en verde. Registrar comando, salida, omitidas, SHA, modelo y versión, sistema, viewport, proveedor, ruta de audio y condiciones térmicas. Sin secretos en trazas.

|Código|Procedimiento y aserciones|
|---|---|
|Q0|Suites actuales y nuevas descubiertas, Git y diff. Conservar solo loopback para la suite de navegador, bloquear peticiones externas y permitir endpoint sintético mediante mock. Si falta un recurso, indicar prueba, motivo y evidencia. Clasificar fallo de entorno por separado.|
|Q1|Inicio limpio y caliente offline, bloquear recursos opcionales de uno en uno. Contar red local, hash, licencias, nombres y pesos. Revisar máscaras round, squircle, legacy y splash real. Ningún retardo artificial.|
|Q2|v1 histórico con nombres iguales, IDs especiales, orden A/B/A, referencia ausente, texto con etiquetas, legacy sin versión y enriquecido. Duplicar, exportar, importar en vacío, reimportar y simular lector antiguo. Verificar claves exactas sin personalización, independencia, sin ejecución HTML, sin pérdida silenciosa. Inyectar cuota, JSON corrupto, versión futura, escritura diferida e import simultáneo.|
|Q3|Probar cada ajuste válido, ausente, erróneo y recarga. Alternar 4→3→4 acentos y once claves, cambiar perfil y restaurar. Validar inicio elegido, aislamiento de backup, soporte ausente y errores al persistir.|
|Q4|Abrir/cerrar y alternar 50 veces, interrumpir a 0/50/99%, girar, quitar nodos, bloquear Anime.js o FLIP propio, alternar reducción en vivo. Sin callbacks antiguos, estilos, clon o listener residual. Contar hápticos con adaptador falso y validar en hardware, mínimo 80 ms y cero por beat.|
|Q5|Probar las tres raíces iniciales, ida desde playlist vacía a alta y vuelta, detalle→carga→Atrás, detector→cierre, navegación rápida, popstate y botón Android. Asegurar foco, ancla, una sola ruta, compacto accesible y parada durante hoja, interrupción o transición.|
|Q6|Recorrer menú→formulario, confirmación, selector sin resultados, Escape/Atrás, fondo, gesto y botones, IME y rotación. Mantener borrador sin guardar al cancelar. Tab y Shift+Tab no escapan, disparador recreado recibe foco. Probar ruta nativa y fallback.|
|Q7|Simular ±179°, vuelta de 120 BPM, centro, 30/300, invertir en tope, mousewheel, teclas, dos dedos, cancelar y perder captura. TAP con 500 ms da 120 y pausa >2 s reinicia. Revisar ±1/5, manual, nombre, guardado y descarga final.|
|Q8|Reloj falso y Web Audio real. Secuencias start-stop-start, resume rechazado, cola vencida, cambio de compás y sonido. Un motor, sin clic tras parada pendiente ni ráfaga. Aplicar MP3, catálogo, dial temporal y recarga.|
|Q9|JVM y captura física según protocolo de audio. Probar 44,1/48 kHz, tamaños no divisibles, mezcla, volumen, mute, acento y cambios 30→300→73. Verificar fase, métricas y escucha aprobada.|
|Q10|Inyectar bridge lento, ACK invertido, proceso nuevo, Service desconectado, llamada temporal→gain, stop durante llamada, pérdida permanente, duck, salida de auriculares, Home, bloqueo, permisos y canal. Inspeccionar notificación, liberación y autonomía.|
|Q11|Escenario libre, vacío, 1 y 1000, duplicados, quitar actual, deshacer, borrar lista y girar. Probar continuar/detener y próxima, bloqueo con Detener y Salir, pantalla despierta visible incluso en pausa y banderas liberadas al salir.|
|Q12|Biblioteca alta/edición/borrado/carga con teclado, filtros heredados y tres órdenes, menú y respaldo. Repetir con 1000 y 5000 canciones, ancla profunda y búsqueda durante render.|
|Q13|Suite playlists más nombres repetidos, selección filtrada, editar/arrastrar/cancelar/flechas, límite de 15 s, borrar y reimportar, aparición exacta, scroll y personalización. Misma salida con y sin FLIP propio. Validar preestablecidos, entrada libre inválida/válida, #RRGGBB canónico en respaldo, iconos permitidos y contraste.|
|Q14|MP3 sintético con intro, silencio, 90/120/150, 1 y 300 s, >12 MiB, corrupto, timeout, cancelar y cambiar fuente. Mock YouTube éxito, null, ID inválido, 404/429/503, timeout, cuerpo inválido y respuesta tardía. Mitad/doble, aplicar, repetir y revisar respaldo idéntico tras catálogo. Nunca llamar a Sonovault.|
|Q15|320×568, 360×740, 390×844, 568×320, 599/600, 839/840, 768×1024, 1024×768 y 1440×900. Texto 200%, zoom y teclado, orientación, insets, título de 80, notas 500. Revisión WCAG AA por criterio, teclado, TalkBack y VoiceOver. Contraste, objetivos 48, sin foco tapado ni scroll horizontal de página.|
|Q16|Medir presupuestos abajo. Repetir transiciones con y sin clic a 300 y MP3 en paralelo, sin perder pulsos. Alternar glass, perfil y animaciones de lista para atribuir el coste.|
|Q17|Comprobar localmente solo existencia, carga booleana e ignorado de backend/.env en proceso sin tráfico, sin revelar valores. Revisar SHA de Actions, firma pública, actualización sintética y backup. Sin modificar firma.|
|Q18|Cotejar APK históricos y candidato por procedencia, packageId, versionCode, firma y hash. Probar recuperación portátil en 0.3, compilación en Actions y firma local, esquema válido por API y rechazo de ejecución, digest, firma, desalineación, paquete o versión discordantes.|
|Q19|Verificar metadatos firmados y rechazo de cambios en hash, URL, firma, expiración, clave, identidad, secuencia y replay. Probar canal estable frente a autoridad de prueba, downgrade, duplicados y reloj inválido.|
|Q20|Servidor sintético con progreso, HTTP/redirección rechazada, pérdida y cambio de red, límite de bytes/espacio, cancelación, reintento, corrupción y muerte de proceso. Probar autorización de datos móviles, permisos API 24 y 26+, negativa o cancelación del instalador, rotación y comprobación de apertura única.|
|Q21|Probar sin modal en marcha, reposo confirmado y carrera Start/entrega. Simular error de flush, backup incompleto o exportación inválida. Actualizar sobre datos existentes y comparar orden, IDs, notas, apariciones y colores. Si hay cambio de identidad, restaurar copia externa en ensayo separado antes de autorizar migración.|
|Q22|Probar roles, disparos, SHA y versión, pushes sin publicación, faltantes de APK/fuente, permisos insuficientes, release parcial, carreras de publicación, intento de retroceso y verificación del puntero firmado. Conservar el puntero previo ante fallos previos a activación. Verificar descarga pública solo en 12.2 autorizada.|

## Presupuestos reproducibles

**Interfaz.** Repetir muestra de 01 en contexto nuevo con page.route local, sin CPU artificial, 360×740, localStorage con N canciones `{id:String(i),title:'Canción '+i,artist:'Grupo',bpm:120}`, sin listas. Capturar loadEventEnd, último largest-contentful-paint a 300 ms, DOM, longtask y layout-shift si soportado. En cada rAF medir desde antes de showTab('library') hasta leer body.offsetHeight, esperar rAF, volver a metro y esperar otro. Primero diez vueltas para comparar con 01. Luego 5 cargas y ≥50 vueltas con clics reales y ≥300 intervalos por perfil y dispositivo. Percentil por elemento ceil(p×N) ordenado. Medir interacción a siguiente pintura con Event Timing cuando exista o dos rAF como aproximación etiquetada. No presentar el laboratorio como INP de campo. [Web Vitals](https://web.dev/articles/vitals).

- Chromium de referencia, N=1000, p95 JS+layout ≤80 ms frente a 168,5 y WebKit ≤150 frente a 331. Inicio sin lista p95 de interacción <100 ms. Arranque local mediana LCP ≤500 ms y CLS ≤0,1. No cargar WASM ni todo el catálogo oculto. En 5000 medir estrés, preservar acceso y cancelación sin congelación de más de 250 ms.
- En pantalla 60 Hz reciente, objetivo p95 de intervalo ≤20 ms, p99 ≤34 y ≤5% >25 ms en transición. En API 24 Ligero p95 ≤34, p99 ≤67 y ≤10% >50 ms. Objetivo respuesta p95 ≤150 ms reciente y ≤250 ms antiguo. Reportar también peores muestras, cuadros perdidos y tareas de ≥50 ms. Sin tareas >100 ms atribuibles a motion. Ajustar por periodo de refresco real y documentar discrepancias.
- Tras calentamiento y 50 ciclos comparar heap retenido en reposo con GC comparable y PSS del proceso, objetivo ≤10% de crecimiento estable, cero Worker, clones o listeners acumulados. Medir pico al decodificar 5 min, repetir tres veces y comprobar liberación sin muerte del proceso. Registrar incluso si falla solo en WebKit.

**Audio.** En JVM escribir PCM en memoria para 30, 73, 100, 120, 179 y 300, 1/3/4/7/12 tiempos y cambios entre bloques. Comparar posiciones contra suma ideal fraccionaria durante 30 min simulados. Error absoluto ≤1 frame sin deriva ni ataques omitidos o extra. Evaluar todas las máscaras de longitud 1–12 al menos con primero, ninguno y alterno. Mutear mantiene contador. Verificar amplitud, ausencia de clipping y cola de salida.

En físico capturar salida por cable o interfaz externa a frecuencia conocida, identificar ataques por correlación con clic de referencia y separar latencia constante y deriva de relojes. Por intervalo usar `abs((t[i]-t[i-1])-60/BPM_efectivo)`, reportar p50/p95/p99, máximo, error acumulado bruto y corregido por deriva y underruns. Tres tomas de 5 min por condición y una de 30 min bloqueado a 120 por equipo. Objetivo p95 ≤3 ms, p99 ≤6 ms, máximo ≤12 ms en cable, cero pérdidas/duplicados/underruns durante régimen estable. Medir Bluetooth aparte, sin atribuir latencia de ruta al planificador. Stop a último audio p95 ≤100 ms por cable medido con marcador externo, sin nuevo ataque tras vaciado. Alinear grabación y marcador de comando. Cambio a partir del siguiente ataque no encolado, sin redobles. Separar intervalos intencionalmente interrumpidos y confirmar primer pulso posterior y ausencia de ráfaga. Medir desfase visual por cámara, objetivo p95 ≤50 ms en altavoz local.

**Energía.** Igual ruta, brillo, red, volumen, temperatura inicial y batería. Tres ventanas de 30 min en reposo, bloqueado con clic y escenario con pantalla encendida. Registrar consumo mAh/h si el medidor lo permite, %/h, CPU, temperatura y tiempo despierto por UID. Comparar con primera versión nativa validada sin motion, objetivo ≤10% adicional para igual condición, sin wake manual residual ni trabajo tras stop. Si los contadores carecen de resolución, ampliar duración y dejar indeterminado. No inventar un máximo absoluto sin hardware.

## Candidato anterior a Ajustes

Para F4 y F5 usar una instalación de ensayo nueva en emulador o equipo de laboratorio sin datos de usuario. Si el APK debug permite inspección de WebView, preparar únicamente la clave de preferencias de 05 D2 con variantes sintéticas mediante el inspector local y recargar antes del gesto de inicio. Validar el valor efectivo en el snapshot, no alterar el JS ni crear controles de prueba en producción. Si la inspección no está disponible, comprobar el controlador con pruebas aisladas y dejar pendiente la parte física configurable hasta 9.1. Esto no impide integrar la pantalla que la habilita. Repetir siempre desde la UI en 9.1 y 11.2.

Separar Q17 local para 12.1 de firma, procedencia y publicación para 12.2. El secreto local pendiente se registra en 12.1. Usar canal de ensayo aislado para Q18–Q22 previos a publicar. El APK se inspecciona sin introducir secretos en pruebas.

## Puerta de distribución

No confundir el paso de CI con aceptación. Antes de una prueba física de cambios nativos se necesita artefacto candidato del SHA revisado mediante ejecución de Actions ya autorizada. Permitir revisión y solicitud de push de prueba antes del cierre físico, registrar «pendiente físico» y no promover a entrega hasta probar ese mismo SHA. No usar APK preexistente como evidencia del código nuevo. Comparar certificados públicos con apksigner verify --print-certs en copias autorizadas y actualizar sobre instalación sintética. Si difieren, no desinstalar para forzar un verde. Ver [firma Android](https://developer.android.com/studio/publish/app-signing). Mantener configuración actual. Incidencias críticas, pérdida de datos, falla de parada, audio inestable, licencia no resuelta, falta de dispositivo exigido o firma incompatible impiden declarar entrega validada.

Para 11.2 y 12.2 aplicar además la puerta del contrato [12](12-UPDATE-AND-DISTRIBUTION.md). Probar tablet Android 7 y Android reciente ofrecidos por el propietario, con modelos, WebView, estado de permiso y ruta de recuperación identificados. La disponibilidad comunicada no acredita prueba ejecutada.

## Aplicabilidad durante el aplazamiento

Para 11.2 y 12.2 aplicar Q18 manual: APK exacto del workflow original, run, SHA, versión, paquete, hash, firmeza de la firma y cotejo de certificado anterior y candidato. Ensayar actualización sobre respaldo sintético o migración con copia externa verificada y restauración, comprobando preservación de canciones, playlists, notas y orden. Q22 manual abarca trazabilidad y autorización de entrega, licencias y fuente disponible. Q17 mantiene sus partes local y de entrega separadas. Q19–Q21 y las pruebas de firma permanente y publicación automatizada quedan reservadas para las fichas aplazadas.
