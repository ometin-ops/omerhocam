// Öğrenci paneli > Takvim: öğrencinin kendi programını yaptığı aylık / haftalık / günlük planlayıcı.
//   const p = mountPlanlama({ root, yan, auth, grade, videolar, kitaplar, ilerleme, onForm })
//   p.yerlestir()  -> geniş ekranda sağ panel, dar ekranda sayfa içi / pencere
//   p.yenile()     -> öğretmenin tarihli dersleri değişince yeniden çizer
// Kayıtlar sunucuda (api/plan.js) tutulur; öğretmenin tarih verdiği videolar takvimde salt okunur görünür.
import { icon } from './ikon.js';
import { onay } from './onay.js';
import { konuListesi } from './konular.js';
import { akilliAc, sureYaz, yeniId } from './akilli-plan.js';
import { gunPenceresi } from './gunluk.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const GUNLER = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
const KISA = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const TURLER = {
  ders: ['Ders', 'book-open', 'violet'], tekrar: ['Konu tekrarı', 'rotate-ccw', 'mint'], soru: ['Soru çözümü', 'pencil', 'sky'],
  odev: ['Ödev', 'clipboard-list', 'coral'], sinav: ['Sınav', 'file-check', 'pink'], diger: ['Diğer', 'star', 'sun'],
};
const TEKRARLAR = { yok: 'Tek sefer', gun: 'Her gün', haftaici: 'Hafta içi', hafta: 'Her hafta' };
const ORTAOKUL = ['Matematik', 'Türkçe', 'Fen Bilimleri', 'Sosyal Bilgiler', 'T.C. İnkılap Tarihi', 'İngilizce', 'Din Kültürü'];
const LISE = ['Matematik', 'Geometri', 'Türk Dili ve Edebiyatı', 'Fizik', 'Kimya', 'Biyoloji', 'Tarih', 'Coğrafya', 'Felsefe', 'İngilizce', 'Din Kültürü'];

const iki = n => String(n).padStart(2, '0');
const isoOf = d => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
const tarihOf = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const ekle = (s, n) => { const d = tarihOf(s); d.setDate(d.getDate() + n); return isoOf(d); };
const hg = s => (tarihOf(s).getDay() + 6) % 7;                 // 0 = pazartesi
const pazartesi = s => ekle(s, -hg(s));
const bugun = () => isoOf(new Date());
const dk = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const saatYaz = m => `${iki(Math.floor(m / 60))}:${iki(m % 60)}`;
const gunAdi = s => { const d = tarihOf(s); return `${d.getDate()} ${AYLAR[d.getMonth()]} ${GUNLER[hg(s)]}`; };
const aralik = x => x.bas ? x.bas + (x.bit ? ` - ${x.bit}` : '') : '';

