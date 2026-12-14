# Contratos de datos, sesión y reproducción

Normativa propuesta para implementación. Mandatos musicales de [00](00-PRODUCT-SPEC.md). Los nombres y estructuras siguientes son contratos de trabajo, no cambios aplicados.

## D1 · Biblioteca y respaldo

Conservar **setlisttempo.v1**. Son adiciones opcionales sin interpretar de otro modo campos antiguos. Una v2 con copia de todo el catálogo duplicaría cuota y exigiría arbitrar dos fuentes. No escribir nada al arrancar solo para migrar.

```text
Stored = {songs:Song[], playlists:Playlist[], bpm:int, beats:int, sound:boolean}
Song = {id:string,title:string,artist:string,bpm:int,beats:int,notes:string,created:number}
Playlist = {id:string,name:string,songIds:string[],appearance?:{color,icon}}
Backup = {app:"setlist-tempo",version:1,songs:Song[],playlists:Playlist[]}
color = #RRGGBB (hexadecimal mayúsculo de seis dígitos)
icon = list-music | drum | guitar | mic | music | piano | radio
```

- Aceptar preestablecidos, selector libre y entrada hexadecimal de seis dígitos, normalizando con # y mayúsculas y validando ^#[0-9A-F]{6}$. Los alias del borrador, si aparecen en datos de ensayo, se leen mediante sus tokens y jamás se vuelven a persistir como alias. Fondo oscuro y texto con contraste controlado. Fallback mint/list-music resuelto en lectura. Omitir appearance si falta o se restablecen ambos predeterminados. Validar icono por lista cerrada y color como dato hexadecimal, ignorar datos ajenos al esquema en imports conocidos, no aceptar HTML, estilos, rutas ni SVG de usuario. Incluir appearance válida en sanitizePlaylists, createPlaylist, playlistMenu.duplicate, persistencia y backupModal. Copiar objeto y songIds por valor, generar ID nuevo, mantener sugerencia con sufijo limitada a 60 y permitir repetir nombres. Cambiar uno no cambia el otro.
- Preservar sanitizeSong y límites de 01. Título no vacío hasta 80, artista 80, notas 500, nombre de lista no vacío 60, BPM enteros 30–300 y beats 1–12. created válido numérico o fecha de alta para ausentes. IDs como cadenas opacas, incluidos nombres de propiedades de Object, sin interpolación en selectores. Generar faltantes evitando colisión. No deduplicar apariciones históricas ni ordenar al importar. No modificar canciones por cambiar el tempo en vivo.
- `repository.read() -> {status:ok|empty|invalid|unavailable,value,raw?}`. JSON corrupto, forma desconocida o IDs de entidad ambiguos en disco, preservar original, impedir sobrescritura automática, ofrecer copia local del texto y avisar. No registrar raw. No tomar una excepción por instalación limpia. En ausencia genuina usar 100, 4, sound true. `commit(next) -> {ok,reason?}` valida y serializa antes de un único setItem. Publicar cambios de biblioteca, historial y éxito solo tras escribir. Si falla cuota/permiso, mantener estado anterior y borrador, informar y permitir reintento. No borrar almacenamiento para liberar espacio.
- `importPreview(text,current) -> {candidate,added,skipped,invalid,pruned}` admite v1 y legado sin envoltorio con songs o playlists. Si app o versión se declaran incompatibles, rechazar sin cambios. Validar arrays y normalizar sobre copia. Fusionar primero canciones, luego listas por ID usando tablas sin prototipo. Gana el registro local o el primero aceptado. Si mismo ID difiere, advertir omisión antes de aceptar, nunca reemplazar personalización local. Podar referencias solo tras combinar, informar descartes y pedir confirmación ante pérdidas o conflicto. Sin validez, cancelar. Mantener scroll, undo y current al añadir. Respaldo sin claves nuevas de raíz. Viejas versiones leen la música pero al regrabar pueden descartar appearance. Guardar copia enriquecida antes de downgrade y restaurarla en versión compatible sin colisiones. Ninguna promesa de preservación por binarios viejos.
- Consolidar saveSoon de 250 ms para cambios rápidos sobre **último** snapshot durable combinado, cancelar timer anterior al guardar de inmediato. Flush al ocultar/pagehide. Un fallo de preferencia o tempo en vivo no debe cortar audio, marcar pendiente y no anunciar guardado. Al importar con escritura pendiente no reponer una versión anterior. Al detectar evento storage con otra edición recargar si limpio o bloquear mezcla hasta resolver. Sin transacción prometida entre claves.

