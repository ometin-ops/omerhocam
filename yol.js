// Ders planının "Yol" görünümü: ayın dersleri kıvrılan bir yolun üstünde durak durak dizilir.
// Mevsime göre (ilkbahar · yaz · sonbahar · kış) gökyüzü, zemin, ağaçlar ve süsler değişir.
// roadHtml({ days, width, season, today, stepsOf, colorFor, me }) -> <svg> metni
// days: ayın her günü için { d: Date, lessons: [video] } (dersi olmayan günler de yolda durak olarak görünür)
import { THEMES } from './tema.js';
import { ozelGun, ozelSvg, noelSapkasi, OZ_DEFS } from './ozelgun.js';

export const ROAD_SEASONS = THEMES;

const MON3 = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const DAY3 = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

const PAL = {
  ilkbahar: {
    sky: ['#D7F0FF', '#F4FBFF'], ground: '#D3F0C4', dots: '#BFE6AC', road: '#6C6F8E', edge: '#FFFFFF',
    hills: ['#B5E3A2', '#9AD68C'], mount: '#BFCBEA', cap: '#FFFFFF', leaves: ['#FFB4D0', '#FF95BF', '#FFD0E2'], trunk: '#9C6B4E',
    fall: ['#FFC2D8', '#FFFFFF', '#FFD6E6'], sun: '#FFD45C',
  },
  yaz: {
    sky: ['#A9E1FF', '#EAF8FF'], ground: '#E1F2A9', dots: '#CBE58A', road: '#5E6283', edge: '#FFF7DA',
    hills: ['#BFE38A', '#A6D873'], mount: '#A9C3E6', cap: '#E9F2FF', leaves: ['#4FBF6C', '#3DAE5C', '#72D186'], trunk: '#94613F',
    fall: null, sun: '#FFC23D',
  },
  sonbahar: {
    sky: ['#FFDDBF', '#FFF4E8'], ground: '#F3DCB0', dots: '#E8C78F', road: '#69647E', edge: '#FFF3E0',
    hills: ['#EBC07F', '#DFA866'], mount: '#C7B5D6', cap: '#FFF1E6', leaves: ['#FF8A4C', '#F5B63F', '#E4573E'], trunk: '#8A5A3C',
    fall: ['#FF8A4C', '#F5B63F', '#E4573E'], sun: '#FFB14D',
  },
  kis: {
    sky: ['#D6E4F8', '#F3F7FD'], ground: '#F6F9FF', dots: '#E1EAF7', road: '#666C8C', edge: '#FFFFFF',
    hills: ['#E9F0FB', '#DCE6F6'], mount: '#A9B9DC', cap: '#FFFFFF', leaves: ['#4F9C88', '#3F8A77', '#5FAE97'], trunk: '#7E5A45',
    fall: ['#FFFFFF', '#FFFFFF', '#EAF2FF'], sun: '#FFE08A',
  },
};

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
function wrap(text, max) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [''];
  for (const w of words) {
    const cur = lines[lines.length - 1];
    if (!cur) lines[lines.length - 1] = w;
    else if ((cur + ' ' + w).length <= max) lines[lines.length - 1] = cur + ' ' + w;
    else if (lines.length < 2) lines.push(w);
    else { lines[1] = lines[1] + ' ' + w; break; }
  }
  return lines.map(l => (l.length > max ? l.slice(0, max - 1).trimEnd() + '…' : l));
}

