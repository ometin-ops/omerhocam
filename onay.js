// Sitenin tasarımına uygun onay penceresi (tarayıcının gri "confirm" kutusu yerine).
//   import { onay } from './onay.js';
//   if (!(await onay({ baslik: 'Test bitsin mi?', metin: '...', evet: 'Bitir', hayir: 'Vazgeç', ikon: 'check-circle', ton: 'coral' }))) return;
import { icon } from './ikon.js';

const CSS = `
  .onay { width: min(420px, calc(100vw - 2rem)); padding: 0; border: 0; border-radius: 1.8rem; background: #fff; box-shadow: 0 30px 70px -25px rgba(45,42,74,.55); overflow: visible; }
  .onay[open] { animation: onayIn .28s cubic-bezier(.3,1.4,.5,1) both; }
  .onay::backdrop { background: rgba(45,42,74,.45); backdrop-filter: blur(4px); animation: onayBg .2s ease both; }
  .onay.kapan { animation: onayOut .16s ease both; }
  .onay.kapan::backdrop { opacity: 0; transition: opacity .16s; }
  @keyframes onayIn { from { opacity: 0; transform: translateY(14px) scale(.94); } }
  @keyframes onayOut { to { opacity: 0; transform: translateY(8px) scale(.97); } }
  @keyframes onayBg { from { opacity: 0; } }
  .onay-in { padding: 1.6rem 1.5rem 1.3rem; text-align: center; }
  .onay-ikon { width: 3.6rem; height: 3.6rem; margin: -3.4rem auto .9rem; border-radius: 1.3rem; display: grid; place-items: center; box-shadow: 0 0 0 6px #fff, 0 14px 26px -14px rgba(45,42,74,.6); }
  .onay-ikon.coral { background: #FFF0E6; color: #E5603F; } .onay-ikon.violet { background: #FFF1C7; color: var(--vurgu, #B5500B); } .onay-ikon.red { background: #FFE6E0; color: #D9412E; } .onay-ikon.mint { background: #DDF7EF; color: #138A6C; }
  .onay h3 { font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: 1.45rem; line-height: 1.2; color: #2D2A4A; }
  .onay p { margin-top: .45rem; font-weight: 600; font-size: .92rem; line-height: 1.5; color: #6B6888; }
  .onay-btns { display: flex; gap: .55rem; margin-top: 1.3rem; }
  .onay-btns button { flex: 1; height: 3rem; border-radius: 1.1rem; font-weight: 900; font-size: .92rem; transition: transform .12s, background .15s; }
  .onay-btns button:active { transform: scale(.97); }
  .onay-hayir { background: #FAF4E6; color: #2D2A4A; } .onay-hayir:hover { background: #F7EACB; }
  .onay-evet { color: #fff; box-shadow: 0 12px 22px -12px var(--g); }
  .onay-evet.coral { background: #FF7A45; --g: rgba(229,96,63,.9); } .onay-evet.coral:hover { background: #F2683A; }
  .onay-evet.violet { background: #FFC629; --g: rgba(222,150,0,.9); } .onay-evet.violet:hover { background: var(--primary-600, #FFB400); }
  .onay-evet.red { background: #FF6B5A; --g: rgba(217,65,46,.9); } .onay-evet.red:hover { background: #F0574A; }
  .onay-evet.mint { background: #2BB58F; --g: rgba(19,138,108,.9); } .onay-evet.mint:hover { background: #22A07E; }
  @media (prefers-reduced-motion: reduce) { .onay[open], .onay.kapan { animation: none; } }`;

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function onay({ baslik, metin = '', evet = 'Tamam', hayir = 'Vazgeç', ikon = 'circle-help', ton = 'coral' } = {}) {
  if (!document.getElementById('onay-css')) { const s = document.createElement('style'); s.id = 'onay-css'; s.textContent = CSS; document.head.appendChild(s); }
  return new Promise(res => {
    const d = document.createElement('dialog');
    d.className = 'onay';
    d.setAttribute('aria-labelledby', 'onay-b');
    d.innerHTML = `
      <div class="onay-in">
        <div class="onay-ikon ${ton}">${icon(ikon, 'w-7 h-7', 2.3)}</div>
        <h3 id="onay-b">${esc(baslik)}</h3>
        ${metin ? `<p>${esc(metin)}</p>` : ''}
        <div class="onay-btns">
          ${hayir ? `<button type="button" class="onay-hayir" data-v="0">${esc(hayir)}</button>` : ''}
          <button type="button" class="onay-evet ${ton}" data-v="1">${esc(evet)}</button>
        </div>
      </div>`;
    document.body.appendChild(d);
    let bitti = false;
    const kapat = v => {
      if (bitti) return; bitti = true;
      d.classList.add('kapan');
      setTimeout(() => { d.close(); d.remove(); }, 160);
      res(v);
    };
    d.addEventListener('click', e => {
      const b = e.target.closest('[data-v]');
      if (b) kapat(b.dataset.v === '1');
      else if (e.target === d) kapat(false);
    });
    d.addEventListener('cancel', e => { e.preventDefault(); kapat(false); });
    d.showModal();
    d.querySelector('.onay-evet').focus();
  });
}
