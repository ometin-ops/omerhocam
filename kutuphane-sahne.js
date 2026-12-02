// Kütüphanenin açık hava sahneleri (kuşbakışı, 1200×760):
//  köy: ortasından nehir akan, iki yakasında evler olan şirin bir köy
//  şehir: gökdelenler, caddelerde akan arabalar, meydan ve havuz
// Her ikisinde mevsim (ilkbahar · yaz · sonbahar · kış) ve gündüz/gece seçilebilir.
// Masalar kutuphane.js'deki aynı yerlerde durur; bu dosya sadece zemin, efekt ve masa kaplamasını verir.

const W = 1200, H = 760;
const SVG = `<svg class="kt-layer" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style="pointer-events:none"`;

function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const f1 = n => n.toFixed(1);

export const PLACES = [
  { key: 'kutuphane', label: 'Kütüphane', icon: 'library' },
  { key: 'koy', label: 'Köy', icon: 'house' },
  { key: 'sehir', label: 'Şehir', icon: 'building' },
];

// Masa ve sandalye kaplamaları
export const SKINS = {
  kutuphane: { wood: ['#B07448', '#8A5636'], edge: '#5E3A25', shine: '#E2B184', chair: '#3E2416', chairTop: '#6E3F27', shadow: .32, frame: '#140B10' },
  koy: { wood: ['#D9AE74', '#B98A52'], edge: '#8E6438', shine: '#FFE3B5', chair: '#9A6E45', chairTop: '#C89766', shadow: .22, frame: '#2E4A2A', planks: true },
  sehir: { wood: ['#FBFCFF', '#DCE2EE'], edge: '#9AA6BD', shine: '#FFFFFF', chair: '#3F4D6E', chairTop: '#6E82AE', shadow: .2, frame: '#1E2436' },
};

// Açık hava sahnelerinde masa yok: avatarlar çatılarda, çimende, iskelede yuvarlak rozetler olarak durur.
// İlk iki nokta Raku'nun yanı (ilki her zaman "sen").
export const SPOTS = {
  koy: { // rozetler evlerin çatısında; Raku ve sen nehrin üstündeki kameriyede
    raku: [600, 446], me: [530, 458],
    others: [[670, 458], [325, 390], [875, 390], [329, 179], [779, 185], [119, 382], [1081, 382], [129, 188], [975, 188], [325, 610], [875, 610], [135, 602], [1065, 602]],
  },
  sehir: { // her rozet bir rezidansın çatısında; Raku ve sen en büyük kulenin terasında
    raku: [600, 268], me: [514, 268],
    others: [[686, 268], [176, 238], [318, 238], [882, 238], [1024, 238], [174, 655], [314, 655], [886, 655], [1026, 655], [430, 66], [600, 66], [770, 66]],
  },
};

export const PLACE_TEXT = {
  kutuphane: { title: 'KÜTÜPHANE', sub: 'Raku seni bekliyordu', hud: 'Sessiz çalışma salonu' },
  koy: { title: 'NEHİR KÖYÜ', sub: 'Su sesi eşliğinde çalış', hud: 'Nehir köyünde' },
  sehir: { title: 'METROPOL', sub: 'Şehrin ortasında odaklan', hud: 'Şehrin kalbinde' },
};

const LEAF = {
  ilkbahar: ['#FFB6D1', '#FF98C1', '#FFE3EE'],
  yaz: ['#4FAF5E', '#3E9A50', '#6CC47A'],
  sonbahar: ['#F2853C', '#E9B23A', '#D9553A'],
  kis: ['#5E8F80', '#4E7F70', '#FFFFFF'],
};

// ---------- ortak parçalar ----------
function treeTop(x, y, r, season, R) {
  const [a, b, c] = LEAF[season];
  let o = `<ellipse cx="${f1(x + r * .28)}" cy="${f1(y + r * .36)}" rx="${f1(r * 1.05)}" ry="${f1(r * .95)}" fill="#0B1A10" opacity=".2"/>`;
  if (season === 'kis') {
    o += `<circle cx="${x}" cy="${y}" r="${r}" fill="${b}"/>`;
    for (let i = 0; i < 8; i++) {
      const an = i * Math.PI / 4 + R() * .3;
      o += `<path d="M${x} ${y} L${f1(x + Math.cos(an) * r * 1.08)} ${f1(y + Math.sin(an) * r * 1.08)}" stroke="${a}" stroke-width="${f1(r * .32)}" stroke-linecap="round"/>`;
    }
    o += `<circle cx="${x}" cy="${y}" r="${f1(r * .62)}" fill="#fff" opacity=".9"/><circle cx="${f1(x - r * .45)}" cy="${f1(y + r * .35)}" r="${f1(r * .26)}" fill="#fff" opacity=".85"/><circle cx="${f1(x + r * .5)}" cy="${f1(y - r * .3)}" r="${f1(r * .22)}" fill="#fff" opacity=".85"/>`;
    return o;
  }
  const blobs = [[-.38, .12, .7], [.36, .2, .68], [.05, -.36, .7], [0, .05, .78]];
  blobs.forEach(([dx, dy, s], i) => { o += `<circle cx="${f1(x + dx * r)}" cy="${f1(y + dy * r)}" r="${f1(r * s)}" fill="${i === 3 ? a : b}"/>`; });
  o += `<circle cx="${f1(x - r * .2)}" cy="${f1(y - r * .28)}" r="${f1(r * .32)}" fill="${c}" opacity=".75"/>`;
  if (season === 'ilkbahar') for (let i = 0; i < 7; i++) o += `<circle cx="${f1(x + (R() - .5) * r * 1.4)}" cy="${f1(y + (R() - .5) * r * 1.4)}" r="${f1(1.8 + R() * 2)}" fill="#fff"/>`;
  if (season === 'yaz') for (let i = 0; i < 4; i++) o += `<circle cx="${f1(x + (R() - .5) * r * 1.2)}" cy="${f1(y + (R() - .5) * r * 1.2)}" r="3" fill="#FF6B6B"/>`;
  if (season === 'sonbahar') for (let i = 0; i < 6; i++) o += `<ellipse cx="${f1(x + (R() - .5) * r * 3)}" cy="${f1(y + r * .9 + R() * r)}" rx="3.2" ry="2" fill="${[a, b, c][i % 3]}" transform="rotate(${Math.round(R() * 180)} ${f1(x)} ${f1(y)})" opacity=".9"/>`;
  return o;
}

function groundTexture(season, R, x0, y0, x1, y1, n) {
  let o = '';
  for (let i = 0; i < n; i++) {
    const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0);
    if (season === 'kis') o += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(1.2 + R() * 2)}" fill="#fff" opacity=".9"/>`;
    else if (season === 'sonbahar') o += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="3.4" ry="2" fill="${LEAF.sonbahar[i % 3]}" transform="rotate(${Math.round(R() * 180)} ${f1(x)} ${f1(y)})" opacity=".85"/>`;
    else if (season === 'ilkbahar' && i % 3 === 0) o += `<g transform="translate(${f1(x)} ${f1(y)})" fill="${['#FFFFFF', '#FFD84D', '#FF9CC2', '#B9A8FF'][i % 4]}"><circle cx="-2" r="2"/><circle cx="2" r="2"/><circle cy="-2" r="2"/><circle cy="2" r="2"/><circle r="1.4" fill="#FFB347"/></g>`;
    else o += `<path d="M${f1(x - 3)} ${f1(y)} q1.5 -5 3 0 q1.5 -6 3 0" stroke="${season === 'yaz' ? '#6FA94A' : '#7DBB62'}" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".8"/>`;
  }
  return o;
}

function glow(x, y, r, id = 'ksGlow') {
  return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="url(#${id})"/>`;
}
const GLOW_DEFS = `<radialGradient id="ksGlow"><stop offset="0" stop-color="#FFD77A" stop-opacity=".75"/><stop offset=".35" stop-color="#FFB85A" stop-opacity=".28"/><stop offset="1" stop-color="#FFB85A" stop-opacity="0"/></radialGradient>`;

function lamp(x, y, night) {
  return `<ellipse cx="${x + 5}" cy="${y + 7}" rx="9" ry="6" fill="#000" opacity=".18"/>
    <circle cx="${x}" cy="${y}" r="8" fill="#3D4458"/><circle cx="${x}" cy="${y}" r="5" fill="${night ? '#FFE7A3' : '#F3F1E8'}"/>`;
}

