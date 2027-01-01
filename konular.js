// Sınıflara göre müfredat: ders -> üniteler -> konular.
// Videolar yönetici panelinde bir konuya bağlanır (videolar/{id}.konuId); bağlanmamış eski videolar başlığından eşleşir.
// Yeni sınıf eklemek için MUFREDAT'a aynı biçimde bir anahtar ("7. Sınıf" gibi) eklemek yeterli.

const slug = s => String(s).toLocaleLowerCase('tr-TR')
  .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Her konuya sırasıyla bir kod verilir: 6. sınıfın 1. konusu "6MAT1", 2. konusu "6MAT2" ...
// Video başlıklarında ve PDF adlarında bu kod kullanılır; sıra değişirse kodlar da kayar.
function ders(onEk, ad, uniteler) {
  let n = 0;
  return {
    ad,
    uniteler: uniteler.map(([unite, konular]) => ({
      unite,
      konular: konular.map(k => ({ id: `${onEk}-${slug(k)}`, ad: k, kod: `${onEk.toUpperCase()}${++n}` })),
    })),
  };
}

export const MUFREDAT = {
  '5. Sınıf': {
    matematik: ders('5mat', 'Matematik', [
      ['Geometrik Şekiller', ['Temel Geometrik Şekiller', 'Açıları Ölçme', 'Doğruların Yolculuğu', 'Çokgenler', 'Üçgenler']],
      ['Sayılar ve Nicelikler (1)', ['Çok Basamaklı Doğal Sayılar', 'Doğal Sayılarla Toplama ve Çıkarma', 'Doğal Sayılarla Çarpma ve Bölme', 'Gerçek Yaşam Problemleri']],
      ['Geometrik Nicelikler', ['Dikdörtgende Çevre ve Alan', 'Dikdörtgende Çevre ve Alan İlişkisi']],
      ['Sayılar ve Nicelikler (2)', ['Kesirler', 'Ondalık Gösterimler', 'Yüzdeler']],
      ['İstatistiksel Araştırma Süreci', ['İstatistiksel Araştırma Süreci']],
      ['İşlemlerle Cebirsel Düşünme', ['Eşitliğin Korunumu', 'Bir Sayının Karesi ve Küpü / İşlem Önceliği', 'Örüntüler', 'Algoritma']],
      ['Veriden Olasılığa', ['Olasılık']],
    ]),
  },
  '6. Sınıf': {
    matematik: ders('6mat', 'Matematik', [
      ['Sayılar ve Nicelikler (1)', ['Çarpanlar ve Katlar', 'Bölünebilme Kuralları', 'Asal Sayılar ve Asal Çarpanlar', 'Ortak Katlar ve Ortak Bölenler']],
      ['Veriden Olasılığa', ['Olasılık']],
      ['Sayılar ve Nicelikler (2)', ['Ondalık Gösterim', 'Kesirlerle Toplama ve Çıkarma', 'Kesirlerle Çarpma ve Bölme', 'Kesir Problemleri', 'Ondalık Gösterimlerle İşlemler', 'Yüzdeler', 'Uzunluk Ölçme Birimleri']],
      ['İstatistiksel Araştırma Süreci', ['Araştırma Sorusu Oluşturma', 'Verileri Görselleştirme ve Özetleme', 'İstatistiksel Sonuçları Yorumlama']],
      ['Geometrik Şekiller', ['Doğruda ve Üçgende Açılar', 'Dörtgenler', 'Çokgenler']],
      ['İşlemlerle Cebirsel Düşünme ve Değişimler', ['Cebirsel İfadeler ve Örüntüler', 'Algoritma']],
      ['Geometrik Nicelikler', ['Alan Ölçme Birimleri', 'Paralelkenar ve Üçgenin Alanı', 'Çemberin Uzunluğu']],
    ]),
  },
  '7. Sınıf': {
    matematik: ders('7mat', 'Matematik', [
      ['Sayılar ve Nicelikler (1)', ['Tam Sayılar ve Rasyonel Sayılar', 'Rasyonel Sayıların Farklı Temsilleri ve Sıralama', 'Tam Sayılarla İşlemler ve Problem Çözme', 'Rasyonel Sayılarla İşlemler ve Problem Çözme']],
      ['Geometrik Nicelikler (1)', ['Dikdörtgenler Prizmasının Yüzey Alanı', 'Dikdörtgenler Prizmasının Hacmi']],
      ['İstatistiksel Araştırma Süreci', ['İstatistiksel Araştırma Süreci', 'Veri Analizi ve Yorumlama']],
      ['Dönüşüm', ['Yansıma, Orta Dikme ve Açıortay']],
      ['Geometrik Şekiller', ['Üçgende Yardımcı Elemanlar']],
      ['Sayılar ve Nicelikler (2)', ['Oran', 'Orantı ve Doğru Orantı Problemleri']],
      ['Veriden Olasılığa', ['Teorik Olasılık']],
      ['İşlemlerle Cebirsel Düşünme ve Değişimler', ['Cebirsel İfadelerle İşlemler', 'Denklemler', 'Eşitsizlikler', 'İspat ve Algoritma']],
      ['Geometrik Nicelikler (2)', ['Daire ve Daire Dilimi', 'Eşkenar Dörtgen ve Yamuğun Alanı', 'Alan Problemleri']],
    ]),
  },
  '8. Sınıf': {
    matematik: ders('8mat', 'Matematik', [
      ['Çarpanlar ve Katlar · Üslü İfadeler', ['Çarpanlar ve Katlar', 'EBOB-EKOK ve Aralarında Asal Sayılar', 'Üslü İfadeler', 'Üslü İfadelerle İşlemler', 'Çözümleme ve Bilimsel Gösterim']],
      ['Kareköklü İfadeler · Veri Analizi', ['Tam Kare Sayılar ve Karekökleri', 'Tam Kare Olmayan Sayıların Karekökü ve a√b Gösterimi', 'Kareköklü İfadelerle Çarpma ve Bölme', 'Kareköklü İfadelerle Toplama ve Çıkarma', 'Doğal Sayı Yapan Çarpan, Ondalık Karekök ve İrrasyonel Sayılar', 'Veri Analizi', 'Grafikler Arası Dönüşüm']],
      ['Olasılık · Cebirsel İfadeler ve Özdeşlikler', ['Olasılık', 'Cebirsel İfadeler', 'Özdeşlikler ve Çarpanlara Ayırma']],
      ['Doğrusal Denklemler · Eşitsizlikler', ['Bir Bilinmeyenli Denklemler', 'Koordinat Sistemi', 'Doğrusal İlişkiler', 'Doğrusal Denklemlerin Grafiği', 'Eğim', 'Eşitsizlikler']],
      ['Üçgenler · Eşlik ve Benzerlik', ['Üçgende Kenarortay, Açıortay ve Yükseklik', 'Üçgen Eşitsizliği, Açı-Kenar Bağıntısı ve Üçgen Çizimi', 'Pisagor Bağıntısı', 'Eşlik ve Benzerlik']],
      ['Dönüşüm Geometrisi · Geometrik Cisimler', ['Dönüşüm Geometrisi', 'Prizmalar ve Açınımları', 'Silindir', 'Piramit ve Koni']],
    ]),
  },
};