## D2 · Preferencias

Una instancia `preferences.get() / patch(delta) / subscribe(fn) -> unsubscribe / restoreMotion()`. Clave `setlisttempo.preferences.v1`, ajena al backup. Representación inicial conceptual con claves de inglés interno.

```json
{
  "version": 1,
  "startTab": "metro",
  "click": "classic",
  "volume": 100,
  "accents": {},
  "songChange": "continue",
  "background": false,
  "haptics": true,
  "motion": {
    "profile": "light",
    "custom": {
      "screens": true, "indicator": false, "detail": true,
      "stagger": false, "reorder": false, "sheets": true,
      "digits": false, "micro": true, "visualizer": false,
      "stage": true, "logo": false
    }
  },
  "glass": false,
  "stageLock": false,
  "screen": "playing"
}
```

Predeterminados de presentación, volumen y acento inicial confirmados por propietario. Inicio metro, hápticos disponibles activos y background apagado conforme propuesta inicial. Classic significa conservar el timbre existente hasta aprobación de banco. Alternativas startTab library/playlists, click woodblock/digital/soft solo aprobados, songChange stop, profile full/reduced/custom y screen off (fuera de escenario). Un solo control background cubre bloqueo y segundo plano. stageLock fija bloqueo inicial, desbloquear en vivo solo cambia sesión. Comportamiento musical compartido, mostrar vínculo desde ajustes de escenario.

`accents` es diccionario por longitud decimal 1…12. Cada cadena binaria de longitud exacta, índice cero primer pulso. Ejemplo `{"4":"1010","3":"000"}`. Ausente o inválida genera 1 seguido de ceros. Cambiar de compás conserva los otros once patrones. Sin subdividir ni silenciar tiempos sin acento. Volumen entero 0–100 escala lineal de amplitud relativa y no altera volumen del dispositivo. sound sigue siendo el único interruptor de silencio en v1, sin duplicarlo en preferencias. volume=0 o !sound mantiene reloj visual en primer plano. No sostener servicio silencioso al ocultar, indicar que la continuidad requiere clic audible.

Validar booleanos estrictos, enumeraciones y límites, completar ausentes por campo, ignorar claves desconocidas sin copiar prototipos. Versión futura no se sobrescribe. No almacenar playing, bloqueo transitorio, sesión, solicitudes, secretos ni handles. Emitir revisión monotónica tras validación, aplicar en vivo, agrupar volumen, persistir antes de indicar éxito. Si falla activar background, mantenerlo apagado y explicar. Si falla desactivarlo, detener continuidad de inmediato aun si el guardado requiere reintento. No reactivar automáticamente una sesión muerta.

## M1 · Sesión musical

```text
music = {bpm,beats,sound,persistedBpm,catalogBpm,currentId|null,
         list:{id,index}|null,taps:[],revision}
setTempo(value, origin) / setBeats(n) / load(id, listRef?, destination?)
step(-1|1) / applyCatalogBpm(value) -> boolean / selectCurrent()
```

