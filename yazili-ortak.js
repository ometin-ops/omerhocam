// Yazılılar: ortak bilgiler (sınıflara göre dersler, not bantları, Drive bağlantıları)
// ve not girildikten sonra gösterilen kâğıt animasyonlu geri bildirim.
import { icon } from './ikon.js';

// ---------------------------------------------------------------
// Sınıflara göre dersler (MEB haftalık ders çizelgesi, ortak dersler)
// ---------------------------------------------------------------
const ORTAOKUL = ['Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler', 'İngilizce', 'Din Kültürü ve Ahlak Bilgisi'];
const LISE_9 = ['Türk Dili ve Edebiyatı', 'Matematik', 'Fizik', 'Kimya', 'Biyoloji', 'Tarih', 'Coğrafya', 'İngilizce', 'Din Kültürü ve Ahlak Bilgisi'];
const LISE_10_11 = ['Türk Dili ve Edebiyatı', 'Matematik', 'Fizik', 'Kimya', 'Biyoloji', 'Tarih', 'Coğrafya', 'Felsefe', 'İngilizce', 'Din Kültürü ve Ahlak Bilgisi'];
export const DERSLER = {
  '5. Sınıf': ORTAOKUL,
  '6. Sınıf': ORTAOKUL,
  '7. Sınıf': ORTAOKUL,
  '8. Sınıf (LGS)': ['Türkçe', 'Matematik', 'Fen Bilimleri', 'T.C. İnkılap Tarihi ve Atatürkçülük', 'İngilizce', 'Din Kültürü ve Ahlak Bilgisi'],
  '9. Sınıf': LISE_9,
  '10. Sınıf': LISE_10_11,
  '11. Sınıf': LISE_10_11,
  '12. Sınıf (YKS)': ['Türk Dili ve Edebiyatı', 'Matematik', 'Fizik', 'Kimya', 'Biyoloji', 'T.C. İnkılap Tarihi ve Atatürkçülük', 'Coğrafya', 'Felsefe', 'İngilizce', 'Din Kültürü ve Ahlak Bilgisi'],
};
export const SINIFLAR = Object.keys(DERSLER);
export const derslerOf = grade => DERSLER[grade] || [...new Set(Object.values(DERSLER).flat())];

// Her derse sabit bir renk ve ikon
const DERS_STIL = {
  'Matematik': ['t-violet', 'calculator'], 'Türkçe': ['t-coral', 'book-open'], 'Türk Dili ve Edebiyatı': ['t-coral', 'book-open'],
  'Fen Bilimleri': ['t-mint', 'lightbulb'], 'Fizik': ['t-sky', 'target'], 'Kimya': ['t-mint', 'sparkles'], 'Biyoloji': ['t-mint', 'brain'],
  'Sosyal Bilgiler': ['t-sun', 'users'], 'Tarih': ['t-sun', 'library'], 'T.C. İnkılap Tarihi ve Atatürkçülük': ['t-sun', 'flag'],
  'Coğrafya': ['t-sky', 'sun'], 'Felsefe': ['t-pink', 'brain'], 'İngilizce': ['t-pink', 'message-circle'], 'Din Kültürü ve Ahlak Bilgisi': ['t-violet', 'star'],
};
export const dersStil = d => DERS_STIL[d] || ['t-violet', 'notebook-pen'];

// Eğitim-öğretim yılı: Eylül'den Ağustos'a ("2025-2026")
export function egitimYili(date = new Date()) {
  const y = date.getFullYear(), start = date.getMonth() >= 8 ? y : y - 1;
  return `${start}-${start + 1}`;
}
// Ocak sonuna kadar 1. dönem, sonrası 2. dönem (Şubat–Haziran)
export function aktifDonem(date = new Date()) { const m = date.getMonth(); return (m >= 8 || m === 0) ? 1 : 2; }

// Not bantları (5'li sistem)
export function bant(puan) {
  const p = Number(puan);
  if (p >= 85) return { not: 5, ad: 'Pekiyi', renk: '#2BB58F', ton: 'mint' };
  if (p >= 70) return { not: 4, ad: 'İyi', renk: '#4DB5F0', ton: 'sky' };
  if (p >= 60) return { not: 3, ad: 'Orta', renk: '#6C5CE7', ton: 'violet' };
  if (p >= 50) return { not: 2, ad: 'Geçer', renk: '#F5A524', ton: 'sun' };
  return { not: 1, ad: 'Geçmedi', renk: '#FF7A59', ton: 'coral' };
}

