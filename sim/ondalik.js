// Yüzlük Tabla (6MAT6): onda birler ve yüzde birler
import { sayi } from './ortak-arac.js';
const B = .52;
function tahta(S, cx, cz = 0) {
  S.tabla(B * 10 + .5, B * 10 + .5, cx, cz, .3); for (let i = 1; i < 10; i++) { const u = (i - 5) * B; S.cizgi(cx + u, cz - 5 * B, cx + u, cz + 5 * B, .018, 0xB97F45, .3); S.cizgi(cx - 5 * B, cz + u, cx + 5 * B, cz + u, .018, 0xB97F45, .3); }
  let cub = [], kuc = [];
  return (o, y) => {   // o onda bir (sütun), y yüzde bir (küp)
    while (cub.length > o) S.sil(cub.pop()); while (cub.length < o) { const c = S.ekle(S.kutuG(B * .92, .4, B * 9.9, .1), S.mal(S.RENK.mercan), cx + (cub.length - 4.5) * B, 5, cz); cub.push(c); }
    while (kuc.length > y) S.sil(kuc.pop()); while (kuc.length < y) { const c = S.ekle(S.kutuG(B * .88, .4, B * .88, .09, 3), S.mal(S.RENK.mavi), cx, 5, cz); kuc.push(c); }
    cub.forEach((c, i) => { if (c.position.y > .6) S.git(c, { y: .5 }, .45, 0, 'sek'); c.position.x = cx + (i - 4.5) * B; }); kuc.forEach((c, i) => { const s = o + Math.floor(i / 10), x = cx + (s - 4.5) * B, z = cz + (i % 10 - 4.5) * B; if (c.position.y > .6) { c.position.x = x; c.position.z = z; S.git(c, { y: .5 }, .4, (i % 10) * .015, 'sek'); } else S.git(c, { x, y: .5, z }, .3); });
  };
}
function yaz_(S, hedef, kural) {
  let o = 0, y = 0; const koy = tahta(S, 0), k = S.kontrol(''); S.kadraj(0, .4, 0, 6.4, 1.2, 6.2);
  const oa = S.adim(k, 'Onda bir', 0, 0, 9, v => { o = v; yen(); }), ya = S.adim(k, 'Yüzde bir', 0, 0, 12, v => { y = v; yen(); });
  function yen() {
    koy(o, y); const t = o * 10 + y; S.oku(`<span class="k">${o} onda bir</span> + <span class="m">${y} yüzde bir</span> = ${sayi(t / 100)}`);
    if (y >= 10) { if (o < 9) { S.soz('10 yüzde bir bir sütun doldurdu. Bu tam 1 onda bir eder.'); S.sonra(1.1, () => { if (!S.gecerli() || y < 10) return; o++; y -= 10; oa.ayar(o); ya.ayar(y); S.ses.tik(6); yen(); }); } return; }
    S.soz(t === hedef ? `Tamam, ${sayi(hedef / 100)} tablada ${hedef} küp yer kaplıyor.` : `Hedef ${sayi(hedef / 100)}. Uzun çubuk onda bir, küçük küp yüzde bir.`);
    if (t === hedef) S.sonra(1.4, () => S.gecerli() && o * 10 + y === hedef && S.bitti(...kural));
  }
  yen();
}
function esit(S) {
  const u = S.dar ? 0 : 3.2, uz = S.dar ? 3.1 : 0, a = tahta(S, -u, -uz), b = tahta(S, u, uz); a(4, 0); let y = 0; S.kadraj(0, .4, 0, S.dar ? 6.4 : 12.6, 1.2, S.dar ? 12.4 : 6.2); S.etiket('0,4', -u, .6, -uz - 3.2, 'k'); const e = S.etiket('0', u, .6, uz + 3.2, 'm');
  const k = S.kontrol(''); const ek = n => { y = Math.max(0, Math.min(60, y + n)); b(0, y); e.yaz(y ? '0,' + String(y).padStart(2, '0') : '0'); S.ses.tik(y / 10); S.oku(`${y} yüzde bir`); if (y === 40) { S.soz('İki tablada da aynı yer doldu.'); S.sonra(1.4, () => S.gecerli() && y === 40 && S.bitti('0,4 ile 0,40 eşittir', '4 onda bir ile 40 yüzde bir <strong>aynı büyüklüktür</strong>. Sonuna sıfır eklemek ondalık gösterimin değerini değiştirmez.')); } else S.soz(y > 40 ? 'Biraz fazla oldu, geri al.' : 'Sağdaki tabla da soldaki kadar dolsun.'); };
  S.dugme(k, '10 küp ekle', () => ek(10)); S.dugme(k, '1 küp ekle', () => ek(1), 'ikinci'); S.dugme(k, '1 küp al', () => ek(-1), 'ikinci'); S.oku('0 yüzde bir');
}
function hangi(S) {
  const Q = [[40, 35, '0,4', '0,35'], [7, 10, '0,07', '0,1'], [60, 60, '0,6', '0,60'], [48, 50, '0,48', '0,5']]; let i = 0; const u = S.dar ? 0 : 3.2, uz = S.dar ? 3.1 : 0, a = tahta(S, -u, -uz), b = tahta(S, u, uz); S.kadraj(0, .4, 0, S.dar ? 6.4 : 12.6, 1.2, S.dar ? 12.4 : 6.2);
  const ea = S.etiket('', -u, .6, -uz - 3.2, 'k'), eb = S.etiket('', u, .6, uz + 3.2, 'm');
  const sor = () => { a(0, 0); b(0, 0); const q = Q[i], d = q[0] > q[1] ? 'a' : q[0] < q[1] ? 'b' : 'e'; ea.yaz(q[2]); eb.yaz(q[3]); S.oku(`${q[2]} mi, ${q[3]} mi?`); S.soz(`${i + 1}. soru: hangisi daha büyük? Seç, sonra tablalar dolsun.`); const k = S.kontrol('');
    const goster = async () => { a(Math.floor(q[0] / 10), q[0] % 10); b(Math.floor(q[1] / 10), q[1] % 10); S.oku(`${q[2]} ${d === 'a' ? '>' : d === 'b' ? '<' : '='} ${q[3]}`); S.soz(d === 'e' ? 'İkisi de 60 küplük yer kaplıyor.' : `${q[2]} tablada ${q[0]} küp, ${q[3]} ise ${q[1]} küp yer kaplıyor.`); await S.bekle(2.6); if (!S.gecerli()) return; if (++i < Q.length) sor(); else S.bitti('Basamak sayısı aldatmasın', '0,4 tek basamaklı ama 0,35’ten büyük. Karşılaştırırken önce <strong>onda birlere</strong>, eşitse yüzde birlere bak.'); };
    const n = 'Tam öyle değil. Önce onda birler basamağını karşılaştır.'; S.soru(k, [['a', q[2], n], ['e', 'Eşit', n], ['b', q[3], n]], d, goster); }; sor();
}
export default { gorevler: [
  { ad: '0,37’yi kur', soz: '', yaw: .25, egim: .8, kur: S => yaz_(S, 37, ['Virgülün sağı', 'Virgülden sonraki ilk basamak <strong>onda birler</strong>, ikincisi <strong>yüzde birler</strong>. 0,37 demek 100 parçanın 37’si demek.']) },
  { ad: '0,4 kadar küp', soz: 'Sağdaki tablayı küçük küplerle doldur, soldakiyle aynı olsun.', yaw: .2, egim: .85, kur: esit },
  { ad: 'Hangisi büyük?', soz: '', yaw: .2, egim: .85, kur: hangi },
] };