// ------------------------------------------------------------------
// KÖY
// ------------------------------------------------------------------
const VGROUND = { ilkbahar: ['#A8DA8A', '#B9E39C'], yaz: ['#97C965', '#A9D474'], sonbahar: ['#CBB26C', '#D7BF7C'], kis: ['#EEF3FA', '#F8FAFE'] };
const riverX = y => 600 + 16 * Math.sin(y / 110 + .6);
const RIVER_HW = 60;

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const c = s => Math.max(0, Math.min(255, ((n >> s) & 255) + amt));
  return `#${((c(16) << 16) | (c(8) << 8) | c(0)).toString(16).padStart(6, '0')}`;
}

function riverPath(hw) {
  const L = [], Rr = [];
  for (let y = -20; y <= H + 20; y += 20) { L.push(`${f1(riverX(y) - hw)} ${y}`); Rr.unshift(`${f1(riverX(y) + hw)} ${y}`); }
  return `M${L.join(' L')} L${Rr.join(' L')} Z`;
}

function duck(x, y) {
  return `<g transform="translate(${x} ${y})"><g class="ks-bob"><ellipse cx="2" cy="3" rx="11" ry="7" fill="#0B2A44" opacity=".2"/>
    <ellipse rx="11" ry="7.5" fill="#FFFDF5"/><circle cx="8" cy="-1" r="5" fill="#FFFDF5"/><path d="M12 -2 L17 -1 L12 1 Z" fill="#FF9F3D"/><circle cx="9" cy="-2.5" r="1" fill="#2D2A4A"/></g></g>`;
}

// Köy evleri (3/4 kuşbakışı): x, y (çatı üstü), w, d (çatı derinliği), h (ön duvar). Rozetler çatının ortasında durur.
const COTTAGES = [
  { x: 64, y: 150, w: 130, d: 76, h: 54, wall: '#FFF1DC', roof: '#E5735F', shut: '#5B8FD6' },
  { x: 262, y: 140, w: 134, d: 78, h: 56, wall: '#FDE8E4', roof: '#5E8FD2', shut: '#E5735F' },
  { x: 712, y: 146, w: 134, d: 78, h: 56, wall: '#EAF4E6', roof: '#EF9F45', shut: '#3CA98A' },
  { x: 910, y: 150, w: 130, d: 76, h: 54, wall: '#FFF6E0', roof: '#8A7CF0', shut: '#E0A045' },
  { x: 54, y: 344, w: 130, d: 76, h: 54, wall: '#E9F0FB', roof: '#3CA98A', shut: '#D9677E' },
  { x: 262, y: 352, w: 126, d: 76, h: 54, wall: '#FFF1DC', roof: '#D9677E', shut: '#5B8FD6' },
  { x: 812, y: 352, w: 126, d: 76, h: 54, wall: '#FDE8E4', roof: '#4F9BD0', shut: '#EF9F45' },
  { x: 1016, y: 344, w: 130, d: 76, h: 54, wall: '#F3EEFB', roof: '#E5735F', shut: '#3CA98A' },
  { x: 70, y: 566, w: 130, d: 72, h: 52, wall: '#FFF6E0', roof: '#7E6CDC', shut: '#E5735F' },
  { x: 262, y: 574, w: 126, d: 72, h: 52, wall: '#EAF4E6', roof: '#EF9F45', shut: '#5B8FD6' },
  { x: 812, y: 574, w: 126, d: 72, h: 52, wall: '#FFF1DC', roof: '#3CA98A', shut: '#D9677E' },
  { x: 1000, y: 566, w: 130, d: 72, h: 52, wall: '#FDE8E4', roof: '#5E8FD2', shut: '#EF9F45' },
];
const FIELDS = { ilkbahar: ['#A7D987', '#BFE59E'], yaz: ['#F0CD67', '#E5BA4C'], sonbahar: ['#C99E68', '#B88A57'], kis: ['#F6F9FE', '#E5ECF7'] };
const PAVILION = [600, 452, 112];

function cottage(t, season, night, glows) {
  const { x, y, w, d, h, wall, roof, shut } = t;
  const snow = season === 'kis';
  const fy = y + d, fb = fy + h;
  const roofCol = snow ? '#F6F9FF' : roof;
  let o = `<path d="M${x + w + 4} ${y + 6} L${x + w + 22} ${y + 22} L${x + w + 22} ${fb + 12} L${x + 14} ${fb + 12} L${x} ${fb} L${x + w} ${fb} Z" fill="#14301C" opacity=".2"/>`;
  // ön duvar: ahşap kirişli, panjurlu pencereler, çiçek kutuları, kemerli kapı
  o += `<rect x="${x}" y="${fy - 6}" width="${w}" height="${h + 6}" rx="3" fill="${wall}"/>
    <rect x="${x}" y="${fb - 6}" width="${w}" height="6" fill="${shade(wall, -26)}"/>
    <rect x="${x}" y="${fy - 6}" width="${w}" height="${h + 6}" fill="url(#ksWallShade)"/>`;
  const win = night ? '#FFD36B' : '#9CCDEB';
  for (const wx of [x + 14, x + w - 36]) {
    const wy = fy + 8;
    o += `<rect x="${wx - 7}" y="${wy}" width="6" height="18" rx="1.5" fill="${shut}"/><rect x="${wx + 23}" y="${wy}" width="6" height="18" rx="1.5" fill="${shut}"/>
      <rect x="${wx}" y="${wy}" width="22" height="18" rx="2" fill="${win}" stroke="#fff" stroke-width="2.5"/>
      <path d="M${wx + 11} ${wy} v18 M${wx} ${wy + 9} h22" stroke="#fff" stroke-width="1.8"/>`;
    if (!night) o += `<path d="M${wx + 3} ${wy + 14} l6 -10" stroke="#fff" stroke-width="2" opacity=".55"/>`;
    if (night) glows.push([wx + 11, wy + 9, 44]);
    if (!snow) o += `<rect x="${wx - 3}" y="${wy + 19}" width="28" height="6" rx="2" fill="#8E6A48"/>${[2, 9, 16, 23].map((dx, i) => `<circle cx="${wx - 1 + dx}" cy="${wy + 19}" r="3" fill="${season === 'sonbahar' ? ['#E9853C', '#F5B63F'][i % 2] : ['#FF7EB3', '#FFC94D', '#FF6B6B', '#fff'][i]}"/>`).join('')}`;
    else o += `<rect x="${wx - 3}" y="${wy + 18}" width="28" height="5" rx="2.5" fill="#fff"/>`;
  }
  const dx = x + w / 2;
  o += `<path d="M${dx - 11} ${fb - 1} V${fb - 22} a11 11 0 0 1 22 0 V${fb - 1} Z" fill="#8A5A3C"/><path d="M${dx} ${fb - 33} V${fb - 1}" stroke="#6E4630" stroke-width="1.5"/><circle cx="${dx + 6}" cy="${fb - 12}" r="1.6" fill="#FFD36B"/>
    <rect x="${dx - 15}" y="${fb - 1}" width="30" height="5" rx="2" fill="#C9BBA4"/>`;
  if (night) glows.push([dx, fb - 30, 30]);
  // kiremit çatı: arka eğim (açık), mahya, ön eğim (pul pul kiremit sıraları)
  const back = Math.round(d * .32);
  o += `<rect x="${x - 8}" y="${y + 6}" width="${w + 16}" height="${d}" rx="6" fill="#000" opacity=".12"/>
    <rect x="${x - 8}" y="${y}" width="${w + 16}" height="${d}" rx="6" fill="${snow ? '#DCE6F3' : shade(roof, -26)}"/>
    <rect x="${x - 6}" y="${y + 2}" width="${w + 12}" height="${back}" rx="5" fill="${snow ? '#FFFFFF' : shade(roof, 26)}"/>
    <rect x="${x - 6}" y="${y + back}" width="${w + 12}" height="${d - back - 4}" rx="3" fill="${roofCol}"/>`;
  if (!snow) {
    for (let ry = y + back + 7, row = 0; ry < y + d - 6; ry += 8, row++) {
      let p = `M${x - 6} ${ry}`;
      for (let sx = x - 6 + (row % 2 ? 6 : 0); sx < x + w + 6; sx += 12) p += ` q6 5 12 0`;
      o += `<path d="${p}" stroke="${shade(roof, -22)}" stroke-width="1.4" fill="none" opacity=".75"/>`;
    }
  } else {
    o += `<path d="M${x - 8} ${y + d - 6} ${Array.from({ length: Math.floor((w + 16) / 10) }, (_, i) => `l5 ${4 + (i % 3) * 3} l5 ${-4 - (i % 3) * 3}`).join(' ')}" fill="#EAF3FF" stroke="#D3DFF0" stroke-width="1"/>`;
  }
  o += `<rect x="${x - 6}" y="${y + back - 2}" width="${w + 12}" height="4" rx="2" fill="${snow ? '#E6EEF8' : shade(roof, -34)}"/>`;
  // baca ve duman
  const cx = x + w * .78;
  o += `<rect x="${f1(cx)}" y="${y - 6}" width="15" height="${back + 6}" rx="2" fill="#B5614A"/><rect x="${f1(cx - 2)}" y="${y - 9}" width="19" height="6" rx="2" fill="${snow ? '#fff' : '#8E4535'}"/>
    <g class="ks-smoke">${[0, 1, 2].map(i => `<circle cx="${f1(cx + 7.5)}" cy="${y - 14}" r="${6 + i}" fill="#fff" opacity=".75" style="animation-delay:-${i * 1.3}s"/>`).join('')}</g>`;
  return o;
}

