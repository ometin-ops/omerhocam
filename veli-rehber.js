// İlk girişte açılan animasyonlu rehber: öğrenci velisini nasıl ekler? (sistem öğrencileri)
//   veliRehber({ ad, evet }) -> Promise<true | false>   true: "Şimdi ekle"ye basıldı
//   dugmeyiGoster()          -> profildeki "Velimi ekle" düğmesini parlatır
import { icon } from './ikon.js';

const T = '5.2s';
const CSS = `
  .vr { width: min(460px, calc(100vw - 1.5rem)); max-height: 94vh; padding: 0; border: 0; border-radius: 2rem; background: #fff; overflow: hidden auto; box-shadow: 0 30px 70px -25px rgba(45,42,74,.6); }
  .vr[open] { animation: vrAc .4s cubic-bezier(.3,1.4,.5,1) both; }
  .vr::backdrop { background: rgba(45,42,74,.55); backdrop-filter: blur(4px); }
  @keyframes vrAc { from { opacity: 0; transform: translateY(24px) scale(.94); } }
  .vr-sahne { position: relative; height: 262px; overflow: hidden; background: linear-gradient(160deg, #FFD63D, #FF9A3D); }
  .vr-sahne::before, .vr-sahne::after { content: ''; position: absolute; border-radius: 50%; background: rgba(255,255,255,.08); }
  .vr-sahne::before { width: 240px; height: 240px; left: -80px; bottom: -110px; } .vr-sahne::after { width: 180px; height: 180px; right: -50px; top: -70px; background: rgba(255,201,77,.22); }
  .vr-kapat { position: absolute; right: .4rem; top: .4rem; z-index: 5; width: 2.25rem; height: 2.25rem; border-radius: 50%; display: grid; place-items: center; color: #fff; background: rgba(255,255,255,.18); }
  .vr-ic { position: absolute; inset: 16px 0 0; z-index: 1; }
  .vr-tel { position: absolute; width: 128px; height: 218px; border-radius: 24px; background: #fff; border: 5px solid #2D2A4A; top: 24px; padding: 14px 9px 9px; box-shadow: 0 18px 30px -16px rgba(20,16,60,.8); overflow: hidden; text-align: center; font-weight: 800; color: #2D2A4A; font-size: 10px; line-height: 1.3; }
  .vr-tel::before { content: ''; position: absolute; left: 50%; top: 4px; width: 34px; height: 5px; margin-left: -17px; border-radius: 9px; background: #2D2A4A; }
  .vr-tel.sol { left: calc(50% - 172px); } .vr-tel.sag { left: calc(50% + 44px); } .vr-tel.orta { left: calc(50% - 82px); width: 164px; }
  .vr-ust { display: block; margin: 4px 0 8px; font-size: 11px; }
  .vr-dg { display: block; border-radius: 10px; background: #FFC629; color: var(--on, #2D2A4A); padding: 8px 4px; font-size: 11px; }
  .vr-kod { display: block; margin-top: 8px; border-radius: 12px; background: #FFF3D1; color: var(--vurgu, #B5500B); padding: 8px 2px; font: 700 17px 'Baloo 2', sans-serif; letter-spacing: .06em; }
  .vr-yes { display: block; margin-top: 7px; border-radius: 10px; background: #2BB58F; color: #fff; padding: 7px 4px; font-size: 10px; }
  .vr-dok { position: absolute; z-index: 3; color: #2D2A4A; filter: drop-shadow(0 3px 5px rgba(0,0,0,.3)); } .vr-dok svg { fill: #fff; }
  .vr-ucus { position: absolute; z-index: 4; left: calc(50% - 26px); top: 104px; width: 52px; height: 52px; border-radius: 18px; background: #2BB58F; color: #fff; display: grid; place-items: center; box-shadow: 0 14px 22px -10px rgba(0,0,0,.5); }
  .vr-balon { border-radius: 12px 12px 12px 3px; background: #DDF7EF; color: #11604C; padding: 8px; text-align: left; font-size: 10px; margin-top: 8px; } .vr-balon u { color: var(--vurgu, #B5500B); }
  .vr-sec { display: flex; align-items: center; gap: 7px; margin-top: 8px; border: 2px solid #FAF2DD; border-radius: 12px; padding: 6px; text-align: left; font-size: 10px; } .vr-sec i { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 8px; flex: none; }
  .vr-hane { display: flex; justify-content: center; gap: 3px; margin-top: 14px; } .vr-hane i { width: 15px; height: 24px; border-radius: 5px; background: #FFF3D1; display: grid; place-items: center; } .vr-hane b { font: 700 14px 'Baloo 2', sans-serif; color: var(--vurgu, #B5500B); }
  .vr-cubuk { display: flex; align-items: flex-end; justify-content: center; gap: 7px; height: 74px; margin-top: 8px; } .vr-cubuk i { width: 17px; border-radius: 6px 6px 3px 3px; transform-origin: bottom; }
  .vr-tik { display: grid; place-items: center; width: 34px; height: 34px; margin: 6px auto 4px; border-radius: 50%; background: #2BB58F; color: #fff; }
  .vr-yuz { display: grid; place-items: center; width: 46px; height: 46px; margin: 8px auto 6px; border-radius: 16px; }
  .vr-cizgi { position: absolute; left: calc(50% - 40px); top: 128px; width: 80px; border-top: 4px dotted rgba(255,255,255,.75); }
  .vr-kart { position: absolute; z-index: 3; left: calc(50% - 21px); top: 108px; width: 42px; height: 42px; border-radius: 14px; background: #FFC94D; color: #5C4300; display: grid; place-items: center; box-shadow: 0 10px 18px -8px rgba(0,0,0,.5); }
  .vr-alt { padding: 1.3rem 1.4rem 1.4rem; text-align: center; }
  .vr-alt h2 { font: 700 1.55rem/1.2 'Baloo 2', sans-serif; color: #2D2A4A; } .vr-alt p { margin-top: .4rem; font-weight: 600; font-size: .95rem; line-height: 1.5; color: #6B6888; min-height: 4.4em; }
  .vr-nokta { display: flex; justify-content: center; gap: .4rem; margin: .9rem 0 1.1rem; } .vr-nokta i { width: .55rem; height: .55rem; border-radius: 9px; background: #F8EDD2; transition: width .25s, background .25s; } .vr-nokta i.on { width: 1.6rem; background: #FFC629; }
  .vr-dgler { display: flex; gap: .55rem; } .vr-dgler button { flex: 1; min-height: 3rem; border-radius: 1.1rem; font-weight: 900; font-size: .95rem; background: #FAF4E6; color: #2D2A4A; } .vr-dgler button.ana { flex: 1.6; background: #FFC629; color: var(--on, #2D2A4A); } .vr-dgler button:active { transform: scale(.97); }
  .vr button:focus-visible { outline: 3px solid #FFC94D; outline-offset: 2px; }
  .vr-parla [data-veli-kart] [data-uret] { position: relative; z-index: 2; animation: vrParla 1.3s ease-out infinite; }
  .vr-parla [data-veli-kart] [data-uret]::after { content: 'Buraya dokun'; position: absolute; left: calc(100% + 12px); top: 50%; translate: 0 -50%; white-space: nowrap; background: #2D2A4A; color: #fff; font-size: .8rem; font-weight: 800; padding: .45rem .7rem; border-radius: .8rem; }
  @keyframes vrParla { 0% { box-shadow: 0 0 0 0 rgba(255,122,69,.75); } 100% { box-shadow: 0 0 0 20px rgba(255,122,69,0); } }
  @media (prefers-reduced-motion: no-preference) {
    .vr-ic { animation: vrSahne .45s ease both; } @keyframes vrSahne { from { opacity: 0; transform: translateX(34px); } }
    .vr-kart { animation: vrGecis ${T} ease-in-out infinite; } @keyframes vrGecis { 0%, 12% { opacity: 0; transform: translateX(-62px) scale(.5); } 28% { opacity: 1; transform: translateX(-40px) rotate(-8deg); } 62% { opacity: 1; transform: translateX(40px) rotate(8deg); } 76%, 100% { opacity: 0; transform: translateX(62px) scale(.5); } }
    .vr-sallan { animation: vrSallan 2.6s ease-in-out infinite; } .vr-tel.sag.vr-sallan { animation-delay: -1.3s; } @keyframes vrSallan { 50% { transform: translateY(-6px); } }
    .vr-dok { animation: vrDok ${T} ease-in-out infinite; } @keyframes vrDok { 0% { opacity: 0; transform: translate(46px, 76px); } 14% { opacity: 1; } 26% { transform: none; } 31% { transform: scale(.78); } 37% { transform: none; } 48% { opacity: 1; } 56%, 100% { opacity: 0; transform: translate(14px, 24px); } }
    .vr-bas { animation: vrBas ${T} infinite; } @keyframes vrBas { 0%, 28% { transform: none; } 32% { transform: scale(.92); filter: brightness(.85); } 38%, 100% { transform: none; } }
    .vr-cik { animation: vrCik ${T} both infinite; } .vr-cik.iki { animation-name: vrCik2; } .vr-cik.uc { animation-name: vrCik3; }
    @keyframes vrCik { 0%, 36% { opacity: 0; transform: scale(.6); } 44%, 94% { opacity: 1; transform: none; } 100% { opacity: 0; } }
    @keyframes vrCik2 { 0%, 46% { opacity: 0; transform: scale(.6); } 54%, 94% { opacity: 1; transform: none; } 100% { opacity: 0; } }
    @keyframes vrCik3 { 0%, 60% { opacity: 0; transform: translateY(10px); } 68%, 94% { opacity: 1; transform: none; } 100% { opacity: 0; } }
    .vr-hane b { animation: vrHane ${T} both infinite; } ${[1, 2, 3, 4, 5, 6].map(x => `.vr-hane i:nth-child(${x}) b { animation-delay: ${(x * .22).toFixed(2)}s; }`).join(' ')} @keyframes vrHane { 0%, 22% { opacity: 0; transform: scale(.4); } 27%, 78% { opacity: 1; transform: none; } 82%, 100% { opacity: 0; } }
    .vr-ucus { animation: vrUc ${T} ease-in-out infinite; } @keyframes vrUc { 0%, 34% { opacity: 0; transform: translate(-96px, 30px) scale(.4); } 42% { opacity: 1; transform: translate(-70px, 0) scale(.9); } 52% { opacity: 1; transform: translate(0, -52px) rotate(10deg); } 62% { opacity: 1; transform: translate(76px, -8px) scale(.9); } 67%, 100% { opacity: 0; transform: translate(92px, 0) scale(.3); } }
    .vr-git { animation: vrGit ${T} infinite; } @keyframes vrGit { 0%, 38% { opacity: 1; } 43%, 95% { opacity: 0; } 100% { opacity: 1; } }
    .vr-cubuk i { animation: vrCubuk ${T} cubic-bezier(.3,1.4,.5,1) infinite; } .vr-cubuk i:nth-child(2) { animation-delay: .12s; } .vr-cubuk i:nth-child(3) { animation-delay: .24s; } .vr-cubuk i:nth-child(4) { animation-delay: .36s; } @keyframes vrCubuk { 0%, 50% { transform: scaleY(0); } 62%, 93% { transform: none; } 100% { transform: scaleY(0); } }
  }
  @media (prefers-reduced-motion: reduce) { .vr[open] { animation: none; } .vr-git, .vr-ucus { display: none !important; } .vr-parla [data-veli-kart] [data-uret] { animation: none; box-shadow: 0 0 0 5px #FF7A45; } }
  @media (max-width: 460px) { .vr-tel.sol { left: calc(50% - 158px); } .vr-tel.sag { left: calc(50% + 30px); } .vr-cizgi { left: calc(50% - 28px); width: 56px; } }
  @media (max-height: 620px) { .vr-sahne { height: 246px; } .vr-alt { padding: 1rem; } .vr-alt p { min-height: 0; } }`;

