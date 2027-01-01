// Şerit Dedektifi (6MAT9): kesir problemlerini şeritle çözme
function problem({ metin, N, M, K, V, birim, isaret, kalanMi, kural }) {   // şerit N'in katına bölünür, M/N işaretlenir, bilinen kısım K/N = V
  return S => {
    const L = S.dar ? 10 : 13; let n = 1, l = [], sec = new Set(), asama = 0; S.tabla(L + .8, 3, 0, 0, .35); S.kadraj(0, .6, 0, L + 1.6, 2, 4.4); const metniYaz = ek => S.oku(`<span class="metin">${metin}${ek ? `<br><span class="y">${ek}</span>` : ''}</span>`); metniYaz();
    const k = S.kontrol(''); S.adim(k, 'Eş parça', 1, 1, 12, v => { n = v; sec.clear(); kur(); });
    function kur() { l.forEach(o => S.sil(o)); const w = L / n; l = Array.from({ length: n }, (_, i) => { const o = S.ekle(S.kutuG(w - .1, .8, 1.8, .15), S.mal(S.RENK.sari), -L / 2 + w * (i + .5), .78, 0); o.userData.i = i; S.git(o, { y: .78, ark: .35 }, .3, i * .025); return o; }); S.soz(n % N ? `Kesrin paydasına bak. Şeridi kaç eş parçaya bölmelisin?` : `Şimdi ${isaret} parçalara dokun.`); }
    S.sec(() => l, o => { if (asama) return; const i = o.userData.i; if (n % N) { S.soz('Önce şeridi doğru sayıda eş parçaya böl.'); S.ses.olmaz(); return; } sec.has(i) ? sec.delete(i) : sec.add(i); S.renkle(o, sec.has(i) ? S.RENK.mercan : S.RENK.sari); S.git(o, { y: sec.has(i) ? 1.05 : .78 }, .25); S.ses.tik(sec.size);
      const g = M * n / N; if (sec.size > g) S.soz('Fazla işaretledin, birini geri al.'); else if (sec.size < g) S.soz(`${sec.size} parça işaretli. Devam et.`); else { asama = 1; sor(); } });
    function sor() {
      const bil = K * n / N, p = V / bil, ne = kalanMi ? 'Sarı' : 'Kırmızı'; S.soz(`${ne} ${bil} parça ${V} ${birim} ediyor. Bir parça kaç ${birim}?`); const y = [...new Set([p, V, p * 2, p + 4])].slice(0, 3).sort((a, b) => a - b);
      S.soru(S.kontrol(''), y.map(v => [v, v, `${bil} tane ${v}, ${bil * v} eder; ${V} olmalı.`]), p, async () => { for (let i = 0; i < n; i++) { S.etiket(p, l[i].position.x, 1.9, 0); S.git(l[i], { y: l[i].position.y, ark: .4 }, .3); S.ses.tik(i); await S.bekle(.12); if (!S.gecerli()) return; } metniYaz(`${n} × ${p} = ${n * p} ${birim}`); S.soz(`Bütün ${n} parça, her biri ${p} ${birim}.`); S.sonra(2, () => S.gecerli() && S.bitti(...kural)); });
    }
    kur();
  };
}
const g = { yaw: .15, egim: .68 };
export default { gorevler: [
  { ad: 'Kumbara', soz: '', ...g, kur: problem({ metin: 'Elif parasının 2/5’ini harcadı, 18 lirası kaldı. Başta kaç lirası vardı?', N: 5, M: 2, K: 3, V: 18, birim: 'lira', isaret: 'harcanan', kalanMi: true, kural: ['Kalanın kesrini bul', '2/5’i gidince <strong>3/5’i</strong> kalır. 3 parça 18 ise bir parça 6, bütünü 30 liradır.'] }) },
  { ad: 'Kitap', soz: '', ...g, kur: problem({ metin: 'Kerem bir kitabın 3/8’ini okudu. Bu 45 sayfa ediyor. Kitap kaç sayfa?', N: 8, M: 3, K: 3, V: 45, birim: 'sayfa', isaret: 'okunan', kalanMi: false, kural: ['Önce bir parça', 'Kesir problemlerinde anahtar <strong>tek parçanın</strong> değeridir. 45 ÷ 3 = 15, sonra 15 × 8 = 120.'] }) },
  { ad: 'Kurdele', soz: '', ...g, kur: problem({ metin: 'Bir kurdelenin önce 1/3’ü, sonra kalanın yarısı kullanıldı. 12 cm kaldı. Kurdele kaç cm idi?', N: 3, M: 2, K: 1, V: 12, birim: 'cm', isaret: 'kullanılan bütün', kalanMi: true, kural: ['“Kalanın yarısı” tuzağı', 'İkinci kesir bütünün değil <strong>kalanın</strong> kesridir. 2/3’ün yarısı 1/3 eder; geriye de 1/3, yani 12 cm kalır. Bütünü 36 cm.'] }) },
] };
