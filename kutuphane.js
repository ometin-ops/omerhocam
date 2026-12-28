// Öğrenci paneli > Kütüphane: sinematik, ortak bir çalışma salonu.
// Mekân seçilebilir: kütüphane salonu, nehirli köy ya da metropol (köy ve şehirde mevsim + gündüz/gece).
// Masaya oturan öğrencilerin avatarları sandalyelerde görünür; Raku her zaman orada ders çalışır.
// Firestore: kutuphane/{auth uid} = { ad, avatar, grade, ders, basladi, hedefDk, sonGorulme }
// (Belge kimliği e-posta değil uid: öğrencilerin telefon numaraları başkalarına görünmesin.)
import { ypGunluk } from './puan.js';
import { collection, doc, setDoc, deleteDoc, onSnapshot, orderBy, limit, query, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js";
import { icon } from './ikon.js';
import { avatarUrl, avatarHtml } from './avatar.js';
import { derslerOf } from './yazili-ortak.js';
import { THEMES, getTheme } from './tema.js';
import { PLACES, SKINS, SPOTS, PLACE_TEXT, SCENE_CSS, villageBack, villageFx, cityBack, cityFx, seasonFx, outdoorGrade } from './kutuphane-sahne.js';

const W = 1200, H = 760;
const STALE_MS = 5 * 60 * 1000;
const HEARTBEAT_MS = 2 * 60 * 1000;
const MIN_DK = 5, MAX_DK = 300;          // öğrenci süreyi kendi belirler (hedefDk 0 = süresiz)
const SURESIZ_TAVAN = 6 * 60 * 60000;     // süresiz oturum en fazla 6 saat açık kalır

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function rng(seed) { // mulberry32: sahne her açılışta aynı görünsün
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function hash(s) { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); }
const isoDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const kisaAd = name => { const p = String(name || '').trim().split(/\s+/).filter(Boolean); if (!p.length) return 'Öğrenci'; return p.length > 1 ? `${p[0]} ${p[p.length - 1][0].toLocaleUpperCase('tr-TR')}.` : p[0]; };
const dkOf = ms => Math.max(0, Math.floor(ms / 60000));
const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

// ------------------------------------------------------------------
// SAHNE (kuşbakışı): üstte raflı duvar ve pencereler, ahşap zemin, halı, masalar
// ------------------------------------------------------------------
const TABLES = [
  { x: 150, y: 250, w: 320, h: 66, seats: [230, 310, 390] },
  { x: 730, y: 250, w: 320, h: 66, seats: [810, 890, 970] },
  { x: 390, y: 446, w: 420, h: 72, seats: [470, 560, 760], raku: 662 },
  { x: 120, y: 620, w: 330, h: 66, seats: [200, 285, 370] },
  { x: 750, y: 620, w: 330, h: 66, seats: [830, 915, 1000] },
];
const SEATS = TABLES.flatMap((t, ti) => t.seats.map((x, si) => ({ x, y: t.y, t: ti, key: `${ti}-${si}` })));
const S = key => SEATS.find(s => s.key === key);
const ME_SEAT = S('2-1'); // Raku'nun hemen yanı her zaman senin
const SEAT_ORDER = ['2-0', '2-2', '0-1', '1-1', '3-1', '4-1', '0-0', '1-2', '0-2', '1-0', '3-0', '4-2', '3-2', '4-0'].map(S);
const SWEATERS = ['#7C6CF0', '#FF8A6B', '#3CC9A6', '#4DB5F0', '#FF7EB3', '#FFC94D', '#9B8CF5', '#5CC9B0'];

function injectStyles() {
  if (document.getElementById('kt-styles')) return;
  const st = document.createElement('style');
  st.id = 'kt-styles';
  st.textContent = `
  .kt-frame { position: relative; border-radius: 1.75rem; overflow: hidden; background: var(--kt-bg, #140B10); transition: background .4s; box-shadow: 0 30px 60px -30px rgba(30,16,40,.75); }
  .kt-scroll { overflow-x: auto; overflow-y: hidden; scrollbar-width: none; }
  .kt-scroll::-webkit-scrollbar { display: none; }
  .kt-cam { position: relative; min-width: 720px; aspect-ratio: ${W} / ${H}; }
  .kt-drift { position: absolute; inset: 0; }
  .kt-layer { position: absolute; inset: 0; width: 100%; height: 100%; }
  .kt-intro .kt-cam { animation: ktDescend 3s cubic-bezier(.2,.7,.2,1) both; }
  .kt-shade { position: absolute; inset: 0; z-index: 3; background: #07040A; opacity: 0; pointer-events: none; }
  .kt-intro .kt-shade { animation: ktShade 3s ease both; }
  @keyframes ktShade { from { opacity: .9; } 60% { opacity: .25; } to { opacity: 0; } }
  @keyframes ktDescend { from { transform: scale(1.6) rotate(-4deg); } to { transform: none; } }
  .kt-bar { position: absolute; left: 0; right: 0; height: 3.5%; background: #07040A; z-index: 4; pointer-events: none; }
  .kt-bar.top { top: 0; } .kt-bar.bot { bottom: 0; }
  .kt-intro .kt-bar { animation: ktBars 3.6s cubic-bezier(.6,0,.2,1) both; }
  @keyframes ktBars { from { height: 50%; } 30% { height: 15%; } 70% { height: 15%; } to { height: 3.5%; } }
  .kt-title { position: absolute; inset: 0; z-index: 5; display: flex; flex-direction: column; align-items: center; justify-content: center; pointer-events: none; opacity: 0; color: #FFE9C7; text-align: center; }
  .kt-intro .kt-title { animation: ktTitle 3.6s ease both; }
  @keyframes ktTitle { 0%,18% { opacity: 0; letter-spacing: .2em; } 38% { opacity: 1; } 72% { opacity: 1; } 100% { opacity: 0; letter-spacing: .62em; } }
  .kt-title b { font-family: 'Baloo 2', sans-serif; font-weight: 600; font-size: clamp(1.6rem, 4.4vw, 3.4rem); letter-spacing: .5em; text-indent: .5em; text-shadow: 0 0 30px rgba(255,190,110,.55); }
  .kt-title span { margin-top: .4rem; font-weight: 700; font-size: clamp(.75rem, 1.4vw, 1rem); letter-spacing: .18em; color: #E8C9A0; }
  .kt-hud { position: absolute; z-index: 6; display: inline-flex; align-items: center; gap: .45rem; padding: .38rem .8rem; border-radius: 9999px; font-size: .74rem; font-weight: 800;
    color: #FFF2DE; background: rgba(18,10,16,.72); border: 1px solid rgba(255,220,170,.18); }
  button.kt-hud { cursor: pointer; transition: background .15s; } button.kt-hud:hover { background: rgba(18,10,16,.8); }
  .kt-live { width: .5rem; height: .5rem; border-radius: 9999px; background: #FF5E5E; box-shadow: 0 0 0 0 rgba(255,94,94,.7); animation: ktLive 1.8s infinite; }
  @keyframes ktLive { 70% { box-shadow: 0 0 0 .45rem rgba(255,94,94,0); } 100% { box-shadow: 0 0 0 0 rgba(255,94,94,0); } }
  /* Kronometre */
  .kt-watch { position: absolute; z-index: 6; left: 50%; transform: translateX(-50%); bottom: calc(3.5% + .6rem); white-space: nowrap; display: flex; align-items: center; gap: .75rem; padding: .55rem .95rem .55rem .6rem; border-radius: 1.2rem;
    color: #FFF2DE; background: rgba(18,10,16,.78); border: 1px solid rgba(255,220,170,.2); }
  .kt-watch-ic { width: 2.4rem; height: 2.4rem; border-radius: .9rem; display: flex; align-items: center; justify-content: center; background: rgba(255,201,77,.16); color: #FFC94D; }
  .kt-watch.on .kt-watch-ic { animation: ktTickPulse 1s ease-in-out infinite; }
  @keyframes ktTickPulse { 50% { background: rgba(255,201,77,.32); } }
  .kt-watch b { display: block; font-family: 'Baloo 2', sans-serif; font-weight: 600; font-size: 1.45rem; line-height: 1; letter-spacing: .04em; font-variant-numeric: tabular-nums; }
  .kt-watch small { display: block; font-size: .66rem; font-weight: 800; color: #E8CDA6; margin-top: .2rem; }
  .kt-watch .kt-wbtn { margin-left: .3rem; padding: .45rem .8rem; border-radius: 9999px; font-size: .72rem; font-weight: 900; background: #FFC94D; color: #2D2A4A; }
  .kt-watch.on .kt-wbtn { background: rgba(255,255,255,.14); color: #FFF2DE; }
  /* Tam ekran */
  .kt-frame:fullscreen, .kt-frame.kt-full { border-radius: 0; width: 100vw; height: 100vh; display: flex; align-items: center; justify-content: center; }
  .kt-frame.kt-full { position: fixed; inset: 0; z-index: 80; height: 100dvh; }
  .kt-frame:fullscreen .kt-scroll, .kt-frame.kt-full .kt-scroll { width: 100%; height: 100%; overflow: auto; }
  .kt-frame:fullscreen .kt-scroll, .kt-frame.kt-full .kt-scroll { display: flex; align-items: center; justify-content: safe center; }
  .kt-frame:fullscreen .kt-cam, .kt-frame.kt-full .kt-cam { flex-shrink: 0; min-width: 720px; width: min(100vw, calc(100vh * ${W} / ${H})); height: auto; }
  .kt-tools { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; margin-bottom: .75rem; }
  .kt-tg { display: inline-flex; gap: .2rem; padding: .25rem; border-radius: 9999px; background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,.05); }
  .kt-tg button { display: inline-flex; align-items: center; gap: .35rem; height: 2.3rem; padding: 0 .85rem; border-radius: 9999px; font-weight: 800; font-size: .84rem; color: #64607F; transition: all .15s; }
  .kt-tg button:hover { color: var(--c, #2D2A4A); }
  .kt-tg button[aria-pressed="true"] { background: var(--c, #2D2A4A); color: #fff; }
  .kt-tg.sm button:not([aria-pressed="true"]) span { display: none; }
  @media (min-width: 1280px) { .kt-tg.sm button span { display: inline !important; } }
  ${SCENE_CSS}
  .kt-frame:fullscreen .kt-watch, .kt-frame.kt-full .kt-watch { bottom: calc(3.5% + 1.4rem); transform: translateX(-50%) scale(1.2); transform-origin: center bottom; }
  .kt-tok { transform-box: fill-box; transform-origin: 50% 100%; animation: ktBob 6s ease-in-out infinite; }
  @keyframes ktBob { 0%,100% { transform: translateY(0); } 40% { transform: translateY(2.5px); } 70% { transform: translateY(-1px); } }
  .kt-page { transform-box: fill-box; transform-origin: 0% 50%; animation: ktPage 8s ease-in-out infinite; }
  @keyframes ktPage { 0%,78% { transform: scaleX(1); opacity: 1; } 90% { transform: scaleX(-1); opacity: 1; } 91%,100% { transform: scaleX(-1); opacity: 0; } }
  .kt-steam { animation: ktSteam 3.8s ease-in-out infinite; }
  @keyframes ktSteam { from { transform: translateY(4px); opacity: 0; } 35% { opacity: .6; } to { transform: translateY(-18px); opacity: 0; } }
  .kt-flicker { animation: ktFlicker 5s steps(1) infinite; will-change: opacity; }
  @keyframes ktFlicker { 0%,100% { opacity: .95; } 12% { opacity: .8; } 14% { opacity: 1; } 47% { opacity: .9; } 49% { opacity: 1; } 80% { opacity: .86; } }
  .kt-ray { animation: ktRay 9s ease-in-out infinite; will-change: opacity; }
  @keyframes ktRay { 0%,100% { opacity: .6; } 50% { opacity: 1; } }
  .kt-dustbox { position: absolute; inset: 0; pointer-events: none; }
  .kt-dustbox i { position: absolute; width: var(--s, 3px); height: var(--s, 3px); border-radius: 50%; background: #FFE8C2;  animation: ktDust var(--d, 9s) linear var(--dl, 0s) infinite; will-change: transform, opacity; }
  @keyframes ktDust { 0% { transform: translate3d(0,0,0); opacity: 0; } 20% { opacity: .85; } 80% { opacity: .6; } 100% { transform: translate3d(var(--dx, 20px), 40px, 0); opacity: 0; } }
  .kt-me-ring { animation: ktGlow 2.6s ease-in-out infinite; }
  @keyframes ktGlow { 0%,100% { opacity: .5; } 50% { opacity: 1; } }
  .kt-arrive { animation: ktArrive .8s cubic-bezier(.3,1.5,.5,1) both; transform-box: fill-box; transform-origin: 50% 50%; }
  @keyframes ktArrive { from { transform: scale(.4); opacity: 0; } to { transform: none; opacity: 1; } }
  .kt-seg { padding: .55rem 1rem; border-radius: 9999px; font-weight: 800; font-size: .85rem; color: var(--ink); background: #fff; transition: all .15s; }
  .kt-dur { display: inline-flex; align-items: center; gap: .15rem; padding: .25rem; border-radius: 9999px; background: #fff; box-shadow: 0 1px 3px rgba(45,42,74,.08); transition: opacity .15s; }
  .kt-dur.is-off { opacity: .45; }
  .kt-dur button { width: 2.2rem; height: 2.2rem; border-radius: 9999px; display: flex; align-items: center; justify-content: center; color: var(--vurgu, #B5500B); background: var(--primary-50, #FFF1C7); }
  .kt-dur label { display: flex; align-items: baseline; gap: .2rem; padding: 0 .4rem; }
  .kt-dur input { width: 3.2rem; text-align: center; font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: 1.3rem; color: var(--ink); background: transparent; outline: none; -moz-appearance: textfield; }
  .kt-dur input::-webkit-outer-spin-button, .kt-dur input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
  .kt-dur span { font-size: .8rem; font-weight: 800; color: var(--muted); }
  .kt-seg[aria-pressed="true"] { background: var(--primary); color: var(--on, #2D2A4A); box-shadow: 0 8px 16px -10px rgba(222,150,0,.9); }
  @media (max-width: 767px) { .kt-wide { display: none !important; } .kt-watch { padding: .4rem .7rem .4rem .45rem; gap: .5rem; } .kt-watch b { font-size: 1.15rem; } .kt-watch-ic { width: 2rem; height: 2rem; } }
  @media (prefers-reduced-motion: reduce) {
    .kt-tok, .kt-page, .kt-steam, .kt-flicker, .kt-ray, .kt-dustbox i, .kt-intro .kt-shade, .kt-me-ring, .kt-arrive, .kt-intro .kt-cam, .kt-intro .kt-bar, .kt-intro .kt-title, .kt-live, .kt-watch-ic { animation: none !important; }
    .kt-dustbox i { opacity: .5; }
  }`;
  document.head.appendChild(st);
}

const SVG_OPEN = `<svg class="kt-layer" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"`;

// ---- Zemin katmanı (sabit) ----
function sceneBack() {
  const r = rng(7);
  const BOOKS = ['#7A2E3A', '#2F5D62', '#B9853C', '#2E3A6B', '#5E3B6B', '#8C4A2F', '#3F6B4A', '#A6533F', '#CFAE6E', '#44546A', '#6B2F4F', '#2D4F4A'];
  const pick = () => BOOKS[Math.floor(r() * BOOKS.length)];
  // Üst duvar rafı (önden, sırtlar görünür)
  const shelf = (x0, x1) => {
    let o = `<rect x="${x0}" y="6" width="${x1 - x0}" height="104" rx="4" fill="#26160F"/><rect x="${x0 + 8}" y="14" width="${x1 - x0 - 16}" height="90" fill="#140B08"/>`;
    for (const by of [58, 104]) {
      let x = x0 + 10;
      while (x < x1 - 16) {
        if (r() < .07) { x += 10 + r() * 16; continue; }
        const w = 7 + Math.round(r() * 7), h = 30 + Math.round(r() * 12);
        if (x + w > x1 - 10) break;
        o += `<rect x="${x}" y="${by - 4 - h}" width="${w}" height="${h}" rx="1" fill="${pick()}"/><rect x="${x}" y="${by - 4 - h + 6}" width="${w}" height="2" fill="#F3D9A4" opacity=".3"/>`;
        x += w + 1;
      }
      o += `<rect x="${x0 + 4}" y="${by - 4}" width="${x1 - x0 - 8}" height="6" fill="#4A2C1C"/>`;
    }
    return o;
  };
  // Yan raflar (üstten, kitap üstleri görünür)
  const side = x0 => {
    let o = `<rect x="${x0}" y="116" width="46" height="${H - 116}" fill="#26160F"/><rect x="${x0 + 5}" y="122" width="36" height="${H - 128}" fill="#140B08"/>`;
    let y = 126;
    while (y < H - 14) { const h = 5 + Math.round(r() * 6); o += `<rect x="${x0 + 8 + r() * 4}" y="${y}" width="${26 + r() * 4}" height="${h}" rx="1" fill="${pick()}"/>`; y += h + 1 + (r() < .08 ? 10 : 0); }
    return o;
  };
  const windowAt = x => `
    <path d="M${x} 104 V44 A42 42 0 0 1 ${x + 84} 44 V104 Z" fill="url(#ktSky)"/>
    <circle cx="${x + 42}" cy="96" r="22" fill="url(#ktSun)"/>
    <path d="M${x} 104 V44 A42 42 0 0 1 ${x + 84} 44 V104 M${x + 42} 4 V104 M${x} 70 H${x + 84}" fill="none" stroke="#3E2618" stroke-width="5"/>`;
  let planks = '';
  for (let y = 124; y < H; y += 26) {
    planks += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#2A170E" stroke-width="2" opacity=".55"/>`;
    let x = -r() * 160;
    while (x < W) { x += 110 + r() * 120; planks += `<line x1="${x.toFixed(0)}" y1="${y}" x2="${x.toFixed(0)}" y2="${y + 26}" stroke="#2A170E" stroke-width="2" opacity=".5"/>`; }
  }
  const plant = (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="34" fill="#000" opacity=".25" transform="translate(6 8)"/>
    <circle cx="${cx}" cy="${cy}" r="26" fill="#8A4E2E"/>
    ${[0, 60, 120, 180, 240, 300].map((a, i) => `<ellipse cx="${cx + Math.cos(a * Math.PI / 180) * 18}" cy="${cy + Math.sin(a * Math.PI / 180) * 18}" rx="18" ry="9" transform="rotate(${a} ${cx + Math.cos(a * Math.PI / 180) * 18} ${cy + Math.sin(a * Math.PI / 180) * 18})" fill="${i % 2 ? '#3F8A5A' : '#2F6B47'}"/>`).join('')}
    <circle cx="${cx}" cy="${cy}" r="9" fill="#4FA36C"/>`;
  return `
  ${SVG_OPEN} aria-hidden="true">
    <defs>
      <linearGradient id="ktSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A2160"/><stop offset=".5" stop-color="#B0507A"/><stop offset="1" stop-color="#FFB870"/></linearGradient>
      <radialGradient id="ktSun"><stop offset="0" stop-color="#FFF1C4"/><stop offset=".4" stop-color="#FFD58A" stop-opacity=".9"/><stop offset="1" stop-color="#FF9F6B" stop-opacity="0"/></radialGradient>
      <linearGradient id="ktFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5A3824"/><stop offset="1" stop-color="#3E2416"/></linearGradient>
      <linearGradient id="ktWallShadow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
      <pattern id="ktRugPat" width="28" height="28" patternUnits="userSpaceOnUse"><rect width="28" height="28" fill="#6E2432"/><path d="M14 4 L24 14 L14 24 L4 14 Z" fill="none" stroke="#9A3A48" stroke-width="2"/></pattern>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#ktFloor)"/>
    ${planks}
    <rect x="300" y="380" width="600" height="220" rx="10" fill="#C9A24A" opacity=".75"/>
    <rect x="308" y="388" width="584" height="204" rx="6" fill="url(#ktRugPat)"/>
    <rect x="330" y="410" width="540" height="160" rx="4" fill="none" stroke="#C9A24A" stroke-width="2" stroke-dasharray="6 6" opacity=".7"/>
    <rect x="0" y="0" width="${W}" height="116" fill="#2E1D22"/>
    ${shelf(54, 360)}${shelf(474, 726)}${shelf(840, 1146)}
    ${windowAt(372)}${windowAt(744)}
    <rect x="0" y="110" width="${W}" height="8" fill="#1E110A"/>
    <rect x="0" y="118" width="${W}" height="40" fill="url(#ktWallShadow)"/>
    ${side(0)}${side(W - 46)}
    ${plant(90, 700)}${plant(W - 90, 700)}${plant(90, 170)}${plant(W - 90, 170)}
  </svg>`;
}

// ---- Masalar, sandalyeler ve öğrenciler (dinamik, ressam sırasıyla) ----
let SKIN = SKINS.kutuphane; // seçili mekânın masa/sandalye kaplaması
function chairBack(x, y) { // masanın üst kenarındaki sandalye (üstten)
  return `<rect x="${x - 38}" y="${y - 92}" width="76" height="70" rx="16" fill="${SKIN.chair}"/><rect x="${x - 38}" y="${y - 92}" width="76" height="14" rx="7" fill="${SKIN.chairTop}"/>`;
}
function chairFront(x, y) { // masanın altına itilmiş sandalye
  return `<rect x="${x - 28}" y="${y - 10}" width="56" height="44" rx="11" fill="${SKIN.chair}"/><rect x="${x - 28}" y="${y + 24}" width="56" height="10" rx="5" fill="${SKIN.chairTop}"/>`;
}
function table(t) {
  const planks = SKIN.planks ? [1, 2, 3].map(i => `<line x1="${t.x + 4}" y1="${t.y + (t.h - 8) * i / 4}" x2="${t.x + t.w - 4}" y2="${t.y + (t.h - 8) * i / 4}" stroke="${SKIN.edge}" stroke-width="2" opacity=".45"/>`).join('') : '';
  return `<rect x="${t.x + 10}" y="${t.y + 14}" width="${t.w}" height="${t.h}" rx="10" fill="#000" opacity="${SKIN.shadow}"/>
    <rect x="${t.x}" y="${t.y}" width="${t.w}" height="${t.h}" rx="10" fill="url(#ktWood)"/>${planks}
    <rect x="${t.x}" y="${t.y + t.h - 8}" width="${t.w}" height="8" rx="4" fill="${SKIN.edge}"/>
    <rect x="${t.x + 6}" y="${t.y + 4}" width="${t.w - 12}" height="2" rx="1" fill="${SKIN.shine}" opacity=".5"/>`;
}
// Sade karakter: her avatar aynı boyda yuvarlak bir rozette durur (yüz ya da tam boy emoji fark etmez),
// altında düz renkli omuzlar. Raku'nun rozetiyle aynı dil.
const TINTS = { '#7C6CF0': '#ECE8FF', '#FF8A6B': '#FFE6DE', '#3CC9A6': '#DDF6EE', '#4DB5F0': '#DDF0FC', '#FF7EB3': '#FFE3EF', '#FFC94D': '#FFF1CC', '#9B8CF5': '#EEEAFF', '#5CC9B0': '#DDF5EF' };
function token(x, y, p, i, isMe, fresh) {
  const url = avatarUrl(p.avatar);
  const col = SWEATERS[hash(p.id) % SWEATERS.length];
  const inner = url
    ? `<image href="${esc(url)}" x="-29" y="-81" width="58" height="58" preserveAspectRatio="xMidYMid meet"/>`
    : `<text x="0" y="-40" text-anchor="middle" font-family="'Baloo 2', sans-serif" font-weight="700" font-size="34" fill="#6C5CE7">${esc((p.ad || '?')[0])}</text>`;
  return `<g transform="translate(${x} ${y})"><title>${esc(p.ad)} · ${esc(p.ders || 'Çalışıyor')}</title>
    <g class="${fresh ? 'kt-arrive' : ''}">
      ${isMe ? `<circle class="kt-me-ring" cx="0" cy="-52" r="47" fill="none" stroke="#B9AEFF" stroke-width="3.5"/>` : ''}
      <g class="kt-tok" style="animation-delay:-${(i * 1.3) % 6}s">
        <ellipse cx="0" cy="-8" rx="40" ry="20" fill="${col}"/>
        <circle cx="0" cy="-52" r="40" fill="${TINTS[col] || '#F4F1FF'}"/>
        ${inner}
        <circle cx="0" cy="-52" r="39" fill="none" stroke="${col}" stroke-width="3.5"/>
      </g>
    </g>
  </g>`;
}
function rakuToken(x, y) {
  // Raku: aynı sade dil, biraz daha büyük; başı yuvarlak bir çerçevede
  return `<g transform="translate(${x} ${y})"><title>Raku · her zaman burada</title>
    <defs><clipPath id="ktRakuClip"><circle cx="0" cy="-54" r="42"/></clipPath></defs>
    <g class="kt-tok">
      <ellipse cx="0" cy="-8" rx="46" ry="21" fill="#6C5CE7"/>
      <circle cx="0" cy="-52" r="45" fill="#FFE9C7"/>
      <g clip-path="url(#ktRakuClip)"><image href="/img/raku.webp" x="-72" y="-104" width="144" height="210" preserveAspectRatio="xMidYMid meet"/></g>
      <circle cx="0" cy="-52" r="44" fill="none" stroke="#FFC94D" stroke-width="3.5"/>
    </g>
  </g>`;
}
// Açık hava rozeti: masa/sandalye yok; ortası (x, y) olan yuvarlak avatar, altında isim kartı
function pin(x, y, p, i, isMe, fresh) {
  const url = avatarUrl(p.avatar);
  const col = SWEATERS[hash(p.id) % SWEATERS.length];
  const inner = url
    ? `<image href="${esc(url)}" x="-25" y="-25" width="50" height="50" preserveAspectRatio="xMidYMid meet"/>`
    : `<text x="0" y="11" text-anchor="middle" font-family="'Baloo 2', sans-serif" font-weight="700" font-size="30" fill="#6C5CE7">${esc((p.ad || '?')[0])}</text>`;
  return `<g transform="translate(${x} ${y})"><title>${esc(p.ad)} · ${esc(p.ders || 'Çalışıyor')}</title>
    <ellipse cx="7" cy="30" rx="30" ry="10" fill="#000" opacity=".22"/>
    <g class="${fresh ? 'kt-arrive' : ''}">
      ${isMe ? `<circle class="kt-me-ring" r="42" fill="none" stroke="#fff" stroke-width="4"/>` : ''}
      <g class="kt-tok" style="animation-delay:-${(i * 1.3) % 6}s">
        <circle r="34" fill="${TINTS[col] || '#F4F1FF'}" stroke="#fff" stroke-width="6"/>
        ${inner}
        <circle r="34" fill="none" stroke="${col}" stroke-width="3.5"/>
      </g>
    </g>
  </g>`;
}
function rakuPin(x, y) {
  return `<g transform="translate(${x} ${y})"><title>Raku · her zaman burada</title>
    <defs><clipPath id="ktRakuPin"><circle r="37"/></clipPath></defs>
    <ellipse cx="7" cy="34" rx="34" ry="11" fill="#000" opacity=".22"/>
    <g class="kt-tok">
      <circle r="40" fill="#FFE9C7" stroke="#fff" stroke-width="6"/>
      <g clip-path="url(#ktRakuPin)"><image href="/img/raku.webp" x="-64" y="-46" width="128" height="186" preserveAspectRatio="xMidYMid meet"/></g>
      <circle r="40" fill="none" stroke="#FFC94D" stroke-width="3.5"/>
    </g>
  </g>`;
}

function openBook(x, y, me, flip = false) {
  const c = me ? '#EEEAFF' : '#F6EBD6';
  return `<g transform="translate(${x} ${y + 8})">
    <rect x="-24" y="0" width="23" height="28" rx="2" fill="${c}"/><rect x="1" y="0" width="23" height="28" rx="2" fill="${c}"/>
    <line x1="0" y1="0" x2="0" y2="28" stroke="#B89A72" stroke-width="1.5"/>
    ${[7, 13, 19].map(yy => `<line x1="-19" y1="${yy}" x2="-6" y2="${yy}" stroke="#A8957A" stroke-width="1.2" opacity=".6"/><line x1="6" y1="${yy}" x2="19" y2="${yy}" stroke="#A8957A" stroke-width="1.2" opacity=".6"/>`).join('')}
    ${flip ? `<rect class="kt-page" x="1" y="0" width="23" height="28" rx="2" fill="#FFF8EA"/>` : ''}
  </g>`;
}
function card(x, y, title, sub, me, attrs = '') {
  return `<g transform="translate(${x} ${y + 37})">
    <rect x="-52" y="0" width="104" height="32" rx="9" fill="${me ? '#6C5CE7' : 'rgba(28,16,10,.62)'}"/>
    <text x="0" y="13.5" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="12.5" fill="#FFF1DA">${esc(title)}</text>
    <text x="0" y="26" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="700" font-size="10" fill="${me ? '#E7E2FF' : '#E8CDA6'}" ${attrs}>${esc(sub)}</text>
  </g>`;
}
function bookStack(x, y) {
  return `<g transform="translate(${x} ${y + 14})" opacity=".9"><rect x="-16" y="0" width="30" height="20" rx="2" fill="#2F5D62"/><rect x="-12" y="3" width="30" height="18" rx="2" fill="#7A2E3A"/></g>`;
}
function rakuDesk(x, y) {
  return `${openBook(x, y, false, true)}
    <g transform="translate(${x - 52} ${y + 22})"><circle r="11" fill="#E86A5A"/><circle r="7.5" fill="#5A2A1A"/><rect x="9" y="-3" width="7" height="6" rx="3" fill="#E86A5A"/>
      <path class="kt-steam" d="M-2 -10 q-5 -6 0 -12 q5 -6 0 -12" fill="none" stroke="#FFF" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/></g>
    <g transform="translate(${x + 56} ${y + 22})"><rect x="-16" y="-8" width="32" height="16" rx="8" fill="#1F6B4A"/><rect x="-14" y="-6" width="28" height="4" rx="2" fill="#5FBF8F" opacity=".6"/></g>
    ${card(x, y, 'Raku', 'Hep burada', false)}`;
}

// ---- Işık ve sinema efektleri ----
// Performans: animasyonlu her şey kendi katmanında, sadece opacity/transform ile oynar (SVG yeniden çizilmez).
function fxRays() {
  const shaft = x => `<polygon points="${x},110 ${x + 84},110 ${x + 330},${H} ${x + 150},${H}" fill="url(#ktRay)"/>`;
  return `<svg class="kt-layer kt-ray" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style="pointer-events:none">
    <defs><linearGradient id="ktRay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFC98A" stop-opacity=".4"/><stop offset="1" stop-color="#FFC98A" stop-opacity="0"/></linearGradient></defs>
    ${shaft(372)}${shaft(744)}
  </svg>`;
}
function fxPools() {
  const pool = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#ktPool)"/>`;
  return `<svg class="kt-layer kt-flicker" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style="pointer-events:none">
    <defs><radialGradient id="ktPool"><stop offset="0" stop-color="#FFD48A" stop-opacity=".38"/><stop offset=".5" stop-color="#FFB060" stop-opacity=".1"/><stop offset="1" stop-color="#FFB060" stop-opacity="0"/></radialGradient></defs>
    ${TABLES.map(t => pool(t.x + t.w / 2, t.y + t.h / 2, t.w * .62, 90)).join('')}
    ${pool(718, 470, 110, 70)}
  </svg>`;
}
function fxDust() {
  const r = rng(42);
  let out = '';
  for (let i = 0; i < 22; i++) {
    const shaft = i % 2 ? 372 : 744, x = shaft + 30 + r() * 230, y = 140 + r() * 520;
    out += `<i style="left:${(x / W * 100).toFixed(2)}%;top:${(y / H * 100).toFixed(2)}%;--d:${(8 + r() * 8).toFixed(1)}s;--dl:-${(r() * 12).toFixed(1)}s;--dx:${(10 + r() * 30).toFixed(0)}px;--s:${(2 + r() * 2.5).toFixed(1)}px"></i>`;
  }
  return `<div class="kt-dustbox" aria-hidden="true">${out}</div>`;
}
function fxGrade() {
  return `${SVG_OPEN} aria-hidden="true" style="pointer-events:none">
    <defs>
      <radialGradient id="ktVig" cx=".5" cy=".5" r=".72"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#07030A" stop-opacity=".8"/></radialGradient>
      <linearGradient id="ktGrade" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF9C5A" stop-opacity=".14"/><stop offset=".55" stop-color="#FF9C5A" stop-opacity="0"/><stop offset="1" stop-color="#3B2A8A" stop-opacity=".22"/></linearGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#ktGrade)"/>
    <rect width="${W}" height="${H}" fill="url(#ktVig)"/>
  </svg>`;
}

// ------------------------------------------------------------------
// MONTAJ
// ------------------------------------------------------------------
export function mountKutuphane({ root, db, me, onCount }) {
  injectStyles();
  const dersler = [...derslerOf(me.grade), 'Genel tekrar'];
  const SKEY = `kt-oturum-${me.uid}`;
  const dayKey = () => `kt-dk-${me.uid}-${isoDay()}`;
  const todayMin = () => Number(localStorage.getItem(dayKey()) || 0);
  const addToday = n => { if (n > 0) localStorage.setItem(dayKey(), String(todayMin() + n)); };

  let others = [];           // Firestore'dan gelen (ben hariç) aktif öğrenciler
  let oturum = null;         // { basladi, hedefDk, ders }
  try { oturum = JSON.parse(localStorage.getItem(SKEY) || 'null'); } catch { oturum = null; }
  if (oturum && oturum.hedefDk > 0 && Date.now() > oturum.basladi + oturum.hedefDk * 60000) {
    addToday(oturum.hedefDk); localStorage.removeItem(SKEY); oturum = null;
  } else if (oturum && !oturum.hedefDk && Date.now() - oturum.basladi > SURESIZ_TAVAN) {
    addToday(SURESIZ_TAVAN / 60000); localStorage.removeItem(SKEY); oturum = null;
  }
  let secDers = dersler.includes('Matematik') ? 'Matematik' : dersler[0];
  let secDk = Number(localStorage.getItem('kt-sure')) || 30;
  let suresiz = localStorage.getItem('kt-suresiz') === '1';
  let sonBitis = null;       // yeni biten tur (tebrik kartı)
  let lastSig = null;
  const seen = new Set();
  let heartbeat = null, ticker = null, rulesWarned = false;
  const pref = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
  const setPref = (k, v) => { try { localStorage.setItem(k, v); } catch { /* gizli sekme */ } };
  let place = PLACES.some(p => p.key === pref('kt-mekan')) ? pref('kt-mekan') : 'kutuphane';
  let season = THEMES.some(t => t.key === pref('kt-mevsim')) ? pref('kt-mevsim') : getTheme();
  const hourNight = () => { const h = new Date().getHours(); return h < 7 || h >= 19; };
  let night = pref('kt-gece') === '1' ? true : pref('kt-gece') === '0' ? false : hourNight();

  root.innerHTML = `
    <div class="flex flex-wrap items-end justify-between gap-3 mb-4">
      <div>
        <h2 class="sec-title"><b>Kütüphane</b> <span>birlikte çalışalım</span></h2>
        <p class="text-sm font-semibold text-muted mt-0.5">Masaya otur, sayacını başlat. Arkadaşların seni masada görsün.</p>
      </div>
      <span class="pill t-sun">${icon('flame', 'w-3.5 h-3.5', 2.5)} Bugün <span data-today>0</span> dk</span>
    </div>

    <div class="kt-tools" data-tools></div>

    <div class="kt-frame mb-5" data-frame>
      <div class="kt-scroll" data-scroll>
        <div class="kt-cam">
          <div class="kt-drift">
            <div class="kt-layer" data-bg></div>
            ${SVG_OPEN} data-scene><defs><linearGradient id="ktWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B07448"/><stop offset="1" stop-color="#8A5636"/></linearGradient></defs><g data-g></g></svg>
            <div class="kt-layer" data-fx style="pointer-events:none"></div>
          </div>
        </div>
      </div>
      <div class="kt-shade"></div>
      <div class="kt-bar top"></div><div class="kt-bar bot"></div>
      <div class="kt-title" aria-hidden="true"><b data-title>KÜTÜPHANE</b><span data-title-sub>Raku seni bekliyordu</span></div>
      <span class="kt-hud" style="left:1rem; top:calc(5% + .6rem)"><span class="kt-live"></span><span data-hud>Raku çalışıyor</span></span>
      <span class="kt-hud kt-wide" style="right:3.9rem; top:calc(5% + .6rem)"><span data-place-ic>${icon('library', 'w-3.5 h-3.5', 2.4)}</span> <span data-place-hud>Sessiz çalışma salonu</span></span>
      <button type="button" class="kt-hud !p-2" data-full style="right:1rem; top:calc(5% + .45rem)" aria-label="Tam ekran"></button>
      <span class="kt-hud hidden" data-more style="right:1rem; bottom:calc(5% + .7rem)"></span>
      <div class="kt-watch" data-watch role="group" aria-label="Kronometre">
        <span class="kt-watch-ic">${icon('timer', 'w-5 h-5', 2.4)}</span>
        <span><b data-sw role="timer" aria-live="off">00:00:00</b><small data-sw-sub>Bugün 0 dk</small></span>
        <button type="button" class="kt-wbtn" data-sw-btn>Masaya otur</button>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,320px)] gap-4">
      <div class="card p-5 sm:p-6" data-panel></div>
      <div class="card p-5">
        <div class="flex items-center justify-between mb-3">
          <h3 class="sec-title !text-lg"><b>Salondakiler</b></h3>
          <span class="pill t-violet" data-count>1</span>
        </div>
        <ul class="space-y-2" data-list></ul>
        <p class="hidden mt-3 rounded-xl bg-[#FFF5DA] text-[#8A6100] text-xs font-bold px-3 py-2" data-err></p>
      </div>
    </div>`;
  const $ = s => root.querySelector(s) || document.querySelector(`.kt-frame ${s}`) || document.querySelector(s);

  // ---- Mekân, mevsim, gündüz/gece ----
  function paintTools() {
    const outdoor = place !== 'kutuphane';
    const btn = (attr, val, on, ic, label, color) => `<button type="button" ${attr}="${val}" aria-pressed="${on}" style="--c:${color}" title="${label}">${icon(ic, 'w-4 h-4', 2.4)}<span>${label}</span></button>`;
    $('[data-tools]').innerHTML = `
      <div class="kt-tg" role="group" aria-label="Mekân">${PLACES.map(p => btn('data-place', p.key, p.key === place, p.icon, p.label, '#2D2A4A')).join('')}</div>
      ${outdoor ? `
        <div class="kt-tg sm" role="group" aria-label="Mevsim">${THEMES.map(t => btn('data-season', t.key, t.key === season, t.icon, t.label, t.color)).join('')}</div>
        <div class="kt-tg" role="group" aria-label="Gündüz ya da gece">${btn('data-night', '0', !night, 'sun', 'Gündüz', '#F5A524')}${btn('data-night', '1', night, 'moon', 'Gece', '#4C4FA8')}</div>` : ''}`;
  }
  function paintPlace() {
    SKIN = SKINS[place];
    const fr = $('[data-frame]');
    fr.style.setProperty('--kt-bg', night && place !== 'kutuphane' ? '#0B1030' : SKIN.frame);
    const stops = fr.querySelectorAll('#ktWood stop');
    stops[0]?.setAttribute('stop-color', SKIN.wood[0]); stops[1]?.setAttribute('stop-color', SKIN.wood[1]);
    let bg, fx;
    if (place === 'koy') {
      bg = villageBack(season, night) + villageFx(season, night);
      fx = seasonFx(season, night, place) + outdoorGrade(night);
    } else if (place === 'sehir') {
      bg = cityBack(season, night) + cityFx(season, night);
      fx = seasonFx(season, night, place) + outdoorGrade(night);
    } else {
      bg = sceneBack();
      fx = fxPools() + fxRays() + fxDust() + fxGrade();
    }
    fr.querySelector('[data-bg]').innerHTML = bg;
    fr.querySelector('[data-fx]').innerHTML = fx;
    const tx = PLACE_TEXT[place];
    fr.querySelector('[data-title]').textContent = tx.title;
    fr.querySelector('[data-title-sub]').textContent = tx.sub;
    fr.querySelector('[data-place-hud]').textContent = tx.hud;
    fr.querySelector('[data-place-ic]').innerHTML = icon(PLACES.find(p => p.key === place).icon, 'w-3.5 h-3.5', 2.4);
    lastSig = null;
    paintTools();
  }

  // ---- Firestore ----
  const myRef = () => doc(db, 'kutuphane', me.uid);
  const writeMe = async () => {
    if (!oturum) return;
    try {
      await setDoc(myRef(), { ad: kisaAd(me.name), avatar: me.avatar || null, grade: me.grade || '', ders: oturum.ders, basladi: oturum.basladi, hedefDk: oturum.hedefDk, sonGorulme: serverTimestamp() });
    } catch (err) { warnRules(err); }
  };
  const removeMe = () => deleteDoc(myRef()).catch(() => {});
  function warnRules(err) {
    console.warn('Kütüphane yazılamadı', err?.message);
    if (rulesWarned) return; rulesWarned = true;
    const e = $('[data-err]');
    e.textContent = 'Masan şimdilik sadece sende görünüyor; arkadaşlarının görmesi için kütüphane izinleri güncellenmeli.';
    e.classList.remove('hidden');
  }
  // Yalnızca kütüphane sekmesi açıkken dinlenir ve en son görülen 60 kişiyle sınırlıdır (kalabalıkta okuma sayısı patlamasın)
  let birak = null;
  const dinle = () => { birak ||= onSnapshot(query(collection(db, 'kutuphane'), orderBy('sonGorulme', 'desc'), limit(60)), snap => {
    const now = Date.now();
    others = snap.docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }))
      .filter(p => p.id !== me.uid)
      .filter(p => {
        const seenAt = p.sonGorulme?.toMillis?.() ?? p.basladi ?? 0;
        const bitis = p.hedefDk ? p.basladi + p.hedefDk * 60000 : (p.basladi || 0) + SURESIZ_TAVAN;
        return now - seenAt < STALE_MS && now < bitis + 60000;
      })
      .sort((a, b) => (a.basladi || 0) - (b.basladi || 0));
    render();
  }, err => { birak = null; console.warn('Kütüphane okunamadı', err.message); warnRules(err); }); };

  // ---- Oturum ----
  function start() {
    const inp = root.querySelector('[data-dk-in]'); if (inp && !suresiz) setDk(inp.value);
    oturum = { basladi: Date.now(), hedefDk: suresiz ? 0 : secDk, ders: secDers };
    sonBitis = null;
    localStorage.setItem(SKEY, JSON.stringify(oturum));
    writeMe();
    startTimers();
    render();
    if (window.toast) toast.success(suresiz ? 'Çalışmaya başladın. Süre sınırı yok, istediğinde kalk.' : `Çalışmaya başladın. ${secDk} dakika boyunca odak zamanı!`);
  }
  function stop(completed) {
    if (!oturum) return;
    const dk = completed ? oturum.hedefDk : dkOf(Date.now() - oturum.basladi);
    addToday(dk);
    if (dk >= 5) ypGunluk('k', 6, Math.min(40, dk), `Kütüphanede ${dk} dk çalıştın`, { dk });
    if (completed) sonBitis = { dk, ders: oturum.ders };
    oturum = null;
    localStorage.removeItem(SKEY);
    removeMe();
    stopTimers();
    render();
    if (!completed && window.toast) toast.success(dk ? `${dk} dakika çalıştın. Yine bekleriz!` : 'Masadan kalktın.');
  }
  function startTimers() {
    stopTimers();
    heartbeat = setInterval(writeMe, HEARTBEAT_MS);
    ticker = setInterval(tick, 1000);
    tick();
  }
  function stopTimers() { clearInterval(heartbeat); clearInterval(ticker); heartbeat = ticker = null; }
  const hhmmss = ms => { const t = Math.max(0, Math.floor(ms / 1000)); return [Math.floor(t / 3600), Math.floor(t / 60) % 60, t % 60].map(n => String(n).padStart(2, '0')).join(':'); };
  function paintWatch() {
    const w = $('[data-watch]');
    const gecen = oturum ? Date.now() - oturum.basladi : 0;
    w.classList.toggle('on', !!oturum);
    $('[data-sw]').textContent = hhmmss(gecen);
    $('[data-sw-sub]').textContent = oturum ? `${oturum.ders} · bugün ${todayMin() + dkOf(gecen)} dk` : `Bugün ${todayMin()} dk çalıştın`;
    $('[data-sw-btn]').textContent = oturum ? 'Kalk' : 'Masaya otur';
  }
  function tick() {
    paintWatch();
    if (!oturum) return;
    const gecen = Date.now() - oturum.basladi;
    const t = $('[data-time]');
    const ring = $('[data-ring]');
    const C = 2 * Math.PI * 52;
    if (!oturum.hedefDk) { // süresiz: ileri sayar, halka her saat başı dolar
      if (gecen > SURESIZ_TAVAN) { stop(false); return; }
      if (t) t.textContent = gecen >= 3600000 ? hhmmss(gecen) : mmss(gecen);
      if (ring) ring.style.strokeDashoffset = String(C * (1 - (gecen % 3600000) / 3600000));
    } else {
      const kalan = oturum.basladi + oturum.hedefDk * 60000 - Date.now();
      if (kalan <= 0) { stop(true); if (window.toast) toast.success('Tur tamamlandı! Harika odaklandın.'); return; }
      if (t) t.textContent = kalan >= 3600000 ? hhmmss(kalan) : mmss(kalan);
      if (ring) ring.style.strokeDashoffset = String(C * (kalan / (oturum.hedefDk * 60000)));
    }
    if (Date.now() % 20000 < 1000) updateMins();
  }
  window.addEventListener('pagehide', () => { if (oturum) removeMe(); });
  window.addEventListener('pageshow', e => { if (e.persisted && oturum) writeMe(); });

  // ---- Çizim ----
  const capacity = () => (place === 'kutuphane' ? SEAT_ORDER.length : Math.min(SEAT_ORDER.length, SPOTS[place].others.length));
  function seating() {
    const list = [];
    if (oturum) list.push({ seat: ME_SEAT, p: { id: me.uid, ad: kisaAd(me.name), avatar: me.avatar, ders: oturum.ders, basladi: oturum.basladi }, me: true });
    others.slice(0, capacity()).forEach((p, i) => list.push({ seat: SEAT_ORDER[i], p, me: false }));
    return list;
  }
  function render() {
    const sat = seating();
    const sig = place + '#' + sat.map(x => `${x.p.id}:${x.p.avatar}:${x.p.ders}`).join('|');
    if (sig !== lastSig) { lastSig = sig; paintScene(sat); }
    updateMins();
    const n = sat.length;
    $('[data-hud]').textContent = n ? `${n} kişi + Raku çalışıyor` : 'Raku çalışıyor · masalar boş';
    $('[data-count]').textContent = `${n + 1} kişi`;
    const more = others.length - capacity();
    $('[data-more]').classList.toggle('hidden', more <= 0);
    if (more > 0) $('[data-more]').textContent = `+${more} kişi daha çalışıyor`;
    $('[data-today]').textContent = todayMin() + (oturum ? dkOf(Date.now() - oturum.basladi) : 0);
    paintList(sat);
    paintPanel();
    paintWatch();
    onCount?.(n);
  }
  function paintScene(sat) {
    if (place !== 'kutuphane') return paintOutdoor(sat);
    const at = new Map(sat.map(x => [x.seat.key, x]));
    const fresh = id => { const f = !seen.has(id); seen.add(id); return f; };
    let i = 0;
    const out = TABLES.map((t, ti) => {
      const seats = SEATS.filter(s => s.t === ti);
      const front = seats.map(s => chairFront(s.x, t.y + t.h)).join('') + (t.raku ? chairFront(t.raku, t.y + t.h) : '');
      const backs = seats.map(s => {
        const x = at.get(s.key);
        return chairBack(s.x, t.y) + (x ? token(s.x, t.y, x.p, i++, x.me, fresh(x.p.id)) : '');
      }).join('') + (t.raku ? chairBack(t.raku, t.y) + rakuToken(t.raku, t.y) : '');
      const props = seats.map(s => {
        const x = at.get(s.key);
        if (!x) return bookStack(s.x, t.y);
        return openBook(s.x, t.y, x.me) + card(s.x, t.y, x.me ? 'Sen' : x.p.ad, x.p.ders || '', x.me, `data-mins="${x.p.basladi || 0}" data-ders="${esc(x.p.ders || '')}"`);
      }).join('') + (t.raku ? rakuDesk(t.raku, t.y) : '');
      return front + backs + table(t) + props;
    }).join('');
    $('[data-scene] [data-g]').innerHTML = out;
  }
  function paintOutdoor(sat) {
    const sp = SPOTS[place];
    const fresh = id => { const f = !seen.has(id); seen.add(id); return f; };
    const placed = sat.map((x, i) => ({ ...x, at: x.me ? sp.me : sp.others[sat.filter(y => !y.me).indexOf(x)] })).filter(x => x.at);
    // yukarıdakiler önce çizilsin (aşağıdakinin kartı üstte kalsın)
    const items = [...placed.map((x, i) => ({ y: x.at[1], svg: pin(x.at[0], x.at[1], x.p, i, x.me, fresh(x.p.id)) + card(x.at[0], x.at[1] + 5, x.me ? 'Sen' : x.p.ad, x.p.ders || '', x.me, `data-mins="${x.p.basladi || 0}" data-ders="${esc(x.p.ders || '')}"`) })),
      { y: sp.raku[1], svg: rakuPin(sp.raku[0], sp.raku[1]) + card(sp.raku[0], sp.raku[1] + 5, 'Raku', 'Hep burada', false) }];
    $('[data-scene] [data-g]').innerHTML = items.sort((a, b) => a.y - b.y).map(x => x.svg).join('');
  }
  function updateMins() {
    const now = Date.now();
    root.ownerDocument.querySelectorAll('.kt-frame [data-mins]').forEach(el => {
      const b = Number(el.dataset.mins);
      el.textContent = `${el.dataset.ders.length > 9 ? el.dataset.ders.slice(0, 8) + '…' : el.dataset.ders}${b ? ` · ${dkOf(now - b)} dk` : ''}`;
    });
  }
  function paintList(sat) {
    const now = Date.now();
    const rows = [
      `<li class="flex items-center gap-3 p-2 rounded-2xl bg-[var(--shell)]">
        <span class="w-10 h-10 rounded-xl overflow-hidden bg-[#2A1D3A] shrink-0"><img src="/img/raku.webp" alt="" class="w-full h-full object-cover object-top"></span>
        <span class="flex-1 min-w-0"><span class="block font-extrabold leading-tight">Raku</span><span class="block text-xs font-bold text-muted">Her zaman burada · kitap okuyor</span></span>
      </li>`,
      ...sat.map(x => `
        <li class="flex items-center gap-3 p-2 rounded-2xl ${x.me ? 'bg-[var(--primary-50)]' : ''}">
          ${avatarHtml(x.p.avatar, x.p.ad, 'w-10 h-10 text-sm', '!rounded-xl')}
          <span class="flex-1 min-w-0"><span class="block font-extrabold leading-tight truncate">${esc(x.p.ad)}${x.me ? ' <span class="text-[var(--vurgu,#B5500B)]">(sen)</span>' : ''}</span>
            <span class="block text-xs font-bold text-muted truncate">${esc(x.p.ders || '')} · ${dkOf(now - (x.p.basladi || now))} dk</span></span>
          <span class="w-2 h-2 rounded-full bg-[var(--mint)] shrink-0" title="Çalışıyor"></span>
        </li>`),
    ];
    if (!sat.length) rows.push(`<li class="text-sm font-semibold text-muted px-2 pt-1">Şu an masada kimse yok. İlk oturan sen ol!</li>`);
    $('[data-list]').innerHTML = rows.join('');
  }
  function paintPanel() {
    const panel = $('[data-panel]');
    if (oturum) {
      const C = 2 * Math.PI * 52;
      if (panel.dataset.mode === 'run') return; // sayaç tick() ile güncelleniyor
      panel.dataset.mode = 'run';
      panel.innerHTML = `
        <div class="flex flex-col sm:flex-row items-center gap-6">
          <div class="relative w-36 h-36 shrink-0">
            <svg viewBox="0 0 120 120" class="w-full h-full -rotate-90" aria-hidden="true">
              <circle cx="60" cy="60" r="52" fill="none" stroke="#F1EEF8" stroke-width="10"/>
              <circle data-ring cx="60" cy="60" r="52" fill="none" stroke="var(--primary)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="0" style="transition: stroke-dashoffset 1s linear"/>
            </svg>
            <div class="absolute inset-0 flex flex-col items-center justify-center">
              <span data-time class="font-display text-3xl font-semibold text-ink tabular-nums" role="timer" aria-live="off">--:--</span>
              <span class="text-[11px] font-extrabold uppercase tracking-wider text-muted">${oturum.hedefDk ? 'kalan' : 'geçen'}</span>
            </div>
          </div>
          <div class="flex-1 text-center sm:text-left">
            <p class="text-xs font-extrabold uppercase tracking-wider text-muted">Masadasın</p>
            <p class="font-display text-2xl font-semibold text-ink leading-tight mt-1">${esc(oturum.ders)}</p>
            <p class="text-sm font-semibold text-muted mt-1">${oturum.hedefDk ? `${oturum.hedefDk} dakikalık odak turu.` : 'Süresiz çalışma: istediğin zaman kalkabilirsin.'} Telefonu bırak, Raku da seninle çalışıyor.</p>
            <button type="button" data-stop class="btn btn-ghost mt-4">${icon('log-out', 'w-4 h-4', 2.5)} Masadan kalk</button>
          </div>
        </div>`;
      tick();
      return;
    }
    panel.dataset.mode = 'idle';
    panel.innerHTML = `
      ${sonBitis ? `<div class="flex items-center gap-3 rounded-2xl bg-[#E4F8EF] px-4 py-3 mb-5">
          <span class="tile t-mint w-11 h-11 shrink-0">${icon('trophy', 'w-5 h-5', 2.2)}</span>
          <p class="font-bold text-ink text-sm">Tebrikler! <b>${sonBitis.dk} dakika</b> ${esc(sonBitis.ders)} çalıştın. Raku seninle gurur duyuyor. Bir tur daha?</p>
        </div>` : ''}
      <p class="font-display text-xl font-semibold text-ink mb-4">Masaya otur</p>
      <label class="block text-sm font-bold text-slate-700 mb-1.5" for="kt-ders">Ne çalışacaksın?</label>
      <select id="kt-ders" class="field mb-4">${dersler.map(d => `<option ${d === secDers ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select>
      <p class="block text-sm font-bold text-slate-700 mb-1.5">Ne kadar çalışacaksın?</p>
      <div class="flex flex-wrap items-center gap-2 mb-5">
        <div class="kt-dur ${suresiz ? 'is-off' : ''}" role="group" aria-label="Süre (dakika)">
          <button type="button" data-step="-5" aria-label="5 dakika azalt">${icon('chevron-left', 'w-4 h-4', 2.6)}</button>
          <label><input type="number" inputmode="numeric" min="${MIN_DK}" max="${MAX_DK}" step="5" value="${secDk}" data-dk-in aria-label="Dakika"><span>dk</span></label>
          <button type="button" data-step="5" aria-label="5 dakika artır">${icon('chevron-right', 'w-4 h-4', 2.6)}</button>
        </div>
        <button type="button" class="kt-seg shadow-sm inline-flex items-center gap-1.5" data-suresiz aria-pressed="${suresiz}">${icon('infinity', 'w-4 h-4', 2.4)} Süresiz</button>
      </div>
      <button type="button" data-start class="btn btn-primary w-full sm:w-auto !px-8">${icon('book-open', 'w-5 h-5', 2.4)} Masaya otur</button>`;
  }

  const onClick = e => {
    const pl = e.target.closest('[data-place]');
    if (pl) { if (pl.dataset.place !== place) { place = pl.dataset.place; setPref('kt-mekan', place); paintPlace(); render(); replay(); } return; }
    const se = e.target.closest('[data-season]');
    if (se) { season = se.dataset.season; setPref('kt-mevsim', season); paintPlace(); render(); return; }
    const ni = e.target.closest('[data-night]');
    if (ni) { night = ni.dataset.night === '1'; setPref('kt-gece', night ? '1' : '0'); paintPlace(); render(); return; }
    const st = e.target.closest('[data-step]');
    if (st) { setDk(secDk + Number(st.dataset.step)); suresiz = false; syncDur(); return; }
    if (e.target.closest('[data-suresiz]')) { suresiz = !suresiz; syncDur(); return; }
    if (e.target.closest('[data-dk-in]') && suresiz) { suresiz = false; syncDur(); }
    if (e.target.closest('[data-start]')) { start(); return; }
    if (e.target.closest('[data-sw-btn]')) { oturum ? stop(false) : start(); return; }
    if (e.target.closest('[data-full]')) { toggleFull(); return; }
    if (e.target.closest('[data-stop]')) { stop(false); }
  };
  root.addEventListener('click', e => { if (!e.target.closest('.kt-frame')) onClick(e); });
  $('[data-frame]').addEventListener('click', onClick);
  root.addEventListener('change', e => {
    if (e.target.id === 'kt-ders') secDers = e.target.value;
    if (e.target.matches('[data-dk-in]')) { setDk(Number(e.target.value)); }
  });
  function setDk(v) {
    secDk = Math.min(MAX_DK, Math.max(MIN_DK, Math.round(Number(v) || 30)));
    localStorage.setItem('kt-sure', String(secDk));
    const inp = root.querySelector('[data-dk-in]'); if (inp) inp.value = secDk;
  }
  function syncDur() {
    localStorage.setItem('kt-suresiz', suresiz ? '1' : '0');
    root.querySelector('.kt-dur')?.classList.toggle('is-off', suresiz);
    root.querySelector('[data-suresiz]')?.setAttribute('aria-pressed', suresiz);
  }

  // ---- Tam ekran (iPhone'da Fullscreen API yok: sabit katmanla taklit edilir) ----
  const frame = $('[data-frame]');
  const MAX = '<svg viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>';
  const MIN = '<svg viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/></svg>';
  const isFull = () => document.fullscreenElement === frame || frame.classList.contains('kt-full');
  function syncFull() {
    const on = isFull();
    const b = $('[data-full]');
    b.innerHTML = on ? MIN : MAX;
    b.setAttribute('aria-label', on ? 'Tam ekrandan çık' : 'Tam ekran');
    document.body.style.overflow = frame.classList.contains('kt-full') ? 'hidden' : '';
  }
  // Yedek mod: sahne geçici olarak <body>'ye taşınır (üst öğelerdeki transform "fixed"i bozmasın)
  const holder = document.createComment('kutuphane');
  function fakeFull(on) {
    if (on && !frame.classList.contains('kt-full')) { frame.before(holder); document.body.appendChild(frame); frame.classList.add('kt-full'); }
    if (!on && frame.classList.contains('kt-full')) { frame.classList.remove('kt-full'); holder.replaceWith(frame); }
    syncFull();
  }
  async function toggleFull() {
    if (isFull()) {
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
      fakeFull(false);
    } else if (frame.requestFullscreen) {
      try { await frame.requestFullscreen(); } catch { fakeFull(true); }
    } else fakeFull(true);
    syncFull();
  }
  document.addEventListener('fullscreenchange', syncFull);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && frame.classList.contains('kt-full')) fakeFull(false); });
  window.addEventListener('hashchange', () => { if (frame.classList.contains('kt-full')) fakeFull(false); });
  syncFull();

  if (oturum) { writeMe(); startTimers(); }
  paintPlace();
  render();
  function replay() {
    const f = $('[data-frame]');
    f.classList.remove('kt-intro'); void f.offsetWidth; f.classList.add('kt-intro');
  }

  return {
    dinle,
    birak() { birak?.(); birak = null; },
    // Görünüm açıldığında sinematik giriş + sahneyi ortala
    play() {
      replay();
      const sc = $('[data-scroll]');
      const center = () => { sc.scrollLeft = sc.scrollWidth * (610 / W) - sc.clientWidth / 2; };
      requestAnimationFrame(center); setTimeout(center, 400);
    },
    // Avatar değişince masadaki görünüm de değişsin
    update(next) {
      Object.assign(me, next);
      lastSig = null;
      if (oturum) writeMe();
      render();
    },
  };
}
