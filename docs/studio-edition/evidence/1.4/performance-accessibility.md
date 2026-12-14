# Rendimiento y snapshot accesible

## Trace de navegación fría

Capturado con Chrome DevTools Performance sobre el build local en `127.0.0.1:4173`, recarga sin caché, CPU 1× y red sin throttling. La exportación del trace bruto fue rechazada por la política de rutas del conector; se conserva el resumen medido aquí.

- LCP: **105 ms** (TTFB 3 ms, render delay 102 ms).
- CLS: **0.00**.
- Insight Forced Reflow: **sin problemas** en el trace final.
- Recursos: 18 solicitudes HTTP, todas a `127.0.0.1`, incluidas `motion.js`, `feedback.js` y Nunito 500/700/800; ninguna solicitud externa ni a Anime.

Una captura anterior del mismo endpoint atribuyó 67 ms a `showTab`; no se tomó como medición final. La traza final del build tras integrar el dial reportó cero forced reflows.

## Snapshot de accesibilidad

El árbol de `#app` expuso el metrónomo como `main`, la rueda como imagen con nombre “Rueda de tempo”, el valor BPM, el selector de compás como combobox, Sonido como checkbox, y los botones TAP, iniciar, detector y guardar con nombres accesibles. La navegación se expuso como `navigation` con tres botones. Las pruebas Chromium heredadas verificaron foco visible, foco al regresar y contraste de los estados cubiertos.

Esto es un snapshot y un conjunto de comprobaciones focalizadas, no una auditoría WCAG integral. TalkBack, VoiceOver, WebView antiguo y Safari físico siguen pendientes.
