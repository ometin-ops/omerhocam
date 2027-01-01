// Bilgi kartlarının canlı çizimleri. Her çizim tek bir metin döndürür ve kartın iki yüzünde de aynısı kullanılır:
// ön yüzde cevabı ele veren parçalar (.c) gizlidir, arka yüzde sırayla canlanır (bak: kart.js içindeki CSS).
// Renk harfleri: m mavi, k kırmızı, y yeşil, s sarı, p mor, l lacivert, c krem, g gri
const R = { m: '#2F6BFF', k: '#F5502F', y: '#0FA57A', s: '#FFB61C', p: '#7B57E0', l: '#2D2A4A', c: '#FFFFFF', g: '#E9E0C8' };
const A = { m: '#1D49BD', k: '#B9331A', y: '#08755A', s: '#D48C00', p: '#5637AE', l: '#17152B', c: '#DCCFA8', g: '#CDC1A0' };
const n1 = v => +v.toFixed(1);
const svg = (ic, h = 180) => `<svg viewBox="0 0 320 ${h}" aria-hidden="true">${ic}</svg>`;
const c = (d, ic, tur = '') => `<g class="c ${tur}" style="--d:${d.toFixed(2)}s">${ic}</g>`;
const git = (d, x, y, ic, don = 0, mer = '') => `<g class="git" style="--d:${d}s;--x:${x}px;--y:${y}px;--a:${don}deg${mer ? `;transform-box:view-box;transform-origin:${mer}` : ''}">${ic}</g>`;
const blok = (x, y, w, h, r = 'm', k = 5) => `<rect x="${n1(x)}" y="${n1(y + Math.min(4, h * .14))}" width="${n1(w)}" height="${n1(h)}" rx="${k}" fill="${A[r]}"/><rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="${k}" fill="${R[r]}"/><rect x="${n1(x + 3)}" y="${n1(y + 2.5)}" width="${n1(Math.max(0, w - 6))}" height="${n1(Math.min(3.5, h * .16))}" rx="1.7" fill="#fff" opacity=".32"/>`;
const top = (x, y, r, k = 'k') => `<circle cx="${n1(x)}" cy="${n1(y + 2.5)}" r="${r}" fill="${A[k]}"/><circle cx="${n1(x)}" cy="${n1(y)}" r="${r}" fill="${R[k]}"/><ellipse cx="${n1(x - r * .3)}" cy="${n1(y - r * .42)}" rx="${n1(r * .36)}" ry="${n1(r * .22)}" fill="#fff" opacity=".55"/>`;
const hat = (x1, y1, x2, y2, r = 'l', w = 4, ek = '') => `<line x1="${n1(x1)}" y1="${n1(y1)}" x2="${n1(x2)}" y2="${n1(y2)}" stroke="${R[r]}" stroke-width="${w}" stroke-linecap="round" ${ek}/>`;
const yol = (d, r = 'k', w = 4, ek = '') => `<path d="${d}" fill="none" stroke="${R[r]}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" pathLength="1" ${ek}/>`;
const kesMi = t => /^(\D*)([\d.a-z]+)\/([\d.a-z]+)(\D*)$/.exec(t);
function yz(x, y, t, b = 18, r = 'l', yer = 'middle') {   // ortası (x,y) olan yazı; 3/4 alt alta kesir olur
  const k = kesMi(String(t)); const f = R[r] || r;
  if (k) { const w = Math.max(k[2].length, k[3].length) * b * .52 + 4; return `<g fill="${f}" font-size="${b * .86}" text-anchor="middle">${/[−-]/.test(k[1]) ? `<rect x="${n1(x - w / 2 - b * .52)}" y="${n1(y)}" width="${n1(b * .36)}" height="2.4" rx="1.2"/>` : k[1] === '+' ? `<text x="${n1(x - w / 2 - b * .32)}" y="${n1(y + b * .36)}">+</text>` : ''}<text x="${x}" y="${n1(y - b * .16)}">${k[2]}</text><text x="${x}" y="${n1(y + b * .84)}">${k[3]}</text><rect x="${n1(x - w / 2)}" y="${n1(y)}" width="${n1(w)}" height="2.4" rx="1.2"/></g>`; }
  return `<text x="${n1(x)}" y="${n1(y + b * .34)}" font-size="${b}" fill="${f}" text-anchor="${yer}">${t}</text>`;
}
const rozet = (x, y, t, r = 'l', b = 15) => { const k = kesMi(String(t)); if (k) { const ek = k[1] ? b * .5 : 0, w = Math.max(k[2].length, k[3].length) * b * .52 + 12 + ek * 2; return `<rect x="${n1(x - w / 2)}" y="${n1(y - b * 1.5)}" width="${n1(w)}" height="${n1(b * 2.34)}" rx="${n1(b * .5)}" fill="${R[r]}"/>${yz(x, y - b * .36, t, b, '#fff')}`; } const w = Math.max(b * 1.5, String(t).length * b * .56 + 13); return `<rect x="${n1(x - w / 2)}" y="${n1(y - b * .78)}" width="${n1(w)}" height="${n1(b * 1.56)}" rx="${n1(b * .55)}" fill="${R[r]}"/>${yz(x, y + .5, t, b, '#fff')}`; };
const gorun = (gor, d, ic, tur) => gor ? ic : c(d, ic, tur);

// ---------- yazıyla anlatım ----------
export const kesir = t => t.replace(/(^|[^\p{L}\d/])(\d+|[a-z])\/(\d+|[a-z])(?![\p{L}\d/])/gu, '$1<span class="kes"><i>$2</i><i>$3</i></span>');
// İşlem satırları. Boşlukla ayrılan parçalar: "*36" arka yüzde belirir, "?36" önde soru işareti arkada 36; "y:" renk; _ boşluk
export function N(...satir) {
  let d = .1; const uz = Math.max(...satir.map(s => s.replace(/[*?_]|\b[mkyspl]:/g, '').length));
  return `<div class="kn" style="--b:${uz > 26 ? 1.25 : uz > 19 ? 1.55 : uz > 13 ? 1.95 : uz > 8 ? 2.5 : 3.2}">${satir.map(s => `<p>${s.split(' ').map(p => {
    const [, im, rk, t] = /^([*?])?(?:([mkyspl]):)?(.*)$/.exec(p), y = kesir(t.replace(/_/g, ' ')), st = rk ? `color:${rk === 's' ? '#8A5A00' : A[rk]};` : '';
    if (im === '*') { d += .22; return `<span class="sor"><span class="gider bos" style="--d:${d.toFixed(2)}s"></span><span class="c" style="--d:${d.toFixed(2)}s;${st}">${y}</span></span>`; }
    if (im === '?') { d += .22; return `<span class="sor"><span class="gider" style="--d:${d.toFixed(2)}s">?</span><span class="c" style="--d:${d.toFixed(2)}s;${st || `color:${A.y}`}">${y}</span></span>`; }
    return `<span style="${st}">${y}</span>`;
  }).join('')}</p>`).join('')}</div>`;
}
// Pullar: "1 2 3 4" ya da sayı; seçilenler arka yüzde renklenir
export function C(liste, sec = [], r = 'y') {
  const l = typeof liste === 'number' ? Array.from({ length: liste }, (_, i) => String(i + 1)) : liste.split(' '); sec = sec.map(String); let i = 0;
  return `<div class="kp${l.length > 14 ? ' cok' : ''}">${l.map(t => sec.includes(t) ? `<i class="sec" style="--d:${(.15 + i++ * .14).toFixed(2)}s;--r:${R[r]};--g:${A[r]}">${kesir(t.replace("_", " "))}</i>` : `<i>${kesir(t.replace("_", " "))}</i>`).join('')}</div>`;
}
// Sıralı adımlar: numaralar önde, yazılar arkada
export const L = (...a) => `<ol class="kl">${a.map((t, i) => `<li><b>${i + 1}</b><span class="c" style="--d:${(.15 + i * .38).toFixed(2)}s">${kesir(t)}</span></li>`).join('')}</ol>`;
// İki kutu: öğeler arka yüzde kendi kutusuna düşer
export const Z = (a, b, o) => `<div class="kz">${[a, b].map((ad, k) => `<div class="z${k}"><b>${ad}</b>${o.filter(x => x[1] === k).map(x => `<span class="c dus" style="--d:${(.15 + o.indexOf(x) * .22).toFixed(2)}s">${x[0]}</span>`).join('')}</div>`).join('')}</div>`;

