// Öğrenci paneli > Denemeler.
//  - Genel denemeler: toplam net grafiği (istenirse ders ders), özet kutuları, hedef, deneme listesi
//  - Branş denemeleri: seçilen dersin net grafiği ve listesi
//  - Analiz: güçlü/öncelikli ders, ders başarısı, netin nereye gittiği (yanlış/boş), zorlanılan konular, net hesaplama
// Veri: denemeler/{id} (öğrenci yalnızca kendi kayıtlarını görür ve ekler; bkz. firestore.rules).
// Kurallarda öğrenciye güncelleme izni yok: düzenleme, eskiyi silip yenisini eklemekle (tek işlemde) yapılır.
import { collection, doc, addDoc, deleteDoc, onSnapshot, query, where, writeBatch, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js";
import { icon } from './ikon.js';
import { onay } from './onay.js';
import { konuListesi, sinifDersleri } from './konular.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const yuvarla = n => Math.round(n * 100) / 100;
const fmt = n => String(Math.round(n * 100) / 100).replace('.', ',').replace('-', '−');
const fmt1 = n => String(Math.round(n * 10) / 10).replace('.', ',').replace('-', '−');
const ort = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const tarihOf = s => { const [y, m, d] = String(s || '').split('-').map(Number); return y ? new Date(y, m - 1, d) : new Date(0); };
const isoOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const kisaTarih = s => tarihOf(s).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
const uzunTarih = s => tarihOf(s).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });

// ---------------------------------------------------------------- Sınav biçimleri
const D = (ad, soru) => ({ ad, soru });
const ORTAOKUL = sosyal => [D('Türkçe', 20), D('Matematik', 20), D('Fen Bilimleri', 20), D(sosyal, 10), D('Din Kültürü', 10), D('İngilizce', 10)];
const TYT = [D('Türkçe', 40), D('Sosyal Bilimler', 20), D('Temel Matematik', 40), D('Fen Bilimleri', 20)];
const BICIM = {
  ORTAOKUL: { ad: 'Genel', dersler: ORTAOKUL('Sosyal Bilgiler') },
  LGS: { ad: 'LGS', dersler: ORTAOKUL('T.C. İnkılap Tarihi') },
  LISE: { ad: 'Genel', dersler: [D('Türkçe', 40), D('Sosyal Bilimler', 20), D('Matematik', 40), D('Fen Bilimleri', 20)] },
  TYT: { ad: 'TYT', dersler: TYT },
  AYT_SAY: { ad: 'AYT Sayısal', dersler: [D('AYT Matematik', 40), D('Fizik', 14), D('Kimya', 13), D('Biyoloji', 13)] },
  AYT_EA: { ad: 'AYT Eşit Ağırlık', dersler: [D('AYT Matematik', 40), D('Edebiyat', 24), D('Tarih-1', 10), D('Coğrafya-1', 6)] },
  AYT_SOZ: { ad: 'AYT Sözel', dersler: [D('Edebiyat', 24), D('Tarih-1', 10), D('Coğrafya-1', 6), D('Tarih-2', 11), D('Coğrafya-2', 11), D('Felsefe Grubu', 12), D('Din Kültürü', 6)] },
};
function sinifAyar(grade) {
  const n = parseInt(String(grade || '').match(/\d+/)?.[0] || '0', 10);
  if (n === 8) return { ceza: 3, bicimler: ['LGS'] };
  if (n === 9 || n === 10) return { ceza: 4, bicimler: ['LISE'] };
  if (n >= 11 || /mezun|tyt|ayt|yks/i.test(grade || '')) return { ceza: 4, bicimler: ['TYT', 'AYT_SAY', 'AYT_EA', 'AYT_SOZ'] };
  return { ceza: 3, bicimler: ['ORTAOKUL'] };
}
const bicimAd = k => BICIM[k]?.ad || k || 'Genel';
const matMi = ad => /matematik/i.test(ad || '');

// Kayıtlı dersi tek biçime getirir (eski kayıtlarda soru ve boş sayısı yoktur)
function dersNormal(s, d) {
  const soru = Number(s.soru) || BICIM[d.format]?.dersler.find(x => x.ad === s.name)?.soru || 0;
  const dogru = Number(s.dogru) || 0, yanlis = Number(s.yanlis) || 0;
  return { ad: s.name, soru, dogru, yanlis, bos: Math.max(0, soru - dogru - yanlis), net: Number(s.net) || 0, ceza: Number(d.penalty) || 4 };
}

