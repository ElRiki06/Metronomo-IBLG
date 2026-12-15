# Evidencia de 2.1 · Sesión musical y fachada web

Base de intervención local **a4db3d28003f8539ab2d81d2531655b829f4b801**. La fase 1 estaba integrada en HEAD. El índice y los archivos rastreados estaban limpios al inicio. El APK, apk/ y los documentos privados y de archivo sin seguimiento eran preexistentes.

|Archivo|Responsabilidad|
|---|---|
|`www/core/music.js`|Intención musical, tempo audible solicitado y persistente, TAP monotónico, BPM temporal y aparición seleccionada.|
|`www/audio/playback.js`|Comandos A1, validación, ACK de admisión, secuencia aplicada por revisión, supersesión y prioridad de Stop.|
|`www/audio/web.js`|Único reloj de audio y propietario del contexto, ganancia, fuentes, timer y rAF.|
|`www/app.js`, `www/index.html`|Composición clásica, proyección de estado y pulsos, controles existentes, persistencia v1 y pantalla despierta.|
|`tests/2-1.test.js`, `tests/studio.browser.cjs`|Reloj determinista, carreras de activación, caracterización, audio nativo o degradación y persistencia.|
|`docs/studio-edition/10-PROGRESS.md`, `evidence/2.1/`|Estado, comparación, pruebas y límites.|

```mermaid
flowchart LR
    U[Gesto o detector] --> M[Sesión musical]
    M -->|Start, Configure, Stop| T[Fachada A1]
    T -->|ACK de admisión| U
    T -->|Generación y frontera| W[Web Audio]
    W -->|Aplicación y pulso| T
    T -->|Snapshot y Beat| V[Metro y pantalla despierta]
    M -->|BPM persistente y catálogo| D[Repositorio v1]
```

## Rojo y verde

- Antes de cambiar producto pasó la caracterización Chromium de 30/300 BPM, dial temporal y respaldo con el BPM durable. En esa misma corrida, Start con resume pendiente seguido de Stop dejó **1** oscilador creado frente a **0** esperados. La reproducción anterior programaba de inmediato tras invocar resume y carecía de un registro de fuentes cancelables.
- Los cinco primeros unitarios de 2.1 dieron rojo por ausencia de los módulos. Al integrarlos, el banco VM necesitó esperar a que se vaciaran microtareas entre contextos. Tras ajustar esa espera, pasaron los cinco.
- El caso «un retraso conserva la fase anterior hasta la primera frontera futura» dio **1** fuente frente a **2** esperadas. El intervalo nuevo se utilizaba para atravesar el retraso. En verde se conserva el intervalo anterior hasta el primer ataque futuro, se aplica el nuevo desde allí y se programa una sola fuente adicional.
- La primera corrida Chromium completa pasó. La primera WebKit falló en dos casos Q8 que presuponían AudioContext. El sondeo desde un clic en WebKit Windows 2368 confirmó que ambos constructores son indefinidos. Se conservó la inyección de un contexto suspendido como prueba independiente del navegador y se añadió la comprobación del error y retorno a Iniciar para el entorno sin API.

## Línea temporal y recursos

|Secuencia inyectada|Observación|
|---|---|
|Start A → resume A pendiente → Stop → Start B|El ACK de A muestra starting. Antes de resolver, cero fuentes. Stop se admite aun con sesión esperada antigua cuando el comando es local.|
|Se resuelve A tarde → se resuelve B|A no crea fuentes. Solo B pasa a playing y mantiene exactamente un timer, un rAF y una primera fuente a +80 ms.|
|Error tardío de A mientras empieza B|B permanece starting. Dos Configure admitidos durante la espera se sustituyen y al límite solo se aplica el último.|
|Detener B antes del primer ataque|La fuente pendiente recibe stop en currentTime y desconexión. Cero timer y rAF. Repetir el mismo Stop después de otro Start no afecta la sesión nueva.|
|Fin normal de una fuente y Stop posterior|onended desconecta y elimina la referencia. Stop no vuelve a parar esa fuente.|
|Retraso con cambio pendiente|Se avanza fase, índice y ordinal sin repetir vencidos. Se mantiene el lookahead de 25/120 ms y el clic triangular clásico.|
|Silencio, compás y BPM en vivo|El reloj visual sigue activo. La configuración entra en la próxima frontera aún no programada. Stop retira el pulso visible.|

## Límites

- Las marcas de Web Audio y el rAF se midieron en el reloj del motor y en un banco simulado. Quedan pendientes la escucha de timbre, la latencia acústica, el buffer físico, Android 7 y Safari real.
- El contexto se reutiliza tras una parada y se cierra al desmontar mediante pagehide. Stop corta la generación, vacía el grafo y libera las fuentes, timer y rAF. Una interrupción del navegador o una pestaña oculta detiene la reproducción web.
- El transporte web es local y devuelve el ACK sin cruzar un puente. Los presupuestos de ACK/aplicación/presentación del plugin, foco nativo, timbres nuevos y audio persistente corresponden a fases posteriores. La UI señala configuración pendiente con aria-busy y conserva la última intención musical para un nuevo inicio explícito.
- jscpd comparó antes y después. Los clones heredados están fuera del alcance. El análisis de rendimiento de esta ficha se concentró en el reloj, la cola y la liberación, sin un benchmark general de Core Web Vitals.
- Modern Web Guidance devolvió ENOTCACHED al buscar Web Audio en modo offline. Se contrastaron la activación desde gesto, programación por currentTime y cancelación previa al ataque con [Buenas prácticas de Web Audio](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices), [Secuenciación](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Advanced_techniques) y [AudioScheduledSourceNode.stop()](https://developer.mozilla.org/en-US/docs/Web/API/AudioScheduledSourceNode/stop).

## Resultados finales

|Batería y comando|Aprobadas|Fallos|Omisiones|
|---|---:|---:|---:|
|Q0 · descubrimiento `node --test --test-reporter=spec "tests/*.test.js"`|72|0|0|
|Q0 · `npm test` en copia mínima, para que su preparación de vendor no escribiera en el árbol|29|0|0|
|Q0/Q2/Q8 · ambas suites con `node --test tests/playlists.browser.cjs tests/studio.browser.cjs` en Chromium 156.0.8078.4|53|0|0|
|Q0/Q2/Q8 · ambas suites con el launcher documentado de WebKit 2368, Windows|51|0|2|

[Unitarios](unitarios.log) · [Chromium](chromium.log) · [WebKit](webkit.log) · [Diff incremental desde el inicio de 2.1](incremental.patch).

Playwright y navegadores existentes, HTTP limitado a 127.0.0.1, rutas externas interceptadas, Sonovault simulado y MP3 sintético de 120 BPM en Chromium. En WebKit se omitieron el arrastre táctil dependiente de CDP y el MP3. Q8 verificó la integración simulada y la degradación por ausencia de AudioContext en WebKit. Q2 conservó el ciclo de respaldo, cuota, conflictos, reintento, apariciones e importación aditiva. La batería del backend no se ejecutó porque el paquete local carecía de Vitest. Capacitor Core instalado conserva 6.2.4.

Comprobados `git diff --check`, `git diff --cached --check` y el parche incremental en reversa. Sin instalación, staging, commit ni push.
