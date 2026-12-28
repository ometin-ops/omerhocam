// Öğrenci profili > "Velim" kartı: velisine gönderilecek tek kullanımlık bağlantı + bağlı veliler
import { icon } from './ikon.js';
import { girisApi, kodBicim } from './giris-ortak.js';
import { onay } from './onay.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let veliler = null, kod = '', hata = '', yolda = false, sonGetir = 0, sonCizim = () => {};   // profil sayfası yeniden çizilince kaybolmasın

export function veliKart(kutu, { auth, ad }) {
  const ciz = () => sonCizim();      // istek sürerken sayfa yeniden çizilse de güncel kart yenilensin
  const calis = async f => { if (yolda) return; yolda = true; hata = ''; ciz(); try { await f(); } catch (e) { hata = e.message; } yolda = false; ciz(); };
  const getir = async () => { veliler = (await girisApi(auth, { islem: 'velilerim' })).veliler; };
  function cizim() {
    const link = `${location.origin}/giris#veli-${kod}`;
    const mesaj = `${ad ? ad.split(/\s+/)[0] + ' seni veli olarak ekledi. ' : ''}Derslerimi takip etmek için bu bağlantıya dokun ve KENDİ Google hesabınla gir: ${link}\n\nBağlantı 24 saat geçerli ve bir kez kullanılabilir.`;
    kutu.innerHTML = `
      <h3 class="font-display text-2xl font-semibold text-ink">Velim</h3>
      <p class="text-sm font-semibold text-muted mt-1 mb-4">Velin kendi Google hesabıyla girer; derslerini, test sonuçlarını, notlarını ve takvimini görür. Hesabında bir şey değiştiremez.</p>
      ${veliler === null && !hata ? '<p class="text-sm font-semibold text-muted">Yükleniyor...</p>' : ''}
      ${(veliler || []).map(v => `<div class="flex items-center gap-3 rounded-2xl bg-[#FBFAFF] px-3 py-2.5 mb-2"><span class="tile t-mint w-10 h-10 !rounded-xl shrink-0">${icon('users', 'w-5 h-5', 2.2)}</span><span class="flex-1 min-w-0"><b class="block text-sm text-ink truncate">${esc(v.ad)}</b><span class="block text-xs font-semibold text-muted truncate">${esc(v.email)}</span></span><button type="button" class="btn !py-2 !px-3 text-sm text-[#A8341A] hover:bg-[#FFE9E2]" data-cikar="${esc(v.id)}">Kaldır</button></div>`).join('')}
      ${kod ? `<div class="rounded-2xl bg-[#F1EDFF] p-4 mt-3 text-center">
          <p class="text-xs font-extrabold text-muted">Veli kodun</p><p class="font-display text-3xl font-bold text-[var(--primary)] tracking-[.12em]">${kodBicim(kod)}</p>
          <p class="text-xs font-semibold text-muted mb-3">24 saat geçerli, bir kez kullanılır. Yalnızca velinle paylaş.</p>
          <div class="flex flex-wrap justify-center gap-2"><a class="btn btn-primary !py-2.5 text-sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(mesaj)}">${icon('send', 'w-4 h-4', 2.4)}WhatsApp'tan gönder</a><button type="button" class="btn btn-ghost !bg-white !py-2.5 text-sm" data-kopya>${icon('copy', 'w-4 h-4', 2.4)}Bağlantıyı kopyala</button></div></div>` : ''}
      ${hata ? `<p class="mt-3 text-sm font-semibold text-red-700 bg-red-50 rounded-xl px-4 py-3" role="alert">${esc(hata)}</p>` : ''}
      <button type="button" class="btn ${kod ? 'text-muted' : 'btn-primary'} mt-3 text-sm" data-uret ${yolda ? 'disabled' : ''}>${icon(kod ? 'rotate-ccw' : 'plus', 'w-4 h-4', 2.6)}${kod ? 'Yeni kod oluştur' : 'Velimi ekle'}</button>`;
    kutu.querySelector('[data-uret]').addEventListener('click', () => calis(async () => { kod = (await girisApi(auth, { islem: 'veli-kod' })).kod; }));
    kutu.querySelector('[data-kopya]')?.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(link); window.toast?.success('Bağlantı kopyalandı'); } catch { prompt('Bağlantıyı kopyala:', link); }
    });
    kutu.querySelectorAll('[data-cikar]').forEach(b => b.addEventListener('click', async () => {
      const v = veliler.find(x => x.id === b.dataset.cikar);
      if (!await onay({ baslik: 'Veli kaldırılsın mı?', metin: `${v.ad} artık bilgilerini göremez. Yeniden eklemek için yeni kod gerekir.`, evet: 'Kaldır', hayir: 'Vazgeç', ikon: 'circle-alert', ton: 'red' })) return;
      calis(async () => { await girisApi(auth, { islem: 'veli-cikar', id: v.id }); await getir(); });
    }));
  }
  sonCizim = () => { if (kutu.isConnected) cizim(); };
  cizim();
  if (Date.now() - sonGetir > 20000) { sonGetir = Date.now(); calis(getir); }     // veli bağlandıysa liste tazelensin
}