function picket(x0, y, x1, snow) {
  let o = `<rect x="${x0}" y="${y - 1}" width="${x1 - x0}" height="3" rx="1.5" fill="${snow ? '#E2E8F2' : '#F4E9D6'}"/><rect x="${x0}" y="${y + 6}" width="${x1 - x0}" height="2.5" rx="1" fill="${snow ? '#E2E8F2' : '#F4E9D6'}"/>`;
  for (let x = x0; x <= x1; x += 9) o += `<path d="M${x} ${y + 12} V${y - 5} l2.5 -3 l2.5 3 V${y + 12} Z" fill="${snow ? '#FFFFFF' : '#FFF8EC'}" stroke="${snow ? '#D3DFF0' : '#D8C6A6'}" stroke-width=".8"/>`;
  return o;
}
function garden(x, y, w, h, season) {
  const snow = season === 'kis';
  let o = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${snow ? '#F3F6FB' : '#9B7451'}"/>`;
  for (let ry = y + 8; ry < y + h - 4; ry += 12) {
    o += `<rect x="${x + 5}" y="${ry}" width="${w - 10}" height="6" rx="3" fill="${snow ? '#E6ECF6' : '#7E5A3C'}"/>`;
    if (!snow) for (let cx = x + 10; cx < x + w - 6; cx += 10) {
      if (season === 'sonbahar') o += `<circle cx="${cx}" cy="${ry + 3}" r="3.6" fill="${(cx + ry) % 3 ? '#F07A2F' : '#7FA650'}"/>`;
      else o += `<circle cx="${cx}" cy="${ry + 3}" r="3.4" fill="${season === 'yaz' ? '#59A84A' : '#7CC76A'}"/>${season === 'yaz' && (cx + ry) % 4 === 0 ? `<circle cx="${cx + 1.5}" cy="${ry + 2}" r="1.6" fill="#E84A4A"/>` : ''}`;
    }
  }
  return o;
}
function windmill(x, y, season) {
  const snow = season === 'kis';
  return `<g transform="translate(${x} ${y})">
    <ellipse cx="10" cy="34" rx="30" ry="9" fill="#000" opacity=".16"/>
    <path d="M-16 34 L-10 -6 L10 -6 L16 34 Z" fill="#F4E6D0" stroke="#D8C2A0" stroke-width="1.5"/>
    <path d="M-14 -4 L0 -20 L14 -4 Z" fill="${snow ? '#fff' : '#B5614A'}"/>
    <rect x="-5" y="18" width="10" height="16" rx="5" fill="#8A5A3C"/>
    <g transform="translate(0 -8)"><g class="ks-mill">${[0, 90, 180, 270].map(a => `<g transform="rotate(${a})"><rect x="-2" y="-40" width="4" height="40" fill="#8A6A4E"/><rect x="2" y="-38" width="10" height="28" fill="#FFF8EC" stroke="#C9B08C" stroke-width="1"/></g>`).join('')}</g><circle r="4" fill="#5E3F2B"/></g>
  </g>`;
}
function rowboat(x, y) {
  return `<g transform="translate(${x} ${y}) rotate(-8)"><g class="ks-bob"><ellipse cx="3" cy="4" rx="30" ry="10" fill="#0B2A44" opacity=".2"/>
    <path d="M-30 0 Q-24 -11 0 -11 Q24 -11 30 0 Q24 11 0 11 Q-24 11 -30 0 Z" fill="#B5784A" stroke="#8A5636" stroke-width="2"/>
    <path d="M-24 0 Q-19 -7 0 -7 Q19 -7 24 0 Q19 7 0 7 Q-19 7 -24 0 Z" fill="#D9A877"/>
    <rect x="-4" y="-7" width="5" height="14" fill="#8A5636"/><rect x="12" y="-7" width="5" height="14" fill="#8A5636"/></g></g>`;
}
function reeds(x, y, season) {
  if (season === 'kis') return '';
  const c = season === 'sonbahar' ? '#B9A15A' : '#5FA35A';
  return `<g transform="translate(${x} ${y})">${[-6, -2, 3, 7].map((dx, i) => `<path d="M${dx} 0 q${i % 2 ? 2 : -2} -9 ${i % 2 ? 1 : -1} -${14 + i * 2}" stroke="${c}" stroke-width="2" fill="none" stroke-linecap="round"/>`).join('')}<ellipse cx="0" cy="-17" rx="2" ry="5" fill="#8A5A3C"/></g>`;
}
function pavilion(season, night, glows) {
  const [cx, cy, r] = PAVILION;
  const snow = season === 'kis';
  const wood = snow ? ['#D2B48E', '#BC9C74'] : ['#D6AC75', '#C0915A'];
  let o = `<rect x="${cx - r - 60}" y="${cy - 14}" width="60" height="28" fill="${wood[1]}"/><rect x="${cx + r}" y="${cy - 14}" width="60" height="28" fill="${wood[1]}"/>`;
  for (let x = cx - r - 56; x < cx - r; x += 8) o += `<line x1="${x}" y1="${cy - 14}" x2="${x}" y2="${cy + 14}" stroke="${wood[0]}" stroke-width="3"/>`;
  for (let x = cx + r + 4; x < cx + r + 60; x += 8) o += `<line x1="${x}" y1="${cy - 14}" x2="${x}" y2="${cy + 14}" stroke="${wood[0]}" stroke-width="3"/>`;
  o += `<circle cx="${cx + 8}" cy="${cy + 12}" r="${r + 6}" fill="#0B2A44" opacity=".22"/>
    <circle cx="${cx}" cy="${cy}" r="${r + 6}" fill="${wood[1]}"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="${wood[0]}"/>`;
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; o += `<line x1="${cx}" y1="${cy}" x2="${f1(cx + Math.cos(a) * r)}" y2="${f1(cy + Math.sin(a) * r)}" stroke="${wood[1]}" stroke-width="1.6" opacity=".7"/>`; }
  o += `<circle cx="${cx}" cy="${cy}" r="${r - 26}" fill="none" stroke="${wood[1]}" stroke-width="1.6" opacity=".7"/>`;
  if (snow) o += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" opacity=".55"/>`;
  // korkuluk dikmeleri ve fenerler
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    const px = cx + Math.cos(a) * (r + 1), py = cy + Math.sin(a) * (r + 1);
    if (Math.abs(Math.sin(a)) < .2) continue; // iskele girişleri açık
    o += `<circle cx="${f1(px)}" cy="${f1(py)}" r="4.5" fill="#8E6438"/>`;
  }
  for (const a of [Math.PI * .25, Math.PI * .75, Math.PI * 1.25, Math.PI * 1.75]) {
    const px = cx + Math.cos(a) * (r + 1), py = cy + Math.sin(a) * (r + 1);
    o += `<circle cx="${f1(px)}" cy="${f1(py)}" r="7" fill="#3D4458"/><circle cx="${f1(px)}" cy="${f1(py)}" r="4" fill="${night ? '#FFE7A3' : '#F3F1E8'}"/>`;
    if (night) glows.push([px, py, 60]);
  }
  return o;
}

