# Progreso y autorizaciones

Corte R1 2026-12-16 · HEAD `4297ff6`, con 3.1 y 3.2 revisadas en escritorio pero aún sin confirmar en el árbol. R1 registra 0.2 como aceptada por instrucción del propietario, con fecha 2026-12-11 consignada en 10; el dictamen 12 del mismo día aún dice «en revisión» y solicita aprobación, discrepancia anotada en 09. 1.1 fue integrada por autorización del propietario el 2026-12-13. No consta dictamen independiente separado previo para 0.2 ni 1.1 (desviación registrada en 09). 1.1 y 1.2 siguen pendientes de validación física y aceptación. 1.3 y 1.4 tienen dictámenes técnicos independientes favorables en escritorio e integración técnica autorizada; su validación física y aceptación siguen pendientes según cada ficha. El propietario confirmó la integración técnica de F2 con verificaciones físicas pendientes. 3.1 está integrada técnicamente. 3.2 fue revisada en escritorio con dictamen favorable el 2026-12-14; sigue pendiente de validación física y aceptación expresa. R1 está En revisión independiente. Conservar el APK preexistente sin seguimiento. Los resultados de 01 sirven como línea base.

|Fase|Estado|Unidades y dependencia directa|Cierre requerido|
|---|---|---|---|
|F0 Definición del producto|0.1 y 0.2 aceptadas, 0.3 aplazada|0.1 ← —<br>0.2 ← 0.1<br>0.3 ← 0.2|Paridad, estrategia de firma e infraestructura|
|F1 Fundamentos y marca|1.1 y 1.2 integradas técnicamente. 1.3 y 1.4 verificadas en escritorio. Validación física y aceptación pendientes.|1.1 ← 0.2<br>1.2 ← 1.1<br>1.3 ← 0.2<br>1.4 ← 1.2 1.3|Marca, dependencias y datos|
|F2 Shell y navegación|Integrada técnicamente · verificaciones físicas pendientes|2.1 ← 1.3 1.4<br>2.2 ← 2.1<br>2.3 ← 2.2|Navegación y foco|
|F3 Metrónomo|3.1 integrada técnicamente · 3.2 en revisión independiente|3.1 ← 2.3<br>3.2 ← 3.1|Dial y controles|
|F4 Audio y reproducción persistente|Pendiente|4.1 ← 3.2<br>4.2 ← 4.1<br>4.3 ← 4.2|Audio físico y bloqueo|
|F5 Modo escenario|Pendiente|5.1 ← 4.3<br>5.2 ← 5.1|Ensayo en dos ejes|
|F6 Biblioteca|Pendiente|6.1 ← 5.2|Paridad y teclado|
|F7 Playlists|Pendiente|7.1 ← 6.1<br>7.2 ← 7.1<br>7.3 ← 7.2|Legado y gesto|
|F8 Detectores BPM|Pendiente|8.1 ← 7.3|Ambos orígenes aislados|
|F9 Ajustes|Pendiente (9.3 y 9.4 aplazadas)|9.1 ← 8.1<br>9.2 ← 9.1<br>9.3 ← 9.2 0.3<br>9.4 ← 9.3|Preferencias (actualizador aplazado)|
|F10 Adaptación final|Pendiente|10.1 ← 9.2|Matriz y lectores|
|F11 Optimización y QA|Pendiente|11.1 ← 10.1<br>11.2 ← 11.1|Dictamen de candidato|
|F12 Distribución directa|Pendiente|12.1 ← 11.2<br>12.2 ← 11.2|Secreto local y entrega manual|

## Libro de tareas

Todas las columnas de aprobación comienzan sin conceder. No inferir permisos de las flechas de dependencia.