// ---------- sayılar ----------
export function G(sat, sut, r = 'm') {
  const b = Math.min(38, 138 / sat, 250 / sut), x0 = 168 - sut * b / 2, y0 = 82 - sat * b / 2; let s = '';
  for (let i = 0; i < sat; i++) { let q = ''; for (let j = 0; j < sut; j++) q += blok(x0 + j * b + 1.5, y0 + i * b + 1, b - 3, b - 5, r); s += c(.1 + i * .22, q, 'dus'); }
  return svg(Array.from({ length: sat * sut }, (_, k) => `<rect x="${n1(x0 + k % sut * b + 1.5)}" y="${n1(y0 + (k / sut | 0) * b + 1)}" width="${n1(b - 3)}" height="${n1(b - 5)}" rx="5" fill="none" stroke="${A.g}" stroke-width="1.6" stroke-dasharray="4 4"/>`).join('') + s + c(.3 + sat * .22, rozet(x0 - 20, 82, sat) + rozet(168, y0 + sat * b + 15, sut)));
}
// Sayı doğrusu: giz önde gizlenen etiketler; isin [sayı, yön, dolu mu, renk]; zip [[nereden, nereye, renk, yazı]], nok [[sayı, renk, yazı, önde görünür mü]]
export function X(a, b, { adim = 1, et, zip = [], nok = [], ara = 0, giz, isin } = {}) {
  const X0 = 24, X1 = 296, y = 118, p = v => X0 + (v - a) / (b - a) * (X1 - X0), yaz = v => String(+v.toFixed(3)).replace('.', ',').replace('-', '−'); let s = `<rect x="10" y="${y - 7}" width="300" height="18" rx="9" fill="${A.g}"/><rect x="10" y="${y - 9}" width="300" height="18" rx="9" fill="#fff"/>`, d = .15;
  const k = Math.round((b - a) / adim); for (let i = 0; i <= k; i++) { const v = a + i * adim; s += hat(p(v), y - 5, p(v), y + 5, 'l', 2.6); if (!et || et.some(e => Math.abs(e - v) < 1e-6)) { const e = yz(p(v), y + 24, yaz(v), 14); s += giz?.includes(v) ? c(.3 + i * .15, e) : e; } if (ara && i < k) for (let j = 1; j < ara; j++) s += hat(p(v + j * adim / ara), y - 3, p(v + j * adim / ara), y + 3, 'l', 1.4, 'opacity=".5"'); }
  const ren = {}; for (const [u, v, r = 'k', t] of zip) { const x1 = p(u), x2 = p(v), h = Math.min(62, 20 + Math.abs(x2 - x1) * .42); ren[r] = (ren[r] ?? (Object.keys(ren).length ? .15 : 0)) + .3; const dd = ren[r]; d = Math.max(d, dd); s += c(dd, yol(`M${n1(x1)} ${y - 11} Q${n1((x1 + x2) / 2)} ${n1(y - 11 - h * 1.7)} ${n1(x2)} ${y - 11}`, r, 3.6), 'ciz') + c(dd + .25, top(x2, y - 1, 5.5, r)); if (t) s += c(dd + .2, yz((x1 + x2) / 2, y - (kesMi(String(t)) ? 32 : 22) - h * .85, t, 14, r)); }
  if (isin) { const [v, yn, dolu, r = 'k'] = isin, x2 = yn > 0 ? 302 : 18; s += c(.7, `<g>${yol(`M${n1(p(v))} ${y - 24}L${x2} ${y - 24}`, r, 6)}</g>`, 'ciz') + c(1.1, yol(`M${x2 - yn * 11} ${y - 33}L${x2} ${y - 24}L${x2 - yn * 11} ${y - 15}`, r, 6)) + c(.2, `<line x1="${n1(p(v))}" y1="${y - 24}" x2="${n1(p(v))}" y2="${y - 6}" stroke="${R[r]}" stroke-width="3" stroke-dasharray="4 4"/><circle cx="${n1(p(v))}" cy="${y - 24}" r="8.5" fill="${dolu ? R[r] : '#fff'}" stroke="${R[r]}" stroke-width="4.5"/>`); }
  nok.forEach(([v, r = 'k', t, gor], i) => { s += gorun(gor, d + .25 + i * .25, top(p(v), y - 2, 8.5, r) + (t ? rozet(Math.max(t.length * 3.9 + 11, Math.min(309 - t.length * 3.9, p(v))), y - 32, t, r, 14) : '')); });
  return svg(s);
}
// Kesir şeritleri: [pay, payda, renk, yazı, önde görünür mü, ilk boyalı parça]
export function S(...sat) {
  const h = Math.min(36, 148 / sat.length - 9), yaziVar = sat.some(q => q[3]), W = yaziVar ? 226 : 284, x0 = 18; let y = 90 - sat.length * (h + 11) / 2 + 3, s = '', d = .15;
  for (const [n, p, r = 'm', t, gor, ilk = 0] of sat) {
    const b = W / p; for (let i = 0; i < p; i++) s += `<rect x="${n1(x0 + i * b + 1)}" y="${n1(y)}" width="${n1(b - 2)}" height="${n1(h)}" rx="5" fill="#fff" stroke="${A.g}" stroke-width="1.3"/>`;
    for (let i = ilk; i < ilk + n; i++) { s += gorun(gor, d, blok(x0 + i * b + 1, y, b - 2, h - 2, r), 'dus'); if (!gor) d += Math.min(.18, 1.1 / n); }
    if (t) s += gorun(gor, d + .05, yz(x0 + W + 36, y + h / 2, t, String(t).length > 6 ? 13 : 19)); if (!gor) d += .15; y += h + 11;
  }
  return svg(s);
}
const dilim = (x, y, r, a, b) => { const q = t => [n1(x + r * Math.sin(t)), n1(y - r * Math.cos(t))], [x1, y1] = q(a), [x2, y2] = q(b); return b - a > 6.28 ? `M${x} ${y - r}a${r} ${r} 0 1 1 -.1 0z` : `M${x} ${y}L${x1} ${y1}A${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${x2} ${y2}z`; };
// Pastalar: [pay, payda, renk, yazı, önde görünür mü]
export function P(...l) {
  const k = l.length, r = Math.min(56, 268 / k / 2 - 6), g = 300 / k; let s = '', d = .15;
  l.forEach(([n, p, rk = 'k', t, gor], i) => {
    const x = 10 + g * (i + .5), y = t ? 76 : 88; s += `<circle cx="${x}" cy="${y + 4}" r="${r + 5}" fill="${A.g}"/><circle cx="${x}" cy="${y}" r="${r + 5}" fill="#fff"/>`;
    for (let j = 0; j < n; j++) { s += gorun(gor, d, `<path d="${dilim(x, y, r, j / p * 2 * Math.PI, (j + 1) / p * 2 * Math.PI)}" fill="${R[rk]}" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/>`); if (!gor) d += Math.min(.16, 1 / n); }
    for (let j = 0; j < p && p > 1; j++) { const a = j / p * 2 * Math.PI; s += `<line x1="${x}" y1="${y}" x2="${n1(x + r * Math.sin(a))}" y2="${n1(y - r * Math.cos(a))}" stroke="${n > j || n > (j + p - 1) % p ? '#fff' : A.g}" stroke-width="${n ? 0 : 1.2}"/>`; }
    if (t) s += gorun(gor, d + .1, yz(x, y + r + 24, t, 18));
  });
  return svg(s);
}
// Yüzlük tablolar: boyalı kare sayısı, renk, yazı
export function Y(...l) {
  const g = 300 / l.length; let s = '';
  l.forEach(([n, r = 'm', t, gor], i) => { const x0 = 10 + g * (i + .5) - 65, y0 = t ? 8 : 22; s += `<rect x="${x0 - 5}" y="${y0 - 2}" width="140" height="140" rx="9" fill="${A.g}"/><rect x="${x0 - 5}" y="${y0 - 5}" width="140" height="140" rx="9" fill="#fff"/>`;
    for (let a = 0; a < 10; a++) { let bos = '', dolu = ''; for (let b = 0; b < 10; b++) { const no = a * 10 + b, x = x0 + a * 13, y = y0 + (9 - b) * 13; if (no < n) dolu += `<rect x="${x + .7}" y="${y + .7}" width="11.6" height="11.6" rx="2.6" fill="${R[r]}"/>`; bos += `<rect x="${x + .7}" y="${y + .7}" width="11.6" height="11.6" rx="2.6" fill="#F3ECD8"/>`; } s += bos + (dolu && gorun(gor, .15 + i * .5 + a * .08, dolu)); }
    if (t) s += gorun(gor, .5 + i * .5 + n / 100 * .8, yz(x0 + 65, 163, t, 18)); });
  return svg(s);
}
// Kesrin kesri: n1/d1 sütun, n2/d2 satır
export function tepsi(a, b, e, f) {
  const W = 200, H = 136, x0 = 60, y0 = 16, bw = W / b, bh = H / f; let s = `<rect x="${x0 - 6}" y="${y0 - 3}" width="${W + 12}" height="${H + 14}" rx="11" fill="${A.g}"/><rect x="${x0 - 6}" y="${y0 - 6}" width="${W + 12}" height="${H + 12}" rx="11" fill="#fff"/>`, q = '';
  for (let i = 0; i < a; i++) s += `<rect x="${n1(x0 + i * bw)}" y="${y0}" width="${n1(bw)}" height="${H}" fill="${R.s}"/>`;
  for (let i = 0; i < a; i++) for (let j = 0; j < e; j++) q += `<rect x="${n1(x0 + i * bw)}" y="${n1(y0 + H - (j + 1) * bh)}" width="${n1(bw)}" height="${n1(bh)}" fill="${R.k}"/>`;
  s += c(.5, q, 'sol'); for (let i = 1; i < b; i++) s += hat(x0 + i * bw, y0, x0 + i * bw, y0 + H, 'g', 2); for (let j = 1; j < f; j++) s += c(.15 + j * .05, hat(x0, y0 + j * bh, x0 + W, y0 + j * bh, 'g', 2), 'sol');
  return svg(s);
}
// Çarpan ağacı: [60, 2, [30, 2, [15, 3, 5]]]
export function agac(t) {
  let s = '', top_ = '', d = .15; const H = (n => { let k = 1; while (Array.isArray(n[2])) { n = n[2]; k++; } return k; })(t), dy = Math.min(50, 136 / H);
  const dug = (x, y, n, asal, ilk) => { const ic = `<circle cx="${x}" cy="${y + 2.5}" r="16" fill="${asal ? A.y : A.g}"/><circle cx="${x}" cy="${y}" r="16" fill="${asal ? R.y : '#fff'}"/>${yz(x, y, n, 16, asal ? '#fff' : 'l')}`; top_ += ilk ? ic : c(d, ic); };
  (function yap(n, x, y, ilk) { dug(x, y, n[0], false, ilk); d += .28; const y2 = y + dy; s += c(d - .1, hat(x, y, x - 34, y2, 'l', 3) + hat(x, y, x + 34, y2, 'l', 3), 'sol'); dug(x - 34, y2, n[1], true); if (Array.isArray(n[2])) yap(n[2], x + 34, y2); else dug(x + 34, y2, n[2], true); })(t, 160 - (H - 1) * 17, 22, true);
  return svg(s + top_);
}
// İki küme: yalnız solda, ortak, yalnız sağda
export function V(a, o, b, ad1, ad2) {
  let s = `<ellipse cx="118" cy="98" rx="92" ry="66" fill="${R.m}" opacity=".2"/><ellipse cx="202" cy="98" rx="92" ry="66" fill="${R.k}" opacity=".2"/><ellipse cx="118" cy="98" rx="92" ry="66" fill="none" stroke="${R.m}" stroke-width="3.5"/><ellipse cx="202" cy="98" rx="92" ry="66" fill="none" stroke="${R.k}" stroke-width="3.5"/>${rozet(62, 20, ad1, 'm')}${rozet(258, 20, ad2, 'k')}`;
  const kol = (l, x, f) => l.map((t, i) => { const iki = l.length > 3, kx = iki ? x + (i % 2 ? 15 : -15) : x, n = iki ? Math.ceil(l.length / 2) : l.length, sr = iki ? i / 2 | 0 : i; return f(yz(kx, 98 + (sr - (n - 1) / 2) * 30, t, 20), i); }).join('');
  s += kol(a, 66, (q, i) => c(.1 + i * .1, q)) + kol(b, 254, (q, i) => c(.1 + i * .1, q)) + kol(o, 160, (q, i) => c(.6 + i * .2, q));
  return svg(s);
}
// Basamak tablosu: başlıklar, satırlar [[rakamlar..., önde görünür mü]], virgülün kaçıncı sütundan sonra geldiği, vurgulu sütun, başlık adları önde gizli mi
export function B(bas, sat, v, vur = -1, adGiz) {
  const n = bas.length, w = Math.min(84, 290 / n), x0 = 160 - n * w / 2, h = Math.min(44, 128 / sat.length); let s = bas.map((t, i) => `<rect x="${n1(x0 + i * w + 2)}" y="10" width="${n1(w - 4)}" height="26" rx="8" fill="${i === vur ? R.k : R.l}"/>${gorun(!adGiz || !i, .2 + i * .4, yz(x0 + i * w + w / 2, 23.5, t, Math.min(12.5, w / t.length * 1.75), '#fff'))}`).join('');
  sat.forEach(([r, gor], k) => { let q = ''; r.forEach((t, i) => { q += `<rect x="${n1(x0 + i * w + 2)}" y="${n1(42 + k * h)}" width="${n1(w - 4)}" height="${n1(h - 5)}" rx="8" fill="#fff"/>${t === '' ? '' : yz(x0 + i * w + w / 2, 42 + k * h + (h - 5) / 2, t, Math.min(26, h * .68), i === vur ? 'k' : 'l')}`; }); if (v) q += yz(x0 + v * w, 42 + k * h + (h - 5) / 2, ',', Math.min(32, h * .85), 'k'); s += gorun(gor, .15 + k * .4, q, 'dus'); });
  return svg(`<g transform="translate(0 ${n1((132 - sat.length * h) / 2)})">${s}</g>`);
}
// Birim merdiveni: birimler, başladığı ve vardığı basamak, her adımın yazısı
export function M(bir, i, j, et) {
  const n = bir.length, w = 296 / n, yk = k => 62 + k * (74 / (n - 1)); let s = bir.map((t, k) => `${blok(12 + k * w + 1, yk(k), w - 2, 172 - yk(k), k === i ? 'm' : 's', 6)}${yz(12 + k * w + w / 2, yk(k) + 18, t, Math.min(17, w * .42), k === i ? '#fff' : 'l')}`).join('');
  const a = Math.sign(j - i), cx = k => 12 + k * w + w / 2, cy = k => yk(k) - 9; let d = .2;
  s += top(cx(i), cy(i), 8.5, 'k');
  for (let k = i; k !== j; k += a) { const x1 = cx(k), y1 = cy(k), x2 = cx(k + a), y2 = cy(k + a), ty = Math.min(y1, y2) - 30; s += c(d, yol(`M${n1(x1)} ${n1(y1 - 6)} Q${n1((x1 + x2) / 2)} ${n1(ty - 4)} ${n1(x2)} ${n1(y2 - 8)}`, 'k', 3.4), 'ciz') + c(d + .2, yz((x1 + x2) / 2, ty - 2, et, 14, 'k')) + c(d + .3, top(x2, y2, 8.5, k + a === j ? 'y' : 'k')); d += .42; }
  return svg(s);
}

