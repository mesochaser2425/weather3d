// Generator public/borders: granice krajów i regionów (Natural Earth 1:10 mln, domena publiczna) w kaflach 5° × 5° jak public/cities.
// Wejście: ne_10m_admin_1_states_provinces.geojson (https://github.com/nvkelso/natural-earth-vector, katalog geojson).
// Użycie: node testy/granice.mjs <plik .geojson> [katalog wyjścia, domyślnie public/borders]
//
// Granice liczone z wielokątów jednostek 1. rzędu: wielokąty mają wspólne krawędzie z tymi samymi wierzchołkami (sprawdzone:
// Polska – 4249 km wspólnych krawędzi przy 4242 km w zbiorze linii NE), więc odcinek należący do dwóch wielokątów to granica,
// a odcinek jednego wielokąta – brzeg morza (pomijany). Rodzaj: c – między krajami, r – między regionami, s – wewnątrz regionu
// (podział drugiego rzędu, rysowany dopiero po przybliżeniu). Regiony: w większości krajów jednostki NE (województwa, landy, kraje
// Czech i Słowacji, stany USA); gdzie NE ma jednostki drugiego rzędu, regiony z pola region (Francja, Włochy, Hiszpania, Belgia…),
// w Wielkiej Brytanii z geonunit (Anglia, Szkocja, Walia, Irlandia Płn.).
//
// Kafel {la}_{lo}.json: { c: [[x0, y0, dx1, dy1, …], …], r: […], s: […] } – współrzędne w 1/1000° od rogu SW kafla (x – długość,
// y – szerokość), pierwszy punkt bezwzględnie, dalej przyrosty. Odcinek należy do kafla swojego początku; odcinki dłuższe niż
// 0.2° podzielone (proste granice w Afryce i Ameryce) – strona wczytuje kafle wokół domeny z zapasem 0.25°.
import fs from 'fs';
import path from 'path';

const [src, outDir = 'public/borders'] = process.argv.slice(2);
if (!src) { console.error('node testy/granice.mjs <ne_10m_admin_1_states_provinces.geojson> [katalog]'); process.exit(1); }
const g = JSON.parse(fs.readFileSync(src, 'utf8'));

// kraje, w których regiony to grupy jednostek NE (jednostki NE są tam drugiego rzędu albo bardzo drobne)
const BY_REGION = new Set(['FRA', 'ITA', 'ESP', 'BEL', 'SVN', 'MKD', 'LVA', 'MLT', 'PHL', 'UGA', 'BFA', 'GIN', 'BIH', 'LKA']);
const BY_GEONUNIT = new Set(['GBR']);
const feats = g.features.filter((f) => f.geometry).map((f) => {
  const p = f.properties, c = p.adm0_a3;
  const grp = BY_REGION.has(c) && p.region ? p.region : BY_GEONUNIT.has(c) && p.geonunit ? p.geonunit : p.adm1_code;
  return { c, grp: `${c}|${grp}`, rings: f.geometry.type === 'Polygon' ? f.geometry.coordinates : f.geometry.coordinates.flat() };
});

// odcinki: klucz z wierzchołków zaokrąglonych do 1e-6°, właściciele (indeksy jednostek)
const kp = (p) => `${Math.round(p[0] * 1e6)},${Math.round(p[1] * 1e6)}`;
const skey = (a, b) => { const ka = kp(a), kb = kp(b); return ka < kb ? `${ka};${kb}` : `${kb};${ka}`; };
const own = new Map();
feats.forEach((f, n) => {
  for (const r of f.rings) for (let i = 1; i < r.length; i++) {
    const k = skey(r[i - 1], r[i]), o = own.get(k);
    if (!o) own.set(k, [n]); else if (o[o.length - 1] !== n) o.push(n);
  }
});
const kind = (o) => {
  if (o.length !== 2) return null;
  const [a, b] = o.map((n) => feats[n]);
  return a.c !== b.c ? 'c' : a.grp !== b.grp ? 'r' : 's';
};

// łańcuchy: kolejne odcinki pierścienia tego samego rodzaju, każdy odcinek raz
const runs = { c: [], r: [], s: [] };
const done = new Set();
for (const f of feats) for (const r of f.rings) {
  let cur = null, ck = null;
  for (let i = 1; i < r.length; i++) {
    const k = skey(r[i - 1], r[i]), t = done.has(k) ? null : kind(own.get(k));
    if (!t) { cur = null; continue; }
    done.add(k);
    if (!cur || ck !== t) { cur = [r[i - 1]]; ck = t; runs[t].push(cur); }
    cur.push(r[i]);
  }
}

// zagęszczenie długich odcinków (≤ 0.2°) i podział na kafle wg początku odcinka
const tiles = new Map();
const tkey = (p) => `${Math.floor(p[1] / 5) * 5}_${Math.floor(p[0] / 5) * 5}`;
const stat = { c: 0, r: 0, s: 0, pts: 0 };
for (const t of ['c', 'r', 's']) for (const run of runs[t]) {
  const pts = [run[0]];
  for (let i = 1; i < run.length; i++) {
    const a = run[i - 1], b = run[i];
    let dl = b[0] - a[0];
    if (Math.abs(dl) > 180) dl -= 360 * Math.sign(dl);                // przez południk 180°
    const n = Math.ceil(Math.max(Math.abs(dl), Math.abs(b[1] - a[1])) / 0.2);
    for (let m = 1; m <= n; m++) { let x = a[0] + dl * m / n; x -= 360 * Math.round(x / 360); pts.push([x, a[1] + (b[1] - a[1]) * m / n]); }
  }
  let piece = null, pk = null;
  for (let i = 1; i < pts.length; i++) {
    const k = tkey(pts[i - 1]);
    if (k !== pk) {
      pk = k;
      piece = [pts[i - 1]];
      if (!tiles.has(k)) tiles.set(k, { c: [], r: [], s: [] });
      tiles.get(k)[t].push(piece);
    }
    piece.push(pts[i]);
  }
  stat[t]++;
}

// zapis: 1/1000° od rogu kafla, przyrosty, bez powtórzonych punktów
fs.mkdirSync(outDir, { recursive: true });
for (const f of fs.readdirSync(outDir)) if (f.endsWith('.json')) fs.unlinkSync(path.join(outDir, f));
let bytes = 0;
for (const [k, tl] of tiles) {
  const [la, lo] = k.split('_').map(Number), out = {};
  for (const t of ['c', 'r', 's']) {
    const arr = [];
    for (const piece of tl[t]) {
      const q = [];
      let px = null, py = null;
      for (const p of piece) {
        let dlon = p[0] - lo;
        dlon -= 360 * Math.round((dlon - 2.5) / 360);                   // punkt końcowy za południkiem 180° – przy kaflu
        const x = Math.round(dlon * 1000), y = Math.round((p[1] - la) * 1000);
        if (x === px && y === py) continue;
        if (px === null) q.push(x, y); else q.push(x - px, y - py);
        px = x; py = y;
      }
      if (q.length >= 4) { arr.push(q); stat.pts += q.length / 2; }
    }
    if (arr.length) out[t] = arr;
  }
  if (!Object.keys(out).length) continue;
  const s = JSON.stringify(out);
  bytes += s.length;
  fs.writeFileSync(path.join(outDir, `${k}.json`), s);
}
console.log(`kafle ${tiles.size}, łańcuchy c ${stat.c} r ${stat.r} s ${stat.s}, punkty ${stat.pts}, ${(bytes / 1e6).toFixed(2)} MB`);
