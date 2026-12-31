// "Dünyam": öğrenci kazandığı yıldız puanla (YP) kasaba, sahil ve uzay üssü kurar. Ana ekrandaki büyük sahne.
//   const k = mountKasaba({ sahne, cubuk, auth }); k.basla(); k.yp(430); k.avatar(key); k.ciz();
// Kayıt sunucudadır (api/kasaba.js); ekranda önce kurulur, sunucu kabul etmezse geri alınır.
import { DUNYALAR, YAPI, RENKLER, yapiCiz, yapiResim, zeminCiz } from './kasaba-cizim.js';
import { avatarSvg, ozelMi, kodlaAvatar } from './avatar.js';
import { icon } from './ikon.js';
import { getTheme } from './tema.js';
import { fmtYp, yildizSvg } from './puan.js';
import './toast.js';

// api/kasaba.js'deki tablo ile aynı olmalı
export const MALIYET = {
  sera: [15, 30, 60], agacev: [20, 40, 80], degirmen: [30, 60, 110], balon: [35, 70, 130], dolap: [45, 90, 160], sato: [60, 110, 200],
  kumkale: [30, 60, 110], dondurma: [40, 80, 140], gemi: [50, 100, 180], denizalti: [60, 120, 210], kaydirak: [70, 140, 240], fener: [80, 150, 260],
  ayaraba: [50, 100, 180], robot: [60, 120, 210], kubbe: [70, 140, 250], rasathane: [80, 160, 280], roket: [100, 200, 340], istasyon: [120, 230, 400],
};
const SEN = { kasaba: [588, 388], sahil: [628, 392], uzay: [458, 384] };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const CSS = `
  .kg-kaydir { position: absolute; inset: 0; overflow-x: auto; overflow-y: hidden; scrollbar-width: none; overscroll-behavior-x: contain; }
  .kg-kaydir::-webkit-scrollbar { display: none; }
  .kg-svg { display: block; height: 100%; width: 100%; user-select: none; -webkit-user-select: none; }
  .kg-yapi { cursor: pointer; outline: none; -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
  .kg-yapi .kg-dis { transition: transform .18s ease; }
  .kg-yapi:active .kg-dis { transform: scale(.97); }
  .kg-yapi:focus-visible .kg-alan { stroke: #2D2A4A; stroke-width: 3; }
  .kg-hayal { opacity: .56; transition: opacity .18s; }
  @media (hover: hover) { .kg-yapi:hover .kg-dis { transform: scale(1.035); } .kg-yapi:hover .kg-hayal { opacity: .78; } }
  .kg-ic.kur { animation: kgKur .75s cubic-bezier(.25,1.25,.45,1) .25s both; }
  .kg-iskele { animation: kgIskele 1.15s ease both; pointer-events: none; }
  @keyframes kgKur { from { transform: scale(.94, .12); } }
  @keyframes kgIskele { 0% { opacity: 0; } 15%, 65% { opacity: 1; } 100% { opacity: 0; } }
  .kg-puan { position: absolute; top: .85rem; right: .85rem; z-index: 6; display: inline-flex; align-items: center; gap: .45rem; padding: .35rem .85rem .35rem .4rem; border-radius: 99px; background: #fff; color: #2D2A4A; box-shadow: 0 8px 20px -12px rgba(45,42,74,.7); text-align: left; }
  .kg-puan .y { width: 1.9rem; height: 1.9rem; border-radius: 99px; display: grid; place-items: center; color: #fff; background: linear-gradient(135deg, #FFD95A, #FFAE1F); }
  .kg-puan .y svg { width: 1.1rem; height: 1.1rem; }
  .kg-puan b { display: block; font-family: 'Baloo 2', sans-serif; font-size: 1.05rem; line-height: 1; } .kg-puan small { display: block; font-size: .66rem; font-weight: 800; color: #6B6888; line-height: 1.2; }
  .kg-cubuk .kg-puan { display: none; }
  .kg-kilit { position: absolute; left: 50%; top: 50%; z-index: 5; transform: translate(-50%, -50%); width: max-content; max-width: min(20rem, calc(100% - 2rem)); display: flex; align-items: center; gap: .7rem; padding: .75rem 1.1rem .75rem .8rem; border-radius: 1.3rem; background: #fff; color: #2D2A4A; font-weight: 700; font-size: .85rem; line-height: 1.35; box-shadow: 0 18px 36px -18px rgba(20,16,50,.8); pointer-events: none; }
  .kg-kilit b { display: block; font-family: 'Baloo 2', sans-serif; font-size: 1.05rem; line-height: 1.2; }
  .kg-cubuk { display: flex; flex-wrap: wrap; align-items: center; gap: .6rem 1rem; padding: .65rem .9rem; background: #fff; }
  .kg-sek { display: flex; gap: .25rem; padding: .25rem; border-radius: 99px; background: var(--shell, #FFF8E8); }
  .kg-sek button { display: inline-flex; align-items: center; gap: .4rem; min-height: 2.5rem; padding: 0 .95rem; border-radius: 99px; font-weight: 800; font-size: .85rem; color: var(--muted, #6B6888); white-space: nowrap; }
  .kg-sek button svg { width: 1rem; height: 1rem; } .kg-sek button:hover { color: #2D2A4A; }
  .kg-sek button[aria-selected="true"] { background: #FFC629; color: #2D2A4A; }
  .kg-sek button:focus-visible, .kg-pen button:focus-visible { outline: 3px solid #2D2A4A; outline-offset: 2px; }
  .kg-iler { flex: 1; min-width: 9rem; display: flex; align-items: center; gap: .65rem; font-size: .8rem; font-weight: 800; color: var(--muted, #6B6888); }
  .kg-iler i { flex: 1; height: .5rem; border-radius: 99px; background: #F6EDD6; overflow: hidden; } .kg-iler i::before { content: ''; display: block; height: 100%; width: var(--o); border-radius: inherit; background: #3CC9A6; transition: width .5s ease; }
  .kg-pen { width: min(31rem, calc(100vw - 1.5rem)); max-height: 92vh; padding: 0; border: 0; border-radius: 1.9rem; background: #fff; color: #2D2A4A; box-shadow: 0 40px 80px -30px rgba(30,24,64,.7); }
  .kg-pen::backdrop { background: rgba(45,42,74,.55); }
  .kg-pen[open] { animation: kgAc .2s ease; } @keyframes kgAc { from { opacity: 0; transform: translateY(10px); } }
  .kg-pen .ic { padding: 1.3rem; } .kg-pen .ust { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 1rem; }
  .kg-pen h3 { font-family: 'Baloo 2', sans-serif; font-weight: 600; font-size: 1.6rem; line-height: 1.1; }
  .kg-pen .kapat { width: 2.75rem; height: 2.75rem; border-radius: 99px; display: grid; place-items: center; color: #6B6888; flex: none; } .kg-pen .kapat:hover { background: #F6F2E6; }
  .kg-as { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .6rem; }
  .kg-as li { list-style: none; text-align: center; font-size: .78rem; font-weight: 800; line-height: 1.25; color: #6B6888; }
  .kg-as .k { position: relative; display: block; border-radius: 1.2rem; background: linear-gradient(#DDF1FF, #EFFAE9); margin-bottom: .45rem; padding: .3rem; border: 3px solid transparent; background-origin: border-box; }
  .kg-as .k.uzay { background-image: linear-gradient(#2A2358, #6A5FA0); } .kg-as .k svg.r { display: block; width: 100%; aspect-ratio: 35 / 36; }
  .kg-as .sira .k { border-color: #FFC629; } .kg-as .sira { color: #2D2A4A; } .kg-as .sonra .k svg.r { opacity: .5; }
  .kg-as .ok { position: absolute; right: .35rem; top: .35rem; width: 1.5rem; height: 1.5rem; border-radius: 99px; display: grid; place-items: center; background: #2BB58F; color: #fff; }
  .kg-boya { display: flex; align-items: center; gap: .3rem; margin-top: 1rem; font-weight: 800; font-size: .85rem; } .kg-boya span { margin-right: .4rem; }
  .kg-boya button { width: 2.5rem; height: 2.5rem; border-radius: 99px; display: grid; place-items: center; } .kg-boya button::before { content: ''; width: 1.65rem; height: 1.65rem; border-radius: 99px; background: var(--b); }
  .kg-boya button[aria-pressed="true"]::before { box-shadow: 0 0 0 3px #fff, 0 0 0 5.5px #2D2A4A; }
  .kg-yap { width: 100%; min-height: 3.4rem; margin-top: 1.1rem; border-radius: 1.2rem; display: flex; align-items: center; justify-content: center; gap: .6rem; font-family: 'Baloo 2', sans-serif; font-weight: 600; font-size: 1.15rem; background: #FFC629; color: #2D2A4A; }
  .kg-yap:hover { background: #FFBA08; } .kg-yap svg { width: 1.15rem; height: 1.15rem; }
  .kg-yap em { font-style: normal; display: inline-flex; align-items: center; gap: .25rem; padding: .1rem .65rem; border-radius: 99px; background: #fff; font-size: 1rem; } .kg-yap em svg { color: #F5A300; }
  .kg-eksik { margin-top: 1.1rem; padding: .85rem 1rem; border-radius: 1.2rem; background: #FFF7DF; font-weight: 700; font-size: .9rem; line-height: 1.4; } .kg-eksik i { display: block; height: .55rem; margin: .55rem 0 .65rem; border-radius: 99px; background: #F6E6B8; overflow: hidden; } .kg-eksik i::before { content: ''; display: block; height: 100%; width: var(--o); background: #FFC629; border-radius: inherit; }
  .kg-eksik a { color: #B5500B; font-weight: 800; text-decoration: underline; text-underline-offset: 3px; }
  .kg-not { margin-top: .8rem; text-align: center; font-size: .78rem; font-weight: 700; color: #6B6888; }
  @media (max-width: 767px) { .kg-svg { width: auto; aspect-ratio: 1000 / 400; } .kg-sek { width: 100%; } .kg-sek button { flex: 1; justify-content: center; padding: 0 .4rem; } .kg-kaydir ~ .kg-puan { display: none; } .kg-cubuk .kg-puan { display: inline-flex; position: static; padding: 0; box-shadow: none; } }
  @media (prefers-reduced-motion: reduce) { .kg-ic.kur, .kg-iskele, .kg-pen[open] { animation: none; } .kg-iskele { display: none; } }`;

