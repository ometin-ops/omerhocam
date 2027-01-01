// Çivili Tahta (6MAT17): köşeleri sürükleyerek dörtgen kurma ve tanıma
function turu(p) {
  const k = p.map((a, i) => { const b = p[(i + 1) % 4]; return [b[0] - a[0], b[1] - a[1]]; }), cr = (a, b) => a[0] * b[1] - a[1] * b[0], u = k.map(a => a[0] ** 2 + a[1] ** 2), s = k.map((a, i) => Math.sign(cr(a, k[(i + 1) % 4])));
  if (s.some(x => !x || x !== s[0])) return null; const p1 = !cr(k[0], k[2]), p2 = !cr(k[1], k[3]), dik = k[0][0] * k[1][0] + k[0][1] * k[1][1] === 0, es = u.every(x => x === u[0]), pk = p1 && p2;
  return { p1, p2, yamuk: p1 || p2, paralel: pk, dikdortgen: pk && dik, eskenar: pk && es, kare: pk && dik && es, ad: pk && dik && es ? 'Kare' : pk && dik ? 'Dikdörtgen' : pk && es ? 'Eşkenar dörtgen' : pk ? 'Paralelkenar' : p1 || p2 ? 'Yamuk' : 'Dörtgen' };
}
function kur(bas, ozel, sozu, tamam, kural) {
  return S => {
    const GX = S.dar ? 3 : 4, GZ = 3; let p = bas.map(a => [...a]), no = 0; S.tabla(GX * 2 + 1.4, GZ * 2 + 1.4, 0, 0, .35); for (let x = -GX; x <= GX; x++) for (let z = -GZ; z <= GZ; z++) S.ekle(S.pulG(.09, .3), S.mal(0xB97F45), x, .45, z); S.kadraj(0, .4, 0, GX * 2 + 2.2, 1, GZ * 2 + 1.8);
    const ic = S.levha(p, .1, S.RENK.altin, .36), kn = p.map(() => S.cizgi(0, 0, 1, 0, .13, S.RENK.krem, .6)), tu = p.map((a, i) => { const o = S.ekle(S.topG(.34), S.mal(S.RENK.lacivert, { clearcoat: 1, roughness: .25 }), a[0], .62, a[1]); o.userData.i = i; return o; });
    function yen() {
      const t = turu(p); ic.visible = !!t; if (t) S.levhaAyar(ic, p, .1); p.forEach((a, i) => { const b = p[(i + 1) % 4]; S.cizgiAyar(kn[i], a[0], a[1], b[0], b[1], .13, .6); S.renkle(kn[i], t && (i % 2 ? t.p2 : t.p1) ? (i % 2 ? S.RENK.mavi : S.RENK.mercan) : S.RENK.krem); S.git(tu[i], { x: a[0], z: a[1] }, .12); });
      const n = t ? t.p1 + t.p2 : 0; S.oku(t ? t.ad : 'Kenarlar düzgün bir dörtgen yapmıyor'); const b = ++no; if (t && ozel(t)) { S.soz(tamam(t)); S.sonra(1.9, () => { if (S.gecerli() && b === no) S.bitti(...kural); }); } else S.soz(sozu + (n ? ` Şu an ${n} çift paralel kenar var.` : ''));
    }
    S.tut(tu, .62, (o, x, z) => { const i = o.userData.i, a = Math.max(-GX, Math.min(GX, Math.round(x))), b = Math.max(-GZ, Math.min(GZ, Math.round(z))); if ((a === p[i][0] && b === p[i][1]) || p.some((q, j) => j !== i && q[0] === a && q[1] === b)) return; p[i] = [a, b]; S.ses.tik(a + b + 6); yen(); });
    S.kontrol('<span class="sm-ad"><span>Aynı renkli kenarlar birbirine paraleldir</span></span>'); yen();
  };
}
const g = { yaw: .08, egim: 1 };
export default { gorevler: [
  { ad: 'Yamuk yap', soz: '', ...g, kur: kur([[-3, 2], [2, 3], [2, -1], [-1, -2]], t => t.yamuk, 'Lacivert köşeleri sürükle. Bir çift kenar paralel olsun.', t => `${t.ad} oldu, aynı renkli kenarlar hiç kesişmez.`, ['Yamuk', '<strong>En az bir çift</strong> kenarı paralel olan dörtgen yamuktur. Paralel kenarlara taban deriz.']) },
  { ad: 'Paralelkenar yap', soz: '', ...g, kur: kur([[-3, 2], [1, 2], [3, -2], [0, -2]], t => t.paralel, 'İki çift kenarı da paralel yap.', t => `${t.ad}: iki çift paralel kenarı var.`, ['Paralelkenar', 'Karşılıklı kenarları <strong>paralel ve eşit</strong>, karşılıklı açıları da eşittir. Dikdörtgen, açıları 90° olan bir paralelkenardır.']) },
  { ad: 'Eşkenar dörtgen yap', soz: '', ...g, kur: kur([[-2, 2], [2, 2], [3, -1], [-1, -1]], t => t.eskenar, 'Dört kenarın da uzunluğu eşit olsun, karşılıklı kenarlar paralel kalsın.', t => `${t.ad} oldu, dört kenarı da eşit.`, ['Aile ağacı', 'Dört kenarı eşit olan paralelkenar <strong>eşkenar dörtgendir</strong>. Kare hem eşkenar dörtgen hem dikdörtgendir.']) },
] };
