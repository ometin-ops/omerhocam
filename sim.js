// Konu simülasyonları: hangi konunun simülasyonu var, kartı ve tam ekran penceresi.
// 3B motor (sim-3b.js) ve sahneler ancak simülasyon açılınca yüklenir.
// Yeni simülasyon: sim/<dosya>.js yaz, sim/<dosya>.webp kapağını koy, aşağıdaki listeye konunun kimliğiyle ekle.

const SIMLER = {
  '7mat-tam-sayilar-ve-rasyonel-sayilar': { dosya: 'tamsayi', ad: 'Asansör', soz: 'Eksi katlara in, sayıların yerini bul.' },
  '7mat-rasyonel-sayilarin-farkli-temsilleri-ve-siralama': { dosya: 'rasyonel', ad: 'Sayı Cetveli', soz: 'Kesri ondalığa çevir, sayıları sırala.' },
  '7mat-tam-sayilarla-islemler-ve-problem-cozme': { dosya: 'tamislem', ad: 'Artı Eksi Pulları', soz: 'Eksi kere eksi neden artı, gör.' },
  '7mat-rasyonel-sayilarla-islemler-ve-problem-cozme': { dosya: 'rasislem', ad: 'Zıplayan Kesir', soz: 'Topu zıplat, işlemin sonucuna var.' },
  '7mat-dikdortgenler-prizmasinin-yuzey-alani': { dosya: 'acinim', ad: 'Kutuyu Aç', soz: 'Kutuyu aç, yüzlerini tek tek ölç.' },
  '7mat-dikdortgenler-prizmasinin-hacmi': { dosya: 'hacim', ad: 'Küp Doldur', soz: 'Kutuyu küplerle, akvaryumu suyla doldur.' },
  '7mat-istatistiksel-arastirma-sureci': { dosya: 'arastirma7', ad: 'Araştırma Masası', soz: 'Veriyi ayır, grafiğini kendin çiz.' },
  '7mat-veri-analizi-ve-yorumlama': { dosya: 'veri7', ad: 'Ortadaki Sayı', soz: 'Ortancayı ve denge noktasını bul.' },
  '7mat-yansima-orta-dikme-ve-aciortay': { dosya: 'yansima', ad: 'Ayna Çizgisi', soz: 'Köşeleri sürükle, yansımayı kur.' },
  '7mat-ucgende-yardimci-elemanlar': { dosya: 'yardimci', ad: 'Üçgenin Çizgileri', soz: 'Yüksekliği, kenarortayı, açıortayı bul.' },
  '7mat-oran': { dosya: 'oran', ad: 'Boya Karışımı', soz: 'Aynı rengi daha çok boyayla yap.' },
  '7mat-oranti-ve-dogru-oranti-problemleri': { dosya: 'oranti', ad: 'Tarif Masası', soz: 'Tarifi kalabalığa göre büyüt.' },
  '7mat-teorik-olasilik': { dosya: 'zar', ad: 'Zar Atölyesi', soz: 'Zarı 1000 kez at, ne oluyor bak.' },
  '7mat-cebirsel-ifadelerle-islemler': { dosya: 'cebir', ad: 'Cebir Karoları', soz: 'Karoları topla, paranteze dağıt.' },
  '7mat-denklemler': { dosya: 'denklem', ad: 'Kutulu Terazi', soz: 'Kutuyu yalnız bırak, x’i bul.' },
  '7mat-esitsizlikler': { dosya: 'esitsizlik', ad: 'Sınır Çizgisi', soz: 'Eşitsizliği doğruda göster.' },
  '7mat-ispat-ve-algoritma': { dosya: 'ispat', ad: 'Neden Hep Doğru?', soz: 'İddiayı ispatla ya da çürüt.' },
  '7mat-daire-ve-daire-dilimi': { dosya: 'daire', ad: 'Daireyi Aç', soz: 'Daireyi dilimle, dikdörtgen yap.' },
  '7mat-eskenar-dortgen-ve-yamugun-alani': { dosya: 'yamuk', ad: 'Kes, Çevir, Bul', soz: 'Parçaları taşı, alanı bul.' },
  '7mat-alan-problemleri': { dosya: 'alanprob', ad: 'Bahçe Planı', soz: 'Bahçenin, yolun, havuzun alanını bul.' },
  '5mat-temel-geometrik-sekiller': { dosya: 'nokta', ad: 'Nokta ve Işın', soz: 'Uçları uzat, doğruyu ışından ayır.' },
  '5mat-acilari-olcme': { dosya: 'aciolcer', ad: 'Açıölçer', soz: 'Açıyı ölç, sonra kendin çiz.' },
  '5mat-dogrularin-yolculugu': { dosya: 'dogrular', ad: 'Yol Ustası', soz: 'Paralel ve dik yollar kur.' },
  '5mat-cokgenler': { dosya: 'cokgen5', ad: 'Lastik Tahta', soz: 'Çivilere lastik ger, çokgenini yap.' },
  '5mat-ucgenler': { dosya: 'ucgen', ad: 'Üçgen Kur', soz: 'Pipetlerle üçgen yap, adını bul.' },
  '5mat-cok-basamakli-dogal-sayilar': { dosya: 'bolukler', ad: 'Milyon Tablası', soz: 'Büyük sayıları bölük bölük oku.' },
  '5mat-dogal-sayilarla-toplama-ve-cikarma': { dosya: 'topla', ad: 'Onluk Masası', soz: 'Pulları birleştir, boz, sonucu gör.' },
  '5mat-dogal-sayilarla-carpma-ve-bolme': { dosya: 'carpbol', ad: 'Parça Parça Çarp', soz: 'Tarlayı böl, topları paylaştır.' },
  '5mat-gercek-yasam-problemleri': { dosya: 'bar', ad: 'Problem Şeritleri', soz: 'Problemi şeritlerle çöz.' },
  '5mat-dikdortgende-cevre-ve-alan': { dosya: 'citle', ad: 'Bahçe Çiti', soz: 'Bahçeni kur, çitini çek.' },
  '5mat-dikdortgende-cevre-ve-alan-iliskisi': { dosya: 'cevre-alan', ad: 'Aynı İp', soz: 'Aynı iple en büyük alanı bul.' },
  '5mat-kesirler': { dosya: 'kesir5', ad: 'Kesir Duvarı', soz: 'Denk kesirleri aynı hizaya getir.' },
  '5mat-ondalik-gosterimler': { dosya: 'virgul', ad: 'Virgüllü Yol', soz: 'Topu doğru ondalık sayıya götür.' },
  '5mat-yuzdeler': { dosya: 'pil', ad: 'Pil Doldur', soz: 'Pili yüzde kaç dolduracağını bul.' },
  '5mat-istatistiksel-arastirma-sureci': { dosya: 'anket', ad: 'Sınıf Anketi', soz: 'Oyları topla, grafiği oku.' },
  '5mat-esitligin-korunumu': { dosya: 'terazi', ad: 'Terazi', soz: 'Dengeyi koru, kutudaki sayıyı bul.' },
  '5mat-bir-sayinin-karesi-ve-kupu-islem-onceligi': { dosya: 'karekup', ad: 'Kare ve Küp', soz: 'Küplerden kare ve küp yap.' },
  '5mat-oruntuler': { dosya: 'oruntu5', ad: 'Örüntü Bahçesi', soz: 'Kuralı bul, kuleleri tamamla.' },
  '5mat-algoritma': { dosya: 'algoritma5', ad: 'Robot Okulu', soz: 'Robota yol göster, karar ver.' },
  '5mat-olasilik': { dosya: 'cark', ad: 'Şans Çarkı', soz: 'Çarkı ayarla, çevir, şansını gör.' },
  '6mat-carpanlar-ve-katlar': { dosya: 'carpan', ad: 'Küp Fabrikası', soz: 'Küpleri sıralara diz, çarpanları kendin bul.' },
  '6mat-bolunebilme-kurallari': { dosya: 'bolunebilme', ad: 'Paketleme Atölyesi', soz: 'Sayıyı paketle, kuralın nereden geldiğini gör.' },
  '6mat-asal-sayilar-ve-asal-carpanlar': { dosya: 'asal', ad: 'Sayı Kalburu', soz: 'Sayıları ele, geriye asallar kalsın.' },
  '6mat-ortak-katlar-ve-ortak-bolenler': { dosya: 'ortak', ad: 'Zıplayan Toplar', soz: 'İki top nerede buluşacak, tahmin et.' },
  '6mat-olasilik': { dosya: 'olasilik', ad: 'Şans Torbası', soz: 'Torbayı sen doldur, şansını sen ayarla.' },
  '6mat-ondalik-gosterim': { dosya: 'ondalik', ad: 'Yüzlük Tabla', soz: 'Ondalık sayıları küplerle kur.' },
  '6mat-kesirlerle-toplama-ve-cikarma': { dosya: 'kesir-topla', ad: 'Pasta Atölyesi', soz: 'Dilimleri aynı boya getir, sonra topla.' },
  '6mat-kesirlerle-carpma-ve-bolme': { dosya: 'kesir-carp', ad: 'Tepsi ve Şerit', soz: 'Tepsiyi böl, şeridi kes, sonucu gör.' },
  '6mat-kesir-problemleri': { dosya: 'kesir-problem', ad: 'Şerit Dedektifi', soz: 'Problemi şeride çevir, cevabı bul.' },
  '6mat-ondalik-gosterimlerle-islemler': { dosya: 'ondalik-islem', ad: 'Basamak Masası', soz: 'Pulları birleştir, boz, kaydır.' },
  '6mat-yuzdeler': { dosya: 'yuzde', ad: 'Yüzde Tablası', soz: 'Kareleri boya, yüzdeyi yakala.' },
  '6mat-uzunluk-olcme-birimleri': { dosya: 'uzunluk', ad: 'Birim Merdiveni', soz: 'Topu zıplat, birimi çevir.' },
  '6mat-arastirma-sorusu-olusturma': { dosya: 'arastirma', ad: 'Soru Kutuları', soz: 'Soruları doğru kutuya at.' },
  '6mat-verileri-gorsellestirme-ve-ozetleme': { dosya: 'veri', ad: 'Küp Kuleleri', soz: 'Kuleleri kur, ortalamayı eşitle.' },
  '6mat-istatistiksel-sonuclari-yorumlama': { dosya: 'yorum', ad: 'Grafik Dedektifi', soz: 'Grafik seni kandırıyor mu, bul.' },
  '6mat-dogruda-ve-ucgende-acilar': { dosya: 'acilar', ad: 'Açı Atölyesi', soz: 'Açıları sürükle, köşeleri kopar.' },
  '6mat-dortgenler': { dosya: 'dortgen', ad: 'Çivili Tahta', soz: 'Köşeleri çek, dörtgenini kur.' },
  '6mat-cokgenler': { dosya: 'cokgen', ad: 'Çokgen Atölyesi', soz: 'Çokgenleri böl, zemini kapla.' },
  '6mat-cebirsel-ifadeler-ve-oruntuler': { dosya: 'oruntu', ad: 'Çubuk ve Kutu', soz: 'Örüntünün kuralını yakala.' },
  '6mat-algoritma': { dosya: 'algoritma', ad: 'Robot Yolu', soz: 'Komutları sırala, robotu bayrağa götür.' },
  '6mat-alan-olcme-birimleri': { dosya: 'alan-birim', ad: 'Kare Kare', soz: 'Kareyi doldur, tarlayı ölç.' },
  '6mat-paralelkenar-ve-ucgenin-alani': { dosya: 'paralel', ad: 'Kes ve Taşı', soz: 'Kes, taşı, alanı bul.' },
  '6mat-cemberin-uzunlugu': { dosya: 'cember', ad: 'Yuvarlanan Tekerlek', soz: 'Tekerleği yuvarla, pi sayısını bul.' },
};
export const simBul = id => SIMLER[id] || null;
export const simBitti = id => bittiMi(SIMLER[id]?.dosya);
const bittiMi = d => { try { return localStorage.getItem('sim-' + d) === '1'; } catch { return false; } };

