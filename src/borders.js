// Granice krajów i regionów na mapie domeny (Natural Earth 1:10 mln, domena publiczna; public/borders – generator testy/granice.mjs).
// Rodzaje: c – między krajami, r – między regionami (województwa, landy, stany; we Francji, Włoszech, Hiszpanii regiony, w Wielkiej
// Brytanii Anglia / Szkocja / Walia / Irlandia Płn.), s – drugi rząd w tych krajach (departamenty, prowincje), tylko po przybliżeniu.
// Ten sam rzut co teren i miejscowości (geo.js fetchCities). Warstwa SVG nad płótnem mapy w kilometrach domeny – przybliżanie
// i przesuwanie zmienia tylko viewBox; grubość linii stała na ekranie (vector-effect).
const tiles = new Map();
function tile(la, lo) {
  const k = `${la}_${lo}`;
  if (!tiles.has(k)) tiles.set(k, fetch(`borders/${k}.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})));
  return tiles.get(k);
}

// ścieżki SVG (x w prawo od lewego brzegu widocznej mapy, y w dół od górnego brzegu, km) – { c, r, s }
export async function fetchBorders(lat0, lon0, lx, ly) {
  const kx = 111.32 * Math.cos(lat0 * Math.PI / 180);
  const s = Math.max(-90, lat0 - ly / 2 / 111.32 - 0.25), n = Math.min(90, lat0 + ly / 2 / 111.32 + 0.25);
  const w = lon0 - lx / 2 / kx - 0.25, e = lon0 + lx / 2 / kx + 0.25;
  const jobs = [];
  for (let la = Math.floor(s / 5) * 5; la < n; la += 5) {
    for (let lo = Math.floor(w / 5) * 5; lo < e && lo < Math.floor(w / 5) * 5 + 360; lo += 5) {
      const lw = ((lo + 180) % 360 + 360) % 360 - 180;            // przez południk 180°
      jobs.push(tile(la, lw).then((t) => [la, lw, t]));
    }
  }
  const out = { c: [], r: [], s: [] }, m = 2;
  for (const [la, lo, t] of await Promise.all(jobs)) {
    for (const k of ['c', 'r', 's']) {
      for (const q of t[k] || []) {
        let X = 0, Y = 0, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        const pts = [];
        for (let i = 0; i < q.length; i += 2) {
          X += q[i]; Y += q[i + 1];
          let d = lo + X / 1000 - lon0;
          d -= 360 * Math.round(d / 360);
          const x = d * kx + lx / 2, y = ly / 2 - (la + Y / 1000 - lat0) * 111.32;
          pts.push(x, y);
          if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
        if (x1 < -m || x0 > lx + m || y1 < -m || y0 > ly + m) continue;
        let p = `M${pts[0].toFixed(2)} ${pts[1].toFixed(2)}`;
        for (let i = 2; i < pts.length; i += 2) p += `L${pts[i].toFixed(2)} ${pts[i + 1].toFixed(2)}`;
        out[k].push(p);
      }
    }
  }
  return { c: out.c.join(''), r: out.r.join(''), s: out.s.join('') };
}

// warstwa na mapie: set(ścieżki | null), view(mz) przy zoomie, show(widoczność), on – { c, r } z przełączników
export function createBorders(box, LX, LY, on) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.id = 'borders';
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('viewBox', `0 0 ${LX} ${LY}`);
  const mk = (cls) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('class', cls); svg.appendChild(p); return p; };
  // od spodu: drugi rząd, obrzeże i kreski regionów, obrzeże i linia krajów
  const P = { s: mk('bs'), rh: mk('brh'), r: mk('br'), h: mk('bh'), c: mk('bc') };
  box.insertBefore(svg, box.firstElementChild ? box.firstElementChild.nextSibling : null);   // zaraz nad płótnem mapy
  let data = null, vis = true, z = { x: 0, y: 0, s: 1 };
  function upd() {
    const o = on(), Lv = Math.max(LX, LY) / z.s;
    svg.style.display = vis && data && (o.c || o.r) ? '' : 'none';
    P.c.style.display = P.h.style.display = o.c ? '' : 'none';
    P.r.style.display = P.rh.style.display = o.r ? '' : 'none';
    P.s.style.display = o.r && Lv <= 300 ? '' : 'none';              // departamenty, prowincje – od ~300 km widocznej mapy
  }
  return {
    set(d) {
      data = d;
      P.c.setAttribute('d', d ? d.c : ''); P.h.setAttribute('d', d ? d.c : '');
      P.r.setAttribute('d', d ? d.r : ''); P.rh.setAttribute('d', d ? d.r : ''); P.s.setAttribute('d', d ? d.s : '');
      upd();
    },
    view(mz) {
      z = { x: mz.x, y: mz.y, s: mz.s };
      svg.setAttribute('viewBox', `${mz.x * LX} ${mz.y * LY} ${LX / mz.s} ${LY / mz.s}`);
      upd();
    },
    show(v) { vis = v; upd(); },
    update: upd,
  };
}
