// Akıllı planlama: öğrencinin gün gün verdiği çalışma saatlerine, sistemdeki videoları ve kitapları konu sırasıyla yerleştirir.
//   planUret({...}) -> { isler, dk, istenen, icerikBitti, sigmayan }   (saf hesap; ekran yok)
//   akilliAc({...}) -> ayar ve önizleme penceresi
//
// Sıra: konular müfredat sırasıyla; her konuda video, test, çalışma kâğıdı, kitap sayfaları; konu bittikten 3 gün sonra kısa tekrar.
// Konusu belirtilmemiş kitaplar araya serpiştirilir. İzlenmiş / yapılmış içerik ve öğretmenin tarihi gelmemiş dersler konmaz.
// kaynak: 'v:video' · 't:video' (test) · 'p:video:sıra' (PDF) · 'k:kitap:ilk-son' (sayfa) · 'r:konu' (tekrar); bölünenlerin ara parçası '#1' ile biter
import { icon } from './ikon.js';
import { videoKonusu, videoDersi, VIDEO_DERSLERI } from './konular.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const iki = n => String(n).padStart(2, '0');
const isoOf = d => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
const tarihOf = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const ekle = (s, n) => { const d = tarihOf(s); d.setDate(d.getDate() + n); return isoOf(d); };
const hg = s => (tarihOf(s).getDay() + 6) % 7;
const dk = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const saatYaz = m => `${iki(Math.floor(m / 60))}:${iki(m % 60)}`;
const besle = n => Math.max(10, Math.ceil(n / 5) * 5);
export const sureYaz = m => m >= 60 ? `${Math.floor(m / 60)} sa${m % 60 ? ` ${m % 60} dk` : ''}` : `${m} dk`;
export const yeniId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), n => (n % 36).toString(36)).join('');

const BLOK = 50, MOLA = 10, SAYFA_DK = 5, TEKRAR_GUN = 3, EN_COK = 380, SON_SAAT = 23 * 60;

function videoDk(v) {   // tahmini süre: kayıtlı süre, yoksa son bölümün başı + 5 dk, yoksa 25 dk
  const son = Math.max(0, ...(v.bolumler || []).map(b => Number(b.zaman) || 0));
  return v.sure > 0 ? v.sure / 60 : son ? son / 60 + 5 : 25;
}
export const kitapUygun = k => Number(k.sayfa) > 0;

