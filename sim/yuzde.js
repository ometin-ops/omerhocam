// Yüzde Tablası (6MAT11): 100 kare üzerinde yüzde, kesir ve miktar
import { kes, sayi } from './ortak-arac.js';
function yuzde(bas, hedef, adim, yaz, sozu, tamam, kural, bes) {
  return S => {
    let p = bas, no = 0; const B = .62, l = []; S.tabla(B * 10 + .6, B * 10 + .6, 0, 0, .35); S.kadraj(0, .5, 0, 7.4, 1.2, 6.9);
    for (let i = 0; i < 100; i++) { const o = S.ekle(S.kutuG(B * .9, .34, B * .9, .09, 3), S.mal(S.RENK.krem), ((i % 10) - 4.5) * B, .5, (4.5 - Math.floor(i / 10)) * B); l.push(o); }
    if (bes) for (let i = 1; i < 5; i++) S.cizgi(-5.2 * B, (5 - i * 2) * B, 5.2 * B, (5 - i * 2) * B, .05, S.RENK.lacivert, .72);
    const yen = () => { l.forEach((o, i) => { const d = i < p, r = d ? S.RENK.nane : S.RENK.krem; if (o.userData.d !== d) { o.userData.d = d; S.renkle(o, r); S.git(o, { y: d ? .62 : .5 }, .2, (i % 10) * .01); } }); S.oku(yaz(p)); const b = ++no; if (p === hedef) S.sonra(.8, () => { if (!S.gecerli() || b !== no) return; S.soz(tamam); S.ses.tik(7); S.sonra(1.6, () => S.gecerli() && b === no && S.bitti(...kural)); }); else S.soz(sozu); };
    const k = S.kontrol(''), ayar = v => { p = Math.max(0, Math.min(100, v)); s.ayar(p); a.disabled = p <= 0; c.disabled = p >= 100; yen(); }; const a = S.dugme(k, '−', () => ayar(p - adim), 'ikinci'), s = S.surgu(k, '', p, 0, 100, adim, v => { S.ses.tik(v / 10); ayar(v); }, v => '%' + v), c = S.dugme(k, '+', () => ayar(p + adim), 'ikinci'); a.setAttribute('aria-label', 'Yüzdeyi azalt'); c.setAttribute('aria-label', 'Yüzdeyi artır'); s.el.querySelector('input').setAttribute('aria-label', 'Yüzde'); yen();
  };
}
const g = { yaw: .25, egim: .82 };
export default { gorevler: [
  { ad: '3/5 yüzde kaç?', soz: '', ...g, kur: yuzde(20, 60, 1, p => `%${p} = ${kes(p, 100)} = ${sayi(p / 100)}`, 'Çizgiler tabloyu 5 eş parçaya ayırıyor. 3 parçayı boya.', '5 parçadan 3’ü boyandı, bu 100 karenin 60’ı.', ['Yüzde, paydası 100 olan kesir', '3/5 = 60/100 = <strong>%60</strong>. Paydayı 100 yapabildiğin her kesri kolayca yüzdeye çevirirsin.'], true) },
  { ad: '200 liralık mont', soz: '', ...g, kur: yuzde(10, 30, 5, p => `%${p} indirim, ödenecek <span class="y">${200 - 2 * p} lira</span>`, 'Her kare 2 lira. Kaç yüzde indirim olursa 140 lira ödersin?', '%30 indirim 60 lira eder, geriye 140 lira kalır.', ['İndirimi bul, sonra çıkar', '200’ün %30’u <strong>60</strong> eder. Ödenecek para 200 − 60 = 140. Ya da kısaca 200’ün %70’i.']) },
  { ad: '80 soruluk test', soz: '', ...g, kur: yuzde(50, 75, 5, p => `%${p} başarı = <span class="y">${sayi(.8 * p)}</span> doğru`, '80 sorunun 60’ını doğru yaptın. Başarın yüzde kaç?', '60, 80’in dörtte üçü: %75.', ['60/80 = 3/4 = %75', 'Parçayı bütüne böl, sonra paydayı 100 yap. <strong>%75</strong> dörtte üç, %50 yarım, %25 çeyrek demektir.']) },
] };
