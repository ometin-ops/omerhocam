// Öğrenci paneli > Yazılılar: not kartları (ders ders) ve Ömer Hoca'nın paylaştığı yazılı kâğıtları.
import { collection, query, where, onSnapshot } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js";
import { icon } from './ikon.js';
import { derslerOf, dersStil, egitimYili, aktifDonem, bant, driveDownload } from './yazili-ortak.js';
import { openNotDialog } from './not-girisi.js';

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const fmt = n => String(Math.round(n * 10) / 10).replace('.', ',');

export function mountYazililar({ root, db, me, onCount }) {
  const yil = egitimYili();
  let donem = aktifDonem();
  let notlar = [], kagitlar = [], filtre = 'Tümü';

  root.innerHTML = `
    <div class="flex flex-wrap items-end justify-between gap-3 mb-4">
      <div>
        <h2 class="sec-title"><b>Yazılı</b> <span>notlarım</span></h2>
        <p class="text-sm font-semibold text-muted mt-0.5">${esc(yil)} · ${esc(me.grade || '')}</p>
      </div>
      <div class="flex items-center gap-2">
        <div class="flex gap-1 bg-white rounded-full p-1 shadow-sm" role="group" aria-label="Dönem" data-donem></div>
        <button type="button" class="btn btn-coral" data-add>${icon('plus', 'w-5 h-5', 2.8)} Not gir</button>
      </div>
    </div>
    <div data-summary class="mb-5"></div>
    <div data-grid class="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-4 mb-10"></div>

    <div class="flex flex-wrap items-end justify-between gap-3 mb-4">
      <div>
        <h2 class="sec-title"><b>Yazılı</b> <span>kâğıtları</span></h2>
        <p class="text-sm font-semibold text-muted mt-0.5">Sitede kalemle çöz ya da PDF olarak indir.</p>
      </div>
      <span data-kcount class="pill t-violet"></span>
    </div>
    <div data-filters class="flex gap-2 overflow-x-auto no-scrollbar pb-1 mb-4"></div>
    <div data-papers class="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-4">
      <div class="col-span-full soft p-6 text-center text-muted font-bold">Yükleniyor...</div>
    </div>`;
  const $ = s => root.querySelector(s);

  const openDialog = async preset => {
    const rec = await openNotDialog({ db, me, notlar, preset: { donem, ...preset } });
    if (rec && rec.donem !== donem) { donem = rec.donem; render(); }
  };
  $('[data-add]').addEventListener('click', () => openDialog({}));

  function render() {
    // Dönem düğmeleri
    $('[data-donem]').innerHTML = [1, 2].map(d => `<button type="button" data-d="${d}" aria-pressed="${d === donem}" class="px-4 py-2 rounded-full text-sm font-extrabold transition-colors ${d === donem ? 'bg-[var(--primary)] text-white shadow-md' : 'text-ink hover:bg-[var(--primary-50)]'}">${d}. Dönem</button>`).join('');

    const buYil = notlar.filter(n => n.yil === yil && n.donem === donem);
    const dersler = derslerOf(me.grade);
    const extra = [...new Set(buYil.map(n => n.ders))].filter(d => !dersler.includes(d));
    const rows = [...dersler, ...extra].map(d => {
      const ns = buYil.filter(n => n.ders === d).sort((a, b) => a.sinav - b.sinav);
      const ort = ns.length ? ns.reduce((a, n) => a + n.puan, 0) / ns.length : null;
      return { d, ns, ort };
    });

    // Özet
    const girilen = rows.filter(r => r.ort != null);
    if (girilen.length) {
      const genel = girilen.reduce((a, r) => a + r.ort, 0) / girilen.length;
      const b = bant(genel);
      const best = [...girilen].sort((a, c) => c.ort - a.ort)[0];
      const dash = 2 * Math.PI * 34, off = dash * (1 - genel / 100);
      $('[data-summary]').innerHTML = `
        <div class="card p-5 flex flex-col sm:flex-row sm:items-center gap-5">
          <div class="flex items-center gap-4">
            <svg viewBox="0 0 80 80" class="w-20 h-20 shrink-0 -rotate-90" aria-hidden="true">
              <circle cx="40" cy="40" r="34" fill="none" stroke="#F1EEF8" stroke-width="9"></circle>
              <circle cx="40" cy="40" r="34" fill="none" stroke="${b.renk}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${dash}" stroke-dashoffset="${off}" style="transition: stroke-dashoffset .8s ease"></circle>
            </svg>
            <div>
              <p class="text-xs font-extrabold uppercase tracking-wider text-muted">${donem}. dönem ortalaman</p>
              <p class="font-display text-4xl font-semibold leading-none mt-1" style="color:${b.renk}">${fmt(genel)}</p>
              <p class="text-sm font-bold text-ink mt-1">${girilen.length} derste not girdin</p>
            </div>
          </div>
          <div class="sm:ml-auto flex flex-wrap gap-2">
            <span class="pill t-mint">${icon('trophy', 'w-3.5 h-3.5', 2.5)} En iyi: ${esc(best.d)} (${fmt(best.ort)})</span>
          </div>
        </div>`;
    } else {
      $('[data-summary]').innerHTML = `
        <div class="card p-5 flex items-center gap-4">
          <span class="tile t-sun w-12 h-12">${icon('notebook-pen', 'w-6 h-6', 2)}</span>
          <p class="font-bold text-ink">Henüz bu dönem için not girmedin. Yazılından notunu aldığında "Not gir"e bas, sonucunu birlikte görelim.</p>
        </div>`;
    }

    // Ders kartları
    $('[data-grid]').innerHTML = rows.map(({ d, ns, ort }) => {
      const [tone, ic] = dersStil(d);
      const chips = [1, 2, 3].map(k => {
        const n = ns.find(x => x.sinav === k);
        if (!n && k === 3) return '';
        if (!n) return `<button type="button" data-add-ders="${esc(d)}" data-sinav="${k}" class="flex-1 rounded-xl border-2 border-dashed border-[#E3DEFF] text-[#8B88A6] hover:border-[var(--primary)] hover:text-[var(--primary)] px-2 py-2 text-xs font-extrabold transition-colors">${k}. yazılı<br><span class="text-base">+</span></button>`;
        const b = bant(n.puan);
        return `<button type="button" data-add-ders="${esc(d)}" data-sinav="${k}" class="flex-1 rounded-xl px-2 py-2 text-xs font-extrabold transition-transform hover:-translate-y-0.5" style="background:${b.renk}1a; color:${b.renk}" title="Değiştirmek için dokun">${k}. yazılı<br><span class="font-display text-lg font-semibold">${fmt(n.puan)}</span></button>`;
      }).join('');
      const b = ort != null ? bant(ort) : null;
      return `
        <div class="soft p-4">
          <div class="flex items-center gap-3 mb-3">
            <span class="tile ${tone} w-11 h-11 !rounded-xl">${icon(ic, 'w-5 h-5', 2.2)}</span>
            <p class="flex-1 min-w-0 font-extrabold leading-tight">${esc(d)}</p>
            ${b ? `<span class="pill" style="background:${b.renk}1f;color:${b.renk}">Ort. ${fmt(ort)}</span>` : ''}
          </div>
          <div class="flex gap-2">${chips}</div>
        </div>`;
    }).join('');

    // Yazılı kâğıtları
    const mine = kagitlar.filter(k => !k.grade || k.grade === me.grade || k.grade === 'Tümü');
    const dersList = [...new Set(mine.map(k => k.ders))];
    if (!dersList.includes(filtre)) filtre = 'Tümü';
    $('[data-filters]').innerHTML = dersList.length > 1 ? ['Tümü', ...dersList].map(d => `
      <button type="button" data-f="${esc(d)}" class="topic-chip shrink-0 px-4 py-2 rounded-full text-sm font-extrabold ${d === filtre ? 'bg-[var(--primary)] text-white shadow-md' : 'bg-white text-ink hover:bg-[var(--primary-50)]'}">${esc(d)}</button>`).join('') : '';
    const list = mine.filter(k => filtre === 'Tümü' || k.ders === filtre)
      .sort((a, b) => (b.donem * 10 + b.sinav) - (a.donem * 10 + a.sinav) || (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
    $('[data-kcount]').textContent = `${mine.length} kâğıt`;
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
        <p class="font-extrabold">Henüz yazılı kâğıdı paylaşılmadı.</p>
        <p class="text-sm font-semibold text-muted mt-1">Ömer Hoca yazılı kâğıtlarını ekleyince burada göreceksin.</p>
      </div>`;
    onCount?.(mine.length);
  }

  root.addEventListener('click', e => {
    const d = e.target.closest('[data-d]'); if (d) { donem = Number(d.dataset.d); render(); return; }
    const a = e.target.closest('[data-add-ders]'); if (a) { openDialog({ ders: a.dataset.addDers, sinav: Number(a.dataset.sinav) }); return; }
    const f = e.target.closest('[data-f]'); if (f) { filtre = f.dataset.f; render(); }
  });

  onSnapshot(query(collection(db, 'notlar'), where('student_email', '==', me.email)), snap => {
    notlar = snap.docs.map(d => d.data()); render();
  }, err => console.warn('Notlar okunamadı', err.message));
  onSnapshot(collection(db, 'yazililar'), snap => {
    kagitlar = snap.docs.map(d => ({ id: d.id, ...d.data() })); render();
  }, err => {
    console.warn('Yazılılar okunamadı', err.message);
    $('[data-papers]').innerHTML = `<div class="col-span-full soft p-6 text-center text-red-600 font-bold">Yazılılar yüklenemedi: ${esc(err.message)}</div>`;
  });
  render();
}
