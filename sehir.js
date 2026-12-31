// "Dünyam": öğrencinin yıldız puanla (YP) kurduğu 3B şehir, spor tesisi ve kasaba. Ana sekmenin ilk ekranını kaplar.
//   const s = mountSehir({ kok, auth, onInsa }); s.basla(avatar); s.yp(430); s.avatar(key); s.calis(true); s.goster(bool)
// Kayıt sunucudadır (api/kasaba.js); ekranda hemen kurulur, sunucu kabul etmezse sunucudaki durum geri yüklenir.
// 3B kütüphane (uc-boyut.js) yalnızca bu ekran ilk açıldığında indirilir.
import { SECENEK, cozAvatar, rastgeleAvatar, ozelMi, kodlaAvatar } from './avatar.js';
import { icon } from './ikon.js';
import { getTheme } from './tema.js';
import { fmtYp, yildizSvg, seviye, haftaDurum, HAFTA_HEDEF, HAFTA_ODUL } from './puan.js';
import './toast.js';

// Harita 5x5 arsadır (bx -1..3, bz -2..2), ortadaki 3x3 baştan açıktır, diğerleri puanla alınır. bz = 3 sahil şerididir.
// Her arsa 8 birim yer kaplar: ortasında 5x5 kare, çevresinde kaldırım ve yarım yol.
const ADIM = 8, BLOK = 5, KENAR = 1.5, BY = .14, YY = .05, KY = .03, BX = [-1, 3], BZ = [-2, 2], SAHIL = 3;
const ALAN = [['sehir', 'Şehir', 'building'], ['spor', 'Spor', 'dumbbell'], ['kasaba', 'Kasaba', 'house']];
const RENK_AD = ['Turuncu', 'Sarı', 'Yeşil', 'Mavi', 'Mor', 'Pembe'];
const PALET = {
  sehir: { yol: '#A79CCB', cizgi: '#F3E9D8', rim: '#E9E1F4', kenar: '#C9BEE0', kum: '#F2DDAE' },
  spor: { yol: '#EFA98C', cizgi: '#FFF6EA', rim: '#FBEBD8', kenar: '#E3C7AC', kum: '#F2DDAE' },
  kasaba: { yol: '#E3C08D', cizgi: null, rim: '#CDE3A6', kenar: '#B9A57A', kum: '#F2DDAE' },
};
// Lucide çizimleri (ikon.js'de olmayanlar)
const ek = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IK = {
  building: ek('<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>'),
  dumbbell: ek('<path d="m6.500 6.500 11 11M21 21l-1-1M3 3l1 1M18 22l4-4M2 6l4-4M3 10l7-7M14 21l7-7"/>'),
  house: ek('<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .7-1.500l7-6a2 2 0 0 1 2.600 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
  cekic: ek('<path d="m15 12-8.400 8.400a1 1 0 0 1-3-3L12 9M18 15l4-4M21.500 11.500l-1.900-1.900A2 2 0 0 1 19 8.200V7l-2.300-2.300a6 6 0 0 0-4.200-1.700H9l.9.8A6.200 6.200 0 0 1 12 8.400V10l2 2h1.200a2 2 0 0 1 1.400.6l1.900 1.900"/>'),
  agac: ek('<path d="M12 22v-9M12 13a5 5 0 0 1-5-5 5 5 0 0 1 10 0 5 5 0 0 1-5 5zM9 22h6"/>'),
  don: ek('<path d="M21 12a9 9 0 1 1-9-9c2.500 0 4.900 1 6.700 2.700L21 8"/><path d="M21 3v5h-5"/>'),
  arti: ek('<path d="M5 12h14M12 5v14"/>'), eksi: ek('<path d="M5 12h14"/>'), tamam: ek('<path d="M20 6 9 17l-5-5"/>'), kapat: ek('<path d="M18 6 6 18M6 6l12 12"/>'),
  tasi: ek('<path d="M12 2v20M2 12h20M15 19l-3 3-3-3M19 9l3 3-3 3M5 9l-3 3 3 3M9 5l3-3 3 3"/>'), geri: ek('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.500a5.500 5.500 0 0 1 0 11H11"/>'),
  dalga: ek('<path d="M2 6c.6.5 1.200 1 2.500 1C7 7 7 5 9.500 5c2.600 0 2.400 2 5 2 2.500 0 2.500-2 5-2 1.300 0 1.900.5 2.500 1M2 12c.6.5 1.200 1 2.500 1 2.500 0 2.500-2 5-2 2.600 0 2.400 2 5 2 2.500 0 2.500-2 5-2 1.300 0 1.900.5 2.500 1M2 18c.6.5 1.200 1 2.500 1 2.500 0 2.500-2 5-2 2.600 0 2.400 2 5 2 2.500 0 2.500-2 5-2 1.300 0 1.900.5 2.500 1"/>'),
  arsa: ek('<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3M12 8v8M8 12h8"/>'),
  tam: ek('<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>'), kucult: ek('<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/>'),
  asagi: ek('<path d="M12 5v14M19 12l-7 7-7-7"/>'), kilit: ek('<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'),
};

const CSS = `
  .sh { position: relative; width: 100%; height: 100vh; height: 100svh; overflow: hidden; background: #A5DAF3; color: #2D2A4A; --sol: 1rem; --alt: 1.25rem; user-select: none; -webkit-user-select: none; }
  .sh[hidden] { display: none; }
  .sh canvas.sh-tuval { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; outline: none; }
  .sh canvas.sh-tuval:focus-visible { box-shadow: inset 0 0 0 4px #FFC629; }
  .sh-bekle { position: absolute; inset: 0; display: grid; place-items: center; align-content: center; gap: .9rem; font-weight: 800; color: #2D2A4A; background: #A5DAF3; transition: opacity .4s; text-align: center; padding: 2rem; }
  .sh-bekle i { width: 2.6rem; height: 2.6rem; border-radius: 99px; border: 5px solid rgba(255,255,255,.6); border-top-color: #2D2A4A; animation: shDon .9s linear infinite; } @keyframes shDon { to { transform: rotate(360deg); } }
  .sh button, .sh a { -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
  .sh button:focus-visible, .sh a:focus-visible { outline: 3px solid #2D2A4A; outline-offset: 2px; }
  .sh svg { width: 1.2rem; height: 1.2rem; flex: none; }
  .sh-kap { background: #fff; box-shadow: 0 10px 24px -12px rgba(45,32,84,.55); border-radius: 99px; }
  .sh-ust { position: absolute; z-index: 5; top: 1.25rem; left: var(--sol); right: 1.25rem; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: .75rem; pointer-events: none; }
  .sh-ust > * { pointer-events: auto; } .sh-ust .hero-seri { position: relative; inset: auto; top: auto; left: auto; justify-self: start; white-space: nowrap; }
  .sh-sek { display: flex; padding: .3rem; gap: .15rem; }
  .sh-sek button { display: flex; align-items: center; gap: .45rem; height: 2.6rem; padding: 0 1.05rem; border-radius: 99px; font-weight: 800; font-size: .92rem; color: #6B6888; white-space: nowrap; }
  .sh-sek button:hover { color: #2D2A4A; } .sh-sek button[aria-selected="true"] { background: #FFC629; color: #2D2A4A; }
  .sh-yp { grid-column: -2; justify-self: end; display: flex; align-items: center; gap: .5rem; padding: .35rem 1rem .35rem .4rem; }
  .sh-yp .y { width: 2.2rem; height: 2.2rem; border-radius: 99px; display: grid; place-items: center; color: #fff; background: #FFB81F; }
  .sh-yp b { display: block; font-family: 'Baloo 2', sans-serif; font-size: 1.2rem; line-height: 1; } .sh-yp small { display: block; font-size: .68rem; font-weight: 800; color: #6B6888; line-height: 1.2; }
  .sh-sol { position: absolute; z-index: 5; left: var(--sol); bottom: var(--alt); display: flex; align-items: center; gap: .6rem; }
  .sh-insa { display: flex; align-items: center; gap: .6rem; height: 3.6rem; padding: 0 1.5rem 0 1.2rem; border-radius: 99px; background: #FFC629; color: #2D2A4A; font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: 1.25rem; box-shadow: 0 12px 26px -10px rgba(120,80,0,.6), inset 0 -4px 0 rgba(160,100,0,.22); transition: transform .12s; white-space: nowrap; }
  .sh-insa:hover { background: #FFCF4A; } .sh-insa:active { transform: scale(.96); } .sh-insa svg { width: 1.5rem; height: 1.5rem; }
  .sh-kam { display: flex; padding: .3rem; } .sh-kam button { width: 2.75rem; height: 2.75rem; border-radius: 99px; display: grid; place-items: center; } .sh-kam button:hover { background: #F3EEFB; }
  .sh-ders { position: absolute; z-index: 5; left: 50%; bottom: var(--alt); transform: translateX(-50%); display: flex; align-items: center; gap: .45rem; height: 2.75rem; padding: 0 1.1rem 0 .9rem; font-weight: 800; font-size: .9rem; white-space: nowrap; }
  .sh-ders:hover { background: #FFF6DC; }
  .sh-tepsi { position: absolute; z-index: 7; left: var(--sol); right: 1.25rem; bottom: var(--alt); max-width: 76rem; margin: 0 auto; background: #fff; border-radius: 1.7rem; box-shadow: 0 24px 50px -20px rgba(45,32,84,.65); padding: .75rem .85rem .85rem; animation: shGel .22s ease; }
  @keyframes shGel { from { opacity: 0; transform: translateY(1.2rem); } }
  .sh-tepsi header { display: flex; align-items: center; gap: .6rem; margin-bottom: .6rem; }
  .sh-tur { display: flex; gap: .25rem; padding: .25rem; border-radius: 99px; background: #F5F1FA; } .sh-tur button { display: flex; align-items: center; gap: .4rem; height: 2.5rem; padding: 0 1rem; border-radius: 99px; font-weight: 800; font-size: .88rem; color: #6B6888; white-space: nowrap; } .sh-tur button[aria-selected="true"] { background: #fff; color: #2D2A4A; box-shadow: 0 4px 10px -6px rgba(45,32,84,.6); }
  .sh-tepsi header p { flex: 1; min-width: 0; font-size: .82rem; font-weight: 700; color: #6B6888; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sh-x { width: 2.75rem; height: 2.75rem; border-radius: 99px; display: grid; place-items: center; background: #F5F1FA; flex: none; margin-left: auto; } .sh-x:hover { background: #EAE3F4; }
  .sh-liste { display: flex; gap: .6rem; overflow-x: auto; scrollbar-width: thin; scrollbar-color: #D8CFEA transparent; padding: .15rem .15rem .35rem; overscroll-behavior-x: contain; }
  .sh-urun { position: relative; flex: none; width: 8.6rem; border-radius: 1.2rem; background: #EDE7F7; padding: .35rem .35rem .6rem; text-align: center; transition: transform .12s, background .12s; touch-action: pan-x; }
  .sh-urun:hover { background: #FFEFC2; } .sh-urun:active { transform: scale(.97); }
  .sh-urun canvas { display: block; width: 100%; aspect-ratio: 16 / 13; border-radius: .95rem; background: #E4DCF2; }
  .sh-urun b { display: block; margin: .4rem .2rem .25rem; font-size: .82rem; font-weight: 800; line-height: 1.15; min-height: 1.9rem; display: grid; place-items: center; }
  .sh-urun em { font-style: normal; display: inline-flex; align-items: center; gap: .25rem; padding: .12rem .65rem; border-radius: 99px; background: #fff; font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: .95rem; } .sh-urun em svg { width: .95rem; height: .95rem; color: #F5A300; }
  .sh-urun.az em { color: #6B6888; } .sh-urun.az em svg { color: #B7B0C8; } .sh-urun.kilit canvas { filter: grayscale(1); opacity: .45; } .sh-urun.kilit em { background: #2D2A4A; color: #fff; font-family: inherit; font-size: .74rem; padding: .3rem .65rem; } .sh-urun.kilit em svg { color: #FFC629; width: .8rem; height: .8rem; }
  .sh-cubuk { position: absolute; z-index: 8; left: calc(var(--sol) / 2 + 50% - .6rem); bottom: var(--alt); transform: translateX(-50%); display: flex; align-items: center; gap: .4rem; padding: .5rem; border-radius: 1.6rem; background: #fff; box-shadow: 0 24px 50px -20px rgba(45,32,84,.65); max-width: calc(100vw - 1.5rem); animation: shGel2 .18s ease; }
  @keyframes shGel2 { from { opacity: 0; } }
  .sh-cubuk .ad { padding: 0 .8rem 0 .7rem; min-width: 0; } .sh-cubuk .ad b { display: block; font-family: 'Baloo 2', sans-serif; font-size: 1.1rem; line-height: 1.1; white-space: nowrap; } .sh-cubuk .ad small { display: block; font-size: .76rem; font-weight: 700; color: #6B6888; white-space: nowrap; } .sh-cubuk .ad small.olmaz { color: #B3261E; }
  .sh-tus { display: flex; align-items: center; justify-content: center; gap: .45rem; height: 3rem; min-width: 3rem; padding: 0 1rem; border-radius: 1.15rem; background: #F3EEFB; font-weight: 800; font-size: .88rem; white-space: nowrap; } .sh-tus:hover { background: #E7DEF5; }
  .sh-tus.ana { background: #FFC629; } .sh-tus.ana:hover { background: #FFCF4A; } .sh-tus.ana[disabled] { background: #EDEAF2; color: #8B88A6; cursor: not-allowed; } .sh-tus.kare { padding: 0; }
  .sh-tus em { font-style: normal; color: #6B6888; font-weight: 800; }
  .sh-boya { display: flex; gap: .1rem; } .sh-boya button { width: 2.5rem; height: 3rem; display: grid; place-items: center; } .sh-boya button::before { content: ''; width: 1.6rem; height: 1.6rem; border-radius: 99px; background: var(--b); } .sh-boya button[aria-pressed="true"]::before { box-shadow: 0 0 0 3px #fff, 0 0 0 5.5px #2D2A4A; }
  .sh-kat { display: flex !important; align-items: center; gap: .2rem; margin-top: .25rem; } .sh-kat i { width: 1.15rem; height: .38rem; border-radius: 9px; background: #E3DCEF; } .sh-kat i.on { background: #FFB81F; } .sh-kat i:last-of-type { margin-right: .35rem; }
  .sh-yuk { display: flex; align-items: center; gap: .6rem; height: 3.5rem; padding: 0 .9rem 0 .3rem; border-radius: 1.15rem; background: #FFC629; text-align: left; white-space: nowrap; } .sh-yuk:hover { background: #FFCF4A; } .sh-yuk canvas { height: 2.9rem; width: auto; aspect-ratio: 16 / 13; border-radius: .9rem; background: #E4DCF2; }
  .sh-yuk b { display: block; font-weight: 800; font-size: .92rem; line-height: 1.15; } .sh-yuk small { display: block; font-size: .76rem; font-weight: 700; } .sh-yuk em, .sh-tus.ana em { font-style: normal; display: inline-flex; align-items: center; gap: .25rem; padding: .15rem .6rem; border-radius: 99px; background: #fff; color: #2D2A4A; font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: 1rem; } .sh-yuk em svg, .sh-tus.ana em svg { width: .95rem; height: .95rem; color: #F5A300; }
  .sh-yuk.az { background: #F3EEFB; } .sh-yuk.az small { color: #6B6888; } .sh-yuk.az em svg { color: #B7B0C8; }
  button.sh-yp { text-align: left; } button.sh-yp:hover { background: #FFF6DC; }
  .sh-yol { position: absolute; z-index: 9; top: 5rem; right: 1.25rem; width: 21rem; max-width: calc(100vw - 1.5rem); max-height: calc(100% - 7rem); overflow-y: auto; padding: 1.15rem 1.25rem 1.05rem; border-radius: 1.6rem; background: #fff; box-shadow: 0 24px 50px -20px rgba(45,32,84,.65); animation: shGel2 .18s ease; }
  .sh-yol h3 { font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: 1.45rem; line-height: 1; display: flex; align-items: baseline; gap: .5rem; } .sh-yol h3 small { font-size: .95rem; color: #6B6888; } .sh-yol h4 { margin: 1.1rem 0 .5rem; font-weight: 800; font-size: .95rem; display: flex; justify-content: space-between; gap: .5rem; } .sh-yol h4 small { font-size: .8rem; color: #6B6888; } .sh-yol p { font-size: .84rem; font-weight: 700; color: #6B6888; }
  .sh-yol .cz { height: .7rem; margin: .55rem 0 .35rem; border-radius: 99px; background: #EDE7F7; overflow: hidden; } .sh-yol .cz i { display: block; height: 100%; border-radius: inherit; background: #FFB81F; }
  .sh-yol .ac { display: grid; grid-template-columns: repeat(auto-fill, minmax(7.6rem, 1fr)); gap: .5rem; } .sh-yol figure { margin: 0; } .sh-yol figure canvas { display: block; width: 100%; aspect-ratio: 16 / 13; border-radius: 1rem; background: #E4DCF2; } .sh-yol figcaption { margin-top: .3rem; font-size: .84rem; font-weight: 800; line-height: 1.2; display: flex; justify-content: space-between; gap: .3rem; } .sh-yol figcaption em { font-style: normal; display: inline-flex; align-items: center; gap: .15rem; } .sh-yol figcaption svg { width: .85rem; height: .85rem; color: #F5A300; }
  .sh-yol .hf { display: flex; align-items: center; gap: .35rem; } .sh-yol .hf i { width: 2rem; height: 2rem; flex: none; border-radius: 99px; display: grid; place-items: center; font-style: normal; font-weight: 800; font-size: .85rem; background: #EDE7F7; color: #6B6888; } .sh-yol .hf i.on { background: #FFC629; color: #2D2A4A; } .sh-yol .hf i svg { width: 1.05rem; height: 1.05rem; } .sh-yol .hf span { margin-left: .35rem; font-size: .84rem; font-weight: 700; color: #6B6888; line-height: 1.25; } .sh-yol a { display: inline-block; margin-top: .9rem; font-size: .86rem; font-weight: 800; color: #2D2A4A; text-decoration: underline; text-underline-offset: 3px; }
  .sh-ipucu { position: absolute; z-index: 5; left: var(--sol); bottom: calc(var(--alt) + 4.4rem); max-width: 17rem; padding: .75rem 1rem; border-radius: 1.2rem; background: #2D2A4A; color: #fff; font-weight: 700; font-size: .88rem; line-height: 1.35; } .sh-ipucu::after { content: ''; position: absolute; left: 2rem; bottom: -.45rem; width: 1rem; height: 1rem; background: inherit; transform: rotate(45deg); border-radius: .2rem; }
  .sh.is-insa :is(.sh-sol, .sh-ders, .sh-ipucu), .sh.is-oda :is(.sh-sol, .sh-ders, .sh-ipucu, .sh-tepsi, .sh-cubuk, .sh-sek) { display: none; }
  .sh.is-oda .sh-ders { display: flex; } .sh.is-oda .sh-yp { grid-column: 3; }
  @media (min-width: 768px) { .sh { --sol: 8.5rem; } }
  @media (max-width: 1180px) { .sh-ders { left: auto; right: 1.25rem; transform: none; bottom: calc(var(--alt) + 4.4rem); } }
  @media (max-width: 1360px) { .sh-secim { flex-wrap: wrap; justify-content: center; width: max-content; } }
  @media (max-width: 767px) {
    .sh { --sol: .75rem; --alt: 5.6rem; }
    .sh-ust { top: .75rem; right: .75rem; grid-template-columns: 1fr auto; gap: .55rem; } .sh-ust .hero-seri { font-size: .95rem; padding: .35rem .8rem .35rem .35rem; } .sh-ust .hero-seri .oynat { width: 1.75rem; height: 1.75rem; }
    .sh-sek { grid-row: 2; grid-column: 1 / -1; justify-self: stretch; } .sh-sek button { flex: 1; justify-content: center; padding: 0 .4rem; font-size: .88rem; } .sh-yp { padding: .25rem .8rem .25rem .3rem; } .sh-yp .y { width: 1.9rem; height: 1.9rem; }
    .sh-ders { right: .75rem; bottom: var(--alt); height: 3.2rem; padding: 0 .95rem; } .sh-ders span { display: none; }
    .sh-insa { height: 3.2rem; font-size: 1.1rem; padding: 0 1.15rem 0 .95rem; } .sh-kam { padding: .2rem; } .sh-kam button { width: 2.6rem; }
    .sh-yol { top: 7.6rem; right: .75rem; left: .75rem; width: auto; max-height: calc(100% - 13.5rem); }
    .sh-tepsi { right: .75rem; padding: .6rem; border-radius: 1.5rem; } .sh-tepsi header p { display: none; } .sh-urun { width: 7.4rem; }
    .sh-cubuk { left: .75rem; right: .75rem; transform: none; flex-wrap: wrap; justify-content: center; } .sh-cubuk .ad { flex: 1 1 100%; text-align: center; padding: .15rem 0 .25rem; } .sh-tus { padding: 0 .8rem; flex: 1; } .sh-tus.kare { flex: 0 0 3rem; } .sh-boya { flex: 1 1 100%; justify-content: center; } .sh-secim { width: auto; } .sh-kat { justify-content: center; } .sh-secim .sh-tus { gap: .35rem; padding: 0 .5rem; flex: 1 1 auto; white-space: nowrap; } .sh-secim .sh-tus:not(.kare) svg { display: none; } .sh-secim .sh-tus.kare { flex: 0 0 3rem; } body.sehir-tam .sh { --sol: .75rem; --alt: .75rem; } .sh .sh-arsa { flex-wrap: nowrap; } .sh .sh-arsa .ad { flex: 1; text-align: left; } .sh-yuk { flex: 1 1 100%; } .sh-yuk em { margin-left: auto; } .sh-tur { flex: 1; min-width: 0; } .sh-tur button { flex: 1 1 auto; justify-content: center; padding: 0 .5rem; font-size: .84rem; } .sh-tur button svg { display: none; }
  }
  body.sehir-tam { overflow: hidden; } body.sehir-tam .sh { --sol: 1.25rem; --alt: 1.25rem; position: fixed; inset: 0; z-index: 60; height: 100dvh; } body.sehir-tam .sh-ders { display: none; }
  @media (max-width: 430px) { .sh-kam [data-k="+"], .sh-kam [data-k="-"] { display: none; } }
  @media (max-height: 560px) and (min-width: 768px) { .sh-urun b { min-height: 0; } .sh-urun canvas { aspect-ratio: 2; } }
  @media (prefers-reduced-motion: reduce) { .sh-tepsi, .sh-cubuk { animation: none; } }`;

export function mountSehir({ kok, auth, onInsa = () => {}, onTam = () => {} }) {
  if (!document.getElementById('sh-css')) { const s = document.createElement('style'); s.id = 'sh-css'; s.textContent = CSS; document.head.appendChild(s); }
  const telefon = matchMedia('(max-width: 767px)'), dokun = matchMedia('(pointer: coarse)').matches, sakin = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let T, M, KAT = null, dersDugme = kok.querySelector('.hero-seri');
  kok.classList.add('sh');
  kok.insertAdjacentHTML('afterbegin', `<canvas class="sh-tuval" tabindex="0" role="application" aria-label="Kurduğun şehir. Yapıya dokunarak seçebilir, zemine dokunarak karakterini yürütebilirsin."></canvas><div class="sh-bekle"><i></i><span>Dünyan hazırlanıyor</span></div>
    <div class="sh-ust"><div class="sh-sek sh-kap" role="tablist" aria-label="Alan seç"></div><button type="button" class="sh-yp sh-kap" title="Yol haritan" aria-expanded="false"></button></div>
    <div class="sh-sol"><button type="button" class="sh-insa">${IK.cekic}İnşa et</button><div class="sh-kam sh-kap" role="group" aria-label="Görünüm"><button type="button" data-k="d" aria-label="Görünümü çevir" title="Görünümü çevir">${IK.don}</button><button type="button" data-k="+" aria-label="Yakınlaş" title="Yakınlaş">${IK.arti}</button><button type="button" data-k="-" aria-label="Uzaklaş" title="Uzaklaş">${IK.eksi}</button><button type="button" data-k="tam" aria-label="Tam ekran oyna" title="Tam ekran oyna">${IK.tam}</button></div></div>
    <button type="button" class="sh-ders sh-kap" aria-label="Derslerime in">${IK.asagi}<span>Derslerim</span></button><div data-panel></div>`);
  const $ = s => kok.querySelector(s), tuval = $('.sh-tuval'), bekle = $('.sh-bekle'), panel = $('[data-panel]'), ypEl = $('.sh-yp');
  if (dersDugme) $('.sh-ust').prepend(dersDugme);

  // ---------------------------------------------------------------- durum ve kayıt
  let v = { a: { sehir: [], spor: [], kasaba: [] }, p: { sehir: [], spor: [], kasaba: [] }, v: 0 }, yp = null, yuklendi = false, avatar = null, uid = '', alan = 'sehir';
  let hayal = null, secili = null, tepsi = null, arsa = null, sonTepsi = 'yapi', oda = false, gorunur = true, motor = null, basladi = false;
  const U = id => KAT.urun[id], liste = () => v.a[alan];
  const deger = e => (U(e.t)?.yp || 0) * KAT.kat[(e.s || 1) - 1], arsaFiyat = (n = v.p[alan].length) => KAT.arsa.fiyat + KAT.arsa.artis * n;
  const harcanan = () => KAT ? Object.values(v.a).flat().reduce((t, e) => t + deger(e), 0) + Object.values(v.p).reduce((t, l) => t + l.reduce((q, _, i) => q + arsaFiyat(i), 0), 0) : 0;
  const adi = e => (e.s > 1 && U(e.t).yk?.[e.s - 2]) || U(e.t).ad, sonraki = e => { const s = e.s || 1; return U(e.t).yk && s < 3 ? { s: s + 1, ad: U(e.t).yk[s - 1], yp: U(e.t).yp * (KAT.kat[s] - KAT.kat[s - 1]) } : null; };
  // Arsa sahipliği
  const acik = (x, z) => z === SAHIL ? acik(x, 2) : (x >= 0 && x <= 2 && z >= 0 && z <= 2) || v.p[alan].includes(x + ',' + z);
  const arsaMi = (x, z) => x >= BX[0] && x <= BX[1] && z >= BZ[0] && z <= BZ[1], alinir = (x, z) => arsaMi(x, z) && !acik(x, z) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => arsaMi(x + a, z + b) && acik(x + a, z + b));
  const arsalar = f => { const o = []; for (let x = BX[0]; x <= BX[1]; x++) for (let z = BZ[0]; z <= BZ[1]; z++) if (f(x, z)) o.push([x, z]); return o; };
  const bakiye = () => Math.max(0, (yp || 0) + (KAT?.hediye || 0) - harcanan());
  const sv = () => seviye(yp || 0).sv;
  const boyut = (t, y) => y % 2 ? [U(t).d, U(t).w] : [U(t).w, U(t).d];
  const sakla = () => { try { localStorage.setItem('sehir:' + uid, JSON.stringify(v)); } catch { /* gizli sekme */ } };

  async function iste(govde, ek = {}) {
    const token = await auth.currentUser?.getIdToken();
    let res;
    try { res = await fetch('/api/kasaba', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify(govde), ...ek }); }
    catch { throw Object.assign(new Error('Bağlantı yok. İnternet gelince kaydedilecek.'), { gecici: true }); }
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(d.message || 'Kaydedilemedi.'), { gecici: res.status >= 500 });
    return d;
  }
  const al = d => { const u = q => ({ sehir: q?.sehir || [], spor: q?.spor || [], kasaba: q?.kasaba || [] }); return { a: u(d.a), p: u(d.p), v: d.v || 0 }; };
  async function oku() {
    try { const d = al(await iste({ islem: 'oku' })); if (kirli) return; const ayni = JSON.stringify([d.a, d.p]) === JSON.stringify([v.a, v.p]); v = d; yuklendi = true; sakla(); if (!ayni) { birak(); motor?.kur(); } hud(); }
    catch (e) { console.warn('Şehir okunamadı', e.message); if (e.gecici) setTimeout(oku, 8000); }
  }
  // Değişiklikler toplanıp tek istekte gider
  let kirli = false, zaman = 0, gidiyor = false, uyardi = false;
  function degisti() { kirli = true; sakla(); clearTimeout(zaman); zaman = setTimeout(yaz, 900); }
  async function yaz(ek) {
    clearTimeout(zaman);
    if (!kirli || gidiyor || !yuklendi) { if (kirli) zaman = setTimeout(yaz, 900); return; }
    gidiyor = true; kirli = false;
    try { const d = await iste({ islem: 'yaz', a: v.a, p: v.p, v: v.v }, ek); v.v = d.v; sakla(); uyardi = false; }
    catch (e) {
      if (e.gecici) { kirli = true; zaman = setTimeout(yaz, 8000); if (!uyardi) window.showToast?.(e.message); uyardi = true; }
      else { window.showToast?.(e.message); kirli = false; gidiyor = false; await oku(); }
    }
    gidiyor = false; if (kirli) { clearTimeout(zaman); zaman = setTimeout(yaz, uyardi ? 8000 : 900); }
  }
  addEventListener('pagehide', () => { if (kirli) yaz({ keepalive: true }); });

  const bol = n => Math.floor(n / BLOK), kal = n => ((n % BLOK) + BLOK) % BLOK;
  const merkez = (x, w) => bol(x) * ADIM + KENAR + kal(x) + w / 2, zeminde = z => bol(z) === SAHIL ? KY : BY;
  // Yapı bu yere kurulabilir mi? '' ise kurulur, değilse nedeni döner
  function engel(t, x, z, y, haric = null) {
    const [w, d] = boyut(t, y), bx = bol(x), bz = bol(z), yer = U(t).yer;
    if (bx !== bol(x + w - 1) || bz !== bol(z + d - 1) || bx < BX[0] || bx > BX[1] || bz < BZ[0] || bz > SAHIL) return 'dolu';
    if (bz === SAHIL ? !yer : yer && yer !== 'her') return bz === SAHIL ? 'kara' : 'sahil';
    if (yer === 'kiyi' && (y || kal(z) + d !== BLOK)) return 'sahil';
    if (!acik(bx, bz)) return 'arsa';
    return liste().some(e => { if (e === haric) return false; const [a, b] = boyut(e.t, e.y); return x < e.x + a && e.x < x + w && z < e.z + b && e.z < z + d; }) ? 'dolu' : '';
  }
  const sigar = (...a) => !engel(...a);
  const NEDEN = { dolu: 'Burası dolu, başka yer seç', arsa: 'Bu arsa senin değil, önce satın al', kara: 'Buraya kurulmaz', sahil: 'Bu yapı deniz kenarına kurulur' };
  // Dünya konumundan en yakın uygun kareye: sahil yapıları hep sahile, diğerleri karaya oturur
  function kareye(t, y, px, pz) {
    const [w, d] = boyut(t, y), yer = U(t).yer, tek = (p, w, a, b) => { const k = Math.max(a, Math.min(b, Math.floor(p / ADIM))); return k * BLOK + Math.max(0, Math.min(BLOK - w, Math.round(p - k * ADIM - KENAR - w / 2))); };
    return [tek(px, w, ...BX), yer === 'kiyi' ? SAHIL * BLOK + BLOK - d : yer === 'plaj' ? tek(pz, d, SAHIL, SAHIL) : tek(pz, d, BZ[0], yer === 'her' ? SAHIL : BZ[1])];
  }

  // ---------------------------------------------------------------- arayüz
  function hud() {
    $('.sh-sek').innerHTML = ALAN.map(([k, ad, ik]) => `<button type="button" role="tab" data-alan="${k}" aria-selected="${k === alan}">${IK[ik]}${ad}</button>`).join('');
    ypEl.innerHTML = `<span class="y">${yildizSvg()}</span><span><b>${yp === null || !KAT ? '…' : fmtYp(bakiye())}</b><small>harcanabilir YP</small></span>`;
    ypEl.setAttribute('aria-label', `${bakiye()} harcanabilir yıldız puan. Yol haritanı aç`); if (yolEl) yolCiz();
    const bos = yuklendi && KAT && !Object.values(v.a).flat().length && yp !== null; let ip = $('.sh-ipucu');
    if (bos && !ip) { ip = document.createElement('div'); ip.className = 'sh-ipucu'; kok.append(ip); } if (!bos) ip?.remove(); else ip.textContent = `Bu şehir senin. ${fmtYp(bakiye())} puanın hazır, ilk yapını kur. Ders çalıştıkça yeni puan kazanırsın.`;
  }
  // Yol haritası: seviye, sırada açılacak yapılar ve haftalık hedef
  let yolEl = null, ypVeri = null;
  function yolCiz() {
    const s = seviye(yp || 0), hf = haftaDurum(ypVeri), hepsi = Object.entries(KAT.urun), sira = Math.min(...hepsi.map(q => q[1].sv).filter(n => n > s.sv)), acilan = hepsi.filter(q => q[1].sv === sira), kalan = 25 * (sira - 1) * (sira + 2) - (yp || 0);
    const imza = [yp, hf.n, getTheme()].join(); if (yolEl.dataset.i === imza) return; yolEl.dataset.i = imza;
    yolEl.innerHTML = `<h3>Seviye ${s.sv}<small>${s.unvan}</small></h3><div class="cz" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(s.oran * 100)}" aria-label="Sonraki seviye"><i style="width:${s.oran * 100}%"></i></div><p>${s.sv + 1}. seviyeye ${fmtYp(s.kalan)} puan kaldı</p>
      ${acilan.length ? `<h4>${sira}. seviyede açılacak${sira > s.sv + 1 ? ` <small>${fmtYp(kalan)} puan kaldı</small>` : ''}</h4><div class="ac">${acilan.map(([id, u]) => `<figure data-id="${id}"><canvas width="256" height="208"></canvas><figcaption>${u.ad}<em>${yildizSvg()}${fmtYp(u.yp)}</em></figcaption></figure>`).join('')}</div>` : '<h4>Bütün yapıları açtın</h4><p>Şimdi hepsini en üst seviyeye yükseltebilirsin.</p>'}
      <h4>Bu haftanın hedefi</h4><div class="hf">${Array.from({ length: HAFTA_HEDEF }, (_, i) => `<i class="${i < hf.n ? 'on' : ''}">${i < hf.n ? IK.tamam : i + 1}</i>`).join('')}<span>${hf.tamam ? 'Tamamlandı, aferin!' : `4 gün çalış, ${HAFTA_ODUL} puan kazan`}</span></div>
      <a href="#profil">Puan nasıl kazanılır?</a>`;
    motor?.resimler([...yolEl.querySelectorAll('figure')].map(f => [f.dataset.id, f.querySelector('canvas')]));
  }
  function yolAc(ac = !yolEl) {
    ypEl.setAttribute('aria-expanded', ac); if (!ac) { if (yolEl) { yolEl.remove(); yolEl = null; pano(); } return; }
    if (!KAT || yp === null || yolEl) return; tepsi = null; birak(); yolEl = document.createElement('div'); yolEl.className = 'sh-yol'; yolEl.setAttribute('role', 'dialog'); yolEl.setAttribute('aria-label', 'Yol haritan'); kok.append(yolEl); yolCiz(); if (telefon.matches) onInsa(true);   // destek düğmesi pencerenin üstüne binmesin
  }
  ypEl.addEventListener('click', () => yolAc());
  document.addEventListener('pointerdown', e => { if (yolEl && !yolEl.contains(e.target) && !ypEl.contains(e.target)) yolAc(false); });
  function pano() {
    const ac = !!(tepsi || hayal || secili || arsa) && !oda; kok.classList.toggle('is-insa', ac); onInsa(ac);
    motor?.izgara(!!((tepsi && tepsi !== 'arsa') || hayal)); motor?.arsaGoster(tepsi === 'arsa' || !!arsa);
    if (hayal) return hayalCubuk();
    if (secili) return seciliCubuk();
    if (arsa || tepsi === 'arsa') return arsaCubuk();
    if (!tepsi) { panel.innerHTML = ''; return; }
    const ad = ALAN.find(a => a[0] === alan)[1], ids = Object.keys(KAT.urun).filter(k => tepsi === 'yapi' ? U(k).a === alan || U(k).da === alan : U(k).a === tepsi).sort((a, b) => U(a).sv - U(b).sv || U(a).yp - U(b).yp), b = bakiye();
    panel.innerHTML = `<div class="sh-tepsi" role="dialog" aria-label="İnşa et"><header><div class="sh-tur" role="tablist">${[['yapi', IK[ALAN.find(a => a[0] === alan)[2]], 'Yapılar'], ['plaj', IK.dalga, 'Sahil'], ['sus', IK.agac, 'Süsler'], ['arsa', IK.arsa, 'Arsa al']].map(([k, ik, q]) => `<button type="button" role="tab" data-tur="${k}" aria-selected="${tepsi === k}">${ik}${q}</button>`).join('')}</div><p>${tepsi === 'plaj' ? 'Bunlar deniz kenarına kurulur.' : `Birini seç, sonra ${ad.toLocaleLowerCase('tr')} haritasında yerini belirle.`} Geri verirsen puanının tamamı döner.</p><button type="button" class="sh-x" data-kapat aria-label="Kapat">${IK.kapat}</button></header>
      <div class="sh-liste">${ids.map(id => { const u = U(id), k = u.sv > sv(); return `<button type="button" class="sh-urun${k ? ' kilit' : u.yp > b ? ' az' : ''}" data-urun="${id}"${k ? ' aria-disabled="true"' : ''}><canvas width="256" height="208"></canvas><b>${u.ad}</b><em>${k ? `${IK.kilit}Seviye ${u.sv}` : `${yildizSvg()}${fmtYp(u.yp)}`}</em></button>`; }).join('')}</div></div>`;
    motor?.resimler([...panel.querySelectorAll('.sh-urun')].map(e => [e.dataset.urun, e.querySelector('canvas')]));
  }
  function hayalCubuk() {
    const u = U(hayal.t), az = !hayal.eski && u.yp > bakiye(), olur = hayal.olur && !az;
    panel.innerHTML = `<div class="sh-cubuk"><div class="ad"><b>${hayal.eski ? adi(hayal.eski) : u.ad}</b><small class="${olur ? '' : 'olmaz'}">${az ? `${fmtYp(u.yp - bakiye())} puan daha gerekli` : !hayal.olur ? NEDEN[hayal.ne] || NEDEN.dolu : dokun ? 'Haritada yerine dokun' : 'Haritada yerine tıkla'}</small></div>
      ${u.yer === 'kiyi' ? '' : `<button type="button" class="sh-tus" data-is="cevir">${IK.don}Döndür</button>`}<button type="button" class="sh-tus ana" data-is="koy"${olur ? '' : ' disabled'}>${IK.tamam}Yerleştir</button><button type="button" class="sh-tus kare" data-is="vazgec" aria-label="Vazgeç" title="Vazgeç">${IK.kapat}</button></div>`;
  }
  function seciliCubuk() {
    const u = U(secili.t), n = sonraki(secili), yet = n && n.yp <= bakiye();
    panel.innerHTML = `<div class="sh-cubuk sh-secim"><div class="ad"><b>${adi(secili)}</b>${u.yk ? `<small class="sh-kat" aria-label="Seviye ${secili.s || 1} / 3">${[1, 2, 3].map(i => `<i class="${i <= (secili.s || 1) ? 'on' : ''}"></i>`).join('')}${n ? '' : 'En üst seviye'}</small>` : ''}</div>
      ${n ? `<button type="button" class="sh-yuk${yet ? '' : ' az'}" data-is="yukselt"><canvas width="256" height="208"></canvas><span><b>${n.ad}</b><small>${yet ? 'Yükselt' : `${fmtYp(n.yp - bakiye())} puan daha gerekli`}</small></span><em>${yildizSvg()}${fmtYp(n.yp)}</em></button>` : ''}
      <div class="sh-boya" role="group" aria-label="Renk">${M.RENKLER.map((r, i) => `<button type="button" data-boya="${i}" aria-pressed="${i === secili.r}" aria-label="${RENK_AD[i]}" style="--b:${r[0]}"></button>`).join('')}</div>
      <button type="button" class="sh-tus" data-is="tasi">${IK.tasi}Taşı</button>${u.yer === 'kiyi' ? '' : `<button type="button" class="sh-tus" data-is="dondur">${IK.don}Döndür</button>`}<button type="button" class="sh-tus" data-is="sil">${IK.geri}Geri ver <em>+${fmtYp(deger(secili))}</em></button><button type="button" class="sh-tus kare" data-is="kapat" aria-label="Kapat" title="Kapat">${IK.kapat}</button></div>`;
    if (n) motor?.resimler([[secili.t, panel.querySelector('canvas'), n.s, secili.r]]);
  }
  function arsaCubuk() {
    const f = arsaFiyat(), b = bakiye(), kalan = arsalar(alinir).length;
    panel.innerHTML = `<div class="sh-cubuk sh-arsa"><div class="ad"><b>${arsa ? 'Boş arsa' : kalan ? 'Haritanı büyüt' : 'Bütün arsalar senin'}</b><small class="${arsa && f > b ? 'olmaz' : ''}">${!kalan ? 'Alınacak arsa kalmadı' : !arsa ? 'Sarı çerçeveli arsalardan birine dokun' : f > b ? `${fmtYp(f - b)} puan daha gerekli` : arsa[1] === 2 && arsa[0] % 4 ? 'Sahiliyle birlikte 50 kare' : '25 karelik yeni yer'}</small></div>
      ${arsa ? `<button type="button" class="sh-tus ana" data-is="arsaal"${f > b ? ' disabled' : ''}>Satın al <em>${yildizSvg()}${f}</em></button>` : ''}<button type="button" class="sh-tus kare" data-is="arsakapat" aria-label="Kapat" title="Kapat">${IK.kapat}</button></div>`;
  }
  function arsaSec(x, z) {
    if (!alinir(x, z)) { if (arsaMi(x, z) && !acik(x, z)) window.showToast?.('Bu arsa uzakta kalıyor. Önce kendi yerine bitişik olanı al.'); return false; }
    secili = null; motor.sec(null); arsa = [x, z]; pano(); return true;
  }
  function arsaAl() {
    if (!arsa || !alinir(...arsa) || arsaFiyat() > bakiye()) return; v.p[alan].push(arsa.join()); arsa = null; tepsi = null; motor.kur(true); degisti(); hud(); pano();
  }
  function yukselt() {
    const e = secili, n = e && sonraki(e); if (!n) return; if (n.yp > bakiye()) { window.showToast?.(`${n.ad} için ${fmtYp(n.yp - bakiye())} puan daha gerekli. Ders çalıştıkça puan kazanırsın.`); return; }
    e.s = n.s; motor.guncelle(e, true); degisti(); hud(); seciliCubuk();
  }
  function birak() { if (hayal?.eski) motor?.gizle(hayal.eski, false); hayal = null; secili = null; arsa = null; motor?.hayal(); motor?.sec(null); pano(); }
  function sec(e) { secili = e; hayal = null; tepsi = null; arsa = null; motor.sec(e); pano(); }
  function urunAl(id) {
    const u = U(id);
    if (u.sv > sv()) { window.showToast?.(`${u.ad} ${u.sv}. seviyede açılıyor. Ders çalıştıkça seviyen yükselir.`); return; }
    if (u.yp > bakiye()) { window.showToast?.(`${u.ad} için ${fmtYp(u.yp - bakiye())} puan daha gerekli.`); return; }
    if (Object.values(v.a).flat().length >= KAT.enCok) { window.showToast?.('Haritan doldu. Yeni yer için bir yapıyı geri ver.'); return; }
    let en = null; const o = motor.odak();
    for (const y of u.yer === 'kiyi' ? [0] : [0, 1]) { if (en) break; const [w, d] = boyut(id, y); for (const [bx, bz] of [...arsalar(acik), ...arsalar((x, z) => z === 2 && acik(x, z)).map(q => [q[0], SAHIL])]) for (let x = bx * BLOK; x < bx * BLOK + BLOK; x++) for (let z = bz * BLOK; z < bz * BLOK + BLOK; z++) if (sigar(id, x, z, y)) { const m = (merkez(x, w) - o.x) ** 2 + (merkez(z, d) - o.z) ** 2; if (!en || m < en[2]) en = [x, z, m, y]; } }
    if (!en) { window.showToast?.(`${u.ad} için boş yer kalmadı. Yeni arsa alabilir ya da bir yapıyı taşıyabilirsin.`); return; }
    hayal = { t: id, r: u.r, x: en[0], z: en[1], y: en[3], olur: true }; sonTepsi = tepsi || sonTepsi; motor.hayal(true); pano();
  }
  function olcu() { hayal.ne = engel(hayal.t, hayal.x, hayal.z, hayal.y, hayal.eski); hayal.olur = !hayal.ne; }
  function hayalGit(x, z) { if (!hayal || (hayal.x === x && hayal.z === z)) return; hayal.x = x; hayal.z = z; const once = hayal.ne; olcu(); motor.hayal(); if (once !== hayal.ne) hayalCubuk(); }
  function cevir() {
    if (!hayal || U(hayal.t).yer === 'kiyi') return; const [w0, d0] = boyut(hayal.t, hayal.y), mx = merkez(hayal.x, w0), mz = merkez(hayal.z, d0); hayal.y = (hayal.y + 1) % 4;
    [hayal.x, hayal.z] = kareye(hayal.t, hayal.y, mx, mz); olcu(); motor.hayal(); hayalCubuk();
  }
  function koy() {
    if (!hayal) return; const h = hayal, u = U(h.t); olcu();
    if (!h.olur) { hayalCubuk(); return; }
    if (h.eski) { Object.assign(h.eski, { x: h.x, z: h.z, y: h.y }); motor.guncelle(h.eski); hayal = null; motor.hayal(); degisti(); sec(h.eski); return; }
    if (u.yp > bakiye()) { hayalCubuk(); return; }
    const e = { t: h.t, x: h.x, z: h.z, y: h.y, r: h.r }; liste().push(e); motor.ekle(e, true); degisti(); hud();
    // Süsler arka arkaya konabilir
    if ((u.a === 'sus' || (u.a === 'plaj' && !u.yk)) && u.yp <= bakiye()) { olcu(); motor.hayal(); hayalCubuk(); return; }
    hayal = null; motor.hayal(); tepsi = sonTepsi; pano();
  }
  panel.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const { tur, urun, is, boya } = b.dataset;
    if (tur) { tepsi = tur; if (tur === 'arsa') motor.uzaktan(); pano(); } else if (urun) urunAl(urun); else if ('kapat' in b.dataset) { tepsi = null; pano(); }
    else if (boya !== undefined) { secili.r = +boya; motor.guncelle(secili); degisti(); seciliCubuk(); }
    else if (is === 'cevir') cevir(); else if (is === 'koy') koy(); else if (is === 'vazgec') { const yeni = !hayal.eski; birak(); if (yeni) { tepsi = sonTepsi; pano(); } }
    else if (is === 'kapat') birak(); else if (is === 'yukselt') yukselt(); else if (is === 'arsaal') arsaAl(); else if (is === 'arsakapat') { tepsi = null; birak(); }
    else if (is === 'tasi') { const s = secili; hayal = { t: s.t, r: s.r, x: s.x, z: s.z, y: s.y, eski: s, olur: true }; secili = null; motor.sec(null); motor.gizle(s, true); motor.hayal(true); pano(); }
    else if (is === 'dondur') { const s = secili; for (const k of [1, 2, 3]) { const y = (s.y + k) % 4; const [w0, d0] = boyut(s.t, s.y), [x, z] = kareye(s.t, y, merkez(s.x, w0), merkez(s.z, d0)); if (sigar(s.t, x, z, y, s)) { Object.assign(s, { x, z, y }); motor.guncelle(s); motor.sec(s); degisti(); return; } } window.showToast?.('Dönmesi için yanında boş yer lazım. Önce taşımayı dene.'); }
    else if (is === 'sil') { const s = secili; v.a[alan] = liste().filter(q => q !== s); motor.sil(s); birak(); degisti(); hud(); }
  });
  $('.sh-insa').addEventListener('click', () => { if (!motor) return; tepsi = 'yapi'; pano(); });
  $('.sh-sek').addEventListener('click', e => { const k = e.target.closest('[data-alan]')?.dataset.alan; if (!k || k === alan) return; tepsi = null; birak(); alan = k; try { localStorage.setItem('sehir-alan', k); } catch { /* */ } motor?.kur(); hud(); pano(); });
  $('.sh-kam').addEventListener('click', e => { const k = e.target.closest('button')?.dataset.k; if (k === 'd') motor?.don(); else if (k === 'tam') tamEkran(!tam); else if (k) motor?.yakin(k === '+' ? .8 : 1.25); });
  // Tam ekran: menü ve destek düğmesi gizlenir. Tarayıcı izin vermezse (iPhone) oyun yine sayfanın tamamını kaplar.
  let tam = false;
  function tamEkran(ac) {
    if (tam === ac) return; tam = ac; if (ac) scrollTo(0, 0); document.body.classList.toggle('sehir-tam', ac); onTam(ac);
    const b = $('[data-k="tam"]'), ad = ac ? 'Tam ekrandan çık' : 'Tam ekran oyna'; if (b) { b.innerHTML = ac ? IK.kucult : IK.tam; b.setAttribute('aria-label', ad); b.title = ad; }
    if (ac) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) tamEkran(false); });
  $('.sh-ders').addEventListener('click', () => scrollTo({ top: kok.offsetHeight - 8, behavior: sakin ? 'auto' : 'smooth' }));
  addEventListener('keydown', e => {
    if (!gorunur || !motor || oda || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || document.querySelector('dialog[open]')) return;
    if (e.key === 'Escape' && yolEl) { yolAc(false); return; }
    if (e.key === 'Escape' && (hayal || secili || tepsi || arsa)) { tepsi = null; birak(); return; }
    if (e.key === 'Escape' && tam) { tamEkran(false); return; }
    if (!hayal) return; const [w, d] = boyut(hayal.t, hayal.y), ok = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (e.key.toLowerCase() === 'r') cevir(); else if (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') koy();
    else if (ok) { e.preventDefault(); const [a, b] = motor.yonCevir(...ok), adim = (n, w, q) => { let k = n + q; if (q && bol(k) !== bol(k + w - 1)) k = q > 0 ? bol(k + w - 1) * BLOK : bol(k) * BLOK + BLOK - w; return k; }; hayalGit(...kareye(hayal.t, hayal.y, merkez(adim(hayal.x, w, a), w), merkez(adim(hayal.z, d, b), d))); }
  });

  // ---------------------------------------------------------------- 3B motor
  function motorKur() {
    const r = new T.WebGLRenderer({ canvas: tuval, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.06;
    let kalite = telefon.matches || dokun ? 1 : 2; try { const k = sessionStorage.getItem('sehir-kalite'); if (k !== null) kalite = Math.min(kalite, +k); } catch { /* */ }
    const s = new T.Scene(), dunya = new T.Group(), yapilar = new T.Group(), canli = new T.Group(); s.add(dunya, yapilar, canli); s.background = new T.Color('#A5DAF3');
    const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .84 }), matHayal = new T.MeshStandardMaterial({ vertexColors: true, roughness: .84, transparent: true, opacity: .72 });
    const isikEkle = (sc, k = 1) => { sc.add(new T.HemisphereLight('#FFF7F2', '#B7A6DC', 1.75 * k)); const g = new T.DirectionalLight('#FFEFD6', 2.5 * k); g.castShadow = true; g.shadow.radius = 4; g.shadow.normalBias = .035; g.shadow.bias = -.0004; sc.add(g, g.target); return g; };
    const gunes = isikEkle(s); gunes.position.set(12 + 9, 26, 12 - 14 + 28); gunes.target.position.set(12, 0, 12); { const c = gunes.shadow.camera; c.near = 1; c.far = 110; }
    const kam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 220); let W = 1, H = 1, boy = telefon.matches ? 21 : 21, boyH = boy, aci = Math.PI / 4, aciH = aci; const EG = .62, EN_UZAK = 40, hedef = new T.Vector3(12, 0, 12), hedefH = hedef.clone();
    function kaliteUygula() {
      const g = kalite === 2 ? 4096 : kalite ? 2048 : 1024; if (gunes.shadow.mapSize.x !== g) { gunes.shadow.mapSize.set(g, g); gunes.shadow.map?.dispose(); gunes.shadow.map = null; }
      r.setPixelRatio(Math.min(devicePixelRatio || 1, kalite === 2 ? 2 : kalite ? 1.6 : 1));
      boyutla();
    }
    function boyutla() {
      W = kok.clientWidth || innerWidth; H = kok.clientHeight || innerHeight; r.setSize(W, H, false);
    }
    // Gölge alanı kamerayla birlikte gezer; harita büyüse de gölgeler net kalır
    let gy = 0; function golgeAlani() {
      const y = Math.min(36, Math.ceil(Math.max(boy * W / H * .55, boy * .95) / 3) * 3 + 3), x = Math.round(hedef.x), z = Math.round(hedef.z);
      if (y !== gy) { gy = y; const c = gunes.shadow.camera; c.left = c.bottom = -y; c.right = c.top = y; c.updateProjectionMatrix(); }
      if (gunes.target.position.x !== x || gunes.target.position.z !== z) { gunes.target.position.set(x, 0, z); gunes.position.set(x + 13.5, 39, z + 21); gunes.target.updateMatrixWorld(); }
    }
    function kamera() {
      golgeAlani();
      const o = W / H; kam.top = boy / 2; kam.bottom = -boy / 2; kam.left = -boy * o / 2; kam.right = boy * o / 2;
      kam.position.set(hedef.x + Math.sin(aci) * Math.cos(EG) * 70, Math.sin(EG) * 70, hedef.z + Math.cos(aci) * Math.cos(EG) * 70); kam.lookAt(hedef); kam.updateProjectionMatrix(); kam.updateMatrixWorld();
    }
    // --- yazı dokuları
    const yaziDepo = new Map();
    function yaziMesh(y) {
      const ad = y.metin + y.renk; let d = yaziDepo.get(ad);
      if (!d) { const c = document.createElement('canvas'), x = c.getContext('2d'), f = '800 72px "Baloo 2", sans-serif'; x.font = f; c.width = Math.ceil(x.measureText(y.metin).width) + 16; c.height = 88; x.font = f; x.fillStyle = y.renk; x.textBaseline = 'middle'; x.fillText(y.metin, 8, 49); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; d = { m: new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }), o: c.width / 88 }; yaziDepo.set(ad, d); }
      const m = new T.Mesh(yaziMesh.g ||= new T.PlaneGeometry(1, 1), d.m); m.scale.set(y.h * 1.15 * d.o, y.h * 1.15, 1); m.position.set(y.x, y.y, y.z); if (y.ry === 'ust') m.rotation.x = -Math.PI / 2; else m.rotation.y = y.ry; return m;
    }
    const golgeli = (geo, m = mat) => { const u = new T.Mesh(geo, m); u.castShadow = u.receiveShadow = true; return u; };
    function modelGrubu(t, renk, m = mat, sv = 1) {
      const a = M.modelAl(t, renk, getTheme(), sv), g = new T.Group(); g.add(golgeli(a.geo, m)); a.yazilar.forEach(y => g.add(yaziMesh(y))); g.userData.parca = [];
      a.parca.forEach((p, i) => { const u = golgeli(p.geo, m); u.position.set(...p.p); let G = g; if (p.grup) { G = new T.Group(); G.matrixAutoUpdate = false; G.matrix.copy(p.grup); g.add(G); } G.add(u); const k = []; if (p.kabin) for (let j = 0; j < p.kabin; j++) { const q = golgeli(M.kabinModel(j).geo, m); G.add(q); k.push(q); } g.userData.parca.push({ ...p, u, k, faz: p.faz ?? i * 1.7 }); });
      return g;
    }
    function parcaOynat(P, t) {
      for (const p of P) { const u = p.u, [x, y, z] = p.p, h = t * p.hiz + p.faz;
        switch (p.tur) {
          case 'don': u.rotation[p.eksen || 'y'] = h; break;
          case 'dolap': u.rotation.z = h; p.k.forEach((q, i) => { const a = h + i / p.kabin * 6.2832; q.position.set(x + Math.cos(a) * p.R, y + Math.sin(a) * p.R, z); q.rotation.z = Math.sin(h * 6 + i) * .06; }); break;
          case 'bayrak': u.rotation.y = Math.sin(h * 2.2) * .28; u.scale.y = 1 + Math.sin(h * 4.4) * .05; break;
          case 'zipla': u.position.y = y + Math.abs(Math.sin(h * 2.6)) * .42; u.rotation.x = h; break;
          case 'su': u.position.y = y + Math.sin(h * 5) * .035; u.scale.y = 1 + Math.sin(h * 5) * .06; break;
          case 'tenis': { const q = h * .7 % 2, k = q < 1 ? q : 2 - q; u.position.set((k - .5) * 2.4, .28 + Math.sin(k * Math.PI) * .5, Math.sin(Math.floor(h * .7)) * .35); break; }
          case 'kaykay': { const q = Math.sin(h * 1.6), X = q < 0 ? q * .92 : q * 1.1, dx = X + 1.05; let Y = 0, e = 0; if (dx < .75) { const k = (.75 - dx) / .75; Y = .75 * (1 - Math.sqrt(Math.max(0, 1 - k * k))); e = -Math.asin(Math.min(.98, k)); } u.position.set(X, .06 + Y, 0); u.rotation.z = e; break; }
          case 'yuz': { const a = h * .9; u.position.x = Math.sin(a) * 1.05; u.rotation.y = Math.cos(a) > 0 ? 0 : Math.PI; u.position.y = y + Math.sin(h * 7) * .012; break; }
          case 'futbol': u.position.set(Math.sin(h * .9) * 1.7, y + Math.abs(Math.sin(h * 3.1)) * .16, Math.sin(h * 1.37) * .85); u.rotation.set(h * 4, 0, h * 3); break;
          case 'salla': u.position.y = y + Math.sin(h * 1.5) * .035; u.rotation.x = Math.sin(h * 1.1) * .035; u.rotation.z = Math.sin(h * .8) * .025; break;
          case 'cember': { const X = Math.cos(h) * p.Rx, Z = Math.sin(h) * p.Rz; u.position.set(x + X, y, z + Z); u.rotation.y = Math.atan2(-Math.cos(h) * p.Rz, -Math.sin(h) * p.Rx); break; }
          case 'ucus': { const k = h * .06 % 1, q = Math.max(0, (k - .3) / .7), Y = Math.max(0, q - .4); u.position.set(-1.5 + q * q * 17, y + Y * Y * 16, z); u.rotation.z = Math.min(.3, Y * 1.4); u.scale.setScalar(Math.max(.001, Math.min(.95, k * 12, (1 - q) * 6))); break; }
          case 'gaga': u.rotation.z = -Math.max(0, Math.sin(h * 3)) * .45; break;
          case 'ot': u.position.set(x + Math.sin(h * .23) * .16, y + Math.abs(Math.sin(h * 1.6)) * .015, z); u.rotation.y = Math.sin(h * .23) * .8 + 1.2; break;
          case 'ordek': u.position.set(Math.cos(h) * .5 + .05, y + Math.sin(t * 2.2) * .008, .42 + Math.sin(h) * .22); u.rotation.y = -h - Math.PI / 2; break;
          case 'duman': { const q = h * .35 % 1; u.position.set(x + q * .16, y + q * .75, z); const k = Math.sin(q * Math.PI) * (1 + q); u.scale.setScalar(Math.max(.001, k)); break; }
          case 'balon': u.position.y = y + .35 + Math.sin(h * .8) * .3; u.rotation.y = h * .25; break;
        } }
    }
    // --- zemin
    const kosekare = (w, r0, d = w) => { const e = w / 2, f = d / 2, q = new T.Shape(); q.moveTo(-e + r0, -f); q.lineTo(e - r0, -f); q.absarc(e - r0, -f + r0, r0, -Math.PI / 2, 0); q.lineTo(e, f - r0); q.absarc(e - r0, f - r0, r0, 0, Math.PI / 2); q.lineTo(-e + r0, f); q.absarc(-e + r0, f - r0, r0, Math.PI / 2, Math.PI); q.lineTo(-e, -f + r0); q.absarc(-e + r0, -f + r0, r0, Math.PI, Math.PI * 1.5); return q; };
    const plaka = (b, x, y, z, w, h, r0, renk, pah = .03, d = w) => { const g = new T.ExtrudeGeometry(kosekare(w - pah * 2, r0, d - pah * 2), { depth: h - pah, bevelEnabled: true, bevelSize: pah, bevelThickness: pah, bevelSegments: 2, curveSegments: 10 }); g.rotateX(-Math.PI / 2); g.deleteAttribute('uv'); return b.ekle(g.index ? g.toNonIndexed() : g, renk, x, y - h, z); };
    let seed = 5; const rs = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    let komsuParca = [], agacYer = [], kopuk = null;
    function zemin() {
      komsuParca = []; seed = 5;
      const p = PALET[alan], mv = M.MEVSIM[getTheme()], sehir = alan === 'sehir', kasaba = alan === 'kasaba', benim = arsalar(acik), baska = arsalar((x, z) => !acik(x, z)), var_ = (x, z) => arsaMi(x, z) && acik(x, z);
      dunya.children.slice().forEach(c => { dunya.remove(c); if (c.isInstancedMesh) c.dispose(); });
      s.background.set(mv.kar ? '#B7DCF0' : '#93D3F1'); kare.material.color.set(mv.kar ? '#7FA9E6' : '#FFFFFF');
      // Ada: arka ve yanlarda çayır, önde (z+) boydan boya kumsal
      const X0 = 11.25, a = M.ozelModel(`zemin|${alan}|${getTheme()}|${v.p[alan].slice().sort().join(';')}`, b => {
        plaka(b, X0, -.4, 6.2, 57, .1, 11, mv.kar ? '#C6E6F5' : '#A9E0F6', .02, 60.6); plaka(b, X0, -.26, 5.7, 53, .4, 9, '#E2C48F', .1, 55.4); plaka(b, X0, 0, 5.4, 52, .3, 8.5, p.kum, .1, 53.2); plaka(b, X0, .02, 2, 49.6, .6, 7.5, mv.cim, .1, 46.4);
        for (const [i, j] of benim) { const x = i * ADIM + 4, z = j * ADIM + 4; plaka(b, x, YY, z, 10.6, .4, 1.6, p.kenar, .03); }
        for (const [i, j] of benim) { const x = i * ADIM + 4, z = j * ADIM + 4; plaka(b, x, YY + .012, z, 10, .3, 1.3, p.yol, .02); plaka(b, x, BY - .01, z, 6, .2, .62, p.rim, .045); plaka(b, x, BY, z, 5.06, .1, .3, alan === 'spor' ? mv.cimk : mv.cim, .02); }
        const Y = YY + .013;
        if (p.cizgi) for (const [i, j] of benim) {
          const dik = c => { const m = j * ADIM + 4; for (let k = -2; k <= 2; k++) b.k(c, Y, m + k * .95, .07, .012, .5, p.cizgi, 0); for (const u of [-1, 1]) for (let q = -3; q <= 3; q++) b.k(c + q * .25, Y, m + u * 2.72, .13, .012, .42, p.cizgi, 0); };
          const yat = c => { const m = i * ADIM + 4; for (let k = -2; k <= 2; k++) b.k(m + k * .95, Y, c, .5, .012, .07, p.cizgi, 0); for (const u of [-1, 1]) for (let q = -3; q <= 3; q++) b.k(m + u * 2.72, Y, c + q * .25, .42, .012, .13, p.cizgi, 0); };
          dik(i * ADIM); yat(j * ADIM); if (!var_(i + 1, j)) dik(i * ADIM + ADIM); if (!var_(i, j + 1)) yat(j * ADIM + ADIM);
        }
        if (kasaba) for (const [i, j] of benim) for (let k = 0; k < 17; k++) { const u = rs() * 10 - 1, w = rs() * 10 - 1; if (u > 1 && u < 7 && w > 1 && w < 7) continue; b.t(i * ADIM + u, YY + .01, j * ADIM + w, .05 + rs() * .06, k % 3 ? '#D3AC76' : '#EFD3A5', { sy: .35 }); }
        for (const [i, j] of benim) for (const [u, w, yon] of [[1.24, 1.24, Math.PI * 1.25], [6.76, 6.76, Math.PI * .25]]) { const x = i * ADIM + u, z = j * ADIM + w; const c = new M.Yapi(); if (kasaba) c.s(0, 0, 0, .035, .62, '#97663F', .035, 8).k(0, .6, 0, .16, .2, .16, '#FFE7A3', .03).k(0, .8, 0, .22, .05, .22, '#97663F', .02); else M.ORTAM.lamba(c, 0, 0, yon, 1.15); c.liste.forEach(g => { g.translate(x, BY, z); b.liste.push(g); }); }
        if (sehir) for (const [i, j] of benim) if (var_(i - 1, j) && var_(i, j - 1) && var_(i - 1, j - 1)) for (const [u, w, ry] of [[-1.22, 1.22, 0], [1.22, -1.22, Math.PI]]) { const x = i * ADIM + u, z = j * ADIM + w; b.s(x, BY, z, .035, .85, '#45466A', .03, 8).k(x, BY + .75, z, .15, .42, .13, '#45466A', .03, { ry }); ['#E8604F', '#F7CB56', '#6FC28A'].forEach((q, k) => b.t(x + Math.sin(ry) * .07, BY + 1.06 - k * .125, z + Math.cos(ry) * .07, .042, q, { sz: .5 })); }
        // Satılmamış arsalar: çiçekli çayır ve kayalar
        for (const [i, j] of baska) { const x = i * ADIM + 4, z = j * ADIM + 4; for (let k = 0; k < 3; k++) M.ORTAM.cicekler(b, x + rs() * 5 - 2.5, z + rs() * 5 - 2.5, 7, .45, [['#F48FB1', '#FFD66B', '#FFFFFF'], ['#B9A7F2', '#FFD66B', '#FFFFFF']][k % 2], k + 23 + i * 5 + j); for (let k = 0; k < 2; k++) b.t(x + rs() * 5 - 2.5, .05, z + rs() * 5 - 2.5, .12 + rs() * .16, k ? '#C7BDD8' : '#DCD4E8', { sy: .7 }); }
        // Sahil: deniz kabukları, kayalar, ıslak kum
        for (let i = 0; i < 34; i++) { const x = -12 + rs() * 46, z = 25.6 + rs() * 5.8; b.t(x, .01, z, .03 + rs() * .035, ['#FFFFFF', '#F9C9B6', '#E8CFA0'][i % 3], { sy: .5 }); } for (const [x, z, k] of [[-13.2, 28, 1], [-12.4, 30.2, .7], [35, 27.6, 1.1], [34.4, 30.4, .8], [36, 29.6, .6]]) b.t(x, -.02, z, .6 * k, '#C7BDD8', { sy: .7 }).t(x + .5 * k, -.04, z + .3 * k, .38 * k, '#DCD4E8', { sy: .7 });
      });
      dunya.add(golgeli(a.geo)); seed = 41;
      const deniz = new T.Mesh(new T.PlaneGeometry(500, 500), new T.MeshBasicMaterial({ color: mv.kar ? '#9CCFE8' : '#7CC8EE' })); deniz.rotation.x = -Math.PI / 2; deniz.position.set(12, -.55, 12); dunya.add(deniz);
      kopuk = golgeli(M.ozelModel('kopuk', b => { for (let i = 0; i < 30; i++) b.t(-13 + i * 1.68, 0, Math.sin(i * 1.9) * .16, .95, '#FFFFFF', { sy: .02, sz: .17 }); }).geo, new T.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: .75, depthWrite: false })); kopuk.castShadow = kopuk.receiveShadow = false; dunya.add(kopuk);
      // Arka kenarlardaki komşu mahalle
      const komsu = { sehir: [['apartman', 0], ['market', 3], ['kafe', 5], ['okul', 1], ['apartman', 4], ['ev', 2], ['ev', 3], ['itfaiye', 0], ['apartman', 1], ['kitaplik', 2]], spor: [['salon', 3], ['tribun', 0], ['tirmanma', 1], ['ev', 1], ['apartman', 2], ['kaykay', 5], ['tenis', 2], ['tribun', 4], ['ev', 0]], kasaba: [['ahir', 0], ['kirevi', 3], ['degirmen', 5], ['sera', 2], ['kirevi', 0], ['ahir', 3], ['firin', 1], ['kirevi', 4], ['agacev', 0], ['bostan', 2]] }[alan], kom = [];
      { let u = -4, yan = 0; komsu.forEach(([t, c]) => { const { w, d } = U(t); if (u + w > (yan ? 22 : 26)) { yan++; u = -10; } if (yan > 1) return; const m = u + w / 2, g = modelGrubu(t, c); g.position.set(yan ? -9.75 - d / 2 : m, .02, yan ? m : -17.75 - d / 2); g.rotation.y = yan ? Math.PI / 2 : 0; dunya.add(g); kom.push([g.position.x, g.position.z, w / 2 + .5]); komsuParca.push(...g.userData.parca); u += w + 1.4; }); }
      // Çevredeki ağaçlar tek seferde çizilir; satılmamış arsalar koruluktur, ortası tabela için boş kalır
      const yer = [[], [], []], koy_ = (x, z, ara) => { if (kom.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + .45) || yer.flat().some(q => Math.hypot(q[0] - x, q[1] - z) < ara)) return; yer[(rs() * 3) | 0].push([x, z, .85 + rs() * .5, rs() * 6]); };
      for (const [i, j] of baska) for (let k = 0; k < (kalite ? 7 : 4); k++) { const x = i * ADIM + 1.7 + rs() * 4.6, z = j * ADIM + 1.7 + rs() * 4.6; if (Math.hypot(x - i * ADIM - 4, z - j * ADIM - 4) > 1.5) koy_(x, z, 1.3); }
      for (let i = 0; i < 260; i++) { const x = -12.6 + rs() * 47.6, z = -20.2 + rs() * 44.6; if (x > -9.4 && x < 33.4 && z > -17.4 && z < 25.4) continue; koy_(x, z, 1.7); }
      const tasYeri = (ad, f, l, y) => { if (!l.length) return; const g = M.ozelModel(`cevre|${ad}|${getTheme()}`, f).geo, m = new T.InstancedMesh(g, mat, l.length), q = new T.Matrix4(), e = new T.Euler(), Q = new T.Quaternion(), P = new T.Vector3(), O = new T.Vector3(); l.forEach(([x, z, o, d], i) => m.setMatrixAt(i, q.compose(P.set(x, y, z), Q.setFromEuler(e.set(0, d, 0)), O.setScalar(o)))); m.castShadow = m.receiveShadow = true; dunya.add(m); };
      [['selvi', b => M.ORTAM.selvi(b, 0, 0, 1.5, mv, 2)], ['top', b => M.ORTAM.topAgac(b, 0, 0, .5, .55, mv.agac, 5)], ['top2', b => M.ORTAM.topAgac(b, 0, 0, .42, .42, mv.yaprak, 8)]].forEach(([ad, f], k) => tasYeri(ad, f, yer[k], .02));
      const palm = []; for (let i = BX[0]; i <= BX[1] + 1; i++) palm.push([i * ADIM + (rs() - .5) * .8, 26.3 + rs() * .7, 1 + rs() * .25, rs() * 6], [i * ADIM + (rs() - .5) * 1.2, 28.4 + rs() * 1.4, .85 + rs() * .25, rs() * 6]); for (const i of [-1, 3]) if (!acik(i, 2)) palm.push([i * ADIM + 3, 27, 1.2, 1], [i * ADIM + 5.2, 28.2, 1, 4]);
      tasYeri('palmiye', b => M.palmiye(b, 0, 0, 1.5), palm, 0); agacYer = [...yer.flat(), ...palm];
      arsaGrup.clear(); tabela.clear(); arsaGrup.userData = {};
      for (const [i, j] of arsalar(alinir)) {
        const g = new T.Group(); g.position.set(i * ADIM + 4, 0, j * ADIM + 4); tabela.add(g); const l = golgeli(M.ozelModel('tabela', b => b.s(-.42, 0, 0, .04, .75, '#97663F', .04, 8).s(.42, 0, 0, .04, .75, '#97663F', .04, 8).k(0, .55, 0, 1.3, .72, .09, '#FFF3DF', .05).k(0, .55, 0, 1.36, .1, .12, '#FFC629', .03)).geo); g.add(l); g.rotation.y = Math.PI / 4; g.scale.setScalar(1.45);
        for (const r of [0, Math.PI]) { const q = new T.Group(); q.rotation.y = r; q.add(yaziMesh({ metin: 'ARSA', x: 0, y: 1.1, z: .06, h: .2, ry: 0, renk: '#6B6888' }), yaziMesh({ metin: arsaFiyat() + ' YP', x: 0, y: .83, z: .062, h: .32, ry: 0, renk: '#2D2A4A' })); g.add(q); }
        const c = new T.Group(); c.position.set(i * ADIM + 4, 0, j * ADIM + 4); for (const [x, z, w, d] of [[0, -3, 6.1, .1], [0, 3, 6.1, .1], [-3, 0, .1, 6.1], [3, 0, .1, 6.1]]) { const u = new T.Mesh(kutu, cMat); u.position.set(x, .09, z); u.scale.set(w, .08, d); c.add(u); } const f = new T.Mesh(duzlem, arsaMat); f.position.y = .1; f.scale.set(6, 1, 6); f.renderOrder = 1; c.add(f); c.userData.ad = i + ',' + j; arsaGrup.add(c);
      }
      // Kurulabilir kareler
      let n = 0; const q = new T.Matrix4(); for (const [i, j] of [...benim, ...benim.filter(b => b[1] === 2).map(b => [b[0], SAHIL])]) for (let x = 0; x < BLOK; x++) for (let z = 0; z < BLOK; z++) kare.setMatrixAt(n++, q.makeTranslation(i * ADIM + KENAR + x + .5, (j === SAHIL ? KY : BY) + .012, j * ADIM + KENAR + z + .5)); kare.count = n; kare.instanceMatrix.needsUpdate = true;
    }
    // --- ızgara, seçim ve hayal
    const kare = new T.InstancedMesh(new T.PlaneGeometry(.9, .9).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: .34, depthWrite: false }), 750); kare.visible = false; kare.frustumCulled = false; s.add(kare);
    const kutu = new T.BoxGeometry(1, 1, 1), duzlem = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), arsaMat = new T.MeshBasicMaterial({ color: '#FFE14D', transparent: true, opacity: .28, depthWrite: false }), arsaGrup = new T.Group(), tabela = new T.Group(); arsaGrup.visible = false; s.add(arsaGrup, tabela);
    const taban = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: .8, depthWrite: false, toneMapped: false })); taban.visible = false; taban.renderOrder = 2; s.add(taban);
    const cerceve = new T.Group(); cerceve.visible = false; s.add(cerceve); const cMat = new T.MeshBasicMaterial({ color: '#FFC629' }); for (let i = 0; i < 4; i++) cerceve.add(new T.Mesh(new T.BoxGeometry(1, 1, 1), cMat));
    const nesne = new Map(); let hg = null, hAd = '';
    const yerlestir = (g, e) => { const [w, d] = boyut(e.t, e.y); g.position.set(merkez(e.x, w), zeminde(e.z), merkez(e.z, d)); g.rotation.y = e.y * Math.PI / 2; };
    let yolKirli = true;
    // --- yürüme ızgarası (yarım kare)
    const YX = 84, YZ = 98, X_ = -9, Z_ = -17, dolu = new Uint8Array(YX * YZ), ix = p => Math.max(0, Math.min(YX - 1, Math.floor((p - X_) * 2))), iz = p => Math.max(0, Math.min(YZ - 1, Math.floor((p - Z_) * 2))), yeri = k => [(k % YX) / 2 + X_ + .25, ((k / YX) | 0) / 2 + Z_ + .25];
    function yolGrid() {
      yolKirli = false; dolu.fill(0); for (const e of liste()) { const [w, d] = boyut(e.t, e.y), x = merkez(e.x, w) - w / 2, z = merkez(e.z, d) - d / 2; for (let i = ix(x + .01); i <= ix(x + w - .01); i++) for (let j = iz(z + .01); j <= iz(z + d - .01); j++) dolu[j * YX + i] = 1; }
      for (const [x, z] of agacYer) dolu[iz(z) * YX + ix(x)] = 1; tabela.children.forEach(g => { dolu[iz(g.position.z) * YX + ix(g.position.x)] = 1; });
    }
    const bosMu = (x, z) => !dolu[iz(z) * YX + ix(x)];
    function gorur(a, b) { const u = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(u / .15); for (let i = 1; i < n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; for (const [p, q] of [[.16, 0], [-.16, 0], [0, .16], [0, -.16]]) if (!bosMu(x + p, z + q)) return false; } return true; }
    function yolBul(x0, z0, x1, z1) {
      if (yolKirli) yolGrid(); const bas = iz(z0) * YX + ix(x0), son = iz(z1) * YX + ix(x1), onceki = new Int32Array(YX * YZ).fill(-1), q = [bas]; onceki[bas] = bas; let en = bas, eu = Infinity;
      for (let h = 0; h < q.length; h++) { const k = q[h], x = k % YX, z = (k / YX) | 0, m = (x - son % YX) ** 2 + (z - ((son / YX) | 0)) ** 2; if (m < eu) { eu = m; en = k; } if (k === son) break; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = x + a, Z = z + b, y = Z * YX + X; if (X < 0 || Z < 0 || X >= YX || Z >= YZ || onceki[y] >= 0 || dolu[y] || (a && b && (dolu[z * YX + X] || dolu[Z * YX + x]))) continue; onceki[y] = k; q.push(y); } }
      const yol = []; for (let k = en; k !== bas; k = onceki[k]) yol.push(yeri(k)); yol.push([x0, z0]); yol.reverse(); const o = [yol[0]]; for (let i = 0; i < yol.length - 1;) { let j = yol.length - 1; while (j > i + 1 && !gorur(yol[i], yol[j])) j--; o.push(yol[j]); i = j; } return o.slice(1);
    }
    // --- karakterler
    function kisi(o, olcek = .62) {
      const m = M.karakterModel(o, SECENEK), g = new T.Group(), govde = new T.Group(); g.add(govde); govde.add(golgeli(m.govde.geo)); const uz = (geo, x, y) => { const u = golgeli(geo); u.position.set(x, y, 0); govde.add(u); return u; };
      g.scale.setScalar(olcek); return { g, govde, kol: [uz(m.kol.geo, -.175, .56), uz(m.kol.geo, .175, .56)], bacak: [uz(m.bacak.geo, -.07, .3), uz(m.bacak.geo, .07, .3)], faz: Math.random() * 6, hiz: 0 };
    }
    function yuru(k, dt, hiz) { k.hiz += (hiz - k.hiz) * Math.min(1, dt * 10); k.faz += dt * (3 + k.hiz * 6.5); const a = Math.min(1, k.hiz) * .75, q = Math.sin(k.faz); k.bacak[0].rotation.x = q * a; k.bacak[1].rotation.x = -q * a; k.kol[0].rotation.x = -q * a * .9; k.kol[1].rotation.x = q * a * .9; k.kol[0].rotation.z = -.12; k.kol[1].rotation.z = .12; k.govde.position.y = Math.abs(Math.cos(k.faz)) * a * .05 + (1 - a) * Math.sin(k.faz * .8) * .004; }
    const yonel = (g, a, dt) => { let f = (a - g.rotation.y) % 6.28319; if (f > Math.PI) f -= 6.28319; if (f < -Math.PI) f += 6.28319; g.rotation.y += f * Math.min(1, dt * 11); };
    const zeminY = (x, z) => { const a = ((x % 8) + 8) % 8, b = ((z % 8) + 8) % 8; const i = Math.floor(x / 8), j = Math.floor(z / 8); if (arsaMi(i, j) && acik(i, j)) return a > 1 && a < 7 && b > 1 && b < 7 ? BY : YY; return z > 25.3 ? KY : [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([p, q]) => { const k = Math.floor((x + p) / 8), l = Math.floor((z + q) / 8); return arsaMi(k, l) && acik(k, l); }) ? YY : KY; };
    let ben = null, benYol = [], bosta = 0, benAd = ''; const halka = new T.Mesh(new T.TorusGeometry(.27, .028, 8, 36).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: '#FFC629' })), nokta = new T.Mesh(new T.RingGeometry(.12, .19, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0, depthWrite: false })); s.add(halka, nokta);
    // Öğrencinin karakterini gösteren, aşağı bakan sarı üçgen
    const belirtec = golgeli(M.ozelModel('belirtec', b => b.e([[-.2, .3], [.2, .3], [0, 0]], .13, '#FFC629', 0, 0, 0, undefined, .035)).geo, new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); belirtec.receiveShadow = false; s.add(belirtec);
    function benKur() {
      const o = ozelMi(avatar) ? cozAvatar(avatar) : { ...cozAvatar(''), ten: 1, sacRenk: 1 }, ad = kodlaAvatar(o); if (ad === benAd) return; benAd = ad; const y = kisi(o, .7); y.g.position.set(8, YY, 8); if (ben) { y.g.position.copy(ben.g.position); y.g.rotation.copy(ben.g.rotation); s.remove(ben.g); } ben = y; s.add(ben.g); odaKisi = null;
    }
    function benAdim(dt) {
      const p = ben.g.position; let hiz = 0;
      if (yolKirli) { yolGrid(); if (!bosMu(p.x, p.z)) { const y = yolBul(p.x, p.z, p.x, p.z); let en = null; for (let i = 0; i < YX * YZ; i++) if (!dolu[i]) { const [a, b] = yeri(i), m = (a - p.x) ** 2 + (b - p.z) ** 2; if (!en || m < en[0]) en = [m, a, b]; } if (en) p.set(en[1], p.y, en[2]); benYol = []; } else if (benYol.length) { const h = benYol.at(-1); benYol = yolBul(p.x, p.z, h[0], h[1]); } }
      if (benYol.length) { const [x, z] = benYol[0], u = Math.hypot(x - p.x, z - p.z), a = 1.9 * dt; if (u <= a) { p.x = x; p.z = z; benYol.shift(); } else { p.x += (x - p.x) / u * a; p.z += (z - p.z) / u * a; yonel(ben.g, Math.atan2(x - p.x, z - p.z), dt); } hiz = 1.25; bosta = 0; }
      else if ((bosta += dt) > 9 && !hayal && !sakin) { bosta = 3; const a = Math.random() * 6.28, r1 = 2 + Math.random() * 3.5; git(p.x + Math.cos(a) * r1, p.z + Math.sin(a) * r1, false); }
      else if (bosta > .6) yonel(ben.g, aci + .15, dt * .5);
      p.y += (zeminY(p.x, p.z) - p.y) * Math.min(1, dt * 12); yuru(ben, dt, hiz); halka.position.set(p.x, p.y + .025, p.z); belirtec.position.set(p.x, p.y + 1.02 + (sakin ? 0 : Math.sin(t * 3) * .05), p.z); belirtec.rotation.y = aci; nokta.material.opacity = Math.max(0, nokta.material.opacity - dt * .9);
    }
    function git(x, z, isaret = true) { const y = yolBul(ben.g.position.x, ben.g.position.z, Math.max(-8.9, Math.min(32.9, x)), Math.max(-16.9, Math.min(31.2, z))); benYol = y; if (isaret && y.length) { const [a, b] = y.at(-1); nokta.position.set(a, zeminY(a, b) + .03, b); nokta.material.opacity = .85; } }
    // Kaldırımda gezen insanlar ve yolda dönen araçlar: her biri kendi adasının çevresinde
    const halkaYol = (x0, z0, e, r0) => { const P = [], q = e - r0; for (const [cx, cz, a0] of [[q, -q, -Math.PI / 2], [q, q, 0], [-q, q, Math.PI / 2], [-q, -q, Math.PI]]) for (let i = 0; i <= 8; i++) { const a = a0 + i / 8 * Math.PI / 2; P.push([x0 + cx + Math.cos(a) * r0, z0 + cz + Math.sin(a) * r0]); } const L = [0]; for (let i = 0; i < P.length; i++) { const n = P[(i + 1) % P.length]; L.push(L[i] + Math.hypot(n[0] - P[i][0], n[1] - P[i][1])); } return { P, L, u: L.at(-1) }; };
    const uzerinde = (y, m) => { m = ((m % y.u) + y.u) % y.u; let i = 0; while (y.L[i + 1] < m) i++; const a = y.P[i], b = y.P[(i + 1) % y.P.length], k = (m - y.L[i]) / (y.L[i + 1] - y.L[i] || 1); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
    let halk = [], araclar = [], gemiler = [];
    function canlilar() {
      canli.clear(); halk = []; araclar = []; gemiler = []; if (!sakin) {
        const ada = [[1, 1], [0, 1], [1, 0], [2, 1], [1, 2], [0, 0], [2, 2], [0, 2], [2, 0], ...arsalar((x, z) => acik(x, z) && (x < 0 || x > 2 || z < 0))], ns = kalite === 2 ? 8 : kalite ? 5 : 3;
        for (let i = 0; i < ns; i++) { const [a, b] = ada[(i < 4 ? i : i * 3) % ada.length], k = kisi(rastgeleAvatar({ aksesuar: [0, 0, 1, 0, 3][i % 5], sacRenk: i % 6 }), .6); canli.add(k.g); halk.push({ ...k, y: halkaYol(a * ADIM + 4, b * ADIM + 4, 2.76, .4), m: Math.random() * 20, yon: i % 2 ? 1 : -1, v: .55 + Math.random() * .35 }); }
        const at = { sehir: [['otobus', 1], ['araba', 0], ['araba', 3], ['kamyonet', 2], ['araba', 5]], spor: [['araba', 1], ['otobus', 3]], kasaba: [['kamyonet', 0], ['kamyonet', 3]] }[alan];
        at.forEach(([t, c], i) => { const [a, b] = ada[(i * 2) % ada.length], g = new T.Group(); g.add(golgeli(M.ozelModel(`arac|${t}|${c}`, q => M.ARAC[t](q, M.RENKLER[c])).geo)); canli.add(g); araclar.push({ g, y: halkaYol(a * ADIM + 4, b * ADIM + 4, 3.52, .95), m: Math.random() * 24, v: 0, en: t === 'otobus' ? 1.5 : 1.9 }); });
      }
      [[3, 1, 0], [0, 4, 2]].forEach(([c, k, i]) => { const u = golgeli(M.ozelModel(`gemi|${c}`, b => M.ORTAM.gemi(b, [M.RENKLER[c][1], M.RENKLER[k][0]])).geo); u.position.y = -.62; canli.add(u); gemiler.push({ u, i }); });
    }
    function canliOynat(dt, t) {
      for (const k of halk) { k.m += k.v * k.yon * dt; const [x, z] = uzerinde(k.y, k.m), [x2, z2] = uzerinde(k.y, k.m + .12 * k.yon); k.g.position.set(x, BY, z); k.g.rotation.y = Math.atan2(x2 - x, z2 - z); yuru(k, dt, k.v * 1.05); }
      for (const a of araclar) { const [x, z] = uzerinde(a.y, a.m), [x2, z2] = uzerinde(a.y, a.m + .9), [x3, z3] = uzerinde(a.y, a.m + .2), p = ben.g.position; const dur = Math.hypot(p.x - x2, p.z - z2) < .95; a.v += ((dur ? 0 : a.en) - a.v) * Math.min(1, dt * (dur ? 7 : 1.6)); a.m += a.v * dt; a.g.position.set(x, YY + .012, z); a.g.rotation.y = Math.atan2(-(z3 - z), x3 - x); }
      for (const g of gemiler) { const q = (t * .35 + g.i * 21) % 90 - 45; if (g.i) { g.u.position.set(12 + q, -.62 + Math.sin(t) * .03, 42); g.u.rotation.y = 0; } else { g.u.position.set(45, -.62 + Math.sin(t + 1) * .03, 12 - q); g.u.rotation.y = Math.PI / 2; } }
    }
    // --- çalışma odası
    let odaS = null, odaKisi = null, odaKam = null, odaK = null;
    function odaKur() {
      if (!odaS) { odaS = new T.Scene(); odaS.background = new T.Color('#3A3566'); const g = isikEkle(odaS, .9); g.position.set(5, 8, 6); g.shadow.mapSize.set(2048, 2048); const c = g.shadow.camera; c.left = c.bottom = -4; c.right = c.top = 4; c.far = 20; const l = new T.PointLight('#FFD48A', 4, 4); l.position.set(-.05, 1.25, -.3); odaS.add(l, golgeli(M.odaModel().geo)); odaKam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 60); }
      if (odaKisi === null) { if (odaK) odaS.remove(odaK.g); const o = ozelMi(avatar) ? cozAvatar(avatar) : { ...cozAvatar(''), ten: 1, sacRenk: 1 }; odaK = kisi(o, 1.3); odaK.g.position.set(.35, .07, -1.02); odaK.bacak.forEach(b => { b.rotation.x = -1.45; }); odaS.add(odaK.g); odaKisi = true; }
    }
    function odaCiz(t) {
      odaKur(); const o = W / H, by = o > 1.2 ? 4.7 : 5.2 / o * .92; odaKam.top = by / 2; odaKam.bottom = -by / 2; odaKam.left = -by * o / 2; odaKam.right = by * o / 2; odaKam.position.set(12, 9.5, 12); odaKam.lookAt(-.1, 1.05, -.1); odaKam.updateProjectionMatrix();
      odaK.kol[0].rotation.set(-1.15, 0, .12); odaK.kol[1].rotation.set(-1.2 + Math.sin(t * 7) * .035, 0, -.12 + Math.sin(t * 9) * .07); odaK.govde.rotation.x = .1 + Math.sin(t * .8) * .02; r.shadowMap.needsUpdate = true; r.render(odaS, odaKam);
    }
    // --- resimler (inşa tepsisi)
    const rs2 = new T.Scene(); rs2.background = new T.Color('#E4DCF2'); { const g = isikEkle(rs2); g.position.set(5, 9, 6); g.castShadow = false; } const rKam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 60), resimDepo = new Map(); let sira = [];
    function resim(id, cv, sv = 1, renk = U(id).r) {
      const ad = id + getTheme() + sv + renk; let k = resimDepo.get(ad);
      if (!k) {
        const g = modelGrubu(id, renk, mat, sv); parcaOynat(g.userData.parca, .6); rs2.add(g); const kut = g.children[0].geometry; kut.computeBoundingBox(); const B = kut.boundingBox, bx = Math.max(B.max.x - B.min.x, .8), bz = Math.max(B.max.z - B.min.z, .6); g.position.set(-(B.max.x + B.min.x) / 2, 0, -(B.max.z + B.min.z) / 2); let by = B.max.y; if (id === 'balon') by = 3; if (id === 'dolap') by = 3.6 + (sv - 1) * .35; if (id === 'degirmen') by = Math.max(by, 2.7);
        const gen = (bx + bz) * .72, yuk = (bx + bz) * .72 * Math.sin(EG) + by * Math.cos(EG), o = 16 / 13, h = Math.max(yuk, gen / o) * 1.12; rKam.top = h / 2; rKam.bottom = -h / 2; rKam.left = -h * o / 2; rKam.right = h * o / 2; rKam.position.set(20, 20 * Math.tan(EG) * 1.414 + by / 2, 20); rKam.lookAt(0, by / 2, 0); rKam.updateProjectionMatrix();
        const pr = r.getPixelRatio(), w = 256 / pr, y = 208 / pr; r.setViewport(0, 0, w, y); r.setScissor(0, 0, w, y); r.setScissorTest(true); r.render(rs2, rKam); r.setScissorTest(false); r.setViewport(0, 0, W, H);
        k = document.createElement('canvas'); k.width = 256; k.height = 208; k.getContext('2d').drawImage(tuval, 0, tuval.height - 208, 256, 208, 0, 0, 256, 208); rs2.remove(g); resimDepo.set(ad, k);
      }
      cv.getContext('2d').drawImage(k, 0, 0);
    }
    // --- dokunma
    const isin = new T.Raycaster(), duz = new T.Plane(new T.Vector3(0, 1, 0), -BY), fare = new T.Vector2(), vur = new T.Vector3(), parmak = new Map(); let basla = null, tasi = false, kistir = null, hayalTut = false;
    const ndc = (x, y) => { const k = tuval.getBoundingClientRect(); fare.set((x - k.left) / k.width * 2 - 1, -(y - k.top) / k.height * 2 + 1); isin.setFromCamera(fare, kam); };
    const yere = (x, y) => { ndc(x, y); return isin.ray.intersectPlane(duz, vur) ? { x: vur.x, z: vur.z } : null; };
    const yapiBul = (x, y) => { ndc(x, y); const h = isin.intersectObjects(yapilar.children, true)[0]; if (!h) return null; let o = h.object; while (o && !o.userData.e) o = o.parent; return o?.userData.e || null; };
    const sinirla = () => { hedefH.x = Math.max(-7, Math.min(31, hedefH.x)); hedefH.z = Math.max(-15, Math.min(30, hedefH.z)); };
    const hayalFare = (x, y) => { const p = yere(x, y); if (!p || !hayal) return; hayalGit(...kareye(hayal.t, hayal.y, p.x, p.z)); };
    tuval.addEventListener('pointerdown', e => {
      if (oda || e.button) return; try { tuval.setPointerCapture(e.pointerId); } catch { /* */ } parmak.set(e.pointerId, [e.clientX, e.clientY]);
      if (parmak.size === 2) { const [a, b] = [...parmak.values()]; kistir = { u: Math.hypot(a[0] - b[0], a[1] - b[1]), boy: boyH, a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; tasi = true; hayalTut = false; return; }
      basla = { x: e.clientX, y: e.clientY, hx: hedefH.x, hz: hedefH.z }; tasi = false; hayalTut = false;
      if (hayal && e.pointerType !== 'mouse') { const p = yere(e.clientX, e.clientY), [w, d] = boyut(hayal.t, hayal.y); hayalTut = p && Math.abs(p.x - merkez(hayal.x, w)) < w / 2 + .8 && Math.abs(p.z - merkez(hayal.z, d)) < d / 2 + .8; }
    });
    tuval.addEventListener('pointermove', e => {
      if (oda) return;
      if (!parmak.has(e.pointerId)) { if (hayal && e.pointerType === 'mouse') hayalFare(e.clientX, e.clientY); else if (e.pointerType === 'mouse') imlec(e); return; }
      parmak.set(e.pointerId, [e.clientX, e.clientY]);
      if (parmak.size === 2 && kistir) { const [a, b] = [...parmak.values()]; boyH = Math.max(6, Math.min(EN_UZAK, kistir.boy * kistir.u / Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])))); boy = boyH; return; }
      if (!basla) return; const dx = e.clientX - basla.x, dy = e.clientY - basla.y; if (!tasi && Math.hypot(dx, dy) < (e.pointerType === 'mouse' ? 5 : 9)) return; tasi = elle = true;
      if (hayalTut) { hayalFare(e.clientX, e.clientY); return; }
      const k = boy / H, sx = -dx * k, sy = -dy * k / Math.sin(EG); hedefH.set(basla.hx + Math.cos(aci) * sx + Math.sin(aci) * sy, 0, basla.hz - Math.sin(aci) * sx + Math.cos(aci) * sy); sinirla(); hedef.copy(hedefH); tuval.style.cursor = 'grabbing';
    });
    let elle = false, imT = 0; const imlec = e => { const n = performance.now(); if (n - imT < 90) return; imT = n; tuval.style.cursor = yapiBul(e.clientX, e.clientY) ? 'pointer' : 'grab'; };
    const bitti = (e, iptal) => {
      if (!parmak.delete(e.pointerId)) return; if (parmak.size) { basla = null; return; } kistir = null; const b = basla; basla = null; tuval.style.cursor = ''; if (iptal || tasi || !b) return;
      if (hayal) { hayalFare(e.clientX, e.clientY); if (e.pointerType === 'mouse') koy(); return; }
      const y = yapiBul(e.clientX, e.clientY); if (y) { sec(y); return; }
      const p = yere(e.clientX, e.clientY), ax = p && Math.floor(p.x / ADIM), az = p && Math.floor(p.z / ADIM);
      if (tepsi === 'arsa' || arsa) { if (p && arsaMi(ax, az) && !acik(ax, az)) { arsaSec(ax, az); return; } if (arsa) { tepsi = null; birak(); } return; }
      if (secili || tepsi) { tepsi = null; birak(); return; }
      if (!p) return; const u = p.x - ax * ADIM - 4, w = p.z - az * ADIM - 4;
      if (Math.abs(u) < 2.8 && Math.abs(w) < 2.8 && alinir(ax, az)) { arsaSec(ax, az); return; }
      git(p.x, p.z);
    };
    tuval.addEventListener('pointerup', e => bitti(e)); tuval.addEventListener('pointercancel', e => bitti(e, true));
    tuval.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); boyH = Math.max(6, Math.min(EN_UZAK, boyH * Math.exp(e.deltaY * .008))); }, { passive: false });
    tuval.addEventListener('webglcontextlost', e => { e.preventDefault(); });

    // --- döngü
    const buyuyen = []; let son = 0, kareNo = 0, t = 0, ekranda = true, istek = 0, olcum = [], kurTop = 0;
    const calisir = () => gorunur && ekranda && !document.hidden;
    function dongu(simdi) {
      istek = 0; if (!calisir()) return; istek = requestAnimationFrame(dongu); const gecen = simdi - son; if (gecen < 14.5) return; const dt = Math.min(.05, gecen / 1000); son = simdi; kareNo++; if (!sakin) t += dt;
      if (oda) { odaCiz(t); return; }
      const k = Math.min(1, dt * 9); boy += (boyH - boy) * k; aci += (aciH - aci) * k; hedef.lerp(hedefH, k); kamera();
      benAdim(dt); canliOynat(sakin ? 0 : dt, t);
      if (kopuk) kopuk.position.set(0, -.2 + Math.sin(t * .9) * .03, 32.25 + Math.sin(t * .9) * .22); parcaOynat(komsuParca, t); nesne.forEach(g => { if (g.userData.parca.length) parcaOynat(g.userData.parca, t); }); if (hg) { if (hg.userData.parca.length) parcaOynat(hg.userData.parca, t); hg.position.y = zeminde(hayal.z) + .1 + Math.sin(simdi / 260) * .03; }
      for (let i = buyuyen.length; i--;) { const b = buyuyen[i]; b.t += dt / .42; const q = Math.min(1, b.t) - 1, e = 1 + 2.1 * q * q * q + 1.1 * q * q; b.g.scale.set(.86 + .14 * e, Math.max(.02, e), .86 + .14 * e); if (b.t >= 1) { b.g.scale.setScalar(1); buyuyen.splice(i, 1); } }
      if (sira.length) { const [id, cv, k, c] = sira.shift(); if (cv.isConnected) resim(id, cv, k, c); }
      r.shadowMap.needsUpdate = kalite === 2 || kareNo % 2 === 0;
      r.render(s, kam);
      // Cihaz zorlanıyorsa görüntü kalitesi bir basamak iner, oturum boyunca öyle kalır
      if (kareNo > 40 && kalite > 0 && !sira.length && !buyuyen.length && gecen < 400) { olcum.push(gecen); if (olcum.length >= 60) { const o = olcum.sort((a, b) => a - b)[30]; olcum = []; if (o > 27) { if (++kurTop >= 2) { kurTop = 0; kalite--; try { sessionStorage.setItem('sehir-kalite', kalite); } catch { /* */ } kaliteUygula(); canlilar(); kareNo = 0; } } else kurTop = 0; } }
    }
    const uyan = () => { if (!istek && calisir()) { son = performance.now(); olcum = []; istek = requestAnimationFrame(dongu); } };
    document.addEventListener('visibilitychange', uyan); new IntersectionObserver(l => { ekranda = l[0].isIntersecting; uyan(); }, { threshold: .02 }).observe(kok);
    new ResizeObserver(() => { if (kok.clientWidth && (kok.clientWidth !== W || kok.clientHeight !== H)) { boyutla(); if (calisir()) { kamera(); if (oda) odaCiz(t); else r.render(s, kam); } } }).observe(kok);

    const API = {
      kur(yerinde) { zemin(); canlilar(); yapilar.clear(); nesne.clear(); buyuyen.length = 0; liste().forEach(e => API.ekle(e)); yolKirli = true; r.shadowMap.needsUpdate = true; if (!elle && !yerinde) hedefH.set(telefon.matches ? 12 : 10, 0, telefon.matches ? 17 : 15.5); },   // ilk bakış: yapılar ve kumsal birlikte görünür
      ekle(e, yeni) { if (!U(e.t)) return; const g = modelGrubu(e.t, e.r, mat, e.s || 1); g.userData.e = e; yerlestir(g, e); yapilar.add(g); nesne.set(e, g); yolKirli = true; if (yeni && !sakin) { g.scale.set(.86, .02, .86); buyuyen.push({ g, t: 0 }); } },
      sil(e) { const g = nesne.get(e); if (g) yapilar.remove(g); nesne.delete(e); yolKirli = true; },
      guncelle(e, yeni) { API.sil(e); API.ekle(e, yeni); if (secili === e) API.sec(e); },
      gizle(e, evet) { const g = nesne.get(e); if (g) g.visible = !evet; },
      sec(e) { cerceve.visible = !!e; if (!e) return; const [w, d] = boyut(e.t, e.y), k = .07; cerceve.position.set(merkez(e.x, w), zeminde(e.z) + .05, merkez(e.z, d)); [[0, -d / 2, w + k, k], [0, d / 2, w + k, k], [-w / 2, 0, k, d + k], [w / 2, 0, k, d + k]].forEach(([x, z, a, b], i) => { cerceve.children[i].position.set(x, 0, z); cerceve.children[i].scale.set(a, .06, b); }); },
      izgara(ac) { kare.visible = ac; },
      arsaGoster(ac) { arsaGrup.visible = ac; arsaGrup.children.forEach(g => { g.visible = !arsa || g.userData.ad === arsa.join(); }); },
      uzaktan() { boyH = Math.max(boyH, telefon.matches ? 40 : 30); hedefH.set(12, 0, telefon.matches ? 12 : 9); elle = true; },
      hayal(bas) {
        const ks = hayal?.eski?.s || 1, ad = hayal ? [hayal.t, hayal.r, ks].join('|') : ''; if (ad !== hAd) { if (hg) s.remove(hg); hg = null; hAd = ad; if (hayal) { hg = modelGrubu(hayal.t, hayal.r, matHayal, ks); hg.traverse(o => { o.castShadow = false; }); s.add(hg); } }
        taban.visible = !!hayal; if (!hayal) return; const [w, d] = boyut(hayal.t, hayal.y); yerlestir(hg, hayal); taban.position.set(hg.position.x, zeminde(hayal.z) + .02, hg.position.z); taban.scale.set(w + .16, 1, d + .16); taban.material.depthTest = hayal.olur;   // dolu yerde kırmızı alan binanın üstünden de görünsün
        taban.material.color.set(hayal.olur ? '#FFE14D' : '#F0453A');
        if (bas) { const p = new T.Vector3(hg.position.x, 0, hg.position.z).project(kam); if (Math.abs(p.x) > .7 || Math.abs(p.y) > .55) { hedefH.set(hg.position.x, 0, hg.position.z); sinirla(); } }
      },
      odak: () => hedefH, resimler(l) { sira = l; }, don() { aciH += Math.PI / 2; }, yakin(k) { boyH = Math.max(6, Math.min(EN_UZAK, boyH * k)); },
      yonCevir(a, b) { const k = Math.round((aciH - Math.PI / 4) / (Math.PI / 2)); let x = a, z = b; for (let i = 0; i < ((k % 4) + 4) % 4; i++) [x, z] = [z, -x]; return [x, z]; },
      benKur, uyan,
    };
    benKur(); kaliteUygula(); boyutla(); API.kur(); kamera(); hedef.copy(hedefH); return API;
  }

  async function ac() {
    if (basladi) return; basladi = true;
    try {
      [T, M, KAT] = await Promise.all([import('./uc-boyut.js'), import('./sehir-model.js'), fetch('/sehir-katalog.json').then(r => r.json()), document.fonts?.load('800 40px "Baloo 2"', 'Şığ').catch(() => {})]);
      motor = motorKur(); hud(); pano(); motor.uyan(); requestAnimationFrame(() => requestAnimationFrame(() => { bekle.style.opacity = 0; bekle.style.pointerEvents = 'none'; setTimeout(() => bekle.remove(), 450); }));
    } catch (e) {
      console.error('3B sahne açılamadı', e); bekle.innerHTML = `<span>Bu cihazda 3B görüntü açılamadı.<br>Tarayıcını güncelleyip sayfayı yenilemeyi dene. Derslerin aşağıda.</span>`;
      kok.querySelectorAll('.sh-sol, .sh-sek').forEach(x => x.remove());
    }
  }
  document.addEventListener('tema-degisti', () => motor?.kur());
  try { const k = localStorage.getItem('sehir-alan'); if (ALAN.some(a => a[0] === k)) alan = k; } catch { /* */ }
  hud();
  return {
    basla(key) { avatar = key; uid = auth.currentUser?.uid || ''; try { const c = JSON.parse(localStorage.getItem('sehir:' + uid)); if (c?.a) v = al(c); } catch { /* */ } motor?.benKur(); motor?.kur(); hud(); oku(); if (gorunur) ac(); },
    yp(n, veri) { ypVeri = veri; if (n === yp) { if (yolEl) yolCiz(); return; } yp = n; hud(); if (tepsi && !hayal) pano(); else if (hayal) hayalCubuk(); },
    avatar(key) { if (key === avatar) return; avatar = key; motor?.benKur(); },
    calis(evet) { if (oda === !!evet) return; oda = !!evet; if (oda) { yolAc(false); tepsi = null; birak(); } kok.classList.toggle('is-oda', oda); motor?.uyan(); },
    goster(evet) { gorunur = evet; if (!evet) { tamEkran(false); yolAc(false); } kok.hidden = !evet; if (evet && uid) ac(); motor?.uyan(); },
  };
}
