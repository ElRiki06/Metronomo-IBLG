# Revisión independiente de 2.2 · Navegación y transporte compacto

Referencia a4db3d2 con el cierre de 2.1 y [la entrega incremental de 2.2](2-2incremental.patch) aplicados. Se reconstruyó esa secuencia de parches para calcular el delta de esta revisión.

## Hallazgos por gravedad

| Gravedad | Reproducción y causa | Corrección comprobada |
|---|---|---|
| Alta | Abrir un detalle y recargar devolvía a Inicio. El router reemplazaba la entrada con un marcador nuevo y los pasos previos quedaban fuera de su historial reconocido. | En web se restaura la entrada propia reconocida, se vuelve a validar la playlist y se conserva la profundidad. En la secuencia probada, Atrás/Adelante recorren índice y detalle, y Atrás desde Inicio vuelve al documento anterior. El audio queda detenido. |
| Media | Reproduciendo a 108 BPM, cargar una canción de 96 BPM y salir de Metro antes de la frontera mostraba su título junto a 108 BPM. El nombre provenía de la intención de Metro mientras el BPM provenía del snapshot aplicado. | Título y BPM usan el mismo snapshot. La prueba observa «Tempo libre / 108 BPM» mientras Configure está pendiente y el título de la canción junto a 96 BPM al aplicar. |

La primera matriz tras la corrección de recarga detectó dos regresiones de integración en ambos motores. Al recargar después de elegir otra pestaña de inicio, se ignoraba la nueva preferencia. Al recargar en Inicio, una playlist recordada que ya no pertenecía a la pila reaparecía al entrar. Se conservaron las aserciones de respaldo, preferencias y orden tras arrastrar. La restauración ahora solo recupera la ruta de la raíz configurada y omite detalles que no forman parte de la pila restaurada.

[Rojo Chromium](review-red.log) · [Verde focalizado](review-green.log) · [Primera matriz Chromium](review-chromium.log) · [Primera matriz WebKit](review-webkit.log) · [Diff de revisión](review-delta.patch).

## Matriz final

| Batería | Aprobadas | Fallos | Omitidas |
|---|---:|---:|---:|
| Q0 unitarios descubiertos | 81 | 0 | 0 |
| Q0/Q5/Q15 y regresiones Q2/Q8, Chromium Windows | 62 | 0 | 0 |
| Q0/Q5/Q15 y regresiones Q2/Q8, WebKit Windows | 60 | 0 | 2 |

[Unitarios](review-unitarios.log) · [Chromium](review-chromium-final.log) · [WebKit](review-webkit-final.log).

Se ejecutó node --test "tests/*.test.js" y, para cada motor, node --test tests/playlists.browser.cjs tests/studio.browser.cjs. El runner directo incluye los unitarios del comando fijo de npm y evita que prepare:essentia escriba en vendor. Se usaron dependencias locales, servidor en 127.0.0.1, Service Workers bloqueados y bloqueo de peticiones externas con respuesta sintética para el detector de YouTube. Chromium analizó un MP3 sintético de 120 BPM. WebKit Windows 2368 omitió el arrastre que requiere CDP y MP3. Ambos constructores Web Audio estaban ausentes en esa compilación de WebKit, que ejercitó degradación y estados con adaptadores.

- Q5. Atrás y Adelante nativos, recarga, regreso al documento externo y nueva ruta solicitada en el mismo turno que history.go. El navegador volvió de la ruta nueva a Inicio en una sola acción. Se volvieron a ejecutar los casos de regreso al disparador del detector, cancelación por Escape, edición, arrastre, anclas, foco, búsqueda, orden y apariciones repetidas. La simulación Android comprobó un registro y la llamada a minimizar. La baja del listener y la desconexión del observador se revisaron en código. Con Web Animations deshabilitada, el compacto permitió detener dentro del diálogo y preservó el borrador y el regreso de foco.
- Q15. Tres raíces, detector y modalidad con transporte activo. Las aserciones de Playwright ejercitaron nombres y estado de navegación, foco, contraste y controles de 48 × 48 CSS px en los tamaños del banco, incluido 568 × 320. El caso al 200 % aumenta el tamaño de letra CSS del dock a 320 × 568. Quedan sin determinar zoom real, combinación de zoom y horizontal, área segura, teclado del sistema y criterios WCAG restantes. AccessLint no estaba disponible. Esta muestra no acredita conformidad completa.
- Rendimiento y seguridad. Revisión acotada al delta y a los flujos de transición, con degradación sin WAAPI y bloqueo de recursos externos en el arnés. Se revisaron estado de historial, resolución de IDs de ruta y proyección textual del título. La inspección no confirmó una vulnerabilidad nueva en el delta. Core Web Vitals y tiempos de fotograma quedan sin medir. Modern Web Guidance devolvió ENOTCACHED en modo offline. Se consultó [History.state](https://developer.mozilla.org/en-US/docs/Web/API/History/state) y el carácter [asíncrono de history.go](https://developer.mozilla.org/en-US/docs/Web/API/History/go).
- Cobertura de recarga. La ruta y los pasos se restauran desde el historial de la pestaña. El scroll, la búsqueda y la edición se probaron en transiciones dentro del documento. No se acreditó persistencia de esos estados a través de una recarga ni recuperación real mediante BFCache.

**Dictamen técnico favorable para el corte web de escritorio verificado.** Pendientes Android 7 y actual, Safari físico, TalkBack, VoiceOver, giro, zoom, áreas seguras y teclado de sistema, además de escucha, latencia y recuperación de 2.1 y aceptación del propietario.