// ---------------------------------------------------------------- Stil
function stil() {
  if (document.getElementById('dn-stil')) return;
  const st = document.createElement('style');
  st.id = 'dn-stil';
  st.textContent = `
  .dn-ust { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem; margin-bottom: 1.1rem; }
  .dn-cips { display: flex; gap: .4rem; overflow-x: auto; scrollbar-width: none; padding: .15rem; margin: 0 -.15rem; } .dn-cips::-webkit-scrollbar { display: none; }
  .dn-cip { flex-shrink: 0; padding: .45rem .9rem; border-radius: 9999px; background: #FAF4E6; color: var(--ink); font-weight: 800; font-size: .8rem; transition: background .15s, color .15s; }
  .dn-cip:hover { background: #FBE9BF; } .dn-cip[aria-pressed="true"] { background: var(--primary); color: var(--on, #2D2A4A); }
  .dn-cip small { opacity: .75; font-weight: 800; margin-left: .2rem; }
  .dn-kutular { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .75rem; margin-bottom: 1rem; }
  @media (min-width: 900px) { .dn-kutular { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
  .dn-kutu { display: flex; align-items: flex-start; gap: .7rem; text-align: left; background: #fff; border-radius: 1.4rem; padding: .9rem; box-shadow: 0 8px 22px -16px rgba(45,42,74,.4); min-width: 0; }
  button.dn-kutu { transition: transform .15s; } button.dn-kutu:hover { transform: translateY(-2px); }
  .dn-kutu .tile { width: 2.6rem; height: 2.6rem; border-radius: .95rem; }
  .dn-kutu span.t { display: block; font-size: .72rem; font-weight: 800; color: #6B6888; }
  .dn-kutu b { display: block; font-family: 'Baloo 2', sans-serif; font-size: 1.6rem; font-weight: 700; line-height: 1.1; color: var(--ink); }
  .dn-kutu span.a { display: block; font-size: .72rem; font-weight: 700; color: #6B6888; line-height: 1.3; margin-top: .1rem; }
  @media (max-width: 480px) { .dn-kutu .tile { display: none; } }
  .dn-kart { background: #fff; border-radius: 1.75rem; padding: 1.15rem 1.25rem 1.25rem; box-shadow: 0 14px 34px -22px rgba(45,42,74,.45); margin-bottom: 1rem; min-width: 0; }
  .dn-kart h3 { font-family: 'Baloo 2', sans-serif; font-size: 1.25rem; font-weight: 700; color: var(--ink); line-height: 1.2; }
  .dn-kart .alt { font-size: .82rem; font-weight: 600; color: #6B6888; line-height: 1.45; }
  .dn-grafik { position: relative; margin-top: .75rem; } .dn-grafik svg { display: block; width: 100%; overflow: visible; touch-action: pan-y; border-radius: 1rem; }
  .dn-grafik svg:focus-visible { outline: 3px solid #FFD56B; outline-offset: 4px; }
  .dn-grafik text { font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 700; font-size: 11.5px; fill: #7A7796; }
  .dn-grafik text.deger { font-weight: 800; font-size: 13px; fill: #2D2A4A; }
  .dn-ipucu { position: absolute; pointer-events: none; z-index: 5; background: #2D2A4A; color: #fff; border-radius: .9rem; padding: .5rem .75rem; font-size: .76rem; font-weight: 700; line-height: 1.4; max-width: 13rem; box-shadow: 0 14px 28px -14px rgba(45,42,74,.8); opacity: 0; transition: opacity .12s; }
  .dn-ipucu b { display: block; font-size: 1rem; font-family: 'Baloo 2', sans-serif; line-height: 1.15; }
  .dn-ipucu.acik { opacity: 1; }
  .dn-satir { background: #fff; border-radius: 1.3rem; box-shadow: 0 8px 22px -17px rgba(45,42,74,.4); overflow: hidden; }
  .dn-satir summary { display: flex; align-items: center; gap: .75rem; padding: .8rem .95rem; cursor: pointer; list-style: none; } .dn-satir summary::-webkit-details-marker { display: none; }
  .dn-satir summary:focus-visible { outline: 3px solid #FFD56B; outline-offset: -3px; border-radius: 1.3rem; }
  .dn-gun { width: 3rem; flex-shrink: 0; text-align: center; border-radius: .9rem; background: var(--primary-50); color: var(--vurgu, #B5500B); padding: .3rem 0; line-height: 1.1; } .dn-gun b { display: block; font-family: 'Baloo 2', sans-serif; font-size: 1.15rem; } .dn-gun small { font-size: .66rem; font-weight: 800; }
  .dn-net { flex-shrink: 0; text-align: right; font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: 1.3rem; color: var(--ink); line-height: 1.05; } .dn-net small { display: block; font-family: 'Plus Jakarta Sans', sans-serif; font-size: .7rem; font-weight: 800; color: #6B6888; }
  .dn-satir .ok { color: #B3B0C8; transition: transform .2s; flex-shrink: 0; } .dn-satir[open] .ok { transform: rotate(90deg); }
  .dn-tablo { width: 100%; border-collapse: collapse; font-size: .82rem; font-weight: 700; color: var(--ink); font-variant-numeric: tabular-nums; }
  .dn-tablo th { font-size: .7rem; font-weight: 800; color: #6B6888; text-align: right; padding: .35rem .4rem; } .dn-tablo td { text-align: right; padding: .4rem; border-top: 1px solid #F5EDDB; }
  .dn-tablo th:first-child, .dn-tablo td:first-child { text-align: left; }
  .dn-ozet { display: grid; gap: .75rem; margin-bottom: 1rem; } @media (min-width: 800px) { .dn-ozet { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  .dn-ozet > div { border-radius: 1.5rem; padding: 1rem 1.1rem; color: var(--ink); } .dn-ozet span { display: flex; align-items: center; gap: .4rem; font-size: .76rem; font-weight: 800; } .dn-ozet b { display: block; font-family: 'Baloo 2', sans-serif; font-size: 1.35rem; font-weight: 700; line-height: 1.15; margin: .25rem 0 .1rem; } .dn-ozet p { font-size: .82rem; font-weight: 600; line-height: 1.45; }
  .dn-iki { display: grid; gap: 1rem; grid-template-columns: minmax(0, 1fr); margin-bottom: 1rem; } @media (min-width: 900px) { .dn-iki { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } } .dn-iki .dn-kart { margin: 0; }
  .dn-bar { margin-top: .8rem; } .dn-bar .b { display: flex; justify-content: space-between; align-items: baseline; gap: .5rem; font-size: .84rem; font-weight: 800; color: var(--ink); margin-bottom: .3rem; } .dn-bar .b span { font-weight: 700; color: #6B6888; font-size: .76rem; white-space: nowrap; }
  .dn-bar .r { display: flex; gap: 2px; height: .75rem; border-radius: .35rem; background: #F5EDDB; overflow: hidden; } .dn-bar .r i { display: block; height: 100%; border-radius: 0 4px 4px 0; } .dn-bar .r.uc { background: none; } .dn-bar .r.uc i { border-radius: 2px; }
  .dn-ac { display: flex; flex-wrap: wrap; gap: .35rem 1rem; margin-top: .6rem; font-size: .76rem; font-weight: 800; color: #6B6888; } .dn-ac span { display: inline-flex; align-items: center; gap: .35rem; } .dn-ac i { width: .7rem; height: .7rem; border-radius: .2rem; }
  .dn-konu { display: flex; align-items: center; gap: .6rem; padding: .55rem 0; border-top: 1px solid #F5EDDB; } .dn-konu:first-child { border: 0; } .dn-konu b { display: block; font-size: .86rem; font-weight: 800; color: var(--ink); line-height: 1.3; } .dn-konu small { font-size: .74rem; font-weight: 700; color: #6B6888; }
  .dn-konu button { flex-shrink: 0; } .dn-kod { flex-shrink: 0; font-size: .66rem; font-weight: 900; color: var(--vurgu, #B5500B); background: #FFF3D1; border-radius: .5rem; padding: .2rem .4rem; }
  .dn-hesap { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: .6rem; align-items: end; margin-top: .8rem; } .dn-hesap label, .dn-f label.l { font-size: .78rem; font-weight: 800; color: #6B6888; display: block; }
  .dn-hesap input { margin-top: .3rem; text-align: center; font-size: 1.1rem; font-weight: 800; padding: .6rem; } .dn-hesap output { display: block; margin-top: .3rem; text-align: center; background: var(--primary); color: var(--on, #2D2A4A); border-radius: 1rem; font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: 1.35rem; padding: .42rem; }
  .dn-bos { text-align: center; background: #fff; border-radius: 1.75rem; padding: 2.4rem 1.4rem; box-shadow: 0 14px 34px -22px rgba(45,42,74,.45); } .dn-bos h3 { font-family: 'Baloo 2', sans-serif; font-size: 1.35rem; font-weight: 700; color: var(--ink); } .dn-bos p { font-size: .9rem; font-weight: 600; color: #6B6888; max-width: 26rem; margin: .25rem auto 1.1rem; line-height: 1.5; }
  .dn-d { width: min(620px, calc(100vw - 1rem)); max-height: min(92dvh, 860px); padding: 0; border: 0; border-radius: 1.9rem; background: #fff; box-shadow: 0 30px 70px -25px rgba(45,42,74,.55); overflow: hidden; } .dn-d::backdrop { background: rgba(45,42,74,.45); backdrop-filter: blur(4px); }
  .dn-f { display: flex; flex-direction: column; max-height: min(92dvh, 860px); } .dn-f .govde { overflow-y: auto; padding: .25rem 1.25rem 1rem; flex: 1; min-height: 0; } .dn-f .bas { display: flex; align-items: center; justify-content: space-between; padding: 1.1rem 1.25rem .6rem; } .dn-f .bas h2 { font-family: 'Baloo 2', sans-serif; font-size: 1.45rem; font-weight: 700; color: var(--ink); }
  .dn-f .son { display: flex; align-items: center; gap: .9rem; padding: .85rem 1.25rem; border-top: 1.5px solid #F5EDDB; background: #FFFDF6; } .dn-f .son .tn { flex: 1; font-size: .78rem; font-weight: 800; color: #6B6888; line-height: 1.15; } .dn-f .son .tn b { display: block; font-family: 'Baloo 2', sans-serif; font-size: 1.7rem; color: var(--ink); line-height: 1; }
  .dn-seg { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: .3rem; padding: .3rem; border-radius: 1.1rem; background: #F6EEDC; } .dn-seg button { padding: .6rem; border-radius: .85rem; font-weight: 800; font-size: .88rem; color: #6B6888; } .dn-seg button[aria-pressed="true"] { background: #fff; color: var(--vurgu, #B5500B); box-shadow: 0 8px 18px -12px rgba(45,42,74,.6); }
  .dn-f .cift { display: grid; gap: .75rem; margin: .9rem 0; } @media (min-width: 560px) { .dn-f .cift { grid-template-columns: 1.4fr 1fr; } } .dn-f .cift .field { margin-top: .3rem; min-width: 0; }
  .dn-g { display: grid; grid-template-columns: minmax(0, 1fr) 4rem 4rem 3.2rem; gap: .5rem; align-items: center; padding: .5rem 0; border-top: 1px solid #F5EDDB; } .dn-g.h { border: 0; padding: .2rem 0; font-size: .72rem; font-weight: 800; color: #6B6888; text-align: center; } .dn-g.h span:first-child { text-align: left; }
  .dn-g b { display: block; font-size: .88rem; font-weight: 800; color: var(--ink); line-height: 1.25; } .dn-g .sr { display: flex; align-items: center; gap: .25rem; font-size: .72rem; font-weight: 700; color: #6B6888; } .dn-g .sr input { width: 2.3rem; text-align: center; border-radius: .45rem; background: #FAF4E6; font-weight: 800; padding: .12rem; color: var(--ink); }
  .dn-g > input { width: 100%; min-width: 0; height: 2.8rem; text-align: center; border-radius: .9rem; border: 1.5px solid var(--line); background: #FFFDF6; font-weight: 800; font-size: 1.05rem; color: var(--ink); } .dn-g input:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px rgba(222,150,0,.15); } .dn-g > output { text-align: center; font-weight: 800; color: var(--ink); font-size: .98rem; }
  .dn-g.hata > input { border-color: #F0503D; background: #FFF3F0; } .dn-f input[type=number]::-webkit-inner-spin-button { display: none; } .dn-f input[type=number], .dn-hesap input { -moz-appearance: textfield; appearance: textfield; }
  .dn-kp { margin-top: .8rem; border-radius: 1.2rem; background: #FFFDF6; box-shadow: inset 0 0 0 1.5px #F8EDD2; } .dn-kp summary { padding: .8rem 1rem; font-size: .86rem; font-weight: 800; color: var(--ink); cursor: pointer; } .dn-kp .ic { padding: 0 1rem 1rem; max-height: 15rem; overflow-y: auto; } .dn-kp h4 { font-size: .74rem; font-weight: 800; color: #6B6888; margin: .6rem 0 .35rem; } .dn-kp .dn-cip { background: #fff; box-shadow: inset 0 0 0 1.5px #E6E1F5; margin: 0 .3rem .35rem 0; text-align: left; } .dn-kp .dn-cip[aria-pressed="true"] { background: var(--primary); box-shadow: none; }
  .dn-hata { margin-top: .8rem; border-radius: 1rem; background: #FFE9E4; color: #B3331F; font-size: .84rem; font-weight: 700; padding: .65rem .9rem; }`;
  document.head.appendChild(st);
}

