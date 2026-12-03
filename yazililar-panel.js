// Öğrenci paneli > Yazılılar.
// Üstte dönem seçimi ve 1. / 2. yazılı kartları; seçilen yazılının ders ders notları, sıradaki adım
// ve o yazılıya ait, Ömer Hoca'nın paylaştığı yazılı kâğıtları.
import { collection, query, where, onSnapshot } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js";
import { icon } from './ikon.js';
import { derslerOf, dersStil, egitimYili, aktifDonem, bant, driveDownload } from './yazili-ortak.js';
import { openNotDialog } from './not-girisi.js';

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const fmt = n => String(Math.round(n * 10) / 10).replace('.', ',');

// Yazılı takvimi (ay: 0 = Ocak). Ay, kartta gösterilir; o ay gelmeden ve not yokken kart "yakında" görünür.
const TAKVIM = {
  1: { aylar: 'Kasım · Ocak', 1: ['Kasım', 10], 2: ['Ocak', 0] },
  2: { aylar: 'Nisan · Haziran', 1: ['Nisan', 3], 2: ['Haziran', 5] },
};
// Eğitim yılı içindeki sıra (Eylül = 0)
const okulAyi = m => (m + 4) % 12;
function varsayilanSinav(donem, now = new Date()) {
  const m = okulAyi(now.getMonth());
  if (donem === 1) return m >= okulAyi(11) ? 2 : 1;       // Aralık'tan sonra 2. yazılı
  return m >= okulAyi(4) ? 2 : 1;                           // Mayıs'tan sonra 2. yazılı
}
function yakinda(donem, sinav, now = new Date()) {
  const ay = TAKVIM[donem][sinav][1];
  return okulAyi(now.getMonth()) < okulAyi(ay) - 1;         // sınav ayından bir ay öncesine kadar
}