export function villageBack(season, night) {
  const R = rng(91);
  const [g0, g1] = VGROUND[season];
  const glows = [];
  const snow = season === 'kis';
  const water = night ? ['#22406F', '#1A3360'] : snow ? ['#CFE7F7', '#B5D8F0'] : ['#71C8F0', '#4FAEE3'];
  let o = `${SVG}>
    <defs>
      <radialGradient id="ksGround" cx=".5" cy=".5" r=".8"><stop offset="0" stop-color="${g1}"/><stop offset="1" stop-color="${g0}"/></radialGradient>
      <linearGradient id="ksWater" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${water[1]}"/><stop offset=".5" stop-color="${water[0]}"/><stop offset="1" stop-color="${water[1]}"/></linearGradient>
      <linearGradient id="ksWallShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5A3A1E" stop-opacity=".22"/><stop offset=".35" stop-color="#5A3A1E" stop-opacity="0"/><stop offset="1" stop-color="#5A3A1E" stop-opacity=".08"/></linearGradient>
      ${GLOW_DEFS}
    </defs>
    <rect width="${W}" height="${H}" fill="url(#ksGround)"/>`;
  // üst şerit: tarlalar (mevsime göre ekin, hasat, sürülmüş toprak ya da kar)
  const [fa, fb] = FIELDS[season];
  const field = (x, y, w, h, rot) => {
    let s = `<g transform="rotate(${rot} ${x + w / 2} ${y + h / 2})"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fa}"/>`;
    for (let yy = y + 6; yy < y + h; yy += 12) s += `<rect x="${x + 4}" y="${yy}" width="${w - 8}" height="5" rx="2.5" fill="${fb}"/>`;
    return s + '</g>';
  };
  o += field(-20, -10, 250, 118, -3) + field(240, -6, 230, 112, 2) + field(720, -8, 230, 116, -2) + field(960, -10, 260, 118, 3);
  o += picket(0, 122, 500, snow) + picket(700, 122, 1200, snow);
  o += groundTexture(season, R, 0, 130, W, H, 240);
  // patikalar
  const path = snow ? '#DCE5F2' : '#E3C894', pathEdge = snow ? '#CBD7E8' : '#CDAE76';
  const pathLine = (dd, w) => `<path d="${dd}" stroke="${pathEdge}" stroke-width="${w + 6}" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${dd}" stroke="${path}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  o += pathLine(`M-10 308 C 160 300, 320 316, 520 310`, 22) + pathLine(`M680 310 C 860 304, 1020 318, 1210 308`, 22)
    + pathLine(`M-10 530 C 160 524, 320 538, 520 532`, 22) + pathLine(`M680 532 C 860 526, 1020 540, 1210 530`, 22)
    + pathLine(`M452 312 C 446 380, 458 430, 448 530`, 18) + pathLine(`M748 312 C 754 380, 742 430, 752 530`, 18);
  for (const t of COTTAGES) o += pathLine(`M${t.x + t.w / 2} ${t.y + t.d + t.h + 4} L${t.x + t.w / 2} ${t.y < 300 ? 300 : t.y < 500 ? 522 : 742}`, 9);
  // bahçeler ve çitler
  o += garden(196, 392, 58, 74, season) + garden(946, 392, 58, 74, season) + garden(200, 610, 54, 70, season) + garden(946, 610, 52, 70, season);
  o += picket(192, 386, 258, snow) + picket(942, 386, 1008, snow);
  // nehir
  o += `<path d="${riverPath(RIVER_HW + 10)}" fill="${snow ? '#E2EAF4' : '#CDB98C'}"/>
    <path d="${riverPath(RIVER_HW)}" fill="url(#ksWater)"/>`;
  for (let y = 10; y < H; y += 46) {
    o += `<ellipse cx="${f1(riverX(y) - RIVER_HW - 4 + R() * 6)}" cy="${f1(y + R() * 20)}" rx="${f1(5 + R() * 5)}" ry="${f1(4 + R() * 3)}" fill="${snow ? '#fff' : '#A9A397'}"/>
      <ellipse cx="${f1(riverX(y + 23) + RIVER_HW + 4 - R() * 6)}" cy="${f1(y + 23 + R() * 20)}" rx="${f1(5 + R() * 5)}" ry="${f1(4 + R() * 3)}" fill="${snow ? '#fff' : '#A9A397'}"/>`;
  }
  o += riverFlow(season, night);
  for (const y of [200, 250, 600, 660, 710]) o += reeds(f1(riverX(y) - RIVER_HW + 4), y, season) + reeds(f1(riverX(y + 30) + RIVER_HW - 4), y + 30, season);
  if (snow) {
    o += `<path d="${riverPath(RIVER_HW * .34)}" fill="${night ? '#1A3360' : '#7FBFE6'}" opacity=".9"/>`;
    for (let i = 0; i < 14; i++) { const y = R() * H; o += `<path d="M${f1(riverX(y) - 40 + R() * 20)} ${f1(y)} l${f1(12 + R() * 14)} ${f1(6 + R() * 8)} l${f1(10 + R() * 10)} ${f1(-4 + R() * 8)}" stroke="#fff" stroke-width="1.6" fill="none" opacity=".9"/>`; }
  } else {
    for (const [y, dx] of [[120, -34], [560, 30], [640, -30], [720, 26]]) {
      const x = riverX(y) + dx;
      o += `<circle cx="${f1(x)}" cy="${y}" r="9" fill="#4FA35C"/><path d="M${f1(x)} ${y} L${f1(x + 9)} ${y - 3} L${f1(x + 9)} ${y + 3} Z" fill="${water[0]}"/>${y % 2 ? '' : `<circle cx="${f1(x - 2)}" cy="${y - 2}" r="3.2" fill="#FFB6D1"/>`}`;
    }
    o += duck(f1(riverX(200) + 22), 200) + duck(f1(riverX(226) + 4), 226) + rowboat(f1(riverX(690) - 18), 690);
  }
  // taş köprü (üst patika)
  o += `<g><rect x="514" y="292" width="172" height="36" rx="8" fill="#0B2A44" opacity=".18" transform="translate(4 6)"/>
    <rect x="514" y="292" width="172" height="36" rx="8" fill="${snow ? '#E8EDF5' : '#C9C2B4'}"/>
    ${Array.from({ length: 10 }, (_, i) => `<rect x="${520 + i * 16.4}" y="297" width="14" height="26" rx="3" fill="${snow ? '#F6F9FE' : i % 2 ? '#D8D2C5' : '#E0DACD'}"/>`).join('')}
    <rect x="514" y="288" width="172" height="7" rx="3" fill="${snow ? '#fff' : '#ADA595'}"/><rect x="514" y="325" width="172" height="7" rx="3" fill="${snow ? '#fff' : '#ADA595'}"/></g>`;
  o += pavilion(season, night, glows);
  // yel değirmeni
  o += windmill(500, 64, season);
  // evler
  for (const t of COTTAGES) o += cottage(t, season, night, glows);
  // ağaçlar: köşeler, alt kenar, evlerin arası
  const trees = [[34, 268, 22], [218, 272, 16], [990, 280, 18], [1170, 270, 22], [30, 486, 24], [226, 300 + 186, 14], [418, 420, 14], [786, 422, 14], [1170, 486, 24], [22, 720, 26], [150, 736, 22], [262, 740, 18], [400, 712, 22], [470, 748, 16], [736, 744, 16], [800, 712, 22], [940, 740, 18], [1060, 736, 22], [1182, 720, 26], [420, 640, 16], [780, 640, 16]];
  trees.forEach(([x, y, r]) => { o += treeTop(x, y, r, season, R); });
  // fenerler
  const lamps = [[200, 296], [380, 296], [820, 296], [1000, 296], [200, 546], [380, 546], [820, 546], [1000, 546]];
  lamps.forEach(([x, y]) => { o += lamp(x, y, night); if (night) glows.push([x, y, 64]); });
  if (snow) o += `<g transform="translate(470 668)"><ellipse cx="6" cy="8" rx="20" ry="11" fill="#8FA4C8" opacity=".3"/><circle r="18" fill="#fff" stroke="#D3DDF0" stroke-width="2"/><circle cx="0" cy="-4" r="11" fill="#fff" stroke="#D3DDF0" stroke-width="2"/><path d="M0 -4 L9 -2 L0 0 Z" fill="#FF8A4C"/><rect x="-8" y="-19" width="16" height="7" rx="2" fill="#4C5578"/></g>`;
  if (night) {
    o += `<rect width="${W}" height="${H}" fill="#0A1236" opacity=".55"/>`;
    o += `<ellipse cx="${f1(riverX(200) + 10)}" cy="200" rx="24" ry="56" fill="#E9F1FF" opacity=".16"/>`;
    o += glows.map(([x, y, r]) => glow(x, y, r)).join('');
  }
  return o + '</svg>';
}

// Akan su: sabit bir maske içinde dalga çizgileri aşağı kayar
function riverFlow(season, night) {
  const R = rng(5);
  const hw = season === 'kis' ? RIVER_HW * .34 : RIVER_HW - 4;
  let marks = '';
  for (let y = -240; y < H + 240; y += 30) {
    const x = riverX(y) + (R() - .5) * hw * 1.2;
    marks += `<path d="M${f1(x - 10)} ${y} q10 -6 20 0" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" opacity="${night ? .25 : .55}"/>`;
  }
  return `<clipPath id="ksRiverClip"><path d="${riverPath(hw)}"/></clipPath><g clip-path="url(#ksRiverClip)"><g class="ks-flow">${marks}</g></g>`;
}
// Akan su artık villageBack içinde (köprü ve kameriyenin altında) çiziliyor
export function villageFx() { return ''; }

