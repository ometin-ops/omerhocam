// Raku: sitenin maskotu. Öğrenci profilinde Raku ile öğrencinin seçtiği avatar "kanka" olarak yan yana durur.
// rakuKankaHtml({ avatarKey, name }) -> HTML (tıklanınca avatar seçimi açılsın diye data-open-avatar içerir)
import { avatarUrl, avatarName, ozelMi } from './avatar.js';

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function injectStyles() {
  if (document.getElementById('raku-styles')) return;
  const st = document.createElement('style');
  st.id = 'raku-styles';
  st.textContent = `
  .rk { position: relative; display: block; width: 100%; height: 13.5rem; border-radius: 1.75rem; overflow: hidden; text-align: left;
    background: radial-gradient(120% 90% at 20% 0%, #FFFFFF 0%, rgba(255,255,255,0) 55%), linear-gradient(160deg, #E9E4FF 0%, #DDF1FF 60%, #E4F8EF 100%); }
  .rk:focus-visible { outline: 4px solid var(--primary, #6C5CE7); outline-offset: 2px; }
  .rk-sun { position: absolute; right: -1.5rem; top: -1.5rem; width: 6rem; height: 6rem; border-radius: 9999px; background: #FFE7A3; opacity: .7; }
  .rk-ground { position: absolute; left: -10%; right: -10%; bottom: -2.6rem; height: 4.2rem; border-radius: 50%; background: #CFEFD9; }
  .rk-raku { position: absolute; left: -.4rem; bottom: -2.2rem; height: 15rem; aspect-ratio: 560 / 816; transform-origin: 40% 100%; animation: rkSway 5s ease-in-out infinite;
    filter: drop-shadow(0 10px 14px rgba(45,42,74,.18)); }
  .rk-raku img { display: block; width: 100%; height: 100%; }
  .rk-raku .rk-giysi { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
  /* Mevsim sahnesi (seçilen temaya göre) */
  .rk-sahne { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
  .rk-sahne .gok { position: absolute; inset: 0; }
  .rk-sahne svg.tepe { position: absolute; left: 0; right: 0; bottom: 0; width: 100%; height: 48%; }
  .rk-sahne .gunes { position: absolute; left: 7%; top: 12%; width: 5.5rem; height: 5.5rem; border-radius: 9999px; }
  .rk-sahne i { position: absolute; top: -12%; display: block; animation: rkDus linear infinite; }
  @keyframes rkDus { from { transform: translate(0, 0) rotate(0); } to { transform: translate(var(--dx, 20px), 260px) rotate(var(--r, 180deg)); } }
  .rk-t-kis .gok { background: radial-gradient(circle at 82% 18%, rgba(255,255,255,.9) 0 9%, transparent 10%), linear-gradient(180deg, #CFE3FF 0%, #EEF4FF 75%); }
  .rk-t-kis i { width: 6px; height: 6px; border-radius: 9999px; background: #fff; box-shadow: 0 0 4px rgba(120,160,220,.5); }
  .rk-t-kis .gunes { background: #FFF6D8; opacity: .7; }
  .rk-t-ilkbahar .gok { background: linear-gradient(180deg, #D3EEFF 0%, #F0FAEA 80%); }
  .rk-t-ilkbahar .gunes { background: #FFE89A; box-shadow: 0 0 0 12px rgba(255,232,154,.35); }
  .rk-t-ilkbahar i { width: 9px; height: 6px; border-radius: 60% 40%; background: #FFB3CF; }
  .rk-t-yaz .gok { background: linear-gradient(180deg, #A8DDFF 0%, #FFF0C2 85%); }
  .rk-t-yaz .gunes { background: #FFD24D; box-shadow: 0 0 0 14px rgba(255,210,77,.35), 0 0 0 30px rgba(255,210,77,.15); animation: rkNabiz 4s ease-in-out infinite; }
  @keyframes rkNabiz { 50% { box-shadow: 0 0 0 18px rgba(255,210,77,.35), 0 0 0 38px rgba(255,210,77,.12); } }
  .rk-t-yaz i { display: none; }
  .rk-t-sonbahar .gok { background: linear-gradient(180deg, #FFE3CC 0%, #FFF3E4 85%); }
  .rk-t-sonbahar .gunes { background: #FFC37A; opacity: .75; }
  .rk-t-sonbahar i { width: 11px; height: 8px; border-radius: 0 80% 0 80%; background: #F0873E; }
  .rk-t-sonbahar i:nth-child(3n) { background: #D95B3A; } .rk-t-sonbahar i:nth-child(3n+1) { background: #F2B13C; }
  @keyframes rkSway { 0%,100% { transform: rotate(0deg); } 50% { transform: rotate(-2.5deg); } }
  .rk-buddy { position: absolute; right: .9rem; bottom: .9rem; width: 6.4rem; height: 6.4rem; animation: rkHop 2.6s cubic-bezier(.45,0,.55,1) infinite; }
  .rk-buddy img { width: 100%; height: 100%; object-fit: contain; filter: drop-shadow(0 8px 10px rgba(45,42,74,.22)); }
  .rk-shadow { position: absolute; right: 1.9rem; bottom: .55rem; width: 4.4rem; height: .7rem; border-radius: 50%; background: rgba(45,42,74,.16); animation: rkShadow 2.6s cubic-bezier(.45,0,.55,1) infinite; }
  @keyframes rkHop { 0%,55%,100% { transform: translateY(0) rotate(0); } 25% { transform: translateY(-14px) rotate(-5deg); } 40% { transform: translateY(0) rotate(0) scale(1.04, .96); } }
  @keyframes rkShadow { 0%,55%,100% { transform: scale(1); opacity: 1; } 25% { transform: scale(.7); opacity: .6; } }
  .rk-empty { position: absolute; right: 1.2rem; bottom: 1.2rem; width: 5.6rem; height: 5.6rem; border-radius: 1.6rem; border: 3px dashed rgba(108,92,231,.45);
    display: flex; align-items: center; justify-content: center; font-family: 'Baloo 2', sans-serif; font-size: 2.4rem; font-weight: 700; color: var(--primary, #6C5CE7); background: rgba(255,255,255,.6); }
  .rk-bubble { position: absolute; right: .8rem; top: .9rem; max-width: 9.2rem; padding: .55rem .75rem; border-radius: 1rem 1rem 1rem .3rem; background: #fff;
    font-size: .74rem; font-weight: 800; line-height: 1.25; color: var(--ink, #2D2A4A); box-shadow: 0 8px 18px -10px rgba(45,42,74,.5); animation: rkPop .5s cubic-bezier(.3,1.6,.5,1) .3s both; }
  .rk-bubble b { color: var(--primary, #6C5CE7); }
  @keyframes rkPop { from { opacity: 0; transform: scale(.5) translateY(8px); } to { opacity: 1; transform: none; } }
  .rk-heart { position: absolute; left: 52%; bottom: 4.6rem; width: 1.4rem; color: #FF7EB3; animation: rkHeart 2.6s ease-in-out infinite; }
  @keyframes rkHeart { 0%,100% { transform: translateY(0) scale(.9); opacity: .0; } 30% { opacity: 1; } 60% { transform: translateY(-16px) scale(1.1); opacity: 1; } 90% { opacity: 0; } }
  .rk-tag { position: absolute; left: 50%; bottom: .5rem; transform: translateX(-35%); padding: .22rem .6rem; border-radius: 9999px; background: rgba(255,255,255,.85);
    font-size: .66rem; font-weight: 900; color: var(--ink, #2D2A4A); white-space: nowrap; }
  /* Karşılama kartının üst kısmı için geniş sahne */
  .rk.rk-hero { position: absolute; inset: 0; height: auto; border-radius: 0; background: transparent; }
  .rk-hero .rk-sun, .rk-hero .rk-ground { display: none; }
  .rk-hero .rk-floor { position: absolute; left: -5%; right: -5%; bottom: -3.2rem; height: 5rem; border-radius: 50%; background: rgba(191,240,226,.9); }
  .rk-hero .rk-raku { left: calc(50% - 9.2rem); bottom: -2.6rem; height: 14.5rem; }
  .rk-hero .rk-buddy { left: calc(50% + .4rem); right: auto; bottom: .9rem; width: 6.6rem; height: 6.6rem; }
  .rk-hero .rk-shadow { left: calc(50% + 1.5rem); right: auto; bottom: .55rem; }
  .rk-hero .rk-empty { left: calc(50% + .8rem); right: auto; bottom: 1.2rem; }
  .rk-hero .rk-heart { left: calc(50% - 1.6rem); bottom: 5.4rem; }
  .rk-hero .rk-bubble { right: auto; left: calc(50% + 5.4rem); top: 3.4rem; max-width: 10.5rem; }
  .rk-hero .rk-tag { display: none; }
  @media (max-width: 480px) { .rk-hero .rk-bubble { left: auto; right: .8rem; top: 3.2rem; max-width: 8.6rem; font-size: .7rem; }
    .rk-hero .rk-raku { left: calc(50% - 8.6rem); height: 13.5rem; } .rk-hero .rk-buddy { left: calc(50% - .4rem); width: 5.8rem; height: 5.8rem; } .rk-hero .rk-shadow { left: calc(50% + .4rem); } }
  @media (min-width: 640px) { .rk-hero .rk-raku { height: 16.5rem; left: calc(50% - 11rem); } .rk-hero .rk-buddy { width: 7.6rem; height: 7.6rem; } .rk-hero .rk-bubble { left: calc(50% + 6.6rem); top: 4rem; } }
  .rk-hero .rk-buddy.tam { width: 5.2rem; height: 9.4rem; bottom: .3rem; left: calc(50% + 1rem); }
  @media (min-width: 640px) { .rk-hero .rk-buddy.tam { width: 5.8rem; height: 10.4rem; } }
  .rk-hero .rk-buddy.tam + .rk-heart, .rk-hero .rk-heart { left: calc(50% - 1.2rem); }
  @media (prefers-reduced-motion: reduce) { .rk-raku, .rk-buddy, .rk-shadow, .rk-heart, .rk-bubble, .rk-sahne i, .rk-sahne .gunes { animation: none; } .rk-heart { opacity: 1; } .rk-sahne i { display: none; } }`;
  document.head.appendChild(st);
}

