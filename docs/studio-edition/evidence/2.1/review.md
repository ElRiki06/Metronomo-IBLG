# Revisión independiente de 2.1 · Sesión musical y fachada web

**Dictamen técnico favorable para el corte web de escritorio verificado.** Base a4db3d28003f8539ab2d81d2531655b829f4b801. La referencia de la revisión es [el parche de implementación](2-1-incremental.patch).

|Gravedad|Hallazgo y causa|Rojo contra la entrega|Verde|
|---|---|---|---|
|Alta|Start redundante en playing publicaba una revisión sin cambiar la reproducción. El filtro de Beat descartaba el primer pulso programado con la revisión anterior.|Start → Start → draw(0.08). Una fuente y cero Beat.|Una fuente y un Beat de ordinal 0. Misma sesión y revisión aplicada.|
|Media|Start redundante podía adjudicarse una secuencia aplicada por delante de un Configure pendiente. La secuencia volvía atrás al aplicar Configure.|Start 1 → Configure 2 → Start 3. El ACK de 3 mostraba appliedSeq 3.|El ACK de 3 muestra appliedSeq 1. La frontera aplica exclusivamente Configure 2 y confirma appliedSeq 2.|
|Media|Un retraso atravesaba el compás previo con un índice sin normalizar. El cambio de compás aplicaba su módulo directamente y podía perder el acento correcto.|4/4, seis pulsos vencidos, próxima frontera en 3.58 s con cambio a 3/4. Ordinal 7 e índice 1.|Ordinal 7 e índice 0, oscilador acentuado de 1500 Hz y una sola fuente programada después del retraso.|

El Start con nueva secuencia dirigido a una sesión activa es una operación idempotente admitida. Conserva el ACK de admisión existente durante resume y la misma política se aplica durante playing. Su configuración se ignora y el snapshot sigue identificando la última orden efectivamente aplicada. La deduplicación de retransmisiones por clientId/seq sigue en vigor. En el caso de resume pendiente, el banco observó una sola llamada a resume y cero aplicaciones anticipadas. Al resolver se aplicó el Start original y se presentó un solo pulso.

## Verificación

|Ejecución|Aprobadas|Fallos|Omisiones|
|---|---:|---:|---:|
|Q0 · node --test --test-reporter=spec "tests/*.test.js"|78|0|0|
|Q0/Q2/Q8 · Chromium Windows, ambas suites|54|0|0|
|Q0/Q2/Q8 · WebKit Windows 2368, ambas suites|52|0|2|

Las suites de navegador se ejecutaron con node --test tests/playlists.browser.cjs tests/studio.browser.cjs. Se usaron dependencias existentes, servidor 127.0.0.1, Service Workers bloqueados y filtrado de peticiones externas. YouTube usó respuesta sintética en el arnés y Chromium analizó un MP3 de 120 BPM generado con ffmpeg. WebKit omitió el arrastre CDP y el MP3. En ese WebKit ambos constructores de AudioContext estaban ausentes y la prueba acreditó la degradación explícita y la recuperación de la UI.

- Q0 ejecutó todos los unitarios descubiertos, incluidos los cuatro archivos del comando fijo de npm. Se usó el runner directo para evitar que prepare:essentia escribiera en vendor. La suite separada del backend quedó fuera del alcance y el entorno local carece de Vitest.
- Q2 cubrió el respaldo histórico y el lector anterior, apariciones repetidas, importación aditiva, recarga, cuota, JSON corrupto, versiones futuras, escritura diferida y conflicto con edición externa. La prueba de catálogo verificó que el BPM visible temporal no reemplazó el durable.
- Q8 verificó Stop con resume pendiente, resolución y rechazo tardíos, reinicios rápidos, deduplicación, compás, mute, fase, ordinales, pulso y descarte de marcas vencidas. Chromium ejercitó Web Audio real y Stop retiró el pulso visible. El banco confirmó corte y desconexión de fuentes y cancelación de timer/rAF ante Stop e interrupción. La prueba de navegador con adaptadores confirmó que ocultar detiene el audio, un wake lock tardío se libera, volver a mostrar no inicia otra fuente y pagehide cierra el contexto. El banco hizo teardown con resume pendiente e inició un contexto nuevo solo ante Start explícito.
- La revisión de rendimiento se concentró en el reloj y el trabajo cancelable. Se conservó el reloj currentTime y la ventana de 25/120 ms con ataque inicial a +80 ms. No se midieron Core Web Vitals ni latencia acústica. La búsqueda offline de Modern Web Guidance devolvió ENOTCACHED. Se consultaron [secuenciación Web Audio](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Advanced_techniques) y [cancelación de fuente programada](https://developer.mozilla.org/en-US/docs/Web/API/AudioScheduledSourceNode/stop).

Las pruebas automatizadas no sustituyen el ensayo físico de timbre, latencia de salida o interrupciones del sistema en Android/WebView y Safari. La recuperación tras navegación se verificó con eventos inyectados, no con una entrada real a BFCache. La aceptación física y del propietario sigue pendiente.

[Rojo](review-red.log) · [Verde focalizado](review-green.log) · [Unitarios](review-unitarios.log) · [Chromium](review-chromium-final.log) · [WebKit](review-webkit-final.log) · [Diff respecto a la entrega](review-delta.patch).
