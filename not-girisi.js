// Yazılı notu girme penceresi (öğrenci paneli ve yazılı sayfası ortak kullanır).
// openNotDialog({ db, me: { email, name, grade }, notlar, preset: { ders, donem, sinav } }) -> Promise<kayıt | null>
import { ypKazan } from './puan.js';
import { doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js";
import { derslerOf, egitimYili, aktifDonem, bant, showNotFeedback } from './yazili-ortak.js';
import { icon } from './ikon.js';

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export const notId = (email, yil, ders, donem, sinav) => `${email}__${yil}__${ders}__${donem}__${sinav}`;

// Aynı dersteki bir önceki yazılının puanı (geri bildirimde "+5 puan" için)
export function oncekiPuan(notlar, { yil, ders, donem, sinav }) {
  const sira = n => n.donem * 10 + n.sinav;
  const hedef = donem * 10 + sinav;
  const onceki = notlar.filter(n => n.yil === yil && n.ders === ders && sira(n) < hedef).sort((a, b) => sira(b) - sira(a))[0];
  return onceki ? onceki.puan : null;
}

function ensureDialog() {
  let dlg = document.getElementById('not-dialog');
  if (dlg) return dlg;
  dlg = document.createElement('dialog');
  dlg.id = 'not-dialog';
  dlg.setAttribute('aria-labelledby', 'not-title');
  dlg.className = 'w-[min(460px,94vw)] p-0 rounded-[2rem] shadow-2xl backdrop:bg-[#2D2A4A]/50 backdrop:backdrop-blur-sm';
  dlg.innerHTML = `
    <form method="dialog" class="bg-white p-6 sm:p-7" novalidate>
      <div class="flex items-start justify-between gap-3 mb-5">
        <div class="flex items-center gap-3">
          <span class="tile t-coral w-12 h-12">${icon('notebook-pen', 'w-6 h-6', 2.1)}</span>
          <div>
            <h2 id="not-title" class="font-display text-2xl font-semibold text-[#2D2A4A] leading-tight">Yazılı notunu gir</h2>
            <p class="text-sm font-semibold text-[#8B88A6]" data-yil></p>
          </div>
        </div>
        <button type="button" data-cancel class="p-2 -m-1 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-100" aria-label="Kapat">${icon('x', 'w-5 h-5', 2.5)}</button>
      </div>
      <label class="block text-sm font-bold text-slate-700 mb-1.5" for="not-ders">Ders</label>
      <select id="not-ders" class="field mb-4"></select>
      <div class="grid grid-cols-2 gap-3 mb-4">
        <fieldset>
          <legend class="block text-sm font-bold text-slate-700 mb-1.5">Dönem</legend>
          <div class="flex gap-1.5 bg-[#FAF4E6] rounded-2xl p-1" data-group="donem">
            <button type="button" data-v="1" class="seg">1. Dönem</button><button type="button" data-v="2" class="seg">2. Dönem</button>
          </div>
        </fieldset>
        <fieldset>
          <legend class="block text-sm font-bold text-slate-700 mb-1.5">Yazılı</legend>
          <div class="flex gap-1.5 bg-[#FAF4E6] rounded-2xl p-1" data-group="sinav">
            <button type="button" data-v="1" class="seg">1.</button><button type="button" data-v="2" class="seg">2.</button><button type="button" data-v="3" class="seg">3.</button>
          </div>
        </fieldset>
      </div>
      <label class="block text-sm font-bold text-slate-700 mb-1.5" for="not-puan">Aldığın not <span class="font-semibold text-slate-400">(0–100)</span></label>
      <div class="relative">
        <input id="not-puan" type="number" inputmode="decimal" min="0" max="100" step="0.5" placeholder="Örn: 85" class="field !text-3xl !font-black !py-4 text-center tabular-nums">
        <span data-bant class="absolute right-3 top-1/2 -translate-y-1/2 pill hidden"></span>
      </div>
      <p data-err class="hidden mt-3 rounded-xl bg-red-50 text-red-700 text-sm font-bold px-3 py-2" role="alert"></p>
      <p data-exists class="hidden mt-3 rounded-xl bg-[#FFF5DA] text-[#8A6100] text-sm font-bold px-3 py-2"></p>
      <button type="submit" data-save class="btn btn-coral w-full mt-5 !py-4 text-base">${icon('check', 'w-5 h-5', 2.8)} Kaydet</button>
    </form>`;
  const st = document.createElement('style');
  st.textContent = `#not-dialog .seg { flex: 1; padding: .55rem .4rem; border-radius: .8rem; font-weight: 800; font-size: .85rem; color: #6B6888; transition: all .15s; }
    #not-dialog .seg.is-on { background: #fff; color: var(--vurgu, #B5500B); box-shadow: 0 4px 10px -6px rgba(45,42,74,.4); }`;
  document.head.appendChild(st);
  document.body.appendChild(dlg);
  return dlg;
}

export function openNotDialog({ db, me, notlar = [], preset = {} }) {
  const dlg = ensureDialog();
  const yil = egitimYili();
  const form = dlg.querySelector('form');
  const dersSel = dlg.querySelector('#not-ders');
  const puanIn = dlg.querySelector('#not-puan');
  const bantEl = dlg.querySelector('[data-bant]');
  const errEl = dlg.querySelector('[data-err]');
  const existsEl = dlg.querySelector('[data-exists]');
  const saveBtn = dlg.querySelector('[data-save]');
  dlg.querySelector('[data-yil]').textContent = `${yil} eğitim yılı · ${me.grade || ''}`;

  const dersler = derslerOf(me.grade);
  dersSel.innerHTML = dersler.map(d => `<option value="${esc(d)}">${esc(d)}</option>`).join('');
  const state = { donem: preset.donem || aktifDonem(), sinav: preset.sinav || 1 };
  dersSel.value = dersler.includes(preset.ders) ? preset.ders : (dersler.includes('Matematik') ? 'Matematik' : dersler[0]);

  const paintSeg = () => dlg.querySelectorAll('[data-group]').forEach(g => g.querySelectorAll('.seg').forEach(b => {
    const on = Number(b.dataset.v) === state[g.dataset.group];
    b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on);
  }));
  const existing = () => notlar.find(n => n.yil === yil && n.ders === dersSel.value && n.donem === state.donem && n.sinav === state.sinav);
  const refresh = () => {
    paintSeg();
    const ex = existing();
    existsEl.classList.toggle('hidden', !ex);
    if (ex) existsEl.textContent = `Bu yazılı için daha önce ${String(ex.puan).replace('.', ',')} girmişsin. Kaydedersen güncellenir.`;
    const v = puanIn.value === '' ? NaN : Number(puanIn.value);
    if (!isNaN(v) && v >= 0 && v <= 100) {
      const b = bant(v);
      bantEl.textContent = `${b.not} · ${b.ad}`;
      bantEl.style.cssText = `background:${b.renk}1f; color:${b.renk}`;
      bantEl.classList.remove('hidden');
    } else bantEl.classList.add('hidden');
  };
  puanIn.value = '';
  errEl.classList.add('hidden');
  saveBtn.disabled = false;

  return new Promise(resolve => {
    const onSeg = e => {
      const b = e.target.closest('.seg'); if (!b) return;
      state[b.closest('[data-group]').dataset.group] = Number(b.dataset.v); refresh();
    };
    const finish = val => {
      dlg.removeEventListener('click', onSeg); dersSel.removeEventListener('change', refresh); puanIn.removeEventListener('input', refresh);
      form.removeEventListener('submit', onSubmit); dlg.querySelector('[data-cancel]').removeEventListener('click', onCancel); dlg.removeEventListener('close', onClose);
      if (dlg.open) dlg.close();
      resolve(val);
    };
    const onCancel = () => finish(null);
    const onClose = () => finish(null);
    const onSubmit = async e => {
      e.preventDefault();
      const raw = String(puanIn.value).replace(',', '.').trim();
      const puan = Number(raw);
      if (raw === '' || isNaN(puan) || puan < 0 || puan > 100) {
        errEl.textContent = 'Notu 0 ile 100 arasında bir sayı olarak yaz.'; errEl.classList.remove('hidden'); puanIn.focus(); return;
      }
      const rec = { student_email: me.email, student_name: me.name || '', grade: me.grade || '', yil, ders: dersSel.value, donem: state.donem, sinav: state.sinav, puan: Math.round(puan * 10) / 10 };
      saveBtn.disabled = true;
      try {
        await setDoc(doc(db, 'notlar', notId(me.email, yil, rec.ders, rec.donem, rec.sinav)), { ...rec, updatedAt: serverTimestamp() });
      } catch (err) {
        errEl.textContent = 'Kaydedilemedi: ' + err.message; errEl.classList.remove('hidden'); saveBtn.disabled = false; return;
      }
      ypKazan('n:' + notId(me.email, yil, rec.ders, rec.donem, rec.sinav).split('__').slice(1).join('_'), 5, 'Yazılı notunu girdin');
      const onceki = oncekiPuan(notlar, rec);
      finish(rec);
      await showNotFeedback({ puan: rec.puan, ders: rec.ders, sinav: `${rec.donem}. Dönem · ${rec.sinav}. Yazılı`, onceki, ad: me.name });
    };
    dlg.addEventListener('click', onSeg);
    dersSel.addEventListener('change', refresh);
    puanIn.addEventListener('input', refresh);
    form.addEventListener('submit', onSubmit);
    dlg.querySelector('[data-cancel]').addEventListener('click', onCancel);
    dlg.addEventListener('close', onClose);
    refresh();
    dlg.showModal();
    setTimeout(() => puanIn.focus(), 50);
  });
}
