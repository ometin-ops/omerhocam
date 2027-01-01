// Basamak Masası (6MAT10): onluk birleştirme ve bozma, 10 ile çarpınca basamak kayması
import { sayi } from './ortak-arac.js';
const AD = ['birler', 'onda birler', 'yüzde birler'], XS = [-3.9, 0, 3.9];
function masa(S) {
  const RN = [S.RENK.sari, S.RENK.mercan, S.RENK.mavi], tep = XS.map((x, i) => { const t = S.tabla(3.5, 5, x, 0, .35); t.userData.i = i; S.etiket(AD[i], x, .4, 3.05, ['', 'k', 'm'][i]); return t; }), l = [[], [], []]; S.ekle(S.topG(.2), S.mal(S.RENK.lacivert), -1.95, .2, 2.2); S.kadraj(0, .5, .4, 12.4, 1.6, 6.6);
  const yer = (i, j) => ({ x: XS[i] + (j % 4 - 1.5) * .8, y: .48 + Math.floor(j / 20) * .3, z: (Math.floor(j / 4) % 5 - 2) * .92 });
  return { l, hepsi: () => [...tep, ...l.flat()], ekle(i, x = XS[i], z = -6, y = 3) { const o = S.ekle(S.pulG(.37, .26), S.mal(RN[i]), x, y, z); o.userData.i = i; l[i].push(o); return o; }, diz(gec = 0) { l.forEach((a, i) => a.forEach((o, j) => S.git(o, { ...yer(i, j), ark: .5 }, .45, gec + j * .02))); }, boya(o, i) { o.userData.i = i; S.renkle(o, RN[i]); }, deger: () => (l[0].length * 100 + l[1].length * 10 + l[2].length) / 100 };
}
function toplama(S) {
  const M = masa(S), k = S.kontrol(''); let hazir = false, mesgul = false; [1, 8].forEach((n, i) => { for (let j = 0; j < n; j++) M.ekle(i); }); M.diz(); S.oku('1,8 + 0,75');
  const b = S.dugme(k, '0,75’i ekle', () => { b.disabled = true; hazir = true; for (let j = 0; j < 7; j++) M.ekle(1); for (let j = 0; j < 5; j++) M.ekle(2); M.diz(); S.ses.tik(4); S.soz('Onda birlerde 15 pul oldu, bir basamağa en çok 9 sığar. O sütuna dokun, 10 tanesini birleştir.'); });
  S.sec(M.hepsi, async o => { const i = o.userData.i; if (!hazir || mesgul) return; if (i < 1 || M.l[i].length < 10) { S.soz('Bu sütunda 10 pul yok. 10 ya da daha fazla pul olan sütuna dokun.'); S.ses.olmaz(); return; } mesgul = true; const on = M.l[i].splice(0, 10); on.forEach((p, j) => S.git(p, { x: XS[i] - 1.9, y: 1.6, z: 0 }, .45, j * .02)); await S.bekle(.7); if (!S.gecerli()) return; on.forEach(p => S.sil(p)); M.ekle(i - 1, XS[i] - 1.9, 0, 1.6); M.diz(); S.ses.tik(7); mesgul = false;
    S.oku(`1,8 + 0,75 = <span class="y">${sayi(M.deger())}</span>`); S.soz('10 onda bir, 1 bir etti. Artık her sütunda 10’dan az pul var.'); S.sonra(1.8, () => S.gecerli() && S.bitti('Virgüller alt alta', 'Aynı basamaklar aynı sütunda toplandı. 8 onda bir ile 7 onda bir, <strong>1 bir 5 onda bir</strong> eder. Sonuç 2,55.')); });
}
function cikarma(S) {
  const M = masa(S), k = S.kontrol(''); let bit = false; [2, 3].forEach((n, i) => { for (let j = 0; j < n; j++) M.ekle(i); }); M.diz(); const oku = () => S.oku(`${M.l[0].length} bir, ${M.l[1].length} onda bir, ${M.l[2].length} yüzde bir`); oku(); S.soz('2,3’ten 0,75 alacaksın. Yüzde birlerde hiç pul yok. Onda birlere dokun, bir pulu 10 yüzde bire boz.');
  S.sec(M.hepsi, o => { const i = o.userData.i; if (bit) return; if (i === 2 || !M.l[i].length) { S.soz('Bu sütun bozulamaz. Solundaki bir sütuna dokun.'); S.ses.olmaz(); return; } if (M.l[i + 1].length >= 10) { S.soz('Sağdaki sütunda yeterince pul var, daha fazla bozmana gerek yok.'); return; } const p = M.l[i].pop(), { x, z } = p.position; S.sil(p); for (let j = 0; j < 10; j++) M.ekle(i + 1, x, z, .9); M.diz(); S.ses.tik(3 + i); oku(); S.soz(M.l[1].length >= 7 && M.l[2].length >= 5 ? 'Şimdi her sütunda yeterince pul var, 0,75’i alabilirsin.' : `1 ${i ? 'onda bir, 10 yüzde bir' : 'bir, 10 onda bir'} oldu. Onda birlerde en az 7 pul gerekiyor.`); });
  const b = S.dugme(k, '0,75’i al', () => { if (bit) return; if (M.l[1].length < 7 || M.l[2].length < 5) { S.ses.olmaz(); S.soz(M.l[2].length < 5 ? 'Yüzde birlerde 5 pul yok. Onda birlere dokunup birini boz.' : 'Onda birlerde 7 pul yok. Birlere dokunup birini boz.'); return; } bit = true; b.disabled = true; [...M.l[1].splice(-7), ...M.l[2].splice(-5)].forEach((p, j) => S.git(p, { y: 5, s: .01 }, .45, j * .05, 'gir').then(() => S.sil(p))); S.sonra(1.2, () => { if (!S.gecerli()) return; M.diz(); S.ses.tik(7); S.oku(`2,3 − 0,75 = <span class="y">${sayi(M.deger())}</span>`); S.soz('Geriye 1 bir, 5 onda bir, 5 yüzde bir kaldı.'); S.sonra(1.8, () => S.gecerli() && S.bitti('Yetmezse boz', '2,3 ile 2,30 aynı sayı. Basamakta yeterince yoksa soldan bir tane alıp <strong>10 parçaya</strong> bozuyoruz.')); }); });
}
function kayma(S) {
  const B = ['yüzler', 'onlar', 'birler', 'onda', 'yüzde', 'binde'], x = i => (i - 2.5) * 1.75, H = [[36, '36'], [0.036, '0,036'], [3.6, '3,6']]; let e = 0, a = 0, mesgul = false, sifir = [];
  S.tabla(11.2, 2.6, 0, 0, .35); B.forEach((t, i) => { S.ekle(S.kutuG(1.5, .1, 1.7, .05), S.mal(S.RENK.krem), x(i), .38, 0); S.etiket(t, x(i), .2, 1.9 + (S.dar && i % 2 ? 1.3 : 0)); }); S.ekle(S.topG(.16), S.mal(S.RENK.lacivert), (x(2) + x(3)) / 2, .45, .9); S.kadraj(0, .5, .3, 12.4, 1.6, 4.2);
  const tas = [3, 6].map((r, i) => { const o = S.ekle(S.kutuG(1.3, .5, 1.5, .14), S.mal([S.RENK.mercan, S.RENK.mavi][i]), x(3 + i), 4, 0); S.yaz(o, r, 1, .252, '#FFFFFF'); S.git(o, { y: .7 }, .5, i * .1, 'sek'); return o; }); const deger = () => .36 * 10 ** e;
  const yen = () => { sifir.forEach(o => S.sil(o)); sifir = []; const sol = 3 - e, yazS = i => { const o = S.ekle(S.kutuG(1.3, .5, 1.5, .14), S.mal(S.RENK.beyaz), x(i), .7, 0); S.yaz(o, 0, 1, .252); sifir.push(o); }; for (let i = 2; i < sol; i++) yazS(i); S.oku(sayi(deger())); S.soz(`Hedef ${H[a][1]}. 10 ile çarp ya da 10’a böl, rakamların nereye kaydığını izle.`); };
  const git = async y => { if (mesgul) return; if (e + y > 3 || e + y < -1) { S.soz('Masada bu yönde basamak kalmadı.'); S.ses.olmaz(); return; } mesgul = true; e += y; sifir.forEach(o => S.sil(o)); sifir = []; tas.forEach((o, i) => S.git(o, { x: x(3 + i - e), y: .7, ark: .9 }, .5, (y > 0 ? i : 1 - i) * .08)); S.ses.tik(4 + e); await S.bekle(.65); if (!S.gecerli()) return; mesgul = false; yen(); if (Math.abs(deger() - H[a][0]) < 1e-9) { S.ses.tik(8); if (++a < H.length) S.soz(`${H[a - 1][1]} oldu. Yeni hedef ${H[a][1]}.`); else { a--; mesgul = true; S.soz('Üç hedefi de buldun.'); S.sonra(1.3, () => S.gecerli() && S.bitti('Virgül değil, rakamlar kayar', '10 ile çarpınca her rakam <strong>bir basamak sola</strong>, 10’a bölünce bir basamak sağa geçer. 100 için iki basamak.')); } } };
  const k = S.kontrol(''); S.dugme(k, '10 ile çarp', () => git(1)); S.dugme(k, '10’a böl', () => git(-1), 'ikinci'); yen();
}
const g = { yaw: .15, egim: .75 };
export default { gorevler: [
  { ad: '1,8 + 0,75', soz: 'Masada 1,8 var. Üstüne 0,75 ekle.', ...g, kur: toplama },
  { ad: '2,3 − 0,75', soz: '', ...g, kur: cikarma },
  { ad: 'Kayan basamaklar', soz: '', ...g, kur: kayma },
] };
