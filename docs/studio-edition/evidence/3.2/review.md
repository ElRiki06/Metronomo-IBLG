# Revisión independiente de 3.2 · Pantalla del metrónomo

Base de la ficha `4297ff6` con la revisión de 3.1 integrada. Se cotejaron la ficha, los contratos M1 y A1, los planos Black & Mint, el contrato de movimiento, Q0/Q7/Q8/Q15, QA.md y el parche del agente anterior. El parche de la entrega era reversible en el árbol recibido. El parche de esta revisión compara con la entrega de 3.2 y excluye Markdown. [Diff incremental](review-delta.patch).

## Dictamen por gravedad

| Gravedad | Rojo sobre 3.2 | Verde de la revisión |
|---|---|---|
| Media · pulso repetido | En un compás de un tiempo, el primer pulso dejaba el único segmento permanentemente marcado. El retorno por identidad del nodo omitía toda señal a partir del segundo pulso. | Dos pulsos consecutivos producen dos marcas. El contorno conserva la posición y marca la llegada durante 100 ms por un cambio local de contorno, sin interpolación ni dependencia de movimiento. Los compases de 3, 4 y 12 recorren cada segmento, vuelven al acento y limpian la selección al parar. |
| Media · reflujo | A 320 px y con el texto duplicado, Iniciar tenía 140 px de contenido para 132 px disponibles. Ampliar solo ese botón desplazaba el desborde a TAP, con 119 px para 110 px. | Los mínimos relativos a la tipografía permiten que ambos controles pasen a filas separadas cuando hace falta. Las pruebas conservan el área individual y el centro pulsable. El sondeo en una canción intermedia comprobó Anterior y Siguiente de 48 × 48 px y Parar operable con Espacio al 200 %. |
| Baja · ciclo de vida visual | Al navegar, la vista se ocultaba con una cifra saliente aún activa. El nodo seguía conectado y no activaba la limpieza al desmontar. | Salir del metrónomo cancela el trabajo y libera su callback. Los cambios rápidos preservan la cifra nueva. Cambiar el perfil y carecer de Web Animations deja la cifra inmediata y la capa decorativa vacía. |

[Rojo inicial](review-red.txt) · [Rojo de reflujo en WebKit](webkit-reflow-red.txt) · [Controles activos al 200 %](active-geometry-final.txt). El parche modifica la vista, su CSS, la notificación de cambio de ruta y las pruebas. Las comprobaciones previas permanecen en la suite.

Dictamen favorable para la cobertura web ejecutable, con la limitación multimedia de WebKit Windows y la validación física pendientes. La revisión no confirmó hallazgos de gravedad alta o crítica en el alcance de 3.2.

## Resultados sobre el código final

| Ejecución | Aprobadas | Fallos | Omitidas |
|---|---:|---:|---:|
| Q0 · unitarios | 91 | 0 | 0 |
| Chromium 156, con MP3 | 92 | 0 | 0 |
| WebKit Windows 2368, con MP3 | 88 | 2 | 2 |
| WebKit Windows 2368, repetición aislada | 89 | 0 | 3 |

[Log Chromium](chromium-final.txt) · [WebKit con MP3](webkit-final.txt) · [Repetición WebKit](webkit-compatible.txt). Las dos omisiones comunes de WebKit corresponden a los arrastres CDP de dial y playlists. La tercera de la repetición corresponde al MP3. El sondeo de controles activos y los cinco casos de revisión pasaron en ambos motores.

## Ejecución reproducible

- `node --test --test-reporter=spec "tests/*.test.js"` incluye los archivos de la lista fija de npm y todos los unitarios descubiertos. El envoltorio `npm test` reescribe los activos de vendor y quedó fuera del permiso de escritura. [Unitarios](unitarios.txt).
- `node --test tests/studio.browser.cjs tests/playlists.browser.cjs` en Chromium con `SETLIST_MP3` apuntando al MP3 sintético de la entrega. WebKit Windows 2368 ejecutó ambos archivos y el mismo MP3 en un proceso Node con el binario local seleccionado. También se repitió WebKit de forma aislada mediante `node --require <webkit-local.cjs> --test --test-concurrency=1 tests/studio.browser.cjs tests/playlists.browser.cjs`, con el MP3 omitido solo en esa repetición. [Lanzador WebKit](webkit-local.cjs).
- El primer mínimo de ancho aplicado solo al control principal hizo desbordar TAP en ambas matrices de desarrollo. El resultado final usa mínimos para ambos botones. [Matriz intermedia Chromium](chromium.txt) · [Matriz intermedia WebKit](webkit.txt).
- La pasada WebKit con MP3 agotó 30 s esperando el resultado del detector. También agotó el plazo de 1,6 s esperando que Playlists se estabilizara después de cargar desde Biblioteca. Esa misma regresión pasó en la repetición aislada sin cambios de producto ni de prueba. [WebKit con MP3](webkit-final.txt) · [WebKit aislado](webkit-compatible.txt).
- `git diff --check`, `git diff --cached --check` y `git apply --reverse --check <review-delta.patch>`. Sin staging, commits, push o APK.

