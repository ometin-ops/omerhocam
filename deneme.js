// Deneme takibi: öğrenci paneli ve admin öğrenci detayı tarafından ortak kullanılır.
// Grafikler için sayfada Chart.js (window.Chart) yüklü olmalıdır.

const PURPLE = '#6b46ff';
const PURPLE_DARK = '#5835ea';
const INK = '#0f172a';
const MUTED = '#64748b';
const GRID = 'rgba(15, 23, 42, 0.07)';

// ---------------------------------------------------------------------------
// Sınav formatı (sınıfa göre)
// ---------------------------------------------------------------------------
export function examConfig(grade) {
  const n = parseInt(String(grade || '').match(/\d+/)?.[0] || '0', 10);
  if (n === 8) {
    return {
      format: 'LGS', label: 'LGS', penalty: 3, bransMax: 20,
      subjects: [
        { name: 'Türkçe', max: 20 },
        { name: 'Matematik', max: 20 },
        { name: 'Fen Bilimleri', max: 20 },
        { name: 'T.C. İnkılap Tarihi', max: 10 },
        { name: 'Din Kültürü', max: 10 },
        { name: 'İngilizce', max: 10 },
      ],
    };
  }
  if (n === 12) {
    return {
      format: 'TYT', label: 'TYT', penalty: 4, bransMax: 40,
      subjects: [
        { name: 'Türkçe', max: 40 },
        { name: 'Sosyal Bilimler', max: 20 },
        { name: 'Temel Matematik', max: 40 },
        { name: 'Fen Bilimleri', max: 20 },
      ],
    };
  }
  if (n >= 9 && n <= 11) {
    return {
      format: 'LISE', label: 'Lise', penalty: 4, bransMax: null,
      subjects: [
        { name: 'Türkçe', max: null },
        { name: 'Matematik', max: null },
        { name: 'Fen Bilimleri', max: null },
        { name: 'Sosyal Bilimler', max: null },
      ],
    };
  }
  return {
    format: 'ORTAOKUL', label: 'Ortaokul', penalty: 3, bransMax: null,
    subjects: [
      { name: 'Türkçe', max: null },
      { name: 'Matematik', max: null },
      { name: 'Fen Bilimleri', max: null },
      { name: 'Sosyal Bilgiler', max: null },
    ],
  };
}

export function calcNet(dogru, yanlis, penalty) {
  return Math.round((dogru - yanlis / penalty) * 100) / 100;
}

