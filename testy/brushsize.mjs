// wielkość pędzla terenu: domyślny promień wg oczka, zakres suwaka wg wielkości mapy (pół oczka … średnica połowy mapy), okrąg pędzla
// na mapie (też po przybliżeniu), malowanie wody, jednostki imperialne; ~40 s
import puppeteer from 'puppeteer-core';
import fs from 'fs'; import os from 'os'; import path from 'path';
const PORT = process.env.PORT || 5230, OUT = process.env.OUT || 'br_';
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new',
  args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--window-size=1400,1000'], defaultViewport: { width: 1400, height: 1000 },
  userDataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'w3d-br-')) });
const page = await browser.newPage();
await page.setRequestInterception(true);
page.on('request', (r) => (/open-meteo/.test(r.url()) ? r.abort() : r.continue()));
page.on('pageerror', (e) => console.log('PAGEERR', e.message));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// oczko 7.5 km, 960 × 840 km: pół oczka 3.75 km, największy promień ¼ · 960 = 240 km (średnica połowy mapy)
await page.goto(`http://localhost:${PORT}/?start=52,19,5&lite=1&dx=7500&nx=128&ny=112`, { waitUntil: 'load' });
await page.waitForFunction(() => window.__sim && window.__sim.ready(), { timeout: 150000, polling: 500 });
const ui = () => page.evaluate(() => {
  const ring = document.getElementById('brushRing'), c = document.getElementById('cxy').getBoundingClientRect();
  return { brush: document.getElementById('brush').value, label: document.getElementById('brushV').textContent, slider: document.getElementById('brushS').value,
    ring: getComputedStyle(ring).display === 'none' ? 'hidden' : `${(ring.getBoundingClientRect().width / c.width).toFixed(4)} of map width`,
    water: window.__sim.landGrid().filter((v) => v === 3).length };
});
const log = async (k) => console.log(k.padEnd(14), JSON.stringify(await ui()));
const slide = (v) => page.evaluate((v) => { const s = document.getElementById('brushS'); s.focus(); s.value = v; s.dispatchEvent(new Event('input', { bubbles: true })); s.blur(); }, v);
await log('start');
await page.click('#tabs button[data-tab="ter"]');
await wait(300);
await page.click('#paint');
await page.select('#paintWhat', 'water');
await slide(0); await log('slider min');
await slide(1000); await log('slider max');            // okrąg = 0.5 szerokości mapy
await slide(560); await log('slider 560');
// mapa: okrąg pod kursorem, malowanie wody
await page.evaluate(() => document.body.classList.remove('drawer'));
await wait(300);
const bb = await (await page.$('#cxy')).boundingBox();
await page.mouse.move(bb.x + bb.width * 0.5, bb.y + bb.height * 0.45);
await page.mouse.move(bb.x + bb.width * 0.5, bb.y + bb.height * 0.5);
await log('hover map');
await page.mouse.down();
await wait(500);
await page.mouse.up();
await wait(300);
await log('painted water');
await page.screenshot({ path: OUT + 'ring.png', captureBeyondViewport: false });
await page.evaluate(() => window.__sim.zoom(2, 0.5, 0.5));
await wait(200);
await log('zoom ×2');                                   // okrąg 2× większy
await page.evaluate(() => window.__sim.zoom(1));
await page.click('#unitBtn');
await wait(200);
await log('imperial');
await page.click('#unitBtn');
await browser.close();