// ---------------------------------------------------------------
// Google Drive bağlantıları
// ---------------------------------------------------------------
export function driveId(url) {
  const s = String(url || '').trim();
  const m = s.match(/\/file\/d\/([\w-]{20,})/) || s.match(/[?&]id=([\w-]{20,})/) || s.match(/\/d\/([\w-]{20,})/);
  if (m) return m[1];
  return /^[\w-]{25,}$/.test(s) ? s : null;
}
export const driveDownload = id => `https://drive.google.com/uc?export=download&id=${encodeURIComponent(id)}`;
export const drivePreview = id => `https://drive.google.com/file/d/${encodeURIComponent(id)}/preview`;

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ---------------------------------------------------------------
// Kâğıt animasyonlu geri bildirim
// showNotFeedback({ puan, ders, sinav: '1. Dönem · 2. Yazılı', onceki, ad }) -> Promise (kapanınca)
// ---------------------------------------------------------------
const MESAJ = {
  5: ['Muhteşem!', n => `${n} yazılısında harika bir iş çıkardın. Bu emeğin karşılığı!`],
  4: ['Çok iyi!', () => 'Güzel bir not. Biraz daha tekrarla 5\'e çok yakınsın.'],
  3: ['İyi gidiyorsun!', () => 'Eksik kalan konuları videolarla tekrar edersen notun hızla yükselir.'],
  2: ['Geçtin!', () => 'Zorlandığın konuları birlikte güçlendirelim, bir sonraki yazılı daha iyi geçecek.'],
  1: ['Her kâğıt düzelir', () => 'Bu not seni tanımlamaz. Eksiklerini birlikte adım adım kapatacağız.'],
};

