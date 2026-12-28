// Sitede test çözme ekranı — "kitap" düzeni (yazili.html içinde, PDF sayfaları çizildikten sonra kurulur).
//  - Alt çubuk: kalem / tüm sayfa / büyüt · soru numaraları · Teste başla → süre + Testi bitir → Sonucu gör + Tekrar çöz · o sorunun şıkları + optik
//  - Teste başlayınca "kamera" o soruya yakınlaşır; sorular arasında kayarak geçer, gerekirse sayfa çevrilir
//  - Seçilen şık kâğıdın üstünde elle çizilmiş gibi daire içine alınır; test bitince doğru şıkta yeşil tik çıkar
//  - Optik form sağdan açılır (telefonda alttan); açık uçlu sorularda cevap kutusu
//  - Her soruda geçen süre tutulur; sonuç ekranında soru soru karşılaştırma ve süre grafiği
//  - Sonuç cihazda saklanır ve öğretmenin görmesi için Firestore'a (cozumler) yazılır
import { ypKazan } from './puan.js';
import { doc, setDoc, collection, query, where, getDocs, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js";
import { icon } from './ikon.js';
import { HARFLER, sikli, dogruMu, sorulariBul } from './cozum-ortak.js';
import { onay } from './onay.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sureYaz = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const kisaSure = s => s >= 60 ? `${Math.floor(s / 60)} dk ${Math.round(s % 60)} sn` : `${Math.round(s)} sn`;
const fmt = n => String(Math.round(n * 100) / 100).replace('.', ',');
// Elle çizilmiş gibi duran daireler (iki farklı çizim; sorudan soruya değişsin)
const ELIPS = [
  'M80 9C64 1 25 3 11 18 0 31 9 52 44 56 77 59 99 44 94 25 91 13 77 6 58 6',
  'M22 12C40 1 80 2 93 20 101 35 85 54 50 56 16 58-1 42 7 24 12 14 30 6 47 5',
];

const CSS = `
  .q-layer, .cz-marks { position: absolute; inset: 0; pointer-events: none; z-index: 3; }
  .qreg { position: absolute; border-radius: .9rem; opacity: 0; transition: opacity .35s, box-shadow .35s; }
  body.cz-aktif .qreg.is-cur { opacity: 1; box-shadow: 0 0 0 2.5px #3B82F6, 0 0 0 7px rgba(59,130,246,.16), 0 0 34px 6px rgba(59,130,246,.28); }
  body.cz-aktif .qreg.is-cur.is-ok { box-shadow: 0 0 0 2.5px #2BB58F, 0 0 0 7px rgba(43,181,143,.16), 0 0 34px 6px rgba(43,181,143,.25); }
  body.cz-aktif .qreg.is-cur.is-no { box-shadow: 0 0 0 2.5px #FF6B5A, 0 0 0 7px rgba(255,107,90,.16), 0 0 34px 6px rgba(255,107,90,.25); }
  .cz-mark { position: absolute; translate: -50% -50%; overflow: visible; }
  .cz-mark path { fill: none; stroke: #2F6BFF; stroke-width: 4.2; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 100; stroke-dashoffset: 0; }
  .cz-mark.ciz path { animation: czCiz .45s cubic-bezier(.4,.1,.3,1) both; }
  .cz-mark.ok path { stroke: #18A57E; } .cz-mark.no path { stroke: #F0503D; }
  @keyframes czCiz { from { stroke-dashoffset: 100; } }
  .cz-tik { position: absolute; translate: -50% -50%; border-radius: 9999px; background: #2BB58F; color: #fff; display: grid; place-items: center; box-shadow: 0 2px 6px -2px rgba(19,138,108,.7); animation: czPop .35s cubic-bezier(.3,1.7,.5,1) both; }
  .cz-tik svg { width: 70%; height: 70%; }
  @keyframes czPop { from { transform: scale(0); } }
  .cz-badge { position: absolute; translate: -100% 0; padding: .1em .55em; border-radius: 9999px; font: 900 11px 'Plus Jakarta Sans', sans-serif; white-space: nowrap; background: #E8F0FF; color: #2F6BFF; box-shadow: 0 0 0 1.5px #2F6BFF; }
  .cz-badge.ok { background: #DDF7EF; color: #138A6C; box-shadow: 0 0 0 1.5px #2BB58F; } .cz-badge.no { background: #FFE6E0; color: #C2412A; box-shadow: 0 0 0 1.5px #FF6B5A; }
  .cz-marks { container-type: inline-size; }
  .cz-elk { position: absolute; display: flex; flex-direction: column; align-items: flex-start; gap: .05em; font-size: 5.2cqw; transform: rotate(-1.5deg); transform-origin: left center; }
  .cz-elk.yan { flex-direction: row; align-items: baseline; gap: .7em; }
  .cz-el { font-family: 'Caveat', 'Comic Sans MS', cursive; font-weight: 600; font-size: 1em; line-height: 1; color: #2346C8; white-space: nowrap; }
  .cz-el.ciz { animation: czYaz .7s steps(14, end) both; }
  .cz-el.ok { color: #138A6C; } .cz-el.no { color: #D93A27; text-decoration: line-through 2px; text-decoration-color: rgba(217,58,39,.75); }
  .cz-el.dogru { color: #138A6C; font-size: .85em; }
  @keyframes czYaz { from { clip-path: inset(-20% 100% -20% 0); } to { clip-path: inset(-20% 0 -20% 0); } }
  .cz-ipucu { position: absolute; left: 50%; top: 2.4rem; translate: -50% 0; z-index: 9; display: flex; align-items: center; gap: .5rem; padding: .55rem .9rem; border-radius: 1rem; background: #2D2A4A; color: #fff; font-weight: 800; font-size: .82rem; box-shadow: 0 14px 30px -14px rgba(45,42,74,.8); animation: czIn .3s ease both; max-width: calc(100% - 2rem); }
  .cz-ipucu button { color: #C9C5DA; }
  @keyframes czIn { from { opacity: 0; transform: translateY(-6px); } }

  .cz-dock-host { flex-shrink: 0; }
  .cz-dock { display: flex; align-items: center; justify-content: center; gap: .55rem; }
  .cz-g { display: flex; align-items: center; gap: .3rem; padding: .35rem; border-radius: 1.3rem; background: #fff; box-shadow: 0 10px 26px -16px rgba(70,50,20,.5); min-width: 0; }
  .cz-ib { width: 2.6rem; height: 2.6rem; border-radius: 1rem; display: grid; place-items: center; color: #6B6888; flex-shrink: 0; transition: background .15s, color .15s; }
  .cz-ib:hover:not(:disabled) { background: #FAF4E6; color: #2D2A4A; } .cz-ib:disabled { opacity: .3; }
  .cz-ib.on { background: #2D2A4A; color: #fff; }
  .cz-g.soru { flex: 0 1 auto; }
  .cz-pills { display: flex; gap: .3rem; overflow-x: auto; scrollbar-width: none; padding: .2rem; min-width: 0; scroll-behavior: smooth; }
  .cz-pills::-webkit-scrollbar { display: none; }
  .cz-pill { position: relative; flex-shrink: 0; width: 2.25rem; height: 2.25rem; border-radius: .8rem; font: 900 .8rem 'Plus Jakarta Sans', sans-serif; color: #8B88A6; background: #FAF4E6; transition: transform .12s, background .25s, color .25s, box-shadow .25s; }
  .cz-pill:hover { transform: translateY(-1px); }
  .cz-pill.done { background: #2D2A4A; color: #fff; }
  .cz-pill.cur { box-shadow: 0 0 0 2.5px #FF7A45; color: #E5603F; background: #FFF4EE; }
  .cz-pill.done.cur { background: #2D2A4A; color: #fff; }
  .cz-pill.flag::after { content: ''; position: absolute; top: -3px; right: -3px; width: .62rem; height: .62rem; border-radius: 9999px; background: #FFC94D; border: 2px solid #fff; }
  .cz-pill.ok { background: #2BB58F; color: #fff; } .cz-pill.no { background: #FF6B5A; color: #fff; } .cz-pill.bos { background: #F3EAD7; color: #A9A5C2; }
  .cz-pill.ok.cur, .cz-pill.no.cur, .cz-pill.bos.cur { box-shadow: 0 0 0 2.5px #fff, 0 0 0 4.5px #2D2A4A; }
  .cz-start { height: 2.6rem; padding: 0 1.1rem; border-radius: 1rem; background: #FF7A45; color: #fff; font-weight: 900; font-size: .9rem; white-space: nowrap; display: inline-flex; align-items: center; gap: .4rem; box-shadow: 0 10px 20px -12px rgba(229,96,63,.9); }
  .cz-start:hover { background: #F2683A; }
  .cz-time { display: inline-flex; align-items: center; gap: .3rem; padding: 0 .65rem; height: 2.6rem; border-radius: 1rem; background: #FAF4E6; font: 800 .9rem 'Plus Jakarta Sans', sans-serif; color: #2D2A4A; font-variant-numeric: tabular-nums; flex-shrink: 0; }
  .cz-finish { height: 2.6rem; padding: 0 1rem; border-radius: 1rem; background: #2D2A4A; color: #fff; font-weight: 900; font-size: .85rem; flex-shrink: 0; white-space: nowrap; display: inline-flex; align-items: center; gap: .35rem; }
  .cz-finish:hover { background: #433C6B; }
  .cz-cur { display: flex; align-items: center; gap: .3rem; padding: 0 .2rem; }
  .cz-optbtn { height: 2.6rem; padding: 0 .85rem; border-radius: 1rem; background: #FAF4E6; color: #2D2A4A; font-weight: 900; font-size: .8rem; white-space: nowrap; display: inline-flex; align-items: center; gap: .35rem; flex-shrink: 0; }
  .cz-optbtn:hover, .cz-optbtn.on { background: #F7EACB; }
  @media (max-width: 1100px) { .cz-optbtn span { display: none; } .cz-optbtn { padding: 0; width: 2.6rem; justify-content: center; } }
  @media (max-width: 900px) {
    .cz-dock { flex-wrap: wrap; gap: .4rem; }
    .cz-g.soru { order: -1; flex: 1 1 100%; } .cz-g.soru .cz-pills { flex: 1; }
    .cz-g { padding: .25rem; } .cz-ib, .cz-time, .cz-finish, .cz-start, .cz-optbtn { height: 2.4rem; } .cz-ib, .cz-optbtn { width: 2.4rem; }
    .cz-g.durum { flex: 1; justify-content: center; } .cz-g.durum > * { flex: 1; justify-content: center; }
    .bub.dock { width: 2.2rem; height: 2.2rem; font-size: .8rem; }
  }
  @media (max-width: 640px) { .cz-g.cevap { flex: 1 1 100%; justify-content: space-between; } }
  @media (max-width: 520px) { .cz-g.arac [data-cz="buyut"] { display: none; } .cz-time { padding: 0 .45rem; font-size: .8rem; } .cz-finish, .cz-start { padding: 0 .7rem; font-size: .8rem; } }

  .bub { width: 2.6rem; height: 2.6rem; border-radius: 9999px; border: 2.5px solid #F6EACA; background: #fff; font: 900 .9rem 'Plus Jakarta Sans', sans-serif; color: #6B6888; display: inline-grid; place-items: center; transition: transform .12s, background .15s, border-color .15s; flex-shrink: 0; }
  .bub:hover:not(:disabled) { border-color: #2F6BFF; color: #2F6BFF; transform: scale(1.06); }
  .bub.on, .bub.on:hover:not(:disabled) { background: #2F6BFF; border-color: #2F6BFF; color: #fff; }
  .bub.on { animation: czBub .25s cubic-bezier(.3,1.8,.5,1); }
  @keyframes czBub { 50% { transform: scale(1.18); } }
  .bub.sm { width: 1.95rem; height: 1.95rem; font-size: .74rem; border-width: 2px; }
  .bub.ok { background: #2BB58F; border-color: #2BB58F; color: #fff; }
  .bub.no { background: #FF6B5A; border-color: #FF6B5A; color: #fff; }
  .bub.key { border-color: #2BB58F; color: #138A6C; border-style: dashed; background: #F0FBF7; }
  .bub:disabled { cursor: default; }
  .cz-open { height: 2.6rem; border-radius: 1rem; border: 2px solid #FFE59E; background: #fff; padding: 0 .8rem; font-weight: 800; color: #2D2A4A; width: 9rem; }
  .cz-open:focus { outline: none; border-color: #2F6BFF; }
  .cz-open.sm { height: auto; min-height: 2.6rem; width: 100%; border-radius: .8rem; font-size: .85rem; padding: .45rem .7rem; resize: vertical; display: block; }
  .cz-open.ok { border-color: #2BB58F; background: #F0FBF7; } .cz-open.no { border-color: #FF6B5A; background: #FFF4F1; }
  .cz-open:disabled { color: #6B6888; }

  .cz-aside > .card { padding: 1rem; border-radius: 1.4rem; }
  .cz-ohead { display: flex; align-items: center; gap: .35rem; margin-bottom: .6rem; }
  .cz-ohead p { flex: 1; text-align: center; font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: 1.15rem; color: #2D2A4A; }
  .cz-optik { display: flex; flex-direction: column; gap: .15rem; }
  .cz-row { display: grid; grid-template-columns: 2.1rem minmax(0,1fr) 1.8rem 1.8rem; align-items: center; gap: .35rem; padding: .35rem .4rem; border-radius: .9rem; transition: background .2s; }
  .cz-row.cur { background: #EEF4FF; box-shadow: inset 0 0 0 2px #BFD5FF; }
  .cz-row .no { font: 900 .8rem 'Plus Jakarta Sans', sans-serif; color: #8B88A6; text-align: center; height: 1.9rem; border-radius: .6rem; }
  .cz-row.cur .no { color: #2F6BFF; }
  .cz-row .bubs { display: flex; gap: .3rem; flex-wrap: wrap; }
  .cz-flag, .cz-rz { width: 1.8rem; height: 1.8rem; border-radius: .55rem; display: grid; place-items: center; color: #C9C5DA; }
  .cz-flag:hover, .cz-rz:hover { color: #6B6888; }
  .cz-flag.on { color: #E0A100; } .cz-flag.on svg { fill: #FFC94D; }
  .cz-row:not(.cur) .cz-rz { visibility: hidden; }
  .cz-rz { color: #2F6BFF; }
  .cz-sheet-bg { display: none; }
  @media (max-width: 1279px) {
    .cz-aside { position: fixed; left: .5rem; right: .5rem; bottom: .5rem; top: auto; z-index: 60; transform: translateY(110%); transition: transform .3s cubic-bezier(.3,1,.4,1); }
    .cz-aside.open { transform: none; }
    .cz-aside > .card { max-height: 80vh; overflow-y: auto; }
    .cz-sheet-bg.open { display: block; position: fixed; inset: 0; z-index: 55; background: rgba(45,42,74,.4); }
  }

  .cz-zoom { width: min(980px, 96vw); max-height: 94vh; padding: 0; border-radius: 1.8rem; overflow: hidden; }
  .cz-zoom::backdrop { background: rgba(45,42,74,.6); backdrop-filter: blur(4px); }
  .cz-zoom canvas { display: block; width: 100%; height: auto; max-height: 62vh; object-fit: contain; background: #fff; border-radius: 1rem; }
  .cz-ztools { display: flex; align-items: center; gap: .3rem; flex-wrap: wrap; margin-bottom: .6rem; }
  .cz-ztools .zt { width: 2.4rem; height: 2.4rem; border-radius: .85rem; display: grid; place-items: center; color: #6B6888; background: #FAF4E6; }
  .cz-ztools .zt:hover { background: #F7EACB; }
  .cz-ztools .zt.on { background: #FFC629; color: var(--on, #2D2A4A); box-shadow: 0 8px 18px -10px rgba(222,150,0,.9); }
  .cz-ztools .zt:disabled { opacity: .35; }
  .cz-ztools .zsw { width: 1.7rem; height: 1.7rem; border-radius: 9999px; border: 3px solid #fff; box-shadow: 0 0 0 1.5px #FFE59E; }
  .cz-ztools .zsw.on { box-shadow: 0 0 0 2.5px #2D2A4A; }
  .cz-ztools .zsep { width: 1px; height: 1.6rem; background: #F6EEDC; margin: 0 .2rem; }
  .cz-zstage { position: relative; }
  .cz-zstage .cz-zink { position: absolute; inset: 0; width: 100%; height: 100%; background: transparent; touch-action: none; cursor: crosshair; max-height: none; }
  .cz-zoom.hand .cz-zink { touch-action: pan-x pan-y; cursor: grab; }
  .cz-zwrap.tam { max-height: 64vh; overflow-y: auto; }
  .cz-zwrap.tam canvas { max-height: none; }
  .cz-zwrap { position: relative; padding: .5rem; background: #FAF4E6; border-radius: 1.2rem; box-shadow: inset 0 0 0 3px #9DBEFF; }
  .cz-nav { width: 2.6rem; height: 2.6rem; border-radius: .95rem; display: grid; place-items: center; background: #FAF4E6; color: #2D2A4A; flex-shrink: 0; }
  .cz-nav:hover:not(:disabled) { background: #F7EACB; } .cz-nav:disabled { opacity: .35; }

  .cz-res { width: min(860px, 96vw); max-height: 94vh; padding: 0; border-radius: 1.8rem; background: #FFFCF7; overflow: hidden; }
  .cz-res[open] { display: flex; flex-direction: column; animation: czIn .3s ease both; }
  .cz-res::backdrop { background: rgba(45,42,74,.55); backdrop-filter: blur(4px); }
  .cz-res-in { overflow-y: auto; padding: 1.4rem; }
  .cz-ring { --p: 0; width: 8.2rem; height: 8.2rem; border-radius: 9999px; display: grid; place-items: center; flex-shrink: 0; background: conic-gradient(var(--c, #2BB58F) calc(var(--p) * 1%), #F3EAD7 0); }
  .cz-ring > div { width: 6.7rem; height: 6.7rem; border-radius: 9999px; background: #fff; display: grid; place-items: center; align-content: center; text-align: center; }
  .cz-chip { display: inline-flex; align-items: center; gap: .3rem; padding: .3rem .7rem; border-radius: 9999px; font-weight: 900; font-size: .8rem; }
  .cz-cards { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: .6rem; }
  @media (max-width: 680px) { .cz-cards { grid-template-columns: repeat(2, minmax(0,1fr)); } }
  .cz-card { background: #fff; border-radius: 1.2rem; padding: .8rem .9rem; box-shadow: 0 1px 3px rgba(45,42,74,.07); }
  .cz-card span { display: flex; align-items: center; gap: .3rem; font-size: .72rem; font-weight: 900; color: #8B88A6; }
  .cz-card b { display: block; font-family: 'Baloo 2', sans-serif; font-size: 1.6rem; line-height: 1.15; color: #2D2A4A; margin-top: .15rem; }
  .cz-card small { font-size: .72rem; font-weight: 700; color: #8B88A6; }
  .cz-cols { display: grid; grid-template-columns: minmax(0,1.15fr) minmax(0,1fr); gap: .8rem; }
  @media (max-width: 760px) { .cz-cols { grid-template-columns: 1fr; } }
  .cz-list { display: flex; flex-direction: column; gap: .3rem; max-height: 22rem; overflow-y: auto; }
  .cz-li { display: flex; align-items: center; gap: .5rem; padding: .35rem .45rem; border-radius: .9rem; }
  .cz-li:hover { background: #FDFBF4; }
  .cz-li .n { width: 2rem; height: 2rem; border-radius: .7rem; display: grid; place-items: center; font: 900 .78rem 'Plus Jakarta Sans', sans-serif; flex-shrink: 0; }
  .cz-li .txt { max-width: 7rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 800; font-size: .8rem; }
  .cz-incele { margin-left: auto; height: 2rem; padding: 0 .75rem; border-radius: .75rem; background: #FAF4E6; color: #2D2A4A; font-weight: 900; font-size: .75rem; display: inline-flex; align-items: center; gap: .3rem; flex-shrink: 0; }
  .cz-incele:hover { background: #F7EACB; }
  .cz-bars { display: flex; align-items: flex-end; gap: 4px; height: 10rem; padding-top: 1.2rem; }
  .cz-bar { flex: 1; min-width: 6px; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; height: 100%; gap: 4px; cursor: pointer; }
  .cz-bar i { display: block; width: 100%; max-width: 1.6rem; border-radius: .45rem .45rem .2rem .2rem; min-height: 4px; animation: czBar .6s cubic-bezier(.2,.9,.3,1) both; transform-origin: bottom; }
  .cz-bar em { font-style: normal; font: 900 .62rem 'Plus Jakarta Sans', sans-serif; color: #8B88A6; }
  @keyframes czBar { from { transform: scaleY(0); } }
  .cz-confetti { position: fixed; inset: 0; pointer-events: none; z-index: 100; overflow: hidden; }
  .cz-confetti i { position: absolute; top: -12px; width: 9px; height: 13px; border-radius: 2px; animation: czConf var(--d) linear var(--dl) forwards; }
  @keyframes czConf { to { transform: translate3d(var(--dx), 105vh, 0) rotate(var(--r)); } }
  @media (prefers-reduced-motion: reduce) { .cz-confetti { display: none; } .bub.on, .cz-mark.ciz path, .cz-el.ciz, .cz-tik, .cz-bar i { animation: none; } }`;

export async function mountCozum({ kaynak, pdf, pageBox, me, db, ink, kalem, kitap, hosts }) {
  if (!document.getElementById('cz-el-font')) {
    const l = document.createElement('link'); l.id = 'cz-el-font'; l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Caveat:wght@600&display=swap';
    document.head.appendChild(l);
  }
  if (!document.getElementById('cz-styles')) { const s = document.createElement('style'); s.id = 'cz-styles'; s.textContent = CSS; document.head.appendChild(s); }

  // ---------- sorular ----------
  let bolgeler = Array.isArray(kaynak.sorular) && kaynak.sorular.length ? kaynak.sorular : null;
  let anahtar = Array.isArray(kaynak.cevaplar) ? kaynak.cevaplar.map(v => String(v || '').trim()) : [];
  let varsSik = kaynak.sik || 0;
  let tarandi = false;
  if (!bolgeler) {
    try {
      const r = await sorulariBul(pdf);
      tarandi = true;
      bolgeler = r.sorular.length ? r.sorular : null;
      if (!anahtar.some(Boolean) && r.anahtar.some(Boolean)) anahtar = r.anahtar;
      varsSik ||= r.sik;
    } catch (e) { console.warn('Sorular bulunamadı', e); }
  }
  bolgeler ||= [];
  const N = Math.max(bolgeler.length, anahtar.length, Number(kaynak.soru_sayisi) || 0);
  if (!N) return null;
  const genelSik = varsSik || (anahtar.includes('E') ? 5 : 4);
  const Q = Array.from({ length: N }, (_, i) => {
    const reg = bolgeler[i] ? { ...bolgeler[i] } : null;
    const a = anahtar[i] || '';
    const tur = a ? (sikli(a) ? 'sik' : 'acik') : (reg && reg.sik === 0 ? 'acik' : 'sik');
    const sik = tur === 'sik' ? Math.max(reg?.sik || 0, genelSik, a === 'E' ? 5 : 0) || 4 : 0;
    return { i, n: i + 1, reg, a, tur, sik };
  });
  const puanli = Q.some(q => q.a);
  const ceza = genelSik >= 5 ? 4 : 3;     // LGS: 3 yanlış 1 doğruyu, YKS: 4 yanlış 1 doğruyu götürür
  const hedefSure = N * 90;                // soru başına 1,5 dakika

  // ---------- durum ----------
  const KEY = `cozum:${me.email}:${kaynak.id}`;
  let st;
  try { st = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { st = null; }
  st ||= { cev: {}, flag: {}, sure: 0, bitti: false };
  st.qs ||= {};
  if (st.basladi == null) st.basladi = st.bitti || st.sure > 3 || Object.keys(st.cev).length > 0;
  let cur = Math.min(st.cur || 0, N - 1);
  let genel = !st.basladi || st.bitti;      // true: kitabın tamamı; false: kamera soruya yakın
  let yeniIsaret = -1;                       // az önce işaretlenen soru (daire çizilerek gelsin)
  const kaydet = () => { st.cur = cur; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} };

  // ---------- sayfa katmanları ----------
  pageBox.forEach(b => {
    const lay = document.createElement('div');
    lay.className = 'q-layer';
    lay.innerHTML = Q.filter(q => q.reg && q.reg.p === b.i + 1).map(q => `
      <div class="qreg" data-qr="${q.i}" style="left:${q.reg.x0 * 100}%;top:${q.reg.y0 * 100}%;width:${(q.reg.x1 - q.reg.x0) * 100}%;height:${(q.reg.y1 - q.reg.y0) * 100}%"></div>`).join('');
    const marks = document.createElement('div');
    marks.className = 'cz-marks'; marks.dataset.marks = b.i;
    b.el.append(lay, marks);
  });
  const stageEl = pageBox[0]?.el.closest('.kt-stage');

  // Kayıtlı soru yerlerinde şıkların konumu yoksa PDF'ten arka planda bul (kâğıda işaret koymak için)
  if (!tarandi && Q.some(q => q.reg && ((!q.reg.sk && q.tur === 'sik') || q.reg.alt == null))) {
    sorulariBul(pdf).then(r => {
      let degisti = false;
      Q.forEach(q => {
        if (!q.reg || (q.reg.sk && q.reg.alt != null)) return;
        const m = r.sorular.find(s => s.sk && s.p === q.reg.p && Math.abs(s.y0 - q.reg.y0) < .045 && Math.abs(s.x0 - q.reg.x0) < .12)
          || r.sorular.find(s => s.n === q.n && s.p === q.reg.p)
          || r.sorular.find(s => s.p === q.reg.p && Math.abs(s.y0 - q.reg.y0) < .045 && Math.abs(s.x0 - q.reg.x0) < .12);
        if (m) { q.reg.sk ||= m.sk; q.reg.alt ??= m.alt; degisti = true; }
      });
      if (degisti) isaretleriCiz();
    }).catch(() => {});
  }

  // ---------- alt çubuk ----------
  hosts.dock.classList.add('cz-dock-host');
  hosts.dock.innerHTML = `
    <div class="cz-dock" role="toolbar" aria-label="Test">
      <div class="cz-g arac">
        <button type="button" class="cz-ib" data-cz="kalem" title="Kalem" aria-label="Kalem araçlarını aç">${icon('pen', 'w-5 h-5', 2.3)}</button>
        <button type="button" class="cz-ib" data-cz="genel" title="Tüm sayfayı gör" aria-label="Tüm sayfayı gör"></button>
        <button type="button" class="cz-ib" data-cz="buyut" title="Soruyu büyüt" aria-label="Soruyu büyüt">${icon('search', 'w-5 h-5', 2.4)}</button>
      </div>
      <div class="cz-g soru">
        <button type="button" class="cz-ib" data-cz="geri" aria-label="Önceki soru">${icon('chevron-left', 'w-5 h-5', 2.6)}</button>
        <div class="cz-pills" data-pills></div>
        <button type="button" class="cz-ib" data-cz="ileri" aria-label="Sonraki soru">${icon('chevron-right', 'w-5 h-5', 2.6)}</button>
      </div>
      <div class="cz-g durum" data-durum></div>
      <div class="cz-g cevap">
        <div class="cz-cur" data-curans></div>
        <button type="button" class="cz-optbtn" data-cz="optik">${icon('list-checks', 'w-4 h-4', 2.5)}<span data-optbtn-t>Optiği aç</span></button>
      </div>
    </div>`;

  // ---------- optik ----------
  const bg = document.createElement('div'); bg.className = 'cz-sheet-bg'; document.body.appendChild(bg);
  bg.addEventListener('click', () => optikAc(false));
  hosts.aside.classList.add('cz-aside');
  hosts.aside.innerHTML = `
    <div class="card">
      <div class="cz-ohead">
        <button type="button" class="cz-ib" data-cz="geri" aria-label="Önceki soru">${icon('chevron-left', 'w-5 h-5', 2.6)}</button>
        <p>Optik form</p>
        <button type="button" class="cz-ib" data-cz="ileri" aria-label="Sonraki soru">${icon('chevron-right', 'w-5 h-5', 2.6)}</button>
        <button type="button" class="cz-ib" data-cz="kapat" aria-label="Optiği kapat">${icon('x', 'w-4 h-4', 2.6)}</button>
      </div>
      <div class="px-1 mb-3">
        <div class="flex justify-between text-xs font-extrabold text-muted mb-1"><span data-prog-t></span><span>${puanli ? `${N} soru` : 'Cevap anahtarı yok'}</span></div>
        <div class="h-2 rounded-full bg-[#F5EDDB] overflow-hidden"><div data-prog class="h-full rounded-full bg-[#2F6BFF] transition-all" style="width:0"></div></div>
      </div>
      <div class="cz-optik" data-optik></div>
      <p class="hidden lg:block text-[11px] font-bold text-muted mt-3 px-1 leading-relaxed">Klavye: ← → ya da ↑ ↓ soru değiştir · A–E şık işaretle · Enter büyüt · Esc tüm sayfa · PgUp / PgDn sayfa çevir</p>
    </div>`;

  const $ = s => document.querySelector(s);
  const harfler = q => HARFLER.slice(0, q.sik);
  const cevabi = q => st.cev[q.i] ?? '';
  const sonuc = q => st.bitti ? dogruMu(cevabi(q), q.a) : null;   // true / false / null (boş ya da anahtar yok)
  const tahminSayfa = q => q.reg ? q.reg.p - 1 : (Q.some(x => x.reg) ? null : Math.min(pageBox.length - 1, Math.floor(q.i * pageBox.length / N)));

  function bubbles(q, tip) {     // tip: 'sm' (optik), 'dock', '' (büyütme)
    const v = cevabi(q);
    if (q.tur === 'acik') {
      const cls = st.bitti && q.a && v !== '' ? (sonuc(q) ? 'ok' : 'no') : '';
      if (tip === 'sm') return `<textarea rows="1" maxlength="120" class="cz-open sm ${cls}" data-acik="${q.i}" placeholder="İstersen cevabını buraya yaz" ${st.bitti ? 'disabled' : ''} aria-label="${q.n}. soru cevabı">${esc(v)}</textarea>`;
      return `<input type="text" maxlength="120" class="cz-open ${cls}" data-acik="${q.i}" value="${esc(v)}" placeholder="Cevabını yaz" ${st.bitti ? 'disabled' : ''} aria-label="${q.n}. soru cevabı">`;
    }
    return harfler(q).map(h => {
      let c = v === h ? 'on' : '';
      if (st.bitti && q.a) { if (h === q.a) c = v === h ? 'ok' : 'key'; else if (v === h) c = 'no'; }
      return `<button type="button" class="bub ${tip} ${c}" data-sec="${q.i}" data-h="${h}" ${st.bitti ? 'disabled' : ''} aria-pressed="${v === h}" aria-label="${q.n}. soru ${h} şıkkı">${h}</button>`;
    }).join('');
  }

  function durumCiz() {
    const el = $('[data-durum]');
    if (st.bitti) el.innerHTML = `
      <button type="button" class="cz-start" data-cz="sonuc">${icon('trophy', 'w-4 h-4', 2.5)} Sonucu gör</button>
      <button type="button" class="cz-finish" data-cz="tekrar">${icon('rotate-ccw', 'w-4 h-4', 2.5)} Tekrar çöz</button>`;
    else if (st.basladi) el.innerHTML = `
      <span class="cz-time" title="Süre">${icon('timer', 'w-4 h-4', 2.5)}<span data-time>${sureYaz(st.sure)}</span></span>
      <button type="button" class="cz-finish" data-cz="bitir">Testi bitir</button>`;
    else el.innerHTML = `<button type="button" class="cz-start" data-cz="basla">Teste başla ${icon('arrow-right', 'w-4 h-4', 2.8)}</button>`;
  }

  function pillsCiz() {
    const box = $('[data-pills]');
    if (box.children.length !== N) box.innerHTML = Q.map(q => `<button type="button" class="cz-pill" data-qgo="${q.i}" aria-label="${q.n}. soru">${q.n}</button>`).join('');
    Q.forEach(q => {
      const el = box.children[q.i], s = sonuc(q);
      let c = cevabi(q) !== '' ? 'done' : '';
      if (st.bitti) c = s === true ? 'ok' : s === false ? 'no' : 'bos';
      el.className = `cz-pill ${c} ${q.i === cur ? 'cur' : ''} ${st.flag[q.i] ? 'flag' : ''}`;
      el.setAttribute('aria-current', q.i === cur);
    });
    const p = box.children[cur];
    if (p) box.scrollTo({ left: p.offsetLeft - box.clientWidth / 2 + p.offsetWidth / 2, behavior: 'smooth' });
    const cevapli = Q.filter(q => cevabi(q) !== '').length;
    $('[data-prog]').style.width = `${(cevapli / N) * 100}%`;
    $('[data-prog-t]').textContent = `${cevapli}/${N} işaretlendi`;
  }

  function ciz() {
    document.body.classList.toggle('cz-aktif', st.basladi || st.bitti);
    pillsCiz();
    durumCiz();
    $('[data-curans]').innerHTML = `<span class="text-xs font-black text-muted mr-1">${cur + 1}.</span>${bubbles(Q[cur], 'dock')}`;
    document.querySelectorAll('[data-cz="geri"]').forEach(b => { b.disabled = cur === 0; });
    document.querySelectorAll('[data-cz="ileri"]').forEach(b => { b.disabled = cur === N - 1; });
    const gb = $('[data-cz="genel"]');
    gb.innerHTML = icon(genel ? 'target' : 'zoom-out', 'w-5 h-5', 2.4);
    gb.title = genel ? 'Soruya yakınlaş' : 'Tüm sayfayı gör'; gb.setAttribute('aria-label', gb.title);
    // bölgeler
    document.querySelectorAll('.qreg').forEach(r => {
      const q = Q[Number(r.dataset.qr)], s = sonuc(q);
      r.classList.toggle('is-cur', q.i === cur);
      r.classList.toggle('is-ok', s === true); r.classList.toggle('is-no', s === false);
    });
    // optik
    $('[data-optik]').innerHTML = Q.map(q => `
      <div class="cz-row ${q.i === cur ? 'cur' : ''}" data-row="${q.i}">
        <button type="button" class="no" data-qgo="${q.i}">${q.n}</button>
        <div class="bubs">${bubbles(q, 'sm')}</div>
        <button type="button" class="cz-flag ${st.flag[q.i] ? 'on' : ''}" data-flag="${q.i}" title="Sonra bakmak için işaretle" aria-label="${q.n}. soruyu yıldızla" aria-pressed="${!!st.flag[q.i]}">${icon('star', 'w-4 h-4', 2.3)}</button>
        <button type="button" class="cz-rz" data-qz="${q.i}" title="Büyüt" aria-label="${q.n}. soruyu büyüt">${icon('zoom-in', 'w-4 h-4', 2.4)}</button>
      </div>`).join('');
    document.querySelector(`[data-row="${cur}"]`)?.scrollIntoView({ block: 'nearest' });
    const ac = hosts.aside.classList.contains('open');
    $('[data-optbtn-t]').textContent = ac ? 'Optiği kapat' : 'Optiği aç';
    $('[data-cz="optik"]').classList.toggle('on', ac);
    araclariCiz();
    isaretleriCiz();
    kaydet();
  }

  // ---------- el yazısı cevabın yeri ----------
  // Soru alanındaki pikseller (ve öğrencinin kalemle yazdıkları) taranır; yazının/şeklin bittiği yerin altındaki
  // boşluğa yazılır. Yer yoksa alandaki en büyük boş şerit kullanılır. Böylece cevap sorunun yazısının üstüne binmez.
  const pikselSayfa = new Map();
  function sayfaPiksel(p) {
    if (!pikselSayfa.has(p)) pikselSayfa.set(p, (async () => {
      const page = await pdf.getPage(p), vp0 = page.getViewport({ scale: 1 });
      const W = 360, sc = W / vp0.width, H = Math.round(vp0.height * sc);
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
      await page.render({ canvasContext: ctx, viewport: page.getViewport({ scale: sc }) }).promise;
      return { c, W, H };
    })());
    return pikselSayfa.get(p);
  }
  const yerler = new Map(), hesaplaniyor = new Set(), animBekle = new Set();
  async function yerHesapla(q) {
    const r = q.reg, sp = await sayfaPiksel(r.p), { W, H } = sp;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(sp.c, 0, 0);
    const pb = pageBox[r.p - 1];
    if (pb) for (const s of ink.page(r.p - 1)) ink.drawStroke(ctx, s, pb.w, pb.h, W / pb.w);
    const x0 = Math.max(0, Math.floor((r.x0 + .008) * W)), x1 = Math.min(W, Math.ceil((r.x1 - .008) * W));
    const y0 = Math.max(0, Math.floor(r.y0 * H)), y1 = Math.min(H, Math.ceil(r.y1 * H));
    const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0);
    const px = ctx.getImageData(x0, y0, w, h).data, esik = Math.max(2, w * .004);
    const dolu = [];
    for (let y = 0; y < h; y++) {
      let n = 0;
      for (let x = 0; x < w; x++) { const k = (y * w + x) * 4; if (px[k] + px[k + 1] + px[k + 2] < 600) n++; }
      dolu.push(n > esik);
    }
    const satir = Math.ceil(W * .052 * 1.1);                 // bir satır el yazısının yüksekliği
    let son = -1; dolu.forEach((d, i) => { if (d) son = i; });
    let bas = son + Math.ceil(satir * .45);
    if (h - bas < satir * 1.05) {
      // altta yer yok: alandaki en büyük boş şerit
      let en = [0, 0], k = null;
      for (let i = 0; i <= h; i++) {
        if (i < h && !dolu[i]) { if (k == null) k = i; }
        else if (k != null) { if (i - k > en[1] - en[0]) en = [k, i]; k = null; }
      }
      if (en[1] - en[0] >= satir * .95) bas = en[0] + Math.max(2, Math.floor((en[1] - en[0] - satir * (en[1] - en[0] >= satir * 2.1 ? 2 : 1)) / 2));
    }
    return { y: (y0 + Math.max(0, bas)) / H, alan: (h - bas) / H, satir: satir / H };
  }
  function elYaz(q, ic, ikiSatir) {
    const p = q.reg.p, anahtar = ink.page(p - 1).length;
    const v = yerler.get(q.i);
    if ((!v || v.anahtar !== anahtar) && !hesaplaniyor.has(q.i)) {
      hesaplaniyor.add(q.i);
      yerHesapla(q).then(y => { yerler.set(q.i, { ...y, anahtar }); hesaplaniyor.delete(q.i); if (animBekle.delete(q.i)) yeniIsaret = q.i; isaretleriCiz(); })
        .catch(() => { yerler.set(q.i, { y: (q.reg.alt ?? q.reg.y0 + .04) + .012, alan: 1, satir: .03, anahtar }); hesaplaniyor.delete(q.i); });
    }
    if (!v) { if (yeniIsaret === q.i) animBekle.add(q.i); return ''; }                                       // yer bulunana kadar bekle (bir an sonra yazılır)
    const yan = ikiSatir && v.alan < v.satir * 2.05;
    return `<div class="cz-elk ${yan ? 'yan' : ''}" style="left:${(q.reg.x0 + .03) * 100}%;top:${v.y * 100}%">${ic}</div>`;
  }

  // Kâğıdın üstündeki işaretler: seçilen şıkkın etrafında daire, test bitince doğru şıkta yeşil tik
  function isaretleriCiz() {
    pageBox.forEach(b => {
      const host = b.el.querySelector('[data-marks]'); if (!host) return;
      const r = b.ratio;
      host.innerHTML = Q.filter(q => q.reg && q.reg.p === b.i + 1).map(q => {
        const v = cevabi(q), sk = q.reg.sk || {}, s = sonuc(q);
        let h = '';
        const yer = sk[v] || Object.values(sk)[0];
        const lh = yer ? yer[2] : .012;
        if (v && q.tur === 'sik' && sk[v]) {
          const [x, y] = sk[v];
          const cls = st.bitti && q.a ? (s ? 'ok' : 'no') : '';
          h += `<svg class="cz-mark ${cls} ${yeniIsaret === q.i ? 'ciz' : ''}" viewBox="0 0 100 60" preserveAspectRatio="none" style="left:${x * 100}%;top:${y * 100}%;width:${lh * r * 390}%;height:${lh * 250}%"><path pathLength="100" d="${ELIPS[q.i % 2]}"/></svg>`;
        } else if (v && q.tur === 'acik') {
          // açık uçlu: cevap sorunun altına kalemle yazılmış gibi
          const cls = st.bitti && q.a ? (s ? 'ok' : 'no') : '';
          h += elYaz(q, `<span class="cz-el ${cls} ${yeniIsaret === q.i ? 'ciz' : ''}">${esc(v)}${cls === 'ok' ? ' ✓' : ''}</span>`
            + (cls === 'no' ? `<span class="cz-el dogru">Doğru cevap: ${esc(q.a)}</span>` : ''), cls === 'no');
        } else if (v) {
          const cls = st.bitti && q.a ? (s ? 'ok' : 'no') : '';
          h += `<span class="cz-badge ${cls}" style="left:${q.reg.x1 * 100 - 1}%;top:${(q.reg.y0 + .006) * 100}%">Cevabın: ${esc(v.length > 14 ? v.slice(0, 13) + '…' : v)}</span>`;
        }
        if (st.bitti && q.a && sikli(q.a) && sk[q.a]) {
          const [x, y, hh] = sk[q.a];
          h += `<span class="cz-tik" style="left:${(x - hh * r * 2.2) * 100}%;top:${y * 100}%;width:${hh * r * 150}%;height:${hh * 150}%">${icon('check', '', 3.4)}</span>`;
        } else if (st.bitti && q.a && !v && q.tur === 'acik') {
          h += elYaz(q, `<span class="cz-el dogru">Doğru cevap: ${esc(q.a)}</span>`, false);
        } else if (st.bitti && q.a && s !== true && !(q.tur === 'acik' && v)) {
          h += `<span class="cz-badge ok" style="left:${q.reg.x1 * 100 - 1}%;top:${(q.reg.y0 + .006) * 100 + (v ? 2.2 : 0)}%">Doğru: ${esc(q.a)}</span>`;
        }
        return h;
      }).join('');
    });
    yeniIsaret = -1;
  }

  // Seçili soruya git: test sürerken kamera yakınlaşır; değilse sadece o sayfa açılır
  function sec(i, { kamera = true } = {}) {
    cur = Math.max(0, Math.min(N - 1, i));
    ciz();
    if (kamera) kameraGuncelle();
  }
  function kameraGuncelle() {
    const q = Q[cur];
    if (!genel && q.reg) kitap.odakla(q.reg);
    else kitap.odakla(null, tahminSayfa(q));
    ipucu();
  }
  function basla() {
    if (st.basladi) return;
    st.basladi = true; genel = false;
    ciz(); kameraGuncelle();
  }

  function isaretle(i, v) {
    if (st.bitti) return;
    const q = Q[i];
    if (q.tur === 'sik' && st.cev[i] === v) delete st.cev[i];       // aynı şıkka tekrar basınca silinir
    else if (v === '') delete st.cev[i];
    else { st.cev[i] = v; yeniIsaret = i; }
    if (!st.basladi) { st.basladi = true; genel = false; cur = i; ciz(); kameraGuncelle(); }
    else ciz();
    if (zoom.open && zoom.q === i) zoomCiz();
  }

  // İlk yakınlaşmada küçük ipucu
  let ipucuEl = null, ipucuT = 0, ipucuOldu = false;
  function ipucu() {
    if (!stageEl || st.buyuttu || genel || st.bitti || !st.basladi || ipucuEl || ipucuOldu) return;
    ipucuOldu = true;
    ipucuEl = document.createElement('div');
    ipucuEl.className = 'cz-ipucu';
    ipucuEl.innerHTML = `${icon('hand-pointer', 'w-4 h-4 shrink-0', 2.4)}<span>İstersen soruya iki kez dokunup büyütebilirsin</span><button type="button" aria-label="Kapat">${icon('x', 'w-4 h-4', 2.6)}</button>`;
    ipucuEl.querySelector('button').addEventListener('click', ipucuKapat);
    stageEl.appendChild(ipucuEl);
    ipucuT = setTimeout(ipucuKapat, 7000);
  }
  function ipucuKapat() { clearTimeout(ipucuT); ipucuEl?.remove(); ipucuEl = null; }

  // ---------- büyütme penceresi ----------
  const zoom = { el: null, q: -1, open: false };
  zoom.el = document.createElement('dialog');
  zoom.el.className = 'cz-zoom shadow-2xl';
  zoom.el.innerHTML = `
    <div class="bg-white p-4 sm:p-5">
      <div class="flex items-center justify-between gap-3 mb-3">
        <div class="flex items-center gap-2"><span class="pill" style="background:#FFF0E6;color:#E5603F" data-zt></span><span class="text-xs font-bold text-muted hidden sm:inline">← → ile geç, harfle işaretle</span></div>
        <div class="flex items-center gap-1">
          <button type="button" class="cz-flag" data-zflag title="Sonra bak" aria-label="Sonra bakmak için işaretle">${icon('bookmark', 'w-4 h-4', 2.6)}</button>
          <button type="button" class="w-9 h-9 rounded-xl grid place-items-center text-muted hover:bg-slate-100" data-zclose aria-label="Kapat">${icon('x', 'w-5 h-5', 2.6)}</button>
        </div>
      </div>
      <div class="cz-ztools" role="toolbar" aria-label="Kalem araçları" data-ztools></div>
      <div class="cz-zwrap"><div class="cz-zstage"><canvas data-zc></canvas><canvas data-zi class="cz-zink"></canvas></div></div>
      <div class="flex items-center justify-between gap-3 mt-4">
        <button type="button" class="cz-nav" data-zgo="-1" aria-label="Önceki soru">${icon('chevron-left', 'w-5 h-5', 2.6)}</button>
        <div class="flex flex-wrap items-center justify-center gap-2" data-zans></div>
        <button type="button" class="cz-nav" data-zgo="1" aria-label="Sonraki soru">${icon('chevron-right', 'w-5 h-5', 2.6)}</button>
      </div>
      <p class="text-center text-sm font-bold mt-3 hidden" data-zres></p>
    </div>`;
  document.body.appendChild(zoom.el);
  zoom.el.addEventListener('close', () => { zoom.open = false; });
  zoom.el.addEventListener('click', e => { if (e.target === zoom.el) zoom.el.close(); });

  async function zoomAc(i, alan) {
    if (zoom.q !== i || alan) { zoom.alan = alan || null; zoom.alanQ = i; }
    zoom.q = i;
    if (i >= 0 && i !== cur) sec(i);
    st.buyuttu = true; ipucuKapat();
    if (!zoom.open) { zoom.el.showModal(); zoom.open = true; }
    await zoomCiz();
  }
  async function zoomCiz() {
    const q = zoom.q >= 0 ? Q[zoom.q] : null;
    // Sorunun yeri biliniyorsa o bölge; değilse dokunulan bölge ya da ekranda görünen sayfanın tamamı
    let reg = q?.reg || (zoom.alan && zoom.alanQ === zoom.q ? zoom.alan : null);
    if (q?.reg) {
      // Çözüm yapacak yer kalsın: alanı aynı sütundaki bir sonraki soruya ya da sayfa sonuna kadar uzat
      const r = q.reg;
      const sonraki = Q.map(x => x.reg).filter(x => x && x !== r && x.p === r.p && x.y0 > r.y0 + .01 && x.x0 < r.x1 && x.x1 > r.x0).sort((a, b) => a.y0 - b.y0)[0];
      reg = { ...r, y1: Math.max(r.y1, sonraki ? sonraki.y0 : Math.min(1, r.y1 + .35)) };
    }
    const tam = !reg;
    if (!reg) {
      // Hiçbir sorunun yeri bilinmiyorsa soruları sayfalara eşit dağıt (tahmin); yoksa görünen sayfa
      const p = q && !Q.some(x => x.reg) ? Math.min(pageBox.length - 1, Math.floor(q.i * pageBox.length / N)) : gorunenSayfa();
      reg = { p: p + 1, x0: 0, y0: 0, x1: 1, y1: 1 };
    }
    zoom.el.querySelector('.cz-zwrap').classList.toggle('tam', tam);
    const zt = zoom.el.querySelector('[data-zt]');
    zt.textContent = q ? `Soru ${q.n} / ${N}` : 'Büyütülmüş görünüm';
    zoom.el.querySelector('[data-zflag]').classList.toggle('on', !!(q && st.flag[q.i]));
    zoom.el.querySelector('[data-zflag]').classList.toggle('hidden', !q);
    zoom.el.querySelectorAll('[data-zgo]').forEach(b => { b.classList.toggle('invisible', !q); b.disabled = !q || (b.dataset.zgo === '-1' ? q.i === 0 : q.i === N - 1); });
    zoom.el.querySelector('[data-zans]').innerHTML = q ? bubbles(q, false) : '';
    const res = zoom.el.querySelector('[data-zres]');
    if (q && st.bitti && q.a) {
      const s = sonuc(q);
      res.className = `text-center text-sm font-bold mt-3 ${s ? 'text-[#138A6C]' : 'text-[#C2412A]'}`;
      res.textContent = s ? 'Doğru cevap!' : cevabi(q) === '' ? `Boş bıraktın. Doğru cevap: ${q.a}` : `Senin cevabın: ${cevabi(q)} · Doğru cevap: ${q.a}`;
    } else res.className = 'hidden';
    const cv = zoom.el.querySelector('[data-zc]'), ci = zoom.el.querySelector('[data-zi]');
    if (tam && q) zt.textContent += ` · ${reg.p}. sayfa`;
    const b = pageBox[reg.p - 1]; if (!b) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.min(940, window.innerWidth - 60) * dpr;
    const rw = reg.x1 - reg.x0, rh = reg.y1 - reg.y0;
    let fullW = cw / rw;
    const maxH = window.innerHeight * .6 * dpr;
    if (!tam && fullW * b.ratio * rh > maxH * 1.6) fullW = maxH * 1.6 / (b.ratio * rh);
    const scale = fullW / b.baseW;
    const vp = b.page.getViewport({ scale });
    cv.width = ci.width = Math.round(rw * vp.width); cv.height = ci.height = Math.round(rh * vp.height);
    zoom.cizim = { b, reg, W: vp.width, H: vp.height };
    zoomInk();
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
    try { zoom.gorev?.cancel(); } catch {}
    zoom.gorev = b.page.render({ canvasContext: ctx, viewport: vp, transform: [1, 0, 0, 1, -reg.x0 * vp.width, -reg.y0 * vp.height] });
    try { await zoom.gorev.promise; } catch { /* yeni soruya geçildi */ }
  }
  // Büyütülmüş sorunun üstündeki yazılar (kâğıttakilerle aynı; burada yazılan kâğıda da işlenir)
  function zoomInk(extra) {
    const z = zoom.cizim; if (!z) return;
    const ci = zoom.el.querySelector('[data-zi]'), ctx = ci.getContext('2d');
    ctx.clearRect(0, 0, ci.width, ci.height);
    ctx.save(); ctx.translate(-z.reg.x0 * z.W, -z.reg.y0 * z.H);
    for (const s of ink.page(z.b.i)) ink.drawStroke(ctx, s, z.W, z.H, 1);
    if (extra) ink.drawStroke(ctx, extra, z.W, z.H, 1);
    ctx.restore();
  }
  // Büyütme penceresindeki kalem araçları (ana araç çubuğuyla aynı ayarları kullanır)
  function araclariCiz() {
    const kb = document.querySelector('[data-cz="kalem"]'), mini = document.querySelector('.kt-mini');
    if (kb && mini) { const ac = !mini.classList.contains('kapali'); kb.classList.toggle('on', ac); kb.setAttribute('aria-pressed', ac); }
    const el = zoom.el.querySelector('[data-ztools]');
    if (!kalem) { el.classList.add('hidden'); return; }
    const t = kalem.tool, pal = t.mode === 'hl' ? kalem.HL_COLORS : kalem.COLORS;
    el.innerHTML = [['hand', 'hand', 'Kaydır'], ['pen', 'pen', 'Kalem'], ['hl', 'highlighter', 'Fosforlu kalem'], ['eraser', 'eraser', 'Silgi']]
      .map(([m, ic, ad]) => `<button type="button" class="zt ${t.mode === m ? 'on' : ''}" data-zmode="${m}" title="${ad}" aria-label="${ad}" aria-pressed="${t.mode === m}">${icon(ic, 'w-5 h-5', 2.3)}</button>`).join('')
      + '<span class="zsep"></span>'
      + pal.map((c, k) => `<button type="button" class="zsw ${k === t.color ? 'on' : ''}" style="background:${c}" data-zcolor="${k}" aria-label="Renk ${k + 1}"></button>`).join('')
      + '<span class="zsep"></span>'
      + `<button type="button" class="zt" data-zundo title="Geri al" aria-label="Geri al" ${ink.history.length ? '' : 'disabled'}>${icon('undo', 'w-5 h-5', 2.3)}</button>`;
    zoom.el.classList.toggle('hand', t.mode === 'hand');
  }
  araclariCiz();
  zoom.el.querySelector('[data-ztools]').addEventListener('click', e => {
    const m = e.target.closest('[data-zmode]'), c = e.target.closest('[data-zcolor]');
    if (m) kalem.tool.mode = m.dataset.zmode;
    if (c) { kalem.tool.color = Number(c.dataset.zcolor); if (kalem.tool.mode === 'hand' || kalem.tool.mode === 'eraser') kalem.tool.mode = 'pen'; }
    if (e.target.closest('[data-zundo]')) { ink.undo(); zoomInk(); ciz(); }
    kalem.paintTools();   // ana çubuğu da günceller, o da araclariCiz'i çağırır
  });
  // Büyütülmüş soruya yazma
  (() => {
    if (!kalem) return;
    const ci = zoom.el.querySelector('[data-zi]');
    let pid = null, cur = null, sil = null, raf = 0;
    const pos = e => {
      const z = zoom.cizim, r = ci.getBoundingClientRect();
      const u = (e.clientX - r.left) / r.width, v = (e.clientY - r.top) / r.height;
      return [z.reg.x0 + u * (z.reg.x1 - z.reg.x0), z.reg.y0 + v * (z.reg.y1 - z.reg.y0), e.pointerType === 'pen' ? (e.pressure || .5) : .5];
    };
    const segDist = (p, a, c, ratio) => {
      const ax = a[0], ay = a[1] * ratio, cx = c[0], cy = c[1] * ratio, px = p[0], py = p[1] * ratio;
      const dx = cx - ax, dy = cy - ay, L = dx * dx + dy * dy;
      const t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L)) : 0;
      return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
    };
    const silNokta = p => {
      const z = zoom.cizim, list = ink.page(z.b.i);
      const sayfaPx = ci.getBoundingClientRect().width / (z.reg.x1 - z.reg.x0), rad = 14 / sayfaPx;
      for (let k = list.length - 1; k >= 0; k--) {
        const pts = list[k].p, lim = rad + list[k].w / 1600;
        const hit = pts.length === 1 ? segDist(p, pts[0], pts[0], z.b.ratio) < lim : pts.some((q, j) => j > 0 && segDist(p, pts[j - 1], q, z.b.ratio) < lim);
        if (hit) { sil.push(list[k]); list.splice(k, 1); }
      }
    };
    ci.addEventListener('pointerdown', e => {
      if (pid !== null || !zoom.cizim) return;
      const t = kalem.tool, kalemle = e.pointerType === 'pen';
      if (kalemle) ink.sawPen = true;
      if (t.mode === 'hand' && !kalemle) return;
      if (e.pointerType === 'touch' && ink.sawPen) return;
      if (e.button && e.button !== 0) return;
      e.preventDefault();
      pid = e.pointerId; try { ci.setPointerCapture(pid); } catch {}
      const mode = t.mode === 'hand' ? 'pen' : t.mode;
      if (mode === 'eraser') { sil = []; silNokta(pos(e)); zoomInk(); return; }
      cur = { t: mode, c: mode === 'hl' ? kalem.HL_COLORS[t.color] : kalem.COLORS[t.color], w: mode === 'hl' ? 16 : kalem.SIZES[t.size], p: [pos(e)] };
      zoomInk(cur);
    });
    ci.addEventListener('pointermove', e => {
      if (e.pointerId !== pid) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      if (sil) evs.forEach(ev => silNokta(pos(ev)));
      else if (cur) evs.forEach(ev => { const p = pos(ev), l = cur.p[cur.p.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > .0004) cur.p.push(p); });
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; zoomInk(cur); });
    });
    const bitir = e => {
      if (e.pointerId !== pid) return;
      pid = null;
      const i = zoom.cizim.b.i;
      if (sil) { if (sil.length) ink.history.push({ i, type: 'erase', s: sil }); sil = null; }
      else if (cur) {
        cur.p = cur.p.map(q => [Math.round(q[0] * 1e4) / 1e4, Math.round(q[1] * 1e4) / 1e4, Math.round((q[2] ?? .5) * 100) / 100]);
        ink.page(i).push(cur); ink.history.push({ i, type: 'add', s: [cur] }); cur = null;
      }
      ink.redraw(i); ink.save(); zoomInk(); araclariCiz(); ciz();
    };
    ci.addEventListener('pointerup', bitir);
    ci.addEventListener('pointercancel', bitir);
  })();
  zoom.el.addEventListener('click', e => {
    const g = e.target.closest('[data-zgo]'); if (g && zoom.q >= 0) { zoomAc(zoom.q + Number(g.dataset.zgo)); return; }
    if (e.target.closest('[data-zclose]')) zoom.el.close();
    if (e.target.closest('[data-zflag]') && zoom.q >= 0) { st.flag[zoom.q] = !st.flag[zoom.q]; ciz(); zoomCiz(); }
  });

  // Ekranda en çok görünen sayfa
  function gorunenSayfa() {
    let en = 0, enIyi = -1;
    pageBox.forEach((b, k) => { const r = b.el.getBoundingClientRect(); const g = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0); if (g > enIyi) { enIyi = g; en = k; } });
    return en;
  }
  // Sayfada tek dokunma: o soruya yakınlaş
  function tikla(pi, x, y) {
    const q = Q.find(q => q.reg && q.reg.p === pi + 1 && x >= q.reg.x0 && x <= q.reg.x1 && y >= q.reg.y0 && y <= q.reg.y1);
    if (!q || (q.i === cur && !genel)) return;
    genel = false;
    sec(q.i);
  }
  // Sayfada iki kez dokunma: o noktadaki soru (yoksa çevresi) büyür
  function dokun(pi, x, y) {
    const q = Q.find(q => q.reg && q.reg.p === pi + 1 && x >= q.reg.x0 && x <= q.reg.x1 && y >= q.reg.y0 && y <= q.reg.y1);
    if (q) { zoomAc(q.i); return; }
    zoomAc(cur, { p: pi + 1, x0: 0, x1: 1, y0: Math.max(0, y - .2), y1: Math.min(1, y + .2) });
  }


  // ---------- bitir ----------
  function hesap() {
    let d = 0, y = 0, b = 0, kontrol = 0;
    Q.forEach(q => {
      if (!q.a) return;
      kontrol++;
      const s = dogruMu(cevabi(q), q.a);
      if (s === true) d++; else if (s === false) y++; else b++;
    });
    const yC = Q.filter(q => q.a && q.tur === 'sik' && dogruMu(cevabi(q), q.a) === false).length;
    const net = d - yC / ceza;
    return { d, y, b, kontrol, net, yuzde: kontrol ? Math.round(d / kontrol * 100) : 0 };
  }
  async function bitir() {
    if (st.bitti) { sonucAc(); return; }
    const bos = Q.filter(q => cevabi(q) === '').length;
    if (!(await onay({
      baslik: bos ? `${bos} soru boş kaldı` : 'Testi bitirelim mi?',
      metin: bos ? 'Boş bıraktığın sorular da var. Yine de bitirirsen sonucunu hemen görürsün; cevaplarını sonra değiştiremezsin.' : 'Bitirdiğinde sonucunu hemen görürsün; cevaplarını sonra değiştiremezsin.',
      evet: 'Testi bitir', hayir: bos ? 'Geri dön' : 'Vazgeç', ikon: bos ? 'circle-alert' : 'check-circle', ton: bos ? 'coral' : 'mint',
    }))) return;
    st.bitti = true; st.bitis = Date.now();
    const h = hesap();
    st.sonuc = h;
    genel = true;
    ipucuKapat();
    ciz(); kameraGuncelle();
    if (zoom.open) zoom.el.close();
    setTimeout(() => { sonucAc(); if (puanli && h.yuzde >= 70) konfeti(); }, 450);
    if (!me.isAdmin) {
      setDoc(doc(db, 'cozumler', `${me.email}__${String(kaynak.id).replace(/\//g, '_')}`), {
        student_email: me.email, student_name: me.name || '', grade: me.grade || '',
        kaynak_id: String(kaynak.id), baslik: kaynak.title || '', video_id: kaynak.video_id || null,
        dogru: h.d, yanlis: h.y, bos: h.b, net: Math.round(h.net * 100) / 100, soru: N, sure: Math.round(st.sure),
        cevaplar: Q.map(q => cevabi(q)), sureler: Q.map(q => Math.round(st.qs[q.i] || 0)), tarih: serverTimestamp(),
      }).catch(e => console.warn('Sonuç kaydedilemedi', e.message));
      if (h.d + h.y > 0) ypKazan('t:' + kaynak.id, Math.min(50, 10 + 2 * (puanli ? h.d : Math.round((h.d + h.y) / 2))), puanli ? `Testi bitirdin · ${h.d} doğru` : 'Testi bitirdin');
    }
  }

  // ---------- sonuç ekranı ----------
  const res = document.createElement('dialog');
  res.className = 'cz-res shadow-2xl';
  res.setAttribute('aria-label', 'Test sonucun');
  document.body.appendChild(res);
  res.addEventListener('click', e => { if (e.target === res) res.close(); });
  function sonucAc() {
    const h = st.sonuc || hesap();
    const sure = st.sure, enUzun = Q.reduce((m, q) => (st.qs[q.i] || 0) > (st.qs[m.i] || 0) ? q : m, Q[0]);
    const cevapli = Q.filter(q => cevabi(q) !== '').length;
    const renk = !puanli ? '#FFC629' : h.yuzde >= 70 ? '#2BB58F' : h.yuzde >= 50 ? '#F5A524' : '#FF6B5A';
    const baslik = !puanli ? 'Test bitti' : h.yuzde === 100 ? 'Kusursuz! Hepsi doğru' : h.yuzde >= 70 ? 'Harika gidiyorsun!' : h.yuzde >= 50 ? 'Fena değil, biraz daha pratik' : 'Bu konuyu tazeleyelim';
    const alt = !puanli ? 'Bu testin cevap anahtarı eklenmemiş; cevaplarını öğretmeninle kontrol edebilirsin.'
      : h.y + h.b ? 'Yanlış ve boşlarını "İncele" ile tek tek açıp doğru cevabı kâğıdın üstünde görebilirsin.' : 'Tüm soruları doğru çözdün, tebrikler!';
    const enCok = Math.max(1, ...Q.map(q => st.qs[q.i] || 0));
    const durumRenk = q => { const s = sonuc(q); return !q.a ? ['#F3EAD7', '#6B6888'] : s === true ? ['#DDF7EF', '#138A6C'] : s === false ? ['#FFE6E0', '#C2412A'] : ['#F5EDDB', '#A9A5C2']; };
    const barRenk = q => { const s = sonuc(q); return !q.a ? '#B9B0F0' : s === true ? '#3CC9A6' : s === false ? '#FF8A7A' : '#F6EACA'; };
    const cevapGoster = (q, v, cls) => q.tur === 'sik' ? `<span class="bub sm ${cls}" style="pointer-events:none">${esc(v || '–')}</span>` : `<span class="txt ${cls === 'key' ? 'text-[#138A6C]' : 'text-ink'}" title="${esc(v)}">${esc(v || '–')}</span>`;
    res.innerHTML = `
      <div class="cz-res-in">
        <div class="flex items-center justify-between mb-3">
          <p class="text-sm font-extrabold text-[#8B6A3E] truncate">${esc(kaynak.title || 'Test')} <span class="text-[#C9BFA8]">›</span> Test Sonucun</p>
          <button type="button" class="cz-ib" data-rx aria-label="Kapat">${icon('x', 'w-5 h-5', 2.6)}</button>
        </div>
        <div class="flex flex-col sm:flex-row items-center gap-5 mb-5">
          <div class="cz-ring" style="--p:${puanli ? h.yuzde : Math.round(cevapli / N * 100)};--c:${renk}"><div>
            <b class="font-display text-4xl leading-none" style="color:${renk}">${puanli ? `${h.d}/${h.kontrol}` : `${cevapli}/${N}`}</b>
            <span class="block text-xs font-extrabold text-muted mt-1">${puanli ? 'doğru' : 'cevapladın'}</span></div></div>
          <div class="text-center sm:text-left min-w-0">
            <p class="font-display text-3xl font-semibold text-ink leading-tight">${baslik}</p>
            <p class="text-sm font-semibold text-muted mt-1">${alt}</p>
            ${puanli ? `<div class="flex flex-wrap justify-center sm:justify-start gap-2 mt-3">
              <span class="cz-chip bg-[#DDF7EF] text-[#138A6C]">${icon('check', 'w-3.5 h-3.5', 3)} ${h.d} doğru</span>
              <span class="cz-chip bg-[#FFE6E0] text-[#C2412A]">${icon('x', 'w-3.5 h-3.5', 3)} ${h.y} yanlış</span>
              <span class="cz-chip bg-[#F5EDDB] text-[#6B6888]">${h.b} boş</span></div>` : ''}
          </div>
        </div>
        <div class="cz-cards mb-4">
          <div class="cz-card"><span>${icon('timer', 'w-3.5 h-3.5', 2.6)} Süre</span><b>${sureYaz(sure)}</b><small>hedef ${sureYaz(hedefSure)}</small></div>
          ${puanli ? `<div class="cz-card"><span>${icon('target', 'w-3.5 h-3.5', 2.6)} Net</span><b>${fmt(h.net)}</b><small>${ceza} yanlış 1 doğruyu götürür</small></div>
          <div class="cz-card"><span>${icon('trophy', 'w-3.5 h-3.5', 2.6)} Başarı</span><b>%${h.yuzde}</b><small>${h.kontrol} sorudan ${h.d} doğru</small></div>`
          : `<div class="cz-card"><span>${icon('list-checks', 'w-3.5 h-3.5', 2.6)} Cevaplanan</span><b>${cevapli}</b><small>${N} sorudan</small></div>
          <div class="cz-card"><span>${icon('clock', 'w-3.5 h-3.5', 2.6)} Soru başına</span><b>${kisaSure(sure / Math.max(1, cevapli))}</b><small>ortalama</small></div>`}
          <div class="cz-card"><span>${icon('brain', 'w-3.5 h-3.5', 2.6)} En uzun düşündüğün</span><b>${(st.qs[enUzun.i] || 0) >= 1 ? `${enUzun.n}. soru` : '–'}</b><small>${(st.qs[enUzun.i] || 0) >= 1 ? kisaSure(st.qs[enUzun.i]) : 'süre tutulmadı'}</small></div>
        </div>
        <div class="cz-cols">
          <div class="cz-card">
            <span class="mb-2">${icon('list-checks', 'w-3.5 h-3.5', 2.6)} Soru soru</span>
            <div class="cz-list">${Q.map(q => {
              const [bgc, fg] = durumRenk(q), v = cevabi(q), s = sonuc(q);
              return `<div class="cz-li">
                <span class="n" style="background:${bgc};color:${fg}">${q.n}</span>
                ${cevapGoster(q, v, s === true ? 'ok' : s === false ? 'no' : '')}
                ${q.a && s !== true ? `${icon('arrow-right', 'w-3.5 h-3.5 text-[#C9C5DA] shrink-0', 2.6)}${cevapGoster(q, q.a, 'key')}` : ''}
                <span class="text-xs font-bold text-muted ml-1 shrink-0">${st.qs[q.i] >= 1 ? kisaSure(st.qs[q.i]) : ''}</span>
                <button type="button" class="cz-incele" data-incele="${q.i}">${icon('search', 'w-3.5 h-3.5', 2.6)} İncele</button>
              </div>`;
            }).join('')}</div>
          </div>
          <div class="cz-card">
            <span>${icon('chart-line', 'w-3.5 h-3.5', 2.6)} Çözüm süreleri</span>
            <div class="cz-bars" role="img" aria-label="Her soruda geçen süre">${Q.map(q => `
              <div class="cz-bar" data-incele="${q.i}" title="${q.n}. soru: ${kisaSure(st.qs[q.i] || 0)}">
                <i style="height:${Math.max(3, (st.qs[q.i] || 0) / enCok * 100)}%;background:${barRenk(q)};animation-delay:${q.i * 30}ms"></i><em>${q.n}</em>
              </div>`).join('')}</div>
            ${puanli ? `<div class="flex flex-wrap gap-3 mt-3 text-[11px] font-bold text-muted">
              <span class="inline-flex items-center gap-1"><i class="w-2.5 h-2.5 rounded-sm bg-[#3CC9A6]"></i>Doğru</span>
              <span class="inline-flex items-center gap-1"><i class="w-2.5 h-2.5 rounded-sm bg-[#FF8A7A]"></i>Yanlış</span>
              <span class="inline-flex items-center gap-1"><i class="w-2.5 h-2.5 rounded-sm bg-[#F6EACA]"></i>Boş</span></div>` : ''}
          </div>
        </div>
        <div class="flex flex-col sm:flex-row gap-2 mt-5">
          <button type="button" class="btn btn-ghost flex-1 !py-3" data-rt>${icon('rotate-ccw', 'w-4 h-4', 2.5)} Tekrar çöz</button>
          <button type="button" class="btn btn-coral flex-1 !py-3" data-rx>${icon('book-open', 'w-4 h-4', 2.5)} Kitaba dön</button>
        </div>
      </div>`;
    if (!res.open) res.showModal();
    res.querySelector('.cz-res-in').scrollTop = 0;
  }
  res.addEventListener('click', e => {
    if (e.target.closest('[data-rx]')) res.close();
    if (e.target.closest('[data-rt]')) { res.close(); tekrar(); }
    const inc = e.target.closest('[data-incele]');
    if (inc) { res.close(); genel = false; sec(Number(inc.dataset.incele)); }
  });

  function konfeti() {
    const C = ['#FFC629', '#FF8A4C', '#FFC94D', '#3CC9A6', '#FF7EB3', '#4DB5F0'];
    const el = document.createElement('div'); el.className = 'cz-confetti';
    el.innerHTML = Array.from({ length: 70 }, () => `<i style="left:${Math.random() * 100}%;background:${C[Math.floor(Math.random() * C.length)]};--d:${2 + Math.random() * 2}s;--dl:${Math.random() * .6}s;--dx:${(Math.random() - .5) * 200}px;--r:${360 + Math.random() * 720}deg"></i>`).join('');
    document.body.appendChild(el); setTimeout(() => el.remove(), 4800);
  }
  async function tekrar() {
    if (!(await onay({ baslik: 'Testi tekrar çözelim mi?', metin: 'İşaretlediğin cevaplar silinir ve süre sıfırlanır. Kâğıda kalemle yazdıkların kalır.', evet: 'Tekrar çöz', hayir: 'Vazgeç', ikon: 'rotate-ccw', ton: 'violet' }))) return;
    st = { cev: {}, flag: {}, qs: {}, sure: 0, bitti: false, basladi: false, buyuttu: st.buyuttu };
    genel = true; cur = 0;
    sec(0);
  }
  function optikAc(on) {
    hosts.aside.classList.toggle('open', on);
    bg.classList.toggle('open', on && innerWidth < 1280);
    if (innerWidth >= 1280) kitap.yerlesim?.();
    ciz();
  }
  function kalemAc(on) {
    const mini = document.querySelector('.kt-mini'); if (!mini || !kalem) return;
    mini.classList.toggle('kapali', !on);
    kalem.tool.mode = on ? (kalem.tool.mode === 'hand' ? 'pen' : kalem.tool.mode) : 'hand';
    kalem.paintTools();
  }

  // ---------- olaylar ----------
  document.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('.cz-res')) return;
    const z = t.closest('[data-qz]'); if (z) { zoomAc(Number(z.dataset.qz)); return; }
    const g = t.closest('[data-qgo]');
    if (g && !t.closest('.cz-zoom')) {
      const i = Number(g.dataset.qgo);
      if (st.bitti && i === cur && !genel) { zoomAc(i); return; }   // sonuçta numaraya ikinci basış: büyüt
      if (st.basladi || st.bitti) genel = false;
      sec(i); return;
    }
    const s = t.closest('[data-sec]'); if (s) { const i = Number(s.dataset.sec); if (i !== cur) cur = i; isaretle(i, s.dataset.h); return; }
    const f = t.closest('[data-flag]'); if (f) { const i = Number(f.dataset.flag); st.flag[i] = !st.flag[i]; ciz(); return; }
    const a = t.closest('[data-cz]')?.dataset.cz;
    if (!a) return;
    if (a === 'geri') sec(cur - 1);
    else if (a === 'ileri') sec(cur + 1);
    else if (a === 'basla') basla();
    else if (a === 'bitir') bitir();
    else if (a === 'sonuc') sonucAc();
    else if (a === 'tekrar') tekrar();
    else if (a === 'optik') optikAc(!hosts.aside.classList.contains('open'));
    else if (a === 'kapat') optikAc(false);
    else if (a === 'buyut') zoomAc(cur);
    else if (a === 'kalem') kalemAc(document.querySelector('.kt-mini')?.classList.contains('kapali'));
    else if (a === 'genel') { genel = !genel; ciz(); kameraGuncelle(); }
  });
  // Açık uçlu cevap: yazarken diğer kutular da güncellensin (yazılan kutu yeniden çizilmeden)
  document.addEventListener('input', e => {
    const a = e.target.closest('[data-acik]'); if (!a || st.bitti) return;
    const i = Number(a.dataset.acik);
    const v = a.value.trim();
    if (v) st.cev[i] = v; else delete st.cev[i];
    if (!st.basladi) { st.basladi = true; document.body.classList.add('cz-aktif'); durumCiz(); }
    document.querySelectorAll(`[data-acik="${i}"]`).forEach(x => { if (x !== a) x.value = a.value; });
    pillsCiz();
    clearTimeout(a._el); a._el = setTimeout(() => { yeniIsaret = i; isaretleriCiz(); }, 500);   // yazmayı bitirince kâğıda yazılsın
    kaydet();
  });
  document.addEventListener('keydown', e => {
    if (res.open) return;
    if (/input|textarea|select/i.test(document.activeElement?.tagName || '')) {
      if (e.key === 'Enter' && !e.shiftKey && document.activeElement.dataset.acik != null) { e.preventDefault(); document.activeElement.blur(); zoom.open ? zoomAc(Math.min(N - 1, zoom.q + 1)) : sec(cur + 1); }
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const ileri = () => zoom.open ? zoomAc(Math.min(N - 1, zoom.q + 1)) : sec(cur + 1);
    const geri = () => zoom.open ? zoomAc(Math.max(0, zoom.q - 1)) : sec(cur - 1);
    if (e.key === 'ArrowDown' || e.key === 'j') { e.preventDefault(); ileri(); return; }
    if (e.key === 'ArrowUp' || e.key === 'k') { e.preventDefault(); geri(); return; }
    if (e.key === 'Home') { e.preventDefault(); zoom.open ? zoomAc(0) : sec(0); return; }
    if (e.key === 'End') { e.preventDefault(); zoom.open ? zoomAc(N - 1) : sec(N - 1); return; }
    if (e.key === 'Enter' && !zoom.open) { e.preventDefault(); zoomAc(cur); return; }
    if (e.key === 'Escape' && !zoom.open) { if (hosts.aside.classList.contains('open')) optikAc(false); else if (!genel) { genel = true; ciz(); kameraGuncelle(); } return; }
    if (e.key === ' ' && !zoom.open && !st.basladi) { e.preventDefault(); basla(); return; }
    if (/^[1-9]$/.test(e.key) && !e.repeat) { const i = Number(e.key) - 1; if (i < N) { if (st.basladi || st.bitti) genel = false; sec(i); } return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); zoom.open ? zoomAc(Math.min(N - 1, zoom.q + 1)) : sec(cur + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); zoom.open ? zoomAc(Math.max(0, zoom.q - 1)) : sec(cur - 1); }
    else if (/^[a-eA-E]$/.test(e.key) && !st.bitti) {
      const q = Q[zoom.open && zoom.q >= 0 ? zoom.q : cur];
      const h = e.key.toUpperCase();
      if (q.tur === 'sik' && harfler(q).includes(h)) isaretle(q.i, h);
    }
  });
  // süre (toplam ve soru başına; sadece test sürerken ve sayfa açıkken işler)
  let son = Date.now(), sayac = 0;
  const tick = setInterval(() => {
    const now = Date.now(), dt = Math.min(5, (now - son) / 1000);
    son = now;
    if (!st.basladi || st.bitti || document.visibilityState !== 'visible') return;
    st.sure += dt;
    const q = zoom.open && zoom.q >= 0 ? zoom.q : cur;
    st.qs[q] = (st.qs[q] || 0) + dt;
    const el = document.querySelector('[data-time]'); if (el) el.textContent = sureYaz(st.sure);
    if (++sayac % 5 === 0) kaydet();
  }, 1000);
  window.addEventListener('pagehide', kaydet);

  // Kalem çubuğu başta kapalı; alttaki kalem düğmesiyle açılır
  document.querySelector('.kt-mini')?.classList.add('kapali');
  if (kalem) { kalem.tool.mode = 'hand'; kalem.paintTools(); }
  ciz();
  if (st.basladi && !st.bitti) kameraGuncelle();
  else kitap.odakla(null, tahminSayfa(Q[cur]));
  return { dokun, tikla, ciz, N, araclariCiz, durdur: () => clearInterval(tick) };
}

