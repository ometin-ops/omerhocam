// Küp Fabrikası (6MAT1): küpleri eşit sıralara dizerek çarpanları, sıra ekleyerek katları keşfetme
import { carpanlar, diz } from './ortak-kup.js';

function carpanGorevi(N, kural, serbest) {
  return S => {
    let n = N, r = 1, kupler = [], et = [], bulunan = new Set(), is = 0;
    const k = S.kontrol('');
    let sayiA = null; if (serbest) sayiA = S.adim(k, 'Küp', n, 2, 48, v => { n = v; bulunan = new Set(); r = Math.min(r, n); sira.ayar(r, 1, n); kur(); });
    const sira = S.adim(k, 'Sıra', r, 1, n, v => { r = v; dene(); });
    const cip = document.createElement('div'); cip.className = 'sm-cip'; k.append(cip);
    function cipler() { const c = carpanlar(n); cip.innerHTML = c.map(x => `<i class="${bulunan.has(x) ? '' : 'bos'}">${bulunan.has(x) ? x : '?'}</i>`).join(''); cip.setAttribute('aria-label', `Bulunan çarpanlar: ${[...bulunan].sort((a, b) => a - b).join(', ') || 'yok'}`); }
    function kur() {
      while (kupler.length < n) { const o = S.kup(S.RENK.sari, (Math.random() - .5) * 4, 7 + Math.random() * 3, (Math.random() - .5) * 4); kupler.push(o); }
      while (kupler.length > n) S.sil(kupler.pop());
      dene();
    }
    async function dene() {
      const benim = ++is, { sutun, artan, w, d } = diz(S, kupler, r, { renk: S.RENK.sari });
      et.forEach(e => e.sil()); et = [];
      const ek = artan ? 2.4 + Math.ceil(artan / Math.max(3, d)) * 1.05 : 0; S.kadraj(ek / 2, .6, 0, w + ek + 1.6, 1.6, Math.max(d, artan ? 3 : 1) + 2);
      S.oku(artan ? `${n} = ${r} × ${sutun} <span class="k">+ ${artan}</span>` : `${r} × ${sutun} = ${n}`);
      await S.bekle(.75); if (benim !== is || !S.gecerli()) return;
      et.push(S.etiket(r, -w / 2 - .75, .5, 0), S.etiket(sutun, 0, .5, d / 2 + .75));
      if (artan) { S.ses.olmaz(); et.push(S.etiket(`${artan} arttı`, w / 2 + 1.6 + (Math.ceil(artan / Math.max(3, d)) - 1) * .5, 1.5, -1, 'k')); S.soz(`${artan} küp dışarıda kaldı. ${r}, ${n} sayısının çarpanı değil.`); return; }
      kupler.forEach((o, i) => { S.renkle(o, S.RENK.nane); S.git(o, { y: .47, ark: .45 }, .35, (i % sutun + Math.floor(i / sutun)) * .018, 'duz'); });
      S.ses.tik(r); bulunan.add(r); bulunan.add(sutun); cipler();
      const c = carpanlar(n), kalan = c.length - bulunan.size;
      S.soz(r === sutun ? `Hiç küp artmadı. ${r} ile ${sutun} aynı sayı, listeye bir kez yazıyoruz.` : `Hiç küp artmadı. ${r} ve ${sutun} birlikte ${n} ediyor, ikisi de çarpan.`);
      if (!kalan) { await S.bekle(1.5); if (benim === is && S.gecerli()) serbest ? S.soz(`${n} sayısının ${c.length} çarpanının hepsini buldun. Küp sayısını değiştirip yeniden dene.`) : S.bitti(kural[0], kural[1]); }
    }
    cipler(); kur();
  };
}
function katGorevi(S) {
  const K = 6, HEDEF = 42; let n = 0, kupler = [], et = [], bitti = false;
  const k = S.kontrol(''), b = S.dugme(k, `${K} küp daha ekle`, ekle), g = S.dugme(k, 'Bir sırayı al', al, 'ikinci'); g.disabled = true;
  const RN = ['sari', 'mercan', 'nane', 'mavi', 'mor', 'pembe', 'altin', 'mercan', 'nane', 'mavi'];
  // Sahne boş görünmesin: gelecek sıraların yeri belli olsun
  const alt = S.ekle(S.kutuG(K + .7, .22, 9.6, .1), S.mal(S.RENK.beyaz, { roughness: .6 }), 0, .11, 0);
  const yer = () => { S.kadraj(1, .6, 0, K + 4.5, 2, 10.4); S.oku(n ? `${n} × ${K} = <span class="y">${n * K}</span>` : `${K} sayısının katları`); };
  function ekle() {
    if (bitti || n >= 9) return; const r = n++; g.disabled = false; b.disabled = n >= 9;
    const l = Array.from({ length: K }, (_, i) => { const o = S.kup(S.RENK[RN[r]], i - (K - 1) / 2, 8 + i * .5, -4.2 + r * 1.05); S.git(o, { y: .69 }, .55, i * .045, 'sek'); return o; }); kupler.push(l);
    S.ses.tik(r); et.push(S.etiket(n * K, K / 2 + 1.1, .7, -4.2 + r * 1.05, n * K === HEDEF ? 'y' : '')); yer();
    if (n * K < HEDEF) S.soz(`${n} sıra, ${n * K} küp. Her basışta ${K} artıyor.`);
    else if (n * K === HEDEF) { bitti = true; b.disabled = g.disabled = true; S.sonra(1.3, () => S.gecerli() && S.bitti('Katlar hiç bitmez', `${K} eklemeye devam ettikçe 48, 54, 60 diye gider. <strong>Katlar sonsuzdur</strong>, çarpanlar ise sınırlıdır. 42, 6’nın katı; 6 da 42’nin çarpanıdır.`)); }
  }
  function al() { if (bitti || !n) return; n--; kupler.pop().forEach((o, i) => S.git(o, { y: 9, s: .2 }, .35, i * .03, 'gir').then(() => S.sil(o))); et.pop().sil(); S.ses.tok(); g.disabled = !n; b.disabled = false; yer(); }
  yer(); alt.receiveShadow = true;
}
export default { gorevler: [
  { ad: '12’nin çarpanlarını bul', soz: 'Sıra sayısını değiştir. Küp artmıyorsa bir çarpan buldun demektir.', kur: carpanGorevi(12, ['12’nin 6 çarpanı var', 'Çarpanlar hep <strong>çift çift</strong> geldi: 1 ile 12, 2 ile 6, 3 ile 4. Birini bulunca eşini de bulmuş oluyorsun.']) },
  { ad: '16’da bir sürpriz var', soz: '16 küpün çarpanlarını bul. Çiftlerden biri farklı çıkacak.', kur: carpanGorevi(16, ['16’nın 5 çarpanı var', '4 sıra, 4 sütun tam bir <strong>kare</strong> oldu. 4’ün eşi yine 4. Bu yüzden çarpan sayısı tek çıktı.']) },
  { ad: '13 inatçı bir sayı', soz: '13 küpü artmadan kaç farklı şekilde dizebilirsin?', kur: carpanGorevi(13, ['13’ün yalnızca 2 çarpanı var', 'Ne yaparsan yap <strong>tek sıra</strong> dışında dikdörtgen çıkmadı. Böyle sayılara ileride “asal sayı” diyeceğiz.']) },
  { ad: '42’ye ulaş', soz: 'Her basışta 6 küp geliyor. 6’nın katlarıyla 42’ye kaç adımda varırsın?', yaw: .38, egim: .7, kur: katGorevi },
  { ad: 'Kendi sayını dene', soz: 'Küp sayısını sen seç, çarpanlarını bul.', kur: carpanGorevi(24, null, true) },
] };
