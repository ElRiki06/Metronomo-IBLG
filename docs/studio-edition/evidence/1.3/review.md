# Revisión independiente de 1.3

14 de diciembre de 2026. Base `ff29fb9` y copia de trabajo de 1.3 antes de la revisión. Referencias de alcance en [la ficha 1.3](../../08-AGENT-PROMPTS.md#t1-3) y [los contratos D1/D2](../../05-DATA-AND-AUDIO-CONTRACTS.md). El [parche de revisión](review-delta.patch) se aplica sobre la entrega revisada, descrita en [su parche incremental](incremental.patch).

## Hallazgos reproducidos

|Gravedad|Reproducción antes del cambio|Corrección|
|---|---|---|
|Alta|Tras guardar B el volumen 55, A pidió 100 y confirmó éxito con 55 aún en disco. La pestaña suscrita tampoco actualizaba su volumen al recibir una edición externa.|El parche se calcula sobre el almacenamiento recién leído. Se conservan campos ajenos, se confirma el valor efectivo y los suscriptores reciben los cambios externos. Una desactivación de segundo plano pendiente se mantiene apagada durante la reconciliación.|
|Alta|Una lectura denegada reemplazaba la referencia del repositorio. Al recuperar acceso el commit seguía devolviendo `unavailable`.|Se retiene la última referencia conocida. Sin referencia válida, una clave poblada exige una lectura explícita y reconstruir el cambio. Una clave que sigue vacía admite el reintento. Una referencia conocida que cambió produce conflicto y conserva los bytes.|
|Alta|Cuota al soltar el arrastre. `songIds` permaneció intacto en almacenamiento, pero la fila movida siguió visible en la posición de previsualización.|Al fallar el guardado se restaura el orden de estado en el DOM. El reintento con cuota disponible persiste y muestra el mismo orden.|
|Media|La cadena `"010"` se interpretaba por índices y producía `{"1":"1"}`.|`accents`, `motion` y `motion.custom` se validan como objetos. Los contenedores mal formados se ignoran y se conservan los valores válidos anteriores.|

El comando `node --test tests/1-3.test.js` reprodujo cuatro aserciones fallidas sobre concurrencia, recuperación y forma de datos. En Chromium, `node --test --test-name-pattern 'arrastre rechazado|retirar, Deshacer|reconcilia preferencias' tests/studio.browser.cjs` cubre las reproducciones de interacción. Se ajustó el gesto del fixture para confirmar que el arrastre llegaba a la previsualización antes de observar el fallo real de orden en el DOM. El caso de preferencias externas falló esperando el valor 55 en la pestaña suscrita antes de la corrección.

## Q2 y Q3 adicionales

- Retirar, Deshacer, duplicar y eliminar conservaron el catálogo persistido y su estado visible con cuota inyectada. Deshacer conservó su entrada, duplicar conservó el texto del formulario y eliminar conservó la confirmación abierta. Al retirar la cuota, los reintentos efectuaron los cambios esperados.
- Se verificó la combinación del tempo diferido con una importación, incluido el rechazo durante `pagehide`, la conservación del texto y el reintento. Las operaciones sobre colecciones modifican copias y publican después del commit. Las referencias empleadas por el historial para contar y ubicar apariciones conservan la instantánea anterior de forma deliberada. El selector de canciones vuelve a buscar por ID al confirmar. La edición externa con modal abierto conserva el borrador y bloquea la mezcla.
- La revisión defensiva de JavaScript clásico cubrió datos locales e importados, claves especiales, forma de objetos, versiones, listas cerradas, escape de texto y fallos de almacenamiento. La evidencia describe defectos de integridad de estado local. Los fixtures no contienen datos de usuarios ni secretos.
- LocalStorage carece de compare-and-swap y de transacción entre claves. La comprobación previa detecta cambios observados entre la lectura y el guardado, con una ventana residual entre cotejar y escribir. La terminación abrupta puede perder tempo pendiente si el navegador no entrega el evento de cierre. Los ajustes físicos y la aplicación de preferencias en sus interfaces posteriores siguen pendientes.

## Resultados finales

|Comando y entorno|Aprobadas|Fallos|Omisiones|
|---|---:|---:|---|
|`node --test --test-reporter=spec "tests/*.test.js"` · [salida](review-unitarios.log)|51|0|0|
|`node --test tests/playlists.browser.cjs tests/studio.browser.cjs` · Chromium 156.0.8078.4 y MP3 sintético a 120 BPM · [salida](review-chromium.log)|46|0|0|
|Mismas suites · WebKit Windows rev. 2368 · [salida](review-webkit.log)|44|0|Arrastre táctil vía CDP y MP3 por la limitación del banco WebKit Windows|

Ambos arneses se ejecutaron con autorización para loopback, contextos aislados y solicitudes externas bloqueadas. Se usó el runner por descubrimiento para cubrir todos los unitarios de la app sin regenerar vendor. La suite del backend queda fuera de esta verificación. El respaldo histórico antes y después tiene SHA-256 idéntico. Las comprobaciones de Git y la aplicación inversa del parche terminaron con código 0.
