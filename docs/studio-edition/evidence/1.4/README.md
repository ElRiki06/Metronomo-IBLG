# Evidencia de 1.4 · movimiento y hápticos

**Estado:** En revisión. El propietario autorizó la integración técnica de 1.3 y 1.4 el 2026-12-14; esa autorización no sustituye la revisión independiente ni las validaciones físicas. Se conservaron los cambios anteriores del árbol compartido.

## Q0 · suites y entorno

- `node --test --test-reporter=spec "tests/*.test.js"` · **63 aprobadas, 0 fallos, 0 omitidas**.
- `node --test --test-reporter=spec tests/playlists.browser.cjs tests/studio.browser.cjs` · **48 Chromium, 0 fallos, 0 omitidas**, con Playwright 1.64.0-alpha-1790635538000 y Chrome 159.0.8154.58.
- El caso de análisis recibió un MP3 sintético local de 24 s a 120 BPM, creado en `%TEMP%`; no se añadió audio al repositorio.
- Playwright necesitó loopback autorizado en `127.0.0.1`; el arnés bloqueó las solicitudes externas. Un primer intento en sandbox recibió `ERR_NETWORK_ACCESS_DENIED`.
- `node --check` en `motion.js`, `feedback.js`, `app.js` y ambos tests; `git diff --check` y `git diff --cached --check`: código 0. Git mostró avisos de normalización LF/CRLF en archivos heredados. No había cambios staged.

Los rojos TDD y la recuperación del fixture están en [red-green.md](red-green.md).

## Q1 · recursos y offline

El arranque usó CSS, scripts y las tres WOFF2 Nunito desde localhost. DevTools registró **18 solicitudes locales y 0 externas**. La prueba Playwright bloqueó el candidato `/vendor/anime/**`, recargó la aplicación y confirmó que movimiento, preferencias y hápticos siguen disponibles sin solicitarlo. Anime.js no aparece en el arranque ni se integra a la interfaz.

La discrepancia del tarball npm frente al tag oficial, hashes y smoke clásico de escritorio están en [anime-provenance.md](anime-provenance.md). El candidato local solo se conserva para revisión; Android 7/WebView representativo y Safari físicos siguen siendo puertas pendientes.

## Q3 · perfiles y preferencias

|Perfil|Claves activas|Duraciones y semilla|
|---|---|---|
|Completo|Las once|screens 260; indicator 160; detail 300; stagger 160/25 entre inicios; reorder 200; sheets 320/240; digits 100; micro 100/160; visualizer 800; stage 350; logo hasta 300 ms|
|Ligero|screens, detail, sheets, micro, stage|120; 120; 140/120; 100/100; 140 ms; resto 0|
|Reducido|Ninguna|Todo 0 ms|
|Personalizado|Solo las once claves `true`|Duración Completo por clave; semilla igual a Ligero|

Los tests cubren conservación de las once marcas al cambiar perfil, cambios de preferencia en vivo, reducción del sistema en vivo, `matchMedia` legado con `addListener` y control manual cuando la API no existe.

## Q4 · cancelación, FLIP y hápticos

- Cincuenta ciclos simulados de abrir/cerrar e interrupción, limpieza de temporizadores, observer y callback tardío; orientación, visibilidad, nodos retirados, sustitución de trabajo y reducción de movimiento.
- FLIP mide solo filas con `data-flip-id` por aparición, preserva transform/transición base y no consulta el documento entero. No se conectó al ordenamiento de Playlists.
- El adaptador falso comprueba preferencias, visibilidad, cambio de BPM entero, mínimo 80 ms, llamadas pendientes, fallback exclusivo, errores absorbidos y cero eventos `beat`.
- Playwright arrastró la rueda y despachó un evento de rueda: ambos emitieron feedback de BPM entero, con intervalos observados de al menos 80 ms.
- Capacitor 6 se simuló con `isPluginAvailable` y `registerPlugin('Haptics')`; las llamadas light/selection/success no se mezclan con `navigator.vibrate`.
- Tras la autorización expresa del propietario, se instaló `@capacitor/haptics@6.0.2` con `--ignore-scripts` y se ejecutó `cap sync android`. Capacitor registró los dos plugins; los Gradle generados enlazan Haptics y su manifiesto declara `VIBRATE`. `capacitor.plugins.json` y los recursos web copiados son generados/ignorados por Git. No se compiló.

## Capturas y rendimiento

La [comparación de capturas](captures/README.md) registra el metrónomo a 390×844 antes (módulos 1.4 bloqueados) y después (módulos activos). En esta pantalla inicial ambos PNG tienen SHA-256 idéntico y geometría idéntica. El árbol accesible, las 18 solicitudes y el trace de Chrome están resumidos en [performance-accessibility.md](performance-accessibility.md).

## Pendientes

- Revisión técnica independiente de 1.4 y aprobación del propietario.
- Validación física en Android 7/API 24–25 y WebView mínimo/actual, Android reciente, Safari y vibración/hápticos nativos; TalkBack y VoiceOver.
- Confirmar los hápticos en Android físico/API 24+ y en modelos recientes; no se hizo build ni prueba física.
- Anime.js permanece fuera del runtime hasta cerrar sus puertas de compatibilidad.

Parche de revisión incremental: [incremental.patch](incremental.patch). Los PNG y el candidato Anime local se enlazan aparte; sus hashes se registran en las evidencias.
