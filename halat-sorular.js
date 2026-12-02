// Halat Çekme soruları: öğrencinin sınıfında, bugüne kadar işlenmiş konulardan üretilir.
// Kaynak 1: MEB yıllık planına göre ünite sırası (okulun kaçıncı haftasında başladığı).
// Kaynak 2: Ömer Hoca'nın o sınıf için tarihi bugüne kadar olan ders videoları (konu / başlık anahtar kelimeleri).
// Ünite haftaları yaklaşık değerlerdir; gerekirse aşağıdaki MUFREDAT tablosundan düzenlenebilir.

// ------------------------------------------------------------------
// Yardımcılar
// ------------------------------------------------------------------
const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
const pick = (R, arr) => arr[Math.floor(R() * arr.length)];
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const lcm = (a, b) => a / gcd(a, b) * b;
// Sayıyı Türkçe biçimde yaz: eksi işareti ve ondalık virgül
export function fmt(n) {
  if (typeof n === 'string') return n;
  const r = Math.round(n * 1000) / 1000;
  return (r < 0 ? '−' : '') + String(Math.abs(r)).replace('.', ',');
}
const neg = n => (n < 0 ? `(${fmt(n)})` : fmt(n));
function frac(p, q) {
  if (q < 0) { p = -p; q = -q; }
  const g = gcd(p, q); p /= g; q /= g;
  return q === 1 ? fmt(p) : `${p < 0 ? '−' : ''}${Math.abs(p)}/${q}`;
}
const fr = s => s.replace(/(−?)(\d+)\/(\d+)/g, '$1<span class="hl-fr"><i>$2</i><i>$3</i></span>');
// Seçenekler: doğru cevap + çeldiriciler (benzersiz, 4 adet, karışık)
function mk(R, q, a, cel) {
  const A = fmt(a);
  const set = new Set([A]);
  const list = typeof cel === 'function' ? cel() : cel;
  for (const c of list || []) { if (set.size >= 4) break; const s = fmt(c); if (s !== 'NaN') set.add(s); }
  if (typeof a === 'number') {
    const d = [1, -1, 2, -2, 10, -10, 5, -5, 3, -3, 4, -4];
    let guard = 0;
    while (set.size < 4 && guard++ < 60) set.add(fmt(a + pick(R, d) * (R() < .25 ? 2 : 1)));
  }
  let k = 2;
  while (set.size < 4) set.add(fmt((typeof a === 'number' ? a : 0) + k++ * 7));
  const ops = [...set].slice(0, 4);
  for (let i = ops.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [ops[i], ops[j]] = [ops[j], ops[i]]; }
  return { q, a: A, ops };
}
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const up = n => String(n).split('').map(c => SUP[c] ?? c).join('');
const YUZDE_EK = { 10: "'u", 20: "'si", 25: "'i", 30: "'u", 40: "'ı", 50: "'si", 60: "'ı", 75: "'i", 80: "'i", 5: "'i", 15: "'i" };
const ek = n => { // sayının sonuna gelen -in/-ün ... eki (hece uyumu, kaba)
  const s = String(Math.abs(n)); const l = s[s.length - 1];
  if (/0$/.test(s)) return s.endsWith('00') ? "'ün" : ({ 1: "'un", 2: "'nin", 3: "'un", 4: "'ın", 5: "'nin", 6: "'ın", 7: "'in", 8: "'in", 9: "'ın" }[s[s.length - 2]] || "'ın");
  return { 1: "'in", 2: "'nin", 3: "'ün", 4: "'ün", 5: "'in", 6: "'nın", 7: "'nin", 8: "'in", 9: "'un" }[l];
};