// ------------------------------------------------------------------
// ŞEHİR: sokak ağıyla bölünmüş adalarda rezidans kuleleri (3/4 kuşbakışı: çatı + ön cephe)
// ------------------------------------------------------------------
const PAVE = { ilkbahar: '#E6E2D9', yaz: '#EBE5D7', sonbahar: '#E3DCCF', kis: '#EEF2F8' };
const ROAD_TOP = [112, 154];               // üstteki ana cadde
const ROAD_MID = [572, 604];               // ortadaki cadde
const ROAD_L = [26, 86], ROAD_R = [1114, 1174];
const STREET_1 = [392, 424], STREET_2 = [776, 808]; // adaları ayıran ara sokaklar

// Rezidanslar: x, y (çatı üstü), w, d (çatı derinliği), h (cephe yüksekliği)
const TOWERS = [
  { x: 112, y: 190, w: 128, d: 104, h: 160, fac: '#F1E4D3', acc: '#C98A5E', feats: 'ac solar', blink: false },
  { x: 256, y: 190, w: 124, d: 104, h: 200, fac: '#DCE4EF', acc: '#6F86B8', feats: 'tank planter', blink: true },
  { x: 450, y: 190, w: 300, d: 150, h: 170, fac: '#EDE6F4', acc: '#8E7CC3', terrace: true, blink: true },
  { x: 820, y: 190, w: 124, d: 104, h: 200, fac: '#D8E7DF', acc: '#5FA38A', feats: 'solar tank', blink: true },
  { x: 960, y: 190, w: 128, d: 104, h: 160, fac: '#F2DDD3', acc: '#D27D6A', feats: 'ac planter', blink: false },
  { x: 112, y: 626, w: 124, d: 70, h: 46, fac: '#E9E0F0', acc: '#8E7CC3', feats: 'ac', low: true },
  { x: 252, y: 626, w: 124, d: 70, h: 46, fac: '#F3E7D2', acc: '#E0A045', feats: 'solar', low: true },
  { x: 824, y: 626, w: 124, d: 70, h: 46, fac: '#DDEAF2', acc: '#4D9CC9', feats: 'planter', low: true },
  { x: 964, y: 626, w: 124, d: 70, h: 46, fac: '#EFDCD6', acc: '#C9715E', feats: 'ac', low: true },
];

function skyline(night, season, R, lit) {
  let o = '';
  let x = -10;
  const FAC = ['#6E7FA6', '#8592B3', '#5C6A8E', '#9686B3', '#7495AE', '#A98C93', '#64809C'];
  while (x < W) {
    const bw = 70 + Math.round(R() * 80);
    const roofH = 14 + Math.round(R() * 42);
    const col = FAC[Math.floor(R() * FAC.length)];
    o += `<rect x="${x}" y="0" width="${bw}" height="${roofH}" fill="${season === 'kis' ? '#F4F8FF' : shade(col, 52)}"/>
      <rect x="${x}" y="${roofH - 3}" width="${bw}" height="3" fill="${shade(col, 22)}"/>`;
    if (R() < .45) o += `<rect x="${x + 10}" y="${Math.max(3, roofH - 16)}" width="16" height="10" rx="2" fill="#A5ADBE"/>`;
    if (R() < .4) o += `<line x1="${x + bw - 14}" y1="${roofH - 2}" x2="${x + bw - 14}" y2="3" stroke="#8A93A8" stroke-width="2"/><circle class="${night ? 'ks-blink' : ''}" cx="${x + bw - 14}" cy="4" r="3" fill="${night ? '#FF5E5E' : '#C9CED9'}" style="animation-delay:-${(R() * 2).toFixed(1)}s"/>`;
    const fy = roofH, fh = ROAD_TOP[0] - 8 - fy;
    o += `<rect x="${x}" y="${fy}" width="${bw}" height="${fh}" fill="${col}"/><rect x="${x}" y="${fy}" width="${bw}" height="${fh}" fill="url(#ksFacShade)"/>`;
    const cols = Math.floor((bw - 10) / 13), rows = Math.floor((fh - 6) / 13);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const wx = x + 7 + c * 13, wy = fy + 5 + r * 13;
      if (night && R() < .5) lit.push([wx, wy, 8, 9, R() < .7 ? '#FFD877' : '#FFF0C2']);
      else o += `<rect x="${wx}" y="${wy}" width="8" height="9" rx="1" fill="${night ? '#29324F' : (R() < .25 ? '#E4F1FF' : '#A9CBEB')}"/>`;
    }
    x += bw + 2;
  }
  return o;
}

function road(x, y, w, h, vertical, season, lanes = true) {
  let o = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#4A4F63"/>`;
  if (lanes) o += vertical
    ? `<line x1="${x + w / 2}" y1="${y}" x2="${x + w / 2}" y2="${y + h}" stroke="#FFD25E" stroke-width="2.5" stroke-dasharray="16 12"/>`
    : `<line x1="${x}" y1="${y + h / 2}" x2="${x + w}" y2="${y + h / 2}" stroke="#FFD25E" stroke-width="2.5" stroke-dasharray="16 12"/>`;
  if (season === 'kis') o += vertical
    ? `<rect x="${x}" y="${y}" width="4" height="${h}" fill="#fff" opacity=".85"/><rect x="${x + w - 4}" y="${y}" width="4" height="${h}" fill="#fff" opacity=".85"/>`
    : `<rect x="${x}" y="${y}" width="${w}" height="4" fill="#fff" opacity=".85"/><rect x="${x}" y="${y + h - 4}" width="${w}" height="4" fill="#fff" opacity=".85"/>`;
  return o;
}
function zebra(x, y, w, h, vertical) {
  let o = '';
  if (vertical) for (let i = 0; i * 10 < w - 4; i++) o += `<rect x="${x + 3 + i * 10}" y="${y}" width="6" height="${h}" fill="#fff" opacity=".9"/>`;
  else for (let i = 0; i * 10 < h - 4; i++) o += `<rect x="${x}" y="${y + 3 + i * 10}" width="${w}" height="6" fill="#fff" opacity=".9"/>`;
  return o;
}

