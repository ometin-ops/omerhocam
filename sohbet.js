// Kütüphane sohbeti: salondaki öğrenciler kısa mesajlarla birbirine destek olur.
// Firestore: kutuphane_sohbet/{otomatik} = { uid, ad, avatar, text, createdAt }
// Gizlilik: sadece ad + soyadın baş harfi ve avatar yazılır (e-posta / telefon asla).
// const s = mountSohbet({ db, me }); s.el -> yerleştirilecek öğe
import { collection, addDoc, deleteDoc, doc, onSnapshot, orderBy, limit, query, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js";
import { icon } from './ikon.js';
import { avatarHtml } from './avatar.js';

const MAX = 300;
const GAP_MS = 3000;
const QUICK = ['Kolay gelsin!', 'Bir tur daha?', 'Mola veriyorum', 'Hadi odaklanalım'];

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const kisaAd = name => { const p = String(name || '').trim().split(/\s+/).filter(Boolean); if (!p.length) return 'Öğrenci'; return p.length > 1 ? `${p[0]} ${p[p.length - 1][0].toLocaleUpperCase('tr-TR')}.` : p[0]; };

// Basit kaba söz süzgeci (tam kelime eşleşmesi)
const BAD = /(^|[^a-zçğıöşü0-9])(amk|aq|amq|oç|piç|orospu[a-zçğıöşü]*|siktir[a-zçğıöşü]*|sikerim|sikeyim|yarrak[a-zçğıöşü]*|göt|götveren|anan[ıi]|ananı[a-zçğıöşü]*|gerizekal[ıi][a-zçğıöşü]*|salak|aptal|mal|dangalak|şerefsiz)(?=$|[^a-zçğıöşü0-9])/gi;
const clean = t => t.replace(BAD, (m, pre, w) => pre + '*'.repeat(w.length));
// Telefon numarası ya da e-posta paylaşımını engelle
const PRIVATE = /(\+?\d[\d\s-]{8,}\d)|([\w.+-]+@[\w-]+\.[\w.]+)/;

function injectStyles() {
  if (document.getElementById('sh-styles')) return;
  const st = document.createElement('style');
  st.id = 'sh-styles';
  st.textContent = `
  .sh { display: flex; flex-direction: column; min-height: 0; }
  .sh-list { flex: 1; min-height: 0; overflow-y: auto; padding: .25rem .1rem .5rem; scrollbar-width: thin; }
  .sh-row { display: flex; gap: .5rem; align-items: flex-end; margin-top: .65rem; }
  .sh-row.cont { margin-top: .2rem; }
  .sh-row.me { flex-direction: row-reverse; }
  .sh-av { width: 2rem; flex-shrink: 0; }
  .sh-row.cont .sh-av { visibility: hidden; height: 0; }
  .sh-b { position: relative; max-width: 80%; padding: .5rem .75rem; border-radius: 1rem 1rem 1rem .35rem; background: #fff; color: var(--ink, #2D2A4A); font-size: .86rem; font-weight: 600; line-height: 1.35; overflow-wrap: anywhere; box-shadow: 0 1px 2px rgba(45,42,74,.06); }
  .sh-row.me .sh-b { border-radius: 1rem 1rem .35rem 1rem; background: var(--primary, #FFC629); color: var(--on, #2D2A4A); }
  .sh-meta { display: block; font-size: .68rem; font-weight: 800; color: var(--muted, #8B88A6); margin-bottom: .1rem; }
  .sh-row.me .sh-meta { text-align: right; }
  .sh-t { font-size: .62rem; font-weight: 700; opacity: .6; margin-left: .35rem; white-space: nowrap; }
  .sh-del { position: absolute; top: -.5rem; left: -.5rem; width: 1.35rem; height: 1.35rem; border-radius: 9999px; background: #fff; color: #E4573E; display: none; align-items: center; justify-content: center; box-shadow: 0 2px 6px rgba(0,0,0,.15); }
  .sh-row.me .sh-b:hover .sh-del, .sh-del:focus-visible { display: flex; }
  .sh-day { text-align: center; margin: .9rem 0 .2rem; font-size: .66rem; font-weight: 900; letter-spacing: .12em; color: var(--muted, #8B88A6); }
  .sh-quick { display: flex; gap: .35rem; overflow-x: auto; scrollbar-width: none; padding: .5rem 0 .4rem; }
  .sh-quick::-webkit-scrollbar { display: none; }
  .sh-quick button { flex-shrink: 0; padding: .35rem .7rem; border-radius: 9999px; background: #fff; font-size: .74rem; font-weight: 800; color: var(--vurgu, #B5500B); border: 1.5px solid var(--primary-50, #FFF1C7); }
  .sh-quick button:hover { border-color: var(--primary, #FFC629); }
  .sh-form { display: flex; gap: .4rem; align-items: center; background: #fff; border-radius: 9999px; padding: .3rem .3rem .3rem .9rem; box-shadow: 0 1px 3px rgba(45,42,74,.08); }
  .sh-form input { flex: 1; min-width: 0; background: transparent; outline: none; font-size: .88rem; font-weight: 600; color: var(--ink, #2D2A4A); }
  .sh-form button { width: 2.4rem; height: 2.4rem; flex-shrink: 0; border-radius: 9999px; background: var(--primary, #FFC629); color: var(--on, #2D2A4A); display: flex; align-items: center; justify-content: center; transition: opacity .15s; }
  .sh-form button:disabled { opacity: .45; }
  .sh-new { animation: shIn .35s cubic-bezier(.3,1.4,.5,1) both; }
  @keyframes shIn { from { transform: translateY(8px) scale(.96); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .sh-new { animation: none; } }`;
  document.head.appendChild(st);
}

export function mountSohbet({ db, me }) {
  injectStyles();
  const el = document.createElement('div');
  el.className = 'sh';
  el.innerHTML = `
    <div class="flex items-center justify-between gap-2 mb-2">
      <h3 class="sec-title !text-lg"><b>Salon</b> <span>sohbeti</span></h3>
      <span class="pill t-violet" data-sh-count>0 mesaj</span>
    </div>
    <p class="text-xs font-bold text-muted mb-1">Birbirinize destek olun. Telefon ve e-posta paylaşmayın.</p>
    <div class="sh-list" data-sh-list role="log" aria-live="polite" aria-label="Sohbet mesajları">
      <p class="text-sm font-semibold text-muted py-6 text-center">Mesajlar yükleniyor...</p>
    </div>
    <div class="sh-quick" data-sh-quick>${QUICK.map(q => `<button type="button" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    <form class="sh-form" data-sh-form autocomplete="off">
      <input data-sh-in maxlength="${MAX}" placeholder="Bir mesaj yaz..." aria-label="Mesaj">
      <button type="submit" aria-label="Gönder" data-sh-send>${icon('send', 'w-4 h-4', 2.4)}</button>
    </form>
    <p class="hidden mt-2 rounded-xl bg-[#FFF5DA] text-[#8A6100] text-xs font-bold px-3 py-2" data-sh-err></p>`;

  const $ = s => el.querySelector(s);
  const list = $('[data-sh-list]');
  const input = $('[data-sh-in]');
  let msgs = [];
  let last = 0;
  const known = new Set();
  let first = true;

  const fmtT = ms => new Date(ms).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  const dayLbl = ms => {
    const d = new Date(ms), t = new Date();
    const y = new Date(t); y.setDate(t.getDate() - 1);
    if (d.toDateString() === t.toDateString()) return 'BUGÜN';
    if (d.toDateString() === y.toDateString()) return 'DÜN';
    return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }).toLocaleUpperCase('tr-TR');
  };
  function err(text) {
    const e = $('[data-sh-err]');
    e.textContent = text || '';
    e.classList.toggle('hidden', !text);
  }

  function paint() {
    $('[data-sh-count]').textContent = `${msgs.length} mesaj`;
    if (!msgs.length) {
      list.innerHTML = `<div class="py-8 text-center"><span class="mx-auto mb-2 w-11 h-11 rounded-2xl bg-[var(--primary-50,#FFF1C7)] text-[var(--vurgu,#B5500B)] flex items-center justify-center">${icon('messages-square', 'w-5 h-5', 2.2)}</span><p class="text-sm font-bold text-muted">Henüz mesaj yok. İlk "kolay gelsin"i sen yaz!</p></div>`;
      return;
    }
    const atBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
    let html = '', prev = null, prevDay = '';
    for (const m of msgs) {
      const mine = m.uid === me.uid;
      const day = dayLbl(m.ms);
      if (day !== prevDay) { html += `<p class="sh-day">${day}</p>`; prevDay = day; prev = null; }
      const cont = prev && prev.uid === m.uid && m.ms - prev.ms < 5 * 60000;
      const fresh = !first && !known.has(m.id);
      known.add(m.id);
      html += `<div class="sh-row ${mine ? 'me' : ''} ${cont ? 'cont' : ''} ${fresh ? 'sh-new' : ''}">
        <span class="sh-av">${cont ? '' : avatarHtml(m.avatar, m.ad, 'w-8 h-8 text-xs', '!rounded-xl')}</span>
        <span class="sh-b">${cont ? '' : `<span class="sh-meta">${mine ? 'Sen' : esc(m.ad)}</span>`}${esc(m.text)}<span class="sh-t">${fmtT(m.ms)}</span>
          ${mine ? `<button type="button" class="sh-del" data-del="${esc(m.id)}" aria-label="Mesajı sil">${icon('x', 'w-3 h-3', 3)}</button>` : ''}</span>
      </div>`;
      prev = m;
    }
    list.innerHTML = html;
    if (first || atBottom) list.scrollTop = list.scrollHeight;
    first = false;
  }

  const col = collection(db, 'kutuphane_sohbet');
  let birak = null;       // yalnızca kütüphane sekmesi açıkken dinlenir
  const dinle = () => { birak ||= onSnapshot(query(col, orderBy('createdAt', 'desc'), limit(60)), snap => {
    msgs = snap.docs.map(d => {
      const x = d.data({ serverTimestamps: 'estimate' });
      return { id: d.id, ...x, ms: x.createdAt?.toMillis?.() ?? Date.now() };
    }).sort((a, b) => a.ms - b.ms);
    paint();
  }, e => {
    birak = null;
    console.warn('Sohbet okunamadı', e.message);
    list.innerHTML = '';
    err('Sohbet şu an açılamadı; sohbet izinleri güncellenince burada mesajlar görünecek.');
  }); };

  async function send(raw) {
    const text = clean(String(raw || '').replace(/\s+/g, ' ').trim()).slice(0, MAX);
    if (!text) return;
    if (PRIVATE.test(text)) { err('Güvenliğin için telefon numarası ya da e-posta paylaşamazsın.'); return; }
    const now = Date.now();
    if (now - last < GAP_MS) { err('Biraz yavaş: birkaç saniye sonra tekrar yaz.'); return; }
    last = now;
    err('');
    input.value = '';
    try {
      await addDoc(col, { uid: me.uid, ad: kisaAd(me.name), avatar: me.avatar || null, text, createdAt: serverTimestamp() });
    } catch (e) {
      console.warn('Mesaj gönderilemedi', e.message);
      input.value = raw;
      err('Mesaj gönderilemedi. Biraz sonra tekrar dene.');
    }
  }

  $('[data-sh-form]').addEventListener('submit', e => { e.preventDefault(); send(input.value); });
  $('[data-sh-quick]').addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (b) send(b.dataset.q); });
  list.addEventListener('click', e => {
    const b = e.target.closest('[data-del]');
    if (b) deleteDoc(doc(db, 'kutuphane_sohbet', b.dataset.del)).catch(x => err('Mesaj silinemedi.') || console.warn(x));
  });
  input.addEventListener('input', () => { if (input.value.length >= MAX) err(`En fazla ${MAX} karakter.`); else if ($('[data-sh-err]').textContent.startsWith('En fazla')) err(''); });

  return {
    el, dinle,
    birak() { birak?.(); birak = null; },
    update(next) { Object.assign(me, next); paint(); },
  };
}