// ---------- Süsler ----------
function tree(x, y, P, season, s = 1) {
  if (season === 'kis') {
    const g = P.leaves;
    return `<g transform="translate(${x} ${y}) scale(${s})">
      <ellipse cx="0" cy="2" rx="17" ry="5" fill="#000" opacity=".07"/>
      <rect x="-3" y="-8" width="6" height="10" rx="2" fill="${P.trunk}"/>
      <path d="M0 -50 L16 -22 L-16 -22 Z" fill="${g[0]}"/><path d="M0 -38 L19 -6 L-19 -6 Z" fill="${g[1]}"/>
      <path d="M0 -50 L7 -38 Q0 -34 -7 -38 Z" fill="#fff"/><path d="M-19 -6 L-12 -15 Q-6 -11 0 -14 Q6 -11 12 -15 L19 -6 Z" fill="#fff" opacity=".95"/>
      <path d="M-16 -22 L-10 -30 Q-4 -26 0 -29 Q4 -26 10 -30 L16 -22 Z" fill="#fff" opacity=".9"/>
    </g>`;
  }
  const [a, b, c] = P.leaves;
  const blossom = season === 'ilkbahar'
    ? `<circle cx="-7" cy="-34" r="2.2" fill="#fff"/><circle cx="6" cy="-28" r="2" fill="#fff"/><circle cx="-1" cy="-42" r="1.8" fill="#fff"/><circle cx="9" cy="-38" r="1.6" fill="#FFF3A6"/>`
    : season === 'yaz' ? `<circle cx="6" cy="-30" r="2.6" fill="#FF6B6B"/><circle cx="-6" cy="-24" r="2.4" fill="#FF6B6B"/>` : '';
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <ellipse cx="0" cy="2" rx="18" ry="5" fill="#000" opacity=".07"/>
    <path d="M-3 0 L-2 -20 L2 -20 L3 0 Z" fill="${P.trunk}"/>
    <circle cx="-9" cy="-24" r="11" fill="${b}"/><circle cx="9" cy="-26" r="11" fill="${b}"/>
    <circle cx="0" cy="-35" r="13" fill="${a}"/><circle cx="-5" cy="-39" r="6" fill="${c}" opacity=".9"/>
    ${blossom}
  </g>`;
}

function trinket(x, y, season, k) {
  if (season === 'ilkbahar') {
    const cols = ['#FF7EB3', '#FFC94D', '#8E7CFF'];
    return `<g transform="translate(${x} ${y})">${[-8, 0, 8].map((dx, i) => `
      <path d="M${dx} 0 L${dx} -${10 + i * 3}" stroke="#58B368" stroke-width="2"/>
      <g transform="translate(${dx} -${10 + i * 3})" fill="${cols[(i + k) % 3]}">
        <circle cx="0" cy="-3.2" r="2.8"/><circle cx="3.2" cy="0" r="2.8"/><circle cx="0" cy="3.2" r="2.8"/><circle cx="-3.2" cy="0" r="2.8"/>
        <circle r="2" fill="#FFF3A6"/></g>`).join('')}</g>`;
  }
  if (season === 'yaz') {
    if (k % 2) {
      return `<g transform="translate(${x} ${y})"><ellipse cy="1" rx="10" ry="3" fill="#000" opacity=".07"/>
        <circle cy="-8" r="8" fill="#FF6B6B"/><path d="M-8 -8 A8 8 0 0 1 8 -8 Z" fill="#fff"/><path d="M-2 -16 Q4 -8 -2 0" stroke="#4DB5F0" stroke-width="3" fill="none"/></g>`;
    }
    return `<g transform="translate(${x} ${y})"><path d="M0 0 L0 -20" stroke="#4FA85A" stroke-width="2.4"/><path d="M0 -8 Q7 -12 9 -6 Q4 -5 0 -8" fill="#59B85C"/>
      <g transform="translate(0 -24)">${Array.from({ length: 10 }, (_, i) => `<ellipse rx="2.6" ry="6" transform="rotate(${i * 36}) translate(0 -6)" fill="#FFC23D"/>`).join('')}<circle r="4.6" fill="#8A5A3C"/></g></g>`;
  }
  if (season === 'sonbahar') {
    if (k % 2) {
      return `<g transform="translate(${x} ${y})"><ellipse cy="1" rx="12" ry="3" fill="#000" opacity=".08"/>
        <ellipse cx="-5" cy="-7" rx="6" ry="7" fill="#F07A2F"/><ellipse cx="5" cy="-7" rx="6" ry="7" fill="#F07A2F"/><ellipse cy="-7" rx="6" ry="8" fill="#FF9443"/>
        <path d="M0 -14 Q1 -19 4 -20" stroke="#6B8E3A" stroke-width="2.4" fill="none"/></g>`;
    }
    return `<g transform="translate(${x} ${y})"><rect x="-2" y="-9" width="4" height="9" rx="2" fill="#F5E6D3"/>
      <path d="M-9 -8 Q0 -20 9 -8 Z" fill="#E4573E"/><circle cx="-3" cy="-12" r="1.6" fill="#fff"/><circle cx="3" cy="-10" r="1.3" fill="#fff"/></g>`;
  }
  // kış: kardan adam ya da kar yığını
  if (k % 2) {
    return `<g transform="translate(${x} ${y})"><ellipse cy="1" rx="11" ry="3" fill="#8FA4C8" opacity=".25"/>
      <circle cy="-8" r="8.5" fill="#fff" stroke="#D3DDF0" stroke-width="1.5"/><circle cy="-21" r="6" fill="#fff" stroke="#D3DDF0" stroke-width="1.5"/>
      <path d="M0 -21 L6 -20 L0 -19 Z" fill="#FF8A4C"/><circle cx="-2" cy="-23" r="1" fill="#2D2A4A"/><circle cx="2" cy="-23" r="1" fill="#2D2A4A"/>
      <path d="M-6 -16 Q0 -13 6 -16" stroke="#E4573E" stroke-width="2.6" fill="none"/><rect x="-5" y="-31" width="10" height="5" rx="1.5" fill="#4C5578"/></g>`;
  }
  return `<g transform="translate(${x} ${y})"><path d="M-16 0 Q-12 -10 -4 -8 Q0 -14 7 -9 Q14 -9 16 0 Z" fill="#fff" stroke="#D3DDF0" stroke-width="1.5"/></g>`;
}

function flag(x, y) {
  return `<g transform="translate(${x} ${y})"><ellipse cy="1" rx="5" ry="2" fill="#000" opacity=".1"/>
    <path d="M0 0 L0 -30" stroke="#8B6A55" stroke-width="2.4" stroke-linecap="round"/>
    <path class="yl-flag" d="M1 -30 L19 -25 L1 -19 Z" fill="#FF8A4C"/></g>`;
}

function finish(x, y) {
  const sq = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) if ((r + c) % 2 === 0) sq.push(`<rect x="${1 + c * 5}" y="${-40 + r * 5}" width="5" height="5" fill="#2D2A4A"/>`);
  return `<g transform="translate(${x} ${y})"><ellipse cy="1" rx="6" ry="2" fill="#000" opacity=".12"/>
    <path d="M0 0 L0 -42" stroke="#2D2A4A" stroke-width="2.6" stroke-linecap="round"/>
    <rect class="yl-flag" x="1" y="-40" width="20" height="15" fill="#fff" stroke="#2D2A4A" stroke-width="1"/>${sq.join('')}</g>`;
}

function sky(W, TOP, P, season, R) {
  const sunX = W - 70;
  const sun = season === 'yaz'
    ? `<g transform="translate(${sunX} 46)"><g class="yl-spin">${Array.from({ length: 12 }, (_, i) => `<rect x="-2" y="-40" width="4" height="10" rx="2" fill="${P.sun}" transform="rotate(${i * 30})"/>`).join('')}</g><circle r="24" fill="${P.sun}"/><circle r="17" fill="#FFE07A"/></g>`
    : `<circle cx="${sunX}" cy="44" r="${season === 'kis' ? 18 : 20}" fill="${P.sun}" opacity="${season === 'kis' ? .8 : .95}"/>`;
  const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff" opacity=".95"><ellipse cx="0" cy="0" rx="26" ry="11"/><circle cx="-10" cy="-6" r="11"/><circle cx="8" cy="-9" r="14"/></g>`;
  const clouds = [cloud(W * 0.18, 34, 1), cloud(W * 0.52, 22, 0.8), W > 600 ? cloud(W * 0.74, 48, 0.7) : ''].join('');
  const mounts = [];
  const n = Math.max(3, Math.round(W / 220));
  for (let i = 0; i < n; i++) {
    const cx = (i + 0.3 + R() * 0.4) * (W / n);
    const h = 52 + R() * 34;
    const w = 90 + R() * 60;
    const base = TOP - 22;
    mounts.push(`<path d="M${cx - w} ${base} L${cx - 8} ${base - h + 4} Q${cx} ${base - h - 4} ${cx + 8} ${base - h + 4} L${cx + w} ${base} Z" fill="${P.mount}" opacity="${0.55 + (i % 2) * 0.2}"/>
      <path d="M${cx - 21} ${base - h + 22} L${cx - 8} ${base - h + 4} Q${cx} ${base - h - 4} ${cx + 8} ${base - h + 4} L${cx + 21} ${base - h + 22} L${cx + 10} ${base - h + 16} L${cx} ${base - h + 24} L${cx - 10} ${base - h + 16} Z" fill="${P.cap}" opacity=".95"/>`);
  }
  const hill = (y, amp, col, ph) => {
    let d = `M0 ${y}`;
    const step = 140;
    for (let x = 0; x <= W + step; x += step) d += ` Q${x + step / 2} ${y - amp * (((x / step + ph) % 2) ? 1 : 0.4)} ${x + step} ${y}`;
    return `<path d="${d} L${W} ${TOP + 30} L0 ${TOP + 30} Z" fill="${col}"/>`;
  };
  return `
    <rect width="${W}" height="${TOP + 30}" fill="url(#ylSky)"/>
    ${sun}${clouds}${mounts.join('')}
    ${hill(TOP - 12, 26, P.hills[0], 0)}${hill(TOP + 4, 18, P.hills[1], 1)}`;
}