// Tek rezidans: gölge, balkonlu cam cephe, renkli çekirdek kolon, lobi ve detaylı çatı
function tower(t, season, night, R, lit, glows) {
  const { x, y, w, d, h, fac, acc } = t;
  const snow = season === 'kis';
  const fy = y + d, fb = fy + h;
  let o = `<path d="M${x + w} ${y + 8} L${x + w + 26} ${y + 30} L${x + w + 26} ${fb + 16} L${x + 18} ${fb + 16} L${x} ${fb} L${x + w} ${fb} Z" fill="#17233F" opacity=".2"/>`;
  // cephe
  o += `<rect x="${x}" y="${fy}" width="${w}" height="${h}" fill="${fac}"/>`;
  const FH = t.low ? 15 : 19;
  const floors = Math.max(1, Math.floor((h - (t.low ? 16 : 26)) / FH));
  const coreX = t.x + (R() < .5 ? 0 : w - 12);
  for (let i = 0; i < floors; i++) {
    const ry = fy + 5 + i * FH;
    const gx = x + 6, gw = w - 12;
    o += `<rect x="${gx}" y="${ry}" width="${gw}" height="${FH - 7}" fill="${night ? '#232C48' : 'url(#ksGlass)'}"/>`;
    const units = Math.max(1, Math.round(gw / 22));
    const uw = gw / units;
    for (let u = 0; u < units; u++) {
      const ux = gx + u * uw;
      if (u) o += `<rect x="${f1(ux - 1)}" y="${ry}" width="2" height="${FH - 7}" fill="${shade(fac, -18)}"/>`;
      if (night && R() < .55) lit.push([ux + 2, ry + 1, uw - 4, FH - 9, R() < .75 ? '#FFD68A' : '#FFF1C9']);
    }
    o += `<rect x="${x + 2}" y="${ry + FH - 7}" width="${w - 4}" height="3.5" rx="1" fill="${shade(fac, 22)}"/>
      <rect x="${x + 2}" y="${ry + FH - 10}" width="${w - 4}" height="3" fill="#fff" opacity=".38"/>`;
  }
  o += `<rect x="${coreX}" y="${fy}" width="12" height="${h}" fill="${acc}"/><rect x="${coreX + 3}" y="${fy}" width="2" height="${h}" fill="#fff" opacity=".25"/>`;
  // lobi ve saçak
  const lw = Math.min(70, w - 40);
  o += `<rect x="${x + w / 2 - lw / 2}" y="${fb - 12}" width="${lw}" height="12" fill="${night ? '#FFE3A6' : '#3B4762'}"/>
    <rect x="${x + w / 2 - lw / 2 - 6}" y="${fb - 15}" width="${lw + 12}" height="5" rx="2" fill="${acc}"/>
    <rect x="${x}" y="${fy}" width="${w}" height="${h}" fill="url(#ksFacShade)"/>`;
  if (night) glows.push([x + w / 2, fb + 6, 40]);
  if (snow) o += `<rect x="${x - 2}" y="${fy}" width="${w + 4}" height="4" rx="2" fill="#fff"/>`;
  // çatı: parapet + zemin
  const roof = snow ? '#F8FBFF' : '#E7E9EF';
  o += `<rect x="${x - 4}" y="${y}" width="${w + 8}" height="${d}" rx="5" fill="${snow ? '#DDE6F3' : '#C7CCD7'}"/>
    <rect x="${x + 2}" y="${y + 5}" width="${w - 4}" height="${d - 10}" rx="3" fill="${roof}"/>
    <rect x="${x - 4}" y="${y}" width="${w + 8}" height="3" rx="1.5" fill="#fff" opacity=".7"/>`;
  if (t.terrace) {
    // teras: ahşap güverte, üstte havuz (kışın buz), pergola ve saksılar
    const dx = x + 12, dy = y + 12, dw = w - 24, dh = d - 24;
    o += `<rect x="${dx}" y="${dy}" width="${dw}" height="${dh}" rx="6" fill="${snow ? '#E9DCCB' : '#D6B48A'}"/>`;
    for (let px = dx + 10; px < dx + dw; px += 10) o += `<line x1="${px}" y1="${dy}" x2="${px}" y2="${dy + dh}" stroke="${snow ? '#D8C8B3' : '#C29C70'}" stroke-width="1.5"/>`;
    o += `<rect x="${dx + 30}" y="${dy + 4}" width="${dw - 60}" height="18" rx="5" fill="${snow ? '#E4F1FB' : night ? '#2F6FB0' : '#6FC6F2'}" stroke="#fff" stroke-width="2.5"/>`;
    if (!snow) o += `<path d="M${dx + 44} ${dy + 13} q8 -4 16 0 t16 0 M${dx + dw - 120} ${dy + 13} q8 -4 16 0 t16 0" stroke="#fff" stroke-width="1.6" fill="none" opacity=".7"/>`;
    if (night) glows.push([x + w / 2, dy + 13, 70]);
    for (const [px, py] of [[dx + 10, dy + 10], [dx + dw - 10, dy + 10], [dx + 10, dy + dh - 10], [dx + dw - 10, dy + dh - 10]]) o += treeTop(px, py, 11, season, R);
    // şezlonglar
    for (const lx of [dx + 34, dx + dw - 52]) o += `<rect x="${lx}" y="${dy + dh - 22}" width="18" height="10" rx="2" fill="#fff"/><rect x="${lx}" y="${dy + dh - 22}" width="6" height="10" rx="2" fill="${acc}"/>`;
  } else {
    const f = t.feats || '';
    if (f.includes('ac')) for (let i = 0; i < 2; i++) o += `<g transform="translate(${x + 8 + i * 18} ${y + 10})"><rect width="15" height="13" rx="2" fill="#C3C8D3"/><circle cx="7.5" cy="6.5" r="4.5" fill="#9CA3B3"/><path d="M7.5 3 v7 M4 6.5 h7" stroke="#C3C8D3" stroke-width="1.2"/></g>`;
    if (f.includes('solar')) {
      const sx = x + w - 42, sy = y + 9;
      o += `<rect x="${sx}" y="${sy}" width="34" height="18" rx="2" fill="${snow ? '#E9EFF8' : '#3E5C9A'}"/><path d="M${sx + 11.3} ${sy} v18 M${sx + 22.6} ${sy} v18 M${sx} ${sy + 9} h34" stroke="${snow ? '#fff' : '#7E9BD0'}" stroke-width="1"/>`;
    }
    if (f.includes('tank')) o += `<circle cx="${x + 16}" cy="${y + d - 16}" r="9" fill="#B9BFCB"/><circle cx="${x + 16}" cy="${y + d - 16}" r="5" fill="#D4D8E0"/>`;
    if (f.includes('planter')) o += `<rect x="${x + w - 50}" y="${y + d - 20}" width="40" height="11" rx="5" fill="${snow ? '#fff' : '#7DB365'}"/>${[0, 1, 2, 3].map(i => `<circle cx="${x + w - 44 + i * 10}" cy="${y + d - 15}" r="3" fill="${snow ? '#E6EEF8' : season === 'sonbahar' ? '#E9853C' : ['#FF7EB3', '#FFC94D', '#fff', '#B9A8FF'][i]}"/>`).join('')}`;
  }
  if (t.blink) o += `<circle class="${night ? 'ks-blink' : ''}" cx="${x + w - 6}" cy="${y + 6}" r="3.2" fill="${night ? '#FF5E5E' : '#D4D8E0'}"/>`;
  return o;
}

function courtyard(x, y, w, h, season) {
  const g = VGROUND[season];
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${g[0]}"/><rect x="${x + 4}" y="${y + 4}" width="${w - 8}" height="${h - 8}" rx="8" fill="${g[1]}" opacity=".6"/>`;
}

