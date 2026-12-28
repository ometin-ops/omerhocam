// Öğrenci paneline girişte "Matematik Atölyesi" kapısı: ortadan ikiye ayrılarak açılır.
// Hesaba her girişte gösterilir. Kapı, panel yüklenirken bekleme ekranı da olur; giriş doğrulanınca açılır.
// kapiGoster() -> { ac(ad) }  (ac çağrılmazsa 4 sn sonra kendiliğinden açılır)


import { kapiHazirla, kapiSesi } from './ses.js';

const SEMBOL = ['+', '−', '×', '÷', '=', 'π', '√', '%', '∞', '²', '∑', '∠'];
const RENK = ['#FFC94D', '#FF8A6B', '#3CC9A6', '#4DB5F0', '#FF7EB3', '#fff'];

function css() {
  return `
  .kp { position: fixed; inset: 0; z-index: 9999; overflow: hidden; perspective: 1400px; background: #2D2A4A; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; }
  .kp.kp-acik { background: transparent; pointer-events: none; }
  .kp-isik { position: absolute; inset: 0; background: radial-gradient(ellipse at center, #FFF6D6 0, #FFE6A8 22%, rgba(255,230,168,0) 60%); opacity: 0; }
  .kp.kp-acik .kp-isik { animation: kpIsik 1.1s ease-out forwards; }
  @keyframes kpIsik { 0% { opacity: 0; } 25% { opacity: 1; } 100% { opacity: 0; } }
  .kp-kanat { position: absolute; top: 0; bottom: 0; width: 50.2%; overflow: hidden; transition: transform 1.05s cubic-bezier(.7,0,.25,1); will-change: transform; }
  .kp-sol { left: 0; transform-origin: left center; background: linear-gradient(90deg, #FFA51F, #FFC629 70%, #FFB61F); border-right: 3px solid #D98500; }
  .kp-sag { right: 0; transform-origin: right center; background: linear-gradient(270deg, #FFA51F, #FFC629 70%, #FFB61F); border-left: 3px solid #D98500; }
  .kp.kp-acik .kp-sol { transform: translateX(-102%) rotateY(14deg); }
  .kp.kp-acik .kp-sag { transform: translateX(102%) rotateY(-14deg); }
  /* tahta panolar */
  .kp-pano { position: absolute; left: 9%; right: 9%; border-radius: 1.4rem; background: rgba(255,255,255,.08); box-shadow: inset 0 0 0 3px rgba(255,255,255,.1), inset 0 -10px 0 rgba(0,0,0,.08); }
  .kp-pano.ust { top: 7%; height: 34%; } .kp-pano.alt { bottom: 7%; height: 34%; }
  .kp-cizgi { position: absolute; inset: 0; background: repeating-linear-gradient(90deg, transparent 0 46px, rgba(0,0,0,.06) 46px 49px); }
  .kp-civi { position: absolute; width: 12px; height: 12px; border-radius: 50%; background: #FFC94D; box-shadow: inset -2px -2px 0 rgba(0,0,0,.18); }
  /* kol ve kilit */
  .kp-kol { position: absolute; top: 50%; width: 18px; height: 86px; margin-top: -43px; border-radius: 9px; background: linear-gradient(90deg, #FFD978, #F2B51F); box-shadow: 0 4px 0 #C68E0E, 0 8px 16px rgba(0,0,0,.25); }
  .kp-sol .kp-kol { right: 22px; } .kp-sag .kp-kol { left: 22px; }
  .kp-kilit { position: absolute; top: 50%; left: 50%; z-index: 3; width: 108px; height: 108px; margin: -54px 0 0 -54px; border-radius: 50%; background: #FFC94D; box-shadow: 0 0 0 8px #2D2A4A, 0 0 0 14px #FFC94D, 0 16px 40px rgba(0,0,0,.35); display: grid; place-items: center; transition: transform .5s cubic-bezier(.5,-.4,.5,1.4), opacity .35s; }
  .kp-kilit svg { width: 70px; height: 70px; }
  .kp.kp-cevir .kp-kilit svg { animation: kpCevir .6s cubic-bezier(.5,-.3,.4,1.3) forwards; }
  @keyframes kpCevir { to { transform: rotate(-270deg); } }
  .kp.kp-acik .kp-kilit { transform: scale(.2); opacity: 0; }
  .kp-disli { position: absolute; color: rgba(255,255,255,.14); animation: kpDon 9s linear infinite; }
  .kp-disli.ters { animation-direction: reverse; animation-duration: 7s; }
  @keyframes kpDon { to { transform: rotate(360deg); } }
  /* tabela (iki kanada bölünmüş) */
  .kp-tabela { position: absolute; top: 15%; height: 72px; display: flex; align-items: center; background: #fff; box-shadow: 0 8px 0 rgba(0,0,0,.12); font-family: 'Baloo 2', sans-serif; font-weight: 800; font-size: clamp(1.2rem, 3.4vw, 2rem); letter-spacing: .04em; color: #2D2A4A; white-space: nowrap; }
  .kp-sol .kp-tabela { right: 0; padding: 0 18px 0 26px; border-radius: 1.2rem 0 0 1.2rem; justify-content: flex-end; }
  .kp-sag .kp-tabela { left: 0; padding: 0 26px 0 18px; border-radius: 0 1.2rem 1.2rem 0; }
  .kp-tabela em { font-style: normal; color: var(--vurgu, #B5500B); }
  .kp-ip { position: absolute; top: 0; width: 3px; height: 15%; background: #D98500; }
  .kp-sol .kp-ip { right: 80px; } .kp-sag .kp-ip { left: 80px; }
  /* çıkartmalar */
  .kp-sticker { position: absolute; display: grid; place-items: center; border-radius: 1.1rem; font-family: 'Baloo 2', sans-serif; font-weight: 800; color: #2D2A4A; box-shadow: 0 6px 0 rgba(0,0,0,.14); transform: rotate(var(--r)); animation: kpSalla 2.6s ease-in-out infinite; }
  @keyframes kpSalla { 50% { transform: rotate(calc(var(--r) + 5deg)) translateY(-3px); } }
  /* karşılama */
  .kp-merhaba { position: absolute; left: 50%; bottom: 13%; z-index: 4; transform: translateX(-50%); display: flex; align-items: center; gap: .8rem; padding: .55rem 1.2rem .55rem .55rem; border-radius: 9999px; background: #fff; box-shadow: 0 14px 30px rgba(0,0,0,.25); white-space: nowrap; transition: opacity .3s, transform .4s; }
  .kp-merhaba .kp-el { width: 52px; height: 52px; border-radius: 50%; display: grid; place-items: center; background: #FFC629; color: #2D2A4A; font: 800 1.9rem/1 'Baloo 2', sans-serif; }
  .kp-merhaba b { display: block; font-family: 'Baloo 2', sans-serif; font-size: 1.25rem; line-height: 1.1; color: #2D2A4A; }
  .kp-merhaba span { font-size: .78rem; font-weight: 800; color: #8B88A6; }
  .kp-el { animation: kpEl 1s ease-in-out infinite; transform-origin: 50% 90%; }
  @keyframes kpEl { 50% { transform: rotate(-8deg); } }
  .kp.kp-acik .kp-merhaba { opacity: 0; transform: translateX(-50%) translateY(20px) scale(.9); }
  .kp-gec { position: absolute; top: 1rem; right: 1rem; z-index: 5; padding: .45rem .9rem; border-radius: 9999px; background: rgba(255,255,255,.8); color: #2D2A4A; font-size: .78rem; font-weight: 800; }
  .kp.kp-acik .kp-gec { display: none; }
  .kp-ucan { position: absolute; left: 50%; top: 50%; z-index: 2; font-family: 'Baloo 2', sans-serif; font-weight: 800; pointer-events: none; animation: kpUc 1.2s cubic-bezier(.15,.7,.3,1) forwards; }
  @keyframes kpUc { from { transform: translate(-50%, -50%) scale(.3); opacity: 1; } 70% { opacity: 1; } to { transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(1.3) rotate(var(--rr)); opacity: 0; } }
  @media (max-width: 640px) { .kp-sticker { display: none; } .kp-kilit { width: 86px; height: 86px; margin: -43px 0 0 -43px; } .kp-kilit svg { width: 54px; height: 54px; } .kp-tabela { height: 58px; } }
  @media (prefers-reduced-motion: reduce) {
    .kp-kanat { transition: opacity .4s; } .kp.kp-acik .kp-sol, .kp.kp-acik .kp-sag { transform: none; opacity: 0; }
    .kp-disli, .kp-sticker, .kp-el, .kp-ucan, .kp.kp-cevir .kp-kilit svg { animation: none !important; }
  }`;
}

