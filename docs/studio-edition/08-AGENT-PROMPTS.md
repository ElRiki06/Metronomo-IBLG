# Prompts operativos por fase y subfase

La ficha de entrada canónica es [0.1](#t0-1). Cualquier referencia externa a 0.1.2 para esta revisión debe apuntar a 0.1. Localizar el código por símbolo, comportamiento o nombre de prueba y usar el diff de la base como contexto.

Cada bloque de cita es copiable en una sesión nueva con el repositorio. No necesita el chat. Para ejecutar una fase completa usar su instrucción de fase y las fichas de esa sección en orden, con una sola ficha activa a la vez. Para una subfase aislada basta su cita. Las llaves en rutas enumeran opciones de archivos, no comandos de shell. La lista de escritura es límite superior, no obligación de tocar todos los archivos. Los documentos se consultan por sección. Ejecutar las skills en persona, sin delegación automática. Si una skill no está instalada, informar y usar el control manual equivalente sin descargar herramientas.

Toda ficha registra su mapa de harness, rol y modelo concreto cuando se pueda confirmar. Conservar los alias Sol/Terra/Luna y las referencias DeepSeek 1017/1214; Qwen sigue sin confirmar hasta comprobarlo. Incluir una cláusula anti-detención prematura: ante un bloqueo local, documentar y preguntar si falta evidencia o una decisión, y continuar lo independiente que ya esté autorizado. Respetar la cadena estricta de dependencias técnicas; la aceptación física se registra por separado y puede quedar pendiente.

Al cierre de fase, exigir revisión independiente favorable y aceptación expresa del propietario antes del único acto autorizado de commit y push. El push activa build-apk.yml para el mismo SHA y se documentan run y artefacto. No hay commits automáticos ni push sin aceptación. Esta regla A19 prevalece sobre redacciones heredadas que enumeren commit y push como permisos separados: después de la aceptación, ambos se autorizan y ejecutan juntos. La aceptación física es separada y puede reabrir la fase.

## F0 · Definición del producto

> F0 activo comprende 0.1 y 0.2, aceptadas. 0.3 está aplazada por decisión del propietario. La siguiente ficha habilitable es 1.1, con autorización separada.

<a id="t0-1"></a>
### 0.1 · Fijar paridad y permisos

> Trabaja solo en 0.1 de Setlist Tempo, R00. Codex · GPT-6.2 Sol, esfuerzo alto si existe, alternativa Codex · GPT-6.1 Terra. Comprueba la base ff29fb9. No avances de fase.
>
> Invoca Superpowers, code-review, security-best-practices y verification-before-completion. Usa systematic-debugging únicamente ante una discrepancia concreta. Desde docs/studio-edition/ lee solo las secciones aplicables de 00-PRODUCT-SPEC.md, 01-CURRENT-STATE-AUDIT.md, 09-DECISIONS-AND-RISKS.md y 07-QA-AND-COMPATIBILITY.md para Q0. Desde la raíz consulta README.md, .github/workflows/build-apk.yml, package.json, tests/main-page.test.js, tests/playlists.browser.cjs. Respeta esas interfaces. Comprueba git status y diff inicial, conserva trabajo ajeno. Pregunta al propietario ante ambigüedad material.
>
> **Escritura permitida** · documentación de Studio Edition para registrar evidencia y reconciliar las fichas, el plan y sus contratos. Protege todo lo demás. Instala solo con aprobación documentada. No cambies SDK, Capacitor, CI ni HTTPS Huawei. Sin datos reales de usuarios, llamadas a Sonovault, APK local ni secretos en salidas. Auditoría sin cambios de producto. Reproduce cualquier fallo antes de proponer correcciones.
>
> 1. Contrastar HEAD e inventario con 01.
> 2. Verificar restricciones, alcance, titulares de aprobación y banco físico.
> 3. Registrar desviaciones y ventanas de autorización.
>
> Ejecuta Q0. **Criterio de aceptación** · Base identificada y propietario conoce las puertas. Entrega estado Git y matriz de permisos, comandos con resultados y omisiones, lista de archivos y diff revisable sin datos sensibles. Si se presenta este riesgo — cambio de alcance o estado no atribuible — detén esa parte y escala a Sol o al propietario. Si te supera, escala con reproducción. **Reversión con autorización** · preservar base y registrar discrepancia.
>
> Actualiza 10-PROGRESS.md como En revisión y documenta decisiones justificadas en 09-DECISIONS-AND-RISKS.md. Entrega diff sobre el corte de Astra aunque sus documentos aún no estén rastreados. Deja la revisión a otra sesión y la aceptación al propietario. Sin staging, commit ni push hasta aprobación expresa separada.

<a id="t0-2"></a>
### 0.2 · Continuidad de firma y estrategia de distribución

> Trabaja solo en 0.2, R16. Codex · GPT-6.2 Sol, razonamiento alto, suplente Terra y revisión Terra. Confirma en 10 el cierre requerido de 0.1 y el permiso explícito de esta ficha.
>
> Invoca code-review, security-best-practices y verification-before-completion. Lee solo contrato 12, su fila de 06, baterías Q18 Q22 de 07, 09 y 10. Comprueba HEAD y cambios previos, conserva archivos y pregunta ante ambigüedad material.
>
> **Escritura permitida** · solo registros documentales 09, 10 y 12. Cotejo público en APK anteriores autorizados con herramientas existentes. Sin recuperar, generar, copiar ni provisionar claves, generar APK, crear repositorios o cambiar CI.
>
> 1. Conservar evidencia de 0.1. Cotejar packageId, versionCode, procedencia, hash y huellas públicas de copias verificables.
> 2. Decidir recuperación segura o firma nueva. Definir ruta de migración si procede y plan de recuperación externa.
> 3. Precisar repositorios, identidad de publicación, origen/CDN, versionado y plan de ensayos. Solicitar permisos individuales para 0.3.
>
> Ejecuta las partes aplicables de Q18 Q22; añade Q0 si cambias producto. Registra comandos, omisiones, archivos y diff sanitizado. **Criterio de aceptación** · Inventario verificable, decisión de continuidad o migración, modelo de confianza y permisos revisados. Si falla una puerta, conserva último estado válido, bloquea la parte dependiente y escala al propietario. Reversión únicamente con autorización mediante parche propio o suspensión de oferta según contrato 12.
>
> Actualiza 09 y 10 con evidencia. Revisión separada, aceptación del propietario y permisos de commit, push o publicación por separado. No avances de ficha.

<a id="t0-3"></a>
### 0.3 · Firma permanente e infraestructura de GitHub Actions

> **Aplazada por decisión del propietario.** Ficha de referencia para una futura reactivación explícita. No ejecutar ni usar como prerrequisito activo.

> Trabaja solo en 0.3, R16. Codex · GPT-6.2 Sol, razonamiento alto, suplente Terra y revisión Sol independiente más Terra. Confirma en 10 el cierre requerido de 0.2 y el permiso explícito de esta ficha.
>
> Invoca code-review, security-best-practices y verification-before-completion. Lee solo contrato 12, su fila de 06, baterías Q18 Q22 de 07, 09 y 10. Comprueba HEAD y cambios previos, conserva archivos y pregunta ante ambigüedad material.
>
> **Escritura permitida** · docs/studio-edition, workflow local .github/workflows/private-unsigned-apk.yml y scripts/Sign-ActionsCandidate.ps1. Conservar build-apk.yml hasta verificar la alternativa. La copia portátil adicional conserva la clave e identidad existentes. Cualquier activación remota, cambio posterior del workflow, provisión de secretos o publicación exige autorización separada.
>
> 1. Preparar copia portátil bajo control del propietario. Verificar huella y firma desde otro equipo cuando esté disponible. Sin VM.
> 2. Preparar workflow solo manual para repositorio privado y rama predeterminada, con APK release sin firma, manifiesto y digest en el resumen. Compilar exclusivamente en Actions y firmar localmente con apksigner después de aprobar run, intento, SHA y digest. El almacén y sus contraseñas no se transfieren a GitHub.
> 3. Cuando se autorice por separado, obtener candidato privado de Actions y verificar firma local, rechazos y recuperación. La publicación estable requiere autorización propia.
>
> Ejecuta las partes aplicables de Q18/Q22. **Criterio de aceptación** · candidato privado de Actions firmado y cotejado localmente con identidad esperada, recuperación externa probada y publicación separada. Registrar pruebas locales, omisiones y resultados por SHA en 10. Mantener 0.3 abierta hasta reunir evidencia.

## F1 · Fundamentos y marca

> Coordina F1 con las fichas 1.1, 1.2, 1.3, 1.4 incluidas a continuación. Comprueba cada dependencia antes de empezar. Aplica solo el permiso de la ficha activa, exige su evidencia y revisión antes de integrar la siguiente. Cierra la fase con registrar movimiento y hápticos y la evidencia de todas las fichas. No declares aceptación si falta validación física exigida. No publiques ni hagas commit.

<a id="t1-1"></a>
### 1.1 · Congelar recursos y marca

> Trabaja solo en 1.1 de Setlist Tempo, R01. Codex · GPT-6.1 Terra, esfuerzo medio si existe, alternativa Codex · GPT-6.2 Sol. Comprueba en 10-PROGRESS.md la aceptación de 0.2 y la autorización propia de la ficha. Si se requiere APK para una comprobación física, usar el workflow original de Actions previa autorización y aplicar la puerta manual de 12. No avances de fase.
>
> Invoca design, frontend-design, security-best-practices, verification-before-completion. Desde docs/studio-edition/ lee solo las secciones aplicables de 03-DESIGN-SYSTEM.md Marca, 07-QA-AND-COMPATIBILITY.md Dependencias y 07-QA-AND-COMPATIBILITY.md para Q0 y Q1. Desde la raíz consulta www/index.html, scripts/prepare-essentia.mjs, android/app/src/main/res, capacitor.config.json. Respeta esas interfaces. Comprueba git status y diff inicial, conserva trabajo ajeno. Pregunta al propietario ante ambigüedad material.
>
> **Escritura permitida** · www/assets/fonts/, www/assets/icons/, www/vendor/anime/, www/licenses/, android/app/src/main/res/{drawable*,mipmap*,values/styles.xml,values/ic_launcher_background.xml}, capacitor.config.json solo backgroundColor, tests/1-1.test.js para lógica y tests/studio.browser.cjs para interacción. Protege todo lo demás. Instala solo con aprobación documentada. No cambies SDK, Capacitor, CI ni HTTPS Huawei. Sin datos reales de usuarios, llamadas a Sonovault, APK local ni secretos en salidas. Conserva JS clásico, v1 y la única autoridad de audio. Reproduce fallos antes de corregir. Caracteriza lo heredado y exige rojo por la razón prevista antes de nueva lógica, luego verde y refactor acotado.
>
> 1. Presentar varias propuestas de branding y obtener selección expresa antes de integrar cualquier logotipo. Solicitar aprobación de licencias y distribución.
> 2. Evaluar Anime.js 3.2.2 con licencia, bytes, formato clásico y WebView real según la puerta temprana de 07. Solo incorporar el artefacto exacto tras autorización. Si no pasa, conservar CSS y FLIP propio.
> 3. Aplicar identidad aprobada a recursos legacy, adaptativos y launch, sin cambiar paquete.
>
> Ejecuta Q0 y Q1. **Criterio de aceptación** · Marca legible en máscaras y activos con SHA-256 y licencia. Entrega inventario SHA-256, bytes, licencias y capturas de máscaras, comandos con resultados y omisiones, lista de archivos y diff revisable sin datos sensibles. Si se presenta este riesgo — diseño sin visto bueno o términos dudosos — detén esa parte y escala a Sol o al propietario. Si te supera, escala con reproducción. **Reversión con autorización** · mantener recursos anteriores y retirar referencias nuevas en parche aislado.
>
> Actualiza 10-PROGRESS.md y solo decisiones justificadas en 09-DECISIONS-AND-RISKS.md. Deja la revisión a otra sesión y la aceptación al propietario. Sin staging, commit ni push hasta aprobación expresa separada.

<a id="t1-2"></a>
### 1.2 · Crear tokens y primitivas

> Trabaja solo en 1.2 de Setlist Tempo, R01 R14. DeepAI Code · Qwen 3.8 Flash, esfuerzo medio si existe, alternativa Codex · GPT-6.1 Terra. Comprueba en 10-PROGRESS.md la integración de 1.1. No avances de fase.
>
> Invoca design-system, ui-styling, ui-ux-pro-max, verification-before-completion. Desde docs/studio-edition/ lee solo las secciones aplicables de 03-DESIGN-SYSTEM.md Tokens y Marca y 07-QA-AND-COMPATIBILITY.md para Q0 y Q1 Q15. Desde la raíz consulta www/style.css, www/index.html, www/assets/icons/. Respeta esas interfaces. Comprueba git status y diff inicial, conserva trabajo ajeno. Pregunta al propietario ante ambigüedad material.
>
> **Escritura permitida** · www/css/{tokens,base}.css, www/ui/icons.js, www/index.html, www/style.css solo alias, tests/1-2.test.js para lógica y tests/studio.browser.cjs para interacción. Protege todo lo demás. Instala solo con aprobación documentada. No cambies SDK, Capacitor, CI ni HTTPS Huawei. Sin datos reales de usuarios, llamadas a Sonovault, APK local ni secretos en salidas. Conserva JS clásico, v1 y la única autoridad de audio. Reproduce fallos antes de corregir. Caracteriza lo heredado y exige rojo por la razón prevista antes de nueva lógica, luego verde y refactor acotado.
>
> 1. Medir contraste y herencia.
> 2. Introducir tres capas, Nunito y SVG permitidos.
> 3. Enlazar sin alterar handlers y verificar alternativas.
>
> Ejecuta Q0 y Q1 Q15. **Criterio de aceptación** · Paleta exacta, foco visible, sin dependencia remota ni regresión de layout. Entrega capturas y contraste medido, comandos con resultados y omisiones, lista de archivos y diff revisable sin datos sensibles. Si se presenta este riesgo — foco ilegible o regla global cambia geometría heredada — detén esa parte y escala a Sol o al propietario. Si te supera, escala con reproducción. **Reversión con autorización** · retirar enlaces y recuperar alias previos.
>
> Actualiza 10-PROGRESS.md y solo decisiones justificadas en 09-DECISIONS-AND-RISKS.md. Deja la revisión a otra sesión y la aceptación al propietario. Sin staging, commit ni push hasta aprobación expresa separada.

<a id="t1-3"></a>
### 1.3 · Aislar persistencia y preferencias

> Trabaja solo en 1.3 de Setlist Tempo, R10 R12. Codex · GPT-6.2 Sol, esfuerzo alto si existe, alternativa Codex · GPT-6.1 Terra. Comprueba en 10-PROGRESS.md la aceptación de 0.2 y la autorización propia de la ficha. Si se requiere APK para una comprobación física, usar el workflow original de Actions previa autorización y aplicar la puerta manual de 12. No avances de fase.
>
> Invoca security-best-practices, test-driven-development, verification-before-completion. Desde docs/studio-edition/ lee solo las secciones aplicables de 05-DATA-AND-AUDIO-CONTRACTS.md D1 y D2 y 07-QA-AND-COMPATIBILITY.md para Q0 y Q2 Q3. Desde la raíz consulta www/app.js sanitizeSong, sanitizePlaylists, normalize, load, save y los manejadores de importar/exportar respaldo, tests/playlists.browser.cjs «un respaldo v1 conserva su forma, orden y texto literal al importar y exportar». Respeta esas interfaces. Comprueba git status y diff inicial, conserva trabajo ajeno. Pregunta al propietario ante ambigüedad material.
>
> **Escritura permitida** · www/core/{data,preferences}.js, www/app.js, www/index.html, tests/1-3.test.js para lógica y tests/studio.browser.cjs para interacción. Protege todo lo demás. Instala solo con aprobación documentada. No cambies SDK, Capacitor, CI ni HTTPS Huawei. Sin datos reales de usuarios, llamadas a Sonovault, APK local ni secretos en salidas. Conserva JS clásico, v1 y la única autoridad de audio. Reproduce fallos antes de corregir. Caracteriza lo heredado y exige rojo por la razón prevista antes de nueva lógica, luego verde y refactor acotado.
>
> 1. Caracterizar backup exacto.
> 2. Extraer normalización, mezcla y commit único sobre copia, adaptar mutaciones y saveSoon.
> 3. Validar preferencias y suscripciones.
> 4. Probar cuota y conservar original.
>
> Ejecuta Q0 y Q2 Q3. **Criterio de aceptación** · Ida y vuelta v1 exacta y datos intactos al fallar, cero escrituras al leer. Entrega fixtures antes/después, diff del JSON y fallo de cuota, comandos con resultados y omisiones, lista de archivos y diff revisable sin datos sensibles. Si se presenta este riesgo — posible pérdida, conflicto de identidad o versión futura — detén esa parte y escala a Sol o al propietario. Si te supera, escala con reproducción. **Reversión con autorización** · volver a adaptador v1 con copia enriquecida preservada y bloquear escrituras incompatibles.
>
> Actualiza 10-PROGRESS.md y solo decisiones justificadas en 09-DECISIONS-AND-RISKS.md. Deja la revisión a otra sesión y la aceptación al propietario. Sin staging, commit ni push hasta aprobación expresa separada.

<a id="t1-4"></a>
### 1.4 · Registrar movimiento y hápticos

> Trabaja solo en 1.4 de Setlist Tempo, R03 R13. Codex · GPT-6.2 Sol, esfuerzo alto si existe, alternativa DeepAI Code · DeepSeek V4.1 Flash. Comprueba en 10-PROGRESS.md la integración de 1.2 1.3. No avances de fase.
>
> Invoca modern-web-guidance, test-driven-development, verification-before-completion. Desde docs/studio-edition/ lee solo las secciones aplicables de 04-MOTION-SYSTEM.md completo, 05-DATA-AND-AUDIO-CONTRACTS.md D2, 07-QA-AND-COMPATIBILITY.md Dependencias y 07-QA-AND-COMPATIBILITY.md para Q0 y Q1 Q3 Q4. Desde la raíz consulta www/app.js tap, www/index.html, package.json, android/app/capacitor.build.gradle. Respeta esas interfaces. Comprueba git status y diff inicial, conserva trabajo ajeno. Pregunta al propietario ante ambigüedad material.
>
> **Escritura permitida** · www/ui/{motion,feedback}.js, www/css/base.css, www/index.html, www/app.js solo tap, con permiso y solo Sol package.json y package-lock.json y sincronización generada android/capacitor.settings.gradle y android/app/capacitor.build.gradle, tests/1-4.test.js para lógica y tests/studio.browser.cjs para interacción. Protege todo lo demás. Instala solo con aprobación documentada. No cambies SDK, Capacitor, CI ni HTTPS Huawei. Sin datos reales de usuarios, llamadas a Sonovault, APK local ni secretos en salidas. Conserva JS clásico, v1 y la única autoridad de audio. Reproduce fallos antes de corregir. Caracteriza lo heredado y exige rojo por la razón prevista antes de nueva lógica, luego verde y refactor acotado.
>
> 1. Probar mapa y cancelación con motor falso.
> 2. Preparar degradación instantánea y logo. Conectar Anime.js diferido solo si supera licencia y compatibilidad según 09 y 07. Conservar CSS y FLIP propio.
> 3. Integrar plugin fijado solo con aprobación y limitar impactos.
> 4. Quitar vibración directa y validar degradación.
>
> Ejecuta Q0 y Q1 Q3 Q4. **Criterio de aceptación** · Once claves y reducción inmediata, un impacto máximo por ventana, sin pausa de inicio. Entrega tabla de once claves, impactos y cancelaciones, comandos con resultados y omisiones, lista de archivos y diff revisable sin datos sensibles. Si se presenta este riesgo — sin permiso para plugin, lock inesperado o cambios de SDK, reservar parte nativa a Sol — detén esa parte y escala a Sol o al propietario. Si te supera, escala con reproducción. **Reversión con autorización** · mantener mapa, desactivar adaptadores opcionales y restituir registro aprobado.
>
> Actualiza 10-PROGRESS.md y solo decisiones justificadas en 09-DECISIONS-AND-RISKS.md. Deja la revisión a otra sesión y la aceptación al propietario. Sin staging, commit ni push hasta aprobación expresa separada.

## F2 · Shell y navegación

> Coordina F2 con las fichas 2.1, 2.2, 2.3 incluidas a continuación. Comprueba cada dependencia antes de empezar. Aplica solo el permiso de la ficha activa, exige su evidencia y revisión antes de integrar la siguiente. Cierra la fase con migrar modales a hojas y la evidencia de todas las fichas. No declares aceptación si falta validación física exigida. No publiques ni hagas commit.

<a id="t2-1"></a>
### 2.1 · Establecer sesión y fachada web

> Trabaja solo en 2.1 de Setlist Tempo, R05 R06. Codex · GPT-6.2 Sol, esfuerzo alto si existe, alternativa Codex · GPT-6.1 Terra. Comprueba en 10-PROGRESS.md la integración de 1.3 1.4. No avances de fase.
>
> Invoca test-driven-development, systematic-debugging, verification-before-completion. Desde docs/studio-edition/ lee solo las secciones aplicables de 05-DATA-AND-AUDIO-CONTRACTS.md M1, A1 y A2 web, 02-TARGET-ARCHITECTURE.md Carga y 07-QA-AND-COMPATIBILITY.md para Q0 y Q8 Q2. Desde la raíz consulta www/app.js ensureAudio, scheduleClick, scheduler, start, stop, setBpm, applyCatalogBpm, loadSong, playFromList y stepList, www/bpm/detector.js useResult, www/bpm/youtube.js applyCatalogBpm. Respeta esas interfaces. Comprueba git status y diff inicial, conserva trabajo ajeno. Pregunta al propietario ante ambigüedad material.
>
> **Escritura permitida** · www/core/music.js, www/audio/{playback,web}.js, www/app.js, www/index.html, tests/2-1.test.js para lógica y tests/studio.browser.cjs para interacción. Protege todo lo demás. Instala solo con aprobación documentada. No cambies SDK, Capacitor, CI ni HTTPS Huawei. Sin datos reales de usuarios, llamadas a Sonovault, APK local ni secretos en salidas. Conserva JS clásico, v1 y la única autoridad de audio. Reproduce fallos antes de corregir. Caracteriza lo heredado y exige rojo por la razón prevista antes de nueva lógica, luego verde y refactor acotado.
>
> 1. Caracterizar reglas actuales.
> 2. Extraer comandos y snapshot, mantener fachada SetlistTempo.
> 3. Adaptar Web Audio con corte de fuentes y control de generación, mantener wake hasta 5.1.
> 4. Hacer render de estado por suscripción.
>
> Ejecuta Q0 y Q8 Q2. **Criterio de aceptación** · Un reloj JS provisional, ninguna ráfaga o reactivación obsoleta, catálogo intacto. Entrega línea temporal de órdenes y fuentes liberadas, comandos con resultados y omisiones, lista de archivos y diff revisable sin datos sensibles. Si se presenta este riesgo — cambia semántica de carga o se oyen dos clics — detén esa parte y escala a Sol o al propietario. Si te supera, escala con reproducción. **Reversión con autorización** · volver a un solo motor previo tras detener y liberar el nuevo.
>
> Actualiza 10-PROGRESS.md y solo decisiones justificadas en 09-DECISIONS-AND-RISKS.md. Deja la revisión a otra sesión y la aceptación al propietario. Sin staging, commit ni push hasta aprobación expresa separada.

<a id="t2-2"></a>
### 2.2 · Enrutar y mantener transporte

> Trabaja solo en 2.2 de Setlist Tempo, R02. Codex · GPT-6.2 Sol, esfuerzo alto si existe, alternativa Codex · GPT-6.1 Terra. Comprueba en 10-PROGRESS.md la integración de 2.1. No avances de fase.
>
> Invoca modern-web-guidance, frontend-design, accessibility-audit, verification-before-completion. Desde docs/studio-edition/ lee solo las secciones aplicables de 02-TARGET-ARCHITECTURE.md Navegación, 03-DESIGN-SYSTEM.md Cápsula, 05-DATA-AND-AUDIO-CONTRACTS.md A1 y 07-QA-AND-COMPATIBILITY.md para Q0 y Q5 Q15. Desde la raíz consulta www/app.js showTab y onBack, www/bpm/detector.js open/close/onLeave, www/style.css. Respeta esas interfaces. Comprueba git status y diff inicial, conserva trabajo ajeno. Pregunta al propietario ante ambigüedad material.
>
> **Escritura permitida** · www/ui/{navigation,shell}.js, www/css/shell.css, www/index.html, www/app.js, www/style.css, www/bpm/detector.js solo foco/regreso, tests/2-2.test.js para lógica y tests/studio.browser.cjs para interacción. Protege todo lo demás. Instala solo con aprobación documentada. No cambies SDK, Capacitor, CI ni HTTPS Huawei. Sin datos reales de usuarios, llamadas a Sonovault, APK local ni secretos en salidas. Conserva JS clásico, v1 y la única autoridad de audio. Reproduce fallos antes de corregir. Caracteriza lo heredado y exige rojo por la razón prevista antes de nueva lógica, luego verde y refactor acotado.
>
> 1. Definir pila y pruebas de retorno.
> 2. Reemplazar listeners y guardar anclas.
> 3. Montar cápsula, scroll y compacto según snapshot.
> 4. Registrar secundarias solo al existir.
>
> Ejecuta Q0 y Q5 Q15. **Criterio de aceptación** · Tres raíces sin swipe, una salida por Atrás y Stop inmediato fuera de metro. Entrega vídeo o secuencia de rutas, foco, scroll y parada, comandos con resultados y omisiones, lista de archivos y diff revisable sin datos sensibles. Si se presenta este riesgo — doble historial o superposición sobre contenido — detén esa parte y escala a Sol o al propietario. Si te supera, escala con reproducción. **Reversión con autorización** · restaurar showTab y listener único previo.
>
> Actualiza 10-PROGRESS.md y solo decisiones justificadas en 09-DECISIONS-AND-RISKS.md. Deja la revisión a otra sesión y la aceptación al propietario. Sin staging, commit ni push hasta aprobación expresa separada.

<a id="t2-3"></a>
### 2.3 · Migrar modales a hojas

> Trabaja solo en 2.3 de Setlist Tempo, R03 R02. Codex · GPT-6.1 Terra, esfuerzo medio si existe, alternativa Codex · GPT-6.2 Sol. Comprueba en 10-PROGRESS.md la integración de 2.2. No avances de fase.
>
> Invoca modern-web-guidance, accessibility-audit, ui-ux-pro-max, verification-before-completion. Desde docs/studio-edition/ lee solo las secciones aplicables de 02-TARGET-ARCHITECTURE.md Hojas, 03-DESIGN-SYSTEM.md Hojas, 04-MOTION-SYSTEM.md API y 07-QA-AND-COMPATIBILITY.md para Q0 y Q6 Q5 Q13. Desde la raíz consulta www/app.js openModal, closeModal, confirmModal, textModal, bpmModal, songForm y pickSongsModal, tests/playlists.browser.cjs. Respeta esas interfaces. Comprueba git status y diff inicial, conserva trabajo ajeno. Pregunta al propietario ante ambigüedad material.
>
> **Escritura permitida** · www/ui/sheets.js, www/css/sheets.css, www/index.html, www/style.css, www/app.js, tests/2-3.test.js para lógica y tests/studio.browser.cjs para interacción. Protege todo lo demás. Instala solo con aprobación documentada. No cambies SDK, Capacitor, CI ni HTTPS Huawei. Sin datos reales de usuarios, llamadas a Sonovault, APK local ni secretos en salidas. Conserva JS clásico, v1 y la única autoridad de audio. Reproduce fallos antes de corregir. Caracteriza lo heredado y exige rojo por la razón prevista antes de nueva lógica, luego verde y refactor acotado.
>
> 1. Caracterizar foco y selección oculta.
> 2. Montar adaptador modal, gesto y teclado.
> 3. Migrar menús, formularios, respaldo y selector.
> 4. Conectar parada dentro de hoja.
>
> Ejecuta Q0 y Q6 Q5 Q13. **Criterio de aceptación** · Cancelar no escribe, teclado no tapa acciones, Detener accesible, foco vuelve. Entrega árbol de accesibilidad y recorrido de teclado, comandos con resultados y omisiones, lista de archivos y diff revisable sin datos sensibles. Si se presenta este riesgo — doble trap o gesto roba scroll — detén esa parte y escala a Sol o al propietario. Si te supera, escala con reproducción. **Reversión con autorización** · reconectar modal anterior conservando disparador y datos.
>
> Actualiza 10-PROGRESS.md y solo decisiones justificadas en 09-DECISIONS-AND-RISKS.md. Deja la revisión a otra sesión y la aceptación al propietario. Sin staging, commit ni push hasta aprobación expresa separada.

## F3 · Metrónomo

> Coordina F3 con las fichas 3.1, 3.2 incluidas a continuación. Comprueba cada dependencia antes de empezar. Aplica solo el permiso de la ficha activa, exige su evidencia y revisión antes de integrar la siguiente. Cierra la fase con integrar pantalla de metrónomo y la evidencia de todas las fichas. No declares aceptación si falta validación física exigida. No publiques ni hagas commit.

<a id="t3-1"></a>
### 3.1 · Construir dial accesible

> Trabaja solo en 3.1 de Setlist Tempo, R04. DeepAI Code · DeepSeek V4.1 Flash, esfuerzo medio si existe, alternativa Codex · GPT-6.2 Sol. Comprueba en 10-PROGRESS.md la integración de 2.3. No avances de fase.
>
> Invoca test-driven-development, accessibility-audit, verification-before-completion. Desde docs/studio-edition/ lee solo las secciones aplicables de 03-DESIGN-SYSTEM.md Metrónomo, 05-DATA-AND-AUDIO-CONTRACTS.md M1, 04-MOTION-SYSTEM.md Hápticos, 03-DESIGN-SYSTEM.md Dial preciso y 07-QA-AND-COMPATIBILITY.md para Q0 y Q7 Q4. Desde la raíz consulta www/app.js angleOf a tapBtn, www/playlist-drag.js patrones de cancelación. Respeta esas interfaces. Comprueba git status y diff inicial, conserva trabajo ajeno. Pregunta al propietario ante ambigüedad material.
>
> **Escritura permitida** · www/ui/dial.js, www/css/metro.css solo dial, www/index.html, www/app.js solo rueda, tests/3-1.test.js para lógica y tests/studio.browser.cjs para interacción. Protege todo lo demás. Instala solo con aprobación documentada. No cambies SDK, Capacitor, CI ni HTTPS Huawei. Sin datos reales de usuarios, llamadas a Sonovault, APK local ni secretos en salidas. Conserva JS clásico, v1 y la única autoridad de audio. Reproduce fallos antes de corregir. Caracteriza lo heredado y exige rojo por la razón prevista antes de nueva lógica, luego verde y refactor acotado.
>
> 1. Probar función angular y teclas.
> 2. Conectar captura, zona muerta y fallback.
> 3. Montar SVG, arco y valor ARIA vinculados a setTempo.
> 4. Retirar listeners anteriores.
>
> Ejecuta Q0 y Q7 Q4. **Criterio de aceptación** · Cruzar ±180 no salta, admite teclado, ratón y toque, sin escritura de catálogo. Entrega traza angular, valores y cancelación, comandos con resultados y omisiones, lista de archivos y diff revisable sin datos sensibles. Si se presenta este riesgo — deriva angular, captura perdida o TAP doble — detén esa parte y escala a Sol o al propietario. Si te supera, escala con reproducción. **Reversión con autorización** · retomar rueda previa y mantener comandos de sesión.
>
> Actualiza 10-PROGRESS.md y solo decisiones justificadas en 09-DECISIONS-AND-RISKS.md. Deja la revisión a otra sesión y la aceptación al propietario. Sin staging, commit ni push hasta aprobación expresa separada.

<a id="t3-2"></a>
### 3.2 · Integrar pantalla de metrónomo

> Trabaja solo en 3.2 de Setlist Tempo, R04 R05. Codex · GPT-6.1 Terra, esfuerzo medio si existe, alternativa Codex · GPT-6.2 Sol. Comprueba en 10-PROGRESS.md la integración de 3.1. No avances de fase.
>
> Invoca frontend-design, design-system, web-design-guidelines, verification-before-completion. Desde docs/studio-edition/ lee solo las secciones aplicables de 03-DESIGN-SYSTEM.md Planos, 05-DATA-AND-AUDIO-CONTRACTS.md M1 y A1 y 07-QA-AND-COMPATIBILITY.md para Q0 y Q7 Q8 Q15. Desde la raíz consulta www/app.js renderMetro y renderBeats, tests/main-page.test.js, www/ui/dial.js. Respeta esas interfaces. Comprueba git status y diff inicial, conserva trabajo ajeno. Pregunta al propietario ante ambigüedad material.
>
> **Escritura permitida** · www/views/metro.js, www/css/metro.css, www/style.css, www/app.js, www/index.html, tests/3-2.test.js para lógica y tests/studio.browser.cjs para interacción. Protege todo lo demás. Instala solo con aprobación documentada. No cambies SDK, Capacitor, CI ni HTTPS Huawei. Sin datos reales de usuarios, llamadas a Sonovault, APK local ni secretos en salidas. Conserva JS clásico, v1 y la única autoridad de audio. Reproduce fallos antes de corregir. Caracteriza lo heredado y exige rojo por la razón prevista antes de nueva lógica, luego verde y refactor acotado.
>
> 1. Separar proyección de clics.
> 2. Componer título, transporte, pulsos, TAP, compás, pasos y guardado.
> 3. Conectar navegación, detector y descarga.
> 4. Verificar estados libres y temporales.
>
> Ejecuta Q0 y Q7 Q8 Q15. **Criterio de aceptación** · Controles de 00 R04 presentes y sincronizados incluso sin movimiento. Entrega capturas de 30/100/300 BPM y estados, comandos con resultados y omisiones, lista de archivos y diff revisable sin datos sensibles. Si se presenta este riesgo — desaparece una operación, pulso depende de tween o enlace cambia — detén esa parte y escala a Sol o al propietario. Si te supera, escala con reproducción. **Reversión con autorización** · recuperar composición previa conservando fachada y dial.
>
> Actualiza 10-PROGRESS.md y solo decisiones justificadas en 09-DECISIONS-AND-RISKS.md. Deja la revisión a otra sesión y la aceptación al propietario. Sin staging, commit ni push hasta aprobación expresa separada.

## F4 · Audio y reproducción persistente

> Coordina F4 con las fichas 4.1, 4.2, 4.3 incluidas a continuación. Comprueba cada dependencia antes de empezar. Aplica solo el permiso de la ficha activa, exige su evidencia y revisión antes de integrar la siguiente. Cierra la fase con conectar android de forma exclusiva y la evidencia de todas las fichas. No declares aceptación si falta validación física exigida. No publiques ni hagas commit.

<a id="t4-1"></a>
### 4.1 · Probar reloj PCM y timbres

> Trabaja solo en 4.1 de Setlist Tempo, R05 R06. Codex · GPT-6.2 Sol, esfuerzo alto si existe, alternativa Codex · GPT-6.1 Terra. Comprueba en 10-PROGRESS.md la integración de 3.2. No avances de fase.
>
> Invoca test-driven-development, systematic-debugging, verification-before-completion. Desde docs/studio-edition/ lee solo las secciones aplicables de 05-DATA-AND-AUDIO-CONTRACTS.md A2 y D2, 07-QA-AND-COMPATIBILITY.md Audio y 07-QA-AND-COMPATIBILITY.md para Q0 y Q9 Q8. Desde la raíz consulta www/audio/web.js, android/variables.gradle, android/app/build.gradle. Respeta esas interfaces. Comprueba git status y diff inicial, conserva trabajo ajeno. Pregunta al propietario ante ambigüedad material.
>
> **Escritura permitida** · android/app/src/main/java/com/setlisttempo/app/{BeatClock,PcmEngine}.java, www/audio/web.js solo timbres, www/audio/tones.js, www/index.html solo enlace local, tests/4-1.test.js para lógica y tests/studio.browser.cjs para interacción, android/app/src/test/java/com/setlisttempo/app/ solo pruebas de esta unidad. Protege todo lo demás. Instala solo con aprobación documentada. No cambies SDK, Capacitor, CI ni HTTPS Huawei. Sin datos reales de usuarios, llamadas a Sonovault, APK local ni secretos en salidas. Conserva JS clásico, v1 y la única autoridad de audio. Reproduce fallos antes de corregir. Caracteriza lo heredado y exige rojo por la razón prevista antes de nueva lógica, luego verde y refactor acotado.
>
> 1. Definir vectores y aprobación de escucha.
> 2. Implementar acumulador puro, mezcla y cambios atómicos.
> 3. Añadir salida AudioTrack aislada sin activarla desde UI.
> 4. Cotejar timbres web y nativos.
>
> Ejecuta Q0 y Q9 Q8. **Criterio de aceptación** · Error ≤1 frame simulado y banco seleccionado por propietario. Entrega vectores PCM, percentiles y dictamen de escucha, comandos con resultados y omisiones, lista de archivos y diff revisable sin datos sensibles. Si se presenta este riesgo — sonido sin aprobar bloquea banco, jitter o underruns bloquean corte — detén esa parte y escala a Sol o al propietario. Si te supera, escala con reproducción. **Reversión con autorización** · mantener web única y aislar motor sin registro.
>
> Actualiza 10-PROGRESS.md y solo decisiones justificadas en 09-DECISIONS-AND-RISKS.md. Deja la revisión a otra sesión y la aceptación al propietario. Sin staging, commit ni push hasta aprobación expresa separada.

<a id="t4-2"></a>
### 4.2 · Gestionar servicio y foco

> Trabaja solo en 4.2 de Setlist Tempo, R06. Codex · GPT-6.2 Sol, esfuerzo alto si existe, alternativa Codex · GPT-6.1 Terra. Comprueba en 10-PROGRESS.md la integración de 4.1. No avances de fase.
>
> Invoca test-driven-development, systematic-debugging, verification-before-completion. Desde docs/studio-edition/ lee solo las secciones aplicables de 05-DATA-AND-AUDIO-CONTRACTS.md A1–A3, 07-QA-AND-COMPATIBILITY.md Cobertura y 07-QA-AND-COMPATIBILITY.md para Q0 y Q10 Q9. Desde la raíz consulta android/app/src/main/java/com/setlisttempo/app/PcmEngine.java, android/app/src/main/AndroidManifest.xml, android/variables.gradle. Respeta esas interfaces. Comprueba git status y diff inicial, conserva trabajo ajeno. Pregunta al propietario ante ambigüedad material.
>
> **Escritura permitida** · android/app/src/main/java/com/setlisttempo/app/{PlaybackService,FocusController}.java, android/app/src/main/AndroidManifest.xml, android/app/src/main/res/drawable/ic_stat_tempo.xml, android/app/src/main/res/values/strings.xml, tests/4-2.test.js para lógica y tests/studio.browser.cjs para interacción, android/app/src/test/java/com/setlisttempo/app/ solo pruebas de esta unidad. Protege todo lo demás. Instala solo con aprobación documentada. No cambies SDK, Capacitor, CI ni HTTPS Huawei. Sin datos reales de usuarios, llamadas a Sonovault, APK local ni secretos en salidas. Conserva JS clásico, v1 y la única autoridad de audio. Reproduce fallos antes de corregir. Caracteriza lo heredado y exige rojo por la razón prevista antes de nueva lógica, luego verde y refactor acotado.
>
> 1. Probar transiciones como máquina pura.
> 2. Implementar binding, promoción y notificación Stop con MediaSession.
> 3. Atender interrupciones, salida y visibilidad mediante señales nativas inyectables según A3, incluidos Stop completo al quitar de recientes y Stop por silencio o volumen cero al pasar a fondo. Reservar el cableado real de Activity, plugin y binding al cliente para 4.3.
> 4. Verificar cierre idempotente sin activar segundo motor.
>
> Ejecuta Q0 y Q10 Q9. **Criterio de aceptación** · Estado simulado correcto y servicio privado compilable, validación física tras 4.3. Entrega secuencia de foco, estado del servicio y permisos resultantes, comandos con resultados y omisiones, lista de archivos y diff revisable sin datos sensibles. Si se presenta este riesgo — permiso extra, restart espontáneo o servicio sin control — detén esa parte y escala a Sol o al propietario. Si te supera, escala con reproducción. **Reversión con autorización** · quitar registro del servicio inactivo y permisos exclusivamente añadidos.
>
> Actualiza 10-PROGRESS.md y solo decisiones justificadas en 09-DECISIONS-AND-RISKS.md. Deja la revisión a otra sesión y la aceptación al propietario. Sin staging, commit ni push hasta aprobación expresa separada.

<a id="t4-3"></a>
### 4.3 · Conectar Android de forma exclusiva

> Trabaja solo en 4.3 de Setlist Tempo, R06 R05. Codex · GPT-6.2 Sol, esfuerzo alto si existe, alternativa Codex · GPT-6.1 Terra. Comprueba en 10-PROGRESS.md la integración de 4.2. No avances de fase.
>
> Invoca test-driven-development, code-review, verification-before-completion. Desde docs/studio-edition/ lee solo las secciones aplicables de 05-DATA-AND-AUDIO-CONTRACTS.md A1–A3 y M1, 02-TARGET-ARCHITECTURE.md Carga, 07-QA-AND-COMPATIBILITY.md Puerta y 07-QA-AND-COMPATIBILITY.md para Q0 y Q8 Q9 Q10 Q5. Desde la raíz consulta android/app/src/main/java/com/setlisttempo/app/MainActivity.java, android/app/src/main/java/com/setlisttempo/app/PlaybackService.java, www/audio/playback.js, www/core/music.js, node_modules/@capacitor/android/capacitor/src/main/java/com/getcapacitor/JSExport.java. Respeta esas interfaces. Comprueba git status y diff inicial, conserva trabajo ajeno. Pregunta al propietario ante ambigüedad material.
>
> **Escritura permitida** · android/app/src/main/java/com/setlisttempo/app/{MainActivity,StudioPlaybackPlugin,PlaybackService,FocusController,PcmEngine}.java, www/audio/{android,playback}.js, www/app.js, www/index.html, tests/4-3.test.js para lógica y tests/studio.browser.cjs para interacción, android/app/src/test/java/com/setlisttempo/app/ solo pruebas de esta unidad. Protege todo lo demás. Instala solo con aprobación documentada. No cambies SDK, Capacitor, CI ni HTTPS Huawei. Sin datos reales de usuarios, llamadas a Sonovault, APK local ni secretos en salidas. Conserva JS clásico, v1 y la única autoridad de audio. Reproduce fallos antes de corregir. Caracteriza lo heredado y exige rojo por la razón prevista antes de nueva lógica, luego verde y refactor acotado.
>
> 1. Probar ACK de recepción tardío, aplicación separada de presentación, plazos independientes del BPM y Stop prioritario local frente al Stop de una notificación antigua.
> 2. Conectar Activity y plugin a las señales nativas, registrar suscripción, binding y resincronización según A3.
> 3. Activar únicamente el motor nativo en Android, restaurar estado e informar capacidades.
> 4. Solicitar candidato Actions para prueba real con preferencias sintéticas.
>
> Ejecuta Q0 y Q8 Q9 Q10 Q5. **Criterio de aceptación** · Una salida por plataforma, stop de bloqueo y reanudación temporal verificados. Entrega registro por sesión y SHA del candidato y equipo utilizado, trazas de pausa y stop, comandos con resultados y omisiones, lista de archivos y diff revisable sin datos sensibles. Si se presenta este riesgo — sin dispositivo dejar pendiente, nunca activar fallback sobre servicio incierto — detén esa parte y escala a Sol o al propietario. Si te supera, escala con reproducción. **Reversión con autorización** · detener y desregistrar instancia antes de volver al checkpoint web, desactivar background.
>
> Actualiza 10-PROGRESS.md y solo decisiones justificadas en 09-DECISIONS-AND-RISKS.md. Deja la revisión a otra sesión y la aceptación al propietario. Sin staging, commit ni push hasta aprobación expresa separada.

## F5 · Modo escenario

> Coordina F5 con las fichas 5.1, 5.2 incluidas a continuación. Comprueba cada dependencia antes de empezar. Aplica solo el permiso de la ficha activa, exige su evidencia y revisión antes de integrar la siguiente. Cierra la fase con montar escenario y la evidencia de todas las fichas. No declares aceptación si falta validación física exigida. No publiques ni hagas commit.

<a id="t5-1"></a>
### 5.1 · Resolver pantalla despierta

> Trabaja solo en 5.1 de Setlist Tempo, R07. Codex · GPT-6.1 Terra, esfuerzo medio si existe, alternativa Codex · GPT-6.2 Sol. Comprueba en 10-PROGRESS.md la integración de 4.3. No avances de fase.
>
> Invoca modern-web-guidance, test-driven-development, verification-before-completion. Desde docs/studio-edition/ lee solo las secciones aplicables de 05-DATA-AND-AUDIO-CONTRACTS.md A3 punto 5, D2 y 07-QA-AND-COMPATIBILITY.md para Q0 y Q11 Q10. Desde la raíz consulta android/app/src/main/java/com/setlisttempo/app/MainActivity.java, www/audio/web.js, www/app.js lockScreen si persiste. Respeta esas interfaces. Comprueba git status y diff inicial, conserva trabajo ajeno. Pregunta al propietario ante ambigüedad material.
>
> **Escritura permitida** · android/app/src/main/java/com/setlisttempo/app/{MainActivity,StudioScreenPlugin}.java, www/ui/screen.js, www/app.js, www/index.html, tests/5-1.test.js para lógica y tests/studio.browser.cjs para interacción, android/app/src/test/java/com/setlisttempo/app/ solo pruebas de esta unidad. Protege todo lo demás. Instala solo con aprobación documentada. No cambies SDK, Capacitor, CI ni HTTPS Huawei. Sin datos reales de usuarios, llamadas a Sonovault, APK local ni secretos en salidas. Conserva JS clásico, v1 y la única autoridad de audio. Reproduce fallos antes de corregir. Caracteriza lo heredado y exige rojo por la razón prevista antes de nueva lógica, luego verde y refactor acotado.
>
> 1. Probar tabla visible/ruta/marcha.
> 2. Registrar flag nativo y token web.
> 3. Eliminar wake duplicado y liberar al ocultar.
>
> Ejecuta Q0 y Q11 Q10. **Criterio de aceptación** · Promesa tardía no retiene pantalla y no hay segundo bloqueo. Entrega tabla de visibilidad y flags tras salir, comandos con resultados y omisiones, lista de archivos y diff revisable sin datos sensibles. Si se presenta este riesgo — bandera residual o conflicto de ciclo de vida — detén esa parte y escala a Sol o al propietario. Si te supera, escala con reproducción. **Reversión con autorización** · retirar plugin y volver a wake web solo visible.
>
> Actualiza 10-PROGRESS.md y solo decisiones justificadas en 09-DECISIONS-AND-RISKS.md. Deja la revisión a otra sesión y la aceptación al propietario. Sin staging, commit ni push hasta aprobación expresa separada.

<a id="t5-2"></a>
### 5.2 · Montar Escenario

> Trabaja solo en 5.2 de Setlist Tempo, R07 R02. Codex · GPT-6.1 Terra, esfuerzo medio si existe, alternativa Codex · GPT-6.2 Sol. Comprueba en 10-PROGRESS.md la integración de 5.1. No avances de fase.
>
> Invoca frontend-design, ui-ux-pro-max, accessibility-audit, verification-before-completion. Desde docs/studio-edition/ lee solo las secciones aplicables de 03-DESIGN-SYSTEM.md Escenario, 05-DATA-AND-AUDIO-CONTRACTS.md M1, 02-TARGET-ARCHITECTURE.md Navegación y 07-QA-AND-COMPATIBILITY.md para Q0 y Q11 Q5 Q15. Desde la raíz consulta www/views/metro.js, www/ui/screen.js, www/app.js syncListIndex. Respeta esas interfaces. Comprueba git status y diff inicial, conserva trabajo ajeno. Pregunta al propietario ante ambigüedad material.
>
> **Escritura permitida** · www/views/stage.js, www/css/stage.css, www/ui/{navigation,shell}.js, www/app.js, www/index.html, www/views/metro.js, tests/5-2.test.js para lógica y tests/studio.browser.cjs para interacción. Protege todo lo demás. Instala solo con aprobación documentada. No cambies SDK, Capacitor, CI ni HTTPS Huawei. Sin datos reales de usuarios, llamadas a Sonovault, APK local ni secretos en salidas. Conserva JS clásico, v1 y la única autoridad de audio. Reproduce fallos antes de corregir. Caracteriza lo heredado y exige rojo por la razón prevista antes de nueva lógica, luego verde y refactor acotado.
>
> 1. Conectar entrada y retorno, ancla y bloqueo.
> 2. Renderizar paneles con selectores compartidos.
> 3. Manejar vacío, cambios de lista, próxima y giro.
> 4. Probar transporte sin duplicar compacto.
>
> Ejecuta Q0 y Q11 Q5 Q15. **Criterio de aceptación** · Repertorio íntegro y Stop siempre disponible con bloqueo y en horizontal. Entrega capturas en ambos ejes y secuencia de retirada, comandos con resultados y omisiones, lista de archivos y diff revisable sin datos sensibles. Si se presenta este riesgo — estado independiente o doble avance — detén esa parte y escala a Sol o al propietario. Si te supera, escala con reproducción. **Reversión con autorización** · quitar acceso y vista, liberar bandera y conservar marcha.
>
> Actualiza 10-PROGRESS.md y solo decisiones justificadas en 09-DECISIONS-AND-RISKS.md. Deja la revisión a otra sesión y la aceptación al propietario. Sin staging, commit ni push hasta aprobación expresa separada.

## F6 · Biblioteca

> Coordina F6 con las fichas 6.1 incluidas a continuación. Comprueba cada dependencia antes de empezar. Aplica solo el permiso de la ficha activa, exige su evidencia y revisión antes de integrar la siguiente. Cierra la fase con renovar biblioteca y filas y la evidencia de todas las fichas. No declares aceptación si falta validación física exigida. No publiques ni hagas commit.

<a id="t6-1"></a>
### 6.1 · Renovar Biblioteca y filas

> Trabaja solo en 6.1 de Setlist Tempo, R08. Codex · GPT-6.1 Terra, esfuerzo medio si existe, alternativa Codex · GPT-6.2 Sol. Comprueba en 10-PROGRESS.md la integración de 5.2. No avances de fase.
>
> Invoca frontend-design, accessibility-audit, web-perf, verification-before-completion. Desde docs/studio-edition/ lee solo las secciones aplicables de 03-DESIGN-SYSTEM.md Biblioteca, 02-TARGET-ARCHITECTURE.md Hojas y listas, 05-DATA-AND-AUDIO-CONTRACTS.md D1 y 07-QA-AND-COMPATIBILITY.md para Q0 y Q12 Q6 Q16. Desde la raíz consulta www/app.js visibleSongs, renderLibrary, focusLibrarySong, songForm y acciones del menú de canción, tests/playlists.browser.cjs. Respeta esas interfaces. Comprueba git status y diff inicial, conserva trabajo ajeno. Pregunta al propietario ante ambigüedad material.
>
> **Escritura permitida** · www/views/library.js, www/ui/rows.js, www/css/library.css, www/style.css, www/app.js, www/index.html, tests/6-1.test.js para lógica y tests/studio.browser.cjs para interacción. Protege todo lo demás. Instala solo con aprobación documentada. No cambies SDK, Capacitor, CI ni HTTPS Huawei. Sin datos reales de usuarios, llamadas a Sonovault, APK local ni secretos en salidas. Conserva JS clásico, v1 y la única autoridad de audio. Reproduce fallos antes de corregir. Caracteriza lo heredado y exige rojo por la razón prevista antes de nueva lógica, luego verde y refactor acotado.
>
> 1. Fijar casos de teclado y búsqueda.
> 2. Cambiar fila y etiquetar orden.
> 3. Separar repintado por revisión, preservar foco y búsqueda.
> 4. Contrastar CRUD y respaldo completo.
>
> Ejecuta Q0 y Q12 Q6 Q16. **Criterio de aceptación** · Carga por teclado y paridad de búsqueda, orden, alta y menú, sin extras. Entrega árbol de filas y tiempos p95, comandos con resultados y omisiones, lista de archivos y diff revisable sin datos sensibles. Si se presenta este riesgo — cambia orden o se pierde foco al editar — detén esa parte y escala a Sol o al propietario. Si te supera, escala con reproducción. **Reversión con autorización** · reconectar render previo sin tocar datos.
>
> Actualiza 10-PROGRESS.md y solo decisiones justificadas en 09-DECISIONS-AND-RISKS.md. Deja la revisión a otra sesión y la aceptación al propietario. Sin staging, commit ni push hasta aprobación expresa separada.

## F7 · Playlists

> Coordina F7 con las fichas 7.1, 7.2, 7.3 incluidas a continuación. Comprueba cada dependencia antes de empezar. Aplica solo el permiso de la ficha activa, exige su evidencia y revisión antes de integrar la siguiente. Cierra la fase con acoplar FLIP propio al orden confirmado y la evidencia de todas las fichas. No declares aceptación si falta validación física exigida. No publiques ni hagas commit.

<a id="t7-1"></a>
### 7.1 · Preservar apariencia de playlists

> Trabaja solo en 7.1 de Setlist Tempo, R09 R10. Codex · GPT-6.2 Sol, esfuerzo alto si existe, alternativa Codex · GPT-6.1 Terra. Comprueba en 10-PROGRESS.md la integración de 6.1. No avances de fase.
>
> Invoca test-driven-development, security-best-practices, verification-before-completion. Desde docs/studio-edition/ lee solo las secciones aplicables de 05-DATA-AND-AUDIO-CONTRACTS.md D1, 03-DESIGN-SYSTEM.md Playlists y 07-QA-AND-COMPATIBILITY.md para Q0 y Q2 Q13. Desde la raíz consulta www/core/data.js, www/app.js createPlaylist y playlistMenu, tests/playlists.browser.cjs. Respeta esas interfaces. Comprueba git status y diff inicial, conserva trabajo ajeno. Pregunta al propietario ante ambigüedad material.
>
> **Escritura permitida** · www/core/data.js, www/app.js, www/views/playlists.js, www/css/playlists.css, www/index.html, tests/7-1.test.js para lógica y tests/studio.browser.cjs para interacción. Protege todo lo demás. Instala solo con aprobación documentada. No cambies SDK, Capacitor, CI ni HTTPS Huawei. Sin datos reales de usuarios, llamadas a Sonovault, APK local ni secretos en salidas. Conserva JS clásico, v1 y la única autoridad de audio. Reproduce fallos antes de corregir. Caracteriza lo heredado y exige rojo por la razón prevista antes de nueva lógica, luego verde y refactor acotado.
>
> 1. Probar legado exacto y copia enriquecida.
> 2. Ampliar sanitización y duplicación.
> 3. Integrar preestablecidos, selector libre y entrada hexadecimal con persistencia #RRGGBB, icono de lista cerrada y contraste accesible según 03 y D1.
> 4. Verificar exportación aditiva.
>
> Ejecuta Q0 y Q2 Q13. **Criterio de aceptación** · Edición cancelable y copia independiente con apariencia válida, sin contaminar v1 antiguo. Entrega round-trip y comparación de copia, comandos con resultados y omisiones, lista de archivos y diff revisable sin datos sensibles. Si se presenta este riesgo — se pierden propiedades o se aceptan valores arbitrarios — detén esa parte y escala a Sol o al propietario. Si te supera, escala con reproducción. **Reversión con autorización** · ocultar edición y conservar serializador compatible.
>
> Actualiza 10-PROGRESS.md y solo decisiones justificadas en 09-DECISIONS-AND-RISKS.md. Deja la revisión a otra sesión y la aceptación al propietario. Sin staging, commit ni push hasta aprobación expresa separada.

<a id="t7-2"></a>
### 7.2 · Renovar índice, detalle y selector

> Trabaja solo en 7.2 de Setlist Tempo, R09. Codex · GPT-6.1 Terra, esfuerzo medio si existe, alternativa Codex · GPT-6.2 Sol. Comprueba en 10-PROGRESS.md la integración de 7.1. No avances de fase.
>
> Invoca frontend-design, accessibility-audit, ui-ux-pro-max, verification-before-completion. Desde docs/studio-edition/ lee solo las secciones aplicables de 03-DESIGN-SYSTEM.md Playlists, 02-TARGET-ARCHITECTURE.md Hojas y listas, 05-DATA-AND-AUDIO-CONTRACTS.md M1 y 07-QA-AND-COMPATIBILITY.md para Q0 y Q13 Q11 Q6. Desde la raíz consulta www/app.js renderPlaylists a undoPlaylistRemoval y pickSongsModal, www/playlist-drag.js, tests/playlists.browser.cjs. Respeta esas interfaces. Comprueba git status y diff inicial, conserva trabajo ajeno. Pregunta al propietario ante ambigüedad material.
>
> **Escritura permitida** · www/views/playlists.js, www/css/playlists.css, www/app.js, www/index.html, www/style.css, www/ui/rows.js, tests/7-2.test.js para lógica y tests/studio.browser.cjs para interacción. Protege todo lo demás. Instala solo con aprobación documentada. No cambies SDK, Capacitor, CI ni HTTPS Huawei. Sin datos reales de usuarios, llamadas a Sonovault, APK local ni secretos en salidas. Conserva JS clásico, v1 y la única autoridad de audio. Reproduce fallos antes de corregir. Caracteriza lo heredado y exige rojo por la razón prevista antes de nueva lógica, luego verde y refactor acotado.
>
> 1. Probar vacíos, aparición y filtros.
> 2. Migrar tarjetas, detalle y edición manteniendo asa y posición.
> 3. Aislar checks por ID, undo, scroll y anuncios.
> 4. Verificar contexto con escenario.
>
> Ejecuta Q0 y Q13 Q11 Q6. **Criterio de aceptación** · Todos los flujos heredados pasan sin FLIP propio, checks entre filtros y orden estables. Entrega tabla de escenarios heredados, scroll y foco, comandos con resultados y omisiones, lista de archivos y diff revisable sin datos sensibles. Si se presenta este riesgo — cambia selector, undo, foco o posición activa — detén esa parte y escala a Sol o al propietario. Si te supera, escala con reproducción. **Reversión con autorización** · volver a render anterior preservando datos enriquecidos.
>
> Actualiza 10-PROGRESS.md y solo decisiones justificadas en 09-DECISIONS-AND-RISKS.md. Deja la revisión a otra sesión y la aceptación al propietario. Sin staging, commit ni push hasta aprobación expresa separada.

<a id="t7-3"></a>
### 7.3 · Acoplar FLIP propio al orden confirmado

> Trabaja solo en 7.3 de Setlist Tempo, R09 R13. Codex · GPT-6.2 Sol, esfuerzo alto si existe, alternativa Codex · GPT-6.1 Terra. Comprueba en 10-PROGRESS.md la integración de 7.2. No avances de fase.
>
> Invoca web-perf, systematic-debugging, test-driven-development, verification-before-completion. Desde docs/studio-edition/ lee solo las secciones aplicables de 04-MOTION-SYSTEM.md FLIP propio y API, 05-DATA-AND-AUDIO-CONTRACTS.md M1 y 07-QA-AND-COMPATIBILITY.md para Q0 y Q13 Q4 Q16. Usar FLIP propio según 04 y validar degradación según 07. Desde la raíz consulta www/playlist-drag.js finish y placePreview, www/app.js movePlaylistSong, www/views/playlists.js. Respeta esas interfaces. Comprueba git status y diff inicial, conserva trabajo ajeno. Pregunta al propietario ante ambigüedad material.
>
> **Escritura permitida** · www/playlist-drag.js, www/ui/motion.js, www/views/playlists.js, www/app.js solo orden, www/css/playlists.css, tests/7-3.test.js para lógica y tests/studio.browser.cjs para interacción. Protege todo lo demás. Instala solo con aprobación documentada. No cambies SDK, Capacitor, CI ni HTTPS Huawei. Sin datos reales de usuarios, llamadas a Sonovault, APK local ni secretos en salidas. Conserva JS clásico, v1 y la única autoridad de audio. Reproduce fallos antes de corregir. Caracteriza lo heredado y exige rojo por la razón prevista antes de nueva lógica, luego verde y refactor acotado.
>
> 1. Probar duplicados y cancelación.
> 2. Asignar claves efímeras y capturar antes de flecha o al soltar clon.
> 3. Ejecutar un commit, animar asentamiento y limpiar.
> 4. Medir ráfagas.
>
> Ejecuta Q0 y Q13 Q4 Q16. **Criterio de aceptación** · Mismo orden durable, foco y una vibración al confirmar, cero al cancelar. Entrega secuencia de posiciones, persistencia y conteo de commits de orden, comandos con resultados y omisiones, lista de archivos y diff revisable sin datos sensibles. Si se presenta este riesgo — transform altera geometría o duplica commit — detén esa parte y escala a Sol o al propietario. Si te supera, escala con reproducción. **Reversión con autorización** · desactivar reorder y mantener operación sin animar.
>
> Actualiza 10-PROGRESS.md y solo decisiones justificadas en 09-DECISIONS-AND-RISKS.md. Deja la revisión a otra sesión y la aceptación al propietario. Sin staging, commit ni push hasta aprobación expresa separada.

## F8 · Detectores BPM

> Coordina F8 con las fichas 8.1 incluidas a continuación. Comprueba cada dependencia antes de empezar. Aplica solo el permiso de la ficha activa, exige su evidencia y revisión antes de integrar la siguiente. Cierra la fase con renovar ambos detectores y la evidencia de todas las fichas. No declares aceptación si falta validación física exigida. No publiques ni hagas commit.

<a id="t8-1"></a>
### 8.1 · Renovar ambos detectores

> Trabaja solo en 8.1 de Setlist Tempo, R11. Codex · GPT-6.1 Terra, esfuerzo medio si existe, alternativa Codex · GPT-6.2 Sol. Comprueba en 10-PROGRESS.md la integración de 7.3. No avances de fase.
>
> Invoca frontend-design, dry-refactoring, jscpd, accessibility-audit, verification-before-completion. Desde docs/studio-edition/ lee solo las secciones aplicables de 03-DESIGN-SYSTEM.md Detector, 04-MOTION-SYSTEM.md visualizer, 05-DATA-AND-AUDIO-CONTRACTS.md M1 y 07-QA-AND-COMPATIBILITY.md para Q0 y Q14 Q8 Q4. Desde la raíz consulta www/bpm/*.js, tests/{analysis,essentia,youtube-url}.test.js, tests/playlists.browser.cjs. Respeta esas interfaces. Comprueba git status y diff inicial, conserva trabajo ajeno. Pregunta al propietario ante ambigüedad material.
>
> **Escritura permitida** · www/index.html, www/style.css, www/css/detector.css, www/bpm/{detector,youtube}.js solo presentación, foco y limpieza visual, tests/8-1.test.js para lógica y tests/studio.browser.cjs para interacción. Protege todo lo demás. Instala solo con aprobación documentada. No cambies SDK, Capacitor, CI ni HTTPS Huawei. Sin datos reales de usuarios, llamadas a Sonovault, APK local ni secretos en salidas. Conserva JS clásico, v1 y la única autoridad de audio. Reproduce fallos antes de corregir. Caracteriza lo heredado y exige rojo por la razón prevista antes de nueva lógica, luego verde y refactor acotado.
>
> 1. Caracterizar flujos con mocks.
> 2. Unificar presentación de radios, carga, error y resultado.
> 3. Acoplar visualizador y detenerlo al salir.
> 4. Probar ambos orígenes y datos temporales.
>
> Ejecuta Q0 y Q14 Q8 Q4. **Criterio de aceptación** · Ninguna llamada real ni cambio de algoritmo, resultado utilizable y accesible. Entrega red interceptada, resultados y limpieza del Worker, comandos con resultados y omisiones, lista de archivos y diff revisable sin datos sensibles. Si se presenta este riesgo — se necesita cambiar proveedor, timeout, HTTPS o Worker — detén esa parte y escala a Sol o al propietario. Si te supera, escala con reproducción. **Reversión con autorización** · volver a paneles y listeners visuales previos.
>
> Actualiza 10-PROGRESS.md y solo decisiones justificadas en 09-DECISIONS-AND-RISKS.md. Deja la revisión a otra sesión y la aceptación al propietario. Sin staging, commit ni push hasta aprobación expresa separada.

## F9 · Ajustes

> Coordina F9 con las fichas activas 9.1 y 9.2. Las fichas 9.3 y 9.4 están aplazadas. 10.1 depende de 9.2. No inicies otra ficha sin autorización.

<a id="t9-1"></a>
### 9.1 · Integrar ajustes musicales y generales

> Trabaja solo en 9.1 de Setlist Tempo, R12 R05 R06. Codex · GPT-6.2 Sol, esfuerzo alto si existe, alternativa Codex · GPT-6.1 Terra. Comprueba en 10-PROGRESS.md la integración de 8.1. No avances de fase.
>
> Invoca test-driven-development, accessibility-audit, verification-before-completion. Desde docs/studio-edition/ lee solo las secciones aplicables de 05-DATA-AND-AUDIO-CONTRACTS.md D2 M1 A1 A3, 03-DESIGN-SYSTEM.md Ajustes y 07-QA-AND-COMPATIBILITY.md para Q0 y Q3 Q9 Q10 Q11. Desde la raíz consulta www/core/preferences.js, www/core/music.js, www/audio/playback.js, www/ui/screen.js. Respeta esas interfaces. Comprueba git status y diff inicial, conserva trabajo ajeno. Pregunta al propietario ante ambigüedad material.
>
> **Escritura permitida** · www/views/settings.js, www/css/settings.css, www/ui/{navigation,shell}.js, www/app.js, www/index.html, tests/9-1.test.js para lógica y tests/studio.browser.cjs para interacción. Protege todo lo demás. Instala solo con aprobación documentada. No cambies SDK, Capacitor, CI ni HTTPS Huawei. Sin datos reales de usuarios, llamadas a Sonovault, APK local ni secretos en salidas. Conserva JS clásico, v1 y la única autoridad de audio. Reproduce fallos antes de corregir. Caracteriza lo heredado y exige rojo por la razón prevista antes de nueva lógica, luego verde y refactor acotado.
>
> 1. Probar ajustes en marcha y reposo.
> 2. Montar General, Sonido, Metrónomo, Reproducción, Escenario y Pantalla.
> 3. Editor de patrones 1–12 y prevención de soporte falso.
> 4. Reconciliar ACK y foco.
>
> Ejecuta Q0 y Q3 Q9 Q10 Q11. **Criterio de aceptación** · Inicio elegido, patrón conservado y políticas efectivas en vivo sin doble reproducción. Entrega capturas y registro de preferencias tras recarga, comandos con resultados y omisiones, lista de archivos y diff revisable sin datos sensibles. Si se presenta este riesgo — timbrado no autorizado o toggle promete algo no soportado — detén esa parte y escala a Sol o al propietario. Si te supera, escala con reproducción. **Reversión con autorización** · retirar controles nuevos sin borrar preferencias, parar background al fallar.
>
> Actualiza 10-PROGRESS.md y solo decisiones justificadas en 09-DECISIONS-AND-RISKS.md. Deja la revisión a otra sesión y la aceptación al propietario. Sin staging, commit ni push hasta aprobación expresa separada.

<a id="t9-2"></a>
### 9.2 · Completar preferencias visuales y licencias

> Trabaja solo en 9.2 de Setlist Tempo, R12 R13 R03. DeepAI Code · Qwen 3.8 Flash, esfuerzo medio si existe, alternativa Codex · GPT-6.1 Terra. Comprueba en 10-PROGRESS.md la integración de 9.1. No avances de fase.
>
> Invoca design-system, accessibility-audit, verification-before-completion. Desde docs/studio-edition/ lee solo las secciones aplicables de 04-MOTION-SYSTEM.md tabla, 05-DATA-AND-AUDIO-CONTRACTS.md D2, 03-DESIGN-SYSTEM.md Ajustes y 07-QA-AND-COMPATIBILITY.md para Q0 y Q3 Q4 Q1. Desde la raíz consulta www/ui/{motion,feedback}.js, www/views/settings.js, www/licenses/, www/vendor/essentia/NOTICE.txt. Respeta esas interfaces. Comprueba git status y diff inicial, conserva trabajo ajeno. Pregunta al propietario ante ambigüedad material.
>
> **Escritura permitida** · www/views/settings.js, www/css/settings.css, www/index.html solo contenido de ajustes, tests/9-2.test.js para lógica y tests/studio.browser.cjs para interacción. Protege todo lo demás. Instala solo con aprobación documentada. No cambies SDK, Capacitor, CI ni HTTPS Huawei. Sin datos reales de usuarios, llamadas a Sonovault, APK local ni secretos en salidas. Conserva JS clásico, v1 y la única autoridad de audio. Reproduce fallos antes de corregir. Caracteriza lo heredado y exige rojo por la razón prevista antes de nueva lógica, luego verde y refactor acotado.
>
> 1. Probar conmutadores y reset.
> 2. Añadir Interacciones, Movimiento, Apariencia y Acerca de.
> 3. Enlazar versión, avisos offline y controles individuales.
> 4. Probar sistema reducido en vivo.
>
> Ejecuta Q0 y Q3 Q4 Q1. **Criterio de aceptación** · Diez grupos, once claves, memoria de personalizado e independencia de efectos. Entrega matriz de perfiles y avisos leídos offline, comandos con resultados y omisiones, lista de archivos y diff revisable sin datos sensibles. Si se presenta este riesgo — se pierde mapa o falta licencia — detén esa parte y escala a Sol o al propietario. Si te supera, escala con reproducción. **Reversión con autorización** · retirar secciones añadidas y conservar mapa.
>
> Actualiza 10-PROGRESS.md y solo decisiones justificadas en 09-DECISIONS-AND-RISKS.md. Deja la revisión a otra sesión y la aceptación al propietario. Sin staging, commit ni push hasta aprobación expresa separada.

<a id="t9-3"></a>
### 9.3 · Motor de actualizaciones, descarga segura y respaldo

> **Aplazada por decisión del propietario.** Ficha de referencia para una futura reactivación explícita. No ejecutar ni usar como prerrequisito activo.

> Trabaja solo en 9.3, R17 R10 R06 R16. Codex · GPT-6.2 Sol, razonamiento alto, suplente Terra y revisión Sol independiente más Terra. Confirma en 10 el cierre requerido de 9.2 y 0.3 y el permiso explícito de esta ficha.
>
> Invoca code-review, security-best-practices y verification-before-completion. Lee solo contrato 12, su fila de 06, baterías Q18 Q19 Q20 Q21 de 07, 09 y 10. Comprueba HEAD y cambios previos, conserva archivos y pregunta ante ambigüedad material.
>
> **Escritura permitida** · android/app/src/main/java/com/setlisttempo/app/{StudioUpdatePlugin,UpdateEngine,UpdateVerifier,RecoveryBackup,MainActivity}.java solo actualización y registro, android/app/src/main/AndroidManifest.xml para instalador, www/update/bridge.js, adaptadores mínimos de snapshot y flush en www/core/{data,preferences}.js y enlace de reposo al transporte existente, tests/9-3.test.js y pruebas JVM de esta unidad. Dependencias adicionales o permisos fuera de manifest requieren autorización separada. Sin tocar firma, CI, SDK, YouTube ni Cloudflare.
>
> 1. Caracterizar paridad de D1/D2, reposo y separación de transporte. Probar con fixtures metadatos auténticos y negativos.
> 2. Implementar descarga nativa verificable, cancelación, reintento, red medida y validación por API. No lanzar instalador automático.
> 3. Implementar copia durable, exportación y resguardo Start/entrega. Probar autoridad nativa y fallos en candidato privado.
>
> Ejecuta las partes aplicables de Q18 Q19 Q20 Q21; añade Q0 si cambias producto. Registra comandos, omisiones, archivos y diff sanitizado. **Criterio de aceptación** · Verificación nativa, descarga y respaldo comprobados, instalador gated por reposo y gesto. Si falla una puerta, conserva último estado válido, bloquea la parte dependiente y escala al propietario. Reversión únicamente con autorización mediante parche propio o suspensión de oferta según contrato 12.
>
> Actualiza 09 y 10 con evidencia. Revisión separada, aceptación del propietario y permisos de commit, push o publicación por separado. No avances de ficha.

<a id="t9-4"></a>
### 9.4 · Interfaz de actualizaciones y preferencias

> **Aplazada por decisión del propietario.** Ficha de referencia para una futura reactivación explícita. No ejecutar ni usar como prerrequisito activo.

> Trabaja solo en 9.4, R17 R12 R14. Codex · GPT-6.1 Terra, razonamiento medio/alto, suplente Sol y revisión Sol. Confirma en 10 el cierre requerido de 9.3 y el permiso explícito de esta ficha.
>
> Invoca code-review, security-best-practices y verification-before-completion. Lee solo contrato 12, su fila de 06, baterías Q19 Q20 Q21 Q15 de 07, 09 y 10. Comprueba HEAD y cambios previos, conserva archivos y pregunta ante ambigüedad material.
>
> **Escritura permitida** · www/views/settings.js, www/ui/update.js, www/core/preferences.js, www/style.css, www/index.html y tests/{9-4.test.js,studio.browser.cjs} solo la sección Actualizaciones, preferencias y avisos. Sin cambios al motor nativo, URLs o secretos.
>
> 1. Integrar sección Actualizaciones en Acerca de, con estado, novedades en texto, comprobación manual y preferencias.
> 2. Mostrar progreso, errores y acciones explícitas. Durante audio, indicador discreto sin modal. Esconder o deshabilitar UI no soportada con estado claro.
> 3. Probar foco, lector, contraste, cancelación, permisos y recuperación conforme al contrato y a la autoridad de 9.3.
>
> Ejecuta las partes aplicables de Q19 Q20 Q21 Q15; añade Q0 si cambias producto. Registra comandos, omisiones, archivos y diff sanitizado. **Criterio de aceptación** · Comprobación manual y de arranque, estados accesibles, progreso, recuperación y avisos discretos. Si falla una puerta, conserva último estado válido, bloquea la parte dependiente y escala al propietario. Reversión únicamente con autorización mediante parche propio o suspensión de oferta según contrato 12.
>
> Actualiza 09 y 10 con evidencia. Revisión separada, aceptación del propietario y permisos de commit, push o publicación por separado. No avances de ficha.

## F10 · Adaptación final

> Coordina F10 con las fichas 10.1 incluidas a continuación. Comprueba cada dependencia antes de empezar. Aplica solo el permiso de la ficha activa, exige su evidencia y revisión antes de integrar la siguiente. Cierra la fase con cerrar adaptación y accesibilidad y la evidencia de todas las fichas. No declares aceptación si falta validación física exigida. No publiques ni hagas commit.

<a id="t10-1"></a>
### 10.1 · Cerrar adaptación y accesibilidad

> Trabaja solo en 10.1 de Setlist Tempo, R14. Codex · GPT-6.1 Terra, esfuerzo medio si existe, alternativa Codex · GPT-6.2 Sol. Comprueba en 10-PROGRESS.md la integración de 9.2. No avances de fase.
>
> Invoca accessibility-audit, web-design-guidelines, ui-ux-pro-max, verification-before-completion. Desde docs/studio-edition/ lee solo las secciones aplicables de 03-DESIGN-SYSTEM.md Adaptación y Hojas, 07-QA-AND-COMPATIBILITY.md Q15 y 07-QA-AND-COMPATIBILITY.md para Q0 y Q15 Q5 Q6 Q11. Desde la raíz consulta www/index.html, www/style.css, www/css/, www/ui/{navigation,sheets}.js. Respeta esas interfaces. Comprueba git status y diff inicial, conserva trabajo ajeno. Pregunta al propietario ante ambigüedad material.
>
> **Escritura permitida** · www/style.css, www/css/*.css, www/index.html solo etiquetas y layout, www/ui/{navigation,sheets}.js solo foco e insets, tests/10-1.test.js para lógica y tests/studio.browser.cjs para interacción. Protege todo lo demás. Instala solo con aprobación documentada. No cambies SDK, Capacitor, CI ni HTTPS Huawei. Sin datos reales de usuarios, llamadas a Sonovault, APK local ni secretos en salidas. Conserva JS clásico, v1 y la única autoridad de audio. Reproduce fallos antes de corregir. Caracteriza lo heredado y exige rojo por la razón prevista antes de nueva lógica, luego verde y refactor acotado.
>
> 1. Reproducir barreras por tamaño y lector.
> 2. Corregir reflujo e insets.
> 3. Eliminar reglas obsoletas demostradas.
> 4. Probar orientación en todas las vistas.
>
> Ejecuta Q0 y Q15 Q5 Q6 Q11. **Criterio de aceptación** · Sin recorte crítico ni foco tapado, ledger WCAG y evidencia manual separados. Entrega capturas por tamaño y dictamen WCAG, comandos con resultados y omisiones, lista de archivos y diff revisable sin datos sensibles. Si se presenta este riesgo — requiere modificar ventana nativa o interacción musical — detén esa parte y escala a Sol o al propietario. Si te supera, escala con reproducción. **Reversión con autorización** · deshacer solo regla responsable en parche revisado.
>
> Actualiza 10-PROGRESS.md y solo decisiones justificadas en 09-DECISIONS-AND-RISKS.md. Deja la revisión a otra sesión y la aceptación al propietario. Sin staging, commit ni push hasta aprobación expresa separada.

## F11 · Optimización y QA

> Coordina F11 con las fichas 11.1, 11.2 incluidas a continuación. Comprueba cada dependencia antes de empezar. Aplica solo el permiso de la ficha activa, exige su evidencia y revisión antes de integrar la siguiente. Cierra la fase con auditar candidato integral y la evidencia de todas las fichas. No declares aceptación si falta validación física exigida. No publiques ni hagas commit.

<a id="t11-1"></a>
### 11.1 · Medir y optimizar por evidencia

> Trabaja solo en 11.1 de Setlist Tempo, R15. Codex · GPT-6.2 Sol, esfuerzo alto si existe, alternativa Codex · GPT-6.1 Terra. Comprueba en 10-PROGRESS.md la integración de 10.1. No avances de fase.
>
> Invoca web-perf, systematic-debugging, jscpd, verification-before-completion. Desde docs/studio-edition/ lee solo las secciones aplicables de 01-CURRENT-STATE-AUDIT.md Evidencia, 07-QA-AND-COMPATIBILITY.md Presupuestos, 04-MOTION-SYSTEM.md Coste y 07-QA-AND-COMPATIBILITY.md para Q0 y Q16 Q9 Q12 Q13. Desde la raíz consulta www/ui/{motion,rows}.js, www/views/{library,playlists,stage}.js, www/bpm/analysis.js. Respeta esas interfaces. Comprueba git status y diff inicial, conserva trabajo ajeno. Pregunta al propietario ante ambigüedad material.
>
> **Escritura permitida** · www/ui/{motion,rows}.js, www/views/{library,playlists,stage}.js solo invalidación y render, www/css/*.css solo costes medidos, tests/11-1.test.js para lógica y tests/studio.browser.cjs para interacción. Protege todo lo demás. Instala solo con aprobación documentada. No cambies SDK, Capacitor, CI ni HTTPS Huawei. Sin datos reales de usuarios, llamadas a Sonovault, APK local ni secretos en salidas. Conserva JS clásico, v1 y la única autoridad de audio. Reproduce fallos antes de corregir. Caracteriza lo heredado y exige rojo por la razón prevista antes de nueva lógica, luego verde y refactor acotado.
>
> 1. Capturar serie comparable.
> 2. Aislar una causa cada vez.
> 3. Corregir solo si excede y probar regresión.
> 4. Repetir en dos perfiles y con audio.
>
> Ejecuta Q0 y Q16 Q9 Q12 Q13. **Criterio de aceptación** · Serie antes/después comparable, sin empeorar clic o foco. Entrega series crudas, p50/p95/p99 y variación, comandos con resultados y omisiones, lista de archivos y diff revisable sin datos sensibles. Si se presenta este riesgo — problema nativo o fuera de presupuesto no aislado — detén esa parte y escala a Sol o al propietario. Si te supera, escala con reproducción. **Reversión con autorización** · revertir optimización aislada si no mejora.
>
> Actualiza 10-PROGRESS.md y solo decisiones justificadas en 09-DECISIONS-AND-RISKS.md. Deja la revisión a otra sesión y la aceptación al propietario. Sin staging, commit ni push hasta aprobación expresa separada.

<a id="t11-2"></a>
### 11.2 · Auditar candidato integral y entrega manual

> Trabaja solo en 11.2, R15 R14 R16. Terra, suplente Sol, revisión Sol. Confirma 11.1 en 10 y la autorización de esta ficha. Usa code-review y verification-before-completion. Lee 07, 09 y la modalidad manual vigente de 12.
>
> **Escritura permitida** · registros 09 y 10. Audita el candidato del workflow original por run y SHA autorizado. Sin modificar código, firma ni CI.
>
> Ejecuta Q0–Q16 y las partes manuales de Q18/Q22. Verifica firma, compatibilidad sobre el APK anterior, respaldo externo y restauración de ensayo con datos sintéticos. Comparar canciones, playlists, notas, orden y apariciones. Sin equipo, identidad o resultado de conservación, registrar bloqueo para la entrega. Q19–Q21 integrados quedan aplazados.
>
> Entrega comandos, resultados y omisiones por plataforma y SHA. Revisión independiente y aceptación del propietario. No publiques ni avances.

## F12 · Distribución directa

> Coordina F12 con 12.1 y 12.2, ambas desde 11.2 e independientes entre sí. Cierra con el dictamen de entrega manual y los permisos de cada tarea. La aceptación de la fase exige la evidencia aplicable. No publiques ni hagas commit sin autorización separada.

<a id="t12-1"></a>
### 12.1 · Preparar secreto local de Sonovault

> Trabaja solo en 12.1 de Setlist Tempo, R16. Codex · GPT-6.2 Sol, esfuerzo alto si existe, alternativa Codex · GPT-6.1 Terra. Comprueba en 10-PROGRESS.md la integración de 11.2. No avances de fase.
>
> Invoca security-best-practices, verification-before-completion. Desde docs/studio-edition/ lee solo las secciones aplicables de 09-DECISIONS-AND-RISKS.md S1, 07-QA-AND-COMPATIBILITY.md para Q0 y la parte local de Q17. Desde la raíz consulta .gitignore, backend/.gitignore, backend/wrangler.jsonc, backend/src/{env,index}.ts. Respeta esas interfaces. Comprueba git status y diff inicial, conserva trabajo ajeno. Pregunta al propietario ante ambigüedad material.
>
> **Escritura permitida** · backend/.env exclusivamente local e ignorado, nunca incluir en diff. Protege todo lo demás. Instala solo con aprobación documentada. No cambies SDK, Capacitor, CI ni HTTPS Huawei. Sin datos reales de usuarios, llamadas a Sonovault, APK local ni secretos en salidas. Reproduce fallos con valores sintéticos. Solo aprovisionamiento seguro autorizado. Nunca mostrar valor ni diff del archivo privado.
>
> 1. Validar ignores y ausencia de conflicto .dev.vars.
> 2. Obtener provisión segura del propietario fuera del chat.
> 3. Colocar SONOVAULT_API_KEY sin sobrescribir otros valores.
> 4. Verificar solo presencia booleana y exclusión.
>
> Ejecuta Q0 y Q17. **Criterio de aceptación** · Archivo local presente, ignorado y fuera de www y del índice, sin red. Entrega solo booleanos de presencia, ignorado y ausencia del índice, comandos con resultados y omisiones, lista de archivos y diff revisable sin datos sensibles. Si se presenta este riesgo — valor seguro no disponible, archivo rastreado o precedencia ambigua — detén esa parte y escala a Sol o al propietario. Si te supera, escala con reproducción. **Reversión con autorización** · preservar estado anterior y acordar retirada segura sin publicar secreto.
>
> Actualiza 10-PROGRESS.md y solo decisiones justificadas en 09-DECISIONS-AND-RISKS.md. Deja la revisión a otra sesión y la aceptación al propietario. Sin staging, commit ni push hasta aprobación expresa separada.

<a id="t12-2"></a>
### 12.2 · Verificar distribución manual

> Trabaja solo en 12.2, R16. Luna, suplente y revisión Sol. Requiere dictamen de 11.2 sobre el APK exacto y autorización separada del propietario para entregarlo a usuarios. 12.1 es independiente.
>
> Invoca code-review y verification-before-completion. Lee 07, 09, 10 y la modalidad manual vigente de 12. **Escritura permitida** · registros 09 y 10.
>
> 1. Identifica el artefacto del workflow original y registra run, SHA, versionCode, versión, SHA-256, paquete y huella pública del firmante.
> 2. Coteja Q1, la parte de entrega de Q17 y las partes manuales de Q18/Q22. Comprueba firma compatible y actualización sintética con repertorio intacto, o migración autorizada con respaldo externo comprobado y restauración ensayada. Si falta evidencia, retén la entrega. No desinstales una instalación de usuario para forzar continuidad.
> 3. Comprueba avisos, licencias y disponibilidad de la fuente correspondiente de Essentia.js y dependencias aplicables. Entrega manual solo tras autorización expresa del destinatario o canal y del APK exacto. Sin servicios de actualización ni publicación automatizada.
>
> Registra dictamen, omisiones y autorización por separado. No hagas staging, commit ni push sin autorización correspondiente.

## Revisión independiente de una entrega

> Actúa como revisor independiente de la ficha recibida. Usa code-review y verification-before-completion y, según el diff, accessibility-audit o security-best-practices. Lee solo sus contratos, base y diff sanitizado. No edites producto ni instales nada. Coteja cambios previos y permisos, reproduce fallos y ejecuta Q0 y los Q de la ficha en aislamiento. Examina riesgo de pérdida, carrera, doble autoridad, foco y regresión de gestos. Reporta por severidad archivo, línea, evidencia, impacto, prueba ausente y dictamen. Separa emulación de dispositivo. Pregunta ante ambigüedad, escala si no puedes validar. Actualiza solo el dictamen en 10 y decisiones justificadas en 09. Sin claves, tráfico a proveedor, APK local, commit ni push.

## Autorización posterior

> Compara HEAD, status, diff y lista exacta aprobada con la revisión aceptada. Si cambió algo, detente. Solicita al propietario permiso expreso para el commit identificado y, por separado, para el push del SHA a la rama indicada. No infieras permiso del dictamen ni de la automatización de Actions. No incluyas el APK local ni secretos. Si solo te encargaron revisar o planificar, termina con el informe.
