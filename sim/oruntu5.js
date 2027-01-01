// Örüntü Bahçesi (5MAT18): artan ve azalan örüntüler, kurala göre adım bulma
import { basari } from './ortak-gorev.js';
const R = ['mercan', 'sari', 'nane', 'mavi', 'mor', 'pembe'];
function kule(V, acik, ilk, sozu, tamam, kural) {   // V: bütün adımlar, acik: verilen adım sayısı
  return S => {
    const n = V.length, x = i => (i - (n - 1) / 2) * 1.75, H = .42, l = V.map(() => []), v = V.map((a, i) => (i < acik ? a : ilk)), e = V.map((_, i) => { S.ekle(S.pulG(.7, .2), S.mal(i < acik ? S.RENK.beyaz : S.RENK.altin), x(i), .1, 0); S.etiket(`${i + 1}.`, x(i), .1, 1.3); return S.etiket('', x(i), 1, 0); }), B = basari(S), mx = Math.max(...V) + 2;
    const koy = i => { while (l[i].length > v[i]) S.sil(l[i].pop()); while (l[i].length < v[i]) { const j = l[i].length, o = S.ekle(S.kutuG(.9, H * .94, .9, .09), S.mal(S.RENK[R[i % 6]]), x(i), mx * H + 2, 0); S.git(o, { y: .2 + (j + .5) * H }, .35, Math.min(j * .02, .2), 'sek'); l[i].push(o); } e[i].yaz(i < acik || v[i] !== ilk ? v[i] : '?'); e[i].p.y = .2 + v[i] * H + .55; }; V.forEach((_, i) => koy(i)); S.kadraj(0, mx * H / 2 + .5, .1, n * 1.75 + .8, mx * H + 2, 2.6);
    const yen = () => { S.oku(V.map((_, i) => i < acik ? v[i] : `<span class="${v[i] === V[i] ? 'y' : 'k'}">${v[i]}</span>`).join(', ')); S.soz(sozu); B(v.every((a, i) => a === V[i]), tamam, kural); }, k = S.kontrol(''); for (let i = acik; i < n; i++) S.adim(k, `${i + 1}. adım`, ilk, 0, mx - 1, a => { v[i] = a; koy(i); yen(); }); yen();
  };
}
function zipla(S) {
  const N = 6, D = 4, x = v => (v - 15) * .44; S.ekle(S.kutuG(12, .3, 1.5, .1), S.mal(S.RENK.beyaz), 0, .15, 0); let a = 1, me = false, soruldu = false; for (let v = 2; v <= 28; v++) S.ekle(S.kutuG(.05, .06, v % 5 ? .4 : .8, .02), S.mal(S.RENK.lacivert), x(v), .32, 0); for (const v of [5, 10, 15, 20, 25]) S.etiket(v, x(v), .3, 1.5); const t = S.ekle(S.topG(.4), S.mal(S.RENK.mercan, { clearcoat: 1, roughness: .2 }), x(5), .72, 0), e = S.etiket('1. adım: 5', x(5), 2, 0, 'k'); S.kadraj(0, 1, .2, 13, 2.8, 3.6);
  const git = async () => { a++; const v = 5 + (a - 1) * D; S.git(t, { x: x(v), y: .72, ark: 1.3 }, .5); S.ses.tik(a + 1); await S.bekle(.5); if (!S.gecerli()) return; e.yaz(`${a}. adım: ${v}`); e.p.x = x(v); S.ekle(S.pulG(.14, .08), S.mal(S.RENK.nane), x(v), .34, 0); };
  S.oku('5’ten başla, her adımda 4 ekle'); S.dugme(S.kontrol(''), 'Bir adım zıpla', async () => { if (me || soruldu) return; me = true; await git(); if (!S.gecerli()) return; me = false; if (a < 3) { S.soz('Bir adım daha.'); return; } soruldu = true; S.soz('3. adımda 13’e geldi. Zıplatmadan söyle: 6. adım kaç?'); S.soru(S.kontrol(''), [[24, '24', '6 × 4 yaptın. 1. adım 4 değil 5, ve 5 zıplama var.'], [25], [29, '29', '6. adıma kadar 5 zıplama var, 6 değil.']], 25, async () => { while (a < N) { await git(); if (!S.gecerli()) return; await S.bekle(.15); } S.oku('5 + 5 × 4 = <span class="y">25</span>'); S.soz('5’ten sonra 5 zıplama.'); S.sonra(1.6, () => S.gecerli() && S.bitti('Kestirme yol', '6. adıma ulaşmak için <strong>5 kez</strong> 4 eklersin. Çünkü 1. adımda zaten 5’teydin.')); }); });
}
const g = { yaw: .18, egim: .35 };
export default { gorevler: [
  { ad: 'Büyüyen kuleler', soz: '', ...g, kur: kule([2, 5, 8, 11, 14], 3, 8, 'Kuleler her adımda aynı miktarda büyüyor. Sarı tabanlı son iki kuleyi tamamla.', 'Her adımda 3 küp ekleniyor.', ['Artan örüntü', 'Ardışık iki adımın <strong>farkı</strong> kuralı verir: 5 − 2 = 3, 8 − 5 = 3. Kural: 3 ekle.']) },
  { ad: 'Küçülen kuleler', soz: '', ...g, kur: kule([17, 13, 9, 5, 1], 3, 7, 'Bu örüntü küçülüyor. Kaçar kaçar azaldığını bul, son iki kuleyi tamamla.', 'Her adımda 4 küp eksiliyor.', ['Azalan örüntü', '17, 13, 9, 5, 1. Kural: <strong>4 çıkar</strong>. Bir sonraki adım olamaz, çünkü 1 küpten 4 küp alınmaz.']) },
  { ad: '6. adımı bul', soz: 'Topu zıplat, hangi sayılara bastığını izle.', yaw: .1, egim: .5, kur: zipla },
] };
