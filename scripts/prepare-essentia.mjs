import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkgDir = path.join(root, 'node_modules', 'essentia.js');
const dist = path.join(pkgDir, 'dist');
const dest = path.join(root, 'www', 'vendor', 'essentia');

const files = [
  ['essentia-wasm.umd.js', 'essentia-wasm.umd.js'],
  ['essentia.js-core.umd.min.js', 'essentia.js-core.umd.min.js'],
  ['../LICENSE', 'LICENSE'],
  ['../AUTHORS.md', 'AUTHORS.md']
];

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

if (!fs.existsSync(path.join(pkgDir, 'package.json'))) {
  console.error('No se encontró essentia.js en node_modules. Ejecuta npm ci.');
  process.exit(1);
}

fs.mkdirSync(dest, { recursive: true });
const manifest = { name: 'essentia.js', version: '0.1.3', license: 'AGPL-3.0', files: {} };

for (const [from, to] of files) {
  const source = path.join(dist, from);
  const target = path.join(dest, to);
  if (!fs.existsSync(source)) {
    console.error('Falta el archivo de Essentia: ' + source);
    process.exit(1);
  }
  fs.copyFileSync(source, target);
  manifest.files[to] = { bytes: fs.statSync(target).size, sha256: sha256(target) };
}

const notice = [
  'Essentia.js 0.1.3',
  'Copyright (C) 2006-2020 Music Technology Group, Universitat Pompeu Fabra.',
  'Licencia: GNU Affero General Public License v3 (AGPL-3.0).',
  'Origen: https://github.com/MTG/essentia.js',
  'Paquete npm: https://www.npmjs.com/package/essentia.js/v/0.1.3',
  '',
  'Se incluyen sin modificaciones dos builds de la distribución oficial:',
  '- essentia-wasm.umd.js: runtime WebAssembly con soporte de Web Worker.',
  '- essentia.js-core.umd.min.js: API JavaScript de Essentia.',
  '',
  'La aplicación usa Essentia.js localmente para estimar el BPM con',
  'RhythmExtractor2013 en modo multifeature. No se envía audio a ningún servidor.',
  '',
  'Conserva LICENSE y AUTHORS.md junto con estos archivos. La distribución de la',
  'aplicación debe cumplir la AGPL-3.0 o contar con la licencia aplicable.',
  ''
].join('\n');
fs.writeFileSync(path.join(dest, 'NOTICE.txt'), notice);
fs.writeFileSync(path.join(dest, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log('Essentia.js preparado en www/vendor/essentia (' + Object.keys(manifest.files).length + ' archivos).');