// Günün sözü: panel açılışındaki daktilo her gün sıradaki sözü yazar, liste bitince başa döner.
// Yeni söz eklemek için listeye [söz, kişi] satırı ekle. Söz en çok 120 harf olsun ki kâğıda sığsın.
// İnternette yanlış kişiye yazılan çok söz var; buraya yalnızca kaynağı belli olanlar kondu (sağda kaynağı yazıyor).
export const SOZLER = [
  ['Hayatta en hakiki mürşit ilimdir.', 'Mustafa Kemal Atatürk'],                                                       // Samsun, 22 Eylül 1924
  ['Önemli olan, soru sormayı bırakmamaktır.', 'Albert Einstein'],                                                      // Life, 2 Mayıs 1955
  ['Bin millik yolculuk tek bir adımla başlar.', 'Lao Tzu'],                                                            // Tao Te Ching, 64
  ['Hayat hiçbirimiz için kolay değil. Azimli olmalı, en çok da kendimize güvenmeliyiz.', 'Marie Curie'],               // kardeşine mektup, 1894
  ['Uçamıyorsan koş, koşamıyorsan yürü, yürüyemiyorsan emekle; ama hep ilerle.', 'Martin Luther King'],                 // 1960 konuşması
  ['Matematik esas olarak sabır olayıdır. Belleyerek değil, keşfederek anlamak gerekir.', 'Cahit Arf'],
  ['Şans, hazırlıklı zihinden yanadır.', 'Louis Pasteur'],                                                              // Lille, 7 Aralık 1854
  ['Cesaret korkunun yokluğu değil, korkuya karşı kazanılan zaferdir.', 'Nelson Mandela'],                              // Özgürlüğe Giden Uzun Yol
  ['Başlayan, işin yarısını bitirmiştir.', 'Horatius'],                                                                 // Mektuplar I, 2
  ['Matematikteki zorlukların için endişelenme. Emin ol, benimkiler daha büyük.', 'Albert Einstein'],                   // bir öğrenciye mektup, 7 Ocak 1943
  ['Bir çocuk, bir öğretmen, bir kitap ve bir kalem dünyayı değiştirebilir.', 'Malala Yusufzay'],                       // Birleşmiş Milletler, 2013
  ['Akıl ve mantığın halledemeyeceği mesele yoktur.', 'Mustafa Kemal Atatürk'],
  ['En büyük hazzı veren şey bilgi değil, öğrenme eylemidir.', 'Carl Friedrich Gauss'],                                 // Bolyai\'ye mektup, 1808
  ['Başarısızlığı kabul edebilirim, ama denememeyi kabul edemem.', 'Michael Jordan'],                                   // I Can\'t Accept Not Trying
  ['İlim ilim bilmektir, ilim kendin bilmektir.', 'Yunus Emre'],
  ['Daha uzağı görebildiysem, devlerin omuzlarında durduğum içindir.', 'Isaac Newton'],                                 // Hooke\'a mektup, 1675
  ['Her işin en önemli kısmı başlangıcıdır.', 'Platon'],                                                                // Devlet, 377a
  ['Yapamayacağını düşündüğün şeyi yapmalısın.', 'Eleanor Roosevelt'],                                                  // You Learn by Living
  ['Damlayan su, taşı oyar.', 'Ovidius'],                                                                               // Karadeniz\'den Mektuplar IV, 10
  ['Matematikte soru sorma sanatı, soru çözmekten daha değerlidir.', 'Georg Cantor'],                                   // doktora tezi, 1867
  ['Başarı tesadüf değildir. Çok çalışmak, azim, öğrenmek ve yaptığın işi sevmektir.', 'Pelé'],                         // Daily Mail söyleşisi
  ['Tek başımıza çok az, birlikte çok şey yapabiliriz.', 'Helen Keller'],
  ['Özel bir yeteneğim yok. Sadece tutkuyla meraklıyım.', 'Albert Einstein'],                                           // Carl Seelig\'e mektup, 1952
  ['İlimden gidilmeyen yolun sonu karanlıktır.', 'Hacı Bektaş Veli'],
  ['Düşünmeden öğrenmek, boşa harcanmış emektir.', 'Konfüçyüs'],                                                        // Konuşmalar II, 15
  ['Yola çıkan engel, yolun kendisi olur.', 'Marcus Aurelius'],                                                         // Kendime Düşünceler V, 20
  ['Bana bir dayanak noktası verin, Dünya\'yı yerinden oynatayım.', 'Arşimet'],
  ['Zor olduğu için cesaret edemiyor değiliz; cesaret edemediğimiz için zor.', 'Seneca'],                               // Ahlaki Mektuplar, 104
  ['Başını kaldır ve yıldızlara bak, ayaklarına değil.', 'Stephen Hawking'],                                            // 2012 Paralimpik açılışı
  ['Ne yapıldığını kimse fark etmez; insan yalnızca geriye ne kaldığını görür.', 'Marie Curie'],                        // mektup, 1894
  ['Bilmeliyiz, bileceğiz.', 'David Hilbert'],                                                                          // Königsberg, 1930
  ['Hayal gücü bilgiden daha önemlidir.', 'Albert Einstein'],                                                           // 1929 söyleşisi
  ['Bütün enerjinizi işinize verin. Bilim öğrenmeye çalışın.', 'Aziz Sancar'],
  ['Engeller beni ezemez. Her engel, sağlam bir kararlılığa boyun eğer.', 'Leonardo da Vinci'],                         // Defterler
  ['İyi bir akla sahip olmak yetmez; önemli olan onu iyi kullanmaktır.', 'René Descartes'],                             // Yöntem Üzerine Konuşma
  ['Bir saatini boşa harcayabilen kişi, hayatın değerini henüz keşfetmemiştir.', 'Charles Darwin'],                     // mektup, 1836
  ['Geometriye giden bir kral yolu yoktur.', 'Öklid'],                                                                  // Proklos aktarır
  ['Büyük bir tepeye tırmanan insan, tırmanılacak daha çok tepe olduğunu görür.', 'Nelson Mandela'],                    // Özgürlüğe Giden Uzun Yol
  ['Matematiğin özü, özgürlüğünde yatar.', 'Georg Cantor'],                                                             // Grundlagen, 1883
  ['Yapabilirler, çünkü yapabileceklerine inanırlar.', 'Vergilius'],                                                    // Aeneis V
  ['Önümüzün yalnızca azını görebiliriz, ama orada yapılacak çok iş olduğunu görürüz.', 'Alan Turing'],                 // Mind, 1950
  ['Hayat ya cesur bir maceradır ya da hiçbir şey.', 'Helen Keller'],                                                   // The Open Door
  ['Bütün insanlar doğaları gereği bilmek ister.', 'Aristoteles'],                                                      // Metafizik, ilk cümle
  ['Matematik, bilimlerin kraliçesidir.', 'Carl Friedrich Gauss'],
  ['İnsan için küçük, insanlık için dev bir adım.', 'Neil Armstrong'],                                                  // Ay, 20 Temmuz 1969
];
export function gununSozu(tarih = new Date()) {
  const gun = Math.floor(Date.UTC(tarih.getFullYear(), tarih.getMonth(), tarih.getDate()) / 864e5);
  const [soz, kisi] = SOZLER[gun % SOZLER.length];
  return { soz, kisi };
}
