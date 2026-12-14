# Movimiento y respuesta táctil

Contrato único de ui/motion.js. `enabled(key)` consulta preferencias y restricción del sistema en cada ejecución. El motor musical y el modelo de datos funcionan igual con duración cero.

|Clave y control en Ajustes|Completo, duración inicial|Ligero|Mecanismo|
|---|---|---|---|
|screens · pantallas|260 ms|120 ms|CSS y Anime.js opcional sujeto a las puertas de 09 y 07 (candidato 3.2.2), fundido y 8 px de avance, solo opacidad en ligero|
|indicator · indicador de navegación|160 ms|0|transform del indicador, selección textual inmediata|
|detail · detalles|300 ms|120 ms|avance 12 px, regreso inverso|
|stagger · aparición de filas|25 ms entre inicios, 160 ms cada una|0|hasta 5 filas visibles en entrada, nunca al filtrar o hacer scroll|
|reorder · reordenar|200 ms|0|FLIP propio sobre filas afectadas|
|sheets · hojas|320 abrir, 240 cerrar|140/120 ms|translateY y opacidad del fondo|
|digits · números BPM|100 ms|0|fundir cifra anterior decorativa, valor real inmediato|
|micro · microinteracciones|100 ms pulsar, 160 seleccionar|100 ms|CSS opacity/transform|
|visualizer · análisis|ciclo 800 ms mientras ocupado|0|CSS de cuatro barras abstractas|
|stage · modo escenario|350 ms|140 ms|entrada y salida coordinadas|
|logo · marca de inicio|hasta 300 ms una vez|0|CSS solo durante carga real|

**Reducido** pone todo a cero. **Personalizado** aplica tiempos completos solo a claves true, semilla propuesta equivalente a las categorías habilitadas en Ligero. Guardar las once aunque cambie el perfil. Activar todas y Desactivar todas seleccionan Personalizado y escriben su mapa. Restaurar animaciones devuelve Ligero y su semilla, avisando que sustituye personalización. Cambiar de perfil por sí solo nunca borra el mapa. Si matchMedia de prefers-reduced-motion: reduce coincide, desactivar todo efecto opcional en JS y CSS y explicar el límite. Conservar preferencias elegidas para cuando deje de aplicar. Escuchar change o addListener antiguo. Sin API ofrecer control manual. Cristal y hápticos son independientes.

## API y propiedad

```text
motion.run({scope,key,nodes,commit,animate,settle}) -> {cancel(), finished}
motion.cancel(scope,reason) / motion.cancelAll(reason)
motion.refresh(preferences,systemReduce) / motion.dispose()
motion.flip({scope,rows,commit,resolveRows,settle})
```

1. Un trabajo por ámbito route, nav, sheet, rows:playlistId, digits, detector o boot. Un solo propietario de transform por nodo. Stage y detail sustituyen a screens, nunca se suman. Curvas de entrada desacelerada, salida acelerada y cambio de lugar simétrico. Sin rebote. Duraciones en milisegundos para CSS y Anime.js. Conservar cuatro perfiles y once categorías, incluida la degradación instantánea.
2. Al reemplazar, cancelar trabajo anterior, invalidar token, matar tween, timeline o transición FLIP, cancelar rAF y timeout, retirar listeners, clones y estilos propios. No borrar transform base del dial ni del gesto. settle idempotente deja posición final del estado ya confirmado y resuelve finished con done, cancelled o skipped. Nunca depender de onComplete para guardar, detener, enfocar o liberar inert.
3. Leer geometría en lote cuando haga falta, ejecutar commit una vez, actualizar interacción y accesibilidad de inmediato. Saliente decorativo sin foco, sin eventos y sin IDs duplicados. Sin librería, reducción activa, nodos retirados o excepción visual, saltar directamente a settle. No repetir commit si falla animate. Si commit falla, abortar visual y mostrar error de dominio. CSS usa clases por categoría, transición con propiedades explícitas y limpieza al cancelar incluso sin transitionend.
4. Cambio de orientación, ocultación, desmontaje, cambio de perfil o de restricción cancela e instala estado final. Al volver medir otra vez. Un resize del teclado reajusta altura sin cerrar formulario. Ningún loop visual oculto. Si el usuario pide reducción a mitad de hoja queda abierta y operable si ya abrió. Cancelar antes de repintados externos.
5. El pulso esencial actualiza inmediatamente segmentos y estado confirmado, sin cola de anuncios para cada beat. El aro puede variar opacidad local levemente en micro ≤100 ms, sin flashes de alto contraste ni pantalla completa. Al girar, entrada manual y TAP, mostrar cifra correcta de inmediato sin interpolar BPM ficticios. Para análisis de más de 5 s detener barras decorativas a los 5 s y conservar mensaje y Cancelar. No reproducir el logo al navegar.

## FLIP propio y arrastre

Un identificador efímero por **aparición**, generado al materializar detalle y movido junto a la fila. Nunca usar solo songId ni índice como data-flip-id. Con flechas, cancelar transición pendiente, medir rectángulos iniciales de filas visibles afectadas, ejecutar movePlaylistSong y guardar una vez, recuperar nodos por clave, restaurar scroll/foco y medir rectángulos finales en coordenadas compatibles. Aplicar la transformación inversa en una capa propia y animarla hasta identidad, con limpieza idempotente. No medir el documento completo. Si la fila salió del viewport, finalizar sin forzar scroll extra.

Con arrastre, playlist-drag ya mueve el DOM antes del commit. No medir una vez soltado esperando hallar el estado inicial. Usar la última posición del clon al soltar como origen de la fila que se asienta, retirar clon antes de enfocar y animar el nodo final desde ese rectángulo. Para el resto conservar la vista previa ya ordenada. No aplicar FLIP sobre filas usadas por placePreview durante el gesto. Cancelación revierte solo la vista previa sin persistir, animar ni vibrar. Al empezar otro gesto terminar transformaciones previas antes de medir.

## Hápticos y coste

`feedback.emit(kind,value?)` comprueba habilitación, visibilidad, soporte y ausencia de solicitud pendiente. Dial solo al cambiar BPM entero con reloj monotónico y mínimo 80 ms entre impactos suaves, sin ráfaga al soltar. Una selección por cambio efectivo, una confirmación tras guardar, una al completar reordenamiento. TAP conserva respuesta opcional al toque humano. Nunca desde evento beat. Impact Light o selección y confirmación success con plugin 6. Si falta, omitir o usar vibración breve soportada tras gesto, nunca ambas. Errores absorbidos sin bloquear ni reintentar en bucle.

Medir con [07](07-QA-AND-COMPATIBILITY.md). Ante caídas desactivar primero stagger, luego visualizador, FLIP y cristal por separado en diagnóstico. No sobrescribir perfil del usuario por una muestra lenta. Aislar glass, no animar filter, blur, altura de lista ni sombras. Validar limpieza con navegación rápida, 50 aperturas, rotación a mitad de gesto y Anime.js ausente.
