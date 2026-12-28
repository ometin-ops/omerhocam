// "Hesabımı sil" penceresi (sistem öğrencisi ve Google velisi). Silme işini api/giris.js > hesap-sil yapar.
import { signOut } from './firebase-config.js';
import { icon } from './ikon.js';
import { girisApi, kodYaz } from './giris-ortak.js';

const METIN = {
  ogrenci: {
    alt: 'Bu işlem geri alınamaz. Sildiğinde şunların hepsi kalıcı olarak gider:',
    liste: ['Ders ve test ilerlemen, yıldız puanın ve seviyen', 'Notların, denemelerin ve takvimin', 'Yorumların, sohbet mesajların ve taleplerin', 'Velinle olan bağın'],
    yaz: 'Silmek için kutuya SİL yaz.', evet: 'Hesabımı kalıcı olarak sil', yol: '#sistem-ogrenci',
  },
  veli: {
    alt: 'Bu işlem geri alınamaz. Veli hesabınız ve çocuğunuzla olan bağınız silinir.',
    liste: ['Çocuğunuzun hesabı ve bilgileri silinmez, o kullanmaya devam eder', 'Yeniden bağlanmak için çocuğunuzdan yeni bir kod almanız gerekir'],
    yaz: 'Silmek için kutuya SİL yazın.', evet: 'Hesabımı kalıcı olarak sil', yol: '#sistem-veli',
  },
};

export function hesapSilAc({ auth, tur = 'ogrenci' }) {
  const m = METIN[tur], d = document.createElement('dialog');
  d.setAttribute('aria-labelledby', 'hs-b');
  d.className = 'w-[min(440px,calc(100vw-2rem))] max-h-[92vh] overflow-y-auto p-0 rounded-[1.8rem] shadow-2xl backdrop:bg-[#2D2A4A]/50';
  d.innerHTML = `<form class="bg-white p-6" novalidate>
    <span class="tile w-14 h-14 mb-3" style="background:#FFE6E0;color:#D9412E">${icon('trash', 'w-7 h-7', 2.2)}</span>
    <h3 id="hs-b" class="font-display text-2xl font-semibold text-ink">Hesabını silmek üzeresin</h3>
    <p class="text-sm font-semibold text-muted mt-1 leading-relaxed">${m.alt}</p>
    <ul class="mt-3 space-y-2">${m.liste.map(x => `<li class="flex gap-2.5 text-sm font-bold text-ink leading-snug"><span class="mt-[.45rem] w-1.5 h-1.5 rounded-full bg-[#D9412E] shrink-0"></span>${x}</li>`).join('')}</ul>
    <label class="block text-sm font-extrabold text-ink mt-5">${m.yaz}<input name="soz" class="block w-full mt-1.5 rounded-2xl border-2 border-[#ECE8F6] focus:border-[#D9412E] outline-none px-4 py-3 text-lg font-extrabold tracking-widest" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>
    <p data-hata class="hidden mt-3 text-sm font-semibold text-red-700 bg-red-50 rounded-xl px-4 py-3" role="alert"></p>
    <div class="flex flex-col gap-2 mt-5">
      <button type="submit" class="btn w-full text-white bg-[#D9412E] disabled:opacity-40 disabled:cursor-not-allowed" disabled>${m.evet}</button>
      <button type="button" class="btn w-full bg-[#FAF4E6] text-ink" data-vazgec>Vazgeç</button>
    </div></form>`;
  if (tur === 'veli') d.querySelector('#hs-b').textContent = 'Hesabınızı silmek üzeresiniz';
  document.body.appendChild(d);
  const f = d.querySelector('form'), sil = f.querySelector('[type=submit]'), vaz = d.querySelector('[data-vazgec]');
  let yolda = false;
  const kapat = () => { if (!yolda) d.close(); };
  const tamam = () => /^s[iıİI]l$/i.test(f.soz.value.trim());
  d.addEventListener('close', () => d.remove());
  d.addEventListener('cancel', e => { if (yolda) e.preventDefault(); });
  d.addEventListener('click', e => { if (e.target === d) kapat(); });
  vaz.addEventListener('click', kapat);
  f.soz.addEventListener('input', () => { sil.disabled = !tamam(); });
  f.addEventListener('submit', async e => {
    e.preventDefault();
    if (!tamam() || yolda) return;
    yolda = true; sil.disabled = vaz.disabled = true; sil.textContent = 'Siliniyor...';
    const { email, uid } = auth.currentUser || {};
    try {
      await girisApi(auth, { islem: 'hesap-sil', onay: true });
    } catch (err) {
      yolda = false; sil.disabled = vaz.disabled = false; sil.textContent = m.evet;
      const h = d.querySelector('[data-hata]'); h.textContent = err.message; h.classList.remove('hidden');
      return;
    }
    // Bu cihazda kalan kişisel kayıtlar (kâğıda yazılanlar, yarım testler, hedefler)
    try { Object.keys(localStorage).filter(k => (email && k.includes(email)) || (uid && k.includes(uid))).forEach(k => localStorage.removeItem(k)); } catch { /* gizli sekme */ }
    kodYaz('');
    try { sessionStorage.setItem('hesap-silindi', '1'); } catch { /* gizli sekme */ }
    await signOut(auth).catch(() => {});
    location.href = '/giris' + m.yol;
  });
  d.showModal();
  vaz.focus();
}
