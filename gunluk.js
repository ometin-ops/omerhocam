// Öğrenci paneli > Ana sayfa: yoldaki (ya da biletteki) bir güne tıklanınca açılan "o gün yapılacaklar" penceresi.
// Verinin sahibi planlama.js'tir; burası yalnızca çizer. satir / tikla / hizliEkle oradan gelir.
import { icon } from './ikon.js';
import { ozelGun, ozelSvgHtml } from './ozelgun.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const GUNLER = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
const KISA = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const iki = n => String(n).padStart(2, '0');
const isoOf = d => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
const tarihOf = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const ekle = (s, n) => { const d = tarihOf(s); d.setDate(d.getDate() + n); return isoOf(d); };
const hg = s => (tarihOf(s).getDay() + 6) % 7;

const CSS = `
  .gp { width: min(33rem, calc(100vw - 2rem)); max-width: none; max-height: min(46rem, 92dvh); padding: 0; border: 0; border-radius: 2rem; background: #fff; color: #2D2A4A; overflow: hidden; box-shadow: 0 40px 80px -30px rgba(45,42,74,.6); }
  .gp[open] { display: flex; flex-direction: column; animation: gpAc .34s cubic-bezier(.25,1.2,.45,1) both; } .gp.kapan { animation: gpKap .16s ease both; }
  .gp::backdrop { background: rgba(45,42,74,.5); backdrop-filter: blur(5px); animation: gpBg .2s ease both; } .gp.kapan::backdrop { opacity: 0; transition: opacity .16s; }
  @keyframes gpAc { from { opacity: 0; transform: translateY(24px) scale(.94); } } @keyframes gpKap { to { opacity: 0; transform: translateY(12px) scale(.97); } } @keyframes gpBg { from { opacity: 0; } }
  .gp-ust { flex-shrink: 0; padding: 1.25rem 1.25rem 1rem; background: #FFC629; }
  .gp-bas { display: flex; align-items: center; gap: 1rem; }
  .gp-yaprak { flex-shrink: 0; width: 4.3rem; border-radius: 1.2rem; overflow: hidden; background: #fff; text-align: center; box-shadow: 0 12px 20px -12px rgba(120,72,0,.7); }
  .gp-yaprak i { display: block; padding: .22rem 0; background: #2D2A4A; color: #FFC629; font-style: normal; font-size: .74rem; font-weight: 800; } .gp-yaprak b { display: block; font-family: 'Baloo 2', sans-serif; font-size: 2.1rem; font-weight: 700; line-height: 1; padding: .5rem 0 .35rem; }
  .gp-ad { flex: 1; min-width: 0; } .gp-ad h3 { font-family: 'Baloo 2', sans-serif; font-size: 1.6rem; font-weight: 700; line-height: 1.1; outline: none; } .gp-ad p { font-size: .9rem; font-weight: 700; color: #5c4100; margin-top: .15rem; }
  .gp-halka { position: relative; flex-shrink: 0; width: 3.5rem; height: 3.5rem; display: grid; place-items: center; font-size: .82rem; font-weight: 800; } .gp-halka svg.h { position: absolute; inset: 0; width: 100%; height: 100%; transform: rotate(-90deg); } .gp-halka circle { fill: none; stroke-width: 5; } .gp-halka .d { transition: stroke-dashoffset .5s cubic-bezier(.3,.9,.3,1); }
  .gp-kapa { align-self: flex-start; flex-shrink: 0; width: 2.4rem; height: 2.4rem; display: grid; place-items: center; border-radius: 9999px; background: rgba(255,255,255,.6); } .gp-kapa:hover { background: #fff; }
  .gp-hafta { display: flex; align-items: center; gap: .2rem; margin-top: 1rem; } .gp-hafta > button { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; padding: .4rem 0 .35rem; border-radius: .95rem; font-size: .72rem; font-weight: 700; color: #5c4100; transition: background .15s; }
  .gp-hafta > button b { font-size: 1rem; font-weight: 800; color: #2D2A4A; line-height: 1.25; } .gp-hafta > button:hover { background: rgba(255,255,255,.45); } .gp-hafta > button[aria-current] { background: #fff; }
  .gp-hafta > button.ok { flex: 0 0 1.9rem; height: 2.6rem; justify-content: center; color: #2D2A4A; }
  .gp-hafta .n { display: flex; gap: .16rem; height: .4rem; } .gp-hafta .n i { width: .38rem; height: .38rem; border-radius: 9999px; background: #2D2A4A; } .gp-hafta .n i.b { background: #158a6b; } .gp-hafta .bg[aria-current] b { color: #B5500B; }
  .gp-ic { flex: 1; min-height: 8rem; overflow-y: auto; padding: 1.1rem 1.25rem .6rem; } .gp-ic.gecis > * { animation: gpGir .26s ease both; } @keyframes gpGir { from { opacity: 0; transform: translateY(8px); } }
  .gp-ic .pl-l { margin: 0; }
  .gp-bos { text-align: center; padding: 1.2rem .5rem 1rem; } .gp-bos span { width: 4rem; height: 4rem; margin: 0 auto .8rem; display: grid; place-items: center; border-radius: 1.4rem; background: #FFF1C7; color: #B5500B; } .gp-bos b { display: block; font-size: 1.05rem; font-weight: 800; } .gp-bos p { font-size: .9rem; font-weight: 600; color: #6B6888; margin-top: .25rem; line-height: 1.5; }
  .gp-oz { display: flex; align-items: center; gap: .8rem; margin-bottom: .9rem; padding: .6rem .9rem; border-radius: 1.3rem; background: #FFF1F1; } .gp-oz b { display: block; font-weight: 800; } .gp-oz small { font-size: .84rem; font-weight: 600; color: #6B6888; line-height: 1.4; }
  .gp-alt { flex-shrink: 0; padding: .7rem 1.25rem 1.15rem; border-top: 1px solid #FAF1DA; }
  .gp-hizli { display: flex; gap: .5rem; } .gp-hizli input { flex: 1; min-width: 0; height: 3rem; padding: 0 1.05rem; border-radius: 1.1rem; background: #FDF8EA; font-size: 1rem; font-weight: 600; outline: none; } .gp-hizli input::placeholder { color: #7d7996; } .gp-hizli input:focus { box-shadow: 0 0 0 2px #FFC629; background: #fff; }
  .gp-hizli button { flex-shrink: 0; height: 3rem; padding: 0 1.2rem; border-radius: 1.1rem; background: #FFC629; font-weight: 800; } .gp-hizli button:hover { background: #FFB400; }
  .gp-det { display: inline-flex; align-items: center; gap: .4rem; margin-top: .6rem; padding: .3rem .2rem; font-size: .88rem; font-weight: 800; color: #B5500B; } .gp-det:hover { text-decoration: underline; }
  .gp button:focus-visible, .gp a:focus-visible { outline: 3px solid #2D2A4A; outline-offset: 1px; }
  @media (max-width: 639px) { .gp { width: 100%; margin: auto 0 0; max-height: 90dvh; border-radius: 1.8rem 1.8rem 0 0; } @keyframes gpAc { from { transform: translateY(100%); } } @keyframes gpKap { to { transform: translateY(100%); } } .gp-ust { padding: 1rem 1rem .8rem; } .gp-ic { padding: 1rem 1rem .5rem; } .gp-alt { padding: .7rem 1rem calc(1rem + env(safe-area-inset-bottom)); } .gp-bas { gap: .75rem; } }
  @media (prefers-reduced-motion: reduce) { .gp[open], .gp.kapan, .gp-ic.gecis > * { animation: none; } }`;

