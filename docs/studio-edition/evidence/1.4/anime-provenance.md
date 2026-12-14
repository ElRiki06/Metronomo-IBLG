# Procedencia del candidato Anime.js 3.2.2

El propietario autorizó guardar el candidato local y su licencia en las rutas `www/vendor/anime/` y `www/licenses/`. Esto no autoriza activarlo en producción. La aplicación no lo carga.

## Contraste de artefactos

|Origen|Revisión/versión|Bytes|SHA-256|Versión interna|
|---|---|---:|---|---|
|Tarball npm `animejs@3.2.2`|`animejs-3.2.2.tgz`|32.803|`a1a952d2265ff27a500945443a0752157d021c193b47ca2e5bf4ada61a6ff8b6`|Manifiesto 3.2.2; SRI `sha512-Ao95qWLpDPXXM+WrmwcKbl6uNlC5tjnowlaRYtuVDHHoygjtIPfDUoK9NthrlZsQSKjZXlmji2TrBUAVbiH0LQ==`|
|`lib/anime.min.js` del tarball|`gitHead` `0da58d22cca4135b883eee2c67b97c8189df5c42`|17.384|`b5ce1be3c3f530f192e0f2571d1942846096d66119cbada34bfdc912c4873f35`|3.2.1|
|`lib/anime.min.js` del tag oficial|`v3.2.2`, commit `239158e83c7ca1e1d27ab5e556a18b58832b4c2f`|17.384|`bceef94f964481f7680d95e7fbbe5a8c20d3945a926a754874898a578db7c7ab`|3.2.2|
|Copia local|Mismo archivo del tag oficial|17.384|`bceef94f964481f7680d95e7fbbe5a8c20d3945a926a754874898a578db7c7ab`|3.2.2|

El bundle npm coincide byte por byte con el bundle guardado en su `gitHead`; ambos informan 3.2.1. Ese bundle y el del tag tienen el mismo tamaño, pero difieren en un byte (offset 15.649, base cero). La metadata npm por sí sola no identifica el código minificado que se ejecutaría.

Se conserva el archivo del tag oficial, no el bundle discrepante del tarball. La licencia MIT oficial se conserva en [anime-3.2.2-LICENSE.md](../../../../www/licenses/anime-3.2.2-LICENSE.md), 1.075 bytes, SHA-256 `f825f5c75974fda9ae806de442770f3d7686cf86245e78fa0c3c39913184af95`.

## Smoke y decisión

El smoke aislado de escritorio cargó el archivo como script clásico offline en Chrome 159: `anime.version` devolvió `3.2.2`; una animación sintética cambió opacity de 0 a 0.5 y transform X a 20 px al 50 %, se pausó, y al buscar el 100 % opacity llegó a 1. El test Node también valida SHA, licencia y que `index.html` no referencia Anime. Playwright confirmó cero solicitudes Anime y continuidad al bloquear esa ruta.

Esto no acredita Android 7/WebView mínimo, Android reciente ni Safari físico. Por el gate 07, el candidato sigue opcional y fuera del arranque.

## Fuentes

- [Tag oficial v3.2.2](https://github.com/juliangarnier/anime/tree/v3.2.2)
- [Bundle minificado del tag](https://raw.githubusercontent.com/juliangarnier/anime/v3.2.2/lib/anime.min.js)
- [Licencia del tag](https://raw.githubusercontent.com/juliangarnier/anime/v3.2.2/LICENSE.md)
- [Metadata de npm animejs@3.2.2](https://registry.npmjs.org/animejs/3.2.2)
