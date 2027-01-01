// Zıplayan Toplar (6MAT4): iki topun buluştuğu kareler ortak katlar; eş sıralar ortak bölenler
import { carpanlar } from './ortak-kup.js';
const P = 1.12, obeb = (a, b) => (b ? obeb(b, a % b) : a), okek = (a, b) => a * b / obeb(a, b);
function yol(a0, b0, kural, serbest) {
  return S => {
    let a = a0, b = b0, tahmin = null, kosuyor = false, is = 0, et = []; const N = 60, sut = S.dar ? 6 : 12, sat = N / sut, kare = new Map(), yer = i => [((i - 1) % sut - (sut - 1) / 2) * P, (Math.floor((i - 1) / sut) - (sat - 1) / 2) * P];
    S.ekle(S.kutuG(sut * P + .6, .4, sat * P + .6, .18, 5), S.mal(S.RENK.ahsap, { roughness: .55, clearcoat: .25 }), 0, .2, 0);
    for (let i = 1; i <= N; i++) { const [x, z] = yer(i), o = S.ekle(S.kutuG(1, .3, 1, .11), S.mal(S.RENK.krem), x, .52, z); S.yaz(o, i, .74, .152); o.userData.n = i; kare.set(i, o); }
    const B0 = S.dar ? [-(sut - 1) / 2 * P + .3, -(sat - 1) / 2 * P - 1.9] : [-(sut - 1) / 2 * P - 1.7, -(sat - 1) / 2 * P], topA = S.ekle(S.topG(.4), S.mal(S.RENK.mercan, { clearcoat: 1, roughness: .2 }), B0[0], .6, B0[1] - .45), topB = S.ekle(S.topG(.4), S.mal(S.RENK.mavi, { clearcoat: 1, roughness: .2 }), B0[0], .6, B0[1] + .45);
    const bayrak = new S.T.Group(), dir = S.ekle(S.geo('dir', () => new S.T.CylinderGeometry(.05, .05, 1.5, 16)), S.mal(S.RENK.beyaz), 0, .75, 0, bayrak); S.ekle(S.kutuG(.75, .46, .07, .03), S.mal(S.RENK.mor), .4, 1.25, 0, bayrak); dir.castShadow = true; bayrak.visible = false; S.grup.add(bayrak);
    if (S.dar) S.kadraj(0, .5, -.7, sut * P + .8, 1.2, sat * P + 2); else S.kadraj(-.5, .6, 0, sut * P + 3, 2.2, sat * P + .8);
    const k = S.kontrol(''); if (serbest) { S.adim(k, 'Kırmızı', a, 2, 12, v => { a = v; sifirla(); }); S.adim(k, 'Mavi', b, 2, 12, v => { b = v; sifirla(); }); }
    const dg = S.dugme(k, 'Zıplat', zipla); dg.disabled = !serbest;
    const oku = () => S.oku(`<span class="k">${a}’er</span> ve <span class="m">${b}’er</span>`.replace(/(\d+)’er/g, (_, n) => `${n}’${{ 2: 'şer', 3: 'er', 4: 'er', 5: 'er', 6: 'şar', 7: 'şer', 8: 'er', 9: 'ar', 10: 'ar', 11: 'er', 12: 'şer' }[n]}`));
    function sifirla() { is++; kosuyor = false; dg.disabled = !serbest && !tahmin; et.forEach(e => e.sil()); et = []; kare.forEach(o => { S.renkle(o, S.RENK.krem); S.git(o, { y: .52 }, .25); }); S.git(topA, { x: B0[0], y: .6, z: B0[1] - .45 }, .3); S.git(topB, { x: B0[0], y: .6, z: B0[1] + .45 }, .3); oku(); }
    S.sec(() => [...kare.values()], o => { if (kosuyor) return; tahmin = o.userData.n; const [x, z] = yer(tahmin); bayrak.visible = true; bayrak.position.set(x + .3, 3, z - .3); S.git(bayrak, { y: .67 }, .45, 0, 'sek'); S.ses.tik(tahmin); dg.disabled = false; S.soz(`Bayrağı ${tahmin} karesine diktin. Topları zıplat, bakalım ilk orada mı buluşacaklar?`); });
    async function zipla() {
      if (kosuyor) return; sifirla(); kosuyor = true; dg.disabled = true; const benim = ++is, E = okek(a, b), ADIM = .135, bul = []; await S.bekle(.35); if (benim !== is || !S.gecerli()) return;
      // İki top aynı hızda ilerler: n karesine ikisi de n × ADIM anında varır
      const git = async (top, q, renk, kay, sesi) => { for (let n = q; n <= N; n += q) { const [x, z] = yer(n); await S.git(top, { x: x + kay, y: 1.07, z: z + kay, ark: 1 + q * .1 }, q * ADIM, 0, 'duz'); if (benim !== is || !S.gecerli()) return; const o = kare.get(n); if (n % E === 0) { if (!bul.includes(n)) bul.push(n); S.renkle(o, S.RENK.altin, { metalness: .35, roughness: .25 }); S.git(o, { y: .78 }, .25, 0, 'cik'); S.ses.tik(8); S.oku(`Ortak katlar: <span class="y">${bul.join(', ')}</span>`); if (bul.length === 1 && bul[0] === n && !et.length) { et.push(S.etiket(`ilk buluşma ${n}`, x, 2.4, z, 'y')); if (tahmin) S.soz(tahmin === n ? 'Tam bildin, ilk kez senin karende buluştular.' : `İlk buluşma ${n} karesinde oldu. Bayrağın ${tahmin} karesindeydi.`); } } else { S.renkle(o, renk); S.ses.tik(sesi); } } };
      const ofs = .19; await Promise.all([git(topA, a, S.RENK.mercan, -ofs, 1), git(topB, b, S.RENK.mavi, ofs, 4)]); if (benim !== is || !S.gecerli()) return; kosuyor = false; dg.disabled = false; dg.textContent = 'Yeniden zıplat';
      if (!bul.length) { S.soz(`60’a kadar buluşamadılar. İlk ortak kat ${E}.`); return; } if (serbest) { S.soz(`En küçük ortak kat ${E}. Sonraki buluşmalar hep ${E} aralıkla.`); return; }
      S.sonra(.8, () => S.gecerli() && benim === is && S.bitti(kural[0], kural[1]));
    }
    oku();
  };
}
function paket(S) {
  const A = 24, B = 36; let r = 1, et = [], is = 0; const bul = new Set(), ort = carpanlar(obeb(A, B)), kA = [], kB = [];
  for (let i = 0; i < A; i++) kA.push(S.kup(S.RENK.mercan, -6 + Math.random() * 3, 7, Math.random() * 3)); for (let i = 0; i < B; i++) kB.push(S.kup(S.RENK.mavi, 5 + Math.random() * 3, 7, Math.random() * 3));
  const k = S.kontrol(''); S.adim(k, 'Paketteki küp', r, 1, 15, v => { r = v; dene(); }); const cip = document.createElement('div'); cip.className = 'sm-cip'; k.append(cip); const cipC = () => { cip.innerHTML = ort.map(x => `<i class="${bul.has(x) ? '' : 'bos'}">${bul.has(x) ? x : '?'}</i>`).join(''); }; cipC();
  // Her paket bir sütun; iki renk ayrı ayrı paketlenir
  function koy(l, renk, x0, yon) { const g = Math.floor(l.length / r), en = Math.ceil(Math.sqrt(r / 1.6)), boy = Math.ceil(r / en), sut = Math.max(1, Math.ceil(Math.sqrt(g * (boy + .6) / (en + .6)))), kal = l.length - g * r; let mx = 0, mz = 0; l.forEach((o, i) => { const gi = Math.floor(i / r), j = i % r, px = (gi % sut) * (en + .5) + j % en, pz = Math.floor(gi / sut) * (boy + .5) + Math.floor(j / en); mx = Math.max(mx, px); mz = Math.max(mz, pz); S.renkle(o, gi < g ? renk : S.RENK.beyaz); S.git(o, { x: x0 + yon * (px + .8), y: .47, z: pz, ark: 1 }, .55, i * .008); }); return { g, kal, mx, mz }; }
  async function dene() {
    const benim = ++is; et.forEach(e => e.sil()); et = []; const a = koy(kA, S.RENK.mercan, 0, -1), b = koy(kB, S.RENK.mavi, 0, 1), m = Math.max(a.mz, b.mz), w = a.mx + b.mx + 3;
    S.kadraj((b.mx - a.mx) / 2, .6, m / 2, w + 1, 2, m + 2.6); S.oku(`<span class="k">24</span> ve <span class="m">36</span>, ${r}’${{ 1: 'er', 2: 'şer', 3: 'er', 4: 'er', 5: 'er', 6: 'şar', 7: 'şer', 8: 'er', 9: 'ar', 10: 'ar', 11: 'er', 12: 'şer', 13: 'er', 14: 'er', 15: 'er' }[r]} paket`);
    await S.bekle(.95); if (benim !== is || !S.gecerli()) return; et.push(S.etiket(a.kal ? `${a.kal} arttı` : `${a.g} paket`, -a.mx / 2 - .8, .6, m + 1.5, a.kal ? '' : 'k'), S.etiket(b.kal ? `${b.kal} arttı` : `${b.g} paket`, b.mx / 2 + .8, .6, m + 1.5, b.kal ? '' : 'm'));
    if (a.kal || b.kal) { S.ses.olmaz(); S.soz(a.kal && b.kal ? `İki renkte de küp arttı. ${r} ortak bölen değil.` : `${a.kal ? 'Kırmızılarda' : 'Mavilerde'} küp arttı. ${r} ikisini birden bölmüyor.`); return; }
    bul.add(r); cipC(); S.ses.tik(bul.size); [...kA, ...kB].forEach((o, i) => S.git(o, { y: .47, ark: .4 }, .35, i * .006, 'duz')); S.soz(`İkisi de tam paketlendi. ${r} bir ortak bölen.${bul.size < ort.length ? ' Hepsini bulana kadar devam et.' : ''}`);
    if (bul.size === ort.length) S.sonra(1.5, () => S.gecerli() && benim === is && S.bitti('En büyük ortak bölen 12', 'Ortak bölenler 1, 2, 3, 4, 6 ve 12. En kalabalık paket <strong>12</strong> küplük: 2 kırmızı, 3 mavi paket çıkar.'));
  }
  dene();
}
export default { gorevler: [
  { ad: 'Nerede buluşacaklar?', soz: 'Kırmızı top 4’er, mavi top 6’şar zıplıyor. İlk buluşacakları kareye dokun, bayrağı dik.', yaw: .2, egim: .82, kur: yol(4, 6, ['En küçük ortak kat 12', 'Toplar 12, 24, 36, 48 ve 60’ta buluştu. Hepsi <strong>12’nin katı</strong>. Ortak katlar, en küçüğünün katları olarak devam eder.']) },
  { ad: '6’şar ve 8’er', soz: '6 × 8 = 48. Ama belki daha önce buluşurlar. Tahminini işaretle.', yaw: .2, egim: .82, kur: yol(6, 8, ['24’te buluştular', 'İki sayıyı çarpmak <strong>bir</strong> ortak kat verir ama her zaman en küçüğünü vermez. 6 ve 8 daha 48’e gelmeden 24’te buluştu.']) },
  { ad: '5’er ve 7’şer', soz: 'Bu ikisinin 1’den başka ortak böleni yok. Nerede buluşurlar?', yaw: .2, egim: .82, kur: yol(5, 7, ['Bu kez çarpımda buluştular', '5 ve 7’nin 1’den başka ortak böleni yok. Böyle sayıların en küçük ortak katı <strong>çarpımlarıdır</strong>: 35.']) },
  { ad: 'Eş paketler', soz: '24 kırmızı ve 36 mavi küpü aynı büyüklükte paketle. Hiç küp artmasın, bütün yolları bul.', yaw: .25, egim: .74, kur: paket },
  { ad: 'Kendin dene', soz: 'Topların adımlarını sen seç, sonra zıplat.', yaw: .2, egim: .82, kur: yol(3, 8, null, true) },
] };
