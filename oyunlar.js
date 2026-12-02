// Öğrenci paneli > Oyunlar. İlk oyun: Halat Çekme.
// İki takım (1'e 1'den 6'ya 6'ya kadar) aynı anda soru çözer; her doğru cevap halatı kendi takımına çeker.
// Eksik oyuncular "sanal yarışmacı" ile tamamlanır. Sanal yarışmacıların cevap zamanları odanın tohumundan
// (seed) üretildiği için her ekranda aynı sonuç görünür; ayrı bir sunucuya gerek yoktur.
//
// Firestore:
//  halat_odalar/{oda}        = { durum: 'bekliyor'|'oyun'|'bitti', kurucu, olusturma, seed, sure, baslangic, takimBoyu, botlar, kazanan }
//  halat_oyuncular/{oda_uid} = { oda, uid, ad, avatar, takim: 'A'|'B', dogru, yanlis, guncel }
// Gizlilik: sadece ad + soyadın baş harfi ve avatar yazılır.
import { collection, doc, addDoc, setDoc, updateDoc, deleteDoc, getDocs, onSnapshot, query, where } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js";
import { icon } from './ikon.js';
import { AVATARS, avatarUrl } from './avatar.js';

const SURE = 90;            // saniye
const HEDEF = 5;            // takım başına ortalama bu kadar net doğru farkı = halat çizgiyi geçer
const LOBI_MS = 25000;      // lobi bekleme süresi
const GERI_SAYIM = 4000;    // oyun başlamadan önce 3-2-1
const MAX_TAKIM = 6;
const CANLI_MS = 25000;     // lobide bu süredir haber vermeyen oyuncu düşer
const TEAM = {
  A: { ad: 'Mor Takım', renk: '#6C5CE7', koyu: '#4B3BC7', acik: '#EFECFF', forma: '#7C6CF0' },
  B: { ad: 'Turuncu Takım', renk: '#FF8A4C', koyu: '#E0602A', acik: '#FFF0E6', forma: '#FF9A5E' },
};
const BOT_ADLAR = ['Ece', 'Kaan', 'Defne', 'Arda', 'Zeynep', 'Emir', 'Nehir', 'Ali', 'Mira', 'Efe', 'Lina', 'Can'];

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return h >>> 0; };
const kisaAd = name => { const p = String(name || '').trim().split(/\s+/).filter(Boolean); if (!p.length) return 'Öğrenci'; return p.length > 1 ? `${p[0]} ${p[p.length - 1][0].toLocaleUpperCase('tr-TR')}.` : p[0]; };
const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));

// ------------------------------------------------------------------
// Sorular: hızlı zihinden işlem (ortaokul). Her oyuncuya kendi tohumuyla dizi üretilir.
// ------------------------------------------------------------------
const YUZDE_EK = { 10: "'u", 20: "'si", 25: "'i", 50: "'si", 75: "'i" };
function soruUret(R) {
  const tip = Math.floor(R() * 9);
  let q, a;
  if (tip === 0) { const x = ri(R, 6, 15), y = ri(R, 3, 12); q = `${x} × ${y}`; a = x * y; }
  else if (tip === 1) { const b = [2, 3, 4, 5][ri(R, 0, 3)]; const n = b === 2 ? ri(R, 3, 7) : b === 3 ? ri(R, 2, 4) : ri(R, 2, 3); q = `${b}<sup>${n}</sup>`; a = b ** n; }
  else if (tip === 2) { const k = ri(R, 4, 15); q = `√${k * k}`; a = k; }
  else if (tip === 3) { const p = [10, 20, 25, 50, 75][ri(R, 0, 4)]; const n = ri(R, 2, 20) * 20; q = `${n} sayısının %${p}${YUZDE_EK[p]}`; a = n * p / 100; }
  else if (tip === 4) { const x = ri(R, 2, 12), k = ri(R, 2, 6), b = ri(R, 1, 15); q = `${k}x + ${b} = ${k * x + b} ise x`; a = x; }
  else if (tip === 5) { const x = -ri(R, 2, 15), y = ri(R, 3, 20); q = `(−${-x}) + ${y}`; a = x + y; }
  else if (tip === 6) { const b = ri(R, 3, 9), k = ri(R, 4, 12); q = `${b * k} ÷ ${b}`; a = k; }
  else if (tip === 7) { const x = ri(R, 11, 20); q = `${x}<sup>2</sup>`; a = x * x; }
  else { const x = ri(R, 2, 9), y = ri(R, 2, 9); q = `(−${x}) × ${y}`; a = -x * y; }
  const set = new Set([a]);
  const deltas = [1, -1, 2, -2, 10, -10, 5, -5, 3, -3];
  while (set.size < 4) {
    const d = deltas[Math.floor(R() * deltas.length)] * (R() < .3 ? 2 : 1);
    if (a + d !== a) set.add(a + d);
  }
  const ops = [...set].sort(() => R() - .5);
  return { q, a, ops };
}

// Sanal yarışmacının cevap takvimi: [zaman(ms), doğru mu]
function botPlan(seed, i) {
  const R = rng(seed * 31 + i * 977 + 7);
  const isabet = .68 + R() * .14;
  const plan = [];
  let t = 1200 + R() * 1500;
  while (t < SURE * 1000) { plan.push([t, R() < isabet]); t += 2600 + R() * 2800; }
  return plan;
}