// ------------------------------------------------------------------
// Konu üreticileri: her biri (R) => { q, a, ops }
// ------------------------------------------------------------------
export const KONULAR = {
  dogal: ['Doğal Sayılarla İşlemler', R => {
    const t = ri(R, 0, 3);
    if (t === 0) { const a = ri(R, 120, 890), b = ri(R, 45, 99); return mk(R, `${a} + ${b}`, a + b); }
    if (t === 1) { const a = ri(R, 300, 950), b = ri(R, 45, 280); return mk(R, `${a} − ${b}`, a - b); }
    if (t === 2) { const a = ri(R, 12, 49), b = ri(R, 3, 9); return mk(R, `${a} × ${b}`, a * b); }
    const b = ri(R, 3, 9), k = ri(R, 12, 60); return mk(R, `${b * k} ÷ ${b}`, k);
  }],
  oncelik: ['İşlem Önceliği', R => {
    const a = ri(R, 2, 12), b = ri(R, 2, 9), c = ri(R, 2, 9), t = ri(R, 0, 2);
    if (t === 0) return mk(R, `${a} + ${b} × ${c}`, a + b * c, [(a + b) * c]);
    if (t === 1) return mk(R, `(${a} + ${b}) × ${c}`, (a + b) * c, [a + b * c]);
    return mk(R, `${a * c + b * c} ÷ ${c} − ${b}`, a, [a + 2 * b]);
  }],
  oruntu: ['Örüntüler', R => {
    const s = ri(R, 1, 9), d = ri(R, 2, 9);
    const seq = [0, 1, 2, 3].map(i => s + i * d);
    return mk(R, `${seq.join(', ')}, ?`, s + 4 * d, [s + 4 * d + 1, s + 5 * d]);
  }],
  kesir: ['Kesirler', R => {
    const t = ri(R, 0, 2), q = pick(R, [2, 3, 4, 5, 6, 8]), p = ri(R, 1, q - 1), k = ri(R, 2, 9);
    if (t === 0) return mk(R, `${q * k}${ek(q * k)} ${fr(`${p}/${q}`)} kadarı`, p * k, [q * k - p * k, k]);
    if (t === 1) { const n = ri(R, 2, 9); return mk(R, `${fr(`${p}/${q}`)} + ${fr(`${n}/${q}`)}`, frac(p + n, q), [frac(p + n, 2 * q), frac(p * n, q), frac(p + n + 1, q)]); }
    return mk(R, `${fr(`${p}/${q}`)} kesrinin ${k} katı`, frac(p * k, q), [frac(p * k, q * k), frac(p + k, q), frac(p, q * k)]);
  }],
  kesirIslem: ['Kesirlerle İşlemler', R => {
    const t = ri(R, 0, 2), a = ri(R, 1, 5), b = pick(R, [2, 3, 4, 5, 6]), c = ri(R, 1, 5), d = pick(R, [2, 3, 4, 5, 6]);
    if (t === 0) return mk(R, `${fr(`${a}/${b}`)} + ${fr(`${c}/${d}`)}`, frac(a * d + c * b, b * d), [frac(a + c, b + d), frac(a * d + c * b + 1, b * d), frac(a * c, b * d)]);
    if (t === 1) return mk(R, `${fr(`${a}/${b}`)} × ${fr(`${c}/${d}`)}`, frac(a * c, b * d), [frac(a * d, b * c), frac(a + c, b + d), frac(a * c + 1, b * d)]);
    return mk(R, `${fr(`${a}/${b}`)} ÷ ${fr(`${c}/${d}`)}`, frac(a * d, b * c), [frac(a * c, b * d), frac(b * c, a * d), frac(a * d + 1, b * c)]);
  }],
  ondalik: ['Ondalık Gösterim', R => {
    const t = ri(R, 0, 2);
    if (t === 0) { const a = ri(R, 11, 99) / 10, b = ri(R, 101, 499) / 100; return mk(R, `${fmt(a)} + ${fmt(b)}`, a + b, [a + b + .1, a + b - 1, a + b + 1]); }
    if (t === 1) { const a = ri(R, 2, 9) / 10, b = ri(R, 2, 9); return mk(R, `${fmt(a)} × ${b}`, a * b, [a * b * 10, a * b / 10, a * b + 1]); }
    const a = ri(R, 21, 99) / 10, b = ri(R, 1, 19) / 10; return mk(R, `${fmt(a)} − ${fmt(b)}`, a - b, [a - b + 1, a - b - .1, a + b]);
  }],
  yuzde: ['Yüzdeler', R => {
    const p = pick(R, [10, 20, 25, 30, 40, 50, 60, 75, 80]), n = ri(R, 2, 20) * 20;
    if (R() < .7) return mk(R, `${n} sayısının %${p}${YUZDE_EK[p]}`, n * p / 100, [n * p / 10, n - n * p / 100]);
    const fiyat = ri(R, 4, 30) * 20, ind = pick(R, [10, 20, 25, 50]);
    return mk(R, `${fiyat} TL'lik ürüne %${ind} indirim. Yeni fiyat?`, fiyat * (100 - ind) / 100, [fiyat * ind / 100, fiyat - ind]);
  }],
  aci: ['Açılar', R => {
    const t = ri(R, 0, 2), a = ri(R, 2, 17) * 5;
    if (t === 0) return mk(R, `${a}° açının tümleri kaç derece?`, 90 - a, [180 - a, 90 + a]);
    if (t === 1) return mk(R, `${a}° açının bütünleri kaç derece?`, 180 - a, [90 - a, 360 - a]);
    const b = ri(R, 4, 14) * 5; return mk(R, `Üçgende iki açı ${a}° ve ${b}°. Üçüncü açı?`, 180 - a - b, [90 - a, 180 - a]);
  }],
  alan: ['Alan ve Çevre', R => {
    const t = ri(R, 0, 3), a = ri(R, 3, 15), b = ri(R, 2, 12);
    if (t === 0) return mk(R, `Kenarları ${a} cm ve ${b} cm olan dikdörtgenin alanı (cm²)`, a * b, [2 * (a + b), a + b]);
    if (t === 1) return mk(R, `Kenarları ${a} cm ve ${b} cm olan dikdörtgenin çevresi (cm)`, 2 * (a + b), [a * b, a + b]);
    if (t === 2) return mk(R, `Alanı ${a * a} cm² olan karenin bir kenarı (cm)`, a, [a * 2, a * 4]);
    const h = ri(R, 2, 10) * 2; return mk(R, `Tabanı ${a} cm, yüksekliği ${h} cm olan üçgenin alanı (cm²)`, a * h / 2, [a * h, a + h]);
  }],
  us: ['Üslü İfadeler', R => {
    const t = ri(R, 0, 4);
    if (t === 0) { const b = pick(R, [2, 3, 4, 5]), n = b === 2 ? ri(R, 3, 7) : b === 3 ? ri(R, 2, 4) : ri(R, 2, 3); return mk(R, `${b}${up(n)}`, b ** n, [b * n, b ** (n - 1)]); }
    if (t === 1) { const b = ri(R, 2, 5), n = pick(R, [2, 3]); return mk(R, `(−${b})${up(n)}`, (-b) ** n, [-((-b) ** n), b * n]); }
    if (t === 2) { const m = ri(R, 2, 7), n = ri(R, 2, 7); return mk(R, `a${up(m)} · a${up(n)} = a<sup>?</sup>`, m + n, [m * n, Math.abs(m - n)]); }
    if (t === 3) { const n = ri(R, 2, 5); return mk(R, `10${up(n)} kaç basamaklı?`, n + 1, [n, n + 2]); }
    const b = pick(R, [2, 3, 5]), n = pick(R, [1, 2, 3]); return mk(R, `${b}${up(-n)}`, frac(1, b ** n), [frac(-1, b ** n), fmt(-(b ** n)), frac(1, b * n), fmt(b ** n), frac(n, b)]);
  }],
  carpan: ['Çarpanlar ve Katlar', R => {
    const t = ri(R, 0, 2);
    if (t === 0) { const a = ri(R, 2, 9), b = ri(R, 2, 9), k = ri(R, 2, 6); return mk(R, `EBOB(${a * k}, ${b * k})`, gcd(a * k, b * k), [lcm(a * k, b * k), k * 2]); }
    if (t === 1) { const a = pick(R, [4, 6, 8, 9, 10, 12, 15]), b = pick(R, [6, 8, 10, 12, 14, 18]); return mk(R, `EKOK(${a}, ${b})`, lcm(a, b), [gcd(a, b), a * b]); }
    const n = pick(R, [12, 18, 20, 24, 28, 30, 36, 40, 48]); let c = 0; for (let i = 1; i <= n; i++) if (n % i === 0) c++;
    return mk(R, `${n}${ek(n)} pozitif bölen sayısı`, c, [c - 2, c + 2, c / 2]);
  }],
  asal: ['Asal Sayılar', R => {
    const asal = pick(R, [7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47]);
    const degil = [9, 15, 21, 25, 27, 33, 35, 39, 49, 51, 57].sort(() => R() - .5).slice(0, 3);
    return mk(R, 'Hangisi asal sayıdır?', asal, degil);
  }],
  tamsayi: ['Tam Sayılarla İşlemler', R => {
    const a = ri(R, 2, 15), b = ri(R, 2, 15), t = ri(R, 0, 3);
    if (t === 0) return mk(R, `(−${a}) + ${b}`, b - a, [a + b, a - b]);
    if (t === 1) return mk(R, `(−${a}) − (−${b})`, b - a, [-a - b, a + b]);
    if (t === 2) { const x = ri(R, 2, 9), y = ri(R, 2, 9); return mk(R, `(−${x}) × ${y}`, -x * y, [x * y, -x - y]); }
    const x = ri(R, 2, 9), y = ri(R, 2, 9); return mk(R, `(−${x * y}) ÷ (−${y})`, x, [-x, x * y]);
  }],
  rasyonel: ['Rasyonel Sayılar', R => {
    const t = ri(R, 0, 2);
    if (t === 0) { const a = ri(R, 1, 5), b = pick(R, [2, 4, 3, 6]), c = ri(R, 1, 5), d = pick(R, [2, 4, 3]); return mk(R, `−${fr(`${a}/${b}`)} + ${fr(`${c}/${d}`)}`, frac(-a * d + c * b, b * d), [frac(a * d + c * b, b * d), frac(c - a, b + d), frac(a * d - c * b, b * d)]); }
    if (t === 1) { const v = pick(R, [['0,25', '1/4'], ['0,5', '1/2'], ['0,75', '3/4'], ['0,2', '1/5'], ['0,4', '2/5'], ['0,125', '1/8']]); return mk(R, `${v[0]} sayısının kesir hâli`, v[1], ['1/3', '2/3', '1/6', '3/5', '1/4', '1/8'].filter(x => x !== v[1]).sort(() => R() - .5)); }
    const a = ri(R, 1, 4), b = pick(R, [3, 5, 7]); return mk(R, `(−${fr(`${a}/${b}`)}) × (−${b})`, a, [-a, frac(a, b * b)]);
  }],
  cebir: ['Cebirsel İfadeler', R => {
    const t = ri(R, 0, 2);
    if (t === 0) { const k = ri(R, 2, 9), b = ri(R, 1, 15), x = ri(R, -4, 6); return mk(R, `x = ${fmt(x)} için ${k}x + ${b}`, k * x + b, [k + x + b, k * x - b]); }
    if (t === 1) { const a = ri(R, 2, 9), b = ri(R, 2, 9), c = ri(R, 1, 5); return mk(R, `${a}x + ${b}x − ${c}x = ?·x`, a + b - c, [a + b + c, a * b]); }
    const a = ri(R, 2, 6), b = ri(R, 2, 7); return mk(R, `${a}(x + ${b}) ifadesinde sabit terim`, a * b, [a + b, b]);
  }],
  ozdeslik: ['Özdeşlikler', R => {
    const t = ri(R, 0, 2), a = ri(R, 2, 9);
    if (t === 0) return mk(R, `(x + ${a})² açılımında x'in katsayısı`, 2 * a, [a, a * a]);
    if (t === 1) return mk(R, `(x − ${a})² açılımında sabit terim`, a * a, [-a * a, 2 * a]);
    const x = ri(R, 11, 30), y = ri(R, 1, 9); return mk(R, `${x}² − ${y}²`, x * x - y * y, [(x - y) ** 2, x * x + y * y]);
  }],
  denklem: ['Denklemler', R => {
    const t = ri(R, 0, 1), x = ri(R, 2, 12), k = ri(R, 2, 6), b = ri(R, 1, 15);
    if (t === 0) return mk(R, `${k}x + ${b} = ${k * x + b} ise x`, x, [x + b, k * x]);
    return mk(R, `${k}(x − ${b % 5 + 1}) = ${k * (x - (b % 5 + 1))} ise x`, x, [x - 2 * (b % 5 + 1), x + 1]);
  }],
  oran: ['Oran ve Orantı', R => {
    const t = ri(R, 0, 1);
    if (t === 0) { const a = ri(R, 2, 5), b = ri(R, a + 1, 9), k = ri(R, 2, 8); return mk(R, `a/b = ${a}/${b} ve a = ${a * k} ise b`, b * k, [a * b, b + k]); }
    const n = ri(R, 2, 5), f = ri(R, 3, 15), m = ri(R, 4, 9); return mk(R, `${n} kalem ${n * f} TL ise ${m} kalem kaç TL?`, m * f, [n * f + m, m * n]);
  }],
  veri: ['Veri ve Ortalama', R => {
    const n = ri(R, 3, 5), ort = ri(R, 4, 20), arr = [];
    for (let i = 0; i < n - 1; i++) arr.push(ort + ri(R, -4, 4));
    arr.push(ort * n - arr.reduce((s, v) => s + v, 0));
    if (R() < .7 && arr.every(v => v > 0)) return mk(R, `${arr.join(', ')} sayılarının aritmetik ortalaması`, ort, [ort + 1, Math.max(...arr)]);
    const s = [ri(R, 1, 5), ri(R, 6, 9), ri(R, 10, 14), ri(R, 15, 19), ri(R, 20, 25)].sort(() => R() - .5);
    return mk(R, `${s.join(', ')} verisinin medyanı`, [...s].sort((a, b) => a - b)[2], [s[2], s[0]]);
  }],
  daire: ['Çember ve Daire', R => {
    const r = ri(R, 2, 9), t = ri(R, 0, 1);
    if (t === 0) return mk(R, `Yarıçapı ${r} cm olan çemberin çevresi (π = 3)`, 6 * r, [3 * r * r, 3 * r]);
    return mk(R, `Yarıçapı ${r} cm olan dairenin alanı (π = 3)`, 3 * r * r, [6 * r, r * r]);
  }],
  kok: ['Kareköklü İfadeler', R => {
    const t = ri(R, 0, 3);
    if (t === 0) { const k = ri(R, 4, 16); return mk(R, `√${k * k}`, k, [k * 2, k + 1]); }
    if (t === 1) { const a = ri(R, 2, 5), b = pick(R, [2, 3, 5]); return mk(R, `√${a * a * b} = ?√${b}`, a, [a * a, a + 1]); }
    if (t === 2) { const a = pick(R, [2, 3]), k = ri(R, 2, 5); return mk(R, `√${a} · √${a * k * k}`, a * k, [k, a + k]); }
    const n = ri(R, 5, 9), x = n * n + ri(R, 1, 2 * n); return mk(R, `√${x} hangi iki ardışık tam sayı arasında?`, `${n} ile ${n + 1}`, [`${n - 1} ile ${n}`, `${n + 1} ile ${n + 2}`, `${n + 2} ile ${n + 3}`]);
  }],
  olasilik: ['Olasılık', R => {
    const t = ri(R, 0, 1);
    if (t === 0) { const k = ri(R, 2, 7), m = ri(R, 2, 7); return mk(R, `Torbada ${k} kırmızı, ${m} mavi top var. Kırmızı gelme olasılığı`, frac(k, k + m), [frac(m, k + m), frac(k, m), frac(1, k + m)]); }
    const c = pick(R, [['çift', 3], ['asal', 3], ['3\'ten büyük', 3], ['5\'ten küçük', 4], ['6', 1]]); return mk(R, `Bir zar atılıyor. ${c[0]} sayı gelme olasılığı`, frac(c[1], 6), [frac(c[1] + 1, 6), frac(1, 6), frac(5, 6)].filter(x => x !== frac(c[1], 6)));
  }],
  egim: ['Doğrusal Denklemler ve Eğim', R => {
    const t = ri(R, 0, 2), m = ri(R, -4, 5) || 2, b = ri(R, -6, 6);
    if (t === 0) { const x1 = ri(R, -3, 3), x2 = x1 + ri(R, 1, 4); return mk(R, `(${x1}, ${m * x1 + b}) ve (${x2}, ${m * x2 + b}) noktalarından geçen doğrunun eğimi`.replace(/-/g, '−'), m, [-m, b]); }
    if (t === 1) return mk(R, `y = ${m === 1 ? '' : fmt(m)}x ${b < 0 ? '−' : '+'} ${Math.abs(b)} doğrusunun eğimi`, m, [b, -m]);
    const x = ri(R, -3, 5); return mk(R, `y = ${fmt(m)}x ${b < 0 ? '−' : '+'} ${Math.abs(b)} doğrusunda x = ${fmt(x)} iken y`, m * x + b, [m + x + b, m * x - b]);
  }],
  esitsizlik: ['Eşitsizlikler', R => {
    const k = ri(R, 2, 5), x = ri(R, 2, 9), b = ri(R, 1, 9);
    if (R() < .5) return mk(R, `${k}x − ${b} < ${k * x - b} eşitsizliğini sağlayan en büyük tam sayı`, x - 1, [x, x + 1]);
    return mk(R, `${k}x + ${b} ≥ ${k * x + b} eşitsizliğini sağlayan en küçük tam sayı`, x, [x - 1, x + 1]);
  }],
  pisagor: ['Üçgenler ve Pisagor', R => {
    const [a, b, c] = pick(R, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [7, 24, 25]]);
    if (R() < .6) return mk(R, `Dik kenarları ${a} ve ${b} olan dik üçgenin hipotenüsü`, c, [a + b, c + 1]);
    return mk(R, `Hipotenüsü ${c}, bir dik kenarı ${a} olan dik üçgenin diğer dik kenarı`, b, [c - a, b + 1]);
  }],
  hacim: ['Geometrik Cisimler', R => {
    const a = ri(R, 2, 6), b = ri(R, 2, 6), c = ri(R, 2, 8);
    if (R() < .5) return mk(R, `Ayrıtları ${a}, ${b} ve ${c} cm olan dikdörtgenler prizmasının hacmi (cm³)`, a * b * c, [a + b + c, 2 * (a * b + b * c + a * c)]);
    return mk(R, `Bir ayrıtı ${a} cm olan küpün hacmi (cm³)`, a ** 3, [6 * a * a, a * a]);
  }],
  mutlak: ['Mutlak Değer', R => {
    const a = ri(R, 2, 12), b = ri(R, 2, 9), c = ri(R, 10, 15);
    if (R() < .5) return mk(R, `|−${a}| + |${b} − ${c}|`, a + c - b, [a + b - c, -a + c - b]);
    return mk(R, `|x − ${b}| = ${a} denkleminin pozitif kökü`, a + b, [a - b, b - a]);
  }],
  fonk: ['Fonksiyonlar', R => {
    const t = ri(R, 0, 2), a = ri(R, 2, 5), b = ri(R, -5, 7), x = ri(R, -3, 5);
    if (t === 0) return mk(R, `f(x) = ${a}x ${b < 0 ? '−' : '+'} ${Math.abs(b)} ise f(${fmt(x)})`, a * x + b, [a + x + b, a * x - b]);
    if (t === 1) { const c = ri(R, 1, 9); return mk(R, `f(x) = x² − ${c} ise f(${fmt(-a)})`, a * a - c, [-a * a - c, a * a + c]); }
    const y = a * x + b; return mk(R, `f(x) = ${a}x ${b < 0 ? '−' : '+'} ${Math.abs(b)} ve f(a) = ${fmt(y)} ise a`, x, [y, x + 1]);
  }],
  sayma: ['Sayma ve Olasılık', R => {
    const t = ri(R, 0, 3), n = ri(R, 4, 6);
    if (t === 0) { let f = 1; for (let i = 2; i <= n; i++) f *= i; return mk(R, `${n}!`, f, [f / n, f * (n + 1), n * n]); }
    if (t === 1) { const k = 2; return mk(R, `C(${n}, ${k})`, n * (n - 1) / 2, [n * (n - 1), n * 2]); }
    if (t === 2) { const k = 2; return mk(R, `P(${n}, ${k})`, n * (n - 1), [n * (n - 1) / 2, n * n]); }
    const m = ri(R, 3, 5); let f = 1; for (let i = 2; i <= m; i++) f *= i; return mk(R, `${m} kişi bir sırada kaç farklı şekilde dizilir?`, f, [m * m, m * 2]);
  }],
  polinom: ['Polinomlar', R => {
    const t = ri(R, 0, 2), a = ri(R, 1, 5), b = ri(R, 1, 7), x = ri(R, -2, 3);
    if (t === 0) return mk(R, `P(x) = x² − ${a}x + ${b} ise P(${fmt(x)})`, x * x - a * x + b, [x * x + a * x + b, b]);
    if (t === 1) return mk(R, `P(x) = (x + ${a})(x − ${b}) polinomunun sabit terimi`, -a * b, [a * b, a - b]);
    const n = ri(R, 3, 6); return mk(R, `P(x) = ${a}x${up(n)} − x² + ${b} polinomunun derecesi`, n, [n + 2, 2]);
  }],
  ikinci: ['İkinci Dereceden Denklemler', R => {
    const r1 = ri(R, 1, 7), r2 = ri(R, -5, 8) || 3, t = ri(R, 0, 1);
    const s = r1 + r2, p = r1 * r2;
    const eq = `x² ${s > 0 ? '−' : '+'} ${Math.abs(s)}x ${p < 0 ? '−' : '+'} ${Math.abs(p)} = 0`;
    if (t === 0) return mk(R, `${eq} denkleminin kökler toplamı`, s, [-s, p]);
    return mk(R, `${eq} denkleminin kökler çarpımı`, p, [-p, s]);
  }],
  cokgen: ['Çokgenler', R => {
    const n = ri(R, 5, 10);
    if (R() < .5) return mk(R, `${n} kenarlı çokgenin iç açıları toplamı`, (n - 2) * 180, [n * 180, (n - 1) * 180]);
    const m = pick(R, [5, 6, 8, 9, 10, 12]); return mk(R, `Düzgün ${m}genin bir dış açısı`, 360 / m, [180 - 360 / m, 360 / (m - 1)].map(v => Math.round(v)));
  }],
  trig: ['Trigonometri', R => {
    const t = pick(R, [['sin 30°', '1/2'], ['cos 60°', '1/2'], ['sin 90°', '1'], ['cos 0°', '1'], ['tan 45°', '1'], ['cos 90°', '0'], ['sin 45°', '√2/2'], ['cos 30°', '√3/2'], ['sin 60°', '√3/2'], ['tan 60°', '√3'], ['sin²40° + cos²40°', '1'], ['sin 150°', '1/2'], ['cos 180°', '−1']]);
    return mk(R, t[0], t[1], ['1/2', '√3/2', '√2/2', '1', '0', '√3', '−1', '−1/2'].filter(x => x !== t[1]).sort(() => R() - .5));
  }],
  analitik: ['Analitik Geometri', R => {
    const [a, b, c] = pick(R, [[3, 4, 5], [6, 8, 10], [5, 12, 13]]);
    const x = ri(R, -3, 4), y = ri(R, -3, 4);
    if (R() < .5) return mk(R, `A(${x}, ${y}) ve B(${x + a}, ${y + b}) arası uzaklık`.replace(/-/g, '−'), c, [a + b, c + 1]);
    const x2 = x + 2 * ri(R, 1, 4), y2 = y + 2 * ri(R, 1, 4);
    return mk(R, `A(${x}, ${y}) ve B(${x2}, ${y2}) orta noktasının apsisi`.replace(/-/g, '−'), (x + x2) / 2, [x2 - x, (y + y2) / 2]);
  }],
  parabol: ['Parabol', R => {
    const r = ri(R, -4, 5), k = ri(R, -6, 6);
    const b = -2 * r, c = r * r + k;
    const eq = `y = x² ${b < 0 ? '−' : '+'} ${Math.abs(b)}x ${c < 0 ? '−' : '+'} ${Math.abs(c)}`;
    if (R() < .5) return mk(R, `${eq} parabolünün tepe noktasının apsisi`, r, [-r, b]);
    return mk(R, `${eq} parabolünün tepe noktasının ordinatı`, k, [c, -k]);
  }],
  daireAnalitik: ['Çemberin Analitik İncelenmesi', R => {
    const r = ri(R, 2, 9), a = ri(R, -4, 4), b = ri(R, -4, 4);
    const p = v => (v === 0 ? 'x' : `(x ${v > 0 ? '−' : '+'} ${Math.abs(v)})`);
    const q = v => (v === 0 ? 'y' : `(y ${v > 0 ? '−' : '+'} ${Math.abs(v)})`);
    return mk(R, `${p(a)}² + ${q(b)}² = ${r * r} çemberinin yarıçapı`, r, [r * r, 2 * r]);
  }],
  log: ['Üstel ve Logaritmik Fonksiyonlar', R => {
    const t = ri(R, 0, 3);
    if (t === 0) { const b = pick(R, [2, 3, 5]), n = b === 2 ? ri(R, 2, 6) : ri(R, 2, 3); return mk(R, `log<sub>${b}</sub> ${b ** n}`, n, [b ** (n - 1), n + 1]); }
    if (t === 1) { const n = ri(R, 2, 5); return mk(R, `log 10${up(n)}`, n, [10 * n, n + 1]); }
    if (t === 2) { const n = ri(R, 3, 7); return mk(R, `2<sup>x</sup> = ${2 ** n} ise x`, n, [n - 1, 2 ** n / 2]); }
    return mk(R, 'ln e²', 2, [1, 'e', '2e']);
  }],
  dizi: ['Diziler', R => {
    const a = ri(R, 1, 9), d = ri(R, 2, 6), n = ri(R, 6, 12);
    if (R() < .6) return mk(R, `İlk terimi ${a}, ortak farkı ${d} olan aritmetik dizinin ${n}. terimi`, a + (n - 1) * d, [a + n * d, a * d]);
    const g = pick(R, [2, 3]), m = ri(R, 3, 5); return mk(R, `İlk terimi ${a}, ortak çarpanı ${g} olan geometrik dizinin ${m}. terimi`, a * g ** (m - 1), [a * g ** m, a + (m - 1) * g]);
  }],
  turev: ['Türev', R => {
    const t = ri(R, 0, 2), x = ri(R, 1, 4), a = ri(R, 2, 5), b = ri(R, 1, 9);
    if (t === 0) return mk(R, `f(x) = x³ ise f′(${x})`, 3 * x * x, [x ** 3, 3 * x]);
    if (t === 1) return mk(R, `f(x) = ${a}x² + ${b}x ise f′(${x})`, 2 * a * x + b, [a * x * x + b * x, 2 * a + b]);
    return mk(R, `f(x) = ${a}x + ${b} ise f′(x)`, a, [b, a + b]);
  }],
  integral: ['İntegral', R => {
    const n = ri(R, 1, 4), a = ri(R, 2, 4);
    if (R() < .5) return mk(R, `∫<sub>0</sub><sup>${a}</sup> 2x dx`, a * a, [2 * a, a * a / 2]);
    return mk(R, `∫<sub>0</sub><sup>${n}</sup> 3x² dx`, n ** 3, [3 * n * n, n ** 2]);
  }],
};

