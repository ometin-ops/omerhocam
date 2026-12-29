// Panel açılışı: daktilo önce "HOŞ GELDİN <AD>", sonra günün sözünü yazar; kâğıt büyüyüp panele dönüşür.
// daktiloGoster() -> { ac(ad), bitti }   ac çağrılmazsa 4,5 sn sonra isimsiz başlar. bitti: sahne kapanınca çözülen söz.
// Ekrana dokununca, "Geç" ya da Esc ile atlanır. Bütün hareket tek bir zaman çizelgesinden (kare) hesaplanır.
import { gununSozu } from './sozler.js';
import { daktiloHazirla, daktiloSesi } from './ses.js';

// ---- sahne ölçüleri (birim) ----
const VX = 500, VY = 520;                       // harfin kâğıda vurduğu nokta
const KW = 470, KENAR = 38, ALAN = KW - 2 * KENAR;
const PUNTO = 27, HUCRE = PUNTO * .6, SATIR = 42, SUTUN = Math.floor(ALAN / HUCRE);
const GIRIS = 1.05;                             // makinenin gelişi (sn)
const CEKIM = 1.2;                              // yakın planda da net dursun diye sahne bu kadar büyük çizilir

const kis = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ara = (a, b, u) => a + (b - a) * u;
const yumusak = u => { u = kis(u); return u * u * (3 - 2 * u); };
const cikis = u => 1 - Math.pow(1 - kis(u), 4);
const girisE = u => Math.pow(kis(u), 3);
const geri = (u, s = 1.4) => { u = kis(u) - 1; return 1 + (s + 1) * u * u * u + s * u * u; };
const rast = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const buyuk = s => s.toLocaleUpperCase('tr-TR');

const TUSLAR = ['QWERTYUIOPĞÜ', 'ASDFGHJKLŞİ', 'ZXCVBNMÖÇ.'];

