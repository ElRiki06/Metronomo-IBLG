# Arquitectura objetivo incremental

Propuesta técnica para la base auditada. Conservar la SPA, su DOM y los scripts clásicos. Evitar un segundo árbol de navegación, un store genérico o una herramienta de compilación. Las reglas de datos y audio viven en [05](05-DATA-AND-AUDIO-CONTRACTS.md), las de presentación en [03](03-DESIGN-SYSTEM.md) y [04](04-MOTION-SYSTEM.md).

```mermaid
flowchart TD
  A[app.js composición y delegación] --> N[Navegación y hojas]
  A --> M[Sesión musical y repertorio]
  A --> P[Preferencias]
  M --> D[Repositorio v1]
  M --> F[Fachada de reproducción]
  P --> F
  F -->|solo web| W[Web Audio]
  F -->|solo Android| B[Plugin Capacitor]
  B --> S[Servicio privado y AudioTrack]
  F --> V[Proyección de estado y pulsos]
  V --> U[Metro · compacto · escenario]
  N --> L[Vistas y scroll]
  L --> X[Motion, CSS y FLIP propio]
  A --> T[Detector]
  T -->|solo órdenes válidas| M
  T --> E[Worker Essentia o API actual]
```

Las flechas representan llamadas o datos. Las vistas reciben funciones por parámetro. Nunca importan app.js. Las respuestas del motor son eventos y no generan órdenes de eco.

## Directorio y extracción

Rutas relativas a www salvo Android. Un archivo clásico por responsabilidad significativa. Exportar factorías en `window.ST`, patrón IIFE UMD de analysis.js para módulos puros probables con node:test. Usar var, funciones, Promise y comprobaciones de API como en el repositorio. Nada de módulos que impidan parsear el núcleo en una WebView antigua.

|Cuándo y archivo|Mover o crear y límite|
|---|---|
|1.1 assets/fonts, assets/icons, vendor/anime, licenses|Fuentes estáticas, símbolos aprobados y librerías locales, registro de procedencia. Mantener vendor/essentia generado aparte.|
|1.2 css/tokens.css, css/base.css, ui/icons.js|Escalas, alias heredados y componentes primitivos. icons.create(name) devuelve SVG local decorativo con nombre validado. Sin búsqueda global por fotograma.|
|1.3 core/data.js y core/preferences.js|Extraer sanitize*, normalize, pruneMissing, load/save/saveSoon y mezcla de backupModal. Mantener state como referencia de la sesión en app durante transición, escritura solo por repositorio. Preferencias con clave separada.|
|1.4 ui/motion.js, ui/feedback.js|Un registro de transiciones y un adaptador háptico. Reemplazar vibración directa del TAP.|
|2.1 core/music.js, audio/playback.js, audio/web.js|Separar setBpm, applyCatalogBpm, setBeats, tap, loadSong y stepList de renderMetro. Aislar ensureAudio a drawLoop sin cambiar timbre. Adaptador con snapshot desde el primer consumidor.|
|2.2 ui/navigation.js, ui/shell.js, css/shell.css|Reemplazar showTab/onBack por un coordinador. renderCompact comparte proyección con renderMetro. Delegación de clic en app.js sigue siendo única.|
|2.3 ui/sheets.js, css/sheets.css|Extraer openModal a keydown y tamaño de selector. Dejar generación de formularios en app.js hasta su fase.|
|3 ui/dial.js, views/metro.js, css/metro.css|Mover buildTicks, angleOf, drag*, listeners de rueda, renderBeats y renderMetro. Evitar parchear vistas ocultas.|
|4 audio/android.js y Java en android/app/src/main/java/com/setlisttempo/app/|StudioPlaybackPlugin, PlaybackService, PcmEngine, BeatClock y FocusController. MainActivity registra plugins antes de super.onCreate. Mantener FQCN y BridgeActivity. Servicio local en mismo proceso sin referencias fuertes a Activity.|
|5 views/stage.js, css/stage.css, ui/screen.js, StudioScreenPlugin.java|Vista nueva inyectada en navegación, mismo selector de playlist y transporte. Reemplazar lockScreen/unlockScreen.|
|6 views/library.js, css/library.css, ui/rows.js|visibleSongs, renderLibrary, focusLibrarySong y actualización incremental. Mantener comandos CRUD, formularios y respaldo sin cambiar semántica.|
|7 views/playlists.js, css/playlists.css|Mover renderPlaylists, playlistSong, playlistMeta, foco y selector. Conservar playlist-drag.js como dueño de la previsualización. Cambiar comandos de orden, retiro, copia y deshacer solo donde exija el contrato de identidad.|
|8 css/detector.css y bpm/detector.js, bpm/youtube.js|Presentación, foco y cancelación visual. Mantener API de origen, URL, parser, analysis.js, detector.worker.js y backend.|
|9 views/settings.js y css/settings.css|Renderizar ajustes desde descriptor de preferencias, estado de soporte y licencias locales.|
|10 style.css|Retirar selectores migrados una vez contrastados. Eliminar límite global de 520 px, conservar límites locales de lectura.|

