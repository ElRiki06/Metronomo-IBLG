# Dictamen independiente de la subfase 0.1

11 de diciembre de 2026 · Codex · Base `ff29fb9888d7254dd915fcb246338f4736ba9a62` · En revisión, pendiente de aprobación del propietario.

## Dictamen por objetivo

|Objetivo|Resultado|
|---|---|
|1. Base y restricciones|HEAD coincide con la base de Astra. `master...origin/master` según la referencia local. Sin diferencias rastreadas ni entradas preparadas. Al inicio había doce Markdown de Astra y `MetronomoIBLG.apk` sin seguimiento. Se conservan. El APK intermedio ignorado también se conserva. El alcance se cotejó con 00, 01, ficha 0.1 y A01–A05.|
|2. Licencias|GSAP/Flip 3.13.0 sigue como candidato bloqueado hasta resolver términos de redistribución, alcance de AGPL y entrega de fuente. 09 recoge hechos, interpretación y confirmaciones competentes. Anime.js MIT y FLIP propio quedan documentados como alternativas.|
|3. Firma Android|El workflow produce `app-debug.apk` en Ubuntu con `assembleDebug` y no declara persistencia de identidad de firma. De dos APK preexistentes, se obtuvo una huella verificable. El intermedio no pasó la verificación y su procedencia de Actions no está acreditada. La continuidad con un candidato de Actions queda abierta.|
|4. Secuencia F12|12.1 y 12.2 toman 11.2 como dependencia técnica. Se conserva Q17 local para 12.1 y la evidencia de Actions y actualización para 12.2. La falta del secreto local queda registrada en 12.1.|
|5. Estados y puertas|Integración y revisión técnica permiten trabajo independiente autorizado. La validación física exigida condiciona la aceptación de la función y la promoción del candidato. Un defecto crítico confirmado bloquea la parte dependiente hasta corrección y verificación.|
|6. A1–A3|Stop local vigente puede superar identificadores desactualizados. Notificación o MediaSession conservan identidad exacta. ACK de admisión, revisión aplicada y presentación estimada quedan diferenciados. Los plazos de transporte y los márgenes son independientes del BPM. 4.2 prueba la política y 4.3 conecta Activity, plugin y señales reales.|
|7. Responsables|Se conservan los 27 titulares. El plan enumera apoyos internos verificables para DeepSeek, Qwen y Luna. No se delegó en esta sesión.|
|8. Referencias, pruebas y compatibilidad|El corte no contenía una mención documental a la referencia inexistente. Se fijó el enlace canónico a 0.1 en 08 y se sustituyeron rangos de líneas por símbolos o pruebas nombradas. Q0 exige reconciliar inventario y ejecución. Se adelanta a 1.1 la comprobación de artefactos en WebView mínimo y Safari, con puerta antes de integración.|

## Hallazgos y gravedad

|ID|Gravedad|Evidencia y consecuencia|
|---|---|---|
|F01|Alta, puerta abierta|Licencia GSAP con restricciones propias y Essentia.js AGPL-3.0 en el APK. Sin resolución competente de la combinación, no integrar GSAP/Flip. Para entrega resolver las obligaciones de Essentia.js aun si se elige otra animación.|
|F02|Alta, riesgo de actualización|Workflow sin identidad persistente explícita y un único firmante verificable entre los APK locales. Falta un artefacto verificable del run y SHA objetivo para comprobar continuidad. Retener aceptación de la actualización si falta evidencia o se confirma una firma incompatible.|
|F03|Alta, vacío en el contrato|La política de rechazo de sesión vieja podía neutralizar Stop local y un ACK tardío confundirse con aplicación. Se precisó documentalmente. La prueba de carreras y parada física sigue pendiente de 4.2–4.3.|
|F04|Media, secuencia|12.2 dependía de la provisión local en 06, 08 y 10, aunque S1 permitía inspección independiente. Las tres referencias ahora apuntan a 11.2.|
|F05|Media, cobertura|La lista fija de unitarios y el motor de escritorio podían ocultar tests nuevos o incompatibilidades en WebViews antiguos. Q0 exige inventario y 1.1 incorpora la puerta temprana.|
|F06|Baja, mantenimiento|Rangos de código frágiles reemplazados por símbolos. La entrada 0.1 queda enlazada explícitamente.|

