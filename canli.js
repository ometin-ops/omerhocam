// Öğrenci sayfalarının sade hareketleri: menü simgeleri oynar, bölüm açılınca kartlar kısa bir sırayla gelir.
// Tıklama ve kutlama efekti (saçılma, konfeti) bilerek yok.
// Hareketi azalt ayarı açık olan cihazlarda hiçbiri çalışmaz.
//   import { canliBasla, sirala } from './canli.js';
const SAKIN = matchMedia('(prefers-reduced-motion: reduce)');

const CSS = `
  @media (prefers-reduced-motion: no-preference) {
    /* menü simgeleri */
    .side-link:hover > svg, .bottom a:active > svg { animation: cnSalla .55s ease; }
    .side-link.is-on > svg, .bottom .is-on > svg { animation: cnZipla .5s cubic-bezier(.3,1.7,.5,1); }
    .side-logo:hover img { animation: cnSalla .55s ease; }
    /* kısayollar, kutucuk simgeleri */
    .shortcut:hover .tile, .card:hover > .tile, .gorev:hover .halka, summary:hover .tile { animation: cnSalla .6s ease; }
    .soft:hover .tile { animation: cnSalla .6s ease; }
    /* bölüm açılınca içindekiler sırayla gelir */
    .cn-gir { animation: cnGir .24s ease-out backwards; animation-delay: calc(var(--cn, 0) * 18ms); }
    /* puan çubuğunda akan şerit */
    .yp-bar i { position: relative; overflow: hidden; }
    .yp-bar i::after { content: ''; position: absolute; inset: 0; background: linear-gradient(110deg, transparent 30%, rgba(255,255,255,.65) 50%, transparent 70%); transform: translateX(-100%); animation: cnParla 2.8s ease-in-out infinite; }
    .yp-pill svg { animation: cnYildiz 5s ease-in-out infinite; }
  }
  @keyframes cnSalla { 0%,100% { transform: none; } 25% { transform: rotate(-13deg) scale(1.12); } 60% { transform: rotate(10deg) scale(1.1); } }
  @keyframes cnZipla { 0% { transform: scale(.6) rotate(-14deg); } 60% { transform: scale(1.18); } 100% { transform: none; } }
  @keyframes cnGir { from { opacity: 0; transform: translateY(10px); } }
  @keyframes cnParla { 55%, 100% { transform: translateX(100%); } }
  @keyframes cnYildiz { 0%, 84%, 100% { transform: none; } 90% { transform: rotate(72deg) scale(1.25); } }`;

function hazirla() {
  if (!document.getElementById('cn-css')) { const s = document.createElement('style'); s.id = 'cn-css'; s.textContent = CSS; document.head.appendChild(s); }
}

// Bölüm değişince içindeki kartlar sırayla gelir
export function sirala(bolum) {
  if (!bolum || SAKIN.matches) return;
  hazirla();
  const l = [...bolum.children].filter(e => e.offsetParent !== null).slice(0, 6);
  l.forEach((e, i) => {
    e.style.setProperty('--cn', i); e.classList.add('cn-gir');
    // Bittiğinde sınıf silinir: kalan bir transform içerideki sabit konumlu öğeleri bozmasın
    e.addEventListener('animationend', ev => { if (ev.target === e) e.classList.remove('cn-gir'); });
  });
}

export function canliBasla() {
  hazirla();
}