- El repositorio escribe persistedBpm. Dial, pasos y wheel redondean y saturan, conservan catalogBpm y no cambian persistedBpm si es temporal. Manual requiere finito dentro del rango previo a redondeo. TAP conserva media de intervalos de hasta ocho toques, limpia si >2000 ms y usa reloj monotónico. Manual, TAP con intervalo, MP3 y carga ponen catalogBpm=false y persisten. MP3 mantiene contexto actual. Catálogo válido redondea, descarta fuera de rango, limpia current/list y taps, reinicia próximo índice a cero, bloquea guardar y no transfiere título/artista a almacenamiento o notificación. CatalogBpm no contamina guardado por cambiar sonido o importar.
- load desde Biblioteca borra lista, desde playlist fija ID e índice exactos. Actualiza beats y BPM juntos. Si está detenido sigue detenido. continue con reproducción cambia configuración en frontera de pulso y conserva índice musical módulo nuevo compás. stop invalida reanudación, para y carga sin arrancar. Aplicar también en Escenario y al seleccionar durante interrupción. En extremos step no opera. Editar ficha actual conserva tempo aplicado y muestra original si difiere.
- Selector de escenario toma lista cargada, no detalle abierto. Reordenar transporta aparición por índice. Retirar antes desplaza índice, retirar actual busca otra aparición según syncListIndex y si falta conserva canción y tempo sin lista. Al deshacer reconectar solo si misma entrada detached y no hubo cambio incompatible. Tras borrar lista, conservar canción libre de lista. Tras eliminar canción de Biblioteca, purgar undo y referencias, dejar tempo libre y marcha sin reiniciar. Rotar conserva ancla, bloqueo y sesión. Sin selección automática del siguiente tema.

## A1 · Contrato de transporte

El modelo musical decide intención y catálogo. El motor seleccionado es el único que declara estado real y posición. Preferencias son intención durable, nunca prueba de reproducción. La UI puede reflejar un valor solicitado durante gesto, con estado pendiente hasta confirmación y reconciliación en error.

```text
Config = {bpm, beats, sound, volume, click, accentMask, background}
Context = {currentId|null, playlistId|null, index|null, catalogBpm}
Command = {v:1, clientId, seq, expectedEngineId, expectedSession, kind, config?, context?, resetBeat?}
kind = start | configure | stop
Snapshot = {v:1,engineId,session,revision,status,config,context,beatIndex,
            nextBeatInMs,reason?,resumePending,appliedSeq?,clientId?}
status = idle | starting | playing | interrupted | stopping | error
transport.snapshot() -> Promise<Snapshot>
transport.send(Command) -> Promise<{accepted,code?,snapshot}>
transport.subscribe(onState,onBeat) -> unsubscribe
Beat = {engineId,session,revision,ordinal,index,beats,untilPresentationMs}
```

- Plugin `StudioPlayback` con métodos getSnapshot, command, eventos playbackState y beat. JSON validado en ambos extremos, enteros seguros, índices base cero, sesión nueva por inicio, engineId cambia al recrear autoridad, revision por transición/configuración aplicada y ordinal por pulso. Sin PCM, notas, claves o rutas por puente. Adaptador web implementa igual interfaz. Mantener cliente suscrito antes de leer, descartar snapshots menores del mismo motor, resincronizar en cambio de engineId, resume, timeout o hueco. Beat viejo o fuera de orden se descarta, no cambia status. Nunca comparar directamente nanoTime con performance.now.
- Un ejecutor serial procesa intenciones y foco. Validar esquema, origen y rangos, deduplicar por clientId/seq. Start y configure requieren la autoridad y sesión esperadas. Start repetido no reinicia. Configure lleva configuración y contexto completos. Agrupar al último valor, una solicitud de configuración en vuelo y vaciar al soltar.
- Stop de una superficie local vigente y autorizada entra con prioridad ante start, configure y resume aunque expectedEngineId o expectedSession estén desactualizados. Alcance: autoridad vigente al recibir la orden, identificada por el transporte activo. Validar origen y versión antes de aplicar la excepción y descartar duplicados de una orden ya procesada. Un Stop duplicado nunca vuelve a actuar sobre una sesión posterior. Revocar intenciones pendientes, invalidar la generación y suprimir sus ACK, snapshots, beats y callbacks tardíos antes de vaciar salida. No esperar animación, almacenamiento ni ACK anterior. El Stop externo de notificación o MediaSession queda vinculado al par engineId/session que lo emitió y falla como STALE si cualquiera difiere. Nunca aplicar la excepción local a una notificación antigua.
- ACK accepted confirma admisión o rechazo del comando. El snapshot adjunto puede reflejar el estado anterior. El snapshot con engineId, session, revision, clientId y appliedSeq concordantes confirma aplicación a la lógica o a la frontera de render del comando. Distinguir aplicación, sustitución por una orden más reciente y cancelación por Stop. Solo la posición estimada de presentación de A2 indica cuándo llega a salida un pulso ya programado, con incertidumbre de buffers. Start aplicado no acredita un primer clic audible y Stop aplicado debe confirmarse con salida liberada.
- Usar plazos monotónicos independientes del BPM. Si falta ACK a los 2 s desde envío, mantener Detener, mostrar reconexión y pedir snapshot sin repetir Start. Tras ACK, vigilar progreso de control con un plazo fijo independiente desde la admisión para obtener estado o confirmación de que hay una aplicación programada. Una configuración programada sigue pendiente hasta appliedSeq. Vigilar presentación con margen fijo desde el instante estimado por el motor y registrar si falta evidencia. El margen no se deriva de BPM. Una espera legítima hasta la frontera de A2 no es error de puente. En 4.3 fijar presupuestos de aplicación y margen de presentación con evidencia de Q8/Q9 y probarlos a 30 y 300 BPM con reloj simulado. Un único ping o snapshot no reinicia indefinidamente un plazo. Ante incertidumbre reconciliar sin encender un segundo motor.
- Errores tipados INVALID, STALE, FOCUS_DENIED, DEVICE, BACKGROUND_UNAVAILABLE y BRIDGE. Si la Activity vuelve y el servicio sigue activo, adoptar su configuración y mapear IDs contra catálogo. Sin coincidencia mostrar tempo libre sin escribirlo. Si el proceso murió, volver detenido a v1 y descartar catálogo temporal. Nada de autoplay tras reinicio.

