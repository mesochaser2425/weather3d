// Skale kolorów – klasy progowe [od wartości → kolor]: suma opadu, pokrywa śnieżna (cm) – z obrazków użytkownika; temperatura
// i punkt rosy (z pikseli obrazka WX Charts), wiatr (km/h), natężenie opadu i CAPE – jak na WX Charts (wxcharts.com); uskok wiatru, SRH i SCP – jak na Meteologix
// (obrazki użytkownika). Jedna definicja dla mapy (WGSL), legend (CSS) i map rysowanych na CPU (mapa synoptyczna).
// step: true – klasy stałe (jeden kolor w klasie, jak na Meteologix); bez – kolor płynnie między progami (kolor progu = kolor klasy).

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

export const WXS = [
  // temperatura – skala WX Charts (obrazek użytkownika: mapa ICON-EU z wxcharts.com, 29 XI 2026): 100 klas po 1 °C od −50 do 49 °C,
  // kolory odczytane z pikseli paska legendy (mediana środka klasy, pasek 11 px na klasę); podpisy co 6 °C jak na WX Charts (−50, −47…)
  { key: 'temp', unit: '°C', tk: [-44, -38, -32, -26, -20, -14, -8, -2, 4, 10, 16, 22, 28, 34, 40],
    t: Array.from({ length: 100 }, (_, k) => k - 50),
    c: ['#fbc49b', '#e6ad90', '#cd9882', '#b78378', '#9b7269', '#845d60', '#6d4755', '#563549', '#401e3e', '#2a0a32', '#2a0229', '#2f0433',
      '#360a37', '#3d0d3d', '#471044', '#4e1250', '#541858', '#5d1a5e', '#652065', '#6f236f', '#8d368c', '#944494', '#9f549d', '#a564a3',
      '#ab74ae', '#b482b6', '#bc92bd', '#c6a3c4', '#ccb3cb', '#d5c3d4', '#c7cad0', '#b2b7c6', '#9ea3bb', '#898fb1', '#757ba6', '#5f689c',
      '#48548d', '#344182', '#1f2d76', '#09196a', '#162d72', '#27437d', '#38578c', '#486e9a', '#5a85a7', '#6b99b5', '#7bb2c4', '#8fc5d2',
      '#9fdcde', '#aef2ec', '#7ecda9', '#72c29b', '#69b78d', '#62ac80', '#57a371', '#4d9c62', '#429053', '#398947', '#307d39', '#257428',
      '#1b6919', '#2e741d', '#438224', '#588d2b', '#6e9a31', '#84a836', '#98b33a', '#adc141', '#c5cd44', '#dad84c', '#efe654', '#e5d149',
      '#e0b944', '#d4a53c', '#c99034', '#c07c31', '#b96328', '#ae4f24', '#a6381c', '#9d2414', '#84170c', '#7b140c', '#731309', '#6b1009',
      '#610e06', '#5a0b06', '#510905', '#4c0502', '#410403', '#390100', '#2d0909', '#432320', '#593d38', '#6f5653', '#856f69', '#9b8a80',
      '#b2a499', '#c8bdb2', '#ded6cb', '#f3f1e4'] },
  { key: 'wind', unit: 'km/h',
    t: [0, 9, 19, 28, 37, 46, 56, 65, 74, 83, 93, 102, 111, 120, 130, 139, 148, 157, 167, 176, 185, 194, 204, 213, 222, 231, 241, 259],
    c: ['#e4f0fa', '#a8d0f0', '#7090d8', '#5a3a9a', '#3a9a3a', '#a8d040', '#f0e030', '#f0a020', '#e84020', '#b01818', '#781838',
      '#c030b0', '#e070d0', '#f0b8e8', '#d8d8d8', '#b0b0b0', '#888888', '#404040', '#706040', '#988850', '#b8b878', '#90a888',
      '#508878', '#285858', '#e08070', '#f05868', '#f8a0b0', '#fcd8e0'] },
  // suma opadu [mm] – skala z obrazka użytkownika (X 2026; poniżej 0.1 mm bez koloru)
  { key: 'psum', unit: 'mm',
    t: [0.1, 1, 2, 3, 5, 7, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 125, 150, 175, 200, 250, 300, 400, 500],
    c: ['#dedef2', '#b4d7ff', '#75baff', '#359aff', '#0482ff', '#0069d2', '#00367f', '#148f1b', '#1acf05', '#63ed07', '#fff42b', '#e8dc00',
      '#f06000', '#ff7f27', '#ffa66a', '#f84e78', '#f71e54', '#bf0000', '#880000', '#64007f', '#c200fb', '#dd66ff', '#eba6ff', '#f9e6ff',
      '#d4d4d4', '#969696'] },
  // natężenie opadu – deszcz [mm/h], skala „Rain” z WX Charts (obrazek użytkownika, odcienie przybliżone)
  { key: 'prate', unit: 'mm/h',
    t: [0.1, 0.25, 0.4, 0.6, 0.8, 1.1, 1.5, 2, 2.5, 3.2, 4, 5.5, 7.5, 11, 15, 22, 30, 45, 60, 100, 240],
    c: ['#b8e4ee', '#78c4f0', '#3a7ee8', '#2040e0', '#1818b8', '#4a2ab8', '#0e6a14', '#2ea02e', '#f4ec10', '#f8c010', '#f88a10',
      '#f04a14', '#d81414', '#a80c0c', '#780a0a', '#4a0c0a', '#5a2a1e', '#8a5a48', '#b89488', '#dcc4bc', '#f4ece8'] },
  // pokrywa śnieżna [cm] – skala z obrazka użytkownika (X 2026; poniżej 0.1 cm bez koloru)
  { key: 'snow', unit: 'cm',
    t: [0.1, 0.5, 1, 2, 3, 4, 5, 7, 10, 15, 20, 30, 40, 50, 60, 70, 80, 100, 150, 200, 250, 300, 400],
    c: ['#dcdcfa', '#aaaac8', '#75baff', '#359aff', '#0482ff', '#0069d2', '#004f9d', '#00327f', '#4b007f', '#64007f', '#9100bb', '#c200fb',
      '#d135ff', '#eba6ff', '#f4ceff', '#fab2cb', '#ff9697', '#ff6e6e', '#df093f', '#bf0000', '#a40000', '#880000', '#460000'] },
  { key: 'cape', unit: 'J/kg',
    t: [0, 200, 400, 600, 800, 1000, 1200, 1400, 1600, 1800, 2000, 2200, 2400, 2600, 2800, 3000, 3400, 3800, 4200, 4600, 5000, 5400, 5800, 6200, 7000],
    c: ['#d8d8dc', '#b4b4b8', '#909094', '#80c080', '#40a040', '#f8f800', '#f8d000', '#f8a000', '#f86c00', '#f02000', '#c00018',
      '#d02048', '#d83c78', '#e054a8', '#f070d8', '#f0b8e8', '#c8a8d8', '#a888b8', '#808090', '#484850', '#3a1a8a', '#4a3aa8',
      '#5a60c0', '#6a90d8', '#a0e8f8'] },
  // natężenie opadu śniegu [mm/h warstwy śniegu ≈ 10 × woda], skala „Snow” z WX Charts (tylko na mapie natężenia opadu)
  { key: 'psnow', unit: 'mm/h',
    t: [2, 5, 10, 20, 30, 40, 70, 100, 150],
    c: ['#e0b4ec', '#b070d0', '#7a2a9a', '#8c1e7e', '#a83c98', '#c060b0', '#d68cd0', '#e8b4e4', '#fae8fa'] },
  // satelita IR (temperatura wierzchołków) – skala „Satellite Cloud Tops Alert” z obrazka użytkownika; kolory odczytane na oko (obrazek bez pliku), między podpisami po równo jak na pasku
  { key: 'ir', unit: '°C', tk: [-90, -80, -70, -65, -60, -55, -50, -45, -40, -30, -10, 0, 10, 30, 50],
    t: [-90, -85, -80, -75, -70, -67.5, -65, -62.5, -60, -57.5, -55, -52.5, -50, -47.5, -45, -42.5, -40, -31, -30, -20, -10, -5, 0, 5, 10, 20, 30, 40, 50],
    c: ['#000000', '#4a0a0a', '#800000', '#b80000', '#f00000', '#ff3c00', '#ff8000', '#ffaa00', '#ffdc00', '#f0ff00', '#b0ff00', '#50f000', '#00e840', '#00e8c0', '#20d0ff',
      '#30a0ff', '#1060ff', '#000080', '#ffffff', '#e4e4e4', '#c8c8c8', '#b8b8b8', '#a8a8a8', '#989898', '#888888', '#606060', '#404040', '#222222', '#080808'] },
  // ciśnienie na poziomie morza [hPa] – stała skala jak na Meteologix (niże fioletowo-niebieskie, ~1010 zielenie, wyże żółcie → czerwienie;
  // odcienie przybliżone, bez obrazka wzorcowego); wcześniej zakres ruchomy z pola – ten sam kolor znaczył co chwila inne ciśnienie
  { key: 'mslp', unit: 'hPa', tk: [920, 950, 970, 990, 1000, 1010, 1020, 1030, 1040],
    t: [900, 920, 940, 950, 960, 970, 980, 985, 990, 995, 1000, 1005, 1010, 1015, 1020, 1025, 1030, 1035, 1040, 1050],
    c: ['#2a0a3c', '#4b1464', '#6e2896', '#8c3cbe', '#6450d2', '#3c6edc', '#3c96eb', '#46b4f0', '#5ac8e6', '#64d2be', '#6edc96',
      '#96e173', '#c3e65f', '#f0eb50', '#f5d241', '#f5af37', '#f08c2d', '#e65f28', '#d23228', '#aa1e3c'] },
  // odbiciowość radaru [dBZ] – skala z obrazka użytkownika (XI 2026, ciągła, bez podpisów): kolory odczytane z pikseli co 2.5 dBZ, liniowo;
  // przejście od bieli do żółtego to 30–35 dBZ (użytkownik), więc początek paska (w obrazku przezroczysty) −2.5, koniec 67.5 dBZ:
  // granat ~20, błękit ~25 (deszcz warstwowy ~1–3 mm/h), żółty ~35, pomarańcz ~40, czerwień ~45–50, fiolet ~55+ (grad)
  { key: 'radar', unit: 'dBZ', tk: [0, 10, 20, 30, 40, 50, 60],
    t: [-2.5, 0, 2.5, 5, 7.5, 10, 12.5, 15, 17.5, 20, 22.5, 25, 27.5, 30, 32.5, 35, 37.5, 40, 42.5, 45, 47.5, 50, 52.5, 55, 57.5, 60, 62.5, 65, 67.5],
    c: ['#ffffff', '#f3eaf8', '#e3d6ea', '#ccc3d5', '#b1b1bb', '#9095a8', '#6c739e', '#48529b', '#232f9f', '#0b47c9', '#0b81fc', '#449ae8',
      '#7cb2d6', '#b4cbc3', '#ece3af', '#e8cb7c', '#e2b347', '#db971d', '#c8691d', '#b53a1e', '#b72428', '#d73643', '#ef3378', '#d21bd2', '#db48db', '#e475e4', '#eda2ed', '#f6d1f6', '#fffeff'] },
  // uskok wiatru 0–6 i 0–1 km [węzły] – skala Meteologix z obrazka użytkownika (XI 2026): klasy stałe, kolory odczytane z pikseli;
  // podziałka – co druga granica klas (na Meteologix podpisy na zmianę nad i pod paskiem). Progi są w węzłach (użytkownik; wcześniej
  // brane jako m/s – mapa ~2× za blada): pole modelu w m/s, render.wgsl przelicza je na węzły przed paletą; legenda w kt w obu układach jednostek
  { key: 'shear', unit: 'kt', step: true, tk: [10, 20, 30, 40, 60, 80, 100],
    t: [0, 5, 10, 15, 20, 25, 30, 35, 40, 50, 60, 70, 80, 90, 100, 120],
    c: ['#ffffff', '#d3ecff', '#6eb6ff', '#0182ff', '#148f1f', '#1acd04', '#67ef07', '#fff72e', '#eade04', '#ff7d2a', '#f71d55', '#b3050f',
      '#c200ff', '#e169ff', '#ecabff', '#f3e1f8'] },
  // SRH 0–3 i 0–1 km [m²/s²] – Meteologix (obrazek użytkownika), klasy stałe; −300 to tylko początek najniższej klasy (< −250)
  { key: 'srh', unit: 'm²/s²', step: true, tk: [-200, -100, -25, 50, 150, 250, 350, 500, 700, 1000],
    t: [-300, -250, -200, -150, -100, -50, -25, 25, 50, 100, 150, 200, 250, 300, 350, 400, 500, 600, 700, 800, 1000, 1250, 1500],
    c: ['#003887', '#006eda', '#0484ff', '#399dff', '#7abcff', '#daefff', '#ffffff', '#abee5c', '#5cec00', '#19c505', '#a1c90f', '#e4d700',
      '#f7ec1c', '#fca06c', '#f84979', '#f81b52', '#c8050e', '#8b0000', '#670074', '#cc00ff', '#dc63ff', '#f1adff', '#ffffff'] },
  // SCP (supercell composite parameter) – Meteologix (obrazek użytkownika), klasy stałe; ujemne (lewoskrętne) – biel jak < 0.2
  { key: 'scp', unit: '', step: true, tk: [0.5, 1, 2, 3, 4, 6, 8, 10, 15, 20, 30, 50],
    t: [0, 0.2, 0.5, 1, 2, 3, 4, 6, 8, 10, 15, 20, 25, 30, 40, 50],
    c: ['#ffffff', '#d3ecff', '#6eb6ff', '#0067d4', '#16920d', '#65ec06', '#fff42d', '#e8dc00', '#fd8823', '#f91959', '#870000', '#650086',
      '#c800ff', '#e169ff', '#ecabff', '#b27550'] },
];
for (const s of WXS) s.rgb = s.c.map(hex);
export const WX_INDEX = Object.fromEntries(WXS.map((s, i) => [s.key, i]));
// identyfikatory skal w render.wgsl / fields.js (cmap): 22 + numer skali (0–7); ciśnienie – cmap 40 (30 i 31 zajęte: fronty, typ powierzchni)
export const WX_CMAP0 = 22;
export const WX_MSLP = 40;
// skale Meteologix: cmap 41 uskok wiatru, 42 SRH, 43 SCP (render.wgsl: cmapOf i wxPal z WX_SHEAR, WX_SRH, WX_SCP)
const WX_EXTRA = { 41: 'shear', 42: 'srh', 43: 'scp' };
export const wxOf = (cm) => (cm === WX_MSLP ? WX_INDEX.mslp : cm >= WX_CMAP0 && cm < WX_CMAP0 + 8 ? cm - WX_CMAP0 : WX_EXTRA[cm] ? WX_INDEX[WX_EXTRA[cm]] : -1);