// ------------------------------------------------------------------
// Stil
// ------------------------------------------------------------------
function injectStyles() {
  if (document.getElementById('hl-styles')) return;
  const st = document.createElement('style');
  st.id = 'hl-styles';
  st.textContent = `
  .og-card { position: relative; display: flex; flex-direction: column; overflow: hidden; border-radius: 2rem; background: #fff; box-shadow: 0 18px 40px -24px rgba(45,42,74,.45); transition: transform .2s, box-shadow .2s; }
  .og-card:hover { transform: translateY(-4px); box-shadow: 0 26px 50px -26px rgba(45,42,74,.55); }
  .og-soon { border: 2.5px dashed #D9D5E8; background: transparent; box-shadow: none; }
  .og-soon:hover { transform: none; box-shadow: none; }
  .hl-wrap { position: relative; border-radius: 1.75rem; overflow: hidden; background: #BFE6FF; box-shadow: 0 30px 60px -34px rgba(30,20,60,.6); }
  .hl-svg { display: block; width: 100%; height: auto; }
  .hl-rig { transition: transform .7s cubic-bezier(.25,1.4,.45,1); }
  .hl-team { transform-box: fill-box; }
  .hl-team.pull-A { animation: hlPullA .5s cubic-bezier(.3,1.6,.5,1); }
  .hl-team.pull-B { animation: hlPullB .5s cubic-bezier(.3,1.6,.5,1); }
  @keyframes hlPullA { 40% { transform: translateX(-9px); } }
  @keyframes hlPullB { 40% { transform: translateX(9px); } }
  .hl-strain { animation: hlStrain 1.6s ease-in-out infinite; transform-box: fill-box; transform-origin: 50% 100%; }
  @keyframes hlStrain { 0%,100% { transform: rotate(0); } 50% { transform: rotate(-1.4deg); } }
  .hl-team-B .hl-strain { animation-name: hlStrainB; }
  @keyframes hlStrainB { 0%,100% { transform: rotate(0); } 50% { transform: rotate(1.4deg); } }
  .hl-crowd { animation: hlCrowd 1.1s ease-in-out infinite alternate; }
  @keyframes hlCrowd { to { transform: translateY(-3px); } }
  .hl-pennant { transform-box: fill-box; transform-origin: 50% 0; animation: hlPennant 2.4s ease-in-out infinite; }
  @keyframes hlPennant { 50% { transform: rotate(6deg); } }
  .hl-dust { transform-box: fill-box; transform-origin: center; animation: hlDust .7s ease-out forwards; }
  @keyframes hlDust { from { opacity: .8; transform: scale(.4); } to { opacity: 0; transform: translate(var(--dx, -14px), -10px) scale(1.6); } }
  .hl-cloud { animation: hlCloud 60s linear infinite; }
  @keyframes hlCloud { from { transform: translateX(-200px); } to { transform: translateX(1200px); } }
  .hl-ribbon { transform-box: fill-box; transform-origin: 50% 0; animation: hlRibbon 1.2s ease-in-out infinite; }
  @keyframes hlRibbon { 50% { transform: rotate(8deg); } }
  .hl-fall-A { animation: hlFallA 1.2s cubic-bezier(.5,0,.6,1) forwards; transform-box: fill-box; transform-origin: 50% 100%; }
  .hl-fall-B { animation: hlFallB 1.2s cubic-bezier(.5,0,.6,1) forwards; transform-box: fill-box; transform-origin: 50% 100%; }
  @keyframes hlFallA { to { transform: rotate(-72deg) translateY(10px); } }
  @keyframes hlFallB { to { transform: rotate(72deg) translateY(10px); } }
  .hl-board { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: .75rem; }
  .hl-score { display: flex; align-items: center; gap: .6rem; padding: .6rem .9rem; border-radius: 1.2rem; background: #fff; box-shadow: 0 1px 3px rgba(45,42,74,.08); }
  .hl-score b { font-family: 'Baloo 2', sans-serif; font-size: 2rem; line-height: 1; font-weight: 700; font-variant-numeric: tabular-nums; }
  .hl-score.B { flex-direction: row-reverse; text-align: right; }
  .hl-timer { min-width: 5.2rem; text-align: center; padding: .55rem .9rem; border-radius: 1.2rem; background: #2D2A4A; color: #fff; font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: 1.6rem; line-height: 1; font-variant-numeric: tabular-nums; }
  .hl-timer.low { background: #E4573E; animation: hlBeat 1s ease-in-out infinite; }
  @keyframes hlBeat { 50% { transform: scale(1.06); } }
  .hl-meter { position: relative; height: .7rem; border-radius: 9999px; background: linear-gradient(90deg, #6C5CE7 0 50%, #FF8A4C 50% 100%); opacity: .9; }
  .hl-meter i { position: absolute; top: 50%; width: 1.3rem; height: 1.3rem; margin: -.65rem 0 0 -.65rem; border-radius: 9999px; background: #fff; border: 4px solid #E4573E; box-shadow: 0 2px 6px rgba(0,0,0,.25); transition: left .7s cubic-bezier(.25,1.4,.45,1); }
  .hl-q { position: relative; border-radius: 1.75rem; background: #fff; padding: 1.25rem; box-shadow: 0 18px 40px -28px rgba(45,42,74,.45); }
  .hl-qtext { font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: clamp(1.7rem, 4vw, 2.5rem); line-height: 1.1; color: #2D2A4A; text-align: center; }
  .hl-qtext sup { font-size: .55em; }
  .hl-ops { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: .65rem; margin-top: 1rem; }
  @media (min-width: 768px) { .hl-ops { grid-template-columns: repeat(4, minmax(0,1fr)); } }
  .hl-op { height: 3.6rem; border-radius: 1.1rem; font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: 1.5rem; color: #2D2A4A; background: #F4F1FF; border: 2.5px solid transparent; box-shadow: 0 4px 0 #DCD5FB; transition: transform .1s, background .15s; font-variant-numeric: tabular-nums; }
  .hl-op:hover { background: #ECE7FF; }
  .hl-op:active { transform: translateY(3px); box-shadow: 0 1px 0 #DCD5FB; }
  .hl-op.ok { background: #DDF7EF; border-color: #3CC9A6; box-shadow: 0 4px 0 #9FE3CF; color: #138A6C; }
  .hl-op.no { background: #FFE6E0; border-color: #FF8A6B; box-shadow: 0 4px 0 #FFC3B3; color: #C2412A; animation: hlShake .35s; }
  .hl-op:disabled { cursor: default; }
  @keyframes hlShake { 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }
  .hl-overlay { position: absolute; inset: 0; z-index: 5; display: flex; align-items: center; justify-content: center; pointer-events: none; }
  .hl-count { font-family: 'Baloo 2', sans-serif; font-weight: 800; font-size: clamp(4rem, 14vw, 9rem); color: #fff; text-shadow: 0 6px 0 rgba(45,42,74,.35); animation: hlPop .9s ease both; }
  @keyframes hlPop { from { transform: scale(2.2); opacity: 0; } 30% { transform: scale(1); opacity: 1; } to { transform: scale(.9); opacity: 0; } }
  .hl-result { pointer-events: auto; text-align: center; padding: 1.5rem 2rem; border-radius: 1.75rem; background: rgba(255,255,255,.95); box-shadow: 0 30px 60px -20px rgba(30,20,60,.5); animation: hlRise .6s cubic-bezier(.3,1.5,.5,1) both; max-width: 26rem; }
  @keyframes hlRise { from { transform: translateY(30px) scale(.9); opacity: 0; } }
  .hl-confetti { position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 4; }
  .hl-confetti i { position: absolute; top: -12px; width: 9px; height: 14px; border-radius: 2px; animation: hlConf var(--d) linear var(--dl) forwards; }
  @keyframes hlConf { to { transform: translate3d(var(--dx), 460px, 0) rotate(720deg); } }
  .hl-slot { display: flex; align-items: center; gap: .55rem; padding: .45rem; border-radius: 1rem; background: #fff; min-height: 3.1rem; }
  .hl-slot.empty { background: transparent; border: 2px dashed rgba(45,42,74,.12); justify-content: center; color: #ADA9C2; font-size: .78rem; font-weight: 800; }
  .hl-av { width: 2.2rem; height: 2.2rem; border-radius: .8rem; flex-shrink: 0; overflow: hidden; display: flex; align-items: center; justify-content: center; }
  .hl-av img { width: 88%; height: 88%; object-fit: contain; }
  .hl-tag { font-size: .6rem; font-weight: 900; letter-spacing: .08em; padding: .1rem .4rem; border-radius: 9999px; background: #2D2A4A; color: #fff; }
  .hl-streak { position: absolute; top: .9rem; right: 1rem; font-size: .75rem; font-weight: 900; color: #E0602A; background: #FFF0E6; padding: .25rem .6rem; border-radius: 9999px; }
  @media (prefers-reduced-motion: reduce) {
    .hl-rig, .hl-meter i { transition: none; }
    .hl-team, .hl-strain, .hl-crowd, .hl-pennant, .hl-cloud, .hl-ribbon, .hl-timer.low, .hl-confetti i { animation: none !important; }
  }`;
  document.head.appendChild(st);
}

