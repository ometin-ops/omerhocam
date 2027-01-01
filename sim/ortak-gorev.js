// Simülasyonların ortak görev kalıpları
// Koşul sağlanıp bir süre bozulmadan kalınca görevi bitirir
export function basari(S) { let n = 0; return (ok, soz, kural, sn = 1.7) => { const b = ++n; if (!ok) return; S.soz(soz); S.ses.tik(8); S.sonra(sn, () => S.gecerli() && b === n && S.bitti(...kural)); }; }
// Art arda sorular: { kur, oku, soz, sec, d, ok, son }
export function dizi(S, Q, kural) {
  let i = 0; const sor = () => { const q = Q[i]; q.kur?.(); S.oku(q.oku || ''); S.soz(`${Q.length > 1 ? `${i + 1}/${Q.length}. ` : ''}${q.soz}`); S.soru(S.kontrol(''), q.sec, q.d, async () => { S.soz(q.ok); if (q.oku?.endsWith('= ?')) { const [v, y] = q.sec.find(c => c[0] === q.d); S.oku(q.oku.replace(/\?$/, `<span class="y">${y ?? v}</span>`)); } q.son?.(); await S.bekle(2.2); if (!S.gecerli()) return; if (++i < Q.length) sor(); else S.bitti(...kural); }); }; sor();
}
// Art arda hedefler: her biri { soz, ok(durum), tamam }. bak(durum) her değişiklikte çağrılır
export function hedefler(S, H, kural) {
  let i = 0, n = 0, bekliyor = false; const soz = () => S.soz(`${i + 1}/${H.length}. ${H[i].soz}`); soz();
  let son, yeni = false; const bak = durum => { const b = ++n; son = durum; if (bekliyor) { yeni = true; return; } if (!H[i].ok(durum)) { soz(); return; } S.sonra(.5, () => { if (!S.gecerli() || b !== n || bekliyor) return; bekliyor = true; yeni = false; S.soz(H[i].tamam); S.ses.tik(7); S.sonra(1.8, () => { if (!S.gecerli()) return; bekliyor = false; if (++i < H.length) { soz(); if (yeni) bak(son); } else { i--; bekliyor = true; S.bitti(...kural); } }); }); }; return bak;
}
// Silinecek parçaların listesi
export function parcalar(S) { let l = [], e = []; return { ekle(...a) { const o = S.ekle(...a); l.push(o); return o; }, al(o) { l.push(o); return o; }, et(...a) { const o = S.etiket(...a); e.push(o); return o; }, get l() { return l; }, bos() { l.forEach(o => S.sil(o)); e.forEach(o => o.sil()); l = []; e = []; } }; }
// Karoları doğru sırayla yuvalara dizme. P: [yazı, yanlışsa ipucu] doğru sırayla, karisik: ekrandaki sıra
export function sirala(S, { P, karisik, soz, kural }) {
  const n = P.length, yer = (i, alt) => S.dar ? [alt ? 2.3 : -2.3, (i - (n - 1) / 2) * 1.9] : [(i - (n - 1) / 2) * 3.3, alt ? 1.9 : -1.5], R = ['mercan', 'sari', 'nane', 'mavi', 'mor', 'pembe']; let a = 0;
  for (let i = 0; i < n; i++) { const [x, z] = yer(i, 1); S.ekle(S.kutuG(2.9, .16, 1.5, .07), S.mal(S.RENK.krem), x, .08, z); S.yaz(S.ekle(S.pulG(.5, .1), S.mal(S.RENK.beyaz), x, .2, z), i + 1, .8, .055); }
  const l = karisik.map((p, i) => { const [x, z] = yer(i, 0), o = S.ekle(S.kutuG(2.7, .5, 1.3, .14), S.mal(S.RENK[R[i]]), x, 5, z); S.git(o, { y: .27 }, .45, i * .08, 'sek'); o.userData.i = p; o.userData.e = S.etiket(P[p][0], x, .6, z); return o; });
  S.dar ? S.kadraj(0, .3, 0, 8.4, 1, n * 1.9 + .4) : S.kadraj(0, .3, .2, n * 3.3 + .4, 1, 5.6); S.soz(soz); S.kontrol(''); S.oku(`0/${n}`);
  S.sec(() => l.filter(o => !o.userData.ok), o => { if (o.userData.i !== a) { S.ses.olmaz(); S.soz(P[o.userData.i][1]); return; } const [x, z] = yer(a, 1); o.userData.ok = true; S.git(o, { x, y: .42, z, ark: 1.2 }, .5); S.sonra(.3, () => o.userData.e.p.set(x, .8, z)); S.ses.tik(a + 2); S.oku(`${++a}/${n}`); S.soz(a < n ? 'Doğru. Sıradaki hangisi?' : 'Hepsi yerinde.'); if (a === n) S.sonra(1.7, () => S.gecerli() && S.bitti(...kural)); });
}
export const yonu = (d, r, x = 0, z = 0) => [x + Math.cos(d * Math.PI / 180) * r, z - Math.sin(d * Math.PI / 180) * r];
