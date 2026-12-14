# Capturas comparativas

Chrome 159, Playwright 1.64.0-alpha-1790635538000, viewport 390×844, DPR 1. Las dos capturas cargaron el mismo build y fuentes locales; para el estado **antes** se bloquearon `/ui/motion.js` y `/ui/feedback.js`; para **después** se dejaron cargar. Los destinos externos se abortaron.

La geometría muestreada de `#app`, `.view.active`, `#wheel`, TAP e Iniciar coincide. Ambos archivos PNG son de 51.921 bytes y su SHA-256 es `765829971787fa520af2848e05db06a5f208163ca3f9c0080cb92eb562ceb2fa`; el render inicial fue pixel idéntico con los módulos 1.4 apagados/activos.

## Antes · módulos 1.4 bloqueados

![Metrónomo antes, 390×844](before-metro-390x844.png)

## Después · módulos 1.4 activos

![Metrónomo después, 390×844](after-metro-390x844.png)