const RENK = { dogru: '#2BB58F', yanlis: '#FF7A5C', bos: '#D9D4E8' };

// ---------------------------------------------------------------- Net grafiği (SVG)
// pts: [{ deger, baslik, tarih, alt }]  ·  hedef: sayı | null  ·  tavan: olabilecek en yüksek net
function cizgi(kutu, pts, { hedef = null, tavan = 0, ad = 'Net' } = {}) {
  const W = Math.max(260, kutu.clientWidth), H = W < 480 ? 210 : 250;
  const sol = 34, sag = 26, ust = 28, alt = 28;
  const ds = pts.map(p => p.deger), hepsi = hedef != null ? [...ds, hedef] : ds;
  let lo = Math.min(...hepsi), hi = Math.max(...hepsi);
  const pay = Math.max((hi - lo) * .25, 2); lo -= pay; hi += pay;
  if (Math.min(...hepsi) >= 0) lo = Math.max(0, lo);
  if (tavan && tavan >= Math.max(...hepsi)) hi = Math.min(hi, tavan);
  const ham = (hi - lo) / 4, us = 10 ** Math.floor(Math.log10(ham)), adim = Math.max(1, [1, 2, 5, 10].map(k => k * us).find(k => k >= ham));
  lo = Math.floor(lo / adim) * adim; hi = Math.ceil(hi / adim) * adim;
  const x = i => pts.length === 1 ? (sol + W - sag) / 2 : sol + 10 + i * (W - sol - sag - 10) / (pts.length - 1);
  const y = v => ust + (hi - v) * (H - ust - alt) / (hi - lo);
  let izgara = '';
  for (let v = lo; v <= hi + 1e-9; v += adim) izgara += `<line x1="${sol}" x2="${W - 4}" y1="${y(v)}" y2="${y(v)}" stroke="#FBF6E9"/><text x="${sol - 8}" y="${y(v) + 4}" text-anchor="end">${fmt(v)}</text>`;
  const her = Math.ceil(pts.length / Math.max(2, Math.floor((W - sol) / 62)));
  const etiket = pts.map((p, i) => (pts.length - 1 - i) % her === 0 ? `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${esc(kisaTarih(p.tarih))}</text>` : '').join('');
  const yol = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.deger).toFixed(1)}`).join('');
  const son = pts.length - 1, enIyi = ds.indexOf(Math.max(...ds));
  const yaz = i => `<text class="deger" x="${x(i)}" y="${y(ds[i]) - 13}" text-anchor="${i === son && son ? 'end' : 'middle'}" ${i === son && son ? 'dx="10"' : ''}>${fmt(ds[i])}</text>`;
  kutu.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" tabindex="0" role="img" aria-label="${esc(ad)} grafiği: ${pts.length} deneme, ilk ${fmt(ds[0])}, son ${fmt(ds[son])}, en yüksek ${fmt(ds[enIyi])}. Ayrıntılar aşağıdaki listede.">
      <defs><linearGradient id="dn-dolgu" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#FFC629" stop-opacity=".2"/><stop offset="1" stop-color="#FFC629" stop-opacity="0"/></linearGradient></defs>
      ${izgara}${etiket}
      ${hedef != null ? `<line x1="${sol}" x2="${W - 4}" y1="${y(hedef)}" y2="${y(hedef)}" stroke="#C98F00" stroke-width="2" stroke-dasharray="5 5"/><text x="${sol + 4}" y="${y(hedef) - 6}" style="fill:#8A6200">Hedef ${fmt(hedef)}</text>` : ''}
      ${son ? `<path d="${yol}L${x(son)} ${H - alt}L${x(0)} ${H - alt}Z" fill="url(#dn-dolgu)"/><path d="${yol}" fill="none" stroke="#E06C00" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
      <line data-c y1="${ust}" y2="${H - alt}" stroke="#FFD56B" stroke-width="2" visibility="hidden"/>
      ${pts.map((p, i) => `<circle data-n="${i}" cx="${x(i)}" cy="${y(p.deger)}" r="5" fill="#E06C00" stroke="#fff" stroke-width="2"/>`).join('')}
      ${yaz(son)}${enIyi !== son && Math.abs(x(enIyi) - x(son)) > 50 ? yaz(enIyi) : ''}
    </svg><div class="dn-ipucu" role="status"></div>`;
  const svg = kutu.firstElementChild, ip = kutu.lastElementChild, c = svg.querySelector('[data-c]');
  let sec = -1;
  const goster = i => {
    if (i === sec) return; sec = i;
    svg.querySelectorAll('[data-n]').forEach((el, k) => el.setAttribute('r', k === i ? 7 : 5));
    ip.classList.toggle('acik', i >= 0); c.setAttribute('visibility', i >= 0 ? 'visible' : 'hidden');
    if (i < 0) return;
    const p = pts[i]; c.setAttribute('x1', x(i)); c.setAttribute('x2', x(i));
    ip.innerHTML = `<b>${fmt(p.deger)} net</b>${esc(p.baslik)}<br>${esc(uzunTarih(p.tarih))}${p.alt ? `<br>${esc(p.alt)}` : ''}`;
    const g = ip.offsetWidth, yuk = ip.offsetHeight, sx = x(i);
    ip.style.left = `${sx + 14 + g > W ? Math.max(0, sx - g - 14) : sx + 14}px`;
    ip.style.top = `${Math.min(Math.max(0, y(p.deger) - yuk / 2), H - yuk)}px`;
  };
  const yakin = e => { const r = svg.getBoundingClientRect(), px = (e.clientX - r.left) * W / r.width; goster(pts.reduce((b, _, i) => Math.abs(x(i) - px) < Math.abs(x(b) - px) ? i : b, 0)); };
  svg.addEventListener('pointermove', yakin); svg.addEventListener('pointerdown', yakin);
  svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') goster(-1); });
  svg.addEventListener('blur', () => goster(-1));
  svg.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault(); goster(sec < 0 ? son : Math.min(son, Math.max(0, sec + (e.key === 'ArrowRight' ? 1 : -1))));
  });
}

// ---------------------------------------------------------------- Sekme
export function mountDenemeler({ root, db, me, onKonu }) {
  stil();
  const ayar = sinifAyar(me.grade);
  const matKonular = konuListesi(me.grade);
  const col = collection(db, 'denemeler');
  let hepsi = null, hata = false, sekme = 'genel', bicim = null, genelDers = null, brans = null;
  const acik = new Set();
  let grafik = null;                      // boyut değişince yeniden çizilecek grafik

  // Hedef netler bu cihazda saklanır
  const HK = `omerhocam_deneme_hedef_${me.uid}`;
  let hedefler = {};
  try { hedefler = JSON.parse(localStorage.getItem(HK)) || {}; } catch { /* yok say */ }

  root.innerHTML = `
    <div class="dn-ust">
      <h2 class="sec-title"><b>Denemelerim</b></h2>
      <button type="button" class="btn btn-primary !py-2.5" data-ekle>${icon('plus', 'w-5 h-5', 2.6)}Deneme ekle</button>
    </div>
    <div class="vtabs mb-4 max-w-full overflow-x-auto no-scrollbar" role="tablist" aria-label="Deneme bölümleri">
      ${[['genel', 'Genel', 'clipboard-list'], ['brans', 'Branş', 'target'], ['analiz', 'Analiz', 'chart-line']].map(([k, ad, ik]) => `<button type="button" role="tab" class="vtab" data-s="${k}">${icon(ik, 'w-4 h-4')}${ad}</button>`).join('')}
    </div>
    <div data-ic role="tabpanel"></div>`;
  const ic = root.querySelector('[data-ic]');
  root.querySelector('[data-ekle]').addEventListener('click', () => formAc());
  root.querySelectorAll('[data-s]').forEach(b => b.addEventListener('click', () => { sekme = b.dataset.s; ciz(); }));

  onSnapshot(query(col, where('student_email', '==', me.email)), s => {
    hepsi = s.docs.map(d => {
      const v = { id: d.id, ...d.data() };
      v.type = v.type || 'genel'; v.format = v.format || ayar.bicimler[0];
      v.ders = (v.subjects || []).map(x => dersNormal(x, v));
      v.net = yuvarla(Number(v.total_net) || 0);
      v.t = v.createdAt?.toMillis?.() || Date.now();
      return v;
    }).sort((a, b) => tarihOf(a.date) - tarihOf(b.date) || a.t - b.t);
    hata = false; ciz();
  }, err => { console.error('Denemeler okunamadı', err); hata = true; ciz(); });

  // ------------------------------------------------ çizim
  function ciz() {
    root.querySelectorAll('[data-s]').forEach(b => { const on = b.dataset.s === sekme; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on); });
    grafik = null;
    if (hata) { ic.innerHTML = '<div class="dn-bos"><h3>Denemeler yüklenemedi</h3><p>İnternetini kontrol edip sayfayı yenile. Düzelmezse Ömer Hoca\'ya haber ver.</p></div>'; return; }
    if (!hepsi) { ic.innerHTML = '<div class="soft p-6 text-center text-muted font-bold">Denemeler yükleniyor...</div>'; return; }
    if (sekme === 'analiz') analiz(); else liste();
    ic.querySelectorAll('[data-yeni]').forEach(b => b.addEventListener('click', () => formAc({ tur: b.dataset.yeni })));
    grafikCiz();
  }
  function grafikCiz() {
    const k = ic.querySelector('[data-grafik]');
    if (grafik && k && k.clientWidth) cizgi(k, grafik.pts, grafik.ops);
  }
  let enSon = 0;
  new ResizeObserver(() => { if (ic.clientWidth && ic.clientWidth !== enSon) { enSon = ic.clientWidth; grafikCiz(); } }).observe(ic);

  const bosHtml = (tur, baslik, metin) => `<div class="dn-bos"><span class="tile t-violet w-16 h-16 mx-auto mb-3">${icon('chart-line', 'w-8 h-8')}</span><h3>${baslik}</h3><p>${metin}</p><button type="button" class="btn btn-primary" data-yeni="${tur}">${icon('plus', 'w-5 h-5', 2.6)}Deneme ekle</button></div>`;
  const cips = (list, sec, attr, etiket) => `<div class="dn-cips" role="group" aria-label="${etiket}">${list.map(([k, ad, n]) => `<button type="button" class="dn-cip" ${attr}="${esc(k)}" aria-pressed="${k === sec}">${esc(ad)}${n ? ` <small>${n}</small>` : ''}</button>`).join('')}</div>`;

  function liste() {
    const genel = sekme === 'genel';
    const tum = hepsi.filter(d => (d.type === 'brans') === !genel);
    if (!tum.length) {
      ic.innerHTML = genel ? bosHtml('genel', 'İlk genel denemeni ekle', 'Doğru ve yanlış sayını gir, netini biz hesaplayalım. Denemelerin arttıkça gelişim grafiğin burada oluşacak.')
        : bosHtml('brans', 'İlk branş denemeni ekle', 'Tek dersten çözdüğün denemeler burada durur. Her dersin gelişimini ayrı ayrı görürsün.');
      return;
    }
    // Genel: sınav biçimi (TYT / AYT) · Branş: ders
    const grup = d => genel ? d.format : d.ders[0]?.ad || 'Diğer';
    const say = new Map(); tum.forEach(d => say.set(grup(d), (say.get(grup(d)) || 0) + 1));
    const enSonGrup = grup(tum[tum.length - 1]);
    if (genel) { if (!say.has(bicim)) bicim = enSonGrup; } else if (!say.has(brans)) brans = enSonGrup;
    const sec = genel ? bicim : brans;
    const list = tum.filter(d => grup(d) === sec);

    const dersler = genel ? [...new Set(list.flatMap(d => d.ders.map(x => x.ad)))] : [];
    if (genelDers && !dersler.includes(genelDers)) genelDers = null;
    const deger = d => genel && genelDers ? d.ders.find(x => x.ad === genelDers) : { net: d.net, soru: d.ders.reduce((a, x) => a + x.soru, 0), dogru: d.ders.reduce((a, x) => a + x.dogru, 0), yanlis: d.ders.reduce((a, x) => a + x.yanlis, 0), bos: d.ders.reduce((a, x) => a + x.bos, 0) };
    const seri = list.map(d => ({ d, v: deger(d) })).filter(p => p.v);
    const ds = seri.map(p => p.v.net), son = ds[ds.length - 1], fark = ds.length > 1 ? yuvarla(son - ds[ds.length - 2]) : null;
    const iyi = seri.reduce((a, p) => p.v.net > a.v.net ? p : a, seri[0]);
    const son5 = ds.slice(-5);
    const hk = `${sekme}|${sec}|${genel && genelDers || ''}`, hedef = Number.isFinite(hedefler[hk]) ? hedefler[hk] : null;
    const tavan = Math.max(...seri.map(p => p.v.soru));
    const kutu = (renk, ik, t, b, a) => `<span class="tile ${renk}">${icon(ik, 'w-5 h-5')}</span><span class="min-w-0"><span class="t">${t}</span><b>${b}</b><span class="a">${a}</span></span>`;
    const grafikAd = genel ? (genelDers || 'Toplam') : sec;

    ic.innerHTML = `
      ${say.size > 1 || !genel ? `<div class="mb-4">${cips([...say].map(([k, n]) => [k, genel ? bicimAd(k) : k, n]), sec, 'data-grup', genel ? 'Sınav türü' : 'Ders')}</div>` : ''}
      <div class="dn-kutular">
        <div class="dn-kutu">${kutu('t-violet', 'clipboard-check', 'Son net', fmt(son), fark == null ? kisaTarih(list[list.length - 1].date) : fark > 0 ? `▲ ${fmt(fark)} net arttı` : fark < 0 ? `▼ ${fmt(-fark)} net düştü` : 'Öncekiyle aynı')}</div>
        <div class="dn-kutu">${kutu('t-sun', 'trophy', 'En yüksek', fmt(iyi.v.net), esc(iyi.d.title))}</div>
        <div class="dn-kutu">${kutu('t-sky', 'layers', 'Ortalama', fmt1(ort(son5)), ds.length > 5 ? 'son 5 deneme' : `${ds.length} deneme`)}</div>
        <button type="button" class="dn-kutu" data-hedef>${kutu('t-mint', 'target', 'Hedefim', hedef == null ? '–' : fmt(hedef), hedef == null ? 'Hedef koymak için dokun' : son >= hedef ? 'Hedefine ulaştın!' : `${fmt(yuvarla(hedef - son))} net kaldı`)}</button>
      </div>
      <section class="dn-kart" aria-label="Net gelişimi">
        <h3>${esc(grafikAd)} net gelişimi</h3>
        <p class="alt">${ds.length > 1 ? 'Noktaların üstüne gelince ya da dokununca denemenin ayrıntısı çıkar.' : 'Bir deneme daha ekleyince gelişim çizgin oluşacak.'}</p>
        ${genel && dersler.length > 1 ? `<div class="mt-3">${cips([['', 'Toplam'], ...dersler.map(x => [x, x])], genelDers || '', 'data-gders', 'Grafikte gösterilecek ders')}</div>` : ''}
        <div class="dn-grafik" data-grafik></div>
      </section>
      <h3 class="sec-title !text-lg mb-2.5 mt-6"><b>Deneme</b> <span>listesi</span></h3>
      <div class="grid gap-2.5">${[...list].reverse().map(satir).join('')}</div>`;
    grafik = { pts: seri.map(p => ({ deger: p.v.net, baslik: p.d.title, tarih: p.d.date, alt: `${p.v.dogru} doğru, ${p.v.yanlis} yanlış${p.v.soru ? `, ${p.v.bos} boş` : ''}` })), ops: { hedef, tavan, ad: `${grafikAd} net gelişimi` } };

    ic.querySelectorAll('[data-grup]').forEach(b => b.addEventListener('click', () => { if (genel) bicim = b.dataset.grup; else brans = b.dataset.grup; ciz(); }));
    ic.querySelectorAll('[data-gders]').forEach(b => b.addEventListener('click', () => {
      genelDers = b.dataset.gders || null;
      const sol = b.parentElement.scrollLeft; ciz(); const yeni = ic.querySelector('[data-gders]'); if (yeni) yeni.parentElement.scrollLeft = sol;
    }));
    ic.querySelector('[data-hedef]').addEventListener('click', () => hedefAc(hk, grafikAd, hedef, tavan));
    ic.querySelectorAll('details[data-id]').forEach(el => el.addEventListener('toggle', () => el.open ? acik.add(el.dataset.id) : acik.delete(el.dataset.id)));
    ic.querySelectorAll('[data-duzenle]').forEach(b => b.addEventListener('click', () => formAc({ kayit: hepsi.find(d => d.id === b.dataset.duzenle) })));
    ic.querySelectorAll('[data-sil]').forEach(b => b.addEventListener('click', async () => {
      const d = hepsi.find(x => x.id === b.dataset.sil);
      if (!d || !(await onay({ baslik: 'Deneme silinsin mi?', metin: `"${d.title}" listenden ve grafiğinden kalıcı olarak silinecek.`, evet: 'Sil', ikon: 'trash', ton: 'red' }))) return;
      try { await deleteDoc(doc(db, 'denemeler', d.id)); } catch (e) { console.error(e); window.toast?.error('Deneme silinemedi. Tekrar dene.'); }
    }));
  }

  function satir(d) {
    const t = tarihOf(d.date), top = k => d.ders.reduce((a, x) => a + x[k], 0);
    const kon = (d.konular || []).map(id => matKonular.find(k => k.id === id)).filter(Boolean);
    return `<details class="dn-satir" data-id="${esc(d.id)}" ${acik.has(d.id) ? 'open' : ''}>
      <summary><span class="dn-gun"><b>${t.getDate()}</b><small>${t.toLocaleDateString('tr-TR', { month: 'short' })}</small></span>
        <span class="min-w-0 flex-1"><b class="block text-sm font-extrabold text-ink truncate">${esc(d.title)}</b><span class="block text-xs font-bold" style="color:#6B6888">${top('dogru')} doğru, ${top('yanlis')} yanlış${top('soru') ? `, ${top('bos')} boş` : ''}</span></span>
        <span class="dn-net">${fmt(d.net)}<small>net</small></span><span class="ok">${icon('chevron-right', 'w-5 h-5', 2.4)}</span></summary>
      <div class="px-4 pb-4">
        <table class="dn-tablo"><thead><tr><th scope="col">Ders</th><th scope="col">Doğru</th><th scope="col">Yanlış</th><th scope="col">Boş</th><th scope="col">Net</th></tr></thead>
        <tbody>${d.ders.map(x => `<tr><td>${esc(x.ad)}</td><td>${x.dogru}</td><td>${x.yanlis}</td><td>${x.soru ? x.bos : '–'}</td><td>${fmt(x.net)}</td></tr>`).join('')}</tbody></table>
        ${kon.length ? `<p class="text-xs font-bold mt-3" style="color:#6B6888">Zorlandığın konular: ${kon.map(k => esc(k.ad)).join(', ')}</p>` : ''}
        ${d.created_by === 'ogrenci' ? `<div class="flex justify-end gap-2 mt-3"><button type="button" class="btn !py-2 !px-3.5 text-sm bg-[#FFE9E4] text-[#B3331F]" data-sil="${esc(d.id)}">${icon('trash', 'w-4 h-4')}Sil</button><button type="button" class="btn btn-ghost !py-2 !px-3.5 text-sm" data-duzenle="${esc(d.id)}">${icon('pencil', 'w-4 h-4')}Düzenle</button></div>`
          : '<p class="text-xs font-bold mt-3" style="color:#6B6888">Bu denemeyi Ömer Hoca ekledi.</p>'}
      </div></details>`;
  }

  // ------------------------------------------------ analiz
  function analiz() {
    const net = `<section class="dn-kart"><h3>Net hesapla</h3><p class="alt">Bu sınavda ${ayar.ceza} yanlış 1 doğruyu götürür.</p>
      <div class="dn-hesap"><label>Doğru<input class="field" type="number" min="0" inputmode="numeric" data-hd placeholder="0"></label><label>Yanlış<input class="field" type="number" min="0" inputmode="numeric" data-hy placeholder="0"></label><label>Net<output data-hn>0</output></label></div></section>`;
    const hesapBagla = () => {
      const [a, b, o] = ['[data-hd]', '[data-hy]', '[data-hn]'].map(q => ic.querySelector(q));
      const h = () => { o.textContent = fmt(Math.max(0, +a.value || 0) - Math.max(0, +b.value || 0) / ayar.ceza); };
      a.addEventListener('input', h); b.addEventListener('input', h);
    };
    if (!hepsi.length) {
      ic.innerHTML = `${bosHtml('genel', 'Analiz için deneme gerekiyor', 'İlk denemeni ekleyince güçlü derslerin, eksiklerin ve net kayıpların burada görünecek.')}<div class="mt-4">${net}</div>`;
      hesapBagla(); return;
    }
    // Her dersin genel ve branş denemelerindeki bütün sonuçları, tarih sırasıyla
    const m = new Map();
    hepsi.forEach(d => d.ders.forEach(x => { if (x.soru) { if (!m.has(x.ad)) m.set(x.ad, []); m.get(x.ad).push(x); } }));
    const yuzde = x => Math.max(0, x.net / x.soru * 100);
    const dersler = [...m].map(([ad, l]) => {
      const s = l.slice(-5), n = Math.min(3, Math.floor(l.length / 2));
      return {
        ad, n: s.length, basari: ort(s.map(yuzde)),
        fark: n ? ort(l.slice(-n).map(yuzde)) - ort(l.slice(-2 * n, -n).map(yuzde)) : null,
        dogru: ort(s.map(x => x.dogru)), yanlis: ort(s.map(x => x.yanlis)), bos: ort(s.map(x => x.bos)),
        kYanlis: ort(s.map(x => x.yanlis * (1 + 1 / x.ceza))), kBos: ort(s.map(x => x.bos)),
      };
    }).sort((a, b) => b.basari - a.basari);
    const guclu = dersler[0];
    const artan = dersler.filter(d => d.fark != null && Math.round(d.fark) > 0).sort((a, b) => b.fark - a.fark)[0];
    const kayip = [...dersler].sort((a, b) => (b.kYanlis + b.kBos) - (a.kYanlis + a.kBos))[0];
    const say = new Map(); hepsi.slice(-10).forEach(d => new Set(d.konular || []).forEach(id => say.set(id, (say.get(id) || 0) + 1)));
    const konular = [...say].map(([id, n]) => ({ k: matKonular.find(x => x.id === id), n })).filter(x => x.k).sort((a, b) => b.n - a.n).slice(0, 6);
    const kYan = dersler.reduce((a, d) => a + d.kYanlis, 0), kBos = dersler.reduce((a, d) => a + d.kBos, 0);

    ic.innerHTML = `
      ${dersler.length ? `<div class="dn-ozet">
        <div class="t-mint" style="background:var(--mint-50)"><span>${icon('award', 'w-4 h-4')}En güçlü dersin</span><b>${esc(guclu.ad)}</b><p>Soruların %${Math.round(guclu.basari)} kadarını nete çeviriyorsun.</p></div>
        <div style="background:var(--sky-50)"><span>${icon('trending-up', 'w-4 h-4')}En çok gelişen</span>${artan ? `<b>${esc(artan.ad)}</b><p>Başarın önceki denemelerine göre ${Math.round(artan.fark)} puan arttı.</p>` : `<b>Henüz belli değil</b><p>${dersler.some(d => d.fark != null) ? 'Son denemelerde yükselen ders yok. Düzenli tekrar farkı kapatır.' : 'Karşılaştırmak için aynı dersten en az iki deneme gerekiyor.'}</p>`}</div>
        <div style="background:var(--coral-50)"><span>${icon('target', 'w-4 h-4')}Önceliğin</span><b>${esc(kayip.ad)}</b><p>${kayip.kYanlis + kayip.kBos < .05 ? 'Bu derste net kaybın yok, böyle devam!' : `En çok net burada gidiyor: deneme başına ortalama ${fmt1(kayip.kYanlis + kayip.kBos)} net.`}</p></div>
      </div>
      <div class="dn-iki">
        <section class="dn-kart"><h3>Ders başarın</h3><p class="alt">Netin soru sayısına oranı, dersin son 5 denemesinin ortalaması. Oklar önceki denemelere göre değişimi gösterir.</p>
          ${dersler.map(d => `<div class="dn-bar"><div class="b">${esc(d.ad)}<span>${d.fark != null && Math.round(d.fark) ? `${d.fark > 0 ? '▲' : '▼'} ${Math.abs(Math.round(d.fark))} puan · ` : ''}%${Math.round(d.basari)}</span></div><div class="r"><i style="width:${Math.min(100, d.basari).toFixed(1)}%;background:#FFC629"></i></div></div>`).join('')}
        </section>
        <section class="dn-kart"><h3>Sorular nereye gidiyor?</h3><p class="alt">Deneme başına ortalama doğru, yanlış ve boş sayın.</p>
          <div class="dn-ac"><span><i style="background:${RENK.dogru}"></i>Doğru</span><span><i style="background:${RENK.yanlis}"></i>Yanlış</span><span><i style="background:${RENK.bos}"></i>Boş</span></div>
          ${dersler.map(d => `<div class="dn-bar"><div class="b">${esc(d.ad)}<span>${fmt1(d.dogru)} D · ${fmt1(d.yanlis)} Y · ${fmt1(d.bos)} B</span></div><div class="r uc">${['dogru', 'yanlis', 'bos'].map(k => d[k] > 0 ? `<i style="flex:${d[k]} 0 0;background:${RENK[k]}"></i>` : '').join('')}</div></div>`).join('')}
          ${kYan + kBos > .05 ? `<p class="alt mt-4" style="color:var(--ink)">${kYan >= kBos ? '<b>Yanlışlar boşlardan daha çok net götürüyor.</b> Yanlışlarına dönüp ayır: konuyu mu bilmiyordun, dikkatinden mi kaçtı?' : '<b>Boşlar yanlışlardan daha çok net götürüyor.</b> Boş kalanlar süreden mi, konudan mı? Süre içinse tur tekniğini dene: önce kolay sorular, sonra kalanlar.'}</p>` : ''}
        </section>
      </div>` : ''}
      <div class="dn-iki">
        ${matKonular.length ? `<section class="dn-kart"><h3>Matematikte zorlandığın konular</h3><p class="alt">Son 10 denemende işaretlediğin konular, en sık olandan başlayarak.</p>
          <div class="mt-2">${konular.length ? konular.map(({ k, n }) => `<div class="dn-konu"><span class="dn-kod">${esc(k.kod)}</span><span class="min-w-0 flex-1"><b>${esc(k.ad)}</b><small>${n} denemede</small></span><button type="button" class="btn btn-ghost !py-2 !px-3 text-xs" data-konu="${esc(k.id)}">${icon('play', 'w-3.5 h-3.5', 2.6)}Konuya git</button></div>`).join('') : '<p class="text-sm font-bold py-3" style="color:#6B6888">Henüz konu işaretlemedin. Deneme eklerken ya da düzenlerken "Matematikte zorlandığın konular" bölümünden seçebilirsin.</p>'}</div></section>` : ''}
        ${net}
      </div>`;
    hesapBagla();
    ic.querySelectorAll('[data-konu]').forEach(b => b.addEventListener('click', () => onKonu?.(b.dataset.konu)));
  }

  // ------------------------------------------------ pencereler
  function pencere(html, etiket) {
    const d = document.createElement('dialog');
    d.className = 'dn-d'; d.setAttribute('aria-label', etiket); d.innerHTML = html;
    document.body.appendChild(d);
    d.addEventListener('close', () => d.remove());
    d.querySelectorAll('[data-kapat]').forEach(b => b.addEventListener('click', () => d.close()));
    d.showModal();
    return d;
  }
  const basHtml = t => `<div class="bas"><h2>${t}</h2><button type="button" class="icon-btn !w-10 !h-10 bg-[#FAF4E6] text-ink" data-kapat aria-label="Kapat">${icon('x', 'w-5 h-5', 2.4)}</button></div>`;

  function hedefAc(anahtar, ad, simdi, tavan) {
    const d = pencere(`<form class="dn-f">${basHtml('Hedef netim')}<div class="govde"><label class="l" for="dn-hedef">${esc(ad)} için hedefin${tavan ? ` (en fazla ${tavan})` : ''}</label><input id="dn-hedef" class="field mt-1" type="number" inputmode="decimal" min="1" step="0.25" ${tavan ? `max="${tavan}"` : ''} value="${simdi ?? ''}"><p class="text-xs font-bold mt-2" style="color:#6B6888">Hedefin grafikte kesikli çizgiyle görünür ve bu cihazda saklanır.</p></div>
      <div class="son justify-end">${simdi != null ? '<button type="button" class="btn btn-ghost" data-kaldir>Hedefi kaldır</button>' : ''}<button class="btn btn-primary">Kaydet</button></div></form>`, 'Hedef netim');
    d.style.width = 'min(420px, calc(100vw - 1rem))';
    const bitir = v => { if (v == null) delete hedefler[anahtar]; else hedefler[anahtar] = v; try { localStorage.setItem(HK, JSON.stringify(hedefler)); } catch { /* yok say */ } d.close(); ciz(); };
    d.querySelector('[data-kaldir]')?.addEventListener('click', () => bitir(null));
    d.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const v = parseFloat(d.querySelector('input').value); if (v > 0) bitir(v); });
  }

  function formAc({ tur, kayit } = {}) {
    const bransDersler = [...new Map(ayar.bicimler.flatMap(b => BICIM[b].dersler).map(x => [x.ad, x])).values()];
    const f = {
      tur: kayit?.type || tur || (sekme === 'brans' ? 'brans' : 'genel'),
      bicim: kayit?.type === 'genel' ? kayit.format : (ayar.bicimler.includes(bicim) ? bicim : ayar.bicimler[0]),
      ders: kayit?.type === 'brans' ? kayit.ders[0]?.ad : (bransDersler.some(x => x.ad === brans) ? brans : bransDersler.find(x => matMi(x.ad)).ad),
      konular: new Set(kayit?.konular || []), deger: {},
    };
    kayit?.ders.forEach(x => { f.deger[`${f.tur}|${x.ad}`] = { s: x.soru || '', d: x.dogru, y: x.yanlis }; });
    const satirlar = () => {
      const l = f.tur === 'genel' ? [...(BICIM[f.bicim]?.dersler || [])] : [bransDersler.find(x => x.ad === f.ders) || D(f.ders, 20)];
      if (kayit && f.tur === 'genel' && f.bicim === kayit.format) kayit.ders.forEach(x => { if (!l.some(y => y.ad === x.ad)) l.push(D(x.ad, x.soru)); });
      return l;
    };
    const deger = x => f.deger[`${f.tur}|${x.ad}`] ||= { s: x.soru, d: '', y: '' };
    const bugun = isoOf(new Date());
    const d = pencere(`<form class="dn-f" novalidate>${basHtml(kayit ? 'Denemeyi düzenle' : 'Deneme ekle')}
      <div class="govde">
        ${kayit ? '' : `<div class="dn-seg" role="group" aria-label="Deneme türü"><button type="button" data-tur="genel">Genel deneme</button><button type="button" data-tur="brans">Branş denemesi</button></div>`}
        <div data-tercih class="mt-3 empty:hidden"></div>
        <div class="cift"><label class="l">Deneme adı<input class="field" data-ad maxlength="60" autocomplete="off" value="${esc(kayit?.title || '')}"></label><label class="l">Tarih<input class="field" type="date" data-tarih max="${bugun}" value="${esc(kayit?.date || bugun)}"></label></div>
        <div data-tablo></div>
        <div data-konular></div>
        <p class="dn-hata" role="alert" data-hata hidden></p>
      </div>
      <div class="son"><div class="tn">Toplam net<b data-top>0</b></div><button class="btn btn-primary" data-kaydet>${kayit ? 'Güncelle' : 'Kaydet'}</button></div></form>`, kayit ? 'Denemeyi düzenle' : 'Deneme ekle');
    const $ = q => d.querySelector(q);
    const otoAd = () => {
      const n = hepsi.filter(x => x.type === f.tur && (f.tur === 'genel' ? x.format === f.bicim : x.ders[0]?.ad === f.ders)).length + 1;
      const ad = f.tur === 'genel' ? bicimAd(f.bicim) : f.ders;
      return `${ad} ${ad === 'Genel' ? 'deneme' : 'denemesi'} ${n}`;
    };
    const oku = x => { const v = deger(x), t = k => Math.max(0, parseInt(v[k], 10) || 0); return { ad: x.ad, girildi: v.d !== '' || v.y !== '', soru: t('s'), dogru: t('d'), yanlis: t('y'), net: yuvarla(t('d') - t('y') / ayar.ceza) }; };
    const hesap = () => {
      let top = 0;
      satirlar().forEach((x, i) => {
        const o = oku(x), el = $(`[data-r="${i}"]`); top += o.net;
        el.querySelector('output').textContent = o.girildi ? fmt(o.net) : '–';
        el.querySelector('[data-b]').textContent = !o.girildi ? '' : o.dogru + o.yanlis > o.soru ? '· soru sayısını aştı' : `· ${o.soru - o.dogru - o.yanlis} boş`;
        el.classList.toggle('hata', o.dogru + o.yanlis > o.soru);
      });
      $('[data-top]').textContent = fmt(top);
    };
    const kur = () => {
      d.querySelectorAll('[data-tur]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tur === f.tur));
      $('[data-tercih]').innerHTML = kayit ? '' : f.tur === 'genel' ? (ayar.bicimler.length > 1 ? cips(ayar.bicimler.map(k => [k, bicimAd(k)]), f.bicim, 'data-bicim', 'Sınav türü') : '') : cips(bransDersler.map(x => [x.ad, x.ad]), f.ders, 'data-ders', 'Ders');
      $('[data-ad]').placeholder = otoAd();
      const rows = satirlar();
      $('[data-tablo]').innerHTML = `<div class="dn-g h" aria-hidden="true"><span>Ders</span><span>Doğru</span><span>Yanlış</span><span>Net</span></div>
        ${rows.map((x, i) => { const v = deger(x); return `<div class="dn-g" data-r="${i}"><div class="min-w-0"><b>${esc(x.ad)}</b><span class="sr"><input type="number" inputmode="numeric" min="1" max="200" data-k="s" value="${esc(v.s)}" aria-label="${esc(x.ad)} soru sayısı"> soru <span data-b></span></span></div><input type="number" inputmode="numeric" min="0" data-k="d" value="${esc(v.d)}" placeholder="0" aria-label="${esc(x.ad)} doğru"><input type="number" inputmode="numeric" min="0" data-k="y" value="${esc(v.y)}" placeholder="0" aria-label="${esc(x.ad)} yanlış"><output>–</output></div>`; }).join('')}
        ${rows.length > 1 ? '<p class="text-xs font-bold mt-1" style="color:#6B6888">Denemede olmayan dersi boş bırak. Soru sayısı farklıysa üstüne dokunup değiştir.</p>' : ''}`;
      const mat = matKonular.length && rows.some(x => matMi(x.ad));
      $('[data-konular]').innerHTML = mat ? `<details class="dn-kp" ${f.konular.size ? 'open' : ''}><summary>Matematikte zorlandığın konular <span data-ks style="color:#6B6888"></span></summary><div class="ic">${sinifDersleri(me.grade).flatMap(x => x.uniteler).map(u => `<h4>${esc(u.unite)}</h4>${u.konular.map(k => `<button type="button" class="dn-cip" data-kid="${esc(k.id)}" aria-pressed="${f.konular.has(k.id)}">${esc(k.ad)}</button>`).join('')}`).join('')}</div></details>` : '';
      konuSay(); hesap();
    };
    const konuSay = () => { const el = $('[data-ks]'); if (el) el.textContent = f.konular.size ? `(${f.konular.size} seçili)` : '(isteğe bağlı)'; };
    d.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.tur) { f.tur = b.dataset.tur; kur(); }
      else if (b.dataset.bicim) { f.bicim = b.dataset.bicim; kur(); }
      else if (b.dataset.ders) { f.ders = b.dataset.ders; const s = b.parentElement.scrollLeft; kur(); $('[data-ders]').parentElement.scrollLeft = s; }
      else if (b.dataset.kid) { const k = b.dataset.kid, on = !f.konular.has(k); on ? f.konular.add(k) : f.konular.delete(k); b.setAttribute('aria-pressed', on); konuSay(); }
    });
    $('[data-tablo]').addEventListener('input', e => {
      const r = e.target.closest('[data-r]'); if (!r) return;
      deger(satirlar()[+r.dataset.r])[e.target.dataset.k] = e.target.value; hesap();
    });
    const hataYaz = m => { const el = $('[data-hata]'); el.textContent = m || ''; el.hidden = !m; if (m) el.scrollIntoView({ block: 'nearest' }); };
    $('form').addEventListener('submit', async e => {
      e.preventDefault(); hataYaz('');
      const rows = satirlar().map(oku).filter(x => x.girildi);
      const tarih = $('[data-tarih]').value;
      if (!rows.length) return hataYaz('En az bir dersin doğru ve yanlış sayısını gir.');
      const asan = rows.find(x => x.dogru + x.yanlis > x.soru);
      if (asan) return hataYaz(`${asan.ad}: doğru ve yanlış toplamı soru sayısını (${asan.soru}) geçemez.`);
      if (!tarih) return hataYaz('Denemenin tarihini seç.');
      if (tarih > bugun) return hataYaz('Tarih bugünden sonra olamaz.');
      const veri = {
        student_email: me.email, created_by: 'ogrenci', type: f.tur, format: f.tur === 'genel' ? f.bicim : 'BRANS', penalty: ayar.ceza,
        title: $('[data-ad]').value.trim() || (kayit?.title ?? otoAd()), date: tarih,
        subjects: rows.map(x => ({ name: x.ad, soru: x.soru, dogru: x.dogru, yanlis: x.yanlis, bos: x.soru - x.dogru - x.yanlis, net: x.net })),
        total_dogru: rows.reduce((a, x) => a + x.dogru, 0), total_yanlis: rows.reduce((a, x) => a + x.yanlis, 0), total_net: yuvarla(rows.reduce((a, x) => a + x.net, 0)),
        konular: rows.some(x => matMi(x.ad)) ? [...f.konular] : [],
        createdAt: kayit?.createdAt || serverTimestamp(),
      };
      const btn = $('[data-kaydet]'); btn.disabled = true; btn.textContent = 'Kaydediliyor...';
      try {
        if (kayit) {
          const w = writeBatch(db), yeni = doc(col);
          w.delete(doc(db, 'denemeler', kayit.id)); w.set(yeni, veri); await w.commit();
          if (acik.delete(kayit.id)) acik.add(yeni.id);
        } else await addDoc(col, veri);
        sekme = f.tur; if (f.tur === 'genel') bicim = f.bicim; else brans = f.ders;
        d.close(); ciz();
        window.toast?.success(kayit ? 'Deneme güncellendi' : `Deneme kaydedildi: ${fmt(veri.total_net)} net`);
      } catch (err) {
        console.error(err); btn.disabled = false; btn.textContent = kayit ? 'Güncelle' : 'Kaydet';
        hataYaz('Kaydedilemedi. İnternetini kontrol edip tekrar dene.');
      }
    });
    kur();
  }

  ciz();
  return { refresh: grafikCiz };
}
