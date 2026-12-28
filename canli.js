// Öğrenci sayfalarının eğlenceli hareketleri.
//  - düğmeye, menüye, karta dokununca küçük matematik işaretleri ve yıldızlar saçılır
//  - sayfa açılınca kartlar sırayla zıplayarak gelir, menü simgeleri oynar
//  - kutla(): konfeti (seviye atlama, günün görevi bitince)
// Hareketi azalt ayarı açık olan cihazlarda hiçbiri çalışmaz.
//   import { canliBasla, kutla } from './canli.js';
const SAKIN = matchMedia('(prefers-reduced-motion: reduce)');
const RENK = ['#FFC629', '#FF7A59', '#3CC9A6', '#4DB5F0', '#FF7EB3', '#8C7DF5'];
const ISARET = ['+', '−', '×', '÷', '=', 'π', '★', '★'];
const rast = (a, b) => a + Math.random() * (b - a);
const sec = l => l[Math.floor(Math.random() * l.length)];

const CSS = `
  .cn-kat { position: fixed; inset: 0; z-index: 99997; pointer-events: none; overflow: hidden; }
  .cn-kat i { position: absolute; left: 0; top: 0; font: 800 1.15rem/1 'Baloo 2', sans-serif; will-change: transform, opacity; }
  @media (prefers-reduced-motion: no-preference) {
    /* menü simgeleri */
    .side-link:hover > svg, .bottom a:active > svg { animation: cnSalla .55s ease; }
    .side-link.is-on > svg, .bottom .is-on > svg { animation: cnZipla .5s cubic-bezier(.3,1.7,.5,1); }
    .side-logo:hover img { animation: cnSalla .55s ease; }
    /* kısayollar, kutucuk simgeleri */
    .shortcut:hover .tile, .card:hover > .tile, .gorev:hover .halka, summary:hover .tile { animation: cnSalla .6s ease; }
    .soft:hover .tile { animation: cnSalla .6s ease; }
    /* bölüm açılınca içindekiler sırayla gelir */
    .cn-gir { animation: cnGir .5s cubic-bezier(.2,1.35,.4,1) both; animation-delay: calc(var(--cn, 0) * 55ms); }
    /* puan çubuğunda akan şerit */
    .yp-bar i { position: relative; overflow: hidden; }
    .yp-bar i::after { content: ''; position: absolute; inset: 0; background: linear-gradient(110deg, transparent 30%, rgba(255,255,255,.65) 50%, transparent 70%); transform: translateX(-100%); animation: cnParla 2.8s ease-in-out infinite; }
    .yp-pill svg { animation: cnYildiz 5s ease-in-out infinite; }
  }
  @keyframes cnSalla { 0%,100% { transform: none; } 25% { transform: rotate(-13deg) scale(1.12); } 60% { transform: rotate(10deg) scale(1.1); } }
  @keyframes cnZipla { 0% { transform: scale(.6) rotate(-14deg); } 60% { transform: scale(1.18); } 100% { transform: none; } }
  @keyframes cnGir { from { opacity: 0; transform: translateY(18px) scale(.97); } }
  @keyframes cnParla { 55%, 100% { transform: translateX(100%); } }
  @keyframes cnYildiz { 0%, 84%, 100% { transform: none; } 90% { transform: rotate(72deg) scale(1.25); } }`;

let kat = null;
function hazirla() {
  if (!document.getElementById('cn-css')) { const s = document.createElement('style'); s.id = 'cn-css'; s.textContent = CSS; document.head.appendChild(s); }
}
function katman(ust) {
  // Açık pencere (dialog) sayfanın üstünde ayrı bir katmandadır; parçacıklar onun içinde çizilir
  const yer = ust || document.body;
  if (!kat || kat.parentNode !== yer) { kat?.remove(); kat = document.createElement('div'); kat.className = 'cn-kat'; kat.setAttribute('aria-hidden', 'true'); yer.appendChild(kat); }
  return kat;
}
function parca(yer, x, y, metin, renk, kare, sure) {
  const el = document.createElement('i');
  if (metin) { el.textContent = metin; el.style.color = renk; }
  else { el.style.cssText = `width:${rast(7, 11)}px;height:${rast(10, 16)}px;border-radius:3px;background:${renk}`; }
  yer.appendChild(el);
  const a = el.animate(kare(x, y), { duration: sure, easing: 'cubic-bezier(.15,.7,.4,1)', fill: 'both' });
  a.onfinish = a.oncancel = () => el.remove();
}