export function planUret({ bas, gunSayisi, saatler, basla, simdi = 0, videolar, ilerleme, kitaplar, konular, ilkKonu = '', isler }) {
  // Yerinde kalacak işler: öğrencinin kendi ekledikleri, elle taşıdıkları ve yapılmış olanlar
  const kalan = isler.filter(x => !(x.oto && !x.tamam?.length && x.tarih >= bas));
  const var_ = new Set(kalan.filter(x => x.kaynak && (x.tamam?.length || x.tarih >= bas)).map(x => x.kaynak));
  const okunan = id => { const s = new Set(); var_.forEach(k => { const m = k.startsWith(`k:${id}:`) && k.match(/:(\d+)-(\d+)$/); if (m) for (let i = +m[1]; i <= +m[2]; i++) s.add(i); }); return s; };

  const zaman = v => v.tarih || (v.createdAt?.toMillis ? new Date(v.createdAt.toMillis()).toISOString().slice(0, 10) : '9999');
  const sirali = [...videolar].sort((a, b) => zaman(a).localeCompare(zaman(b)) || a.id.localeCompare(b.id));
  const videoIsleri = v => {
    const p = ilerleme(v.id) || {}, l = [], ek = { enErken: v.tarih || '', ders: VIDEO_DERSLERI.find(d => d.id === videoDersi(v)).ad }, ad = v.title || 'Ders videosu', iz = p.izleme_yuzde || 0;
    if (iz < 90 && !var_.has('v:' + v.id)) l.push({ ...ek, kaynak: 'v:' + v.id, tur: 'ders', baslik: ad, sure: besle(videoDk(v) * (1 - iz / 100) * 1.2) });
    const n = (v.test || []).length;
    if (n && !p.test_toplam && !var_.has('t:' + v.id)) l.push({ ...ek, kaynak: 't:' + v.id, tur: 'soru', baslik: `Konu testi: ${ad}`, sure: Math.min(50, besle(n * 2)) });
    (v.pdfler || []).forEach((d, i) => { const k = `p:${v.id}:${i}`; if (!var_.has(k)) l.push({ ...ek, kaynak: k, tur: 'soru', baslik: d.ad || 'Çalışma kâğıdı', sure: 30 }); });
    return l;
  };
  // Kitap sayfaları: okunmamış ardışık aralıklar
  const sayfalar = (k, b, s) => { const o = okunan(k.id), l = []; for (let i = b; i <= s; i++) if (!o.has(i)) { const y = l[l.length - 1]; if (y && y.s === i - 1) y.s = i; else l.push({ kitap: k, b: i, s: i, tur: 'soru', ders: 'Matematik', enErken: '' }); } return l; };
  const uygun = kitaplar.filter(kitapUygun), sinirlar = new Map();
  uygun.forEach(k => { const l = Object.entries(k.konuSayfa || {}).map(([id, b]) => ({ id, b: Number(b) })).filter(x => x.b > 0 && x.b <= k.sayfa && konular.some(y => y.id === x.id)).sort((a, b) => a.b - b.b); if (l.length) sinirlar.set(k.id, l.map((x, i) => ({ ...x, s: i + 1 < l.length ? Math.max(x.b, l[i + 1].b - 1) : Number(k.sayfa) }))); });

  const konuVideo = new Map(konular.map(k => [k.id, []])), konusuz = [];
  sirali.forEach(v => { const k = videoKonusu(v, konular); k ? konuVideo.get(k.id).push(v) : konusuz.push(v); });
  const bi = Math.max(0, konular.findIndex(k => k.id === ilkKonu)), A = [];
  konular.slice(bi).forEach(k => {
    const l = [...konuVideo.get(k.id).flatMap(videoIsleri), ...uygun.flatMap(kt => (sinirlar.get(kt.id) || []).filter(x => x.id === k.id).flatMap(x => sayfalar(kt, x.b, x.s)))];
    l.forEach(x => { x.konu = k; }); A.push(...l);
  });
  A.push(...konusuz.flatMap(videoIsleri));
  const B = uygun.filter(k => !sinirlar.has(k.id)).flatMap(k => sayfalar(k, 1, Number(k.sayfa)));

  const cikti = [], tekrarlar = []; let toplam = 0, istenen = 0, sayac = 0, sigmayan = false;
  for (let g = 0; g < gunSayisi && cikti.length < EN_COK; g++) {
    const t = ekle(bas, g), bugunMu = g === 0;
    const vardir = x => t >= x.tarih && !(x.son && t > x.son) && !x.haric?.includes(t) && (x.tekrar === 'gun' || (x.tekrar === 'haftaici' && hg(t) < 5) || (x.tekrar === 'hafta' && hg(t) === hg(x.tarih)) || t === x.tarih);
    const bugunku = kalan.filter(x => x.bas && vardir(x)), sureOf = x => x.bit ? dk(x.bit) - dk(x.bas) : 45;
    const dolu = bugunku.map(x => [dk(x.bas), dk(x.bas) + sureOf(x)]).sort((a, b) => a[0] - b[0]);
    const hedef = Math.round((saatler[hg(t)] || 0) * 60); if (!hedef) continue;
    istenen += hedef;
    let kaldi = hedef - bugunku.filter(x => x.kaynak).reduce((a, x) => a + sureOf(x), 0);
    let im = dk(hg(t) < 5 ? basla.ici : basla.sonu); if (bugunMu) im = Math.max(im, Math.ceil(simdi / 15) * 15);
    while (kaldi >= 10 && cikti.length < EN_COK) {
      const ti = tekrarlar.findIndex(x => x.enErken <= t), ai = A.findIndex(x => !x.enErken || x.enErken <= t);
      let liste, i;
      if (ti >= 0) { liste = tekrarlar; i = ti; }
      else if (B.length && (ai < 0 || sayac >= 2)) { liste = B; i = 0; }
      else if (ai >= 0) { liste = A; i = ai; }
      else break;
      const x = liste[i]; let is, bitti = true;
      if (x.kitap) {
        const n = Math.max(1, Math.min(x.s - x.b + 1, Math.floor(Math.min(BLOK, kaldi) / SAYFA_DK)));
        is = { kaynak: `k:${x.kitap.id}:${x.b}-${x.b + n - 1}`, baslik: `${x.kitap.title}, s. ${x.b}${n > 1 ? `-${x.b + n - 1}` : ''}`, sure: Math.max(10, n * SAYFA_DK) };
        if (x.b + n - 1 < x.s) { is.sonraki = { ...x, b: x.b + n }; bitti = false; }
      } else {
        const sinir = Math.min(kaldi, BLOK);
        if (x.sure <= sinir + 10) is = { kaynak: x.kaynak, baslik: x.baslik + (x.parca ? ` (${x.parca + 1}. bölüm)` : ''), sure: x.sure };
        else if (sinir >= 15) { const pr = (x.parca || 0) + 1; is = { kaynak: `${x.kaynak}#${pr}`, baslik: `${x.baslik} (${pr}. bölüm)`, sure: sinir, sonraki: { ...x, parca: pr, sure: Math.max(10, x.sure - sinir) } }; bitti = false; }
        else break;
      }
      let b = im; for (const [d0, d1] of dolu) if (b < d1 && b + is.sure > d0) b = d1 + (d1 % 5 ? 5 - d1 % 5 : 0);
      if (b + is.sure > SON_SAAT) { sigmayan = true; break; }
      if (bitti) liste.splice(i, 1); else liste[i] = is.sonraki;
      cikti.push({ id: yeniId(), tur: x.tur, baslik: is.baslik.slice(0, 80), ders: x.ders || '', tarih: t, bas: saatYaz(b), bit: saatYaz(b + is.sure), tekrar: 'yok', son: '', not: '', kaynak: is.kaynak, oto: true, tamam: [], haric: [] });
      im = b + is.sure + MOLA; kaldi -= is.sure; toplam += is.sure;
      sayac = liste === B ? 0 : liste === A ? sayac + 1 : sayac;
      // Konunun son işi de kondu: birkaç gün sonraya kısa tekrar
      if (liste === A && bitti && x.konu && !A.some(y => y.konu?.id === x.konu.id) && !var_.has('r:' + x.konu.id))
        tekrarlar.push({ kaynak: 'r:' + x.konu.id, tur: 'tekrar', ders: 'Matematik', baslik: `Tekrar: ${x.konu.ad}`, sure: 20, enErken: ekle(t, TEKRAR_GUN) });
    }
  }
  return { isler: cikti, dk: toplam, istenen, icerikBitti: !A.length && !B.length, sigmayan };
}

