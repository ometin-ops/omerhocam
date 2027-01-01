// Paketleme Atölyesi (6MAT2): yüzlük, onluk ve birlik bloklarla bölünebilme kurallarının nedeni
const B = .5;   // küçük küpün kenarı
function blokG(S, en, boy, eksik) {   // en × boy küçük küpten tek parça; eksik: köşedeki küp çıkarılmış hâli
  return S.geo(`blok${en}|${boy}|${eksik}`, () => {
    const t = new S.T.RoundedBoxGeometry(B * .97, B * .97, B * .97, 2, .07), p = t.attributes.position, nr = t.attributes.normal, n = en * boy - (eksik ? 1 : 0), P = new Float32Array(p.count * 3 * n), N = new Float32Array(p.count * 3 * n); let j = 0;
    for (let a = 0; a < boy; a++) for (let b = 0; b < en; b++) { if (eksik && a === boy - 1 && b === en - 1) continue; for (let i = 0; i < p.count; i++, j += 3) { P[j] = p.getX(i) + (b - (en - 1) / 2) * B; P[j + 1] = p.getY(i); P[j + 2] = p.getZ(i) + (a - (boy - 1) / 2) * B; N[j] = nr.getX(i); N[j + 1] = nr.getY(i); N[j + 2] = nr.getZ(i); } }
    const g = new S.T.BufferGeometry(); g.setAttribute('position', new S.T.BufferAttribute(P, 3)); g.setAttribute('normal', new S.T.BufferAttribute(N, 3)); return g;
  });
}
const kalanBol = { 2: 'Son rakam', 5: 'Son rakam', 10: 'Son rakam' };