No se confirmó un defecto crítico de producción dentro de este alcance. La falta de evidencia física y de firma de Actions se mantiene visible hasta verificarlas.

## Permisos y decisiones del propietario

|Alcance|Estado o decisión pendiente|
|---|---|
|Documentación 0.1|Edición autorizada dentro de este directorio. Revisar este diff y aprobar 0.1 por separado antes de abrir F1.|
|Licencias y animación|Autorizar integración solo tras confirmar derechos, avisos y fuente correspondiente. Si no se resuelve, decidir si se adopta Anime.js, FLIP propio o se mantiene la degradación instantánea.|
|Dispositivos y audio|Confirmar banco de API 24 y Android reciente, WebView real, Safari objetivo, ruta de medición, banco de timbres y P06 en sus fichas. Los plazos de aplicación/presentación se fijan con evidencia antes de cerrar 4.3.|
|Continuidad y Actions|Identificar APK previamente entregado y candidato por run, SHA y checksum. Autorizar los ensayos sintéticos de actualización con backup. Si las firmas son incompatibles, decidir una vía de continuidad antes de distribuir. Cualquier cambio de firma, CI, SDK o lock exige permiso separado.|
|Sonovault|Provisión local futura en 12.1 por canal privado autorizado. En 0.1 se excluyen acceso a valores, tráfico al proveedor y operaciones de Cloudflare.|
|Integración y publicación|Producción, instalación de dependencias o herramientas, generación de APK, staging, commit, push y publicación quedan fuera de la autorización 0.1.|

## Q0 y evidencias

|Comando o acción|Resultado observado|
|---|---|
|`git rev-parse HEAD`, `git status --short --branch -uall`, `git diff --name-status ff29fb9`, `git diff --check`, `git diff --cached --check`, `git ls-files docs/studio-edition` y `git ls-files --others --exclude-standard`|Consultas exitosas con acceso al árbol externo. El sandbox inicial rechazó acceso al árbol de trabajo de Git. No hubo diferencias rastreadas, cambios de índice ni documentos Studio rastreados.|
|`node --version`|v24.21.0.|
|`node --test tests/analysis.test.js tests/essentia.test.js tests/youtube-url.test.js tests/main-page.test.js`|29 pasaron, 0 fallaron, 0 omitidas. Código 0.|
|`node --test --test-reporter=spec "tests/*.test.js"`|29 pasaron, 0 fallaron, 0 omitidas. Código 0. Coincide con los cuatro unitarios de `rg --files tests backend/test`.|
|`node -e` con arnés siguiente y `SETLIST_ENGINE=chromium`|Playwright 1.64.0, 24 pasaron, 0 fallaron, 1 omitida (MP3). Código 0 en reejecución. Primera ejecución en sandbox, 24 fallos de navegación por `ERR_NETWORK_ACCESS_DENIED`.|
|Mismo arnés con `SETLIST_ENGINE=webkit` y WebKit 2368 existente|23 pasaron, 0 fallaron, 2 omitidas (arrastre táctil y MP3). Código 0 en reejecución. Primera ejecución en sandbox, 23 fallos de conexión a loopback. El cambio de entorno, sin editar pruebas ni producto, resolvió ambos errores. WebKit Windows no acredita Safari físico ni Web Audio.|
|`Test-Path backend/node_modules` y búsqueda de MP3 con `rg --files --hidden --no-ignore -g '*.mp3'`|Dependencias backend ausentes. `npm --prefix backend run check` condicionado a dependencias, omitido. Sin MP3 sintético localizado en el alcance de la búsqueda, omitida la prueba opcional. `npm test` se dejó fuera porque prepara vendor, los tests unitarios se ejecutaron directamente.|
|Lectura de `.github/workflows/build-apk.yml`, `android/app/build.gradle`, `android/variables.gradle`, `package.json`, README y fuentes de las pruebas de Q0|Build por push a main/master o despacho manual, Node 20, Java 17, `npm ci`, `cap sync android`, `assembleDebug`, artefacto `setlist-tempo-apk`. Application ID `com.setlisttempo.app`. SDK 22/34/34. Sin cambio de configuración.|
|`Get-FileHash` sobre ambos APK y `git check-ignore android/app/build/intermediates/apk/debug/app-debug.apk`|SHA-256 del APK raíz `7d7de7fa503dd8ef7b5cc225d91286df655e33315287762c5e2e56bb6cc733d7`. SHA-256 del intermedio `efd59f9c9a794f97d8f55c1345e280febefbdac1c1d32af3724ecab1c3eac6a2`. Intermedio ignorado.|
|`keytool -printcert -jarfile <APK>` y `apksigner verify --print-certs <APK>` con Build Tools 36.0.0 sobre ambos archivos|Para el APK raíz, huella SHA-256 del certificado Android Debug `925e6ed56df94febc4fd53049e393c2e3f84f3991955c1df6e0337063c179534`. `apksigner` código 0, con advertencias sobre entradas META-INF no cubiertas por la firma JAR. Para el intermedio, `keytool` informó que no era un JAR firmado y `apksigner` devolvió código 1, `DOES NOT VERIFY / Missing META-INF/MANIFEST.MF`. No se pudo comparar un segundo certificado verificable.|
|Lectura de `node_modules/essentia.js/{package.json,LICENSE}` y consulta de fuentes oficiales|El manifiesto instalado declara 0.1.3 y AGPL-3.0. Se cotejaron texto AGPL del titular y términos y fuentes versionadas de GSAP, sin instalar ni descargar herramientas.|
|Inspección local de dispositivos y entrega|La evidencia de 0.1 se limita a Windows y revisión estática. Quedan fuera los ensayos físicos, instalación sobre respaldo y comparación con candidato de Actions, que no se descargó ni se generó en esta sesión.|

