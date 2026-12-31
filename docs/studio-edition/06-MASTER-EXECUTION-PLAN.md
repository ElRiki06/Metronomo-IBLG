# Plan maestro de ejecución · Studio Edition

**Meta.** Entregar [00](00-PRODUCT-SPEC.md) en la aplicación actual, con un transporte compartido y comprobaciones por pantalla. La estructura técnica de [02](02-TARGET-ARCHITECTURE.md) y los contratos de 03–05 evitan cambios globales simultáneos. Cada fila es una unidad entregable. Su ficha operativa en [08](08-AGENT-PROMPTS.md) es parte del plan y contiene lecturas, permisos, pasos ordenados, riesgos y evidencia exactos. [10](10-PROGRESS.md) es el único registro de avance.

## Modelos y coste

|Código|Harness y modelo|Uso y razonamiento si está disponible|
|---|---|---|
|S|Codex · GPT-6.2 Sol|Alto en persistencia, concurrencia, audio y ciclo de vida. Medio en integración acotada. Revisiones de frontera.|
|T|Codex · GPT-6.1 Terra|Medio o alto en UI, revisión de captura, interacción y dispositivos. Para alternativa en audio exigir experiencia Java y revisión S.|
|L|Codex · GPT-6 Luna|Bajo o medio en inventario, cotejo determinista y entrega sin cambios de código.|
|D|DeepAI Code · DeepSeek V4.1 Flash|Medio si existe, funciones puras con vectores, un gesto acotado. Sin permisos nativos como suplente.|
|Q|DeepAI Code · Qwen 3.8 Flash|Medio si existe, tokens y ajustes con esquema cerrado y revisión visual.|