function css(p) {
  return `
  .dk { position: fixed; inset: 0; z-index: 9999; overflow: hidden; cursor: pointer; user-select: none; -webkit-user-select: none; background: #1B1440; }
  .dk * { box-sizing: border-box; }
  .dk-arka, .dk-toz, .dk-vinyet { position: absolute; inset: 0; width: 100%; height: 100%; }
  .dk-arka { background: radial-gradient(60% 55% at 50% 42%, #7A5BE0 0, #4A35A6 38%, rgba(43,30,104,0) 100%), linear-gradient(180deg, #2B1E68 0, #1B1440 62%, #140E33 100%); }
  .dk-isik { position: absolute; left: 50%; top: -20%; width: 130vmin; height: 130%; margin-left: -65vmin; filter: blur(26px); will-change: opacity; }
  .dk-isik::before { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(255,226,150,.42), rgba(255,226,150,0) 78%); clip-path: polygon(43% 0, 57% 0, 96% 100%, 4% 100%); }
  .dk-vinyet { background: radial-gradient(75% 75% at 50% 48%, transparent 55%, rgba(12,7,34,.62) 100%); pointer-events: none; }
  .dk-sahne { position: absolute; left: 0; top: 0; width: ${p(1000)}; height: ${p(1000)}; transform-origin: 0 0; will-change: transform; }
  .dk-sahne > *, .dk-makine > * { position: absolute; }
  .dk-masa { left: ${p(-1500)}; top: ${p(1000)}; width: ${p(4000)}; height: ${p(900)}; background: linear-gradient(180deg, #5A3FB4, #2B1E68 34%, #1B1440); box-shadow: 0 ${p(-2)} 0 rgba(255,255,255,.12); }
  .dk-golge { left: ${p(60)}; top: ${p(968)}; width: ${p(880)}; height: ${p(90)}; border-radius: 50%; background: radial-gradient(closest-side, rgba(8,4,26,.75), rgba(8,4,26,0)); }
  .dk-makine { inset: 0; will-change: transform; }
  .dk-araba { inset: 0; will-change: transform; }
  .dk-araba > *, .dk-pencere > * { position: absolute; }
  /* taşıyıcı */
  .dk-ray { left: ${p(196)}; top: ${p(424)}; width: ${p(608)}; height: ${p(80)}; border-radius: ${p(16)} ${p(16)} 0 0; background: linear-gradient(180deg, #FFE08A, #FFC629 16%, #EFA51C 70%, #B8750C); box-shadow: inset 0 ${p(2)} 0 rgba(255,255,255,.7); }
  .dk-merdane { left: ${p(176)}; top: ${p(484)}; width: ${p(648)}; height: ${p(74)}; border-radius: ${p(9)}; background: linear-gradient(180deg, #15122B 0, #4C4774 22%, #6A6596 32%, #332F56 52%, #1B1836 80%, #0E0B20 100%); }
  .dk-kapak { top: ${p(478)}; width: ${p(20)}; height: ${p(86)}; border-radius: ${p(6)}; background: linear-gradient(180deg, #7F7C93, #F6F5FB 24%, #B3B0C5 45%, #6A6780 80%, #44415C); }
  .dk-topuz { top: ${p(490)}; width: ${p(42)}; height: ${p(62)}; border-radius: ${p(12)}; background: repeating-linear-gradient(180deg, rgba(0,0,0,.28) 0 ${p(3)}, transparent ${p(3)} ${p(8)}), linear-gradient(180deg, #2D2A4A, #67628F 28%, #2D2A4A 62%, #16132C); }
  .dk-kol { left: ${p(96)}; top: ${p(416)}; width: ${p(110)}; height: ${p(96)}; transform-origin: 92% 84%; overflow: visible; }
  /* kâğıt */
  .dk-pencere { left: ${p(150)}; top: ${p(-1000)}; width: ${p(700)}; height: ${p(1556)}; overflow: hidden; }
  .dk-kagit { left: ${p(265 - 150)}; top: ${p(1000)}; width: ${p(KW)}; height: ${p(1250)}; border-radius: ${p(5)}; will-change: transform; transform-origin: 50% 0;
    background: linear-gradient(90deg, rgba(120,84,20,.10), transparent 7%, transparent 93%, rgba(120,84,20,.12)), linear-gradient(180deg, #FFFDF6, #FFF8E8 40%, #FFF5DE);
    box-shadow: 0 0 ${p(46)} rgba(255,220,140,.22), 0 ${p(10)} ${p(34)} rgba(10,4,34,.45); }
  .dk-kagit::before { content: ''; position: absolute; inset: 0; border-radius: inherit; background: repeating-linear-gradient(180deg, transparent 0 ${p(41)}, rgba(108,92,224,.09) ${p(41)} ${p(42)}); }
  .dk-parilti { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; }
  .dk-parilti i { position: absolute; top: -20%; left: 0; width: 46%; height: 140%; background: linear-gradient(90deg, rgba(255,214,110,0), rgba(255,214,110,.55), rgba(255,255,255,.9), rgba(255,214,110,.55), rgba(255,214,110,0)); transform: translateX(-160%); }
  .dk-silindir { left: ${p(115)}; top: ${p(1484)}; width: ${p(KW)}; height: ${p(74)}; background: linear-gradient(180deg, rgba(70,40,10,0), rgba(255,255,255,.35) 24%, rgba(80,46,10,0) 52%, rgba(60,34,10,.26) 84%, rgba(30,16,8,.6)); }
  .dk-h { position: absolute; font-family: 'Courier Prime', 'Courier New', Courier, monospace; font-weight: 700; line-height: 1; text-align: center; color: #2D2A4A; visibility: hidden; white-space: pre; }
  .dk-h.kir { color: #C93D2B; }
  /* gövde */
  .dk-sepet, .dk-govde { left: ${p(120)}; top: ${p(548)}; width: ${p(760)}; height: ${p(480)}; overflow: visible; }
  .dk-cubuk { left: ${p(VX - 5)}; top: ${p(VY - 14)}; width: ${p(10)}; height: ${p(168)}; transform-origin: 50% 100%; visibility: hidden; border-radius: ${p(3)}; background: linear-gradient(90deg, #6D6A84, #FBFAFF 45%, #8B88A3); }
  .dk-cubuk::before { content: ''; position: absolute; left: ${p(-6)}; top: ${p(-2)}; width: ${p(22)}; height: ${p(26)}; border-radius: ${p(4)}; background: linear-gradient(180deg, #F4F3FA, #8F8CA8); }
  .dk-klavuz { left: ${p(VX - 60)}; top: ${p(VY + 14)}; width: ${p(120)}; height: ${p(60)}; overflow: visible; }
  .dk-makara { width: ${p(92)}; height: ${p(92)}; top: ${p(566)}; border-radius: 50%; }
  .dk-tus { border-radius: 50%; display: grid; place-items: center; font: 800 1px/1 'Baloo 2', 'Plus Jakarta Sans', sans-serif; color: #2D2A4A;
    background: radial-gradient(circle at 50% 34%, #FFFFFF 0, #FFF8E6 48%, #F2E2BC 100%); box-shadow: 0 0 0 ${p(3)} #D8D5E8, 0 0 0 ${p(4.5)} #7D7999, 0 ${p(9)} 0 ${p(1)} #17132F, 0 ${p(14)} ${p(10)} rgba(0,0,0,.5), inset 0 ${p(-3)} ${p(5)} rgba(150,104,10,.25); }
  .dk-tus.vurgu { background: radial-gradient(circle at 50% 34%, #FFB9A4 0, #FF8A6B 55%, #E2643F 100%); color: #fff; }
  .dk-bosluk { left: ${p(340)}; top: ${p(916)}; width: ${p(320)}; height: ${p(38)}; border-radius: ${p(19)}; background: linear-gradient(180deg, #FFFFFF, #FFF3D4 60%, #EBD7A6); box-shadow: 0 0 0 ${p(3)} #D8D5E8, 0 0 0 ${p(4.5)} #7D7999, 0 ${p(8)} 0 ${p(1)} #17132F, 0 ${p(14)} ${p(10)} rgba(0,0,0,.45); }
  .dk-gec { position: absolute; right: max(1rem, env(safe-area-inset-right)); top: max(1rem, env(safe-area-inset-top)); z-index: 3; padding: .55rem 1.1rem; border-radius: 9999px; background: rgba(255,255,255,.16); color: #fff; font: 800 .85rem/1.2 'Plus Jakarta Sans', system-ui, sans-serif; border: 1px solid rgba(255,255,255,.28); }
  .dk-gec:focus-visible { outline: 3px solid #FFC629; outline-offset: 2px; }
  .dk-duyuru { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }`;
}