// ---------------------------------------------------------------- pencere
const GUNLER = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const KEY = 'omerhocam-akilli-plan';
const CSS = `
  .ak { width: min(560px, calc(100vw - 1rem)); max-height: 92dvh; padding: 0; border: 0; border-radius: 1.8rem; background: #fff; color: var(--ink); overflow: hidden; box-shadow: 0 30px 70px -25px rgba(45,42,74,.55); } .ak::backdrop { background: rgba(45,42,74,.45); backdrop-filter: blur(4px); }
  .ak-ic { display: flex; flex-direction: column; max-height: 92dvh; } .ak-bas { display: flex; align-items: flex-start; gap: .75rem; padding: 1.15rem 1.25rem .9rem; }
  .ak-bas h2 { flex: 1; font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: 1.4rem; line-height: 1.2; } .ak-bas p { font-size: .85rem; font-weight: 600; color: #6B6888; margin-top: .15rem; font-family: 'Plus Jakarta Sans', sans-serif; line-height: 1.45; }
  .ak-bas button { width: 2.5rem; height: 2.5rem; border-radius: 9999px; background: #FAF4E6; display: grid; place-items: center; flex-shrink: 0; }
  .ak-g { flex: 1; min-height: 0; overflow-y: auto; padding: 0 1.25rem 1.1rem; } .ak-son { display: flex; gap: .6rem; padding: .9rem 1.25rem; border-top: 1.5px solid #F5EDDB; } .ak-son .btn-primary { flex: 1; } .ak-son .btn:disabled { opacity: .5; }
  .ak .et { display: block; font-size: .85rem; font-weight: 800; margin: 1.1rem 0 .5rem; } .ak .et:first-child { margin-top: 0; } .ak .et small { font-weight: 700; color: #6B6888; font-size: .8rem; }
  .ak-iki { display: grid; grid-template-columns: 1fr 1fr; gap: .5rem; } .ak-sec { padding: .8rem; border-radius: 1.1rem; background: #FAF4E6; font-weight: 800; font-size: .95rem; text-align: center; } .ak-sec small { display: block; font-size: .76rem; font-weight: 700; color: #6B6888; } .ak-sec[aria-pressed=true] { background: var(--primary); color: var(--on, #2D2A4A); } .ak-sec[aria-pressed=true] small { color: #fff; }
  .ak-gun { display: flex; align-items: center; gap: .5rem; padding: .35rem .4rem .35rem .95rem; border-radius: 1rem; background: #FDFBF4; font-weight: 800; font-size: .92rem; } .ak-gun + .ak-gun { margin-top: .35rem; } .ak-gun span { flex: 1; } .ak-gun output { min-width: 5.4rem; text-align: center; color: var(--vurgu, #B5500B); } .ak-gun.bos output { color: #6B6888; }
  .ak-gun button { width: 2.6rem; height: 2.6rem; border-radius: .85rem; background: #fff; color: var(--vurgu, #B5500B); font-size: 1.35rem; font-weight: 800; line-height: 1; box-shadow: 0 3px 8px -5px rgba(45,42,74,.5); } .ak-gun button:disabled { opacity: .4; }
  .ak-saat label { font-size: .8rem; font-weight: 800; color: #6B6888; } .ak-saat input { margin-top: .25rem; }
  .ak-bilgi { margin-top: 1rem; padding: .8rem 1rem; border-radius: 1.1rem; background: #FFF1C7; color: #43359F; font-size: .86rem; font-weight: 700; line-height: 1.5; } .ak-bilgi.uyari { background: #FFF5DA; color: #6E4E00; }
  .ak-o h3 { font-weight: 800; font-size: .92rem; margin: 1rem 0 .4rem; display: flex; justify-content: space-between; } .ak-o h3 small { font-weight: 700; color: #6B6888; font-size: .8rem; }
  .ak-o li { display: flex; gap: .75rem; padding: .55rem .8rem; border-radius: .9rem; background: var(--z); color: var(--y); font-size: .87rem; font-weight: 800; margin-top: .3rem; line-height: 1.35; } .ak-o li span { flex-shrink: 0; width: 5.8rem; font-weight: 700; font-size: .8rem; padding-top: .08rem; } .ak-o li b { min-width: 0; overflow-wrap: anywhere; }
  .ak-kaldir { display: block; margin: 1rem auto 0; font-size: .85rem; font-weight: 800; color: #B3331F; text-decoration: underline; text-underline-offset: 3px; padding: .4rem; }
  .ak button:focus-visible { outline: 3px solid #FFB400; outline-offset: 2px; }`;