// ---------- veri ----------
// Sütunlar: değerler, adlar; ort: ortalama çizgisi, taban: eksenin başladığı değer, ikinci: yan yana ikinci sütunlar, gor: önde görünür
export function U(deg, ad, { ort, taban = 0, ust, gor = true, renk = 'm', ikinci, ayir = {}, fark } = {}) {
  const n = deg.length, mx = ust || Math.max(...deg, ...(ikinci || []), ort || 0), x0 = 40, W = 264, w = W / n, H = 118, y0 = 148, yk = v => (v - taban) / (mx - taban) * H; let s = `<rect x="${x0 - 6}" y="${y0}" width="${W + 12}" height="6" rx="3" fill="${R.l}"/>`;
  if (taban) s += yz(18, y0, taban, 14, 'k');
  deg.forEach((v, i) => { const iki = ikinci ? 2 : 1, bw = Math.min(40, w * .74 / iki), x = x0 + i * w + w / 2 - bw * iki / 2; [v, ikinci?.[i]].slice(0, iki).forEach((u, k) => { s += gorun(gor, .15 + i * .18 + k * .09, blok(x + k * bw + 1, y0 - yk(u), bw - 2, Math.max(3, yk(u) - 3), k ? 'k' : ayir[i] || renk) + yz(x + k * bw + bw / 2, y0 - yk(u) + (ort === undefined || yk(u) < 24 ? -10 : Math.abs(yk(u) - yk(ort) - 12) < 9 ? 27 : 12), u, 14, ort === undefined || yk(u) < 24 ? 'l' : '#fff'), 'boy'); }); if (ad) s += yz(x0 + i * w + w / 2, y0 + 18, ad[i], 13); });
  if (ort !== undefined) s += c(.5, hat(x0 - 4, y0 - yk(ort), x0 + W + 4, y0 - yk(ort), 'k', 3.4, 'stroke-dasharray="8 6"') + rozet(18, y0 - yk(ort), String(ort).replace('.', ','), 'k', 14), 'sol');
  if (fark) { const [a, b, t] = fark, xs = 306; s += c(.4, hat(xs, y0 - yk(a), xs, y0 - yk(b), 'k', 4) + hat(x0, y0 - yk(a), xs, y0 - yk(a), 'k', 2, 'stroke-dasharray="4 5"') + hat(x0, y0 - yk(b), xs, y0 - yk(b), 'k', 2, 'stroke-dasharray="4 5"') + rozet(xs - 8, y0 - (yk(a) + yk(b)) / 2, t, 'k', 15), 'sol'); }
  return svg(s);
}
// Torba: "kkmmm" her harf bir top; seçilen renk arka yüzde halkalanır
export function T(top_, sec = '') {
  const l = [...top_], n = l.length, sut = n > 10 ? 6 : n > 4 ? Math.ceil(n / 2) : n, sat = Math.ceil(n / sut), b = 42; let i = 0;
  return svg(`<path d="M62 40Q40 104 70 164Q160 180 250 164Q280 104 258 40z" fill="${A.g}"/><path d="M62 36Q40 100 70 160Q160 176 250 160Q280 100 258 36z" fill="#fff"/><rect x="54" y="28" width="212" height="15" rx="7.5" fill="${R.p}"/>` + l.map((k, q) => { const sr = q / sut | 0, bu = Math.min(sut, n - sr * sut), x = 160 + (q % sut - (bu - 1) / 2) * b, y = 104 + (sr - (sat - 1) / 2) * 44; return top(x, y, 15, k) + (k === sec ? c(.2 + i++ * .18, `<circle cx="${x}" cy="${y + 1}" r="20.5" fill="none" stroke="${R.l}" stroke-width="3.6"/>`) : ''); }).join(''));
}