[OpenAI](https://developers.openai.com/api/docs/guides/model-selection) distingue ingeniería general, razonamiento visual y tareas delimitadas. [DeepSeek](https://deepseek.com/en/news/deepseek-v4-1-flash/) describe capacidad visual y eficiencia, [Alibaba Cloud](https://www.alibabacloud.com/help/en/model-studio/qwen3-8-flash) menciona código, agentes y visión. La asignación es juicio de riesgo. No hay benchmark comparativo de este repo ni equivalencia probada de cuotas, herramientas o calidad de Android. Confirmar modelo, lectura de capturas, skills y capacidad de ejecutar comandos en cada harness. No asignar trabajo futuro a Astra. Si falta capacidad, tomar suplente y conservar revisión independiente. Ahorrar contexto dando una ficha a la vez y adjuntando solo el diff relevante. S* significa otra sesión limpia del mismo modelo con criterio independiente, además de T. Sin delegación automática.

### Apoyo interno futuro

|Apoyo|Trabajo delimitado|Evidencia que recibe el titular|
|---|---|---|
|DeepSeek (D)|Vectores puros de aritmética PCM para 4.1 y carreras de generación para 4.3, con reloj simulado y sin actuar sobre motor, puente ni Activity.|Tabla entrada/salida y casos límite para revisión de Sol.|
|Qwen (Q)|Tabla de categorías/perfiles de 1.4 y checklist de foco y reducción de movimiento para 2.3, con fixtures sintéticos y esquema aprobado.|Comparación contra 04 y recorrido reproducible para Sol o Terra.|
|Luna (L)|Inventario de pruebas descubiertas de 11.2, cotejo de rutas, SHA y huellas públicas en 12.2 y resumen de evidencias ya autorizadas.|Comandos y salidas sanitizadas con faltantes y procedencia. Sin acceso a secretos ni autorización de publicación.|

El titular de cada una de las 31 fichas conserva integración, permisos y rendición de cuentas. El apoyo se puede encargar en una sesión futura autorizada, con insumos mínimos, sin datos reales, sin edición concurrente y sin delegar la decisión técnica, revisión independiente o aprobación. No se realizaron encargos durante 0.1.

## Reglas heredadas por cada fase y subfase

- [ ] Antes de iniciar, autorización para ejecutar esa unidad, prerequisitos comprobados y registro del HEAD y cambios previos. Leer solo ficha, contratos citados y fuentes afectadas. Si una fase tiene varias fichas, ejecutarlas en orden de dependencias. El responsable de cierre es el titular de la última, con su suplente. Alcance de fase es la unión de sus fichas, jamás permiso simultáneo sobre todos los archivos.
- [ ] Caracterizar paridad existente. Para cada función nueva o defecto reproducido, prueba roja pertinente, implementación mínima, verde y refactor delimitado. Cada paso separado por flecha en 08 exige comprobación antes del siguiente. Q0 se suma cuando cambia producto o se audita un candidato de producto. Una actualización exclusivamente documental valida enlaces, trazabilidad y diff. Ejecutar los Q indicados según [07](07-QA-AND-COMPATIBILITY.md), conservar salidas, omisiones y evidencia por SHA. Si una prueba necesita una subfase posterior, hacer ahora la parte aislada y reservar explícitamente el cierre integrado.
- [ ] Proteger todos los archivos fuera de lista, especialmente datos reales, APK, secretos, CI, locks y SDK. Una excepción solo opera si figura en la ficha y hay autorización específica. Mantener min 22, objetivo API 24+, Capacitor 6, JS clásico y Safari. Prohibidos tráfico real de proveedor, cambios HTTPS Huawei y compilación local de APK.
- [ ] Comprobar que el usuario aún puede iniciar, detener, guardar y recuperar repertorios. No exponer accesos a pantallas inexistentes. La app permanece operable con el último adaptador integrado. Un componente aún desconectado se prueba aislado y no reclama aceptación física.
- [ ] Entregar diff, archivos, comandos y resultados reales. Revisor independiente examina regresión y dicta aprobación técnica o devuelve defectos. Solo el propietario acepta expresamente el cierre técnico/documental. Después de esa aceptación, commit y push se hacen juntos en un único acto autorizado; no hay commits automáticos ni push sin aceptación. El push a main/master dispara build-apk.yml y debe producir el APK del mismo SHA; registrar SHA, run y artefacto. La aceptación física es independiente, puede quedar pendiente y una falla posterior puede reabrir la fase. No incluir cambios ajenos ni .env.
- [ ] Si se bloquea, detener la parte dependiente, documentar en 10 y escalar a S o al propietario. Reversión siempre como propuesta de parche inverso limitado a cambios propios, con aprobación, nunca reset/clean ni desinstalar como reversión. Una migración excepcional sigue el contrato 12 y se autoriza por separado. Mantener copia v1 antes de ensayos de migración. El cierre técnico/documental exige pruebas completas aplicables, revisión independiente favorable y aceptación expresa del propietario. La evidencia física y su aceptación se registran aparte; si falta equipo marcar pendiente físico sin declararlo superado. Una falla física posterior puede reabrir la fase.

## Matriz de trazabilidad y checkpoints

Cada fila tiene formato requisito → fase → tarea → prueba → aceptación. El checkpoint de cada fase exige **todas** sus filas. Dependencias son de integración técnica, no sustituyen las puertas de entrega. Una dependencia técnica se satisface con integración y revisión independiente favorable de su parte utilizable; se respeta la cadena técnica sin saltar prerequisitos. El pendiente físico mantiene sin cerrar la aceptación física de la función y del candidato; no frena trabajo técnico dependiente cuando sus predecesores estén integrados, revisados favorablemente y el propietario haya aceptado el tramo técnico. Una falla física posterior puede reabrir la fase. Un defecto crítico confirmado bloquea las tareas que dependan del comportamiento defectuoso hasta corregir y reverificar. Para no crear ciclos, los controles físicos que necesitan Actions se hacen después de autorizar un candidato, antes de aceptar la fase. Las piezas internas 4.1 y 4.2 se verifican juntas en 4.3, el acceso a sus ajustes mediante preferencias sintéticas antes de 9.1.

### F0 · Definición del producto

|Req.|Tarea y objetivo|Depende de|Titular / suplente / revisión|Pruebas|Aceptación observable|
|---|---|---|---|---|---|
|R00|[0.1](08-AGENT-PROMPTS.md#t0-1) Fijar paridad y permisos|—|S / T / T|Q0|Base identificada y propietario conoce las puertas|
|R16|[0.2](08-AGENT-PROMPTS.md#t0-2) Continuidad de firma y estrategia de distribución|0.1|S / T / T|Q18 Q22|Inventario verificable, decisión de continuidad o migración, modelo de confianza y permisos revisados|
|R16|[0.3](08-AGENT-PROMPTS.md#t0-3) Firma permanente e infraestructura de GitHub Actions|0.2|S / T / S* + T|Q18 Q22|Candidato privado compilado en Actions, firma local validada por el propietario, recuperación externa probada y publicación separada · Aplazada por el propietario, criterios reservados para reactivación|

### F1 · Fundamentos y marca

|Req.|Tarea y objetivo|Depende de|Titular / suplente / revisión|Pruebas|Aceptación observable|
|---|---|---|---|---|---|
|R01|[1.1](08-AGENT-PROMPTS.md#t1-1) Congelar recursos y marca|0.2|T / S / S|Q1|Marca legible en máscaras y activos con SHA-256 y licencia|
|R01 R14|[1.2](08-AGENT-PROMPTS.md#t1-2) Crear tokens y primitivas|1.1|Q / T / S|Q1 Q15|Paleta exacta, foco visible, sin dependencia remota ni regresión de layout|
|R10 R12|[1.3](08-AGENT-PROMPTS.md#t1-3) Aislar persistencia y preferencias|0.2|S / T / S* + T|Q2 Q3|Ida y vuelta v1 exacta y datos intactos al fallar, cero escrituras al leer|
|R03 R13|[1.4](08-AGENT-PROMPTS.md#t1-4) Registrar movimiento y hápticos|1.2 1.3|S / D / T|Q1 Q3 Q4|Once claves y reducción inmediata, un impacto máximo por ventana, sin pausa de inicio|

### F2 · Shell y navegación

|Req.|Tarea y objetivo|Depende de|Titular / suplente / revisión|Pruebas|Aceptación observable|
|---|---|---|---|---|---|
|R05 R06|[2.1](08-AGENT-PROMPTS.md#t2-1) Establecer sesión y fachada web|1.3 1.4|S / T / S* + T|Q8 Q2|Un reloj JS provisional, ninguna ráfaga o reactivación obsoleta, catálogo intacto|
|R02|[2.2](08-AGENT-PROMPTS.md#t2-2) Enrutar y mantener transporte|2.1|S / T / T|Q5 Q15|Tres raíces sin swipe, una salida por Atrás y Stop inmediato fuera de metro|
|R03 R02|[2.3](08-AGENT-PROMPTS.md#t2-3) Migrar modales a hojas|2.2|T / S / S|Q6 Q5 Q13|Cancelar no escribe, teclado no tapa acciones, Detener accesible, foco vuelve|

### F3 · Metrónomo

|Req.|Tarea y objetivo|Depende de|Titular / suplente / revisión|Pruebas|Aceptación observable|
|---|---|---|---|---|---|
|R04|[3.1](08-AGENT-PROMPTS.md#t3-1) Construir dial accesible|2.3|D / S / S|Q7 Q4|Cruzar ±180 no salta, admite teclado, ratón y toque, sin escritura de catálogo|
|R04 R05|[3.2](08-AGENT-PROMPTS.md#t3-2) Integrar pantalla de metrónomo|3.1|T / S / S|Q7 Q8 Q15|Controles de 00 R04 presentes y sincronizados incluso sin movimiento|

### F4 · Audio y reproducción persistente

|Req.|Tarea y objetivo|Depende de|Titular / suplente / revisión|Pruebas|Aceptación observable|
|---|---|---|---|---|---|
|R05 R06|[4.1](08-AGENT-PROMPTS.md#t4-1) Probar reloj PCM y timbres|3.2|S / T / S* + T|Q9 Q8|Error ≤1 frame simulado y banco seleccionado por propietario|
|R06|[4.2](08-AGENT-PROMPTS.md#t4-2) Gestionar servicio y foco|4.1|S / T / S* + T|Q10 Q9|Estado simulado correcto y servicio privado compilable, validación física tras 4.3|
|R06 R05|[4.3](08-AGENT-PROMPTS.md#t4-3) Conectar Android de forma exclusiva|4.2|S / T / S* + T|Q8 Q9 Q10 Q5|Una salida por plataforma, stop de bloqueo y reanudación temporal verificados|

### F5 · Modo escenario

|Req.|Tarea y objetivo|Depende de|Titular / suplente / revisión|Pruebas|Aceptación observable|
|---|---|---|---|---|---|
|R07|[5.1](08-AGENT-PROMPTS.md#t5-1) Resolver pantalla despierta|4.3|T / S / S|Q11 Q10|Promesa tardía no retiene pantalla y no hay segundo bloqueo|
|R07 R02|[5.2](08-AGENT-PROMPTS.md#t5-2) Montar Escenario|5.1|T / S / S|Q11 Q5 Q15|Repertorio íntegro y Stop siempre disponible con bloqueo y en horizontal|

### F6 · Biblioteca

|Req.|Tarea y objetivo|Depende de|Titular / suplente / revisión|Pruebas|Aceptación observable|
|---|---|---|---|---|---|
|R08|[6.1](08-AGENT-PROMPTS.md#t6-1) Renovar Biblioteca y filas|5.2|T / S / S|Q12 Q6 Q16|Carga por teclado y paridad de búsqueda, orden, alta y menú, sin extras|

### F7 · Playlists

|Req.|Tarea y objetivo|Depende de|Titular / suplente / revisión|Pruebas|Aceptación observable|
|---|---|---|---|---|---|
|R09 R10|[7.1](08-AGENT-PROMPTS.md#t7-1) Preservar apariencia de playlists|6.1|S / T / S* + T|Q2 Q13|Edición cancelable y copia independiente con apariencia válida, sin contaminar v1 antiguo|
|R09|[7.2](08-AGENT-PROMPTS.md#t7-2) Renovar índice, detalle y selector|7.1|T / S / S|Q13 Q11 Q6|Todos los flujos heredados pasan sin FLIP propio, checks entre filtros y orden estables|
|R09 R13|[7.3](08-AGENT-PROMPTS.md#t7-3) Acoplar FLIP propio al orden confirmado|7.2|S / T / T|Q13 Q4 Q16|Mismo orden durable, foco y una vibración al confirmar, cero al cancelar|

### F8 · Detectores BPM

|Req.|Tarea y objetivo|Depende de|Titular / suplente / revisión|Pruebas|Aceptación observable|
|---|---|---|---|---|---|
|R11|[8.1](08-AGENT-PROMPTS.md#t8-1) Renovar ambos detectores|7.3|T / S / S|Q14 Q8 Q4|Ninguna llamada real ni cambio de algoritmo, resultado utilizable y accesible|

### F9 · Ajustes

|Req.|Tarea y objetivo|Depende de|Titular / suplente / revisión|Pruebas|Aceptación observable|
|---|---|---|---|---|---|
|R12 R05 R06|[9.1](08-AGENT-PROMPTS.md#t9-1) Integrar ajustes musicales y generales|8.1|S / T / T|Q3 Q9 Q10 Q11|Inicio elegido, patrón conservado y políticas efectivas en vivo sin doble reproducción|
|R12 R13 R03|[9.2](08-AGENT-PROMPTS.md#t9-2) Completar preferencias visuales y licencias|9.1|Q / T / S|Q3 Q4 Q1|Diez grupos, once claves, memoria de personalizado e independencia de efectos|
|R17 R10 R06 R16|[9.3](08-AGENT-PROMPTS.md#t9-3) Motor de actualizaciones, descarga segura y respaldo|9.2 0.3|S / T / S* + T|Q18 Q19 Q20 Q21|Verificación nativa, descarga y respaldo comprobados, instalador gated por reposo y gesto · Aplazada por el propietario, criterios reservados para reactivación|
|R17 R12 R14|[9.4](08-AGENT-PROMPTS.md#t9-4) Interfaz de actualizaciones y preferencias|9.3|T / S / S|Q19 Q20 Q21 Q15|Comprobación manual y de arranque, estados accesibles, progreso, recuperación y avisos discretos · Aplazada por el propietario, criterios reservados para reactivación|

### F10 · Adaptación final

|Req.|Tarea y objetivo|Depende de|Titular / suplente / revisión|Pruebas|Aceptación observable|
|---|---|---|---|---|---|
|R14|[10.1](08-AGENT-PROMPTS.md#t10-1) Cerrar adaptación y accesibilidad|9.2|T / S / S|Q15 Q5 Q6 Q11|Sin recorte crítico ni foco tapado, ledger WCAG y evidencia manual separados|

### F11 · Optimización y QA

|Req.|Tarea y objetivo|Depende de|Titular / suplente / revisión|Pruebas|Aceptación observable|
|---|---|---|---|---|---|
|R15|[11.1](08-AGENT-PROMPTS.md#t11-1) Medir y optimizar por evidencia|10.1|S / T / T|Q16 Q9 Q12 Q13|Serie antes/después comparable, sin empeorar clic o foco|
|R15 R14 R16|[11.2](08-AGENT-PROMPTS.md#t11-2) Auditar candidato integral y entrega manual|11.1|T / S / S|Q0–Q16 Q18 manual Q22 manual|Dictamen físico y técnico, firma del APK y conservación de datos en ensayo manual|

### F12 · Distribución directa

|Req.|Tarea y objetivo|Depende de|Titular / suplente / revisión|Pruebas|Aceptación observable|
|---|---|---|---|---|---|
|R16|[12.1](08-AGENT-PROMPTS.md#t12-1) Preparar secreto local de Sonovault|11.2|S / T / S* + T|Q17|Archivo local presente, ignorado y fuera de www y del índice, sin red|
|R16|[12.2](08-AGENT-PROMPTS.md#t12-2) Verificar distribución manual|11.2|L / S / S|Q1 Q17 entrega Q18 manual Q22 manual|APK de Actions identificado y apto, licencia y fuente verificadas, entrega manual solo con autorización|

## Coordinación y revisión

- Si el suplente es también el revisor asignado, exigir una sesión independiente adicional. En F1 pueden avanzar 1.1 y 1.3 en paralelo en archivos disjuntos. Integrar 1.3 antes de editar index.html en 1.2 o reservar ese archivo a un integrador. 1.4 reúne ambas líneas. En el resto, paralelizar solo preparación de fixtures, revisión de capturas y cálculo de referencias PCM sobre contratos congelados. No mezclar dos implementaciones en app.js, index.html, style.css, MainActivity, preferencias, manifest ni en registros compartidos.
- La revisión recibe base, lista de archivos y diff sin secretos. Revisar especialmente catálogo seguido de saveSoon, modal reemplazado durante Back, arrastre de la segunda aparición, Stop durante focus loss y respuesta vieja tras recreación. Se cubren por Q2/Q8, Q5/Q6, Q13, Q10 y Q10 respectivamente.
- Si un Flash excede dos intentos reproducibles sin aislar causa, necesita decisiones de contrato o cambios fuera de lista, pasar a S con reproducción mínima. No gastar cuota repitiendo contexto completo. Ante pérdida de datos o audio duplicado parar de inmediato. La revisión de F11 es adicional a las revisiones de tarea.
- Tras una corrección tardía repetir baterías afectadas y smoke global en el nuevo SHA. La verificación de 12.1 es local y no cambia el binario aceptado. Si el SHA de distribución difiere, revisar la diferencia y repetir validación pertinente. No exigir un push nuevo para volver a generar un artefacto válido existente.

## Secuencia de actualización y distribución

Ruta activa: F0 se cierra con 0.1 y 0.2 aceptadas, y F9 con 9.1 y 9.2. 0.3, 9.3 y 9.4 quedan aplazadas. Sus dependencias se conservan como referencia inactiva para una futura reactivación, y ninguna ficha activa depende de ellas. 1.1 es la siguiente ficha lista para autorización. F11 comprueba el candidato manual de Actions y F12 conserva 12.1 y 12.2 independientes desde 11.2. Ver [12](12-UPDATE-AND-DISTRIBUTION.md) para las puertas de entrega manual.
