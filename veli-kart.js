// Öğrenci profili > "Velim" kartı: bağlı veliler + "Velimi ekle" penceresi (WhatsApp bağlantısı ya da 6 haneli kod)
import { icon } from './ikon.js';
import { girisApi, kodBicim } from './giris-ortak.js';
import { onay } from './onay.js';
import { veliRehber, dugmeyiGoster } from './veli-rehber.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let veliler = null, hata = '', yolda = false, sonGetir = 0, sonCizim = () => {};   // profil sayfası yeniden çizilince kaybolmasın
let baglanti = null;                                                              // { kod, son }: pencere yeniden açılınca gönderilmiş bağlantı bozulmasın

const HATA = '<p data-hata class="hidden mt-4 text-sm font-semibold text-red-700 bg-red-50 rounded-xl px-4 py-3" role="alert"></p>';
const secenek = (k, ik, zemin, renk, b, m) => `<button type="button" data-yol="${k}" class="w-full flex items-center gap-4 text-left rounded-[1.4rem] border-2 border-[#FAF2DD] hover:border-[var(--primary)] bg-white p-4 transition-colors disabled:opacity-60">
  <span class="tile w-14 h-14 shrink-0" style="background:${zemin};color:${renk}">${icon(ik, 'w-6 h-6', 2.2)}</span>
  <span class="flex-1 min-w-0"><b class="block text-ink leading-snug">${b}</b><span class="block text-sm font-semibold text-muted leading-snug mt-1">${m}</span></span>
  <span class="text-[#A9A3C4] shrink-0">${icon('chevron-right', 'w-5 h-5', 2.6)}</span></button>`;

