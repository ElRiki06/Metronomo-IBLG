# Revisión independiente de 2.3 · Hojas

Base a4db3d2 con 2.2 integrada en el árbol. La comparación usa la entrega incremental de Luna en las visualizaciones de la sesión. Los hunks de Luna coinciden con las copias de entrada de los archivos revisados.

## Hallazgos confirmados

| Gravedad | Rojo sobre la entrega | Verde |
|---|---|---|
| Alta | Cerrar y reabrir el diálogo en el mismo turno destruía la hoja sucesora y su borrador al llegar close. El manejador actuaba sobre el registro vigente sin comprobar el estado nativo. | El evento atrasado deja abierta la sucesora. Un cierre nativo efectivo limpia el borrador y devuelve foco al disparador. |
| Alta | Abrir Editar durante un arrastre del menú y soltar cerraba el formulario. La última suelta seguía vinculada al gesto anterior. | El reemplazo cancela el gesto antes de montar el nuevo formulario. Soltar mantiene la hoja y el título del borrador. |
| Alta | Sin inset, el fallback de 568 × 320 quedaba entre y=320 e y=640. | Los lados explícitos dejan la hoja entre y=0 e y=320. En el fallback conjunto, el nombre accesible se resuelve, el foco externo se redirige y Escape vuelve al disparador. |
| Media | Expandir dejaba el panel en 591 px al confirmar el nivel, animando después height hasta 793 px. | La altura final se aplica en la confirmación. La transición solo usa transform, con una lectura del borde superior a cada lado del cambio y sin animar la propiedad de altura. |

[Rojo de cierre, arrastre y fallback](review-red.log) · [Rojo de expansión](review-motion-red.log) · [Verde focalizado](review-green-final.log) · [Delta respecto a Luna](review-delta.patch).

La primera matriz detectó una carrera en la prueba nueva de cierre efectivo de Chromium. El foco nativo podía volver antes de que se entregara el evento close y se desmontara el campo. La prueba ahora espera también a que el campo se retire. La aserción y el comportamiento de producto se conservaron.

## Verificación

| Ejecución | Aprobadas | Fallos | Omitidas |
|---|---:|---:|---:|
| Q0 · unitarios descubiertos | 89 | 0 | 0 |
| Q0/Q5/Q6/Q13 y regresiones Q2/Q8/Q15 · Chromium Windows | 74 | 0 | 0 |
| Q0/Q5/Q6/Q13 y regresiones Q2/Q8/Q15 · WebKit Windows | 72 | 0 | 2 |

[Unitarios](review-unitarios-final.log) · [Chromium](review-chromium-final.log) · [WebKit](review-webkit-final.log) · [Focalizados Chromium](review-chromium-focused.log) · [Focalizados WebKit](review-webkit-focused.log).

- Comandos: node --test "tests/*.test.js" y node --test tests/playlists.browser.cjs tests/studio.browser.cjs por motor. Se usaron navegadores disponibles, 127.0.0.1, Service Workers bloqueados y catálogo sintético. ffmpeg generó un MP3 de 120 BPM que ejecutó Chromium. WebKit Windows 2368 omitió el arrastre dependiente de CDP y la prueba MP3, igual que el banco anterior. Se ejercitó la degradación sin Web Audio nativo en WebKit.
- Q5/Q6/Q13 y regresiones. Se volvieron a ejecutar Atrás web y Android simulado, Escape, reemplazo, fondo protegido para confirmación, retorno de foco, selección filtrada, arrastre, orden, apariciones repetidas y persistencia. La cancelación se verificó sin cambiar el respaldo. La cuota conserva el borrador y Detener mantiene la hoja abierta. Se revisó el doble manejo de fondo: el gestor descarta primero y el adaptador comprueba si queda una hoja abierta. Los casos ejecutados cubrieron una sola acción y preservaron el borrador de confirmación.
- Accesibilidad. Muestreo acotado a formulario, selector, menú y confirmación. Rol y nombre, aislamiento, Tab, Shift+Tab y regreso de foco se inspeccionaron con el arnés. El fallback suprimió showModal, inert, VisualViewport y Web Animations, y quitó inset del CSS servido. Q15 cubrió orientación horizontal, tamaños existentes, y los tres botones con letra ampliada y viewport visible simulado de 190 px. El contraste y la geometría corresponden a los estados medidos. AccessLint no estaba disponible. Navegación con lector de pantalla, zoom real, teclado IME y conformidad WCAG quedan sin determinar.
- Rendimiento y seguridad. Se verificaron la altura durante la transición, la propiedad animada y la retirada del clon decorativo. También se revisó la limpieza de rAF, listeners y estilos al reemplazar. Quedan sin medir compositor y Web Vitals. La inspección pasiva del delta cubrió los puntos de montaje HTML y las copias decorativas con textContent. No se confirmó un hallazgo de seguridad en el delta.
- Modern Web Guidance devolvió ENOTCACHED en modo offline. El estándar HTML define que close se encola después de actualizar el estado abierto, lo que permite comprobar el estado de la superficie al recibir el evento. [HTML Standard, dialog](https://html.spec.whatwg.org/multipage/interactive-elements.html#the-dialog-element).

Dictamen favorable para el corte de escritorio comprobado. Permanecen pendientes Android 7 y actual, WebView físico, Safari físico, TalkBack, VoiceOver, teclado IME, zoom, giro y validación táctil, además de la aceptación del propietario.
