'use strict';

const assert = require('node:assert/strict');
const { chromium, webkit } = require(process.env.SETLIST_PLAYWRIGHT);

(async function () {
  const origin = process.argv[2];
  for (const [name, driver] of Object.entries({ chromium, webkit })) {
    const browser = await driver.launch(name === 'webkit'
      ? { executablePath: process.env.PLAYWRIGHT_BROWSERS_PATH + '/webkit-2368/Playwright.exe' }
      : {});
    try {
      const page = await browser.newPage({ viewport: { width: 320, height: 568 }, serviceWorkers: 'block' });
      await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
      await page.addInitScript(() => {
        localStorage.setItem('setlisttempo.v1', JSON.stringify({
          songs: ['primera', 'segunda', 'tercera'].map(id => ({ id, title: id, bpm: 120, beats: 4 })),
          playlists: [{ id: 'ensayo', name: 'Ensayo', songIds: ['primera', 'segunda', 'tercera'] }]
        }));
        if (window.AudioContext || window.webkitAudioContext) return;
        window.AudioContext = function () { this.state = 'running'; this.currentTime = 0; };
        window.AudioContext.prototype.createGain = () => ({ gain: { value: 1 }, connect() {}, disconnect() {} });
      });
      await page.goto(origin, { waitUntil: 'networkidle' });
      await page.getByRole('button', { name: 'Playlists' }).click();
      await page.locator('.pl-card').click();
      await page.locator('#pl-songs [data-action="pl-play-from"]').nth(1).click();
      await page.locator('#view-metro.active').waitFor();
      await page.locator('#chk-sound').uncheck();
      await page.getByRole('button', { name: 'Iniciar' }).click();
      const stop = page.getByRole('button', { name: 'Parar' });
      const measurements = await page.evaluate(() => {
        const selectors = ['#btn-prev', '#btn-next', '#btn-play', '#btn-tap'];
        for (const selector of selectors) {
          const node = document.querySelector(selector);
          node.style.fontSize = parseFloat(getComputedStyle(node).fontSize) * 2 + 'px';
        }
        return selectors.map(selector => {
          const node = document.querySelector(selector);
          node.scrollIntoView({ block: 'center' });
          const { x, y, width, height } = node.getBoundingClientRect();
          return { selector, width, height, disabled: node.disabled, clipped: node.scrollWidth > node.clientWidth + 1,
            hit: node.contains(document.elementFromPoint(x + width / 2, y + height / 2)) };
        });
      });
      console.log(name, JSON.stringify(measurements));
      for (const item of measurements) {
        assert.ok(item.width >= 48 && item.height >= 48 && item.hit && !item.clipped && !item.disabled, JSON.stringify(item));
      }
      await stop.focus();
      await page.keyboard.press('Space');
      await page.getByRole('button', { name: 'Iniciar' }).waitFor();
    } finally {
      await browser.close();
    }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