// uygula(isler, bas): takvime yazar (isler boşsa akıllı planı kaldırır)
export function akilliAc({ videolar, ilerleme, kitaplar, konular, isler, renkOf, uygula }) {
  if (!document.getElementById('ak-css')) { const s = document.createElement('style'); s.id = 'ak-css'; s.textContent = CSS; document.head.appendChild(s); }
  let a = { sure: 7, saatler: [2, 2, 2, 2, 2, 3, 3], ici: '17:00', sonu: '10:00' };
  try { const k = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(k?.saatler) && k.saatler.length === 7) a = { ...a, ...k, saatler: k.saatler.map(n => Math.min(10, Math.max(0, Number(n) || 0))) }; } catch { /* kayıt yok */ }
  let ilkKonu = '', sonuc = null;
  const bas = isoOf(new Date()), d = document.createElement('dialog'); d.className = 'ak pl-yan'; d.setAttribute('aria-label', 'Akıllı planlama');
  document.body.appendChild(d); d.addEventListener('close', () => d.remove());
  const kitapli = kitaplar.filter(kitapUygun), dolu = konular.filter(k => videolar.some(v => videoKonusu(v, konular)?.id === k.id) || kitapli.some(b => b.konuSayfa?.[k.id]));
  const eskiPlan = isler.some(x => x.oto && !x.tamam?.length && x.tarih >= bas);
  const cerceve = (b, p, g, s) => { d.innerHTML = `<div class="ak-ic"><div class="ak-bas"><h2>${b}<p>${p}</p></h2><button type="button" data-kapat aria-label="Kapat">${icon('x', 'w-5 h-5', 2.4)}</button></div><div class="ak-g">${g}</div><div class="ak-son">${s}</div></div>`; };
  const saatAd = n => n ? `${String(n).replace('.', ',')} saat` : 'Boş gün';

  function ayarCiz() {
    const top = d.querySelector('.ak-g')?.scrollTop || 0, t = a.saatler.reduce((x, y) => x + y, 0), icerik = videolar.length || kitapli.length;
    cerceve('Akıllı planlama', 'Hangi gün ne kadar çalışacağını yaz, videoları ve kitapları senin için takvime yerleştirelim.', `
      <span class="et">Ne kadarlık plan?</span><div class="ak-iki">${[[7, 'Haftalık', 'Bugünden başlayarak 7 gün'], [30, 'Aylık', 'Bugünden başlayarak 30 gün']].map(([n, ad, alt]) => `<button type="button" class="ak-sec" data-sure="${n}" aria-pressed="${a.sure === n}">${ad}<small>${alt}</small></button>`).join('')}</div>
      <span class="et">Günde kaç saat çalışacaksın? <small>Haftada toplam ${saatAd(t).replace('Boş gün', '0 saat')}</small></span>
      ${GUNLER.map((g, i) => `<div class="ak-gun ${a.saatler[i] ? '' : 'bos'}"><span>${g}</span><button type="button" data-az="${i}" aria-label="${g} yarım saat azalt" ${a.saatler[i] <= 0 ? 'disabled' : ''}>−</button><output aria-live="polite">${saatAd(a.saatler[i])}</output><button type="button" data-cok="${i}" aria-label="${g} yarım saat artır" ${a.saatler[i] >= 10 ? 'disabled' : ''}>+</button></div>`).join('')}
      <span class="et">Çalışmaya kaçta başlarsın?</span><div class="ak-iki ak-saat"><label>Hafta içi<input type="time" class="field" name="ici" value="${a.ici}"></label><label>Hafta sonu<input type="time" class="field" name="sonu" value="${a.sonu}"></label></div>
      ${dolu.length ? `<label class="et" for="ak-konu">Hangi konudan başlayalım?</label><select id="ak-konu" class="field"><option value="">Kaldığım yerden</option>${dolu.map(k => `<option value="${esc(k.id)}" ${k.id === ilkKonu ? 'selected' : ''}>${esc(k.ad)}</option>`).join('')}</select>` : ''}
      <p class="ak-bilgi ${icerik ? '' : 'uyari'}">${icerik ? `Planda kullanılacaklar: ${[videolar.length && `${videolar.length} video`, kitapli.length && `${kitapli.length} kitap`].filter(Boolean).join(', ')}. İzlediklerin ve bitirdiklerin tekrar konmaz.` : 'Sınıfın için henüz video ya da kitap eklenmemiş. Öğretmenin ekleyince planını buradan hazırlayabilirsin.'}</p>
      <p class="ak-hata" role="alert" style="color:#B3331F;font-weight:700;font-size:.85rem;margin-top:.6rem"></p>
      ${eskiPlan ? '<button type="button" class="ak-kaldir" data-kaldir>Önceki akıllı planı takvimden kaldır</button>' : ''}`,
      `<button type="button" class="btn btn-primary" data-hazirla ${icerik && t ? '' : 'disabled'}>${icon('wand', 'w-5 h-5', 2.3)}Planımı hazırla</button>`);
    d.querySelector('.ak-g').scrollTop = top;
  }
  function onizle() {
    const gunler = new Map(); sonuc.isler.forEach(x => { if (!gunler.has(x.tarih)) gunler.set(x.tarih, []); gunler.get(x.tarih).push(x); });
    const eksik = sonuc.istenen - sonuc.dk > 60;
    const not = !sonuc.isler.length ? (sonuc.icerikBitti ? 'Sistemdeki bütün videoları ve kitapları bitirmişsin ya da takvimine zaten eklemişsin. Yeni içerik eklenince tekrar dene.' : 'Seçtiğin saatlere yerleşen bir şey bulunamadı. Çalışma süreni artır ya da daha erken bir başlangıç saati seç.')
      : eksik ? (sonuc.sigmayan ? "Bazı günlerde seçtiğin sürenin tamamı saat 23.00'ten önceye sığmadı. Daha erken başlarsan hepsi sığar." : `Sistemdeki içerik ${sureYaz(sonuc.dk)} sürüyor; istediğin sürenin kalanı boş kaldı. Yeni video ve kitap eklenince planını yenileyebilirsin.`) : '';
    cerceve('Planın hazır', sonuc.isler.length ? `${gunler.size} güne ${sonuc.isler.length} çalışma, toplam ${sureYaz(sonuc.dk)}. Aralara 10 dakika mola koyduk.` : 'Eklenecek çalışma çıkmadı.', `
      ${not ? `<p class="ak-bilgi uyari" style="margin-top:0">${not}</p>` : ''}
      ${eskiPlan && sonuc.isler.length ? '<p class="ak-bilgi">Önceki akıllı planın yapmadığın işleri bununla değişir. Kendi eklediklerin, taşıdıkların ve bitirdiklerin kalır.</p>' : ''}
      <div class="ak-o">${[...gunler].map(([t, l]) => { const g = tarihOf(t); return `<h3>${g.getDate()} ${AYLAR[g.getMonth()]} ${GUNLER[hg(t)]}<small>${sureYaz(l.reduce((s, x) => s + dk(x.bit) - dk(x.bas), 0))}</small></h3><ul>${l.map(x => `<li class="${renkOf(x)}"><span>${x.bas} - ${x.bit}</span><b>${esc(x.baslik)}</b></li>`).join('')}</ul>`; }).join('')}</div>`,
      `<button type="button" class="btn btn-ghost" data-geri>Ayarlara dön</button>${sonuc.isler.length ? '<button type="button" class="btn btn-primary" data-uygula>Takvime yerleştir</button>' : ''}`);
  }
  d.addEventListener('change', e => { if (['ici', 'sonu'].includes(e.target.name)) a[e.target.name] = e.target.value; if (e.target.id === 'ak-konu') ilkKonu = e.target.value; });
  d.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
    if ('kapat' in s) return d.close();
    if (s.sure) { a.sure = Number(s.sure); ayarCiz(); return d.querySelector(`[data-sure="${s.sure}"]`).focus(); }
    const yon = 'az' in s ? 'az' : 'cok' in s ? 'cok' : '';
    if (yon) { const i = Number(s[yon]); a.saatler[i] = Math.min(10, Math.max(0, a.saatler[i] + (yon === 'az' ? -.5 : .5))); ayarCiz(); return d.querySelector(`[data-${yon}="${i}"]`).focus({ preventScroll: true }); }
    if ('geri' in s) return ayarCiz();
    if ('kaldir' in s) { uygula([], bas); return d.close(); }
    if ('uygula' in s) { uygula(sonuc.isler, bas); return d.close(); }
    if ('hazirla' in s) {
      if (!a.ici || !a.sonu) { d.querySelector('.ak-hata').textContent = 'Hafta içi ve hafta sonu için başlangıç saati gir.'; return; }
      try { localStorage.setItem(KEY, JSON.stringify(a)); } catch { /* gizli sekme */ }
      const n = new Date();
      sonuc = planUret({ bas, gunSayisi: a.sure, saatler: a.saatler, basla: a, simdi: n.getHours() * 60 + n.getMinutes(), videolar, ilerleme, kitaplar, konular, ilkKonu, isler });
      onizle();
    }
  });
  ayarCiz(); d.showModal();
}
