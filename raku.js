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
  .rk-raku { position: absolute; left: -.4rem; bottom: -2.2rem; height: 15rem; width: auto; transform-origin: 40% 100%; animation: rkSway 5s ease-in-out infinite;
    filter: drop-shadow(0 10px 14px rgba(45,42,74,.18)); }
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
  @media (prefers-reduced-motion: reduce) { .rk-raku, .rk-buddy, .rk-shadow, .rk-heart, .rk-bubble { animation: none; } .rk-heart { opacity: 1; } }`;
  document.head.appendChild(st);
}

export function rakuKankaHtml({ avatarKey, name, hero = false }) {
  injectStyles();
  const first = String(name || '').trim().split(/\s+/)[0] || '';
  const ozel = ozelMi(avatarKey);
  const url = avatarUrl(avatarKey, { arkaplan: false });
  const buddy = ozel ? 'Sen' : avatarName(avatarKey);
  const bubble = url
    ? (ozel ? `Selam ${esc(first)}! Ben <b>Raku</b>. Seninle kankayız!` : `Selam ${esc(first)}! Ben <b>Raku</b>. ${esc(buddy)} artık kankam!`)
    : `Selam ${esc(first)}! Ben <b>Raku</b>. Bana bir kanka seçer misin?`;
  return `
    <button type="button" data-open-avatar class="rk${hero ? ' rk-hero' : ''}" aria-label="Raku ve kankan${url ? ' ' + esc(buddy) : ''}. Avatarını değiştir">
      <span class="rk-sun" aria-hidden="true"></span>
      <span class="rk-ground" aria-hidden="true"></span>
      ${hero ? '<span class="rk-floor" aria-hidden="true"></span>' : ''}
      <img class="rk-raku" src="/img/raku.webp" alt="" aria-hidden="true">
      ${url
        ? `<span class="rk-shadow" aria-hidden="true"></span><span class="rk-buddy"><img src="${esc(url)}" alt=""></span>
           <svg class="rk-heart" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.1C.9 8.6 3 5 6.6 5c2 0 3.4 1.1 4.4 2.5C12 6.1 13.4 5 15.4 5 19 5 21.1 8.6 19.6 11.9 17.5 16.4 12 21 12 21z"/></svg>`
        : `<span class="rk-empty" aria-hidden="true">?</span>`}
      <span class="rk-bubble">${bubble}</span>
      ${url ? `<span class="rk-tag">Raku & ${esc(buddy)}</span>` : ''}
    </button>`;
}