// ------------------------------------------------------------------
// Arena çizimi (SVG 1000×420)
// ------------------------------------------------------------------
const AW = 1000, AH = 420, GROUND = 352, ZONE = 150, SC = 1.3, ROPE_Y = Math.round(GROUND - 66 * SC), SP = 70;
const posOf = (team, i) => AW / 2 + (team === 'A' ? -1 : 1) * (92 + i * SP);
function arenaBack() {
  const R = rng(4);
  // tribün ve seyirciler
  let crowd = '';
  const CC = ['#6C5CE7', '#FF8A4C', '#3CC9A6', '#FFC94D', '#FF7EB3', '#4DB5F0', '#FFFFFF', '#2D2A4A'];
  for (let row = 0; row < 4; row++) {
    const y = 120 + row * 22;
    let g = '';
    for (let x = 14 + (row % 2) * 10; x < AW; x += 20) {
      const c = CC[Math.floor(R() * CC.length)];
      g += `<circle cx="${x}" cy="${y - 6}" r="6.5" fill="#F2C9A5"/><rect x="${x - 7}" y="${y}" width="14" height="10" rx="5" fill="${c}"/>`;
      if (R() < .12) g += `<rect x="${x - 2}" y="${y - 26}" width="3" height="18" fill="#8A6A4E"/><rect x="${x + 1}" y="${y - 26}" width="13" height="9" rx="1" fill="${R() < .5 ? '#6C5CE7' : '#FF8A4C'}"/>`;
    }
    crowd += `<g class="hl-crowd" style="animation-delay:-${(row * .27).toFixed(2)}s">${g}</g>`;
  }
  let pennants = '';
  for (let x = 20; x < AW; x += 40) pennants += `<path class="hl-pennant" d="M${x} 78 L${x + 26} 78 L${x + 13} 100 Z" fill="${(x / 40) % 2 < 1 ? '#6C5CE7' : '#FF8A4C'}" style="animation-delay:-${(x / 100).toFixed(2)}s"/>`;
  let stripes = '';
  for (let x = -40, i = 0; x < AW; x += 80, i++) stripes += `<rect x="${x}" y="200" width="80" height="${AH - 200}" fill="${i % 2 ? '#7CC96B' : '#86D274'}"/>`;
  const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff"><ellipse rx="34" ry="13"/><circle cx="-12" cy="-8" r="14"/><circle cx="10" cy="-12" r="18"/></g>`;
  return `
    <defs>
      <linearGradient id="hlSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FD0FF"/><stop offset="1" stop-color="#DDF2FF"/></linearGradient>
      <radialGradient id="hlMud" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#8A5A3C"/><stop offset=".7" stop-color="#6E4630"/><stop offset="1" stop-color="#5A3826"/></radialGradient>
      <linearGradient id="hlStand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5B5F86"/><stop offset="1" stop-color="#40436A"/></linearGradient>
      <linearGradient id="hlVig" x1="0" y1="0" x2="0" y2="1"><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#1B2A1A" stop-opacity=".22"/></linearGradient>
    </defs>
    <rect width="${AW}" height="${AH}" fill="url(#hlSky)"/>
    <circle cx="880" cy="52" r="30" fill="#FFE27A"/><circle cx="880" cy="52" r="44" fill="#FFE27A" opacity=".25"/>
    <g class="hl-cloud">${cloud(120, 40, 1)}${cloud(520, 28, .8)}</g>
    <g class="hl-cloud" style="animation-delay:-30s">${cloud(300, 54, .7)}</g>
    <rect x="0" y="96" width="${AW}" height="110" fill="url(#hlStand)"/>
    ${[0, 1, 2, 3].map(i => `<rect x="0" y="${108 + i * 22}" width="${AW}" height="3" fill="#2F3256" opacity=".55"/>`).join('')}
    ${crowd}
    <line x1="0" y1="78" x2="${AW}" y2="78" stroke="#fff" stroke-width="2"/>${pennants}
    <rect x="0" y="196" width="${AW}" height="10" fill="#E9E4F6"/>
    <rect x="0" y="200" width="${AW}" height="6" fill="#6C5CE7"/><rect x="${AW / 2}" y="200" width="${AW / 2}" height="6" fill="#FF8A4C"/>
    ${stripes}
    <rect x="0" y="206" width="${AW}" height="${AH - 206}" fill="url(#hlVig)"/>
    <ellipse cx="${AW / 2}" cy="${GROUND + 8}" rx="118" ry="30" fill="#5A3826" opacity=".35"/>
    <ellipse cx="${AW / 2}" cy="${GROUND + 2}" rx="110" ry="26" fill="url(#hlMud)"/>
    <ellipse cx="${AW / 2 - 30}" cy="${GROUND - 6}" rx="26" ry="5" fill="#B07A52" opacity=".55"/><ellipse cx="${AW / 2 + 40}" cy="${GROUND + 8}" rx="16" ry="3.5" fill="#B07A52" opacity=".5"/>
    <line x1="${AW / 2}" y1="214" x2="${AW / 2}" y2="${AH}" stroke="#fff" stroke-width="4" stroke-dasharray="14 10" opacity=".9"/>
    <line x1="${AW / 2 - ZONE}" y1="214" x2="${AW / 2 - ZONE}" y2="${AH}" stroke="#6C5CE7" stroke-width="5" opacity=".85"/>
    <line x1="${AW / 2 + ZONE}" y1="214" x2="${AW / 2 + ZONE}" y2="${AH}" stroke="#FF8A4C" stroke-width="5" opacity=".85"/>
    <g font-family="'Baloo 2', sans-serif" font-weight="800" font-size="15" text-anchor="middle">
      <rect x="${AW / 2 - ZONE - 44}" y="392" width="88" height="22" rx="11" fill="#6C5CE7"/><text x="${AW / 2 - ZONE}" y="408" fill="#fff">MOR BÖLGE</text>
      <rect x="${AW / 2 + ZONE - 56}" y="392" width="112" height="22" rx="11" fill="#FF8A4C"/><text x="${AW / 2 + ZONE}" y="408" fill="#fff">TURUNCU BÖLGE</text>
    </g>`;
}