const dok = (x, y) => `<span class="vr-dok" style="left:${x};top:${y}">${icon('hand-pointer', 'w-9 h-9', 2)}</span>`;
const yuz = (ik, zemin, renk) => `<span class="vr-yuz" style="background:${zemin};color:${renk}">${icon(ik, 'w-7 h-7', 2.2)}</span>`;
const cubuk = `<span class="vr-cubuk"><i style="height:45%;background:#FF8A6B"></i><i style="height:70%;background:#FFC94D"></i><i style="height:58%;background:#4DB5F0"></i><i style="height:100%;background:#2BB58F"></i></span>`;

const ADIMLAR = [
  { b: 'Velin de yanında olsun', m: 'Velin çalıştığın dersleri ve başarılarını kendi telefonundan görebilir. Eklemek bir dakika sürer, nasıl yapılacağını göstereyim.',
    s: `<div class="vr-tel sol vr-sallan"><span class="vr-ust">Sen</span>${yuz('graduation-cap', '#FFF1C7', '#B5500B')}Dersini bitirdin</div><span class="vr-cizgi"></span><span class="vr-kart">${icon('star', 'w-6 h-6', 2.4)}</span><div class="vr-tel sag vr-sallan"><span class="vr-ust">Velin</span>${yuz('users', '#DDF7EF', '#138A6C')}Başarını gördü</div>` },
  { b: '"Velimi ekle"ye dokun', m: 'Bu düğme Profilim sayfasındaki Velim kartında. Dokununca karşına iki yol çıkar.',
    s: `<div class="vr-tel orta"><span class="vr-ust">Velim</span><span class="vr-dg vr-bas">+ Velimi ekle</span><span class="vr-sec vr-cik"><i style="background:#DDF7EF;color:#138A6C">${icon('send', 'w-4 h-4', 2.4)}</i>Bağlantı gönder</span><span class="vr-sec vr-cik iki"><i style="background:#FFF1C7;color: #B5500B">${icon('key', 'w-4 h-4', 2.4)}</i>6 haneli kod</span></div>${dok('calc(50% + 8px)', '88px')}` },
  { b: 'Velin uzaktaysa bağlantı gönder', m: 'WhatsApp\'tan gönder düğmesi mesajı senin için hazırlar. Bağlantı 24 saat geçerlidir; yalnızca velinle paylaş.',
    s: `<div class="vr-tel sol"><span class="vr-ust">Sen</span>${yuz('send', '#DDF7EF', '#138A6C')}<span class="vr-yes vr-bas">WhatsApp'tan gönder</span></div>${dok('calc(50% - 112px)', '124px')}<span class="vr-ucus">${icon('send', 'w-6 h-6', 2.4)}</span><div class="vr-tel sag"><span class="vr-ust">Velin</span><div class="vr-balon vr-cik uc">Seni veli olarak ekledim. Bu bağlantıya dokun: <u>omerhocam.com</u></div></div>` },
  { b: 'Velin yanındaysa kodu göster', m: 'Ekranında 6 haneli bir kod çıkar. Velin bu kodu kendi telefonunda veli paneline yazar. Kod 15 dakika geçerlidir.',
    s: `<div class="vr-tel sol"><span class="vr-ust">Sen</span><span class="vr-kod" style="font-size:19px;padding:14px 2px">482 915</span><span style="display:block;margin-top:8px;color:#6B6888">14:32 kaldı</span></div><span class="vr-cizgi"></span><div class="vr-tel sag"><span class="vr-ust">Velin</span><span class="vr-hane">${[4, 8, 2, 9, 1, 5].map(x => `<i><b>${x}</b></i>`).join('')}</span><span class="vr-dg vr-cik uc" style="margin-top:12px">Bağlan</span></div>` },
  { b: 'Velin kendi Google hesabıyla girer', m: 'Senin hesabınla değil, kendi hesabıyla girmesi önemli. Bağlanınca derslerini görür ama hiçbir şeyi değiştiremez. Hepsi bu kadar!',
    s: `<div class="vr-tel orta"><span class="vr-ust">Veli Girişi</span><span class="vr-dg vr-bas vr-git" style="background:#fff;color:#2D2A4A;border:2px solid #F9F0DA;position:absolute;left:9px;right:9px;top:44px">Google ile giriş yap</span><span class="vr-cik" style="display:block"><span class="vr-tik">${icon('check', 'w-5 h-5', 3.2)}</span>Bağlandı</span>${cubuk}</div>${dok('calc(50% + 8px)', '72px')}` },
];