const CSS = `
.sim-kart { display: block; width: 100%; text-align: left; border-radius: 1.4rem; overflow: hidden; background: #FFF6DC; transition: transform .15s, box-shadow .15s; touch-action: manipulation; }
.sim-kart:hover { transform: translateY(-2px); box-shadow: 0 16px 28px -16px rgba(45,42,74,.45); } .sim-kart:active { transform: scale(.985); } .sim-kart:focus-visible { outline: 3px solid #2D2A4A; outline-offset: 2px; }
.sim-kart img { display: block; width: 100%; aspect-ratio: 16/9; object-fit: cover; background: #F6E3B0; }
.sim-kart .alt { display: flex; align-items: center; gap: .75rem; padding: .8rem .9rem .9rem 1.05rem; } .sim-kart .alt > span:first-child { flex: 1; min-width: 0; }
.sim-kart b { display: block; font-weight: 800; font-size: 1.05rem; color: #2D2A4A; line-height: 1.25; } .sim-kart small { display: block; font-size: .84rem; font-weight: 600; color: #5f5b7d; line-height: 1.4; margin-top: .1rem; }
.sim-kart .git { flex-shrink: 0; height: 2.6rem; padding: 0 1.1rem; border-radius: 9999px; display: inline-flex; align-items: center; background: #FFC629; color: #2D2A4A; font-weight: 800; font-size: .92rem; }
@media (min-width: 640px) { .sim-kart.genis { display: flex; align-items: center; } .sim-kart.genis img { width: 15rem; flex-shrink: 0; } .sim-kart.genis .alt { flex: 1; padding: 1rem 1.3rem; } .sim-kart.genis b { font-size: 1.25rem; } .sim-kart.genis small { font-size: .95rem; } }
.sim-d { position: fixed; inset: 0; width: 100vw; height: 100dvh; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; background: #F7DE9E; color: #2D2A4A; overflow: hidden; }
.sim-yuk { position: absolute; inset: 0; display: grid; place-items: center; font-weight: 800; font-size: 1.1rem; text-align: center; padding: 2rem; }
.sim-yuk button { display: block; margin: 1rem auto 0; height: 3rem; padding: 0 1.5rem; border-radius: 9999px; background: #2D2A4A; color: #fff; font-weight: 800; }`;
function css() { if (document.getElementById('sim-css')) return; const s = document.createElement('style'); s.id = 'sim-css'; s.textContent = CSS; document.head.append(s); }