function particles(W, H, P) {
  if (!P.fall) return '';
  const R = rng(W * 7 + H);
  return Array.from({ length: Math.min(26, Math.round(W / 34)) }, (_, i) => {
    const x = R() * W;
    const dur = 9 + R() * 9;
    const del = -R() * dur;
    const col = P.fall[i % P.fall.length];
    const shape = P.fall[0] === '#FFFFFF'
      ? `<circle r="${1.6 + R() * 2.2}" fill="${col}" stroke="#C9D6EE" stroke-width=".6"/>`
      : P.fall[0] === '#FFC2D8'
        ? `<ellipse rx="3.4" ry="2.2" fill="${col}"/>`
        : `<path d="M0 -5 Q4 -2 0 5 Q-4 -2 0 -5 Z" fill="${col}"/>`;
    return `<g class="yl-fall" style="--x:${x.toFixed(0)}px;--h:${H}px;animation-duration:${dur.toFixed(1)}s;animation-delay:${del.toFixed(1)}s"><g class="yl-sway" style="animation-delay:${(-R() * 3).toFixed(1)}s">${shape}</g></g>`;
  }).join('');
}

// ---------- Yol ----------
const PLAN_RENK = { violet: '#FFC629', mint: '#3CC9A6', sky: '#4DB5F0', coral: '#FF8A6B', pink: '#FF7EB3', sun: '#FFC94D' };