function stil() {
  if (!document.getElementById('vr-css')) document.head.insertAdjacentHTML('beforeend', `<style id="vr-css">${CSS}</style>`);
}

export function veliRehber({ ad = '', evet = 'Velimi şimdi ekle' } = {}) {
  stil();
  return new Promise(bitir => {
    const d = document.createElement('dialog');
    let n = 0, sonuc = false;
    d.className = 'vr';
    d.setAttribute('aria-labelledby', 'vr-b');
    d.innerHTML = `<div class="vr-sahne"><button type="button" class="vr-kapat" data-kapat aria-label="Rehberi kapat">${icon('x', 'w-5 h-5', 2.6)}</button><div data-sahne aria-hidden="true"></div></div>
      <div class="vr-alt"><div aria-live="polite"><h2 id="vr-b"></h2><p></p></div><div class="vr-nokta" aria-hidden="true">${ADIMLAR.map(() => '<i></i>').join('')}</div>
      <div class="vr-dgler"><button type="button" data-geri></button><button type="button" class="ana" data-ileri></button></div></div>`;
    const $ = s => d.querySelector(s), son = () => n === ADIMLAR.length - 1;
    const ciz = () => {
      const a = ADIMLAR[n];
      $('[data-sahne]').innerHTML = `<div class="vr-ic">${a.s}</div>`;      // yeniden eklenince animasyon baştan oynar
      $('h2').textContent = n === 0 && ad ? `${ad}, velin de yanında olsun` : a.b;
      $('p').textContent = a.m;
      d.querySelectorAll('.vr-nokta i').forEach((x, i) => x.classList.toggle('on', i === n));
      $('[data-geri]').textContent = n === 0 || son() ? 'Sonra' : 'Geri';
      $('[data-ileri]').textContent = n === 0 ? 'Göster' : son() ? evet : 'Devam';
    };
    $('[data-geri]').addEventListener('click', () => { if (n === 0 || son()) return d.close(); n--; ciz(); });
    $('[data-ileri]').addEventListener('click', () => { if (son()) { sonuc = true; return d.close(); } n++; ciz(); });
    $('[data-kapat]').addEventListener('click', () => d.close());
    d.addEventListener('close', () => { d.remove(); bitir(sonuc); });
    document.body.appendChild(d);
    ciz();
    d.showModal();
    $('[data-ileri]').focus({ focusVisible: false });
  });
}

// Profildeki gerçek düğmeyi bulup parlatır; dokununca, sayfadan çıkınca ya da 20 saniye sonra söner
export function dugmeyiGoster() {
  stil();
  let deneme = 0;
  const bul = setInterval(() => {
    const b = document.querySelector('[data-veli-kart] [data-uret]');
    if (!b && ++deneme < 30) return;
    clearInterval(bul);
    if (!b) return;
    document.body.classList.add('vr-parla');
    b.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    const sondur = () => { document.body.classList.remove('vr-parla'); document.removeEventListener('click', tikla, true); window.removeEventListener('hashchange', sondur); clearTimeout(z); };
    const tikla = e => { if (e.target.closest('[data-uret]')) sondur(); };
    const z = setTimeout(sondur, 20000);
    document.addEventListener('click', tikla, true);
    window.addEventListener('hashchange', sondur);
  }, 100);
}