function veliEkleAc({ auth, ad, bagli }) {
  const d = document.createElement('dialog');
  let sayac = 0, bakici = 0, onceki = veliler && new Set(veliler.map(v => v.id));
  d.setAttribute('aria-labelledby', 've-b');
  d.className = 'w-[min(480px,calc(100vw-1.5rem))] max-h-[94vh] overflow-y-auto p-0 rounded-[2rem] shadow-2xl backdrop:bg-[#2D2A4A]/50 backdrop:backdrop-blur-sm';
  const $ = s => d.querySelector(s);
  const hataYaz = m => { const h = $('[data-hata]'); if (h) { h.textContent = m; h.classList.remove('hidden'); } };
  const kur = (baslik, ic, geri) => {
    clearInterval(sayac);
    d.innerHTML = `<div class="bg-white p-5 sm:p-7"><div class="flex items-center gap-2 mb-1">
        ${geri ? `<button type="button" data-geri class="icon-btn w-10 h-10 -ml-2 text-muted hover:bg-slate-100" aria-label="Geri">${icon('arrow-left', 'w-5 h-5', 2.4)}</button>` : ''}
        <h2 id="ve-b" class="flex-1 font-display text-2xl font-semibold text-ink">${baslik}</h2>
        <button type="button" data-kapat class="icon-btn w-10 h-10 text-muted hover:bg-slate-100" aria-label="Kapat">${icon('x', 'w-5 h-5', 2.4)}</button></div>${ic}</div>`;
    $('[data-kapat]').addEventListener('click', () => d.close());
    $('[data-geri]')?.addEventListener('click', sec);
  };
  function sec() {
    kur('Velini ekle', `<p class="text-sm font-semibold text-muted mb-4">Velin kendi Google hesabıyla girer. Sana uygun yolu seç.</p><div class="space-y-3">
      ${secenek('baglanti', 'send', '#DDF7EF', '#138A6C', "WhatsApp'tan bağlantı gönder", 'Velin uzaktaysa. Bağlantıyı kopyalayıp da gönderebilirsin.')}
      ${secenek('kod', 'key', '#FFF1C7', '#B5500B', '6 haneli kodla bağla', 'Velin yanındaysa. Kodu kendi telefonuna yazar, 15 dakika geçerli.')}
      </div>${HATA}`);
    d.querySelectorAll('[data-yol]').forEach(b => b.addEventListener('click', async () => {
      d.querySelectorAll('[data-yol]').forEach(x => { x.disabled = true; });
      const yazi = b.querySelector('small, p, span span') , eski = yazi?.textContent; if (yazi) yazi.textContent = 'Hazırlanıyor...';
      try { await (b.dataset.yol === 'kod' ? kodEkrani() : baglantiEkrani()); }
      catch (err) { d.querySelectorAll('[data-yol]').forEach(x => { x.disabled = false; }); if (yazi) yazi.textContent = eski; hataYaz(err.message); }
    }));
  }
  async function baglantiEkrani() {
    if (!baglanti || baglanti.son < Date.now() + 36e5) baglanti = await girisApi(auth, { islem: 'veli-kod', tur: 'baglanti' });
    if (!d.open) return;
    const link = `${location.origin}/giris#veli-${baglanti.kod}`;
    const mesaj = `${ad ? ad.split(/\s+/)[0] + ' seni veli olarak ekledi. ' : ''}Derslerimi takip etmek için bu bağlantıya dokun ve KENDİ Google hesabınla gir: ${link}\n\nBağlantı 24 saat geçerli ve bir kez kullanılabilir.`;
    kur('Bağlantın hazır', `<p class="text-sm font-semibold text-muted mb-4">Bağlantıyı velinin WhatsApp'ına gönder. 24 saat geçerlidir ve bir kez kullanılır; yalnızca velinle paylaş.</p>
      <p class="rounded-2xl bg-[#FFFDF6] border border-[#FBF4E3] px-4 py-3 text-sm font-bold text-ink break-all select-all" data-link>${esc(link)}</p>
      <div class="flex flex-col gap-2 mt-4"><a class="btn w-full text-white bg-[#138A6C]" target="_blank" rel="noopener" data-wa href="https://wa.me/?text=${encodeURIComponent(mesaj)}">${icon('send', 'w-4 h-4', 2.4)}WhatsApp'tan gönder</a>
      <button type="button" class="btn btn-ghost w-full" data-kopya>${icon('copy', 'w-4 h-4', 2.4)}<span>Bağlantıyı kopyala</span></button></div>${BEKLE}`, true);
    $('[data-kopya]').addEventListener('click', async e => {
      const y = e.currentTarget.querySelector('span');
      try { await navigator.clipboard.writeText(link); y.textContent = 'Kopyalandı'; }
      catch { getSelection().selectAllChildren($('[data-link]')); y.textContent = 'Seçildi, şimdi kopyala'; }
      setTimeout(() => { y.textContent = 'Bağlantıyı kopyala'; }, 2500);
    });
    $('[data-wa]').focus();
    izle();
  }
  async function kodEkrani() {
    const { kod } = await girisApi(auth, { islem: 'veli-kod', tur: 'kod' }), bitis = Date.now() + 15 * 60 * 1000;   // telefonun saati yanlış olsa da süre doğru işlesin
    if (!d.open) return;
    kur('Veli kodun', `<div class="rounded-[1.4rem] bg-[#FFF3D1] py-5 text-center mt-2" data-kutu><p class="font-display text-5xl font-bold text-[var(--vurgu,#B5500B)] tracking-[.1em]" data-kod>${kodBicim(kod)}</p>
        <p class="text-sm font-extrabold text-muted mt-1" data-sure role="timer"></p></div>
      <ol class="mt-4 space-y-2.5 text-sm font-bold text-ink">${['Velin kendi telefonunda <b class="text-[var(--vurgu,#B5500B)]">omerhocam.com</b> adresini açar.', 'Giriş Yap, Sisteme Giriş, Veli yolundan kendi Google hesabıyla girer.', 'Bu kodu yazıp Bağlan\'a basar. Zaten veli paneli varsa Çocuk ekle\'ye dokunur.'].map((x, i) => `<li class="flex gap-3"><span class="grid place-items-center w-6 h-6 rounded-full bg-[var(--primary)] text-[#2D2A4A] text-xs shrink-0">${i + 1}</span><span class="leading-snug pt-0.5">${x}</span></li>`).join('')}</ol>
      ${BEKLE}<button type="button" class="btn btn-primary w-full mt-4 hidden" data-yeni>${icon('rotate-ccw', 'w-4 h-4', 2.6)}Yeni kod oluştur</button>${HATA}`, true);
    const say = () => {
      const k = Math.max(0, Math.ceil((bitis - Date.now()) / 1000));
      $('[data-sure]').textContent = k ? `${Math.floor(k / 60)}:${String(k % 60).padStart(2, '0')} kaldı` : 'Kodun süresi doldu';
      if (k) return;
      clearInterval(sayac); clearInterval(bakici);
      $('[data-kod]').style.opacity = .35; $('[data-yeni]').classList.remove('hidden'); $('[data-bekle]').classList.add('hidden');
    };
    say(); sayac = setInterval(say, 1000);
    $('[data-yeni]').addEventListener('click', async e => { const b = e.currentTarget; b.disabled = true; try { await kodEkrani(); } catch (err) { b.disabled = false; hataYaz(err.message); } });
    izle();
  }
  // Pencere açıkken velinin bağlanıp bağlanmadığına bak (10 sn'de bir, en fazla 15 dk)
  const BEKLE = '<p data-bekle class="flex items-center justify-center gap-2 mt-4 text-sm font-bold text-muted" role="status"><span class="w-2 h-2 rounded-full bg-[#2BB58F] motion-safe:animate-pulse"></span>Velinin bağlanması bekleniyor</p>';
  function izle() {
    clearInterval(bakici);
    let n = 0;
    bakici = setInterval(async () => {
      if (document.hidden) return;
      if (++n > 90) return clearInterval(bakici);
      try {
        const l = (await girisApi(auth, { islem: 'velilerim' })).veliler;
        if (!onceki) { onceki = new Set(l.map(v => v.id)); return; }
        const yeni = l.find(v => !onceki.has(v.id));
        if (!yeni || !d.open) return;
        clearInterval(bakici); baglanti = null; bagli(l);
        kur('Velin bağlandı', `<div class="text-center py-4"><span class="tile t-mint w-20 h-20 mx-auto">${icon('check', 'w-10 h-10', 3)}</span><p class="font-extrabold text-ink text-lg mt-4">${esc(yeni.ad)}</p><p class="text-sm font-semibold text-muted mt-1">Artık derslerini kendi hesabından görebilir.</p></div><button type="button" class="btn btn-primary w-full mt-2" data-tamam>Tamam</button>`);
        $('[data-tamam]').addEventListener('click', () => d.close());
      } catch { /* bağlantı koptuysa sonraki turda yeniden bakılır */ }
    }, 10000);
  }
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
  d.addEventListener('close', () => { clearInterval(sayac); clearInterval(bakici); d.remove(); });
  document.body.appendChild(d);
  sec();
  d.showModal();
}

