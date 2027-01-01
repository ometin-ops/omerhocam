// Aynı İp (5MAT11): çevre aynıyken alan, alan aynıyken çevre
import { basari, parcalar } from './ortak-gorev.js';
import { bahce } from './citle.js';
function ip(S) {
  let en = 2; const K = parcalar(S), gor = new Set([2]), B = basari(S); S.kadraj(0, .4, 0, 11.4, 1, 10.4);
  const yen = () => { K.bos(); const boy = 12 - en; bahce(S, K, boy, en, .88); K.et(boy, 0, .4, en * .44 + .9); K.et(en, -boy * .44 - .8, .4, 0); S.uyan(); S.oku(`Çevre <span class="k">24</span>, alan <span class="y">${en * boy}</span>`); S.soz(gor.size < 4 ? '24 metre ipin var. En’i değiştir, alan ne oluyor izle.' : '24 metre iple en büyük alanı bul.'); B(en === 6 && gor.size > 3, 'Kare olunca alan en büyük oldu: 36.', ['Çevre aynı, alan farklı', 'Aynı iple birçok dikdörtgen yapılır. Kenarlar birbirine <strong>yaklaştıkça alan büyür</strong>, en büyüğü karedir: 6 × 6 = 36.']); };
  S.adim(S.kontrol(''), 'En', 2, 1, 6, v => { en = v; gor.add(v); yen(); }); yen();
}
function kare24(S) {
  const C = [1, 2, 3, 4]; let i = 0; const gor = new Set([0]), K = parcalar(S), B = basari(S); const yen = () => { K.bos(); const en = C[i], boy = 24 / en, b = boy > 12 ? .48 : .85; bahce(S, K, boy, en, b); K.et(boy, 0, .4, en * b / 2 + .9); K.et(en, -boy * b / 2 - .8, .4, 0); S.uyan(); S.oku(`Alan <span class="y">24</span>, çevre <span class="k">${2 * (en + boy)}</span>`); S.soz('24 kare fayansın var. En az çit gerektiren dikdörtgeni bul.'); B(gor.size === 4 && i === 3, '4’e 6’lık bahçe 20 metre çitle çevrildi.', ['Alan aynı, çevre farklı', '24 kareyi tek sıra dizersen çevre 50, 4’e 6 dizersen 20 olur. Şekil <strong>uzadıkça çevre büyür</strong>.']); }; S.kadraj(0, .4, 0, 13.4, 1, 5.6);
  S.adim(S.kontrol(''), 'Sıra', 1, 1, 4, v => { i = v - 1; gor.add(i); yen(); }); yen();
}
function kopar(S) {
  const W = 6, H = 4, l = []; let n = 0, me = false; for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) { const o = S.ekle(S.kutuG(.94, .6, .94, .12), S.mal(S.RENK.krem), i - 2.5, .3, j - 1.5); o.userData.k = (i === 0 || i === W - 1) && (j === 0 || j === H - 1); if (o.userData.k) S.renkle(o, S.RENK.mercan); l.push(o); } S.kadraj(0, .4, 0, 8.6, 1, 6.4); S.oku('Alan 24, çevre 20'); S.kontrol('');
  S.sec(() => l.filter(o => !o.userData.y), o => { if (me) return; if (!o.userData.k) { S.ses.olmaz(); S.soz('Köşedeki kırmızı karelerden birine dokun.'); return; } me = true; o.userData.y = true; S.git(o, { y: 5 }, .5); S.sonra(.5, () => { o.visible = false; }); S.ses.tik(5); n++; S.oku(`Alan ${24 - n}, çevre ?`); S.soz('Alan 1 azaldı. Peki çevre?'); S.soru(S.kontrol(''), [['a', 'Azaldı', 'İki kenar gitti ama girintide iki yeni kenar açıldı.'], ['b', 'Aynı kaldı'], ['c', 'Arttı', 'İki kenar gitti, yerine iki kenar geldi.']], 'b', () => { S.oku(`Alan <span class="y">${24 - n}</span>, çevre <span class="k">20</span>`); S.sonra(1.4, () => S.gecerli() && S.bitti('Şaşırtan köşe', 'Köşeden bir kare alınca 2 kenar kaybolur, girintide <strong>2 yeni kenar</strong> oluşur. Alan azalır, çevre değişmez.')); }); });
}
const g = { yaw: .18, egim: .9 };
export default { gorevler: [{ ad: '24 metre ip', soz: '', ...g, kur: ip }, { ad: '24 kare fayans', soz: '', ...g, kur: kare24 }, { ad: 'Köşeyi kopar', soz: 'Köşedeki kırmızı karelerden birini kopar.', ...g, kur: kopar }] };