function gorev({ sayi, d, secim, kural, sabit = [] }) {
  return S => {
    let r = [...String(sayi)].map(Number), yuz = [], on = [], bir = [], et = [], is = 0, mesgul = false;
    const k = S.kontrol(''), bas = document.createElement('div'); bas.className = 'sm-basamak'; k.append(bas);
    const sayiOku = () => r[0] * 100 + r[1] * 10 + r[2];
    const ADL = ['yüzler', 'onlar', 'birler'];
    bas.innerHTML = r.map((x, i) => `<div><button type="button" data-i="${i}" data-y="1" aria-label="${ADL[i]} basamağını artır" ${sabit.includes(i) ? 'disabled style="visibility:hidden"' : ''}>+</button><b>${x}</b><button type="button" data-i="${i}" data-y="-1" aria-label="${ADL[i]} basamağını azalt" ${sabit.includes(i) ? 'disabled style="visibility:hidden"' : ''}>−</button></div>`).join('');
    bas.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i; r[i] = (r[i] + +b.dataset.y + 10) % 10; if (!i && !r[0]) r[0] = +b.dataset.y > 0 ? 1 : 9; bas.querySelectorAll('b')[i].textContent = r[i]; S.ses.tik(r[i]); diz(); });
    if (secim) { const s = document.createElement('div'); s.className = 'sm-sec'; s.setAttribute('role', 'group'); s.setAttribute('aria-label', 'Kaça bölelim?'); k.append(s); const c = () => { s.innerHTML = [2, 3, 4, 5, 6, 9, 10].map(x => `<button type="button" aria-pressed="${x === d}">${x}</button>`).join(''); [...s.children].forEach(b => b.addEventListener('click', () => { d = +b.textContent; S.ses.tik(d); c(); diz(); })); }; c(); }
    const dg = S.dugme(k, `${d}’${ek(d)} paketle`, paketle);
    function ek(x) { return { 2: 'şerli', 3: 'erli', 4: 'erli', 5: 'erli', 6: 'şarlı', 9: 'arlı', 10: 'arlı' }[x]; }
    const kup = (renk, x, y, z) => S.ekle(S.kutuG(B * .95, B * .95, B * .95, .08, 3), S.mal(renk), x, y, z);
    // Bloklar: yüzlükler üst üste kule, onluklar yan yana, birlikler önde
    function diz() {
      is++; mesgul = false; dg.disabled = false; dg.textContent = `${d}’${ek(d)} paketle`; et.forEach(e => e.sil()); et = [];
      [...yuz, ...on, ...bir].forEach(o => S.sil(o)); yuz = []; on = []; bir = [];
      for (let i = 0; i < r[0]; i++) { const o = S.ekle(blokG(S, 10, 10), S.mal(S.RENK.mavi), -4.6, 6 + i, 0); S.git(o, { y: B / 2 + i * B }, .45, i * .035, 'sek'); yuz.push(o); }
      for (let i = 0; i < r[1]; i++) { const o = S.ekle(blokG(S, 1, 10), S.mal(S.RENK.mercan), -.9 + i * .58, 6, 0); S.git(o, { y: B / 2 }, .45, .1 + i * .03, 'sek'); on.push(o); }
      for (let i = 0; i < r[2]; i++) { const o = kup(S.RENK.sari, 5.5 + (i % 3) * .6, 6, -.9 + Math.floor(i / 3) * .6); S.git(o, { y: B / 2 }, .45, .2 + i * .03, 'sek'); bir.push(o); }
      S.oku(`${sayiOku()} ÷ ${d}`); S.kadraj(0, 1, .2, 14.2, 2.4, 6);
    }
    const yesil = S.RENK.nane;
    async function paketle() {
      if (mesgul) return; mesgul = true; dg.disabled = true; const benim = ++is, ok = () => benim === is && S.gecerli(); await S.bekle(.1); while (ok() && [...yuz, ...on, ...bir].some(o => o.position.y > 5)) await S.bekle(.1); await S.bekle(.3); if (!ok()) return;
      if (d === 6) { const n = sayiOku(); await asama(2, ok); if (!ok()) return; if (n % 2) return sonuc(false, 'Son rakam tek, 2’ye bölünmüyor. 6 için 2 ve 3’ün ikisi de şart.'); S.soz('2 kontrolü tamam. Şimdi 3 kontrolü.'); await S.bekle(1.6); if (!ok()) return; diz(); mesgul = true; dg.disabled = true; const b2 = ++is, ok2 = () => b2 === is && S.gecerli(); await S.bekle(.7); if (!ok2()) return; await asama(3, ok2); if (!ok2()) return; return sonuc(n % 3 === 0, n % 3 ? 'Çift ama rakamlarının toplamı 3’ün katı değil. 6’ya bölünmez.' : 'Hem 2’ye hem 3’e bölündü. Demek ki 6’ya da bölünür.'); }
      const kalan = await asama(d, ok); if (!ok()) return; sonuc(!kalan);
    }
    function sonuc(oldu, m) { mesgul = false; dg.disabled = false; dg.textContent = 'Yeniden paketle'; const n = sayiOku(); if (oldu) { S.ses.tik(7); S.oku(`${n} = ${d} × <span class="y">${n / d}</span>`); if (m) S.soz(m); if (kural) S.sonra(1.6, () => S.gecerli() && sayiOku() === n && S.bitti(kural[0], kural[1])); } else { S.ses.olmaz(); if (m) S.soz(m); S.oku(`${n} ÷ ${d} <span class="k">kalan ${n % d}</span>`); } }
    // Bir bölen için paketleme: neyin kendiliğinden tam bölündüğünü, neyin karar verdiğini gösterir
    async function asama(q, ok) {
      const boya = async (l, renk) => { l.forEach((o, i) => { S.renkle(o, renk); S.git(o, { y: B / 2 + (l === yuz ? i * B : 0), ark: .3 }, .3, i * .03, 'duz'); }); S.ses.tik(3); await S.bekle(.7); };
      if (q === 2 || q === 5 || q === 10) {
        if (yuz.length) { S.soz(`100 = ${q} × ${100 / q}. Yüzlükler hiç artmadan paketlendi.`); await boya(yuz, yesil); if (!ok()) return; await S.bekle(.7); }
        if (on.length) { S.soz(`10 = ${q} × ${10 / q}. Onluklar da tamam. Karar birliklerde.`); await boya(on, yesil); if (!ok()) return; await S.bekle(.7); }
        return ok() && grupla(bir, q, ok, `Son rakam ${r[2]}`);
      }
      if (q === 4) {
        if (yuz.length) { S.soz('100 = 4 × 25. Yüzlükler hiç artmadan paketlendi.'); await boya(yuz, yesil); if (!ok()) return; await S.bekle(.8); }
        S.soz(`Onlukta 2 artıyor, o yüzden son iki basamağı birlikte paketliyoruz: ${r[1] * 10 + r[2]}.`); const l = [...bir];
        on.forEach((o, i) => { const x = o.position.x; S.sil(o); for (let j = 0; j < 10; j++) l.push(kup(S.RENK.mercan, x, B / 2, (j - 4.5) * B)); }); on = []; bir = l; await S.bekle(1); return ok() && grupla(l, 4, ok, `Son iki basamak ${l.length}`);
      }
      // 3 ve 9: her yüzlükten ve her onluktan birer küp artar
      const l = [];
      if (yuz.length) { S.soz(`99 küp ${q}’${ek(q)} paketlendi. Her yüzlükten 1 küp arttı.`); for (const [i, o] of yuz.entries()) { o.geometry = blokG(S, 10, 10, true); S.renkle(o, yesil); const c = kup(S.RENK.mavi, o.position.x + 4.5 * B, o.position.y, 4.5 * B); l.push(c); S.git(c, { x: -3 + i * .6, y: B / 2, z: 4, ark: 1.4 }, .6, i * .09); } S.ses.tik(3); await S.bekle(1.5); if (!ok()) { l.forEach(S.sil); return; } }
      if (on.length) { S.soz(`9 küp paketlendi. Her onluktan da 1 küp arttı.`); const b0 = l.length; on.forEach((o, i) => { o.geometry = blokG(S, 1, 10, true); S.renkle(o, yesil); const c = kup(S.RENK.mercan, o.position.x, o.position.y, 4.5 * B); l.push(c); S.git(c, { x: -3 + (b0 + i) * .6, y: B / 2, z: 4, ark: 1 }, .6, i * .07); }); S.ses.tik(4); bir = [...bir, ...l.slice(0)]; await S.bekle(1.5); if (!ok()) return; } else bir = [...bir, ...l];
      S.soz(`Artanları birliklerle topla: ${r.join(' + ')} = ${r[0] + r[1] + r[2]}.`); await S.bekle(.5); return ok() && grupla(bir, q, ok, `Rakamlar toplamı ${bir.length}`);
    }
    async function grupla(l, q, ok, ad) {
      const g = Math.floor(l.length / q), kalan = l.length - g * q, sut = q <= 5 ? 1 : q === 10 ? 2 : 3, sat = Math.ceil(q / sut), ar = sut * .56 + .32, top = (g + (kalan ? 1 : 0)) * ar, x0 = .4 - top / 2;
      l.forEach((o, i) => { const gi = Math.floor(i / q), j = i % q; S.git(o, { x: x0 + gi * ar + .28 + (j % sut) * .54, y: B / 2, z: 3.5 + Math.floor(j / sut) * .54, ark: .8 }, .55, Math.min(.9, i * .03)); });
      S.kadraj(.1, .8, 1.5, 14.6, 2.4, 8.6); await S.bekle(1.25 + Math.min(.9, l.length * .03)); if (!ok()) return;
      l.forEach((o, i) => S.renkle(o, i < g * q ? yesil : S.RENK.mercan)); et.push(S.etiket(ad, .4, .4, 3.5 + sat * .54 + 1.15, kalan ? '' : 'y')); if (kalan) et.push(S.etiket(`${kalan} arttı`, x0 + g * ar + .5, 1.3, 3.5, 'k'));
      const tek = kalanBol[q] ? 'Yüzlük ve onluklar hep tamam, kararı son rakam verdi.' : q === 4 ? 'Yüzlükler hep tamam, kararı son iki basamak verdi.' : 'Kararı rakamların toplamı verdi.'; S.soz(l.length ? `${tek} ${kalan ? 'Küp arttı, rakamları değiştirip yeniden dene.' : ''}` : `${tek} Paketlenecek küp kalmadı.`); return kalan;
    }
    diz();
  };
}
export default { gorevler: [
  { ad: '5’e tam bölünsün', soz: 'Önce paketle, kaç küp arttığına bak. Sonra tek bir rakamı değiştirip artanı sıfırla.', yaw: .3, egim: .66, kur: gorev({ sayi: 243, d: 5, kural: ['Kararı son rakam veriyor', 'Yüzlükler ve onluklar 5’e <strong>her zaman</strong> tam bölünür. Artan, sadece birliklerden çıkar. 2 ve 10 için de böyledir.'] }) },
  { ad: '4’e tam bölünsün', soz: 'Yüzler basamağı kilitli. 4’er paketlenince küp artmasın.', yaw: .3, egim: .66, kur: gorev({ sayi: 326, d: 4, sabit: [0], kural: ['4 için son iki basamak', '100 küp 4’e tam bölünüyor ama 10 küp bölünmüyor. Bu yüzden <strong>son iki basamağa</strong> birlikte bakıyoruz.'] }) },
  { ad: '9’a tam bölünsün', soz: 'Paketle ve her bloktan kaç küp arttığına dikkat et.', yaw: .3, egim: .66, kur: gorev({ sayi: 425, d: 9, kural: ['Neden rakamları topluyoruz?', 'Her yüzlükten ve her onluktan <strong>1 küp artıyor</strong>. Artanların toplamı, rakamların toplamıdır. 3 için de aynısı geçerli.'] }) },
  { ad: '6’ya tam bölünsün', soz: '6 iki kontrol ister: önce 2, sonra 3. İkisini de geçen bir sayı yap.', yaw: .3, egim: .66, kur: gorev({ sayi: 314, d: 6, kural: ['6 için iki kontrol', 'Sayı hem <strong>çift</strong> olmalı hem de <strong>rakamları toplamı 3’ün katı</strong> olmalı. Biri eksikse 6’ya bölünmez.'] }) },
  { ad: 'Kendi sayını dene', soz: 'Sayıyı da böleni de sen seç.', yaw: .3, egim: .66, kur: gorev({ sayi: 360, d: 3, secim: true }) },
] };
