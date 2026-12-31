# Decisiones, riesgos y aprobaciones

Estado al 11 de diciembre de 2026. A = propietario, H = hecho observable, P = recomendación pendiente de aceptación técnica, B = bloqueo de la tarea indicada. No confundir acuerdo de producto con autorización para escribir, instalar o publicar.

## Decisiones del propietario

|ID|Estado y alcance|Consecuencia|
|---|---|---|
|A01|A · Producto y secuencia en 00|Stack actual, ejecución directa, identidad exclusivamente Black & Mint. Mantener Playlists y la experiencia musical. Android 7+ con WebView compatible, sin elevar minSdk.|
|A02|A · Aclaración musical|Por defecto continuar si ya suena. Ofrecer detener al cambiar. Acentos por posición independientes para compases de 1 a 12. Recuperar foco temporal reanuda salvo cancelación de intención.|
|A03|A · Valores iniciales aclarados|Ligero, cristal apagado, volumen 100% relativo al clic actual, acento inicial primero, escenario desbloqueado, pantalla despierta fuera de escenario solo reproduciendo en primer plano. Resto según 05 D2.|
|A04|A · Distribución|Solo APK de GitHub Actions para uso directo. Conservar firma y workflow. Sin APK local ni Play Store.|
|A05|A · Última aclaración sobre clave|El .env se refiere exclusivamente a Sonovault. Preparación local futura en 12.1. Ningún cambio de firma Android ni de Cloudflare.|

## S1 · Secreto local

**H.** backend/wrangler.jsonc existe. backend/src/index.ts configuredKey lee env.SONOVAULT_API_KEY y rechaza si falta. `Test-Path backend/.env` y `Test-Path backend/.dev.vars` devolvieron False. `git check-ignore -v backend/.env` mostró .gitignore:20 y `git ls-files backend/.env` no listó archivos. No se consultó el valor ni la existencia del secreto desplegado. Un APK o la firma Android no son fuentes de esa clave.

**Procedimiento futuro 12.1.** Solo en una sesión autorizada de ejecución, verificar que el directorio sea backend junto a la configuración de Wrangler, archivo ignorado y fuera del índice. Si aparece .dev.vars o una variante de entorno, comprobar precedencia sin imprimir contenido. Si hay conflicto, preguntar antes de sustituir nada. Obtener provisión local segura del propietario desde su gestor o entrada privada, nunca solicitar pegar el valor en el chat. Escribir únicamente la variable SONOVAULT_API_KEY en backend/.env, conservando cualquier otra entrada existente. Ningún valor en Markdown, diffs, historial de comandos, argumentos de CLI, pruebas, www, APK o logs. Si ya existe válida conservarla. Si no existe canal de provisión, registrar bloqueado y continuar la inspección independiente del artefacto. Verificar en proceso local sin tráfico con Node ≥22.12, sin heredar la variable del entorno, usando --env-file y comprobando únicamente booleano de presencia no vacía. Volver a comprobar exclusión Git. No probar con video real.

