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


// Sihirbaz animasyonları (sayfaya bir kez eklenir)
function injectWizardStyles() {
  if (document.getElementById('dn-wizard-styles')) return;
  const st = document.createElement('style');
  st.id = 'dn-wizard-styles';
  st.textContent = `
    @keyframes dnFade { from { opacity: 0; transform: translateX(18px); } to { opacity: 1; transform: none; } }
    @keyframes dnScale { 0% { transform: scale(0); } 70% { transform: scale(1.12); } 100% { transform: scale(1); } }
    @keyframes dnDraw { to { stroke-dashoffset: 0; } }
    @keyframes dnUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
    .dn-step { animation: dnFade .35s cubic-bezier(.16,1,.3,1) both; }
    .dn-check-bg { transform-origin: 60px 60px; animation: dnScale .5s cubic-bezier(.34,1.56,.64,1) both; }
    .dn-check-ring { stroke-dasharray: 340; stroke-dashoffset: 340; transform: rotate(-90deg); transform-origin: 60px 60px; animation: dnDraw .6s ease-out .15s forwards; }
    .dn-check-mark { stroke-dasharray: 80; stroke-dashoffset: 80; animation: dnDraw .4s ease-out .6s forwards; }
    .dn-pop { opacity: 0; animation: dnUp .4s ease-out .7s forwards; }
    @media (prefers-reduced-motion: reduce) {
      .dn-step, .dn-check-bg, .dn-check-ring, .dn-check-mark, .dn-pop { animation: none !important; opacity: 1 !important; stroke-dashoffset: 0 !important; }
    }`;
  document.head.appendChild(st);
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

  // ---------------- Deneme ekleme sihirbazı (2 adım) ----------------
  injectWizardStyles();

  let step = 1;
  let draft = null;

  function newDraft(type) {
    return {
      type: type === 'brans' || type === 'genel' ? type : tab,
      title: '',
      date: todayIso(),
      vals: { genel: cfg.subjects.map(() => ({ d: '', y: '' })), brans: [{ d: '', y: '' }] },
    };
  }

  function subjectRows(type = draft?.type || tab) {
    return type === 'genel'
      ? cfg.subjects
      : [{ name: bransSubject, max: cfg.bransMax }];
  }

  function openForm(type) {
    draft = newDraft(type);
    step = 1;
    renderForm();
    if (!dialog.open) dialog.showModal();
    focusStep();
  }
  function closeForm() {
    clearTimeout(autoCloseTimer);
    if (dialog.open) dialog.close();
  }
  let autoCloseTimer = null;
  // Pencerenin dışına tıklayınca kapansın (başarı ekranında da)
  dialog.addEventListener('click', e => { if (e.target === dialog) closeForm(); });

  root.querySelectorAll('.dtab').forEach(b => b.addEventListener('click', () => { tab = b.dataset.dtab; render(); }));
  $('[data-role="toggle-form"]').addEventListener('click', () => openForm());

  function focusStep() {
    setTimeout(() => {
      const el = step === 1 ? form.querySelector('[name="title"]') : form.querySelector('[name="d0"]');
      el?.focus();
    }, 40);
  }

  function rowValues() {
    return subjectRows().map((s, i) => {
      const v = draft.vals[draft.type][i];
      const d = Math.max(0, parseInt(v.d || '0', 10) || 0);
      const y = Math.max(0, parseInt(v.y || '0', 10) || 0);
      return { name: s.name, max: s.max, dogru: d, yanlis: y, net: calcNet(d, y, cfg.penalty) };
    });
  }

  function stepper() {
    const item = (n, label, short) => {
      const state = step === 'done' || step > n ? 'done' : step === n ? 'current' : 'todo';
      const circle = state === 'done'
        ? `<span class="w-8 h-8 rounded-full bg-[#d4ff00] text-[#1b004e] flex items-center justify-center"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="3.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"></path></svg></span>`
        : `<span class="w-8 h-8 rounded-full flex items-center justify-center font-black text-sm ${state === 'current' ? 'bg-[#6b46ff] text-white ring-4 ring-[#6b46ff]/20' : 'bg-slate-100 text-slate-400'}">${n}</span>`;
      return `
        <li class="flex items-center gap-2 min-w-0" ${state === 'current' ? 'aria-current="step"' : ''}>
          ${circle}
          <span class="text-sm font-extrabold whitespace-nowrap ${state === 'todo' ? 'text-slate-400' : 'text-slate-900'}"><span class="sm:hidden">${short}</span><span class="hidden sm:inline">${label}</span></span>
        </li>`;
    };
    const lineDone = step === 'done' || step > 1;
    return `
      <ol class="flex items-center gap-3 mb-6" aria-label="Adımlar">
        ${item(1, 'Deneme bilgisi', 'Bilgiler')}
        <li class="flex-1 h-1 rounded-full ${lineDone ? 'bg-[#6b46ff]' : 'bg-slate-100'} transition-colors" aria-hidden="true"></li>
        ${item(2, 'Doğru / Yanlış', 'Sonuçlar')}
      </ol>`;
  }

  const closeBtn = `
    <button type="button" data-role="close" class="p-2 -m-1 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-100" aria-label="Kapat">
      <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"></path></svg>
    </button>`;

  const errorBox = `<p data-role="form-error" class="hidden mt-4 text-sm font-semibold text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3" role="alert"></p>`;

  function typeCard(type, title, sub) {
    const on = draft.type === type;
    return `
      <label class="relative cursor-pointer rounded-2xl border-2 p-4 transition-all ${on ? 'border-[#6b46ff] bg-[#6b46ff]/5' : 'border-slate-200 hover:border-slate-300'}">
        <input type="radio" name="type" value="${type}" ${on ? 'checked' : ''} class="sr-only">
        <span class="block font-extrabold text-slate-900 pr-6">${title}</span>
        <span class="block text-xs font-semibold text-slate-500 mt-0.5">${sub}</span>
        <span class="absolute top-3 right-3 w-5 h-5 rounded-full border-2 flex items-center justify-center ${on ? 'border-[#6b46ff] bg-[#6b46ff]' : 'border-slate-300'}" aria-hidden="true">
          ${on ? '<span class="w-2 h-2 rounded-full bg-white"></span>' : ''}
        </span>
      </label>`;
  }

  function dateChip(label, iso) {
    const on = draft.date === iso;
    return `<button type="button" data-date="${iso}" class="px-3 py-1.5 rounded-full text-xs font-extrabold transition-colors ${on ? 'bg-[#6b46ff] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">${label}</button>`;
  }

  function renderForm() {
    if (step === 1) renderStep1();
    else if (step === 2) renderStep2();
    else renderDone();
    form.querySelector('[data-role="close"]')?.addEventListener('click', closeForm);
    form.querySelector('[data-role="cancel"]')?.addEventListener('click', closeForm);
  }

  function renderStep1() {
    const yesterday = (() => { const d = new Date(); d.setDate(d.getDate() - 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
    const placeholder = draft.type === 'genel' ? `Örn: ${cfg.label} Deneme 3` : `Örn: ${bransSubject} Branş Denemesi 5`;
    form.innerHTML = `
      <div class="flex items-start justify-between gap-3 mb-5">
        <div>
          <p class="text-xs font-extrabold uppercase tracking-wide text-[#6b46ff]">Adım 1 / 2</p>
          <h4 class="text-xl font-black text-slate-900 mt-0.5">Deneme Ekle</h4>
        </div>
        ${closeBtn}
      </div>
      ${stepper()}
      <div class="dn-step space-y-5">
        <fieldset>
          <legend class="block text-sm font-bold text-slate-700 mb-2">Deneme türü</legend>
          <div class="grid grid-cols-2 gap-3">
            ${typeCard('genel', 'Genel Deneme', `${esc(cfg.label)} · ${cfg.subjects.length} ders`)}
            ${typeCard('brans', 'Branş Denemesi', esc(bransSubject))}
          </div>
        </fieldset>
        <div>
          <label class="block text-sm font-bold text-slate-700 mb-1.5" for="d-title">Deneme adı</label>
          <input id="d-title" name="title" type="text" maxlength="80" value="${esc(draft.title)}" placeholder="${esc(placeholder)}" autocomplete="off" class="w-full px-4 py-3.5 rounded-2xl border border-slate-200 bg-slate-50 text-base font-bold focus:outline-none focus:ring-2 focus:ring-[#6b46ff] focus:bg-white">
        </div>
        <div>
          <label class="block text-sm font-bold text-slate-700 mb-1.5" for="d-date">Tarih</label>
          <div class="flex flex-wrap items-center gap-2">
            <input id="d-date" name="date" type="date" value="${esc(draft.date)}" max="${todayIso()}" class="px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-bold focus:outline-none focus:ring-2 focus:ring-[#6b46ff] focus:bg-white">
            ${dateChip('Bugün', todayIso())}
            ${dateChip('Dün', yesterday)}
          </div>
        </div>
      </div>
      ${errorBox}
      <div class="flex items-center justify-between gap-3 mt-7">
        <button type="button" data-role="cancel" class="px-5 py-3 rounded-2xl font-bold text-slate-600 hover:bg-slate-100">Vazgeç</button>
        <button type="submit" class="bg-[#6b46ff] hover:bg-[#5835ea] text-white pl-6 pr-5 py-3 rounded-2xl font-extrabold shadow-md active:scale-95 transition-all flex items-center gap-2">
          Sonraki
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="3" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"></path></svg>
        </button>
      </div>`;

    form.querySelectorAll('input[name="type"]').forEach(r => r.addEventListener('change', () => {
      draft.type = r.value;
      draft.title = form.querySelector('[name="title"]').value;
      renderForm();
    }));
    form.querySelector('[name="title"]').addEventListener('input', e => { draft.title = e.target.value; });
    form.querySelector('[name="date"]').addEventListener('input', e => { draft.date = e.target.value; renderChipsOnly(); });
    form.querySelectorAll('[data-date]').forEach(b => b.addEventListener('click', () => {
      draft.date = b.dataset.date;
      form.querySelector('[name="date"]').value = draft.date;
      renderChipsOnly();
    }));
  }

  function renderChipsOnly() {
    form.querySelectorAll('[data-date]').forEach(b => {
      const on = b.dataset.date === draft.date;
      b.className = `px-3 py-1.5 rounded-full text-xs font-extrabold transition-colors ${on ? 'bg-[#6b46ff] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`;
    });
  }

  function renderStep2() {
    const rows = subjectRows();
    const vals = draft.vals[draft.type];
    const inputCls = 'w-full text-center px-2 py-2.5 rounded-xl border-2 bg-white font-black text-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-[#6b46ff]';
    form.innerHTML = `
      <div class="flex items-start justify-between gap-3 mb-5">
        <div>
          <p class="text-xs font-extrabold uppercase tracking-wide text-[#6b46ff]">Adım 2 / 2</p>
          <h4 class="text-xl font-black text-slate-900 mt-0.5">Doğru ve yanlışlarını gir</h4>
        </div>
        ${closeBtn}
      </div>
      ${stepper()}
      <div class="dn-step">
        <div class="flex items-center justify-between gap-3 bg-slate-50 rounded-2xl px-4 py-3 mb-4">
          <div class="min-w-0">
            <p class="font-extrabold text-slate-900 truncate">${esc(draft.title)}</p>
            <p class="text-xs font-semibold text-slate-500">${draft.type === 'genel' ? 'Genel deneme' : 'Branş denemesi'} · ${esc(longDate(draft.date))} · ${cfg.penalty} yanlış 1 doğruyu götürür</p>
          </div>
          <button type="button" data-role="back-edit" class="shrink-0 text-xs font-extrabold text-[#6b46ff] hover:underline">Düzenle</button>
        </div>

        <div class="grid grid-cols-3 sm:grid-cols-[1fr_5.5rem_5.5rem_4.5rem] gap-x-2 sm:gap-x-3 px-3 mb-1 text-[11px] font-extrabold uppercase tracking-wide text-slate-500" aria-hidden="true">
          <span class="hidden sm:block">Ders</span><span class="text-center text-emerald-700">Doğru</span><span class="text-center text-rose-600">Yanlış</span><span class="text-center sm:text-right">Net</span>
        </div>
        <div class="space-y-2">
          ${rows.map((s, i) => `
            <div data-row="${i}" class="grid grid-cols-3 sm:grid-cols-[1fr_5.5rem_5.5rem_4.5rem] gap-x-2 sm:gap-x-3 gap-y-1.5 items-center rounded-2xl bg-slate-50 px-3 py-2.5 transition-colors">
              <div class="col-span-3 sm:col-span-1 min-w-0 flex sm:block items-baseline gap-2">
                <p class="font-extrabold text-slate-900 text-sm leading-tight">${esc(s.name)}</p>
                ${s.max ? `<p class="text-[11px] font-semibold text-slate-500">${s.max} soru</p>` : ''}
              </div>
              <input type="number" inputmode="numeric" min="0" ${s.max ? `max="${s.max}"` : ''} step="1" name="d${i}" value="${esc(vals[i].d)}" placeholder="0" aria-label="${esc(s.name)} doğru" class="${inputCls} border-emerald-200 text-emerald-800">
              <input type="number" inputmode="numeric" min="0" ${s.max ? `max="${s.max}"` : ''} step="1" name="y${i}" value="${esc(vals[i].y)}" placeholder="0" aria-label="${esc(s.name)} yanlış" class="${inputCls} border-rose-200 text-rose-700">
              <span class="text-center sm:text-right font-black text-slate-900 text-lg sm:text-base tabular-nums" data-net="${i}">0</span>
            </div>
            <p data-row-err="${i}" class="hidden text-xs font-bold text-red-600 px-3 -mt-1"></p>`).join('')}
        </div>

        <div class="mt-4 rounded-2xl bg-[#6b46ff] text-white px-5 py-4 flex items-center justify-between gap-3">
          <div class="text-sm font-bold text-white/85"><span data-total="d">0</span> doğru · <span data-total="y">0</span> yanlış</div>
          <div class="text-right">
            <p class="text-[11px] font-extrabold uppercase tracking-wide text-white/70">Toplam net</p>
            <p class="text-3xl font-black text-[#d4ff00] tabular-nums leading-none mt-0.5" data-total="net">0</p>
          </div>
        </div>
      </div>
      ${errorBox}
      <div class="flex items-center justify-between gap-3 mt-6">
        <button type="button" data-role="back" class="pl-4 pr-5 py-3 rounded-2xl font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-1.5">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="3" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7"></path></svg>
          Geri
        </button>
        <button type="submit" data-role="save" class="bg-[#6b46ff] hover:bg-[#5835ea] text-white px-7 py-3 rounded-2xl font-extrabold shadow-md active:scale-95 transition-all disabled:opacity-60">Kaydet</button>
      </div>`;

    const goBack = () => { step = 1; renderForm(); focusStep(); };
    form.querySelector('[data-role="back"]').addEventListener('click', goBack);
    form.querySelector('[data-role="back-edit"]').addEventListener('click', goBack);
    form.querySelectorAll('input[type="number"]').forEach(inp => inp.addEventListener('input', () => {
      const i = Number(inp.name.slice(1));
      draft.vals[draft.type][i][inp.name[0]] = inp.value;
      updateTotals();
    }));
    updateTotals();
  }

  function updateTotals() {
    const rows = rowValues();
    rows.forEach((r, i) => {
      form.querySelector(`[data-net="${i}"]`).textContent = fmtNet(r.net);
      const over = r.max && r.dogru + r.yanlis > r.max;
      const rowEl = form.querySelector(`[data-row="${i}"]`);
      rowEl.classList.toggle('bg-red-50', !!over);
      rowEl.classList.toggle('bg-slate-50', !over);
      const err = form.querySelector(`[data-row-err="${i}"]`);
      err.textContent = over ? `Doğru + yanlış en fazla ${r.max} olabilir.` : '';
      err.classList.toggle('hidden', !over);
    });
    form.querySelector('[data-total="d"]').textContent = rows.reduce((a, r) => a + r.dogru, 0);
    form.querySelector('[data-total="y"]').textContent = rows.reduce((a, r) => a + r.yanlis, 0);
    form.querySelector('[data-total="net"]').textContent = fmtNet(rows.reduce((a, r) => a + r.net, 0));
  }

  function renderDone(saved) {
    form.innerHTML = `
      <div class="flex justify-end">${closeBtn}</div>
      <div class="flex flex-col items-center text-center pt-2 pb-6 px-2" role="status" aria-live="polite">
        <svg class="dn-check w-28 h-28" viewBox="0 0 120 120" aria-hidden="true">
          <circle class="dn-check-bg" cx="60" cy="60" r="54" fill="#d4ff00"></circle>
          <circle class="dn-check-ring" cx="60" cy="60" r="54" fill="none" stroke="#6b46ff" stroke-width="8" stroke-linecap="round"></circle>
          <path class="dn-check-mark" d="M38 62 L54 77 L84 45" fill="none" stroke="#1b004e" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"></path>
        </svg>
        <h4 class="dn-pop text-2xl font-black text-slate-900 mt-5">Eklendi!</h4>
        ${saved ? `<p class="dn-pop text-slate-600 font-semibold mt-1" style="animation-delay:.75s">${esc(saved.title)} · <span class="font-black text-[#6b46ff]">${fmtNet(saved.total_net)} net</span></p>` : ''}
        <button type="button" data-role="cancel" class="dn-pop mt-6 bg-[#6b46ff] hover:bg-[#5835ea] text-white px-8 py-3 rounded-2xl font-extrabold shadow-md active:scale-95 transition-all" style="animation-delay:.85s">Tamam</button>
      </div>`;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = form.querySelector('[data-role="form-error"]');
    const showErr = msg => { errBox.textContent = msg; errBox.classList.remove('hidden'); };
    errBox?.classList.add('hidden');

    // Adım 1 -> Adım 2
    if (step === 1) {
      draft.title = form.querySelector('[name="title"]').value.trim();
      draft.date = form.querySelector('[name="date"]').value;
      if (!draft.title) { showErr('Deneme adını yaz.'); form.querySelector('[name="title"]').focus(); return; }
      if (!draft.date) { showErr('Deneme tarihini seç.'); return; }
      if (draft.date > todayIso()) { showErr('Tarih bugünden sonra olamaz.'); return; }
      step = 2;
      renderForm();
      focusStep();
      return;
    }
    if (step !== 2) return;

    // Adım 2 -> Kaydet
    const rows = rowValues();
    const over = rows.find(r => r.max && r.dogru + r.yanlis > r.max);
    if (over) return showErr(`${over.name}: doğru + yanlış en fazla ${over.max} olabilir.`);
    if (rows.every(r => r.dogru === 0 && r.yanlis === 0)) return showErr('En az bir ders için doğru veya yanlış sayısı gir.');

    const data = {
      type: draft.type,
      title: draft.title,
      date: draft.date,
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
      // Eklenen denemenin sekmesini göster
      if (tab !== data.type) { tab = data.type; render(); }
      step = 'done';
      renderDone(data);
      form.querySelector('[data-role="close"]')?.addEventListener('click', closeForm);
      form.querySelector('[data-role="cancel"]')?.addEventListener('click', closeForm);
      form.querySelector('[data-role="cancel"]')?.focus();
      clearTimeout(autoCloseTimer);
      autoCloseTimer = setTimeout(closeForm, 2600);
    } catch (err) {
      showErr('Kaydedilemedi: ' + (err?.message || err));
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
