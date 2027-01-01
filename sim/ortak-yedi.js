// 7. sınıf simülasyonlarının ortak parçaları: sayı doğrusu, karolardan seçme, noktalarla grafik
import { sayi } from './ortak-arac.js';
import { basari } from './ortak-gorev.js';
export const nt = v => sayi(Math.round(v * 1000) / 1000).replace('-', '−');
// a'dan b'ye sayı doğrusu. c: çizgi aralığı, et: yazılacak sayılar
export function dogru(S, a, b, { c = 1, et, yaz = nt, top = true, z = 0, kad = true } = {}) {
  const W = 11, x = v => ((v - a) / (b - a) - .5) * W, n = Math.round((b - a) / c); S.ekle(S.kutuG(12, .3, 1.3, .1), S.mal(S.RENK.beyaz), 0, .15, z); for (let i = 0; i <= n; i++) { const v = a + i * c, t = Math.abs(v - Math.round(v)) < .001; S.ekle(S.kutuG(.07, .06, t ? .85 : .4, .02), S.mal(Math.abs(v) < .001 ? S.RENK.mercan : S.RENK.lacivert), x(v), .32, z); }
  (et || Array.from({ length: b - a + 1 }, (_, i) => a + i)).forEach(v => S.etiket(yaz(v), x(v), .3, z + 1.45, v === 0 ? 'k' : '')); if (kad) S.kadraj(0, .8, .2, 13, 2.2, 3.4); const t = top && S.ekle(S.topG(.42), S.mal(S.RENK.mercan, { clearcoat: 1, roughness: .2 }), x(0), .74, z);
  return { x, t, git(v, sn = .25, ark) { return S.git(t, ark ? { x: x(v), y: .74, ark } : { x: x(v), rz: -x(v) / .42 }, sn); } };
}
// Karolardan koşula uyanları seçme. Q: { oku, soz, ok(v), yan(v) ipucu, tamam, son, bir: tek karo yeter }
export function sec7(S, V, Q, kural, renk = 'krem') {
  const sut = S.dar ? Math.ceil(V.length / 2) : V.length, sat = Math.ceil(V.length / sut); let i = 0, me = false; const l = V.map((v, j) => { const r = Math.floor(j / sut), m = r < sat - 1 ? sut : V.length - sut * (sat - 1), o = S.ekle(S.kutuG(1.5, .5, 1.5, .16), S.mal(S.RENK[renk]), (j % sut - (m - 1) / 2) * 1.8, 5, (r - (sat - 1) / 2) * 1.9); S.yaz(o, v, 1, .252); o.userData.i = j; S.git(o, { y: .25 }, .4, j * .04, 'sek'); return o; }); S.kadraj(0, .4, 0, sut * 1.8 + 1, 1, sat * 1.9 + 2); S.kontrol('');
  const soz = () => { S.oku(Q[i].oku || ''); S.soz(`${Q.length > 1 ? `${i + 1}/${Q.length}. ` : ''}${Q[i].soz}`); }; soz();
  S.sec(l, async o => { const q = Q[i], v = V[o.userData.i]; if (me || o.userData.on) return; if (!q.ok(v)) { S.ses.olmaz(); S.soz(q.yan(v)); return; } o.userData.on = true; S.renkle(o, S.RENK.nane); S.git(o, { y: .7 }, .25); S.ses.tik(o.userData.i + 1); const kalan = V.filter((a, j) => q.ok(a) && !l[j].userData.on).length; if (kalan && !q.bir) { S.soz(`Doğru. ${kalan} karo daha var.`); return; } me = true; S.soz(q.tamam); if (q.son) S.oku(q.son); await S.bekle(2.3); if (!S.gecerli()) return; if (++i === Q.length) { S.bitti(...kural); return; } l.forEach(c => { c.userData.on = false; S.renkle(c, S.RENK[renk]); S.git(c, { y: .25 }, .25); }); me = false; soz(); });
}
// Masada yatan grafik: noktaları sürükleyerek yerine koyma
export function grafik7({ ad, hedef, bas, ust, x0, son, oku, sozu, tamam, kural }) {
  return S => {
    const n = ad.length, sx = S.dar ? 1.5 : 1.9, sz = 6.4 / ust, X = i => (i - (n - 1) / 2) * sx, Z = v => 3.1 - v * sz, W = n * sx + .6; S.tabla(W + .4, 7.4, 0, 0, .3); for (let v = 0; v <= ust; v++) { S.cizgi(-W / 2, Z(v), W / 2, Z(v), v ? .02 : .05, v ? 0xB97F45 : S.RENK.lacivert, .31); if (v % 2 === 0) S.etiket(v, -W / 2 - .6, .3, Z(v)); } ad.forEach((a, i) => S.etiket(a, X(i), .3, 4.3)); S.kadraj(-.2, .4, .3, W + 2.4, 1, 9.2);
    const v = [...bas], B = basari(S), c = v.slice(1).map(() => S.cizgi(0, 0, 1, 0, .08, S.RENK.mavi, .42)), l = v.map((a, i) => { const o = S.ekle(S.topG(.36), S.mal(S.RENK.mercan, { clearcoat: 1, roughness: .2 }), X(i), .5, Z(a)); o.userData.i = i; return o; }); if (x0 !== undefined) { l[0].visible = false; }
    const yen = () => { l.forEach((o, i) => { S.git(o, { z: Z(v[i]) }, .1); S.renkle(o, v[i] === hedef[i] ? S.RENK.nane : S.RENK.mercan); }); c.forEach((o, i) => S.cizgiAyar(o, X(i), Z(v[i]), X(i + 1), Z(v[i + 1]), .08, .42)); S.oku(oku(v)); const k = v.findIndex((a, i) => a !== hedef[i]); S.soz(k < 0 ? '' : sozu); if (k < 0) son?.(S, X, Z); B(k < 0, tamam, kural); };
    S.kontrol(''); S.tut(x0 !== undefined ? l.slice(1) : l, .5, (o, _, z) => { const i = o.userData.i, a = Math.max(0, Math.min(ust, Math.round((3.1 - z) / sz))); if (a === v[i]) return; v[i] = a; S.ses.tik(a + 1); yen(); }); yen();
  };
}
