// Tepsi ve Şerit (6MAT8): alan modeliyle çarpma, parça sayarak bölme
import { kes } from './ortak-arac.js';
function carp(a, b, c, d, sec, kural) {
  return S => {
    let sr = 1, st = 1, h = [], sorulu = false; const W = 6.6; S.tabla(W + .7, W + .7, 0, 0, .35); S.kadraj(0, .4, 0, W + 2, 1.2, W + 1.2); const k = S.kontrol(''); S.adim(k, 'Satır', 1, 1, 6, v => { sr = v; yen(); }); S.adim(k, 'Sütun', 1, 1, 6, v => { st = v; yen(); });
    const es = S.etiket('', -W / 2 - .9, .5, 0), et = S.etiket('', 0, .5, W / 2 + .9, 'm');
    function yen() {
      h.forEach(o => S.sil(o)); h = []; const rs = sr === b, ct = st === d, cw = W / st, ch = W / sr;
      for (let i = 0; i < sr; i++) for (let j = 0; j < st; j++) { const sa = rs && i < a, ma = ct && j < c, o = S.ekle(S.kutuG(cw - .08, .55, ch - .08, .1), S.mal(sa && ma ? S.RENK.nane : sa ? S.RENK.sari : ma ? S.RENK.mavi : S.RENK.krem), -W / 2 + cw * (j + .5), .62, -W / 2 + ch * (i + .5)); S.git(o, { y: .62, ark: .35 }, .3, (i + j) * .02); h.push(o); }
      es.yaz(rs ? `${a}/${b}` : `${sr} satır`); et.yaz(ct ? `${c}/${d}` : `${st} sütun`); S.oku(`${kes(a, b)} × ${kes(c, d)}`);
      if (rs && ct) { S.soz(`Yeşil yer hem ${a}/${b} hem ${c}/${d} içinde. Tepsinin kaçta kaçı?`); S.kontrol(''); if (!sorulu) { sorulu = true; S.soru(S.kontrol(''), sec.map(([x, y, n]) => [x + '/' + y, kes(x, y), n]), a * c + '/' + b * d, () => { S.oku(`${kes(a, b)} × ${kes(c, d)} = <span class="y">${kes(a * c, b * d)}</span>`); S.soz(`${b} × ${d} = ${b * d} parçanın ${a} × ${c} = ${a * c} tanesi yeşil.`); S.sonra(1.9, () => S.gecerli() && S.bitti(...kural)); }); } }
      else S.soz(rs ? `Sarı satırlar ${a}/${b}. Şimdi sütunları ${d} eş parçaya böl.` : ct ? `Mavi sütunlar ${c}/${d}. Şimdi satırları ${b} eş parçaya böl.` : `Tepsiyi ${a}/${b} için satırlara, ${c}/${d} için sütunlara böl.`);
    }
    yen();
  };
}
function bol(top, pay, payda, yazi, kural) {   // top: çeyrek gibi küçük birim değil, tam cinsinden uzunluk
  return S => {
    const U = S.dar ? 4 : 5, L = top * U, n = Math.round(top * payda / pay), p = L / n; let tah = 1, l = [], mesgul = false; S.tabla(L + 1.2, 2.6, 0, 0, .3);
    for (let i = 0; i <= top + .01; i++) S.etiket(i, -L / 2 + i * U, .3, 1.9); const serit = S.ekle(S.kutuG(L, .6, 1.3, .14), S.mal(S.RENK.pembe), 0, .6, 0); S.kadraj(0, .6, .4, L + 2.2, 1.6, 4.6); S.oku(yazi);
    const k = S.kontrol(''); S.adim(k, 'Tahminin', 1, 1, 12, v => { tah = v; }); const b = S.dugme(k, 'Kes ve say', async () => {
      if (mesgul) return; mesgul = true; b.disabled = true; l.forEach(o => S.sil(o)); l = []; serit.visible = false; const et = S.etiket('0', 0, 2, 0); for (let i = 0; i < n; i++) { const o = S.ekle(S.kutuG(p - .1, .6, 1.3, .14), S.mal(i % 2 ? S.RENK.mor : S.RENK.nane), -L / 2 + p * (i + .5), .6, 0); l.push(o); }
      for (let i = 0; i < n; i++) { S.git(l[i], { y: .6, ark: 1 }, .32); et.yaz(i + 1); et.p.x = l[i].position.x; S.ses.tik(i); await S.bekle(.34); if (!S.gecerli()) return; } mesgul = false; b.disabled = false;
      if (tah === n) { S.oku(`${yazi} = <span class="y">${n}</span>`); S.soz(`Tam ${n} parça çıktı, tahminin doğru.`); S.sonra(1.6, () => S.gecerli() && S.bitti(...kural)); } else { S.ses.olmaz(); S.soz(`${n} parça çıktı, sen ${tah} demiştin. Tahminini değiştirip yeniden kes.`); S.sonra(1.4, () => { if (!S.gecerli() || mesgul) return; et.sil(); l.forEach(o => S.sil(o)); l = []; serit.visible = true; S.uyan(); }); }
    });
  };
}
export default { gorevler: [
  { ad: '3/4’ün 2/3’ü', soz: '', yaw: .22, egim: .85, kur: carp(2, 3, 3, 4, [[5, 7, 'Payları ve paydaları toplamak olmaz. Yeşil parçaları ve bütün parçaları say.'], [6, 12], [6, 7, 'Yeşil 6 parça doğru, ama tepside toplam kaç parça var?']], ['Çarpma, parçanın parçası', 'Paylar çarpılınca <strong>yeşil parça sayısı</strong>, paydalar çarpılınca <strong>bütün parça sayısı</strong> çıktı. 6/12, sadeleşince 1/2 olur.']) },
  { ad: '3/5’in 1/2’si', soz: '', yaw: .22, egim: .85, kur: carp(1, 2, 3, 5, [[3, 10], [4, 7, 'Toplama yapmış oldun. Yeşil parçaları say.'], [3, 5, 'Bu, yarısını almadan önceki hâli.']], ['Sonuç küçüldü', 'Çarpınca sayı hep büyümez. 1’den <strong>küçük</strong> bir kesirle çarpmak, bir bölümünü almak demektir.']) },
  { ad: '2 metreden çeyrekler', soz: '2 metrelik şeritten 1/4 metrelik kaç parça çıkar? Önce tahmin et.', yaw: .15, egim: .62, kur: bol(2, 1, 4, `2 ÷ ${kes(1, 4)}`, ['Neden ters çevirip çarpıyoruz?', '1 metrede 4 çeyrek var, 2 metrede <strong>2 × 4 = 8</strong> çeyrek. 1/4’e bölmek, 4 ile çarpmakla aynı.']) },
  { ad: '1 buçuk metreden', soz: '3/2 metrelik şeritten 1/4 metrelik kaç parça çıkar?', yaw: .15, egim: .62, kur: bol(1.5, 1, 4, `${kes(3, 2)} ÷ ${kes(1, 4)}`, ['3/2 × 4 = 6', 'İkinci kesri ters çevirip çarptığında da 12/2, yani <strong>6</strong> bulursun. Parçaları saymakla aynı sonuç.']) },
] };