La [documentación de secretos de Wrangler](https://developers.cloudflare.com/workers/configuration/secrets/) distingue .env local y binding desplegado. .dev.vars tiene precedencia y evita cargar .env. No tocar vars, secretos remotos, CI ni deploy. Si hay que interactuar con Cloudflare en otra tarea, la configuración presente habilita Wrangler según instrucción del repositorio. Sin ella seguir la regla de cf CLI.

## Decisiones técnicas propuestas

|ID|Elección, alternativa y motivo|Reconsiderar si|
|---|---|---|
|P01|IIFE y módulos puros, factorías e inyección por composición. Mantener fachada y DOM progresivamente. Una reescritura o build nuevo añade riesgo al arranque estático.|El puente instalado deja de exportar métodos o una librería exige transpilación. Degradar efecto primero.|
|P02|Extender v1 opcionalmente y guardar preferencias aparte. Respeta las pruebas de claves exactas. Separar toda apariencia en otra clave requiere unirla en exportación y coordinar dos escrituras.|Se necesitan cambios incompatibles. Entonces diseñar migración v2 explícita con verificación, respaldo y recuperación.|
|P03|AudioTrack continuo por muestras en Java y servicio privado. Web Audio en navegador. Programar un SoundPool o un MediaPlayer por clic con timers añade variabilidad del hilo, y mantener WebView despierta no garantiza trabajo en bloqueo.|Los registros de prueba demuestran que el búfer Java incumple Q9 tras ajustar. Evaluar [Oboe](https://developer.android.com/games/sdk/oboe/low-latency-audio) con coste NDK/ABI, puente y OpenSL ES en antiguos. AAudio solo no cubre API 24.|
|P04|MediaSession de plataforma más Service. [Media3](https://developer.android.com/media/media3/session/background-playback) facilita sesiones de reproductor y notificación, pero aquí habría que adaptar un Player a un generador PCM y mantener su sincronización. Un segundo reproductor viola autoridad única.|Hay evidencia de fallos de controles de sistema no resolubles en plataforma o se aprueba reproducción de medios.|
|P05|Mantener FLAG_KEEP_SCREEN_ON sin plugin de terceros. Hápticos oficiales 6.x. Motion y cristal opcionales. Assets locales versionados, sin librería completa de iconos.|No funciona el plugin en Bridge v6 real. Omitir hápticos sin afectar gesto.|
|P06 → A08|Una preferencia común de fondo/bloqueo. Salir de escenario mantiene marcha y bloqueo restringe ajustes. Quitar de recientes detiene por completo. Al pasar a fondo silenciado o con volumen cero, detener. Stop cancela resume.|Política aprobada. Validar en 4.2–4.3.|
|P07|El perfil Ligero determina semilla de personalizado. Restaurar incluye mapa con advertencia. Aplicación en vivo y preferencias del sistema prioritarias.|Prueba con músicos muestra confusión entre restaurar y cambiar temporalmente.|

## Registro de riesgos

|ID y nivel|Evidencia y riesgo|Dueño, mitigación y puerta|
|---|---|---|
|B1 crítico|H save silencia errores y load cae a vacío. Una escritura posterior podría sobrescribir datos.|1.3 S, Q2. Fallar conservando original. Nunca limpiar almacenamiento real.|
|B2 crítico|H no existe servicio. Hipótesis de jitter, doble reloj o pérdida de Stop al recrear WebView.|4.1–4.3 S, Q9/10. Una sesión nativa, stop prioritario, telemetría local sintética y captura externa.|
|B3 alto|H compile/target 34, min 22. Restricciones y variaciones OEM. Falta validación de canal, AudioFocus y batería.|4.2/11.2, matriz de 07. Si no hay parada desde bloqueo impedir fondo. No pedir exención de optimización por defecto.|
|B4 alto|Obligaciones de Essentia.js AGPL y transitivas pendientes de verificación sobre el paquete real. Anime.js requiere validación de su artefacto y avisos.|1.1, 11.2 y 12.2. Bloquear promoción sin fuente correspondiente accesible y licencias cotejadas.|
|B5 alto|0.2 identificó tres firmantes debug locales. El propietario identifica apk/app-debug.apk como objetivo y declara custodia de copia de su clave. Coincidencia, seguridad y procedencia pendientes.|Priorizar continuidad condicionada. Nueva firma y migración verificable si falla la validación. Ver dictamen 0.2 en 12.|
|B6 alto|H app.js:414 y index.html:106 presentan barreras. El cambio de modales puede duplicar foco.|2.3 y 6.1 T, Q5/6/15. Botones nativos, foco único y ruta fallback.|
|B7 alto|H hasta 7268 elementos iniciales y reconstrucción completa. Decoder procesa archivo completo. Hipótesis de presión de memoria en 24.|6.1/11.1, Q12/14/16. Preservar algoritmo, escalar si cambiarlo resulta indispensable.|
|B8 alto|H el gesto cambia el DOM antes de confirmar. Identidad por ID simple confunde repeticiones.|7.2/7.3, Q13. Claves por aparición, una escritura, comprobar cancelación sin pérdida.|
|B9 alto|H falta .env local y dependencias del backend. No demuestra ausencia del secreto remoto.|12.1, S1. Ausencia de valor seguro bloquea provisión, nunca usar créditos como prueba.|
|B10 medio|H AccessLint y suites backend no ejecutables aquí. WebKit Windows carece de Web Audio.|11.2, evidencia incompleta. Solicitar entorno autorizado adecuado, no extrapolar Safari ni físicos.|
|B11 medio|H campos externos se insertan en plantillas con esc y en texto. Cambiar a SVG o colores dinámicos abre nuevos contextos.|1.2/7.1, listas permitidas, atributos constantes, textContent y datos literales de Q2. No debilitar CSP ni permitir scripts externos.|
|X1 excluido|Reporte del propietario de HTTPS en Huawei Android 7. Causa desconocida.|Registrar por separado sin investigar ni modificar transporte, certificados, proveedor o backend.|

## Preguntas que siguen abiertas

1. **Antes de 1.1**, ¿qué diseño final de marca se aprueba y bajo qué condiciones se distribuyen los componentes licenciados? Solicitar revisión de activos y licencias, sin inventar permiso de redistribución.
2. **Antes de integrar recursos o instalar**, confirmar versiones, licencias, artefactos y modificación exacta de lock para Haptics. Sin permiso solo preparar especificación y pruebas independientes.
3. **Antes de 4.1**, aprobar mediante escucha los cuatro timbres, método de síntesis o derechos de muestras y nivel relativo. A14 determina que la decisión se toma escuchando el banco de timbres; Clásico debe conservar su referencia actual. Si faltan decisiones continuar solo el reloj con señal sintética.
4. **Antes de aceptación física**, A20 fija el banco actual y deja pendientes una tablet Android 7 física y la ruta de captura de audio por cable/interfaz. En 12.1, canal seguro de provisión local.

Añadir nuevas decisiones con fecha, autor, tarea, evidencia, alternativas, impacto y estado. Solo el propietario mueve una decisión de producto a A. No incluir nunca un secreto.

## Evidencia histórica de 0.1 · GSAP/Flip y Essentia.js

Registro del análisis original. A07 reemplaza la candidatura y sus instrucciones de integración. Las obligaciones de Essentia.js continúan vigentes.

**Hechos.** El tag 3.13.0 remite a la licencia Standard No Charge y el código de Flip conserva el aviso. El anuncio extiende gratuidad a usos comerciales y plugins. Los términos otorgan uso, reproducción, exhibición e implementación en usos permitidos, restringen usos competitivos de autoría visual y exigen conservar avisos. El texto consultado no concede expresamente relicenciar el paquete bajo AGPL. Guardar la versión de términos aplicable al artefacto, porque los términos prevén cambios. [Anuncio 3.13](https://gsap.com/blog/3-13/) · [Manifiesto 3.13.0](https://github.com/greensock/GSAP/blob/3.13.0/package.json) · [Flip 3.13.0](https://github.com/greensock/GSAP/blob/3.13.0/src/Flip.js) · [Licencia GSAP](https://gsap.com/community/standard-license/).

Essentia.js 0.1.3 es la dependencia fijada. MTG publica Essentia bajo AGPL y ofrece consultas sobre condiciones comerciales y dependencias. La AGPL distingue obra cubierta y mera agregación (§5), exige facilitar la Fuente Correspondiente al distribuir código objeto (§6) y contempla restricciones adicionales (§10) y acceso a fuente si una versión modificada interactúa remotamente (§13). La distribución directa de un APK activa el análisis de §5–6 aunque funcione offline. La presentación de UPF sobre aplicaciones no comerciales debe reconciliarse con los términos AGPL del paquete exacto y cualquier condición aplicable, sin deducir una prohibición comercial adicional del texto AGPL. [Essentia.js](https://mtg.github.io/essentia.js/) · [Licencias UPF](https://essentia.upf.edu/licensing_information.html) · [Texto AGPL publicado por MTG](https://github.com/MTG/essentia.js/blob/master/LICENSE).

**Interpretación técnica.** JavaScript, Worker/WASM y capa de animación entregados en el mismo APK requieren delimitar qué constituye una obra cubierta y su fuente, incluyendo material necesario para reproducir los artefactos. Separar módulos o ponerlos en un solo APK no resuelve por sí solo la calificación. Si GSAP queda dentro de una obra que deba distribuirse en su conjunto bajo AGPL, sus restricciones propias requieren un permiso compatible. Esta revisión no determina que exista mera agregación ni incompatibilidad jurídica definitiva.

**Confirmación competente y puerta.** El propietario debe obtener criterio de asesoría competente y, si procede, confirmaciones escritas de Webflow/GSAP y MTG/UPF para el modo exacto de empaquetado y redistribución. Determinar derechos del producto y transitivas, alcance de fuente correspondiente y método de entrega, avisos y posibles excepciones o licencia alternativa. En ese corte se conservaba GSAP/Flip como candidato condicionado. El propietario lo descartó posteriormente mediante A07. Para publicar, 12.2 requiere resolver también Essentia.js tal como se distribuya, incluso sin GSAP. La paridad y las pruebas independientes pueden continuar.

**Alternativas para aprobación.** Anime.js con licencia MIT en el repositorio oficial, fijando una versión apta para el WebView mínimo y conservando avisos. FLIP propio con medición antes/después, inversión con transformaciones y transición local, con cancelación, reducción de movimiento y degradación instantánea. Ninguna alternativa se implementa en 0.1 y ambas conservan la revisión de Essentia.js. [Anime.js oficial](https://github.com/juliangarnier/anime).

## Decisiones posteriores al dictamen de 0.1

|ID|Decisión aprobada|
|---|---|
|A06|App gratuita. Desarrollo privado y repositorio público separado para versiones estables, APK, novedades, metadatos, licencias y fuente correspondiente. El propietario acepta facilitar el código requerido por AGPL.|
|A07|Descartar definitivamente GSAP y el plugin Flip. Adoptar Anime.js, FLIP propio y CSS. 3.2.2 es candidato, sujeto a validar licencia, tamaño, formato clásico y compatibilidad real. Mantener cuatro perfiles y once categorías independientes.|
|A08|Quitar de recientes detiene por completo. Silencio o volumen cero al pasar a fondo obligan a detener.|
|A09|Playlists con preestablecidos, selector libre y hexadecimal normalizado #RRGGBB, iconos cerrados, contraste accesible y Black & Mint global.|
|A10|El propietario puede conseguir tablet Android 7 y un Android reciente. Varias propuestas y selección previa a integrar cualquier logotipo.|
|A11|Actualizador nativo opcional y publicación exclusivamente autorizada. Se aprueba planificar cambios futuros de Actions y firma permanente si no se recupera una identidad original segura. La ejecución conserva sus puertas y permisos.|

## Riesgos y permisos de actualización

|ID|Riesgo|Control y responsable|
|---|---|---|
|B12 alto|Pérdida o exposición de claves privadas y escalada entre repositorios.|0.3 Sol. Custodia separada de APK, metadatos y publicación, recuperación externa probada y acceso mínimo. Permiso expreso para generar/provisionar claves, repositorios, secretos o workflow.|
|B13 alto|Metadatos manipulados, replay, publicación parcial o downgrade.|9.3 Sol y 12.2 Luna. Raíz de confianza, expiración, secuencia, versiones crecientes y activación posterior a activos completos. Seleccionar origen/CDN y validar algoritmo/implementación API 24.|
|B14 alto|Actualización o desinstalación con pérdida de repertorio.|9.3, 11.2 y 12.2. Flush, copia verificada, restauración comprobada y autorización separada de migración.|
|B15 medio|Red medida, restricciones del instalador y diferencias OEM.|9.3/9.4. Preferencia de datos móviles y confirmación del sistema probadas en el banco físico. Sin promesa de instalación silenciosa.|
|B16 medio|Planes GitHub o permisos insuficientes para protección y promoción entre repositorios.|0.2/0.3. Validar GitHub App o token granular, protección equivalente y disponibilidad. Bloquear promoción si falta control auditable.|

El propietario aún debe autorizar de forma individual acceso a APK históricos y candidato, recuperación o alta de identidad, creación/configuración de repositorios y secretos, cambios exactos de CI/firma, ensayos físicos y publicación por SHA. La integración de Anime.js queda condicionada a criterios de 07. Las propuestas de logo se someten a selección antes de editar activos. Ver [12](12-UPDATE-AND-DISTRIBUTION.md).

## Puertas abiertas después de 0.2

- **B17 alto.** Android Developer Verification puede afectar instalación y actualización directa en dispositivos certificados. Planificar distribución completa y verificar elegibilidad de paquete y clave antes de publicar en mercados aplicables. El alta y la prueba de posesión requieren permisos separados.
- **B18 alto.** GitHub Free privado carece de entornos protegidos. Mantener la firma del propietario en el equipo local y usar Actions para compilar sin clave. Exigir aprobación por candidato y permiso separado para publicar.
- **B19 alto.** Una clave de canal comprometida o la pérdida de quórum puede congelar la actualización. Separar autoridades, limitar vigencias y probar rotación, suspensión y recuperación en el motor. Ver el [dictamen 0.2](12-UPDATE-AND-DISTRIBUTION.md#dictamen-02--continuidad-y-plan-de-distribución).

## Decisión del propietario en 0.3

Compilación en Actions, firma local con apksigner y publicación separada. Copia portátil adicional por importación de la misma entrada. Recuperación en otro equipo pendiente. Consultar [operación privada](13-PRIVATE-CANDIDATE-OPERATIONS.md).

## A12 · Prioridad vigente aprobada por el propietario

Aplazar 0.3, 9.3 y 9.4. Volver temporalmente al workflow original de compilación y entrega manual sin habilitar distribución automática. Mantener evidencia del APK y de su firma, respaldo, restauración y continuidad de datos antes de autorizar entrega a usuarios. Si la firma es incompatible, retener entrega hasta aprobar y ensayar la migración. Mantener las obligaciones de Essentia.js y el alcance funcional y de compatibilidad aprobado en las demás fichas. Ver la modalidad manual de [12](12-UPDATE-AND-DISTRIBUTION.md).

## R1 · Decisiones y desviación documental · 2026-12-16

Las decisiones siguientes fueron comunicadas y autorizadas por el propietario para R1. No alteran el producto ni autorizan otras fases.

|ID|Decisión del propietario|Alcance y estado|
|---|---|---|
|A13|Mantener una cadena estricta de dependencias técnicas, sin saltar prerequisitos ni fichas.|La aceptación física se registra por separado y puede quedar pendiente mientras avance el trabajo técnico autorizado en orden. Una falla física posterior puede reabrir la fase.|
|A14|Resolver la selección del banco de timbres mediante escucha.|No aceptar timbres por una comparación numérica aislada. Escucha y aprobación del propietario siguen pendientes en la ficha correspondiente.|
|A15|Aceptar el riesgo npm identificado como limitado al árbol de desarrollo, sin actualizar Capacitor en R1.|No ejecutar una actualización automática de dependencias. Revaluar el riesgo en la ficha autorizada que corresponda.|
|A16|Mantener Deshacer con ventana de 15 segundos como limitación conocida bajo WCAG 2.2.1.|Registrar la limitación y no declarar conformidad integral de ese criterio por este control.|
|A17|El propietario informa que el Worker está desplegado.|La comprobación de que la ruta funcione queda para su ficha. Hacerla sin tráfico real al proveedor ni datos reales.|
|A18|Registrar el harness de roles Sol/Terra/Luna y las referencias DeepSeek 1017/1214; Qwen queda sin confirmar.|No inferir el modelo concreto desde el alias. Cada ejecución registra lo que el harness informe y deja explícita la incertidumbre.|
|A19|Al cerrar cada fase, después de revisión independiente favorable y aceptación expresa del propietario, commit y push ocurren juntos en un único acto autorizado.|El push a main/master dispara build-apk.yml y produce el APK del mismo SHA. Registrar SHA, run y artefacto. No hay commits automáticos ni push sin aceptación. La aceptación física es separada y una falla posterior puede reabrir la fase.|
|A20|Banco físico vigente: Samsung A70 con instalación limpia y datos sintéticos; emulador Android Studio en API 24/25 y versiones recientes; iPhone 14 Pro Max con Safari por IP local.|Pendientes: tablet Android 7 física y ruta de captura de audio por cable/interfaz. El emulador no sustituye la verificación física.|
|A21|Incluir como elementos estándar de cada ficha el mapa harness/rol/modelo y una cláusula contra la detención prematura.|La ficha identifica asignación y modelo confirmado/no confirmado. Ante un bloqueo local, se registra, se pregunta cuando haga falta y se continúa el trabajo independiente autorizado.|

### Desviación autorizada de revisión independiente

|Unidad|Acto documentado|Desviación observada|
|---|---|---|
|0.2|R1 registra la aceptación comunicada por el propietario; 10 le asigna fecha 2026-12-11.|El dictamen de 12, fechado el 2026-12-11, aún indica «en revisión» y solicita aprobación. Se deja visible la contradicción documental pendiente de reconciliar. No consta un dictamen independiente separado previo a la aceptación; no se fabrica un dictamen retroactivo.|
|1.1|Integración técnica autorizada por el propietario el 2026-12-13, registrada en 10.|No consta un dictamen independiente separado previo a esa integración. Se conserva el registro histórico; no se fabrica un dictamen retroactivo.|

La desviación queda asentada para reconciliar el historial. Las fichas siguientes usan la cadena A13 y la puerta de cierre A19; las aceptaciones y validaciones físicas siguen siendo estados separados.
