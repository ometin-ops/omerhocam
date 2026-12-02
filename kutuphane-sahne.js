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
  koy: {
    raku: [600, 452], me: [482, 462],
    others: [[718, 462], [232, 112], [382, 116], [775, 114], [240, 292], [960, 292], [59, 350], [1141, 350], [252, 604], [948, 604], [390, 650], [820, 650], [130, 200], [1070, 200]],
  },
  sehir: {
    raku: [600, 452], me: [482, 462],
    others: [[718, 462], [300, 280], [900, 280], [420, 70], [600, 70], [780, 70], [300, 590], [900, 590], [200, 360], [1000, 360], [380, 690], [820, 690], [200, 220], [1000, 220]],
  },
};

export const PLACE_TEXT = {
  kutuphane: { title: 'KÜTÜPHANE', sub: 'Raku seni bekliyordu', hud: 'Sessiz çalışma salonu' },
  koy: { title: 'NEHİR KÖYÜ', sub: 'Su sesi eşliğinde çalış', hud: 'Nehir köyünde' },
  sehir: { title: 'METROPOL', sub: 'Şehrin ortasında odaklan', hud: 'Şehir meydanında' },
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

function house(x, y, w, h, roof, season, night, glows) {
  const wallH = Math.round(h * .42), roofH = h - wallH;
  const snow = season === 'kis';
  const roofCol = snow ? '#F4F8FF' : roof;
  const roofLight = snow ? '#FFFFFF' : shade(roof, 18);
  const win = night ? '#FFD36B' : '#8FC4E8';
  let o = `<rect x="${x + 9}" y="${y + 12}" width="${w}" height="${h}" rx="6" fill="#0B1A10" opacity=".22"/>
    <rect x="${x}" y="${y + roofH - 4}" width="${w}" height="${wallH + 4}" rx="3" fill="#FFF1DA" stroke="#E2CDA9" stroke-width="2"/>
    <rect x="${x + w / 2 - 9}" y="${y + h - 24}" width="18" height="24" rx="4" fill="#8A5A3C"/><circle cx="${x + w / 2 + 4}" cy="${y + h - 12}" r="1.6" fill="#FFD36B"/>`;
  for (const wx of [x + 12, x + w - 32]) {
    o += `<rect x="${wx}" y="${y + roofH + 7}" width="20" height="15" rx="2" fill="${win}" stroke="#fff" stroke-width="2.5"/><line x1="${wx + 10}" y1="${y + roofH + 7}" x2="${wx + 10}" y2="${y + roofH + 22}" stroke="#fff" stroke-width="2"/>`;
    if (night) glows.push([wx + 10, y + roofH + 16, 46]);
    if (season === 'ilkbahar' || season === 'yaz') o += `<rect x="${wx - 2}" y="${y + roofH + 22}" width="24" height="5" rx="2" fill="#8E6A48"/>${[2, 9, 16].map(dx => `<circle cx="${wx + dx + 1}" cy="${y + roofH + 22}" r="2.6" fill="${season === 'yaz' ? '#FF6B6B' : '#FF9CC2'}"/>`).join('')}`;
  }
  o += `<rect x="${x - 7}" y="${y}" width="${w + 14}" height="${roofH}" rx="5" fill="${roofCol}" ${snow ? 'stroke="#C9D7EC" stroke-width="2"' : ''}/>
    <rect x="${x - 7}" y="${y}" width="${w + 14}" height="${Math.round(roofH * .46)}" rx="5" fill="${roofLight}"/>
    <line x1="${x - 7}" y1="${y + Math.round(roofH * .46)}" x2="${x + w + 7}" y2="${y + Math.round(roofH * .46)}" stroke="${snow ? '#D5E1F2' : shade(roof, -22)}" stroke-width="3"/>`;
  if (!snow) for (let i = 1; i < 4; i++) o += `<line x1="${x - 7}" y1="${y + roofH * (.46 + i * .135)}" x2="${x + w + 7}" y2="${y + roofH * (.46 + i * .135)}" stroke="${shade(roof, -14)}" stroke-width="1.5" opacity=".7"/>`;
  else for (let i = 0; i < Math.floor(w / 14); i++) o += `<path d="M${x - 2 + i * 14} ${y + roofH} l3 ${6 + (i % 3) * 2} l3 ${-6 - (i % 3) * 2} Z" fill="#E6F2FF"/>`;
  const cx = x + w * .72;
  o += `<rect x="${f1(cx)}" y="${y + 3}" width="14" height="20" rx="2" fill="#B5614A"/><rect x="${f1(cx - 2)}" y="${y + 1}" width="18" height="6" rx="2" fill="${snow ? '#fff' : '#8E4535'}"/>
    <g class="ks-smoke">${[0, 1, 2].map(i => `<circle cx="${f1(cx + 7)}" cy="${y - 4}" r="${6 + i}" fill="#fff" opacity=".7" style="animation-delay:-${i * 1.3}s"/>`).join('')}</g>`;
  return o;
}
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
  return `<g transform="translate(${x} ${y})" class="ks-bob"><ellipse cx="2" cy="3" rx="11" ry="7" fill="#0B2A44" opacity=".2"/>
    <ellipse rx="11" ry="7.5" fill="#FFFDF5"/><circle cx="8" cy="-1" r="5" fill="#FFFDF5"/><path d="M12 -2 L17 -1 L12 1 Z" fill="#FF9F3D"/><circle cx="9" cy="-2.5" r="1" fill="#2D2A4A"/></g>`;
}