export function mountKasaba({ sahne, cubuk, auth }) {
  if (!document.getElementById('kg-css')) { const s = document.createElement('style'); s.id = 'kg-css'; s.textContent = CSS; document.head.appendChild(s); }
  let v = { b: {}, r: {} }, yp = null, hazir = false, avatar = null, anahtar = '', secili = 'kasaba', kuyruk = Promise.resolve(), bekleyen = 0;
  sahne.innerHTML = '<div class="kg-kaydir"></div><a href="#profil" class="kg-puan" title="Yıldız puan nasıl kazanılır?"></a><div data-kilit></div>';
  const kaydir = sahne.querySelector('.kg-kaydir'), puanEl = sahne.querySelector('.kg-puan'), kilitEl = sahne.querySelector('[data-kilit]');
  const pen = document.createElement('dialog'); pen.className = 'kg-pen'; pen.setAttribute('aria-labelledby', 'kg-ad'); document.body.appendChild(pen);

  const sakla = () => { try { localStorage.setItem(anahtar, JSON.stringify(v)); } catch { /* gizli sekme */ } };
  const asama = id => v.b[id] || 0;
  const renk = id => v.r[id] ?? YAPI[id].renk;
  const harcanan = () => Object.keys(v.b).reduce((t, id) => t + (MALIYET[id] || []).slice(0, v.b[id]).reduce((a, b) => a + b, 0), 0);
  const bakiye = () => Math.max(0, (yp || 0) - harcanan());
  const toplam = d => d.yapilar.reduce((t, y) => t + asama(y.id), 0);
  const kalan = i => i ? Math.max(0, DUNYALAR[i].gerek - toplam(DUNYALAR[i - 1])) : 0;
  const sira = () => DUNYALAR.findIndex(d => d.id === secili);

  async function iste(govde) {
    const token = await auth.currentUser?.getIdToken();
    let res;
    try { res = await fetch('/api/kasaba', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify(govde) }); }
    catch { throw new Error('Bağlantı kurulamadı. İnternetini kontrol et.'); }
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.message || 'İşlem yapılamadı. Biraz sonra tekrar dene.');
    return { b: d.b || {}, r: d.r || {} };
  }
  async function oku() {
    try { const d = await iste({ islem: 'oku' }); if (!bekleyen) v = d; hazir = true; sakla(); ciz(); if (pen.open) pencere(pen.dataset.id); }
    catch (e) { console.warn('Dünya okunamadı', e.message); }
  }
  // İstekler sırayla gider; hata olursa sunucudaki gerçek durum geri yüklenir
  function gonder(govde) {
    bekleyen++;
    kuyruk = kuyruk.then(() => iste(govde)).then(d => { bekleyen--; if (!bekleyen) { v = d; sakla(); } })
      .catch(async e => { bekleyen--; window.showToast?.(e.message); hazir = false; await oku(); });
  }

  // ---------- sahne ----------
  function yapiHtml(y, kurulan) {
    const n = asama(y.id), [x, yy, k] = y.yer, kilitli = kalan(sira()) > 0, fiyat = MALIYET[y.id][n];
    const alinir = !kilitli && hazir && fiyat && bakiye() >= fiyat, orta = y.id === 'istasyon' ? -46 : 0;
    const etiket = n ? `${y.ad}, ${n}. aşama${fiyat ? '' : ', tamamlandı'}` : `${y.ad}, henüz kurulmadı, ${fiyat} puan`;
    const g = String(fiyat || '').length * 8 + 30;
    const fiyatEt = !n && !kilitli ? `<g transform="translate(0 ${orta - 34 / k}) scale(${(1.12 / k).toFixed(3)})"><rect x="${-g / 2}" y="-13" width="${g}" height="26" rx="13" fill="${alinir ? '#FFC629' : '#fff'}"/><path transform="translate(${-g / 2 + 5} -8) scale(.66)" d="M12 2.6l2.850 5.900 6.450.900-4.700 4.500 1.150 6.400L12 17.200l-5.750 3.100 1.150-6.400-4.700-4.500 6.450-.900z" fill="${alinir ? '#2D2A4A' : '#F5A300'}"/><text x="${-g / 2 + 21}" y="4.800" font-size="13" font-weight="800" font-family="'Plus Jakarta Sans', sans-serif" fill="#2D2A4A">${fiyat}</text></g>` : '';
    // Kurulmuş ve puanı yeten yapıda "geliştirilebilir" oku
    const ok = n && alinir ? `<g transform="translate(${46} ${orta - 14}) scale(${(1 / k).toFixed(3)})"><circle r="12" fill="#FFC629" stroke="#fff" stroke-width="2.500"/><path d="M0 5 V-5 M-4.500 -.8 L0 -5.300 L4.500 -.8" fill="none" stroke="#2D2A4A" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/></g>` : '';
    const ic = n ? `<g class="kg-ic${kurulan ? ' kur' : ''}">${yapiCiz(y.id, n, renk(y.id), getTheme())}</g>`
      : `${orta ? '' : `<ellipse cx="0" cy="0" rx="54" ry="11" fill="#fff" opacity=".28"/><ellipse cx="0" cy="0" rx="54" ry="11" fill="none" stroke="${secili === 'kasaba' && getTheme() === 'kis' ? '#8FB0DC' : '#fff'}" stroke-width="2.400" stroke-dasharray="7 6"/>`}<g class="kg-hayal" filter="url(#kg-hayal)">${yapiCiz(y.id, 2, renk(y.id), getTheme())}</g>`;
    const iskele = kurulan ? `<g class="kg-iskele" fill="none" stroke="#C98F63" stroke-width="4" stroke-linecap="round"><path d="M-54 2 V-112 M-18 2 V-112 M18 2 V-112 M54 2 V-112"/><path d="M-60 -36 H60 M-60 -74 H60 M-60 -110 H60" stroke="#A9714B" stroke-width="5"/><path d="M-54 0 L-18 -36 M18 0 L54 -36 M-18 -36 L18 -74 M18 -74 L54 -110 M-54 -74 L-18 -110" stroke-width="2.600"/></g>` : '';
    return `<g class="kg-yapi" data-id="${y.id}" tabindex="0" role="button" aria-label="${esc(etiket)}" transform="translate(${x} ${yy}) scale(${k})"><rect class="kg-alan" x="-62" y="${orta ? -96 : -128}" width="124" height="${orta ? 96 : 136}" rx="14" fill="transparent"/><g class="kg-dis">${ic}</g>${iskele}${fiyatEt}${ok}</g>`;
  }
  function senHtml() {
    const kim = ozelMi(avatar) ? avatar : kodlaAvatar({ ten: 1, sacRenk: 1 });
    const [x, y] = SEN[secili], h = 84, w = h * 106 / 190;
    const kask = secili === 'uzay' ? `<circle cx="0" cy="${-h + 24}" r="21" fill="#BFE8FF" opacity=".34"/><circle cx="0" cy="${-h + 24}" r="21" fill="none" stroke="#fff" stroke-width="2.600"/><path d="M-14 ${-h + 18} q3 -8 10 -10" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/>` : '';
    return `<g transform="translate(${x} ${y})" pointer-events="none"><ellipse cx="0" cy="0" rx="19" ry="4" fill="#1E1838" opacity=".18"/>${avatarSvg(kim, { arkaplan: false, tamBoy: true }).replace('<svg ', `<svg x="${-w / 2}" y="${-h}" width="${w}" height="${h}" overflow="visible" `)}${kask}</g>`;
  }
  function ciz(kurulan = '') {
    const i = sira(), d = DUNYALAR[i];
    const ogeler = d.yapilar.map(y => [y.yer[1], yapiHtml(y, y.id === kurulan)]);
    ogeler.push([SEN[secili][1], senHtml()]);
    const odak = document.activeElement?.closest?.('.kg-yapi')?.dataset.id;
    kaydir.innerHTML = `<svg class="kg-svg" viewBox="0 0 1000 400" preserveAspectRatio="xMidYMax slice" role="group" aria-label="${esc(d.ad)}">${zeminCiz(d.id, getTheme())}${ogeler.sort((a, b) => a[0] - b[0]).map(o => o[1]).join('')}</svg>`;
    if (odak) kaydir.querySelector(`[data-id="${odak}"]`)?.focus({ preventScroll: true });
    const kl = kalan(i);
    kilitEl.innerHTML = kl ? `<div class="kg-kilit"><span class="tile t-sun w-11 h-11 shrink-0">${icon('lock', 'w-5 h-5')}</span><span><b>${esc(d.ad)} henüz kapalı</b>${esc(DUNYALAR[i - 1].ad)} bölümünde ${kl} aşama daha kurunca açılır.</span></div>` : '';
    const t = toplam(d), enc = d.yapilar.length * 3;
    cubuk.className = 'kg-cubuk';
    cubuk.innerHTML = `<div class="kg-sek" role="tablist" aria-label="Dünyalar">${DUNYALAR.map((w, j) => `<button type="button" role="tab" data-dunya="${w.id}" aria-selected="${w.id === secili}">${icon(kalan(j) ? 'lock' : w.ikon, 'w-4 h-4', 2.4)}${esc(w.ad)}</button>`).join('')}</div>
      <div class="kg-iler" style="--o:${Math.round(t / enc * 100)}%">${t || kl ? `<i></i><span>${t}/${enc} aşama</span>` : '<span>Bir yapı seç, kazandığın puanla inşa et.</span>'}</div><a href="#profil" class="kg-puan" title="Yıldız puan nasıl kazanılır?"></a>`;
    puanCiz();
  }
  function puanCiz() {
    const h = `<span class="y">${yildizSvg()}</span><span><b>${yp == null ? '…' : fmtYp(bakiye())} YP</b><small>harcanabilir</small></span>`;
    [puanEl, cubuk.querySelector('.kg-puan')].forEach(e => { if (e) e.innerHTML = h; });
  }

  // ---------- pencere ----------
  function pencere(id) {
    const y = YAPI[id], n = asama(id), fiyat = MALIYET[id][n], di = DUNYALAR.findIndex(d => d.id === y.dunya), kl = kalan(di), bk = bakiye(), tema = getTheme();
    pen.dataset.id = id;
    let alt;
    if (kl) alt = `<div class="kg-eksik">${esc(DUNYALAR[di - 1].ad)} bölümünde ${kl} aşama daha kurunca burada inşaata başlayabilirsin.</div>`;
    else if (!fiyat) alt = '<p class="kg-not" style="font-size:.95rem">Bu yapının bütün aşamaları tamam.</p>';
    else if (yp == null || !hazir) alt = '<button type="button" class="kg-yap" disabled style="opacity:.6">Yükleniyor...</button>';
    else if (bk < fiyat) alt = `<div class="kg-eksik" style="--o:${Math.round(bk / fiyat * 100)}%">${fiyat - bk} YP daha kazanınca ${n ? 'geliştirebilirsin' : 'kurabilirsin'}.<i></i><a href="#profil" data-kapat>Nasıl puan kazanırım?</a></div>`;
    else alt = `<button type="button" class="kg-yap" data-kur>${n ? 'Geliştir' : 'İnşa et'}<em>${yildizSvg()}${fiyat}</em></button><p class="kg-not">Harcadığın puan seviyeni ve liderlik sıranı düşürmez.</p>`;
    pen.innerHTML = `<div class="ic"><div class="ust"><h3 id="kg-ad">${esc(y.ad)}</h3><button type="button" class="kapat" data-kapat aria-label="Kapat">${icon('x', 'w-5 h-5', 2.4)}</button></div>
      <ol class="kg-as">${y.asama.map((ad, i) => `<li class="${i < n ? 'bitti' : i === n ? 'sira' : 'sonra'}"><span class="k ${y.dunya}">${yapiResim(id, i + 1, renk(id), tema, 'r')}${i < n ? `<span class="ok">${icon('check', 'w-3.5 h-3.5', 3.5)}</span>` : ''}</span>${esc(ad)}</li>`).join('')}</ol>
      ${n ? `<div class="kg-boya" role="group" aria-label="Renk"><span>Rengi</span>${RENKLER.map((r, i) => `<button type="button" data-renk="${i}" aria-pressed="${i === renk(id)}" aria-label="${['Mercan', 'Sarı', 'Yeşil', 'Mavi', 'Mor', 'Pembe'][i]}" style="--b:${r[0]}"></button>`).join('')}</div>` : ''}${alt}</div>`;
    if (!pen.open) pen.showModal();
    if (!hazir) oku();
  }
  pen.addEventListener('click', e => {
    const id = pen.dataset.id;
    if (e.target === pen || e.target.closest('[data-kapat]')) return pen.close();
    const r = e.target.closest('[data-renk]');
    if (r) {
      if (+r.dataset.renk === renk(id)) return;
      v = { ...v, r: { ...v.r, [id]: +r.dataset.renk } }; sakla(); ciz(); pencere(id);
      pen.querySelector(`[data-renk="${r.dataset.renk}"]`)?.focus();
      gonder({ islem: 'renk', id, renk: +r.dataset.renk });
    } else if (e.target.closest('[data-kur]')) {
      const n = asama(id) + 1;
      if (!hazir || n > 3 || bakiye() < MALIYET[id][n - 1]) return;
      v = { ...v, b: { ...v.b, [id]: n } }; sakla(); pen.close(); ciz(id);
      gonder({ islem: 'kur', id, asama: n });
    }
  });
  const ac = e => { const g = e.target.closest?.('.kg-yapi'); if (g) { e.preventDefault(); pencere(g.dataset.id); } };
  kaydir.addEventListener('click', ac);
  kaydir.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') ac(e); });
  cubuk.addEventListener('click', e => {
    const b = e.target.closest('[data-dunya]'); if (!b) return;
    secili = b.dataset.dunya; ciz(); kaydir.scrollLeft = 0;
    cubuk.querySelector(`[data-dunya="${secili}"]`)?.focus({ preventScroll: true });
  });
  document.addEventListener('tema-degisti', () => ciz());
  ciz();

  return {
    // Giriş yapılınca: önce bu cihazdaki son hâl, ardından sunucudaki kayıt
    basla(key) {
      avatar = key; anahtar = 'kasaba:' + auth.currentUser.uid;
      try { const s = JSON.parse(localStorage.getItem(anahtar)); if (s?.b) v = { b: s.b, r: s.r || {} }; } catch { /* kayıt yok */ }
      for (let i = DUNYALAR.length - 1; i >= 0; i--) if (!kalan(i)) { secili = DUNYALAR[i].id; break; }
      ciz(); oku();
    },
    yp(n) { if (n === yp) return; yp = n; ciz(); if (pen.open) pencere(pen.dataset.id); },
    avatar(key) { if (key !== avatar) { avatar = key; ciz(); } },
  };
}
