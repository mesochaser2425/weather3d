// Layers, „Most used”: zmiana kolejności przeciąganiem szarego pudełka (prawdziwe zdarzenia myszy), trwałość po przeładowaniu, klik po upuszczeniu
import puppeteer from 'puppeteer-core';
import fs from 'fs'; import os from 'os'; import path from 'path';
const P = process.env.PORT || 5230;
const browser = await puppeteer.launch({ headless: 'new', executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--enable-unsafe-webgpu', '--enable-features=WebGPU', '--disable-gpu-sandbox', '--ignore-gpu-blocklist', '--window-size=1500,950'], protocolTimeout: 0,
  userDataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'w3d-')) });
const page = await browser.newPage();
await page.setViewport({ width: 1500, height: 950 });
page.on('pageerror', (e) => console.log('PAGEERR:', e.message));
await page.setRequestInterception(true);
page.on('request', (r) => { if (/open-meteo/.test(r.url())) r.abort(); else r.continue(); });
const q = (s) => page.evaluate(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const open = async () => {
  await page.goto(`http://localhost:${P}/?dx=5000&nx=64&ny=64`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__sim, { timeout: 180000 });
  await q(`window.__sim.stop()`); await wait(300);
  await q(`document.querySelector('#tabs button[data-tab="view"]').click()`); await wait(200);
  await q(`document.querySelector('#layTabs button[data-l="most"]').click()`); await wait(150);
};
const list = () => q(`[...document.querySelectorAll('#layMostList .lyq')].map((b) => (b.querySelector('.lyn').textContent) + (b.classList.contains('fav') ? '' : ' (learned)')).join(' | ')`);
const rect = (sel, n) => q(`(() => { const r = document.querySelectorAll('${sel}')[${n}].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, h: r.height }; })()`);
const fieldH = () => q(`document.getElementById('fieldH').value`);
async function drag(from, toItem, below) {
  const g = await rect('#layMostList .lygrip', from), t = await rect('#layMostList .lyq', toItem);
  await page.mouse.move(g.x, g.y); await page.mouse.down();
  const ty = t.y + (below ? 0.3 : -0.3) * t.h;
  for (let k = 1; k <= 10; k++) { await page.mouse.move(g.x, g.y + (ty - g.y) * k / 10); await wait(20); }
  await page.mouse.up(); await wait(150);
}
await open();
console.log('start:', await list(), '| fieldH', await fieldH());
await page.screenshot({ path: 'drag0.png', clip: { x: 0, y: 0, width: 520, height: 520 } });
await drag(0, 2, true);
console.log('1. -> pod 3.:', await list(), '| fieldH (bez zmiany):', await fieldH());
await drag(4, 0, false);
console.log('5. -> na górę:', await list());
console.log('w3d-layfav:', await q(`localStorage.getItem('w3d-layfav')`));
await page.keyboard.press('1'); await wait(100);
console.log('klawisz 1 -> fieldH', await fieldH());
await page.screenshot({ path: 'drag1.png', clip: { x: 0, y: 0, width: 520, height: 520 } });
// klik w wiersz dalej wybiera warstwę
await page.click('#layMostList .lyq:nth-child(3) .lyn'); await wait(100);
console.log('klik 3. wiersza -> fieldH', await fieldH());
await open();
console.log('po przeładowaniu:', await list());
await browser.close();