function fmtNet(n) {
  return (Math.round(n * 100) / 100).toLocaleString('tr-TR', { maximumFractionDigits: 2 });
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function parseDate(iso) {
  const [y, m, d] = String(iso || '').split('-').map(Number);
  return y ? new Date(y, (m || 1) - 1, d || 1) : new Date(0);
}

function shortDate(iso) {
  return parseDate(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
}

function longDate(iso) {
  return parseDate(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
}

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// ---------------------------------------------------------------------------
// Pano: sekmeler + özet + grafikler + ekleme formu + liste
// ---------------------------------------------------------------------------
/**
 * @param {HTMLElement} root
 * @param {{ grade: string, canDelete?: (d) => boolean, onAdd: (data) => Promise<void>, onDelete: (id) => Promise<void>, addedBy: 'ogrenci'|'admin' }} opts
 */
export function createDenemeDashboard(root, opts) {
  const cfg = examConfig(opts.grade);
  const bransSubject = cfg.format === 'TYT' ? 'Temel Matematik' : 'Matematik';
  let all = [];
  let tab = 'genel';
  let selectedGenelId = null;
  let charts = [];

  root.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
      <div class="inline-flex bg-white/70 p-1 rounded-full shadow-sm" role="tablist">
        <button type="button" data-dtab="genel" class="dtab px-4 py-2 rounded-full text-sm font-extrabold transition-all">Genel Denemeler</button>
        <button type="button" data-dtab="brans" class="dtab px-4 py-2 rounded-full text-sm font-extrabold transition-all">Branş (${esc(bransSubject)})</button>
      </div>
      <button type="button" data-role="toggle-form" class="bg-[#6b46ff] hover:bg-[#5835ea] text-white px-5 py-2.5 rounded-2xl font-extrabold text-sm shadow-md active:scale-95 transition-all flex items-center gap-2">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="3" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"></path></svg>
        Deneme Ekle
      </button>
    </div>

    <dialog data-role="dialog" aria-label="Deneme ekle" class="w-[min(680px,94vw)] max-h-[92vh] overflow-y-auto p-0 rounded-[2rem] shadow-2xl backdrop:bg-[#1b004e]/50 backdrop:backdrop-blur-sm">
      <form data-role="form" class="bg-white p-6 md:p-7 overflow-y-auto" novalidate></form>
    </dialog>

    <div data-role="stats" class="grid grid-cols-3 gap-3 mb-6"></div>

    <div data-role="charts" class="grid grid-cols-1 lg:grid-cols-5 gap-5 mb-8"></div>

    <h3 class="text-lg font-black text-slate-900 mb-4" data-role="list-title">Denemelerim</h3>
    <div data-role="list" class="space-y-3"></div>
  `;

  const $ = sel => root.querySelector(sel);
  const form = $('[data-role="form"]');
  const dialog = $('[data-role="dialog"]');
  if (opts.showAddButton === false) $('[data-role="toggle-form"]').classList.add('hidden');

  function openForm(type) {
    if (type === 'genel' || type === 'brans') { tab = type; render(); }
    renderForm();
    if (!dialog.open) dialog.showModal();
    setTimeout(() => form.querySelector('input[name="title"]')?.focus(), 30);
  }
  function closeForm() { if (dialog.open) dialog.close(); }
  // Pencerenin dışına tıklayınca kapansın
  dialog.addEventListener('click', e => { if (e.target === dialog) closeForm(); });

  root.querySelectorAll('.dtab').forEach(b => b.addEventListener('click', () => { tab = b.dataset.dtab; renderForm(); render(); }));
  $('[data-role="toggle-form"]').addEventListener('click', () => openForm());

  // ---------------- Form ----------------
  function subjectRows() {
    return tab === 'genel'
      ? cfg.subjects
      : [{ name: bransSubject, max: cfg.bransMax }];
  }

  function renderForm() {
    const rows = subjectRows();
    const placeholder = tab === 'genel' ? `Örn: ${cfg.label} Deneme 3` : 'Örn: Matematik Branş Denemesi 5';
    form.innerHTML = `
      <div class="flex items-start justify-between gap-3 mb-5">
        <div>
        <h4 class="text-lg font-extrabold text-slate-900">${tab === 'genel' ? `Genel Deneme Ekle <span class="text-sm font-bold text-[#6b46ff]">(${esc(cfg.label)})</span>` : `Branş Denemesi Ekle <span class="text-sm font-bold text-[#6b46ff]">(${esc(bransSubject)})</span>`}</h4>
        <p class="text-xs font-semibold text-slate-500 mt-0.5">${cfg.penalty} yanlış 1 doğruyu götürür · Net otomatik hesaplanır</p>
        </div>
        <button type="button" data-role="close" class="p-2 -m-1 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-100" aria-label="Kapat">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"></path></svg>
        </button>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <div class="sm:col-span-2">
          <label class="block text-sm font-bold text-slate-700 mb-1.5" for="d-title">Deneme Adı</label>
          <input id="d-title" name="title" type="text" required maxlength="80" placeholder="${esc(placeholder)}" class="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-medium focus:outline-none focus:ring-2 focus:ring-[#6b46ff]">
        </div>
        <div>
          <label class="block text-sm font-bold text-slate-700 mb-1.5" for="d-date">Tarih</label>
          <input id="d-date" name="date" type="date" required value="${todayIso()}" max="${todayIso()}" class="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-medium focus:outline-none focus:ring-2 focus:ring-[#6b46ff]">
        </div>
      </div>
      <div class="overflow-x-auto -mx-1 px-1">
        <table class="w-full text-sm min-w-[420px]">
          <thead>
            <tr class="text-left text-xs font-extrabold uppercase tracking-wide text-slate-500">
              <th class="py-2 pr-3">Ders</th>
              <th class="py-2 px-2 w-24">Doğru</th>
              <th class="py-2 px-2 w-24">Yanlış</th>
              <th class="py-2 pl-2 w-20 text-right">Net</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((s, i) => `
              <tr class="border-t border-slate-100" data-row="${i}">
                <td class="py-2 pr-3 font-bold text-slate-800">${esc(s.name)}${s.max ? `<span class="text-xs font-semibold text-slate-400 ml-1">/${s.max}</span>` : ''}</td>
                <td class="py-2 px-2"><input type="number" inputmode="numeric" min="0" ${s.max ? `max="${s.max}"` : ''} step="1" name="d${i}" value="" placeholder="0" aria-label="${esc(s.name)} doğru" class="w-20 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold focus:outline-none focus:ring-2 focus:ring-[#6b46ff]"></td>
                <td class="py-2 px-2"><input type="number" inputmode="numeric" min="0" ${s.max ? `max="${s.max}"` : ''} step="1" name="y${i}" value="" placeholder="0" aria-label="${esc(s.name)} yanlış" class="w-20 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold focus:outline-none focus:ring-2 focus:ring-[#6b46ff]"></td>
                <td class="py-2 pl-2 text-right font-black text-slate-900 tabular-nums" data-net="${i}">0</td>
              </tr>`).join('')}
          </tbody>
          <tfoot>
            <tr class="border-t-2 border-slate-200">
              <td class="py-3 pr-3 font-black text-slate-900">Toplam</td>
              <td class="py-3 px-2 font-bold text-slate-700 tabular-nums" data-total="d">0</td>
              <td class="py-3 px-2 font-bold text-slate-700 tabular-nums" data-total="y">0</td>
              <td class="py-3 pl-2 text-right font-black text-[#6b46ff] text-base tabular-nums" data-total="net">0</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p data-role="form-error" class="hidden mt-4 text-sm font-semibold text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3" role="alert"></p>
      <div class="flex justify-end gap-3 mt-5">
        <button type="button" data-role="cancel" class="px-5 py-3 rounded-2xl font-bold text-slate-600 hover:bg-slate-100">Vazgeç</button>
        <button type="submit" data-role="save" class="bg-[#6b46ff] hover:bg-[#5835ea] text-white px-6 py-3 rounded-2xl font-extrabold shadow-md active:scale-95 transition-all disabled:opacity-60">Kaydet</button>
      </div>
    `;
    form.querySelector('[data-role="cancel"]').addEventListener('click', closeForm);
    form.querySelector('[data-role="close"]').addEventListener('click', closeForm);
  }
  form.addEventListener('input', () => updateFormTotals());

  function readForm() {
    const rows = subjectRows();
    return rows.map((s, i) => {
      const d = Math.max(0, parseInt(form.querySelector(`[name="d${i}"]`).value || '0', 10) || 0);
      const y = Math.max(0, parseInt(form.querySelector(`[name="y${i}"]`).value || '0', 10) || 0);
      return { name: s.name, max: s.max, dogru: d, yanlis: y, net: calcNet(d, y, cfg.penalty) };
    });
  }

  function updateFormTotals() {
    const rows = readForm();
    rows.forEach((r, i) => { form.querySelector(`[data-net="${i}"]`).textContent = fmtNet(r.net); });
    form.querySelector('[data-total="d"]').textContent = rows.reduce((a, r) => a + r.dogru, 0);
    form.querySelector('[data-total="y"]').textContent = rows.reduce((a, r) => a + r.yanlis, 0);
    form.querySelector('[data-total="net"]').textContent = fmtNet(rows.reduce((a, r) => a + r.net, 0));
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = form.querySelector('[data-role="form-error"]');
    const showErr = msg => { errBox.textContent = msg; errBox.classList.remove('hidden'); };
    errBox.classList.add('hidden');

    const title = form.querySelector('[name="title"]').value.trim();
    const date = form.querySelector('[name="date"]').value;
    if (!title) return showErr('Deneme adını yaz.');
    if (!date) return showErr('Deneme tarihini seç.');
    const rows = readForm();
    const over = rows.find(r => r.max && r.dogru + r.yanlis > r.max);
    if (over) return showErr(`${over.name}: doğru + yanlış en fazla ${over.max} olabilir.`);
    if (rows.every(r => r.dogru === 0 && r.yanlis === 0)) return showErr('En az bir ders için doğru/yanlış gir.');

    const data = {
      type: tab,
      title,
      date,
      format: cfg.format,
      penalty: cfg.penalty,
      subjects: rows.map(({ name, dogru, yanlis, net }) => ({ name, dogru, yanlis, net })),
      total_dogru: rows.reduce((a, r) => a + r.dogru, 0),
      total_yanlis: rows.reduce((a, r) => a + r.yanlis, 0),
      total_net: Math.round(rows.reduce((a, r) => a + r.net, 0) * 100) / 100,
      created_by: opts.addedBy,
    };

    const saveBtn = form.querySelector('[data-role="save"]');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Kaydediliyor...';
    try {
      await opts.onAdd(data);
      closeForm();
      renderForm();
      if (window.toast) window.toast.success('Deneme kaydedildi.');
    } catch (err) {
      showErr('Kaydedilemedi: ' + (err?.message || err));
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Kaydet';
    }
  });

  // ---------------- Görünüm ----------------
  function destroyCharts() {
    charts.forEach(c => c.destroy());
    charts = [];
  }

  function statTile(label, value, sub) {
    return `
      <div class="bg-white rounded-2xl p-3 sm:p-4 shadow-lg shadow-purple-950/10 min-w-0">
        <p class="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wide text-slate-500 truncate">${label}</p>
        <p class="text-xl sm:text-2xl font-black text-slate-900 tabular-nums mt-1">${value}</p>
        ${sub ? `<p class="text-[11px] sm:text-xs font-semibold text-slate-500 mt-0.5 truncate" title="${sub}">${sub}</p>` : ''}
      </div>`;
  }

  function render() {
    root.querySelectorAll('.dtab').forEach(b => {
      const on = b.dataset.dtab === tab;
      b.className = `dtab px-4 py-2 rounded-full text-sm font-extrabold transition-all ${on ? 'bg-[#6b46ff] text-[#d4ff00] shadow-md' : 'text-slate-700 hover:bg-white'}`;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });

    const list = all.filter(d => (d.type || 'genel') === tab);
    const asc = [...list].sort((a, b) => parseDate(a.date) - parseDate(b.date) || (a._created - b._created));
    const desc = [...asc].reverse();

    // Özet kutuları
    const stats = $('[data-role="stats"]');
    if (!list.length) {
      stats.innerHTML = '';
    } else {
      const nets = asc.map(d => d.total_net);
      const last = asc[asc.length - 1];
      const prev = asc[asc.length - 2];
      const best = asc.reduce((m, d) => (d.total_net > m.total_net ? d : m), asc[0]);
      const avg = nets.reduce((a, n) => a + n, 0) / nets.length;
      let change = '';
      if (prev) {
        const diff = Math.round((last.total_net - prev.total_net) * 100) / 100;
        change = diff > 0 ? `▲ ${fmtNet(diff)} önceki denemeye göre` : diff < 0 ? `▼ ${fmtNet(Math.abs(diff))} önceki denemeye göre` : 'Önceki denemeyle aynı';
      }
      stats.innerHTML =
        statTile('Son Net', fmtNet(last.total_net), change || esc(shortDate(last.date))) +
        statTile('En Yüksek', fmtNet(best.total_net), esc(best.title)) +
        statTile('Ortalama', fmtNet(avg), `${list.length} denemede`);
    }

    // Grafikler
    destroyCharts();
    const chartsBox = $('[data-role="charts"]');
    if (!list.length) {
      chartsBox.innerHTML = `
        <div class="lg:col-span-5 bg-white/70 rounded-[2rem] p-10 text-center">
          <p class="text-slate-700 font-extrabold">Henüz ${tab === 'genel' ? 'genel deneme' : 'branş denemesi'} eklenmemiş.</p>
          <p class="text-sm text-slate-600 font-semibold mt-1">"Deneme Ekle" butonuyla ilk denemeni gir, gelişim grafiğin burada oluşsun.</p>
        </div>`;
    } else if (tab === 'genel') {
      if (!selectedGenelId || !list.some(d => d.id === selectedGenelId)) selectedGenelId = desc[0].id;
      chartsBox.innerHTML = `
        <div class="lg:col-span-3 bg-white rounded-[2rem] p-5 md:p-6 shadow-lg shadow-purple-950/10">
          <h4 class="font-extrabold text-slate-900">Toplam Net Gelişimi</h4>
          <p class="text-xs font-semibold text-slate-500 mb-3">Genel denemelerdeki toplam netin zamanla değişimi</p>
          <div class="relative h-64"><canvas data-chart="trend" role="img" aria-label="Genel denemelerde toplam net gelişimi grafiği"></canvas></div>
        </div>
        <div class="lg:col-span-2 bg-white rounded-[2rem] p-5 md:p-6 shadow-lg shadow-purple-950/10">
          <div class="flex items-start justify-between gap-2">
            <div>
              <h4 class="font-extrabold text-slate-900">${cfg.subjects.every(s => s.max) ? 'Ders Bazında Başarı' : 'Ders Bazında Netler'}</h4>
              <p class="text-xs font-semibold text-slate-500 mb-3">${cfg.subjects.every(s => s.max) ? 'Seçili denemede her dersin neti, soru sayısına oranla (%)' : 'Seçili denemede her dersin neti'}</p>
            </div>
          </div>
          <select data-role="pick" aria-label="Deneme seç" class="w-full mb-3 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#6b46ff]">
            ${desc.map(d => `<option value="${esc(d.id)}" ${d.id === selectedGenelId ? 'selected' : ''}>${esc(d.title)} · ${esc(shortDate(d.date))}</option>`).join('')}
          </select>
          <div class="relative h-56"><canvas data-chart="subjects" role="img" aria-label="Seçili denemede ders bazında netler grafiği"></canvas></div>
        </div>`;
      chartsBox.querySelector('[data-role="pick"]').addEventListener('change', e => { selectedGenelId = e.target.value; render(); });
      drawTrend(chartsBox.querySelector('[data-chart="trend"]'), asc);
      drawSubjects(chartsBox.querySelector('[data-chart="subjects"]'), list.find(d => d.id === selectedGenelId));
    } else {
      chartsBox.innerHTML = `
        <div class="lg:col-span-5 bg-white rounded-[2rem] p-5 md:p-6 shadow-lg shadow-purple-950/10">
          <h4 class="font-extrabold text-slate-900">${esc(bransSubject)} Net Gelişimi</h4>
          <p class="text-xs font-semibold text-slate-500 mb-3">Branş denemelerindeki netin zamanla değişimi${cfg.bransMax ? ` (en fazla ${cfg.bransMax})` : ''}</p>
          <div class="relative h-64"><canvas data-chart="trend" role="img" aria-label="Branş denemelerinde net gelişimi grafiği"></canvas></div>
        </div>`;
      drawTrend(chartsBox.querySelector('[data-chart="trend"]'), asc, cfg.bransMax);
    }

    // Liste (tablo görünümü)
    $('[data-role="list-title"]').textContent = tab === 'genel' ? 'Genel Denemeler' : `Branş Denemeleri (${bransSubject})`;
    const listBox = $('[data-role="list"]');
    if (!list.length) {
      listBox.innerHTML = '';
    } else {
      listBox.innerHTML = desc.map(d => `
        <div class="bg-white rounded-2xl p-4 md:p-5 shadow-lg shadow-purple-950/10">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <p class="font-extrabold text-slate-900 truncate">${esc(d.title)}</p>
              <p class="text-xs font-semibold text-slate-500 mt-0.5">${esc(longDate(d.date))} · ${d.total_dogru} D / ${d.total_yanlis} Y${d.created_by === 'admin' ? ' · Ömer Hoca ekledi' : ''}</p>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <span class="px-3 py-1.5 rounded-xl bg-[#6b46ff] text-[#d4ff00] font-black tabular-nums">${fmtNet(d.total_net)} net</span>
              ${opts.canDelete?.(d) ? `<button type="button" data-del="${esc(d.id)}" class="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors" title="Denemeyi sil" aria-label="${esc(d.title)} denemesini sil">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
              </button>` : ''}
            </div>
          </div>
          ${(d.subjects || []).length > 1 ? `
          <div class="flex flex-wrap gap-1.5 mt-3">
            ${d.subjects.map(s => `<span class="px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-bold text-slate-700">${esc(s.name)}: <span class="text-slate-900 tabular-nums">${fmtNet(s.net)}</span></span>`).join('')}
          </div>` : ''}
        </div>`).join('');
      listBox.querySelectorAll('[data-del]').forEach(btn => btn.addEventListener('click', async () => {
        const d = all.find(x => x.id === btn.dataset.del);
        if (!d || !confirm(`"${d.title}" denemesini silmek istediğine emin misin?`)) return;
        try {
          await opts.onDelete(d.id);
        } catch (err) {
          if (window.toast) window.toast.error('Silinemedi: ' + (err?.message || err));
        }
      }));
    }
  }

  // ---------------- Grafik çizimi ----------------
  const baseFont = { family: "'Plus Jakarta Sans', sans-serif", size: 12, weight: '600' };

  function tooltipStyle() {
    return {
      backgroundColor: '#ffffff',
      titleColor: INK,
      bodyColor: INK,
      borderColor: 'rgba(15,23,42,0.12)',
      borderWidth: 1,
      padding: 10,
      cornerRadius: 10,
      displayColors: false,
      titleFont: { ...baseFont, weight: '800' },
      bodyFont: baseFont,
    };
  }

  function drawTrend(canvas, asc, maxY) {
    if (!window.Chart) return;
    const chart = new window.Chart(canvas, {
      type: 'line',
      data: {
        labels: asc.map(d => shortDate(d.date)),
        datasets: [{
          data: asc.map(d => d.total_net),
          borderColor: PURPLE,
          borderWidth: 2,
          backgroundColor: 'rgba(107, 70, 255, 0.08)',
          fill: true,
          tension: 0.25,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBackgroundColor: PURPLE,
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          pointHitRadius: 16,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            ...tooltipStyle(),
            callbacks: {
              title: items => asc[items[0].dataIndex].title,
              label: item => {
                const d = asc[item.dataIndex];
                return [`${longDate(d.date)}`, `Net: ${fmtNet(d.total_net)}  (${d.total_dogru} D / ${d.total_yanlis} Y)`];
              },
            },
          },
        },
        scales: {
          x: { grid: { display: false }, border: { display: false }, ticks: { color: MUTED, font: baseFont, maxRotation: 0, autoSkip: true } },
          y: {
            beginAtZero: true,
            ...(maxY ? { suggestedMax: maxY } : {}),
            grid: { color: GRID },
            border: { display: false },
            ticks: { color: MUTED, font: baseFont, precision: 0 },
          },
        },
      },
    });
    charts.push(chart);
  }

  function drawSubjects(canvas, deneme) {
    if (!window.Chart || !deneme) return;
    const maxBy = Object.fromEntries(cfg.subjects.map(s => [s.name, s.max]));
    const subjects = deneme.subjects || [];
    // Soru sayıları farklı olduğunda (LGS'de 20 ve 10) dersleri karşılaştırılabilir kılmak için
    // başarı yüzdesi (net / soru sayısı) gösterilir; soru sayısı bilinmiyorsa net gösterilir.
    const allMax = subjects.length > 0 && subjects.every(s => maxBy[s.name]);
    const value = s => (allMax ? Math.max(0, Math.round((s.net / maxBy[s.name]) * 1000) / 10) : s.net);
    const chart = new window.Chart(canvas, {
      type: 'bar',
      data: {
        labels: subjects.map(s => s.name),
        datasets: [{
          data: subjects.map(value),
          backgroundColor: PURPLE,
          hoverBackgroundColor: PURPLE_DARK,
          borderRadius: 4,
          borderSkipped: 'start',
          maxBarThickness: 18,
        }],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            ...tooltipStyle(),
            callbacks: {
              title: items => subjects[items[0].dataIndex].name,
              label: item => {
                const s = subjects[item.dataIndex];
                const max = maxBy[s.name];
                const lines = [`Net: ${fmtNet(s.net)}${max ? ` / ${max} soru` : ''}  (${s.dogru} D / ${s.yanlis} Y)`];
                if (allMax) lines.unshift(`Başarı: %${value(s).toLocaleString('tr-TR')}`);
                return lines;
              },
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            ...(allMax ? { max: 100 } : {}),
            grid: { color: GRID },
            border: { display: false },
            ticks: { color: MUTED, font: baseFont, precision: 0, ...(allMax ? { callback: v => `%${v}` } : {}) },
          },
          y: { grid: { display: false }, border: { display: false }, ticks: { color: INK, font: { ...baseFont, weight: '700' } } },
        },
      },
    });
    charts.push(chart);
  }

  renderForm();
  render();

  return {
    openForm,
    update(list) {
      all = list.map(d => ({ ...d, _created: d.createdAt?.toMillis?.() || 0 }));
      render();
    },
    destroy() {
      destroyCharts();
      root.innerHTML = '';
    },
  };
}
