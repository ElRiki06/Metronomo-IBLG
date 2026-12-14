# TDD · rojo y verde de 1.4

## Rojos observados

1. `node --test --test-reporter=spec tests/1-4.test.js` antes de crear los módulos: **8/8 fallaron** porque faltaban `SetlistMotion` y `SetlistFeedback`. La causa coincidió con las aserciones previstas.
2. `node --test --test-reporter=spec --test-name-pattern='Anime.js local' tests/1-4.test.js` antes de copiar el artefacto: falló `falta el candidato local opcional`.
3. `node --test --test-reporter=spec --test-name-pattern='Capacitor registra Haptics' tests/1-4.test.js` con el registro retirado para reproducirlo: falló al no llamar `registerPlugin('Haptics')`.
4. La prueba de navegador de movimiento, ejecutada tras habilitar loopback, falló por la ausencia de ambos gestores.
5. `node --test --test-name-pattern='el dial emite hápticos' --test-reporter=spec tests/studio.browser.cjs` antes de enlazar el dial: falló `el giro debe emitir al menos un impacto`.

El sandbox denegó inicialmente el loopback con `ERR_NETWORK_ACCESS_DENIED`. Se solicitó y obtuvo autorización limitada a `127.0.0.1`; no se relajó el bloqueo de red externa.

## Verde final

- `node --test --test-reporter=spec "tests/*.test.js"` · **63/63**.
- `node --test --test-reporter=spec tests/playlists.browser.cjs tests/studio.browser.cjs` · **48/48**, incluido detector MP3, sin omitidas.
- La prueba nueva de rueda pasó después del cambio acotado: arrastre y evento de rueda reportaron enteros y ningún intervalo fue menor que 80 ms.
- Un intento intermedio usó por error un tono continuo en lugar de pulsos y produjo 46/47 porque el detector no encontró resultado. Se sustituyó por un fixture mono de 24 s con impulsos a 120 BPM, generado en TEMP; el test de detector y la suite completa pasaron. El fixture fallido no se incorporó al repo.
- El smoke local del tag Anime.js 3.2.2 como script clásico en Chrome 159 comprobó versión, progreso de transform/opacity y pausa. Esto no sustituye las pruebas de WebView/Safari físicos.

## Reproducción principal

```powershell
node --test --test-reporter=spec "tests/*.test.js"
$env:SETLIST_MP3 = Join-Path $env:TEMP 'setlist-tempo-1.4-q0-120bpm.mp3'
$env:SETLIST_PLAYWRIGHT = 'C:\Users\joser\AppData\Roaming\npm\node_modules\@playwright\cli\node_modules\playwright'
$env:SETLIST_CHROME = '1'
node --test --test-reporter=spec tests/playlists.browser.cjs tests/studio.browser.cjs
```

La ruta Playwright puede variar por instalación local. No se instalaron dependencias.