// Yandan görünüm yarışmacı; ayaklar (x, GROUND). A sağa bakar ve sola yaslanır, B tersi.
function fighter(p, x, team, isMe, i) {
  const T = TEAM[team];
  const s = team === 'A' ? 1 : -1;            // yön
  const url = avatarUrl(p.avatar);
  const hipX = x - 6 * s, hipY = GROUND - 44;
  const shX = x - 24 * s, shY = GROUND - 86;
  const hand = x + 14 * s;
  const head = [shX - 10 * s, shY - 30];
  const id = `hlc-${team}-${i}`;
  const ROPE_Y = GROUND - 66;   // ölçek grubunun içinde
  return `<g transform="translate(${x} ${GROUND}) scale(${SC}) translate(${-x} ${-GROUND})"><g class="hl-strain" style="animation-delay:-${(i * .37).toFixed(2)}s">
    <ellipse cx="${x}" cy="${GROUND + 4}" rx="30" ry="6" fill="#1B3A14" opacity=".25"/>
    <path d="M${hipX} ${hipY} L${x + 4 * s} ${GROUND - 18} L${x + 22 * s} ${GROUND}" stroke="#3A3F63" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M${hipX} ${hipY} L${x - 10 * s} ${GROUND - 20} L${x + 2 * s} ${GROUND}" stroke="#2F3456" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="${x + 26 * s}" cy="${GROUND - 1}" rx="10" ry="5" fill="#fff"/><ellipse cx="${x + 6 * s}" cy="${GROUND - 1}" rx="10" ry="5" fill="#F1EEF8"/>
    <path d="M${hipX} ${hipY} L${shX} ${shY}" stroke="${T.forma}" stroke-width="30" stroke-linecap="round"/>
    <path d="M${hipX} ${hipY} L${shX} ${shY}" stroke="${T.koyu}" stroke-width="30" stroke-linecap="round" stroke-dasharray="0 22 6 100" opacity=".55"/>
    <text x="${(hipX + shX) / 2}" y="${(hipY + shY) / 2 + 5}" text-anchor="middle" font-family="'Baloo 2', sans-serif" font-weight="800" font-size="14" fill="#fff">${i + 1}</text>
    <path d="M${shX} ${shY + 4} Q${(shX + hand) / 2} ${ROPE_Y - 8} ${hand} ${ROPE_Y}" stroke="${T.forma}" stroke-width="10" fill="none" stroke-linecap="round"/>
    <circle cx="${hand}" cy="${ROPE_Y}" r="7" fill="#F2C9A5"/>
    <clipPath id="${id}"><circle cx="${head[0]}" cy="${head[1]}" r="22"/></clipPath>
    <circle cx="${head[0]}" cy="${head[1]}" r="25" fill="${isMe ? '#fff' : T.acik}" stroke="${isMe ? '#FFC94D' : T.renk}" stroke-width="${isMe ? 5 : 3.5}"/>
    ${url ? `<image href="${esc(url)}" x="${head[0] - 20}" y="${head[1] - 20}" width="40" height="40" clip-path="url(#${id})" preserveAspectRatio="xMidYMid meet"/>`
    : `<text x="${head[0]}" y="${head[1] + 7}" text-anchor="middle" font-family="'Baloo 2', sans-serif" font-weight="800" font-size="20" fill="${T.renk}">${esc((p.ad || '?')[0])}</text>`}
  </g></g>`;
}
function nameTag(p, x, team, isMe) {
  const s = team === 'A' ? 1 : -1;
  const hx = x - 34 * s * SC, hy = GROUND - 150 * SC;
  const label = isMe ? 'Sen' : p.ad;
  const w = Math.max(38, label.length * 6.6 + (p.bot ? 30 : 14));
  return `<g transform="translate(${hx} ${hy})">
    <rect x="${-w / 2}" y="-10" width="${w}" height="20" rx="10" fill="${isMe ? '#FFC94D' : 'rgba(45,42,74,.78)'}"/>
    <text x="${p.bot ? -8 : 0}" y="4.5" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif" font-weight="800" font-size="11" fill="${isMe ? '#2D2A4A' : '#fff'}">${esc(label)}</text>
    ${p.bot ? `<rect x="${w / 2 - 22}" y="-6" width="18" height="12" rx="4" fill="#fff" opacity=".9"/><circle cx="${w / 2 - 16}" cy="0" r="1.6" fill="#2D2A4A"/><circle cx="${w / 2 - 10}" cy="0" r="1.6" fill="#2D2A4A"/>` : ''}
  </g>`;
}
function rigSvg(teams, meUid) {
  const pos = posOf;
  const n = Math.max(teams.A.length, teams.B.length);
  const ropeL = pos('A', n - 1) - 40, ropeR = pos('B', n - 1) + 40;
  let o = `<path d="M${ropeL} ${ROPE_Y + 4} Q${AW / 2} ${ROPE_Y + 12} ${ropeR} ${ROPE_Y + 4}" stroke="#000" stroke-width="10" opacity=".08" fill="none"/>
    <line x1="${ropeL}" y1="${ROPE_Y}" x2="${ropeR}" y2="${ROPE_Y}" stroke="#C99B5F" stroke-width="10" stroke-linecap="round"/>
    <line x1="${ropeL}" y1="${ROPE_Y}" x2="${ropeR}" y2="${ROPE_Y}" stroke="#8E6438" stroke-width="10" stroke-dasharray="3 7" opacity=".55"/>
    <line x1="${ropeL}" y1="${ROPE_Y - 2.5}" x2="${ropeR}" y2="${ROPE_Y - 2.5}" stroke="#F0D3A2" stroke-width="2" opacity=".7"/>
    <g transform="translate(${AW / 2} ${ROPE_Y})"><rect x="-5" y="-7" width="10" height="14" rx="3" fill="#E4573E"/><path class="hl-ribbon" d="M-4 6 L4 6 L9 44 L0 36 L-9 44 Z" fill="#E4573E"/></g>`;
  for (const team of ['A', 'B']) {
    let g = '', tags = '';
    teams[team].forEach((p, i) => { g += fighter(p, pos(team, i), team, p.id === meUid, i); tags += nameTag(p, pos(team, i), team, p.id === meUid); });
    o += `<g class="hl-team hl-team-${team}" data-team="${team}">${g}${tags}</g>`;
  }
  return o;
}

