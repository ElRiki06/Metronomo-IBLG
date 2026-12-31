# Revisión independiente de 3.1 · Dial accesible

Base `4297ff6`. El rojo se ejecutó sobre la implementación recibida, con las pruebas de revisión añadidas. El parche incremental compara el resultado con esa entrega.

## Dictamen por gravedad

| Gravedad | Evidencia y resultado |
|---|---|
| Media · corregida | Si la sesión publicaba 140 y luego 100 entre dos muestras, el gesto solo leía el 100 final. Seguía acumulando la fracción anterior y adelantaba el cambio a 101. El render ahora reancla el acumulador al recibir el cambio externo y espera una nueva muestra angular para fijar la referencia. |
| Alta y crítica | La revisión de la ficha y los escenarios ejecutados no confirmaron defectos de estas gravedades. |
| Pendiente de evidencia física | Arrastre y giro en WebView de Android 7 y actual y en Safari, pellizco, TalkBack, VoiceOver, sensación y espaciado de vibración. Se mantiene pendiente la aceptación del propietario. |

Rojo en Chromium `100 → 140 → 101 → 101 → 102`. Verde en ambos motores `100 → 140 → 100 → 100 → 101`. El único cambio de producto está en `www/ui/dial.js`. El resto del delta añade comprobaciones en `tests/studio.browser.cjs` y actualiza el progreso. [Rojo](review-red.txt) · [Verde Chromium](chromium-focused.txt) · [Verde WebKit](webkit-focused.txt) · [Diff incremental](review-delta.patch).

## Resultados automatizados

| Ejecución en Windows | Aprobadas | Fallos | Omitidas |
|---|---:|---:|---:|
| Q0 · unitarios descubiertos | 91 | 0 | 0 |
| Q0 y regresiones · Chromium 156 | 82 | 0 | 0 |
| Q0 y regresiones · WebKit 2368 | 79 | 0 | 3 |
| Pasada final focalizada · Chromium 156 | 17 | 0 | 0 |
| Pasada final focalizada · WebKit 2368 | 16 | 0 | 1 |

[Unitarios](unitarios.txt) · [Matriz Chromium](chromium.txt) · [Matriz WebKit](webkit.txt). La matriz se ejecutó con el arreglo y la pasada focalizada añadió las comprobaciones de muestras coalescentes, TAP táctil y ajuste durante reproducción. Se conservaron las aserciones previas. Los recuentos de ambas pasadas se solapan.

- **Q7.** Ratón del navegador en ambos motores. Cruce de ±180°, reanclaje al salir del centro y cancelación de giro con traza `100 → 101 → 101 → 104 → 104`. Los casos por eventos sintéticos cubren vuelta de 120 BPM, inversión en el tope, segundo dedo, pérdida de captura, cancelación, fallback Touch Events y agrupación de muestras. El fallback de ratón se ejercitó mediante entrada de navegador. La trayectoria coalescente de media vuelta lleva 100 a 160 BPM y sincroniza cifra, ARIA, arco y escala.
- **Entrada táctil de navegador.** Chromium CDP movió un punto por el anillo y confirmó eventos confiables, captura y suelta, `100 → 90` BPM, sin desplazamiento. Otro gesto desde el centro desplazó el contenido sin alterar el BPM. Chromium y WebKit enviaron dos toques confiables a TAP, sin mousedown, y produjeron 120 BPM a 500 ms. El arnés instalado solo ofrece toque discreto en WebKit y omite el arrastre CDP de dial y playlists. [Sondeo táctil de Chromium](touch-initial.txt).
- **Q4.** Los unitarios cubren 50 ciclos, retirada de nodos, cambio de visibilidad y orientación, temporizadores obsoletos y liberación de recursos. El navegador cubre cuatro perfiles, reducción del sistema, restauración FLIP y hápticos con adaptador falso, cambios efectivos y separación mínima de 80 ms. Se comprobó cero impacto en 30 y 300 BPM ante intentos de rebasarlos. Los puntos porcentuales exactos 0/50/99% de todas las animaciones y la comparación física siguen pendientes.
- **Regresiones Q2 y Q8.** Respaldo histórico, cuota, guardado de cambios pendientes, persistencia normal y aislamiento del catálogo. Se comprobó inicio, parada, reanudación pendiente, cambio de compás y ajuste durante marcha en Chromium. Chromium ejecutó el detector con un MP3 de pulsos a 120 BPM generado localmente. WebKit Windows carece de AudioContext y webkitAudioContext, por lo que se comprobó el error explícito del transporte y se omitió el caso del MP3. Las pruebas en ambos motores cubren navegación, regreso de foco y estado de transporte con reloj o adaptador falso cuando corresponde.
- **Accesibilidad del metrónomo.** Se inspeccionó el control y sus alternativas en el único estado estructural del dial, incluida la vista a 320 px. El árbol expone un slider Tempo y botones separados de pasos y entrada manual. En ambos motores se comprobó teclado, foco visible y sincronización del valor. axe-core 4.12.1 devolvió 0 infracciones, 13 aprobaciones y 1 regla sin resolver en tres nodos. La inspección de colores sólidos sobre el centro SVG arroja 18.81:1 para la cifra, 8.59:1 para la unidad y 12.53:1 para el nombre. AccessLint no estaba disponible. La cobertura corresponde al control y deja por determinar la conformidad integral y el comportamiento con lectores táctiles. [Árbol accesible](agent-browser-ax.txt) · [Escaneo del dial](agent-browser-a11y.txt) · [Patrón de slider WAI-ARIA](https://www.w3.org/WAI/ARIA/apg/patterns/slider/).
- **Rendimiento.** La corrección agrega comprobaciones y asignaciones sobre el estado existente. La geometría del dial se lee al comenzar el gesto. El cambio no introduce mediciones de layout, animaciones ni trabajo de arranque. No se midieron Web Vitals ni coste en compositor. [Reglas de touch-action](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action).

## Comandos y límites de entorno

- `node --test --test-reporter=spec "tests/*.test.js"` incluyó toda la lista fija de `npm test` y los unitarios nuevos. Se omitió el envoltorio de npm porque copia y reescribe los activos de vendor, fuera del permiso de la ficha. Backend carecía de sus dependencias locales y se excluyó.
- `node --test tests/playlists.browser.cjs tests/studio.browser.cjs` en Chromium. En WebKit se cargaron los dos mismos archivos con `require` desde un proceso Node aislado y se eligió el ejecutable local 2368 mediante el ajuste efímero descrito en Q0. La pasada focalizada usó `--test-name-pattern '3.1|Q8|hápticos|FLIP reemplaza'`. El runner de Playwright se cargó desde la instalación existente. La CLI pedía un Chromium distinto del instalado. Las suites usaron solo loopback, bloquearon destinos externos y emplearon datos sintéticos.
- El primer arranque de Chromium dentro del sandbox devolvió `ERR_NETWORK_ACCESS_DENIED` al abrir loopback. Las ejecuciones con acceso autorizado a loopback produjeron los resultados adjuntos. La consulta offline de Modern Web Guidance devolvió `ENOTCACHED`. Se consultaron MDN y WAI-ARIA sin instalar dependencias.
- `git diff --check` y `git diff --cached --check` verificaron los cambios. El trabajo queda en el árbol local, sin staging, commit, push, APK ni avance a 3.2.