Cada extracción se integra en la pantalla existente en su misma tarea. Mantener IDs, clases de interacción y data-action usados por tests o migrar selectores con prueba equivalente en la misma revisión. Nunca conservar handlers viejos y nuevos sobre un control. Las claves de run se trasladan **por propiedad**, mediante accesores de transición que leen la nueva instancia, sin dos copias mutables.

### Carga y arranque

1. En head hojas locales en orden tokens, estilo legado con alias, base, shell y específicas. Fuente 800 precargable si la medición lo justifica. No bloquear arranque esperando fuentes, SVG o animaciones. Script de arranque mínimo legible aunque falle un efecto.
2. Al final de body cargar scripts clásicos en orden de dependencias. Primero utilidades puras y preferencias, luego adaptadores, motion, navegación, hojas, playlist-drag y vistas. app.js compone y publica `window.SetlistTempo = {setBpm, applyCatalogBpm, showTab, toast, tempoName}` con firmas y retorno booleano de catálogo. Mantener después analysis → youtube-url → youtube → detector. Consultar BpmDetector al usar, no capturarlo antes de que exista.
3. Leer y validar estado una vez. Resolver plataforma con puente inyectado y capacidad real. Registrar suscripción antes de consultar snapshot. Renderizar la ruta inicial aunque audio siga conectando, deshabilitar Iniciar hasta sincronización. Si falla Android, indicar indisponibilidad y reintento, nunca iniciar Web Audio en paralelo. En versión previa al corte 4.3 solo existe adaptador web seleccionado.
4. Evaluar Anime.js 3.2.2 como script clásico local opcional y cargarlo después del primer render solo tras superar 07. CSS y FLIP propio conservan el comportamiento esencial con o sin motor opcional. El logo aprobado usa CSS durante carga real y desaparece al poder usar la vista.
5. Recursos visuales estáticos seleccionados y verificados se versionan bajo www junto con avisos. Sin npm en runtime ni CDN. Única instalación propuesta de plugin nativo tras permiso, `@capacitor/haptics@6.0.2` exacta. CI ya sincroniza. En el cliente estático utilizar `Capacitor.Plugins.Haptics` inyectado, comprobar método y manejar rechazo. No importar su bundle web. Ver [07](07-QA-AND-COMPATIBILITY.md) para tamaños y fuentes.

## Navegación y proyección

```text
Route = {name: metro|library|playlists|detail|detect|stage|settings, id?: playlistId}
Entry = {route, scrollTop, anchorId?, offset?, focusKey?, origin?}
nav.go(route, mode=push|replace|tab) -> void
nav.back(source) -> consumed:boolean
view.enter(entry, epoch) / update(change) / leave(reason) / dispose()
session.subscribe(listener) -> unsubscribe
change = {kind: transport|beat|song|order|library|prefs|route, ids, revision}
```