// kolor płynnie interpolowany między progami (kolor progu = kolor klasy z WX Charts)
export function wxColor(key, v) {
  const s = WXS[WX_INDEX[key]];
  let n = 0;
  while (n < s.t.length - 1 && v >= s.t[n + 1]) n++;
  if (n >= s.t.length - 1 || s.step) return s.rgb[n];
  const f = Math.min(1, Math.max(0, (v - s.t[n]) / (s.t[n + 1] - s.t[n])));
  return s.rgb[n].map((c, k) => c + (s.rgb[n + 1][k] - c) * f);
}
const rgbCss = (c) => `rgb(${c.map((x) => Math.round(255 * x)).join(',')})`;
// pasek legendy: równe klasy (jak na WX Charts)
export function wxLegendCss(i) {
  const s = WXS[i], n = s.rgb.length;
  if (s.step) return 'linear-gradient(90deg,' + s.rgb.map((c, k) => `${rgbCss(c)} ${(100 * k / n).toFixed(2)}% ${(100 * (k + 1) / n).toFixed(2)}%`).join(',') + ')';
  return 'linear-gradient(90deg,' + s.rgb.map((c, k) => `${rgbCss(c)} ${(100 * k / (n - 1)).toFixed(2)}%`).join(',') + ')';
}
// podziałka legendy: co któryś próg (albo wybrane progi tk), położenie na początku klasy
export function wxTicks(i) {
  const s = WXS[i], n = s.t.length, step = n > 26 ? 3 : 2;
  // klasy stałe: granica klas k − 1 i k (próg t[k]) w k/n paska
  if (s.step) return (s.tk || s.t.slice(1)).map((v) => [v, s.t.indexOf(v) / n]);
  if (s.tk) return s.tk.map((v) => [v, s.t.indexOf(v) / (n - 1)]);
  return s.t.map((t, k) => [t, k / (n - 1)]).filter((x, k) => k > 0 && k < n - 1 && k % step === 0);
}
// stałe WGSL: progi i kolory każdej skali + funkcja wxPal(p, v)
export const WX_WGSL = WXS.map((s, i) => `var<private> WXT${i}: array<f32, ${s.t.length}> = array<f32, ${s.t.length}>(${s.t.map((v) => v.toFixed(2)).join(', ')});\n`
  + `var<private> WXC${i}: array<vec3f, ${s.t.length}> = array<vec3f, ${s.t.length}>(${s.rgb.map((c) => `vec3f(${c.map((x) => x.toFixed(4)).join(', ')})`).join(', ')});\n`).join('')
  + `fn wxPal(p: u32, v: f32) -> vec3f {\n  switch p {\n`
  + WXS.map((s, i) => `    case ${i}u: { var n = 0u; for (var k = 1u; k < ${s.t.length}u; k++) { if (v >= WXT${i}[k]) { n = k; } } `
    + (s.step ? `return WXC${i}[n]; }\n` : `let m = min(n + 1u, ${s.t.length - 1}u); return mix(WXC${i}[n], WXC${i}[m], clamp((v - WXT${i}[n]) / max(WXT${i}[m] - WXT${i}[n], 1e-6), 0.0, 1.0)); }\n`)).join('')
  + `    default: { return vec3f(0.5); }\n  }\n}\n`
  + `const WX_RADAR: u32 = ${WX_INDEX.radar}u;\nconst WX_SHEAR: u32 = ${WX_INDEX.shear}u;\nconst WX_SRH: u32 = ${WX_INDEX.srh}u;\nconst WX_SCP: u32 = ${WX_INDEX.scp}u;\n`
  + `fn wxMin(p: u32) -> f32 {\n  switch p {\n` + WXS.map((s, i) => `    case ${i}u: { return ${s.t[0].toFixed(2)}; }\n`).join('') + `    default: { return 0.0; }\n  }\n}\n`;
