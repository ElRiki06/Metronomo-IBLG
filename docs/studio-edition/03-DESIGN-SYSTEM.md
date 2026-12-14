# Sistema visual · Black & Mint

Dirección aprobada, instrumento de precisión en entorno oscuro. El ritmo se reconoce por la misma marca radial larga que inicia el arco, identifica el primer tiempo y distingue el isotipo. Reservar el mayor contraste cromático para la acción de transporte y la posición activa. Listas sobre un plano continuo. Evitar portadas, brillos, degradados, pastillas ornamentales y tarjetas anidadas.

## Tokens en tres capas

|Primitivo|Semántico|Uso de componente|
|---|---|---|
|--black #050606|--canvas|Fondo, texto sobre botones sólidos|
|--ink-1 #101413|--surface|Dial y pistas de controles|
|--ink-2 #191F1C|--raised|Hoja, cápsula, menú|
|--mint-1 #50E3B2|--action|--play-bg, arco y selección|
|--mint-2 #8AF5D0|--focus|--focus-ring, énfasis de pulsos|
|--white #F4F7F5|--text|BPM y títulos|
|--gray #A1ABA6|--muted|Artista, etiquetas y límites esenciales|
|--line-1 #2A332E|--divider|Separación decorativa|
|--rose #FF647C|--danger|Errores y confirmar eliminación|

Declarar hex una vez en :root, alias por var() y tokens de componente locales. Durante migración redirigir --bg, --s1, --s2, --tx, --mu, --ac, --ac2 y --line. Con luminancia sRGB sobre raised, texto 15,52:1, secundario 7,09:1, acción 10,34:1, peligro 5,87:1, divisor 1,28:1. Por ello bordes funcionales en muted y foco 3 px mint-2 desplazado 2 px sobre base negra. Texto negro sobre mint 12,53:1. Medir composición real sobre cristal, 4,5:1 texto normal y 3:1 grande o gráfico esencial.

- Nunito normal local 500, 700 y 800, font-display swap, fallback system-ui y sans-serif. BPM 88/96 a 112/116 px 800, título 28/34 800, sección 20/26 700, botón 16/20 o 15/20 700, cuerpo 15/22 500, metadatos 13/18 o 12/16 500. Usar rem equivalentes a base 16. Entradas 16 px mínimo. Aplicar tabular-nums si el archivo lo admite, comprobar 111 frente a 288 y reservar ancho para tres cifras incluso sin tnum.
- Espacios 4, 8, 12, 16, 20, 24 y 32 px. Radios 14 en controles, 16 en fila elevada, 20 en hojas y tarjetas. Círculo y cápsula geométricos. Iconos 20 y 24 con trazo 2 en viewBox 24, 32 en transporte grande. Objetivo táctil ≥48 × 48 CSS px sin solapamiento. Mantener foco :focus general, refinar :focus-visible si disponible.
- Glass estático opcional sobre base opaca. Solo una capa con blur 8 px, fondo equivalente a elevated al 94%, borde discreto. Si falta soporte, baja fluidez o preferencia apagada, 100% opaco. No blur animado, filtros sobre listas, sombra por fila ni will-change permanente. Comprobar -webkit-backdrop-filter y versión estándar.

## Marca y componentes

