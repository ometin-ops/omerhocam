// Aylık ders planı: tarih verilmiş ders videolarını iki görünümle gösterir:
//  Bilet: haftalara göre bilet kartları · Yol: kıvrılan, mevsimli bir yol üstünde duraklar
// opts.isler(iso) -> öğrencinin o günkü kendi planları; opts.onGun(iso) -> güne tıklanınca
// const plan = createLessonPlan(root, { me: () => ({ name, avatarUrl }), isler, onGun }); plan.update(videos, progressByVideoId)

import { icon } from './ikon.js';
import { roadHtml, ROAD_CSS, ROAD_SEASONS } from './yol.js';
import { getTheme } from './tema.js';
import { ozelGun, ozelSvgHtml } from './ozelgun.js';

const MODE_KEY = 'omerhocam-plan-gorunum';
const SEASON_KEY = 'omerhocam-yol-mevsim';
const load = k => { try { return localStorage.getItem(k); } catch { return null; } };
const save = (k, v) => { try { localStorage.setItem(k, v); } catch { /* gizli sekme */ } };

const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const DAYS = ['PAZ', 'PZT', 'SAL', 'ÇAR', 'PER', 'CUM', 'CMT'];
const COLORS = ['#FFC629', '#FF8A6B', '#3CC9A6', '#4DB5F0', '#FF7EB3', '#F5A524', '#8E7CFF', '#2BB3C0', '#F2706B', '#59B85C'];

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function colorFor(key) {
  let h = 0;
  for (const ch of String(key || '')) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return COLORS[h % COLORS.length];
}
function parseIso(iso) {
  const [y, m, d] = String(iso || '').split('-').map(Number);
  return y ? new Date(y, m - 1, d) : null;
}
function mondayOf(d) {
  const x = new Date(d); x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}