const sepetSvg = `<svg class="dk-sepet" viewBox="0 0 760 480" aria-hidden="true">
  <defs><radialGradient id="dkS" cx=".5" cy=".25" r=".8"><stop offset="0" stop-color="#3B3566"/><stop offset="1" stop-color="#0F0C22"/></radialGradient></defs>
  <path d="M250 8h260v70q-20 92-130 92T250 78z" fill="url(#dkS)"/>
  <g stroke="#A9A6C0" stroke-width="3.4" stroke-linecap="round">${Array.from({ length: 23 }, (_, i) => { const a = Math.PI * (.08 + .84 * i / 22); return `<path d="M${(380 + Math.cos(a) * 34).toFixed(1)} ${(66 + Math.sin(a) * 26).toFixed(1)}L${(380 + Math.cos(a) * 112).toFixed(1)} ${(44 + Math.sin(a) * 92).toFixed(1)}" opacity="${(.45 + .5 * Math.sin(a)).toFixed(2)}"/>`; }).join('')}</g></svg>`;

const govdeSvg = `<svg class="dk-govde" viewBox="0 0 760 480" aria-hidden="true">
  <defs>
    <linearGradient id="dkG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE48F"/><stop offset=".12" stop-color="#FFD04A"/><stop offset=".5" stop-color="#FFBE23"/><stop offset=".86" stop-color="#F09A12"/><stop offset="1" stop-color="#B9660A"/></linearGradient>
    <linearGradient id="dkY" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7A3F00" stop-opacity=".38"/><stop offset=".12" stop-color="#7A3F00" stop-opacity="0"/><stop offset=".88" stop-color="#7A3F00" stop-opacity="0"/><stop offset="1" stop-color="#7A3F00" stop-opacity=".42"/></linearGradient>
    <linearGradient id="dkK" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#17122F"/><stop offset=".3" stop-color="#2A2450"/><stop offset="1" stop-color="#3D3570"/></linearGradient>
    <linearGradient id="dkM" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF"/><stop offset=".5" stop-color="#B5B2C8"/><stop offset="1" stop-color="#716E88"/></linearGradient>
    <linearGradient id="dkP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  </defs>
  <path id="dkGv" d="M58 74Q58 16 112 12L252 6Q286 6 294 36Q312 112 380 112T466 36Q474 6 508 6L648 12Q702 16 702 74L748 402Q756 470 694 474H66Q4 470 12 402z" fill="url(#dkG)"/>
  <path d="M58 74Q58 16 112 12L252 6Q286 6 294 36Q312 112 380 112T466 36Q474 6 508 6L648 12Q702 16 702 74L748 402Q756 470 694 474H66Q4 470 12 402z" fill="url(#dkY)"/>
  <path d="M66 74Q68 24 114 20L250 14Q278 14 287 40Q306 121 380 121T473 40Q482 14 510 14L646 20Q692 24 694 74" fill="none" stroke="url(#dkP)" stroke-width="5" stroke-linecap="round"/>
  <path d="M88 158Q90 142 108 142H652Q670 142 672 158L706 420Q708 446 684 446H76Q52 446 54 420z" fill="url(#dkK)"/>
  <path d="M88 158Q90 142 108 142H652Q670 142 672 158" fill="none" stroke="#0A0718" stroke-opacity=".55" stroke-width="7"/>
  <path d="M54 420Q52 446 76 446H684Q708 446 706 420" fill="none" stroke="#FFE9A8" stroke-opacity=".7" stroke-width="3"/>
  <rect x="336" y="124" width="88" height="13" rx="6.5" fill="url(#dkM)"/><path d="M380 125l1.7 3.6 4 .5-2.9 2.7.7 3.9-3.5-1.9-3.5 1.9.7-3.9-2.9-2.7 4-.5z" fill="#6A5ADF"/>
</svg>`;