function injectStyles() {
  if (document.getElementById('yz-styles')) return;
  if (!document.querySelector('link[href*="family=Caveat"]')) {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&display=swap';
    document.head.appendChild(l);
  }
  const st = document.createElement('style');
  st.id = 'yz-styles';
  st.textContent = `
  .yz-top { display: grid; gap: 1rem; grid-template-columns: minmax(0,1fr) minmax(0,1fr); }
  @media (min-width: 1024px) { .yz-top { grid-template-columns: minmax(0,.9fr) minmax(0,1.5fr) minmax(0,1.5fr); } }
  .yz-donem { grid-column: 1 / -1; display: flex; gap: .35rem; padding: .4rem; border-radius: 1.6rem; background: #EEEAF7; }
  @media (min-width: 1024px) { .yz-donem { grid-column: auto; flex-direction: column; } }
  .yz-dbtn { flex: 1; text-align: left; padding: .85rem 1.1rem; border-radius: 1.25rem; transition: background .2s, box-shadow .2s, transform .15s; color: #8B88A6; }
  .yz-dbtn b { display: flex; align-items: center; gap: .4rem; font-family: 'Baloo 2', sans-serif; font-size: 1.35rem; font-weight: 700; line-height: 1.1; }
  .yz-dbtn span { display: block; font-size: .8rem; font-weight: 700; margin-top: .1rem; }
  .yz-dbtn:hover { color: #2D2A4A; }
  .yz-dbtn.is-on { background: #fff; color: #2D2A4A; box-shadow: 0 10px 24px -16px rgba(45,42,74,.6); }
  .yz-dbtn.is-on span { color: #8B88A6; }
  .yz-sinav { position: relative; text-align: left; min-height: 10.5rem; padding: 1.3rem 1.4rem; border-radius: 1.6rem; background: #fff; border: 2.5px solid transparent; overflow: hidden;
    box-shadow: 0 14px 32px -24px rgba(45,42,74,.5); transition: transform .2s, border-color .2s, box-shadow .2s; display: flex; flex-direction: column; }
  .yz-sinav:hover { transform: translateY(-3px); }
  .yz-sinav.is-on { border-color: #2D2A4A; box-shadow: 0 20px 40px -24px rgba(45,42,74,.65); overflow: visible; }
  .yz-sinav.is-soon { background: rgba(255,255,255,.45); border: 2.5px dashed #D9D4E8; box-shadow: none; }
  .yz-sinav.is-soon.is-on { border-color: #8B88A6; }
  .yz-sinav h3 { font-family: 'Baloo 2', sans-serif; font-size: 1.75rem; font-weight: 700; line-height: 1.05; color: #2D2A4A; position: relative; }
  .yz-sinav.is-soon h3 { color: #A9A5C2; }
  .yz-sinav .ay { position: relative; display: flex; align-items: center; gap: .35rem; font-weight: 800; color: #8B88A6; margin-top: .15rem; }
  .yz-big { position: absolute; right: 1.2rem; bottom: -1.6rem; font-family: 'Baloo 2', sans-serif; font-weight: 800; font-size: 9rem; line-height: 1; color: #F3EFFB; pointer-events: none; user-select: none; }
  .yz-sinav.is-on .yz-big { color: #EFEAFE; }
  .yz-sinav .alt { position: relative; margin-top: auto; padding-top: 1rem; display: flex; align-items: center; gap: .6rem; flex-wrap: wrap; }
  .yz-dots { display: flex; gap: .3rem; }
  .yz-dots i { width: .7rem; height: .7rem; border-radius: 9999px; border: 2px solid #D9D4E8; }
  .yz-dots i.on { border: 0; }
  .yz-arrow { position: absolute; left: 50%; bottom: -12px; width: 20px; height: 20px; margin-left: -10px; background: #fff; border-right: 2.5px solid #2D2A4A; border-bottom: 2.5px solid #2D2A4A; transform: rotate(45deg); border-bottom-right-radius: 4px; }
  .yz-sinav.is-soon .yz-arrow { display: none; }
  .yz-row { display: grid; grid-template-columns: minmax(6.5rem, 9rem) minmax(0,1fr) auto; align-items: center; gap: 1rem; padding: .75rem .9rem; border-radius: 1.1rem; transition: background .2s; }
  .yz-row:hover { background: #FAF8FF; }
  .yz-row.is-low { background: #FFF4EF; }
  .yz-bar { position: relative; height: .95rem; border-radius: 9999px; background: #F1EEF8; overflow: hidden; }
  .yz-bar i { position: absolute; inset: 0 auto 0 0; border-radius: 9999px; width: var(--w); min-width: 1.6rem; animation: yzBar .9s cubic-bezier(.3,1,.4,1) both; }
  @keyframes yzBar { from { width: 0; min-width: 0; } }
  .yz-dash { height: 0; border-top: 3px dashed #E6E1F2; }
  .yz-score { position: relative; display: inline-grid; place-items: center; width: 4.1rem; height: 3.3rem; font-family: 'Caveat', 'Baloo 2', cursive; font-weight: 700; font-size: 2.3rem; line-height: 1; }
  .yz-score svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
  .yz-score path { fill: none; stroke: currentColor; stroke-width: 2.6; stroke-linecap: round; stroke-dasharray: 220; stroke-dashoffset: 220; animation: yzRing .7s ease .25s forwards; }
  @keyframes yzRing { to { stroke-dashoffset: 0; } }
  .yz-gir { padding: .6rem 1rem; border-radius: 1rem; border: 2px solid #FFD9C2; background: #FFF8F2; color: #D9551F; font-weight: 800; font-size: .9rem; white-space: nowrap; transition: background .15s, transform .15s; }
  .yz-gir:hover { background: #FFEFE2; transform: translateY(-1px); }
  .yz-band { font-size: .78rem; font-weight: 800; color: #6B6888; }
  @media (max-width: 640px) {
    .yz-row { grid-template-columns: minmax(0,1fr) auto; row-gap: .45rem; }
    .yz-row .yz-bar, .yz-row .yz-dash { grid-column: 1 / -1; grid-row: 2; }
    .yz-big { font-size: 6.5rem; bottom: -1rem; }
    .yz-sinav { min-height: 9rem; padding: 1.1rem; }
    .yz-sinav h3 { font-size: 1.4rem; }
  }
  @media (prefers-reduced-motion: reduce) { .yz-bar i, .yz-score path { animation: none; stroke-dashoffset: 0; } }`;
  document.head.appendChild(st);
}