// Dokunulan yerden küçük bir saçılma
let son = 0;
export function sac(x, y, n = 7, ust = null) {
  if (SAKIN.matches) return;
  hazirla();
  const yer = katman(ust), bas = rast(0, 6.28);
  for (let i = 0; i < n; i++) {
    const aci = bas + i / n * 6.283, uz = rast(34, 62), don = rast(-160, 160);
    parca(yer, x, y, sec(ISARET), sec(RENK), (a, b) => [
      { transform: `translate(${a - 8}px,${b - 10}px) scale(.3)`, opacity: 1 },
      { transform: `translate(${a - 8 + Math.cos(aci) * uz}px,${b - 10 + Math.sin(aci) * uz}px) rotate(${don * .7}deg) scale(1.1)`, opacity: 1, offset: .6 },
      { transform: `translate(${a - 8 + Math.cos(aci) * uz * 1.15}px,${b + 8 + Math.sin(aci) * uz * 1.1}px) rotate(${don}deg) scale(.5)`, opacity: 0 }], rast(560, 760));
  }
}

// Konfeti: iki yandan yukarı fırlayıp aşağı süzülür
export function kutla(n = 70) {
  if (SAKIN.matches) return;
  hazirla();
  const yer = katman(document.querySelector('dialog[open]')), W = innerWidth, H = innerHeight;
  for (let i = 0; i < n; i++) {
    const sol = i % 2 === 0, x0 = sol ? -10 : W + 10, x1 = x0 + (sol ? 1 : -1) * rast(.08, .62) * W, tepe = H * rast(.08, .5), don = rast(-720, 720);
    parca(yer, x0, H * .82, i % 5 === 0 ? '★' : '', sec(RENK), (a, b) => [
      { transform: `translate(${a}px,${b}px) rotate(0deg)`, opacity: 1 },
      { transform: `translate(${x1}px,${tepe}px) rotate(${don * .5}deg)`, opacity: 1, offset: .38, easing: 'cubic-bezier(.4,0,.8,.6)' },
      { transform: `translate(${x1 + rast(-60, 60)}px,${H + 30}px) rotate(${don}deg)`, opacity: 1 }], rast(1900, 3000));
  }
}

// Bölüm değişince içindeki kartlar sırayla gelir
export function sirala(bolum) {
  if (!bolum || SAKIN.matches) return;
  hazirla();
  const l = [...bolum.children].filter(e => e.offsetParent !== null).slice(0, 10);
  l.forEach((e, i) => {
    e.style.setProperty('--cn', i); e.classList.add('cn-gir');
    // Bittiğinde sınıf silinir: kalan bir transform içerideki sabit konumlu öğeleri bozmasın
    e.addEventListener('animationend', ev => { if (ev.target === e) e.classList.remove('cn-gir'); });
  });
}

export function canliBasla() {
  hazirla();
  // Oyun, video ve çizim alanlarında dikkat dağıtmaz
  const DOKUN = 'button, .btn, .side-link, .bottom a, .shortcut, .gorev, .topic-chip, .pill, .card, .tk, [data-nav], a.group, a[class*="bg-"]';
  const KAPALI = 'canvas, video, iframe, input, textarea, select, [data-sakin], .hl-arena, .cz';
  document.addEventListener('pointerdown', e => {
    if (e.button || SAKIN.matches || !(e.target instanceof Element)) return;
    if (e.target.closest(KAPALI) || !e.target.closest(DOKUN)) return;
    const t = performance.now(); if (t - son < 140) return; son = t;
    sac(e.clientX, e.clientY, 7, e.target.closest('dialog[open]'));
  }, { passive: true });
}