const SB = 3.25;   // haftalık/günlük görünümde bir saatin yüksekliği (rem)
const CSS = `
  .pl { --cizgi: #FAF4E3; --soluk: #6B6888; }
  .pl .r-violet, .pl-yan .r-violet, .pl-golge.r-violet { --z: #FFF1C7; --y: #B5500B; --k: #FFC629; } .pl .r-mint, .pl-yan .r-mint, .pl-golge.r-mint { --z: #DDF7EF; --y: #0D7359; --k: #3CC9A6; }
  .pl .r-sky, .pl-yan .r-sky, .pl-golge.r-sky { --z: #E2F3FD; --y: #12659A; --k: #4DB5F0; } .pl .r-coral, .pl-yan .r-coral, .pl-golge.r-coral { --z: #FFEDE6; --y: #B23F20; --k: #FF8A6B; }
  .pl .r-pink, .pl-yan .r-pink, .pl-golge.r-pink { --z: #FFE6F1; --y: #B02765; --k: #FF7EB3; } .pl .r-sun, .pl-yan .r-sun, .pl-golge.r-sun { --z: #FFF5DA; --y: #865F00; --k: #FFC94D; }
  .pl .r-video, .pl-yan .r-video, .pl-golge.r-video { --z: #fff; --y: #B5500B; --k: #FFC629; }
  .pl-ust { display: flex; flex-wrap: wrap; align-items: center; gap: .75rem 1rem; margin-bottom: 1.1rem; }
  .pl-ust h2 { flex: 1; min-width: 12rem; } .pl-ust h2 + * { flex-shrink: 0; }
  .pl-ust h2 small { display: block; font-family: 'Plus Jakarta Sans', sans-serif; font-size: .85rem; font-weight: 600; color: var(--soluk); margin-top: .1rem; }
  .pl-seg { display: inline-flex; padding: .3rem; gap: .2rem; border-radius: 1.1rem; background: #FBF6EA; }
  .pl-seg button { padding: .55rem 1.15rem; border-radius: .85rem; font-weight: 800; font-size: .88rem; color: var(--vurgu, #B5500B); transition: background .15s, color .15s; }
  .pl-seg button[aria-pressed=true] { background: var(--primary); color: var(--on, #2D2A4A); box-shadow: 0 8px 16px -10px rgba(222,150,0,.9); }
  .pl-cubuk { display: flex; align-items: center; gap: .5rem; margin-bottom: 1rem; }
  .pl-cubuk h3 { font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: 1.45rem; line-height: 1.15; color: var(--ink); margin-right: .35rem; }
  .pl-ok { width: 2.25rem; height: 2.25rem; border-radius: 9999px; background: var(--primary); color: var(--on, #2D2A4A); display: grid; place-items: center; flex-shrink: 0; } .pl-ok:hover { background: var(--primary-600, #FFB400); }
  .pl-bg { padding: .45rem .9rem; border-radius: 9999px; font-weight: 800; font-size: .8rem; color: var(--vurgu, #B5500B); background: var(--primary-50); }
  .pl-cubuk .btn { margin-left: auto; padding: .75rem 1.25rem; white-space: nowrap; }
  .pl-kart { background: #fff; border-radius: 1.4rem; box-shadow: 0 14px 34px -22px rgba(45,42,74,.45); overflow: hidden; }

  /* ay */
  .pl-ay { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); }
  .pl-ay .g { padding: .8rem .25rem; text-align: center; font-weight: 800; font-size: .85rem; color: var(--ink); background: #FDFAF2; }
  .pl-h { min-height: 7rem; padding: .4rem; border-top: 1px solid var(--cizgi); cursor: pointer; min-width: 0; transition: background .15s; }
  .pl-h:not(:nth-child(7n+1)) { border-left: 1px solid var(--cizgi); }
  .pl-h:hover { background: #FFFDF6; } .pl-h.secili { background: #FFF9E8; box-shadow: inset 0 0 0 2px #FFD56B; }
  .pl-no { display: grid; place-items: center; margin-left: auto; width: 1.9rem; height: 1.9rem; border-radius: 9999px; font-weight: 800; font-size: .85rem; color: var(--ink); }
  .pl-h.dis .pl-no { color: #A5A2BB; } .pl-h.bugun .pl-no { background: var(--primary); color: var(--on, #2D2A4A); }
  .pl-is { position: relative; display: block; width: 100%; text-align: left; margin-top: .25rem; padding: .28rem .6rem .3rem .45rem; border-radius: .6rem; background: var(--z); color: var(--y); font-weight: 800; font-size: .72rem; line-height: 1.25; overflow: hidden; }
  .pl-is::after { content: ''; position: absolute; right: 0; top: 18%; bottom: 18%; width: 3px; border-radius: 3px; background: var(--k); }
  .pl-is b, .pl-is span { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .pl-is b { font-weight: 800; } .pl-is span { font-weight: 700; font-size: .68rem; }
  .pl-is:hover { filter: brightness(.97); } .pl-is.bitti b { text-decoration: line-through; } .pl-is.bitti { opacity: .62; }
  .r-video.pl-is { box-shadow: inset 0 0 0 1.5px #FFD56B; }
  .pl-fazla { display: block; font-size: .7rem; font-weight: 800; color: var(--soluk); margin: .25rem .45rem 0; }
  .pl-nokta { display: none; }
  @media (max-width: 767px) {
    .pl-h { min-height: 3.5rem; padding: .2rem; } .pl-h .pl-is, .pl-h .pl-fazla { display: none; } .pl-no { margin: 0 auto; }
    .pl-nokta { display: flex; justify-content: center; gap: .16rem; margin-top: .2rem; } .pl-nokta i { width: .42rem; height: .42rem; border-radius: 9999px; background: var(--k); }
    .pl-ay .g { font-size: .74rem; padding: .6rem 0; } .pl-seg { width: 100%; } .pl-seg button { flex: 1; } .pl-ust h2 { flex-basis: 100%; }
    .pl-cubuk h3 { font-size: 1.2rem; } .pl-cubuk .btn { padding: .7rem .95rem; } .pl-bg { padding: .45rem .7rem; }
  }

  /* hafta ve gün: saat çizelgesi */
  .pl-cz { max-height: 40rem; overflow-y: auto; position: relative; scrollbar-width: thin; scrollbar-color: #F7EBCC transparent; }
  .pl-yap { position: sticky; top: 0; z-index: 5; background: #fff; }
  .pl-iz { display: grid; grid-template-columns: 3.4rem repeat(var(--n), minmax(0, 1fr)); }
  .pl-bas { background: #FDFAF2; border-bottom: 1px solid var(--cizgi); }
  .pl-bas > button, .pl-bas > div { min-width: 0; padding: .55rem .25rem .5rem; text-align: center; font-weight: 800; font-size: .76rem; color: var(--soluk); }
  .pl-bas em { display: grid; place-items: center; width: 2rem; height: 2rem; margin: .1rem auto 0; border-radius: 9999px; font-style: normal; font-size: 1rem; color: var(--ink); }
  .pl-bas .bugun em { background: var(--primary); color: var(--on, #2D2A4A); } .pl-bas .secili:not(.bugun) em { box-shadow: inset 0 0 0 2px #FFD56B; }
  .pl-tum { border-bottom: 1px solid var(--cizgi); } .pl-tum > * { min-width: 0; padding: .2rem .25rem .45rem; } .pl-tum > * + * { border-left: 1px solid var(--cizgi); }
  .pl-tum .et { font-size: .64rem; font-weight: 800; color: var(--soluk); padding-top: .5rem; text-align: center; line-height: 1.15; }
  .pl-sa { position: relative; } .pl-sa span { position: absolute; right: .5rem; transform: translateY(-50%); font-size: .7rem; font-weight: 700; color: var(--soluk); }
  .pl-sut { position: relative; border-left: 1px solid var(--cizgi); cursor: copy; background: repeating-linear-gradient(to bottom, var(--cizgi) 0 1px, transparent 1px ${SB}rem); }
  .pl-sut .pl-is { position: absolute; margin: 0; box-sizing: border-box; border: 1.5px solid #fff; border-radius: .7rem; }
  .pl-sut .pl-is.kisa { padding-top: .15rem; } .pl-sut .pl-is.kisa span { display: none; }
  .pl-simdi { position: absolute; left: 0; right: 0; height: 2px; background: #E5603F; z-index: 3; pointer-events: none; } .pl-simdi::before { content: ''; position: absolute; left: -4px; top: -3px; width: 8px; height: 8px; border-radius: 9999px; background: #E5603F; }

  /* taşıma ve akıllı plan */
  .pl [data-is]:not([data-video]), .pl-yan [data-is] { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; cursor: grab; }
  .suruk { opacity: .35 !important; } .pl-tasiniyor, .pl-tasiniyor * { cursor: grabbing !important; -webkit-user-select: none !important; user-select: none !important; }
  .pl-golge { position: fixed; left: 0; top: 0; z-index: 90; pointer-events: none; padding: .5rem .75rem; border-radius: .9rem; background: var(--z); color: var(--y); box-shadow: 0 18px 34px -12px rgba(45,42,74,.55), inset 0 0 0 2px var(--k); font-size: .84rem; line-height: 1.3; }
  .pl-golge b { display: block; font-weight: 800; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .pl-golge span { font-weight: 700; font-size: .78rem; }
  .pl-hedef { background-color: #FFE59E !important; box-shadow: inset 0 0 0 2px var(--primary); } .pl-hg.pl-hedef { border-radius: 1rem; }
  .pl-akilli { display: inline-flex; align-items: center; justify-content: center; gap: .45rem; padding: .7rem 1.1rem; border-radius: 1.1rem; font-weight: 800; font-size: .88rem; background: #fff; color: var(--vurgu, #B5500B); box-shadow: inset 0 0 0 2px #FFD56B; } .pl-akilli:hover { background: var(--primary-50); } .pl-akilli:disabled { opacity: .5; }
  @media (max-width: 767px) { .pl-akilli { width: 100%; background: #fff; } }
  .pl-ac { align-self: center; flex-shrink: 0; margin-right: .6rem; padding: .45rem .8rem; border-radius: .8rem; background: #fff; color: var(--y); font-weight: 800; font-size: .78rem; } .pl-ac:hover { box-shadow: inset 0 0 0 1.5px var(--k); }
  .pl-f .pl-kaynak { display: flex; align-items: center; justify-content: center; gap: .45rem; margin-top: .9rem; padding: .7rem; border-radius: 1rem; background: var(--primary-50); color: var(--vurgu, #B5500B); font-weight: 800; font-size: .9rem; }

  /* gün listesi */
  .app-right [data-gunliste] { padding-bottom: 5rem; }
  .pl-yan { color: var(--ink); --soluk: #6B6888; }
  .pl-yan h3 { font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: 1.3rem; line-height: 1.2; }
  .pl-oran { height: .55rem; border-radius: 9999px; background: #FBF6EA; overflow: hidden; margin: .6rem 0 .35rem; } .pl-oran i { display: block; height: 100%; border-radius: 9999px; background: var(--mint); transition: width .3s; }
  .pl-ozet { font-size: .8rem; font-weight: 700; color: var(--soluk); }
  .pl-l { display: grid; gap: .55rem; margin: .9rem 0; }
  .pl-s { display: flex; align-items: stretch; border-radius: 1.1rem; background: var(--z); color: var(--y); overflow: hidden; }
  .pl-s.r-video { box-shadow: inset 0 0 0 1.5px #FFD56B; }
  .pl-t { flex-shrink: 0; width: 2.9rem; display: grid; place-items: center; } .pl-t span { width: 1.55rem; height: 1.55rem; border-radius: 9999px; border: 2px solid var(--k); background: #fff; display: grid; place-items: center; color: transparent; transition: background .15s; }
  .pl-t[aria-checked=true] span { background: #159A7A; border-color: #159A7A; color: #fff; }
  .pl-d { flex: 1; min-width: 0; text-align: left; padding: .65rem .9rem .65rem 0; } .pl-d b { display: block; font-weight: 800; font-size: .92rem; line-height: 1.3; overflow-wrap: anywhere; } .pl-d small { display: block; font-size: .76rem; font-weight: 700; margin-top: .1rem; line-height: 1.4; overflow-wrap: anywhere; }
  .pl-s.bitti b { text-decoration: line-through; }
  .pl-bos { padding: 1.3rem 1rem; border-radius: 1.2rem; background: #FFFDF6; text-align: center; font-size: .87rem; font-weight: 600; color: var(--soluk); line-height: 1.5; margin: .9rem 0; }
  .pl-ic { margin-top: 1rem; padding: 1.15rem; } .pl-ic .pl-yan .btn { width: 100%; }
  .pl-hg + .pl-hg { margin-top: 1.1rem; padding-top: 1.1rem; border-top: 1px solid var(--cizgi, #FAF4E3); } .pl-hg header { display: flex; align-items: center; justify-content: space-between; gap: .5rem; font-weight: 800; font-size: .92rem; } .pl-hg .pl-l { margin: .55rem 0 0; }
  .pl-hg header button { width: 2.4rem; height: 2.4rem; border-radius: .9rem; background: var(--primary-50); color: var(--vurgu, #B5500B); display: grid; place-items: center; } .pl-hg p { font-size: .8rem; font-weight: 600; color: var(--soluk); }

  /* form */
  .pl-f .ust { display: flex; align-items: center; justify-content: space-between; padding-bottom: .7rem; border-bottom: .4rem solid var(--primary); border-radius: 0 0 .3rem .3rem; }
  .pl-f .kp { width: 2.4rem; height: 2.4rem; border-radius: 9999px; background: #D9412E; color: #fff; display: grid; place-items: center; }
  .pl-f .et { display: block; font-size: .82rem; font-weight: 800; color: var(--soluk); margin: 1rem 0 .4rem; }
  .pl-cip { display: flex; flex-wrap: wrap; gap: .4rem; } .pl-cip label { position: relative; } .pl-cip input { position: absolute; opacity: 0; inset: 0; width: 100%; height: 100%; cursor: pointer; }
  .pl-cip span { display: inline-flex; align-items: center; gap: .35rem; padding: .55rem .8rem; border-radius: .9rem; background: var(--z, var(--primary-50)); color: var(--y, var(--primary-600)); font-weight: 800; font-size: .82rem; }
  .pl-cip input:checked + span { background: var(--primary); color: var(--on, #2D2A4A); } .pl-cip input:focus-visible + span { outline: 3px solid #FFD56B; outline-offset: 2px; }
  .pl-saat { display: grid; grid-template-columns: 1fr 1fr; gap: .5rem; } .pl-saat label { display: block; position: relative; padding: .55rem .8rem .5rem; border-radius: .9rem; background: var(--primary-50); color: var(--vurgu, #B5500B); font-weight: 800; font-size: .78rem; }
  .pl-saat label:focus-within { box-shadow: 0 0 0 2px var(--primary); } .pl-saat input { display: block; width: 100%; background: transparent; font-size: 1.05rem; font-weight: 800; outline: none; min-height: 1.7rem; color: inherit; }
  .pl-mini { margin-top: .5rem; padding: .7rem; border-radius: 1.1rem; background: #FDFBF4; } .pl-mini .mb { display: flex; align-items: center; justify-content: space-between; font-weight: 800; font-size: .88rem; margin-bottom: .3rem; }
  .pl-mini .mb button { width: 2rem; height: 2rem; display: grid; place-items: center; border-radius: 9999px; color: var(--vurgu, #B5500B); } .pl-mini .mb button:hover { background: #FFE59E; }
  .pl-mini .mg { display: grid; grid-template-columns: repeat(7, 1fr); text-align: center; font-size: .82rem; font-weight: 700; } .pl-mini .mg i { font-style: normal; font-size: .72rem; font-weight: 800; padding: .25rem 0; color: var(--soluk); }
  .pl-mini .mg button { aspect-ratio: 1; max-height: 2.3rem; width: 100%; max-width: 2.3rem; margin: auto; border-radius: 9999px; } .pl-mini .mg button:hover { background: #FFE59E; } .pl-mini .mg .dis { color: #A5A2BB; } .pl-mini .mg .bg { box-shadow: inset 0 0 0 2px #FFD56B; } .pl-mini .mg [aria-pressed=true] { background: var(--primary); color: var(--on, #2D2A4A); }
  .pl-hata { margin-top: .8rem; font-size: .85rem; font-weight: 700; color: #B3331F; } .pl-hata:empty { display: none; }
  .pl-son { display: flex; gap: .5rem; margin-top: 1rem; position: sticky; bottom: 0; background: #fff; padding: .6rem 0; } .pl-son .btn-primary { flex: 1; } .pl-son .sil { background: #FFE6E0; color: #B3331F; }
  .pl-ipucu { font-size: .78rem; font-weight: 600; color: var(--soluk); margin-top: .5rem; line-height: 1.45; }
  .pl-dlg { width: min(460px, calc(100vw - 1rem)); max-height: 92dvh; border: 0; border-radius: 1.8rem; padding: 1.15rem; padding-bottom: .55rem; background: #fff; overflow-y: auto; box-shadow: 0 30px 70px -25px rgba(45,42,74,.55); } .pl-dlg::backdrop { background: rgba(45,42,74,.45); backdrop-filter: blur(4px); }
  .pl-kapsam { display: grid; gap: .5rem; margin-top: 1rem; } .pl-kapsam button { padding: .85rem; border-radius: 1rem; background: #FAF4E6; font-weight: 800; font-size: .92rem; color: var(--ink); } .pl-kapsam button:hover { background: #F7EACB; } .pl-kapsam .hep { background: #FFE6E0; color: #B3331F; }
  .pl button:focus-visible, .pl-yan button:focus-visible, .pl-h:focus-visible { outline: 3px solid #FFB400; outline-offset: 1px; }`;

