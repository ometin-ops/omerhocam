// Sınıflara göre müfredat: ders -> üniteler -> konular.
// Videolar yönetici panelinde bir konuya bağlanır (videolar/{id}.konuId); bağlanmamış eski videolar başlığından eşleşir.
// Yeni sınıf eklemek için MUFREDAT'a aynı biçimde bir anahtar ("7. Sınıf" gibi) eklemek yeterli.

const slug = s => String(s).toLocaleLowerCase('tr-TR')
  .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function ders(onEk, ad, uniteler) {
  return {
    ad,
    uniteler: uniteler.map(([unite, konular]) => ({
      unite,
      konular: konular.map(k => ({ id: `${onEk}-${slug(k)}`, ad: k })),
    })),
  };
}

export const MUFREDAT = {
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

const sade = s => ` ${String(s || '').toLocaleLowerCase('tr-TR').replace(/[^0-9a-zçğıöşü]+/gi, ' ').trim()} `;
// Video bu konuya mı ait? Önce yöneticinin seçtiği konu, yoksa başlıkta konu adı geçiyor mu
export function videoKonusu(v, konular) {
  if (v.konuId) return konular.find(k => k.id === v.konuId) || null;
  const t = sade(`${v.title || ''} ${v.konu || ''}`);
  // en uzun adı önce dene ("Ondalık Gösterimlerle İşlemler" "Ondalık Gösterim"den önce)
  return [...konular].sort((a, b) => b.ad.length - a.ad.length).find(k => t.includes(sade(k.ad))) || null;
}