```mermaid
stateDiagram-v2
  [*] --> idle
  idle --> starting: inicio explícito
  starting --> playing: foco y salida listos
  starting --> stopping: cancelar
  starting --> error: fallo
  playing --> interrupted: pérdida temporal
  interrupted --> playing: ganancia válida
  playing --> stopping: parar o pérdida definitiva
  interrupted --> stopping: cancelar intención
  playing --> error: salida fallida
  stopping --> idle: recursos liberados
  error --> idle: limpiar y reconocer
```

## A2 · Render de audio

**Android**. Java AudioTrack MODE_STREAM, PCM 16 mono, USAGE_MEDIA y CONTENT_TYPE_MUSIC. Elegir frecuencia de salida soportada (probar nativa, 48 kHz y 44,1 kHz), validar getMinBufferSize >0 e inicialización. Precalcular buffers de clic por frecuencia y acento fuera del hilo de escritura, sin decodificar, bloquear UI, usar timers ni asignar objetos por muestra. Comenzar con capacidad ≥mínimo del dispositivo y 2–4 ráfagas, escribir bloques cortos de 5–10 ms y ajustar cola por medición. No confundir capacidad con latencia efectiva. Hilo dedicado con prioridad de audio, write bloqueante acotado por bloque, gestionar escrituras parciales, códigos negativos, carrera de parada y ERROR_DEAD_OBJECT. No mantener cerrojo al escribir. Ante fallo cortar, liberar e informar, nunca cambiar a JS por detrás.

```text
ideal = frame inicial tras precarga
por bloque [start,end)
  mientras round(ideal) < end
    incorporar última configuración pendiente en frontera todavía no escrita
    si resetBeat entonces index = 0
    index = index mod beats
    insertar ataque en round(ideal) y conservar cola del clic entre bloques
    publicar marca de frame programado para estimar su presentación fuera del hilo crítico
    ideal = ideal + sampleRate * 60.0 / bpm
    index = (index + 1) mod beats
  mezclar cola y silencio, aplicar ganancia con rampa corta, saturar PCM
  escribir hasta completar o cancelar
```