function injectStyles() {
  if (document.getElementById('dersplani-styles')) return;
  const st = document.createElement('style');
  st.id = 'dersplani-styles';
  st.textContent = `
    .tk { display: block; filter: drop-shadow(0 8px 14px rgba(45,42,74,.12)); transition: transform .2s, filter .2s; }
    .tk:hover { transform: translateY(-3px); filter: drop-shadow(0 14px 20px rgba(45,42,74,.18)); }
    .tk-card { position: relative; display: flex; min-height: 8.5rem; border-radius: 1.4rem; overflow: hidden; background: #fff;
      -webkit-mask: radial-gradient(circle at 4.6rem 0, transparent .62rem, #000 .66rem) top / 100% 51% no-repeat, radial-gradient(circle at 4.6rem 100%, transparent .62rem, #000 .66rem) bottom / 100% 51% no-repeat;
              mask: radial-gradient(circle at 4.6rem 0, transparent .62rem, #000 .66rem) top / 100% 51% no-repeat, radial-gradient(circle at 4.6rem 100%, transparent .62rem, #000 .66rem) bottom / 100% 51% no-repeat; }
    .tk-strip { width: 4.6rem; flex-shrink: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .15rem; color: #fff; text-align: center; line-height: 1; }
    .tk-strip .d { font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: 2rem; }
    .tk-strip .m { font-weight: 900; font-size: .66rem; letter-spacing: .12em; opacity: .95; }
    .tk-strip .today { margin-top: .3rem; padding: .15rem .4rem; border-radius: .45rem; background: #fff; font-size: .56rem; font-weight: 900; letter-spacing: .06em; }
    .tk-body { position: relative; flex: 1; min-width: 0; padding: .85rem 1rem .85rem 1.2rem; display: flex; flex-direction: column; }
    .tk.is-today .tk-body { background: linear-gradient(180deg, #fff, #FFF4EF); }
    .tk.is-done .tk-body { background: linear-gradient(180deg, #fff, #EEFBF6); }
    .tk-btn { flex-shrink: 0; display: flex; align-items: center; justify-content: center; gap: .3rem; padding: .45rem .9rem; white-space: nowrap; border-radius: 9999px; border: 2px solid var(--primary, #FFC629); color: var(--vurgu, #B5500B); font-weight: 900; font-size: .85rem; transition: all .15s; }
    .tk:hover .tk-btn { background: var(--primary, #FFC629); color: var(--on, #2D2A4A); }
    .tk.is-done .tk-btn { border-color: #3CC9A6; color: #138A6C; background: #DDF7EF; }
    .mp { padding: .55rem .8rem; border-radius: 9999px; font-weight: 900; font-size: .9rem; color: #475569; transition: all .2s; white-space: nowrap; }
    .mp:hover { color: #0f172a; }
    .mp.is-on { background: var(--primary, #FFC629); color: var(--on, #2D2A4A); }
    @media (min-width: 640px) { .mp { padding: .55rem 1.1rem; } }
    @media (max-width: 380px) { .mp:not(.is-on) { display: none; } }
    .vw { display: inline-flex; gap: .2rem; padding: .25rem; border-radius: 9999px; background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,.05); }
    .vw button { display: inline-flex; align-items: center; gap: .35rem; height: 2.5rem; padding: 0 .95rem; border-radius: 9999px; font-weight: 900; font-size: .88rem; color: #64607F; transition: all .15s; }
    .vw button:hover { color: #2D2A4A; }
    .vw button.is-on { background: #2D2A4A; color: #fff; }
    .dp-day { position: relative; }
    .dp-day[data-yl-gun] { cursor: pointer; transition: transform .15s, box-shadow .15s; } .dp-day[data-yl-gun]:hover { transform: translateY(-2px); box-shadow: 0 10px 18px -10px rgba(45,42,74,.4); } .dp-day:focus-visible { outline: 3px solid #2D2A4A; outline-offset: 1px; }
    .dp-day.is-oz { border-color: #FFC2C6; background: #FFF6F6; }
    .dp-oz { position: absolute; top: -1.15rem; right: -.55rem; z-index: 2; filter: drop-shadow(0 3px 4px rgba(45,42,74,.18)); pointer-events: none; }
    .dp-ozcard { display: flex; align-items: center; gap: .9rem; padding: .75rem 1rem; border-radius: 1.25rem; background: linear-gradient(90deg, #FFF1F1, #fff 70%); border: 2px solid #FFD5D8; }
    .dp-ozban { position: relative; overflow: hidden; display: flex; align-items: center; gap: 1rem; padding: 1rem 1.25rem; border-radius: 1.6rem; background: #fff; border: 2px solid #FFD5D8; box-shadow: 0 14px 30px -22px rgba(228,10,23,.5); color: #2D2A4A; }
    .dp-ozban.is-now { background: linear-gradient(120deg, #E30A17, #FF5A4E); border-color: transparent; color: #fff; }
    .dp-ozban.is-now::after { content: ''; position: absolute; inset: 0; background: linear-gradient(100deg, transparent 30%, rgba(255,255,255,.22) 45%, transparent 60%); animation: dpOzShine 3.2s ease-in-out infinite; }
    @keyframes dpOzShine { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
    .dp-ozban-art { flex-shrink: 0; display: grid; place-items: center; border-radius: 1.25rem; padding: .35rem; background: #FFF4F4; }
    .dp-ozban.is-now .dp-ozban-art { background: rgba(255,255,255,.95); }
    @media (prefers-reduced-motion: reduce) { .dp-ozban.is-now::after { animation: none; } }
    .dp-strip { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: .4rem; }
    .dp-day { display: flex; flex-direction: column; align-items: center; gap: .1rem; padding: .5rem .2rem .45rem; border-radius: 1rem; background: #fff; box-shadow: 0 1px 2px rgba(45,42,74,.05); border: 2px solid transparent; }
    .dp-day .dn { font-size: .66rem; font-weight: 900; letter-spacing: .06em; color: #8B88A6; text-transform: uppercase; }
    .dp-day b { font-family: 'Baloo 2', sans-serif; font-size: 1.15rem; font-weight: 700; line-height: 1.1; color: #2D2A4A; }
    .dp-day .dd { height: .75rem; display: flex; align-items: center; gap: .2rem; }
    .dp-day .dd i { width: .45rem; height: .45rem; border-radius: 9999px; }
    .dp-day .dd em { width: .7rem; height: 2px; border-radius: 2px; background: #F8EFD7; }
    .dp-day.is-we .dn { color: #E77FA2; }
    .dp-day.has { background: #FFF7DF; }
    .dp-day.is-done { background: #E4F8EF; } .dp-day.is-done .dd { color: #138A6C; }
    .dp-day.is-today { border-color: #FF8A6B; background: #FFF4EF; } .dp-day.is-today .dn { color: #E4573E; }
    .dp-day.is-out { background: transparent; box-shadow: none; opacity: .38; }
    @media (max-width: 420px) { .dp-strip { gap: .25rem; } .dp-day { padding: .4rem 0; border-radius: .8rem; } .dp-day .dn { font-size: .58rem; } .dp-day b { font-size: 1rem; } }
    ${ROAD_CSS}
  `;
  document.head.appendChild(st);
}