export function roadHtml({ days: items, width, season, today, stepsOf, colorFor, me }) {
  const P = PAL[season] || PAL.ilkbahar;
  const W = Math.max(300, Math.round(width));
  const cols = W < 560 ? 3 : W < 820 ? 5 : 7;
  const RH = 170;
  const rt = 56;
  const xa = rt + 34;
  const xb = W - xa;
  const sp = (xb - xa) / (cols - 1);
  const TOP = 130;
  const y0 = TOP + 70;
  const n = items.length;
  const rows = Math.max(1, Math.ceil(n / cols));
  const H = y0 + (rows - 1) * RH + 130;
  const LEAD = 44;
  const R = rng(W * 13 + n * 101 + season.length);

  const pos = items.map((_, k) => {
    const i = Math.floor(k / cols), j = k % cols;
    const ltr = i % 2 === 0;
    return { x: ltr ? xa + j * sp : xb - j * sp, y: y0 + i * RH, i, j, ltr };
  });

  // yol çizgisi
  let d = '';
  const segLen = xb - xa;
  const turnLen = Math.PI * rt + (RH - 2 * rt);
  for (let i = 0; i < rows; i++) {
    const y = y0 + i * RH;
    const ltr = i % 2 === 0;
    const sx = ltr ? xa : xb, ex = ltr ? xb : xa;
    if (i === 0) d += `M${sx - LEAD} ${y} L${sx} ${y}`;
    if (i === rows - 1) {
      const last = pos[n - 1];
      d += ` L${last ? last.x + (ltr ? LEAD : -LEAD) : xb + LEAD} ${y}`;
    } else {
      const s = ltr ? 1 : 0, o = ltr ? rt : -rt;
      d += ` L${ex} ${y} A${rt} ${rt} 0 0 ${s} ${ex + o} ${y + rt} L${ex + o} ${y + RH - rt} A${rt} ${rt} 0 0 ${s} ${ex} ${y + RH}`;
    }
  }
  const lenAt = k => {
    const p = pos[k];
    return LEAD + p.i * (segLen + turnLen) + p.j * sp;
  };
  const total = n ? lenAt(n - 1) + LEAD : 0;

  // durum
  const state = items.map(({ lessons, isler = [], d: date }) => {
    const ss = lessons.map(stepsOf);
    const s = { done: ss.reduce((a, x) => a + x.done, 0), total: ss.reduce((a, x) => a + x.total, 0) };
    const has = lessons.length > 0;
    if (!has) { s.done = isler.filter(x => x.bitti).length; s.total = isler.length; }   // dersi olmayan günde yüzde, öğrencinin kendi işlerinden
    const main = lessons.find((v, i) => ss[i].done < ss[i].total) || lessons[0];
    return { s, has, main, complete: has && s.total > 0 && s.done === s.total, past: date < today, isToday: date.getTime() === today.getTime() };
  });
  let cur = state.findIndex((st, k) => st.has && !st.complete && items[k].d <= today);
  if (cur < 0) cur = state.findIndex((st, k) => st.has && !st.complete && items[k].d >= today);
  const todayIdx = state.findIndex(st => st.isToday);
  const hereIdx = cur >= 0 ? cur : todayIdx;
  const anyLesson = state.some(st => st.has);
  const allDone = anyLesson && state.filter(st => st.has).every(st => st.complete);
  const lastLesson = state.map(st => st.has).lastIndexOf(true);
  const traveled = allDone ? lenAt(lastLesson) : hereIdx > 0 ? lenAt(hereIdx) : hereIdx === 0 ? LEAD : 0;

  // zemin dokusu
  const tufts = [];
  for (let k = 0; k < Math.round((W * H) / 9000); k++) {
    const x = R() * W, y = TOP + 20 + R() * (H - TOP - 20);
    tufts.push(season === 'kis'
      ? `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(1 + R() * 1.6).toFixed(1)}" fill="${P.dots}"/>`
      : `<path d="M${(x - 4).toFixed(0)} ${y.toFixed(0)} q2 -6 4 0 q2 -7 4 0" stroke="${P.dots}" stroke-width="2" fill="none" stroke-linecap="round"/>`);
  }

  // süsler: düğüm aralarında (yolun üstünde) bayrak ve mevsim süsü, dönüşlerin içinde ağaç
  const decor = [];
  let dk = 0;
  for (let k = 0; k < n - 1; k++) {
    if (pos[k].i !== pos[k + 1].i) continue;
    const mx = (pos[k].x + pos[k + 1].x) / 2, y = pos[k].y;
    if (dk % 3 === 1) decor.push(flag(mx, y - 30));
    else decor.push(trinket(mx + (R() - 0.5) * 24, y - 30, season, dk));
    dk++;
  }
  for (let i = 0; i < rows - 1; i++) {
    const ltr = i % 2 === 0;
    const ex = ltr ? xb : xa;
    decor.push(tree(ex + (ltr ? 14 : -14), y0 + i * RH + RH / 2 + 16, P, season, 0.62));
    decor.push(flag(ex + (ltr ? rt + 26 : -rt - 26), y0 + i * RH + RH / 2 + 12));
  }
  // kenar ağaçları: yolun boş kalan uçlarında
  const firstRowY = y0;
  decor.push(tree(xa - LEAD - 22, firstRowY - 26, P, season, 0.85));
  decor.push(tree(W - 26, TOP + 40, P, season, 0.75));
  if (rows > 1) decor.push(tree(rows % 2 ? W - 30 : 30, H - 34, P, season, 0.8));
  for (let i = 0; i < rows; i++) {
    const y = y0 + i * RH + 112;
    if (y > H - 20) break;
    const side = i % 2 === 0 ? 0 : 1;
    decor.push(tree(side ? W - 28 : 28, y, P, season, 0.7));
  }

  // başlangıç tabelası ve bitiş bayrağı
  const startX = (pos[0]?.x ?? xa) - LEAD;
  const last = pos[n - 1];
  const endX = last ? last.x + (last.ltr ? LEAD : -LEAD) : 0;
  const sign = `<g transform="translate(${startX + 14} ${y0 - 19})">${Array.from({ length: 12 }, (_, q) => `<rect x="${(q % 2) * 6}" y="${Math.floor(q / 2) * 6.33}" width="6" height="6.33" fill="${(q + Math.floor(q / 2)) % 2 ? '#2D2A4A' : '#fff'}"/>`).join('')}</g>`;

  // düğümler ve etiketler
  const maxChars = Math.max(10, Math.floor(Math.min(sp - 14, 190) / (sp < 130 ? 6.6 : 7)));
  const nodes = items.map(({ lessons, isler = [], iso, d: date }, k) => {
    const gunAttr = iso ? `data-yl-gun="${iso}"` : '', kalan = isler.filter(x => !x.bitti).length;
    // Öğrencinin kendi planı: kalan iş sayısı (hepsi bittiyse tik) ve sığarsa ilk işlerin adı
    const rozet = r => !isler.length ? '' : `<g transform="translate(${r} ${r - 1})"><circle r="9.5" fill="${kalan ? '#2D2A4A' : '#1E9C79'}" stroke="#fff" stroke-width="2.5"/>${kalan ? `<text y="3.8" text-anchor="middle" font-size="10.5" font-weight="800" fill="#FFC629">${kalan > 9 ? '9+' : kalan}</text>` : '<path d="M-3.6 .2 l2.6 2.7 l4.8 -5.4" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'}</g>`;
    const etiketler = () => {
      if (sp < 108 || !isler.length) return '';
      const w = Math.min(sp - 8, 158), hf = Math.floor((w - 25) / 5.6), g = isler.length > 2 ? 1 : isler.length;
      const satir = isler.slice(0, g).map(x => ({ ad: x.baslik.length > hf ? x.baslik.slice(0, hf - 1).trimEnd() + '…' : x.baslik, bitti: x.bitti, renk: PLAN_RENK[x.renk] || '#FFC629' }));
      if (isler.length > g) satir.push({ ad: `+${isler.length - g} iş daha`, renk: '' });
      return satir.map((x, i) => `<g transform="translate(${-w / 2} ${44 + i * 22})"><rect width="${w}" height="19" rx="9.5" fill="#fff" opacity="${x.bitti ? .75 : .96}"/>${x.renk ? `<circle cx="11" cy="9.5" r="3.5" fill="${x.bitti ? '#1E9C79' : x.renk}"/>` : ''}<text x="${x.renk ? 19 : w / 2}" y="13.3" ${x.renk ? '' : 'text-anchor="middle"'} font-size="10.5" font-weight="700" fill="${x.renk ? x.bitti ? '#5f7a71' : '#2D2A4A' : '#B5500B'}" ${x.bitti ? 'text-decoration="line-through"' : ''}>${esc(x.ad)}</text></g>`).join('');
    };
    const { x, y } = pos[k];
    const st = state[k];
    const weekend = date.getDay() === 0 || date.getDay() === 6;
    const oz = ozelGun(date);
    // özel gün: düğümün üstünde hareketli çizim (yılbaşında daireye Noel şapkası)
    const ozArt = r => !oz ? '' : oz.key === 'yilbasi'
      ? `<g class="yl-oz">${noelSapkasi(r)}</g>`
      : `<g class="yl-oz" transform="translate(${r > 15 ? 40 : 0} ${r > 15 ? -44 : -56})"><title>${esc(oz.ad)}</title><circle r="37" fill="#fff" opacity=".92"/><circle r="37" fill="none" stroke="#FFC2C6" stroke-width="2.5"/>${ozelSvg(oz.key, 1.05)}</g>`;
    if (!st.has) {
      const ring = st.isToday ? `<circle r="19" fill="none" stroke="#FF8A6B" stroke-width="2.5" stroke-dasharray="5 4"/>` : '';
      return `<g transform="translate(${x.toFixed(1)} ${y})" ${iso ? `class="yl-node" role="button" tabindex="0" ${gunAttr}` : ''} aria-label="${date.getDate()} ${MON3[date.getMonth()]}, ${oz ? esc(oz.ad) + ', ' : ''}${isler.length ? `${isler.length} iş, ${kalan} kaldı` : 'plan yok'}">
        <rect x="-24" y="-24" width="48" height="64" rx="20" fill="transparent"/>${ring}<g class="yl-dot"><circle r="13" fill="${oz ? '#FFF4F4' : st.past && !st.isToday ? '#F1EFF7' : '#fff'}" stroke="${oz ? '#E30A17' : weekend ? '#FFB3C9' : '#CFCBE0'}" stroke-width="3"/>
        <text y="4" text-anchor="middle" font-size="11" font-weight="800" fill="${oz ? '#C00812' : st.past && !st.isToday ? '#ADA9C2' : '#6E6A8A'}">${date.getDate()}</text></g>
        ${oz && !st.isToday ? `<g transform="translate(0 34)"><rect x="${-(oz.kisa.length * 3.2) - 7}" y="-11" width="${oz.kisa.length * 6.4 + 14}" height="16" rx="8" fill="#fff" opacity=".92"/><text y="1" text-anchor="middle" font-size="10" font-weight="900" fill="#C00812">${esc(oz.kisa)}</text></g>`
          : `<text y="34" text-anchor="middle" font-size="10.5" font-weight="800" fill="${st.isToday ? '#E4573E' : '#8B88A6'}" opacity=".9">${st.isToday ? 'BUGÜN' : DAY3[date.getDay()]}</text>`}
        ${ozArt(13)}${rozet(12)}${etiketler()}
      </g>`;
    }
    const v = st.main;
    const color = colorFor(v.konu || v.title);
    const isCur = k === cur;
    const href = `/ders?v=${encodeURIComponent(v.id)}`;
    let lines = wrap(v.title, maxChars);
    if (lessons.length > 1) lines = [lines[0], `+${lessons.length - 1} ders daha`];
    const meta = `${date.getDate()} ${MON3[date.getMonth()]} · ${DAY3[date.getDay()]}`;
    let dot;
    if (isCur) {
      dot = `<circle class="yl-pulse" r="27" fill="#FFC629" opacity=".25"/>
        <circle r="23" fill="#FFC629" stroke="#fff" stroke-width="4"/>
        <path d="M-5 -8 L9 0 L-5 8 Z" fill="#2D2A4A" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>`;
    } else if (st.complete) {
      dot = `<circle r="18" fill="#3CC9A6" stroke="#fff" stroke-width="4"/>
        <path d="M-7 0 L-2 5 L7 -5" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else {
      const missed = st.past && !st.complete;
      dot = `<circle r="18" fill="#fff" stroke="${missed ? '#FF8A6B' : color}" stroke-width="4"/>
        <text y="5" text-anchor="middle" font-size="14" font-weight="800" fill="${missed ? '#E4573E' : '#2D2A4A'}">${date.getDate()}</text>`;
    }
    const todayRing = st.isToday && !isCur ? `<circle r="26" fill="none" stroke="#FF8A6B" stroke-width="2.5" stroke-dasharray="5 4"/>` : '';
    const ly = 44;
    const lw = Math.min(sp, 196) - 8;
    return `<a href="${href}" class="yl-node" ${gunAttr} aria-label="${esc(v.title)}, ${esc(meta)}${st.complete ? ', tamamlandı' : ''}">
      <g transform="translate(${x.toFixed(1)} ${y})">
        <circle r="30" fill="transparent"/>
        ${todayRing}<g class="yl-dot">${dot}</g>${ozArt(oz && oz.key === 'yilbasi' ? 20 : 23)}${rozet(17)}
        <g class="yl-label">
          <rect x="${-lw / 2}" y="${ly - 14}" width="${lw}" height="${lines.length > 1 ? 54 : 38}" rx="12" fill="#fff" opacity=".88"/>
          <circle cx="${-((oz ? meta.length + oz.kisa.length - 3 : st.isToday ? 14 : meta.length) * 3.1) - 6}" cy="${ly - 3.5}" r="3.6" fill="${color}"/>
          <text y="${ly}" text-anchor="middle" font-size="11" font-weight="800" fill="${oz ? '#C00812' : '#8B88A6'}">${esc(oz ? `${date.getDate()} ${MON3[date.getMonth()]} · ${oz.kisa}` : st.isToday ? `${date.getDate()} ${MON3[date.getMonth()]} · BUGÜN` : meta)}</text>
          ${lines.map((l, li) => `<text y="${ly + 16 + li * 16}" text-anchor="middle" font-size="${sp < 130 ? 12 : 13}" font-weight="800" fill="${li && lessons.length > 1 ? '#B5500B' : '#2D2A4A'}">${esc(l)}</text>`).join('')}
        </g>
      </g></a>`;
  }).join('');

  // "Buradasın" balonu
  let here = '';
  if (hereIdx >= 0) {
    const { x, y } = pos[hereIdx];
    const st = state[hereIdx].s;
    const pct = st.total ? Math.round((st.done / st.total) * 100) : 0;
    const bw = 150, bh = 40;
    const bx = Math.min(Math.max(x - bw / 2, 6), W - bw - 6);
    const by = y - (hereIdx === cur ? 34 : 24) - bh - 12;
    const av = me?.avatarUrl
      ? `<clipPath id="ylAv"><circle cx="${bx + 21}" cy="${by + 20}" r="15"/></clipPath>
         <circle cx="${bx + 21}" cy="${by + 20}" r="16" fill="#EFE9FF"/>
         <image href="${esc(me.avatarUrl)}" x="${bx + 6}" y="${by + 5}" width="30" height="30" clip-path="url(#ylAv)" preserveAspectRatio="xMidYMid meet"/>`
      : `<circle cx="${bx + 21}" cy="${by + 20}" r="15" fill="#FFC629"/><text x="${bx + 21}" y="${by + 25}" text-anchor="middle" font-size="14" font-weight="800" fill="#2D2A4A">${esc((me?.name || '?').charAt(0).toLocaleUpperCase('tr-TR'))}</text>`;
    here = `<g class="yl-here">
      <rect x="${bx}" y="${by + 3}" width="${bw}" height="${bh}" rx="20" fill="#2D2A4A" opacity=".12"/>
      <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="20" fill="#fff"/>
      <path d="M${x - 8} ${by + bh - 1} L${x} ${by + bh + 9} L${x + 8} ${by + bh - 1} Z" fill="#fff"/>
      ${av}
      <text x="${bx + 44}" y="${by + 25}" font-size="13" font-weight="800" fill="#2D2A4A">Buradasın <tspan fill="#B5500B">· %${pct}</tspan></text>
    </g>`;
  }

  const roadD = esc(d);
  return `<svg class="yl-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="group" aria-label="Aylık yol" style="display:block;width:100%;height:auto">${OZ_DEFS}
    <defs>
      <linearGradient id="ylSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.sky[0]}"/><stop offset="1" stop-color="${P.sky[1]}"/></linearGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="${P.ground}"/>
    ${sky(W, TOP, P, season, R)}
    ${tufts.join('')}
    ${`
    <path d="${roadD}" fill="none" stroke="#2D2A4A" stroke-opacity=".08" stroke-width="50" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 5)"/>
    <path d="${roadD}" fill="none" stroke="${P.edge}" stroke-width="48" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${roadD}" fill="none" stroke="${P.road}" stroke-width="38" stroke-linecap="round" stroke-linejoin="round"/>
    ${season === 'kis' ? `<path d="${roadD}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="38" stroke-dasharray="3 26" stroke-linecap="round"/>` : ''}
    <path d="${roadD}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="3" stroke-dasharray="14 12"/>
    ${traveled > 0 ? `<path d="${roadD}" fill="none" stroke="#FFB400" stroke-width="6" stroke-linecap="round" stroke-dasharray="${traveled.toFixed(1)} ${(total + 999).toFixed(0)}"/>` : ''}
    ${sign}${endX ? finish(endX + (last.ltr ? 10 : -10), last.y - 24) : ''}`}
    ${decor.join('')}
    ${anyLesson || items.some(x => x.isler?.length) ? '' : `<g transform="translate(${W / 2} ${TOP - 52})">
      <rect x="-150" y="-26" width="300" height="52" rx="18" fill="#fff" opacity=".92"/>
      <text y="-4" text-anchor="middle" font-size="14" font-weight="800" fill="#2D2A4A">Bir güne dokun</text>
      <text y="15" text-anchor="middle" font-size="11.5" font-weight="700" fill="#8B88A6">O gün yapacaklarını gör, yenilerini ekle</text></g>`}
    ${nodes}
    ${here}
    ${particles(W, H, P)}
  </svg>`;
}

export const ROAD_CSS = `
  .yl-wrap { position: relative; border-radius: 2rem; overflow: hidden; box-shadow: 0 14px 34px rgba(45,42,74,.10); background: #fff; }
  .yl-node { cursor: pointer; }
  .yl-node .yl-dot { transition: transform .18s; transform-box: fill-box; transform-origin: center; }
  .yl-node:hover .yl-dot, .yl-node:focus-visible .yl-dot { transform: scale(1.12); }
  .yl-node:focus { outline: none; } .yl-node:focus-visible .yl-dot { filter: drop-shadow(0 0 0 #2D2A4A) drop-shadow(0 0 5px #2D2A4A); }
  .yl-node:focus-visible .yl-label rect { stroke: #FFC629; stroke-width: 2; }
  .yl-pulse { transform-box: fill-box; transform-origin: center; animation: ylPulse 1.8s ease-out infinite; }
  @keyframes ylPulse { from { transform: scale(.8); opacity: .45; } to { transform: scale(1.6); opacity: 0; } }
  .yl-here { animation: ylBob 2.4s ease-in-out infinite; }
  @keyframes ylBob { 50% { transform: translateY(-4px); } }
  .yl-flag { transform-box: fill-box; transform-origin: left center; animation: ylWave 1.6s ease-in-out infinite; }
  @keyframes ylWave { 50% { transform: scaleX(.82) skewY(4deg); } }
  .yl-spin { animation: ylSpin 30s linear infinite; }
  @keyframes ylSpin { to { transform: rotate(360deg); } }
  .yl-fall { animation-name: ylFall; animation-timing-function: linear; animation-iteration-count: infinite; }
  @keyframes ylFall { from { transform: translate(var(--x), -20px); } to { transform: translate(calc(var(--x) + 60px), var(--h)); } }
  .yl-sway { animation: ylSway 3s ease-in-out infinite alternate; }
  @keyframes ylSway { from { transform: translateX(-10px) rotate(-30deg); } to { transform: translateX(10px) rotate(30deg); } }
  .yl-seasons { position: absolute; top: .75rem; left: .75rem; display: flex; gap: .25rem; padding: .25rem; border-radius: 9999px; background: rgba(255,255,255,.85); box-shadow: 0 6px 16px rgba(45,42,74,.12); }
  .yl-seasons button { display: flex; align-items: center; gap: .3rem; height: 2.1rem; padding: 0 .6rem; border-radius: 9999px; font-weight: 800; font-size: .8rem; color: #64607F; transition: all .15s; }
  .yl-seasons button:hover { color: var(--c); }
  .yl-seasons button.is-on { background: var(--c); color: #fff; }
  .yl-seasons button:not(.is-on) span { display: none; }
  @media (min-width: 640px) { .yl-seasons button:not(.is-on) span { display: inline; } }
  @media (prefers-reduced-motion: reduce) { .yl-pulse, .yl-here, .yl-flag, .yl-spin, .yl-fall, .yl-sway { animation: none; } .yl-fall { display: none; } }
`;