const GIYSI = {
  kis: `<path d="M92 156 C84 40 175 -14 270 -14 C365 -14 456 40 448 156 Z" fill="#E5484D"/>
    <path d="M150 140 C150 60 200 10 270 4 M390 140 C390 60 340 10 270 4 M270 0 V140" stroke="#C7333A" stroke-width="10" fill="none" opacity=".55"/>
    <rect x="78" y="112" width="384" height="56" rx="28" fill="#fff"/><path d="M110 126 v28 M150 126 v28 M190 126 v28 M230 126 v28 M270 126 v28 M310 126 v28 M350 126 v28 M390 126 v28 M430 126 v28" stroke="#E6E2F2" stroke-width="8" stroke-linecap="round"/>
    <circle cx="270" cy="-22" r="44" fill="#fff"/><circle cx="252" cy="-36" r="14" fill="#F4F2FA"/>`,
  yaz: `<ellipse cx="268" cy="118" rx="262" ry="46" fill="#F2CF73"/><ellipse cx="268" cy="112" rx="240" ry="34" fill="#F7DC8E"/>
    <path d="M138 114 C138 20 190 -12 268 -12 C346 -12 398 20 398 114 Z" fill="#F2CF73"/><rect x="138" y="72" width="260" height="34" fill="#FF7A59"/>
    <path d="M160 40 Q268 20 376 40 M150 92 Q268 80 386 92" stroke="#D9B04F" stroke-width="5" fill="none" opacity=".6"/>`,
  ilkbahar: `<g transform="translate(92 64)">${[0, 72, 144, 216, 288].map(d => `<circle cx="${(Math.cos(d * Math.PI / 180) * 30).toFixed(1)}" cy="${(Math.sin(d * Math.PI / 180) * 30).toFixed(1)}" r="26" fill="#FF9EC4"/>`).join('')}<circle r="18" fill="#FFD84D"/></g>
    <g transform="translate(150 104) scale(.6)">${[0, 72, 144, 216, 288].map(d => `<circle cx="${(Math.cos(d * Math.PI / 180) * 30).toFixed(1)}" cy="${(Math.sin(d * Math.PI / 180) * 30).toFixed(1)}" r="26" fill="#B8ACFF"/>`).join('')}<circle r="18" fill="#FFF3C4"/></g>
    <path d="M60 110 Q40 140 64 150 Q80 130 60 110 Z" fill="#6BCB8B"/>`,
  sonbahar: `<path d="M112 376 Q270 452 428 372 L436 432 Q270 512 104 436 Z" fill="#F0873E"/>
    <path d="M120 400 Q270 470 424 396 M118 420 Q270 492 430 416" stroke="#FFD08A" stroke-width="10" fill="none" opacity=".8"/>
    <path d="M318 436 L350 590 L292 600 L280 450 Z" fill="#E2732C"/><path d="M296 520 L340 512 M300 556 L346 548" stroke="#FFD08A" stroke-width="9"/>
    <path d="M296 600 v22 M312 598 v22 M328 596 v22 M344 592 v22" stroke="#E2732C" stroke-width="7" stroke-linecap="round"/>`,
};
const TEPE = {
  kis: ['#FFFFFF', '#E3EEFB'], ilkbahar: ['#B9EBC3', '#93D9A6'], yaz: ['#FFE7AE', '#7FD3F0'], sonbahar: ['#F7C08E', '#EC9A63'],
};
function sahneHtml(tema) {
  const [on, arka] = TEPE[tema] || TEPE.ilkbahar;
  const tane = Array.from({ length: 14 }, (_, i) => `<i style="left:${(i * 7.3 + (i % 3) * 2) % 100}%;animation-duration:${6 + (i % 5) * 1.3}s;animation-delay:-${(i * 1.7) % 9}s;--dx:${(i % 2 ? 1 : -1) * (14 + i * 2)}px;--r:${120 + i * 25}deg"></i>`).join('');
  return `<span class="rk-sahne rk-t-${tema}" aria-hidden="true"><span class="gok"></span><span class="gunes"></span>
    <svg class="tepe" viewBox="0 0 400 100" preserveAspectRatio="none"><path d="M0 46 Q70 14 150 38 T300 30 T400 40 V100 H0 Z" fill="${arka}"/><path d="M0 70 Q90 40 200 62 T400 58 V100 H0 Z" fill="${on}"/></svg>${tane}</span>`;
}