Propuesta para aprobación, silueta circular abierta con una marca larga inclinada en el primer tiempo y tres cortas que se distingan a 24 px. Logotipo con nombre completo alineado a la altura óptica, variante a una tinta y positivo menta. Probar reconocimiento sin texto a 16/24/48, evitar parecido a botón de encendido. Entregar SVG maestro, isotipo, lockup, licencias, PNG legacy mdpi a xxxhdpi, variantes redondas, fondo y primer plano adaptativos v26 y monocromático v33. Capas 108 dp, motivo crítico dentro del círculo central de 66 dp. Ver [guía de iconos](https://developer.android.com/develop/ui/compose/system/icon_design_adaptive). Validar máscaras, arranque frío y caliente, splash del SO y paso sin destello al fondo web. Solo un gesto de marca durante carga real. No generar activos antes de autorización.

|Pieza|Contrato visual y accesible|
|---|---|
|Botón|Principal sólido, secundario en superficie, peligro con verbo explícito. Press cambia opacidad sin mover caja, hover solo puntero fino, disabled nativo y motivo adyacente. Ocupado anuncia estado y evita doble envío. Detener con cuadrado y texto, disponible sin gesto largo.|
|Iconos|SVG Lucide de lista cerrada, currentColor, aria-hidden y focusable=false. Botón solo icono con nombre contextual. Ejemplos music, library, list-music, settings, play, square, skip-forward, grip-vertical. Confirmar existencia en paquete. Símbolos aritméticos como operación textual o SVG plus/minus, nunca glifos como iconos.|
|Cápsula y compacto|Tres botones flex equivalentes con texto siempre visible y aria-current. Alto mínimo 64, margen 12 y área segura inferior. Indicador bajo activo. Encima, fila de 56 ampliable, título/BPM/estado accionables y Detener separado. Integrar Deshacer en otra fila de flujo. Sin cubrir última fila.|
|Campo y selector|Etiqueta persistente, ayuda y error enlazados, aria-invalid al fallar, foco primer error. Radio nativo en segmentos, checkbox o switch etiquetado, valores y estados expresados en texto. Toast role=status, error urgente role=alert sin duplicar anuncio.|
|Fila|Título y metadato alineados al inicio, BPM al final, menú hermano, nunca botón anidado. Altura mínima 60, crecer con texto. Cargada usa marca, texto y aria-current. Sin depender solo de color.|

## Planos por pantalla

```text
Compacto                         Escenario con ancho suficiente
Canción                 Ajustes  Salir          Bloquear    03 de 18
Artista / posición               Canción actual   | Repertorio
         arco                    128 BPM          | 02  Intro       84
       128 BPM                   pulsos           | 03  Actual     128
          tempo                  Detener          | 04  Siguiente  105
 -5  -1  escribir  +1  +5         Anterior Siguiente| lista con scroll
 pulsos · compás · sonido        Próxima canción  |
 TAP              Iniciar
 Detector       Escenario
 Guardar · Descargar música
 navegación
```

1. **Metrónomo.** Centrar instrumento, título y cifra. Anillo SVG con 24 marcas alternadas, testigo fijo, escala rotatoria 3°/BPM y arco independiente normalizado (bpm−30)/270 sobre 270° con hueco inferior. No reiniciar arco en cada vuelta. Botones de paso y entrada manual separados del slider accesible. 1–12 segmentos horizontales con forma de acento y posición actual, no destello de pantalla. Transporte mínimo 64 alto. En altura corta situar acciones junto al dial o antes del scroll secundario.
2. **Escenario.** Prioridad al BPM, transporte fijo en su panel y nombre con salto de línea. Pulsos de al menos 12 px de alto, acciones ≥56. Posición n de N y próxima como botón que aplica la misma orden que Siguiente. Sin siguiente, texto «Fin del repertorio». Lista completa con scroll propio, sin edición. Bloqueo oculta o deshabilita ajustes accidentales, mantiene desbloquear, salir, transporte y navegación musical. Sin lista, conservar tempo y mostrar «Elegir playlist» que lleva al índice. Al cargar desde ese recorrido volver a Escenario. Sin canción vigente, «Tempo libre». Ver reglas de retirada en 05.
3. **Biblioteca.** Título y acciones Respaldo y Canción se reacomodan, búsqueda y orden etiquetado. Lista compacta sin portadas. Vacío de alta frente a cero coincidencias. Mantener todos los menús, formularios, límites, carga, copia, importación y confirmación de borrado con efecto sobre listas explícito.
4. **Playlists.** Tarjetas verticales, icono arriba, nombre y recuento/rango debajo, orden de lectura por filas. Una columna estrecha, añadir columnas cuando quepan ≥156 px por tarjeta más separación. En detalle título y menú, cargar desde inicio, agregar, editar/listo. En edición separar controles del título si estrecho. Personalizar en menú con muestra, radios con nombre y marca, Guardar/Cancelar. Tokens permitidos en 05. Conservar CTA único de cada vacío y selector buscable con contador y confirmación fija.
5. **Detector.** Encabezado con regreso y grupo Fuente del tempo. Archivo local con nombre, tamaño, límites y cambiar, o URL con ayuda y acción. Ocupado con Cancelar y barras abstractas decorativas detenibles. Error conserva posibilidad de reintento. Resultado cifra, tempo, archivo o pista y artista disponibles, mitad/doble, usar y repetir. Mantener avisos de temporalidad y rutas sin pulso, sin dato, sin soporte y cambio a MP3. No inventar metadatos.
6. **Ajustes.** Diez grupos de 00 en página, títulos navegables, filas con valor actual. Mostrar patrón de longitud elegida, botones numerados aria-pressed que indiquen acento, volumen y silencio diferenciados. Explicar ajustes no disponibles y reducción del sistema. Personalizado despliega once controles. Acerca de presenta versión Android mediante App.getInfo si procede y avisos completos accesibles sin red.

## Dial preciso

Control enfocable con role=slider, aria-label «Tempo», aria-valuemin=30, aria-valuemax=300, aria-valuenow entero y aria-valuetext con BPM. Mantener entrada y botones fuera del slider. Flechas arriba/derecha +1, abajo/izquierda −1, PageUp/PageDown ±5, Home/End límites. Prevenir scroll solo al gestionar esas teclas y al usar rueda sobre el instrumento. [Patrón WAI-ARIA](https://www.w3.org/WAI/ARIA/apg/patterns/slider/).

Capturar un puntero primario y medir centro una vez al bajar. touch-action:none solo en el anillo. Al entrar al 25% interior del radio suspender y volver a anclar al salir. Acumular fracciones sin redondear hasta publicar. Un segundo puntero, blur, resize, cambio de ruta, pointercancel o pérdida de captura terminan sin deshacer BPM ya aplicado. Sin Pointer Events usar el identificador de touch original y ratón, evitando click duplicado.

```text
down: last = atan2(y-cy,x-cx) en grados, acc = bpm
move: a = ángulo actual
      delta = ((a - last + 540) % 360) - 180
      last = a
      si abs(delta) == 180 ignorar muestra ambigua
      acc = clamp(acc + delta/3, 30, 300)
      si round(acc) cambia, setTempo(round(acc), "dial")
up: liberar captura y confirmar último valor pendiente
```

## Hojas

Menú ajustado al contenido, máximo 60% disponible. Formulario o selector inicial 70%, expandible a 94%, ancho máximo 560. Cabecera y pie de acciones fuera del scroll interno, cuerpo min-height 0. Con teclado tomar visualViewport.height y offsetTop o innerHeight, restar insets una vez, expandir y desplazar campo enfocado. Si apenas hay altura, hoja completa con una sola zona desplazable y acciones alcanzables.

Arrastrar solo desde asa, un puntero, umbral vertical 8 px y predominio vertical. No robar desplazamiento del listado. Soltar tras 25% del recorrido hacia la siguiente posición cambia nivel, en mínimo hacia abajo solicita cancelar. Si no alcanza, regresar. Cancelar puntero, orientación o segundo dedo devuelve nivel estable. Botones Expandir/Contraer y Cerrar equivalentes. Confirmación destructiva sin cierre afirmativo por arrastre ni fondo, foco inicial Cancelar. Cerrar siempre descarta sin persistir. Seguir [02](02-TARGET-ARCHITECTURE.md) para foco y reemplazo.

## Adaptación

Usar ancho y altura útiles, no modelo de dispositivo. Base flex con márgenes, grid como mejora. Menos de 600 px, una columna y margen 12–16. 600–839, margen 20 y paneles si caben 280 + 16 + 280 útiles. Desde 840, margen 24–32 y paneles proporcionales, máximo de lectura por columna, lienzo completo. En horizontal <480 alto priorizar transporte y lista independiente, reducir diámetro exterior antes que letra, permitir scroll y panel único si texto al 200% no cabe. Sin recortar título completo de la canción en escenario. En extremos preservar controles aunque requiera scroll.

Usar altura 100% con mejora dvh y ajuste por viewport, fallback previo a env(), distinguir insets ya descontados por ventana Android. Orden DOM igual a lectura. Probar en 320 y 200% de texto con etiquetas largas. Si las tres etiquetas de navegación ya no caben, permitir salto de línea y crecer en altura. No bloquear zoom global ni forzar orientación.

## Branding y personalización

Presentar varias propuestas de logotipo, isotipo, splash e icono Android sobre Black & Mint y obtener selección del propietario antes de integrar cualquier logotipo. En Playlists, mostrar preestablecidos, selector libre y campo hexadecimal accesible. El color es un acento local, con fondo y texto de contraste controlado, indicador de selección independiente del color y fallback legible. Mantener iconos Lucide de lista cerrada. Un color elegido se persiste como #RRGGBB, aunque su representación deba ajustarse para preservar contraste.
