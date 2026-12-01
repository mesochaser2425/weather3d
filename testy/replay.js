// powtórka: zapis co termin, odczyt zapisanej chwili wobec pól na żywo z tej samej chwili, zrzuty, czyszczenie
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
for (let k = 0; k < 1200 && !sim.ready(); k++) await wait(500);
sim.stop();
// krok czasowy z dwóch kroków (zależy od oczka) i wyrównanie do terminu – zapisy są co 30 min czasu symulacji
const h0 = (await sim.run(1)).simHours, h1 = (await sim.run(1)).simHours, dt = Math.round((h1 - h0) * 3600);
const steps = Math.round(1800 / dt);
await sim.run(Math.round(((1800 - Math.round(h1 * 3600) % 1800) % 1800) / dt));
log('dt', dt, 'steps/termin', steps);
const r1 = await sim.run(steps * 12);
const t1 = Math.round(r1.simHours * 3600);
const F = ['T2', 'PR', 'PSL', 'DBZ', 'TS', 'PACC', 'COVER', 'U10'];
const live = Object.fromEntries(F.map((f) => [f, sim.sfcGrid(f).v.slice()]));
const pbase = sim.sfcGrid('PBASE').v;
live.PACC = live.PACC.map((x, i) => x - pbase[i]);
document.getElementById('fieldH').value = '20'; document.getElementById('fieldH').dispatchEvent(new Event('change'));
sim.draw(); await wait(600); await shot('live');
const r2 = await sim.run(steps * 12);
let r = await sim.replay();
log('after', r2.simHours.toFixed(1), 't1', t1, 'h; saved', r.n, 'from', r.times[0], 'to', r.times[r.n - 1], r.mb, 'MB', r.fields, 'fields');
for (const f of F) {
  const g = await sim.replay(t1, f);
  let mx = 0, mi = 0;
  for (let i = 0; i < g.v.length; i++) { const d = Math.abs(g.v[i] - live[f][i]); if (d > mx) { mx = d; mi = i; } }
  log(f, 'max |replay − live|', mx.toPrecision(3), 'at value', live[f][mi].toPrecision(5), 'on', g.on);
}
await sim.replay(t1);
sim.draw(); await wait(600); await shot('replay');
log('label', document.getElementById('pbV').textContent, '|', document.getElementById('pbMem').textContent, '| tag', document.getElementById('replayTag').textContent);
await sim.replay(null);
sim.draw(); await wait(400); await shot('back_live');
r = await sim.replay('clear');
log('cleared', r.n, r.mb);
