// przełącznik znaczników stacji: Map overlays (stOn) i panel stacji (stOnP), zapamiętanie, dodanie stacji włącza znaczniki
import puppeteer from 'puppeteer-core';
import fs from 'fs'; import os from 'os'; import path from 'path';
const PORT = process.env.PORT || 5230, OUT = process.env.OUT || 'st_';
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new',
  args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--window-size=1400,1000'], defaultViewport: { width: 1400, height: 1000 },
  userDataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'w3d-st-')) });
const page = await browser.newPage();
await page.setRequestInterception(true);
page.on('request', (r) => (/open-meteo/.test(r.url()) ? r.abort() : r.continue()));
page.on('pageerror', (e) => console.log('PAGEERR', e.message));
const url = `http://localhost:${PORT}/?start=52,19,5&lite=1&dx=7500&nx=128&ny=112`;
await page.goto(url, { waitUntil: 'load' });
await page.waitForFunction(() => window.__sim && window.__sim.ready(), { timeout: 150000, polling: 500 });
await page.evaluate(() => { window.__sim.stop(); window.__sim.stations().importList([{ name: 'Alfa', xkm: 300, ykm: 400 }, { name: 'Beta', xkm: 600, ykm: 300 }]); });
const state = () => page.evaluate(() => ({ marks: document.querySelectorAll('#mapInner .stmark').length, stOn: document.getElementById('stOn').checked, stOnP: document.getElementById('stOnP').checked, n: window.__sim.stations().exportList().length }));
const res = [];
res.push(['start', await state()]);
// panel stacji: otwórz zakładkę Stations i odznacz „Show the stations on the map” prawdziwym kliknięciem
await page.evaluate(() => { if (document.body.classList.contains('noana')) document.querySelector('#anaBtn, [data-act="ana"]')?.click(); document.querySelector('#anaSeg button[data-a="st"]').click(); });
await new Promise((r) => setTimeout(r, 300));
await page.click('#stOnP');
res.push(['panel off', await state()]);
await page.screenshot({ path: OUT + 'off.png', captureBeyondViewport: false });
// dodanie stacji prawdziwym kliknięciem na mapie – znaczniki wracają
await page.click('#stAdd');
const r = await page.evaluate(() => { const b = document.getElementById('cxy').getBoundingClientRect(); return [b.left + b.width * 0.5, b.top + b.height * 0.6]; });
await page.mouse.click(r[0], r[1]);
await new Promise((r) => setTimeout(r, 500));
res.push(['after add', await state()]);
// Map overlays: odznacz stOn (zdarzenie change) i przeładuj – stan zapamiętany
await page.evaluate(() => { const e = document.getElementById('stOn'); e.checked = false; e.dispatchEvent(new Event('change')); });
res.push(['overlay off', await state()]);
await page.reload({ waitUntil: 'load' });
await page.waitForFunction(() => window.__sim && window.__sim.ready(), { timeout: 150000, polling: 500 });
await new Promise((r) => setTimeout(r, 500));
res.push(['after reload', await state()]);
await page.evaluate(() => { const e = document.getElementById('stOn'); e.checked = true; e.dispatchEvent(new Event('change')); });
res.push(['overlay on', await state()]);
await page.screenshot({ path: OUT + 'on.png', captureBeyondViewport: false });
for (const [k, v] of res) console.log(k.padEnd(13), JSON.stringify(v));
await browser.close();