export function simKart(id, genis) {
  const s = simBul(id); if (!s) return ''; css();
  return `<button type="button" class="sim-kart${genis ? ' genis' : ''}" data-sim="${id}"><img src="/sim/${s.dosya}.webp" alt="" loading="lazy" width="640" height="360"><span class="alt"><span><b>${s.ad}</b><small>${s.soz}</small></span><span class="git">${bittiMi(s.dosya) ? 'Yeniden' : 'Dene'}</span></span></button>`;
}

export function simAc(id, kapaninca) {
  const s = simBul(id); if (!s) return; css();
  const d = document.createElement('dialog'); d.className = 'sim-d'; d.setAttribute('aria-label', `${s.ad} simülasyonu`);
  d.innerHTML = '<div class="sim-yuk"><p>Sahne hazırlanıyor</p></div>';
  document.body.append(d); d.showModal(); document.documentElement.style.overflow = 'hidden';
  let sahne = null;
  d.addEventListener('keydown', e => e.stopPropagation());   // ders videosunun kısayolları çalışmasın
  d.addEventListener('close', () => { sahne?.kapat(); sahne = null; d.remove(); document.documentElement.style.overflow = ''; kapaninca?.(); });
  (async () => {
    try {
      const [{ sahneKur }, m] = await Promise.all([import('./sim-sahne.js'), import(`./sim/${s.dosya}.js`)]);
      if (!d.open) return;
      sahne = sahneKur(d, { ad: s.ad, sim: m.default, bitti: () => { try { localStorage.setItem('sim-' + s.dosya, '1'); } catch { /* gizli sekme */ } } }); d.sahne = sahne;
    } catch (e) {
      console.error('Simülasyon açılamadı', e);
      d.innerHTML = '<div class="sim-yuk"><p>Simülasyon açılamadı. İnternetini kontrol et ya da başka bir tarayıcıyla dene.<button type="button">Kapat</button></p></div>';
      d.querySelector('button').addEventListener('click', () => d.close());
    }
  })();
  return d;
}
// Sayfadaki bütün simülasyon kartları (sonradan çizilenler de)
document.addEventListener('click', e => { const b = e.target.closest?.('[data-sim]'); if (b) simAc(b.dataset.sim, () => { const g = b.querySelector('.git'); if (g && bittiMi(simBul(b.dataset.sim).dosya)) g.textContent = 'Yeniden'; if (b.isConnected) b.focus({ preventScroll: true }); }); });
