// Küp Kuleleri (6MAT14): sütun grafiği kurma, ortalama ve açıklık
export function kuleler(S, adlar, bas, renk, ust) {
  const n = adlar.length, x = i => (i - (n - 1) / 2) * 1.7, RN = ['mercan', 'sari', 'nane', 'mavi', 'mor', 'pembe'], l = adlar.map(() => []), tab = adlar.map((a, i) => { const o = S.ekle(S.pulG(.72, .24), S.mal(S.RENK.beyaz), x(i), .12, 0); o.userData.i = i; S.etiket(a, x(i), .1, 1.25); return o; }), et = adlar.map((_, i) => S.etiket('', x(i), .8, 0, ''));
  S.kadraj(0, ust * .5 + .2, .2, n * 1.7 + .8, ust + 1.8, 2.6); const yen = () => l.forEach((a, i) => { et[i].yaz(a.length); et[i].p.y = .24 + a.length * .92 + .55; });
  const ekle = (i, gec = 0) => { const o = S.ekle(S.kutuG(.9, .88, .9, .13), S.mal(S.RENK[renk || RN[i]]), x(i), ust + 4, 0); o.userData.i = i; l[i].push(o); S.git(o, { y: .24 + (l[i].length - .5) * .92 }, .45, gec, 'sek'); yen(); return o; };
  bas.forEach((b, i) => { for (let j = 0; j < b; j++) ekle(i, j * .05); }); yen(); return { l, x, ekle, yen, hepsi: () => [...tab, ...l.flat()] };
}
function grafik(S) {
  const G = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum'], H = [3, 5, 2, 4, 6], K = kuleler(S, G, [0, 0, 0, 0, 0], null, 7); let al = false; S.oku(`<span class="metin">Okunan sayfa (onar): ${G.map((g, i) => `${g} ${H[i]}`).join(', ')}</span>`);
  const b = S.dugme(S.kontrol(''), 'Küp ekliyorsun', () => { al = !al; b.textContent = al ? 'Küp alıyorsun' : 'Küp ekliyorsun'; b.classList.toggle('ikinci', al); });
  S.sec(K.hepsi, o => { const i = o.userData.i, a = K.l[i]; if (al) { if (!a.length) return; S.sil(a.pop()); K.yen(); } else { if (a.length >= 7) return; K.ekle(i); } S.ses.tik(a.length); const ok = K.l.every((t, j) => t.length === H[j]); S.soz(ok ? 'Grafik tabloyla aynı oldu.' : a.length === H[i] ? `${G[i]} tamam.` : a.length > H[i] ? `${G[i]} fazla oldu. Düğmeye basıp küp al.` : `${G[i]} için ${H[i] - a.length} küp daha.`); if (ok) S.sonra(1.3, () => S.gecerli() && K.l.every((t, j) => t.length === H[j]) && S.bitti('Tablodan grafiğe', 'Sütunun boyu verinin büyüklüğünü gösterir. En uzun sütuna bir bakışta <strong>Cuma</strong> diyebiliyorsun, tabloda ise sayıları tek tek karşılaştırman gerekir.')); });
}
function ortalama(S) {
  const K = kuleler(S, ['Ece', 'Can', 'Ada', 'Efe', 'Nil'], [7, 3, 5, 1, 4], null, 7.4); let secili = null, mesgul = false; S.oku('7, 3, 5, 1, 4'); S.soz('Küpleri paylaştır, bütün kuleler eşit boyda olsun. Uzun kuleye dokun, sonra küpün gideceği kuleye.');
  S.sec(K.hepsi, async o => { if (mesgul) return; const i = o.userData.i; if (secili === null) { if (!K.l[i].length) return; secili = i; const u = K.l[i].at(-1); S.git(u, { y: .24 + (K.l[i].length + .3) * .92 }, .25); S.ses.tik(3); return; } const a = secili, u = K.l[a].at(-1); secili = null; if (a === i) { S.git(u, { y: .24 + (K.l[a].length - .5) * .92 }, .25); return; } mesgul = true; K.l[a].pop(); K.l[i].push(u); u.userData.i = i; S.git(u, { x: K.x(i), y: .24 + (K.l[i].length - .5) * .92, ark: 2 }, .5); S.ses.tik(6); await S.bekle(.5); if (!S.gecerli()) return; mesgul = false; K.yen(); const b = K.l.map(t => t.length); S.oku(b.join(', ')); if (b.every(t => t === b[0])) { S.oku('(7 + 3 + 5 + 1 + 4) ÷ 5 = <span class="y">4</span>'); S.soz('Herkes eşit oldu, kule başına 4 küp düştü.'); S.sonra(1.7, () => S.gecerli() && S.bitti('Ortalama, eşit paylaşmaktır', 'Küp sayısı değişmedi, yalnızca paylaşıldı. <strong>Hepsini topla, kişi sayısına böl</strong>: 20 ÷ 5 = 4.')); } });
}
function aciklik(S) {
  const V = [5, 8, 3, 6, 2, 7], K = kuleler(S, ['Ece', 'Can', 'Ada', 'Efe', 'Nil', 'Ali'], V, 'mavi', 8.4); let a = 0; S.oku('En büyük − en küçük = ?'); S.soz('Önce en büyük değeri gösteren kuleye dokun.');
  S.sec(K.hepsi, o => { const i = o.userData.i; if (a > 1) return; if (V[i] !== (a ? 2 : 8)) { S.ses.olmaz(); S.soz(`Bu kule ${V[i]}. Daha ${a ? 'kısa' : 'uzun'} bir kule var.`); return; } K.l[i].forEach((c, j) => { S.renkle(c, a ? S.RENK.mercan : S.RENK.nane); S.git(c, { y: c.position.y, ark: .2 }, .3, j * .04); }); S.ses.tik(6); if (!a++) { S.soz('En büyük 8. Şimdi en küçük değere dokun.'); S.oku('<span class="y">8</span> − en küçük = ?'); return; } S.oku('<span class="y">8</span> − <span class="k">2</span> = ?'); S.soz('Açıklık kaç?'); S.soru(S.kontrol(''), [[6], [10, '10', 'Açıklık için toplamıyoruz, farkını alıyoruz.'], [5, '5', '8 ile 2 arasındaki farkı say.']], 6, () => { S.oku('8 − 2 = <span class="y">6</span>'); S.sonra(1, () => S.gecerli() && S.bitti('Açıklık = yayılma', 'Açıklık, <strong>en büyük ile en küçük</strong> değerin farkıdır. Büyükse veriler dağınık, küçükse birbirine yakındır.')); }); });
}
const g = { yaw: .22, egim: .35 };
export default { gorevler: [
  { ad: 'Tablodan grafiğe', soz: 'Kulelere dokunup küp ekle, grafik tabloyla aynı olsun.', ...g, kur: grafik },
  { ad: 'Ortalamayı bul', soz: '', ...g, kur: ortalama },
  { ad: 'Açıklığı bul', soz: '', ...g, kur: aciklik },
] };