const disli = (size, x, y, ters) => `<svg class="kp-disli ${ters ? 'ters' : ''}" style="width:${size}px;height:${size}px;${x}${y}" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true"><path d="M44 2h12l2 12a37 37 0 0 1 9 4l10-7 9 9-7 10a37 37 0 0 1 4 9l12 2v12l-12 2a37 37 0 0 1-4 9l7 10-9 9-10-7a37 37 0 0 1-9 4l-2 12H44l-2-12a37 37 0 0 1-9-4l-10 7-9-9 7-10a37 37 0 0 1-4-9L5 56V44l12-2a37 37 0 0 1 4-9l-7-10 9-9 10 7a37 37 0 0 1 9-4zM50 34a16 16 0 1 0 0 32 16 16 0 0 0 0-32z"/></svg>`;
const sticker = (txt, bg, w, pos, r, d) => `<span class="kp-sticker" style="width:${w}px;height:${w}px;background:${bg};font-size:${w * .52}px;${pos};--r:${r}deg;animation-delay:-${d}s">${txt}</span>`;
const pano = () => `<div class="kp-pano ust"><div class="kp-cizgi"></div></div><div class="kp-pano alt"><div class="kp-cizgi"></div></div>`;
const civiler = side => [[6, 6], [6, 94], [94, 6], [94, 94], [50, 6], [50, 94]].map(([y, x]) => `<span class="kp-civi" style="top:calc(${y}% - 6px);${side === 'sol' ? 'left' : 'right'}:calc(${x === 50 ? 50 : x}% - 6px)"></span>`).join('');