// ---------- geometri ----------
const DR = Math.PI / 180, uc = (x, y, a, r) => [x + Math.cos(a * DR) * r, y - Math.sin(a * DR) * r];
const yay = (x, y, r, a, b) => { const [x1, y1] = uc(x, y, a, r), [x2, y2] = uc(x, y, b, r); return `M${n1(x1)} ${n1(y1)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 0 ${n1(x2)} ${n1(y2)}`; };
const aciDolgu = (x, y, r, a, b, k) => `<path d="${yay(x, y, r, a, b)}L${n1(x)} ${n1(y)}z" fill="${R[k]}" opacity=".3"/>${yol(yay(x, y, r, a, b), k, 3.4)}`;
const dikIsaret = (x, y, a, b = 13) => { const [x1, y1] = uc(x, y, a, b), [x3, y3] = uc(x, y, a + 90, b); return yol(`M${n1(x1)} ${n1(y1)}L${n1(x1 + x3 - x)} ${n1(y1 + y3 - y)}L${n1(x3)} ${n1(y3)}`, 'l', 2.6); };
// Açılar: köşe, ışınlar [açı, uzunluk], yaylar [başlangıç, bitiş, renk, yazı, önde görünür mü, yarıçap]
export function K(x, y, isin, yaylar) {
  let s = ''; yaylar.forEach(([a, b, r, t, gor, rr = 36], i) => { const o = (a + b) / 2, [tx, ty] = uc(x, y, o, rr + 20); s += gorun(gor, .15 + i * .4, (b - a === 90 && t === '' ? dikIsaret(x, y, a, 17) : aciDolgu(x, y, rr, a, b, r)) + (t ? yz(tx, ty, t, 17, r) : '')); });
  return svg(s + isin.map(([a, u]) => { const [x2, y2] = uc(x, y, a, u); return hat(x, y, x2, y2, 'l', 5); }).join('') + top(x, y, 6, 'l'));
}
// Çokgen: noktalar "x,y x,y"; renk; ek: ac [köşe, renk, yazı, görünür], kos [[i,j]...] köşegen, ken [[i, yazı, renk, görünür]], tik [[i, adet]], par [[i, renk]], dik [köşe], cizgi [[x1,y1,x2,y2,renk,yazı,görünür]]
export function H(pt, r = 'm', { ac = [], kos = [], ken = [], tik = [], par = [], dik = [], cizgi = [], dikC = [], yaylar = [] } = {}) {
  const p = pt.split(' ').map(q => q.split(',').map(Number)), n = p.length, ox = p.reduce((a, q) => a + q[0], 0) / n, oy = p.reduce((a, q) => a + q[1], 0) / n, d = p.map(q => q.join(',')).join(' ');
  let s = `<polygon points="${p.map(q => `${q[0]},${q[1] + 5}`).join(' ')}" fill="${A[r]}" stroke="${A[r]}" stroke-width="7" stroke-linejoin="round"/><polygon points="${d}" fill="${R[r]}" stroke="${R[r]}" stroke-width="7" stroke-linejoin="round"/><polygon points="${d}" fill="#fff" opacity=".82"/>`, t0 = .15;
  const yon = (i, j) => Math.atan2(-(p[j][1] - p[i][1]), p[j][0] - p[i][0]) / DR;
  for (const [i, k, t, gor, bb = 25] of ac) { let a = yon(i, (i + 1) % n), b = yon(i, (i + n - 1) % n), f = ((b - a) % 360 + 360) % 360; if (f > 180) { a = b; f = 360 - f; } const [tx, ty] = uc(p[i][0], p[i][1], a + f / 2, bb + (f < 50 ? 20 : 15)); s += gorun(gor, t0, aciDolgu(p[i][0], p[i][1], bb, a, a + f, k) + (t ? yz(tx, ty, t, 15, k) : '')); if (!gor) t0 += .3; }
  for (const i of dik) s += c(t0 += .12, dikIsaret(p[i][0], p[i][1], Math.min(...[yon(i, (i + 1) % n), yon(i, (i + n - 1) % n)].map((a, _, l) => { const o = l[1 - _]; return ((o - a) % 360 + 360) % 360 < 180 ? a : 999; }))));
  for (const [i, k] of par) { const q = p[(i + 1) % n]; s += c(t0, hat(p[i][0], p[i][1], q[0], q[1], k, 8), 'sol'); t0 += .2; }
  for (const [i, j, k = 'k'] of kos) { s += c(t0, yol(`M${p[i]}L${p[j]}`, k, 4), 'ciz'); t0 += .22; }
  for (const [i, k] of tik) { const q = p[(i + 1) % n], mx = (p[i][0] + q[0]) / 2, my = (p[i][1] + q[1]) / 2, a = Math.atan2(q[1] - p[i][1], q[0] - p[i][0]); let z = ''; for (let m = 0; m < k; m++) { const o = (m - (k - 1) / 2) * 6, cx = mx + Math.cos(a) * o, cy = my + Math.sin(a) * o; z += hat(cx - Math.sin(a) * 8, cy + Math.cos(a) * 8, cx + Math.sin(a) * 8, cy - Math.cos(a) * 8, 'k', 3.4); } s += c(t0, z); t0 += .12; }
  for (const [x1, y1, x2, y2, k, t, gor] of cizgi) { s += gorun(gor, t0, hat(x1, y1, x2, y2, k, 4.4) + (t ? rozet((x1 + x2) / 2, (y1 + y2) / 2, t, k, 14) : ''), 'sol'); if (!gor) t0 += .25; }
  for (const [x, y, a, b, k, t] of yaylar) { const [tx, ty] = uc(x, y, (a + b) / 2, 48); s += c(t0, aciDolgu(x, y, 25, a, b, k) + yz(tx, ty, t, 17, k)); }
  for (const [x, y, a] of dikC) s += c(t0, dikIsaret(x, y, a, 11), 'sol');
  for (const [i, t, k = 'l', gor] of ken) { const q = p[(i + 1) % n], mx = (p[i][0] + q[0]) / 2, my = (p[i][1] + q[1]) / 2, u = Math.hypot(mx - ox, my - oy) || 1, a = Math.atan2(q[1] - p[i][1], q[0] - p[i][0]), yn = Math.sign((mx - ox) * -Math.sin(a) + (my - oy) * Math.cos(a)) || 1; s += gorun(gor, t0, yz(mx - Math.sin(a) * yn * 19, my + Math.cos(a) * yn * 19, t, 17, k)); if (!gor) t0 += .2; }
  return svg(s);
}
// Paralelkenarın ucunu kes, öbür yana taşı
export const kesTasi = (t, h) => svg(`<polygon points="100,36 250,36 210,136 100,136" fill="${A.m}" transform="translate(0 5)"/>${git(.4, 150, 0, `<polygon points="100,36 100,136 60,136" fill="${R.s}"/>`)}<polygon points="100,36 250,36 210,136 100,136" fill="${R.m}"/>${hat(100, 38, 100, 134, 'c', 3, 'stroke-dasharray="6 6"')}${rozet(124, 88, h, 'k')}${rozet(150, 162, t, 'l')}`);
// Üçgenin eşini çevirip yanına koy: paralelkenar olur
export const ikiUcgen = (t, h) => svg(`<g class="c" style="--d:.2s"><g class="git" style="--d:.5s;--x:0px;--y:0px;--a:180deg;transform-box:view-box;transform-origin:160px 88px"><polygon points="50,138 210,138 110,38" fill="${R.s}"/></g></g><polygon points="50,138 210,138 110,38" fill="${A.m}" transform="translate(0 4)"/><polygon points="50,138 210,138 110,38" fill="${R.m}"/>${hat(110, 42, 110, 136, 'c', 3, 'stroke-dasharray="6 6"')}${rozet(110, 98, h, 'k')}${rozet(130, 162, t, 'l')}`);
// Çember: ne: 'r' yarıçap, 'c' çap, 'i' ikisi, 'y' çeyrek yay
export function O(ne, t, t2) {
  const x = 160, y = 88, r = 68; let s = `<circle cx="${x}" cy="${y + 4}" r="${r}" fill="#fff" stroke="${A.m}" stroke-width="7"/><circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${R.m}" stroke-width="7"/>`;
  if (ne === 'r' || ne === 'i') s += c(.15, yol(`M${x} ${y}L${n1(x + r * .8)} ${n1(y - r * .6)}`, 'k', 5), 'ciz') + (t ? c(.6, rozet(x + 20, y - 34, t, 'k')) : '');
  if (ne === 'c' || ne === 'i') s += c(ne === 'i' ? .7 : .15, yol(`M${x - r} ${y}L${x + r} ${y}`, 'y', 5), 'ciz') + c(ne === 'i' ? 1.1 : .6, rozet(ne === 'i' ? x - 22 : x, y + 22, ne === 'i' ? t2 : t, 'y'));
  if (ne === 'y') s += hat(x, y, x + r, y, 'l', 4) + hat(x, y, x, y - r, 'l', 4) + dikIsaret(x, y, 0, 15) + c(.25, yol(yay(x, y, r, 0, 90), 'k', 10), 'ciz') + c(.9, rozet(x + 84, y - 58, t, 'k', 17));
  return svg(s + top(x, y, 5.5, 'l'));
}
// Tekerlek bir tur yuvarlanır; yerde çapın üç katından biraz uzun iz kalır
export function teker(et) {
  const r = 32, x = 48, y = 104, u = 2 * Math.PI * r, t = `<circle cx="${x}" cy="${y}" r="${r}" fill="${R.s}" stroke="${R.l}" stroke-width="5"/>${hat(x - r, y, x + r, y, 'l', 3)}${hat(x, y - r, x, y + r, 'l', 3)}${hat(x, y, x, y + r, 'k', 5)}${top(x, y, 5, 'l')}`; let s = `<rect x="10" y="139" width="300" height="5" rx="2.5" fill="${A.g}"/>`;
  s += c(.3, hat(x, 141, x + u, 141, 'k', 6), 'en uzun'); for (let i = 0; i < 3; i++) s += c(1.5 + i * .25, `<rect x="${n1(x + i * 2 * r + 1)}" y="152" width="${2 * r - 2}" height="18" rx="6" fill="${R.m}"/>${yz(x + (2 * i + 1) * r, 161, 'çap', 13, '#fff')}`); s += c(2.3, `<rect x="${n1(x + 6 * r + 1)}" y="152" width="${n1(u - 6 * r - 1)}" height="18" rx="3" fill="${R.y}"/>`);
  return svg(s + `<g class="git uzun" style="--d:.3s;--x:${n1(u)}px;--y:0px;--a:0deg"><g class="git uzun" style="--d:.3s;--x:0px;--y:0px;--a:360deg;transform-box:view-box;transform-origin:${x}px ${y}px">${t}</g></g>` + (et ? c(2.5, rozet(150, 40, et, 'l', 17)) : ''));
}
// Robot yolu: kare sayısı, başlangıç, yol "SSYY" (S sağ, O sol, Y yukarı, A aşağı), engeller
export function Q(w, h, [x, y], yolu, engel = []) {
  const b = Math.min(40, 164 / h), x0 = 160 - w * b / 2, y0 = 90 - h * b / 2, m = (i, j) => [x0 + i * b + b / 2, y0 + (h - 1 - j) * b + b / 2], Y_ = { S: [1, 0], O: [-1, 0], Y: [0, 1], A: [0, -1] }; let s = '', d = .2;
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) { const [a, e] = m(i, j); s += `<rect x="${n1(a - b / 2 + 1.5)}" y="${n1(e - b / 2 + 1.5)}" width="${n1(b - 3)}" height="${n1(b - 3)}" rx="6" fill="${engel.some(q => q[0] === i && q[1] === j) ? R.y : '#fff'}"/>`; }
  const [rx, ry] = m(x, y); let iz = '', p = [x, y]; for (const k of yolu) { const a = m(...p); p = [p[0] + Y_[k][0], p[1] + Y_[k][1]]; const e = m(...p); iz += c(d, hat(a[0], a[1], e[0], e[1], 'k', 5) + top(e[0], e[1], 5, 'k'), 'sol'); d += .3; }
  const [fx, fy] = m(...p); return svg(s + iz + blok(rx - 11, ry - 11, 22, 21, 'm', 6) + `<circle cx="${rx - 4}" cy="${ry - 1}" r="2.6" fill="#fff"/><circle cx="${rx + 4}" cy="${ry - 1}" r="2.6" fill="#fff"/>` + hat(fx - 6, fy + 11, fx - 6, fy - 12, 'l', 3) + `<path d="M${fx - 5} ${fy - 12}l16 6l-16 6z" fill="${R.s}"/>`);
}