// ------------------------------------------------------------------
// Müfredat: her sınıf için ünite başlangıç haftası (okulun 1. haftası = 1)
// ------------------------------------------------------------------
export const MUFREDAT = {
  '5. Sınıf': [[1, ['dogal']], [6, ['oncelik', 'oruntu']], [10, ['kesir']], [18, ['ondalik']], [23, ['yuzde']], [26, ['aci']], [30, ['alan']], [34, ['veri']]],
  '6. Sınıf': [[1, ['dogal', 'oncelik']], [3, ['us']], [5, ['carpan', 'asal']], [10, ['tamsayi']], [14, ['kesirIslem']], [19, ['ondalik']], [22, ['oran']], [24, ['cebir']], [27, ['veri']], [29, ['aci']], [31, ['alan']], [34, ['daire', 'hacim']]],
  '7. Sınıf': [[1, ['tamsayi']], [5, ['rasyonel']], [8, ['kesirIslem']], [13, ['cebir']], [16, ['denklem']], [20, ['oran']], [24, ['yuzde']], [27, ['aci']], [29, ['cokgen']], [32, ['daire']], [34, ['veri']]],
  '8. Sınıf (LGS)': [[1, ['carpan']], [4, ['us']], [8, ['kok']], [13, ['veri']], [15, ['olasilik']], [17, ['ozdeslik', 'cebir']], [21, ['denklem', 'egim']], [26, ['esitsizlik']], [28, ['pisagor']], [31, ['aci']], [34, ['hacim']]],
  '9. Sınıf': [[1, ['us', 'kok']], [7, ['mutlak']], [11, ['denklem', 'esitsizlik']], [16, ['fonk']], [24, ['pisagor', 'aci']], [32, ['veri']]],
  '10. Sınıf': [[1, ['sayma']], [6, ['olasilik']], [10, ['fonk']], [16, ['polinom']], [23, ['ikinci']], [29, ['cokgen']], [34, ['hacim']]],
  '11. Sınıf': [[1, ['trig']], [8, ['analitik']], [13, ['parabol']], [18, ['ikinci', 'esitsizlik']], [22, ['daire']], [28, ['hacim']], [31, ['olasilik']]],
  '12. Sınıf (YKS)': [[1, ['log']], [7, ['dizi']], [12, ['trig']], [19, ['turev']], [27, ['integral']], [33, ['daireAnalitik']]],
};
// Ders videosu konu/başlığındaki anahtar kelime -> konu
const ANAHTAR = [
  [/üslü|üs /, 'us'], [/karekök|kök/, 'kok'], [/çarpan|kat|ebob|ekok|bölünebilme/, 'carpan'], [/asal/, 'asal'],
  [/olasılık/, 'olasilik'], [/eğim|doğrusal/, 'egim'], [/eşitsizlik/, 'esitsizlik'], [/denklem/, 'denklem'],
  [/özdeşlik|çarpanlara/, 'ozdeslik'], [/cebir/, 'cebir'], [/kesir/, 'kesirIslem'], [/ondalık/, 'ondalik'],
  [/yüzde/, 'yuzde'], [/oran/, 'oran'], [/tam sayı/, 'tamsayi'], [/rasyonel/, 'rasyonel'], [/veri|ortalama|istatistik/, 'veri'],
  [/açı/, 'aci'], [/pisagor|dik üçgen|üçgen/, 'pisagor'], [/alan|çevre/, 'alan'], [/çember|daire/, 'daire'],
  [/prizma|hacim|cisim/, 'hacim'], [/çokgen|dörtgen/, 'cokgen'], [/mutlak/, 'mutlak'], [/fonksiyon/, 'fonk'],
  [/permütasyon|kombinasyon|sayma/, 'sayma'], [/polinom/, 'polinom'], [/ikinci derece/, 'ikinci'], [/trigonometri|sinüs|kosinüs/, 'trig'],
  [/analitik/, 'analitik'], [/parabol/, 'parabol'], [/logaritma|üstel/, 'log'], [/dizi/, 'dizi'], [/türev/, 'turev'], [/integral/, 'integral'],
  [/örüntü/, 'oruntu'], [/işlem önceliği/, 'oncelik'], [/doğal sayı/, 'dogal'],
];