export function kapiGoster() {
  const noop = { ac() {} };
  // Hesaba her girişte gösterilir: giriş sayfasından, ana sayfadan, dışarıdan ya da doğrudan açılınca.
  // Sadece site içinden (ör. ders sayfasından panele geri dönünce) tekrar oynatılmaz.
  try {
    const ref = document.referrer ? new URL(document.referrer) : null;
    const ic = ref && ref.origin === location.origin && !/^\/(giris|index)?$/.test(ref.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/');
    if (ic) return noop;
  } catch { /* referrer okunamazsa göster */ }
  const st = document.createElement('style');
  st.textContent = css();
  document.head.appendChild(st);
  const el = document.createElement('div');
  el.className = 'kp';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-label', 'Panel açılıyor');
  el.innerHTML = `
    <div class="kp-isik"></div>
    <div class="kp-kanat kp-sol">
      ${pano()}${civiler('sol')}
      ${disli(150, 'left:-40px;', 'bottom:-40px;')}${disli(80, 'left:70px;', 'bottom:70px;', true)}
      <span class="kp-ip"></span>
      <div class="kp-tabela">MATEMATİK&nbsp;</div>
      ${sticker('π', '#FFC94D', 64, 'left:14%;top:44%', -10, 0)}
      ${sticker('+', '#3CC9A6', 52, 'left:34%;top:62%', 8, .6)}
      ${sticker('√', '#FF7EB3', 58, 'left:18%;bottom:16%', 6, 1.2)}
      <span class="kp-kol"></span>
    </div>
    <div class="kp-kanat kp-sag">
      ${pano()}${civiler('sag')}
      ${disli(170, 'right:-50px;', 'top:-50px;')}${disli(90, 'right:80px;', 'top:80px;', true)}
      <span class="kp-ip"></span>
      <div class="kp-tabela"><em>ATÖLYESİ</em></div>
      ${sticker('×', '#4DB5F0', 56, 'right:16%;top:46%', 10, .3)}
      ${sticker('%', '#FF8A6B', 60, 'right:32%;bottom:24%', -8, .9)}
      ${sticker('∞', '#fff', 50, 'right:14%;bottom:12%', 4, 1.5)}
      <span class="kp-kol"></span>
    </div>
    <div class="kp-kilit" aria-hidden="true">
      <svg viewBox="0 0 70 70"><circle cx="35" cy="35" r="30" fill="#2D2A4A"/><circle cx="35" cy="35" r="22" fill="none" stroke="#FFC94D" stroke-width="3" stroke-dasharray="4 5"/><circle cx="35" cy="28" r="7" fill="#FFC94D"/><path d="M31 33h8l2 16h-12z" fill="#FFC94D"/></svg>
    </div>
    <div class="kp-merhaba">
      <span class="kp-el" aria-hidden="true">π</span>
      <div><b data-kp-ad>Hoş geldin!</b><span data-kp-alt>Atölye açılıyor...</span></div>
    </div>
    <button type="button" class="kp-gec">Geç</button>`;
  document.body.appendChild(el);
  kapiHazirla();   // ses, kapı açılmadan önce hazır olsun
  const t0 = Date.now();
  let acildi = false;
  function ac(ad) {
    if (acildi) return;
    acildi = true;
    if (ad) { el.querySelector('[data-kp-ad]').textContent = `Hoş geldin ${ad}!`; el.querySelector('[data-kp-alt]').textContent = 'Bugün de harika işler çıkaralım.'; }
    const bekle = Math.max(0, 1300 - (Date.now() - t0));
    setTimeout(() => {
      el.classList.add('kp-cevir');
      kapiSesi();       // kilit dönmeye başladığı an: tık tık, klank, kanatlar, çan
      setTimeout(() => {
        el.classList.add('kp-acik');
        // aralıktan fışkıran semboller
        el.insertAdjacentHTML('beforeend', Array.from({ length: 22 }, (_, i) => {
          const a = Math.random() * Math.PI * 2, d = 180 + Math.random() * 320;
          return `<span class="kp-ucan" style="font-size:${22 + Math.random() * 26}px;color:${RENK[i % RENK.length]};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d * .7}px;--rr:${(Math.random() - .5) * 120}deg;animation-delay:${(Math.random() * .2).toFixed(2)}s">${SEMBOL[i % SEMBOL.length]}</span>`;
        }).join(''));
        setTimeout(() => { el.remove(); st.remove(); }, 1500);
      }, 550);
    }, bekle);
  }
  el.querySelector('.kp-gec').addEventListener('click', () => ac());
  setTimeout(() => ac(), 4500);
  return { ac };
}
