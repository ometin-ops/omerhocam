// "Dünyam" oyununun çizimleri: 3 dünya, her birinde 6 yapı, her yapı 3 aşama.
// Yapılar yerel koordinatta çizilir: taban ortası (0,0), yukarı doğru eksi y.
const AZ = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// Boya seçenekleri: [ana, koyu, açık]
export const RENKLER = [
  ['#FF7A59', '#D9553A', '#FFB59E'], ['#FFC629', '#E09A00', '#FFE38C'], ['#2FBF94', '#1B8F6E', '#8FE3C8'],
  ['#4DA8F0', '#2A7CC4', '#A9D8FB'], ['#8B6FE8', '#6248BF', '#C9BAFA'], ['#FF7FAE', '#DB4F85', '#FFC1D8'],
];

const R = (x, y, w, h, f, rx = 0, ek = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" ${ek}/>`;
const C = (x, y, r, f, ek = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${ek}/>`;
const E = (x, y, rx, ry, f, ek = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${ek}/>`;
const P = (d, f, ek = '') => `<path d="${d}" fill="${f}" ${ek}/>`;
const L = (d, s, w = 2, ek = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${ek}/>`;
const G = (t, ic) => `<g transform="${t}">${ic}</g>`;
const an = s => AZ ? '' : s;
const don = (sure, yon = 1) => an(`<animateTransform attributeName="transform" type="rotate" values="0;${yon * 360}" dur="${sure}s" repeatCount="indefinite"/>`);
const salla = (a, sure) => an(`<animateTransform attributeName="transform" type="rotate" values="${-a};${a};${-a}" dur="${sure}s" repeatCount="indefinite" calcMode="spline" keyTimes="0;.5;1" keySplines=".4 0 .6 1;.4 0 .6 1"/>`);
const yuz = (dx, dy, sure) => an(`<animateTransform attributeName="transform" type="translate" values="0 0;${dx} ${dy};0 0" dur="${sure}s" repeatCount="indefinite" calcMode="spline" keyTimes="0;.5;1" keySplines=".4 0 .6 1;.4 0 .6 1"/>`);
const yan = (v, sure, begin = 0) => an(`<animate attributeName="opacity" values="${v}" dur="${sure}s" begin="${begin}s" repeatCount="indefinite"/>`);
const golge = (rx, op = .16) => E(0, 1, rx, rx * .11 + 2, '#1E1838', `opacity="${op}"`);
const INK = '#2D2A4A', AHSAP = '#A9714B', AHSAPK = '#7E4F31', AHSAPA = '#C98F63', TAS = '#D9D3E3', TASK = '#B3ABC4', KREM = '#FFF6E3', CAM = '#BFE8FF';
// Yuvarlak üstlü kapı, ışıklı pencere, sallanan bayrak
const kapi = (x, w, h, f = AHSAPK) => P(`M${x - w / 2} 0 V${-h + w / 2} A${w / 2} ${w / 2} 0 0 1 ${x + w / 2} ${-h + w / 2} V0 Z`, f) + C(x + w * .24, -h * .42, 1.3, '#FFD166');
const pen = (x, y, w, h, f = '#FFE9A8') => R(x - w / 2, y, w, h, f, Math.min(w, h) * .3, `stroke="#fff" stroke-width="1.8"`) + L(`M${x} ${y + 1} V${y + h - 1}`, '#fff', 1.2);
const bayrak = (x, y, f, h = 20) => L(`M${x} ${y} V${y - h}`, '#8E88A8', 1.8) + `<path d="M${x} ${y - h} q6 -3 10 0 t9 0 v9 q-5 3 -9 0 t-10 0 z" fill="${f}">${an(`<animate attributeName="d" values="M${x} ${y - h} q6 -3 10 0 t9 0 v9 q-5 3 -9 0 t-10 0 z;M${x} ${y - h} q6 3 10 0 t9 0 v9 q-5 -3 -9 0 t-10 0 z;M${x} ${y - h} q6 -3 10 0 t9 0 v9 q-5 3 -9 0 t-10 0 z" dur="2.4s" repeatCount="indefinite"/>`)}</path>`;
const cicek = (x, y, f, h = 13) => L(`M${x} ${y} V${y - h}`, '#3F9E6B', 1.8) + P(`M${x} ${y - h * .4} q5 -5 7 -1 q-3 4 -7 1`, '#4DB57C') + [0, 72, 144, 216, 288].map(d => C((x + Math.sin(d * .01745) * 3.3).toFixed(1), (y - h - Math.cos(d * .01745) * 3.3).toFixed(1), 2.7, f)).join('') + C(x, y - h, 2.1, '#FFE27A');
const yarim = (x, y, w, h, rx = 0) => R(x, y, w, h, '#1E1838', rx, 'opacity=".1"');

// ------------------------------------------------------------------ 1. KASABA
const agacev = (s, c, m) => {
  const [y1, y2, y3] = m.yaprak;
  return golge(62)
    + P('M-13 0 Q-7 -40 -11 -92 L-30 -118 L-24 -123 L-5 -105 L2 -130 L10 -130 L9 -104 L28 -124 L34 -119 L13 -90 Q9 -40 17 0 Z', AHSAPK) + P('M3 0 Q3 -50 4 -104 L9 -104 L13 -90 Q9 -40 17 0 Z', '#1E1838', 'opacity=".14"')
    + `<g>${salla(.8, 6)}` + C(-34, -132, 27, y2) + C(36, -132, 28, y2) + C(0, -152, 34, y1) + C(-22, -148, 23, y1) + C(24, -150, 22, y1) + C(-8, -164, 17, y3) + C(26, -160, 10, y3) + C(-38, -140, 11, y3)
    + (m.kar ? P('M-30 -164 Q-20 -186 0 -186 Q22 -186 34 -164 Q22 -172 12 -165 Q2 -174 -8 -166 Q-20 -174 -30 -164', '#fff') : '') + '</g>'
    // platform ve merdiven
    + R(-46, -74, 92, 7, AHSAPA, 2) + R(-46, -69, 92, 3, AHSAPK, 1) + L('M-38 -67 L-14 -42 M38 -67 L14 -42', AHSAP, 4.5)
    + L('M-37 -70 L-45 0 M-26 -70 L-32 0', AHSAP, 3) + [-12, -25, -38, -51].map(y => L(`M${-43.5 - y * -.1} ${y} H${-31 - y * -.09}`, AHSAPA, 2.6)).join('')
    + (s < 2 ? L('M-44 -74 V-88 M-15 -74 V-88 M15 -74 V-88 M44 -74 V-88 M-44 -86 H44', AHSAPA, 2.6) : '')
    + (s > 1 ? R(-29, -110, 58, 37, KREM, 2) + yarim(6, -110, 23, 37) + [-101, -92, -83].map(y => L(`M-28 ${y} H28`, '#E9D9B8', 1)).join('') + P('M-38 -108 L0 -139 L38 -108 Z', c[0]) + P('M0 -139 L38 -108 H10 Z', c[1]) + G('translate(-9 -74)', kapi(0, 14, 25)) + pen(14, -101, 14, 14)
      + L('M30 -74 V-86 M44 -74 V-86 M30 -85 H45 M-44 -74 V-86 M-31 -74 V-86 M-45 -85 H-31', AHSAPA, 2.4) : '')
    + (s > 2 ? P('M42 -72 Q52 -30 80 -6 L90 -4 L90 -10 Q64 -28 52 -74 Z', c[0]) + L('M42 -72 Q52 -28 80 -4 H90 M52 -74 Q64 -32 90 -11', c[1], 2.4) + bayrak(0, -138, c[2], 24)
      + L('M-46 -112 Q-24 -98 0 -109 T46 -113', '#8E6B4E', 1) + [[-34, -106], [-18, -103], [-2, -107], [16, -110], [32, -111]].map(([x, y], i) => C(x, y + 2, 2.7, i % 2 ? '#FFE27A' : '#FF9EC4', '') .replace('/>', `>${yan('1;.45;1', 1.8, i * .3)}</circle>`)).join('')
      + L('M-60 -100 V-46 M-50 -100 V-46', '#C9A27C', 1.4) + R(-64, -47, 18, 4, AHSAPA, 2) + L('M-66 -103 L-34 -106', AHSAPK, 4) : '');
};
const sera = (s, c) => {
  const tarh = (x, w) => P(`M${x - w / 2} 0 L${x - w / 2 + 5} -9 H${x + w / 2 - 5} L${x + w / 2} 0 Z`, '#8A5A3C') + E(x, -9, w / 2 - 5, 2.6, '#6B422A');
  const cam = (w, h) => P(`M${-w} -8 V${-h} Q${-w} ${-h - 34} 0 ${-h - 40} Q${w} ${-h - 34} ${w} ${-h} V-8 Z`, CAM, 'opacity=".55"');
  return golge(66)
    + (s < 2 ? '' : cam(46, 40) + G('translate(-22 -8)', cicek(0, 0, '#FF9EC4', 24) + cicek(12, 0, '#FFC94D', 16)) + G('translate(14 -8)', L('M0 0 V-34', '#3F9E6B', 3) + P('M0 -30 q-18 -4 -17 -18 q15 1 17 18 q2 -17 17 -18 q1 14 -17 18', '#4DB57C') + P('M0 -14 q-12 0 -13 -9 q11 -1 13 9', '#6BCB8B'))
      + L('M-46 -8 V-40 Q-46 -74 0 -80 Q46 -74 46 -40 V-8 M-46 -40 H46 M0 -80 V-8 M-24 -73 V-8 M24 -73 V-8', c[0], 3) + L('M-38 -44 Q-37 -62 -28 -66', '#fff', 3, 'opacity=".8"') + R(-50, -10, 100, 10, c[1], 2) + R(-50, -10, 100, 3, c[2], 1) + R(-9, -34, 18, 34, '#fff', 2, `opacity=".7" stroke="${c[1]}" stroke-width="2"`) + C(5, -17, 1.4, INK)
      + C(0, -83, 4, c[0]))
    + (s < 2 ? tarh(-32, 50) + tarh(30, 54) + [[-46, '#FF7A8A'], [-34, '#FFC94D'], [-22, '#B49BFF'], [14, '#FF9EC4'], [28, c[0]], [44, '#6EC1FF']].map(([x, f], i) => cicek(x, -9, f, 12 + (i % 3) * 5)).join('')
      + [-62, -48, -34, -20, -6, 8, 22, 36, 50, 62].map(x => P(`M${x - 2.6} 4 V-7 L${x} -11 L${x + 2.6} -7 V4 Z`, '#fff')).join('') + L('M-63 -3 H63', '#fff', 2.4) : '')
    + (s > 2 ? tarh(-72, 38) + tarh(73, 38) + [[-83, '#FF7A8A'], [-73, '#FFC94D'], [-62, '#B49BFF'], [64, '#FF9EC4'], [75, '#6EC1FF'], [85, '#FFC94D']].map(([x, f], i) => cicek(x, -9, f, 14 + (i % 2) * 6)).join('')
      + G('translate(0 -84)', P('M-15 0 Q-15 -20 0 -22 Q15 -20 15 0 Z', CAM, 'opacity=".7"') + L('M-15 0 Q-15 -20 0 -22 Q15 -20 15 0 Z M0 -22 V0', c[0], 2.6) + C(0, -25, 3, '#FFC94D'))
      + [[-52, -62, '#FF9EC4', 5], [56, -70, '#FFC94D', 6.5]].map(([x, y, f, t]) => `<g transform="translate(${x} ${y})"><g>${yuz(16, -12, t)}` + P('M0 0 Q-7 -9 -8 -1 Q-6 5 0 1 Q6 5 8 -1 Q7 -9 0 0', f) + L('M0 -2 V3', INK, 1.4) + '</g></g>').join('') : '');
};
const degirmen = (s, c) => {
  const kol = [0, 90, 180, 270].map(a => G(`rotate(${a})`, L('M0 0 V-54', AHSAPK, 3) + P('M2 -14 H15 V-52 H2 Z', '#fff') + L('M2 -23.5 H15 M2 -33 H15 M2 -42.5 H15 M8.5 -14 V-52', c[0], 1.3) + L('M2 -14 H15 V-52 H2', AHSAP, 1.4))).join('');
  return golge(46) + (s > 2 ? [-86, -76, -66, -56, 52, 62, 72, 82].map((x, i) => G(`translate(${x} ${2 + i % 2 * 3})`, `<g>${salla(3, 2.6 + i * .2)}` + L('M0 0 V-20', '#D9A02E', 2) + E(0, -23, 2.8, 6, '#F6C445') + '</g>')).join('') : '')
    + P('M-31 0 L-22 -84 H22 L31 0 Z', KREM) + P('M4 0 V-84 H22 L31 0 Z', '#1E1838', 'opacity=".09"') + P('M-31 0 L-28.500 -22 H28.500 L31 0 Z', TASK) + [[-22, -14], [-8, -16], [10, -13], [-15, -5], [2, -6], [18, -5]].map(([x, y]) => R(x - 5, y - 3, 10, 5.500, TAS, 1.500)).join('')
    + kapi(0, 16, 28) + pen(0, -58, 13, 15)
    + (s < 2 ? L('M-22 -84 V-96 M22 -84 V-96 M0 -84 V-99 M-22 -92 H22', AHSAPA, 2.600) : P('M-27 -82 Q-24 -112 0 -120 Q24 -112 27 -82 Z', c[0]) + P('M4 -119 Q24 -110 27 -82 H8 Z', c[1], 'opacity=".55"') + L('M-28 -82 H28', c[1], 4) + G('translate(0 -97)', `<g>${don(14)}${kol}</g>` + C(0, 0, 5.500, INK) + C(-1.200, -1.200, 1.800, '#8E88B5')))
    + (s > 2 ? G('translate(56 0)', R(-16, -26, 32, 26, KREM, 1) + P('M-21 -25 L0 -43 L21 -25 Z', c[0]) + kapi(-5, 9, 16) + pen(8, -20, 8, 9) + R(8, -45, 5, 12, AHSAPK)) + G('translate(-46 0)', E(0, -9, 11, 9, '#E9C98F') + L('M-8 -15 Q0 -19 8 -15', '#C79B55', 2)) : '');
};
const sato = (s, c) => {
  const mazgal = (x, w, y, f) => Array.from({ length: Math.floor(w / 9) }, (_, i) => R(x + i * 9 + 1, y - 6, 5.5, 7, f, 1)).join('');
  const kule = (x, w, h, k) => R(x - w / 2, -h, w, h, TAS) + yarim(x + 1, -h, w / 2 - 1, h) + R(x - w / 2 - 2, -h - 2, w + 4, 5, TASK, 1) + (k ? P(`M${x - w / 2 - 5} ${-h - 1} L${x} ${-h - 34} L${x + w / 2 + 5} ${-h - 1} Z`, c[0]) + P(`M${x} ${-h - 34} L${x + w / 2 + 5} ${-h - 1} H${x + 3} Z`, c[1]) : mazgal(x - w / 2, w, -h, TASK)) + pen(x, -h + 14, 8, 13, '#FFE08A');
  const tugla = [[-24, -34], [16, -36], [-18, -44], [22, -22], [-28, -16]].map(([x, y]) => R(x, y, 9, 4, TASK, 1, 'opacity=".6"')).join('');
  return golge(78) + (s > 2 ? R(-21, -112, 42, 112, '#E4DFEC') + yarim(2, -112, 19, 112) + R(-24, -115, 48, 6, TASK, 1) + P('M-28 -113 L0 -160 L28 -113 Z', c[0]) + P('M0 -160 L28 -113 H5 Z', c[1]) + bayrak(0, -158, '#FFC94D', 20) + pen(-8, -100, 9, 15, '#FFE08A') + pen(9, -100, 9, 15, '#FFE08A') + C(0, -74, 8, '#fff') + L('M0 -79 V-74 L4 -72', INK, 1.6) : '')
    + R(-42, -52, 84, 52, TAS) + yarim(8, -52, 34, 52) + mazgal(-42, 84, -52, TAS) + tugla
    + P('M-13 0 V-22 A13 13 0 0 1 13 -22 V0 Z', AHSAPK) + L('M-7 0 V-31 M0 0 V-35 M7 0 V-31', AHSAP, 1.6) + L('M-13 0 V-22 A13 13 0 0 1 13 -22 V0', TASK, 3)
    + (s > 1 ? kule(-50, 28, 78, 1) + kule(50, 28, 78, 1) + bayrak(-50, -110, c[2], 15) + bayrak(50, -110, c[2], 15) : '')
    + (s > 2 ? kule(-78, 18, 44, 1) + kule(78, 18, 44, 1) + P('M-16 0 H16 L24 12 H-24 Z', '#C9A27C') + L('M-18 5 H19 M-21 9 H22', AHSAP, 1.3) + P('M-34 -50 h11 v22 l-5.5 -5 l-5.5 5 z M23 -50 h11 v22 l-5.500 -5 l-5.500 5 z', c[0]) : '');
};
const dolap = (s, c) => {
  const n = 8, r = 56, renk = [c[0], '#FFC94D', '#6EC1FF', '#8FE3C8', c[0], '#FF9EC4', '#B49BFF', '#FFC94D'];
  const nok = Array.from({ length: n }, (_, i) => [Math.sin(i * 2 * Math.PI / n) * r, -Math.cos(i * 2 * Math.PI / n) * r].map(v => +v.toFixed(1)));
  return golge(60) + L('M-34 0 L0 -84 L34 0 M-23 -28 H23', '#F4F1FA', 7) + L('M-34 0 L0 -84 L34 0 M-23 -28 H23', c[1], 2.4) + R(-44, -6, 88, 7, '#8E88A8', 2)
    + G('translate(0 -84)', `<g>${s > 1 ? don(32) : ''}` + C(0, 0, r, 'none', `stroke="${c[0]}" stroke-width="4"`) + C(0, 0, r - 9, 'none', `stroke="${c[2]}" stroke-width="2"`) + nok.map(([x, y]) => L(`M0 0 L${x} ${y}`, '#fff', 2)).join('') + (s > 2 ? Array.from({ length: 24 }, (_, i) => C((Math.sin(i * Math.PI / 12) * r).toFixed(1), (-Math.cos(i * Math.PI / 12) * r).toFixed(1), 2, '#FFF3B0').replace('/>', `>${yan('1;.25;1', 1.2, (i % 3) * .4)}</circle>`)).join('') : '')
      + (s > 1 ? nok.map(([x, y], i) => G(`translate(${x} ${y})`, `<g>${don(32, -1)}` + L('M0 0 V5', INK, 1.5) + P('M-9.500 5 Q0 -2 9.500 5 Z', renk[i]) + R(-8, 5, 16, 6, '#fff', 0, 'opacity=".75"') + P('M-9 11 H9 L7 19 H-7 Z', renk[i]) + '</g>')).join('') : '') + '</g>' + C(0, 0, 8, c[1]) + P('M0 -5 l1.500 3.200 3.500 .4 -2.600 2.400 .7 3.500 -3.100 -1.700 -3.100 1.700 .7 -3.500 -2.600 -2.400 3.500 -.4z', '#FFE27A'))
    + (s > 2 ? G('translate(-68 0)', R(-14, -28, 28, 28, KREM, 2) + R(-9, -23, 18, 11, INK, 2) + P('M-18 -27 L-14 -38 H14 L18 -27 Z', c[0]) + P('M-9.500 -38 H-4.500 L-6 -27 H-12 Z M4.500 -38 H9.500 L12 -27 H6 Z', '#fff')) + G('translate(68 0)', L('M0 0 V-34', '#8E88A8', 2) + [[-7, -42, '#FF7A8A'], [7, -44, '#6EC1FF'], [0, -54, '#FFC94D']].map(([x, y, f]) => L(`M0 -26 L${x} ${y}`, '#B9B2D6', 1) + E(x, y, 6.500, 8, f) + E(x - 2, y - 3, 1.600, 2.400, '#fff', 'opacity=".7"')).join('')) : '');
};
const balon = (s, c) => {
  const zarf = (k, serit) => G(`scale(${k})`, P('M0 -128 C-46 -128 -52 -78 -34 -56 Q-20 -40 -11 -32 H11 Q20 -40 34 -56 C52 -78 46 -128 0 -128 Z', c[0]) + P('M0 -128 C-18 -128 -22 -78 -14 -56 Q-8 -40 -4 -32 H4 Q8 -40 14 -56 C22 -78 18 -128 0 -128 Z', serit ? '#FFF6E3' : c[2]) + P('M0 -128 C46 -128 52 -78 34 -56 Q20 -40 11 -32 H4 Q8 -40 14 -56 C22 -78 18 -128 0 -128 Z', '#1E1838', 'opacity=".1"')
    + (serit ? P('M-41 -86 Q0 -70 41 -86 L38.500 -66 Q0 -50 -38.500 -66 Z', c[1]) + P('M0 -83 l3.500 7.400 8 1 -5.900 5.500 1.500 8 -7.100 -3.900 -7.100 3.900 1.500 -8 -5.900 -5.500 8 -1z', '#FFE27A') : '') + E(-24, -102, 5, 12, '#fff', 'opacity=".35" transform="rotate(22 -24 -102)"') + L('M-11 -32 L-10 -17 M11 -32 L10 -17 M0 -32 V-17', '#8E6B4E', 1.4));
  const sepet = R(-12, -18, 24, 17, AHSAP, 4) + L('M-11 -12 H11 M-11 -7 H11 M-5 -17 V-2 M5 -17 V-2', AHSAPK, 1) + R(-13.500, -20, 27, 5, AHSAPA, 2.500);
  if (s < 2) return golge(40) + sepet + L('M-10 -18 L-12 -36 M10 -18 L12 -36 M-13 -36 H13', '#8E88A8', 2.200) + P('M0 -28 q-6 6 0 11 q6 -5 0 -11', '#FFB03A') + P('M18 0 Q22 -14 40 -11 Q58 -16 62 0 Z', c[0]) + P('M34 -12 Q46 -14 48 0 H36 Z', c[2]) + L('M-28 0 V-8 M-32 0 H-24', AHSAPK, 2.600) + L('M-12 -8 Q-20 -2 -28 -7', '#C9A27C', 1.600);
  const y = s > 2 ? -44 : -8;
  return golge(s > 2 ? 24 : 34, s > 2 ? .1 : .16) + L(`M0 ${y - 2} Q-10 -4 -34 0`, '#C9A27C', 1.600) + L('M-34 2 V-8', AHSAPK, 3.200) + (s > 2 ? G('translate(-74 -112)', `<g>${yuz(5, -9, 7)}` + G('scale(.42)', P('M0 -128 C-46 -128 -52 -78 -34 -56 Q-20 -40 -11 -32 H11 Q20 -40 34 -56 C52 -78 46 -128 0 -128 Z', '#FFC94D') + P('M0 -128 C-18 -128 -22 -78 -14 -56 Q-8 -40 -4 -32 H4 Q8 -40 14 -56 C22 -78 18 -128 0 -128 Z', '#FF8A6B') + L('M-11 -32 L-10 -17 M11 -32 L10 -17', '#8E6B4E', 2) + sepet) + '</g>') : '')
    + G(`translate(0 ${y})`, `<g>${yuz(0, s > 2 ? -10 : -4, 5)}` + zarf(s > 2 ? 1.080 : .86, s > 2) + G(s > 2 ? 'translate(0 0)' : 'translate(0 2)', P('M0 -31 q-4 5 0 9 q4 -4 0 -9', '#FFB03A').replace('/>', `>${yan('1;.4;1', .7)}</path>`) + sepet) + '</g>');
};

// ------------------------------------------------------------------ 2. SAHİL
const fener = (s, c) => {
  const h = s > 1 ? 118 : 46, ust = s > 1 ? 13 : 19;
  const w = y => 24 - (24 - ust) * (y / h);
  const bant = (a, b, f) => P(`M${-w(a)} ${-a - 10} L${-w(b)} ${-b - 10} H${w(b)} L${w(a)} ${-a - 10} Z`, f);
  return P('M-62 4 Q-60 -12 -40 -12 Q-30 -22 -8 -18 Q14 -24 32 -14 Q54 -14 62 4 Z', '#9A93AE') + P('M-50 4 Q-46 -6 -30 -6 Q-16 -12 2 -8 L6 4 Z', '#B9B2CB') + P('M-66 5 Q-40 0 0 4 T66 5 Q40 10 0 9 T-66 5', '#fff', 'opacity=".75"')
    + (s > 2 ? `<g transform="translate(0 -143)"><g opacity=".55">${an('<animateTransform attributeName="transform" type="rotate" values="-14;12;-14" dur="7s" repeatCount="indefinite"/>')}` + P('M0 -3 L-150 -34 V32 L0 3 Z M0 -3 L170 -36 V34 L0 3 Z', '#FFF3B0', 'opacity=".6"') + '</g></g>' : '')
    + bant(0, h, '#fff') + (s > 1 ? bant(18, 40, c[0]) + bant(62, 84, c[0]) : bant(18, 36, c[0])) + P(`M3 -10 L3 ${-h - 10} H${ust} L24 -10 Z`, '#1E1838', 'opacity=".1"') + G('translate(0 -10)', kapi(0, 14, 24, INK))
    + (s > 1 ? pen(0, -72, 9, 12) + R(-19, -132, 38, 6, INK, 2) + L('M-17 -132 V-141 M17 -132 V-141 M-17 -139 H17', INK, 1.600) + R(-10, -152, 20, 21, '#FFE27A', 2).replace('/>', `>${yan('1;.65;1', 2)}</rect>`) + L('M-10 -152 V-132 M0 -152 V-132 M10 -152 V-132', INK, 1.600) + P('M-15 -151 Q-12 -168 0 -170 Q12 -168 15 -151 Z', c[0]) + C(0, -172, 3, c[1])
      : L('M-19 -56 V-68 M19 -56 V-68 M0 -56 V-70 M-19 -65 H19', AHSAPA, 2.600))
    + (s > 2 ? G('translate(46 -8)', R(-16, -24, 32, 24, KREM, 1) + P('M-21 -23 L0 -40 L21 -23 Z', c[0]) + P('M0 -40 L21 -23 H4 Z', c[1]) + kapi(-6, 9, 15) + pen(7, -18, 9, 9)) + bayrak(-44, -8, c[0], 26) : '');
};
const kumkale = (s, c) => {
  const K = '#F2CC85', KK = '#D9A85C', KA = '#FBE2AE';
  const kule = (x, w, h) => P(`M${x - w / 2 - 3} 0 L${x - w / 2} ${-h} H${x + w / 2} L${x + w / 2 + 3} 0 Z`, K) + P(`M${x + 2} 0 V${-h} H${x + w / 2} L${x + w / 2 + 3} 0 Z`, KK, 'opacity=".45"') + [0, 1, 2].map(i => R(x - w / 2 + i * (w - 5) / 2, -h - 5, 5, 6, K, 1)).join('') + R(x - 2.500, -h + 9, 5, 9, KK, 2.500);
  const kova = G('translate(54 0)', P('M-11 -20 H11 L8 0 H-8 Z', c[0]) + R(-12, -23, 24, 5, c[1], 2) + L('M-10 -22 Q0 -38 10 -22', '#fff', 1.800) + P('M0 -15 l1.400 3 3.300 .4 -2.400 2.200 .6 3.300 -2.900 -1.600 -2.900 1.600 .6 -3.300 -2.400 -2.200 3.300 -.4z', '#FFE27A'));
  const kurek = G('translate(-58 0) rotate(14)', L('M0 -32 V-13', '#FFC94D', 3) + P('M-6 -14 H6 V-3 Q0 4 -6 -3 Z', '#4DA8F0') + L('M-5 -33 H5', '#FFC94D', 3));
  return E(0, 1, 66, 9, KK, 'opacity=".45"') + P('M-60 2 Q-40 -10 -14 -9 Q20 -12 60 2 Z', KA)
    + (s < 2 ? P('M-30 -4 L-20 -30 Q0 -40 20 -30 L30 -4 Z', K) + P('M4 -4 V-35 Q14 -34 20 -30 L30 -4 Z', KK, 'opacity=".4"') + C(-8, -16, 2.500, '#fff') + C(6, -22, 2, '#FF9EC4') + kurek
      : (s > 2 ? kule(0, 30, 78) + bayrak(0, -82, c[0], 22) + R(-32, -48, 64, 48, K) + R(-32, -48, 64, 4, KA) : '') + R(-34, -28, 68, 28, K) + P('M4 -28 H34 V0 H4 Z', KK, 'opacity=".3"') + [-30, -18, -6, 6, 18].map(x => R(x + 3, -33, 6, 6, K, 1)).join('') + P('M-9 0 V-13 A9 9 0 0 1 9 -13 V0 Z', '#B27F3C')
        + kule(-37, 22, s > 2 ? 62 : 46) + kule(37, 22, s > 2 ? 62 : 46) + bayrak(-37, s > 2 ? -66 : -50, c[0], 16) + bayrak(37, s > 2 ? -66 : -50, c[0], 16) + (s < 3 ? kurek : ''))
    + (s > 2 ? P('M-74 6 Q-40 -1 0 3 T74 6 Q50 15 0 13 T-74 6', '#6CC9EE', 'opacity=".85"') + R(-7, 0, 14, 12, AHSAPA, 1) + [[-24, -12, '#FF9EC4'], [22, -13, '#fff'], [-16, -38, '#fff'], [15, -38, '#FF9EC4']].map(([x, y, f]) => P(`M${x - 4} ${y} A4 4 0 0 1 ${x + 4} ${y} L${x} ${y + 4} Z`, f)).join('') : '') + G(s > 2 ? 'translate(16 0)' : '', kova);
};
const gemi = (s, c) => {
  const dalga = P('M-88 2 Q-66 -6 -44 2 T0 2 T44 2 T88 2 V12 Q0 20 -88 12 Z', '#8FDCF5', 'opacity=".85"') + L('M-78 5 Q-60 -1 -42 5 M20 6 Q40 0 60 6', '#fff', 2);
  const g = s < 2 ? P('M-44 -20 H44 Q40 2 26 6 H-26 Q-40 2 -44 -20 Z', AHSAP) + R(-47, -24, 94, 6, AHSAPA, 3) + L('M-36 -10 H36', AHSAPK, 1.600) + L('M-14 -26 L-40 2', AHSAPA, 3) + P('M-45 0 l8 -2 l1 7 l-7 3 z', AHSAPA)
    : P('M-70 -32 Q-58 -24 -40 -24 H42 Q58 -26 72 -40 Q68 0 40 8 H-38 Q-62 2 -70 -32 Z', AHSAP) + P('M-66 -16 Q-60 2 -38 8 H40 Q60 0 68 -16 Q40 -6 0 -6 T-66 -16 Z', c[0]) + L('M-66 -30 Q-54 -22 -40 -22 H42 Q56 -23 68 -36', AHSAPA, 5) + [-34, -12, 10, 32].map(x => C(x, -14, 4, '#FFE9A8', `stroke="${AHSAPK}" stroke-width="2"`)).join('')
      + L('M0 -24 V-126', AHSAPK, 4.500) + P('M4 -116 Q46 -94 44 -52 H4 Z', '#fff') + P('M4 -84 Q34 -82 41 -72 L44 -52 H4 Z', c[2]) + P('M-4 -108 Q-34 -86 -36 -48 H-4 Z', c[0]) + P('M-4 -108 Q-14 -86 -14 -48 H-4 Z', '#1E1838', 'opacity=".1"') + bayrak(0, -122, '#FFC94D', 16)
      + (s > 2 ? L('M46 -26 V-92 M-50 -25 V-88', AHSAPK, 3.600) + P('M49 -86 Q72 -70 70 -44 H49 Z', c[2]) + P('M-53 -82 Q-76 -68 -74 -42 H-53 Z', '#fff') + bayrak(46, -90, c[0], 13) + bayrak(-50, -86, c[0], 13) + R(-66, -48, 26, 22, KREM, 2) + pen(-59, -43, 8, 9) + pen(-47, -43, 8, 9) + R(-69, -51, 32, 5, c[1], 2) + R(-8, -88, 16, 9, AHSAPA, 2) + P('M24 -98 l4 8.300 9 1.100 -6.600 6.200 1.700 9 -8 -4.400 -8 4.400 1.700 -9 -6.600 -6.200 9 -1.100z', '#FFC94D', 'transform="translate(-1 26) scale(.9)"') + L('M0 -124 L46 -92 M0 -124 L-50 -88', '#C9A27C', 1) : '');
  return `<g><g>${an('<animateTransform attributeName="transform" type="rotate" values="-1.6;1.6;-1.6" dur="4.600s" repeatCount="indefinite"/>')}${g}</g></g>` + dalga;
};
const denizalti = (s, c) => {
  const cam = x => C(x, -26, 8.500, '#fff') + C(x, -26, 6, '#7FD0F2') + E(x - 2, -29, 2, 1.500, '#fff');
  return `<g>${yuz(0, 5, 4)}` + (s > 1 ? G('translate(-58 -24)', `<g>${an('<animateTransform attributeName="transform" type="scale" values="1 1;1 -1;1 1" dur=".7s" repeatCount="indefinite"/>')}` + E(0, -9, 4, 9, '#FFC94D') + E(0, 9, 4, 9, '#E09A00') + '</g>') + R(-60, -27, 10, 6, INK, 2) : '')
    + (s > 1 ? P('M-20 -50 L-15 -70 H18 L23 -48 Z', c[0]) + P('M6 -70 H18 L23 -48 H8 Z', c[1]) + L('M4 -70 V-92 H18', INK, 4) + R(14, -97, 11, 9, '#7FD0F2', 2, `stroke="${INK}" stroke-width="2"`) : R(-13, -58, 26, 10, c[1], 3))
    + E(0, -26, 56, 28, c[0]) + P('M-56 -26 A56 28 0 0 0 56 -26 Q0 -6 -56 -26 Z', c[1]) + E(-6, -44, 28, 5, '#fff', 'opacity=".35"')
    + cam(-22) + (s > 1 ? cam(2) + cam(26) + P('M-48 -40 L-64 -56 L-52 -58 L-34 -48 Z M-48 -12 L-64 2 L-50 5 L-34 -5 Z', '#FFC94D') : R(-4, -30, 34, 9, '#fff', 3, 'opacity=".5"'))
    + (s > 2 ? G('translate(50 -26)', C(0, 0, 9, '#FFE27A', 'stroke="#fff" stroke-width="2.500"') + P('M8 -6 L60 -24 V24 L8 6 Z', '#FFF3B0', 'opacity=".4"')) + L('M14 -2 Q26 12 40 6', INK, 3.500) + L('M40 6 l8 -5 M40 6 l8 4', INK, 3) + P('M-40 -46 h14 v5 h-14z', '#FFE27A') + bayrak(-8, -70, '#FFC94D', 16) : '') + '</g>'
    + P('M-84 -6 Q-62 -14 -42 -6 T0 -6 T42 -6 T84 -6 V8 Q0 16 -84 8 Z', '#5FC3EA', 'opacity=".62"') + L('M-70 -2 Q-54 -8 -38 -2 M26 0 Q44 -6 62 0', '#fff', 2)
    + (s > 2 ? [[-44, 0], [-30, .9], [-52, 1.700]].map(([x, b]) => C(x, -10, 3, '#fff', 'opacity=".8"').replace('/>', `>${an(`<animate attributeName="cy" values="0;-62" dur="2.600s" begin="${b}s" repeatCount="indefinite"/><animate attributeName="opacity" values=".9;0" dur="2.600s" begin="${b}s" repeatCount="indefinite"/>`)}</circle>`)).join('') : '');
};
const kaydirak = (s, c) => {
  const oluk = (d, f, k) => L(d, k, 15) + L(d, f, 11) + L(d, '#BDEBFF', 5) + an(`<path d="${d}" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" stroke-dasharray="6 14"><animate attributeName="stroke-dashoffset" values="40;0" dur="1.200s" repeatCount="indefinite"/></path>`);
  return golge(74) + R(26, -94, 5, 94, AHSAPA) + R(55, -94, 5, 94, AHSAP) + [-14, -28, -42, -56, -70, -84].map(y => L(`M29 ${y} H57`, '#fff', 3)).join('') + R(20, -98, 46, 7, c[1], 2) + L('M22 -98 V-114 M64 -98 V-114 M22 -112 H64', '#fff', 2.600)
    + (s > 2 ? oluk('M58 -98 C96 -92 100 -66 78 -60 S66 -34 88 -28', '#FFC94D', '#E09A00') : '')
    + (s > 1 ? oluk('M24 -96 C-8 -92 12 -58 -14 -46 S-34 -26 -40 -12', c[0], c[1]) + P('M16 -114 L43 -134 L70 -114 Z', c[0]) + P('M43 -134 L70 -114 H46 Z', c[1]) + bayrak(43, -132, '#FFC94D', 14) : '')
    + E(-34, -5, 52, 13, '#fff') + E(-34, -7, 47, 10, '#4FC0EC') + E(-34, -9, 38, 6, '#7FD8F7') + L('M-60 -8 Q-52 -12 -44 -8 M-28 -5 Q-20 -9 -12 -5', '#fff', 1.800)
    + G('translate(-60 -9)', `<g>${yuz(5, 2, 3)}` + C(0, 0, 8, 'none', `stroke="${c[0]}" stroke-width="5"`) + C(0, 0, 8, 'none', 'stroke="#fff" stroke-width="5" stroke-dasharray="6.300 6.260"') + '</g>')
    + (s > 2 ? E(90, -4, 26, 8, '#fff') + E(90, -5.500, 22, 6, '#4FC0EC') + G('translate(-92 0)', L('M0 0 V-50', '#fff', 3) + P('M-27 -42 Q-24 -62 0 -64 Q24 -62 27 -42 Q18 -47 9 -42 Q0 -47 -9 -42 Q-18 -47 -27 -42 Z', c[0]) + P('M-9 -42 Q-8 -60 0 -64 Q8 -60 9 -42 Q0 -47 -9 -42 Z', '#fff')) + G('translate(-22 -12)', C(0, 0, 6.500, '#fff') + P('M0 -6.500 A6.500 6.500 0 0 1 6.500 0 H0 Z M0 6.500 A6.500 6.500 0 0 1 -6.500 0 H0 Z', '#FF7A8A')) : '');
};
const dondurma = (s, c) => {
  const kulah = (k, y) => G(`translate(0 ${y}) scale(${k})`, P('M-13 -22 H13 L0 8 Z', '#E8B06A') + L('M-9 -19 L4 -1 M-1 -21 L8 -9 M9 -19 L-4 -1 M1 -21 L-8 -9', '#C68A44', 1.300) + C(-7, -28, 9, '#FF9EC4') + C(7, -28, 9, '#8FE3C8') + C(0, -38, 9.500, '#FFF3D6') + C(0, -49, 3.500, '#E5484D') + E(-3, -41, 2.500, 1.800, '#fff'));
  const tente = (w, y) => { const n = 6, a = w / n; return Array.from({ length: n }, (_, i) => P(`M${-w / 2 + i * a} ${y} h${a} v14 a${a / 2} ${a / 2.200} 0 0 1 ${-a} 0 z`, i % 2 ? '#fff' : c[0])).join('') + R(-w / 2 - 1, y - 3, w + 2, 5, c[1], 2); };
  if (s < 2) return golge(44) + R(-30, -36, 60, 27, c[0], 5) + R(-30, -18, 60, 9, c[1], 3) + R(-33, -39, 66, 6, '#fff', 3) + [-22, 18].map(x => C(x, -7, 8.500, INK) + C(x, -7, 4.500, '#fff') + L(`M${x - 4} -7 H${x + 4} M${x} -11 V-3`, INK, 1)).join('') + L('M30 -34 L44 -42', INK, 3.500) + L('M0 -39 V-80', '#fff', 3) + P('M-34 -72 Q-28 -94 0 -96 Q28 -94 34 -72 Q23 -78 11.500 -72 Q0 -78 -11.500 -72 Q-23 -78 -34 -72 Z', c[0]) + P('M-11.500 -72 Q-10 -92 0 -96 Q10 -92 11.500 -72 Q0 -78 -11.500 -72 Z', '#fff') + G('translate(-12 -19)', kulah(.42, 0));
  return golge(58) + R(-40, -72, 80, 72, KREM, 3) + yarim(8, -72, 32, 72, 3) + R(-30, -50, 46, 26, INK, 3) + R(-27, -47, 40, 20, '#5A4E8C', 2) + [-20, -7, 6].map((x, i) => G(`translate(${x} -29)`, kulah(.32, 0))).join('') + R(-34, -26, 54, 6, '#fff', 2) + R(-40, -13, 80, 13, c[0], 2) + G('translate(29 0)', kapi(0, 14, 40, c[1])) + tente(84, -76)
    + (s > 2 ? kulah(1.350, -84) + G('translate(-74 0)', L('M0 0 V-58', '#fff', 3) + P('M-26 -48 Q-22 -70 0 -72 Q22 -70 26 -48 Z', c[2]) + P('M-8 -48 Q-7 -68 0 -72 Q7 -68 8 -48 Z', '#fff') + E(0, -20, 17, 4, '#fff') + R(-16, -9, 5, 9, c[1], 1) + R(11, -9, 5, 9, c[1], 1) + R(-19, -11, 11, 3.500, c[0], 1.500) + R(8, -11, 11, 3.500, c[0], 1.500)) + G('translate(58 0)', R(-11, -30, 22, 26, INK, 2) + L('M-8 0 L-6 -30 M8 0 L6 -30', AHSAPA, 2.600) + L('M-6 -24 H6 M-6 -18 H4 M-6 -12 H5', '#fff', 1.600)) : R(-17, -98, 34, 17, c[1], 5) + G('translate(0 -86)', kulah(.300, 0)));
};

// ------------------------------------------------------------------ 3. UZAY ÜSSÜ
const METAL = '#E8EBF5', METALK = '#A7AEC6', KOYU = '#4A4E70';
const roket = (s, c) => {
  const y = s > 1 ? -14 : -12;
  return golge(52, .3) + P('M-46 0 L-36 -11 H36 L46 0 Z', KOYU) + R(-38, -13, 76, 4, '#FFC94D', 1) + [-28, -14, 0, 14, 28].map(x => P(`M${x - 4} -9 h5 l-3 4 h-5 z`, INK)).join('')
    + (s > 2 ? R(46, -150, 8, 150, KOYU) + [-20, -45, -70, -95, -120, -145].map(v => L(`M46 ${v} L54 ${v - 12}`, METALK, 1.600)).join('') + L('M46 -104 H22 M46 -56 H26', METALK, 4) + C(50, -154, 3.500, '#FF5E5E').replace('/>', `>${yan('1;.2;1', 1.200)}</circle>`) : '')
    + G(`translate(0 ${y})`, (s > 2 ? [-30, 30].map(x => P(`M${x - 8} -8 V-62 Q${x} -82 ${x + 8} -62 V-8 Z`, METAL) + R(x, -62, 8, 54, '#1E1838', 0, 'opacity=".12"') + P(`M${x - 8} -62 Q${x} -82 ${x + 8} -62 Z`, c[0]) + R(x - 5, -8, 10, 6, KOYU, 1) + P(`M${x - 4} -2 Q${x} 10 ${x + 4} -2 Z`, '#FFB03A').replace('/>', `>${yan('1;.35;1', .5)}</path>`)).join('') : '')
      + (s < 2 ? R(-19, -50, 38, 44, METAL, 3) + R(2, -50, 17, 44, '#1E1838', 3, 'opacity=".1"') + R(-19, -26, 38, 8, c[0]) + L('M-28 0 V-66 M28 0 V-66 M-28 -40 H28 M-28 -62 H28', '#FFC94D', 2.400) + P('M-19 -20 L-31 -2 H-19 Z M19 -20 L31 -2 H19 Z', c[1])
        : P('M-21 -30 L-40 -4 V6 L-18 -6 Z M21 -30 L40 -4 V6 L18 -6 Z', c[1]) + P('M-20 -8 Q-26 -80 0 -132 Q26 -80 20 -8 Z', METAL) + P('M4 -124 Q26 -78 20 -8 H6 Q12 -80 4 -124 Z', '#1E1838', 'opacity=".12"') + P('M-13.500 -100 Q-8 -118 0 -132 Q8 -118 13.500 -100 Z', c[0]) + C(0, -74, 11, c[0]) + C(0, -74, 7.500, '#8FDCF5') + E(-2.500, -77, 2.600, 1.800, '#fff') + C(0, -46, 5.500, c[0]) + C(0, -46, 3.500, '#8FDCF5') + R(-20, -28, 40, 7, c[0], 1) + R(-12, -8, 24, 7, KOYU, 2) + P('M-3 -30 h6 v26 h-6z', c[1])
          + P('M-9 -1 Q0 20 9 -1 Z', '#FFB03A').replace('/>', `>${yan('1;.4;1', .6)}</path>`)));
};
const rasathane = (s, c) => golge(58, .3)
  + (s > 2 ? G('translate(66 0)', L('M0 0 V-34 M-11 0 L0 -22 L11 0', METALK, 3.200) + G('translate(0 -42)', `<g>${salla(12, 6)}` + P('M-24 -12 Q-10 20 18 12 Z', METAL) + P('M-24 -12 Q0 -14 18 12 Q-6 6 -24 -12 Z', METALK) + L('M-4 1 L9 -17', INK, 2) + C(10, -19, 3, c[0]) + '</g>')) : '')
  + R(-42, -40, 84, 40, METAL, 3) + yarim(6, -40, 36, 40, 3) + R(-46, -44, 92, 7, c[0], 2) + R(-44, -5, 88, 6, KOYU, 2) + G('', kapi(0, 17, 28, c[1])) + pen(-26, -30, 12, 13, '#FFE27A') + pen(26, -30, 12, 13, '#FFE27A')
  + (s < 2 ? L('M-38 -44 Q-36 -82 0 -84 Q36 -82 38 -44 M0 -84 V-44 M-20 -78 V-44 M20 -78 V-44 M-35 -62 H35', METALK, 2.400)
    : G('translate(8 -62) rotate(38)', `<g>${salla(5, 7)}` + R(-9, -66, 18, 52, INK, 3) + R(-11, -72, 22, 10, c[0], 3) + R(-9, -40, 18, 5, '#FFC94D') + E(0, -72, 9, 2.500, '#8FDCF5') + '</g>') + P('M-40 -44 Q-40 -88 0 -90 Q12 -90 20 -84 L8 -44 Z', c[2]) + P('M40 -44 Q40 -66 30 -78 L22 -44 Z', c[0]) + P('M-40 -44 Q-40 -88 0 -90 Q-22 -80 -24 -44 Z', '#fff', 'opacity=".4"') + L('M-42 -44 H42', c[1], 4))
  + (s > 2 ? G('translate(-68 0)', R(-14, -24, 28, 24, METAL, 3) + P('M-15 -23 A15 15 0 0 1 15 -23 Z', c[0]) + pen(0, -18, 11, 10, '#FFE27A')) + R(-56, -12, 14, 7, METALK) + [[54, -112, 2.600], [76, -92, 1.900], [40, -128, 1.700]].map(([x, y, r], i) => C(x, y, r, '#FFF3B0').replace('/>', `>${yan('1;.2;1', 1.600, i * .5)}</circle>`)).join('') : '');
const kubbe = (s, c) => {
  const bitki = L('M0 0 V-30', '#3F9E6B', 3) + P('M0 -26 q-18 -3 -17 -17 q15 1 17 17 q2 -16 17 -17 q1 13 -17 17', '#5CCB8E') + P('M0 -12 q-13 0 -14 -10 q12 -1 14 10 q2 -9 13 -9 q0 9 -13 9', '#7EDDA8');
  const ana = r => P(`M${-r} -8 A${r} ${r} 0 0 1 ${r} -8 Z`, '#9FE4FF', 'opacity=".3"') + (s > 1 ? G('translate(-20 -10)', bitki) + G('translate(14 -10) scale(1.250)', bitki) + cicek(-38, -9, '#FF9EC4', 13) + cicek(36, -9, '#FFC94D', 12) + cicek(-4, -9, '#B49BFF', 15) : '') + L(`M${-r} -8 A${r} ${r} 0 0 1 ${r} -8 M${-r * .5} -8 Q${-r * .55} ${-r * .7} 0 ${-r - 8} Q${r * .55} ${-r * .7} ${r * .5} -8 M${-r * .86} ${-r * .5 - 8} H${r * .86}`, '#fff', 2.200, 'opacity=".85"') + L(`M${-r * .78} ${-r * .3 - 8} Q${-r * .7} ${-r * .62 - 8} ${-r * .45} ${-r * .8 - 8}`, '#fff', 3.500, 'opacity=".6"');
  return golge(66, .3) + ana(s > 1 ? 56 : 44) + P(s > 1 ? 'M-62 0 L-58 -11 H58 L62 0 Z' : 'M-50 0 L-46 -11 H46 L50 0 Z', c[0]) + R(s > 1 ? -58 : -46, -11, s > 1 ? 116 : 92, 3.500, c[2], 1) + (s < 2 ? P('M-26 -11 Q-20 -18 -12 -11 Z M4 -11 Q12 -19 20 -11 Z', '#8A5A3C') + L('M-19 -14 v-6 M12 -15 v-7', '#5CCB8E', 2.200) : '')
    + (s > 2 ? R(56, -20, 18, 17, METALK) + L('M60 -20 V-3 M66 -20 V-3 M72 -20 V-3', KOYU, 1.300) + G('translate(98 0)', P('M-28 -8 A28 28 0 0 1 28 -8 Z', '#9FE4FF', 'opacity=".3"') + G('translate(0 -9) scale(.75)', L('M0 0 V-22', AHSAPK, 5) + C(-8, -28, 11, '#5CCB8E') + C(9, -28, 10, '#4DB57C') + C(0, -36, 10, '#7EDDA8') + C(-6, -28, 2.600, '#FF7A59') + C(8, -31, 2.600, '#FF7A59')) + L('M-28 -8 A28 28 0 0 1 28 -8', '#fff', 2.200) + R(-31, -10, 62, 10, c[1], 2)) + C(0, -68, 3.500, '#FFE27A').replace('/>', `>${yan('1;.3;1', 1.500)}</circle>`) : '');
};
const ayaraba = (s, c) => {
  const teker = x => G(`translate(${x} -11)`, C(0, 0, 11.500, INK) + `<g>${s > 2 ? don(9) : ''}` + C(0, 0, 11.500, 'none', 'stroke="#6E7396" stroke-width="3" stroke-dasharray="4 3.200"') + C(0, 0, 5.500, METAL) + L('M-4 0 H4 M0 -4 V4', METALK, 1.500) + '</g>');
  return golge(s > 2 ? 86 : 58, .3) + (s > 2 ? G('translate(-88 0)', R(-22, -34, 40, 18, c[1], 3) + C(-12, -36, 7, '#B9B2CB') + C(2, -38, 9, '#9A93AE') + C(11, -35, 5, '#D5D0E2') + G('translate(1 -34)', P('M0 -12 l4 7 -4 7 -4 -7z', '#8FDCF5')) + teker(-1) + L('M18 -22 H38', METALK, 4)) : '')
    + R(-50, -30, 100, 13, METAL, 4) + R(-50, -23, 100, 6, METALK, 3)
    + (s < 2 ? R(-22, -45, 16, 15, c[0], 4) + R(-24, -58, 6, 26, c[1], 3) + L('M8 -30 L16 -46', INK, 2.600) + C(17, -48, 5, 'none', `stroke="${INK}" stroke-width="2.400"`)
      : P('M-28 -30 V-58 Q-26 -68 -14 -68 H14 Q32 -64 38 -30 Z', c[0]) + P('M4 -62 H13 Q26 -58 31 -36 H4 Z', '#8FDCF5') + P('M8 -59 H13 L16 -38 H8 Z', '#fff', 'opacity=".5"') + R(-21, -61, 19, 17, '#8FDCF5', 3) + R(-28, -36, 66, 6, c[1]) + L('M-22 -68 V-90', METALK, 2) + C(-22, -92, 3.500, '#FF5E5E').replace('/>', `>${yan('1;.25;1', 1)}</circle>`) + C(47, -30, 4.500, '#FFE27A') + P('M51 -33 L84 -42 V-14 L51 -27 Z', '#FFF3B0', 'opacity=".3"'))
    + (s > 2 ? L('M4 -68 V-80', METALK, 3) + G('translate(6 -82) rotate(-9)', R(-26, -7, 52, 13, '#3557B7', 2, 'stroke="#fff" stroke-width="2"') + L('M-13 -7 V6 M0 -7 V6 M13 -7 V6 M-26 -.5 H26', '#8FB4FF', 1)) + L('M42 -30 L58 -48 L68 -38', METALK, 3.200) + L('M68 -38 l5 5 M68 -38 l-3 7', METALK, 2.600) : '') + teker(-34) + teker(0) + teker(34);
};
const robot = (s, c) => {
  const goz = x => C(x, -96, 5, '#8FF0FF') + C(x + 1.300, -97.500, 1.600, '#fff');
  return golge(36, .3) + R(-26, -12, 52, 12, INK, 6) + [-17, -6, 6, 17].map(x => C(x, -6, 3.600, METALK)).join('') + R(-8, -20, 16, 10, METALK)
    + (s > 2 ? R(-34, -66, 13, 34, c[1], 5) + R(21, -66, 13, 34, c[1], 5) + P('M-32 -31 h9 l-2 5 h-5z M23 -31 h9 l-2 5 h-5z', KOYU) + P('M-31 -26 Q-27.500 -10 -24 -26 Z M24 -26 Q27.500 -10 31 -26 Z', '#FFB03A').replace('/>', `>${yan('1;.3;1', .5)}</path>`) : '')
    + R(-22, -70, 44, 52, METAL, 10) + R(3, -70, 19, 52, '#1E1838', 10, 'opacity=".1"') + R(-14, -58, 28, 20, INK, 4) + (s < 2 ? L('M-9 -48 H9', '#5CCB8E', 2.200) : L('M-10 -47 H-5 L-2 -54 L3 -42 L6 -47 H10', '#5CCB8E', 1.800)) + [-8, 0, 8].map((x, i) => C(x, -29, 2.600, ['#FF7A8A', '#FFC94D', '#5CCB8E'][i])).join('')
    + (s < 2 ? R(-8, -78, 16, 9, METALK, 2) + L('M-6 -78 q-6 -8 0 -12 M6 -78 q6 -7 1 -14', '#FFC94D', 2)
      : R(-6, -80, 12, 12, METALK) + `<g>${an('<animateTransform attributeName="transform" type="rotate" values="-3 0 -78;3 0 -78;-3 0 -78" dur="4s" repeatCount="indefinite"/>')}` + R(-25, -114, 50, 36, c[0], 12) + R(-19, -107, 38, 22, INK, 8) + goz(-8) + goz(8) + L('M-4 -90 Q0 -87 4 -90', '#8FF0FF', 1.800) + R(-30, -103, 6, 14, c[1], 3) + R(24, -103, 6, 14, c[1], 3) + L('M0 -114 V-125', METALK, 2.400) + C(0, -128, 4, '#FFC94D').replace('/>', `>${yan('1;.35;1', 1.400)}</circle>`) + '</g>'
        + L('M-22 -60 Q-38 -54 -36 -38', METALK, 6) + C(-36, -36, 6, c[0]) + G('translate(22 -60)', `<g>${s > 2 ? salla(14, 1.600) : ''}` + L('M0 0 Q18 -4 20 -24', METALK, 6) + C(20, -27, 6.500, c[0]) + (s > 2 ? L('M16 -32 l-3 -5 M20 -34 v-6 M24 -32 l4 -5', c[0], 3.200) : '') + '</g>'));
};
const istasyon = (s, c) => {
  const panel = x => R(x, -58, 44, 24, '#3557B7', 2, 'stroke="#fff" stroke-width="2"') + L(`M${x + 11} -58 V-34 M${x + 22} -58 V-34 M${x + 33} -58 V-34 M${x} -46 H${x + 44}`, '#8FB4FF', 1);
  return `<g>${yuz(0, -7, 6)}` + (s > 2 ? E(0, -46, 62, 19, 'none', `stroke="${METALK}" stroke-width="8"`) + E(0, -46, 62, 19, 'none', `stroke="${c[2]}" stroke-width="3" stroke-dasharray="7 9"`) : '')
    + (s > 1 ? L('M-34 -46 H34', METALK, 5) + G(s > 2 ? 'translate(-14 0)' : '', panel(-80) + L('M-36 -46 H-24', METALK, 4)) + G(s > 2 ? 'translate(14 0)' : '', panel(36) + L('M36 -46 H24', METALK, 4)) : '')
    + R(-23, -66, 46, 40, METAL, 9) + R(3, -66, 20, 40, '#1E1838', 9, 'opacity=".12"') + R(-23, -50, 46, 7, c[0]) + C(-9, -57, 4, '#FFE27A') + C(8, -57, 4, '#FFE27A') + R(-10, -39, 20, 13, '#8FDCF5', 4) + R(-14, -74, 28, 9, c[1], 4) + R(-13, -26, 26, 7, KOYU, 3) + L('M0 -74 V-88', METALK, 2.200) + C(0, -90, 3.200, '#FF5E5E').replace('/>', `>${yan('1;.2;1', 1.300)}</circle>`)
    + (s > 2 ? P('M-62 -46 A62 19 0 0 0 62 -46', 'none', `stroke="${METAL}" stroke-width="8"`) + P('M-62 -46 A62 19 0 0 0 62 -46', 'none', `stroke="${c[0]}" stroke-width="2.600" stroke-dasharray="7 9"`) + G('translate(0 -8)', P('M-14 0 Q0 -16 14 0 L8 9 H-8 Z', c[0]) + E(0, -3, 5, 3, '#8FDCF5') + P('M-4 9 Q0 20 4 9 Z', '#FFB03A').replace('/>', `>${yan('1;.3;1', .5)}</path>`)) : '') + '</g>';
};

// id · ad · çizim · aşama adları · puanlar · sahnedeki yer [x, y, ölçek] · varsayılan renk
export const DUNYALAR = [
  { id: 'kasaba', ad: 'Kasaba', ikon: 'home', gerek: 0, yapilar: [
    { id: 'agacev', ad: 'Ağaç ev', ciz: agacev, asama: ['Ağaç ve merdiven', 'Ahşap kulübe', 'Kaydıraklı ağaç ev'], renk: 0, yer: [128, 352, 1.02] },
    { id: 'sera', ad: 'Sera', ciz: sera, asama: ['Çiçek tarhı', 'Cam sera', 'Kelebekli botanik bahçesi'], renk: 2, yer: [352, 366, .92] },
    { id: 'degirmen', ad: 'Yel değirmeni', ciz: degirmen, asama: ['Taş kule', 'Dönen kanatlar', 'Buğday çiftliği'], renk: 5, yer: [306, 252, .84] },
    { id: 'sato', ad: 'Şato', ciz: sato, asama: ['Kale kapısı', 'İkiz kuleler', 'Büyük şato'], renk: 4, yer: [520, 246, 1] },
    { id: 'dolap', ad: 'Dönme dolap', ciz: dolap, asama: ['Demir çember', 'Renkli kabinler', 'Işıklı lunapark'], renk: 3, yer: [742, 268, 1] },
    { id: 'balon', ad: 'Sıcak hava balonu', ciz: balon, asama: ['Sepet ve ocak', 'Havalanan balon', 'Balon şenliği'], renk: 0, yer: [905, 356, 1.05] },
  ] },
  { id: 'sahil', ad: 'Sahil', ikon: 'sun', gerek: 9, yapilar: [
    { id: 'fener', ad: 'Deniz feneri', ciz: fener, asama: ['Kayalık temel', 'Çizgili fener', 'Işık saçan fener'], renk: 0, yer: [122, 262, .94] },
    { id: 'gemi', ad: 'Yelkenli', ciz: gemi, asama: ['Kürekli kayık', 'Yelkenli tekne', 'Üç direkli gemi'], renk: 3, yer: [628, 246, .95] },
    { id: 'denizalti', ad: 'Denizaltı', ciz: denizalti, asama: ['Gövde', 'Periskop ve pervane', 'Keşif denizaltısı'], renk: 1, yer: [366, 266, .84] },
    { id: 'kumkale', ad: 'Kumdan kale', ciz: kumkale, asama: ['Kum tepesi', 'Kuleli kale', 'Hendekli büyük kale'], renk: 5, yer: [236, 374, .96] },
    { id: 'dondurma', ad: 'Dondurmacı', ciz: dondurma, asama: ['Dondurma arabası', 'Dondurma dükkânı', 'Dev külahlı dükkân'], renk: 5, yer: [502, 372, .9] },
    { id: 'kaydirak', ad: 'Su kaydırağı', ciz: kaydirak, asama: ['Havuz ve kule', 'Büyük kaydırak', 'Su parkı'], renk: 4, yer: [832, 362, 1.12] },
  ] },
  { id: 'uzay', ad: 'Uzay üssü', ikon: 'moon', gerek: 9, yapilar: [
    { id: 'roket', ad: 'Roket', ciz: roket, asama: ['Fırlatma rampası', 'Uzay roketi', 'İtici motorlu dev roket'], renk: 0, yer: [150, 352, 1.12] },
    { id: 'kubbe', ad: 'Uzay serası', ciz: kubbe, asama: ['Cam kubbe', 'Yeşeren kubbe', 'Çift kubbeli bahçe'], renk: 2, yer: [560, 278, .9] },
    { id: 'ayaraba', ad: 'Ay arabası', ciz: ayaraba, asama: ['Şasi ve tekerlek', 'Kabinli araç', 'Güneş panelli kâşif'], renk: 1, yer: [628, 376, .92] },
    { id: 'rasathane', ad: 'Rasathane', ciz: rasathane, asama: ['Gözlem binası', 'Dev teleskop', 'Yıldız gözlem merkezi'], renk: 4, yer: [336, 282, .9] },
    { id: 'robot', ad: 'Yardımcı robot', ciz: robot, asama: ['Gövde ve palet', 'Çalışan robot', 'Uçabilen robot'], renk: 3, yer: [888, 354, 1.08] },
    { id: 'istasyon', ad: 'Uzay istasyonu', ciz: istasyon, asama: ['Ana modül', 'Güneş panelleri', 'Halkalı istasyon'], renk: 0, yer: [716, 172, .9] },
  ] },
];
export const YAPI = Object.fromEntries(DUNYALAR.flatMap(d => d.yapilar.map(y => [y.id, { ...y, dunya: d.id }])));

// ------------------------------------------------------------------ zeminler
const YAPRAK = {
  ilkbahar: { yaprak: ['#FFB3CF', '#F795BB', '#FFD3E3'], cim: ['#BDE8B4', '#9BDA9B', '#7CCB8B'], gok: ['#BFE4FF', '#F1FAFF'], yol: '#F2DDB0' },
  yaz: { yaprak: ['#5CC27F', '#3FA868', '#86DB9E'], cim: ['#A9E08F', '#84CF78', '#64BC68'], gok: ['#7CCBFF', '#E3F6FF'], yol: '#F4DDA4' },
  sonbahar: { yaprak: ['#F59A45', '#DE7430', '#FFC169'], cim: ['#E8D593', '#D8BD72', '#C2A55C'], gok: ['#B9D2EA', '#FFF0DC'], yol: '#EBD3A6' },
  kis: { yaprak: ['#8FC7B4', '#6DAE9B', '#DDF1F0'], cim: ['#F3F8FF', '#E2EDFA', '#CFDFF2'], gok: ['#A9CCF5', '#EEF6FF'], yol: '#D3E0F2', kar: true },
};
const bulut = (x, y, s, t, op = 1) => `<g transform="translate(${x} ${y}) scale(${s})" opacity="${op}"><g>${yuz(46, 0, t)}<path d="M-34 8 a13 13 0 0 1 4 -25 a20 20 0 0 1 36 -7 a16 16 0 0 1 25 14 a10 10 0 0 1 2 18 z" fill="#fff"/></g></g>`;
const zemin = {
  kasaba(m) {
    const agac = (x, y, k) => G(`translate(${x} ${y}) scale(${k})`, R(-3, -18, 6, 18, AHSAPK) + C(-9, -24, 12, m.yaprak[1]) + C(9, -25, 12, m.yaprak[1]) + C(0, -34, 14, m.yaprak[0]) + C(-4, -38, 6, m.yaprak[2]));
    return R(0, 0, 1000, 400, 'url(#kg-gok)') + C(620, 62, 24, '#FFE27A') + C(620, 62, 34, '#FFE27A', 'opacity=".3"') + bulut(330, 70, 1, 44) + bulut(760, 96, .7, 36, .9) + bulut(470, 110, .55, 52, .8)
      + P('M0 224 Q120 160 260 204 T520 190 T780 198 T1000 176 V400 H0 Z', m.cim[0]) + [[40, 212, .8], [74, 206, 1], [222, 206, .8], [402, 200, .75], [648, 196, .8], [860, 192, 1], [894, 190, .75], [972, 184, .95]].map(a => agac(...a)).join('')
      + P('M0 262 Q200 224 420 250 T800 252 T1000 240 V400 H0 Z', m.cim[1]) + P('M520 250 Q520 278 470 296 T448 344 Q470 372 560 400 H690 Q560 366 552 338 T610 292 Q560 270 548 250 Z', m.yol) + P('M0 346 Q180 316 400 336 T760 340 T1000 324 V400 H0 Z', m.cim[2], 'opacity=".5"')
      + (m.kar ? '' : [[60, 384], [226, 388], [268, 330], [448, 392], [700, 372], [778, 386], [820, 322], [968, 390], [30, 300]].map(([x, y], i) => G(`translate(${x} ${y}) scale(.75)`, cicek(0, 0, ['#FF7A8A', '#fff', '#FFC94D', '#B49BFF'][i % 4], 11))).join(''));
  },
  sahil(m) {
    const palm = (x, y, k) => G(`translate(${x} ${y}) scale(${k})`, L('M0 0 Q-7 -34 6 -66', AHSAP, 6.500) + `<g transform="translate(6 -66)"><g>${salla(3, 5)}` + [-160, -125, -55, -20, 20, 200].map((a, i) => G(`rotate(${a})`, P('M0 0 Q18 -13 40 -2 Q20 -2 0 0', i % 2 ? '#3FA868' : '#5CC27F'))).join('') + C(-3, 4, 4, AHSAPK) + C(4, 4, 4, AHSAPK) + '</g></g>');
    return R(0, 0, 1000, 400, 'url(#kg-gok)') + C(480, 74, 26, '#FFE27A') + C(480, 74, 38, '#FFE27A', 'opacity=".3"') + bulut(300, 66, .9, 48) + bulut(700, 84, .7, 40, .9) + [[360, 120], [392, 108], [560, 130]].map(([x, y]) => L(`M${x} ${y} q6 -6 10 0 q4 -6 10 0`, '#6E6894', 2)).join('')
      + P('M690 200 Q760 160 830 178 Q900 150 1000 180 V206 H690 Z', '#9CCFA8') + R(0, 198, 1000, 202, 'url(#kg-deniz)') + [[80, 214], [300, 222], [520, 212], [780, 226], [900, 246], [500, 300], [300, 304], [760, 288]].map(([x, y], i) => L(`M${x} ${y} q9 -5 18 0 t18 0`, '#fff', 2, `opacity="${.4 + (i % 3) * .15}"`)).join('')
      + P('M0 318 Q160 300 330 324 T680 312 T1000 296 V400 H0 Z', '#fff', 'opacity=".6"') + P('M0 326 Q160 308 330 332 T680 320 T1000 304 V400 H0 Z', '#FBE3B0') + P('M0 366 Q240 346 480 368 T1000 350 V400 H0 Z', '#F3D290', 'opacity=".7"')
      + palm(48, 356, 1.150) + palm(960, 332, 1) + [[300, 384], [390, 350], [620, 388], [720, 340]].map(([x, y], i) => i % 2 ? P(`M${x - 6} ${y} A6 6 0 0 1 ${x + 6} ${y} L${x} ${y + 6} Z`, '#FF9EC4') : P(`M${x} ${y - 7} l2 4.500 5 .5 -3.700 3.400 1 5 -4.300 -2.500 -4.300 2.500 1 -5 -3.700 -3.400 5 -.5z`, '#FF8A6B')).join('');
  },
  uzay() {
    let t = 7; const r = () => (t = t * 16807 % 2147483647) / 2147483647;
    return R(0, 0, 1000, 400, 'url(#kg-uzay)') + Array.from({ length: 70 }, (_, i) => C((r() * 1000).toFixed(0), (r() * 240).toFixed(0), (.6 + r() * 1.300).toFixed(1), '#fff', `opacity="${(.4 + r() * .6).toFixed(2)}"`).replace('/>', i % 6 ? '/>' : `>${yan('1;.2;1', 2 + i % 4)}</circle>`)).join('')
      + G('translate(462 92)', C(0, 0, 34, '#FF9E7A') + P('M-33 -8 Q0 4 33 -8 L34 2 Q0 15 -34 2 Z', '#FFC29E') + P('M-28 18 Q0 28 28 18 Q14 34 0 34 T-28 18', '#E57A5C') + P('M0 -34 A34 34 0 0 1 0 34 A46 46 0 0 0 0 -34', '#1E1838', 'opacity=".2"') + `<ellipse rx="54" ry="11" fill="none" stroke="#FFE3A8" stroke-width="4" transform="rotate(-14)" stroke-dasharray="96 78 200" opacity=".9"/>`) + G('translate(312 60)', C(0, 0, 13, '#7FD0F2') + P('M-9 -5 q7 -6 11 0 q-4 6 -11 0 M0 6 q6 -4 10 0 q-4 5 -10 0', '#5CCB8E'))
      + P('M0 262 L70 222 L130 250 L220 206 L320 254 L420 224 L520 250 L640 212 L740 250 L850 218 L930 246 L1000 220 V400 H0 Z', '#5B5488') + P('M0 288 Q200 256 440 276 T1000 262 V400 H0 Z', '#A79FCB') + P('M0 344 Q260 316 520 340 T1000 322 V400 H0 Z', '#C1BADD')
      + [[262, 330, 22], [452, 306, 16], [778, 300, 24], [48, 316, 18], [488, 390, 26], [268, 390, 20], [760, 384, 15], [968, 384, 20]].map(([x, y, w]) => E(x, y, w, w * .28, '#8D84B6') + E(x, y + 1.500, w * .8, w * .18, '#776EA3')).join('');
  },
};
const DEFS = (m, kar) => `<defs><linearGradient id="kg-gok" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${m.gok[0]}"/><stop offset=".62" stop-color="${m.gok[1]}"/></linearGradient>
  <linearGradient id="kg-deniz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3FB2E6"/><stop offset=".7" stop-color="#8FE0F0"/></linearGradient>
  <linearGradient id="kg-uzay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#17133A"/><stop offset=".65" stop-color="#4A3A86"/></linearGradient>
  <filter id="kg-hayal" x="-10%" y="-10%" width="120%" height="120%"><feColorMatrix type="matrix" values="${kar ? '0 0 0 0 .5  0 0 0 0 .64  0 0 0 0 .86' : '0 0 0 0 1  0 0 0 0 1  0 0 0 0 1'}  0 0 0 1 0"/></filter></defs>`;

export const mevsim = t => YAPRAK[t] || YAPRAK.ilkbahar;
export const yapiCiz = (id, asama, renk, tema) => YAPI[id].ciz(asama, RENKLER[renk] || RENKLER[YAPI[id].renk], mevsim(tema));
export const zeminCiz = (dunya, tema) => DEFS(mevsim(tema), dunya === 'kasaba' && tema === 'kis') + zemin[dunya](mevsim(tema));
// Tek bir yapının küçük resmi (pencerede)
export function yapiResim(id, asama, renk, tema, cls = '') {
  const kutu = { istasyon: '-90 -139 180 185', kaydirak: '-122 -204 244 251', kubbe: '-100 -196 232 238', ayaraba: '-118 -180 214 220' }[id] || '-98 -186 196 202';
  return `<svg class="${cls}" viewBox="${kutu}" aria-hidden="true">${yapiCiz(id, asama, renk, tema)}</svg>`;
}
