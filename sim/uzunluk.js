// Birim Merdiveni (6MAT12): km'den mm'ye
import { merdiven } from './ortak-merdiven.js';
const birimler = ['km', 'hm', 'dam', 'm', 'dm', 'cm', 'mm'], g = { yaw: .22, egim: .42 }, b = { birimler, kat: 10 };
export default { gorevler: [
  { ad: '3 km kaç metre?', soz: '', ...g, kur: merdiven({ ...b, n: 3, bas: 'km', hedef: 'm', soru: { s: 'Şimdi sen söyle: 2,5 m kaç cm?', b: 'cm', d: 250, sec: [[25, 'm’den cm’ye iki basamak iniyorsun, 10 ile iki kez çarp.'], [250], [2500, 'Üç kez çarpmış oldun. m’den cm’ye iki basamak var.']] }, kural: ['Her basamak 10 kat', 'km’den m’ye <strong>üç basamak</strong> indin: 3 × 10 × 10 × 10 = 3000. Birim küçülünce sayı büyür.'] }) },
  { ad: '250 cm kaç metre?', soz: '', ...g, kur: merdiven({ ...b, n: 250, bas: 'cm', hedef: 'm', soru: { s: 'Peki 4200 m kaç km?', b: 'km', d: 4.2, sec: [[42, 'm’den km’ye üç basamak çıkıyorsun, 1000’e böl.'], [4.2], [0.42, 'Bir kez fazla böldün. Üç basamak var.']] }, kural: ['Çıkarken böl', 'Büyük birime çıkınca sayı <strong>küçülür</strong>, ama uzunluk değişmez. 250 cm ile 2,5 m aynı uzunluktur.'] }) },
  { ad: '4,5 dam kaç dm?', soz: '', ...g, kur: merdiven({ ...b, n: 4.5, bas: 'dam', hedef: 'dm', soru: { s: 'Hangisi 0,6 km ile aynı uzunlukta?', b: 'm', d: 600, sec: [[60, 'km’den m’ye üç basamak var.'], [600], [6000, 'Bir basamak fazla indin.']] }, kural: ['Basamakları say', 'dam, m, dm: <strong>iki basamak</strong> indin, 4,5 × 100 = 450. Sırayı “km, hm, dam, m, dm, cm, mm” diye aklında tut.'] }) },
] };
