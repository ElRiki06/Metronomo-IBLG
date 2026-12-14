# Evidencia de la subfase 1.3

Corte de partida local de 1.2 sobre `ff29fb9`. El [parche incremental](incremental.patch) usa los archivos de trabajo tal como estaban al comenzar 1.3. Incluye la actualización de progreso. Las evidencias de esta carpeta quedan fuera del parche.

|Archivo|Cambio|
|---|---|
|`www/core/data.js`|Normalización D1, lectura protegida de v1, respaldo, previsualización aditiva y escritura condicionada al original observado.|
|`www/core/preferences.js`|Preferencias versionadas, validación por campo, revisión de suscripción, acentos por compás y restauración de movimiento.|
|`www/app.js` y `www/index.html`|Carga clásica, guardado de catálogo antes de publicar, persistencia diferida, aviso y recuperación de datos existentes, confirmación de importación y lectura de la pestaña inicial.|
|`tests/1-3.test.js` y `tests/studio.browser.cjs`|Casos de repositorio, preferencias y flujos de navegador con datos sintéticos.|
|`tests/playlists.browser.cjs`|Ajustes autorizados de instalación limpia y confirmación de pérdidas o conflictos. Se conservaron las aserciones originales.|
|`docs/studio-edition/10-PROGRESS.md`|Integración técnica de 1.2 y estado de revisión independiente de 1.3.|

## Caracterización y rojo → verde

- Antes de editar producto, 37 unitarios pasaron. En Chromium con loopback autorizado pasó la prueba heredada «un respaldo v1 conserva su forma, orden y texto literal al importar y exportar». El primer intento bajo el sandbox devolvió `ERR_NETWORK_ACCESS_DENIED`.
- `node --test --test-reporter=spec tests/1-3.test.js` dio 0/6 antes de crear los módulos por ausencia de los contratos y 6/6 tras implementarlos. La prueba posterior del patrón de acento por omisión falló por ausencia del lector y pasó al agregarlo. La suite ampliada contiene nueve unitarios de 1.3.
- En Chromium sobre 1.2, «cuota al guardar una canción conserva el formulario y permite reintentar» falló en «el borrador debe seguir abierto», con conteo 0 frente a 1. En el código anterior se mutaba el estado, se ignoraba la excepción de `setItem` y se cerraba el formulario. En verde se conservan los bytes y los campos del borrador, se informa la cuota y el reintento publica la canción.
- La primera corrida de migración detectó fixtures que usaban `{}` como instalación vacía y dos importaciones que esperaban continuar sin confirmar. Se corrigieron con autorización. El caso de catálogo temporal conserva el comportamiento de guardado heredado y comprueba que el respaldo resulte idéntico.

## Comparaciones D1

- [Histórico antes](fixtures/historico-antes.json) y [después](fixtures/historico-despues.json). `git diff --no-index --exit-code` devolvió 0. Ambos tienen SHA-256 `C4EBFBCB7E10A0FAC9B49CDDFFA9E0527B765D3FFC418B0C383AE0DE39C009F5`.
- [Entrada legado](fixtures/legado-entrada.json) y [respaldo después de fusionar](fixtures/legado-despues.json). Se conserva la canción local ante un ID conflictivo y se poda una referencia ausente. La nueva lista mantiene sus apariciones y su color queda en `#1A2B3C`. La [comparación](fixtures/comparacion.json) registra además cero altas al reimportar y conservación exacta ante cuota.

## Q0, Q2 y Q3

|Prueba ejecutada|Aprobadas|Fallos|Omisiones|
|---|---:|---:|---|
|`npm test`|29|0|El script fijo no descubre los tests de Studio.|
|`node --test --test-reporter=spec "tests/*.test.js"`|46|0|Ninguna.|
|`node --test tests/playlists.browser.cjs tests/studio.browser.cjs` · Chromium|42|0|Ninguna. Incluye MP3 sintético.|
|Ambas suites · WebKit Windows 2368|40|0|Dos casos, arrastre táctil CDP y decodificación MP3 en este banco.|

Salidas de [unitarios](unitarios.log), [Chromium](chromium.log) y [WebKit](webkit.log).

Windows, Node 24.21.0 y npm 11.19.0. Chromium 156.0.8078.4 y WebKit 27.2 según browser.version(). Navegadores de escritorio con los viewports definidos por cada suite. Las pruebas web usaron loopback autorizado, contextos aislados, Service Workers bloqueados y peticiones externas interceptadas. El catálogo se sirvió con un mock. Chromium analizó un MP3 local de 24 s sintetizado a 120 BPM. WebKit 2370 no estaba disponible y se usó la ruta de lanzamiento documentada para 2368, sin instalar dependencias. Q0 del backend quedó fuera de la corrida por ausencia de Vitest instalado en ese paquete.

**Q2.** Se verificaron forma y orden v1, respaldo legado y enriquecido, IDs de propiedades de Object, apariciones A/B/A, texto literal, reimportación, duplicado con color e icono, pérdida de referencias confirmada y lector legado simulado. Se inyectaron cuota, permisos, texto corrupto, versiones futuras e IDs duplicados en disco. Se verificaron edición externa con la pestaña limpia, bloqueo con un borrador, guardado inmediato con BPM pendiente, vaciado en `pagehide` y recarga exacta sin el BPM temporal.

**Q3.** Se comprobaron valores iniciales, campos parciales y erróneos, cuatro perfiles, once categorías, restauración, revisiones de suscripción, patrones 4→3→4 y patrón por omisión. En ambos motores se comprobaron la pestaña guardada al recargar, la independencia del respaldo y el guardado de preferencias. Se inyectaron fallos de escritura y versión futura. Los controles de sonido y movimiento, la aplicación de sus políticas y las pruebas físicas corresponden a las fichas de integración.

**Revisión del diff.** Se revisaron los límites de entrada JSON, listas cerradas, escape HTML, claves especiales, reintento, publicación de estado tras el guardado y compatibilidad clásica. jscpd detectó un clon exacto heredado en los detectores BPM, fuera de la subfase. Las pasadas de identificadores normalizados y similitud sobre `www/core` detectaron cero clones. `git diff --check`, `git diff --cached --check` y la comprobación inversa del parche incremental devolvieron 0.

## Pendientes para revisión

- El cotejo de bytes previo a la escritura detecta cambios intervenidos y el evento `storage` protege la mezcla. LocalStorage carece de compare-and-swap. Dos procesos que lean los mismos bytes justo antes de sendos `setItem` aún pueden competir. Tampoco hay transacción entre biblioteca y preferencias.
- El vaciado en `visibilitychange` y `pagehide` depende de que se entregue el evento. La terminación abrupta del proceso puede perder el ajuste de sesión pendiente. Los datos ya guardados se conservan.
- Tras un conflicto con borrador se conserva la edición local en memoria hasta que el usuario copie lo necesario y recargue. Ante datos dañados el respaldo ofrece el original como texto para recuperación.
- La evidencia corresponde a Windows y a fixtures sintéticos. Siguen pendientes los dispositivos Android, Safari físico, accesibilidad asistida y validaciones físicas de 1.2. El editor de ajustes, la agrupación de su control de volumen y la aplicación de las políticas musicales o de movimiento pertenecen a sus fases.
