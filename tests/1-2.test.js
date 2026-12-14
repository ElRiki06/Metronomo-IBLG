'use strict';

const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFile } = require('node:fs/promises');
const path = require('node:path');
const { test } = require('node:test');

const tokensPath = path.join(__dirname, '../www/css/tokens.css');
const approvedPalette = {
  black: '#050606',
  'ink-1': '#101413',
  'ink-2': '#191F1C',
  'mint-1': '#50E3B2',
  'mint-2': '#8AF5D0',
  white: '#F4F7F5',
  gray: '#A1ABA6',
  'line-1': '#2A332E',
  rose: '#FF647C'
};
const approvedAssets = {
  'fonts/nunito-latin-500-normal.woff2': 'b14d0eb15d2c7bc6e9da3cd228a76ccd7c0e26d2d7d546a4fedc658b1586c5b4',
  'fonts/nunito-latin-700-normal.woff2': '391d904f3fd470031d9207a2dcece3b27f63be28ec5b2a0a0ee759948705c3bf',
  'fonts/nunito-latin-800-normal.woff2': '5b6eb685c75677d9dab957b198d7f19ec9a1d34b378fbd440885c080a5ca6b53',
  'icons/lucide-drum.svg': '394e3c230842074f5ca7280ab7804ee7e1078d7298a73cafe491e9d75e4341a3',
  'icons/lucide-grip-vertical.svg': '5b4c470a3e073ebde1619e02dc94b228714256ee0be5823da84bd0bd7af476db',
  'icons/lucide-guitar.svg': 'adf1eb03d31d2a045782d3d04eb8fe567c786939bce2079fda9059073c71e93b',
  'icons/lucide-library.svg': 'bd225651cb9626f901f42c4cdf9561e024dd2d618400e88e4f2fc73933dd9bb8',
  'icons/lucide-list-music.svg': '4cd9c023f63a8cfa050a67370005fd5f337926aeff31a1f824718406cabff4e9',
  'icons/lucide-mic.svg': '6b7893c14bc1d1a9f839571ee2119dd8c5b96d7301c87cb6735e43278788f934',
  'icons/lucide-music.svg': '5a1d5ba0146ec534bf6187a4ced0b77195ae58b98ced558a7ceb537adb62187c',
  'icons/lucide-piano.svg': '18d774301ab8277e86020f113b3ca0265032e157a64b064a3e6020e432dad81d',
  'icons/lucide-play.svg': 'f0cab5b458fdf5e5d5d1a8aeb3d368ccab337cc578b1f8081807b8e39f68f1a1',
  'icons/lucide-radio.svg': '29c6bee56a2c4e7d52b485385a175647ad4ab67689da495c01858f05e03d2d35',
  'icons/lucide-settings.svg': 'ceea1a72d04b112291222ba9ad0779a12d47d816079fe4174900c724f360b55c',
  'icons/lucide-skip-forward.svg': '912bd268a4e17527e35f199b5aee2aa00ab20c3cf014f1bc0c0b46ed991032e4',
  'icons/lucide-square.svg': 'c6c07f247abd06d3164a6749e21812da9092908fe0033f8163149b4ee2e31347'
};

function declarations(css) {
  return Object.fromEntries([...css.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)]
    .map(([, name, value]) => [name, value.trim()]));
}

function resolveColor(name, vars, seen = new Set()) {
  assert.ok(!seen.has(name), `token cycle at --${name}`);
  seen.add(name);
  const value = vars[name];
  assert.ok(value, `missing color token --${name}`);
  const reference = value.match(/^var\(--([\w-]+)\)$/);
  return reference ? resolveColor(reference[1], vars, seen) : value;
}

function luminance(hex) {
  const channels = hex.match(/[\da-f]{2}/gi).map(channel => parseInt(channel, 16) / 255)
    .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrast(foreground, background) {
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

test('Black & Mint primitives match the approved palette', async () => {
  let css;
  try {
    css = await readFile(tokensPath, 'utf8');
  } catch (error) {
    assert.fail(`tokens.css must define the approved palette (${error.code})`);
  }
  const vars = declarations(css);
  const actual = Object.fromEntries(Object.keys(approvedPalette)
    .map(name => [name, vars[name]]));
  assert.deepEqual(actual, approvedPalette);
});

test('semantic text and action pairs meet WCAG AA contrast', async () => {
  let css;
  try {
    css = await readFile(tokensPath, 'utf8');
  } catch (error) {
    assert.fail(`tokens.css must define semantic contrast pairs (${error.code})`);
  }
  const vars = declarations(css);
  const pairs = [
    ['text', 'raised', 4.5],
    ['muted', 'raised', 4.5],
    ['action', 'raised', 4.5],
    ['danger', 'raised', 4.5],
    ['black', 'action', 4.5],
    ['focus', 'canvas', 3]
  ];
  for (const [foreground, background, minimum] of pairs) {
    const ratio = contrast(
      resolveColor(foreground, vars),
      resolveColor(background, vars)
    );
    assert.ok(ratio >= minimum,
      `--${foreground} on --${background} is ${ratio.toFixed(2)}:1; expected >= ${minimum}:1`);
  }
});

test('functional borders use the stronger semantic color, not the decorative divider', async () => {
  let css;
  try {
    css = await readFile(tokensPath, 'utf8');
  } catch (error) {
    assert.fail(`tokens.css must define functional border contrast (${error.code})`);
  }
  const vars = declarations(css);
  assert.equal(vars['border-functional'], 'var(--muted)');
  assert.ok(contrast(resolveColor('border-functional', vars), resolveColor('raised', vars)) >= 3);
});

test('the local Nunito and Lucide assets still match the verified 1.1 inventory', async () => {
  for (const [relativePath, expectedHash] of Object.entries(approvedAssets)) {
    const bytes = await readFile(path.join(__dirname, '../www/assets', relativePath));
    const actualHash = createHash('sha256').update(bytes).digest('hex');
    assert.equal(actualHash, expectedHash, `${relativePath} matches its reviewed SHA-256`);
  }
});