|ID|Estado|Titular|Evidencia y SHA|Revisión|Propietario|Commit / push|
|---|---|---|---|---|---|---|
|0.1|Aceptada|S|[Dictamen 0.1](11-REVIEW-0-1.md) · ff29fb9|Dictamen técnico favorable|Aceptación definitiva expresa del propietario en este chat, 2026-12-11|— / —|
|0.2|Aceptada según instrucción R1|S|[Dictamen 0.2](12-UPDATE-AND-DISTRIBUTION.md#dictamen-02--continuidad-y-plan-de-distribución) · ff29fb9 · Q18/Q22 parciales|No consta dictamen independiente separado previo a la aceptación|10 registra aceptación del propietario el 2026-12-11; el dictamen 12 del mismo día aún indica «en revisión» y solicita aprobación; discrepancia en 09|— / —|
|0.3|Aplazada por el propietario|S|Identidad permanente y copia cifrada original preservadas. Workflow privado sin firma y firmador local preparados. Copia portátil adicional guiada. Pendientes creación interactiva, recuperación en otro equipo, ejecución remota autorizada y firma verificada del candidato.|—|—|— / —|
|1.1|Implementada · pendiente física y de aceptación|T|[Inventario, Q0/Q1 y matriz](13-INVENTARIO-1-1.md) · ff29fb9|No consta dictamen independiente separado previo a la integración|A · Compás abierto aprobada. El propietario autorizó integrar técnicamente 1.1 para ejecutar 1.2 el 2026-12-13; desviación registrada en 09. Anime.js permanece como candidato.|— / —|
|1.2|Integrada técnicamente · pendiente física y de aceptación|Q|[Evidencia Q0/Q1/Q15](evidence/1.2/) · [diff incremental](evidence/1.2/review-delta.patch) · ff29fb9|Dictamen técnico independiente favorable|El propietario autorizó la integración técnica de 1.2 el 2026-12-13. Validaciones físicas pendientes.|— / —|
|1.3|Verificada en escritorio · integración técnica autorizada; aceptación y física pendientes|S|[Revisión independiente](evidence/1.3/review.md) · [diff de revisión](evidence/1.3/review-delta.patch)|Dictamen técnico favorable|El propietario autorizó integrar técnicamente 1.3 el 2026-12-14. Validaciones físicas pendientes.|— / —|
|1.4|Verificada en escritorio · validación física y aceptación pendientes|S|[Revisión independiente](evidence/1.4/review.md) · [diff incremental](evidence/1.4/review-delta.patch) · [avisos npm](evidence/1.4/security-review.md)|Dictamen técnico favorable|Anime.js fuera del arranque. Validación física de Haptics pendiente.|— / —|
|2.1|Integrada técnicamente · física y aceptación pendientes|S|[Q0, Q2 y Q8](evidence/2.1/README.md) · [diff incremental](evidence/2.1/2-1-incremental.patch)|[Dictamen técnico favorable en escritorio](evidence/2.1/review.md)|Integración autorizada para 2.2. Escucha, latencia y recuperación físicas pendientes.|— / —|
|2.2|Integrada técnicamente · pendiente física y aceptación|S|[Q0, Q5 y Q15](evidence/2.2/README.md) · [diff incremental](evidence/2.2/incremental.patch)|Dictamen técnico favorable|El propietario autorizó integrar técnicamente 2.2 para 2.3 el 2026-12-14. Validaciones físicas y aceptación pendientes.|— / —|
|2.3|Integrada técnicamente · validación física y aceptación pendientes|T|[Revisión independiente](evidence/2.3/review.md) · `4297ff6`|Dictamen técnico de escritorio|El propietario confirmó la integración de F2 y conservó las validaciones físicas.|`4297ff6` / confirmado por el propietario|
|3.1|Integrada técnicamente · validación física y aceptación pendientes|D|[Revisión independiente](evidence/3.1/review.md) · base `4297ff6`|Dictamen técnico de escritorio|El propietario autorizó la integración para 3.2 y conservó sus validaciones físicas pendientes.|— / —|
|3.2|Revisada en escritorio · dictamen favorable 2026-12-14 · pendiente física y aceptación|T|Q0, Q7, Q8 y Q15 · base `4297ff6` con revisión de 3.1 · [dictamen](evidence/3.2/review.md) · [custodia](evidence/3.2/custody-manifest.csv)|Dictamen técnico independiente favorable en escritorio|El propietario autorizó integrar 3.1, aplazar Escenario y los controles R05, y actualizar la comparación geométrica de Metro en Q15. Aceptación de 3.2 pendiente.|— / —|
|4.1|Pendiente|S|—|—|—|— / —|
|4.2|Pendiente|S|—|—|—|— / —|
|4.3|Pendiente|S|—|—|—|— / —|
|5.1|Pendiente|T|—|—|—|— / —|
|5.2|Pendiente|T|—|—|—|— / —|
|6.1|Pendiente|T|—|—|—|— / —|
|7.1|Pendiente|S|—|—|—|— / —|
|7.2|Pendiente|T|—|—|—|— / —|
|7.3|Pendiente|S|—|—|—|— / —|
|8.1|Pendiente|T|—|—|—|— / —|
|9.1|Pendiente|S|—|—|—|— / —|
|9.2|Pendiente|Q|—|—|—|— / —|
|9.3|Aplazada por el propietario|S|—|—|—|— / —|
|9.4|Aplazada por el propietario|T|—|—|—|— / —|
|10.1|Pendiente|T|—|—|—|— / —|
|11.1|Pendiente|S|—|—|—|— / —|
|11.2|Pendiente|T|—|—|—|— / —|
|12.1|Pendiente|S|—|—|—|— / —|
|12.2|Pendiente|L|—|—|—|— / —|
|R1 · Reconciliación documental, custodia y cierre|En revisión independiente|S|Cambios documentales y manifests R1|Pendiente de dictamen independiente|Autorizada por el propietario el 2026-12-16; aceptación pendiente|— / —|

## Protocolo de actualización

1. Leer [06](06-MASTER-EXECUTION-PLAN.md) solo fila y condiciones comunes, copiar ficha de [08](08-AGENT-PROMPTS.md). Confirmar estado de predecesores y permisos. Reservar archivos compartidos. Un integrador mantiene esta tabla.
2. Al abrir tarea anotar fecha, sesión, harness real, HEAD, cambios preexistentes y estado «En curso». Estados posibles, Pendiente → En curso → En revisión → Verificada → Aceptada. Usar Bloqueada, Pendiente físico o Reabierta cuando proceda y explicar qué falta y a quién corresponde.
3. En cada cierre adjuntar aquí referencia a diff sanitizado, Q y comandos reales, resumen rojo/verde, omitidas, equipo físico o emulado, incidencias, rollback y deuda. Registrar decisiones en 09 solo si cambian un criterio. No copiar rutas sensibles ni credenciales. Si se coordina en paralelo consolidar en una sola actualización.
4. Un revisor distinto registra dictamen sobre la base exacta. Tras dictamen favorable, el propietario acepta expresamente el cierre técnico/documental. Commit y push se ejecutan juntos en un único acto autorizado; no hay commit automático ni push sin aceptación. El push a main/master dispara build-apk.yml, que debe generar el APK del mismo SHA. Registrar alcance, archivos, SHA, fecha, run y artefacto. La aceptación física se registra aparte, puede quedar pendiente y una prueba física fallida puede reabrir la fase. Si cambia código reabrir pruebas afectadas.
5. Registrar integración técnica, validación física, aceptación técnica/documental y aceptación física por separado. La cadena de dependencias técnicas es estricta. Con dictamen independiente favorable y aceptación expresa del propietario, el pendiente físico puede permanecer abierto y el trabajo técnico siguiente autorizado puede continuar en orden; eso no acredita aceptación física. Una falla física posterior puede reabrir la fase. Un defecto crítico confirmado bloquea lo que dependa de él. Si falla una actualización o una prueba crítica retener distribución y preservar último estado válido.

### Entrada inicial

2026-12-11 · Auditoría documental y pruebas aisladas en ff29fb9. Node 29 correctas, Chromium 24 correctas y 1 omitida, WebKit 23 correctas y 2 omitidas. MP3 adicional aplicado a 120 en Chromium. Backend sin dependencias locales, Android y Safari pendientes. Sin cambios de producto. Siguiente unidad tras revisión del plan, 0.1.

### Revisión 0.1 · 2026-12-11

Base coincidente y ajustes documentales de los ocho objetivos entregados a revisión. Consultar el [dictamen y Q0](11-REVIEW-0-1.md) para resultados, omisiones y autorizaciones. Integración de producto sin iniciar. Validación física queda para las fichas correspondientes. Aceptación de 0.1 pendiente del propietario. F1 permanece pendiente.

### Reconciliación del roadmap · 2026-12-11

31 subfases en 13 fases. El propietario comunicó dictamen técnico favorable de 0.1 y cerró decisiones A06–A11 en 09. La aceptación definitiva de 0.1 sigue pendiente. Plan y contrato [12](12-UPDATE-AND-DISTRIBUTION.md) quedan en revisión. 0.2, 0.3, 9.3 y 9.4 se añadieron como pendientes. Ninguna ficha de desarrollo, firma, ensayo físico o publicación se inició. Q0 previo se conserva como evidencia histórica y no se repitió para esta intervención documental.

### Ejecución 0.2 · 2026-12-11

El propietario aceptó definitivamente 0.1 y autorizó solo 0.2. Identificó el APK objetivo en la carpeta apk y declaró que custodia una copia de la clave. Se verificó el certificado público del APK objetivo y se documentó una ruta de continuidad condicionada. Q18 fue parcial y Q22 estático. Procedencia de compilación y control de la clave pendientes. 0.2 queda en revisión. 0.3 sigue pendiente y su ejecución requiere autorización separada.

### Prioridad vigente · 2026-12-11

0.3, 9.3 y 9.4 quedan aplazadas, sin cierre ni aceptación. El workflow candidato y el firmador local se conservan como texto en archive/0.3. La modalidad activa vuelve a compilación con build-apk.yml y distribución manual autorizada, con verificación de firma, respaldo, conservación de datos y licencias. Las flechas de las tres fichas aplazadas son referencia inactiva. 10.1 depende de 9.2. En este corte 1.1 todavía esperaba autorización expresa. El estado vigente figura en el libro de tareas y en la entrada de cierre.

### Inicio 1.1 · 2026-12-11

El propietario autorizó la primera etapa de propuestas y comprobación documental. Se prepararon cuatro propuestas SVG y galería fuera de producción. Selección de marca, licencias y distribución pendientes. Nunito y Lucide mantienen las versiones candidatas documentadas; Anime.js 3.2.2 sigue sujeto a tamaño y hash del artefacto y prueba real de compatibilidad. Sin instalación ni integración. Q0 y Q1 completos pendientes; no se generó APK. La vista automatizada de la galería fue bloqueada por la política del navegador para archivos locales; revisión visual pendiente. 0.3, 9.3 y 9.4 continúan aplazadas.

### Continuación 1.1 · 2026-12-12

El propietario seleccionó A · Compás abierto. En esa intervención quedaban pendientes los recursos definitivos, capturas, Q1 y la autorización de distribución otorgada en la entrada posterior. Q0 parcial: 29 pruebas unitarias correctas; suites de navegador pendientes. No se modificaron activos de producción en esta continuación.


### Recursos 1.1 · 2026-12-12

El propietario autorizó distribución de Nunito 5.2.5, Lucide Static 0.468.0 y Anime.js 3.2.2 condicionada a verificación. Preparados SVG, PNG de lanzador y XML API 33; inventario provisional en 13-INVENTARIO-1-1.md. Pendientes revisión visual, consistencia de geometría entre SVG y PNG, splash nativo, hashes y compatibilidad de dependencias y validación física. Q0 parcial: 29 unitarios correctos; Chromium no inició por Playwright ausente en ruta disponible. Q1 pendiente. Sin instalación ni APK.


### Continuación 1.1 · 2026-12-13

Obtenidos paquetes exactos con npm pack --ignore-scripts. Incorporados tres WOFF2 Nunito 5.2.5 y ocho SVG Lucide 0.468.0 con licencias; inventario SHA-256 actualizado. Anime.js 3.2.2 obtenido, no integrado: pendiente prueba de script clásico, degradación y WebView real. Playwright recuperado desde caché real; Chromium arranca pero la suite falla con ERR_NETWORK_ACCESS_DENIED en loopback bajo sandbox. Pendientes capturas, geometría, splash nativo, Q1 y pruebas físicas. Sin APK ni aceptación.

### Cierre técnico de 1.1 · 2026-12-13

A · Compás abierto aplicada a SVG, logotipos trazados a partir de Nunito 800, lanzadores Android y splash de ventana. Se verificaron los archivos originales de Nunito y Lucide, incluidos siete iconos de personalización de playlists, y se conservaron sus licencias. Anime.js 3.2.2 pasó el sondeo de escritorio como script clásico offline y la comprobación de cancelación. Permanece fuera de la aplicación hasta verificar WebView mínimo, Android reciente y Safari objetivo. El [inventario definitivo](13-INVENTARIO-1-1.md) registra los hashes, las diferencias del artefacto oficial y la matriz de verificación.

Q0 · 33 unitarios, 25 de navegador Chromium con MP3 sintético y 23 de WebKit Windows con dos omisiones, cero fallos en esas corridas. Q1 · verificación de recursos, pruebas offline, capturas simuladas y compilación aislada de recursos Android completadas. Pendientes físicos · lanzador y splash en dispositivos Android, transición al WebView y compatibilidad del candidato Anime.js en los motores objetivo. Revisión independiente y aceptación del propietario pendientes. 0.3, 9.3 y 9.4 siguen aplazadas. 1.2 permanece pendiente.

### Ejecución 1.2 · 2026-12-13

El propietario autorizó integrar técnicamente 1.1 y ejecutar exclusivamente 1.2. Se agregaron tres capas Black & Mint, base Nunito local y el helper clásico de trece iconos Lucide locales permitidos. `style.css` solo recibió alias; HTML enlaza recursos locales y conserva handlers y estructura. Anime.js no se integró.

Q0 · `node --test --test-reporter=spec "tests/*.test.js"`: 37/37; `node --test tests/studio.browser.cjs`: 9/9 con Playwright y Chrome 159.0.8154.58 (canal `chrome`). Playwright necesitó autorización limitada a loopback; el arnés bloqueó destinos externos. `git diff --check` y `git diff --cached --check`: código 0; Git mostró avisos de conversión LF/CRLF en copias de trabajo. Sin instalación.

Q1 · SHA-256 de 3 fuentes y 13 SVG coincide con el inventario 1.1; Nunito suma 49.304 B y los SVG 6.372 B. El navegador verificó los tres pesos, recarga local, cero solicitudes externas, fallback del sistema al bloquear WOFF2 y continuidad de la app al bloquear icons.js. La geometría de los paths de los trece iconos coincide con los archivos fuente. Capturas antes/después en `evidence/1.2/`.

Contraste sRGB sobre `--raised`: texto 15,52:1; texto secundario/borde funcional 7,09:1; acción 10,34:1; peligro 5,87:1; negro sobre acción 12,53:1; foco sobre `--canvas` 15,51:1. El divisor decorativo es 1,28:1 y se usa solo en separaciones no funcionales. Foco de teclado medido en 3 px, con `:focus` de respaldo fuera de `@supports`.

Q15 · 11 viewports de 320×568 a 1440×900, orientación 568×320, título de 80 caracteres y raíz tipográfica simulada al 200%; sin scroll horizontal y sin diferencias de posición/tamaño en los controles comparados. El alto intrínseco de `.view.active` disminuye 20 px en 320×568 por métricas de Nunito. Todos los objetivos medidos superan 24×24 CSS px, pero pasos (56×42), iconos heredados (34–44 px de alto) y botones pequeños de Biblioteca quedan bajo la propuesta de 48 px; se preservaron sus cajas. No hay campo de notas de 500 caracteres en estas pantallas.

La prueba física de WebView antiguo, zoom real del navegador, áreas seguras, TalkBack, VoiceOver y revisión en Android/Safari siguen pendientes. 1.2 queda **En revisión**, pendiente de dictamen independiente y aprobación del propietario; sin APK, staging, commit, push ni avance a 1.3/1.4.

### Revisión independiente de 1.2 · 2026-12-13

Base `ff29fb9` y entrega de Luna en [diff completo](evidence/1.2/full-diff.patch). El [diff incremental](evidence/1.2/review-delta.patch) reúne las correcciones de producto, los cambios de ambos arneses y la referencia añadida de WebKit. El conjunto de producción revisado cubre los enlaces locales, la cascada de las tres capas, los alias y el helper clásico. Q1 cotejó los hashes de tres WOFF2 y trece SVG, geometría de los iconos, nombre accesible contextual, recarga y continuidad sin el helper. Para los pesos 500, 700 y 800 se verificaron la respuesta del recurso, `FontFace.status` y las métricas de glifos. Con WOFF2 bloqueados cada cara entró en error y la métrica coincidió con la pila del sistema.

- **Serio, corregido · WCAG 1.4.3.** El alias de borde gris también pintaba el fondo de los pasos pulsados. El contraste de texto del paso normal pasó de **2,19:1 a 8,59:1**. El paso de edición también quedó en **8,59:1**. Ambos conservan la caja heredada.
- **Moderado, corregido · Q15.** La simulación anterior del 200 % dejaba los controles en sus tamaños CSS de origen. Con tamaños efectivos duplicados, la opción de sonido llegó a **323,19 px** en un área de 320 px. Ahora la fila se ajusta por líneas si el ancho resulta insuficiente. La comparación de geometría se hace contra referencias del mismo motor. Los **8 px** de diferencia vertical de WebKit respecto a Chromium ya estaban presentes en el transporte heredado. [Referencia WebKit](evidence/1.2/before-q15-layouts-webkit-win.json).
- **Moderado, deuda heredada.** Un ensayo que duplicó tamaños CSS en Metro a 320 px reprodujo recorte del botón Playlists en las dos variantes. La navegación activa tiene `aria-current` al activarse y el estilo visual heredado usa color. El título de 80 caracteres conserva el texto en el DOM y el recorte visual por elipsis. Los pasos de 56×42 px, otros iconos de 34–44 px de alto y botones pequeños conservan su geometría. Las mediciones de objetivos muestrean botones de Metro y Biblioteca y no evalúan toda la separación, excepciones, gestos o controles del producto.

Contraste verificado en los dos motores con estilos computados y estados visuales preparados para desacoplar la medición del audio. Inicio y pulso TAP **12,53:1**, Parar **7,12:1**, rellenos de primer pulso y resto **10,34:1** y **12,80:1** contra el reposo. Navegación activa **11,46:1** e inactiva **7,86:1** contra la barra. Bordes de paso y selector **8,59:1**, anillo de foco de 3 px **15,51:1** sobre el fondo. La prueba de teclado comprobó el primer paso y la suite heredada comprobó foco y retorno en flujos de Biblioteca y Playlists. El alcance es la evidencia de la muestra de 1.2. No se ejecutó un escaneo AccessLint porque la herramienta no estaba disponible.

Q15 usa once viewports y compara la estructura, el ancho de desplazamiento de `#main` y el recorte horizontal de controles. La prueba CSS al doble cubre el desborde reproducido de las opciones de Metro. Siguen pendientes zoom real, texto ampliado del sistema, insets, orientación física, revisión visual en WebView antiguo y Android reciente, Safari real, TalkBack, VoiceOver y comprobación perceptiva de pulsos y foco. La muestra no acredita conformidad WCAG completa. El escenario de notas de 500 caracteres queda fuera de las pantallas intervenidas.

|Q0 de cierre|Aprobadas|Fallos|Omisiones|
|---|---:|---:|---|
|`node --test --test-reporter=spec "tests/*.test.js"`|37/37|0|0|
|`node --test tests/playlists.browser.cjs tests/studio.browser.cjs` · Chromium 156.0.8078.4, Playwright 1.64.0|25 + 12 de 37|0|0, incluido MP3 sintético de 120 BPM|
|Mismo comando · WebKit Windows rev. 2368, `browser.version()` 26.6, Playwright 1.64.0-alpha|23 + 12 de 37|0|Arrastre táctil dependiente de CDP y MP3, omitido según la limitación de Web Audio registrada para ese banco|

Q0 se ejecutó con acceso autorizado a loopback. Ambos contextos bloquean Service Workers y solicitudes externas. La ruta de catálogo de YouTube se sirve mediante la respuesta sintética de la suite heredada. El runner directo cubrió todos los unitarios de la app. La suite separada del backend carecía de Vitest instalado y quedó sin ejecutar. `git diff --check`, `git diff --cached --check` y la comprobación inversa del parche incremental finalizaron sin errores.

**Dictamen técnico favorable para 1.2**, limitado al corte de escritorio verificado. Validaciones físicas y aceptación del propietario pendientes. Sin instalaciones, APK, staging, commit, push ni avance de subfase.

### Ejecución 1.3 · 2026-12-13

0.2 ya estaba aceptada. El propietario autorizó integrar técnicamente 1.2 con sus validaciones físicas pendientes, ejecutar solo 1.3, usar el formato hexadecimal de D1 sin alias históricos y alinear los casos de respaldo de la suite heredada con la confirmación de conflictos y descartes.

JavaScript clásico carga el repositorio D1 y las preferencias D2. Las acciones sobre biblioteca y playlists guardan una copia antes de publicar el resultado. El repositorio protege el original inválido o futuro, permite copiar el texto original desde Respaldo, informa el fallo de almacenamiento y coteja el valor de partida antes de escribir. La aplicación combina guardado diferido e inmediato, conserva el BPM musical persistente frente al BPM de catálogo y reintenta al ocultar o salir si hay un guardado pendiente. D2 conserva la pestaña inicial, cuatro perfiles, once categorías, patrones por compás y el resto de campos en su propia clave.

Q0 · 46 unitarios por descubrimiento, 29 por el script fijo de npm, 42 pruebas Chromium y 40 aprobadas en WebKit Windows con dos omisiones. Q2 y Q3 se verificaron en el alcance de 1.3 con datos sintéticos, fallos inyectados y recargas. La caracterización histórica y el rojo reproducido por cuota precedieron a los cambios de producto. Los comandos, límites de concurrencia, validaciones pendientes y comparaciones de JSON están en [la evidencia de 1.3](evidence/1.3/README.md).

1.3 queda **En revisión independiente**. La aceptación corresponde al propietario. Las validaciones físicas de 1.2 siguen pendientes. Actualizador aplazado, Anime.js sin integrar y 1.4 pendiente. Sin staging, commit ni push.

### Revisión independiente de 1.3 · 2026-12-14

Dictamen técnico favorable en escritorio. Se reprodujeron y corrigieron la confirmación falsa de volumen, el bloqueo posterior a una lectura fallida, la aceptación accidental de contenedores de preferencias y la divergencia del DOM al rechazar un arrastre. Con cuota inyectada, retirada, Deshacer, duplicación, eliminación e importación conservaron los datos originales, el estado visible y el borrador o historial aplicable. Se comprobó el reintento y la composición con el tempo diferido. [Informe, reproducciones y límites](evidence/1.3/review.md).

Q0, Q2 y Q3 del corte web · 51 unitarios aprobados. Chromium aprobó 46 casos entre ambas suites. WebKit aprobó 44, con dos omisiones heredadas para arrastre CDP y MP3. Cero fallos finales. El [parche incremental de revisión](evidence/1.3/review-delta.patch) se verificó en reversa. Aceptación del propietario, dispositivos Android y Safari físico pendientes. El almacenamiento web conserva la ventana de concurrencia entre lectura y escritura y las limitaciones de vaciado al terminar el proceso. 1.4 sigue pendiente.

### Ejecución 1.4 · 2026-12-14

El propietario autorizó integrar técnicamente 1.3 y ejecutar solo 1.4. También autorizó `www/vendor/anime/` y `www/licenses/` para el candidato local y su licencia. Se centralizaron perfiles/duraciones, cancelación de movimiento y FLIP propio; se conectó el feedback del TAP y, con permiso expreso posterior, el dial al cambiar el BPM entero. No se conectó el reordenamiento animado de Playlists.

Q0 · `node --test --test-reporter=spec "tests/*.test.js"`: **63/63**. `node --test --test-reporter=spec tests/playlists.browser.cjs tests/studio.browser.cjs`: **48/48** en Chromium 159.0.8154.58 con Playwright 1.64.0-alpha-1790635538000, 0 omitidas. Incluye fixture MP3 sintético temporal de 24 s a 120 BPM. Tras instalar el paquete y sincronizar Android, `npm ls @capacitor/haptics @capacitor/core --depth=0` confirmó Haptics 6.0.2 y Core 6.2.4; `cap sync android` incluyó el plugin y copió los recursos actuales. El [registro rojo/verde](evidence/1.4/red-green.md) identifica las aserciones fallidas previstas y un primer MP3 de tono continuo que se sustituyó por impulsos válidos. Loopback necesitó permiso limitado a `127.0.0.1`; destinos externos bloqueados.

Q1 web · inicio limpio y reload, fonts 500/700/800 locales, bloqueo de `/vendor/anime/**` y cero solicitudes externas. DevTools observó 18 solicitudes, todas localhost. El candidato npm `animejs@3.2.2` declara 3.2.2, pero su bundle coincide con `gitHead` y declara 3.2.1; se conserva el bundle oficial del tag 3.2.2. El smoke aislado de escritorio pasó; la app no lo carga. [Hashes, licencia, diferencia y límites](evidence/1.4/anime-provenance.md).

Q3 · los cuatro perfiles y once categorías aplican los tiempos de [04](04-MOTION-SYSTEM.md), conservan toggles Personalizado, reaccionan a cambios de preferencias y `prefers-reduced-motion`; se probaron `addListener` legado y ausencia de `matchMedia`.

Q4 · 50 ciclos cancelables, interrupciones, reemplazo, orientación, ocultación y nodos retirados sin settle doble/callback obsoleto. FLIP se prueba con IDs efímeros por aparición. Hápticos con adaptadores simulados: TAP, arrastre y rueda, preferencia/visibilidad, enteros, separación mínima de 80 ms, errores y ausencia total de `beat`. El Capacitor 6 de prueba registra `Haptics` solo cuando el bridge lo declara disponible y nunca duplica con vibración web.

Chrome DevTools trace final: LCP 105 ms (TTFB 3 ms), CLS 0 y sin Forced Reflow; el conector no permitió guardar el trace bruto en la raíz del workspace y queda el resumen medido. Capturas comparativas a 390×844, módulos 1.4 bloqueados/activos, pixel y geometría idénticos: [antes/después](evidence/1.4/captures/README.md).

`@capacitor/haptics@6.0.2` quedó instalado con versión exacta; `package.json`, `package-lock.json`, `android/capacitor.settings.gradle` y `android/app/capacitor.build.gradle` reflejan la dependencia. `cap sync android` registró el plugin, agregó `VIBRATE` desde el manifiesto del plugin y regeneró el registro/assets ignorados. No se generó APK. npm informó cinco avisos de auditoría en el árbol instalado (3 moderate, 1 high, 1 critical); no se ejecutó `npm audit fix`. Faltan pruebas físicas de Android 7/WebView mínimo y actual, Android reciente, Safari, hápticos nativos, TalkBack y VoiceOver. **1.4 queda En revisión**, pendiente de dictamen independiente y aprobación del propietario; no hay staging, commit, push ni avance a 2.1.

### Revisión independiente de 1.4 · 2026-12-14

Dictamen técnico favorable en escritorio. La cancelación se vincula al trabajo y FLIP cancela al reemplazado antes de medir. La prueba con dos filas verificó dos lotes de geometría, una sincronización explícita y restauración CSSOM de transformaciones, transiciones y prioridades antes y después de rAF. La rueda no emite impactos al insistir en los límites. La reducción del sistema registra una sola API y conserva la consulta fresca que requiere WebKit para resolver cambios inmediatos. [Rojo, verde y diff](evidence/1.4/review.md).

Q0, Q1, Q3 y Q4 aplicables · 65 unitarios, 50 casos Chromium y 48 aprobados en WebKit con dos omisiones heredadas (arrastre táctil CDP y MP3). Cero fallos finales. Verificadas las once categorías y los cuatro perfiles, los hashes de Anime.js y licencia y la integridad SHA-512 del tarball local de Haptics. Anime.js permanece fuera del arranque.

La [auditoría npm](evidence/1.4/security-review.md) confirma cinco entradas de paquete del árbol de desarrollo del CLI. La remediación continúa pendiente. Siguen pendientes Android/WebView mínimo y actual, Safari físico, hápticos nativos, TalkBack, VoiceOver y la aceptación del propietario. Sin instalaciones, APK, staging, commit, push ni avance a 2.1.

### Ejecución 2.1 · 2026-12-14

Base a4db3d2, con 1.3 y 1.4 integradas. La sesión musical, fachada A1 y salida Web Audio se separaron en tres módulos clásicos. Se mantuvieron los controles, el respaldo v1, el timbre clásico y la gestión de pantalla despierta. Stop invalida la generación y libera salida y callbacks; los retrasos avanzan fase sin ráfagas.

Q0/Q2/Q8 · 72 unitarios descubiertos, 29 por npm en copia aislada, 53 pruebas Chromium y 51 WebKit Windows con dos omisiones del banco. WebKit comprobó degradación y cancelación simulada; el corte local carece de AudioContext. La escucha, latencia física, Android 7 y Safari físico siguen pendientes. [Resultados, rojo y verde, y límites](evidence/2.1/README.md).

**2.1 En revisión independiente.** Sin aceptación definitiva, avance a 2.2, staging, commit ni push.

### Revisión independiente de 2.1 · 2026-12-14

Dictamen favorable para el corte web de escritorio verificado. Start redundante conserva revisión y appliedSeq durante resume y reproducción, y mantiene el primer Beat. El avance por pulsos vencidos normaliza el índice con el compás anterior antes de aplicar el nuevo. Las tres regresiones dieron rojo sobre la entrega y verde tras las correcciones acotadas.

Q0/Q2/Q8 · 78 unitarios, 54 casos Chromium y 52 aprobados en WebKit Windows, cero fallos y dos omisiones en WebKit (arrastre CDP y MP3 sintético). Chromium ejercitó Web Audio real. En WebKit se verificaron la degradación explícita y los casos de ciclo de vida con adaptadores. La matriz, los resultados rojo/verde y el [diff de revisión](evidence/2.1/review-delta.patch) se detallan en el [dictamen](evidence/2.1/review.md).

2.1 queda con revisión técnica de escritorio completada. Quedan pendientes la escucha, latencia y recuperación físicas en Android/WebView y Safari, y la aceptación del propietario. Sin avance a 2.2.


### Integración técnica de 2.1 y ejecución de 2.2 · 2026-12-14

El propietario autorizó la integración técnica de 2.1 tras el dictamen favorable de escritorio. Permanecen pendientes la escucha, latencia y recuperación físicas en Android/WebView y Safari, y la aceptación.

2.2 centraliza navegación, Atrás, Escape, foco y scroll. La cápsula y el compacto usan el transporte de 2.1. Detener sigue disponible en los diálogos existentes y se entrega directamente al transporte. La [evidencia de 2.2](evidence/2.2/README.md) incluye resultados por motor, capturas y omisiones. **2.2 En revisión independiente.**

### Revisión independiente de 2.2 · 2026-12-14

Dictamen favorable para el corte web de escritorio verificado. La recarga conserva el detalle válido y los pasos propios de Atrás y Adelante. Se preservan la preferencia de inicio y el historial externo en los casos ejercitados. El compacto muestra título y BPM del mismo snapshot aplicado. Las dos reproducciones fallaron sobre la entrega y pasaron después de la corrección.

Q0, Q5 y Q15, con regresiones Q2 y Q8 · 81 unitarios, 62 casos Chromium y 60 aprobados en WebKit Windows, cero fallos finales. WebKit omitió arrastre por CDP y MP3 y verificó la degradación cuando falta AudioContext. El [informe](evidence/2.2/review.md) conserva las regresiones intermedias, los resultados finales, el [diff incremental](evidence/2.2/review-delta.patch) y los límites de accesibilidad.

2.2 queda con revisión técnica de escritorio completada. Pendientes aceptación del propietario, Android 7/WebView y Android actual, Safari físico, TalkBack, VoiceOver, giro, teclado, zoom y áreas seguras. Siguen pendientes las validaciones físicas de audio de 2.1. Sin avance a 2.3.

### Integración técnica de 2.2 y ejecución de 2.3 · 2026-12-14

El propietario autorizó integrar técnicamente 2.2 conservando sus validaciones físicas pendientes y ejecutar solo 2.3. `sheets.js` centraliza apertura, reemplazo, cierre, Escape/Atrás, foco, scroll, gestos y ajuste por viewport. `app.js` conserva las interfaces modales y las operaciones existentes; Detener permanece fijo dentro de la hoja. `sheets.css` mantiene cabecera y acciones accesibles, evita recortar el pie y conserva la distribución subyacente. No se instaló nada ni se modificaron Android, backend, CI o lockfiles.

TDD · los primeros cinco casos unitarios de 2.3 fallaron al faltar el gestor y pasaron después de implementarlo; al cierre la suite quedó en 8/8. La primera prueba de foco nativo también reprodujo que Shift+Tab escapaba del diálogo en Chromium y enfocaba el propio diálogo en WebKit. Con autorización expresa del propietario se añadió un manejador mínimo de los límites Tab/Shift+Tab; el resto de semántica, Escape y modal permanece nativo. En Q15 se añadió una aserción que primero reprodujo el corte del pie en 390×844: el contenedor medía 21 px y las acciones 42 px. Tras retirar el límite de altura del pie, el contenedor mide 50 px y ambos botones quedan dentro. Las capturas confirmaron el cambio de modal centrado a hoja inferior y que Cancelar/Guardar quedan completos.

Q0 · `node --test --test-reporter=spec "tests/*.test.js"`: **89/89**, sin fallos ni omisiones. `node --check` pasó para `sheets.js`, `app.js` y ambos arneses; `git diff --check` y el check del índice finalizaron sin errores. Q5/Q6/Q15 y regresiones del shell: `tests/studio.browser.cjs`, **44/44** Chromium 159.0.8154.59 y **44/44** WebKit 27.2; Playwright 1.65.0. Q2/Q13 y regresiones de playlists: `tests/playlists.browser.cjs`, Chromium **24/25** (MP3 sintético omitido) y WebKit **23/25** (omitidos arrastre CDP y MP3). Cero fallos en las ejecuciones finales. Una ejecución intermedia tuvo un timeout de estabilidad al pulsar Importar; la prueba aislada y la suite completa posterior pasaron. Las suites browser necesitaron autorización limitada para loopback local; su harness bloquea el tráfico externo.

Q15 comprobó hojas en los once viewports de la batería aplicable, incluidos 320×568, 390×844 y 568×320. En 390×844: formulario/selector 70%→94%, menú ≤60%, pie y acciones dentro de la hoja. Contraste computado en ambos motores: título 15,52:1; etiqueta y placeholder 7,09:1; texto del campo 15,52:1; botones Cancelar 15,52:1 y Guardar 12,53:1; anillo de foco de 3 px 12,80:1. El harness bloqueó peticiones fuera del origen local y no observó solicitudes externas.

El WebKit usado es el ejecutable local ya instalado, revisión 2368, expuesto como 27.2 con Playwright 1.65.0; no se descargó otro navegador. Las simulaciones de fallback, orientación, reducción del sistema y teclado no acreditan WebView antiguo, teclado IME ni dispositivo físico. Android 7+, WebView real, Safari físico, TalkBack, VoiceOver, zoom y validación táctil/IME permanecen pendientes. Las capturas comparativas y el diff incremental revisable se entregan fuera del árbol del repositorio para conservar el alcance autorizado.

**2.3 queda En revisión independiente.** Revisión independiente, validación física y aceptación del propietario pendientes. Sin APK, staging, commit, push ni avance a 3.1.

### Revisión independiente de 2.3 · 2026-12-14

Dictamen favorable para el corte web de escritorio. Las reproducciones confirmaron cuatro defectos de la entrega de Luna. Se preserva la hoja nueva ante close nativo tardío, se cancela el arrastre al reemplazar, se ancla el fallback sin inset y la expansión aplica primero la altura final y anima solo transform.

Q0, Q5, Q6 y Q13, con regresiones Q2, Q8 y Q15 · 89 unitarios, 74 aprobados en Chromium con MP3 sintético y 72 en WebKit Windows con dos omisiones (arrastre CDP y MP3). Cero fallos en las matrices finales. Las cinco pruebas focalizadas se repitieron en ambos motores tras sincronizar la aserción con el cierre nativo. [Informe, rojo/verde y resultados](evidence/2.3/review.md) · [Diff respecto a Luna](evidence/2.3/review-delta.patch).

Pendientes Android 7 y actual, WebView y Safari físicos, TalkBack, VoiceOver, IME, zoom, giro y tacto. La aceptación del propietario sigue pendiente. Sin avance a 3.1.

### Ejecución de 3.1 · 2026-12-14

El anillo Black & Mint presenta 24 marcas, testigo fijo y arco de 270° con hueco inferior. El slider expone el BPM inmediato y admite pasos de 1, saltos de 5 y extremos desde el teclado. Ratón y toque comparten el acumulador angular con zona muerta y reanclaje. La sesión de 2.1 aplica el valor y mantiene la persistencia confirmada por el propietario. El BPM ordinario se conserva al recargar y el de catálogo permanece en sesión. El gestor de 1.4 aplica la frecuencia de impactos.

TDD · las dos pruebas unitarias fallaron al faltar la lógica angular y de teclado. Chromium reprodujo la ausencia del slider. Después, ambos motores registraron `100 → 101 → 101 → 104 → 104` al cruzar ±180°, pasar por el centro y cancelar al girar. Las pruebas cubren una vuelta de 120 BPM, inversión en el tope, dos dedos, cancelación, captura perdida, fallback, teclas, TAP y persistencia. Q4 ejercitó los cuatro perfiles, la reducción del sistema, la ventana háptica de 80 ms y los 50 ciclos del gestor de movimiento.

Matriz final · 91/91 unitarios, 80/80 en Chromium 156 y 78/80 en WebKit Windows 2368, con 2 omisiones y cero fallos en esa matriz. Chromium ejecutó el MP3 sintético. WebKit omitió ese caso y el arrastre de playlists dependiente de CDP. En un sondeo separado, el resultado del MP3 siguió oculto tras 30 segundos en WebKit, cuyo entorno carecía de AudioContext. Ambos motores usaron loopback y bloquearon tráfico externo.

Pendientes Android 7 y actual con sus versiones reales de WebView, Safari físico, TalkBack, VoiceOver, tacto, giro, zoom, hápticos y validaciones físicas de las fases previas. La aceptación corresponde al propietario después de la revisión independiente.

### Integración técnica de 3.1 y ejecución de 3.2 · 2026-12-14

La vista del metrónomo separa la proyección visual de los comandos musicales. El dial sigue ligado al BPM solicitado. Durante una configuración pendiente la vista muestra el BPM y compás efectivos, y los segmentos siguen el patrón aplicado hasta la confirmación del transporte. Los pulsos se proyectan desde los eventos vigentes. La cifra del dial se escribe inmediatamente y el fundido opcional de la cifra anterior usa el gestor de movimiento. La disposición compacta mantiene visible el estado encima de la cápsula a 320×568.

En el rojo, el paso −5 medía 42 px de alto, faltaba el estado de configuración pendiente y, en la primera composición móvil, la cápsula tapaba el estado. Se añadieron pruebas de estos casos, capturas por motor y nueva geometría del metrónomo en Q15 con autorización. Las comprobaciones de cápsula, reflujo, recortes, foco y flujos se conservan. La validación física de 3.1 continúa pendiente. El acceso a Escenario se aplaza a 5.2 y los ajustes R05 permanecen en sus fichas. 3.2 queda en revisión independiente.

Q0 registró 91 unitarios aprobados. La matriz de navegador registró 87 aprobados en Chromium y 84 en WebKit Windows 2368 con tres omisiones, sin fallos. Después del ajuste de altura compacta, la pasada focalizada de 3.2, Q8 y Q15 registró 12 aprobados en cada motor. WebKit mantiene las omisiones de los dos gestos dependientes de CDP y el MP3 por su entorno sin AudioContext. El escaneo axe de Metrónomo registró cero infracciones automáticas y un contraste por revisar. Siguen pendientes WebView y Safari físicos, lectores de pantalla y pruebas físicas de la fase 3.

### Revisión independiente de 3.1 · 2026-12-14

Dictamen favorable para la cobertura web ejecutada, con validación física y aceptación del propietario pendientes. Se corrigió un hallazgo de gravedad media. Dos cambios externos sucesivos podían devolver el mismo BPM al gesto y dejar activa una fracción angular obsoleta. Se conserva el reanclaje en la primera muestra siguiente. La reproducción pasó de `100 → 140 → 101 → 101 → 102` en rojo a `100 → 140 → 100 → 100 → 101` en verde.

Q0 registró 91 unitarios aprobados. La matriz de navegador registró 82 aprobados en Chromium y 79 aprobados con 3 omisiones en WebKit Windows, con cero fallos. La pasada focalizada final de Q7, Q4 y Q8 registró 17 aprobados en Chromium y 16 aprobados con 1 omisión en WebKit. Chromium recibió un arrastre táctil del navegador con captura y desplazamiento desde el centro. Ambos motores recibieron pulsaciones táctiles en TAP sin la duplicación por ratón. WebKit Windows verificó la degradación sin AudioContext. [Dictamen, evidencias y diff incremental](evidence/3.1/review.md).

3.1 sigue en revisión independiente para el cierre del propietario. Permanecen pendientes el arrastre en Safari físico y Android, WebView real, giro, zoom, TalkBack, VoiceOver y hápticos de hardware.

### Revisión independiente de 3.2 · 2026-12-14

Se reprodujeron y corrigieron tres hallazgos. El compás de un tiempo vuelve a marcar cada pulso sin depender de un tween. TAP y Parar admiten texto al 200 % y mantienen un objetivo individual alcanzable. Salir del metrónomo cancela el fundido pendiente y retira su callback. Se reforzó Q15 con mediciones por control en los tamaños de entrega y un sondeo de reproducción con canción intermedia.

Q0 registró 91 unitarios aprobados. Chromium aprobó 92 pruebas con el MP3 sintético. WebKit Windows registró 88 aprobadas, dos omisiones CDP y dos fallos en la pasada con MP3: agotamiento del plazo del detector y un timeout de navegación. La repetición aislada de WebKit registró 89 aprobadas, cero fallos y tres omisiones, incluido el MP3. El caso de navegación pasó en esa repetición.

El dictamen, las ejecuciones de Q0/Q7/Q8/Q15, las capturas y el diff incremental sin Markdown están en la [evidencia de revisión](evidence/3.2/review.md). 3.2 queda revisada en escritorio con dictamen favorable del 2026-12-14. Permanecen pendientes Safari y WebView físicos, giro e insets, zoom, teclado IME, TalkBack, VoiceOver, salida acústica y aceptación expresa del propietario.

## Cierre F3 propuesto: C1 / C2

Propuesta de revisión de alcance, no ejecutada. C1 y C2 son conjuntos de revisión; al cierre se integrarían en un solo acto autorizado de commit y push conforme a A19, solo después del dictamen independiente favorable y la aceptación expresa del propietario. Sin staging, commit ni push en R1.

### C1 · Producto 3.1 + 3.2 revisado

- www/app.js
- www/index.html
- www/css/metro.css
- www/ui/dial.js
- www/views/metro.js
- tests/3-1.test.js
- tests/studio.browser.cjs

### C2 · Documental y evidencia

- .gitignore
- docs/studio-edition/06-MASTER-EXECUTION-PLAN.md
- docs/studio-edition/08-AGENT-PROMPTS.md
- docs/studio-edition/09-DECISIONS-AND-RISKS.md
- docs/studio-edition/10-PROGRESS.md
- docs/studio-edition/evidence/3.1/README.md
- docs/studio-edition/evidence/3.1/custody-manifest.csv
- docs/studio-edition/evidence/3.2/README.md
- docs/studio-edition/evidence/3.2/custody-manifest.csv

Archivos locales de evidencia de 3.1 enumerados por el manifiesto:
- docs/studio-edition/evidence/3.1/agent-browser-a11y.txt
- docs/studio-edition/evidence/3.1/agent-browser-ax.txt
- docs/studio-edition/evidence/3.1/chromium-focused.txt
- docs/studio-edition/evidence/3.1/chromium.txt
- docs/studio-edition/evidence/3.1/review-delta.patch
- docs/studio-edition/evidence/3.1/review-red.txt
- docs/studio-edition/evidence/3.1/review.md
- docs/studio-edition/evidence/3.1/touch-initial.txt
- docs/studio-edition/evidence/3.1/unitarios.txt
- docs/studio-edition/evidence/3.1/webkit-focused.txt
- docs/studio-edition/evidence/3.1/webkit.txt

Archivos locales de evidencia de 3.2 enumerados por el manifiesto:
- docs/studio-edition/evidence/3.2/active-geometry-final.txt
- docs/studio-edition/evidence/3.2/active-geometry.cjs
- docs/studio-edition/evidence/3.2/ax.txt
- docs/studio-edition/evidence/3.2/axe.txt
- docs/studio-edition/evidence/3.2/chromium-final.txt
- docs/studio-edition/evidence/3.2/chromium-final/chromium-320x568-30.png
- docs/studio-edition/evidence/3.2/chromium-final/chromium-390x844-120.png
- docs/studio-edition/evidence/3.2/chromium-final/chromium-390x844-reproduciendo.png
- docs/studio-edition/evidence/3.2/chromium-final/chromium-768x1024-300.png
- docs/studio-edition/evidence/3.2/chromium-final/chromium-844x390-100.png
- docs/studio-edition/evidence/3.2/chromium.txt
- docs/studio-edition/evidence/3.2/chromium/chromium-320x568-30.png
- docs/studio-edition/evidence/3.2/chromium/chromium-390x844-120.png
- docs/studio-edition/evidence/3.2/chromium/chromium-390x844-reproduciendo.png
- docs/studio-edition/evidence/3.2/chromium/chromium-768x1024-300.png
- docs/studio-edition/evidence/3.2/chromium/chromium-844x390-100.png
- docs/studio-edition/evidence/3.2/colors.txt
- docs/studio-edition/evidence/3.2/playwright-cli-initial.yml
- docs/studio-edition/evidence/3.2/playwright-cli.txt
- docs/studio-edition/evidence/3.2/review-delta.patch
- docs/studio-edition/evidence/3.2/review-red.txt
- docs/studio-edition/evidence/3.2/review.md
- docs/studio-edition/evidence/3.2/screenshot-comparison.txt
- docs/studio-edition/evidence/3.2/unitarios.txt
- docs/studio-edition/evidence/3.2/vitals.txt
- docs/studio-edition/evidence/3.2/webkit-compatible.txt
- docs/studio-edition/evidence/3.2/webkit-final.txt
- docs/studio-edition/evidence/3.2/webkit-final/webkit-320x568-30.png
- docs/studio-edition/evidence/3.2/webkit-final/webkit-390x844-120.png
- docs/studio-edition/evidence/3.2/webkit-final/webkit-768x1024-300.png
- docs/studio-edition/evidence/3.2/webkit-final/webkit-844x390-100.png
- docs/studio-edition/evidence/3.2/webkit-local.cjs
- docs/studio-edition/evidence/3.2/webkit-reflow-red.txt
- docs/studio-edition/evidence/3.2/webkit.txt
- docs/studio-edition/evidence/3.2/webkit/webkit-320x568-30.png
- docs/studio-edition/evidence/3.2/webkit/webkit-390x844-120.png
- docs/studio-edition/evidence/3.2/webkit/webkit-768x1024-300.png
- docs/studio-edition/evidence/3.2/webkit/webkit-844x390-100.png

Los elementos con external_link=true permanecen en su ruta externa y se referencian por hash en los manifiestos; esta propuesta no los copia al repositorio. Las copias externas de patches/logs 1.2 y 2.x no se localizaron en las ubicaciones revisadas, aunque las copias locales sí están inventariadas. Los logs sueltos externos de F3 quedan con fase exacta sin confirmar. La aceptación física queda aparte y puede reabrir F3.
