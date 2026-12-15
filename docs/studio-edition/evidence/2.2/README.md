# 2.2 · Navegación y transporte compacto

Base de trabajo: `a4db3d28003f8539ab2d81d2531655b829f4b801` con la implementación y revisión de 2.1 aplicadas en el árbol de trabajo. El [diff incremental](incremental.patch) parte de ese estado revisado, excluye esta carpeta de evidencias y no requiere incorporar otro cambio de 2.1.

| Área | Archivos | Responsabilidad |
|---|---|---|
| Rutas | `www/ui/navigation.js`, `www/app.js`, `www/bpm/detector.js` | Raíces, detalle, regresos explícitos y prioridad de Atrás. Historial propio solo en web, foco y anclas de lectura. El detector delega su regreso y conserva su ciclo existente de liberación. |
| Shell | `www/ui/shell.js`, `www/css/shell.css`, `www/index.html`, `www/style.css` | Cápsula Nunito/Lucide local con tres destinos. El compacto ocupa espacio propio y muestra título, BPM confirmado, estado y acceso al metrónomo. Animaciones visuales cancelables con el gestor existente. |
| Pruebas | `tests/2-2.test.js`, `tests/studio.browser.cjs` | Modelo de rutas, navegación real, teclado, gestos, pruebas adaptadas al nuevo espacio de la cápsula y capturas. |

**Flujo** · clic, Escape, Atrás web o Atrás Android → coordinador → ruta y foco → shell. Snapshot musical confirmado → Metrónomo y compacto. Detener → comando existente → snapshot confirmado. El desmontaje visual no participa en el comando.

## Rojo y verde

- [Rojo unitario](red.log). El módulo aún no existía. Se ejercitaron la vuelta desde Metrónomo a la playlist de origen, las raíces sin duplicados y la poda de un detalle borrado.
- [Rojo en Chromium sobre 2.1](browser-red.log). Atrás desde el detector no recuperó el disparador y el compacto no apareció.
- [Primera integración](chromium-first-integration.log). Detectó la llamada residual de Duplicar a un helper retirado, el movimiento de scroll al enfocar un control fuera de vista y el desfase físico al recuperar un detalle que exponía dos niveles. La suite final volvió a ejecutar las pruebas originales sin editar `tests/playlists.browser.cjs`.
- La prueba de navegación rápida reprodujo una diferencia de 21 px al reutilizar un control parcialmente visible como foco restaurado. El coordinador restaura el ancla y busca un control completamente visible cuando se vuelve a una posición de lectura sin foco guardado.

## Verificación

Windows, Chromium de Playwright revisión 1248 y WebKit revisión 2368. Servidor en loopback con rutas externas interceptadas y catálogo sintético. WebKit usó el ejecutable existente de la caché mediante el adaptador de pruebas de 2.1. En WebKit Windows se usó un adaptador de AudioContext para ejercer los estados del compacto, ya que esa compilación carece de ambas variantes del constructor. Chromium ejercitó Web Audio y el MP3 de 120 BPM sintético.

| Batería | Resultado |
|---|---|
| Q0 unitarios descubiertos | [81 aprobados](unitarios.log) con `node --test tests/*.test.js` |
| Q0 npm | [29 aprobados](npm-test.log) con `npm test` en copia aislada, por la generación de vendor |
| Q0, Q5 y Q15 Chromium | [58 aprobados](chromium-final.log) con ambas suites de navegador |
| Q0, Q5 y Q15 WebKit Windows | [56 aprobados y 2 omisiones](webkit-final.log) con ambas suites. Arrastre táctil CDP y decodificación MP3 |
| Q15 al 200 % de letra CSS | Incluido en ambos registros finales. [Rojo del desbordamiento](texto-200-red.log) |

Q5 cubrió retorno web al disparador y a una página previa, con una entrada por capa alcanzable. También cubrió apertura desde playlist vacía, detalle→carga→Atrás, ráfaga entre raíces, búsqueda y orden conservados, ancla de lista y simulación de Android con un listener y una llamada a minimizar. El compacto pasó la parada durante el mismo turno de una transición y dentro del diálogo sin cerrarlo. Las pruebas de 2.1 siguieron comprobando las generaciones y liberación de salida.

Q15 midió los once viewports del banco, incluido 568×320, sin recorte de los cinco controles nuevos ni desplazamiento horizontal de página. Los cinco controles del dock superan 48×48 CSS px. Se midió contraste del texto activo de navegación 11,46:1 e inactivo 7,86:1. El estado activo combina texto, fondo, indicador y `aria-current`. Se revisaron por teclado el orden, el nombre accesible, el foco visible y la restauración. Es una evaluación acotada a tres raíces, detector y modal con compacto. AccessLint no estaba disponible en la sesión. La comprobación automatizada se hizo con las aserciones de contraste, semántica, geometría y foco de Playwright. El tamaño heredado de algunos controles de Metrónomo y Biblioteca sigue por debajo de 48 px. Las vistas intervenidas no tienen un campo de notas de 500 caracteres.

| Tamaño | Chromium | WebKit |
|---|---|---|
| 320×568 | [PNG](chromium-320x568.png) | [PNG](webkit-320x568.png) |
| 390×844 | [PNG](chromium-390x844.png) | [PNG](webkit-390x844.png) |
| 768×1024 | [PNG](chromium-768x1024.png) | [PNG](webkit-768x1024.png) |
| 1024×768 | [PNG](chromium-1024x768.png) | [PNG](webkit-1024x768.png) |

Rendimiento local · los tres recursos nuevos agregan aproximadamente 5,6 kB gzip juntos, medidos con zlib sobre los archivos, y reutilizan las fuentes e iconos locales. El compacto permite partir palabras en la línea de estado cuando la letra CSS se duplica. La cápsula reserva espacio en el flujo. Las transiciones usan opacidad y desplazamiento, sin rehacer el diseño de la lista por fotograma. Las suites interceptaron peticiones externas. No se midieron Web Vitals de campo.

Pendientes · Android 7 y actual, Safari físico, TalkBack, VoiceOver, insets y teclado de sistema, giro en dispositivo, zoom del navegador y WCAG 2.2 completa. Siguen pendientes escucha, latencia y recuperación de 2.1. El tráfico de Sonovault se simuló y la evidencia de WebKit con AudioContext inyectado no acredita audio nativo.
