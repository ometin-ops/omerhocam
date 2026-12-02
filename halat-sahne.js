// Halat Çekme sahnesi: stadyum, çizgi film tarzı yarışmacılar (avatar yok; her oyuncunun kendine özgü
// ten, saç ve saç rengi uid'den türetilir), küçük yüz rozetleri.
// Karakterler sağa bakacak şekilde (ayaklar 0,0'da) çizilir; Turuncu takım yatay aynalanır.

export const AW = 1000, AH = 440, GROUND = 368, ZONE = 150, SC = 1.32, SP = 72;
export const ROPE_L = -64;                       // karakterin içinde halat yüksekliği
export const ROPE_Y = GROUND + ROPE_L * SC;      // sahnede halat yüksekliği
export const HEAD = [-33, -110];                 // karakterin içinde baş merkezi
export const posOf = (team, i) => AW / 2 + (team === 'A' ? -1 : 1) * (96 + i * SP);

export const TEAM = {
  A: { ad: 'Mor Takım', kisa: 'MOR', renk: '#6C5CE7', koyu: '#4433B8', acik: '#EFECFF', forma: '#7464F0', serit: '#A59BFF' },
  B: { ad: 'Turuncu Takım', kisa: 'TURUNCU', renk: '#FF8A4C', koyu: '#D9551F', acik: '#FFF0E6', forma: '#FF8F52', serit: '#FFC59E' },
};