- Guardar una pila de detalle por raíz y una lista de raíces visitadas sin duplicados, inicio al fondo. Pulsar raíz existente la trae al frente conservando su detalle, repetir es idempotente. Ir expresamente a inicio desde pestaña limpia historial entre raíces. Secundarias como entradas sobre origen. playFromList y load-song muestran metro conservando retorno explícito al origen incluso si metro es inicio. Biblioteca abierta desde vacío vuelve al detalle. La edición queda asociada a su detalle mientras siga válido. Al cerrar detalle salir de edición. Descartar entradas cuyo ID se eliminó.
- En cada transición capturar ancla y control lógico, invalidar época, cancelar gesto y motion, salir una vez (onLeave del detector incluido), mutar ruta, marcar solo destino accesible, pintar, enfocar con preventScroll y restaurar ancla o scroll acotado tras layout. Si el foco quedara oculto, desplazar lo mínimo. No ejecutar callback de época vieja. Mostrar título de documento y aria-current correctos. El detector delega cierre al router, sin segundo salto de foco.
- Orden de Atrás y Escape dentro de la app, cancelar gesto activo, hoja superior, secundaria, detalle, regreso explícito o raíz previa, finalmente delegar al sistema. Escape no sale de la app. En Android un listener App.backButton y en raíz minimizar con App.minimizeApp cuando corresponda, aplicar política de background al ocultar. En Safari usar history.replaceState inicial y pushState para profundizar, popstate consume una entrada marcada sin volver a insertar. Marcar también hoja y gesto si requieren Atrás web, sustituir al encadenar, retirar la marca al terminar sin consumir otra ruta. No secuestrar historial externo. No duplicar historia web en Android. Desinstalar listeners al destruir.
- `selectTransport(snapshot,session)` devuelve etiqueta, bpm efectivo, estado, compás, posición, permisos canStart/canStop y próximo título. Un solo transporte principal visible por vista. En secundarias y listas, reservar espacio del compacto también durante starting, interrupted y stopping. Dentro de hoja modal ofrecer Detener enlazado al mismo comando, sin romper aislamiento del fondo. Al parar, retirar compacto tras confirmación y restaurar foco al título si desapareció su botón. Stop nunca espera al final de una transición.

## Hojas, eventos y listas

`sheets.open({kind,triggerKey,title,renderDraft,validate,commit,onCancel})` devuelve controlador con replace y dismiss(reason). Mantener openModal/closeModal como adaptadores durante migración. Montar una sola superficie en #modal, conservar disparador inicial entre menú y formulario. Emplear dialog.showModal donde funcione, con cancel para la política de descartes y close idempotente. Sin duplicar trap, inert ni Escape nativos. En fallback mantener role, aria-modal, aria-labelledby/describedby, inert cuando exista, aria-hidden tras mover foco, focusin y Tab actuales filtrando ocultos y deshabilitados. No depender de closedby. Tras repintar localizar disparador por ID lógico si fue desmontado. Solo commit válido escribe. Bloquear doble envío y dejar borrador intacto si falla. Medidas y gesto en 03.

Separar eventos de alta frecuencia. Un pulso actualiza la marca anterior y nueva. BPM actualiza texto, arco y compacto. El título solo varía si cambia canción o contexto. Usar diccionarios sin prototipo para songById/plById e índices reconstruidos al confirmar mutación, nunca con cada pulso. En Biblioteca conservar nodo de búsqueda, lista filtrada por revisión, consulta y orden, reconciliar por ID con fragmentos, pintar primero visibles más un margen y completar en tandas que cedan en 6 ms. Cancelar tandas obsoletas. Para restaurar zonas profundas, montar primero el tramo del ancla con reservadores medidos o conservar DOM anterior con la misma revisión. Completar todos los elementos para lector, Tab y buscar. Sin virtualización destructiva de filas de arrastre. En selector separar selección del DOM por ID, confirmar en orden visible del catálogo completo, incluso filtrados. En escenario actualizar fila previa y nueva sin reconstruir lista. Si falla el presupuesto, perfilar antes de introducir otra estrategia.

Usar `textContent`, atributos seguros y claves internas para datos dinámicos. No interpolar nombres importados como HTML, CSS o rutas. Mantener esc en plantillas heredadas. No almacenar archivos, consultas de catálogo ni credenciales. Un solo propietario por observador, timeout o listener, con baja explícita. No tocar certificados, orígenes, permisos de red ni configuración del Worker.

## Actualización Android

Motor nativo Java y fachada Capacitor en 9.3, UI y preferencias en 9.4. Navegador mantiene Ajustes operable y presenta disponibilidad por capacidad. El actualizador y el detector usan transportes independientes. Consultar estados, fronteras y distribución en [12](12-UPDATE-AND-DISTRIBUTION.md).