export function mountYazililar({ root, db, me, onCount }) {
  injectStyles();
  const yil = egitimYili();
  let donem = aktifDonem();
  let sinav = varsayilanSinav(donem);
  let notlar = [], kagitlar = [], filtre = 'Tümü', tumKagitlar = false;

  root.innerHTML = `
    <div class="flex flex-wrap items-end justify-between gap-3 mb-5">
      <div>
        <h2 class="sec-title"><b>Yazılıların</b></h2>
        <p class="text-sm font-semibold text-muted mt-0.5">${esc(yil)} · ${esc(me.grade || '')}</p>
      </div>
      <button type="button" class="btn btn-coral" data-add>${icon('plus', 'w-5 h-5', 2.8)} Not gir</button>
    </div>
    <div class="yz-top mb-6" data-top></div>
    <div class="grid grid-cols-1 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] gap-5 mb-10 items-start">
      <section class="card p-5 sm:p-6" aria-labelledby="yz-notlar-t">
        <div class="flex items-center justify-between gap-3 mb-3 px-1">
          <h3 id="yz-notlar-t" class="font-display text-2xl font-semibold text-ink">Notların</h3>
          <span data-bekleyen class="text-sm font-bold text-muted"></span>
        </div>
        <div data-rows class="flex flex-col gap-1"></div>
      </section>
      <div class="flex flex-col gap-5">
        <section data-next class="card p-5 sm:p-6"></section>
        <section data-ozet></section>
      </div>
    </div>

    <div class="flex flex-wrap items-end justify-between gap-3 mb-4">
      <div>
        <h2 class="sec-title"><b>Yazılı</b> <span>kâğıtları</span></h2>
        <p data-ktitle class="text-sm font-semibold text-muted mt-0.5"></p>
      </div>
      <button type="button" data-tum class="pill t-violet"></button>
    </div>
    <div data-filters class="flex gap-2 overflow-x-auto no-scrollbar pb-1 mb-4"></div>
    <div data-papers class="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-4">
      <div class="col-span-full soft p-6 text-center text-muted font-bold">Yükleniyor...</div>
    </div>`;
  const $ = s => root.querySelector(s);

  const openDialog = async preset => {
    const rec = await openNotDialog({ db, me, notlar, preset: { donem, sinav, ...preset } });
    if (rec && (rec.donem !== donem || (rec.sinav !== sinav && rec.sinav <= 2))) { donem = rec.donem; sinav = Math.min(rec.sinav, 2); render(); }
  };
  $('[data-add]').addEventListener('click', () => openDialog({}));

  const scoreSvg = (p, renk) => `<span class="yz-score" style="color:${renk}" aria-label="Not ${fmt(p)}">${fmt(p)}<svg viewBox="0 0 66 54" aria-hidden="true"><path d="M14 9 C 30 0, 60 4, 62 25 C 64 46, 36 54, 18 49 C 2 44, 0 22, 16 8"/></svg></span>`;

  function render() {
    const dersler = derslerOf(me.grade);
    const buYil = notlar.filter(n => n.yil === yil);
    const of = (d, s) => buYil.filter(n => n.donem === d && n.sinav === s);
    const extra = [...new Set(buYil.filter(n => n.donem === donem).map(n => n.ders))].filter(d => !dersler.includes(d));
    const tumDersler = [...dersler, ...extra];

    // --- Üst: dönem + yazılı kartları ---
    const kart = s => {
      const ns = of(donem, s);
      const soon = yakinda(donem, s) && !ns.length;
      const [ay] = TAKVIM[donem][s];
      const dots = tumDersler.map(d => { const n = ns.find(x => x.ders === d); return n ? `<i class="on" style="background:${bant(n.puan).renk}" title="${esc(d)}: ${fmt(n.puan)}"></i>` : `<i title="${esc(d)}: not yok"></i>`; }).join('');
      const eksik = tumDersler.length - tumDersler.filter(d => ns.some(n => n.ders === d)).length;
      const ort = ns.length ? ns.reduce((a, n) => a + n.puan, 0) / ns.length : null;
      return `
        <button type="button" data-s="${s}" aria-pressed="${s === sinav}" class="yz-sinav ${s === sinav ? 'is-on' : ''} ${soon ? 'is-soon' : ''}">
          <span class="yz-big" aria-hidden="true">${s}</span>
          <h3>${s}. Yazılı</h3>
          <span class="ay">${ay}${soon ? icon('lock', 'w-4 h-4', 2.5) : ''}</span>
          <span class="alt">
            ${soon ? `<span class="text-sm font-bold text-muted">Hazırlık zamanı yaklaşınca açılıyor</span>`
              : `<span class="yz-dots" aria-hidden="true">${dots}</span>
                 ${ort != null ? `<span class="pill" style="background:${bant(ort).renk}1f;color:${bant(ort).renk}">Ort. ${fmt(ort)}</span>` : ''}
                 ${eksik ? `<span class="pill" style="background:#FFF0E6;color:#D9551F">${ns.length ? `${eksik} not eksik` : 'not gir'}</span>` : ''}`}
          </span>
          ${s === sinav ? '<span class="yz-arrow" aria-hidden="true"></span>' : ''}
        </button>`;
    };
    $('[data-top]').innerHTML = `
      <div class="yz-donem" role="group" aria-label="Dönem">
        ${[1, 2].map(d => `<button type="button" data-d="${d}" aria-pressed="${d === donem}" class="yz-dbtn ${d === donem ? 'is-on' : ''}"><b>${d}. Dönem${d === 2 && aktifDonem() === 1 ? icon('lock', 'w-4 h-4', 2.5) : ''}</b><span>${TAKVIM[d].aylar}</span></button>`).join('')}
      </div>
      ${kart(1)}${kart(2)}`;

    // --- Notlar listesi ---
    const ns = of(donem, sinav);
    const rows = tumDersler.map(d => ({ d, n: ns.find(x => x.ders === d) }));
    const girilen = rows.filter(r => r.n);
    const enDusuk = girilen.length ? [...girilen].sort((a, b) => a.n.puan - b.n.puan)[0] : null;
    const bekleyen = rows.length - girilen.length;
    $('[data-bekleyen]').textContent = bekleyen ? `${bekleyen} ders bekliyor` : 'Hepsi girildi';
    $('[data-rows]').innerHTML = rows.map(({ d, n }) => {
      if (!n) return `
        <div class="yz-row">
          <p class="font-extrabold text-ink leading-tight">${esc(d)}</p>
          <span class="yz-dash" aria-hidden="true"></span>
          <button type="button" class="yz-gir" data-add-ders="${esc(d)}">Notumu gireyim</button>
        </div>`;
      const b = bant(n.puan);
      const low = enDusuk && girilen.length > 1 && enDusuk.d === d && n.puan < 70;
      return `
        <div class="yz-row ${low ? 'is-low' : ''}">
          <p class="font-extrabold text-ink leading-tight">${esc(d)}</p>
          <span class="yz-bar" role="img" aria-label="${esc(d)} ${fmt(n.puan)} puan"><i style="--w:${Math.max(0, Math.min(100, n.puan))}%;background:${b.renk}"></i></span>
          <button type="button" class="flex items-center gap-2" data-add-ders="${esc(d)}" title="Notu değiştirmek için dokun">
            ${b.not >= 4 ? `<span class="yz-band hidden sm:inline">${b.ad}</span>` : ''}
            ${scoreSvg(n.puan, b.renk)}
          </button>
        </div>`;
    }).join('');

    // --- Sıradaki adım ---
    const kagitOf = d => kagitlar.find(k => k.ders === d && k.donem === donem && k.sinav === sinav && (!k.grade || k.grade === me.grade || k.grade === 'Tümü'));
    let next;
    if (!girilen.length) {
      const soon = yakinda(donem, sinav);
      next = soon
        ? { baslik: `${sinav}. yazılıya hazırlık`, metin: `${TAKVIM[donem][sinav][0]} ayındaki yazılıya şimdiden hazırlanmak için ders videolarını izle, haftalık plandaki konuları tamamla.`, btn: ['Videolara git', '#videolar'] }
        : { baslik: 'Notlarını girelim', metin: 'Yazılı notunu aldığında buraya gir; hangi derste ne kadar ilerlediğini birlikte görelim.', btn: ['İlk notumu gireyim', null] };
    } else if (enDusuk.n.puan < 70) {
      const k = kagitOf(enDusuk.d);
      next = {
        baslik: enDusuk.d, metin: k ? 'Kaçan puanların en çok saklandığı konuyu birlikte bulalım. Yazılı kâğıdını yeniden çöz, yanlışlarını gör.' : 'Kaçan puanların en çok saklandığı konuyu birlikte bulalım. Bu derse her gün kısa bir tekrar ekleyerek başla.',
        btn: k ? [`${enDusuk.d} kâğıdını çöz`, `/yazili?id=${encodeURIComponent(k.id)}`] : enDusuk.d === 'Matematik' ? ['Matematik videolarına başlayalım', '#videolar'] : [`${enDusuk.d} için plan yap`, '#plan'],
        alt: k ? 'Sitede kalemle çözebilirsin.' : 'İlk adım 15 dakika sürer.', duzelt: enDusuk.d,
      };
    } else if (bekleyen) {
      next = { baslik: 'Notların güzel gidiyor', metin: `${bekleyen} dersin notu henüz girilmedi. Hepsini girince ortalamanı tam görürsün.`, btn: ['Eksik notu gireyim', null], eksik: rows.find(r => !r.n).d };
    } else {
      next = { baslik: 'Harika bir yazılı dönemi', metin: 'Bütün notların 70 ve üstünde. Bir sonraki yazılı için konuları tekrar etmeyi unutma.', btn: ['Videolara göz at', '#videolar'] };
    }
    $('[data-next]').innerHTML = `
      <p class="text-xs font-extrabold uppercase tracking-[.18em] text-muted">Sıradaki adım</p>
      <h3 class="font-display text-2xl font-semibold text-ink mt-1 leading-tight">${esc(next.baslik)}</h3>
      <p class="font-semibold text-ink/80 mt-1.5 leading-relaxed">${esc(next.metin)}</p>
      ${next.btn[1] ? `<a href="${esc(next.btn[1])}" class="btn btn-coral mt-4">${esc(next.btn[0])}</a>`
        : `<button type="button" class="btn btn-coral mt-4" data-add-ders="${esc(next.eksik || '')}">${esc(next.btn[0])}</button>`}
      ${next.alt ? `<p class="text-sm font-semibold text-muted mt-3">${esc(next.alt)}</p>` : ''}
      ${next.duzelt ? `<button type="button" class="block text-sm font-bold text-muted underline underline-offset-4 mt-2 hover:text-ink" data-add-ders="${esc(next.duzelt)}">Notumu düzelt</button>` : ''}`;

    // --- Özet halkası ---
    if (girilen.length) {
      const genel = girilen.reduce((a, r) => a + r.n.puan, 0) / girilen.length;
      const b = bant(genel);
      const best = [...girilen].sort((a, c) => c.n.puan - a.n.puan)[0];
      const dash = 2 * Math.PI * 34, off = dash * (1 - genel / 100);
      $('[data-ozet]').innerHTML = `
        <div class="card p-5 flex items-center gap-4">
          <svg viewBox="0 0 80 80" class="w-20 h-20 shrink-0 -rotate-90" aria-hidden="true">
            <circle cx="40" cy="40" r="34" fill="none" stroke="#F1EEF8" stroke-width="9"></circle>
            <circle cx="40" cy="40" r="34" fill="none" stroke="${b.renk}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${dash}" stroke-dashoffset="${off}" style="transition: stroke-dashoffset .8s ease"></circle>
          </svg>
          <div class="min-w-0">
            <p class="text-xs font-extrabold uppercase tracking-wider text-muted">${donem}. dönem ${sinav}. yazılı ortalaman</p>
            <p class="font-display text-4xl font-semibold leading-none mt-1" style="color:${b.renk}">${fmt(genel)}</p>
            <p class="text-sm font-bold text-ink mt-1 truncate">${icon('trophy', 'w-3.5 h-3.5 inline -mt-0.5', 2.5)} En iyi: ${esc(best.d)} (${fmt(best.n.puan)})</p>
          </div>
        </div>`;
    } else $('[data-ozet]').innerHTML = '';

    // --- Yazılı kâğıtları ---
    const mine = kagitlar.filter(k => !k.grade || k.grade === me.grade || k.grade === 'Tümü');
    const buSinav = mine.filter(k => k.donem === donem && k.sinav === sinav);
    const havuz = tumKagitlar ? mine : buSinav;
    const dersList = [...new Set(havuz.map(k => k.ders))];
    if (!dersList.includes(filtre)) filtre = 'Tümü';
    $('[data-ktitle]').textContent = tumKagitlar ? 'Bütün yazılı kâğıtları. Sitede kalemle çöz ya da PDF olarak indir.' : `${donem}. Dönem ${sinav}. Yazılı kâğıtları. Sitede kalemle çöz ya da PDF olarak indir.`;
    $('[data-tum]').textContent = tumKagitlar ? `Sadece ${sinav}. yazılı` : `Tüm kâğıtlar (${mine.length})`;
    $('[data-tum]').classList.toggle('hidden', !mine.length || mine.length === buSinav.length && !tumKagitlar);
    $('[data-filters]').innerHTML = dersList.length > 1 ? ['Tümü', ...dersList].map(d => `
      <button type="button" data-f="${esc(d)}" class="topic-chip shrink-0 px-4 py-2 rounded-full text-sm font-extrabold ${d === filtre ? 'bg-[var(--primary)] text-white shadow-md' : 'bg-white text-ink hover:bg-[var(--primary-50)]'}">${esc(d)}</button>`).join('') : '';
    const list = havuz.filter(k => filtre === 'Tümü' || k.ders === filtre)
      .sort((a, b) => (b.donem * 10 + b.sinav) - (a.donem * 10 + a.sinav) || (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
    $('[data-papers]').innerHTML = list.length ? list.map(k => {
      const [tone, ic] = dersStil(k.ders);
      return `
        <div class="soft p-4 flex flex-col">
          <div class="flex items-start gap-3">
            <span class="tile ${tone} w-12 h-14 !rounded-lg relative">${icon('file-text', 'w-6 h-6', 2)}<span class="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full bg-white shadow flex items-center justify-center">${icon(ic, 'w-3.5 h-3.5', 2.4)}</span></span>
            <div class="min-w-0 flex-1">
              <p class="text-[11px] font-extrabold uppercase tracking-wider text-muted">${esc(k.ders)}</p>
              <p class="font-extrabold leading-snug">${esc(k.title || `${k.donem}. Dönem ${k.sinav}. Yazılı`)}</p>
              <p class="text-xs font-semibold text-muted mt-0.5">${k.donem}. Dönem · ${k.sinav}. Yazılı${k.cevap_id ? ' · Cevap anahtarı var' : ''}</p>
            </div>
          </div>
          <div class="flex gap-2 mt-4">
            <a href="/yazili?id=${encodeURIComponent(k.id)}" class="btn btn-primary flex-1 !py-2.5 !text-sm">${icon('pen', 'w-4 h-4', 2.5)} Sitede çöz</a>
            <a href="${esc(driveDownload(k.drive_id))}" target="_blank" rel="noopener" class="btn btn-ghost !py-2.5 !text-sm" aria-label="${esc(k.title || k.ders)} PDF indir">${icon('download', 'w-4 h-4', 2.5)} PDF</a>
          </div>
        </div>`;
    }).join('') : `<div class="col-span-full soft p-8 text-center">
        <span class="mx-auto mb-3 tile t-violet w-12 h-12">${icon('file-text', 'w-6 h-6')}</span>
        <p class="font-extrabold">${tumKagitlar ? 'Henüz yazılı kâğıdı paylaşılmadı.' : `${donem}. dönem ${sinav}. yazılı için henüz kâğıt yok.`}</p>
        <p class="text-sm font-semibold text-muted mt-1">Ömer Hoca yazılı kâğıtlarını ekleyince burada göreceksin.</p>
      </div>`;
    onCount?.(mine.length);
  }

  root.addEventListener('click', e => {
    const d = e.target.closest('[data-d]'); if (d) { donem = Number(d.dataset.d); sinav = varsayilanSinav(donem); render(); return; }
    const s = e.target.closest('[data-s]'); if (s) { sinav = Number(s.dataset.s); render(); return; }
    const a = e.target.closest('[data-add-ders]'); if (a) { openDialog(a.dataset.addDers ? { ders: a.dataset.addDers } : {}); return; }
    const f = e.target.closest('[data-f]'); if (f) { filtre = f.dataset.f; render(); return; }
    if (e.target.closest('[data-tum]')) { tumKagitlar = !tumKagitlar; render(); }
  });

  let ilkYukleme = true;
  onSnapshot(query(collection(db, 'notlar'), where('student_email', '==', me.email)), snap => {
    notlar = snap.docs.map(d => d.data());
    // Açılışta: seçili yazılıda henüz not yoksa ve bir önceki yazılının notları varsa onu göster
    if (ilkYukleme && notlar.length) {
      ilkYukleme = false;
      const var_ = s => notlar.some(n => n.yil === yil && n.donem === donem && n.sinav === s);
      if (sinav === 2 && !var_(2) && var_(1)) sinav = 1;
    }
    render();
  }, err => console.warn('Notlar okunamadı', err.message));
  onSnapshot(collection(db, 'yazililar'), snap => {
    kagitlar = snap.docs.map(d => ({ id: d.id, ...d.data() })); render();
  }, err => {
    console.warn('Yazılılar okunamadı', err.message);
    $('[data-papers]').innerHTML = `<div class="col-span-full soft p-6 text-center text-red-600 font-bold">Yazılılar yüklenemedi: ${esc(err.message)}</div>`;
  });
  render();
}
