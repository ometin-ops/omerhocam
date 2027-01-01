// Sayı Kalburu (6MAT3): Eratosten kalburu, asal avı ve asal çarpan kulesi
const asalMi = n => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
const P = 1.16;
function tabla(S, N, sut) {
  const sat = Math.ceil(N / sut), w = sut * P + .5, d = sat * P + .5; S.ekle(S.kutuG(w, .7, d, .22, 5), S.mal(S.RENK.ahsap, { roughness: .55, clearcoat: .25 }), 0, .35, 0);
  const yer = i => [((i - 1) % sut - (sut - 1) / 2) * P, (Math.floor((i - 1) / sut) - (sat - 1) / 2) * P], pul = new Map();
  const dg = S.geo('delik', () => new S.T.CylinderGeometry(.47, .47, .02, 40)), dm = S.mal(0x6B4220, { roughness: 1, clearcoat: 0, envMapIntensity: .15 }), kg = S.geo('halka', () => new S.T.TorusGeometry(.49, .035, 12, 48));
  for (let i = 1; i <= N; i++) { const [x, z] = yer(i); S.ekle(dg, dm, x, .695, z).castShadow = false; const h = S.ekle(kg, S.mal(0xC98A4B), x, .705, z); h.rotation.x = Math.PI / 2; h.castShadow = false; const o = S.ekle(S.pulG(.45, .3), S.mal(S.RENK.krem), x, 7 + i * .03, z); S.yaz(o, i, .78, .152); o.userData.n = i; S.git(o, { y: .86 }, .6, i * .012, 'sek'); pul.set(i, o); }
  return { pul, w, d };
}
const dusur = (S, o, gec) => S.git(o, { y: 1.5 }, .16, gec, 'cik').then(() => S.git(o, { y: .2, s: .9 }, .28, 0, 'gir')).then(() => S.sil(o));

