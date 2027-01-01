// Kare Kare (6MAT21): alan birimleri neden 100 kat, arazi ölçüleri
import { merdiven } from './ortak-merdiven.js';
import { sayi } from './ortak-arac.js';
function doldur(S) {
  let a = 1, b = 1, l = []; const B = .6, W = B * 10; S.tabla(W + .7, W + .7, 0, 0, .3); const ze = S.ekle(S.kutuG(W, .06, W, .03), S.mal(S.RENK.krem), 0, .32, 0); ze.castShadow = false; S.etiket('1 dm', 0, .3, W / 2 + .95); S.etiket('1 dm', -W / 2 - .95, .3, 0); S.kadraj(0, .4, 0, W + 2.6, 1.2, W + 1.8);
  const k = S.kontrol(''); S.adim(k, 'Sütun', 1, 1, 10, v => { a = v; yen(); }); S.adim(k, 'Satır', 1, 1, 10, v => { b = v; yen(); });
  function yen() { while (l.length > a * b) S.sil(l.pop()); while (l.length < a * b) { const o = S.ekle(S.kutuG(B * .92, .3, B * .92, .08, 3), S.mal(S.RENK.nane), 0, 4, 0); o.userData.yeni = true; l.push(o); } l.forEach((o, i) => { const p = { x: (i % a - 4.5) * B, y: .5, z: (4.5 - Math.floor(i / a)) * B }; if (o.userData.yeni) { o.userData.yeni = false; o.position.set(p.x, 3, p.z); S.git(o, p, .35, (i % 10) * .02, 'sek'); } else S.git(o, p, .25); }); S.oku(`${a} × ${b} = ${a * b} cm²`); S.soz(a * b === 100 ? 'Kare tam doldu.' : 'Küçük kareler 1 cm². Kenarı 1 dm, yani 10 cm olan kareyi doldur.'); if (a * b === 100) S.sonra(1.3, () => S.gecerli() && a * b === 100 && S.bitti('Neden 10 değil 100?', 'Kenar 10 kat büyüyünce karenin içine 10 sıra, her sırada 10 kare sığar. <strong>1 dm² = 100 cm²</strong>.')); } yen();
}
function tarla(S) {
  const H = [[10, '1 ar'], [100, '1 hektar']]; let m = 40, a = 0, l = [], no = 0; const W = 8; S.ekle(S.kutuG(W + .8, .3, W + .8, .12), S.mal(0x8FCB5B, { clearcoat: 0, roughness: .8 }), 0, .15, 0); const ek = S.etiket('', 0, .4, W / 2 + 1); S.kadraj(0, .3, .2, W + 2, 1.2, W + 2);
  const k = S.kontrol(''); S.surgu(k, 'Kenar', m, 10, 100, 10, v => { m = v; S.ses.tik(v / 10); yen(); }, v => v + ' m');
  function yen() { l.forEach(o => S.sil(o)); l = []; const n = m / 10, B = W / 10; for (let i = 0; i < n * n; i++) { const o = S.ekle(S.kutuG(B * .94, .24, B * .94, .07, 3), S.mal((i % n + Math.floor(i / n)) % 2 ? 0xE9A63A : 0xF5C04E, { clearcoat: .1, roughness: .7 }), (i % n - 4.5) * B, .4, (4.5 - Math.floor(i / n)) * B); l.push(o); } ek.yaz(m + ' m'); const A = m * m; S.oku(`${sayi(A)} m² = ${sayi(A / 100)} ar = ${sayi(A / 1000)} dekar = ${sayi(A / 10000)} hektar`.replace(/ = /g, ' <wbr>= ')); S.soz(`Her küçük kare 10 m × 10 m. Kare tarlanın alanı tam ${H[a][1]} olsun.`);
    const b = ++no; if (m === H[a][0]) S.sonra(.9, () => { if (!S.gecerli() || b !== no) return; S.ses.tik(8); if (++a < H.length) S.soz(`Kenarı 10 m olan kare 1 ar. Şimdi ${H[a][1]} yap.`); else { a--; S.bitti('Arazi ölçüleri', '1 ar = 100 m², 1 dekar (dönüm) = <strong>1000 m²</strong>, 1 hektar = <strong>10 000 m²</strong>. Hektar, kenarı 100 m olan bir karedir.'); } }); } yen();
}
const birimler = ['km²', 'hm²', 'dam²', 'm²', 'dm²', 'cm²', 'mm²'], g = { yaw: .22, egim: .42 }, b = { birimler, kat: 100 };
export default { gorevler: [
  { ad: '1 dm² kaç cm²?', soz: '', yaw: .25, egim: .8, kur: doldur },
  { ad: '3 m² kaç cm²?', soz: '', ...g, kur: merdiven({ ...b, n: 3, bas: 'm²', hedef: 'cm²', soru: { s: 'Sıra sende: 7 dm² kaç cm²?', b: 'cm²', d: 700, sec: [[70, 'Uzunlukta 10 kat, alanda 100 kat.'], [700], [7000, 'Bir basamak iniyorsun, yalnızca 100 ile çarp.']] }, kural: ['Her basamak 100 kat', 'Alanda her basamakta <strong>iki sıfır</strong> gelir: 3 m² = 300 dm² = 30 000 cm².'] }) },
  { ad: '45 000 cm² kaç m²?', soz: '', ...g, kur: merdiven({ ...b, n: 45000, bas: 'cm²', hedef: 'm²', soru: { s: '250 dm² kaç m²?', b: 'm²', d: 2.5, sec: [[25, 'Bir basamak çıkıyorsun, 100’e böl.'], [2.5], [0.25, 'Fazla böldün. Bir basamakta 100’e bölünür.']] }, kural: ['Çıkarken 100’e böl', '45 000 cm² önce 450 dm², sonra <strong>4,5 m²</strong> oldu. Yaklaşık iki yatak kadar bir alan.'] }) },
  { ad: 'Tarla ölçelim', soz: '', yaw: .25, egim: .8, kur: tarla },
] };