Mantener fase fraccionaria en double, redondear posiciones absolutas. Cambiar BPM conserva el siguiente ataque ya previsto y cambia desde él el intervalo posterior. A 30 BPM la espera hasta frontera puede acercarse a 2 s. No prometer efecto instantáneo del nuevo intervalo. No reescribir frames encolados. Volumen y mute al siguiente bloque no escrito con rampa ~5 ms. Para detener señal atómica, pause + flush para descartar cola pendiente, confirmar fin del escritor, release en finally. No confiar en stop con drenaje natural. Instrumentar frames escritos, timestamp y underruns. Usar AudioTimestamp o posición extendida del cabezal con manejo de vuelta y discontinuidades para estimar presentación. Etiquetar la marca con generación, sesión y revisión del frame. Emitir beat solo cuando haya observador visible, ajustar retardo relativo por tránsito estimado y descartar vencidos. La visualización es aproximada.

**Web**. Mantener Web Audio programado por currentTime, 25/120 ms y 80 ms de arranque inicial como línea base. Crear o reanudar desde gesto y esperar resolución. Registrar fuentes y gain maestro por generación, cortar y desconectar al parar, cancelar timer/rAF y vaciar cola. Onended suelta referencias. Si se perdió plazo avanzar fase e índice hasta futuro sin emitir ráfaga. Si suspensión u ocultación impide garantías, detener e indicar limitación, liberar contexto inactivo en teardown. Usar misma definición de timbre y pruebas perceptivas de paridad. El OfflineAudioContext para decodificar MP3 no es una segunda salida. [Secuenciación Web Audio](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Advanced_techniques).

### Vectores de conformidad

|Secuencia de entrada|Salida exigida|
|---|---|
|v1 a 100, catálogo 124, paso +1, sonido off, flush|Pantalla 125, disco 100 y sound=false. Al escribir manualmente 126, disco 126 y catálogo desactivado.|
|Lista [A,B,A], cargada posición 2 base cero, mover 2 a 0|[A,A,B], índice 0. Quitar y deshacer conserva la regla de aparición de M1.|
|48.000 Hz, 120 BPM, primer ataque en frame 0, cambiar a 100 antes del tercero|Ataques en 0, 24000, 48000 y 76800. Si ya se escribió el tercero, diferir el cambio una frontera.|
|session 7, seq 41 start, 42 configure, 43 stop, ACK tardío de 42|idle, sin inicio adicional. Una notificación de 7 no detiene una nueva sesión 8.|
|Stop local con engineId/session viejos y configure en vuelo|Revoca la autoridad vigente. ACK viejo no cambia UI ni reactiva audio. Reentrega del mismo Stop y notificación obsoleta no afectan un inicio posterior.|
|Configure a 30 BPM, ACK inmediato, frontera cerca de 2 s|Recepción confirmada, estado pendiente hasta appliedSeq, pulso solo según estimación de presentación. Sin timeout de transporte por el intervalo musical.|
|Pérdida temporal, Stop dentro de hoja, GAIN|Sin reanudación ni servicio retenido. Sin Stop y con intención vigente vuelve desde el siguiente índice.|

Para el banco de clics, fijar tras aprobación una especificación única con ataque, duración, oscilador o identificador de muestra, frecuencia, envolvente y ganancia por acento. Renderizar el mismo vector a ambas frecuencias y cotejar envolvente y pico en Java y navegador. Nunca cargar muestras en el hilo de escritura. Mientras falte aprobación, probar el reloj con impulsos y conservar la referencia triangular de 01.

## A3 · Servicio, foco y energía