// ---------- serbest sahne ----------
// Parçalar: [tür, ...]. Büyük harfli tür ön yüzde de görünür, küçük harfli arkada sırayla gelir.
// n nokta [x,y,ad,renk,dx,dy] · h çizgi [x1,y1,x2,y2,renk,ok ucu 0|1|2,kalınlık] · k kesikli [x1,y1,x2,y2,renk] · r rozet [x,y,yazı,renk] · y yazı [x,y,yazı,boy,renk]
// a açı [x,y,yarıçap,başı,sonu,renk,yazı] · d dik işareti [x,y,açı] · g çokgen [noktalar,renk] · c çember [x,y,r,renk,doluluk] · t eşlik çizgisi [x,y,açı] · p daire dilimi [x,y,r,başı,sonu,renk]
export function W(...o) {
  let d = .15, s = ''; const ok = (x1, y1, x2, y2, r, w) => { const a = Math.atan2(y2 - y1, x2 - x1), u = q => `${n1(x2 - Math.cos(a + q) * 13)} ${n1(y2 - Math.sin(a + q) * 13)}`; return yol(`M${u(.55)}L${n1(x2)} ${n1(y2)}L${u(-.55)}`, r, w); };
  for (const [t, ...a] of o) {
    const gor = t === t.toUpperCase(), q = t.toLowerCase(); let ic, tur = '';
    if (q === 'n') { const [x, y, ad, r = 'l', dx = 0, dy = -19] = a; ic = top(x, y, 6.5, r) + (ad ? yz(x + dx, y + dy, ad, 18, r) : ''); }
    else if (q === 'h') { const [x1, y1, x2, y2, r = 'l', u = 0, w = 4.5] = a; ic = `<g>${yol(`M${x1} ${y1}L${x2} ${y2}`, r, w)}</g>` + (u ? `<g>${ok(x1, y1, x2, y2, r, w)}${u > 1 ? ok(x2, y2, x1, y1, r, w) : ''}</g>` : ''); tur = u ? 'sol' : 'ciz'; }
    else if (q === 'k') { ic = hat(a[0], a[1], a[2], a[3], a[4] || 'l', 3.4, 'stroke-dasharray="7 7"'); tur = 'sol'; }
    else if (q === 'r') ic = rozet(a[0], a[1], a[2], a[3] || 'l', a[4] || 15);
    else if (q === 'y') ic = yz(a[0], a[1], a[2], a[3] || 17, a[4] || 'l');
    else if (q === 'a') { const [x, y, rr, b, e, r = 'k', yazi] = a, [tx, ty] = uc(x, y, (b + e) / 2, rr + 19); ic = aciDolgu(x, y, rr, b, e, r) + (yazi ? yz(tx, ty, yazi, 16, r) : ''); }
    else if (q === 'd') ic = dikIsaret(a[0], a[1], a[2] || 0, 14);
    else if (q === 'g') { const r = a[1] || 'm'; ic = `<polygon points="${a[0]}" fill="#fff" opacity=".85"/><polygon points="${a[0]}" fill="${R[r]}" fill-opacity=".18" stroke="${R[r]}" stroke-width="4" stroke-linejoin="round"/>`; }
    else if (q === 'c') ic = `<circle cx="${a[0]}" cy="${a[1]}" r="${a[2]}" fill="#fff"/><circle cx="${a[0]}" cy="${a[1]}" r="${a[2]}" fill="${R[a[3] || 'm']}" fill-opacity="${a[4] || .1}" stroke="${R[a[3] || 'm']}" stroke-width="4.5"/>`;
    else if (q === 'p') ic = `<path d="${yay(a[0], a[1], a[2], a[3], a[4])}L${a[0]} ${a[1]}z" fill="${R[a[5] || 'k']}" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>`;
    else { const e = (a[2] || 0) * DR; ic = hat(a[0] - Math.sin(e) * 8, a[1] - Math.cos(e) * 8, a[0] + Math.sin(e) * 8, a[1] + Math.cos(e) * 8, 'k', 3.6); }
    s += gorun(gor, d, ic, tur); if (!gor) d += .28;
  }
  return svg(s);
}
// Birim küplerden kutu: en, boy, yükseklik; et: [en, boy, yükseklik yazısı]; tek: küplere bölünmeden; gor: önde dolu görünür
export function kutu(a, b, h, { r = 'm', et = [], tek, gor } = {}) {
  const cs = .866, u = Math.min(214 / ((a + b) * cs), 134 / ((a + b) * .5 + h)), ox = 160 + (b - a) * cs * u / 2, oy = 90 - ((a + b) * .5 - h) * u / 2, P_ = (i, j, k) => `${n1(ox + (i - j) * cs * u)},${n1(oy + (i + j) * .5 * u - k * u)}`;
  const yuz = (l, f, o) => `<polygon points="${l.map(q => P_(...q)).join(' ')}" fill="${f}"${o} stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/>`, blk = (i, j, k, x, y, z) => yuz([[i, j, k + z], [i + x, j, k + z], [i + x, j + y, k + z], [i, j + y, k + z]], R[r], '') + `<polygon points="${[[i, j, k + z], [i + x, j, k + z], [i + x, j + y, k + z], [i, j + y, k + z]].map(q => P_(...q)).join(' ')}" fill="#fff" opacity=".28"/>` + yuz([[i, j + y, k], [i + x, j + y, k], [i + x, j + y, k + z], [i, j + y, k + z]], R[r], '') + yuz([[i + x, j, k], [i + x, j + y, k], [i + x, j + y, k + z], [i + x, j, k + z]], A[r], '');
  const tel = l => `<path d="M${l.map(q => P_(...q)).join('L')}" fill="none" stroke="${A.g}" stroke-width="2.4" stroke-dasharray="5 5" stroke-linejoin="round"/>`;
  let s = tel([[0, b, 0], [a, b, 0], [a, 0, 0], [a, 0, h], [0, 0, h], [0, b, h], [0, b, 0]]) + tel([[0, b, h], [a, b, h], [a, 0, h]]) + tel([[a, b, 0], [a, b, h]]), d = .15;
  if (tek) s += gorun(gor, d, blk(0, 0, 0, a, b, h)); else for (let k = 0; k < h; k++) { let q = ''; for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) if (k === h - 1 || i === a - 1 || j === b - 1) q += blk(i, j, k, 1, 1, 1); s += gorun(gor, d, q, 'dus'); d += .32; }
  const yaz = (q, dx, dy, t) => { const [x, y] = P_(...q).split(',').map(Number); return yz(x + dx, y + dy, t, 17); };
  if (et[0]) s += yaz([a / 2, b, 0], -14, 13, et[0]); if (et[1]) s += yaz([a, b / 2, 0], 14, 13, et[1]); if (et[2]) s += yaz([a, 0, h / 2], 22, 0, et[2]);
  return svg(s);
}
// Prizmanın açınımı; yazi: yüzlere alan yaz
export function acinim(a, b, h, yazi) {
  const u = Math.min(300 / (2 * a + 2 * b), 164 / (h + 2 * b)), x0 = 160 - (a + b) * u, y0 = 90 - h * u / 2, l = [[0, 0, a, h, 'm'], [a, 0, b, h, 'k'], [a + b, 0, a, h, 'm'], [2 * a + b, 0, b, h, 'k'], [0, -b, a, b, 's'], [0, h, a, b, 's']];
  return svg(l.map(([x, y, w, v]) => `<rect x="${n1(x0 + x * u)}" y="${n1(y0 + y * u)}" width="${n1(w * u)}" height="${n1(v * u)}" fill="#fff" stroke="${A.g}" stroke-width="2" stroke-dasharray="5 5"/>`).join('') + l.map(([x, y, w, v, r], i) => c(.15 + i * .2, `<rect x="${n1(x0 + x * u + 1)}" y="${n1(y0 + y * u + 1)}" width="${n1(w * u - 2)}" height="${n1(v * u - 2)}" rx="4" fill="${R[r]}"/>${yazi ? yz(x0 + (x + w / 2) * u, y0 + (y + v / 2) * u, w * v, Math.min(19, w * u * .5, v * u * .7), r === 's' ? 'l' : '#fff') : ''}`)).join(''));
}
// Terazi: her kefede boşlukla ayrılmış ağırlıklar. "-3" arkada kalkar, "+5" arkada gelir, x mor kutu. egim: sola -1, sağa 1
export function J(sol, sag, egim = 0) {
  const kol = egim * 12; let s = `<path d="M160 52L182 164H138z" fill="${R.l}"/><rect x="112" y="160" width="96" height="10" rx="5" fill="${R.l}"/>${hat(62, 52 - kol, 258, 52 + kol, 'l', 7)}${top(160, 52, 8, 's')}`, d = .3;
  [[sol, 62, -kol], [sag, 258, kol]].forEach(([l, x, e]) => {
    const y = 128 + e; s += hat(x, 52 + e, x - 48, y, 'l', 2) + hat(x, 52 + e, x + 48, y, 'l', 2) + `<rect x="${x - 54}" y="${y}" width="108" height="9" rx="4.5" fill="${A.g}"/>`;
    const q = l.split(' ').map(t => { const im = /^[+-]/.test(t) ? t[0] : '', m = im ? t.slice(1) : t; return [im, m, m.includes('x') ? 'p' : 's', Math.max(24, m.length * 10 + 12)]; }), sat = [[]]; let w = 0; for (const o of q) { if (w + o[3] > 104) { sat.push([]); w = 0; } sat.at(-1).push(o); w += o[3] + 2; }
    sat.forEach((z, i) => { let bx = x - z.reduce((t, o) => t + o[3] + 2, -2) / 2; for (const [im, m, r, g] of z) { const ic = blok(bx, y - 27 - i * 27, g, 24, r, 6) + yz(bx + g / 2, y - 15 - i * 27, m, 16, r === 'p' ? '#fff' : 'l'); s += im === '+' ? c(d += .25, ic, 'dus') : im ? `<g class="gider" style="--d:${(d += .15).toFixed(2)}s">${ic}</g>` : ic; bx += g + 2; } });
  });
  return svg(s);
}
// Önce dengede, arkada bir kefesi ağır basan terazi
export const JE = (sol, sag, sol2, egim) => { const ic = t => t.replace(/^<svg[^>]*>|<\/svg>$/g, ''); return svg(`<g class="gider" style="--d:.3s">${ic(J(sol, sag))}</g>` + c(.4, ic(J(sol2, sag, egim)))); };
// Daire grafiği: [derece, renk, yazı, önde görünür mü]
export function dg(...l) {
  const x = 160, y = 90, r = 74; let s = `<circle cx="${x}" cy="${y + 4}" r="${r + 5}" fill="${A.g}"/><circle cx="${x}" cy="${y}" r="${r + 5}" fill="#fff"/>`, a = 0;
  l.forEach(([d, k, t, gor], i) => { const o = (a + d / 2) * DR; s += gorun(gor, .15 + i * .28, `<path d="${dilim(x, y, r, a * DR, (a + d) * DR)}" fill="${R[k]}" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/>${t ? yz(x + Math.sin(o) * r * .6, y - Math.cos(o) * r * .6, t, 16, k === 's' || k === 'g' ? 'l' : '#fff') : ''}`); a += d; });
  return svg(s);
}
// Çizgi grafiği: değerler, adlar
export function cg(deg, ad, ust) {
  const mx = ust || Math.max(...deg), x = i => 50 + i * 240 / (deg.length - 1), y = v => 146 - v / mx * 112; let s = hat(30, 150, 306, 150, 'l', 4) + hat(30, 150, 30, 20, 'l', 4);
  deg.forEach((v, i) => { if (i) s += c(.2 + i * .25, yol(`M${n1(x(i - 1))} ${n1(y(deg[i - 1]))}L${n1(x(i))} ${n1(y(v))}`, 'm', 4.5), 'ciz'); }); deg.forEach((v, i) => { s += top(x(i), y(v), 6.5, 'k') + yz(x(i), y(v) - 17, v, 14) + yz(x(i), 168, ad[i], 13); }); return svg(s);
}
// Cebir karoları: satırlar [yazı, önde görünür mü]. x uzun karo, 1 birim karo, X ve I eksi olanlar, k kare (x²), boşluk ara
export function KR(...sat) {
  const g = { x: 50, X: 50, 1: 22, I: 22, k: 50, ' ': 14 }, h = t => t.includes('k') ? 50 : 24, top_ = sat.reduce((a, q) => a + h(q[0]) + 12, -12); let y = 90 - top_ / 2, s = '', d = .15; const ol = Math.min(1, 306 / Math.max(...sat.map(q => [...q[0]].reduce((a, k) => a + g[k] + 3, -3))));
  for (const [t, gor] of sat) { let x = 160 - [...t].reduce((a, k) => a + g[k] + 3, -3) * ol / 2; for (const k of t) { const w = g[k] * ol; if (k !== ' ') { const r = k === 'x' ? 'm' : k === 'k' ? 'p' : k === '1' ? 's' : 'k', H = k === 'k' ? w : 22; s += gorun(gor, d, blok(x, y, w, H, r) + yz(x + w / 2, y + H / 2, { x: 'x', X: '−x', 1: '1', I: '−1', k: 'x²' }[k], k === 'I' ? 13 : 15, k === '1' ? 'l' : '#fff'), 'dus'); if (!gor) d += .11; } x += w + 3 * ol; } y += h(t) + 12; if (!gor) d += .15; }
  return svg(s);
}
// Artı eksi pulları: p artı, n eksi; eşleşenler arkada birbirini götürür. ayri: götürme yok
export function SF(p, n, ayri) {
  const k = Math.max(p, n), b = Math.min(42, 300 / k), r = b * .41, x = i => 160 + (i - (k - 1) / 2) * b, es = ayri ? 0 : Math.min(p, n), pul = (i, y, a) => { const ic = top(x(i), y, r, a ? 'm' : 'k') + hat(x(i) - r * .4, y, x(i) + r * .4, y, 'c', 3.2) + (a ? hat(x(i), y - r * .4, x(i), y + r * .4, 'c', 3.2) : ''); return i < es ? `<circle cx="${n1(x(i))}" cy="${y}" r="${n1(r)}" fill="none" stroke="${A.g}" stroke-width="1.8" stroke-dasharray="4 4"/><g class="gider" style="--d:${(.4 + i * .22).toFixed(2)}s">${ic}</g>` : ic; }, tek = !p || !n; let s = '';
  for (let i = 0; i < p; i++) s += pul(i, tek ? 90 : 64, 1); for (let i = 0; i < n; i++) s += pul(i, tek ? 90 : 116, 0); return svg(s);
}