export function mountPlanlama({ root, yan, auth, grade = '', videolar = () => [], kitaplar = () => [], ilerleme = () => null, onForm = () => {}, onDegis = () => {} }) {
  if (!document.getElementById('pl-css')) { const s = document.createElement('style'); s.id = 'pl-css'; s.textContent = CSS; document.head.appendChild(s); }
  const GKEY = 'omerhocam-takvim-gorunum';
  let gorunum = 'ay'; try { const g = localStorage.getItem(GKEY); if (['ay', 'hafta', 'gun'].includes(g)) gorunum = g; } catch { /* gizli sekme */ }
  let pencerede = false;   // form, ana sayfadaki gün penceresinden açıldıysa her ekranda kendi penceresinde durur
  let secili = bugun(), durum = 'yukleniyor', isler = new Map(), form = null, pencere = null, kaydir = true, bekleyenCizim = false;
  const genis = window.matchMedia('(min-width: 1280px)'), orta = window.matchMedia('(min-width: 768px)');
  root.classList.add('pl');
  const govde = document.createElement('div'), gunEl = document.createElement('div'), formEl = document.createElement('div');
  gunEl.className = 'pl-yan'; gunEl.dataset.gunliste = ''; formEl.className = 'pl-yan'; root.appendChild(govde);
  const dlg = document.createElement('dialog'); dlg.className = 'pl-dlg'; dlg.setAttribute('aria-label', 'Plan ekle veya düzenle'); document.body.appendChild(dlg);
  const dersListesi = (parseInt(grade.match(/\d+/)?.[0]) || 0) >= 9 || /mezun|lise|tyt|ayt/i.test(grade) ? LISE : ORTAOKUL;

  // ---------------------------------------------------------------- veri
  let kuyruk = Promise.resolve();
  async function istek(veri) {
    const token = await auth.currentUser.getIdToken();
    let r;
    try { r = await fetch('/api/plan', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(veri) }); }
    catch { throw new Error('Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.'); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.message || 'İşlem yapılamadı. Biraz sonra tekrar dene.');
    return j;
  }
  // Ekran hemen değişir, yazma arkada sırayla yapılır; olmazsa sunucudaki hâli geri yüklenir
  function yaz(veri, yerel) {
    yerel(); ciz(); onDegis();
    kuyruk = kuyruk.then(() => istek(veri)).catch(async e => {
      window.showToast?.(e.message);
      try { isler = new Map((await istek({ islem: 'liste' })).isler.map(x => [x.id, x])); ciz(); onDegis(); } catch { /* bağlantı yok */ }
    });
  }
  async function yukle() {
    durum = 'yukleniyor'; ciz();
    try { isler = new Map((await istek({ islem: 'liste' })).isler.map(x => [x.id, x])); durum = 'hazir'; }
    catch (e) { durum = e.message; }
    ciz(); onDegis();
  }
  function vardir(x, t) {
    if (t < x.tarih || (x.son && t > x.son) || x.haric?.includes(t)) return false;
    if (x.tekrar === 'gun') return true;
    if (x.tekrar === 'haftaici') return hg(t) < 5;
    if (x.tekrar === 'hafta') return hg(t) === hg(x.tarih);
    return t === x.tarih;
  }
  const gunun = t => [
    ...videolar().filter(v => v.tarih === t && ![...isler.values()].some(x => x.kaynak === 'v:' + v.id && vardir(x, t))).map(v => ({ video: true, id: v.id, baslik: v.title || 'Ders videosu', bas: '', bitti: (ilerleme(v.id)?.izleme_yuzde || 0) >= 90 })),
    ...[...isler.values()].filter(x => vardir(x, t)).map(x => ({ ...x, bitti: x.tamam?.includes(t) || kendiBitti(x) })),
  ].sort((a, b) => (a.bas || '').localeCompare(b.bas || '') || a.baslik.localeCompare(b.baslik, 'tr'));
  const renk = x => x.video ? 'r-video' : 'r-' + TURLER[x.tur][2];
  const kayitlar = t => gunun(t).filter(x => !x.video);

  // ---------------------------------------------------------------- çizim
  const isHtml = (x, t, stil = '', ek = '') => `<button type="button" class="pl-is ${renk(x)} ${x.bitti ? 'bitti' : ''} ${ek}" ${stil ? `style="${stil}"` : ''} data-is="${esc(x.id)}" data-gun="${t}" ${x.video ? 'data-video' : ''} title="${esc(x.baslik)}${x.bas ? ', ' + aralik(x) : ''}${x.video ? ' (öğretmeninin planladığı ders)' : ''}"><b>${esc(x.baslik)}</b>${x.bas ? `<span>${aralik(x)}</span>` : ''}</button>`;

  function ayHtml() {
    const d = tarihOf(secili), ilk = pazartesi(isoOf(new Date(d.getFullYear(), d.getMonth(), 1))), son = isoOf(new Date(d.getFullYear(), d.getMonth() + 1, 0));
    const n = Math.ceil((Math.round((tarihOf(son) - tarihOf(ilk)) / 864e5) + 1) / 7) * 7;
    return `<div class="pl-kart pl-ay">${KISA.map(g => `<div class="g">${g}</div>`).join('')}${Array.from({ length: n }, (_, i) => {
      const t = ekle(ilk, i), l = gunun(t), goster = l.length > 2 ? 2 : l.length;
      return `<div class="pl-h ${t.slice(0, 7) !== secili.slice(0, 7) ? 'dis' : ''} ${t === bugun() ? 'bugun' : ''} ${t === secili ? 'secili' : ''}" data-sec="${t}" tabindex="0" role="button" aria-label="${gunAdi(t)}, ${l.length ? l.length + ' plan' : 'plan yok'}">
        <span class="pl-no">${tarihOf(t).getDate()}</span>${l.slice(0, goster).map(x => isHtml(x, t)).join('')}${l.length > goster ? `<span class="pl-fazla">+${l.length - goster} tane daha</span>` : ''}
        <span class="pl-nokta">${l.slice(0, 4).map(x => `<i class="${renk(x)}"></i>`).join('')}</span></div>`;
    }).join('')}</div>`;
  }

  // Aynı saate denk gelen işler yan yana sütunlara bölünür
  function yerlesim(l) {
    const a = l.map(x => ({ x, b: dk(x.bas), s: Math.max(x.bit ? dk(x.bit) : dk(x.bas) + 45, dk(x.bas) + 30) }));
    let grup = [], bitis = -1; const kapat = () => { const n = Math.max(0, ...grup.map(g => g.k + 1)); grup.forEach(g => { g.n = n; }); grup = []; };
    a.forEach(g => {
      if (g.b >= bitis) { kapat(); bitis = -1; }
      g.k = 0; while (grup.some(o => o.k === g.k && o.s > g.b)) g.k++;
      grup.push(g); bitis = Math.max(bitis, g.s);
    });
    kapat(); return a;
  }
  function cizelgeHtml(gunler) {
    const l = gunler.map(gunun), saatli = l.flat().filter(x => x.bas);
    const b0 = Math.min(7, ...saatli.map(x => Math.floor(dk(x.bas) / 60))), y = (24 - b0) * SB, simdi = new Date(), sm = simdi.getHours() * 60 + simdi.getMinutes();
    const tumGun = l.some(g => g.some(x => !x.bas));
    return `<div class="pl-kart"><div class="pl-cz" data-cz data-b0="${b0}" style="--n:${gunler.length}">
      <div class="pl-yap"><div class="pl-iz pl-bas"><div></div>${gunler.map(t => `<button type="button" data-sec="${t}" class="${t === bugun() ? 'bugun' : ''} ${t === secili ? 'secili' : ''}" aria-label="${gunAdi(t)}">${gunler.length > 1 ? KISA[hg(t)] : GUNLER[hg(t)]}<em>${tarihOf(t).getDate()}</em></button>`).join('')}</div>
      ${tumGun ? `<div class="pl-iz pl-tum"><div class="et">Saatsiz</div>${l.map((g, i) => `<div data-tum="${gunler[i]}">${g.filter(x => !x.bas).map(x => isHtml(x, gunler[i])).join('')}</div>`).join('')}</div>` : ''}</div>
      <div class="pl-iz" style="height:${y}rem"><div class="pl-sa">${Array.from({ length: 23 - b0 }, (_, i) => `<span style="top:${(i + 1) * SB}rem">${iki(b0 + i + 1)}:00</span>`).join('')}</div>
      ${l.map((g, i) => `<div class="pl-sut" data-sut="${gunler[i]}">${yerlesim(g.filter(x => x.bas)).map(p => { const s = Math.min(p.s, 1440); return isHtml(p.x, gunler[i], `top:${(p.b / 60 - b0) * SB}rem;height:${(s - p.b) / 60 * SB}rem;left:${p.k / p.n * 100}%;width:${100 / p.n}%`, s - p.b < 40 ? 'kisa' : ''); }).join('')}${gunler[i] === bugun() && sm >= b0 * 60 ? `<div class="pl-simdi" style="top:${(sm / 60 - b0) * SB}rem"></div>` : ''}</div>`).join('')}</div>
    </div></div>`;
  }
  const satirHtml = (x, t) => x.video
    ? `<a class="pl-s ${renk(x)} ${x.bitti ? 'bitti' : ''}" href="/ders?v=${encodeURIComponent(x.id)}"><span class="pl-t" aria-hidden="true">${icon(x.bitti ? 'check-circle' : 'play-circle', 'w-6 h-6', 2.2)}</span><span class="pl-d"><b>${esc(x.baslik)}</b><small>Öğretmeninin planladığı ders</small></span></a>`
    : `<div class="pl-s ${renk(x)} ${x.bitti ? 'bitti' : ''}"><button type="button" class="pl-t" role="checkbox" aria-checked="${!!x.bitti}" data-tamam="${x.id}" data-gun="${t}" aria-label="${esc(x.baslik)} tamamlandı"><span>${icon('check', 'w-3.5 h-3.5', 3.4)}</span></button>
      <button type="button" class="pl-d" data-is="${x.id}" data-gun="${t}"><b>${esc(x.baslik)}</b><small>${esc([aralik(x), TURLER[x.tur][0], x.ders, x.tekrar !== 'yok' && TEKRARLAR[x.tekrar]].filter(Boolean).join(' · '))}</small>${x.not ? `<small>${esc(x.not)}</small>` : ''}</button>${(b => b ? `<a class="pl-ac" href="${esc(b.url)}" ${b.dis ? 'target="_blank" rel="noopener"' : ''} aria-label="${b.ad}: ${esc(x.baslik)}">Aç</a>` : '')(baglanti(x))}</div>`;
  function gunHtml() {
    const l = gunun(secili), k = l.filter(x => !x.video), b = k.filter(x => x.bitti).length, sure = k.reduce((a, x) => a + (x.bit ? dk(x.bit) - dk(x.bas) : 0), 0);
    return `<h3>${secili === bugun() ? 'Bugün' : gunAdi(secili)}</h3>${secili === bugun() ? `<p class="pl-ozet">${gunAdi(secili)}</p>` : ''}
      ${k.length ? `<div class="pl-oran"><i style="width:${b / k.length * 100}%"></i></div><p class="pl-ozet">${b === k.length ? 'Hepsi tamam, eline sağlık!' : `${k.length} işten ${b} tanesi tamam`}${sure ? ` · ${sureYaz(sure)} planlı` : ''}</p>` : ''}
      ${l.length ? `<div class="pl-l">${l.map(x => satirHtml(x, secili)).join('')}</div>` : '<p class="pl-bos">Bu gün için plan yok. Çalışacağın konuyu ve saatini ekleyerek başla.</p>'}
      <button type="button" class="btn btn-ghost w-full" data-ekle>${icon('plus', 'w-4 h-4', 2.8)}Bu güne ekle</button>`;
  }
  function haftaListe() {
    const p = pazartesi(secili);
    return `<div class="pl-kart" style="padding:1.1rem">${KISA.map((_, i) => { const t = ekle(p, i), l = gunun(t); return `<section class="pl-hg" data-tasi="${t}"><header><span ${t === bugun() ? 'style="color: var(--vurgu, #B5500B)"' : ''}>${gunAdi(t)}${t === bugun() ? ' (bugün)' : ''}</span><button type="button" data-ekle="${t}" aria-label="${gunAdi(t)} için ekle">${icon('plus', 'w-4 h-4', 2.8)}</button></header>${l.length ? `<div class="pl-l">${l.map(x => satirHtml(x, t)).join('')}</div>` : '<p>Plan yok</p>'}</section>`; }).join('')}</div>`;
  }
  function baslik() {
    const d = tarihOf(secili);
    if (gorunum === 'ay') return `${AYLAR[d.getMonth()]} ${d.getFullYear()}`;
    if (gorunum === 'gun') return `${d.getDate()} ${AYLAR[d.getMonth()]}`;
    const a = tarihOf(pazartesi(secili)), b = tarihOf(ekle(pazartesi(secili), 6));
    return a.getMonth() === b.getMonth() ? `${a.getDate()}-${b.getDate()} ${AYLAR[a.getMonth()]}` : `${a.getDate()} ${AYLAR[a.getMonth()].slice(0, 3)} - ${b.getDate()} ${AYLAR[b.getMonth()].slice(0, 3)}`;
  }
  function ciz() {
    pencere?.ciz();
    if (sur?.aktif) { bekleyenCizim = true; return; }   // taşıma sürerken ekran değişmesin
    const eskiKay = govde.querySelector('[data-cz]')?.scrollTop, odak = document.activeElement?.closest?.('.pl [data-sec]')?.dataset.sec;
    const p = pazartesi(bugun()), hafta = KISA.flatMap((_, i) => kayitlar(ekle(p, i))), hb = hafta.filter(x => x.bitti).length;
    const ozet = durum !== 'hazir' ? 'Kendi programını yap, bitirdiklerini işaretle.' : hafta.length ? `Bu hafta ${hafta.length} işten ${hb} tanesini tamamladın.` : 'Bu hafta için henüz plan yapmadın.';
    let ic;
    if (durum === 'yukleniyor') ic = '<div class="pl-kart p-8 text-center font-bold" style="color:var(--soluk)">Takvimin yükleniyor...</div>';
    else if (durum !== 'hazir') ic = `<div class="pl-kart p-8 text-center"><p class="font-bold mb-4">${esc(durum)}</p><button type="button" class="btn btn-primary" data-yenile>Tekrar dene</button></div>`;
    else ic = gorunum === 'ay' ? ayHtml() : gorunum === 'gun' ? cizelgeHtml([secili]) : orta.matches ? cizelgeHtml(KISA.map((_, i) => ekle(pazartesi(secili), i))) : haftaListe();
    const ad = { ay: 'ay', hafta: 'hafta', gun: 'gün' }[gorunum];
    govde.innerHTML = `
      <div class="pl-ust"><h2 class="sec-title"><b>Planlama</b> <span>takvimim</span><small>${ozet}</small></h2>
        <button type="button" class="pl-akilli" data-akilli ${durum !== 'hazir' ? 'disabled' : ''}>${icon('wand', 'w-5 h-5', 2.3)}Akıllı planla</button>
        <div class="pl-seg" role="group" aria-label="Görünüm">${[['ay', 'Ay'], ['hafta', 'Hafta'], ['gun', 'Gün']].map(([k, a]) => `<button type="button" data-gorunum="${k}" aria-pressed="${k === gorunum}">${a}</button>`).join('')}</div></div>
      <div class="pl-cubuk"><h3 aria-live="polite">${baslik()}</h3><button type="button" class="pl-ok" data-git="-1" aria-label="Önceki ${ad}">${icon('chevron-left', 'w-5 h-5', 2.6)}</button><button type="button" class="pl-ok" data-git="1" aria-label="Sonraki ${ad}">${icon('chevron-right', 'w-5 h-5', 2.6)}</button>
        ${secili !== bugun() ? '<button type="button" class="pl-bg" data-bugun>Bugün</button>' : ''}<button type="button" class="btn btn-primary" data-ekle ${durum !== 'hazir' ? 'disabled style="opacity:.5"' : ''}>${icon('plus', 'w-5 h-5', 2.8)}Ekle</button></div>
      ${ic}<div class="pl-kart pl-ic hidden" data-ic></div>`;
    gunEl.innerHTML = durum === 'hazir' ? gunHtml() : '';
    const cz = govde.querySelector('[data-cz]');
    if (cz) {
      if (eskiKay != null && !kaydir) cz.scrollTop = eskiKay;
      else { const ilk = Math.min(...[...cz.querySelectorAll('.pl-sut .pl-is')].map(e => e.offsetTop), Infinity), px = parseFloat(getComputedStyle(document.documentElement).fontSize) * SB; cz.scrollTop = (ilk < Infinity ? ilk : (9 - cz.dataset.b0) * px) - px / 2; if (cz.clientHeight) kaydir = false; }
    }
    if (odak) govde.querySelector(`[data-sec="${odak === secili ? odak : secili}"]`)?.focus({ preventScroll: true });
    yerlestir();
  }
  function yerlestir() {
    // Gün listesi: geniş ekranda sağ panel; dar ekranda ay ve gün görünümünün altı
    const icEl = govde.querySelector('[data-ic]'), g = genis.matches, yanda = g && !pencerede;
    const goster = !g && gorunum !== 'hafta' && durum === 'hazir';
    icEl?.classList.toggle('hidden', !goster);
    if (g) yan.append(gunEl); else icEl?.append(gunEl);
    if (yanda) { yan.append(formEl); if (dlg.open) dlg.close(); }
    else { dlg.append(formEl); if (form && !dlg.open && (pencerede || !root.classList.contains('hidden'))) dlg.showModal(); }
    gunEl.classList.toggle('hidden', yanda && !!form); formEl.classList.toggle('hidden', !form);
    onForm(yanda && !!form);
  }

  // ---------------------------------------------------------------- form
  function formAc(x, tarih, bas = '') {
    const y = x || { tur: 'ders', baslik: '', ders: '', tarih, bas, bit: bas ? saatYaz(Math.min(dk(bas) + 60, 1439)) : '', tekrar: 'yok', son: '', not: '' };
    form = { x, gun: tarih, tarih: y.tarih, ay: y.tarih.slice(0, 7) };
    const dl = y.ders && !dersListesi.includes(y.ders) ? [y.ders, ...dersListesi] : dersListesi;
    formEl.innerHTML = `<form class="pl-f" novalidate>
      <div class="ust"><h3>${x ? 'Planı düzenle' : 'Plan ekle'}</h3><button type="button" class="kp" data-vazgec aria-label="Kapat">${icon('x', 'w-5 h-5', 2.8)}</button></div>
      ${(b => b ? `<a class="pl-kaynak" href="${esc(b.url)}" ${b.dis ? 'target="_blank" rel="noopener"' : ''}>${icon('external-link', 'w-4 h-4', 2.5)}${b.ad}</a>` : '')(x && baglanti(x))}
      <span class="et">Ne yapacaksın?</span><div class="pl-cip" role="radiogroup" aria-label="Ne yapacaksın?">${Object.entries(TURLER).map(([k, [ad, ik, r]]) => `<label class="r-${r}"><input type="radio" name="tur" value="${k}" ${k === y.tur ? 'checked' : ''}><span>${icon(ik, 'w-4 h-4', 2.4)}${ad}</span></label>`).join('')}</div>
      <label class="et" for="pl-ders">Ders (isteğe bağlı)</label><select id="pl-ders" name="ders" class="field"><option value="">Ders seç</option>${dl.map(d => `<option ${d === y.ders ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select>
      <label class="et" for="pl-baslik">Başlık</label><input id="pl-baslik" name="baslik" class="field" maxlength="80" autocomplete="off" placeholder="Üslü ifadeler, 40 soru" value="${esc(y.baslik)}">
      <span class="et">Saat (isteğe bağlı) ve tarih</span>
      <div class="pl-saat"><label>Başlangıç<input type="time" name="bas" value="${y.bas}"></label><label>Bitiş<input type="time" name="bit" value="${y.bit}"></label></div>
      <div class="pl-mini" data-mini></div>
      <span class="et">Tekrar</span><div class="pl-cip" role="radiogroup" aria-label="Tekrar">${Object.entries(TEKRARLAR).map(([k, ad]) => `<label><input type="radio" name="tekrar" value="${k}" ${k === y.tekrar ? 'checked' : ''}><span>${ad}</span></label>`).join('')}</div>
      <div data-son-kutu class="${y.tekrar === 'yok' ? 'hidden' : ''}"><label class="et" for="pl-son">Ne zamana kadar? (boş bırakırsan sürer)</label><input id="pl-son" type="date" name="son" class="field" value="${y.son}"></div>
      ${x && x.tekrar !== 'yok' ? '<p class="pl-ipucu">Yaptığın değişiklik bu planın bütün günlerine uygulanır. Takvimde işaretli gün, planın başladığı gündür.</p>' : ''}
      <label class="et" for="pl-not">Not (isteğe bağlı)</label><textarea id="pl-not" name="not" class="field" rows="2" maxlength="300">${esc(y.not)}</textarea>
      <p class="pl-hata" role="alert"></p>
      <div class="pl-son">${x ? `<button type="button" class="btn sil" data-sil aria-label="Planı sil">${icon('trash', 'w-5 h-5', 2.3)}Sil</button>` : ''}<button class="btn btn-primary">${x ? 'Kaydet' : 'Takvime ekle'}</button></div></form>`;
    miniCiz(); yerlestir(); yan.scrollTop = 0; dlg.scrollTop = 0;
    if (genis.matches) formEl.querySelector('[name=baslik]').focus({ preventScroll: true });
  }
  function miniCiz() {
    const [y, m] = form.ay.split('-').map(Number), ilk = pazartesi(`${form.ay}-01`);
    formEl.querySelector('[data-mini]').innerHTML = `<div class="mb"><button type="button" data-may="-1" aria-label="Önceki ay">${icon('chevron-left', 'w-5 h-5', 2.6)}</button>${AYLAR[m - 1]} ${y}<button type="button" data-may="1" aria-label="Sonraki ay">${icon('chevron-right', 'w-5 h-5', 2.6)}</button></div>
      <div class="mg">${KISA.map(g => `<i>${g}</i>`).join('')}${Array.from({ length: 42 }, (_, i) => { const t = ekle(ilk, i); return `<button type="button" data-mgun="${t}" class="${t.slice(0, 7) !== form.ay ? 'dis' : ''} ${t === bugun() ? 'bg' : ''}" aria-pressed="${t === form.tarih}" aria-label="${gunAdi(t)}">${tarihOf(t).getDate()}</button>`; }).join('')}</div>`;
  }
  function formKapat() { form = null; pencerede = false; formEl.innerHTML = ''; if (dlg.open) dlg.close(); yerlestir(); }
  dlg.addEventListener('cancel', e => { e.preventDefault(); formKapat(); });
  dlg.addEventListener('click', e => { if (e.target === dlg) { const r = dlg.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) formKapat(); } });
  formEl.addEventListener('change', e => { if (e.target.name === 'tekrar') formEl.querySelector('[data-son-kutu]').classList.toggle('hidden', e.target.value === 'yok'); });
  formEl.addEventListener('submit', e => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.target)), hata = m => { formEl.querySelector('.pl-hata').textContent = m; };
    const ad = TURLER[v.tur][0], baslikM = v.baslik.trim() || (v.ders ? `${v.ders}${v.tur === 'diger' ? '' : ' ' + ad.toLocaleLowerCase('tr-TR')}` : ad);
    if (v.bit && !v.bas) return hata('Bitiş saati için önce başlangıç saatini gir.');
    if (v.bit && v.bit <= v.bas) return hata('Bitiş saati başlangıçtan sonra olmalı.');
    if (v.tekrar === 'yok') v.son = '';
    if (v.son && v.son < form.tarih) return hata('Tekrarın bitiş tarihi, planın gününden önce olamaz.');
    let tarih = form.tarih;
    if (v.tekrar === 'haftaici') while (hg(tarih) > 4) tarih = ekle(tarih, 1);
    const eski = form.x, id = eski?.id || yeniId();
    const x = { id, tur: v.tur, baslik: baslikM, ders: v.ders, tarih, bas: v.bas, bit: v.bit, tekrar: v.tekrar, son: v.son, not: v.not.trim() };
    // Tek seferlik planın günü değişirse "tamamlandı" işareti yeni güne taşınmaz
    formKapat();
    if (!(eski && vardir({ ...x, haric: eski.haric }, secili))) secili = tarih;
    kaydir = true;
    yaz({ islem: 'kaydet', is: x }, () => isler.set(id, { ...x, kaynak: eski?.kaynak || '', oto: false, tamam: eski?.tamam || [], haric: eski?.haric || [] }));
  });
  function kapsamSor(x, t) {
    return new Promise(res => {
      const d = document.createElement('dialog'); d.className = 'pl-dlg pl-yan'; d.style.width = 'min(400px, calc(100vw - 2rem))';
      d.innerHTML = `<h3>Tekrarlanan plan silinsin mi?</h3><p class="pl-ozet">${esc(x.baslik)}, ${gunAdi(t)}</p><div class="pl-kapsam"><button type="button" data-k="gun">Yalnızca bu günü sil</button><button type="button" data-k="sonrasi">Bu günü ve sonrasını sil</button><button type="button" class="hep" data-k="hepsi">Hepsini sil</button><button type="button" data-k="">Vazgeç</button></div>`;
      document.body.appendChild(d); let sec = '';
      d.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) { sec = b.dataset.k; d.close(); } });
      d.addEventListener('close', () => { d.remove(); res(sec); }); d.showModal();
    });
  }
  async function sil(x, t) {
    const kapsam = x.tekrar !== 'yok' ? await kapsamSor(x, t) : await onay({ baslik: 'Bu plan silinsin mi?', metin: x.baslik, evet: 'Sil', ikon: 'trash', ton: 'red' }) ? 'hepsi' : '';
    if (!kapsam) return;
    formKapat();
    yaz({ islem: 'sil', id: x.id, kapsam, tarih: t }, () => {
      if (kapsam === 'gun') isler.set(x.id, { ...x, haric: [...(x.haric || []), t] });
      else if (kapsam === 'sonrasi' && t > x.tarih) isler.set(x.id, { ...x, son: ekle(t, -1) });
      else isler.delete(x.id);
    });
  }

  // ---------------------------------------------------------------- olaylar
  const sec = t => { secili = t; if (form && genis.matches) formKapat(); ciz(); };
  function tikla(e) {
    const b = e.target.closest('.pl-ac,[data-akilli],[data-is],[data-tamam],[data-ekle],[data-gorunum],[data-git],[data-bugun],[data-yenile],[data-vazgec],[data-sil],[data-may],[data-mgun],[data-sut],[data-sec]');
    if (!b) return;
    if (b.matches('.pl-ac')) return;
    const s = b.dataset;
    if ('akilli' in s) return akilli();
    if (s.tamam) { const x = isler.get(s.tamam); if (!x) return; const v = !x.tamam?.includes(s.gun); yaz({ islem: 'tamam', id: x.id, tarih: s.gun, deger: v }, () => isler.set(x.id, { ...x, tamam: v ? [...(x.tamam || []), s.gun] : x.tamam.filter(d => d !== s.gun) })); document.querySelector(`.pl-t[data-tamam="${x.id}"][data-gun="${s.gun}"]`)?.focus({ preventScroll: true }); return; }
    if (s.is) { if ('video' in s) { location.href = '/ders?v=' + encodeURIComponent(s.is); return; } const x = isler.get(s.is); if (x) { secili = s.gun; ciz(); formAc(x, s.gun); } return; }
    if ('ekle' in s) return formAc(null, s.ekle || secili);
    if (s.gorunum) { gorunum = s.gorunum; kaydir = true; try { localStorage.setItem(GKEY, gorunum); } catch { /* gizli sekme */ } return ciz(); }
    if (s.git) {
      const n = Number(s.git); kaydir = true;
      if (gorunum === 'ay') { const d = tarihOf(secili), y = new Date(d.getFullYear(), d.getMonth() + n, 1); return sec(isoOf(y).slice(0, 7) === bugun().slice(0, 7) ? bugun() : isoOf(y)); }
      return sec(ekle(secili, gorunum === 'hafta' ? 7 * n : n));
    }
    if ('bugun' in s) { kaydir = true; return sec(bugun()); }
    if ('yenile' in s) return yukle();
    if ('vazgec' in s) return formKapat();
    if ('sil' in s) return sil(form.x, form.gun);
    if (s.may) { const [y, m] = form.ay.split('-').map(Number); form.ay = isoOf(new Date(y, m - 1 + Number(s.may), 1)).slice(0, 7); return miniCiz(); }
    if (s.mgun) { form.tarih = s.mgun; form.ay = s.mgun.slice(0, 7); return miniCiz(); }
    if (s.sut) {   // boş saate tıklama: o saate yeni plan
      const r = b.getBoundingClientRect(), b0 = Number(b.closest('[data-cz]').dataset.b0), m = Math.floor((b0 * 60 + (e.clientY - r.top) / r.height * (24 - b0) * 60) / 30) * 30;
      secili = s.sut; ciz(); return formAc(null, s.sut, saatYaz(Math.max(0, Math.min(m, 1410))));
    }
    if (s.sec) sec(s.sec);
  }
  [govde, gunEl, formEl].forEach(el => el.addEventListener('click', e => { if (el === govde && gunEl.contains(e.target)) return; tikla(e); }));
  govde.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('div[data-sec]')) { e.preventDefault(); sec(e.target.dataset.sec); } });
  genis.addEventListener('change', yerlestir); orta.addEventListener('change', ciz);

  // ---------------------------------------------------------------- basılı tutup taşıma
  // Fare: basılı tutup sürükle. Dokunmatik: yarım saniyeye yakın basılı tut, sonra sürükle (kısa dokunuş ve kaydırma etkilenmez).
  let sur = null, suruklendi = false;
  function surBasla(e) {
    if (sur || e.button || !e.isPrimary || durum !== 'hazir') return;
    const el = e.target.closest('[data-is]'); if (!el || 'video' in el.dataset) return;
    const x = isler.get(el.dataset.is); if (!x) return;
    suruklendi = false;
    sur = { x, gun: el.dataset.gun, el: el.closest('.pl-s') || el, x0: e.clientX, y0: e.clientY, cx: e.clientX, cy: e.clientY, pid: e.pointerId, fare: e.pointerType === 'mouse', aktif: false };
    sur.zaman = setTimeout(surAktif, sur.fare ? 220 : 380);
  }
  function surAktif() {
    if (!sur || sur.aktif) return; clearTimeout(sur.zaman); sur.aktif = true;
    const r = sur.el.getBoundingClientRect(); sur.tut = Math.min(sur.y0 - r.top, r.height);
    sur.golge = document.createElement('div'); sur.golge.className = `pl-yan pl-golge ${renk(sur.x)}`; sur.golge.style.width = Math.min(r.width, 220) + 'px';
    sur.golge.innerHTML = `<b>${esc(sur.x.baslik)}</b><span></span>`; document.body.appendChild(sur.golge);
    sur.el.classList.add('suruk'); document.documentElement.classList.add('pl-tasiniyor'); navigator.vibrate?.(15);
    const kay = () => {   // kenara yaklaşınca kaydır
      if (!sur?.aktif) return;
      const cz = govde.querySelector('[data-cz]'), r2 = cz?.getBoundingClientRect(), ic = r2 && sur.cx > r2.left && sur.cx < r2.right;
      const alt = innerHeight - (orta.matches ? 50 : 130);
      if (ic && sur.cy < r2.top + 110 && sur.cy > r2.top + 40) cz.scrollTop -= 7; else if (ic && sur.cy > Math.min(r2.bottom, alt + 30) - 45 && sur.cy < r2.bottom) cz.scrollTop += 7;
      if (sur.cy < 60) scrollBy(0, -9); else if (sur.cy > alt) scrollBy(0, 9);
      surGoster(); sur.kare = requestAnimationFrame(kay);
    };
    sur.kare = requestAnimationFrame(kay);
  }
  function surHedef() {
    const el = document.elementFromPoint(sur.cx, sur.cy); if (!el || !root.contains(el)) return null;
    const x = sur.x, uz = x.bas ? (x.bit ? dk(x.bit) - dk(x.bas) : 0) : 60, sut = el.closest('[data-sut]');
    if (sut) {
      const r = sut.getBoundingClientRect(), b0 = Number(sut.closest('[data-cz]').dataset.b0), y = sur.cy - (sur.el.closest('.pl-sut') ? sur.tut : 0) - r.top;
      const m = Math.max(0, Math.min(1435 - (uz || 30), Math.round((b0 * 60 + y / r.height * (24 - b0) * 60) / 15) * 15));
      return { el: sut, t: sut.dataset.sut, bas: saatYaz(m), bit: uz ? saatYaz(m + uz) : '' };
    }
    const tum = el.closest('[data-tum]'); if (tum) return { el: tum, t: tum.dataset.tum, bas: '', bit: '' };
    const g = el.closest('[data-sec]') || el.closest('[data-tasi]'); return g ? { el: g, t: g.dataset.sec || g.dataset.tasi, bas: x.bas, bit: x.bit } : null;
  }
  function surGoster() {
    const h = surHedef(); sur.hedef = h;
    sur.golge.style.transform = `translate(${Math.min(sur.cx + 8, innerWidth - sur.golge.offsetWidth - 6)}px, ${sur.cy - (sur.fare ? 14 : 62)}px)`;
    sur.golge.querySelector('span').textContent = h ? `${tarihOf(h.t).getDate()} ${AYLAR[tarihOf(h.t).getMonth()].slice(0, 3)} ${KISA[hg(h.t)]}${h.bas ? ', ' + aralik(h) : ''}` : 'Bir güne bırak';
    if (sur.vurgu !== h?.el) { sur.vurgu?.classList.remove('pl-hedef'); sur.vurgu = h?.el; sur.vurgu?.classList.add('pl-hedef'); }
  }
  function surBitir(birak) {
    if (!sur) return; const s = sur; sur = null; clearTimeout(s.zaman); if (!s.aktif) return;
    cancelAnimationFrame(s.kare); s.golge.remove(); s.el.classList.remove('suruk'); s.vurgu?.classList.remove('pl-hedef'); document.documentElement.classList.remove('pl-tasiniyor');
    suruklendi = true; setTimeout(() => { suruklendi = false; }, 60);
    const h = birak && s.hedef, x = isler.get(s.x.id);
    if (h && x && !(h.t === s.gun && h.bas === x.bas && h.bit === x.bit)) tasi(x, s.gun, h); else if (bekleyenCizim) ciz();
    bekleyenCizim = false;
  }
  function tasi(x, t, h) {
    if (x.tekrar !== 'yok' && h.t !== t && vardir(x, h.t)) { window.showToast?.('Bu planın o günde zaten bir tekrarı var.', 'info'); return; }
    const id2 = yeniId(), yeni = { ...x, tarih: h.t, bas: h.bas, bit: h.bit, tekrar: 'yok', son: '', haric: [], tamam: x.tamam?.includes(t) ? [h.t] : [], oto: false };
    if (form) formKapat(); secili = h.t;
    yaz({ islem: 'tasi', id: x.id, tarih: t, hedef: h.t, bas: h.bas, bit: h.bit, yeniId: id2 }, () => {
      if (x.tekrar === 'yok') isler.set(x.id, yeni);
      else { isler.set(x.id, { ...x, tamam: (x.tamam || []).filter(d => d !== t), haric: [...(x.haric || []), t] }); isler.set(id2, { ...yeni, id: id2 }); }
    });
    window.showToast?.(x.tekrar === 'yok' ? `Taşındı: ${gunAdi(h.t)}${h.bas ? ', ' + h.bas : ''}` : `Yalnızca bu günkü plan taşındı: ${gunAdi(h.t)}`, 'success');
  }
  [govde, gunEl].forEach(el => {
    el.addEventListener('pointerdown', e => { if (el === govde && gunEl.contains(e.target)) return; surBasla(e); });
    el.addEventListener('contextmenu', e => { if (e.target.closest('[data-is]') && (sur || suruklendi)) e.preventDefault(); });
    el.addEventListener('dragstart', e => e.preventDefault());
  });
  document.addEventListener('pointermove', e => {
    if (!sur || e.pointerId !== sur.pid) return; sur.cx = e.clientX; sur.cy = e.clientY;
    if (!sur.aktif && Math.hypot(e.clientX - sur.x0, e.clientY - sur.y0) > 7) { if (sur.fare) surAktif(); else surBitir(false); }
  });
  document.addEventListener('pointerup', e => { if (sur && e.pointerId === sur.pid) { if (sur.aktif) surGoster(); surBitir(true); } });
  document.addEventListener('pointercancel', e => { if (sur && e.pointerId === sur.pid) surBitir(false); });
  document.addEventListener('touchmove', e => { if (sur?.aktif) e.preventDefault(); }, { passive: false });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && sur?.aktif) surBitir(false); });
  document.addEventListener('click', e => { if (suruklendi) { suruklendi = false; e.preventDefault(); e.stopPropagation(); } }, true);

  // ---------------------------------------------------------------- akıllı planlama
  function akilli() {
    akilliAc({ videolar: videolar(), ilerleme, kitaplar: kitaplar(), konular: konuListesi(grade), isler: [...isler.values()], renkOf: renk, uygula: (yeniler, bas) => {
      if (form) formKapat(); if (yeniler.length) { secili = yeniler[0].tarih; kaydir = true; }
      yaz({ islem: 'akilli', bas, isler: yeniler }, () => { isler.forEach(x => { if (x.oto && !x.tamam?.length && x.tarih >= bas) isler.delete(x.id); }); yeniler.forEach(x => isler.set(x.id, x)); });
      window.showToast?.(yeniler.length ? `${yeniler.length} çalışma takvimine yerleşti. Basılı tutup istediğin güne taşıyabilirsin.` : 'Akıllı plan takvimden kaldırıldı.', 'success');
    } });
  }
  // İşin bağlı olduğu video, PDF ya da kitap
  function baglanti(x) {
    const m = String(x.kaynak || '').match(/^([vtpk]):([\w-]+)(?::(\d+))?/); if (!m) return null;
    if (m[1] === 'k') { const u = kitaplar().find(k => k.id === m[2])?.fileUrl; return /^https?:\/\//.test(u || '') ? { url: u, ad: 'Kitabı aç', dis: true } : null; }
    if (!videolar().some(v => v.id === m[2])) return null;
    return m[1] === 'p' ? { url: `/yazili?v=${encodeURIComponent(m[2])}&p=${m[3]}`, ad: 'PDF\'i aç' } : { url: `/ders?v=${encodeURIComponent(m[2])}`, ad: m[1] === 't' ? 'Testi aç' : 'Videoyu aç' };
  }
  function kendiBitti(x) {   // video izlendiyse / test çözüldüyse iş kendiliğinden tamam sayılır
    const m = String(x.kaynak || '').match(/^([vt]):([\w-]+)$/); if (!m) return false;
    const p = ilerleme(m[2]) || {}; return m[1] === 'v' ? (p.izleme_yuzde || 0) >= 90 : !!p.test_toplam;
  }

  // ---------------------------------------------------------------- ana sayfadaki yolda güne tıklanınca açılan pencere
  const turBul = m => { const k = m.toLocaleLowerCase('tr-TR'); return /ödev/.test(k) ? 'odev' : /sınav|yazılı|deneme/.test(k) ? 'sinav' : /tekrar/.test(k) ? 'tekrar' : /soru|test/.test(k) ? 'soru' : 'ders'; };
  pencere = gunPenceresi({
    gunun, durum: () => durum, satir: satirHtml,
    tikla: e => { if (e.target.closest('[data-is],[data-ekle]')) pencerede = true; tikla(e); },
    hizliEkle: (m, t) => {
      const x = { id: yeniId(), tur: turBul(m), baslik: m, ders: dersListesi.find(d => m.toLocaleLowerCase('tr-TR').startsWith(d.toLocaleLowerCase('tr-TR'))) || '', tarih: t, bas: '', bit: '', tekrar: 'yok', son: '', not: '' };
      yaz({ islem: 'kaydet', is: x }, () => isler.set(x.id, { ...x, kaynak: '', oto: false, tamam: [], haric: [] }));
      return x.id;
    },
  });

  yukle();
  return {
    gun: t => (durum === 'hazir' ? kayitlar(t).map(x => ({ baslik: x.baslik, bitti: !!x.bitti, renk: TURLER[x.tur][2] })) : []),
    gunAc: t => pencere.ac(t),
    yerlestir, yenile: () => { if (durum === 'hazir') ciz(); },
    goster: () => { if (durum !== 'yukleniyor') { kaydir = true; ciz(); } },   // sekme açılınca (gün değişmiş olabilir, kaydırma ölçülebilir)
    gizle: () => { if (form) formKapat(); },
  };
}
