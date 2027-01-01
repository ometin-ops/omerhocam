// Açıölçer (5MAT2): ölçme, çizme, dar-dik-geniş-doğru açı
import { hedefler, dizi, yonu } from './ortak-gorev.js';
function duzen(S, olcek = true) {
  const M = [0, 2], R = 4.4; if (olcek) { const t = S.dilim(R, Math.PI, .12, S.RENK.beyaz); t.position.set(M[0], 0, M[1]); for (let d = 0; d <= 180; d += 10) { const a = yonu(d, R - (d % 30 ? .5 : .9), ...M), b = yonu(d, R - .12, ...M); S.cizgi(...a, ...b, d % 30 ? .025 : .045, S.RENK.lacivert, .13); if (d % 30 === 0) { const e = yonu(d, R + .75, ...M); S.etiket(d, e[0], .1, d % 180 ? e[1] : e[1] - .2); } } }
  S.cizgi(...M, 5.9, M[1], .1, S.RENK.mavi, .3); S.ekle(S.topG(.24), S.mal(S.RENK.lacivert), M[0], .32, M[1]); const k = S.cizgi(0, 0, 1, 0, .1, S.RENK.mercan, .34), tu = S.ekle(S.topG(.38), S.mal(S.RENK.mercan, { clearcoat: 1, roughness: .2 }), 0, .42, 0); let di = null; S.kadraj(0, .3, -.5, 12.4, 1, 7.4);
  return { M, tu, ayar(a, renk = S.RENK.altin) { const u = yonu(a, 3.9, ...M); S.cizgiAyar(k, ...M, ...u, .1, .34); tu.position.set(u[0], .42, u[1]); S.sil(di); di = S.dilim(1.5, Math.max(1, a) * Math.PI / 180, .1, renk); di.position.set(M[0], .16, M[1]); } };
}
const oku10 = (a, x, n) => [[a, a + '°'], [x, x + '°', n]];
function olc(S) {
  const D = duzen(S), Q = (a, sec, ok) => ({ kur: () => D.ayar(a), oku: '? derece', soz: 'Mavi kol 0’da. Kırmızı kol kaçı gösteriyor?', sec, d: a, ok, son: () => S.oku(`<span class="y">${a}°</span>`) });
  dizi(S, [Q(70, [...oku10(70, 110, 'Mavi koldan, yani 0’dan başlayarak say. 60’ı biraz geçiyor.'), [60, '60°', '60’ın çizgisini geçmiş, bir aralık daha var.']], '60’tan bir aralık sonra: 70°.'), Q(140, [[40, '40°', 'Bu açı dik açıdan büyük görünüyor, 40° olamaz.'], [130, '130°', '120’den sonra iki aralık say.'], [140, '140°']], '120’den sonra iki aralık: 140°.'), Q(90, [[80, '80°', 'Kol tam dik duruyor.'], [90, '90°'], [100, '100°', 'Kol tam dik duruyor.']], 'Tam ortada: 90°, dik açı.')], ['Açıölçer nasıl okunur?', 'Köşeyi açıölçerin <strong>merkezine</strong>, bir kolu <strong>0 çizgisine</strong> koy. Öteki kolun gösterdiği sayı açının ölçüsüdür. İki aralık arası 10°.']);
}
function surukle(S, D, bas, bak, adim = 1) {
  let a = bas; const koy = v => { v = Math.max(0, Math.min(180, v)); if (v === a) return; a = v; S.ses.tik(a / 18); yen(); }, yen = () => { bak(a); };
  S.tut([D.tu], .42, (_, x, z) => { let d = Math.round(Math.atan2(-(z - D.M[1]), x - D.M[0]) * 180 / Math.PI / adim) * adim; if (d < 0) d = x > D.M[0] ? 0 : 180; koy(d); }); const k = S.kontrol(''); S.dugme(k, `${adim}° azalt`, () => koy(a - adim), 'ikinci'); S.dugme(k, `${adim}° artır`, () => koy(a + adim), 'ikinci'); yen();
}
function ciz(S) {
  const D = duzen(S), h = hedefler(S, [{ soz: 'Kırmızı topu sürükle, 50°’lik açı çiz.', ok: a => a === 50, tamam: '50°, dik açıdan küçük.' }, { soz: 'Şimdi 125°’lik açı çiz.', ok: a => a === 125, tamam: '125°, dik açıdan 35° büyük.' }], ['Açı çizmek', 'Önce bir kolu çiz, açıölçerin merkezini köşeye koy, ölçüyü <strong>işaretle</strong> ve köşeyle birleştir. Kolların uzunluğu açıyı değiştirmez.']);
  surukle(S, D, 20, a => { D.ayar(a); S.oku(`<span class="y">${a}°</span>`); h(a); }, 1);
}
function tur(S) {
  const D = duzen(S, false), T = a => a < 90 ? ['Dar açı', S.RENK.nane] : a === 90 ? ['Dik açı', S.RENK.altin] : a < 180 ? ['Geniş açı', S.RENK.mor] : ['Doğru açı', S.RENK.pembe], h = hedefler(S, [{ soz: 'Açıölçer yok. Bir geniş açı yap.', ok: a => a > 90 && a < 180, tamam: '90° ile 180° arası: geniş açı.' }, { soz: 'Şimdi tam dik açı yap.', ok: a => a === 90, tamam: 'Kitabın köşesi gibi: 90°.' }, { soz: 'Bir dar açı yap.', ok: a => a > 0 && a < 90, tamam: '90°’den küçük: dar açı.' }, { soz: 'Son olarak doğru açı yap.', ok: a => a === 180, tamam: 'İki kol dümdüz: 180°.' }], ['Dört açı', '<strong>Dar</strong> 90°’den küçük, <strong>dik</strong> tam 90°, <strong>geniş</strong> 90° ile 180° arası, <strong>doğru açı</strong> tam 180°.']);
  surukle(S, D, 45, a => { const t = T(a); D.ayar(a, t[1]); S.oku(a ? `${t[0]}, ${a}°` : '0°'); h(a); }, 5);
}
const g = { yaw: 0, egim: 1.08 };
export default { gorevler: [{ ad: 'Kaç derece?', soz: '', ...g, kur: olc }, { ad: 'Açıyı sen çiz', soz: '', ...g, kur: ciz }, { ad: 'Açı çeşitleri', soz: '', ...g, kur: tur }] };
