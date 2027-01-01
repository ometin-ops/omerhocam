// Şans Torbası (6MAT5): renkli toplarla olasılık çizgisi ve deney
import { kes, sayi } from './ortak-arac.js';
const X = p => -5 + 10 * p;
function masa(S) {
  S.tabla(8, 3.4, 0, -1.2, .5); S.cizgi(-5, 2.7, 5, 2.7, .09, S.RENK.beyaz, .4); for (const p of [0, .5, 1]) { S.ekle(S.pulG(.28, .5), S.mal(S.RENK.lacivert), X(p), .25, 2.7); }
  S.etiket('0 imkânsız', X(0), .2, 3.8); S.etiket('1/2', X(.5), .2, 3.8); S.etiket('1 kesin', X(1), .2, 3.8); S.kadraj(0, .6, .6, 12.6, 1.8, 6.6);
  const isaret = S.ekle(S.topG(.42), S.mal(S.RENK.mercan, { clearcoat: 1, roughness: .2 }), X(0), .9, 2.7); let toplar = [];
  return { isaret, get toplar() { return toplar; }, koy(k, m) {
    const n = k + m; while (toplar.length > n) S.sil(toplar.pop()); while (toplar.length < n) toplar.push(S.ekle(S.topG(.46), S.mal(S.RENK.mavi), 0, 6, -1.2));
    toplar.forEach((o, i) => { S.renkle(o, i < k ? S.RENK.mercan : S.RENK.mavi); const sn = n > 7 ? Math.ceil(n / 2) : 7, sr = Math.floor(i / sn), bu = Math.min(sn, n - sr * sn); S.git(o, { x: (i % sn - (bu - 1) / 2) * 1.03, y: .96, z: -1.2 + (n > 7 ? (sr - .5) * 1.05 : 0) }, .45, i * .02, 'sek'); }); S.git(isaret, { x: X(n ? k / n : 0) }, .7);
  } };
}
function kur(asamalar, b, kural) {
  return S => {
    let [k, m] = b, a = 0; const M = masa(S), ku = S.kontrol('');
    const yen = () => { M.koy(k, m); S.oku(`Kırmızı gelme olasılığı ${kes(k, k + m)}`); ka.ayar(k, m ? 0 : 1); ma.ayar(m, k ? 0 : 1); const h = asamalar[a]; if (k * h.b !== h.a * (k + m)) { S.soz(h.soz); return; } S.soz(h.ok); if (++a < asamalar.length) S.sonra(1.6, () => S.gecerli() && S.soz(asamalar[a].soz)); else { a--; S.sonra(1.6, () => S.gecerli() && S.bitti(...kural)); } };
    const ka = S.adim(ku, 'Kırmızı', k, 0, 7, v => { k = v; yen(); }), ma = S.adim(ku, 'Mavi', m, 0, 7, v => { m = v; yen(); }); yen();
  };
}
function deney(S) {
  const K = 3, N = 8, M = masa(S); M.koy(K, N - K); let n = 0, kir = 0, mesgul = false; const ku = S.kontrol(''), kulK = S.ekle(S.kutuG(1, 1, 1, .1), S.mal(S.RENK.mercan), -5.6, 0, -1.2), kulM = S.ekle(S.kutuG(1, 1, 1, .1), S.mal(S.RENK.mavi), 5.6, 0, -1.2);
  for (const o of [kulK, kulM]) o.scale.y = .01; const eK = S.etiket('0', -5.6, .6, -1.2, 'k'), eM = S.etiket('0', 5.6, .6, -1.2, 'm'); S.kadraj(0, 1.5, .5, 13.4, 3.6, 6.8);
  const oku = () => S.oku(n ? `${n} çekilişte ${kes(kir, n)} = ${sayi(Math.round(kir / n * 1000) / 1000)}` : `Beklenen ${kes(K, N)} = 0,375`);
  async function cek(kac) {
    if (mesgul) return; mesgul = true; bs.forEach(b => { b.disabled = true; }); const gor = Math.min(kac, 10);
    for (let i = 0; i < kac; i++) { const j = Math.floor(Math.random() * N), o = M.toplar[j]; n++; if (j < K) kir++; if (i < gor) { S.git(o, { y: .96, ark: 1.7 }, .32); S.ses.tik(j < K ? 7 : 2); await S.bekle(.17); if (!S.gecerli()) return; } }
    const h = x => Math.max(.01, x / n * 5); S.git(kulK, { sy: h(kir), y: h(kir) / 2 }, .5); S.git(kulM, { sy: h(n - kir), y: h(n - kir) / 2 }, .5); eK.yaz(kir); eM.yaz(n - kir); eK.p.y = h(kir) + .6; eM.p.y = h(n - kir) + .6; S.git(M.isaret, { x: X(kir / n) }, .7); oku();
    const f = Math.abs(kir / n - K / N); S.soz(f < .03 ? 'Sonuç beklenen 0,375’e çok yakın. Devam edersen böyle mi kalır?' : 'Beklenen 0,375 idi, biraz farklı çıktı. Daha çok çekince ne olur?'); mesgul = false; bs.forEach(b => { b.disabled = false; });
    if (n >= 100) S.sonra(1.6, () => S.gecerli() && S.bitti('Deney ve beklenti', `${n} çekilişte kırmızı oranı ${sayi(Math.round(kir / n * 1000) / 1000)} çıktı, beklenen 0,375. Az denemede sonuç çok oynar; <strong>deneme sayısı arttıkça</strong> genellikle beklenene yaklaşır.`));
  }
  const bs = [S.dugme(ku, '10 kez çek', () => cek(10)), S.dugme(ku, '50 kez çek', () => cek(50), 'ikinci')]; oku();
}
export default { gorevler: [
  { ad: 'Yarı yarıya', soz: 'Kırmızı ve mavi eşit şanslı olsun. Topların sayısını ayarla.', yaw: .2, egim: .68, kur: kur([{ a: 1, b: 2, soz: 'Top sayılarını ayarla, kırmızının olasılığı tam 1/2 olsun.', ok: 'İki renkten eşit sayıda top var, olasılık 1/2.' }], [2, 5], ['Olasılık bir kesirdir', 'Üste <strong>istenen</strong> topların sayısı, alta <strong>bütün</strong> topların sayısı yazılır. 3/6 ile 4/8 de 1/2’ye eşittir.']) },
  { ad: 'İmkânsızdan kesine', soz: '', yaw: .2, egim: .68, kur: kur([{ a: 0, b: 1, soz: 'Önce kırmızı çekmeyi imkânsız yap.', ok: 'Torbada kırmızı yok, olasılık 0.' }, { a: 1, b: 1, soz: 'Şimdi kırmızı çekmeyi kesin yap.', ok: 'Hepsi kırmızı, olasılık 1.' }], [3, 4], ['0 ile 1 arası', 'İmkânsız olayın olasılığı <strong>0</strong>, kesin olayınki <strong>1</strong>. Diğer bütün olasılıklar bu ikisinin arasındadır.']) },
  { ad: 'Dörtte üç', soz: '', yaw: .2, egim: .68, kur: kur([{ a: 3, b: 4, soz: 'Kırmızının olasılığı 3/4 olsun. Birden fazla yolu var.', ok: 'Dört toptan üçü kırmızı gibi düşünebilirsin.' }], [2, 4], ['Aynı şans, farklı torba', '3 kırmızı 1 mavi ile 6 kırmızı 2 mavi <strong>aynı olasılığı</strong> verir, çünkü 6/8 sadeleşince 3/4 olur.']) },
  { ad: 'Deneyelim', soz: 'Torbada 3 kırmızı, 5 mavi var. Çek ve toplam 100 çekilişe ulaş.', yaw: .2, egim: .6, kur: deney },
] };