function injectStyles() {
  if (document.getElementById('pf-styles')) return;
  const st = document.createElement('style');
  st.id = 'pf-styles';
  st.textContent = `
  .pf { position: fixed; inset: 0; z-index: 90; display: flex; align-items: center; justify-content: center; padding: 1rem; overflow: hidden;
    background: rgba(45,42,74,.45); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); animation: pfFade .3s ease both; }
  .pf.out { animation: pfFade .25s ease reverse both; }
  @keyframes pfFade { from { opacity: 0; } to { opacity: 1; } }
  .pf-wrap { position: relative; width: min(340px, 88vw); perspective: 1200px; text-align: center; }
  .pf-paper { position: relative; aspect-ratio: 3 / 3.7; border-radius: .5rem; background-color: #fff;
    background-image: linear-gradient(90deg, transparent 2.6rem, rgba(255,122,89,.55) 2.6rem, rgba(255,122,89,.55) calc(2.6rem + 2px), transparent calc(2.6rem + 2px)),
      repeating-linear-gradient(180deg, transparent 0, transparent 1.65rem, rgba(77,181,240,.28) 1.65rem, rgba(77,181,240,.28) calc(1.65rem + 1px));
    background-position: 0 0, 0 3.2rem; background-size: 100% 100%, 100% calc(100% - 3.2rem); background-repeat: no-repeat;
    box-shadow: 0 30px 60px -20px rgba(20,16,60,.55), 0 2px 0 #eee; transform-origin: 50% 0;
    animation: pfIn .9s cubic-bezier(.2,.9,.25,1.15) both; }
  @keyframes pfIn { 0% { transform: translateY(110vh) rotate(-14deg); } 60% { transform: translateY(-14px) rotate(2deg); } 100% { transform: translateY(0) rotate(-2deg); } }
  .pf-paper.crumpled { animation: pfInCrumple .7s cubic-bezier(.2,.9,.25,1.1) both, pfUncrumple 1.1s cubic-bezier(.3,1.3,.5,1) .75s both; }
  @keyframes pfInCrumple { from { transform: translateY(110vh) scale(.35) rotate(-40deg); } to { transform: translateY(0) scale(.35) rotate(-20deg); } }
  @keyframes pfUncrumple {
    0% { transform: scale(.35) rotate(-20deg); clip-path: polygon(12% 18%, 38% 4%, 62% 14%, 90% 6%, 84% 34%, 98% 58%, 80% 82%, 58% 96%, 30% 86%, 6% 94%, 14% 62%, 2% 38%); filter: brightness(.92); }
    55% { transform: scale(1.04) rotate(3deg); clip-path: polygon(2% 3%, 35% 0%, 65% 2%, 99% 0%, 98% 33%, 100% 60%, 99% 99%, 62% 100%, 33% 98%, 0% 100%, 2% 64%, 0% 32%); filter: brightness(.98); }
    100% { transform: scale(1) rotate(-2deg); clip-path: polygon(0% 0%, 33% 0%, 66% 0%, 100% 0%, 100% 33%, 100% 66%, 100% 100%, 66% 100%, 33% 100%, 0% 100%, 0% 66%, 0% 33%); filter: none; }
  }
  .pf-wrinkle { position: absolute; inset: 0; pointer-events: none; opacity: .0; }
  .pf-paper.crumpled .pf-wrinkle { animation: pfWrinkle 2.4s ease .75s both; }
  @keyframes pfWrinkle { 0% { opacity: .9; } 70% { opacity: .35; } 100% { opacity: .18; } }
  .pf-head { position: absolute; left: 3.2rem; right: 1rem; top: 1rem; text-align: left; }
  .pf-ders { font-family: 'Baloo 2', sans-serif; font-weight: 600; font-size: 1.15rem; color: #2D2A4A; line-height: 1.15; }
  .pf-sinav { font-size: .72rem; font-weight: 800; color: #8B88A6; margin-top: .15rem; }
  .pf-name { font-family: 'Baloo 2', sans-serif; font-size: .8rem; color: #6C5CE7; margin-top: .2rem; }
  .pf-score { position: absolute; left: 50%; top: 52%; width: 78%; transform: translate(-50%, -50%) rotate(-6deg); overflow: visible; }
  .pf-score text { font-family: 'Baloo 2', sans-serif; font-weight: 700; fill: transparent; stroke: #E5484D; stroke-width: 2.2; stroke-linejoin: round;
    stroke-dasharray: 600; stroke-dashoffset: 600; animation: pfWrite 1.1s ease forwards, pfFill .4s ease forwards; }
  @keyframes pfWrite { to { stroke-dashoffset: 0; } }
  @keyframes pfFill { to { fill: #E5484D; } }
  .pf-score .ring { fill: none; stroke: #E5484D; stroke-width: 3.5; stroke-linecap: round; stroke-dasharray: 520; stroke-dashoffset: 520; animation: pfWrite .8s ease forwards; }
  .pf-stamp { position: absolute; right: 1rem; bottom: 1.2rem; padding: .35rem .8rem; border: 3px solid currentColor; border-radius: .6rem;
    font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: 1.05rem; letter-spacing: .06em; text-transform: uppercase; transform: rotate(-12deg) scale(2.4); opacity: 0;
    animation: pfStamp .35s cubic-bezier(.3,1.6,.5,1) forwards; mix-blend-mode: multiply; }
  @keyframes pfStamp { to { transform: rotate(-12deg) scale(1); opacity: .9; } }
  .pf-paper.thump { animation: pfThump .25s ease; }
  @keyframes pfThump { 0%,100% { transform: rotate(-2deg) translateY(0); } 50% { transform: rotate(-2deg) translateY(5px) scale(.985); } }
  .pf-diff { position: absolute; left: 1rem; bottom: 1.3rem; display: inline-flex; align-items: center; gap: .25rem; padding: .25rem .6rem; border-radius: 9999px;
    font-size: .75rem; font-weight: 900; opacity: 0; animation: pfPop .4s cubic-bezier(.3,1.6,.5,1) forwards; }
  @keyframes pfPop { from { opacity: 0; transform: scale(.4); } to { opacity: 1; transform: scale(1); } }
  .pf-msg { margin-top: 1.4rem; color: #fff; opacity: 0; animation: pfUp .5s ease forwards; }
  .pf-msg h3 { font-family: 'Baloo 2', sans-serif; font-size: 1.7rem; font-weight: 700; line-height: 1.1; text-shadow: 0 2px 12px rgba(0,0,0,.25); }
  .pf-msg p { margin-top: .4rem; font-weight: 700; font-size: .95rem; opacity: .95; }
  .pf-msg button { margin-top: 1rem; background: #fff; color: #2D2A4A; font-weight: 900; padding: .8rem 1.8rem; border-radius: 1rem; box-shadow: 0 12px 24px -12px rgba(0,0,0,.5); }
  @keyframes pfUp { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
  .pf-bit { position: absolute; top: -6vh; width: .7rem; height: .95rem; border-radius: 2px; pointer-events: none; z-index: 2;
    animation: pfFall var(--t) cubic-bezier(.3,.5,.6,1) var(--d) forwards; opacity: 0; }
  @keyframes pfFall { 0% { opacity: 1; transform: translate(0, 0) rotate(0) rotateY(0); }
    100% { opacity: 1; transform: translate(var(--x), 112vh) rotate(var(--r)) rotateY(720deg); } }
  .pf-star { position: absolute; color: #FFC94D; opacity: 0; animation: pfPop .4s cubic-bezier(.3,1.8,.5,1) forwards; filter: drop-shadow(0 4px 6px rgba(0,0,0,.2)); }
  .pf-plane { position: absolute; left: -15%; top: 18%; width: 64px; color: #fff; z-index: 3; animation: pfFly 2.6s cubic-bezier(.45,.05,.55,.95) 1.2s both; }
  @keyframes pfFly { 0% { transform: translate(0, 0) rotate(10deg); opacity: 0; } 10% { opacity: 1; }
    50% { transform: translate(60vw, -12vh) rotate(-8deg); } 100% { transform: translate(130vw, 4vh) rotate(12deg); opacity: 1; } }
  @media (prefers-reduced-motion: reduce) {
    .pf-paper, .pf-paper.crumpled, .pf-stamp, .pf-msg, .pf-diff, .pf-score text, .pf-score .ring { animation-duration: .01s !important; animation-delay: 0s !important; }
    .pf-bit, .pf-plane { display: none; }
  }`;
  document.head.appendChild(st);
}