export function villageBack(season, night) {
  const R = rng(91);
  const [g0, g1] = VGROUND[season];
  const glows = [];
  const ice = season === 'kis';
  const water = night ? ['#22406F', '#1A3360'] : ice ? ['#CFE7F7', '#B5D8F0'] : ['#71C8F0', '#4FAEE3'];
  let o = `${SVG}>
    <defs>
      <radialGradient id="ksGround" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="${g1}"/><stop offset="1" stop-color="${g0}"/></radialGradient>
      <linearGradient id="ksWater" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${water[1]}"/><stop offset=".5" stop-color="${water[0]}"/><stop offset="1" stop-color="${water[1]}"/></linearGradient>
      ${GLOW_DEFS}
    </defs>
    <rect width="${W}" height="${H}" fill="url(#ksGround)"/>
    ${groundTexture(season, R, 0, 0, W, H, 220)}`;
  // patikalar: köprüye inen toprak yollar
  const path = season === 'kis' ? '#DCE5F2' : '#E6CF9C';
  o += `<path d="M0 420 C 160 430, 260 470, 370 470" stroke="${path}" stroke-width="34" fill="none" stroke-linecap="round"/>
    <path d="M${W} 420 C ${W - 160} 430, ${W - 260} 470, ${W - 370} 470" stroke="${path}" stroke-width="34" fill="none" stroke-linecap="round"/>`;
  // nehir
  o += `<path d="${riverPath(RIVER_HW + 10)}" fill="${season === 'kis' ? '#E2EAF4' : '#CDB98C'}"/>
    <path d="${riverPath(RIVER_HW)}" fill="url(#ksWater)"/>`;
  for (let y = 10; y < H; y += 46) { // kıyı taşları
    o += `<ellipse cx="${f1(riverX(y) - RIVER_HW - 4 + R() * 6)}" cy="${y + R() * 20}" rx="${5 + R() * 5}" ry="${4 + R() * 3}" fill="${season === 'kis' ? '#fff' : '#A9A397'}"/>
      <ellipse cx="${f1(riverX(y + 23) + RIVER_HW + 4 - R() * 6)}" cy="${y + 23 + R() * 20}" rx="${5 + R() * 5}" ry="${4 + R() * 3}" fill="${season === 'kis' ? '#fff' : '#A9A397'}"/>`;
  }
  if (ice) {
    o += `<path d="${riverPath(RIVER_HW * .34)}" fill="${night ? '#1A3360' : '#7FBFE6'}" opacity=".9"/>`;
    for (let i = 0; i < 14; i++) { const y = R() * H; o += `<path d="M${f1(riverX(y) - 40 + R() * 20)} ${f1(y)} l${f1(12 + R() * 14)} ${f1(6 + R() * 8)} l${f1(10 + R() * 10)} ${f1(-4 + R() * 8)}" stroke="#fff" stroke-width="1.6" fill="none" opacity=".9"/>`; }
  }
  if (season === 'ilkbahar' || season === 'yaz') { // nilüferler
    for (const [y, dx] of [[120, -34], [300, 30], [610, -30], [700, 26]]) {
      const x = riverX(y) + dx;
      o += `<circle cx="${f1(x)}" cy="${y}" r="9" fill="#4FA35C"/><path d="M${f1(x)} ${y} L${f1(x + 9)} ${y - 3} L${f1(x + 9)} ${y + 3} Z" fill="${water[0]}"/>${y % 2 ? '' : `<circle cx="${f1(x - 2)}" cy="${y - 2}" r="3.2" fill="#FFB6D1"/>`}`;
    }
  }
  // Raku'nun masasının altındaki ahşap iskele / köprü
  const deck = season === 'kis' ? ['#C9A27A', '#B48E66'] : ['#C99A62', '#B5854E'];
  o += `<rect x="372" y="352" width="468" height="214" rx="16" fill="#0B1A10" opacity=".22" transform="translate(8 12)"/>
    ${[[380, 360], [820, 360], [380, 548], [820, 548]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="#7A5434"/>`).join('')}
    <rect x="372" y="352" width="468" height="214" rx="14" fill="${deck[0]}"/>`;
  for (let y = 352 + 22; y < 566; y += 22) o += `<line x1="374" y1="${y}" x2="838" y2="${y}" stroke="${deck[1]}" stroke-width="3"/>`;
  o += `<rect x="372" y="352" width="468" height="214" rx="14" fill="none" stroke="#8E6438" stroke-width="6"/>`;
  if (season === 'kis') o += `<path d="M380 360 h452 v14 q-60 10 -120 0 q-80 -8 -160 2 q-90 8 -172 -2 Z" fill="#fff" opacity=".9"/>`;
  // ördekler
  if (!ice) o += duck(f1(riverX(200) + 18), 200) + duck(f1(riverX(226) - 6), 226) + duck(f1(riverX(660) - 20), 660);
  // evler: üst şerit ve yanlar
  const ROOFS = ['#E96F5C', '#5B8FD6', '#F0A04B', '#8A7CF0', '#3CA98A', '#D9677E'];
  const houses = [[24, 14, 124, 122], [176, 8, 112, 124], [318, 18, 128, 118], [712, 16, 126, 120], [866, 8, 114, 126], [1024, 14, 150, 122], [10, 300, 98, 116], [1092, 300, 98, 116]];
  houses.forEach(([x, y, w, h], i) => { o += house(x, y, w, h, ROOFS[i % ROOFS.length], season, night, glows); });
  // çit ve ağaçlar
  const trees = [[46, 236, 30], [1154, 236, 30], [44, 560, 34], [1156, 560, 34], [492, 690, 28], [712, 696, 26], [480, 196, 22], [692, 186, 20], [160, 720, 24], [1046, 724, 24], [286, 724, 18], [920, 722, 18]];
  trees.forEach(([x, y, r]) => { o += treeTop(x, y, r, season, R); });
  // fenerler
  const lamps = [[352, 340], [860, 340], [352, 580], [860, 580]];
  lamps.forEach(([x, y]) => { o += lamp(x, y, night); if (night) glows.push([x, y, 70]); });
  // kış: kardan adam, sonbahar: balkabağı, ilkbahar/yaz: çiçek tarhı
  if (season === 'kis') o += `<g transform="translate(${W - 200} 700)"><ellipse cx="6" cy="8" rx="22" ry="12" fill="#8FA4C8" opacity=".3"/><circle r="20" fill="#fff" stroke="#D3DDF0" stroke-width="2"/><circle cx="0" cy="-4" r="12" fill="#fff" stroke="#D3DDF0" stroke-width="2"/><path d="M0 -4 L9 -2 L0 0 Z" fill="#FF8A4C"/><rect x="-8" y="-20" width="16" height="7" rx="2" fill="#4C5578"/></g>`;
  if (season === 'sonbahar') o += [[250, 700], [270, 712], [960, 700]].map(([x, y]) => `<g transform="translate(${x} ${y})"><ellipse cx="3" cy="4" rx="12" ry="7" fill="#000" opacity=".15"/><circle r="10" fill="#F07A2F"/><circle r="6" fill="#FF9443"/><rect x="-1.5" y="-12" width="3" height="5" fill="#6B8E3A"/></g>`).join('');
  if (night) {
    o += `<rect width="${W}" height="${H}" fill="#0A1236" opacity=".55"/>`;
    o += `<ellipse cx="${f1(riverX(300) + 10)}" cy="300" rx="26" ry="60" fill="#E9F1FF" opacity=".16"/>`;
    o += glows.map(([x, y, r]) => glow(x, y, r)).join('');
  }
  o += '</svg>';
  return o;
}

// Akan su: sabit bir maske içinde dalga çizgileri aşağı kayar
export function villageFx(season, night) {
  const R = rng(5);
  const ice = season === 'kis';
  const hw = ice ? RIVER_HW * .34 : RIVER_HW - 4;
  let marks = '';
  for (let y = -240; y < H + 240; y += 30) {
    const x = riverX(y) + (R() - .5) * hw * 1.2;
    marks += `<path d="M${f1(x - 10)} ${y} q10 -6 20 0" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" opacity="${night ? .25 : .55}"/>`;
  }
  return `${SVG}><defs><clipPath id="ksRiverClip"><path d="${riverPath(hw)}"/></clipPath></defs>
    <g clip-path="url(#ksRiverClip)"><g class="ks-flow">${marks}</g></g></svg>`;
}