## Cobertura

- **Q0 y Q7.** Descubrimiento de unitarios y ambas suites web. El dial conservó recorrido, desplazamiento desde el centro, reanclaje, límites, captura y cancelación, teclado, rueda, TAP y restauración de BPM. El arrastre táctil de Chromium usa entrada del navegador. En WebKit se ejecutan el ratón, el toque discreto de TAP y los casos de Pointer Events y fallback instrumentados. El enlace de descarga conserva destino, posición final y aislamiento de la pestaña.
- **Q8.** El transporte vigente aplica la última solicitud admitida al compás correspondiente. Las pruebas cubren cambios solicitados y efectivos, Stop prioritario, reanudación rechazada, ACK y callbacks tardíos, reinicio, configuración obsoleta, silencio y pulsos con el reloj controlado. Chromium también ejecutó la rama de Web Audio disponible y el MP3 sintético. WebKit verificó la degradación sin AudioContext y reprodujo el agotamiento del plazo del detector con ese mismo MP3. La revisión mantuvo la autoridad de audio existente.
- **Q15.** El parche recibido sustituye las comparaciones exactas del dial, pasos, pulsos y transporte contra el diseño anterior porque cambió su composición. Se conservaron geometría de cápsula, detección de desbordes y alcance de controles. Se reforzó el reemplazo con comprobación por objetivo individual en todos los tamaños del arnés y un sondeo con navegación de playlist y Parar al 200 %. Las hojas se probaron con foco y parada, teclado visible simulado y motor alternativo sin dialog. El cambio de tamaño de tipografía se hizo en CSS dentro del navegador.
- **Accesibilidad y contraste.** El árbol ofrece el dial, la entrada manual, los ajustes, el transporte y el enlace con nombres. El escaneo acotado a Metrónomo dio 0 infracciones, 20 reglas aprobadas y 1 comprobación inconclusa en 4 nodos. Se midieron los pares sólidos de la cifra, unidad y nombre contra el centro del SVG con relaciones 18,81:1, 8,59:1 y 12,53:1. El símbolo de entrada manual quedó sobre la superficie elevada a 10,34:1. Se verificaron teclado, foco visible y alcance de Parar. El alcance del escaneo deja pendiente la conformidad integral. [Árbol](ax.txt) · [Escaneo](axe.txt) · [Colores computados](colors.txt).
- **Black & Mint y rendimiento.** Se contrastaron las capturas estáticas con la entrega y se inspeccionaron 320 × 568 y 768 × 1024. Siete de ocho PNG estáticos coincidieron byte por byte. La captura Chromium de 768 × 1024 dio 111,86 dB de PSNR frente a la entrega. La señal de llegada es local a un segmento, con un temporizador visual cancelable. El sondeo de escritorio registró LCP de 104 ms y CLS de 0, sin muestra de INP. [Comparación visual](screenshot-comparison.txt) · [Sondeo](vitals.txt).
- **Seguridad y compatibilidad.** Proyección de títulos y valores mediante `textContent`, JavaScript clásico, rutas externas bloqueadas en pruebas, enlace externo con `noopener noreferrer`. No se detectó un hallazgo de seguridad en el delta revisado. SmartUI se aplicó con pares de capturas y comparación local, sin subir al servicio externo. Modern Web Guidance devolvió `ENOTCACHED` en modo offline.

## Capturas del código final

| Vista | Chromium | WebKit |
|---|---|---|
| 30 BPM a 320 × 568 | [Captura](chromium-final/chromium-320x568-30.png) | [Captura](webkit-final/webkit-320x568-30.png) |
| 100 BPM a 844 × 390 | [Captura](chromium-final/chromium-844x390-100.png) | [Captura](webkit-final/webkit-844x390-100.png) |
| 300 BPM a 768 × 1024 | [Captura](chromium-final/chromium-768x1024-300.png) | [Captura](webkit-final/webkit-768x1024-300.png) |
| Reproduciendo a 390 × 844 | [Captura](chromium-final/chromium-390x844-reproduciendo.png) | Verificación con reloj controlado y degradación de Web Audio |

## Verificación física pendiente

Android 7 y actual con WebView instalado, Safari físico, giro e insets reales, zoom del navegador, teclado IME, TalkBack, VoiceOver y reproducción acústica. El propietario conserva la aceptación definitiva. La revisión queda local y se detiene en 3.2.