// Öğretmen görünümü: bu testi çözen öğrencilerin sonuçları
export async function ogretmenSonuclari(db, kaynakId, host) {
  try {
    const snap = await getDocs(query(collection(db, 'cozumler'), where('kaynak_id', '==', String(kaynakId))));
    const list = snap.docs.map(d => d.data()).sort((a, b) => (b.net || 0) - (a.net || 0));
    host.innerHTML = `
      <div class="mt-4 pt-4 border-t border-[#F5EDDB]">
        <p class="font-display text-lg font-semibold text-ink mb-2">Öğrenci sonuçları <span class="text-muted text-base">(${list.length})</span></p>
        ${list.length ? `<div class="space-y-1.5 max-h-80 overflow-y-auto">${list.map(r => `
          <div class="flex items-center gap-2 rounded-xl bg-[#FFFDF6] px-3 py-2 text-sm">
            <span class="flex-1 min-w-0 font-extrabold text-ink truncate">${esc(r.student_name || r.student_email)}</span>
            <span class="font-bold text-[#138A6C]">${r.dogru}D</span><span class="font-bold text-[#C2412A]">${r.yanlis}Y</span><span class="font-bold text-muted">${r.bos}B</span>
            <span class="pill t-violet">Net ${fmt(r.net || 0)}</span>
          </div>`).join('')}</div>` : '<p class="text-sm font-semibold text-muted">Henüz bu testi bitiren öğrenci yok.</p>'}
      </div>`;
  } catch (e) {
    host.innerHTML = `<p class="text-xs font-semibold text-muted mt-3">Öğrenci sonuçları okunamadı (Firestore kuralları güncel mi?).</p>`;
  }
}
