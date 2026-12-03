// Sitede test çözme ekranı (yazili.html içinde, PDF sayfaları çizildikten sonra kurulur).
//  - Soru numaraları (alt çubukta), ileri / geri, klavye (← → ve A-E)
//  - Optik form (sağda; telefonda alttan açılan sayfa): şıklı soruda şık, açık uçluda cevap kutusu
//  - Soruya iki kez dokun / numarasına bas: soru büyür (odak penceresi)
//  - Odak modu: sayfa kararır, sadece seçili soru parlar
//  - "Sonra bak" işareti, süre, "Testi bitir": doğru / yanlış / boş, net, soru soru karşılaştırma
//  - Sonuç cihazda saklanır ve öğretmenin görmesi için Firestore'a (cozumler) yazılır
import { doc, setDoc, collection, query, where, getDocs, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js";
import { icon } from './ikon.js';
import { HARFLER, sikli, dogruMu, sorulariBul } from './cozum-ortak.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sureYaz = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const fmt = n => String(Math.round(n * 100) / 100).replace('.', ',');

const CSS = `
  .cz-guide { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: .6rem; }
  @media (max-width: 900px) { .cz-guide { grid-template-columns: repeat(2, minmax(0,1fr)); } }
  .cz-step { display: flex; align-items: center; gap: .65rem; padding: .7rem .8rem; border-radius: 1.2rem; background: #fff; box-shadow: 0 1px 3px rgba(45,42,74,.06); font-weight: 800; font-size: .82rem; color: #2D2A4A; line-height: 1.2; }
  .cz-step b { width: 1.9rem; height: 1.9rem; border-radius: 9999px; display: grid; place-items: center; flex-shrink: 0; background: #FFF0E6; color: #E5603F; font-family: 'Baloo 2', sans-serif; font-size: 1rem; }
  .cz-step.on { box-shadow: 0 0 0 2.5px #FFB088, 0 10px 22px -16px rgba(229,96,63,.8); }
  .cz-step.on b { background: #FF7A45; color: #fff; }
  .cz-step.ok b { background: #DDF7EF; color: #138A6C; }
  .q-layer { position: absolute; inset: 0; pointer-events: none; }
  .qreg { position: absolute; border-radius: .6rem; transition: box-shadow .25s, background .25s; }
  .qreg.is-cur { box-shadow: 0 0 0 3px #FF8A4C, 0 0 26px 4px rgba(255,138,76,.55); }
  body.cz-odak .qreg.is-cur { box-shadow: 0 0 0 3px #FF8A4C, 0 0 26px 4px rgba(255,138,76,.55), 0 0 0 9999px rgba(45,42,74,.42); }
  .qtag { pointer-events: auto; position: absolute; left: -.55rem; top: -.55rem; min-width: 1.75rem; height: 1.75rem; padding: 0 .4rem; border-radius: 9999px; display: inline-flex; align-items: center; justify-content: center; gap: .2rem;
    font: 900 .75rem 'Plus Jakarta Sans', sans-serif; color: #6C5CE7; background: #fff; box-shadow: 0 4px 10px -4px rgba(45,42,74,.45); border: 2px solid #E3DEFF; opacity: .9; transition: transform .15s; }
  .qtag:hover { transform: scale(1.1); }
  .qreg.is-cur .qtag { background: #FF7A45; color: #fff; border-color: #FF7A45; opacity: 1; }
  .qreg.is-done .qtag { background: #2D2A4A; color: #fff; border-color: #2D2A4A; }
  .qreg.is-ok .qtag { background: #2BB58F; border-color: #2BB58F; color: #fff; }
  .qreg.is-no .qtag { background: #FF6B5A; border-color: #FF6B5A; color: #fff; }
  .qzoom { pointer-events: auto; position: absolute; right: .35rem; top: .35rem; width: 2rem; height: 2rem; border-radius: .7rem; display: none; place-items: center; background: #fff; color: #E5603F; box-shadow: 0 4px 10px -4px rgba(45,42,74,.45); }
  .qreg.is-cur .qzoom { display: grid; }
  .cz-dock-host { position: sticky; bottom: 1rem; z-index: 25; }
  .cz-dock { display: flex; align-items: center; gap: .45rem; padding: .5rem; border-radius: 1.4rem; background: rgba(255,255,255,.96); backdrop-filter: blur(8px);
    box-shadow: 0 18px 40px -18px rgba(45,42,74,.55); margin-top: .5rem; }
  @media (max-width: 767px) {
    .cz-dock-host { bottom: 6.4rem; } .cz-dock { flex-wrap: wrap; gap: .35rem; }
    .qtag { min-width: 1.4rem; height: 1.4rem; font-size: .62rem; left: -.35rem; top: -.35rem; }
  }
  .cz-nav { width: 2.6rem; height: 2.6rem; border-radius: .95rem; display: grid; place-items: center; background: #F4F2FA; color: #2D2A4A; flex-shrink: 0; }
  .cz-nav:hover:not(:disabled) { background: #EAE6F8; } .cz-nav:disabled { opacity: .35; }
  .cz-pills { display: flex; gap: .3rem; overflow-x: auto; scrollbar-width: none; padding: .2rem; flex: 1; min-width: 0; scroll-behavior: smooth; }
  .cz-pills::-webkit-scrollbar { display: none; }
  .cz-pill { position: relative; flex-shrink: 0; width: 2.1rem; height: 2.1rem; border-radius: .7rem; font: 900 .78rem 'Plus Jakarta Sans', sans-serif; color: #8B88A6; background: #F4F2FA; transition: transform .12s; }
  .cz-pill:hover { transform: translateY(-1px); }
  .cz-pill.done { background: #2D2A4A; color: #fff; }
  .cz-pill.cur { box-shadow: 0 0 0 2.5px #FF7A45; color: #E5603F; background: #FFF4EE; }
  .cz-pill.done.cur { background: #2D2A4A; color: #fff; }
  .cz-pill.flag::after { content: ''; position: absolute; top: -3px; right: -3px; width: .6rem; height: .6rem; border-radius: 9999px; background: #FFC94D; border: 2px solid #fff; }
  .cz-pill.ok { background: #2BB58F; color: #fff; } .cz-pill.no { background: #FF6B5A; color: #fff; } .cz-pill.bos { background: #EEEAF5; color: #A9A5C2; }
  .cz-pill.dim { opacity: .25; }
  .cz-time { display: inline-flex; align-items: center; gap: .3rem; padding: 0 .7rem; height: 2.6rem; border-radius: .95rem; background: #F4F2FA; font: 800 .9rem 'Plus Jakarta Sans', sans-serif; color: #2D2A4A; font-variant-numeric: tabular-nums; flex-shrink: 0; }
  .cz-finish { height: 2.6rem; padding: 0 1rem; border-radius: .95rem; background: #2D2A4A; color: #fff; font-weight: 900; font-size: .85rem; flex-shrink: 0; white-space: nowrap; }
  .cz-finish:hover { background: #433C6B; }
  .cz-cur { display: flex; align-items: center; gap: .3rem; flex-shrink: 0; padding-left: .45rem; border-left: 2px solid #F1EEF8; }
  @media (max-width: 1023px) { .cz-cur.hide-sm { display: none; } }
  .bub { width: 2.6rem; height: 2.6rem; border-radius: 9999px; border: 2.5px solid #D9D4EC; background: #fff; font: 900 .9rem 'Plus Jakarta Sans', sans-serif; color: #6B6888; display: inline-grid; place-items: center; transition: transform .12s, background .15s, border-color .15s; flex-shrink: 0; }
  .bub:hover:not(:disabled) { border-color: #6C5CE7; color: #6C5CE7; transform: scale(1.06); }
  .bub.on { background: #6C5CE7; border-color: #6C5CE7; color: #fff; animation: czBub .25s cubic-bezier(.3,1.8,.5,1); }
  @keyframes czBub { 50% { transform: scale(1.18); } }
  .bub.sm { width: 1.85rem; height: 1.85rem; font-size: .72rem; border-width: 2px; }
  .bub.ok { background: #2BB58F; border-color: #2BB58F; color: #fff; }
  .bub.no { background: #FF6B5A; border-color: #FF6B5A; color: #fff; }
  .bub.key { border-color: #2BB58F; color: #138A6C; box-shadow: 0 0 0 2px #DDF7EF; }
  .bub:disabled { cursor: default; }
  .cz-open { height: 2.6rem; border-radius: .95rem; border: 2px solid #E3DEFF; background: #fff; padding: 0 .8rem; font-weight: 800; color: #2D2A4A; width: 8.5rem; }
  .cz-open:focus { outline: none; border-color: #6C5CE7; }
  .cz-open.sm { height: 2rem; width: 100%; border-radius: .7rem; font-size: .85rem; }
  .cz-open.ok { border-color: #2BB58F; background: #F0FBF7; } .cz-open.no { border-color: #FF6B5A; background: #FFF4F1; }
  .cz-aside { position: sticky; top: 1rem; }
  .cz-optik { max-height: calc(100vh - 13rem); overflow-y: auto; scrollbar-width: thin; }
  .cz-row { display: grid; grid-template-columns: 2rem minmax(0,1fr) 1.6rem; align-items: center; gap: .4rem; padding: .3rem .35rem; border-radius: .8rem; }
  .cz-row.cur { background: #FFF4EE; }
  .cz-row .no { font: 900 .78rem 'Plus Jakarta Sans', sans-serif; color: #8B88A6; text-align: center; }
  .cz-row.cur .no { color: #E5603F; }
  .cz-row .bubs { display: flex; gap: .3rem; }
  .cz-flag { width: 1.6rem; height: 1.6rem; border-radius: .5rem; display: grid; place-items: center; color: #C9C5DA; }
  .cz-flag.on { color: #E0A100; background: #FFF4D6; }
  .cz-sheet-bg { display: none; }
  @media (min-width: 1280px) { .cz-nav[data-cz="optik"] { display: none; } }
  @media (max-width: 1279px) {
    .cz-aside { position: fixed; left: .5rem; right: .5rem; bottom: .5rem; top: auto; z-index: 60; transform: translateY(110%); transition: transform .3s cubic-bezier(.3,1,.4,1); }
    .cz-aside.open { transform: none; }
    .cz-optik { max-height: none; }
    .cz-aside > .card { max-height: 86vh; overflow-y: auto; }
    .cz-sheet-bg.open { display: block; position: fixed; inset: 0; z-index: 55; background: rgba(45,42,74,.4); }
  }
  .cz-zoom { width: min(980px, 96vw); max-height: 94vh; padding: 0; border-radius: 1.8rem; overflow: hidden; }
  .cz-zoom::backdrop { background: rgba(45,42,74,.6); backdrop-filter: blur(4px); }
  .cz-zoom canvas { display: block; width: 100%; height: auto; max-height: 62vh; object-fit: contain; background: #fff; border-radius: 1rem; }
  .cz-ztools { display: flex; align-items: center; gap: .3rem; flex-wrap: wrap; margin-bottom: .6rem; }
  .cz-ztools .zt { width: 2.4rem; height: 2.4rem; border-radius: .85rem; display: grid; place-items: center; color: #6B6888; background: #F4F2FA; }
  .cz-ztools .zt:hover { background: #EAE6F8; }
  .cz-ztools .zt.on { background: #6C5CE7; color: #fff; box-shadow: 0 8px 18px -10px rgba(108,92,231,.9); }
  .cz-ztools .zt:disabled { opacity: .35; }
  .cz-ztools .zsw { width: 1.7rem; height: 1.7rem; border-radius: 9999px; border: 3px solid #fff; box-shadow: 0 0 0 1.5px #E3DEFF; }
  .cz-ztools .zsw.on { box-shadow: 0 0 0 2.5px #2D2A4A; }
  .cz-ztools .zsep { width: 1px; height: 1.6rem; background: #EEEAF7; margin: 0 .2rem; }
  .cz-zstage { position: relative; }
  .cz-zstage .cz-zink { position: absolute; inset: 0; width: 100%; height: 100%; background: transparent; touch-action: none; cursor: crosshair; max-height: none; }
  .cz-zoom.hand .cz-zink { touch-action: pan-x pan-y; cursor: grab; }
  .cz-zwrap.tam { max-height: 64vh; overflow-y: auto; }
  .cz-zwrap.tam canvas { max-height: none; }
  .cz-zwrap { position: relative; padding: .5rem; background: #F4F2FA; border-radius: 1.2rem; box-shadow: inset 0 0 0 3px #FFB088; }
  .cz-ring { --p: 0; width: 7rem; height: 7rem; border-radius: 9999px; display: grid; place-items: center; background: conic-gradient(var(--c, #2BB58F) calc(var(--p) * 1%), #EEEAF5 0); }
  .cz-ring > div { width: 5.6rem; height: 5.6rem; border-radius: 9999px; background: #fff; display: grid; place-items: center; text-align: center; }
  .cz-stat { border-radius: 1rem; padding: .55rem; text-align: center; }
  .cz-stat b { display: block; font-family: 'Baloo 2', sans-serif; font-size: 1.5rem; line-height: 1.1; }
  .cz-stat span { font-size: .68rem; font-weight: 800; }
  .cz-confetti { position: fixed; inset: 0; pointer-events: none; z-index: 100; overflow: hidden; }
  .cz-confetti i { position: absolute; top: -12px; width: 9px; height: 13px; border-radius: 2px; animation: czConf var(--d) linear var(--dl) forwards; }
  @keyframes czConf { to { transform: translate3d(var(--dx), 105vh, 0) rotate(var(--r)); } }
  @media (max-width: 767px) { .cz-pills { order: -1; flex: 0 0 100%; } .cz-finish { flex: 1; } .cz-time { padding: 0 .5rem; font-size: .8rem; } }
  @media (prefers-reduced-motion: reduce) { .cz-confetti { display: none; } .bub.on { animation: none; } }`;

export async function mountCozum({ kaynak, pdf, pageBox, me, db, ink, kalem, hosts }) {
  if (!document.getElementById('cz-styles')) { const s = document.createElement('style'); s.id = 'cz-styles'; s.textContent = CSS; document.head.appendChild(s); }

  // ---------- sorular ----------
  let bolgeler = Array.isArray(kaynak.sorular) && kaynak.sorular.length ? kaynak.sorular : null;
  let anahtar = Array.isArray(kaynak.cevaplar) ? kaynak.cevaplar.map(v => String(v || '').trim()) : [];
  let varsSik = kaynak.sik || 0;
  if (!bolgeler) {
    try {
      const r = await sorulariBul(pdf);
      bolgeler = r.sorular.length ? r.sorular : null;
      if (!anahtar.some(Boolean) && r.anahtar.some(Boolean)) anahtar = r.anahtar;
      varsSik ||= r.sik;
    } catch (e) { console.warn('Sorular bulunamadı', e); }
  }
  bolgeler ||= [];
  const N = Math.max(bolgeler.length, anahtar.length, Number(kaynak.soru_sayisi) || 0);
  if (!N) return null;
  const genelSik = varsSik || (anahtar.includes('E') ? 5 : 4);
  const Q = Array.from({ length: N }, (_, i) => {
    const reg = bolgeler[i] || null;
    const a = anahtar[i] || '';
    const tur = a ? (sikli(a) ? 'sik' : 'acik') : (reg && reg.sik === 0 ? 'acik' : 'sik');
    const sik = tur === 'sik' ? Math.max(reg?.sik || 0, genelSik, a === 'E' ? 5 : 0) || 4 : 0;
    return { i, n: i + 1, reg, a, tur, sik };
  });
  const puanli = Q.some(q => q.a);
  const ceza = genelSik >= 5 ? 4 : 3;     // LGS: 3 yanlış 1 doğruyu, YKS: 4 yanlış 1 doğruyu götürür

  // ---------- durum ----------
  const KEY = `cozum:${me.email}:${kaynak.id}`;
  let st;
  try { st = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { st = null; }
  st ||= { cev: {}, flag: {}, sure: 0, bitti: false };
  let cur = Math.min(st.cur || 0, N - 1), filtre = false;
  const kaydet = () => { st.cur = cur; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} };

  // ---------- sayfa katmanları ----------
  pageBox.forEach(b => {
    const lay = document.createElement('div');
    lay.className = 'q-layer';
    lay.innerHTML = Q.filter(q => q.reg && q.reg.p === b.i + 1).map(q => `
      <div class="qreg" data-qr="${q.i}" style="left:${q.reg.x0 * 100}%;top:${q.reg.y0 * 100}%;width:${(q.reg.x1 - q.reg.x0) * 100}%;height:${(q.reg.y1 - q.reg.y0) * 100}%">
        <button type="button" class="qtag" data-qgo="${q.i}" aria-label="${q.n}. soru">${q.n}</button>
        <button type="button" class="qzoom" data-qz="${q.i}" aria-label="${q.n}. soruyu büyüt" title="Büyüt">${icon('zoom-in', 'w-4 h-4', 2.6)}</button>
      </div>`).join('');
    b.el.appendChild(lay);
  });

  // ---------- rehber ----------
  hosts.guide.innerHTML = `
    <div class="cz-guide mb-4" aria-label="Bu testi nasıl çözersin?">
      ${[['Kâğıdın üstünde kalemle çöz', 'pen'], ['Soruya iki kez dokun, büyüsün', 'zoom-in'], ['Cevabını optiğe işaretle', 'check-circle'], ['Testi bitir, sonucunu gör', 'trophy']]
        .map(([t], k) => `<div class="cz-step" data-step="${k}"><b>${k + 1}</b><span>${t}</span></div>`).join('')}
    </div>`;

  // ---------- alt çubuk ----------
  hosts.dock.classList.add('cz-dock-host');
  hosts.dock.innerHTML = `
    <div class="cz-dock" role="toolbar" aria-label="Sorular">
      <button type="button" class="cz-nav" data-cz="geri" aria-label="Önceki soru">${icon('chevron-left', 'w-5 h-5', 2.6)}</button>
      <div class="cz-pills" data-pills></div>
      <button type="button" class="cz-nav" data-cz="ileri" aria-label="Sonraki soru">${icon('chevron-right', 'w-5 h-5', 2.6)}</button>
      <div class="cz-cur hide-sm" data-curans></div>
      <span class="cz-time" title="Süre">${icon('timer', 'w-4 h-4', 2.5)}<span data-time>${sureYaz(st.sure)}</span></span>
      <button type="button" class="cz-nav" data-cz="odak" title="Odak modu" aria-label="Odak modu">${icon('eye', 'w-5 h-5', 2.4)}</button>
      <button type="button" class="cz-nav xl:hidden" data-cz="optik" title="Optik form" aria-label="Optik formu aç">${icon('list-checks', 'w-5 h-5', 2.4)}</button>
      <button type="button" class="cz-finish" data-cz="bitir">Testi bitir</button>
    </div>`;

  // ---------- optik ----------
  const bg = document.createElement('div'); bg.className = 'cz-sheet-bg'; document.body.appendChild(bg);
  bg.addEventListener('click', () => optikAc(false));
  hosts.aside.classList.add('cz-aside');
  hosts.aside.innerHTML = `
    <div class="card p-4">
      <div data-sonuc></div>
      <div class="flex items-center justify-between gap-2 mb-2 px-1">
        <p class="font-display text-xl font-semibold text-ink">Optik form</p>
        <div class="flex items-center gap-1.5">
          <button type="button" class="pill t-violet hidden" data-cz="filtre"></button>
          <button type="button" class="xl:hidden w-8 h-8 rounded-xl grid place-items-center text-muted hover:bg-slate-100" data-cz="kapat" aria-label="Kapat">${icon('x', 'w-4 h-4', 2.6)}</button>
        </div>
      </div>
      <div class="px-1 mb-3">
        <div class="flex justify-between text-xs font-extrabold text-muted mb-1"><span data-prog-t></span><span>${puanli ? `${N} soru` : 'Cevap anahtarı yok'}</span></div>
        <div class="h-2 rounded-full bg-[#F1EEF8] overflow-hidden"><div data-prog class="h-full rounded-full bg-[#6C5CE7] transition-all" style="width:0"></div></div>
      </div>
      <div class="cz-optik pr-1" data-optik></div>
      <div class="mt-3 flex gap-2" data-optik-alt></div>
    </div>`;

  const $ = s => document.querySelector(s);
  const harfler = q => HARFLER.slice(0, q.sik);
  const cevabi = q => st.cev[q.i] ?? '';
  const sonuc = q => st.bitti ? dogruMu(cevabi(q), q.a) : null;   // true / false / null (boş ya da anahtar yok)

  function bubbles(q, sm) {
    const v = cevabi(q);
    if (q.tur === 'acik') {
      const cls = st.bitti && q.a && v !== '' ? (sonuc(q) ? 'ok' : 'no') : '';
      return `<input type="text" inputmode="text" maxlength="40" class="cz-open ${sm ? 'sm' : ''} ${cls}" data-acik="${q.i}" value="${esc(v)}" placeholder="Cevabını yaz" ${st.bitti ? 'disabled' : ''} aria-label="${q.n}. soru cevabı">`;
    }
    return harfler(q).map(h => {
      let c = v === h ? 'on' : '';
      if (st.bitti && q.a) { if (h === q.a) c = v === h ? 'ok' : 'key'; else if (v === h) c = 'no'; }
      return `<button type="button" class="bub ${sm ? 'sm' : ''} ${c}" data-sec="${q.i}" data-h="${h}" ${st.bitti ? 'disabled' : ''} aria-pressed="${v === h}" aria-label="${q.n}. soru ${h} şıkkı">${h}</button>`;
    }).join('');
  }

  function ciz() {
    const cevapli = Q.filter(q => cevabi(q) !== '').length;
    // pills
    $('[data-pills]').innerHTML = Q.map(q => {
      const s = sonuc(q);
      let c = cevabi(q) !== '' ? 'done' : '';
      if (st.bitti) c = s === true ? 'ok' : s === false ? 'no' : 'bos';
      const dim = filtre && st.bitti && s !== false && !(cevabi(q) === '' && q.a);
      return `<button type="button" class="cz-pill ${c} ${q.i === cur ? 'cur' : ''} ${st.flag[q.i] ? 'flag' : ''} ${dim ? 'dim' : ''}" data-qgo="${q.i}" aria-label="${q.n}. soru" aria-current="${q.i === cur}">${q.n}</button>`;
    }).join('');
    $(`[data-pills] [data-qgo="${cur}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center' });
    $('[data-curans]').innerHTML = `<span class="text-xs font-black text-muted mr-1">${cur + 1}.</span>${bubbles(Q[cur], true)}`;
    document.querySelector('[data-cz="geri"]').disabled = cur === 0;
    document.querySelector('[data-cz="ileri"]').disabled = cur === N - 1;
    // bölgeler
    document.querySelectorAll('.qreg').forEach(r => {
      const q = Q[Number(r.dataset.qr)], s = sonuc(q);
      r.classList.toggle('is-cur', q.i === cur);
      r.classList.toggle('is-done', !st.bitti && cevabi(q) !== '');
      r.classList.toggle('is-ok', s === true); r.classList.toggle('is-no', s === false);
      const tag = r.querySelector('.qtag');
      tag.innerHTML = st.bitti && q.a ? `${q.n}${s === true ? ' ✓' : s === false ? ` ✗ ${esc(q.a)}` : ` · ${esc(q.a)}`}` : cevabi(q) && q.tur === 'sik' ? `${q.n} · ${esc(cevabi(q))}` : String(q.n);
    });
    // optik
    $('[data-optik]').innerHTML = Q.map(q => `
      <div class="cz-row ${q.i === cur ? 'cur' : ''}" data-row="${q.i}">
        <button type="button" class="no" data-qgo="${q.i}">${q.n}</button>
        <div class="bubs">${bubbles(q, true)}</div>
        <button type="button" class="cz-flag ${st.flag[q.i] ? 'on' : ''}" data-flag="${q.i}" title="Sonra bakmak için işaretle" aria-label="${q.n}. soruyu işaretle" aria-pressed="${!!st.flag[q.i]}">${icon('bookmark', 'w-3.5 h-3.5', 2.6)}</button>
      </div>`).join('');
    $('[data-prog]').style.width = `${(cevapli / N) * 100}%`;
    $('[data-prog-t]').textContent = `${cevapli}/${N} işaretlendi`;
    $('[data-optik-alt]').innerHTML = st.bitti
      ? `<button type="button" class="btn btn-ghost flex-1 !py-2.5 !text-sm" data-cz="tekrar">${icon('rotate-ccw', 'w-4 h-4', 2.5)} Tekrar çöz</button>`
      : `<button type="button" class="btn btn-coral flex-1 !py-3" data-cz="bitir">${icon('check-circle', 'w-5 h-5', 2.4)} Testi bitir</button>`;
    const f = document.querySelector('[data-cz="filtre"]');
    f.classList.toggle('hidden', !st.bitti || !puanli);
    f.textContent = filtre ? 'Hepsini göster' : 'Yanlış ve boşlar';
    document.querySelectorAll('.cz-finish').forEach(b => { b.textContent = st.bitti ? 'Sonuç' : 'Testi bitir'; });
    // rehber adımları
    const steps = document.querySelectorAll('.cz-step');
    const yazdi = ink.strokes?.some(l => l?.length);
    const durum = [yazdi, !!st.buyuttu, cevapli > 0, st.bitti];
    const aktif = st.bitti ? -1 : durum.findIndex(d => !d);
    steps.forEach((s, k) => { s.classList.toggle('ok', durum[k]); s.classList.toggle('on', k === aktif); });
    sonucKart();
    kaydet();
  }

  function sec(i, { kaydir = true } = {}) {
    cur = Math.max(0, Math.min(N - 1, i));
    ciz();
    const q = Q[cur];
    if (kaydir && q.reg) {
      const b = pageBox[q.reg.p - 1];
      if (b) {
        const r = b.el.getBoundingClientRect();
        const y = window.scrollY + r.top + q.reg.y0 * r.height - 110;
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
    }
    document.querySelector(`[data-row="${cur}"]`)?.scrollIntoView({ block: 'nearest' });
  }

  function isaretle(i, v) {
    if (st.bitti) return;
    const q = Q[i];
    if (q.tur === 'sik' && st.cev[i] === v) delete st.cev[i];       // aynı şıkka tekrar basınca silinir
    else if (v === '') delete st.cev[i];
    else st.cev[i] = v;
    ciz();
    if (zoom.open && zoom.q === i) zoomCiz();
  }

  // ---------- büyütme penceresi ----------
  const zoom = { el: null, q: -1, open: false };
  zoom.el = document.createElement('dialog');
  zoom.el.className = 'cz-zoom shadow-2xl';
  zoom.el.innerHTML = `
    <div class="bg-white p-4 sm:p-5">
      <div class="flex items-center justify-between gap-3 mb-3">
        <div class="flex items-center gap-2"><span class="pill" style="background:#FFF0E6;color:#E5603F" data-zt></span><span class="text-xs font-bold text-muted hidden sm:inline">← → ile geç, harfle işaretle</span></div>
        <div class="flex items-center gap-1">
          <button type="button" class="cz-flag" data-zflag title="Sonra bak" aria-label="Sonra bakmak için işaretle">${icon('bookmark', 'w-4 h-4', 2.6)}</button>
          <button type="button" class="w-9 h-9 rounded-xl grid place-items-center text-muted hover:bg-slate-100" data-zclose aria-label="Kapat">${icon('x', 'w-5 h-5', 2.6)}</button>
        </div>
      </div>
      <div class="cz-ztools" role="toolbar" aria-label="Kalem araçları" data-ztools></div>
      <div class="cz-zwrap"><div class="cz-zstage"><canvas data-zc></canvas><canvas data-zi class="cz-zink"></canvas></div></div>
      <div class="flex items-center justify-between gap-3 mt-4">
        <button type="button" class="cz-nav" data-zgo="-1" aria-label="Önceki soru">${icon('chevron-left', 'w-5 h-5', 2.6)}</button>
        <div class="flex flex-wrap items-center justify-center gap-2" data-zans></div>
        <button type="button" class="cz-nav" data-zgo="1" aria-label="Sonraki soru">${icon('chevron-right', 'w-5 h-5', 2.6)}</button>
      </div>
      <p class="text-center text-sm font-bold mt-3 hidden" data-zres></p>
    </div>`;
  document.body.appendChild(zoom.el);
  zoom.el.addEventListener('close', () => { zoom.open = false; });
  zoom.el.addEventListener('click', e => { if (e.target === zoom.el) zoom.el.close(); });

  async function zoomAc(i, alan) {
    if (zoom.q !== i || alan) { zoom.alan = alan || null; zoom.alanQ = i; }
    zoom.q = i;
    if (i >= 0) { cur = i; ciz(); }
    st.buyuttu = true;
    if (!zoom.open) { zoom.el.showModal(); zoom.open = true; }
    await zoomCiz();
  }
  async function zoomCiz() {
    const q = zoom.q >= 0 ? Q[zoom.q] : null;
    // Sorunun yeri biliniyorsa o bölge; değilse dokunulan bölge ya da ekranda görünen sayfanın tamamı
    let reg = q?.reg || (zoom.alan && zoom.alanQ === zoom.q ? zoom.alan : null);
    if (q?.reg) {
      // Çözüm yapacak yer kalsın: alanı aynı sütundaki bir sonraki soruya ya da sayfa sonuna kadar uzat
      const r = q.reg;
      const sonraki = Q.map(x => x.reg).filter(x => x && x !== r && x.p === r.p && x.y0 > r.y0 + .01 && x.x0 < r.x1 && x.x1 > r.x0).sort((a, b) => a.y0 - b.y0)[0];
      reg = { ...r, y1: Math.max(r.y1, sonraki ? sonraki.y0 : Math.min(1, r.y1 + .35)) };
    }
    const tam = !reg;
    if (!reg) {
      // Hiçbir sorunun yeri bilinmiyorsa soruları sayfalara eşit dağıt (tahmin); yoksa görünen sayfa
      const p = q && !Q.some(x => x.reg) ? Math.min(pageBox.length - 1, Math.floor(q.i * pageBox.length / N)) : gorunenSayfa();
      reg = { p: p + 1, x0: 0, y0: 0, x1: 1, y1: 1 };
    }
    zoom.el.querySelector('.cz-zwrap').classList.toggle('tam', tam);
    const zt = zoom.el.querySelector('[data-zt]');
    zt.textContent = q ? `Soru ${q.n} / ${N}` : 'Büyütülmüş görünüm';
    zoom.el.querySelector('[data-zflag]').classList.toggle('on', !!(q && st.flag[q.i]));
    zoom.el.querySelector('[data-zflag]').classList.toggle('hidden', !q);
    zoom.el.querySelectorAll('[data-zgo]').forEach(b => { b.classList.toggle('invisible', !q); b.disabled = !q || (b.dataset.zgo === '-1' ? q.i === 0 : q.i === N - 1); });
    zoom.el.querySelector('[data-zans]').innerHTML = q ? bubbles(q, false) : '';
    const res = zoom.el.querySelector('[data-zres]');
    if (q && st.bitti && q.a) {
      const s = sonuc(q);
      res.className = `text-center text-sm font-bold mt-3 ${s ? 'text-[#138A6C]' : 'text-[#C2412A]'}`;
      res.textContent = s ? 'Doğru cevap!' : cevabi(q) === '' ? `Boş bıraktın. Doğru cevap: ${q.a}` : `Senin cevabın: ${cevabi(q)} · Doğru cevap: ${q.a}`;
    } else res.className = 'hidden';
    const cv = zoom.el.querySelector('[data-zc]'), ci = zoom.el.querySelector('[data-zi]');
    if (tam && q) zt.textContent += ` · ${reg.p}. sayfa`;
    const b = pageBox[reg.p - 1]; if (!b) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.min(940, window.innerWidth - 60) * dpr;
    const rw = reg.x1 - reg.x0, rh = reg.y1 - reg.y0;
    let fullW = cw / rw;
    const maxH = window.innerHeight * .6 * dpr;
    if (!tam && fullW * b.ratio * rh > maxH * 1.6) fullW = maxH * 1.6 / (b.ratio * rh);
    const scale = fullW / b.baseW;
    const vp = b.page.getViewport({ scale });
    cv.width = ci.width = Math.round(rw * vp.width); cv.height = ci.height = Math.round(rh * vp.height);
    zoom.cizim = { b, reg, W: vp.width, H: vp.height };
    zoomInk();
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
    try { zoom.gorev?.cancel(); } catch {}
    zoom.gorev = b.page.render({ canvasContext: ctx, viewport: vp, transform: [1, 0, 0, 1, -reg.x0 * vp.width, -reg.y0 * vp.height] });
    try { await zoom.gorev.promise; } catch { /* yeni soruya geçildi */ }
  }
  // Büyütülmüş sorunun üstündeki yazılar (kâğıttakilerle aynı; burada yazılan kâğıda da işlenir)
  function zoomInk(extra) {
    const z = zoom.cizim; if (!z) return;
    const ci = zoom.el.querySelector('[data-zi]'), ctx = ci.getContext('2d');
    ctx.clearRect(0, 0, ci.width, ci.height);
    ctx.save(); ctx.translate(-z.reg.x0 * z.W, -z.reg.y0 * z.H);
    for (const s of ink.page(z.b.i)) ink.drawStroke(ctx, s, z.W, z.H, 1);
    if (extra) ink.drawStroke(ctx, extra, z.W, z.H, 1);
    ctx.restore();
  }
  // Büyütme penceresindeki kalem araçları (ana araç çubuğuyla aynı ayarları kullanır)
  function araclariCiz() {
    const el = zoom.el.querySelector('[data-ztools]');
    if (!kalem) { el.classList.add('hidden'); return; }
    const t = kalem.tool, pal = t.mode === 'hl' ? kalem.HL_COLORS : kalem.COLORS;
    el.innerHTML = [['hand', 'hand', 'Kaydır'], ['pen', 'pen', 'Kalem'], ['hl', 'highlighter', 'Fosforlu kalem'], ['eraser', 'eraser', 'Silgi']]
      .map(([m, ic, ad]) => `<button type="button" class="zt ${t.mode === m ? 'on' : ''}" data-zmode="${m}" title="${ad}" aria-label="${ad}" aria-pressed="${t.mode === m}">${icon(ic, 'w-5 h-5', 2.3)}</button>`).join('')
      + '<span class="zsep"></span>'
      + pal.map((c, k) => `<button type="button" class="zsw ${k === t.color ? 'on' : ''}" style="background:${c}" data-zcolor="${k}" aria-label="Renk ${k + 1}"></button>`).join('')
      + '<span class="zsep"></span>'
      + `<button type="button" class="zt" data-zundo title="Geri al" aria-label="Geri al" ${ink.history.length ? '' : 'disabled'}>${icon('undo', 'w-5 h-5', 2.3)}</button>`;
    zoom.el.classList.toggle('hand', t.mode === 'hand');
  }
  araclariCiz();
  zoom.el.querySelector('[data-ztools]').addEventListener('click', e => {
    const m = e.target.closest('[data-zmode]'), c = e.target.closest('[data-zcolor]');
    if (m) kalem.tool.mode = m.dataset.zmode;
    if (c) { kalem.tool.color = Number(c.dataset.zcolor); if (kalem.tool.mode === 'hand' || kalem.tool.mode === 'eraser') kalem.tool.mode = 'pen'; }
    if (e.target.closest('[data-zundo]')) { ink.undo(); zoomInk(); ciz(); }
    kalem.paintTools();   // ana çubuğu da günceller, o da araclariCiz'i çağırır
  });
  // Büyütülmüş soruya yazma
  (() => {
    if (!kalem) return;
    const ci = zoom.el.querySelector('[data-zi]');
    let pid = null, cur = null, sil = null, raf = 0;
    const pos = e => {
      const z = zoom.cizim, r = ci.getBoundingClientRect();
      const u = (e.clientX - r.left) / r.width, v = (e.clientY - r.top) / r.height;
      return [z.reg.x0 + u * (z.reg.x1 - z.reg.x0), z.reg.y0 + v * (z.reg.y1 - z.reg.y0), e.pointerType === 'pen' ? (e.pressure || .5) : .5];
    };
    const segDist = (p, a, c, ratio) => {
      const ax = a[0], ay = a[1] * ratio, cx = c[0], cy = c[1] * ratio, px = p[0], py = p[1] * ratio;
      const dx = cx - ax, dy = cy - ay, L = dx * dx + dy * dy;
      const t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L)) : 0;
      return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
    };
    const silNokta = p => {
      const z = zoom.cizim, list = ink.page(z.b.i);
      const sayfaPx = ci.getBoundingClientRect().width / (z.reg.x1 - z.reg.x0), rad = 14 / sayfaPx;
      for (let k = list.length - 1; k >= 0; k--) {
        const pts = list[k].p, lim = rad + list[k].w / 1600;
        const hit = pts.length === 1 ? segDist(p, pts[0], pts[0], z.b.ratio) < lim : pts.some((q, j) => j > 0 && segDist(p, pts[j - 1], q, z.b.ratio) < lim);
        if (hit) { sil.push(list[k]); list.splice(k, 1); }
      }
    };
    ci.addEventListener('pointerdown', e => {
      if (pid !== null || !zoom.cizim) return;
      const t = kalem.tool, kalemle = e.pointerType === 'pen';
      if (kalemle) ink.sawPen = true;
      if (t.mode === 'hand' && !kalemle) return;
      if (e.pointerType === 'touch' && ink.sawPen) return;
      if (e.button && e.button !== 0) return;
      e.preventDefault();
      pid = e.pointerId; try { ci.setPointerCapture(pid); } catch {}
      const mode = t.mode === 'hand' ? 'pen' : t.mode;
      if (mode === 'eraser') { sil = []; silNokta(pos(e)); zoomInk(); return; }
      cur = { t: mode, c: mode === 'hl' ? kalem.HL_COLORS[t.color] : kalem.COLORS[t.color], w: mode === 'hl' ? 16 : kalem.SIZES[t.size], p: [pos(e)] };
      zoomInk(cur);
    });
    ci.addEventListener('pointermove', e => {
      if (e.pointerId !== pid) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      if (sil) evs.forEach(ev => silNokta(pos(ev)));
      else if (cur) evs.forEach(ev => { const p = pos(ev), l = cur.p[cur.p.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > .0004) cur.p.push(p); });
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; zoomInk(cur); });
    });
    const bitir = e => {
      if (e.pointerId !== pid) return;
      pid = null;
      const i = zoom.cizim.b.i;
      if (sil) { if (sil.length) ink.history.push({ i, type: 'erase', s: sil }); sil = null; }
      else if (cur) {
        cur.p = cur.p.map(q => [Math.round(q[0] * 1e4) / 1e4, Math.round(q[1] * 1e4) / 1e4, Math.round((q[2] ?? .5) * 100) / 100]);
        ink.page(i).push(cur); ink.history.push({ i, type: 'add', s: [cur] }); cur = null;
      }
      ink.redraw(i); ink.save(); zoomInk(); araclariCiz(); ciz();
    };
    ci.addEventListener('pointerup', bitir);
    ci.addEventListener('pointercancel', bitir);
  })();
  zoom.el.addEventListener('click', e => {
    const g = e.target.closest('[data-zgo]'); if (g && zoom.q >= 0) { zoomAc(zoom.q + Number(g.dataset.zgo)); return; }
    if (e.target.closest('[data-zclose]')) zoom.el.close();
    if (e.target.closest('[data-zflag]') && zoom.q >= 0) { st.flag[zoom.q] = !st.flag[zoom.q]; ciz(); zoomCiz(); }
  });

  // Ekranda en çok görünen sayfa
  function gorunenSayfa() {
    let en = 0, enIyi = -1;
    pageBox.forEach((b, k) => { const r = b.el.getBoundingClientRect(); const g = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0); if (g > enIyi) { enIyi = g; en = k; } });
    return en;
  }
  // Sayfada iki kez dokunma: o noktadaki soru (yoksa çevresi) büyür
  function dokun(pi, x, y) {
    const q = Q.find(q => q.reg && q.reg.p === pi + 1 && x >= q.reg.x0 && x <= q.reg.x1 && y >= q.reg.y0 && y <= q.reg.y1);
    if (q) { zoomAc(q.i); return; }
    zoomAc(cur, { p: pi + 1, x0: 0, x1: 1, y0: Math.max(0, y - .2), y1: Math.min(1, y + .2) });
  }

  // ---------- bitir ----------
  function hesap() {
    let d = 0, y = 0, b = 0, kontrol = 0;
    Q.forEach(q => {
      if (!q.a) return;
      kontrol++;
      const s = dogruMu(cevabi(q), q.a);
      if (s === true) d++; else if (s === false) y++; else b++;
    });
    const yC = Q.filter(q => q.a && q.tur === 'sik' && dogruMu(cevabi(q), q.a) === false).length;
    const yA = y - yC;
    const net = d - yC / ceza;
    return { d, y, b, kontrol, net: Math.max(0, net), yA, yuzde: kontrol ? Math.round(d / kontrol * 100) : 0 };
  }
  function bitir() {
    if (st.bitti) { optikAc(true); document.querySelector('[data-sonuc]').scrollIntoView({ block: 'nearest' }); return; }
    const bos = Q.filter(q => cevabi(q) === '').length;
    if (!confirm(bos ? `${bos} soruyu boş bıraktın. Testi bitirmek istiyor musun?` : 'Testi bitirmek istiyor musun? Sonra cevaplarını değiştiremezsin.')) return;
    st.bitti = true; st.bitis = Date.now();
    const h = hesap();
    st.sonuc = h;
    ciz();
    optikAc(true);
    if (puanli && h.yuzde >= 70) konfeti();
    if (zoom.open) zoomCiz();
    if (!me.isAdmin) {
      setDoc(doc(db, 'cozumler', `${me.email}__${String(kaynak.id).replace(/\//g, '_')}`), {
        student_email: me.email, student_name: me.name || '', grade: me.grade || '',
        kaynak_id: String(kaynak.id), baslik: kaynak.title || '', video_id: kaynak.video_id || null,
        dogru: h.d, yanlis: h.y, bos: h.b, net: Math.round(h.net * 100) / 100, soru: N, sure: Math.round(st.sure),
        cevaplar: Q.map(q => cevabi(q)), tarih: serverTimestamp(),
      }).catch(e => console.warn('Sonuç kaydedilemedi', e.message));
    }
  }
  function sonucKart() {
    const el = document.querySelector('[data-sonuc]');
    if (!st.bitti) { el.innerHTML = ''; return; }
    const h = st.sonuc || hesap();
    if (!puanli) {
      el.innerHTML = `<div class="rounded-2xl bg-[#F6F4FF] p-4 mb-4 text-center"><p class="font-display text-xl font-semibold text-ink">Test bitti</p><p class="text-sm font-semibold text-muted mt-1">${Q.filter(q => cevabi(q) !== '').length}/${N} soruyu cevapladın · ${sureYaz(st.sure)}. Bu testin cevap anahtarı eklenmemiş; cevaplarını öğretmeninle kontrol edebilirsin.</p></div>`;
      return;
    }
    const renk = h.yuzde >= 70 ? '#2BB58F' : h.yuzde >= 50 ? '#F5A524' : '#FF6B5A';
    const msg = h.yuzde === 100 ? 'Kusursuz! Hepsi doğru.' : h.yuzde >= 70 ? 'Çok iyi gidiyorsun!' : h.yuzde >= 50 ? 'Fena değil, yanlışlarına bir göz at.' : 'Yanlışlarını büyütüp tekrar incele, sonra yeniden çöz.';
    el.innerHTML = `
      <div class="rounded-2xl bg-[#FBFAFF] border border-[#EEEAF7] p-4 mb-4">
        <div class="flex items-center gap-4">
          <div class="cz-ring" style="--p:${h.yuzde};--c:${renk}"><div><b class="font-display text-3xl leading-none" style="color:${renk}">%${h.yuzde}</b><span class="block text-[10px] font-extrabold text-muted">başarı</span></div></div>
          <div class="min-w-0">
            <p class="font-display text-xl font-semibold text-ink leading-tight">${msg}</p>
            <p class="text-sm font-bold text-muted mt-1">${icon('timer', 'w-3.5 h-3.5 inline -mt-0.5', 2.5)} ${sureYaz(st.sure)} · Net ${fmt(h.net)}</p>
          </div>
        </div>
        <div class="grid grid-cols-3 gap-2 mt-3">
          <div class="cz-stat bg-[#DDF7EF] text-[#138A6C]"><b>${h.d}</b><span>Doğru</span></div>
          <div class="cz-stat bg-[#FFE6E0] text-[#C2412A]"><b>${h.y}</b><span>Yanlış</span></div>
          <div class="cz-stat bg-[#F1EEF8] text-[#6B6888]"><b>${h.b}</b><span>Boş</span></div>
        </div>
        ${h.y + h.b ? `<p class="text-xs font-bold text-muted mt-3">Kırmızı numaralara dokun: soru büyür, doğru cevabı görürsün.${Q.some(q => q.tur === 'sik') ? ` Net hesabında ${ceza} yanlış 1 doğruyu götürür.` : ''}</p>` : ''}
      </div>`;
  }
  function konfeti() {
    const C = ['#6C5CE7', '#FF8A4C', '#FFC94D', '#3CC9A6', '#FF7EB3', '#4DB5F0'];
    const el = document.createElement('div'); el.className = 'cz-confetti';
    el.innerHTML = Array.from({ length: 70 }, () => `<i style="left:${Math.random() * 100}%;background:${C[Math.floor(Math.random() * C.length)]};--d:${2 + Math.random() * 2}s;--dl:${Math.random() * .6}s;--dx:${(Math.random() - .5) * 200}px;--r:${360 + Math.random() * 720}deg"></i>`).join('');
    document.body.appendChild(el); setTimeout(() => el.remove(), 4800);
  }
  function tekrar() {
    if (!confirm('Cevapların silinip test yeniden başlasın mı? (Kâğıda yazdıkların kalır.)')) return;
    st = { cev: {}, flag: {}, sure: 0, bitti: false, buyuttu: st.buyuttu };
    filtre = false; cur = 0; ciz(); sec(0);
  }
  function optikAc(on) {
    hosts.aside.classList.toggle('open', on);
    bg.classList.toggle('open', on);
  }

  // ---------- olaylar ----------
  document.addEventListener('click', e => {
    const t = e.target;
    const z = t.closest('[data-qz]'); if (z) { zoomAc(Number(z.dataset.qz)); return; }
    const g = t.closest('[data-qgo]');
    if (g) {
      // Numaraya basınca soru büyür (sayfadaki numara ilk basışta sadece seçer)
      const i = Number(g.dataset.qgo);
      if (g.classList.contains('qtag') && i !== cur) { sec(i, { kaydir: false }); return; }
      sec(i, { kaydir: !!Q[i].reg }); zoomAc(i); return;
    }
    const s = t.closest('[data-sec]'); if (s) { const i = Number(s.dataset.sec); if (i !== cur) { cur = i; } isaretle(i, s.dataset.h); return; }
    const f = t.closest('[data-flag]'); if (f) { const i = Number(f.dataset.flag); st.flag[i] = !st.flag[i]; ciz(); return; }
    const a = t.closest('[data-cz]')?.dataset.cz;
    if (a === 'geri') sec(cur - 1);
    else if (a === 'ileri') sec(cur + 1);
    else if (a === 'bitir') bitir();
    else if (a === 'tekrar') tekrar();
    else if (a === 'optik') optikAc(!hosts.aside.classList.contains('open'));
    else if (a === 'kapat') optikAc(false);
    else if (a === 'filtre') { filtre = !filtre; ciz(); }
    else if (a === 'odak') { document.body.classList.toggle('cz-odak'); t.closest('[data-cz]').classList.toggle('!bg-[#FFE3D3]'); if (document.body.classList.contains('cz-odak')) sec(cur); }
  });
  document.addEventListener('input', e => {
    const a = e.target.closest('[data-acik]'); if (!a) return;
    const i = Number(a.dataset.acik);
    if (st.bitti) return;
    const v = a.value.trim();
    if (v) st.cev[i] = v; else delete st.cev[i];
    cur = i;
    clearTimeout(a._t); a._t = setTimeout(() => {
      // diğer görünümleri güncelle ama yazılan kutunun odağını bozma
      const odak = document.activeElement;
      const yer = odak?.dataset?.acik != null ? [odak.closest('[data-optik]') ? 'optik' : odak.closest('[data-curans]') ? 'cur' : 'zoom', odak.selectionStart] : null;
      ciz();
      if (zoom.open) { const inp = zoom.el.querySelector('[data-acik]'); if (inp && inp !== odak) inp.value = v; }
      if (yer) {
        const yeni = yer[0] === 'optik' ? document.querySelector(`[data-optik] [data-acik="${i}"]`) : yer[0] === 'cur' ? document.querySelector('[data-curans] [data-acik]') : null;
        if (yeni) { yeni.focus(); try { yeni.setSelectionRange(yer[1], yer[1]); } catch {} }
      }
    }, 450);
  });
  document.addEventListener('keydown', e => {
    if (/input|textarea|select/i.test(document.activeElement?.tagName || '')) { if (e.key === 'Enter') { e.preventDefault(); document.activeElement.blur(); sec(cur + 1, { kaydir: !zoom.open }); if (zoom.open) zoomAc(cur); } return; }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); zoom.open ? zoomAc(Math.min(N - 1, zoom.q + 1)) : sec(cur + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); zoom.open ? zoomAc(Math.max(0, zoom.q - 1)) : sec(cur - 1); }
    else if (/^[a-eA-E]$/.test(e.key) && !st.bitti) {
      const q = Q[zoom.open && zoom.q >= 0 ? zoom.q : cur];
      const h = e.key.toUpperCase();
      if (q.tur === 'sik' && harfler(q).includes(h)) isaretle(q.i, h);
    }
  });
  // süre
  let son = Date.now();
  const tick = setInterval(() => {
    const now = Date.now();
    if (!st.bitti && document.visibilityState === 'visible') st.sure += Math.min(5, (now - son) / 1000);
    son = now;
    const el = document.querySelector('[data-time]'); if (el) el.textContent = sureYaz(st.sure);
    if (Math.floor(st.sure) % 5 === 0) kaydet();
  }, 1000);
  window.addEventListener('pagehide', kaydet);

  ciz();
  return { dokun, ciz, N, araclariCiz, durdur: () => clearInterval(tick) };
}

