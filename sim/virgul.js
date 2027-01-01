// Virgüllü Yol (5MAT13): ondalık gösterimi sayı doğrusunda bulma, yakınlaştırma, sıralama
import { basari, hedefler, sirala } from './ortak-gorev.js';
import { kes, sayi } from './ortak-arac.js';
function yol(S) {
  S.ekle(S.kutuG(12, .3, 1.3, .1), S.mal(S.RENK.beyaz), 0, .15, 0); for (let i = 0; i <= 10; i++) S.ekle(S.kutuG(.08, .06, i % 5 ? .5 : .95, .02), S.mal(S.RENK.lacivert), (i - 5) * 1.1, .32, 0); const t = S.ekle(S.topG(.45), S.mal(S.RENK.mercan, { clearcoat: 1, roughness: .2 }), -5.5, .78, 0); S.kadraj(0, .8, .2, 13, 2.2, 3.4); const e = [S.etiket('', -5.5, .3, 1.5), S.etiket('', 5.5, .3, 1.5)];
  return { t, uc(a, b) { e[0].yaz(a); e[1].yaz(b); }, git(i) { const x = (i - 5) * 1.1; S.git(t, { x, rz: -x / .45 }, .25); } };
}
function onda(S) {
  let v = 0; const Y = yol(S), h = hedefler(S, [{ soz: "0 ile 1 arası 10 eş parça. Topu onda yediye, yani 7/10 noktasına götür.", ok: a => a === 7, tamam: '7/10 = 0,7.' }, { soz: 'Şimdi topu 1/2’ye götür.', ok: a => a === 5, tamam: '1/2 = 5/10 = 0,5.' }, { soz: 'Son olarak 0,2’ye götür.', ok: a => a === 2, tamam: '0,2 = 2/10.' }], ['Onda birler', 'Bütünü 10 eş parçaya bölersen her parça <strong>0,1</strong> olur. 7 parça 7/10, yani 0,7.']); Y.uc('0', '1');
  const yen = () => { Y.git(v); S.oku(`${kes(v, 10)} = <span class="y">${sayi(v / 10)}</span>`); }; S.adim(S.kontrol(''), 'Onda bir', 0, 0, 10, x => { v = x; yen(); h(v); }); yen();
}
function yakin(S) {
  let v = 5, yk = false; const Y = yol(S), B = basari(S); Y.uc('0', '1'); Y.git(v); const k = S.kontrol(''), yen = () => { Y.git(v); S.oku(`<span class="y">${sayi(yk ? .7 + v / 100 : v / 10)}</span>`); if (!yk) S.soz('0,76’yı arıyoruz. Topu 0,76’dan hemen önceki çizgiye getir, sonra yakınlaş.'); else { S.soz('0,7 ile 0,8 arasını da 10’a böldük. Şimdi 0,76’yı bul.'); B(v === 6, '0,7’den sonra 6 küçük adım: 0,76.', ['Araya yakından bak', '0,7 ile 0,8 arasında <strong>10 küçük parça</strong> var, her biri 0,01. 0,76 = 7 onda bir ve 6 yüzde bir.']); } };
  const ad = S.adim(k, 'Top', v, 0, 10, x => { v = x; yen(); }), b = S.dugme(k, 'Yakınlaş', () => { if (v !== 7) { S.ses.olmaz(); S.soz(v === 8 ? '0,8, 0,76’yı geçiyor. Bir önceki çizgiden başla.' : '0,76, 0,7 ile 0,8 arasında. Topu 0,7’ye getir.'); return; } yk = true; b.remove(); Y.uc('0,7', '0,8'); v = 0; ad.ayar(0); S.ses.tik(7); yen(); }); yen();
}
export default { gorevler: [
  { ad: 'Onda yediye git', soz: '', yaw: .1, egim: .55, kur: onda }, { ad: '0,76’yı bul', soz: '', yaw: .1, egim: .55, kur: yakin },
  { ad: 'Küçükten büyüğe', soz: '', yaw: .06, egim: .95, kur: S => sirala(S, { P: [['0,09', '0,09’un onda birler basamağında 0 var, daha küçüğü yok. Sırası geçmedi mi?'], ['0,45', '0,45’in onda birler basamağı 4. Daha küçük bir sayı var.'], ['0,5', '0,5 ile 0,45’i karşılaştır: 0,5 = 0,50.'], ['0,61', '0,61’in onda birler basamağı 6. Daha küçük bir sayı var.']], karisik: [3, 1, 0, 2], soz: 'Karolara küçükten büyüğe doğru dokun.', kural: ['Uzun olan büyük değildir', 'Önce <strong>onda birler</strong> basamağına bak: 0, 4, 5, 6. 0,5 kısa görünse de 0,45’ten büyüktür.'] }) },
] };