// ------------------------------------------------------------------
// ŞEHİR
// ------------------------------------------------------------------
const CGROUND = { ilkbahar: '#E9E6DC', yaz: '#EFE8D8', sonbahar: '#E6DED0', kis: '#F2F5FA' };
const ROAD_TOP = [112, 154]; // yatay cadde
const ROAD_L = [26, 86], ROAD_R = [1114, 1174];

function skyline(night, season, R) {
  let o = '';
  let x = -10;
  const FAC = ['#5D6B8F', '#7A86A8', '#4E5A7A', '#8C7BA8', '#6B8BA4', '#A27E86', '#56708C'];
  while (x < W) {
    const bw = 70 + Math.round(R() * 80);
    const roofH = 14 + Math.round(R() * 42);
    const col = FAC[Math.floor(R() * FAC.length)];
    // çatı (üstten görünen kısım)
    o += `<rect x="${x}" y="0" width="${bw}" height="${roofH}" fill="${season === 'kis' ? '#F4F8FF' : shade(col, 46)}"/>
      <rect x="${x + 4}" y="${roofH - 3}" width="${bw - 8}" height="3" fill="${shade(col, 20)}"/>`;
    if (R() < .45) o += `<rect x="${x + 10}" y="${Math.max(2, roofH - 16)}" width="16" height="10" rx="2" fill="#A5ADBE"/>`;
    if (R() < .35 && roofH > 30) o += `<circle cx="${x + bw / 2}" cy="${roofH / 2}" r="${Math.min(13, roofH / 2 - 2)}" fill="none" stroke="#FFC94D" stroke-width="2"/><text x="${x + bw / 2}" y="${roofH / 2 + 4}" text-anchor="middle" font-size="11" font-weight="800" fill="#FFC94D">H</text>`;
    if (R() < .4) o += `<line x1="${x + bw - 14}" y1="${roofH - 2}" x2="${x + bw - 14}" y2="2" stroke="#8A93A8" stroke-width="2"/><circle class="${night ? 'ks-blink' : ''}" cx="${x + bw - 14}" cy="3" r="3" fill="${night ? '#FF5E5E' : '#C9CED9'}" style="animation-delay:-${(R() * 2).toFixed(1)}s"/>`;
    // cephe ve pencereler
    const fy = roofH, fh = ROAD_TOP[0] - 8 - fy;
    o += `<rect x="${x}" y="${fy}" width="${bw}" height="${fh}" fill="${col}"/><rect x="${x}" y="${fy}" width="5" height="${fh}" fill="#000" opacity=".12"/>`;
    const cols = Math.floor((bw - 10) / 13), rows = Math.floor((fh - 6) / 13);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const lit = night ? R() < .55 : R() < .25;
      o += `<rect x="${x + 7 + c * 13}" y="${fy + 5 + r * 13}" width="8" height="9" rx="1" fill="${night ? (lit ? '#FFD877' : '#2E3656') : (lit ? '#E4F1FF' : '#A9CBEB')}"/>`;
    }
    x += bw + 2;
  }
  return o;
}

