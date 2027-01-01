// Açı Atölyesi (6MAT16): bütünler ve ters açılar, üçgenin iç açıları
const RD = Math.PI / 180, yon = (o, d, r) => [o[0] + Math.cos(d * RD) * r, o[1] - Math.sin(d * RD) * r];
const acisi = (o, x, z) => (Math.atan2(-(z - o[1]), x - o[0]) / RD + 360) % 360;
function dogruda(hedef, kesisen, kural) {
  return S => {
    let a = 90, d1 = [], no = 0; const M = [0, kesisen ? 0 : 1.6], R = 4.6; S.cizgi(-R, M[1], R, M[1], .12, S.RENK.lacivert, .3); S.ekle(S.topG(.24), S.mal(S.RENK.lacivert), M[0], .3, M[1]); const isin = S.cizgi(0, 0, 1, 0, .12, S.RENK.mercan, .34), tu = S.ekle(S.topG(.42), S.mal(S.RENK.mercan, { clearcoat: 1, roughness: .2 }), 0, .42, 0), e = [S.etiket('', 0, .5, 0, 'y'), S.etiket('', 0, .5, 0, 'm'), ...(kesisen ? [S.etiket('', 0, .5, 0, 'y'), S.etiket('', 0, .5, 0, 'm')] : [])];
    S.kadraj(0, .3, 0, R * 2 + 1.2, 1, kesisen ? 9.4 : 6.6);
    function yen() {
      d1.forEach(o => S.sil(o)); const u = yon(M, a, 4.1), v = kesisen ? yon(M, a + 180, 4.1) : M; S.cizgiAyar(isin, v[0], v[1], u[0], u[1], .12, .34); tu.position.set(u[0], .42, u[1]);
      const koy = (b, s, r) => { const o = S.dilim(1.9, s * RD, .16, r, b * RD); o.position.set(M[0], .04, M[1]); return o; }; d1 = [koy(0, a, S.RENK.nane), koy(a, 180 - a, S.RENK.mavi)]; if (kesisen) d1.push(koy(180, a, S.RENK.nane), koy(180 + a, 180 - a, S.RENK.mavi));
      [[a / 2, a], [a + (180 - a) / 2, 180 - a], [180 + a / 2, a], [180 + a + (180 - a) / 2, 180 - a]].slice(0, e.length).forEach(([y, m], i) => { const p = yon(M, y, 2.75); e[i].p.set(p[0], .5, p[1]); e[i].yaz(m + '°'); });
      S.oku(`<span class="y">${a}°</span> + <span class="m">${180 - a}°</span> = 180°`); const b = ++no; if (a === hedef) S.sonra(.7, () => { if (!S.gecerli() || b !== no) return; S.ses.tik(8); S.soz(kesisen ? 'Karşılıklı açılar her durumda eşit.' : 'Bir açı büyüyünce öteki o kadar küçülüyor.'); S.sonra(1.6, () => S.gecerli() && b === no && S.bitti(...kural)); }); else S.soz(`Kırmızı topu sürükle, yeşil açı ${hedef}° olsun.`);
    }
    S.tut([tu], .42, (_, x, z) => { const y = Math.max(5, Math.min(175, Math.round(acisi(M, x, z) > 270 ? 5 : acisi(M, x, z)))); if (y !== a) { a = y; yen(); } }); const k = S.kontrol(''), d = n => () => { a = Math.max(5, Math.min(175, a + n)); S.ses.tik(a / 10); yen(); }; S.dugme(k, '1° azalt', d(-1), 'ikinci'); S.dugme(k, '1° artır', d(1), 'ikinci'); yen();
  };
}
const RN = S => [S.RENK.mercan, S.RENK.nane, S.RENK.mavi];
function aciHesap(p) { const a = [0, 1, 2].map(i => { const o = p[i], b = acisi(o, ...p[(i + 1) % 3]), c = acisi(o, ...p[(i + 2) % 3]); let f = (c - b + 360) % 360, bas = b; if (f > 180) { f = 360 - f; bas = c; } return { bas, f }; }); const t = a.map(x => Math.round(x.f)); t[2] = 180 - t[0] - t[1]; return a.map((x, i) => ({ ...x, m: t[i] })); }
function kopar(S) {
  let p = [[-3.2, 1.2], [3.2, 1.2], [-.6, -2.6]], bit = false, ds = [], t = S.levha(p, .22, S.RENK.krem); const tu = p.map(([x, z], i) => { const o = S.ekle(S.topG(.34), S.mal(RN(S)[i], { clearcoat: 1, roughness: .2 }), x, .42, z); o.userData.i = i; return o; }), e = p.map((_, i) => S.etiket('', 0, .6, 0, ['k', 'y', 'm'][i])); S.kadraj(0, .3, .6, 10.4, 1, 8.6);
  function yen() { S.levhaAyar(t, p, .22); ds.forEach(o => S.sil(o)); const A = aciHesap(p); ds = A.map((a, i) => { const o = S.dilim(1.2, a.f * RD, .16, RN(S)[i], a.bas * RD); o.position.set(p[i][0], .08, p[i][1]); const q = yon(p[i], a.bas + a.f / 2, -.85); e[i].p.set(q[0], .5, q[1]); e[i].yaz(a.m + '°'); tu[i].position.set(p[i][0], .42, p[i][1]); return o; }); S.oku(A.map(a => a.m + '°').join(' + ') + ' = ?'); return A; }
  const alan = q => Math.abs((q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1])) / 2; yen();
  S.tut(tu, .42, (o, x, z) => { if (bit) return; const q = p.map(a => [...a]); q[o.userData.i] = [Math.max(-4.4, Math.min(4.4, x)), Math.max(-3, Math.min(2.2, z))]; if (alan(q) < 2.5) return; p = q; yen(); });
  const b = S.dugme(S.kontrol(''), 'Köşeleri kopar', async () => { if (bit) return; bit = true; b.disabled = true; S.tut(null); const A = yen(); let y = 0; S.cizgi(-2.6, 4, 2.6, 4, .07, S.RENK.lacivert, .1); tu.forEach(o => { o.visible = false; }); for (let i = 0; i < 3; i++) { e[i].e.style.opacity = 0; let d = y - A[i].bas; d = ((d + 540) % 360) - 180; S.git(ds[i], { x: 0, y: .12, z: 3.9, ry: (A[i].bas + d) * RD, ark: 1.5 }, .9); S.ses.tik(3 + i * 2); await S.bekle(1); if (!S.gecerli()) return; const q = yon([0, 3.9], y + A[i].f / 2, 1.75); e[i].p.set(q[0], .5, q[1]); e[i].e.style.opacity = 1; y += A[i].f; } S.oku(A.map(a => a.m + '°').join(' + ') + ' = <span class="y">180°</span>'); S.soz('Üç köşe yan yana gelince dümdüz bir doğru oluştu.'); S.sonra(2, () => S.gecerli() && S.bitti('Üçgenin iç açıları', 'Üçgen nasıl olursa olsun üç köşesi bir <strong>doğru açı</strong> yapar. Toplamları hep 180°. Başa dönüp başka bir üçgenle dene.')); });
}
function eksik(S) {
  const Q = [[70, 60, [40, 50, 130]], [90, 35, [45, 55, 65]], [110, 40, [20, 30, 70]]]; let i = 0, l = [], ets = []; S.kadraj(0, .3, 0, 9.6, 1, 6.6);
  const sor = () => { l.forEach(o => S.sil(o)); ets.forEach(o => o.sil()); const [a, b, c] = Q[i], x = 180 - a - b, T = 6.4, k = T * Math.sin(b * RD) / Math.sin(x * RD); let p = [[0, 0], [T, 0], yon([0, 0], a, k)]; const xs = p.map(q => q[0]), zs = p.map(q => q[1]), ox = (Math.min(...xs) + Math.max(...xs)) / 2, oz = (Math.min(...zs) + Math.max(...zs)) / 2, ol = Math.min(1, 5 / (Math.max(...zs) - Math.min(...zs))); p = p.map(q => [(q[0] - ox) * ol, (q[1] - oz) * ol]); const A = aciHesap(p); l = [S.levha(p, .22, S.RENK.krem), ...A.map((u, j) => { const o = S.dilim(1, u.f * RD, .16, j === 2 ? S.RENK.mor : RN(S)[j], u.bas * RD); o.position.set(p[j][0], .08, p[j][1]); return o; })]; ets = A.map((u, j) => { const q = yon(p[j], u.bas + u.f / 2, 1.5); return S.etiket(j === 2 ? '?' : u.m + '°', q[0], .6, q[1], ['k', 'y', ''][j]); }); S.oku(`${a}° + ${b}° + ? = 180°`); S.soz(`${i + 1}/3. Eksik açı kaç derece?`);
    S.soru(S.kontrol(''), c.map(v => [v, v + '°', `${a} + ${b} + ${v} = ${a + b + v}, 180 olmalı.`]), x, () => { ets[2].yaz(x + '°'); S.oku(`${a}° + ${b}° + <span class="y">${x}°</span> = 180°`); S.sonra(1.5, () => { if (!S.gecerli()) return; if (++i < 3) sor(); else S.bitti('180’den çıkar', 'İki açıyı biliyorsan üçüncüsü bellidir: <strong>180 − (toplamları)</strong>. Bir üçgende en fazla bir dik ya da geniş açı olabilir.'); }); }); }; sor();
}
const g = { yaw: 0, egim: 1.02 };
export default { gorevler: [
  { ad: 'Doğru üzerinde iki açı', soz: '', ...g, kur: dogruda(125, false, ['Bütünler açılar', 'Bir doğru üzerindeki komşu iki açının toplamı hep <strong>180°</strong>. Biri 125° ise öteki 55°.']) },
  { ad: 'Kesişen iki doğru', soz: '', ...g, kur: dogruda(70, true, ['Ters açılar eşittir', 'İki doğru kesişince karşılıklı açılar <strong>eşit</strong>, yan yana olanlar bütünler olur: 70°, 110°, 70°, 110°.']) },
  { ad: 'Üçgenin köşeleri', soz: 'Köşeleri sürükleyip istediğin üçgeni yap, sonra köşelerini kopar.', ...g, kur: kopar },
  { ad: 'Eksik açı', soz: '', ...g, kur: eksik },
] };