const makara = yan => `<svg class="dk-makara" data-mk style="${yan}" viewBox="0 0 92 92" aria-hidden="true"><circle cx="46" cy="46" r="45" fill="#1A1636"/><circle cx="46" cy="46" r="38" fill="#39336A"/><circle cx="46" cy="46" r="38" fill="none" stroke="#C93D2B" stroke-width="4"/><circle cx="46" cy="46" r="30" fill="#D9D7E6"/><g fill="#5E5A7C"><circle cx="46" cy="27" r="6"/><circle cx="62.5" cy="55.5" r="6"/><circle cx="29.5" cy="55.5" r="6"/></g><circle cx="46" cy="46" r="7" fill="#1A1636"/><circle cx="46" cy="46" r="3" fill="#F6F5FB"/></svg>`;

const klavuzSvg = `<svg class="dk-klavuz" viewBox="0 0 120 60" aria-hidden="true"><path d="M-118 74L38 14H82L238 74" fill="none" stroke="#17132F" stroke-width="13" stroke-linejoin="round"/><path d="M-118 79L38 19H82L238 79" fill="none" stroke="#C93D2B" stroke-width="4" stroke-linejoin="round"/><path d="M36 2v30q0 6 6 6h36q6 0 6-6V2" fill="none" stroke="#5E5A7C" stroke-width="7" stroke-linecap="round"/><path d="M36 2v30q0 6 6 6h36q6 0 6-6V2" fill="none" stroke="#ECEAF6" stroke-width="3.4" stroke-linecap="round"/></svg>`;

const kolSvg = `<svg class="dk-kol" viewBox="0 0 110 96" aria-hidden="true"><path d="M101 82Q70 78 48 50T16 18" fill="none" stroke="#5E5A7C" stroke-width="13" stroke-linecap="round"/><path d="M101 80Q70 75 49 48T17 16" fill="none" stroke="#F1F0F8" stroke-width="6" stroke-linecap="round"/><circle cx="16" cy="17" r="13" fill="#FF8A6B"/><circle cx="12" cy="12" r="4" fill="#fff" opacity=".7"/></svg>`;

// ---- metni satırlara böl ----
function sar(metin) {
  const s = []; let a = '';
  for (const k of metin.split(/\s+/)) {
    if (a && (a + ' ' + k).length > SUTUN) { s.push(a); a = k; } else a = a ? a + ' ' + k : k;
  }
  if (a) s.push(a);
  return s;
}
function satirlar(ad, { soz, kisi }) {
  const isim = buyuk((ad || '').trim()).slice(0, 22), bas = isim ? `HOŞ GELDİN ${isim}` : 'HOŞ GELDİN';
  const bp = Math.min(42, ALAN / (bas.length * .6));
  const out = [{ m: bas, punto: bp, x: (KW - bas.length * bp * .6) / 2, y: 74, kir: isim ? 11 : 99, agir: true }];
  let y = 74 + 62;
  for (const m of sar(`“${soz}”`)) { out.push({ m, punto: PUNTO, x: KENAR, y, kir: 999 }); y += SATIR; }
  const k = '— ' + kisi, kp = Math.min(24, ALAN / (k.length * .6));
  y += 14; out.push({ m: k, punto: kp, x: KW - KENAR - k.length * kp * .6, y, kir: 0 });
  return out;
}

