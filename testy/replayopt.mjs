// wyłącznik powtórki (Settings → Replay): zapis działa, po odznaczeniu prawdziwym kliknięciem – zapis usunięty, nic nowego, pasek schowany,
// mapa wyższa; po przeładowaniu dalej wyłączona (w3d-ui); ponowne włączenie – pasek i zapis wracają; ~1 min
import puppeteer from 'puppeteer-core';
import fs from 'fs'; import os from 'os'; import path from 'path';
const PORT = process.env.PORT || 5230, OUT = process.env.OUT || 'rp_';
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new',
  args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--window-size=1400,1000'], defaultViewport: { width: 1400, height: 1000 },
  userDataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'w3d-rp-')) });
const page = await browser.newPage();
await page.setRequestInterception(true);
page.on('request', (r) => (/open-meteo/.test(r.url()) ? r.abort() : r.continue()));
page.on('pageerror', (e) => console.log('PAGEERR', e.message));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ready = () => page.waitForFunction(() => window.__sim && window.__sim.ready(), { timeout: 150000, polling: 500 });
const st = async (k) => console.log(k.padEnd(16), JSON.stringify(await page.evaluate(async () => {
  const r = await window.__sim.replay();
  return { rec: document.getElementById('pbRec').checked, n: r.n, mb: r.mb, bar: getComputedStyle(document.getElementById('replay')).display,
    mapH: Math.round(document.getElementById('mapInner').getBoundingClientRect().height), simH: +window.__sim.t().simHours.toFixed(1),
    hint: document.getElementById('pbRecMb').textContent };
})));
await page.goto(`http://localhost:${PORT}/?start=52,19,5&lite=1&dx=7500&nx=128&ny=112`, { waitUntil: 'load' });
await ready();
await wait(3000);
await st('on, running');
await page.click('#tabs button[data-tab="set"]');
await wait(300);
await page.click('#pbRec');
await wait(500);
await st('off (click)');
await wait(3000);
await st('off, +3 s');
await page.evaluate(() => document.getElementById('pbRec').scrollIntoView({ block: 'center' }));
await page.screenshot({ path: OUT + 'off.png', captureBeyondViewport: false });
await page.reload({ waitUntil: 'load' });
await ready();
await wait(3000);
await st('after reload');
await page.click('#tabs button[data-tab="set"]');
await wait(300);
await page.click('#pbRec');
await wait(3000);
await st('on again, +3 s');
await browser.close();