const SKIN = [['#F8D7BD', '#E9B897'], ['#F0C29E', '#DDA47C'], ['#DDA57C', '#C68A5F'], ['#BC8059', '#A26A45'], ['#8E5B3C', '#764730']];
const HAIR = ['#2B2118', '#4A3020', '#7A4A26', '#C98B3A', '#1E1E2E', '#A2412B'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export function gorunus(id) {
  const h = hash(id);
  return { skin: SKIN[h % SKIN.length], hair: HAIR[(h >>> 4) % HAIR.length], style: (h >>> 9) % 6 };
}
function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ------------------------------------------------------------------
// BAŞ (sağa bakar). cx, cy merkez; mood: hepsi çizilir, CSS ile biri gösterilir
// ------------------------------------------------------------------
function hairBack(g, cx, cy) {
  const c = g.hair;
  if (g.style === 2) return `<path d="M${cx - 14} ${cy - 8} q-16 6 -14 26 q8 -6 10 -16 q4 -4 4 -10z" fill="${c}"/>`; // at kuyruğu
  if (g.style === 3) return `<circle cx="${cx - 12}" cy="${cy - 17}" r="8.5" fill="${c}"/>`; // topuz
  if (g.style === 5) return `<path d="M${cx - 17} ${cy - 6} q-6 18 2 30 l8 -2 q-6 -12 -2 -26z" fill="${c}"/>`; // uzun saç
  return '';
}
function hairFront(g, cx, cy, team) {
  const c = g.hair;
  const base = `<path d="M${cx + 15} ${cy - 7} Q${cx + 10} ${cy - 22} ${cx - 4} ${cy - 21} Q${cx - 20} ${cy - 19} ${cx - 19} ${cy + 1} L${cx - 13} ${cy + 4} Q${cx - 13} ${cy - 6} ${cx - 6} ${cy - 9} Q${cx + 4} ${cy - 13} ${cx + 15} ${cy - 7}Z" fill="${c}"/>`;
  if (g.style === 1) return base + `<path d="M${cx - 6} ${cy - 20} l-3 -8 l7 5 l2 -9 l5 9 l5 -7 l0 9z" fill="${c}"/>`; // diken
  if (g.style === 4) return base + [[-12, -14], [-4, -20], [5, -19], [-17, -5], [11, -14]].map(([x, y]) => `<circle cx="${cx + x}" cy="${cy + y}" r="6" fill="${c}"/>`).join(''); // kıvırcık
  if (g.style === 0) return `<path d="M${cx - 20} ${cy - 2} Q${cx - 18} ${cy - 22} ${cx + 2} ${cy - 21} Q${cx + 14} ${cy - 19} ${cx + 18} ${cy - 10} L${cx + 26} ${cy - 9} Q${cx + 26} ${cy - 5} ${cx + 16} ${cy - 5} L${cx - 14} ${cy - 2}Z" fill="${TEAM[team].koyu}"/><circle cx="${cx - 3}" cy="${cy - 21}" r="2.4" fill="${TEAM[team].serit}"/>`; // şapka
  return base;
}
export function headSvg(g, cx, cy, team, opts = {}) {
  const [skin, shade] = g.skin;
  const T = TEAM[team];
  const band = g.style === 0 ? '' : `<path d="M${cx + 16} ${cy - 9} L${cx - 18} ${cy - 3}" stroke="${T.renk}" stroke-width="5.5" stroke-linecap="round"/><path d="M${cx - 17} ${cy - 3} l-9 3 l3 4z M${cx - 17} ${cy - 3} l-8 -4 l1 5z" fill="${T.renk}"/>`;
  const ex = cx + 8, ey = cy - 2;
  const only = opts.mood ? ` style="display:inline"` : '';
  const e = (m, body) => (opts.mood && opts.mood !== m ? '' : `<g class="e e-${m}"${only}>${body}</g>`);
  return `${hairBack(g, cx, cy)}
    <rect x="${cx - 6}" y="${cy + 10}" width="11" height="12" rx="4" fill="${shade}"/>
    <circle cx="${cx}" cy="${cy}" r="18" fill="${skin}"/>
    <path d="M${cx + 3} ${cy + 16} Q${cx + 14} ${cy + 14} ${cx + 18} ${cy + 3}" stroke="${shade}" stroke-width="3" fill="none" opacity=".5"/>
    ${hairFront(g, cx, cy, team)}
    ${band}
    <circle cx="${cx - 5}" cy="${cy + 2}" r="4.6" fill="${skin}" stroke="${shade}" stroke-width="1.6"/>
    <circle cx="${cx + 18}" cy="${cy + 2}" r="3.4" fill="${shade}"/>
    <circle cx="${cx + 5}" cy="${cy + 7}" r="3.6" fill="#FF8FA3" opacity=".45"/>
    ${e('n', `<ellipse cx="${ex}" cy="${ey}" rx="2.3" ry="3.1" fill="#2D2A4A"/><path d="M${ex - 3} ${ey - 7} l6 -1" stroke="#2D2A4A" stroke-width="2" stroke-linecap="round"/><path d="M${cx + 8} ${cy + 10} q4 3 8 -1" stroke="#2D2A4A" stroke-width="2" fill="none" stroke-linecap="round"/>`)}
    ${e('s', `<path d="M${ex - 3} ${ey - 3} l5 2.5 l-5 2.5" stroke="#2D2A4A" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M${ex - 4} ${ey - 8} l8 2.5" stroke="#2D2A4A" stroke-width="2.4" stroke-linecap="round"/><rect x="${cx + 6}" y="${cy + 7}" width="11" height="6" rx="2" fill="#fff" stroke="#2D2A4A" stroke-width="1.6"/><path d="M${cx + 6.5} ${cy + 10} h10" stroke="#2D2A4A" stroke-width="1"/><circle cx="${cx + 20}" cy="${cy - 12}" r="2.2" fill="#8FD3FF"/>`)}
    ${e('h', `<path d="M${ex - 3} ${ey + 1} q3 -5 6 0" stroke="#2D2A4A" stroke-width="2.3" fill="none" stroke-linecap="round"/><path d="M${ex - 3} ${ey - 8} l6 -1.5" stroke="#2D2A4A" stroke-width="2" stroke-linecap="round"/><path d="M${cx + 5} ${cy + 7} h13 q-2 9 -8 8 q-5 -1 -5 -8z" fill="#7A2E3A"/><path d="M${cx + 8} ${cy + 12.5} q3 2 6 0" stroke="#FF7E8F" stroke-width="2.4" fill="none" stroke-linecap="round"/>`)}
    ${e('o', `<circle cx="${ex}" cy="${ey}" r="3.6" fill="#fff" stroke="#2D2A4A" stroke-width="1.6"/><circle cx="${ex + .8}" cy="${ey}" r="1.5" fill="#2D2A4A"/><path d="M${ex - 3} ${ey - 8} l6 2" stroke="#2D2A4A" stroke-width="2" stroke-linecap="round"/><ellipse cx="${cx + 12}" cy="${cy + 11}" rx="3" ry="3.8" fill="#7A2E3A"/>`)}`;
}

// Lobi / liste için yuvarlak yüz rozeti
export function faceBadge(id, team, size = 40, mood = 'h') {
  const g = gorunus(id);
  return `<svg viewBox="-24 -26 48 48" width="${size}" height="${size}" aria-hidden="true" style="display:block">${headSvg(g, -2, 2, team, { mood })}</svg>`;
}

// ------------------------------------------------------------------
// YARIŞMACI (yerel koordinat, sağa bakar)
// ------------------------------------------------------------------
function limb(d, color, w) { return `<path d="${d}" stroke="${color}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`; }
function shoe(x, y, T, rot = 0) {
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M-9 0 Q-10 -8 -2 -8 L4 -7 Q12 -5 12 0 Z" fill="#fff"/><rect x="-10" y="-1.5" width="23" height="4" rx="2" fill="${T.koyu}"/><path d="M0 -7 l3 5" stroke="${T.renk}" stroke-width="2"/></g>`;
}
function pullPose(g, team, me) {
  const T = TEAM[team];
  const [skin] = g.skin;
  const H = [-6, -46], S = [-27, -87];
  const [hx, hy] = HEAD;
  return `<g class="pose-pull">
    ${limb(`M${H[0]} ${H[1]} L-15 -24 L-11 -6`, '#33385E', 11)}
    ${shoe(-7, -2, T, -8)}
    ${limb(`M${S[0] + 2} ${S[1] + 3} Q-10 -72 4 ${ROPE_L}`, skin, 8.5)}
    ${limb(`M${S[0] + 2} ${S[1] + 3} L-17 -78`, T.koyu, 10)}
    ${limb(`M${H[0]} ${H[1]} L-25 -86`, T.forma, 29)}
    ${limb(`M${H[0] - 4} ${H[1] - 8} L-24 -80`, T.serit, 5)}
    <circle cx="${H[0]}" cy="${H[1]}" r="14" fill="#2F3456"/>
    ${limb(`M${H[0] + 2} ${H[1]} L11 -28 L19 -6`, '#3B4170', 11)}
    ${limb(`M${H[0] + 2} ${H[1]} L6 -36`, '#2F3456', 13)}
    ${shoe(23, -2, T, 4)}
    ${headSvg(g, hx, hy, team)}
    ${limb(`M${S[0] + 4} ${S[1] + 2} Q-2 -76 18 ${ROPE_L}`, skin, 9)}
    ${limb(`M${S[0] + 4} ${S[1] + 2} L-11 -80`, T.forma, 11)}
    <circle cx="4" cy="${ROPE_L}" r="5.6" fill="${skin}"/>
    <circle cx="18" cy="${ROPE_L}" r="6" fill="${skin}"/>
    ${me ? `<path d="M-8 -150 l8 10 l8 -10z" fill="#FFC94D" transform="translate(${hx + 8} 4)"/>` : ''}
  </g>`;
}
function cheerPose(g, team) {
  const T = TEAM[team];
  const [skin] = g.skin;
  return `<g class="pose-cheer">
    ${limb('M-2 -46 L-8 -24 L-9 -5', '#33385E', 11)}${shoe(-7, -2, T)}
    ${limb('M2 -46 L8 -24 L11 -5', '#3B4170', 11)}${shoe(13, -2, T)}
    ${limb('M-4 -84 Q-18 -100 -20 -124', skin, 8.5)}<circle cx="-20" cy="-126" r="5.6" fill="${skin}"/>
    ${limb('M0 -46 L-1 -86', T.forma, 29)}${limb('M-6 -56 L-6 -80', T.serit, 5)}
    <circle cx="0" cy="-46" r="14" fill="#2F3456"/>
    ${headSvg(g, 1, -108, team, { mood: 'h' })}
    ${limb('M4 -84 Q20 -98 22 -124', skin, 9)}<circle cx="22" cy="-126" r="6" fill="${skin}"/>
  </g>`;
}
export function fighter(p, team, i, meUid) {
  const g = gorunus(p.id);
  const x = posOf(team, i);
  const s = team === 'A' ? SC : -SC;
  const me = p.id === meUid;
  return `<g transform="translate(${x} ${GROUND}) scale(${s} ${SC})" data-p="${esc(p.id)}">
    <ellipse cx="6" cy="1" rx="30" ry="5.5" fill="#173512" opacity=".28"/>
    <g class="hc-heave"><g class="hc" style="--i:${i}">${pullPose(g, team, me)}${cheerPose(g, team)}</g></g>
  </g>`;
}
export function nameTag(p, team, i, meUid) {
  const me = p.id === meUid;
  const dir = team === 'A' ? 1 : -1;
  const x = posOf(team, i) + HEAD[0] * SC * dir + 4 * dir, y = GROUND - 146 * SC;
  const label = me ? 'SEN' : p.ad;
  const w = Math.max(40, label.length * 6.4 + (p.bot ? 30 : 16));
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" class="hl-tag-g">
    <rect x="${-w / 2}" y="-11" width="${w}" height="21" rx="10.5" fill="${me ? '#FFC94D' : 'rgba(30,28,56,.72)'}"/>
    <text x="${p.bot ? -9 : 0}" y="4" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif" font-weight="800" font-size="11" fill="${me ? '#2D2A4A' : '#fff'}">${esc(label)}</text>
    ${p.bot ? `<g transform="translate(${w / 2 - 14} -1)"><rect x="-8" y="-6" width="16" height="12" rx="4" fill="#fff"/><circle cx="-3" cy="0" r="1.7" fill="#2D2A4A"/><circle cx="3" cy="0" r="1.7" fill="#2D2A4A"/><path d="M0 -6 v-3" stroke="#fff" stroke-width="1.6"/></g>` : ''}
  </g>`;
}

// Halat + takımlar (rig: hepsi birlikte kayar)
export function rigSvg(teams, meUid, mood = 's') {
  const n = Math.max(teams.A.length, teams.B.length, 1);
  const L = posOf('A', n - 1) - 50, R = posOf('B', n - 1) + 50;
  let o = `<g class="hl-rope">
      <path d="M${L} ${ROPE_Y + 6} Q${AW / 2} ${ROPE_Y + 14} ${R} ${ROPE_Y + 6}" stroke="#173512" stroke-width="9" opacity=".12" fill="none"/>
      <path d="M${L} ${ROPE_Y} L${R} ${ROPE_Y}" stroke="#B9874E" stroke-width="9.5" stroke-linecap="round"/>
      <path d="M${L} ${ROPE_Y} L${R} ${ROPE_Y}" stroke="#7E5629" stroke-width="9.5" stroke-dasharray="2.5 6.5" opacity=".6"/>
      <path d="M${L} ${ROPE_Y - 2.6} L${R} ${ROPE_Y - 2.6}" stroke="#EBCB95" stroke-width="2" opacity=".8"/>
      <path d="M${L} ${ROPE_Y} q-14 2 -18 14 M${R} ${ROPE_Y} q14 2 18 14" stroke="#B9874E" stroke-width="7" fill="none" stroke-linecap="round"/>
    </g>
    <g data-ribbon transform="translate(${AW / 2} ${ROPE_Y})"><rect x="-6" y="-8" width="12" height="16" rx="3" fill="#E4573E"/><path d="M-5 6 L5 6 L11 46 L0 37 L-11 46 Z" fill="#E4573E"/><path d="M-1 8 L1 8 L2 34 L0 32 L-2 34Z" fill="#fff" opacity=".35"/></g>`;
  for (const team of ['A', 'B']) {
    // arkadakiler önce çizilsin (sonuncu en arkada)
    const list = teams[team].map((p, i) => [p, i]).reverse();
    o += `<g class="hl-team hl-team-${team} mood-${mood}" data-team="${team}">${list.map(([p, i]) => fighter(p, team, i, meUid)).join('')}${list.map(([p, i]) => nameTag(p, team, i, meUid)).join('')}<g data-fx="${team}"></g></g>`;
  }
  return o;
}

// ------------------------------------------------------------------
// STADYUM
// ------------------------------------------------------------------
export function arenaBack() {
  const R = rng(11);
  const CC = ['#6C5CE7', '#FF8A4C', '#3CC9A6', '#FFC94D', '#FF7EB3', '#4DB5F0', '#FFFFFF', '#5B5F86'];
  const SK = ['#F8D7BD', '#F0C29E', '#DDA57C', '#BC8059', '#8E5B3C'];
  const half = side => {
    let g = '';
    for (let row = 0; row < 5; row++) {
      const y = 116 + row * 21;
      for (let x = (side ? AW / 2 + 6 : 8) + (row % 2) * 9; x < (side ? AW - 4 : AW / 2 - 4); x += 18) {
        const c = R() < .45 ? (side ? '#FF8A4C' : '#6C5CE7') : CC[Math.floor(R() * CC.length)];
        const d = (R() * 1.2).toFixed(2);
        g += `<g class="fan" style="animation-delay:-${d}s"><circle cx="${x}" cy="${y - 6}" r="6" fill="${SK[Math.floor(R() * SK.length)]}"/><rect x="${x - 7}" y="${y}" width="14" height="11" rx="5" fill="${c}"/>${R() < .1 ? `<path d="M${x + 5} ${y - 2} l7 -16" stroke="${SK[0]}" stroke-width="3.4" stroke-linecap="round"/><rect x="${x + 7}" y="${y - 30}" width="15" height="10" rx="1.5" fill="${side ? '#FF8A4C' : '#6C5CE7'}" stroke="#fff" stroke-width="1.2"/>` : ''}</g>`;
      }
    }
    return `<g class="hl-crowd hl-crowd-${side ? 'B' : 'A'}">${g}</g>`;
  };
  let pennants = '';
  for (let x = 10, i = 0; x < AW; x += 36, i++) pennants += `<path class="hl-pennant" d="M${x} 86 L${x + 24} 86 L${x + 12} 106 Z" fill="${x < AW / 2 ? (i % 2 ? '#6C5CE7' : '#A59BFF') : (i % 2 ? '#FF8A4C' : '#FFC59E')}" style="animation-delay:-${(i * .17).toFixed(2)}s"/>`;
  let stripes = '';
  for (let x = -40, i = 0; x < AW + 40; x += 80, i++) stripes += `<path d="M${x} 236 L${x + 80} 236 L${x + 80 + (x + 40 - AW / 2) * .12} ${AH} L${x + (x - 40 - AW / 2) * .12} ${AH}Z" fill="${i % 2 ? '#78C567' : '#84D072'}"/>`;
  let blades = '';
  for (let i = 0; i < 140; i++) { const x = R() * AW, y = 250 + R() * (AH - 250); blades += `<path d="M${x.toFixed(0)} ${y.toFixed(0)} l2 -6 l2 6" stroke="#5FAE4F" stroke-width="1.4" fill="none" opacity=".55"/>`; }
  const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse rx="38" ry="13" fill="#fff"/><circle cx="-14" cy="-8" r="15" fill="#fff"/><circle cx="10" cy="-13" r="19" fill="#fff"/><ellipse cx="2" cy="6" rx="34" ry="6" fill="#DCEFFF"/></g>`;
  const light = x => `<g transform="translate(${x} 0)"><rect x="-2.5" y="14" width="5" height="76" fill="#8A8FB5"/><rect x="-22" y="4" width="44" height="18" rx="4" fill="#5B5F86"/>${[-15, -5, 5, 15].map(dx => `<circle cx="${dx}" cy="13" r="4" fill="#FFF6C9"/>`).join('')}</g>`;
  const boards = ['MOR TAKIM', 'ÖMER HOCA', 'HALAT ÇEKME', 'ÖMER HOCA', 'TURUNCU TAKIM'];
  const bw = AW / boards.length;
  return `
    <defs>
      <linearGradient id="hlSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7CC6FF"/><stop offset="1" stop-color="#D8F0FF"/></linearGradient>
      <radialGradient id="hlMud" cx=".5" cy=".4" r=".62"><stop offset="0" stop-color="#946243"/><stop offset=".65" stop-color="#72482F"/><stop offset="1" stop-color="#5A3826"/></radialGradient>
      <linearGradient id="hlStand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4D5180"/><stop offset="1" stop-color="#363A63"/></linearGradient>
      <linearGradient id="hlVig" x1="0" y1="0" x2="0" y2="1"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#16300F" stop-opacity=".28"/></linearGradient>
      <radialGradient id="hlSun"><stop offset=".55" stop-color="#FFE27A"/><stop offset="1" stop-color="#FFE27A" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="${AW}" height="${AH}" fill="url(#hlSky)"/>
    <circle cx="905" cy="46" r="56" fill="url(#hlSun)" opacity=".6"/><circle cx="905" cy="46" r="26" fill="#FFE27A"/>
    <g class="hl-cloud">${cloud(140, 42, 1)}${cloud(560, 30, .75)}</g>
    <g class="hl-cloud hl-cloud-2">${cloud(330, 58, .6)}${cloud(760, 50, .55)}</g>
    ${light(70)}${light(AW - 70)}
    <path d="M0 104 L${AW} 104 L${AW} 226 L0 226Z" fill="url(#hlStand)"/>
    ${[0, 1, 2, 3, 4].map(i => `<rect x="0" y="${114 + i * 21}" width="${AW}" height="2.5" fill="#262948" opacity=".5"/>`).join('')}
    ${half(0)}${half(1)}
    <path d="M0 86 L${AW} 86" stroke="#fff" stroke-width="2"/>${pennants}
    ${boards.map((t, i) => `<rect x="${i * bw + 3}" y="212" width="${bw - 6}" height="24" rx="4" fill="${i === 0 ? '#6C5CE7' : i === boards.length - 1 ? '#FF8A4C' : '#2D2A4A'}"/><text x="${i * bw + bw / 2}" y="229" text-anchor="middle" font-family="'Baloo 2', sans-serif" font-weight="800" font-size="14" letter-spacing="2" fill="#fff">${t}</text>`).join('')}
    ${stripes}${blades}
    <rect x="0" y="236" width="${AW}" height="${AH - 236}" fill="url(#hlVig)"/>
    <ellipse cx="${AW / 2}" cy="${GROUND + 10}" rx="128" ry="32" fill="#4A2D1E" opacity=".35"/>
    <ellipse cx="${AW / 2}" cy="${GROUND + 4}" rx="118" ry="27" fill="url(#hlMud)"/>
    <ellipse cx="${AW / 2 - 34}" cy="${GROUND - 4}" rx="30" ry="5" fill="#B88458" opacity=".55"/>
    <ellipse cx="${AW / 2 + 44}" cy="${GROUND + 11}" rx="18" ry="3.6" fill="#B88458" opacity=".5"/>
    <circle cx="${AW / 2 - 70}" cy="${GROUND + 2}" r="3" fill="#B88458" opacity=".6"/><circle cx="${AW / 2 + 80}" cy="${GROUND - 3}" r="2.4" fill="#B88458" opacity=".6"/>
    <line x1="${AW / 2}" y1="240" x2="${AW / 2}" y2="${AH}" stroke="#fff" stroke-width="4" stroke-dasharray="14 10" opacity=".9"/>
    ${['A', 'B'].map(t => {
      const x = AW / 2 + (t === 'A' ? -ZONE : ZONE);
      const T = TEAM[t];
      return `<line x1="${x}" y1="240" x2="${x}" y2="${AH}" stroke="${T.renk}" stroke-width="5" opacity=".9"/>
        <g transform="translate(${x} 240)"><rect x="-1.6" y="-38" width="3.2" height="40" fill="#fff"/><path class="hl-flag" d="M1.6 -38 q12 -4 24 2 q-12 4 -24 10z" fill="${T.renk}"/></g>
        <rect x="${x - 58}" y="${AH - 26}" width="116" height="22" rx="11" fill="${T.renk}"/><text x="${x}" y="${AH - 10}" text-anchor="middle" font-family="'Baloo 2', sans-serif" font-weight="800" font-size="14" fill="#fff">${T.kisa} BÖLGE</text>`;
    }).join('')}`;
}

// ------------------------------------------------------------------
// STİL
// ------------------------------------------------------------------
export const SAHNE_CSS = `
  .hl-svg { display: block; width: 100%; height: auto; }
  .hl-team .e { display: none; }
  .hl-team.mood-s .e-s, .hl-team.mood-h .e-h, .hl-team.mood-o .e-o, .hl-team.mood-n .e-n { display: inline; }
  .hl-team .pose-cheer { display: none; }
  .hl-team.cheer .pose-cheer { display: inline; }
  .hl-team.cheer .pose-pull { display: none; }
  .hc, .hc-heave { transform-box: fill-box; transform-origin: 50% 100%; }
  .hc { animation: hcStrain 1.5s ease-in-out infinite; animation-delay: calc(var(--i) * -.37s); }
  @keyframes hcStrain { 0%,100% { transform: rotate(0) translateX(0); } 50% { transform: rotate(-1.8deg) translateX(-1.5px); } }
  .heave .hc-heave { animation: hcHeave .55s cubic-bezier(.3,1.5,.5,1); }
  @keyframes hcHeave { 35% { transform: rotate(-7deg) translateX(-5px); } }
  .slip .hc-heave { animation: hcSlip .5s ease-out; }
  @keyframes hcSlip { 40% { transform: rotate(5deg) translateX(4px); } }
  .hl-team.cheer .hc { animation: hcJump .7s cubic-bezier(.3,0,.5,1) infinite alternate; animation-delay: calc(var(--i) * -.18s); }
  @keyframes hcJump { from { transform: translateY(0); } to { transform: translateY(-16px); } }
  .hl-team.fall .hc { animation: hcFall 1s cubic-bezier(.6,-.2,.7,1) forwards; animation-delay: calc(var(--i) * .08s); }
  @keyframes hcFall { 0% { transform: rotate(0); } 30% { transform: rotate(-8deg); } 100% { transform: rotate(78deg) translate(10px, 8px); } }
  .fan { animation: fanBob 1.2s ease-in-out infinite alternate; }
  @keyframes fanBob { to { transform: translateY(-2.5px); } }
  .hl-crowd.yay .fan { animation: fanYay .32s ease-in-out 2 alternate; }
  @keyframes fanYay { to { transform: translateY(-9px); } }
  .hl-pennant { transform-box: fill-box; transform-origin: 50% 0; animation: hlPennant 2.4s ease-in-out infinite; }
  @keyframes hlPennant { 50% { transform: rotate(7deg); } }
  .hl-flag { transform-box: fill-box; transform-origin: 0 50%; animation: hlFlag 1.4s ease-in-out infinite; }
  @keyframes hlFlag { 50% { transform: scaleX(.82) skewY(4deg); } }
  .hl-cloud { animation: hlCloud 80s linear infinite; }
  .hl-cloud-2 { animation-duration: 120s; animation-delay: -50s; }
  @keyframes hlCloud { from { transform: translateX(-260px); } to { transform: translateX(1100px); } }
  .hl-float { animation: hlFloat 1s ease-out forwards; }
  @keyframes hlFloat { from { opacity: 0; transform: translateY(6px) scale(.6); } 20% { opacity: 1; transform: translateY(0) scale(1.15); } to { opacity: 0; transform: translateY(-34px) scale(1); } }
  .hl-puff { transform-box: fill-box; transform-origin: center; animation: hlPuff .75s ease-out forwards; }
  @keyframes hlPuff { from { opacity: .85; transform: scale(.4); } to { opacity: 0; transform: translate(var(--dx), -12px) scale(1.7); } }
  .hl-splash { transform-box: fill-box; transform-origin: center; animation: hlSplash .9s cubic-bezier(.2,.7,.4,1) forwards; }
  @keyframes hlSplash { 0% { transform: translate(0,0) scale(.4); opacity: 1; } 60% { opacity: 1; } 100% { transform: translate(var(--dx), var(--dy)) scale(1); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) {
    .hc, .fan, .hl-pennant, .hl-flag, .hl-cloud, .hl-team.cheer .hc { animation: none !important; }
  }`;
