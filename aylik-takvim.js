// Aylık takvim: ödev teslim tarihlerini ve denemeleri gösterir.
// createCalendar(root) -> { update(events) }
// event: { date: 'YYYY-MM-DD', type: 'odev' | 'deneme', title, status: 'bekliyor'|'gecikti'|'tamam'|'deneme', detail? }

const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const DAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

const STYLE = {
  bekliyor: { chip: 'bg-[#6b46ff] text-white', dot: 'bg-[#6b46ff]', label: 'Ödev' },
  gecikti: { chip: 'bg-red-500 text-white', dot: 'bg-red-500', label: 'Gecikmiş ödev' },
  tamam: { chip: 'bg-emerald-100 text-emerald-800 line-through decoration-emerald-600/50', dot: 'bg-emerald-500', label: 'Tamamlanan ödev' },
  deneme: { chip: 'bg-[#d4ff00] text-[#1b004e]', dot: 'bg-[#b8de00] ring-1 ring-[#1b004e]/30', label: 'Deneme' },
};

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function iso(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function createCalendar(root) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  let view = new Date(today.getFullYear(), today.getMonth(), 1);
  let selected = iso(today);
  let byDate = {};

  root.innerHTML = `
    <div class="bg-white rounded-[2rem] p-4 sm:p-6 shadow-lg shadow-purple-950/10">
      <div class="flex items-center justify-between gap-2 mb-4">
        <h3 class="text-xl sm:text-2xl font-black text-slate-900" data-role="title" aria-live="polite"></h3>
        <div class="flex items-center gap-1.5">
          <button type="button" data-role="today" class="px-3 py-2 rounded-xl text-xs font-extrabold text-[#6b46ff] bg-[#6b46ff]/10 hover:bg-[#6b46ff]/20 transition-colors">Bugün</button>
          <button type="button" data-role="prev" class="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors" aria-label="Önceki ay">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="3" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7"></path></svg>
          </button>
          <button type="button" data-role="next" class="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors" aria-label="Sonraki ay">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="3" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"></path></svg>
          </button>
        </div>
      </div>
      <div class="grid grid-cols-7 gap-1 sm:gap-1.5 mb-1.5" aria-hidden="true">
        ${DAYS.map((d, i) => `<div class="text-center text-[11px] font-extrabold uppercase tracking-wide ${i > 4 ? 'text-[#6b46ff]/70' : 'text-slate-400'}">${d}</div>`).join('')}
      </div>
      <div class="grid grid-cols-7 gap-1 sm:gap-1.5" data-role="grid"></div>
      <div class="flex flex-wrap gap-x-4 gap-y-1.5 mt-4 text-xs font-bold text-slate-600">
        ${['bekliyor', 'gecikti', 'tamam', 'deneme'].map(k => `<span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full ${STYLE[k].dot}"></span>${STYLE[k].label}</span>`).join('')}
      </div>
      <div class="mt-4 pt-4 border-t border-slate-100" data-role="detail"></div>
    </div>`;

  const $ = s => root.querySelector(s);
  $('[data-role="prev"]').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); render(); });
  $('[data-role="next"]').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); render(); });
  $('[data-role="today"]').addEventListener('click', () => { view = new Date(today.getFullYear(), today.getMonth(), 1); selected = iso(today); render(); });

  function render() {
    $('[data-role="title"]').textContent = `${MONTHS[view.getMonth()]} ${view.getFullYear()}`;
    const first = new Date(view.getFullYear(), view.getMonth(), 1);
    const offset = (first.getDay() + 6) % 7; // Pazartesi ile başla
    const start = new Date(first); start.setDate(1 - offset);
    const daysInMonth = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    const cells = Math.ceil((offset + daysInMonth) / 7) * 7;

    let html = '';
    for (let i = 0; i < cells; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const key = iso(d);
      const inMonth = d.getMonth() === view.getMonth();
      const isToday = key === iso(today);
      const isSel = key === selected;
      const evs = byDate[key] || [];
      const label = `${d.getDate()} ${MONTHS[d.getMonth()]}${evs.length ? `, ${evs.length} kayıt` : ''}`;
      html += `
        <button type="button" data-day="${key}" aria-label="${esc(label)}" ${isSel ? 'aria-pressed="true"' : ''}
          class="relative text-left rounded-xl sm:rounded-2xl p-1 sm:p-1.5 h-14 sm:h-24 flex flex-col transition-all
            ${isSel ? 'ring-2 ring-[#6b46ff] bg-[#6b46ff]/5' : 'hover:bg-slate-50'}
            ${inMonth ? '' : 'opacity-35'}">
          <span class="text-xs sm:text-sm font-extrabold w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center shrink-0
            ${isToday ? 'bg-[#6b46ff] text-[#d4ff00]' : 'text-slate-800'}">${d.getDate()}</span>
          <span class="flex flex-wrap gap-0.5 mt-auto sm:hidden">
            ${evs.slice(0, 4).map(e => `<span class="w-1.5 h-1.5 rounded-full ${STYLE[e.status].dot}"></span>`).join('')}
          </span>
          <span class="hidden sm:flex flex-col gap-0.5 mt-1 min-w-0">
            ${evs.slice(0, 2).map(e => `<span class="truncate rounded-md px-1.5 py-0.5 text-[10px] font-extrabold leading-tight ${STYLE[e.status].chip}">${esc(e.title)}</span>`).join('')}
            ${evs.length > 2 ? `<span class="text-[10px] font-extrabold text-slate-500 px-1">+${evs.length - 2} daha</span>` : ''}
          </span>
        </button>`;
    }
    const grid = $('[data-role="grid"]');
    grid.innerHTML = html;
    grid.querySelectorAll('[data-day]').forEach(b => b.addEventListener('click', () => {
      selected = b.dataset.day;
      const d = new Date(selected + 'T00:00:00');
      if (d.getMonth() !== view.getMonth()) view = new Date(d.getFullYear(), d.getMonth(), 1);
      render();
    }));
    renderDetail();
  }

  function renderDetail() {
    const d = new Date(selected + 'T00:00:00');
    const evs = byDate[selected] || [];
    const dayName = d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });
    $('[data-role="detail"]').innerHTML = `
      <p class="text-sm font-extrabold text-slate-900 mb-2">${esc(dayName)}</p>
      ${evs.length ? `<ul class="space-y-1.5">
        ${evs.map(e => `
          <li class="flex items-center gap-2.5">
            <span class="shrink-0 px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wide ${STYLE[e.status].chip.replace(/line-through[^ ]*|decoration-[^ ]*/g, '')}">${esc(STYLE[e.status].label)}</span>
            <span class="min-w-0 flex-1 truncate font-bold text-slate-800 ${e.status === 'tamam' ? 'line-through text-slate-500' : ''}">${esc(e.title)}</span>
            ${e.detail ? `<span class="shrink-0 text-xs font-extrabold text-slate-500 tabular-nums">${esc(e.detail)}</span>` : ''}
          </li>`).join('')}
      </ul>` : '<p class="text-sm font-semibold text-slate-500">Bu gün için ödev ya da deneme yok.</p>'}`;
  }

  render();

  return {
    update(events) {
      byDate = {};
      const order = { gecikti: 0, bekliyor: 1, deneme: 2, tamam: 3 };
      events.filter(e => e.date).forEach(e => { (byDate[e.date] ||= []).push(e); });
      Object.values(byDate).forEach(list => list.sort((a, b) => order[a.status] - order[b.status]));
      render();
    },
  };
}