function road(x, y, w, h, vertical, season) {
  let o = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#4A4F63"/>`;
  if (vertical) o += `<line x1="${x + w / 2}" y1="${y}" x2="${x + w / 2}" y2="${y + h}" stroke="#FFD25E" stroke-width="2.5" stroke-dasharray="16 12"/>`;
  else o += `<line x1="${x}" y1="${y + h / 2}" x2="${x + w}" y2="${y + h / 2}" stroke="#FFD25E" stroke-width="2.5" stroke-dasharray="16 12"/>`;
  if (season === 'kis') o += vertical
    ? `<rect x="${x}" y="${y}" width="5" height="${h}" fill="#fff" opacity=".85"/><rect x="${x + w - 5}" y="${y}" width="5" height="${h}" fill="#fff" opacity=".85"/>`
    : `<rect x="${x}" y="${y}" width="${w}" height="4" fill="#fff" opacity=".85"/><rect x="${x}" y="${y + h - 4}" width="${w}" height="4" fill="#fff" opacity=".85"/>`;
  return o;
}

export function cityBack(season, night) {
  const R = rng(311);
  const glows = [];
  let o = `${SVG}><defs>${GLOW_DEFS}
      <pattern id="ksTile" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="${CGROUND[season]}"/><path d="M40 0 H0 V40" fill="none" stroke="#000" stroke-opacity=".06" stroke-width="2"/></pattern>
      <radialGradient id="ksPool"><stop offset="0" stop-color="#8FD3F5"/><stop offset="1" stop-color="#4DA8DE"/></radialGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#ksTile)"/>`;
  // meydanın ortasında desenli taş halka
  o += `<rect x="360" y="340" width="480" height="236" rx="30" fill="#000" opacity=".04"/><rect x="368" y="348" width="464" height="220" rx="24" fill="none" stroke="#C9B99A" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round"/>`;
  o += groundTexture(season === 'yaz' ? 'none' : season === 'ilkbahar' ? 'none' : season, R, 100, 170, W - 100, H, season === 'kis' ? 160 : season === 'sonbahar' ? 90 : 0);
  // kaldırımlar ve caddeler
  o += `<rect x="0" y="${ROAD_TOP[0] - 8}" width="${W}" height="${ROAD_TOP[1] - ROAD_TOP[0] + 16}" fill="#CFCBC3"/>
    <rect x="${ROAD_L[0] - 8}" y="${ROAD_TOP[0]}" width="${ROAD_L[1] - ROAD_L[0] + 16}" height="${H}" fill="#CFCBC3"/>
    <rect x="${ROAD_R[0] - 8}" y="${ROAD_TOP[0]}" width="${ROAD_R[1] - ROAD_R[0] + 16}" height="${H}" fill="#CFCBC3"/>
    ${road(ROAD_L[0], ROAD_TOP[1], ROAD_L[1] - ROAD_L[0], H - ROAD_TOP[1], true, season)}
    ${road(ROAD_R[0], ROAD_TOP[1], ROAD_R[1] - ROAD_R[0], H - ROAD_TOP[1], true, season)}
    ${road(0, ROAD_TOP[0], W, ROAD_TOP[1] - ROAD_TOP[0], false, season)}`;
  // yaya geçitleri
  for (let i = 0; i < 6; i++) o += `<rect x="${566 + i * 12}" y="${ROAD_TOP[0] + 3}" width="7" height="${ROAD_TOP[1] - ROAD_TOP[0] - 6}" fill="#fff" opacity=".9"/>`;
  for (let i = 0; i < 5; i++) {
    o += `<rect x="${ROAD_L[0] + 3}" y="${640 + i * 12}" width="${ROAD_L[1] - ROAD_L[0] - 6}" height="7" fill="#fff" opacity=".9"/>`;
    o += `<rect x="${ROAD_R[0] + 3}" y="${640 + i * 12}" width="${ROAD_R[1] - ROAD_R[0] - 6}" height="7" fill="#fff" opacity=".9"/>`;
  }
  // kenarlardaki binaların çatıları
  o += `<rect x="0" y="${ROAD_TOP[1] + 8}" width="${ROAD_L[0] - 8}" height="${H}" fill="${season === 'kis' ? '#F4F8FF' : '#9C8FB5'}"/>
    <rect x="${ROAD_R[1] + 8}" y="${ROAD_TOP[1] + 8}" width="${W - ROAD_R[1] - 8}" height="${H}" fill="${season === 'kis' ? '#F4F8FF' : '#8FA9BF'}"/>`;
  o += skyline(night, season, R);
  // havuz
  const ice = season === 'kis';
  o += `<g transform="translate(600 688)"><ellipse cx="8" cy="10" rx="62" ry="58" fill="#000" opacity=".14"/>
      <circle r="60" fill="#D6CFC2"/><circle r="52" fill="${ice ? '#E4F1FB' : night ? '#24477A' : 'url(#ksPool)'}"/>
      ${ice ? '<path d="M-30 -10 l18 8 l14 -6 M10 20 l16 -8 l12 6" stroke="#fff" stroke-width="2" fill="none"/>' : '<circle class="ks-ripple" r="20" fill="none" stroke="#fff" stroke-width="2" opacity=".7"/><circle class="ks-ripple" r="20" fill="none" stroke="#fff" stroke-width="2" opacity=".7" style="animation-delay:-1.5s"/>'}
      <circle r="12" fill="#BDB3A3"/><circle r="6" fill="${ice ? '#fff' : '#9ED8F7'}"/></g>`;
  // ağaçlar (saksılarda), banklar, fenerler
  const planters = [[600, 230, 34], [150, 444, 30], [1050, 444, 30], [490, 704, 22], [710, 704, 22]];
  planters.forEach(([x, y, r]) => { o += `<circle cx="${x}" cy="${y}" r="${r + 10}" fill="#B7A68C"/><circle cx="${x}" cy="${y}" r="${r + 5}" fill="${season === 'kis' ? '#fff' : '#7E5C40'}"/>${treeTop(x, y, r, season, R)}`; });
  if (season === 'ilkbahar' || season === 'yaz') {
    for (const [x, y] of [[300, 186], [900, 186]]) {
      o += `<rect x="${x - 50}" y="${y - 12}" width="100" height="24" rx="12" fill="#B7A68C"/><rect x="${x - 45}" y="${y - 8}" width="90" height="16" rx="8" fill="#6FA94A"/>`;
      for (let i = 0; i < 9; i++) o += `<circle cx="${x - 40 + i * 10}" cy="${y + (i % 2 ? 3 : -3)}" r="3.4" fill="${['#FF7EB3', '#FFC94D', '#fff', '#B9A8FF'][i % 4]}"/>`;
    }
  }
  const lamps = [[500, 186], [700, 186], [150, 330], [1050, 330], [466, 600], [734, 600]];
  lamps.forEach(([x, y]) => { o += lamp(x, y, night); if (night) glows.push([x, y, 74]); });
  if (night) {
    o += `<rect width="${W}" height="${H}" fill="#0A1030" opacity=".52"/>`;
    o += glows.map(([x, y, r]) => glow(x, y, r)).join('');
    // gece ışıklı pencereler katmanın üstünde parlasın
    o += skyGlow(R);
  }
  o += '</svg>';
  return o;
}
function skyGlow(R) {
  let o = '';
  for (let i = 0; i < 24; i++) o += `<rect x="${f1(R() * W)}" y="${f1(10 + R() * 80)}" width="8" height="9" rx="1" fill="#FFE08A" opacity=".85"/>`;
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
  // yatay şeritler: üst şerit sağa, alt şerit sola (taşıyıcı 30 birim yüksek, araba gövdesi 28×12)
  [[ROAD_TOP[0] + 11, 1], [ROAD_TOP[1] - 11, -1]].forEach(([cy, dir]) => {
    for (let i = 0; i < 3; i++) {
      const dur = 12 + R() * 6;
      o += `<span class="ks-lane-h${dir < 0 ? ' rev' : ''}" style="top:${pct(cy - 15, H)};height:${pct(30, H)};animation-duration:${dur.toFixed(1)}s;animation-delay:-${(i * dur / 3 + R() * 2).toFixed(1)}s">
        <i style="width:${pct(62, W)}">${carSvg(COL[Math.floor(R() * COL.length)], night, false)}</i></span>`;
    }
  });
  // dikey şeritler
  [[ROAD_L[0] + 15, 1], [ROAD_L[1] - 15, -1], [ROAD_R[0] + 15, -1], [ROAD_R[1] - 15, 1]].forEach(([cx, dir]) => {
    for (let i = 0; i < 2; i++) {
      const dur = 9 + R() * 5;
      o += `<span class="ks-lane-v${dir < 0 ? ' rev' : ''}" style="left:${pct(cx - 15, W)};width:${pct(30, W)};top:${pct(ROAD_TOP[1], H)};height:${pct(H - ROAD_TOP[1], H)};animation-duration:${dur.toFixed(1)}s;animation-delay:-${(i * dur / 2 + R() * 2).toFixed(1)}s">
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
    .ks-flow, .ks-smoke circle, .ks-bob, .ks-blink, .ks-ripple, .ks-lane-h, .ks-lane-v, .ks-fx i { animation: none !important; }
    .ks-fx { display: none; }
  }
`;