function kalbur(S) {
  const N = 50, { pul, w, d } = tabla(S, N, S.dar ? 5 : 10); let sira = [1, 2, 3, 5, 7], mesgul = false; S.kadraj(0, .5, 0, w + .4, 1.6, d + .4);
  const k = S.kontrol(''), s = document.createElement('div'); s.className = 'sm-sec'; k.append(s);
  const ciz = () => { s.innerHTML = [2, 3, 5, 7].map(p => `<button type="button" data-p="${p}" ${sira.includes(p) ? '' : 'disabled'} aria-label="${p} sayısının katlarını ele">${p}’${{ 2: 'nin', 3: 'ün', 5: 'in', 7: 'nin' }[p]} katları</button>`).join(''); S.oku(`<span>${pul.size}</span> sayı kaldı`); };
  s.addEventListener('click', async e => {
    const p = +e.target.closest('button')?.dataset.p; if (!p || mesgul) return; mesgul = true; s.querySelectorAll('button').forEach(b => { b.disabled = true; });
    S.renkle(pul.get(p), S.RENK.nane); S.git(pul.get(p), { y: .86, ark: .8 }, .45); S.ses.tik(p);
    const l = [...pul.keys()].filter(i => i > p && i % p === 0), ilk = [...Array(N).keys()].map(i => i + 1).filter(i => i > p && i % p === 0 && !pul.has(i)); S.soz(l.length ? `${p} kalıyor, ${l.slice(0, 3).join(', ')}${l.length > 3 ? '…' : ''} düşüyor.${ilk.length ? ` ${ilk.slice(0, 2).join(' ve ')} zaten elenmişti.` : ''}` : `${p} sayısının katları zaten elenmişti.`);
    l.forEach((i, j) => { const o = pul.get(i); pul.delete(i); S.renkle(o, S.RENK.mercan); dusur(S, o, .25 + j * .055); S.sonra(.45 + j * .055, () => S.ses.tik(j)); });
    await S.bekle(.9 + l.length * .055); if (!S.gecerli()) return; sira = sira.filter(x => x !== p); mesgul = false; ciz();
    if (sira.length) return; [...pul.values()].forEach((o, i) => { S.renkle(o, S.RENK.nane); S.git(o, { y: .86, ark: .7 }, .45, i * .05); }); S.oku('<span class="y">15 asal sayı</span>'); S.sonra(1.9, () => S.gecerli() && S.bitti('Kalburda kalanlar asal', 'Düşen her sayı, kendinden küçük bir sayının katıydı; yani fazladan böleni vardı. Kalanları ise <strong>sadece 1 ve kendisi</strong> böler.'));
  });
  ciz(); S.sonra(1.9, () => { if (!S.gecerli()) return; const o = pul.get(1); pul.delete(1); sira = sira.filter(x => x !== 1); S.renkle(o, S.RENK.mercan); dusur(S, o, .2); S.soz('1 elendi, çünkü tek böleni var. Şimdi bir sayı seç, katlarını kalburdan geçir.'); ciz(); });
}
function av(S) {
  const N = 30, { pul, w, d } = tabla(S, N, S.dar ? 5 : 10), bul = new Set(), A = [...Array(N).keys()].map(i => i + 1).filter(asalMi); S.kadraj(0, .5, 0, w + .4, 1.6, d + .8); let yanlis = 0;
  const oku = () => S.oku(`<span class="y">${bul.size}</span> / ${A.length} asal`); oku();
  S.sec(() => [...pul.values()], o => {
    const n = o.userData.n; if (bul.has(n)) return;
    if (asalMi(n)) { bul.add(n); S.renkle(o, S.RENK.nane); S.git(o, { y: .86, ark: .9 }, .45); S.ses.tik(bul.size); S.soz(`${n} asal. Bölenleri yalnızca 1 ve ${n}.`); oku(); if (bul.size === A.length) S.sonra(1, () => S.gecerli() && S.bitti('30’a kadar 10 asal', `2, 3, 5, 7, 11, 13, 17, 19, 23, 29. <strong>2</strong> tek çift asal sayıdır.${yanlis ? '' : ' Üstelik hiç yanılmadın.'}`)); return; }
    yanlis++; let b = 2; while (n > 1 && n % b) b++; pul.delete(n); S.renkle(o, S.RENK.mercan); dusur(S, o, .1); S.ses.olmaz(); S.soz(n === 1 ? '1 asal değil, çünkü tek böleni var.' : `${n} asal değil: ${b} × ${n / b} = ${n}.`);
  });
}
const KR = { 2: 'sari', 3: 'mercan', 5: 'mavi', 7: 'mor' };
function kule(hedefler, kural) {
  return S => {
    let t = 0, kalan, tas = [], mesgul = false; S.ekle(S.pulG(3.1, .5), S.mal(S.RENK.ahsap, { roughness: .55, clearcoat: .25 }), 0, .25, 0); S.ekle(S.pulG(.34, 8.6), S.mal(S.RENK.beyaz), 0, 4.3, 0);
    const k = S.kontrol(''), s = document.createElement('div'); s.className = 'sm-sec'; k.append(s); s.innerHTML = [2, 3, 5, 7].map(p => `<button type="button" aria-label="${p} taşını tak">${p}</button>`).join(''); const g = S.dugme(k, 'Son taşı çıkar', cikar, 'ikinci');
    const et = S.etiket('', 0, 9.6, 0), oku = () => { S.oku(tas.length ? `${hedefler[t]} = ${tas.map(x => x.p).join(' × ')}${kalan > 1 ? ` × <span class="k">${kalan}</span>` : ''}` : hedefler[t]); et.yaz(kalan === 1 ? 'Tamam' : `Kalan ${kalan}`); et.e.className = 'sm-et ' + (kalan === 1 ? 'y' : 'k'); g.disabled = !tas.length || kalan === 1; };
    const kur = () => { kalan = hedefler[t]; S.soz(`${hedefler[t]} sayısını asal taşlarla kur. Kalanı tam bölen bir taş seç.`); oku(); };
    function cikar() { const x = tas.pop(); if (!x) return; kalan *= x.p; S.git(x.o, { y: 10.5 }, .3).then(() => S.git(x.o, { x: 7, s: .2 }, .25)).then(() => S.sil(x.o)); S.ses.tok(); oku(); }
    s.addEventListener('click', async e => {
      const p = +e.target.closest('button')?.textContent; if (!p || mesgul || kalan === 1) return; const rr = 2.35 - tas.length * .2, o = S.ekle(S.geo('hal' + rr.toFixed(2), () => { const sh = [], ic = .4, yk = .5, yc = .16; const q = (x, y, a0) => { for (let i = 0; i <= 5; i++) { const a = a0 + i / 5 * Math.PI / 2; sh.push(new S.T.Vector2(x + Math.cos(a) * yc, y + Math.sin(a) * yc)); } }; q(rr - yc, -yk + yc, -Math.PI / 2); q(rr - yc, yk - yc, 0); q(ic + yc, yk - yc, Math.PI / 2); q(ic + yc, -yk + yc, Math.PI); sh.push(sh[0].clone()); return new S.T.LatheGeometry(sh, 64); }), S.mal(S.RENK[KR[p]]), 0, 11, 0);
      if (kalan % p) { mesgul = true; S.soz(`${kalan}, ${p} sayısına tam bölünmüyor. Başka bir asal dene.`); S.ses.olmaz(); await S.git(o, { y: 9 }, .25, 0, 'gir'); await S.git(o, { x: 6, y: .6, rz: 1.1, ark: 1.5 }, .5, 0, 'duz'); await S.git(o, { s: .01 }, .2); S.sil(o); mesgul = false; return; }
      const n = tas.length; tas.push({ p, o }); kalan /= p; S.ses.tik(n * 2); S.git(o, { y: 1.02 + n * 1.02 }, .6, 0, 'sek'); const y1 = S.yaz(o, p, .95, 0, p === 2 ? '#2D2A4A' : '#FFFFFF', true); const ya = S.dar ? .15 : .3; y1.position.set(Math.sin(ya) * (rr + .03), 0, Math.cos(ya) * (rr + .03)); y1.rotation.y = ya; S.soz(kalan === 1 ? 'Kalan 1, kule bitti.' : `${p} oturdu, geriye ${kalan} kaldı.`); oku();
      if (kalan > 1) return; mesgul = true; await S.bekle(1.5); if (!S.gecerli()) return; mesgul = false; if (++t < hedefler.length) { tas.forEach((x, i) => S.git(x.o, { y: 12 }, .35, i * .04).then(() => S.sil(x.o))); tas = []; kur(); } else { t--; S.bitti(kural[0], kural[1]); }
    });
    S.kadraj(0, 4.6, 0, 7.4, 10.6, 6.4); kur();
  };
}
export default { gorevler: [
  { ad: '50’lik kalbur', soz: 'Sayılar kalbura diziliyor. Katları eleyeceğiz, bakalım geriye kimler kalacak.', yaw: .22, egim: .86, kur: kalbur },
  { ad: 'Asal avı', soz: 'Asal olduğunu düşündüğün sayılara dokun. Asal olmayan kalburdan düşer.', yaw: .22, egim: .86, kur: av },
  { ad: 'Asal kulesi', soz: '', yaw: .3, egim: .5, kur: kule([12, 30, 60], ['Her sayının bir asal kulesi var', 'Taşları hangi sırayla takarsan tak, 60 için <strong>hep aynı taşlar</strong> gerekir: 2, 2, 3 ve 5. Buna asal çarpanlarına ayırma diyoruz.']) },
  { ad: 'Usta kulesi', soz: '', yaw: .3, egim: .5, kur: kule([42, 90, 126], ['Kuleyi kurdun', '126 = 2 × 3 × 3 × 7. Aynı taş birden çok kez gelebilir, ama <strong>asal çarpanları</strong> sayarken 3’ü bir kez söyleriz: 2, 3 ve 7.']) },
] };
