// Pasta Atölyesi (6MAT7): paydaları eşitleyerek toplama ve çıkarma
import { kes, ebob } from './ortak-arac.js';
const R = 2.3, TAU = Math.PI * 2;
function pasta(a, b, c, d, cikar, kural) {
  return S => {
    const Y = S.dar ? [[-2.7, -2.8], [2.7, -2.8], [0, 2.9]] : [[-5.6, 0], [0, 0], [5.6, 0]]; let n = 1, pA = [], pB = [], sonuc = [], bitti = false;
    for (const [x, z] of Y) S.ekle(S.pulG(R + .45, .3), S.mal(S.RENK.beyaz), x, .15, z); S.etiket(cikar ? '−' : '+', (Y[0][0] + Y[1][0]) / 2, .6, Y[0][1]); S.etiket('=', S.dar ? 0 : 2.8, .6, S.dar ? .1 : 0);
    if (S.dar) S.kadraj(0, .5, 0, 11.4, 1.4, 11.6); else S.kadraj(0, .5, 0, 17.4, 1.4, 6);
    const k = S.kontrol(''), ad = S.adim(k, 'Dilim sayısı', n, 1, 12, v => { n = v; yen(); }), t = S.dugme(k, cikar ? 'Çıkar' : 'Topla', topla);
    const koy = (l, say, bol, [x, z], renk, y = .3) => { for (let i = 0; i < say; i++) { const o = S.dilim(R, TAU / bol * .975, .75, renk, Math.PI / 2 - (i + 1) * TAU / bol); o.position.set(x, y + 2, z); S.git(o, { y }, .35, i * .03, 'sek'); l.push(o); } };
    function yen() {
      if (bitti) return; for (const l of [pA, pB, sonuc]) { l.forEach(o => S.sil(o)); l.length = 0; } const ta = n % b === 0, tb = n % d === 0; koy(pA, ta ? a * n / b : a, ta ? n : b, Y[0], S.RENK.mercan); koy(pB, tb ? c * n / d : c, tb ? n : d, Y[1], S.RENK.mavi); t.disabled = !(ta && tb);
      S.oku(`${ta ? kes(a * n / b, n) : kes(a, b)} ${cikar ? '−' : '+'} ${tb ? kes(c * n / d, n) : kes(c, d)}`);
      S.soz(ta && tb ? `Artık bütün dilimler aynı boyda: ${n}’lik. ${cikar ? 'Çıkarabilirsin.' : 'Toplayabilirsin.'}` : ta ? `Soldaki ${n} eş dilime bölündü ama sağdaki bölünmüyor.` : tb ? `Sağdaki ${n} eş dilime bölündü ama soldaki bölünmüyor.` : `Dilimler farklı boyda, böyle sayılmaz. İkisine de uyan bir dilim sayısı bul.`);
    }
    async function topla() {
      if (bitti) return; bitti = true; t.disabled = true; ad.el.querySelectorAll('button').forEach(x => { x.disabled = true; }); const sa = a * n / b, sb = c * n / d, yer = i => ({ x: Y[2][0], y: .3 + Math.floor(i / n) * .85, z: Y[2][1], ry: Math.PI / 2 - (i % n + 1) * TAU / n });
      pA.forEach((o, i) => S.git(o, { ...yer(i), ark: 2 }, .7, i * .07)); await S.bekle(.9 + sa * .07); if (!S.gecerli()) return;
      if (!cikar) { pB.forEach((o, i) => S.git(o, { ...yer(sa + i), ark: 2 }, .7, i * .07)); await S.bekle(.9 + sb * .07); }
      else { pB.forEach((o, i) => { S.git(o, { y: 4, s: .01 }, .5, i * .12, 'gir'); S.git(pA[sa - 1 - i], { y: 4, s: .01 }, .5, i * .12, 'gir'); }); await S.bekle(.7 + sb * .12); }
      if (!S.gecerli()) return; const u = cikar ? sa - sb : sa + sb, g = ebob(u, n); S.ses.tik(7); S.oku(`${kes(sa, n)} ${cikar ? '−' : '+'} ${kes(sb, n)} = <span class="y">${kes(u, n)}</span>${g > 1 ? ` = ${kes(u / g, n / g)}` : ''}${u > n ? ` = 1 ${kes((u - n) / g, n / g)}` : ''}`); S.soz(cikar ? `${sa} dilimden ${sb} dilim gitti, ${u} dilim kaldı.` : `${sa} dilim ve ${sb} dilim, toplam ${u} dilim.`); S.sonra(2, () => S.gecerli() && S.bitti(...kural));
    }
    yen();
  };
}
const g = { yaw: .12, egim: .85 };
export default { gorevler: [
  { ad: '1/2 ile 1/3’ü topla', soz: '', ...g, kur: pasta(1, 2, 1, 3, false, ['Önce aynı boy dilim', 'Yarım ile üçte bir farklı boydaydı. İkisini de <strong>altıda birlere</strong> bölünce 3 dilim + 2 dilim = 5 dilim oldu. 6, 2 ile 3’ün ortak katıdır.']) },
  { ad: '3/4 ile 1/6’yı topla', soz: '', ...g, kur: pasta(3, 4, 1, 6, false, ['24 değil, 12 yetti', '4 ile 6’nın en küçük ortak katı <strong>12</strong>. Paydaları çarpıp 24 yapmak da olurdu ama dilimler gereksiz küçülürdü.']) },
  { ad: '5/6’dan 1/4’ü çıkar', soz: '', ...g, kur: pasta(5, 6, 1, 4, true, ['Çıkarmada da aynı', 'Dilimler aynı boya gelince 10 dilimden 3 dilim aldık, 7/12 kaldı. <strong>Payda değişmez</strong>, sadece paylar çıkarılır.']) },
  { ad: 'Bir pastayı aşan toplam', soz: '', ...g, kur: pasta(2, 3, 3, 4, false, ['17/12 = 1 tam 5/12', '12 dilim bir pastayı tamamladı, <strong>5 dilim</strong> ikinci pastaya kaldı. Payı paydasından büyük kesirleri tam sayılı yazabiliriz.']) },
] };