export function cityBack(season, night) {
  const R = rng(311);
  const glows = [], lit = [];
  const snow = season === 'kis';
  let o = `${SVG}><defs>${GLOW_DEFS}
      <linearGradient id="ksGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#CFE8FA"/><stop offset=".55" stop-color="#9DC3E6"/><stop offset="1" stop-color="#7FA5D2"/></linearGradient>
      <linearGradient id="ksFacShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#1B2440" stop-opacity=".18"/></linearGradient>
      <radialGradient id="ksPool"><stop offset="0" stop-color="#8FD3F5"/><stop offset="1" stop-color="#4DA8DE"/></radialGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="${PAVE[season]}"/>`;
  // avlu yeşillikleri (kulelerin önü)
  o += courtyard(100, 166, 284, 394, season) + courtyard(816, 166, 284, 394, season) + courtyard(436, 166, 328, 394, season)
    + courtyard(100, 616, 284, 150, season) + courtyard(816, 616, 284, 150, season) + courtyard(436, 616, 328, 150, season);
  o += groundTexture(season, R, 104, 470, 380, 556, 40) + groundTexture(season, R, 820, 470, 1096, 556, 40) + groundTexture(season, R, 440, 520, 760, 556, 24) + groundTexture(season, R, 440, 620, 760, 760, 30);
  // kaldırımlar
  const side = '#D3CFC6';
  o += `<rect x="0" y="${ROAD_TOP[0] - 8}" width="${W}" height="${ROAD_TOP[1] - ROAD_TOP[0] + 16}" fill="${side}"/>
    <rect x="0" y="${ROAD_MID[0] - 8}" width="${W}" height="${ROAD_MID[1] - ROAD_MID[0] + 16}" fill="${side}"/>
    ${[ROAD_L, ROAD_R, STREET_1, STREET_2].map(([a, b]) => `<rect x="${a - 8}" y="${ROAD_TOP[0]}" width="${b - a + 16}" height="${H}" fill="${side}"/>`).join('')}`;
  // yollar
  o += road(ROAD_L[0], ROAD_TOP[1], ROAD_L[1] - ROAD_L[0], H, true, season)
    + road(ROAD_R[0], ROAD_TOP[1], ROAD_R[1] - ROAD_R[0], H, true, season)
    + road(STREET_1[0], ROAD_TOP[1], STREET_1[1] - STREET_1[0], H, true, season, false)
    + road(STREET_2[0], ROAD_TOP[1], STREET_2[1] - STREET_2[0], H, true, season, false)
    + road(0, ROAD_TOP[0], W, ROAD_TOP[1] - ROAD_TOP[0], false, season)
    + road(0, ROAD_MID[0], W, ROAD_MID[1] - ROAD_MID[0], false, season);
  // kavşaklar düz asfalt + yaya geçitleri
  for (const [a, b] of [ROAD_L, ROAD_R, STREET_1, STREET_2]) {
    for (const [c, e] of [ROAD_TOP, ROAD_MID]) {
      o += `<rect x="${a}" y="${c}" width="${b - a}" height="${e - c}" fill="#4A4F63"/>`;
      o += zebra(a, e + 2, b - a, 12, false) + zebra(a, c - 14, b - a, 12, false);
    }
  }
  // kenardaki komşu binaların çatıları
  o += `<rect x="0" y="${ROAD_TOP[1] + 8}" width="${ROAD_L[0] - 8}" height="${H}" fill="${snow ? '#F4F8FF' : '#A79CC0'}"/>
    <rect x="${ROAD_R[1] + 8}" y="${ROAD_TOP[1] + 8}" width="${W - ROAD_R[1] - 8}" height="${H}" fill="${snow ? '#F4F8FF' : '#97B0C6'}"/>`;
  o += skyline(night, season, R, lit);
  // avlu detayları: A1'de havuz (kışın buz pisti), A3'te tenis kortu
  o += `<rect x="124" y="474" width="104" height="58" rx="10" fill="#fff"/><rect x="129" y="479" width="94" height="48" rx="8" fill="${snow ? '#E4F1FB' : night ? '#2F6FB0' : 'url(#ksPool)'}"/>`;
  if (snow) o += `<path d="M140 492 q20 18 40 0 q18 -14 36 6" stroke="#B9D6EE" stroke-width="2" fill="none"/>`;
  else o += `<path d="M138 494 q8 -4 16 0 t16 0 M176 510 q8 -4 16 0 t16 0" stroke="#fff" stroke-width="1.6" fill="none" opacity=".8"/>`;
  if (night) glows.push([176, 503, 60]);
  o += `<rect x="972" y="476" width="112" height="64" rx="4" fill="${snow ? '#F4F8FF' : '#5FA36E'}"/><rect x="980" y="482" width="96" height="52" fill="none" stroke="#fff" stroke-width="2"/><line x1="1028" y1="482" x2="1028" y2="534" stroke="#fff" stroke-width="2"/><line x1="980" y1="508" x2="1076" y2="508" stroke="#fff" stroke-width="1.4" stroke-dasharray="3 3"/>`;
  // B2: küçük park ve havuz
  o += `<g transform="translate(600 690)"><ellipse cx="8" cy="10" rx="60" ry="56" fill="#000" opacity=".12"/>
      <circle r="58" fill="#D6CFC2"/><circle r="50" fill="${snow ? '#E4F1FB' : night ? '#24477A' : 'url(#ksPool)'}"/>
      ${snow ? '<path d="M-30 -10 l18 8 l14 -6 M10 20 l16 -8 l12 6" stroke="#fff" stroke-width="2" fill="none"/>' : '<circle class="ks-ripple" r="20" fill="none" stroke="#fff" stroke-width="2" opacity=".7"/><circle class="ks-ripple" r="20" fill="none" stroke="#fff" stroke-width="2" opacity=".7" style="animation-delay:-1.5s"/>'}
      <circle r="12" fill="#BDB3A3"/><circle r="6" fill="${snow ? '#fff' : '#9ED8F7'}"/></g>`;
  // kuleler
  TOWERS.forEach(t => { o += tower(t, season, night, R, lit, glows); });
  // ağaçlar: kaldırım ağaçları ve avlular
  const trees = [[300, 528, 20], [348, 534, 16], [118, 548, 14], [470, 536, 14], [730, 536, 14], [860, 528, 20], [910, 540, 14], [480, 640, 18], [720, 640, 18], [500, 738, 16], [700, 738, 16], [114, 178, 11], [1086, 178, 11], [460, 178, 11], [740, 178, 11]];
  trees.forEach(([x, y, r]) => { o += treeTop(x, y, r, season, R); });
  // sokak lambaları
  const lamps = [[200, 160], [560, 160], [640, 160], [1000, 160], [240, 568], [960, 568], [520, 608], [680, 608], [388, 360], [812, 360]];
  lamps.forEach(([x, y]) => { o += lamp(x, y, night); if (night) glows.push([x, y, 66]); });
  if (night) {
    o += `<rect width="${W}" height="${H}" fill="#0A1030" opacity=".5"/>`;
    o += lit.map(([x, y, w, h, c]) => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="1" fill="${c}"/>`).join('');
    o += glows.map(([x, y, r]) => glow(x, y, r)).join('');
  }
  o += '</svg>';
  return o;
}

// Arabalar: her şerit tüm sahne boyunca kayan bir taşıyıcı (yalnızca transform animasyonu)
function carSvg(color, night, vertical) {
  const body = vertical
    ? `<rect x="1" y="1" width="12" height="28" rx="4" fill="${color}"/><rect x="2.5" y="6" width="9" height="6" rx="1.5" fill="#BFE3FF"/><rect x="2.5" y="19" width="9" height="5" rx="1.5" fill="#9CC9EC"/><rect x="2.5" y="12.5" width="9" height="6" rx="1" fill="${shade(color, -20)}"/>`
    : `<rect x="1" y="1" width="28" height="12" rx="4" fill="${color}"/><rect x="18" y="2.5" width="6" height="9" rx="1.5" fill="#BFE3FF"/><rect x="6" y="2.5" width="5" height="9" rx="1.5" fill="#9CC9EC"/><rect x="11.5" y="2.5" width="6" height="9" rx="1" fill="${shade(color, -20)}"/>`;
  const lights = night
    ? (vertical ? `<path d="M3 29 L-6 60 L20 60 L11 29 Z" fill="#FFE9A8" opacity=".35"/><circle cx="4" cy="1.5" r="1.6" fill="#FF4D4D"/><circle cx="10" cy="1.5" r="1.6" fill="#FF4D4D"/>`
      : `<path d="M29 3 L60 -6 L60 20 L29 11 Z" fill="#FFE9A8" opacity=".35"/><circle cx="1.5" cy="4" r="1.6" fill="#FF4D4D"/><circle cx="1.5" cy="10" r="1.6" fill="#FF4D4D"/>`)
    : '';
  return vertical
    ? `<svg viewBox="-8 0 30 62" width="100%" height="100%" style="overflow:visible"><rect x="3" y="4" width="12" height="28" rx="4" fill="#000" opacity=".2"/>${lights}${body}</svg>`
    : `<svg viewBox="0 -8 62 30" width="100%" height="100%" style="overflow:visible"><rect x="4" y="3" width="28" height="12" rx="4" fill="#000" opacity=".2"/>${lights}${body}</svg>`;
}
export function cityFx(season, night) {
  const R = rng(77);
  const COL = ['#FF6B6B', '#4DB5F0', '#FFC94D', '#3CC9A6', '#8E7CFF', '#FFFFFF', '#FF8A4C', '#2D3550'];
  const pct = (v, of) => `${(v / of * 100).toFixed(3)}%`;
  let o = '<div class="ks-cars" aria-hidden="true">';
  // yatay şeritler (taşıyıcı 30 birim yüksek, araba gövdesi 28×12)
  [[ROAD_TOP[0] + 11, 1, 3], [ROAD_TOP[1] - 11, -1, 3], [ROAD_MID[0] + 8, 1, 2], [ROAD_MID[1] - 8, -1, 2]].forEach(([cy, dir, n]) => {
    for (let i = 0; i < n; i++) {
      const dur = 12 + R() * 6;
      o += `<span class="ks-lane-h${dir < 0 ? ' rev' : ''}" style="top:${pct(cy - 15, H)};height:${pct(30, H)};animation-duration:${dur.toFixed(1)}s;animation-delay:-${(i * dur / n + R() * 2).toFixed(1)}s">
        <i style="width:${pct(62, W)}">${carSvg(COL[Math.floor(R() * COL.length)], night, false)}</i></span>`;
    }
  });
  // dikey şeritler: yan caddeler çift şerit, ara sokaklar tek araba
  [[ROAD_L[0] + 15, 1, 2], [ROAD_L[1] - 15, -1, 2], [ROAD_R[0] + 15, -1, 2], [ROAD_R[1] - 15, 1, 2], [STREET_1[0] + 9, 1, 1], [STREET_2[1] - 9, -1, 1]].forEach(([cx, dir, n]) => {
    for (let i = 0; i < n; i++) {
      const dur = 9 + R() * 5;
      o += `<span class="ks-lane-v${dir < 0 ? ' rev' : ''}" style="left:${pct(cx - 15, W)};width:${pct(30, W)};top:${pct(ROAD_TOP[1], H)};height:${pct(H - ROAD_TOP[1], H)};animation-duration:${dur.toFixed(1)}s;animation-delay:-${(i * dur / n + R() * 2).toFixed(1)}s">
        <i style="height:${pct(62, H - ROAD_TOP[1])}">${carSvg(COL[Math.floor(R() * COL.length)], night, true)}</i></span>`;
    }
  });
  return o + '</div>';
}

// ------------------------------------------------------------------
// Mevsim parçacıkları (HTML, sadece transform/opacity)
// ------------------------------------------------------------------
export function seasonFx(season, night, place) {
  const R = rng(season.length * 31 + (night ? 7 : 0));
  let out = '';
  const n = season === 'kis' ? 46 : season === 'yaz' ? (night ? 22 : 6) : 26;
  for (let i = 0; i < n; i++) {
    const x = R() * 100, y = R() * 100;
    const d = (season === 'kis' ? 7 : 9) + R() * 8;
    let cls = 'fall', style = '';
    if (season === 'kis') style = `--s:${(3 + R() * 4).toFixed(1)}px;background:#fff;box-shadow:0 0 2px rgba(120,150,200,.6)`;
    else if (season === 'sonbahar') style = `--s:${(7 + R() * 5).toFixed(1)}px;background:${LEAF.sonbahar[i % 3]};border-radius:70% 0 70% 0`;
    else if (season === 'ilkbahar') style = `--s:${(6 + R() * 4).toFixed(1)}px;background:${['#FFC2D8', '#FFFFFF', '#FFD6E6'][i % 3]};border-radius:60% 0 60% 0`;
    else if (night) { cls = 'fly'; style = `--s:5px;background:#F9FF9E;box-shadow:0 0 8px 3px rgba(240,255,120,.6)`; }
    else { cls = 'bfly'; style = `--s:12px;--c:${['#FF7EB3', '#FFC94D', '#8E7CFF', '#4DB5F0'][i % 4]}`; }
    out += `<i class="${cls}" style="left:${x.toFixed(2)}%;top:${(place === 'sehir' && cls !== 'fall' ? 25 + y * .7 : y).toFixed(2)}%;--d:${d.toFixed(1)}s;--dl:-${(R() * d).toFixed(1)}s;--dx:${(30 + R() * 60).toFixed(0)}px;${style}"></i>`;
  }
  return `<div class="ks-fx" aria-hidden="true">${out}</div>`;
}

// Gündüz: yumuşak sıcak ışık; gece: mavi vinyet
export function outdoorGrade(night) {
  return `${SVG}><defs>
      <radialGradient id="ksVig" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="${night ? '#020615' : '#1B2A1A'}" stop-opacity="${night ? .75 : .32}"/></radialGradient>
      <linearGradient id="ksTint" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${night ? '#3B4BA8' : '#FFE4A8'}" stop-opacity="${night ? .2 : .2}"/><stop offset="1" stop-color="${night ? '#120C3A' : '#FFFFFF'}" stop-opacity="${night ? .25 : 0}"/></linearGradient>
    </defs><rect width="${W}" height="${H}" fill="url(#ksTint)"/><rect width="${W}" height="${H}" fill="url(#ksVig)"/></svg>`;
}

export const SCENE_CSS = `
  .ks-flow { animation: ksFlow 6s linear infinite; will-change: transform; }
  @keyframes ksFlow { from { transform: translateY(-240px); } to { transform: translateY(0); } }
  .ks-smoke circle { animation: ksSmoke 3.9s ease-out infinite; transform-box: fill-box; transform-origin: center; }
  @keyframes ksSmoke { from { transform: translate(0,0) scale(.5); opacity: .7; } to { transform: translate(14px,-34px) scale(1.6); opacity: 0; } }
  .ks-mill { animation: ksMill 9s linear infinite; }
  @keyframes ksMill { to { transform: rotate(360deg); } }
  .ks-bob { animation: ksBob 3s ease-in-out infinite; }
  @keyframes ksBob { 50% { transform: translateY(3px); } }
  .ks-blink { animation: ksBlink 1.6s steps(1) infinite; }
  @keyframes ksBlink { 50% { opacity: .15; } }
  .ks-ripple { transform-box: fill-box; transform-origin: center; animation: ksRipple 3s ease-out infinite; }
  @keyframes ksRipple { from { transform: scale(.5); opacity: .8; } to { transform: scale(2.3); opacity: 0; } }
  .ks-cars { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
  .ks-lane-h, .ks-lane-v { position: absolute; animation-timing-function: linear; animation-iteration-count: infinite; will-change: transform; }
  .ks-lane-h { left: 0; width: 100%; animation-name: ksDriveX; }
  .ks-lane-h i { position: absolute; left: 0; top: 0; height: 100%; display: block; }
  .ks-lane-h.rev { animation-direction: reverse; } .ks-lane-h.rev i { transform: scaleX(-1); }
  @keyframes ksDriveX { from { transform: translateX(-6%); } to { transform: translateX(100%); } }
  .ks-lane-v { animation-name: ksDriveY; }
  .ks-lane-v i { position: absolute; left: 0; top: 0; width: 100%; display: block; }
  .ks-lane-v.rev { animation-direction: reverse; } .ks-lane-v.rev i { transform: scaleY(-1); }
  @keyframes ksDriveY { from { transform: translateY(-12%); } to { transform: translateY(100%); } }
  .ks-fx { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
  .ks-fx i { position: absolute; width: var(--s); height: var(--s); border-radius: 50%; will-change: transform, opacity; }
  .ks-fx i.fall { animation: ksFall var(--d) linear var(--dl) infinite; }
  @keyframes ksFall { 0% { transform: translate3d(0,-30px,0) rotate(0); opacity: 0; } 12% { opacity: 1; } 85% { opacity: .9; } 100% { transform: translate3d(var(--dx),150px,0) rotate(320deg); opacity: 0; } }
  .ks-fx i.fly { animation: ksFly var(--d) ease-in-out var(--dl) infinite alternate; }
  @keyframes ksFly { 0% { transform: translate3d(0,0,0); opacity: .2; } 30% { opacity: 1; } 60% { opacity: .4; } 100% { transform: translate3d(var(--dx),-40px,0); opacity: 1; } }
  .ks-fx i.bfly { border-radius: 0; background: radial-gradient(circle at 25% 50%, var(--c) 45%, transparent 47%), radial-gradient(circle at 75% 50%, var(--c) 45%, transparent 47%); animation: ksBfly var(--d) ease-in-out var(--dl) infinite alternate, ksFlap .25s ease-in-out infinite alternate; }
  @keyframes ksBfly { to { translate: var(--dx) -60px; } }
  @keyframes ksFlap { from { transform: scaleX(1); } to { transform: scaleX(.35); } }
  @media (prefers-reduced-motion: reduce) {
    .ks-flow, .ks-smoke circle, .ks-bob, .ks-mill, .ks-blink, .ks-ripple, .ks-lane-h, .ks-lane-v, .ks-fx i { animation: none !important; }
    .ks-fx { display: none; }
  }
`;