// ------------------------------------------------------------------
// MONTAJ
// ------------------------------------------------------------------
export function mountOyunlar({ root, db, me }) {
  injectStyles();
  const self = { id: me.uid, ad: kisaAd(me.name), avatar: me.avatar || null };
  let ekran = 'hub';
  let odaId = null, oda = null, oyuncular = [];
  let unsubOda = null, unsubOyuncu = null;
  let heartbeat = null, raf = 0;
  let benim = { dogru: 0, yanlis: 0 }, seri = 0, soruR = null, soru = null, kilit = 0;
  let bitti = false, sonGosterilen = -1;
  const onceki = new Map();
  const $ = s => root.querySelector(s);

  const odaRef = id => doc(db, 'halat_odalar', id);
  const oyuncuRef = () => doc(db, 'halat_oyuncular', `${odaId}_${me.uid}`);

  // ---------------- HUB ----------------
  function hub() {
    temizle();
    ekran = 'hub';
    root.innerHTML = `
      <div class="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <h2 class="sec-title"><b>Oyunlar</b> <span>öğrenirken eğlen</span></h2>
          <p class="text-sm font-semibold text-muted mt-0.5">Arkadaşlarınla takım kur, soruları çöz, yarışı kazan.</p>
        </div>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <article class="og-card">
          <div class="relative" style="background:linear-gradient(180deg,#8FD0FF,#DDF2FF)">
            <svg viewBox="0 0 1000 420" class="hl-svg" aria-hidden="true">${arenaBack()}${rigSvg(demoTeams(), '')}</svg>
            <span class="absolute top-3 left-3 pill t-violet !bg-white">${icon('users', 'w-3.5 h-3.5', 2.5)} 1'e 1 · 6'ya 6</span>
          </div>
          <div class="p-5 flex flex-col gap-3">
            <div>
              <h3 class="font-display text-2xl font-semibold text-ink leading-tight">Halat Çekme</h3>
              <p class="text-sm font-semibold text-muted mt-1">İki takım aynı anda soru çözer. Her doğru cevap halatı senin takımına çeker. Kırmızı kurdeleyi kendi bölgene ilk getiren kazanır.</p>
            </div>
            <div class="flex flex-wrap gap-2">
              <button type="button" class="btn btn-primary" data-act="katil">${icon('users', 'w-5 h-5', 2.4)} Arkadaşlarla oyna</button>
              <button type="button" class="btn btn-ghost" data-act="solo">${icon('play', 'w-5 h-5', 2.4)} Sanal rakibe karşı</button>
            </div>
          </div>
        </article>
        <article class="og-card og-soon p-6 items-center justify-center text-center min-h-[16rem]">
          <span class="w-14 h-14 rounded-2xl bg-white text-[var(--primary)] flex items-center justify-center mb-3 shadow-sm">${icon('gamepad', 'w-7 h-7', 2.2)}</span>
          <p class="font-display text-xl font-semibold text-ink">Yeni oyunlar yolda</p>
          <p class="text-sm font-semibold text-muted mt-1 max-w-xs">Ömer Hoca yeni yarışmalar hazırlıyor. Şimdilik halatı sıkı tut!</p>
        </article>
      </div>`;
  }
  function demoTeams() {
    const keys = AVATARS.map(a => a.key);
    return {
      A: [{ id: 'd1', ad: 'Sen', avatar: me.avatar || keys[0] }, { id: 'd2', ad: 'Ece', avatar: keys[3] }, { id: 'd3', ad: 'Kaan', avatar: keys[6] }],
      B: [{ id: 'd4', ad: 'Arda', avatar: keys[9] }, { id: 'd5', ad: 'Mira', avatar: keys[12] }, { id: 'd6', ad: 'Efe', avatar: keys[15] }],
    };
  }

  // ---------------- ODA ----------------
  async function katil(solo) {
    temizle();
    ekran = 'yukleniyor';
    root.innerHTML = `<div class="soft p-10 text-center font-bold text-muted">Oda hazırlanıyor...</div>`;
    try {
      let id = null;
      if (!solo) {
        const snap = await getDocs(query(collection(db, 'halat_odalar'), where('durum', '==', 'bekliyor')));
        const now = Date.now();
        const acik = snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(r => now - (r.olusturma || 0) < LOBI_MS - 3000).sort((a, b) => a.olusturma - b.olusturma);
        id = acik[0]?.id || null;
      }
      if (!id) {
        const ref = await addDoc(collection(db, 'halat_odalar'), { durum: 'bekliyor', kurucu: me.uid, olusturma: Date.now(), seed: Math.floor(Math.random() * 1e9), sure: SURE, baslangic: 0, takimBoyu: 0, botlar: [], kazanan: null });
        id = ref.id;
      }
      odaId = id;
      // takım: az kişi olan tarafa
      const mevcut = await getDocs(query(collection(db, 'halat_oyuncular'), where('oda', '==', id)));
      const say = { A: 0, B: 0 };
      mevcut.docs.forEach(d => { const t = d.data().takim; if (t) say[t]++; });
      const takim = say.A <= say.B ? 'A' : 'B';
      benim = { dogru: 0, yanlis: 0 };
      await setDoc(oyuncuRef(), { oda: id, uid: me.uid, ad: self.ad, avatar: self.avatar, takim, dogru: 0, yanlis: 0, guncel: Date.now() });
      dinle();
      heartbeat = setInterval(() => { if (odaId && oda?.durum === 'bekliyor') updateDoc(oyuncuRef(), { guncel: Date.now() }).catch(() => {}); }, 8000);
      if (solo) await baslat(true);
    } catch (err) {
      console.warn('Halat çekme odası açılamadı', err);
      root.innerHTML = `<div class="soft p-8 text-center">
        <p class="font-extrabold text-ink">Oyun odası açılamadı.</p>
        <p class="text-sm font-semibold text-muted mt-1">Oyun izinleri güncellendiğinde burada arkadaşlarınla oynayabileceksin.</p>
        <button type="button" class="btn btn-ghost mt-4" data-act="hub">${icon('arrow-left', 'w-4 h-4', 2.5)} Oyunlara dön</button></div>`;
    }
  }
  function dinle() {
    unsubOda = onSnapshot(odaRef(odaId), s => {
      oda = s.exists() ? s.data() : null;
      if (!oda) { if (ekran !== 'hub') hub(); return; }
      if (oda.durum === 'bekliyor') lobiCiz();
      else if (oda.durum === 'oyun' && ekran !== 'oyun') oyunAc();
      else if (oda.durum === 'bitti' && ekran === 'oyun' && !bitti) bitir(oda.kazanan);
    });
    unsubOyuncu = onSnapshot(query(collection(db, 'halat_oyuncular'), where('oda', '==', odaId)), s => {
      oyuncular = s.docs.map(d => d.data());
      if (ekran === 'lobi') lobiCiz();
      if (ekran === 'oyun') {
        // başkasının doğru cevabı: o takımın çekiş animasyonu
        for (const p of oyuncular) {
          const prev = onceki.get(p.uid) ?? 0;
          if ((p.dogru || 0) > prev && p.uid !== me.uid) cek(p.takim);
          onceki.set(p.uid, p.dogru || 0);
        }
        rosterGuncelle();
      }
    });
  }
  const aktifOyuncular = () => {
    const now = Date.now();
    return oyuncular.filter(p => oda?.durum !== 'bekliyor' || p.uid === me.uid || now - (p.guncel || 0) < CANLI_MS);
  };

  // ---------------- LOBİ ----------------
  let lobiTimer = 0;
  function lobiCiz() {
    if (ekran !== 'lobi') {
      ekran = 'lobi';
      root.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
          <button type="button" class="btn btn-ghost !px-4" data-act="ayril">${icon('arrow-left', 'w-4 h-4', 2.5)} Ayrıl</button>
          <span class="pill t-sun" data-lobi-sayac></span>
        </div>
        <div class="hl-wrap mb-4"><svg viewBox="0 0 1000 420" class="hl-svg" data-lobi-arena aria-hidden="true"></svg></div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4" data-lobi-takimlar></div>
        <div class="soft p-5 mt-4 flex flex-wrap items-center gap-3 justify-between">
          <p class="text-sm font-bold text-muted max-w-xl">Arkadaşların "Arkadaşlarla oyna"ya bastığında bu odaya katılır. Eksik yerler sanal yarışmacılarla dolar. En fazla 6'ya 6.</p>
          <div class="flex gap-2">
            <button type="button" class="btn btn-ghost" data-act="degis">${icon('rotate-ccw', 'w-4 h-4', 2.5)} Takım değiştir</button>
            <button type="button" class="btn btn-primary" data-act="basla">${icon('play', 'w-5 h-5', 2.4)} Hemen başlat</button>
          </div>
        </div>`;
      clearInterval(lobiTimer);
      lobiTimer = setInterval(lobiTick, 500);
    }
    const ps = aktifOyuncular();
    const takim = t => ps.filter(p => p.takim === t).map(p => ({ id: p.uid, ad: p.ad, avatar: p.avatar }));
    const teams = { A: takim('A'), B: takim('B') };
    const n = Math.max(teams.A.length, teams.B.length, 1);
    const goster = { A: [...teams.A], B: [...teams.B] };
    ['A', 'B'].forEach(t => { while (goster[t].length < n) goster[t].push({ id: `bos${t}${goster[t].length}`, ad: '?', avatar: null, bot: true }); });
    $('[data-lobi-arena]').innerHTML = arenaBack() + rigSvg(goster, me.uid);
    $('[data-lobi-takimlar]').innerHTML = ['A', 'B'].map(t => `
      <div class="rounded-[1.5rem] p-4" style="background:${TEAM[t].acik}">
        <div class="flex items-center justify-between mb-3">
          <p class="font-display text-lg font-semibold" style="color:${TEAM[t].koyu}">${TEAM[t].ad}</p>
          <span class="text-xs font-black" style="color:${TEAM[t].koyu}">${teams[t].length}/${MAX_TAKIM}</span>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
          ${Array.from({ length: MAX_TAKIM }, (_, i) => {
            const p = teams[t][i];
            if (!p) return `<div class="hl-slot empty">${i < n ? 'Sanal yarışmacı' : 'Boş'}</div>`;
            const url = avatarUrl(p.avatar);
            return `<div class="hl-slot"><span class="hl-av" style="background:${TEAM[t].acik}">${url ? `<img src="${esc(url)}" alt="">` : `<b style="color:${TEAM[t].renk}">${esc(p.ad[0])}</b>`}</span>
              <span class="text-sm font-extrabold text-ink truncate">${p.id === me.uid ? 'Sen' : esc(p.ad)}</span></div>`;
          }).join('')}
        </div>
      </div>`).join('');
    lobiTick();
  }
  function lobiTick() {
    if (ekran !== 'lobi' || !oda) return;
    const kalan = Math.max(0, Math.ceil((oda.olusturma + LOBI_MS - Date.now()) / 1000));
    const el = $('[data-lobi-sayac]');
    if (el) el.innerHTML = `${icon('timer', 'w-3.5 h-3.5', 2.5)} ${kalan ? `Oyun ${kalan} sn içinde başlıyor` : 'Başlıyor...'}`;
    const ps = aktifOyuncular();
    const lider = ps.map(p => p.uid).sort()[0];
    const dolu = ps.filter(p => p.takim === 'A').length >= MAX_TAKIM && ps.filter(p => p.takim === 'B').length >= MAX_TAKIM;
    if ((kalan === 0 || dolu) && lider === me.uid) baslat();
  }
  let basliyor = false;
  async function baslat(solo) {
    if (basliyor || !odaId) return;
    if (!solo && oda?.durum !== 'bekliyor') return;
    basliyor = true;
    const ps = solo ? [{ uid: me.uid, takim: 'A' }] : aktifOyuncular();
    const say = { A: ps.filter(p => p.takim === 'A').length, B: ps.filter(p => p.takim === 'B').length };
    const boy = Math.min(MAX_TAKIM, Math.max(say.A, say.B, 1));
    const seed = oda?.seed ?? Math.floor(Math.random() * 1e9);
    const R = rng(seed);
    const keys = AVATARS.map(a => a.key);
    const adlar = [...BOT_ADLAR].sort(() => R() - .5);
    const botlar = [];
    for (const t of ['A', 'B']) for (let i = say[t]; i < boy; i++) {
      botlar.push({ id: `bot${botlar.length}`, ad: `Sanal ${adlar[botlar.length % adlar.length]}`, avatar: keys[Math.floor(R() * keys.length)], takim: t });
    }
    try {
      await updateDoc(odaRef(odaId), { durum: 'oyun', baslangic: Date.now() + GERI_SAYIM, takimBoyu: boy, botlar });
    } catch (err) { console.warn('Oyun başlatılamadı', err); }
    basliyor = false;
  }
  async function ayril() {
    const id = odaId;
    const yalniz = aktifOyuncular().filter(p => p.uid !== me.uid).length === 0;
    if (id) {
      await deleteDoc(oyuncuRef()).catch(() => {});
      if (yalniz && oda?.kurucu === me.uid && oda?.durum === 'bekliyor') await deleteDoc(odaRef(id)).catch(() => {});
    }
    hub();
  }
  async function degis() {
    const benimP = oyuncular.find(p => p.uid === me.uid);
    if (!benimP) return;
    const hedef = benimP.takim === 'A' ? 'B' : 'A';
    if (aktifOyuncular().filter(p => p.takim === hedef).length >= MAX_TAKIM) { window.toast?.error?.('O takım dolu.'); return; }
    await updateDoc(oyuncuRef(), { takim: hedef, guncel: Date.now() }).catch(() => {});
  }

  // ---------------- OYUN ----------------
  let teams = { A: [], B: [] }, botPlanlari = [], sonCizim = '';
  function kadro() {
    const insan = aktifOyuncular().filter(p => p.takim === 'A' || p.takim === 'B');
    const t = { A: [], B: [] };
    const sira = (a, b) => (a.uid === me.uid ? -1 : b.uid === me.uid ? 1 : (a.uid < b.uid ? -1 : 1));
    for (const team of ['A', 'B']) {
      insan.filter(p => p.takim === team).sort(sira).forEach(p => t[team].push({ id: p.uid, ad: p.ad, avatar: p.avatar }));
      (oda.botlar || []).filter(b => b.takim === team).forEach(b => t[team].push({ ...b, bot: true }));
    }
    return t;
  }
  function oyunAc() {
    clearInterval(lobiTimer);
    ekran = 'oyun';
    bitti = false; seri = 0; kilit = 0; sonGosterilen = -1;
    onceki.clear();
    benim = { dogru: 0, yanlis: 0 };
    oyuncular.forEach(p => onceki.set(p.uid, p.dogru || 0));
    botPlanlari = (oda.botlar || []).map((b, i) => ({ ...b, plan: botPlan(oda.seed, i), sayilan: 0 }));
    soruR = rng((oda.seed ^ hash(me.uid)) >>> 0);
    root.innerHTML = `
      <div class="hl-board mb-3">
        <div class="hl-score A"><span class="w-3 h-10 rounded-full" style="background:${TEAM.A.renk}"></span><div><p class="text-xs font-black tracking-wider" style="color:${TEAM.A.koyu}">MOR TAKIM</p><b data-skor="A" style="color:${TEAM.A.koyu}">0</b></div></div>
        <div class="hl-timer" data-sure role="timer">${SURE}</div>
        <div class="hl-score B"><span class="w-3 h-10 rounded-full" style="background:${TEAM.B.renk}"></span><div><p class="text-xs font-black tracking-wider" style="color:${TEAM.B.koyu}">TURUNCU TAKIM</p><b data-skor="B" style="color:${TEAM.B.koyu}">0</b></div></div>
      </div>
      <div class="hl-meter mb-3" aria-hidden="true"><i data-meter style="left:50%"></i></div>
      <div class="hl-wrap mb-4">
        <svg viewBox="0 0 ${AW} ${AH}" class="hl-svg" aria-label="Halat çekme sahası">${arenaBack()}<g class="hl-rig" data-rig></g><g data-dust></g></svg>
        <div class="hl-confetti" data-confetti></div>
        <div class="hl-overlay" data-overlay></div>
      </div>
      <div class="hl-q" data-qbox>
        <span class="hl-streak hidden" data-seri></span>
        <p class="text-center text-xs font-black tracking-[.18em] text-muted mb-2" data-qhead>HAZIR OL</p>
        <div class="hl-qtext" data-qtext>...</div>
        <div class="hl-ops" data-ops></div>
        <p class="text-center text-sm font-bold text-muted mt-3" data-ben>Sen: 0 doğru · 0 yanlış</p>
      </div>`;
    rosterGuncelle(true);
    yeniSoru();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(dongu);
  }
  function rosterGuncelle(force) {
    teams = kadro();
    const sig = ['A', 'B'].map(t => teams[t].map(p => `${p.id}:${p.avatar}`).join(',')).join('|');
    if (!force && sig === sonCizim) return;
    sonCizim = sig;
    const rig = $('[data-rig]');
    if (rig) rig.innerHTML = rigSvg(teams, me.uid);
  }
  function skorlar(t) {
    const s = { A: 0, B: 0 };
    for (const p of oyuncular) if (p.takim === 'A' || p.takim === 'B') s[p.takim] += p.uid === me.uid ? benim.dogru : (p.dogru || 0);
    for (const b of botPlanlari) {
      let c = 0;
      for (const [tm, ok] of b.plan) { if (tm > t) break; if (ok) c++; }
      if (c > b.sayilan) { b.sayilan = c; if (t > 0) cek(b.takim); }
      s[b.takim] += c;
    }
    return s;
  }
  function dongu() {
    if (ekran !== 'oyun') return;
    const t = Date.now() - oda.baslangic;
    // geri sayım
    if (t < 0) {
      const n = Math.ceil(-t / 1000);
      if (n !== sonGosterilen && n <= 3) { sonGosterilen = n; $('[data-overlay]').innerHTML = `<span class="hl-count" key="${n}">${n}</span>`; }
      raf = requestAnimationFrame(dongu);
      return;
    }
    if (sonGosterilen !== 0 && sonGosterilen !== -2) { sonGosterilen = 0; $('[data-overlay]').innerHTML = `<span class="hl-count">ÇEK!</span>`; $('[data-qhead]').textContent = 'SORU'; opsiyonlariAc(); }
    if (t > 900 && sonGosterilen === 0) { sonGosterilen = -2; $('[data-overlay] .hl-count')?.remove(); }
    const s = skorlar(t);
    const boy = Math.max(1, oda.takimBoyu || 1);
    const fark = (s.A - s.B) / boy;
    const oran = Math.max(-1, Math.min(1, fark / HEDEF));
    $('[data-skor="A"]').textContent = s.A;
    $('[data-skor="B"]').textContent = s.B;
    const rig = $('[data-rig]');
    const off = -oran * ZONE;
    if (rig && rig.dataset.off !== off.toFixed(1)) { rig.dataset.off = off.toFixed(1); rig.style.transform = `translateX(${off / AW * 100}%)`; }
    $('[data-meter]').style.left = `${50 - oran * 50}%`;
    const kalan = Math.max(0, SURE - Math.floor(t / 1000));
    const st = $('[data-sure]');
    st.textContent = kalan;
    st.classList.toggle('low', kalan <= 10);
    if (Math.abs(fark) >= HEDEF || t >= SURE * 1000) {
      bitir(fark > 0 ? 'A' : fark < 0 ? 'B' : 'berabere', s);
      return;
    }
    raf = requestAnimationFrame(dongu);
  }
  function cek(team) {
    const g = root.querySelector(`.hl-team-${team}`);
    if (!g) return;
    g.classList.remove(`pull-${team}`); void g.getBoundingClientRect(); g.classList.add(`pull-${team}`);
    // ayak tozu
    const dust = $('[data-dust]');
    if (!dust) return;
    const off = Number($('[data-rig]')?.dataset.off || 0);
    const xs = teams[team].slice(0, 3).map((_, i) => posOf(team, i) + off + (team === 'A' ? 28 : -28));
    dust.innerHTML = xs.map(x => `<circle class="hl-dust" cx="${x}" cy="${GROUND - 2}" r="7" fill="#C9B08C" style="--dx:${team === 'A' ? 16 : -16}px"/>`).join('');
  }

  // ---------------- SORU ----------------
  function yeniSoru() {
    soru = soruUret(soruR);
    $('[data-qtext]').innerHTML = `${soru.q} <span class="text-muted">= ?</span>`;
    $('[data-ops]').innerHTML = soru.ops.map(v => `<button type="button" class="hl-op" data-op="${v}" ${Date.now() < oda.baslangic ? 'disabled' : ''}>${String(v).replace('-', '−')}</button>`).join('');
  }
  function opsiyonlariAc() { root.querySelectorAll('[data-op]').forEach(b => { b.disabled = false; }); }
  async function cevapla(btn) {
    if (bitti || Date.now() < oda.baslangic || Date.now() < kilit) return;
    const v = Number(btn.dataset.op);
    const ok = v === soru.a;
    root.querySelectorAll('[data-op]').forEach(b => { b.disabled = true; });
    if (ok) {
      btn.classList.add('ok');
      benim.dogru++; seri++;
      cek(benimTakim());
    } else {
      btn.classList.add('no');
      root.querySelector(`[data-op="${soru.a}"]`)?.classList.add('ok');
      benim.yanlis++; seri = 0;
      kilit = Date.now() + 1200;
    }
    const sr = $('[data-seri]');
    sr.classList.toggle('hidden', seri < 3);
    sr.textContent = `${seri} seri!`;
    $('[data-ben]').textContent = `Sen: ${benim.dogru} doğru · ${benim.yanlis} yanlış`;
    setDoc(oyuncuRef(), { oda: odaId, uid: me.uid, ad: self.ad, avatar: self.avatar, takim: benimTakim(), dogru: benim.dogru, yanlis: benim.yanlis, guncel: Date.now() }).catch(err => console.warn('Cevap yazılamadı', err));
    setTimeout(() => { if (!bitti) yeniSoru(); }, ok ? 450 : 1200);
  }
  const benimTakim = () => oyuncular.find(p => p.uid === me.uid)?.takim || 'A';

  // ---------------- SONUÇ ----------------
  function bitir(kazanan, s) {
    if (bitti) return;
    bitti = true;
    cancelAnimationFrame(raf);
    s = s || skorlar(Date.now() - (oda?.baslangic || 0));
    root.querySelectorAll('[data-op]').forEach(b => { b.disabled = true; });
    if (oda && oda.durum === 'oyun') updateDoc(odaRef(odaId), { durum: 'bitti', kazanan }).catch(() => {});
    const takimim = benimTakim();
    const kazandim = kazanan === takimim;
    // kaybeden takım çamura düşer
    if (kazanan !== 'berabere') {
      const kaybeden = kazanan === 'A' ? 'B' : 'A';
      const rig = $('[data-rig]');
      if (rig) rig.style.transform = `translateX(${(kazanan === 'A' ? -1 : 1) * (ZONE + 40) / AW * 100}%)`;
      root.querySelectorAll(`.hl-team-${kaybeden} .hl-strain`).forEach((g, i) => setTimeout(() => g.classList.add(`hl-fall-${kaybeden}`), 250 + i * 90));
    }
    if (kazandim) konfeti();
    const baslik = kazanan === 'berabere' ? 'Berabere!' : `${TEAM[kazanan].ad} kazandı!`;
    $('[data-overlay]').innerHTML = `
      <div class="hl-result">
        <span class="mx-auto mb-2 w-14 h-14 rounded-2xl flex items-center justify-center" style="background:${kazanan === 'berabere' ? '#F1EEF8' : TEAM[kazanan].acik};color:${kazanan === 'berabere' ? '#2D2A4A' : TEAM[kazanan].koyu}">${icon(kazanan === 'berabere' ? 'hand' : 'trophy', 'w-7 h-7', 2.2)}</span>
        <p class="font-display text-3xl font-semibold text-ink leading-tight">${baslik}</p>
        <p class="text-sm font-bold text-muted mt-1">${kazanan === 'berabere' ? 'Halat ortada kaldı. Bir rövanş?' : kazandim ? 'Takımınla halatı kendi bölgene çektin. Harika!' : 'Bu sefer olmadı, bir dahakine halatı sıkı tut!'}</p>
        <div class="flex justify-center gap-3 mt-4 text-sm font-extrabold">
          <span class="px-3 py-1.5 rounded-full" style="background:${TEAM.A.acik};color:${TEAM.A.koyu}">Mor ${s.A}</span>
          <span class="px-3 py-1.5 rounded-full" style="background:${TEAM.B.acik};color:${TEAM.B.koyu}">Turuncu ${s.B}</span>
        </div>
        <p class="text-sm font-bold text-ink mt-3">Sen: ${benim.dogru} doğru, ${benim.yanlis} yanlış</p>
        <div class="flex flex-wrap justify-center gap-2 mt-4">
          <button type="button" class="btn btn-primary" data-act="katil">${icon('rotate-ccw', 'w-4 h-4', 2.5)} Tekrar oyna</button>
          <button type="button" class="btn btn-ghost" data-act="hub">Oyunlara dön</button>
        </div>
      </div>`;
    $('[data-qhead]').textContent = 'OYUN BİTTİ';
  }
  function konfeti() {
    const R = rng(Date.now() & 0xffff);
    const C = ['#6C5CE7', '#FF8A4C', '#FFC94D', '#3CC9A6', '#FF7EB3', '#4DB5F0'];
    $('[data-confetti]').innerHTML = Array.from({ length: 70 }, () => `<i style="left:${(R() * 100).toFixed(1)}%;background:${C[Math.floor(R() * C.length)]};--d:${(2 + R() * 2).toFixed(2)}s;--dl:${(R() * .8).toFixed(2)}s;--dx:${((R() - .5) * 160).toFixed(0)}px"></i>`).join('');
  }

  // ---------------- genel ----------------
  function temizle() {
    cancelAnimationFrame(raf);
    clearInterval(heartbeat); clearInterval(lobiTimer);
    unsubOda?.(); unsubOyuncu?.();
    unsubOda = unsubOyuncu = null;
    odaId = null; oda = null; oyuncular = []; sonCizim = '';
  }
  root.addEventListener('click', e => {
    const op = e.target.closest('[data-op]');
    if (op) { cevapla(op); return; }
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'katil') katil(false);
    else if (a === 'solo') katil(true);
    else if (a === 'hub') hub();
    else if (a === 'ayril') ayril();
    else if (a === 'degis') degis();
    else if (a === 'basla') baslat();
  });
  // klavye: 1-4 ile şık seç
  document.addEventListener('keydown', e => {
    if (ekran !== 'oyun' || root.closest('.hidden') || !/^[1-4]$/.test(e.key)) return;
    const b = root.querySelectorAll('[data-op]')[Number(e.key) - 1];
    if (b && !b.disabled) cevapla(b);
  });
  window.addEventListener('pagehide', () => { if (odaId && ekran === 'lobi') deleteDoc(oyuncuRef()).catch(() => {}); });

  hub();
  return {
    // Oyunlar görünümünden çıkınca lobide bekleme bitsin
    leave() { if (ekran === 'lobi') ayril(); },
    update(next) { Object.assign(me, next); self.avatar = me.avatar || null; if (ekran === 'hub') hub(); },
  };
}