// ---- zaman çizelgesi: vuruşlar ve satır başları ----
function cizelge(sat) {
  const top = sat.reduce((a, s) => a + s.m.length, 0);
  const d = kis(3 / top, .024, .055);
  const vur = [], don = [];
  let t = GIRIS + .22, n = 0;
  sat.forEach((s, si) => {
    const c = s.punto * .6;
    if (si) {
      const sure = si === sat.length - 1 ? .34 : .25;
      const o = sat[si - 1]; t += si === 1 ? .16 : .03;
      don.push({ t, sure, x0: o.x + o.m.length * o.punto * .6, x1: s.x, y0: o.y, y1: s.y });
      t += sure + .03;
    }
    [...s.m].forEach((h, i) => {
      vur.push({ t, h, si, i, x: s.x + i * c, c, bos: h === ' ' });
      const oz = .72 + rast(n++) * .56;
      t += d * oz * (s.agir ? 1.45 : 1) * (h === ' ' ? .8 : 1) + (/[,;.]/.test(h) && i < s.m.length - 1 ? .1 : 0);
    });
  });
  return { vur, don, son: t };
}

export function daktiloGoster({ hep = false, dur = false } = {}) {
  const bos = { ac() {}, bitti: Promise.resolve() };
  // Hesaba girişte gösterilir; site içinden (ör. dersten panele) geri dönünce tekrar oynatılmaz.
  if (!hep) try {
    const ref = document.referrer ? new URL(document.referrer) : null;
    if (ref && ref.origin === location.origin && !/^\/(giris|index)?$/.test(ref.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/')) return bos;
  } catch { /* okunamazsa göster */ }

  const az = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = innerWidth, H = innerHeight;
  const sigdir = () => Math.min(W / 520, H / 830, 1.25);
  const U = sigdir() * CEKIM, p = n => +(n * U).toFixed(2) + 'px';

  if (!document.querySelector('link[data-dk]')) {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.dk = '';
    l.href = 'https://fonts.googleapis.com/css2?family=Courier+Prime:wght@700&display=swap'; document.head.appendChild(l);
  }
  const st = document.createElement('style'); st.textContent = css(p); document.head.appendChild(st);
  const el = document.createElement('div'); el.className = 'dk';
  const tuslar = TUSLAR.map((r, ri) => {
    const cap = [43, 45, 48][ri], ad = [48.5, 52, 56][ri], y = [724, 783, 845][ri], x0 = 500 - (r.length - 1) * ad / 2;
    return [...r].map((h, i) => `<span class="dk-tus${(ri + i * 2) % 11 === 3 ? ' vurgu' : ''}" data-tus="${h}" style="left:${p(x0 + i * ad - cap / 2)};top:${p(y - cap / 2)};width:${p(cap)};height:${p(cap)};font-size:${p(cap * .46)}">${h}</span>`).join('');
  }).join('');
  el.innerHTML = `
    <div class="dk-arka"></div><div class="dk-isik"></div><canvas class="dk-toz"></canvas>
    <div class="dk-sahne" aria-hidden="true">
      <div class="dk-masa"></div><div class="dk-golge"></div>
      <div class="dk-makine">
        <div class="dk-araba">
          <div class="dk-ray"></div><div class="dk-topuz" style="left:${p(126)}"></div><div class="dk-topuz" style="left:${p(832)}"></div>
          <div class="dk-merdane"></div><div class="dk-kapak" style="left:${p(164)}"></div><div class="dk-kapak" style="left:${p(816)}"></div>${kolSvg}
          <div class="dk-pencere"><div class="dk-kagit"><div class="dk-parilti"><i></i></div></div><div class="dk-silindir"></div></div>
        </div>
        ${sepetSvg}<div class="dk-cubuk"></div><div class="dk-cubuk"></div><div class="dk-cubuk"></div>${klavuzSvg}
        ${govdeSvg}${makara('left:' + p(206))}${makara('left:' + p(702))}
        ${tuslar}<span class="dk-bosluk" data-tus=" "></span>
      </div>
    </div>
    <div class="dk-vinyet"></div>
    <p class="dk-duyuru" role="status"></p>
    <button type="button" class="dk-gec">Geç</button>`;
  document.body.appendChild(el);
  const kaydir = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden';
  daktiloHazirla();

  const $ = s => el.querySelector(s);
  const sahne = $('.dk-sahne'), makine = $('.dk-makine'), araba = $('.dk-araba'), kagit = $('.dk-kagit'), pencere = $('.dk-pencere'), silindir = $('.dk-silindir'), kol = $('.dk-kol'),
    klavuz = $('.dk-klavuz'), masa = $('.dk-masa'), golge = $('.dk-golge'), parilti = $('.dk-parilti i'), isik = $('.dk-isik'), vinyet = $('.dk-vinyet'), gec = $('.dk-gec');
  const cubuk = [...el.querySelectorAll('.dk-cubuk')], makaralar = [...el.querySelectorAll('[data-mk]')], tusEl = [...el.querySelectorAll('.dk-tus')], tus = {};
  el.querySelectorAll('[data-tus]').forEach(e => { tus[e.dataset.tus] = e; });

  // toz ve ışıltı
  const tuval = $('.dk-toz'), g = tuval.getContext('2d');
  const boyut = () => { W = innerWidth; H = innerHeight; tuval.width = W; tuval.height = H; };
  boyut(); addEventListener('resize', boyut);
  const leke = document.createElement('canvas'); leke.width = leke.height = 64;
  { const c = leke.getContext('2d'), r = c.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,240,200,1)'); r.addColorStop(.35, 'rgba(255,214,120,.55)'); r.addColorStop(1, 'rgba(255,200,90,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); }
  function toz(t, son) {
    g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 34; i++) {
      const dr = .3 + rast(i) * .7, x = ((rast(i + 50) + t * .012 * (rast(i + 9) - .4) + Math.sin(t * .5 + i) * .01) % 1 + 1) % 1 * W, y = ((rast(i + 90) - t * .02 * dr) % 1 + 1) % 1 * H, b = i % 7 === 0 ? 46 + 50 * dr : 5 + 9 * dr;
      g.globalAlpha = (i % 7 === 0 ? .1 : .4) * (.6 + .4 * Math.sin(t * 1.6 + i * 2)); g.drawImage(leke, x - b / 2, y - b / 2, b, b);
    }
    if (son > 0 && son < 1.7) for (let i = 0; i < 46; i++) {      // söz bitince altın kıvılcımlar
      const a = -Math.PI * (.05 + .9 * rast(i + 200)), v = (.25 + rast(i + 300) * .75) * Math.min(W, H) * .75, u = 1 - Math.exp(-son * 2.6), b = (6 + 15 * rast(i + 400)) * (1 - son / 1.7);
      g.globalAlpha = kis(1.5 - son) * .95; g.drawImage(leke, W / 2 + Math.cos(a) * v * u - b / 2, H * .6 + Math.sin(a) * v * u + son * son * 70 - b / 2, b, b);
    }
    g.globalAlpha = 1;
  }

  // ---- metin ----
  let sat = null, cz = null, harf = [], yazili = 0, sesI = 0, sesD = 0, sesS = false;
  function metinKur(ad) {
    const soz = gununSozu();
    soz.soz = soz.soz.replaceAll("'", '’'); sat = satirlar(ad, soz); cz = cizelge(sat); harf = [];
    const f = document.createDocumentFragment();
    cz.vur.forEach((v, i) => {
      if (v.bos) { harf.push(null); return; }
      const s = sat[v.si], e = document.createElement('span'), r = rast(i + 7);
      e.className = 'dk-h' + (v.i >= s.kir ? ' kir' : ''); e.textContent = v.h;
      e.style.cssText = `left:${p(v.x)};top:${p(s.y - s.punto * .55)};width:${p(v.c)};font-size:${p(s.punto)};opacity:${(.84 + r * .16).toFixed(2)};transform:translateY(${p((r - .5) * 1.8)}) rotate(${((rast(i + 60) - .5) * 2.2).toFixed(2)}deg);text-shadow:0 0 ${p(.7 + r * .7)} currentColor`;
      f.appendChild(e); harf.push(e);
    });
    kagit.appendChild(f);
    $('.dk-duyuru').textContent = `${sat[0].m}. Günün sözü: ${soz.soz} ${soz.kisi}`;
  }

  // ---- tek kare ----
  const BEKLE = 1.8;                    // söz bittikten sonra okuma süresi
  let basili = new Set();
  function kare(t, cik = 0) {           // cik: 0..1 kapanış
    const giris = cikis(t / 1);
    // yazılan harfler, taşıyıcı ve kâğıt konumu
    let kx = sat ? sat[0].x : KENAR, ky = 74, kolA = 0, vurdu = 99, n = 0, sonV = null;
    if (cz) {
      while (n < cz.vur.length && cz.vur[n].t <= t) n++;
      if (n) { const v = sonV = cz.vur[n - 1]; vurdu = t - v.t; kx = v.x + v.c * cikis((vurdu - .012) / .03); ky = sat[v.si].y; }
      for (const d of cz.don) if (t >= d.t && t < d.t + d.sure + .1) {
        const u = (t - d.t) / d.sure;
        if (!n || cz.vur[n - 1].t < d.t) { kx = ara(d.x0, d.x1, yumusak(kis((u - .18) / .82))); ky = ara(d.y0, d.y1, geri(u / .5, 1.1)); }
        kolA = Math.sin(Math.PI * kis(u)) * 34;
      }
      for (; yazili < n; yazili++) if (harf[yazili]) harf[yazili].style.visibility = 'visible';
      for (; yazili > n; yazili--) if (harf[yazili - 1]) harf[yazili - 1].style.visibility = '';
    }
    const sonra = cz ? t - cz.son : -1, S = yumusak(sonra / .75);
    ky += 78 * S;
    if (S) kx = ara(kx, KW / 2, S);                      // sonda kâğıt ortalanır
    const beslen = geri((t - .45) / .5, 1);              // kâğıdın makineye girişi
    const c = VX - (265 + kx), py = VY - ara(-60, ky, beslen);
    araba.style.transform = `translate3d(${p(c)},0,0)`;
    kol.style.transform = `rotate(${kolA.toFixed(1)}deg)`;
    // makinenin gelişi
    const sars = vurdu < .09 ? Math.exp(-vurdu * 45) * (sonV && sat[sonV.si].agir ? 1.6 : .9) : 0;
    const inis = t > .55 && t < 1 ? Math.sin((t - .55) * 22) * Math.exp(-(t - .55) * 9) * 7 : 0;
    const ck = girisE(cik * 1.5);
    makine.style.transform = `translate3d(0,${p((1 - giris) * 900 + inis + sars * 1.6 )},0)`;
    golge.style.opacity = (giris * (1 - ck)).toFixed(3);
    golge.style.transform = `scale(${ara(.5, 1, giris).toFixed(3)})`;
    tusEl.forEach((e, i) => {
      const u = (t - .38 - i * .013) / .3;
      if (u < 1.2) e.style.transform = `scale(${Math.max(0, geri(u, 2.6)).toFixed(3)})`;
      else if (!e._tm) { e._tm = 1; e.style.transform = ''; }
    });
    // vuran harf çubukları ve basılan tuşlar
    cubuk.forEach(b => { b.style.visibility = 'hidden'; });
    const yeni = new Set(); let kald = 0;
    if (cz) for (let i = Math.max(0, n - 3); i < Math.min(cz.vur.length, n + 2); i++) {
      const v = cz.vur[i], a = t - v.t; if (a < -.045 || a > .1) continue;
      const bas = a < 0 ? 1 + a / .045 : 1 - a / .1;
      const e = tus[buyuk(v.h)] || (v.bos ? tus[' '] : null);
      if (e && t > 1.150) { e.style.transform = `translate3d(0,${p(8 * yumusak(bas))},0) scale(.97)`; yeni.add(e); }
      if (!v.bos) { const b = cubuk[i % 3], yon = rast(i + 21) - .5; b.style.visibility = ''; b.style.transform = `rotate(${(yon * 190 * (1 - (a < 0 ? girisE(bas) : cikis(bas)))).toFixed(1)}deg)`; kald = Math.max(kald, bas); }
    }
    basili.forEach(e => { if (!yeni.has(e)) e.style.transform = ''; }); basili = yeni;
    klavuz.style.transform = `translate3d(0,${p(-9 * kald)},0)`;
    makaralar.forEach(m => { m.style.transform = `rotate(${(-n * 9 - S * 60 - t * 4).toFixed(1)}deg)`; });
    // kamera
    const ilerle = cz ? kis((t - GIRIS) / (cz.son - GIRIS)) : 0, taban = sigdir(), dar = W < 640;
    const z = ara(ara(1.12, dar ? 1.120 : 1.360, yumusak((t - .3) / .9)), 1, yumusak(ilerle * .75 + S * .25));
    const takip = dar ? .8 : .62;
    const kagitUst = py, orta = (Math.min(kagitUst - 34, 330) + 770) / 2;
    const cy = ara(ara(640, 560, giris), orta, yumusak(ilerle)), cx = VX + c * takip;
    let ol = taban * z * (1 + S * .02 * kis((sonra - .5) / 1.5)) / U;
    let sx = W / 2 - cx * U * ol, sy = H * (dar ? .5 : .5) - cy * U * ol + sars * 1.2;
    // kapanış: makine aşağı iner, kâğıt kameraya gelip ekranı kaplar
    if (ck > 0) {
      const kM = py + 210, hz = 1 + 3.4 * ck;
      const px = (265 + KW / 2 + c), k2 = ol * hz;
      const ex = W / 2, ey = sy + kM * U * ol;
      sx = ex - px * U * k2; sy = ara(ey, H / 2, yumusak(ck)) - kM * U * k2; ol = k2;
      pencere.style.height = p(1556 + 1300 * ck);
    } else pencere.style.height = '';
    silindir.style.opacity = (1 - kis(ck * 6)).toFixed(3);
    const asagi = p(1100 * yumusak(cik * 1.7)), sol = (1 - kis((cik - .3) / .25)).toFixed(3);
    for (const e of altlar) { e.style.translate = ck ? `0 ${asagi}` : ''; e.style.opacity = ck ? sol : ''; }
    sahne.style.transform = `translate3d(${sx.toFixed(2)}px,${sy.toFixed(2)}px,0) scale(${ol.toFixed(4)})`;
    kagit.style.transform = `translate3d(0,${p(py)},0) rotate(${(S * -.5 + ck * .5 - (beslen < 1 ? (1 - beslen) * 1.5 : 0)).toFixed(3)}deg)`;
    parilti.style.transform = `translateX(${ara(-190, 360, yumusak((sonra - .35) / 1)).toFixed(1)}%) skewX(-14deg)`;
    isik.style.opacity = (yumusak((t - .1) / .9) * (.9 + .1 * Math.sin(t * 2)) * (1 - ck)).toFixed(3);
    gec.style.opacity = (yumusak((t - .6) / .4) * (1 - kis(cik * 4))).toFixed(2);
    el.style.opacity = (1 - yumusak((cik - .62) / .38)).toFixed(3);
    vinyet.style.opacity = (1 - kis(ck * 4)).toFixed(3);
    toz(t, sonra);
    return n;
  }
  const altlar = [$('.dk-ray'), $('.dk-merdane'), kol, ...el.querySelectorAll('.dk-topuz,.dk-kapak,.dk-sepet,.dk-klavuz,.dk-govde,.dk-makara,.dk-tus,.dk-bosluk'), masa];

  // ---- oynat ----
  let hazir = false, bas = performance.now(), t = 0, cikT = null, bittiMi = false, coz;
  const bitti = new Promise(r => { coz = r; });
  function kapat() {
    if (bittiMi) return; bittiMi = true;
    removeEventListener('resize', boyut); removeEventListener('keydown', kac);
    document.documentElement.style.overflow = kaydir;
    el.remove(); st.remove(); coz();
  }
  function atla() { if (cikT === null) { cikT = performance.now(); el.style.pointerEvents = 'none'; if (!az) daktiloSesi('cek'); } }
  function kac(e) { if (e.key === 'Escape') atla(); }
  addEventListener('keydown', kac);
  el.addEventListener('click', atla);

  function dongu(simdi) {
    if (bittiMi) return;
    t = (simdi - bas) / 1000;
    // İsim gelene kadar makine kurulmuş hâlde bekler
    if (!hazir) { if (t > GIRIS) { bas = simdi - GIRIS * 1000; t = GIRIS; } }
    else if (!cz) metinKur(ad0);
    if (az && cz) t = cz.son + 2;                        // hareket azaltma: yazı hazır gelir
    const cik = cikT === null ? 0 : kis((simdi - cikT) / (az ? 350 : 950));
    const n = az && cik ? (el.style.opacity = 1 - cik, 0) : kare(t, cik);
    if (cz && !az && cikT === null) {
      for (; sesI < n; sesI++) if (t - cz.vur[sesI].t < .07) daktiloSesi(cz.vur[sesI].bos ? 'bosluk' : 'tus', sat[cz.vur[sesI].si].agir ? 1 : .75);
      while (sesD < cz.don.length && cz.don[sesD].t <= t) { if (t - cz.don[sesD].t < .1) daktiloSesi('satir', sesD === 0 || sesD === cz.don.length - 1 ? 1 : .6); sesD++; }
      if (!sesS && t > cz.son + .1) { sesS = true; daktiloSesi('zil'); }
    }
    if (cz && cikT === null && (az ? simdi - azBas > 3200 : t > cz.son + BEKLE)) atla();
    if (cik >= 1) return kapat();
    requestAnimationFrame(dongu);
  }
  let ad0 = '', azBas = 0;
  function ac(ad) { if (hazir) return; ad0 = ad || ''; hazir = true; azBas = performance.now(); }
  if (dur) { ac(dur); metinKur(ad0); return { kare, cz, sat, bitti, kapat }; }      // tek kare inceleme
  setTimeout(() => ac(), 4500);
  // Sekme arka plandaysa çizim durur; sayfa hiçbir koşulda kapalı kalmasın
  setTimeout(() => { if (!bittiMi && document.visibilityState === 'visible') kapat(); }, 22000);
  requestAnimationFrame(x => { bas = x; dongu(x); });
  return { ac, bitti };
}