export function showNotFeedback({ puan, ders, sinav = '', onceki = null, ad = '' }) {
  injectStyles();
  const p = Math.max(0, Math.min(100, Math.round(Number(puan) * 10) / 10));
  const b = bant(p);
  const [baslik, metin] = MESAJ[b.not];
  const low = b.not === 1;
  const t0 = low ? 1.9 : 0.85;                         // kâğıt yerleştikten sonra
  const scoreTxt = String(p).replace('.', ',');
  const diff = onceki == null ? null : Math.round((p - onceki) * 10) / 10;

  const el = document.createElement('div');
  el.className = 'pf';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', `${ders} notun ${scoreTxt}. ${baslik}`);
  el.innerHTML = `
    <div class="pf-wrap">
      <div class="pf-paper ${low ? 'crumpled' : ''}">
        <svg class="pf-wrinkle" viewBox="0 0 100 120" preserveAspectRatio="none" aria-hidden="true">
          <g fill="none" stroke="#8B88A6" stroke-width=".35"><path d="M5 20 L40 45 L30 80 L60 110"/><path d="M95 10 L62 40 L80 75 L55 118"/><path d="M0 60 L35 55 L70 66 L100 50"/><path d="M20 0 L28 30 L12 58"/><path d="M75 0 L70 28 L96 36"/></g>
        </svg>
        <div class="pf-head">
          <div class="pf-ders">${esc(ders)}</div>
          <div class="pf-sinav">${esc(sinav)}</div>
          ${ad ? `<div class="pf-name">${esc(ad)}</div>` : ''}
        </div>
        <svg class="pf-score" viewBox="0 0 200 110" aria-hidden="true">
          <text x="100" y="78" text-anchor="middle" font-size="${scoreTxt.length > 3 ? 64 : 80}" style="animation-delay:${t0}s, ${t0 + 1}s">${esc(scoreTxt)}</text>
          <path class="ring" d="M42 22 C 90 2, 168 6, 176 46 C 184 90, 110 106, 60 96 C 18 88, 14 40, 52 20" style="animation-delay:${t0 + 1.05}s"></path>
        </svg>
        <div class="pf-stamp" style="color:${b.renk}; animation-delay:${t0 + 1.6}s">${b.not} · ${esc(b.ad)}</div>
        ${diff != null && diff !== 0 ? `<div class="pf-diff" style="animation-delay:${t0 + 2}s; background:${diff > 0 ? '#DDF7EF' : '#F4F2FA'}; color:${diff > 0 ? '#138A6C' : '#6B6888'}">${icon(diff > 0 ? 'trending-up' : 'rotate-ccw', 'w-3.5 h-3.5', 2.6)}${diff > 0 ? '+' : ''}${String(diff).replace('.', ',')} puan</div>` : ''}
      </div>
      <div class="pf-msg" style="animation-delay:${t0 + 2}s">
        <h3>${baslik}</h3>
        <p>${esc(metin(ders))}${diff > 0 ? ' Bir öncekinden daha iyi!' : ''}</p>
        <button type="button" data-ok>Tamam</button>
      </div>
    </div>`;
  document.body.appendChild(el);

  // Damga vurunca kâğıt hafifçe sarsılsın
  const paper = el.querySelector('.pf-paper');
  const stampAt = (t0 + 1.6) * 1000;
  const thumpTimer = setTimeout(() => { paper.style.animation = 'none'; void paper.offsetWidth; paper.style.clipPath = 'none'; if (low) el.querySelector('.pf-wrinkle').style.opacity = '.18'; paper.classList.remove('crumpled'); paper.classList.add('thump'); paper.style.animation = ''; }, stampAt + 40);

  // Banda göre süs
  const fx = [];
  if (b.not === 5) {
    const colors = ['#FF8A6B', '#FFC94D', '#3CC9A6', '#4DB5F0', '#FF7EB3', '#6C5CE7', '#ffffff'];
    for (let i = 0; i < 46; i++) {
      const bit = document.createElement('span');
      bit.className = 'pf-bit';
      bit.style.left = Math.random() * 100 + 'vw';
      bit.style.background = colors[i % colors.length];
      bit.style.setProperty('--x', (Math.random() * 30 - 15) + 'vw');
      bit.style.setProperty('--r', (Math.random() * 900 - 450) + 'deg');
      bit.style.setProperty('--t', (2.2 + Math.random() * 1.8) + 's');
      bit.style.setProperty('--d', (t0 + 1.7 + Math.random() * .9) + 's');
      fx.push(bit);
    }
  } else if (b.not === 4) {
    [[-8, 10, 34], [92, 4, 28], [100, 70, 22]].forEach(([x, y, s], i) => {
      const st = document.createElement('span');
      st.className = 'pf-star';
      st.style.cssText = `left:${x}%; top:${y}%; width:${s}px; animation-delay:${t0 + 1.8 + i * .15}s`;
      st.innerHTML = icon('star', 'w-full h-full', 0).replace('fill="none"', 'fill="currentColor"');
      el.querySelector('.pf-wrap').appendChild(st);
    });
  } else if (b.not === 3 || b.not === 2) {
    const pl = document.createElement('span');
    pl.className = 'pf-plane';
    pl.innerHTML = `<svg viewBox="0 0 64 40" aria-hidden="true"><path d="M2 20 L62 2 L40 38 L30 24 Z" fill="#fff"/><path d="M30 24 L62 2 L24 30 Z" fill="#E3DEFF"/><path d="M30 24 L34 34 L40 38 Z" fill="#C9C1FF"/></svg>`;
    fx.push(pl);
  }
  fx.forEach(f => el.appendChild(f));

  return new Promise(resolve => {
    const close = () => {
      clearTimeout(thumpTimer);
      el.classList.add('out');
      setTimeout(() => { el.remove(); resolve(); }, 240);
      document.removeEventListener('keydown', onKey);
    };
    const onKey = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    const ok = el.querySelector('[data-ok]');
    ok.addEventListener('click', close);
    setTimeout(() => ok.focus({ preventScroll: true }), (t0 + 2.2) * 1000);
  });
}
