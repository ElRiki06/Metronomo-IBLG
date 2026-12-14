# Revisión independiente de movimiento y hápticos

14 de diciembre de 2026. El [parche de revisión](review-delta.patch) se comparó con los blobs de [la entrega de Luna](incremental-1-4.patch). Alcance según [ficha 1.4](../../08-AGENT-PROMPTS.md#t1-4), [contrato de movimiento](../../04-MOTION-SYSTEM.md) y [D2](../../05-DATA-AND-AUDIO-CONTRACTS.md).

## Reproducción roja y correcciones

|Prioridad técnica|Rojo observado|Verificación verde|
|---|---|---|
|Alta|Un controlador anterior devolvía `true` al cancelar tras su reemplazo y terminaba el sucesor.|El controlador cancela por identidad de trabajo y devuelve `false` cuando ya caducó. `motion.cancel(scope)` conserva la cancelación por ámbito.|
|Alta|La segunda animación leía una transformación anterior e invertía −75,375 px donde correspondían −50,25 px.|La primera lectura se realiza tras cancelar y limpiar el trabajo reemplazado. El sucesor conserva su propio controlador.|
|Media|Dos filas producían cuatro lecturas de rectángulo y dos lecturas de sincronización explícita. El valor `none` concatenado a `translate` se descartaba en CSSOM.|Dos lotes de rectángulos y una sincronización tras aplicar todas las inversiones. FLIP guarda el valor normalizado por CSSOM y restaura valores originales y `!important` antes y después del rAF.|
|Media|Al girar hacia fuera de rango se registraron impactos en 30 y 300, sin cambio de BPM.|La comparación usa el valor efectivo antes y después. Cero impactos en ambos límites. El caso de giro efectivo y ventana de 80 ms sigue cubierto.|
|Baja|El adaptador invocaba las APIs moderna y legada para el mismo registro.|Una sola pareja de alta y baja. Se mantiene la consulta fresca al resolver el perfil, pues WebKit puede actualizar el objeto suscrito después de la consulta inmediata. Conserva el caso legado y el control manual sin API.|

Rojos en Node con `node --test --test-name-pattern 'controlador de un trabajo|una sola API' tests/1-4.test.js`. Rojos en Chromium con `node --test --test-name-pattern 'FLIP reemplaza|sobrepasar' tests/studio.browser.cjs`. La prueba de FLIP conserva en la salida los valores que devuelve CSSOM y la secuencia de lecturas. Las dos filas reales viven en un fixture separado, sin conectar FLIP al reordenamiento de Playlists. La instrumentación cuenta sincronizaciones solicitadas por el módulo. No mide tiempos de render ni Web Vitals. [Referencia sobre lotes de lecturas y escrituras](https://web.dev/articles/avoid-large-complex-layouts-and-layout-thrashing).

Q1 cotejó los hashes del bundle oficial de Anime.js 3.2.2 y su licencia, comprobó cero solicitudes en el arranque y confirmó continuidad con la ruta bloqueada. El tarball de Haptics 6.0.2 coincide con el SHA-512 del lockfile. Su manifiesto de paquete, manifiesto Android y módulo CommonJS coinciden byte por byte con los instalados. El registro Android local enlaza el plugin. Q3 conserva las once categorías y cuatro perfiles. Q4 cubre además 50 ciclos simulados, retirada de nodos, orientación, ocultación, reducción en vivo y el adaptador háptico simulado. Quedan pendientes Android/WebView mínimo y actual, Safari físico, confirmación háptica nativa y las validaciones asistidas. Anime.js sigue fuera del arranque.

En una corrida intermedia, WebKit falló en el caso de reducción del sistema inmediatamente después de volver a `no-preference`. La lectura del objeto que tiene el listener observaba el valor anterior. Se conservó la lectura original mediante consulta fresca y se mantuvo el registro único. El caso específico pasó al repetirlo en WebKit.

[Clasificación de los cinco avisos npm](security-review.md).

## Resultados finales

|Comando y entorno|Aprobadas|Fallos|Omisiones|
|---|---:|---:|---|
|`node --test --test-reporter=spec "tests/*.test.js"` · [salida](review-unitarios.log)|65|0|0|
|`node --test tests/playlists.browser.cjs tests/studio.browser.cjs` · Chromium 156.0.8078.4 y MP3 sintético a 120 BPM · [salida](review-chromium.log)|50|0|0|
|Ambas suites · WebKit Windows rev. 2368 · [salida](review-webkit.log)|48|0|Arrastre táctil mediante CDP y MP3 por la limitación de Web Audio del banco Windows|

Loopback autorizado y solicitudes externas bloqueadas. Verificaciones de sintaxis, `git diff --check`, `git diff --cached --check` y comprobación inversa del parche con código 0. Dictamen técnico favorable para el corte de escritorio. La aceptación y las validaciones físicas siguen pendientes.