// "6. Sınıf", "6. sınıf", "6" -> '6. Sınıf' anahtarı
function anahtar(grade) {
  const n = String(grade || '').match(/\d+/)?.[0];
  return n ? Object.keys(MUFREDAT).find(k => k.startsWith(n + '.')) || null : null;
}

// Öğrencinin sınıfının dersleri: [{ id: 'matematik', ad, uniteler }] (yoksa [])
export function sinifDersleri(grade) {
  const k = anahtar(grade);
  return k ? Object.entries(MUFREDAT[k]).map(([id, d]) => ({ id, ...d })) : [];
}

// Tüm konular düz liste: [{ id, ad, unite, ders }]
export function konuListesi(grade) {
  return sinifDersleri(grade).flatMap(d => d.uniteler.flatMap(u => u.konular.map(k => ({ ...k, unite: u.unite, ders: d.ad }))));
}

export function konuBul(id) {
  for (const sinif of Object.values(MUFREDAT)) for (const d of Object.values(sinif)) for (const u of d.uniteler) {
    const k = u.konular.find(x => x.id === id);
    if (k) return { ...k, unite: u.unite, ders: d.ad };
  }
  return null;
}

// Videolar sayfasındaki dersler (sıra ekrandaki sıradır)
export const VIDEO_DERSLERI = [
  { id: 'matematik', ad: 'Matematik' },
  { id: 'turkce', ad: 'Türkçe' },
  { id: 'fen', ad: 'Fen Bilimleri' },
];
// Videonun dersi: yönetici seçtiyse o; yoksa konu/başlıktaki kod ya da ders adı; hiçbiri yoksa matematik
export function videoDersi(v) {
  if (VIDEO_DERSLERI.some(d => d.id === v.ders)) return v.ders;
  if (v.konuId) return 'matematik';
  const t = `${v.title || ''} ${v.kod || ''}`.toLocaleLowerCase('tr-TR');
  if (/\d\s*t[uü]r\s*\d/.test(t) || /türkçe/.test(t)) return 'turkce';
  if (/\d\s*fen\s*\d/.test(t) || /fen bil/.test(t)) return 'fen';
  return 'matematik';
}

const sade = s => ` ${String(s || '').toLocaleLowerCase('tr-TR').replace(/[^0-9a-zçğıöşü]+/gi, ' ').trim()} `;
// Video bu konuya mı ait? Önce yöneticinin seçtiği konu, yoksa başlıkta konu adı geçiyor mu
export function videoKonusu(v, konular) {
  if (v.konuId) return konular.find(k => k.id === v.konuId) || null;
  // Başka dersin videosu bu dersin konusuna eşleşmesin
  const dersAd = VIDEO_DERSLERI.find(d => d.id === videoDersi(v)).ad;
  konular = konular.filter(k => k.ders === dersAd);
  // Başlıkta "6MAT1" gibi kod varsa: 6. sınıfın 1. konusu (konular müfredat sırasıyla numaralı)
  const kod = `${v.title || ''} ${v.kod || ''}`.match(/(?:^|[^\d])(\d{1,2})\s*MAT\s*(\d{1,2})(?!\d)/i);
  if (kod && konular[0]?.id.startsWith(`${kod[1]}mat-`)) { const k = konular[Number(kod[2]) - 1]; if (k) return k; }
  const t = sade(`${v.title || ''} ${v.konu || ''}`);
  // en uzun adı önce dene ("Ondalık Gösterimlerle İşlemler" "Ondalık Gösterim"den önce)
  const tam = [...konular].sort((a, b) => b.ad.length - a.ad.length).find(k => t.includes(sade(k.ad)));
  if (tam) return tam;
  // Başlık konu adının yalnızca bir yarısıysa ("Asal Sayılar" → "Asal Sayılar ve Asal Çarpanlar"); tek konuya uyuyorsa
  const yarim = konular.filter(k => k.ad.split(/ ve /i).some((p, _, l) => l.length > 1 && p.trim().includes(' ') && t.includes(sade(p))));
  return yarim.length === 1 ? yarim[0] : null;
}
