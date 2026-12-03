// Sitede test çözme: ortak yardımcılar.
//  - PDF'i site üzerinden açar (/api/pdf, Drive aktarımı)
//  - PDF metninden soru numaralarını bulup her sorunun sayfadaki alanını çıkarır
//    (tek ve iki sütunlu sayfalar), şık sayısını tahmin eder
//  - "Cevap anahtarı" sayfasını ya da ayrı cevap anahtarı PDF'ini okur
//  - Toplu yapıştırılan cevap anahtarını çözer ("ABCD...", "1-A 2-C", "3) 12")
// Taranmış (resim) PDF'lerde metin olmadığı için soru alanı bulunamaz; o zaman soru sayısı
// cevap anahtarından gelir ve öğrenci sayfayı iki kez dokunarak büyütür.

const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs';
const WORKER = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';
let pdfjsP = null;
export function pdfjs() {
  pdfjsP ||= import(PDFJS).then(m => { m.GlobalWorkerOptions.workerSrc = WORKER; return m; });
  return pdfjsP;
}

export async function pdfAc(driveId, token) {
  const lib = await pdfjs();
  const r = await fetch(`/api/pdf?id=${encodeURIComponent(driveId)}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    throw new Error(j.message || 'PDF yüklenemedi.');
  }
  const data = new Uint8Array(await r.arrayBuffer());
  return lib.getDocument({ data }).promise;
}

// ------------------------------------------------------------------
// Cevap biçimleri
// ------------------------------------------------------------------
export const HARFLER = ['A', 'B', 'C', 'D', 'E'];
export const sikli = v => /^[A-E]$/.test(String(v || ''));
export function cevapNormal(v) {
  return String(v ?? '').trim().toLocaleLowerCase('tr-TR')
    .replace(/\s+/g, '').replace(/,/g, '.').replace(/−/g, '-').replace(/[×x·]/g, '*').replace(/^\+/, '');
}
export function dogruMu(verilen, anahtar) {
  if (!anahtar || verilen == null || verilen === '') return null;
  if (sikli(anahtar)) return String(verilen).toUpperCase() === anahtar;
  const a = cevapNormal(anahtar).split('|'), v = cevapNormal(verilen);
  return a.some(x => x === v || (!isNaN(+x) && !isNaN(+v) && Math.abs(+x - +v) < 1e-9));
}

// Toplu yapıştırılan anahtar -> ['A', 'C', '12', ...] (sıra = soru numarası)
export function anahtarCoz(metin) {
  const t = String(metin || '').replace(/\r/g, '');
  if (!t.trim()) return [];
  const out = [];
  const koy = (n, v) => { if (n >= 1 && n <= 300 && v !== '') out[n - 1] = sikli(v.toUpperCase()) ? v.toUpperCase() : v; };
  // 1) Numaralı ve ayraçlı: "1. A  2) C  3- 12  4: x=3"
  let say = 0;
  for (const parca of t.split(/[\n;]+/)) {
    const re = /(?:^|[\s,])(\d{1,3})\s*[.)\-:=](?!\d)\s*/g;
    const m = [...parca.matchAll(re)];
    m.forEach((x, i) => {
      const bas = x.index + x[0].length, son = i + 1 < m.length ? m[i + 1].index : parca.length;
      const v = parca.slice(bas, son).trim().replace(/[,]$/, '').trim();
      if (v) { koy(Number(x[1]), v); say++; }
    });
  }
  if (say >= 2) return [...out].map(v => v ?? '');
  // 2) Numaralı, ayraçsız: "1A 2C 3B" ya da "1 A\n2 C"
  const m2 = [...t.matchAll(/(\d{1,3})\s*([A-Ea-e])(?![A-Za-zçğıöşüÇĞİÖŞÜ])/g)];
  if (m2.length >= 2) { m2.forEach(x => koy(Number(x[1]), x[2])); return [...out].map(v => v ?? ''); }
  // 3) Sadece harfler: "ABCDA BCDAB"
  const harf = t.toUpperCase().replace(/[^A-E]/g, '');
  return harf.split('');
}
export const anahtarYaz = arr => (arr || []).map((v, i) => `${i + 1}${sikli(v) ? '' : ')'} ${v || '-'}`).join('  ').replace(/(\d+) ([A-E])/g, '$1$2');

// ------------------------------------------------------------------
// Soru alanlarını bulma
// ------------------------------------------------------------------
const ANAHTAR_SAYFA = /cevap\s*anahtar|cevaplar\s*$/i;

// Sayfa metnini satır parçalarına ayır (aynı satırda büyük boşluk = ayrı parça, iki sütun için)
function parcalar(items, H) {
  const it = items.filter(i => i.str && i.str.trim()).map(i => {
    const h = Math.abs(i.transform[3]) || i.height || 10;
    return { s: i.str, x: i.transform[4], top: H - i.transform[5] - h, h, w: i.width || i.str.length * h * .5 };
  }).sort((a, b) => a.top - b.top || a.x - b.x);
  const satirlar = [];
  for (const i of it) {
    const s = satirlar.find(l => Math.abs(l.top - i.top) < Math.min(l.h, i.h) * .55);
    if (s) { s.items.push(i); s.h = Math.max(s.h, i.h); } else satirlar.push({ top: i.top, h: i.h, items: [i] });
  }
  const out = [];
  for (const l of satirlar) {
    l.items.sort((a, b) => a.x - b.x);
    let cur = null;
    for (const i of l.items) {
      if (cur && i.x - (cur.x2) < Math.max(cur.h, i.h) * 2.6) { cur.s += (i.x - cur.x2 > i.h * .2 ? ' ' : '') + i.s; cur.x2 = i.x + i.w; cur.h = Math.max(cur.h, i.h); }
      else { cur = { s: i.s, x: i.x, x2: i.x + i.w, top: l.top, h: i.h }; out.push(cur); }
    }
  }
  return out;
}

export async function sorulariBul(pdf, { maxSayfa = 60 } = {}) {
  const sayfalar = [];
  let anahtarMetin = '';
  for (let p = 1; p <= Math.min(pdf.numPages, maxSayfa); p++) {
    const page = await pdf.getPage(p);
    const vp = page.getViewport({ scale: 1 });
    const tc = await page.getTextContent();
    const ps = parcalar(tc.items, vp.height);
    const tum = ps.map(x => x.s).join(' ');
    const anahtarSayfa = ps.slice(0, 6).some(x => ANAHTAR_SAYFA.test(x.s)) || /cevap\s*anahtar/i.test(tum) && ps.length < 160 && /(\d{1,3})\s*[.)\-]?\s*[A-E]\b.*(\d{1,3})\s*[.)\-]?\s*[A-E]\b/.test(tum) && p === pdf.numPages;
    if (anahtarSayfa) { anahtarMetin += '\n' + ps.map(x => x.s).join('\n'); continue; }
    sayfalar.push({ p, W: vp.width, H: vp.height, ps });
  }

  // Adaylar: satır başında "5." "5)" "Soru 5"; olmazsa "1. SORU" / "SORU" başlıkları (sırayla numaralanır)
  const sf = p => sayfalar.find(s => s.p === p);
  function adayTopla(bul) {
    const aday = [];
    for (const s of sayfalar) {
      for (const x of s.ps) {
        const n = bul(x.s);
        if (n != null) aday.push({ n, p: s.p, x: x.x / s.W, top: x.top / s.H, h: x.h / s.H });
      }
      // İki sütun mu? (sağ yarıda da satır başı numarası varsa)
      const sol = aday.filter(a => a.p === s.p && a.x < .32), sag = aday.filter(a => a.p === s.p && a.x > .44 && a.x < .78);
      s.ikiSutun = sol.length > 0 && sag.length > 0;
      s.orta = s.ikiSutun ? Math.min(...sag.map(a => a.x)) - .012 : 1;
    }
    aday.forEach(a => { const s = sf(a.p); a.col = s.ikiSutun && a.x >= s.orta - .005 ? 1 : 0; });
    return aday.sort((a, b) => a.p - b.p || a.col - b.col || a.top - b.top);
  }
  let aday = adayTopla(t => { const m = t.match(/^\s*(\d{1,3})\s*[.)](?!\d)/) || t.match(/^\s*soru\s*(\d{1,3})\b/i); return m ? Number(m[1]) : null; });

  // En uzun "n, n+1, n+2..." zinciri
  const L = aday.map(() => 1), prev = aday.map(() => -1);
  for (let i = 0; i < aday.length; i++) for (let j = 0; j < i; j++) {
    if (aday[i].n === aday[j].n + 1 && L[j] + 1 > L[i]) { L[i] = L[j] + 1; prev[i] = j; }
  }
  let best = -1;
  L.forEach((v, i) => { if (best < 0 || v > L[best] || (v === L[best] && aday[i].n < aday[best].n)) best = i; });
  let zincir = [];
  for (let i = best; i >= 0; i = prev[i]) zincir.unshift(aday[i]);
  if (zincir.length < 2) {
    // "1. SORU", "SORU 1", "S O R U" gibi başlıklar: numara okunamasa da sırayla say
    const baslik = adayTopla(t => /^\s*(?:\d{1,3}\s*[.)]?\s*)?S\s?O\s?R\s?U(?![a-zçğıöşü])/i.test(t) && t.replace(/\s/g, '').length < 14 ? 0 : null);
    if (baslik.length >= 2) zincir = baslik.map((a, k) => ({ ...a, n: k + 1 }));
    else adayTopla(t => { const m = t.match(/^\s*(\d{1,3})\s*[.)](?!\d)/) || t.match(/^\s*soru\s*(\d{1,3})\b/i); return m ? Number(m[1]) : null; });
  }
  const sorular = [];
  if (zincir.length >= 2 || (zincir.length === 1 && zincir[0].n === 1)) {
    zincir.forEach((a, k) => {
      const s = sf(a.p);
      const x0 = Math.max(0, a.x - .022);
      const x1 = s.ikiSutun ? (a.col === 0 ? s.orta - .006 : .985) : .985;
      const sonraki = zincir[k + 1];
      let y1;
      if (sonraki && sonraki.p === a.p && sonraki.col === a.col) y1 = sonraki.top - .008;
      else {
        // sütundaki son metnin altı
        const alt = s.ps.filter(x => x.top / s.H >= a.top - .002 && x.x / s.W >= x0 - .01 && x.x / s.W < x1).map(x => (x.top + x.h) / s.H);
        y1 = Math.min(.985, (alt.length ? Math.max(...alt) : a.top + .2) + .05);
      }
      const y0 = Math.max(0, a.top - .012);
      // şıklar
      const ic = s.ps.filter(x => x.top / s.H >= y0 && x.top / s.H <= y1 && x.x / s.W >= x0 - .01 && x.x / s.W <= x1);
      const harfler = new Set();
      const sk = {};   // şıkların sayfadaki yeri: { A: [x, y, h] } (işaretlemeyi şıkkın üstüne çizmek için)
      ic.forEach(x => {
        for (const m of x.s.matchAll(/(?:^|\s)([A-E])\s*\)/g)) {
          harfler.add(m[1]);
          if (sk[m[1]]) continue;
          const k = m.index + m[0].indexOf(m[1]);
          const cx = x.x + (x.x2 - x.x) * (k + .75) / Math.max(1, x.s.length);
          sk[m[1]] = [+(cx / s.W).toFixed(4), +((x.top + x.h * .55) / s.H).toFixed(4), +(x.h / s.H).toFixed(4)];
        }
      });
      const sik = harfler.has('E') ? 5 : (harfler.has('D') || harfler.size >= 3) ? 4 : harfler.size ? Math.max(3, harfler.size) : 0;
      sorular.push({ n: a.n, p: a.p, x0: +x0.toFixed(4), y0: +y0.toFixed(4), x1: +x1.toFixed(4), y1: +Math.max(y0 + .04, y1).toFixed(4), sik, ...(Object.keys(sk).length ? { sk } : {}), ...(ic.length ? { alt: +Math.min(y1, Math.max(...ic.map(x => (x.top + x.h) / s.H))).toFixed(4) } : {}) });
    });
  }
  const anahtar = anahtarMetin ? anahtarCoz(anahtarMetin) : [];
  const sikler = sorular.map(s => s.sik).filter(Boolean);
  const sik = sikler.includes(5) ? 5 : sikler.length ? 4 : (anahtar.some(v => v === 'E') ? 5 : 4);
  return { sorular, anahtar, sik, sayfa: pdf.numPages };
}

// Ayrı cevap anahtarı PDF'inden metni oku
export async function anahtarPdfden(pdf) {
  let t = '';
  for (let p = 1; p <= Math.min(pdf.numPages, 10); p++) {
    const page = await pdf.getPage(p);
    const vp = page.getViewport({ scale: 1 });
    const tc = await page.getTextContent();
    t += '\n' + parcalar(tc.items, vp.height).map(x => x.s).join('\n');
  }
  return anahtarCoz(t);
}