export function createLessonPlan(root, opts = {}) {
  injectStyles();
  const today = new Date(); today.setHours(0, 0, 0, 0);
  let view = new Date(today.getFullYear(), today.getMonth(), 1);
  let videos = [];
  let prog = {};
  let mode = load(MODE_KEY) === 'bilet' ? 'bilet' : 'yol';
  let season = load(SEASON_KEY);
  let lastW = 0;

  root.innerHTML = `
    <div class="flex flex-wrap items-center gap-2 sm:gap-3 mb-5">
      <div class="flex items-center gap-2 flex-1 sm:flex-none min-w-0">
      <button type="button" data-nav="-1" class="w-11 h-11 shrink-0 rounded-full bg-white hover:bg-white/80 shadow-sm flex items-center justify-center" aria-label="Önceki ay">
        ${icon('chevron-left', 'w-5 h-5', 2.5)}
      </button>
      <div data-months class="flex-1 sm:flex-none min-w-0 flex items-center justify-center gap-1 bg-white rounded-full p-1 shadow-sm overflow-hidden"></div>
      <button type="button" data-nav="1" class="w-11 h-11 shrink-0 rounded-full bg-white hover:bg-white/80 shadow-sm flex items-center justify-center" aria-label="Sonraki ay">
        ${icon('chevron-right', 'w-5 h-5', 2.5)}
      </button>
      </div>
      <div class="vw ml-auto" role="tablist" aria-label="Plan görünümü">
        <button type="button" data-mode="yol" role="tab">${icon('route', 'w-4 h-4', 2.4)}Yol</button>
        <button type="button" data-mode="bilet" role="tab">${icon('ticket', 'w-4 h-4', 2.4)}Bilet</button>
      </div>
      <div data-total class="inline-flex items-center gap-2 bg-[var(--coral,#FF8A6B)] text-white rounded-full px-4 py-2.5 font-black text-sm shadow-md"></div>
    </div>
    <div data-ozbanner></div>
    <div data-weeks class="space-y-7"></div>`;

  const $ = s => root.querySelector(s);
  root.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => {
    mode = b.dataset.mode; save(MODE_KEY, mode); render();
  }));
  const seasonNow = () => (ROAD_SEASONS.some(x => x.key === season) ? season : getTheme());
  window.addEventListener('tema-degisti', () => { if (mode === 'yol' && !load(SEASON_KEY)) render(); });
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      const w = $('[data-weeks]').clientWidth;
      if (mode === 'yol' && w && Math.abs(w - lastW) > 24) render();
    }).observe(root);
  }
  // Güne tıklama (Ctrl/Cmd ile ders bağlantısı yeni sekmede açılabilir)
  const weeksEl = $('[data-weeks]'), gunAc = e => {
    const g = e.target.closest('[data-yl-gun]'); if (!g || !opts.onGun || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); opts.onGun(g.dataset.ylGun);
  };
  weeksEl.addEventListener('click', gunAc);
  weeksEl.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') gunAc(e); });
  root.querySelectorAll('[data-nav]').forEach(b => b.addEventListener('click', () => {
    view = new Date(view.getFullYear(), view.getMonth() + Number(b.dataset.nav), 1);
    render();
  }));

  function stepsOf(v) {
    const p = prog[v.id] || {};
    const steps = [(p.izleme_yuzde || 0) >= 90];
    if ((v.sorular || []).length) steps.push(!!p.soru_toplam);
    if ((v.test || []).length) steps.push(!!p.test_toplam);
    return { done: steps.filter(Boolean).length, total: steps.length, started: !!prog[v.id] };
  }

  function render() {
    root.querySelectorAll('[data-mode]').forEach(b => {
      const on = b.dataset.mode === mode;
      b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on);
    });
    // Ay sekmeleri: önceki, bu, sonraki
    const months = [-1, 0, 1].map(o => new Date(view.getFullYear(), view.getMonth() + o, 1));
    $('[data-months]').innerHTML = months.map((m, i) => `
      <button type="button" class="mp ${i === 1 ? 'is-on' : ''}" data-m="${i - 1}" ${i === 1 ? 'aria-current="true"' : ''}>${MONTHS[m.getMonth()]}${m.getFullYear() !== today.getFullYear() ? ` ${m.getFullYear()}` : ''}</button>`).join('');
    root.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => {
      const o = Number(b.dataset.m);
      if (o) { view = new Date(view.getFullYear(), view.getMonth() + o, 1); render(); }
    }));

    const inMonth = videos
      .map(v => ({ v, d: parseIso(v.tarih) }))
      .filter(x => x.d && x.d.getFullYear() === view.getFullYear() && x.d.getMonth() === view.getMonth())
      .sort((a, b) => a.d - b.d || (a.v.title || '').localeCompare(b.v.title || '', 'tr'));

    const doneLessons = inMonth.filter(x => { const s = stepsOf(x.v); return s.done === s.total; }).length;
    $('[data-total]').innerHTML = `
      ${icon('flag', 'w-4 h-4', 2.5)}
      <span class="tabular-nums">${doneLessons}/${inMonth.length}</span> ders`;

    const weeksBox = $('[data-weeks]');

    // Özel gün afişi: bugün ya da önümüzdeki 7 gün içinde bir özel gün varsa (bu ay görüntülenirken)
    let ozHtml = '';
    if (view.getFullYear() === today.getFullYear() && view.getMonth() === today.getMonth()) {
      for (let k = 0; k <= 7; k++) {
        const d = new Date(today); d.setDate(today.getDate() + k);
        const oz = ozelGun(d);
        if (!oz) continue;
        ozHtml = `<div class="dp-ozban ${k === 0 ? 'is-now' : ''} mb-5">
          <span class="dp-ozban-art">${ozelSvgHtml(oz.key, k === 0 ? 92 : 68)}</span>
          <div class="min-w-0 flex-1">
            <p class="text-xs font-black tracking-[.16em] ${k === 0 ? 'text-white/85' : 'text-[#C00812]'}">${k === 0 ? 'BUGÜN' : k === 1 ? 'YARIN' : `${k} GÜN SONRA`} · ${d.getDate()} ${MONTHS[d.getMonth()].toLocaleUpperCase('tr-TR')}</p>
            <p class="font-display text-xl sm:text-2xl font-semibold leading-tight mt-0.5">${esc(oz.ad)}</p>
            <p class="text-sm font-semibold mt-1 ${k === 0 ? 'text-white/90' : 'text-muted'}">${esc(oz.mesaj)}</p>
          </div>
        </div>`;
        break;
      }
    }
    $('[data-ozbanner]').innerHTML = ozHtml;

    // Ayın tüm günleri (dersi olmayan günler de görünsün)
    const daysIn = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    const allDays = Array.from({ length: daysIn }, (_, i) => {
      const d = new Date(view.getFullYear(), view.getMonth(), i + 1), iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`;
      return { d, iso, isler: opts.isler?.(iso) || [], lessons: inMonth.filter(x => x.d.getDate() === i + 1).map(x => x.v) };
    });

    if (mode === 'yol') {
      const w = weeksBox.clientWidth || root.clientWidth || 800;
      lastW = w;
      const cur = seasonNow();
      weeksBox.innerHTML = `
        <div class="yl-wrap">
          ${roadHtml({ days: allDays, width: w, season: cur, today, stepsOf, colorFor, me: opts.me?.() })}
          <div class="yl-seasons" role="radiogroup" aria-label="Yol mevsimi">${ROAD_SEASONS.map(t => `
            <button type="button" role="radio" aria-checked="${t.key === cur}" class="${t.key === cur ? 'is-on' : ''}" style="--c:${t.color}" data-season="${t.key}" title="${t.label}">${icon(t.icon, 'w-4 h-4', 2.4)}<span>${t.label}</span></button>`).join('')}
          </div>
        </div>`;
      weeksBox.querySelectorAll('[data-season]').forEach(b => b.addEventListener('click', () => {
        season = b.dataset.season; save(SEASON_KEY, season); render();
      }));
      return;
    }

    // Bilet: ayın bütün haftaları; her haftada 7 günlük şerit + o haftanın ders biletleri
    const firstMonday = mondayOf(new Date(view.getFullYear(), view.getMonth(), 1));
    const lastDay = new Date(view.getFullYear(), view.getMonth(), daysIn);
    const weeks = [];
    for (let m = new Date(firstMonday); m <= lastDay; m.setDate(m.getDate() + 7)) weeks.push(new Date(m));
    const MON = MONTHS[view.getMonth()].toLocaleUpperCase('tr-TR');
    const SHORT = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

    weeksBox.innerHTML = weeks.map((mon, wk) => {
      const cells = Array.from({ length: 7 }, (_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return d; });
      const inM = cells.filter(d => d.getMonth() === view.getMonth());
      const range = `${inM[0].getDate()}–${inM[inM.length - 1].getDate()}`;
      const items = inMonth.filter(x => x.d >= cells[0] && x.d <= cells[6]);
      const wDone = items.filter(x => { const s = stepsOf(x.v); return s.done === s.total; }).length;
      const strip = cells.map((d, i) => {
        const out = d.getMonth() !== view.getMonth();
        const gn = out ? null : allDays[d.getDate() - 1], ls = gn?.lessons || [], pl = gn?.isler || [];
        const done = ls.length + pl.length && ls.every(v => { const s = stepsOf(v); return s.done === s.total; }) && pl.every(x => x.bitti);
        const isT = d.getTime() === today.getTime();
        const cls = ['dp-day', out ? 'is-out' : '', ls.length + pl.length ? 'has' : '', done ? 'is-done' : '', isT ? 'is-today' : '', i > 4 ? 'is-we' : ''].join(' ');
        const dots = [...ls.map(v => colorFor(v.konu || v.title)), ...pl.map(() => '#2D2A4A')].slice(0, 3).map(c => `<i style="background:${c}"></i>`).join('');
        const oz = out ? null : ozelGun(d);
        return `<div class="${cls} ${oz ? 'is-oz' : ''}" ${gn && opts.onGun ? `data-yl-gun="${gn.iso}" role="button" tabindex="0" aria-label="${d.getDate()} ${MONTHS[d.getMonth()]}, ${ls.length + pl.length ? ls.length + pl.length + ' iş' : 'plan yok'}"` : ''} ${isT ? 'aria-current="date"' : ''} ${oz ? `title="${esc(oz.ad)}"` : ''}>${oz ? `<span class="dp-oz">${ozelSvgHtml(oz.key, 34)}</span>` : ''}<span class="dn">${SHORT[i]}</span><b>${d.getDate()}</b><span class="dd">${done ? icon('check', 'w-3 h-3', 3.4) : dots || (out ? '' : '<em></em>')}</span></div>`;
      }).join('');
      return `
        <section>
          <div class="flex items-center gap-3 mb-3">
            <h3 class="shrink-0 text-xs sm:text-sm font-black tracking-[.18em] text-[var(--muted,#8B88A6)]">${wk + 1}. HAFTA · ${range} ${MON}</h3>
            <span class="flex-1 border-t-2 border-dashed border-slate-900/15" aria-hidden="true"></span>
            <span class="shrink-0 text-xs font-black text-slate-600 tabular-nums">${wDone}/${items.length} ders</span>
          </div>
          <div class="dp-strip mb-3">${strip}</div>
          ${cells.filter(d => d.getMonth() === view.getMonth() && ozelGun(d)).map(d => { const oz = ozelGun(d); return `<div class="dp-ozcard mb-3"><span class="shrink-0">${ozelSvgHtml(oz.key, 52)}</span><div class="min-w-0"><p class="text-xs font-black tracking-wider text-[#C00812]">${d.getDate()} ${MONTHS[d.getMonth()].toLocaleUpperCase('tr-TR')}</p><p class="font-extrabold text-ink leading-snug">${esc(oz.ad)}</p><p class="text-sm font-semibold text-muted leading-snug">${esc(oz.mesaj)}</p></div></div>`; }).join('')}
          ${items.length ? `<div class="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-4">${items.map(({ v, d }) => ticket(v, d)).join('')}</div>`
            : `<p class="flex items-center gap-2 text-sm font-bold text-[var(--muted,#8B88A6)] px-1">${icon('sun', 'w-4 h-4', 2.2)} Bu hafta planlanmış ders yok.</p>`}
        </section>`;
    }).join('');
  }

  function ticket(v, d) {
    const color = colorFor(v.konu || v.title);
    const s = stepsOf(v);
    const complete = s.done === s.total;
    const isToday = d.getTime() === today.getTime();
    const label = `${d.getDate()} ${MONTHS[d.getMonth()].toLocaleUpperCase('tr-TR')} · ${DAYS[d.getDay()]}`;
    const cta = complete ? `${icon('check', 'w-4 h-4', 3)} Tamamlandı` : s.started ? `Devam et ${icon('arrow-right', 'w-4 h-4', 2.5)}` : `Başla ${icon('arrow-right', 'w-4 h-4', 2.5)}`;
    const segs = Array.from({ length: s.total }, (_, i) => `<span class="h-1.5 flex-1 rounded-full ${i < s.done ? 'bg-[var(--primary,#FFC629)]' : 'bg-slate-200'}"></span>`).join('');
    return `
      <a href="/ders?v=${encodeURIComponent(v.id)}" class="tk ${complete ? 'is-done' : ''} ${isToday ? 'is-today' : ''}" aria-label="${esc(v.title)}, ${esc(label)}${isToday ? ', bugün' : ''}">
        <div class="tk-card">
          <div class="tk-strip" style="background:${color}" aria-hidden="true">
            <span class="d">${d.getDate()}</span><span class="m">${MONTHS[d.getMonth()].slice(0, 3).toLocaleUpperCase('tr-TR')} · ${DAYS[d.getDay()]}</span>
            ${isToday ? `<span class="today" style="color:${color}">BUGÜN</span>` : ''}
          </div>
          <div class="tk-body">
            <p class="flex items-center gap-1.5 text-[11px] font-black tracking-wider text-slate-500 uppercase">
              <span class="w-2 h-2 rounded-full" style="background:${color}"></span>${esc(v.kod || v.konu || 'Ders')}
            </p>
            <h4 class="mt-1 font-black text-slate-900 leading-snug line-clamp-2">${esc(v.title)}</h4>
            <div class="mt-auto pt-3 flex items-center gap-2">
              <div class="flex-1 flex gap-1 max-w-[7rem]" aria-hidden="true">${segs}</div>
              <span class="text-xs font-black text-slate-500 tabular-nums">${s.done}/${s.total}</span>
              <span class="tk-btn ml-auto">${cta}</span>
            </div>
          </div>
        </div>
      </a>`;
  }

  render();
  return {
    update(nextVideos, nextProg) {
      videos = nextVideos || [];
      prog = nextProg || {};
      render();
    },
    yenile: render,
  };
}