//   const p = gunPenceresi({ gunun, durum, satir, tikla, hizliEkle })
//   p.ac('2026-12-29'); p.ciz()  -> plan değişince açık pencereyi tazeler
export function gunPenceresi({ gunun, durum, satir, tikla, hizliEkle }) {
  if (!document.getElementById('gp-css')) { const s = document.createElement('style'); s.id = 'gp-css'; s.textContent = CSS; document.head.appendChild(s); }
  const d = document.createElement('dialog'); d.className = 'gp pl-yan'; d.setAttribute('aria-labelledby', 'gp-ad');
  d.innerHTML = `<div class="gp-ust"></div><div class="gp-ic"></div>
    <div class="gp-alt"><form class="gp-hizli" novalidate><input maxlength="80" autocomplete="off" enterkeyhint="done" aria-label="Yapacağın iş" placeholder="Örneğin: Kesirler, 20 soru"><button>Ekle</button></form>
      <button type="button" class="gp-det" data-ekle>${icon('clock', 'w-4 h-4', 2.5)}Saat, ders veya tekrar seçerek ekle</button></div>`;
  document.body.appendChild(d);
  const $ = s => d.querySelector(s);
  let gun = '', cizilen = '';

  function ciz() {
    if (!d.open || !gun) return;
    const t = tarihOf(gun), bugun = isoOf(new Date()), fark = Math.round((t - tarihOf(bugun)) / 864e5), hazir = durum() === 'hazir';
    const l = hazir ? gunun(gun) : [], b = l.filter(x => x.bitti).length, pzt = ekle(gun, -hg(gun)), oz = ozelGun(t);
    const ad = { 0: 'Bugün', 1: 'Yarın', '-1': 'Dün' }[fark] || `${t.getDate()} ${AYLAR[t.getMonth()]}`;
    const ozet = !hazir ? '' : !l.length ? 'Henüz plan yok' : b === l.length ? 'Hepsi tamam, eline sağlık!' : b ? `${l.length} işten ${b} tanesi tamam` : `${l.length} iş var`;
    const C = 2 * Math.PI * 25, onceki = $('.gp-halka .d')?.getAttribute('stroke-dashoffset'), simdi = l.length ? C * (1 - b / l.length) : C, ayni = cizilen === gun;
    const odak = d.contains(document.activeElement) && document.activeElement.closest('[data-tamam],[data-gp-gun]'), odakS = odak && (odak.dataset.tamam ? `[data-tamam="${odak.dataset.tamam}"]` : `[data-gp-gun="${gun}"]`);
    $('.gp-ust').innerHTML = `
      <div class="gp-bas"><div class="gp-yaprak" aria-hidden="true"><i>${AYLAR[t.getMonth()]}</i><b>${t.getDate()}</b></div>
        <div class="gp-ad"><h3 id="gp-ad" tabindex="-1">${ad}</h3><p>${GUNLER[hg(gun)]}${ozet ? ' · ' + ozet : ''}</p></div>
        ${l.length ? `<div class="gp-halka" role="img" aria-label="${l.length} işten ${b} tanesi tamam"><svg class="h" viewBox="0 0 56 56"><circle cx="28" cy="28" r="25" stroke="rgba(255,255,255,.65)"/><circle class="d" cx="28" cy="28" r="25" stroke="#2D2A4A" stroke-linecap="${b ? 'round' : 'butt'}" stroke-dasharray="${C}" stroke-dashoffset="${ayni && onceki ? onceki : simdi}"/></svg>${b === l.length ? icon('check', 'w-6 h-6', 3.2) : `${b}/${l.length}`}</div>` : ''}
        <button type="button" class="gp-kapa" data-gp-kapa aria-label="Kapat">${icon('x', 'w-5 h-5', 2.8)}</button></div>
      <div class="gp-hafta"><button type="button" class="ok" data-gp-gun="${ekle(gun, -7)}" aria-label="Önceki hafta">${icon('chevron-left', 'w-5 h-5', 2.8)}</button>
        ${KISA.map((k, i) => { const g = ekle(pzt, i), n = hazir ? gunun(g) : []; return `<button type="button" data-gp-gun="${g}" class="${g === bugun ? 'bg' : ''}" ${g === gun ? 'aria-current="date"' : ''} aria-label="${tarihOf(g).getDate()} ${AYLAR[tarihOf(g).getMonth()]} ${GUNLER[i]}, ${n.length ? n.length + ' iş' : 'plan yok'}">${k}<b>${tarihOf(g).getDate()}</b><span class="n">${n.slice(0, 3).map(x => `<i class="${x.bitti ? 'b' : ''}"></i>`).join('')}</span></button>`; }).join('')}
        <button type="button" class="ok" data-gp-gun="${ekle(gun, 7)}" aria-label="Sonraki hafta">${icon('chevron-right', 'w-5 h-5', 2.8)}</button></div>`;
    const ic = $('.gp-ic');
    ic.innerHTML = (oz ? `<div class="gp-oz"><span class="shrink-0">${ozelSvgHtml(oz.key, 48)}</span><div><b>${esc(oz.ad)}</b><small>${esc(oz.mesaj)}</small></div></div>` : '')
      + (durum() === 'yukleniyor' ? '<div class="gp-bos"><p>Planın yükleniyor...</p></div>'
        : !hazir ? `<div class="gp-bos"><p>${esc(durum())}</p><button type="button" class="btn btn-primary mt-3" data-yenile>Tekrar dene</button></div>`
        : l.length ? `<div class="pl-l">${l.map(x => satir(x, gun)).join('')}</div>`
        : `<div class="gp-bos"><span>${icon('clipboard-list', 'w-8 h-8', 2)}</span><b>${fark < 0 ? 'Bu gün için plan yapılmamış' : 'Bu gün boş'}</b><p>${fark < 0 ? 'O gün yaptıklarını yine de aşağıdan ekleyebilirsin.' : 'Ne çalışacağını aşağıya yaz, günün hazır olsun.'}</p></div>`);
    $('.gp-alt').classList.toggle('hidden', !hazir);
    $('.gp-det').dataset.ekle = gun;
    if (!ayni) { ic.scrollTop = 0; ic.classList.remove('gecis'); ic.offsetWidth; ic.classList.add('gecis'); } else ic.classList.remove('gecis');
    cizilen = gun;
    const h = $('.gp-halka .d'); if (h) { h.getBoundingClientRect(); h.setAttribute('stroke-dashoffset', simdi); }
    if (odakS) $(odakS)?.focus({ preventScroll: true });
  }
  function kapat() {
    if (!d.open || d.classList.contains('kapan')) return;
    d.classList.add('kapan');
    setTimeout(() => { d.classList.remove('kapan'); d.close(); document.querySelector(`[data-yl-gun="${gun}"]`)?.focus({ preventScroll: true }); }, 150);
  }
  d.addEventListener('cancel', e => { e.preventDefault(); kapat(); });
  d.addEventListener('click', e => {
    if (e.target === d || e.target.closest('[data-gp-kapa]')) return kapat();
    const g = e.target.closest('[data-gp-gun]'); if (g) { gun = g.dataset.gpGun; return ciz(); }
    tikla(e);
  });
  $('.gp-hizli').addEventListener('submit', e => {
    e.preventDefault(); const i = e.target.querySelector('input'), m = i.value.trim();
    if (m) { i.value = ''; const id = hizliEkle(m, gun); $(`[data-is="${id}"]`)?.scrollIntoView({ block: 'nearest' }); }
    i.focus();
  });
  return { ac(t) { gun = t; cizilen = ''; if (!d.open) d.showModal(); ciz(); $('h3')?.focus({ preventScroll: true }); }, ciz, kapat };
}
