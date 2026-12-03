// Yönetici: cevap anahtarını hızlı girme aracı (admin-yazililar ve admin-videolar'da kullanılır).
//  1) "PDF'i tara" (ücretsiz): soruların yerini bulur; PDF'in sonunda "Cevap anahtarı" sayfası varsa ya da
//     ayrı cevap anahtarı PDF'i verildiyse cevapları da otomatik okur.
//  1b) Claude / Gemini ile doldur: hazır komutu kendi Claude Pro / Gemini sohbetine yapıştır, gelen JSON'u
//     buraya yapıştır; başlık, sınıf, ders, dönem ve tüm cevaplar tek seferde dolar (API ücreti yok).
//  2) Toplu yapıştır: "ABCDA BCD..." / "1-A 2-C 3) 12" gibi metni yapıştır, tek tıkla dağıt.
//  3) Hızlı tablo: kutuya harf yaz, imleç bir sonraki soruya geçer (açık uçlu cevaplar da yazılabilir).
// Sonuç `veri` nesnesine yazılır: { cevaplar: [...], sik: 4|5, soru_sayisi, sorular: [{n,p,x0,y0,x1,y1,sik}] }
import { icon } from './ikon.js';
import { pdfAc, sorulariBul, anahtarPdfden, anahtarCoz, sikli } from './cozum-ortak.js';
import { DERSLER, driveDownload } from './yazili-ortak.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const CSS = `
  .ak { border-radius: 1.2rem; background: #FBFAFF; border: 1.5px solid #EEEAF7; padding: .9rem; }
  .ak-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(4.6rem, 1fr)); gap: .35rem; }
  .ak-cell { display: flex; align-items: center; gap: .25rem; background: #fff; border-radius: .7rem; padding: .2rem .25rem .2rem .45rem; box-shadow: 0 1px 2px rgba(45,42,74,.06); }
  .ak-cell span { font: 900 .7rem 'Plus Jakarta Sans', sans-serif; color: #A9A5C2; min-width: 1.1rem; }
  .ak-cell input { width: 100%; min-width: 0; height: 1.9rem; border: 0; border-radius: .5rem; background: #F4F2FA; text-align: center; font-weight: 900; color: #2D2A4A; font-size: .85rem; }
  .ak-cell input:focus { outline: 2px solid #6C5CE7; background: #fff; }
  .ak-cell.acik input { background: #FFF6E9; color: #B8650B; }
  .ak-cell.yer span { color: #6C5CE7; }
  .ak-cell.kontrol { background: #FFF1DF; box-shadow: 0 0 0 2px #FFC27A; }
  .ak-spin { width: 1rem; height: 1rem; border-radius: 9999px; border: 2.5px solid currentColor; border-right-color: transparent; display: inline-block; animation: akSpin .8s linear infinite; vertical-align: -3px; margin-right: .35rem; }
  @keyframes akSpin { to { transform: rotate(360deg); } }
  .ak-adim { display: grid; gap: .6rem; }
  .ak-adim li { display: flex; gap: .6rem; align-items: flex-start; font-size: .8rem; font-weight: 700; color: #4A4766; }
  .ak-adim li > b { width: 1.6rem; height: 1.6rem; border-radius: 9999px; display: grid; place-items: center; flex-shrink: 0; background: #EFEBFF; color: #6C5CE7; font-size: .75rem; }
  .ak-st { font-size: .78rem; font-weight: 700; border-radius: .8rem; padding: .5rem .7rem; }`;

// Claude / Gemini sohbetine yapıştırılacak komut (kendi üyeliğinle, ek ücret yok)
export function yzKomut() {
  const siniflar = Object.keys(DERSLER);
  const dersler = [...new Set(Object.values(DERSLER).flat())];
  return `Ekteki PDF bir sınav kâğıdı (yazılı, test ya da çalışma kâğıdı). Dikkatle incele ve SADECE aşağıdaki biçimde bir JSON yaz; başka açıklama ekleme.

{"baslik": "...", "sinif": "...", "ders": "...", "donem": 1, "sinav": 1, "sik": 4, "cevaplar": ["A", "C", "12"], "emin_degilim": [], "konum": [[1, 0.18, 0.45, 0.03, 0.97], [1, 0.45, 0.8, 0.03, 0.97], [2, 0.05, 0.4, 0.03, 0.5]]}

Kurallar:
- baslik: kısa başlık (ör. "Matematik 1. Dönem 1. Yazılı" ya da "Üslü Sayılar Testi"). Okul, öğretmen ve öğrenci adı yazma.
- sinif: şunlardan biri: ${siniflar.join(', ')}. Anlaşılmıyorsa "".
- ders: şunlardan biri: ${dersler.join(', ')}.
- donem: 1 ya da 2. sinav: kaçıncı yazılı olduğu (1, 2 ya da 3). Anlaşılmıyorsa 0.
- sik: çoktan seçmeli sorular kaç şıklıysa (4 ya da 5).
- cevaplar: soru sırasıyla her sorunun cevabı. Alt maddeli (a, b, c) bir soruyu tek soru say.
  - Çoktan seçmeli soru: tek büyük harf ("A", "B", "C", "D" ya da "E").
  - Açık uçlu ve cevabı kısa (sayı, kesir, ifade, tek kelime): onu yaz. Ondalık için virgül kullan ("2,5"), birim yazma. Birden çok doğru yazılış varsa "|" ile ayır ("0,5|1/2").
  - Cevabı uzun açıklama, ispat ya da çizim olan soru: "" yaz.
- Kâğıtta cevap anahtarı varsa cevapları oradan al. Yoksa her soruyu adım adım kendin çöz ve sonucu kontrol et.
- emin_degilim: cevabından emin olmadığın soru numaraları (yoksa boş liste).
- konum: soru sırasıyla her sorunun kâğıttaki yeri: [sayfa, üst, alt, sol, sağ]. Sayfa 1'den başlar; üst/alt/sol/sağ sayfanın yüksekliğine ve genişliğine oranla 0 ile 1 arasındadır (üst = soru numarasının hemen üstü, alt = sorunun son satırının ya da şıklarının altı). Kabaca doğru olması yeterli.`;
}

// Claude / Gemini'nin cevabını çöz: JSON (kod bloğu içinde de olabilir); olmazsa düz cevap listesi
export function yzCoz(metin) {
  const t = String(metin || '').replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a > -1 && b > a) {
    try {
      const j = JSON.parse(t.slice(a, b + 1).replace(/,\s*([}\]])/g, '$1'));
      const cevaplar = (Array.isArray(j.cevaplar) ? j.cevaplar : []).map(v => {
        const x = String(v ?? '').trim().replace(/^([A-Ea-e])\)?$/, (m, h) => h.toUpperCase());
        return x.slice(0, 40);
      });
      if (cevaplar.length) return {
        baslik: String(j.baslik || '').trim().slice(0, 100), sinif: String(j.sinif || '').trim(), ders: String(j.ders || '').trim(),
        donem: [1, 2].includes(Number(j.donem)) ? Number(j.donem) : 0, sinav: [1, 2, 3].includes(Number(j.sinav)) ? Number(j.sinav) : 0,
        sik: Number(j.sik) === 5 ? 5 : 4, cevaplar,
        kontrol: (Array.isArray(j.emin_degilim) ? j.emin_degilim : []).map(Number).filter(n => n >= 1 && n <= cevaplar.length),
        konum: (Array.isArray(j.konum) ? j.konum : []).map((k, i) => {
          if (!Array.isArray(k) || k.length < 3) return null;
          const [p, ust, alt, sol = 0.02, sag = 0.98] = k.map(Number);
          const c = v => Math.min(1, Math.max(0, v));
          if (!(p >= 1) || !(alt > ust)) return null;
          return { n: i + 1, p: Math.round(p), y0: +c(ust - .015).toFixed(4), y1: +c(alt + .015).toFixed(4), x0: +c(sol - .01).toFixed(4), x1: +c(sag + .01).toFixed(4) };
        }).filter(Boolean),
      };
    } catch { /* düz metin olarak dene */ }
  }
  const cevaplar = anahtarCoz(t);
  return cevaplar.length ? { cevaplar, kontrol: [], sik: cevaplar.includes('E') ? 5 : 4 } : null;
}

export function anahtarAraci(host, { veri, driveId, keyId, token, onMeta, onDurum, yzHost }) {
  if (!document.getElementById('ak-styles')) { const s = document.createElement('style'); s.id = 'ak-styles'; s.textContent = CSS; document.head.appendChild(s); }
  veri.cevaplar = Array.isArray(veri.cevaplar) ? veri.cevaplar.map(v => v || '') : [];
  veri.sik ||= 4;
  let n = Math.max(veri.soru_sayisi || 0, veri.cevaplar.length, veri.sorular?.length || 0);

  const yzHtml = `
    <details data-ak-yz class="ak-yz">
      <summary class="cursor-pointer text-sm font-extrabold text-[#2D2A4A] flex items-center gap-2">${icon('sparkles', 'w-4 h-4 text-[#6C5CE7]', 2.5)} Claude ya da Gemini ile doldur <span class="pill t-mint !text-[10px]">kendi üyeliğinle, ücretsiz</span></summary>
      <ol class="ak-adim mt-3">
        <li><b>1</b><div><p>PDF'i bilgisayarına indir.</p><a data-ak-indir target="_blank" rel="noopener" class="btn btn-ghost !py-1.5 !px-3 !text-xs mt-1.5">${icon('download', 'w-4 h-4', 2.4)} PDF'i indir</a></div></li>
        <li><b>2</b><div><p>Komutu kopyala.</p><button type="button" data-ak-kopya class="btn btn-ghost !py-1.5 !px-3 !text-xs mt-1.5">${icon('clipboard-check', 'w-4 h-4', 2.4)} Komutu kopyala</button></div></li>
        <li><b>3</b><div><p>Claude ya da Gemini'de yeni sohbet aç, PDF'i ekle, komutu yapıştırıp gönder.</p>
          <div class="flex flex-wrap gap-1.5 mt-1.5"><a href="https://claude.ai/new" target="_blank" rel="noopener" class="btn btn-ghost !py-1.5 !px-3 !text-xs">Claude'u aç</a><a href="https://gemini.google.com/app" target="_blank" rel="noopener" class="btn btn-ghost !py-1.5 !px-3 !text-xs">Gemini'yi aç</a></div></div></li>
        <li><b>4</b><div class="flex-1"><p>Gelen cevabın tamamını kopyalayıp buraya yapıştır; form kendiliğinden dolar.</p>
          <textarea data-ak-yzin rows="3" class="mt-1.5 w-full rounded-xl border-2 border-[#E3DEFF] bg-white p-2 text-xs font-bold" placeholder='{"baslik": "...", "cevaplar": ["A", "C", ...]}'></textarea></div></li>
      </ol>
    </details>`;

  host.innerHTML = `
    <div class="ak">
      <div class="flex flex-wrap items-center gap-2 mb-2">
        <p class="font-extrabold text-sm text-ink flex items-center gap-1.5 mr-auto">${icon('list-checks', 'w-4 h-4 text-[#6C5CE7]', 2.5)} Optik ve cevap anahtarı</p>
        <button type="button" class="btn btn-ghost !py-2 !px-3 !text-xs" data-ak="tara">${icon('wand', 'w-4 h-4', 2.4)} PDF'i tara</button>
      </div>
      <p class="text-xs font-semibold text-muted mb-3">"PDF'i tara" soruların yerini ve PDF'in içindeki cevap anahtarını bulur. Anahtar yoksa Claude ya da Gemini ile doldurabilir, toplu yapıştırabilir ya da tabloya hızlıca yazabilirsin.</p>
      <div data-ak-st class="hidden ak-st mb-3"></div>
      ${yzHost ? '' : `<div class="mb-3 rounded-2xl bg-white p-3">${yzHtml}</div>`}
      <div class="flex flex-wrap items-end gap-2 mb-3">
        <label class="text-xs font-extrabold text-muted">Soru sayısı
          <input type="number" min="0" max="200" data-ak-n class="block mt-1 w-20 h-9 rounded-xl border-2 border-[#E3DEFF] px-2 font-black text-ink" value="${n || ''}">
        </label>
        <label class="text-xs font-extrabold text-muted">Şık
          <select data-ak-sik class="block mt-1 h-9 rounded-xl border-2 border-[#E3DEFF] px-2 font-black text-ink">
            <option value="4" ${veri.sik !== 5 ? 'selected' : ''}>A-D (4)</option><option value="5" ${veri.sik === 5 ? 'selected' : ''}>A-E (5)</option>
          </select>
        </label>
        <span class="text-xs font-bold text-muted pb-2" data-ak-yer></span>
      </div>
      <details class="mb-3">
        <summary class="cursor-pointer text-xs font-extrabold text-[#6C5CE7]">Toplu yapıştır</summary>
        <textarea data-ak-paste rows="3" class="mt-2 w-full rounded-xl border-2 border-[#E3DEFF] p-2 text-sm font-bold" placeholder="Örnek: ABCDA BCDAB  ya da  1-A 2-C 3-B  ya da  1) 12  2) 3,5"></textarea>
        <button type="button" class="btn btn-primary !py-2 !px-3 !text-xs mt-1" data-ak="uygula">Uygula</button>
      </details>
      <div class="ak-grid" data-ak-grid></div>
      <p class="text-[11px] font-semibold text-muted mt-2">Şıklı soruda harf yaz (imleç ilerler). Açık uçlu soruda cevabı yaz; birden çok doğru cevap için "|" kullan (ör. 0,5|1/2). Boş bırakılan soru puanlanmaz.</p>
    </div>`;
  if (yzHost) yzHost.innerHTML = yzHtml;
  const yz = (yzHost || host).querySelector('[data-ak-yz]');
  const q = s => host.querySelector(s);
  let mesgul = false;

  function durum(t, tur = 'info') {
    const el = q('[data-ak-st]');
    el.className = `ak-st mb-3 ${tur === 'ok' ? 'bg-[#E6F8F1] text-[#138A6C]' : tur === 'err' ? 'bg-[#FFECE8] text-[#C2412A]' : 'bg-[#F1EEFF] text-[#5B4BD6]'}`;
    el.textContent = t;
    if (onDurum) { el.classList.add('hidden'); onDurum(t, tur, mesgul); }
  }
  function ciz() {
    q('[data-ak-n]').value = n || '';
    q('[data-ak-yer]').textContent = veri.sorular?.length ? `${veri.sorular.length} sorunun yeri bulundu` : '';
    q('[data-ak-grid]').innerHTML = Array.from({ length: n }, (_, i) => {
      const v = veri.cevaplar[i] || '';
      const yer = veri.sorular?.some(s => s.n === i + 1);
      const k = veri._ai?.[i] === 'kontrol';
      return `<label class="ak-cell ${v && !sikli(v) ? 'acik' : ''} ${yer ? 'yer' : ''} ${k ? 'kontrol' : ''}" ${k ? 'title="Yapay zekâ bu cevaptan emin değil, kontrol et"' : ''}><span>${i + 1}</span><input data-ak-i="${i}" value="${esc(v)}" maxlength="40" autocomplete="off" aria-label="${i + 1}. soru cevabı"></label>`;
    }).join('');
    veri.soru_sayisi = n;
    veri.cevaplar.length = Math.min(veri.cevaplar.length, n);
  }
  function anahtarKoy(arr, kaynak) {
    if (!arr.length) return false;
    veri.cevaplar = arr.map(v => v || '');
    veri._ai = {};
    n = Math.max(n, arr.length);
    if (arr.includes('E')) { veri.sik = 5; q('[data-ak-sik]').value = '5'; }
    ciz();
    durum(`${kaynak}: ${arr.filter(Boolean).length} cevap okundu.`, 'ok');
    return true;
  }

  // Ücretsiz tarama: PDF metninden soru yerleri + (varsa) cevap anahtarı sayfası
  async function tara({ sadeceYer = false } = {}) {
    const id = driveId();
    if (!id) { durum("Önce PDF'in Drive bağlantısını yapıştır.", 'err'); return null; }
    if (mesgul) return null;
    mesgul = true;
    const btn = q('[data-ak="tara"]'); btn.disabled = true;
    if (!sadeceYer) durum('PDF taranıyor…');
    try {
      const t = await token();
      const r = await sorulariBul(await pdfAc(id, t));
      veri.sorular = r.sorular;
      if (sadeceYer) { ciz(); return r; }
      if (r.sorular.length) n = Math.max(n, r.sorular.length);
      if (r.sik) { veri.sik = r.sik; q('[data-ak-sik]').value = String(r.sik); }
      const msg = r.sorular.length ? `${r.sorular.length} soru bulundu.` : 'Soru numaraları okunamadı (taranmış resim PDF olabilir).';
      let anahtar = r.anahtar.some(Boolean) ? r.anahtar : [];
      let kaynakDan = "PDF'in cevap anahtarı sayfasından";
      const kid = keyId?.();
      if (!anahtar.length && kid) {
        try { anahtar = await anahtarPdfden(await pdfAc(kid, t)); kaynakDan = "Cevap anahtarı PDF'inden"; } catch (err) { console.warn(err); }
      }
      ciz();
      if (anahtar.some(Boolean)) {
        anahtarKoy(anahtar, 'Anahtar');
        durum(`${msg} ${kaynakDan} ${anahtar.filter(Boolean).length} cevap okundu. Kontrol edip kaydedebilirsin.`, 'ok');
      } else {
        durum(`${msg} PDF'te cevap anahtarı yok. "Claude ya da Gemini ile doldur" adımlarını izle ya da cevapları kendin yaz.`, r.sorular.length ? 'info' : 'err');
        yz.open = true;
      }
      return r;
    } catch (err) {
      durum(`PDF okunamadı: ${err.message}`, 'err');
      return null;
    } finally { mesgul = false; btn.disabled = false; onDurum?.(q('[data-ak-st]').textContent, /bg-\[#E6F8F1\]/.test(q('[data-ak-st]').className) ? 'ok' : /FFECE8/.test(q('[data-ak-st]').className) ? 'err' : 'info', false); }
  }

  // Claude / Gemini cevabını uygula
  function yzUygula(metin) {
    const r = yzCoz(metin);
    if (!r) { durum('Yapıştırılan metinden cevap okunamadı. Claude / Gemini\'nin cevabının tamamını kopyaladığından emin ol.', 'err'); return false; }
    veri.cevaplar = r.cevaplar;
    veri._ai = {};
    r.kontrol.forEach(no => { veri._ai[no - 1] = 'kontrol'; });
    veri.sik = r.sik; q('[data-ak-sik]').value = String(r.sik);
    n = r.cevaplar.length;
    ciz();
    const bos = r.cevaplar.filter(v => !v).length;
    durum(`${n} sorunun cevabı yerleşti.${r.kontrol.length ? ` Turuncu ${r.kontrol.length} cevaptan yapay zekâ emin değil, kontrol et.` : ''}${bos ? ` ${bos} soru uzun cevaplı olduğu için puanlanmayacak.` : ''}`, r.kontrol.length ? 'info' : 'ok');
    onMeta?.(r);
    // Öğrenci ekranında soruların yeri: önce PDF metninden, bulunamazsa Claude / Gemini'nin verdiği konumlar
    const konumlar = () => {
      if (veri.sorular?.length || !r.konum?.length) return;
      veri.sorular = r.konum.filter(k => k.n <= n).map(k => ({ ...k, sik: sikli(r.cevaplar[k.n - 1]) ? r.sik : 0 }));
      ciz();
    };
    if (!veri.sorular?.length && driveId()) tara({ sadeceYer: true }).then(konumlar); else konumlar();
    return true;
  }

  yz.addEventListener('click', async e => {
    if (e.target.closest('[data-ak-indir]')) {
      const id = driveId();
      if (!id) { e.preventDefault(); durum("Önce PDF'in Drive bağlantısını yapıştır.", 'err'); return; }
      e.target.closest('a').href = driveDownload(id);
    }
    const k = e.target.closest('[data-ak-kopya]');
    if (k) {
      try { await navigator.clipboard.writeText(yzKomut()); }
      catch { const ta = document.createElement('textarea'); ta.value = yzKomut(); document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
      k.innerHTML = `${icon('check', 'w-4 h-4', 2.6)} Kopyalandı`;
      setTimeout(() => { k.innerHTML = `${icon('clipboard-check', 'w-4 h-4', 2.4)} Komutu kopyala`; }, 2200);
    }
  });
  let yzZaman = null;
  yz.addEventListener('input', e => {
    if (!e.target.matches('[data-ak-yzin]')) return;
    clearTimeout(yzZaman);
    const v = e.target.value;
    if (v.trim()) yzZaman = setTimeout(() => yzUygula(v), 350);
  });

  host.addEventListener('click', async e => {
    const a = e.target.closest('[data-ak]')?.dataset.ak;
    if (a === 'uygula') {
      const arr = anahtarCoz(q('[data-ak-paste]').value);
      if (!anahtarKoy(arr, 'Yapıştırılan metin')) durum('Metinden cevap okunamadı. Örnekteki gibi yazmayı dene.', 'err');
    }
    if (a === 'tara') tara();
  });
  host.addEventListener('input', e => {
    if (e.target.matches('[data-ak-n]')) { n = Math.max(0, Math.min(200, Number(e.target.value) || 0)); const f = document.activeElement; ciz(); f?.focus?.(); return; }
    if (e.target.matches('[data-ak-sik]')) { veri.sik = Number(e.target.value); return; }
    const i = e.target.dataset.akI; if (i == null) return;
    let v = e.target.value.trim();
    // Tek harf yazılınca büyük harfe çevir ve sonraki kutuya geç
    if (/^[a-eA-E]$/.test(v)) {
      v = v.toUpperCase();
      if (HARF_OK(v, veri.sik)) {
        e.target.value = v;
        veri.cevaplar[i] = v;
        if (veri._ai) delete veri._ai[i];
        e.target.closest('.ak-cell').classList.remove('acik', 'ai', 'kontrol');
        const nx = host.querySelector(`[data-ak-i="${Number(i) + 1}"]`);
        if (nx) { nx.focus(); nx.select(); }
        return;
      }
    }
    veri.cevaplar[i] = v;
    if (veri._ai) delete veri._ai[i];
    e.target.closest('.ak-cell').classList.remove('ai', 'kontrol');
    e.target.closest('.ak-cell').classList.toggle('acik', !!v && !sikli(v));
  });
  host.addEventListener('change', e => { if (e.target.matches('[data-ak-sik]')) veri.sik = Number(e.target.value); });
  host.addEventListener('keydown', e => {
    const i = e.target.dataset?.akI; if (i == null) return;
    const go = d => { const el = host.querySelector(`[data-ak-i="${Number(i) + d}"]`); if (el) { e.preventDefault(); el.focus(); el.select(); } };
    if (e.key === 'ArrowRight' && e.target.selectionStart === e.target.value.length) go(1);
    else if (e.key === 'ArrowLeft' && e.target.selectionStart === 0) go(-1);
    else if (e.key === 'Enter') { e.preventDefault(); go(1); }
    else if (e.key === 'Backspace' && !e.target.value) go(-1);
  });
  ciz();
  return { veri, tara, yzAc: () => { yz.open = true; } };
}
const HARF_OK = (h, sik) => 'ABCDE'.slice(0, sik === 5 ? 5 : 4).includes(h) || h === 'E';

// Kaydetmeden önce: boş kuyruğu at, sadece dolu alanları döndür
export function anahtarTemiz(veri) {
  const c = (veri.cevaplar || []).slice(0, veri.soru_sayisi || undefined).map(v => String(v || '').trim());
  const out = {};
  if (veri.soru_sayisi) out.soru_sayisi = veri.soru_sayisi;
  if (c.some(Boolean)) out.cevaplar = c;
  if (veri.sik) out.sik = veri.sik;
  if (veri.sorular?.length) out.sorular = veri.sorular;
  return out;
}