// Okulun kaçıncı haftasındayız? (Eylülün 2. pazartesi başlar, ocağın 4. pazartesinden itibaren 2 hafta tatil)
export function okulHaftasi(now = new Date()) {
  const y = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1;
  const nthMonday = (yy, m, n) => { const d = new Date(yy, m, 1); while (d.getDay() !== 1) d.setDate(d.getDate() + 1); d.setDate(d.getDate() + 7 * (n - 1)); return d; };
  const bas = nthMonday(y, 8, 2), tatil = nthMonday(y + 1, 0, 4);
  if (now < bas) return 1;
  const W = 7 * 864e5;
  let w = Math.floor((now - bas) / W) + 1;
  if (now >= tatil) w -= Math.min(2, Math.floor((now - tatil) / W) + 1);
  return Math.max(1, w);
}

// Öğrencinin soru havuzu: [{ key, w(ağırlık) }]
export function konuHavuzu(grade, dersler = [], now = new Date()) {
  const plan = MUFREDAT[grade] || MUFREDAT['8. Sınıf (LGS)'];
  const hafta = okulHaftasi(now);
  const aktif = plan.filter(([w]) => w <= hafta);
  const units = aktif.length ? aktif : [plan[0]];
  const agir = new Map();
  units.forEach(([, keys], i) => keys.forEach(k => agir.set(k, Math.max(agir.get(k) || 0, i >= units.length - 2 ? 3 : 1))));
  // Ömer Hoca'nın bugüne kadar yayınlanan dersleri
  const bugun = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (const v of dersler) {
    const [yy, mm, dd] = String(v.tarih || '').split('-').map(Number);
    if (!yy || new Date(yy, mm - 1, dd) > bugun) continue;
    const t = `${v.konu || ''} ${v.title || ''}`.toLocaleLowerCase('tr-TR');
    for (const [re, k] of ANAHTAR) if (re.test(t)) { agir.set(k, Math.max(agir.get(k) || 0, 2)); break; }
  }
  return [...agir].map(([key, w]) => ({ key, w }));
}

// Havuzdan bir soru üret
export function soruUret(R, havuz) {
  const top = havuz.reduce((s, h) => s + h.w, 0);
  let x = R() * top, sec = havuz[0];
  for (const h of havuz) { x -= h.w; if (x <= 0) { sec = h; break; } }
  const [ad, fn] = KONULAR[sec.key] || KONULAR.dogal;
  const s = fn(R);
  s.konu = ad;
  return s;
}