// mesaj: Raku'nun baloncuğunda yazacak HTML (verilmezse selam); tema: 'kis' | 'ilkbahar' | 'yaz' | 'sonbahar'
export function rakuKankaHtml({ avatarKey, name, hero = false, mesaj = '', tema = '' }) {
  injectStyles();
  const first = String(name || '').trim().split(/\s+/)[0] || '';
  const ozel = ozelMi(avatarKey);
  const url = avatarUrl(avatarKey, { arkaplan: false, tamBoy: ozel });
  const buddy = ozel ? 'Sen' : avatarName(avatarKey);
  const bubble = mesaj || (url
    ? (ozel ? `Selam ${esc(first)}! Ben <b>Raku</b>. Seninle kankayız!` : `Selam ${esc(first)}! Ben <b>Raku</b>. ${esc(buddy)} artık kankam!`)
    : `Selam ${esc(first)}! Ben <b>Raku</b>. Bana bir kanka seçer misin?`);
  return `
    <button type="button" data-open-avatar class="rk${hero ? ' rk-hero' : ''}" aria-label="Raku ve kankan${url ? ' ' + esc(buddy) : ''}. Avatarını değiştir">
      <span class="rk-sun" aria-hidden="true"></span>
      <span class="rk-ground" aria-hidden="true"></span>
      ${tema ? sahneHtml(tema) : hero ? '<span class="rk-floor" aria-hidden="true"></span>' : ''}
      <span class="rk-raku" aria-hidden="true"><img src="/img/raku.webp" alt="">${GIYSI[tema] ? `<svg class="rk-giysi" viewBox="0 0 560 816">${GIYSI[tema]}</svg>` : ''}</span>
      ${url
        ? `<span class="rk-shadow" aria-hidden="true"></span><span class="rk-buddy${ozel ? ' tam' : ''}"><img src="${esc(url)}" alt=""></span>
           <svg class="rk-heart" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.1C.9 8.6 3 5 6.6 5c2 0 3.4 1.1 4.4 2.5C12 6.1 13.4 5 15.4 5 19 5 21.1 8.6 19.6 11.9 17.5 16.4 12 21 12 21z"/></svg>`
        : `<span class="rk-empty" aria-hidden="true">?</span>`}
      <span class="rk-bubble">${bubble}</span>
      ${url ? `<span class="rk-tag">Raku & ${esc(buddy)}</span>` : ''}
    </button>`;
}
