// Yönetici: cevap anahtarını hızlı girme aracı (admin-yazililar ve admin-videolar'da kullanılır).
//  1) "PDF'i tara": soruların yerini bulur; PDF'in sonunda "Cevap anahtarı" sayfası varsa ya da
//     ayrı cevap anahtarı PDF'i verildiyse cevapları da otomatik okur.
//  2) Toplu yapıştır: "ABCDA BCD..." / "1-A 2-C 3) 12" gibi metni yapıştır, tek tıkla dağıt.
//  3) Hızlı tablo: kutuya harf yaz, imleç bir sonraki soruya geçer (açık uçlu cevaplar da yazılabilir).
// Sonuç `veri` nesnesine yazılır: { cevaplar: [...], sik: 4|5, soru_sayisi, sorular: [{n,p,x0,y0,x1,y1,sik}] }
import { icon } from './ikon.js';
import { pdfAc, sorulariBul, anahtarPdfden, anahtarCoz, sikli } from './cozum-ortak.js';
import { DERSLER } from './yazili-ortak.js';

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
  .ak-cell.ai input { box-shadow: inset 0 0 0 2px #D9D2FF; }
  .ak-cell.kontrol { background: #FFF1DF; box-shadow: 0 0 0 2px #FFC27A; }
  .ak-spin { width: 1rem; height: 1rem; border-radius: 9999px; border: 2.5px solid currentColor; border-right-color: transparent; display: inline-block; animation: akSpin .8s linear infinite; vertical-align: -3px; margin-right: .35rem; }
  @keyframes akSpin { to { transform: rotate(360deg); } }
  .ak-st { font-size: .78rem; font-weight: 700; border-radius: .8rem; padding: .5rem .7rem; }`;

export function anahtarAraci(host, { veri, driveId, keyId, token, onMeta, onDurum, aiDugme = true }) {
  if (!document.getElementById('ak-styles')) { const s = document.createElement('style'); s.id = 'ak-styles'; s.textContent = CSS; document.head.appendChild(s); }
  veri.cevaplar = Array.isArray(veri.cevaplar) ? veri.cevaplar.map(v => v || '') : [];
  veri.sik ||= 4;
  let n = Math.max(veri.soru_sayisi || 0, veri.cevaplar.length, veri.sorular?.length || 0);

  host.innerHTML = `
    <div class="ak">
      <div class="flex flex-wrap items-center gap-2 mb-2">
        <p class="font-extrabold text-sm text-ink flex items-center gap-1.5 mr-auto">${icon('list-checks', 'w-4 h-4 text-[#6C5CE7]', 2.5)} Optik ve cevap anahtarı</p>
        <button type="button" class="btn btn-ghost !py-2 !px-3 !text-xs" data-ak="tara" title="Yapay zekâ kullanmadan, sadece PDF metninden">${icon('wand', 'w-4 h-4', 2.4)} Hızlı tara</button>
        <button type="button" class="btn btn-primary !py-2 !px-3 !text-xs ${aiDugme ? '' : 'hidden'}" data-ak="ai">${icon('sparkles', 'w-4 h-4', 2.4)} Yapay zekâyla doldur</button>
      </div>
      <p class="text-xs font-semibold text-muted mb-3">"Yapay zekâyla doldur" PDF'i okur: soruları, cevap anahtarını bulur; anahtar yoksa soruları kendisi çözer. Emin olmadığı cevaplar turuncu görünür, onları kontrol et.</p>
      <div data-ak-st class="hidden ak-st mb-3"></div>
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
  const q = s => host.querySelector(s);
  let mesgul = false, sonTur = 'info';

  function durum(t, tur = 'info') {
    const el = q('[data-ak-st]');
    el.className = `ak-st mb-3 ${tur === 'ok' ? 'bg-[#E6F8F1] text-[#138A6C]' : tur === 'err' ? 'bg-[#FFECE8] text-[#C2412A]' : 'bg-[#F1EEFF] text-[#5B4BD6]'}`;
    el.textContent = t;
    sonTur = tur;
    if (onDurum) { el.classList.add('hidden'); onDurum(t, tur, mesgul); }
  }
  function ciz() {
    q('[data-ak-n]').value = n || '';
    q('[data-ak-yer]').textContent = veri.sorular?.length ? `${veri.sorular.length} sorunun yeri bulundu` : '';
    q('[data-ak-grid]').innerHTML = Array.from({ length: n }, (_, i) => {
      const v = veri.cevaplar[i] || '';
      const yer = veri.sorular?.some(s => s.n === i + 1);
      const ai = veri._ai?.[i];
      return `<label class="ak-cell ${v && !sikli(v) ? 'acik' : ''} ${yer ? 'yer' : ''} ${ai === 'cozum' ? 'ai' : ''} ${ai === 'kontrol' ? 'kontrol' : ''}" ${ai === 'kontrol' ? 'title="Yapay zekâ bu cevaptan emin değil"' : ai === 'cozum' ? 'title="Yapay zekâ çözdü"' : ''}><span>${i + 1}</span><input data-ak-i="${i}" value="${esc(v)}" maxlength="40" autocomplete="off" aria-label="${i + 1}. soru cevabı"></label>`;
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
    const dolu = arr.filter(Boolean).length;
    durum(`${kaynak}: ${dolu} cevap okundu.`, 'ok');
    return true;
  }

  async function yapayZeka() {
    if (mesgul) return;
    const id = driveId();
    if (!id) { durum("Önce PDF'in Drive bağlantısını yapıştır.", 'err'); return; }
    mesgul = true;
    const btn = q('[data-ak="ai"]'); btn.disabled = true;
    durum('Yapay zekâ PDF\'i okuyor, cevap anahtarını arıyor, gerekirse soruları çözüyor… (yarım dakika ile 2 dakika arası sürebilir)');
    q('[data-ak-st]').insertAdjacentHTML('afterbegin', '<span class="ak-spin"></span>');
    try {
      const t = await token();
      const yerel = pdfAc(id, t).then(pdf => sorulariBul(pdf)).catch(() => null);
      const r = await fetch('/api/pdf-analiz', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` },
        body: JSON.stringify({ id, keyId: keyId?.() || null, dersler: DERSLER }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.message || 'Yapay zekâ yanıt vermedi.');
      const yr = await yerel;
      const qs = j.sorular || [];
      const N = Math.max(0, ...qs.map(x => x.no));
      // Soru yerleri: PDF metninden bulunan daha kesin; yoksa yapay zekânın kutuları
      if (yr?.sorular?.length && yr.sorular.length >= N * .6) veri.sorular = yr.sorular;
      else veri.sorular = qs.filter(x => x.kutu).map(x => ({ n: x.no, p: x.sayfa,
        x0: Math.max(0, x.kutu.x0 - .015), y0: Math.max(0, x.kutu.y0 - .015), x1: Math.min(1, x.kutu.x1 + .015), y1: Math.min(1, x.kutu.y1 + .015), sik: x.tur === 'sik' ? j.sik : 0 }));
      veri.cevaplar = Array.from({ length: N }, () => '');
      veri._ai = {};
      for (const x of qs) {
        veri.cevaplar[x.no - 1] = x.cevap || '';
        if (x.kaynak === 'cozum' && x.cevap) veri._ai[x.no - 1] = x.emin ? 'cozum' : 'kontrol';
      }
      // PDF'in cevap anahtarı sayfası metinden okunabildiyse o kesindir
      if (yr?.anahtar?.some(Boolean)) yr.anahtar.forEach((v, i) => { if (v && i < N) { veri.cevaplar[i] = v; delete veri._ai[i]; } });
      veri.sik = j.sik || 4; q('[data-ak-sik]').value = String(veri.sik);
      n = N;
      ciz();
      const cozdu = Object.keys(veri._ai).length, kontrol = Object.values(veri._ai).filter(v => v === 'kontrol').length;
      const bos = veri.cevaplar.filter(v => !v).length;
      const parca = [`${N} soru bulundu.`];
      if (cozdu) parca.push(`${j.cevap_anahtari_var ? 'Bazı cevaplar anahtarda yoktu;' : 'Cevap anahtarı bulunamadı;'} ${cozdu} soruyu yapay zekâ çözdü${kontrol ? `, turuncu ${kontrol} cevabı mutlaka kontrol et` : ''}.`);
      else parca.push('Cevaplar cevap anahtarından okundu.');
      if (bos) parca.push(`${bos} sorunun cevabı uzun/açıklamalı olduğu için boş bırakıldı; bu sorular puanlanmaz.`);
      durum(parca.join(' '), kontrol ? 'info' : 'ok');
      onMeta?.(j);
    } catch (err) {
      durum(err.message, 'err');
    } finally {
      mesgul = false; btn.disabled = false;
      host.querySelector('.ak-spin')?.remove();
      onDurum?.(q('[data-ak-st]').textContent, sonTur, false);
    }
  }

  host.addEventListener('click', async e => {
    const a = e.target.closest('[data-ak]')?.dataset.ak;
    if (a === 'ai') { yapayZeka(); return; }
    if (a === 'uygula') {
      const arr = anahtarCoz(q('[data-ak-paste]').value);
      if (!anahtarKoy(arr, 'Yapıştırılan metin')) durum('Metinden cevap okunamadı. Örnekteki gibi yazmayı dene.', 'err');
    }
    if (a === 'tara') {
      const id = driveId();
      if (!id) { durum("Önce PDF'in Drive bağlantısını yapıştır.", 'err'); return; }
      const btn = e.target.closest('button'); btn.disabled = true;
      durum("PDF taranıyor…");
      try {
        const t = await token();
        const pdf = await pdfAc(id, t);
        const r = await sorulariBul(pdf);
        veri.sorular = r.sorular;
        if (r.sorular.length) n = Math.max(n, r.sorular.length);
        if (r.sik) { veri.sik = r.sik; q('[data-ak-sik]').value = String(r.sik); }
        let msg = r.sorular.length ? `${r.sorular.length} sorunun yeri bulundu (${r.sayfa} sayfa).` : 'Soru numaraları bulunamadı (taranmış resim PDF olabilir). Soru sayısını elle yaz; öğrenciler sayfayı iki kez dokunarak büyütebilir.';
        let anahtar = r.anahtar.some(Boolean) ? r.anahtar : [];
        let kaynak = "PDF'in cevap anahtarı sayfası", kaynakDan = "PDF'in cevap anahtarı sayfasından";
        const kid = keyId?.();
        if (!anahtar.length && kid) {
          try { anahtar = await anahtarPdfden(await pdfAc(kid, t)); kaynak = "Cevap anahtarı PDF'i"; kaynakDan = "Cevap anahtarı PDF'inden"; } catch (err) { console.warn(err); }
        }
        ciz();
        if (anahtar.some(Boolean)) { anahtarKoy(anahtar, kaynak); durum(`${msg} ${kaynakDan} ${anahtar.filter(Boolean).length} cevap okundu. Kontrol et.`, 'ok'); }
        else durum(`${msg} Cevap anahtarı otomatik okunamadı; aşağıya yapıştır ya da yaz.`, r.sorular.length ? 'info' : 'err');
      } catch (err) {
        durum(`PDF okunamadı: ${err.message}`, 'err');
      } finally { btn.disabled = false; }
    }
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
  return { veri, yapayZeka };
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