1. Actividad visible y gesto explícito. Plugin se vincula a PlaybackService privado mediante Binder local. Sin background, solo ligado y con vigilancia nativa de visibilidad. Con background habilitado y audio audible, iniciar también como servicio iniciado de primer plano desde Activity visible, ContextCompat.startForegroundService y promoción inmediata con notificación antes de trabajo costoso. API 24–25 ruta compatible startService. Al habilitar en marcha promover la misma instancia en visible, al deshabilitar retirar condición iniciada y notificación sin soltar binding activo. No empezar servicio por evento de ocultación. Si promoción falla mantener únicamente primer plano visible y avisar.
2. Manifest futuro, service exported=false, foregroundServiceType=mediaPlayback, permisos FOREGROUND_SERVICE y FOREGROUND_SERVICE_MEDIA_PLAYBACK. Canal desde 26 de importancia baja, sin sonido ni vibración propia. Icono pequeño monocromo, texto genérico con BPM, contenido privado, acción Detener explícita con PendingIntent inmutable y único por sesión, retorno a MainActivity. MediaSession de plataforma activa para controles Stop y pausa (pausa manual revoca auto-reanudación), MediaStyle y estado correcto en bloqueo. Sin iniciar desde boot. En 33+ verificar exención de sesión multimedia y visibilidad con avisos bloqueados, no presuponer autorización. Si no hay parada externa fiable impedir continuidad y explicar. Sin permiso adicional automático.
3. Solicitar AUDIOFOCUS_GAIN antes del primer clic. API 24–25 requestAudioFocus heredado STREAM_MUSIC, ≥26 AudioFocusRequest con listener y setWillPauseWhenDucked(true). Sin ganancia inicial, liberar y no reproducir. En LOSS_TRANSIENT o CAN_DUCK pausar, vaciar cola y guardar próxima posición e intención por sesión. Conservar solicitud durante interrupción temporal. En GAIN reanudar desde esa posición con nueva base de frames solo si era audible y vigente, visible o con servicio permitido, sin pulsos acumulados. Tras stop, pérdida permanente, salida de auriculares ACTION_AUDIO_BECOMING_NOISY o prohibición de fondo, invalidar y abandonar foco. No reanudar al volver a enchufar. Probar ducking automático y llamadas reales. Limitar el tiempo de servicio interrumpido según reglas de plataforma y escalar si se exige finalizar antes de recuperar foco.
4. En 4.2, PlaybackService define y prueba la política ante señales nativas inyectables de visibilidad, bloqueo y pantalla apagada y aplica Stop seguro si se pierde visibilidad sin continuidad autorizada. En 4.3, MainActivity y el plugin conectan el ciclo real de Activity (incluido onStop y recreación), gestionan binding, suscripción y resincronización y entregan señales al servicio. El servicio mantiene la decisión, la sesión y el foco, incluida la observación nativa de pantalla apagada mientras está activo. Distinguir rotación/configuración de abandono, sin arrancar al recrear. App.appStateChange y visibilitychange sincronizan UI. Si el servicio está autorizado sigue al perder WebView. Desconectar listeners y binding al destruir. Al quitar la tarea de recientes, detener completamente con onTaskRemoved, vaciar salida y revocar toda reanudación. Si pasa a segundo plano silenciado o con volumen cero, ejecutar el mismo cierre. Si se vuelve inaudible bajo continuidad en fondo, detener y liberar en ese momento. START_NOT_STICKY, destrucción libera foco, receptor, MediaSession, notificación, hilo y salida aun ante excepciones. Si el SO mata el proceso no asumir callbacks ni prometer continuidad absoluta.
5. `screen.reconcile(visible,route,status,prefs)` mantiene pantalla solo si visible y (stage o screen=playing con marcha). En Android FLAG_KEEP_SCREEN_ON en ventana del hilo UI, limpiar al salir/ocultar y restaurar al volver. Navegador wakeLock opcional con token, manejar release inesperado y promesa tardía. No equiparar pantalla encendida y CPU despierta. Evitar wakelock manual por defecto, investigar únicamente si mediciones con audio activo muestran suspensión.

Fuentes de Android para esta propuesta, [AudioTrack](https://developer.android.com/reference/android/media/AudioTrack), [foco](https://developer.android.com/media/optimize/audio-focus), [inicio de servicio](https://developer.android.com/develop/background-work/services/fgs/launch), [tipo mediaPlayback](https://developer.android.com/develop/background-work/services/fgs/service-types), [permisos y exenciones](https://developer.android.com/develop/ui/views/notifications/notification-permission) y [pantalla](https://developer.android.com/develop/background-work/background-tasks/awake/screen-on). Validaciones y límites físicos en 07.

## Copia para actualización

El respaldo musical v1 conserva su formato público. La copia de recuperación versionada del actualizador se valida y relee antes de instalar. El contrato de restauración, exportación y consistencia con D1/D2 se define en [12](12-UPDATE-AND-DISTRIBUTION.md).
