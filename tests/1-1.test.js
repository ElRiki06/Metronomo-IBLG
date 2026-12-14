const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const icons = 'www/assets/icons';
const res = 'android/app/src/main/res';

test('Compás abierto conserva los trazos aprobados y el nombre no requiere una fuente', () => {
  const mark = read(icons + '/setlist-tempo-isotipo.svg');
  const logo = read(icons + '/setlist-tempo-logotipo.svg');
  assert.match(mark, /M30 23 L38 32/);
  assert.match(mark, /M31 70 A30 30 0 1 1 69 70/);
  assert.doesNotMatch(logo, /<text\b|font-family/);
  assert.match(logo, /<title>Setlist Tempo<\/title>/);
});

test('El lanzador temático tiene una capa de tinta propia', () => {
  for (const icon of ['ic_launcher', 'ic_launcher_round']) {
    const xml = read(res + '/mipmap-anydpi-v33/' + icon + '.xml');
    assert.match(xml, /<monochrome android:drawable="@drawable\/studio_launcher_monochrome"/);
  }
});

test('El splash usa la ventana de arranque y queda fuera del tema de la actividad', () => {
  const styles = read(res + '/values/styles.xml');
  const launch = styles.match(/<style name="AppTheme.NoActionBarLaunch"[\s\S]*?<\/style>/)[0];
  const app = styles.match(/<style name="AppTheme.NoActionBar"[\s\S]*?<\/style>/)[0];
  assert.match(launch, /name="android:windowBackground">@drawable\/studio_launch_window/);
  assert.match(launch, /name="android:windowSplashScreenAnimatedIcon">@drawable\/studio_splash_mark/);
  assert.doesNotMatch(app, /splash|launch_window/);
});

test('Están los iconos visuales y los siete preestablecidos de playlist', () => {
  for (const name of ['music', 'library', 'list-music', 'settings', 'play', 'square',
    'skip-forward', 'grip-vertical', 'drum', 'guitar', 'mic', 'piano', 'radio']) {
    const file = path.join(root, icons, 'lucide-' + name + '.svg');
    assert.ok(fs.existsSync(file), 'Falta Lucide ' + name);
  }
});