export function veliKart(kutu, { auth, ad }) {
  const ciz = () => sonCizim();      // istek sürerken sayfa yeniden çizilse de güncel kart yenilensin
  const calis = async f => { if (yolda) return; yolda = true; hata = ''; ciz(); try { await f(); } catch (e) { hata = e.message; } yolda = false; ciz(); };
  const getir = async () => { veliler = (await girisApi(auth, { islem: 'velilerim' })).veliler; };
  function cizim() {
    kutu.innerHTML = `
      <div class="flex items-center justify-between gap-3"><h3 class="font-display text-2xl font-semibold text-ink">Velim</h3><button type="button" class="pill t-violet" data-nasil>${icon('play', 'w-3.5 h-3.5', 2.6)} Nasıl eklenir?</button></div>
      <p class="text-sm font-semibold text-muted mt-1 mb-4">Velin kendi Google hesabıyla girer; derslerini, test sonuçlarını, notlarını ve takvimini görür. Hesabında bir şey değiştiremez.</p>
      ${veliler === null && !hata ? '<p class="text-sm font-semibold text-muted">Yükleniyor...</p>' : ''}
      ${(veliler || []).map(v => `<div class="flex items-center gap-3 rounded-2xl bg-[#FFFDF6] px-3 py-2.5 mb-2"><span class="tile t-mint w-10 h-10 !rounded-xl shrink-0">${icon('users', 'w-5 h-5', 2.2)}</span><span class="flex-1 min-w-0"><b class="block text-sm text-ink truncate">${esc(v.ad)}</b><span class="block text-xs font-semibold text-muted truncate">${esc(v.email)}</span></span><button type="button" class="btn !py-2 !px-3 text-sm text-[#A8341A] hover:bg-[#FFE9E2]" data-cikar="${esc(v.id)}">Kaldır</button></div>`).join('')}
      ${hata ? `<p class="mt-3 text-sm font-semibold text-red-700 bg-red-50 rounded-xl px-4 py-3" role="alert">${esc(hata)}</p>` : ''}
      <button type="button" class="btn btn-primary mt-3 text-sm" data-uret>${icon('plus', 'w-4 h-4', 2.6)}Velimi ekle</button>`;
    kutu.querySelector('[data-nasil]').addEventListener('click', async () => { if (await veliRehber()) dugmeyiGoster(); });
    kutu.querySelector('[data-uret]').addEventListener('click', () => veliEkleAc({ auth, ad, bagli: l => { veliler = l; hata = ''; ciz(); } }));
    kutu.querySelectorAll('[data-cikar]').forEach(b => b.addEventListener('click', async () => {
      const v = veliler.find(x => x.id === b.dataset.cikar);
      if (!await onay({ baslik: 'Veli kaldırılsın mı?', metin: `${v.ad} artık bilgilerini göremez. Yeniden eklemek için yeni bağlantı ya da kod gerekir.`, evet: 'Kaldır', hayir: 'Vazgeç', ikon: 'circle-alert', ton: 'red' })) return;
      calis(async () => { await girisApi(auth, { islem: 'veli-cikar', id: v.id }); await getir(); });
    }));
  }
  sonCizim = () => { if (kutu.isConnected) cizim(); };
  cizim();
  if (Date.now() - sonGetir > 20000) { sonGetir = Date.now(); calis(getir); }     // veli bağlandıysa liste tazelensin
}