// Öğretmen görünümü: bu testi çözen öğrencilerin sonuçları
export async function ogretmenSonuclari(db, kaynakId, host) {
  try {
    const snap = await getDocs(query(collection(db, 'cozumler'), where('kaynak_id', '==', String(kaynakId))));
    const list = snap.docs.map(d => d.data()).sort((a, b) => (b.net || 0) - (a.net || 0));
    host.innerHTML = `
      <div class="card p-4 mt-4">
        <p class="font-display text-lg font-semibold text-ink mb-2">Öğrenci sonuçları <span class="text-muted text-base">(${list.length})</span></p>
        ${list.length ? `<div class="space-y-1.5 max-h-80 overflow-y-auto">${list.map(r => `
          <div class="flex items-center gap-2 rounded-xl bg-[#FBFAFF] px-3 py-2 text-sm">
            <span class="flex-1 min-w-0 font-extrabold text-ink truncate">${esc(r.student_name || r.student_email)}</span>
            <span class="font-bold text-[#138A6C]">${r.dogru}D</span><span class="font-bold text-[#C2412A]">${r.yanlis}Y</span><span class="font-bold text-muted">${r.bos}B</span>
            <span class="pill t-violet">Net ${fmt(r.net || 0)}</span>
          </div>`).join('')}</div>` : '<p class="text-sm font-semibold text-muted">Henüz bu testi bitiren öğrenci yok.</p>'}
      </div>`;
  } catch (e) {
    host.innerHTML = `<p class="text-xs font-semibold text-muted mt-3">Öğrenci sonuçları okunamadı (Firestore kuralları güncel mi?).</p>`;
  }
}