El arnés se ejecutó por motor con las rutas locales de Playwright indicadas en 07, sin `SETLIST_CHROME`, `SETLIST_MP3` ni `SETLIST_CAPTURES`. Habilitó solo el servidor sintético de loopback y bloqueó Service Workers. La prueba registra su mock de página con prioridad sobre la ruta de contexto, intercepta el endpoint y responde con datos sintéticos. Ambos motores registraron cero solicitudes externas que alcanzaran la ruta de bloqueo.

```js
const p=require(process.env.SETLIST_PLAYWRIGHT), engine=p[process.env.SETLIST_ENGINE], launch=engine.launch.bind(engine)
let blocked=0
engine.launch=async options=>{
  const path = process.env.PLAYWRIGHT_BROWSERS_PATH
  const browser=await launch({...options,...(process.env.SETLIST_ENGINE==='webkit'?{executablePath:path+'/webkit-2368/Playwright.exe'}:{})})
  const create=browser.newContext.bind(browser)
  browser.newContext=async opts=>{
    const context=await create({...opts,serviceWorkers:'block'})
    await context.route('**/*',route=>{
      const u=new URL(route.request().url())
      if(u.protocol==='http:' && u.hostname==='127.0.0.1') {
        return u.pathname==='/api/bpm/youtube' ? route.abort() : route.continue()
      }
      blocked++
      return route.abort()
    })
    return context
  }
  return browser
}
process.on('exit',()=>console.log('External requests blocked:',blocked))
require('./tests/playlists.browser.cjs')
```

## Fuentes oficiales y documentos de entrega

- [Publicación GSAP 3.13](https://gsap.com/blog/3-13/), [Standard No Charge](https://gsap.com/community/standard-license/), [manifiesto versionado](https://github.com/greensock/GSAP/blob/3.13.0/package.json) y [Flip 3.13.0](https://github.com/greensock/GSAP/blob/3.13.0/src/Flip.js).
- [Essentia.js de MTG](https://mtg.github.io/essentia.js/), [licenciamiento UPF](https://essentia.upf.edu/licensing_information.html) y [texto AGPL publicado por MTG](https://github.com/MTG/essentia.js/blob/master/LICENSE). El acceso directo al sitio de GNU falló en la consulta.
- [Repositorio de Anime.js](https://github.com/juliangarnier/anime) y [documentación oficial de Layout](https://animejs.com/documentation/layout/).
- [Android apksigner](https://developer.android.com/tools/apksigner) y [firma de aplicaciones Android](https://developer.android.com/studio/publish/app-signing).

Se editaron 02, 04, 05, 06, 07, 08, 09 y 10. Se añadió este dictamen. 00 y el contenido de A01–A05 se conservan. El diff contra los originales de Astra permite revisar los cambios de esta sesión. El diff desde HEAD incluye todos los Markdown sin seguimiento.

