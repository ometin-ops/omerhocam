// Şehir oyununun 3B modelleri. Hepsi kodla kurulur (dışarıdan model dosyası yok), mat ve pahlı "kil" görünümü.
// Her model tek bir geometriye birleştirilir, renkler köşelerde durur: onlarca bina telefonda da akıcı kalır.
// Birim: 1 = bir kare. Ön yüz +z, taban y = 0, orta nokta (0,0).
import * as T from './uc-boyut.js';
import { YUKSELT, SAHIL, EFSANE, palmiye } from './sehir-yukselt.js';
export { palmiye };

// Boya seçenekleri: [ana, koyu, açık]
export const RENKLER = [
  ['#EE8456', '#CF6238', '#F9BD9C'], ['#F7CB56', '#DFA52E', '#FCE49B'], ['#6FC28A', '#479C66', '#B2E2BF'],
  ['#74ACEC', '#4A82CB', '#B7D6F8'], ['#9C89E0', '#7461BF', '#CFC4F4'], ['#F19BB7', '#D66F93', '#FACFDC'],
];
export const MEVSIM = {
  ilkbahar: { cim: '#8FCF86', cimk: '#79BE74', yaprak: ['#5FAF63', '#4E9C57', '#7CC47A'], agac: ['#F4A9C4', '#EE90B3', '#FBC8D9'] },
  yaz: { cim: '#86CB78', cimk: '#70B967', yaprak: ['#4FA65A', '#3F9250', '#69BD6C'], agac: ['#5DB866', '#4CA559', '#7ACB7C'] },
  sonbahar: { cim: '#C6CC78', cimk: '#B2B863', yaprak: ['#7FA45A', '#6B914C', '#97B86B'], agac: ['#F0994A', '#E07F35', '#F8BA62'] },
  kis: { cim: '#E3EEFF', cimk: '#D3E2FA', yaprak: ['#6FA98F', '#5B957C', '#E9F4F6'], agac: ['#C9DDE8', '#B4CDDC', '#F2F8FC'], kar: true },
};
const KREM = '#FFF3DF', BEYAZ = '#FBF8F4', CAM = '#6C7AA8', CAMA = '#9CC6EC', KOYU = '#45466A', METAL = '#C9CBDD', AHSAP = '#C08A5B', AHSAPK = '#97663F', TAS = '#D5CEE4', TASK = '#B5ACCB', KIRMIZI = '#E8604F', SU = '#63C0EE', SUA = '#9ADBF7', KUM = '#F4DCA6';

const M4 = new T.Matrix4(), Q = new T.Quaternion(), EU = new T.Euler(), V = new T.Vector3(), OL = new T.Vector3(), RK = new T.Color();
const depo = new Map();
const sakla = (k, f) => { if (!depo.has(k)) { let g = f(); if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); depo.set(k, g); } return depo.get(k); };
const G90 = Math.PI / 2;

export class Yapi {
  constructor() { this.liste = []; this.parca = []; this.yazilar = []; }
  ekle(geo, renk, x, y, z, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
    const g = geo.clone(); M4.compose(V.set(x, y, z), Q.setFromEuler(EU.set(rx, ry, rz)), OL.set(sx, sy, sz)); g.applyMatrix4(M4);
    const n = g.attributes.position.count, a = new Float32Array(n * 3); RK.set(renk);
    for (let i = 0; i < n; i++) { a[i * 3] = RK.r; a[i * 3 + 1] = RK.g; a[i * 3 + 2] = RK.b; }
    g.setAttribute('color', new T.BufferAttribute(a, 3)); this.liste.push(g); return this;
  }
  // Kutu: (x, z) orta, y taban. pah: köşe yumuşaklığı
  k(x, y, z, w, h, d, renk, pah = .035, o) {
    const p = Math.min(pah, w / 2.05, h / 2.05, d / 2.05), kucuk = p < .012;
    return this.ekle(sakla(`k${w}|${h}|${d}|${p}`, () => kucuk ? new T.BoxGeometry(w, h, d) : new T.RoundedBoxGeometry(w, h, d, p > .07 ? 3 : 1, p)), renk, x, y + h / 2, z, o);
  }
  s(x, y, z, r, h, renk, r2 = r, n = 20, o) { return this.ekle(sakla(`s${r}|${r2}|${h}|${n}`, () => new T.CylinderGeometry(r2, r, h, n)), renk, x, y + h / 2, z, o); }
  t(x, y, z, r, renk, o) { return this.ekle(sakla(`t${r > .12 ? 1 : 0}`, () => new T.SphereGeometry(1, r > .12 ? 18 : 10, r > .12 ? 12 : 7)), renk, x, y, z, { ...o, sx: r * (o?.sx || 1), sy: r * (o?.sy || 1), sz: r * (o?.sz || 1) }); }
  h(x, y, z, r, k, renk, o, yay = Math.PI * 2) { return this.ekle(sakla(`h${r}|${k}|${yay}`, () => new T.TorusGeometry(r, k, 8, 28, yay)), renk, x, y, z, o); }
  // İki nokta arası çubuk
  c(a, b, r, renk, n = 8) {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), u = A.distanceTo(B); const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); const e = new T.Euler().setFromQuaternion(q); const m = A.add(B).multiplyScalar(.5);
    return this.ekle(sakla(`s${r}|${r}|${u.toFixed(3)}|${n}`, () => new T.CylinderGeometry(r, r, u, n)), renk, m.x, m.y, m.z, { rx: e.x, ry: e.y, rz: e.z });
  }
  // Yandan görünüşü verilen şekli d kalınlığında çıkarır (x-y düzlemi)
  e(noktalar, d, renk, x, y, z, o, pah = .02) {
    return this.ekle(sakla('e' + noktalar.join() + d + pah, () => { const s = new T.Shape(noktalar.map(p => new T.Vector2(p[0], p[1]))); const g = new T.ExtrudeGeometry(s, { depth: d - pah * 2, bevelEnabled: pah > 0, bevelSize: pah, bevelThickness: pah, bevelSegments: 1, curveSegments: 10 }); g.translate(0, 0, -(d - pah * 2) / 2); return g; }), renk, x, y, z, o);
  }
  // Beşik çatı: w genişlik (x), d derinlik (z)
  cati(x, y, z, w, h, d, renk, kalin = .09) {
    const e = w / 2; this.e([[-e, 0], [0, h], [e, 0], [e - .02, -kalin], [0, h - kalin * 1.3], [-e + .02, -kalin]], d, renk, x, y, z, undefined, .012); return this;
  }
  kalkan(x, y, z, w, h, d, renk) { return this.e([[-w / 2, 0], [0, h], [w / 2, 0]], d, renk, x, y, z, undefined, 0); }
  // Pencere / kapı. yon: 0 ön, 1 sağ, 2 arka, 3 sol
  pen(x, y, z, w, h, yon = 0, cerceve = BEYAZ, cam = CAM) {
    const ry = yon * G90, nx = Math.sin(ry), nz = Math.cos(ry);
    this.k(x, y, z, w + .07, h + .07, .05, cerceve, .015, { ry });
    return this.k(x + nx * .012, y + .035, z + nz * .012, w, h, .05, cam, .01, { ry });
  }
  kapi(x, y, z, w, h, yon = 0, renk = AHSAPK, cerceve = BEYAZ) {
    const ry = yon * G90, nx = Math.sin(ry), nz = Math.cos(ry), tx = Math.cos(ry), tz = -Math.sin(ry);
    this.k(x, y, z, w + .08, h + .05, .06, cerceve, .015, { ry }).k(x + nx * .015, y, z + nz * .015, w, h, .06, renk, .015, { ry });
    return this.t(x + nx * .05 + tx * w * .32, y + h * .45, z + nz * .05 + tz * w * .32, .018, '#FFD66B');
  }
  // w×d gövdenin dört yüzüne pencere dizer. atla: { yon: [sütunlar] }
  pencereler(w, d, y, h, { on = 2, yan = 2, pw = .2, ph = .24, kat = 1, ara = .5, cam = CAM, atla = {}, cerceve = BEYAZ } = {}) {
    for (let f = 0; f < kat; f++) for (let yon = 0; yon < 4; yon++) {
      const n = yon % 2 ? yan : on, L = yon % 2 ? d : w, u = (yon % 2 ? w : d) / 2;
      for (let i = 0; i < n; i++) { if (f === 0 && atla[yon]?.includes(i)) continue; const t = (i + .5) / n * L - L / 2, s = Math.sin(yon * G90), c = Math.cos(yon * G90); this.pen(s * u + c * t, y + f * ara, c * u - s * t, pw, ph, yon, cerceve, cam); }
    }
    return this;
  }
  // Kenarı yüksek düz çatı
  duzcati(w, d, y, renk, ic) { return this.k(0, y, 0, w + .12, .13, d + .12, renk, .04).k(0, y + .1, 0, w - .06, .05, d - .06, ic, .02); }
  klima(x, y, z) { return this.k(x, y, z, .26, .15, .2, '#EDEBF3', .02).s(x, y + .13, z, .07, .03, KOYU, .07, 12); }
  tente(x, y, z, w, renk, yon = 0) {
    const ry = yon * G90, n = Math.max(3, Math.round(w / .16)), a = w / n;
    for (let i = 0; i < n; i++) { const t = (i + .5) * a - w / 2; this.k(x + Math.cos(ry) * t + Math.sin(ry) * .12, y, z - Math.sin(ry) * t + Math.cos(ry) * .12, a, .035, .32, i % 2 ? BEYAZ : renk, .008, { ry, rx: 0, rz: 0 }).k(x + Math.cos(ry) * t + Math.sin(ry) * .275, y - .07, z - Math.sin(ry) * t + Math.cos(ry) * .275, a, .09, .025, i % 2 ? BEYAZ : renk, .008, { ry }); }
    return this;
  }
  yazi(metin, x, y, z, h, { ry = 0, renk = '#FFFFFF' } = {}) { this.yazilar.push({ metin, x, y, z, h, ry, renk }); return this; }
  // Yaprakla kaplı hacim: şekil(u, v) yüzey noktası verir
  yaprak(n, r, renkler, sekil, tohum = 1) {
    let t = tohum * 7919; const rs = () => (t = t * 16807 % 2147483647) / 2147483647;
    const g = sakla('yp', () => { const e = new T.SphereGeometry(1, 4, 2).toNonIndexed(); e.computeVertexNormals(); return e; });
    for (let i = 0; i < n; i++) { const p = sekil(rs(), rs(), rs), k = r * (.75 + rs() * .5); this.ekle(g, renkler[(rs() * renkler.length) | 0], ...p, { rx: rs() * 3, ry: rs() * 3, rz: rs() * 3, sx: k, sy: k * .55, sz: k }); }
    return this;
  }
  hareket(tur, p, hiz, kur, ek = {}) { const b = new Yapi(); kur(b); this.parca.push({ tur, p, hiz, yapi: b, ...ek }); return this; }
  bitir() {
    const g = T.mergeGeometries(this.liste, false); const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
    // Tabana yakın ve aşağı bakan yüzeyler hafif koyulaşır (yumuşak köşe gölgesi)
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), f = (.82 + .18 * Math.min(1, Math.max(0, y / .55))) * (n.getY(i) < -.5 ? .8 : 1), k = y < .07 && n.getY(i) > .5 ? 1 : f; c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); }
    return g;
  }
}

// ---------------------------------------------------------------- ortak parçalar
const selvi = (b, x, z, h, s, t = 1) => { b.s(x, 0, z, .05, .16, AHSAPK, .05, 8).ekle(sakla('slv', () => new T.SphereGeometry(1, 12, 10)), s.yaprak[1], x, .14 + h / 2, z, { sx: h * .2, sy: h * .5, sz: h * .2 }); return b.yaprak(210, .05 + h * .012, s.yaprak, (u, v) => { const a = u * 6.283, y = .02 + v * .96, r = Math.sqrt(y * (1 - y)) * 2 * h * .2 * (1.12 - y * .22); return [x + Math.cos(a) * r, .14 + y * h, z + Math.sin(a) * r]; }, t); };
const topAgac = (b, x, z, r, h, renk, t = 1) => { b.s(x, 0, z, .065, h, AHSAPK, .05, 8); const y = h + r * .78; b.t(x, y, z, r * .93, renk[1]); return b.yaprak(230, .055 + r * .1, renk, (u, v) => { const a = u * 6.283, p = Math.acos(2 * v - 1); return [x + Math.sin(p) * Math.cos(a) * r, y + Math.cos(p) * r * .92, z + Math.sin(p) * Math.sin(a) * r]; }, t); };
const lamba = (b, x, z, yon = 0, h = 1.35) => { const dx = Math.sin(yon) * .3, dz = Math.cos(yon) * .3; return b.s(x, 0, z, .055, .14, BEYAZ, .045, 10).s(x, .1, z, .022, h, BEYAZ, .018, 8).c([x, h + .08, z], [x + dx, h + .14, z + dz], .017, BEYAZ).k(x + dx, h + .1, z + dz, .1, .045, .16, BEYAZ, .02, { ry: yon }).k(x + dx, h + .085, z + dz, .07, .02, .12, '#FFE7A3', .005, { ry: yon }); };
const bank = (b, x, z, ry = 0) => { const c = Math.cos(ry), s = Math.sin(ry), P = (dx, dz) => [x + c * dx + s * dz, z - s * dx + c * dz]; for (const dz of [-.05, .05, .15]) { const [a, d] = P(0, dz); b.k(a, .15, d, .62, .03, .075, AHSAP, .01, { ry }); } for (const y of [.24, .33]) { const [a, d] = P(0, -.12); b.k(a, y, d, .62, .07, .03, AHSAP, .01, { ry }); } for (const dx of [-.24, .24]) { const [a, d] = P(dx, .04); b.k(a, 0, d, .035, .16, .24, KOYU, .008, { ry }); const [e, f] = P(dx, -.14); b.k(e, 0, f, .035, .4, .03, KOYU, .008, { ry }); } return b; };
const cicekler = (b, x, z, n, r, renkler, t = 3) => { let q = t * 911; const rs = () => (q = q * 16807 % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { const a = rs() * 6.283, d = Math.sqrt(rs()) * r, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, h = .09 + rs() * .09; b.s(X, 0, Z, .009, h, '#4E9C57', .009, 5).t(X, h, Z, .042, renkler[i % renkler.length], { sy: .6 }).t(X, h + .02, Z, .018, '#FFE28A'); } return b; };
const saksi = (b, x, y, z, renk, yap) => b.k(x, y, z, .2, .12, .2, renk, .02).t(x, y + .19, z, .115, yap[0]).yaprak(40, .035, yap, (u, v) => { const a = u * 6.283, p = Math.acos(2 * v - 1); return [x + Math.sin(p) * Math.cos(a) * .12, y + .19 + Math.cos(p) * .12, z + Math.sin(p) * Math.sin(a) * .12]; });
const yol = (b, x, z, w, d, r = '#E7DFEF') => b.k(x, 0, z, w, .035, d, r, .015);
const tasit = (b, c, { kasa = 0 } = {}) => {
  for (const x of [-.27, .28]) for (const z of [-.17, .17]) b.s(x, .0, z, .085, .07, '#34344F', .085, 14, { rx: G90 }).s(x, .0, z + Math.sign(z) * .012, .04, .07, '#E4E2EE', .04, 10, { rx: G90 });
  // Tekerleklerin merkezi y = .085
  b.k(0, .08, 0, .94, .16, .4, c[0], .05).k(0, .075, 0, .97, .05, .38, KOYU, .015);
  if (kasa) b.k(.08, .22, 0, .3, .16, .36, CAM, .04).k(.08, .35, 0, .27, .045, .34, c[0], .02).k(-.28, .22, 0, .34, .08, .36, c[1], .02).k(-.28, .245, 0, .28, .07, .28, KOYU, .01);
  else b.k(-.04, .22, 0, .5, .15, .355, CAM, .045).k(-.04, .345, 0, .42, .04, .33, c[0], .018).k(-.04, .22, 0, .05, .14, .365, c[0], .01);
  for (const z of [-.14, .14]) b.k(.465, .14, z, .03, .05, .08, '#FFF1B8', .01).k(-.465, .14, z, .03, .05, .08, KIRMIZI, .01);
  return b;
};
// Şişman, sevimli hayvanlar
export const HAYVAN = {
  koyun(b) { b.t(0, .24, 0, .2, '#FFFDF8', { sx: 1.25 }).yaprak(70, .06, ['#FFFDF8', '#F6F0E8'], (u, v) => { const a = u * 6.283, p = Math.acos(2 * v - 1); return [Math.sin(p) * Math.cos(a) * .24, .24 + Math.cos(p) * .19, Math.sin(p) * Math.sin(a) * .19]; }); b.t(.26, .3, 0, .1, '#F4C9BE', { sx: 1.1 }).t(.27, .39, 0, .075, '#FFFDF8'); for (const z of [-1, 1]) b.t(.24, .32, z * .11, .04, '#F0B8AC', { sy: .5 }).t(.345, .32, z * .05, .016, KOYU); for (const x of [-.12, .12]) for (const z of [-.09, .09]) b.s(x, 0, z, .03, .12, '#EBBFB3', .03, 8); },
  tavuk(b) { b.t(0, .17, 0, .125, '#FFF6E8', { sx: 1.15 }).t(.1, .3, 0, .075, '#FFF6E8').ekle(sakla('gaga', () => new T.ConeGeometry(.03, .07, 8)), '#F5A742', .185, .3, 0, { rz: -G90 }).t(.1, .385, 0, .03, KIRMIZI).t(.06, .375, 0, .026, KIRMIZI).t(-.14, .24, 0, .06, '#E9D3B5', { sy: 1.4 }); for (const z of [-1, 1]) b.t(0, .18, z * .11, .07, '#F3DFC2', { sz: .5, sx: 1.2 }).t(.155, .32, z * .045, .012, KOYU).s(.01, 0, z * .045, .01, .08, '#F5A742', .01, 6); },
  kopek(b, r = '#E8B77A') { b.k(0, .1, 0, .34, .19, .19, r, .08).k(.19, .22, 0, .19, .19, .2, r, .07).k(.29, .235, 0, .09, .09, .11, '#FFF3DF', .035).t(.34, .29, 0, .022, KOYU); for (const z of [-1, 1]) b.k(.17, .27, z * .105, .08, .14, .035, '#B9834C', .015).t(.285, .34, z * .055, .015, KOYU).s(.11, 0, z * .06, .032, .13, r, .032, 8).s(-.12, 0, z * .06, .032, .13, r, .032, 8); b.c([-.16, .24, 0], [-.25, .36, 0], .022, r).k(.12, .24, 0, .04, .1, .21, KIRMIZI, .015); },
  ordek(b) { b.t(0, .07, 0, .11, '#FFFDF5', { sx: 1.3, sy: .75 }).t(.11, .19, 0, .06, '#FFFDF5').k(.18, .165, 0, .06, .02, .05, '#F5A742', .008).t(-.13, .11, 0, .04, '#FFFDF5'); for (const z of [-1, 1]) b.t(.14, .205, z * .04, .01, KOYU); },
};
// Tekerlekleri yere oturtmak için taşıt modelleri biraz yukarı kurulur
const tasitYer = (b, x, z, ry, c, o) => { const a = new Yapi(); tasit(a, c, o); a.liste.forEach(g => { M4.compose(V.set(x, .05, z), Q.setFromEuler(EU.set(0, ry, 0)), OL.set(1, 1, 1)); g.applyMatrix4(M4); b.liste.push(g); }); return b; };
const hayvanYer = (b, tur, x, z, ry, k = 1, y = 0) => { const a = new Yapi(); HAYVAN[tur](a); a.liste.forEach(g => { M4.compose(V.set(x, y, z), Q.setFromEuler(EU.set(0, ry, 0)), OL.set(k, k, k)); g.applyMatrix4(M4); b.liste.push(g); }); return b; };
const saha = (b, w, d, renk, kenar = '#E9E3F1') => b.k(0, 0, 0, w, .05, d, kenar, .02).k(0, .03, 0, w - .16, .035, d - .16, renk, .012);
const cizgi = (b, x, z, w, d, y = .064, r = '#FFFFFF') => b.k(x, y - .003, z, w, .008, d, r, 0);
const halkaCizgi = (b, x, z, r, y = .066, renk = '#FFFFFF') => b.ekle(sakla('hc' + r, () => new T.RingGeometry(r - .02, r + .01, 32)), renk, x, y + .002, z, { rx: -G90 });
const telOrgu = (b, w, d, h, renk = KOYU) => { for (const [x1, z1, x2, z2] of [[-w, -d, w, -d], [-w, -d, -w, d], [w, -d, w, d], [-w, d, -w * .3, d], [w * .3, d, w, d]]) { for (const y of [h, h * .55]) b.c([x1 / 2, y, z1 / 2], [x2 / 2, y, z2 / 2], .011, renk, 5); const u = Math.hypot(x2 - x1, z2 - z1) / 2, n = Math.round(u / .45); for (let i = 0; i <= n; i++) b.s((x1 + (x2 - x1) * i / n) / 2, 0, (z1 + (z2 - z1) * i / n) / 2, .013, h, renk, .013, 5); } return b; };
const direkIsik = (b, x, z, h = 1.7) => { const k = Math.hypot(x, z) || 1; return b.s(x, 0, z, .03, h, METAL, .025, 8).k(x - x / k * .05, h - .04, z - z / k * .05, .26, .14, .05, KOYU, .015, { ry: Math.atan2(-x, -z) }).k(x - x / k * .08, h - .02, z - z / k * .08, .21, .1, .03, '#FFF4C9', .01, { ry: Math.atan2(-x, -z) }); };

// ---------------------------------------------------------------- modeller
export const MODEL = {
  // ŞEHİR
  ev(b, c, s) {
    b.k(0, 0, 0, 1.92, .045, 1.92, s.cim, .02); yol(b, -.3, .75, .32, .42);
    b.k(-.05, 0, -.12, 1.4, .82, 1.2, KREM, .03).k(-.05, 0, -.12, 1.44, .09, 1.24, TASK, .02).kalkan(-.05, .8, .455, 1.36, .5, .05, KREM).kalkan(-.05, .8, -.695, 1.36, .5, .05, KREM).cati(-.05, .88, -.12, 1.72, .6, 1.46, c[0], .12);
    b.k(.32, 1.0, -.35, .2, .55, .2, c[1], .02).k(.32, 1.52, -.35, .25, .06, .25, KREM, .02);
    b.kapi(-.3, .04, .49, .27, .52, 0, c[1]).pen(.3, .32, .49, .34, .28).pen(-.05, .94, .49, .2, .2).pen(.66, .32, -.4, .26, .28, 1).pen(.66, .32, .1, .26, .28, 1).pen(-.76, .32, -.15, .3, .28, 3).pen(.2, .32, -.73, .3, .28, 2);
    b.k(.3, .2, .54, .44, .07, .12, c[1], .02); for (const x of [.16, .3, .44]) b.t(x, .3, .55, .05, x === .3 ? '#FFE28A' : '#F48FB1');
    b.tente(-.3, .66, .5, .42, c[0]); topAgac(b, .74, .68, .2, .28, s.agac, 5); b.t(-.78, .12, .74, .13, s.yaprak[0]).yaprak(40, .04, s.yaprak, (u, v) => [-.78 + Math.sin(u * 6.28) * .13 * Math.sin(v * 3.1), .12 + Math.cos(v * 3.1) * .12, .74 + Math.cos(u * 6.28) * .13 * Math.sin(v * 3.1)]);
    b.s(-.75, 0, .38, .02, .26, BEYAZ, .02, 6).k(-.75, .24, .38, .12, .1, .16, c[0], .03);
  },
  kafe(b, c, s) {
    yol(b, 0, 0, 1.92, 1.92); b.k(-.1, 0, -.2, 1.5, .95, 1.35, c[2], .04).k(-.1, 0, -.2, 1.54, .12, 1.39, c[1], .02).k(-.1, .9, -.2, 1.62, .16, 1.47, c[0], .04).k(-.1, 1.02, -.2, 1.4, .06, 1.25, c[1], .02);
    b.k(-.3, .22, .475, .8, .48, .05, BEYAZ, .02).k(-.3, .25, .49, .72, .42, .05, CAM, .01).kapi(.38, .03, .475, .28, .62, 0, c[1]).tente(-.1, .76, .48, 1.36, c[0]).tente(.65, .76, -.2, 1.1, c[0], 1).k(.65, .22, -.2, .05, .46, .8, BEYAZ, .02).k(.665, .25, -.2, .05, .4, .72, CAM, .01);
    b.yazi('KAFE', -.1, .985, .545, .15, { renk: '#FFFFFF' });
    b.s(-.45, 1.05, -.3, .13, .06, BEYAZ, .17, 20).s(-.45, 1.09, -.3, .17, .28, BEYAZ, .21, 24).s(-.45, 1.34, -.3, .185, .03, '#8A5A3C', .185, 24).h(-.22, 1.23, -.3, .09, .028, BEYAZ); b.klima(.3, 1.06, -.5);
    for (const [x, z] of [[-.55, .78], [.55, .8]]) { b.s(x, .03, z, .1, .02, KOYU, .1, 14).s(x, .03, z, .015, .72, BEYAZ, .015, 6).s(x, .27, z, .15, .025, BEYAZ, .15, 20).ekle(sakla('sem', () => new T.ConeGeometry(.33, .17, 8)), c[0], x, .77, z).ekle(sakla('sem2', () => new T.ConeGeometry(.2, .105, 8)), BEYAZ, x, .805, z); }
    saksi(b, .78, .03, .5, c[1], s.yaprak);
  },
  durak(b, c) {
    yol(b, 0, 0, 1.92, .92); for (const x of [-.6, .6]) b.k(x, 0, -.25, .05, .95, .05, METAL, .01).k(x, 0, .1, .05, .95, .05, METAL, .01); b.k(0, .93, -.08, 1.45, .07, .62, c[0], .03).k(0, .15, -.27, 1.16, .7, .02, CAMA, .005).k(-.6, .15, -.08, .02, .7, .3, CAMA, .005);
    b.k(.0, .22, -.14, .9, .04, .17, AHSAP, .012); for (const x of [-.35, .35]) b.k(x, 0, -.14, .04, .23, .12, KOYU, .01); b.s(.82, 0, .25, .02, 1.05, METAL, .02, 8).k(.82, .92, .25, .26, .26, .03, c[1], .04).yazi('D', .82, 1.05, .27, .17); b.k(.6, .2, -.08, .06, .62, .34, BEYAZ, .02).k(.633, .24, -.08, .01, .54, .28, c[2], .005);
  },
  market(b, c, s) {
    yol(b, 0, 0, 1.92, 1.92); b.k(0, 0, -.18, 1.74, .82, 1.4, KREM, .03).k(0, 0, -.18, 1.78, .1, 1.44, c[1], .02).k(0, .74, -.18, 1.86, .2, 1.52, c[0], .04).k(0, .88, -.18, 1.62, .08, 1.28, c[2], .02);
    b.k(-.42, .14, .52, .74, .46, .05, BEYAZ, .02).k(-.42, .17, .535, .67, .4, .05, CAM, .01).kapi(.18, .03, .52, .34, .58, 0, CAMA).k(.62, .14, .52, .38, .46, .05, BEYAZ, .02).k(.62, .17, .535, .32, .4, .05, CAM, .01);
    b.k(0, .9, .5, 1.2, .3, .1, c[1], .04).yazi('MARKET', 0, 1.055, .56, .19); b.klima(-.5, .95, -.4).klima(.3, .95, -.5);
    for (const [x, r] of [[-.68, KIRMIZI], [-.42, '#F5A742'], [-.16, '#7CC47A']]) { b.k(x, .1, .74, .24, .1, .22, AHSAP, .012, { rx: .25 }); for (const [i, j] of [[-.06, -.05], [.06, -.05], [-.06, .05], [.06, .05], [0, 0]]) b.t(x + i, .23 - j * .2, .74 + j, .042, r); }
    b.pencereler(1.74, 1.4, .25, 1, { on: 0, yan: 2, pw: .32, ph: .26 }); saksi(b, .78, .03, .75, c[1], s.yaprak);
  },
  cesme(b, c) {
    b.s(0, 0, 0, .95, .06, '#E7DFEF', .95, 40).s(0, .04, 0, .8, .16, KREM, .8, 36).s(0, .15, 0, .7, .06, SU, .7, 36).s(0, .1, 0, .5, .3, KREM, .5, 32).s(0, .36, 0, .42, .05, SU, .42, 32).s(0, .35, 0, .26, .3, KREM, .26, 28).s(0, .62, 0, .2, .04, SU, .2, 24).s(0, .6, 0, .08, .16, c[0], .06, 16).t(0, .8, 0, .075, c[0]);
    for (const [r, y, k] of [[.8, .2, .045], [.5, .4, .038], [.26, .65, .03]]) b.h(0, y, 0, r - k * .6, k, c[2], { rx: G90 });
    b.hareket('su', [0, 0, 0], 1, a => { for (let i = 0; i < 10; i++) { const t = i / 10 * 6.283; a.t(Math.cos(t) * .33, .5, Math.sin(t) * .33, .028, SUA, { sy: 2 }).t(Math.cos(t + .3) * .59, .3, Math.sin(t + .3) * .59, .028, SUA, { sy: 1.7 }); } });
    bank(b, .82, .82, Math.PI * .75 + Math.PI);
  },
  apartman(b, c, s, sv = 1) {
    const K = [3, 4, 6][sv - 1], H = (K - 3) * .6;
    yol(b, 0, 0, 1.92, 1.92); b.k(0, 0, -.1, 1.45, .5, 1.45, KREM, .03).k(0, .46, -.1, 1.5, 2.0 + H, 1.5, c[0], .035).k(0, .45, -.1, 1.56, .07, 1.56, BEYAZ, .02).duzcati(1.5, 1.5, 2.44 + H, BEYAZ, TAS); b.liste.slice(-2).forEach(g => g.translate(0, 0, -.1));
    if (sv < 3) b.klima(-.35, 2.58 + H, -.4).klima(.35, 2.58 + H, -.05).k(.3, 2.55 + H, -.5, .4, .35, .4, c[1], .02);
    for (let f = 0; f < K; f++) { const y = .72 + f * .6; for (const x of [-.45, .45]) b.pen(x, y, .655, .22, .3); b.pen(0, y - .04, .655, .24, .36).k(0, y - .08, .74, .42, .04, .2, BEYAZ, .012); for (const x of [-.18, -.09, 0, .09, .18]) b.k(x, y - .06, .83, .014, .16, .014, KOYU, 0); b.k(0, y + .09, .83, .42, .02, .02, KOYU, .004); for (const z of [-.55, -.1, .35]) { b.pen(.755, y, z, .22, .3, 1).pen(-.755, y, z, .22, .3, 3); } b.pen(-.35, y, -.855, .24, .3, 2).pen(.35, y, -.855, .24, .3, 2); }
    b.kapi(0, .03, .635, .32, .42, 0, c[1]).k(0, .5, .74, .5, .05, .26, c[1], .02).pen(-.48, .16, .635, .24, .2).pen(.48, .16, .635, .24, .2).pen(.735, .16, -.1, .5, .2, 1);
    selvi(b, -.8, .78, .75, s, 3); selvi(b, .8, .78, .75, s, 4);
  },
  benzinlik(b, c, s) {
    yol(b, 0, 0, 2.92, 2.92, '#D9D3E6'); for (const [x, z] of [[-1, .1], [1, .1], [-1, 1.1], [1, 1.1]]) b.k(x, 0, z, .2, 1.25, .2, BEYAZ, .03).k(x, 0, z, .23, .32, .23, c[0], .03);
    b.k(0, 1.2, .6, 2.7, .22, 1.7, BEYAZ, .05).k(0, 1.25, .6, 2.74, .07, 1.74, c[0], .02).k(0, 1.4, .6, 2.5, .04, 1.5, '#EFE7DA', .015);
    for (const x of [-.45, .45]) b.k(x, .02, .6, .36, .06, .8, TASK, .02).k(x, .06, .4, .22, .55, .2, c[0], .03).k(x, .36, .505, .15, .13, .02, CAMA, .005).k(x, .06, .82, .22, .55, .2, c[0], .03).k(x, .36, .925, .15, .13, .02, CAMA, .005).c([x + .12, .5, .4], [x + .17, .2, .45], .013, KOYU);
    b.k(0, 0, -.95, 2.3, .85, .8, KREM, .03).k(0, .8, -.95, 2.42, .14, .92, c[0], .03).k(-.5, .15, -.545, 1, .45, .05, BEYAZ, .02).k(-.5, .18, -.53, .93, .39, .05, CAM, .01).kapi(.45, .03, -.545, .32, .58, 0, CAMA).pen(1.15, .25, -.95, .4, .3, 1);
    b.yazi('PETROL', 0, 1.31, 1.475, .13); selvi(b, 1.25, -.35, .8, s, 6); b.s(-1.3, 0, 1.3, .03, 1.5, METAL, .03, 8).k(-1.3, 1.25, 1.3, .4, .5, .06, c[0], .05).k(-1.3, 1.3, 1.335, .3, .18, .01, BEYAZ, .004).k(-1.3, 1.52, 1.335, .3, .16, .01, '#FFE28A', .004);
  },
  okul(b, c, s) {
    yol(b, 0, 0, 3.92, 2.92, '#E3DBEC'); b.k(0, 0, -.45, 3.5, 1.55, 1.5, c[0], .035).k(0, 0, -.45, 3.55, .14, 1.55, TASK, .02).k(0, 1.5, -.45, 3.64, .13, 1.64, BEYAZ, .03).k(0, 1.6, -.45, 3.4, .05, 1.4, c[1], .02);
    b.k(0, 0, .35, 1.1, 1.8, .5, KREM, .03).kalkan(0, 1.78, .35, 1.1, .42, .48, KREM).cati(0, 1.82, .35, 1.34, .5, .62, c[1], .1).s(0, 1.88, .59, .15, .05, BEYAZ, .15, 24, { rx: G90 }).k(0, 1.905, .625, .02, .09, .01, KOYU, 0).k(.03, 1.9, .625, .07, .02, .01, KOYU, 0);
    b.kapi(-.14, .1, .6, .26, .62, 0, c[1]).kapi(.14, .1, .6, .26, .62, 0, c[1]).k(0, 0, .72, .9, .05, .3, BEYAZ, .015).k(0, 0, .68, .8, .1, .22, BEYAZ, .015).k(0, .8, .68, .8, .06, .24, c[1], .02).yazi('OKUL', 0, 1.2, .612, .26, { renk: c[1] });
    for (const f of [0, 1]) { for (const x of [-1.5, -1.12, -.74, .74, 1.12, 1.5]) b.pen(x, .3 + f * .65, .3, .26, .34); for (const z of [-.85, -.45, -.05]) b.pen(1.75, .3 + f * .65, z, .26, .34, 1).pen(-1.75, .3 + f * .65, z, .26, .34, 3); for (const x of [-1.3, -.65, 0, .65, 1.3]) b.pen(x, .3 + f * .65, -1.2, .3, .34, 2); }
    b.s(-1.65, 0, 1.15, .025, 1.7, METAL, .02, 8).t(-1.65, 1.72, 1.15, .035, '#FFD66B').hareket('bayrak', [-1.65, 1.5, 1.15], 1, a => a.k(.22, 0, 0, .42, .28, .015, KIRMIZI, .004)); bank(b, -.95, 1.1, 0); bank(b, .95, 1.1, 0); selvi(b, 1.7, 1.15, .85, s, 8); topAgac(b, 1.72, .68, .16, .2, s.agac, 9); b.klima(-1.1, 1.65, -.5).klima(1.1, 1.65, -.6);
  },
  itfaiye(b, c, s) {
    yol(b, 0, 0, 2.92, 2.92, '#D9D3E6'); b.k(-.2, 0, -.5, 2.3, 1.3, 1.7, c[0], .035).k(-.2, 0, -.5, 2.34, .14, 1.74, BEYAZ, .02).k(-.2, 1.24, -.5, 2.42, .16, 1.82, BEYAZ, .04).k(-.2, 1.36, -.5, 2.2, .05, 1.6, c[1], .02);
    b.k(1.0, 0, -.75, .7, 2.3, .8, c[0], .035).k(1.0, 2.25, -.75, .84, .12, .94, BEYAZ, .03).k(1, 2.33, -.75, .6, .12, .7, c[1], .02); for (const y of [.95, 1.55]) b.pen(1.0, y, -.35, .26, .36).pen(1.35, y, -.75, .26, .36, 1);
    for (const x of [-.85, .1]) { b.k(x, 0, .36, .8, .86, .05, BEYAZ, .02).k(x, .02, .375, .7, .8, .05, '#EDEAF3', .01); for (const y of [.2, .4, .6]) b.k(x, y, .4, .7, .015, .02, TASK, 0); b.k(x, .52, .405, .5, .14, .02, CAM, .005); }
    b.yazi('İTFAİYE', -.38, 1.06, .355, .2).s(.5, 1.38, -.6, .06, .08, KOYU, .06, 12).t(.5, 1.48, -.6, .07, '#FFD66B');
    // İtfaiye aracı
    const z = .95, r = KIRMIZI; b.k(-.3, .1, z, 1.35, .42, .5, r, .04).k(.52, .1, z, .4, .5, .5, r, .05).k(.63, .32, z, .21, .2, .52, CAM, .02).k(-.3, .28, z, 1.36, .05, .515, BEYAZ, .008).k(-.35, .55, z, 1.2, .04, .2, METAL, .01).k(.5, .6, z, .12, .05, .34, '#6FB6F5', .015); for (let i = 0; i < 6; i++) b.k(-.85 + i * .2, .57, z, .03, .04, .2, METAL, 0); for (const x of [-.65, .45]) for (const q of [-.22, .22]) b.s(x, .06, z + q, .11, .09, '#34344F', .11, 14, { rx: G90 });
    b.s(1.2, 0, 1.2, .07, .22, KIRMIZI, .06, 12).t(1.2, .24, 1.2, .065, KIRMIZI).s(1.2, .1, 1.2, .03, .2, KIRMIZI, .03, 8, { rx: G90 }); selvi(b, 1.25, .2, .8, s, 7);
  },
  kitaplik(b, c, s) {
    yol(b, 0, 0, 2.92, 2.92); for (const [i, w] of [[0, 2.6], [1, 2.5], [2, 2.4]]) b.k(0, i * .07, .1 - i * .05, w, .08, 2.5 - i * .15, BEYAZ, .015);
    b.k(0, .2, -.25, 2.1, 1.25, 1.6, KREM, .03).k(0, 1.42, 0, 2.4, .16, 2.2, BEYAZ, .03).kalkan(0, 1.57, 0, 2.3, .55, 2.05, BEYAZ).cati(0, 1.6, 0, 2.6, .62, 2.3, c[0], .1);
    for (const x of [-.95, -.48, .48, .95]) b.s(x, .22, .86, .085, 1.2, BEYAZ, .07, 16).k(x, .2, .86, .22, .07, .22, BEYAZ, .015).k(x, 1.37, .86, .22, .07, .22, BEYAZ, .015); b.kapi(0, .2, .56, .42, .78, 0, c[1]).pen(-.68, .5, .55, .28, .5).pen(.68, .5, .55, .28, .5); for (const z of [-.75, -.25, .25]) b.pen(1.05, .5, z, .24, .55, 1).pen(-1.05, .5, z, .24, .55, 3);
    b.yazi('KÜTÜPHANE', 0, 1.5, 1.115, .13, { renk: c[1] }).e([[-.2, 0], [0, .05], [.2, 0], [.2, .25], [0, .3], [-.2, .25]], .06, c[0], 0, 1.68, 1.04).k(0, 1.72, 1.075, .015, .26, .02, BEYAZ, 0);
    for (const [y, r, w] of [[0, c[0], .5], [.12, '#74ACEC', .44], [.24, '#F7CB56', .48]]) b.k(-1.15, .035 + y, 1.18, w * .85, .11, .32, r, .015, { ry: y }).k(-1.15 + .02, .05 + y, 1.18, w * .85, .08, .29, BEYAZ, .005, { ry: y }); selvi(b, 1.25, 1.2, .8, s, 2);
  },
  hastane(b, c, s) {
    yol(b, 0, 0, 3.92, 2.92, '#DEE6F0'); b.k(-.35, 0, -.4, 2.9, 1.9, 1.6, BEYAZ, .035).k(-.35, 0, -.4, 2.94, .14, 1.64, c[1], .02); for (const y of [.72, 1.32]) b.k(-.35, y, -.4, 2.93, .08, 1.63, c[0], .015); b.k(-.35, 1.85, -.4, 3.02, .13, 1.72, c[0], .03).k(-.35, 1.94, -.4, 2.8, .06, 1.5, '#E8EEF6', .02);
    b.k(1.45, 0, -.2, .8, 1.15, 1.9, c[2], .035).k(1.45, 1.1, -.2, .9, .12, 2, c[0], .03);
    for (const f of [0, 1, 2]) { const y = .3 + f * .6; for (const x of [-1.45, -1.0, .3, .75]) if (f || x < 0) b.pen(x, y, .405, .28, .3); for (const x of [-1.4, -.7, 0, .7]) b.pen(x, y, -1.205, .3, .3, 2); for (const z of [-.8, 0]) b.pen(-1.805, y, z, .3, .3, 3); } b.pen(-.35, .95, .405, .5, .28).pen(-.35, 1.5, .405, .5, .28); for (const z of [-.7, 0, .5]) b.pen(1.855, .45, z, .3, .34, 1);
    b.k(-.35, 0, .72, 1.3, .06, .7, '#C9D4E4', .015).k(-.35, .68, .72, 1.3, .1, .72, c[0], .03); for (const x of [-.9, .2]) b.s(x, 0, 1.0, .035, .7, BEYAZ, .035, 10); b.kapi(-.5, .05, .41, .26, .54, 0, CAMA).kapi(-.2, .05, .41, .26, .54, 0, CAMA);
    b.k(-.35, 1.98, .3, .62, .62, .12, BEYAZ, .05).k(-.35, 2.1, .36, .14, .38, .04, KIRMIZI, .015).k(-.35, 2.22, .36, .38, .14, .04, KIRMIZI, .015).yazi('HASTANE', 1.45, .98, .765, .13, { renk: c[1] }).s(-.95, 1.98, -.6, .42, .04, c[1], .42, 28).yazi('H', -.95, 2.03, -.6, .4, { ry: 'ust' });
    b.k(1.0, .1, 1.1, .8, .4, .42, BEYAZ, .05).k(1.48, .1, 1.1, .26, .3, .42, BEYAZ, .04).k(1.46, .26, 1.1, .2, .17, .43, CAM, .02).k(1.05, .24, 1.1, .82, .06, .43, KIRMIZI, .005).k(1.1, .49, 1.1, .1, .06, .26, '#6FB6F5', .015); for (const x of [.78, 1.42]) for (const q of [-.19, .19]) b.s(x, .05, 1.1 + q, .09, .07, '#34344F', .09, 14, { rx: G90 }); selvi(b, -1.7, 1.1, .85, s, 5); topAgac(b, -1.2, 1.15, .18, .25, s.agac, 6);
  },
  sinema(b, c, s) {
    yol(b, 0, 0, 2.92, 2.92); b.k(0, 0, -.3, 2.5, 1.5, 2, c[0], .04).k(0, 0, -.3, 2.54, .14, 2.04, c[1], .02).k(0, 1.44, -.3, 2.62, .14, 2.12, c[1], .04).k(0, 1.54, -.3, 2.36, .06, 1.86, c[2], .02);
    b.k(0, .78, .95, 2.1, .3, .55, BEYAZ, .05).k(0, .81, 1.0, 2.0, .24, .5, KOYU, .03).yazi('BUGÜN: 3 FİLM', 0, .93, 1.256, .14, { renk: '#FFE28A' }); for (let i = 0; i < 12; i++) b.t(-.98 + i * .178, .78, 1.24, .028, '#FFE28A'); b.k(0, 1.05, .78, 1.7, .56, .14, c[1], .06).yazi('SİNEMA', 0, 1.33, .856, .3, { renk: '#FFF3DF' });
    for (const x of [-.2, .2]) b.kapi(x, .03, .71, .34, .62, 0, KOYU, '#FFD66B'); for (const x of [-.85, .85]) b.k(x, .2, .715, .42, .5, .04, '#FFD66B', .015).k(x, .23, .73, .36, .44, .04, x < 0 ? '#74ACEC' : '#9C89E0', .01).t(x, .48, .755, .08, '#FFF3DF', { sz: .2 });
    b.k(1.25, .4, -.3, .04, .6, 1.1, c[1], .02).k(-1.25, .4, -.3, .04, .6, 1.1, c[1], .02).k(1.0, 0, 1.25, .3, .35, .3, KIRMIZI, .02).k(1.0, .33, 1.25, .34, .05, .34, BEYAZ, .01); for (let i = 0; i < 9; i++) b.t(.92 + (i % 3) * .08, .41 + (i % 2) * .02, 1.17 + ((i / 3) | 0) * .08, .05, '#FFF1C4'); b.klima(-.6, 1.6, -.6).klima(.5, 1.6, -.8); selvi(b, -1.25, 1.2, .8, s, 9);
  },
  dolap(b, c, s, sv = 1) {
    yol(b, 0, 0, 3.92, 1.92, '#E7DFEF'); const R = [1.55, 1.7, 1.85][sv - 1], y0 = R + .4, n = [10, 12, 14][sv - 1]; b.k(0, 0, 0, 2.3, .16, 1.3, c[1], .04).k(0, .14, 0, 2.1, .05, 1.1, BEYAZ, .02);
    for (const z of [-.42, .42]) b.c([-.85, .1, z], [0, y0, z * .75], .055, BEYAZ, 10).c([.85, .1, z], [0, y0, z * .75], .055, BEYAZ, 10).c([-.5, .85, z * .86], [.5, .85, z * .86], .035, BEYAZ); b.s(0, y0 - .42, 0, .1, .84, c[1], .1, 16, { rx: G90 });
    b.hareket('dolap', [0, y0, 0], .12, a => { for (const z of [-.24, .24]) { a.h(0, 0, z, R, .035, c[0]).h(0, 0, z, R * .72, .02, c[2]); for (let i = 0; i < n; i++) { const t = i / n * 6.283; a.c([0, 0, z], [Math.cos(t) * R, Math.sin(t) * R, z], .016, BEYAZ, 6); } } for (let i = 0; i < n; i++) { const t = i / n * 6.283; a.c([Math.cos(t) * R, Math.sin(t) * R, -.25], [Math.cos(t) * R, Math.sin(t) * R, .25], .02, c[1], 6); } if (sv > 1) for (let i = 0; i < 40; i++) { const t = i / 40 * 6.283; a.t(Math.cos(t) * R, Math.sin(t) * R, .29, .035, i % 2 ? '#FFE7A3' : c[2]); } if (sv === 3) a.h(0, 0, .27, R * .4, .04, '#F9C846').s(0, -.35, 0, .16, .7, '#F9C846', .16, 16, { rx: G90 }); }, { kabin: n, R });
    b.k(1.55, 0, .45, .5, .7, .5, KREM, .03).k(1.55, .3, .7, .32, .22, .03, KOYU, .01).k(1.55, .68, .45, .64, .09, .64, c[0], .04).ekle(sakla('ktc', () => new T.ConeGeometry(.42, .3, 4)), c[1], 1.55, .9, .45, { ry: Math.PI / 4 }); for (const [i, r] of [[0, KIRMIZI], [1, '#F7CB56'], [2, '#74ACEC']]) b.c([-1.6, .4, .5], [-1.72 + i * .13, .95 + (i % 2) * .16, .5], .006, KOYU, 4).t(-1.72 + i * .13, 1.05 + (i % 2) * .16, .5, .1, r, { sy: 1.2 });
  },
  gokdelen(b, c, s, sv = 1) {
    const E = sv - 1;
    yol(b, 0, 0, 2.92, 2.92); b.k(0, 0, 0, 2.3, .65, 2.3, BEYAZ, .04).k(0, .1, 0, 2.33, .42, 2.33, CAM, .02).k(0, .62, 0, 2.42, .1, 2.42, c[1], .03);
    const kule = (x, z, w, d, h) => { b.k(x, .65, z, w, h, d, c[0], .05); const n = Math.round(h / .34); for (let i = 0; i < n; i++) b.k(x, .78 + i * (h - .1) / n, z, w + .03, .2, d + .03, i % 3 ? CAM : CAMA, .02); for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.k(x + i * w / 2, .65, z + j * d / 2, .1, h + .06, .1, BEYAZ, .02); for (const t of [-.5, 0, .5]) b.k(x + t * w * .5, .65, z + d / 2 + .01, .035, h, .035, BEYAZ, .005).k(x + w / 2 + .01, .65, z + t * d * .5, .035, h, .035, BEYAZ, .005); b.k(x, .65 + h, z, w + .12, .1, d + .12, BEYAZ, .03); };
    kule(-.1, -.1, 1.6, 1.6, 2.4 + E); b.k(-.1, 3.1 + E, -.1, 1.3, .1, 1.3, c[1], .02); b.k(-.1, 3.15 + E, -.1, 1.05, .9, 1.05, c[0], .05); for (let i = 0; i < 3; i++) b.k(-.1, 3.25 + E + i * .27, -.1, 1.08, .17, 1.08, i % 2 ? CAMA : CAM, .02); b.k(-.1, 4.04 + E, -.1, 1.15, .1, 1.15, BEYAZ, .03).s(-.1, 4.1 + E, -.1, .05, .85, METAL, .015, 8).t(-.1, 4.97 + E, -.1, .05, KIRMIZI);
    b.kapi(-.15, .03, 1.165, .28, .5, 0, CAMA).kapi(.15, .03, 1.165, .28, .5, 0, CAMA).k(0, .54, 1.3, .9, .05, .35, c[1], .02); selvi(b, -1.05, 1.28, .7, s, 3); selvi(b, 1.05, 1.28, .7, s, 4);
  },

  // SPOR
  fitness(b, c) {
    saha(b, 1.92, 1.92, c[2]); b.c([-.7, .05, -.6], [-.7, .95, -.6], .03, c[0]).c([0, .05, -.6], [0, .95, -.6], .03, c[0]).c([-.7, .93, -.6], [0, .93, -.6], .025, BEYAZ).c([.3, .05, -.6], [.3, .75, -.6], .03, c[1]).c([.75, .05, -.6], [.75, .75, -.6], .03, c[1]).c([.3, .73, -.6], [.75, .73, -.6], .025, BEYAZ);
    b.k(-.4, .05, .45, .22, .1, .7, KOYU, .02).k(-.4, .15, .45, .26, .06, .66, c[0], .02, { rx: -.12 }).c([-.62, .55, .12], [-.18, .55, .12], .02, METAL); for (const x of [-.64, -.16]) b.s(x - .03, .43, .12, .11, .06, KOYU, .11, 16, { rz: G90 }).c([-.4 + (x + .4) * .6, .05, .12], [-.4 + (x + .4) * .6, .55, .12], .018, METAL);
    b.s(.5, .05, .45, .2, .05, KOYU, .2, 20).s(.5, .08, .45, .025, .6, METAL, .025, 8).hareket('don', [.5, .1, .45], .8, a => a.s(0, 0, 0, .17, .035, c[0], .17, 20)).c([.33, .68, .45], [.67, .68, .45], .022, c[1]);
  },
  tribun(b, c) {
    yol(b, 0, 0, 2.92, .94, '#D9D3E6'); for (let i = 0; i < 4; i++) { const z = .3 - i * .2, y = .16 + i * .17; b.k(0, 0, z, 2.7, y, .2, i % 2 ? '#EDE9F4' : BEYAZ, .012); for (let x = 0; x < 13; x++) b.k(-1.26 + x * .21, y, z - .02, .15, .05, .12, (x + i) % 5 ? c[0] : c[2], .015).k(-1.26 + x * .21, y, z - .085, .15, .13, .025, (x + i) % 5 ? c[1] : c[0], .01); }
    for (const x of [-1.3, 0, 1.3]) b.c([x, .5, -.42], [x, 1.35, -.42], .028, METAL); b.k(0, 1.33, -.12, 2.86, .05, .85, c[0], .02, { rx: .14 });
  },
  skor(b, c) {
    for (const x of [-.6, .6]) b.s(x, 0, 0, .05, 1.0, METAL, .045, 10).k(x, 0, 0, .22, .07, .3, TASK, .02); b.k(0, .8, 0, 1.8, .95, .14, c[0], .05).k(0, .87, .055, 1.62, .78, .06, KOYU, .03).yazi('EV', -.45, 1.5, .09, .15, { renk: '#FFE28A' }).yazi('KONUK', .45, 1.5, .09, .13, { renk: '#FFE28A' }).yazi('3 : 2', 0, 1.18, .09, .34, { renk: '#FFFFFF' }); for (const x of [-.5, 0, .5]) b.c([x, 1.74, 0], [x, 1.84, .16], .014, METAL).k(x, 1.81, .18, .14, .06, .06, '#FFF4C9', .015);
  },
  voleybol(b, c) {
    b.k(0, 0, 0, 3.92, .06, 1.92, AHSAPK, .02).k(0, .03, 0, 3.78, .05, 1.78, KUM, .02); const y = .083; for (const x of [-1.55, 1.55]) cizgi(b, x, 0, .035, 1.4, y, c[0]); for (const z of [-.7, .7]) cizgi(b, 0, z, 3.12, .035, y, c[0]);
    for (const z of [-.8, .8]) b.s(0, .05, z, .035, .92, c[1], .035, 10); b.k(0, .86, 0, .02, .05, 1.6, BEYAZ, .005).k(0, .5, 0, .02, .03, 1.6, BEYAZ, .005); for (let i = 0; i <= 12; i++) b.k(0, .52, -.78 + i * .13, .008, .36, .008, '#F2EFF8', 0); for (const h of [.6, .69, .78]) b.k(0, h, 0, .008, .008, 1.56, '#F2EFF8', 0);
    b.hareket('zipla', [.85, .15, .25], 1.1, a => a.t(0, 0, 0, .1, '#FFE28A').h(0, 0, 0, .1, .008, '#74ACEC').h(0, 0, 0, .1, .008, '#74ACEC', { ry: G90 })); b.s(-1.7, .05, -.7, .02, .8, BEYAZ, .02, 6).ekle(sakla('sem', () => new T.ConeGeometry(.33, .17, 8)), c[0], -1.7, .85, -.7).k(-1.45, .07, -.72, .42, .04, .2, c[2], .02);
  },
  basket(b, c) {
    saha(b, 3.92, 2.92, c[0]); telOrgu(b, 3.8, 2.8, .62); const y = .067; for (const z of [-1.05, 1.05]) cizgi(b, 0, z, 3.1, .03); for (const x of [-1.55, 0, 1.55]) cizgi(b, x, 0, .03, 2.1); halkaCizgi(b, 0, 0, .33);
    for (const s of [-1, 1]) { b.k(s * 1.24, .055, 0, .6, .012, .72, '#EE8456', 0); for (const z of [-.36, .36]) cizgi(b, s * 1.24, z, .6, .025, y + .004); cizgi(b, s * .94, 0, .025, .74, y + .004); b.s(s * 1.72, .04, 0, .04, 1.0, BEYAZ, .035, 10).c([s * 1.72, 1.02, 0], [s * 1.5, 1.12, 0], .025, BEYAZ).k(s * 1.48, .95, 0, .035, .38, .56, BEYAZ, .015).k(s * 1.46, 1.03, 0, .02, .16, .22, KIRMIZI, .005).k(s * 1.45, 1.05, 0, .025, .12, .17, BEYAZ, .004).h(s * 1.35, 1.0, 0, .1, .014, KIRMIZI, { rx: G90 }).s(s * 1.35, .87, 0, .05, .13, '#F7F5FB', .09, 10); }
    b.hareket('zipla', [.5, .16, .35], 1.4, a => a.t(0, 0, 0, .085, '#E98A4E').h(0, 0, 0, .085, .006, KOYU).h(0, 0, 0, .085, .006, KOYU, { rx: G90 })); bank(b, -.7, -1.24, 0); bank(b, .7, -1.24, 0); direkIsik(b, -1.8, -1.3); direkIsik(b, 1.8, -1.3);
  },
  tenis(b, c) {
    saha(b, 3.92, 1.92, c[1]); b.k(0, .05, 0, 2.9, .016, 1.3, c[0], 0); const y = .073; for (const z of [-.65, .65, -.48, .48]) cizgi(b, 0, z, 2.9, .022, y); for (const x of [-1.44, 1.44]) cizgi(b, x, 0, .024, 1.3, y); for (const x of [-.75, .75]) cizgi(b, x, 0, .022, .96, y); cizgi(b, 0, 0, 1.5, .022, y);
    for (const z of [-.78, .78]) b.s(0, .04, z, .025, .4, KOYU, .025, 8); b.k(0, .38, 0, .025, .035, 1.56, BEYAZ, .006); for (let i = 0; i <= 16; i++) b.k(0, .07, -.76 + i * .095, .006, .32, .006, KOYU, 0); for (const h of [.14, .22, .3]) b.k(0, h, 0, .006, .006, 1.54, KOYU, 0);
    b.k(-.05, .04, -.85, .24, .05, .2, KREM, .01).c([-.13, .05, -.88], [-.08, .55, -.88], .014, KREM).c([.05, .05, -.88], [0, .55, -.88], .014, KREM).k(-.04, .54, -.87, .22, .04, .2, KREM, .01); b.hareket('tenis', [0, .5, 0], 1, a => a.t(0, 0, 0, .05, '#E6F26A')); telOrgu(b, 3.84, 1.84, .5, c[1]);
  },
  kaykay(b, c) {
    saha(b, 2.92, 2.92, '#D8D3E4'); const n = 9, eg = []; for (let i = 0; i <= n; i++) { const a = i / n * G90; eg.push([.75 - Math.sin(a) * .75, .75 - Math.cos(a) * .75]); } const sekil = [[-.35, 0], [-.35, .75], [0, .75], ...eg.slice().reverse().map(p => [p[0], p[1]])];
    b.e(sekil, 2.5, c[0], -1.05, .06, 0, undefined, .01).k(-1.24, .79, 0, .36, .03, 2.5, BEYAZ, .01).c([-1.05, .83, -1.24], [-1.05, .83, 1.24], .02, KOYU); b.e([[-.55, 0], [-.15, .32], [.15, .32], [.55, 0]], .9, c[1], .65, .06, -.7, undefined, .01).k(.65, .37, -.7, .3, .02, .9, BEYAZ, .005);
    b.c([.2, .32, .7], [1.2, .32, .7], .022, KIRMIZI).c([.3, .05, .7], [.3, .32, .7], .018, KOYU).c([1.1, .05, .7], [1.1, .32, .7], .018, KOYU); b.s(.75, .06, .2, .2, .1, '#F7CB56', .16, 20); b.hareket('kaykay', [0, 0, 0], .55, a => { a.k(0, .05, 0, .34, .03, .11, KIRMIZI, .012); for (const x of [-.11, .11]) for (const z of [-.045, .045]) a.s(x, 0, z, .022, .025, BEYAZ, .022, 8, { rx: G90 }); });
  },
  tirmanma(b, c, s) {
    saha(b, 1.92, 1.92, c[2]); b.e([[-.45, 0], [-.35, 1.9], [.05, 2.15], [.42, 1.75], [.3, .9], [.5, 0]], 1.3, KREM, -.1, .05, -.15, { ry: G90 }, .05); b.k(0, .04, .7, 1.4, .08, .4, c[1], .03);
    let q = 77; const rs = () => (q = q * 16807 % 2147483647) / 2147483647, r = [KIRMIZI, '#F7CB56', '#6FC28A', '#74ACEC', '#9C89E0']; for (let i = 0; i < 26; i++) { const y = .3 + rs() * 1.55, x = -.55 + rs() * 1.1; const z = y < .95 ? .33 - (y - .05) * .22 : .13 + (y - .95) * .14; b.t(x, y, z + .06, .04 + rs() * .025, r[(rs() * 5) | 0], { sz: .7 }); }
    b.c([.2, 1.95, .25], [.2, .35, .5], .008, KIRMIZI, 4).s(-.1, 2.12, -.1, .012, .4, METAL, .012, 6).hareket('bayrak', [-.1, 2.36, -.1], 1, a => a.k(.13, 0, 0, .25, .16, .012, c[0], .003)); topAgac(b, .8, -.75, .16, .25, s.agac, 3);
  },
  havuz(b, c, s) {
    b.k(0, 0, 0, 3.92, .05, 2.92, '#F1E6D6', .02).k(0, .03, -.1, 3.1, .12, 2.1, BEYAZ, .04).k(0, .1, -.1, 2.86, .06, 1.86, SU, .015); for (let i = 1; i < 5; i++) for (let j = 0; j < 14; j++) b.t(-1.36 + j * .21, .165, -1.03 + i * .372, .025, j % 2 ? KIRMIZI : BEYAZ);
    for (let i = 0; i < 5; i++) b.k(-1.66, .06, -.84 + i * .372, .22, .14, .22, c[0], .02).k(-1.64, .19, -.84 + i * .372, .24, .025, .24, BEYAZ, .008).yazi(String(i + 1), -1.545, .13, -.84 + i * .372, .09, { ry: G90 });
    for (const x of [-.9, .9]) b.hareket('yuz', [x, .16, x > 0 ? -.47 : .28], .5, a => a.t(.12, .02, 0, .06, '#F2C39E').t(.12, .045, 0, .056, x > 0 ? c[1] : KIRMIZI).k(-.06, -.04, 0, .26, .07, .11, '#F2C39E', .03).c([.1, 0, .05], [.24, .05, .1], .02, '#F2C39E'));
    for (const x of [-.9, -.2, .5]) b.k(x, .1, 1.22, .55, .05, .24, BEYAZ, .02).k(x - .22, .13, 1.22, .2, .04, .24, c[2], .015, { rz: .5 }).k(x + .06, .145, 1.22, .36, .015, .22, c[0], .005); b.s(1.2, .04, 1.2, .02, .85, BEYAZ, .02, 6).ekle(sakla('sem', () => new T.ConeGeometry(.33, .17, 8)), c[0], 1.2, .88, 1.2); b.k(1.72, .04, -.95, .12, 1.0, .12, c[1], .02).k(1.72, .04, -.95, .3, .06, .4, c[1], .02).k(1.5, .92, -.95, .7, .05, .24, BEYAZ, .015); for (const y of [.2, .4, .6, .8]) b.k(1.79, y, -.95, .03, .025, .22, METAL, .005); selvi(b, 1.72, 1.2, .7, s, 4);
  },
  kupa(b, c) { b.k(0, 0, 0, .8, .1, .8, TAS, .03).k(0, .09, 0, .56, .34, .56, c[1], .04).k(0, .15, .275, .34, .18, .03, '#FFE28A', .01).yazi('1', 0, .24, .3, .15, { renk: c[1] }); const g = '#F9C846'; b.s(0, .42, 0, .15, .06, g, .13, 20).s(0, .46, 0, .035, .16, g, .035, 12).s(0, .6, 0, .09, .1, g, .2, 24).s(0, .69, 0, .2, .24, g, .23, 24).h(0, .93, 0, .22, .018, '#FFE28A', { rx: G90 }); for (const x of [-1, 1]) b.h(x * .24, .8, 0, .09, .02, g); b.t(0, .8, .2, .06, '#FFF1B0', { sz: .4 }); },
  salon(b, c, s) {
    yol(b, 0, 0, 3.92, 2.92, '#D9D3E6'); b.k(0, 0, -.35, 3.4, 1.05, 1.95, KREM, .03).k(0, 0, -.35, 3.44, .16, 1.99, c[1], .02); const n = 14, yay = []; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; yay.push([Math.cos(a) * 1.78, Math.sin(a) * .8]); } b.e([...yay, [-1.78, -.08], [1.78, -.08]], 2.1, c[0], 0, 1.05, -.35, undefined, .03); for (const z of [-1.1, -.35, .4]) { const ic = yay.map(p => [p[0] * 1.02, p[1] * 1.04]); b.e([...ic, [-1.81, -.08], [1.81, -.08]], .1, c[2], 0, 1.05, z, undefined, .01); }
    b.k(0, .95, .66, 1.9, .5, .08, c[1], .05).yazi('SPOR SALONU', 0, 1.2, .71, .2); for (const x of [-.18, .18]) b.kapi(x, .03, .63, .32, .64, 0, CAMA); for (const x of [-1.35, -.9, .9, 1.35]) b.pen(x, .35, .63, .3, .4); for (const z of [-1, -.4, .2]) b.pen(1.7, .4, z, .4, .34, 1).pen(-1.7, .4, z, .4, .34, 3);
    b.s(-1.4, .03, 1.15, .2, .03, TASK, .2, 20).t(-1.4, .26, 1.15, .2, '#E98A4E').h(-1.4, .26, 1.15, .2, .01, KOYU).h(-1.4, .26, 1.15, .2, .01, KOYU, { rx: G90 }).h(-1.4, .26, 1.15, .2, .01, KOYU, { ry: G90 }); selvi(b, 1.7, 1.15, .85, s, 5); selvi(b, 1.25, 1.2, .7, s, 6); bank(b, .3, 1.2, 0);
  },
  futbol(b, c, s) {
    saha(b, 4.92, 2.92, s.kar ? '#8CCB8E' : c[0]); for (let i = 0; i < 8; i++) if (i % 2) b.k(-2.0 + i * .57, .052, 0, .57, .016, 2.5, c[1], 0); const y = .073; for (const z of [-1.22, 1.22]) cizgi(b, 0, z, 4.4, .03, y); for (const x of [-2.2, 0, 2.2]) cizgi(b, x, 0, .03, 2.44, y); halkaCizgi(b, 0, 0, .4, y); for (const q of [-1, 1]) { for (const z of [-.6, .6]) cizgi(b, q * 1.9, z, .6, .025, y); cizgi(b, q * 1.6, 0, .025, 1.22, y); for (const z of [-.36, .36]) b.s(q * 2.21, .05, z, .022, .5, BEYAZ, .022, 8).c([q * 2.21, .54, z], [q * 2.38, .06, z], .012, BEYAZ); b.c([q * 2.21, .54, -.36], [q * 2.21, .54, .36], .022, BEYAZ); for (let i = 0; i < 7; i++) b.c([q * 2.22, .53, -.3 + i * .1], [q * 2.38, .06, -.3 + i * .1], .005, '#EFEDF6', 4); for (const h of [.18, .34]) b.c([q * (2.38 - h * .33), h, -.36], [q * (2.38 - h * .33), h, .36], .005, '#EFEDF6', 4); }
    b.hareket('futbol', [0, .15, 0], .5, a => { a.t(0, 0, 0, .08, BEYAZ); for (const [x, y1, z] of [[0, 1, 0], [.9, .3, 0], [-.6, .3, .7], [-.4, .1, -.9], [.4, -.7, .6]]) a.t(x * .06, y1 * .06, z * .06, .032, KOYU); }); for (const [x, z] of [[-2.3, -1.32], [2.3, -1.32], [-2.3, 1.32], [2.3, 1.32]]) direkIsik(b, x, z, 1.8);
  },
  stadyum(b, c, s) {
    b.k(0, 0, 0, 4.92, .05, 4.92, '#D9D3E6', .02); b.ekle(sakla('sp', () => new T.CylinderGeometry(1, 1, .04, 48)), s.kar ? '#8CCB8E' : '#76C478', 0, .06, 0, { sx: 1.45, sz: 1.15 }); const y = .085; for (const z of [-.72, .72]) cizgi(b, 0, z, 2.1, .025, y); for (const x of [-1.05, 0, 1.05]) cizgi(b, x, 0, .025, 1.44, y); halkaCizgi(b, 0, 0, .24, y);
    const halka = (ic, dis, y0, h, renk, ezik = .85) => b.ekle(sakla(`st${ic}|${dis}|${h}`, () => { const g = new T.LatheGeometry([new T.Vector2(ic, 0), new T.Vector2(dis, 0), new T.Vector2(dis, h), new T.Vector2(ic, h), new T.Vector2(ic, 0)], 56).toNonIndexed(); g.computeVertexNormals(); return g; }), renk, 0, y0, 0, { sz: ezik });
    for (let i = 0; i < 7; i++) halka(1.5 + i * .11, 1.62 + i * .11, .05, .16 + i * .12, i % 3 === 1 ? BEYAZ : i % 3 ? c[0] : c[1]); halka(2.24, 2.36, .05, 1.35, BEYAZ); halka(2.35, 2.4, .5, .5, c[0]);
    halka(1.78, 2.44, 1.42, .06, c[2]); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; b.k(Math.cos(a) * 2.33, .05, Math.sin(a) * 2.33 * .85, .07, 1.4, .07, c[1], .012, { ry: -a }).c([Math.cos(a) * 2.38, 1.42, Math.sin(a) * 2.02], [Math.cos(a) * 1.82, 1.52, Math.sin(a) * 1.55], .016, BEYAZ, 5); }
    for (const [x, z] of [[-2.05, -2.05], [2.05, -2.05], [-2.05, 2.05], [2.05, 2.05]]) direkIsik(b, x, z, 2.5); b.k(0, .05, 2.06, .8, .7, .12, c[1], .04).k(0, .05, 2.1, .5, .5, .1, KOYU, .02).yazi('STADYUM', 0, 1.0, 2.075, .26, { renk: BEYAZ });
  },

  // KASABA
  bostan(b, c, s) {
    b.k(0, 0, 0, 1.92, .05, 1.92, s.cim, .02); for (let i = 0; i < 4; i++) { const z = -.6 + i * .4; b.k(0, .02, z, 1.6, .12, .26, '#9B6A48', .05); for (let j = 0; j < 6; j++) { const x = -.65 + j * .26; if (i === 0) b.t(x, .2, z, .085, '#7CC47A').t(x, .23, z, .06, '#B2E2BF'); else if (i === 1) b.c([x, .12, z], [x, .24, z], .02, '#5FAF63', 5).t(x - .02, .26, z, .05, '#6FC28A').t(x, .14, z + .04, .035, '#EE8456'); else if (i === 2) b.t(x, .17, z, .09, '#F0943E', { sy: .8 }).s(x, .23, z, .012, .05, '#479C66', .01, 5); else b.s(x, .1, z, .014, .42, '#6FB266', .01, 5).t(x, .4, z, .035, '#F7CB56', { sy: 2.2 }).t(x + .04, .28, z, .05, '#6FC28A', { sy: .4, sx: 1.6 }); } }
    b.s(.78, 0, -.8, .02, .75, AHSAPK, .02, 6).c([.56, .52, -.8], [1, .52, -.8], .02, AHSAPK).k(.78, .32, -.8, .24, .28, .14, c[0], .04).t(.78, .72, -.8, .1, '#F6DDB0').s(.78, .78, -.8, .17, .02, '#D9A85C', .17, 16).s(.78, .8, -.8, .09, .1, '#D9A85C', .07, 14);
  },
  pazar(b, c) {
    b.k(0, .3, .05, 1.6, .08, .55, AHSAP, .02).k(0, .02, .05, 1.5, .3, .45, AHSAPK, .02); for (const x of [-.78, .78]) for (const z of [-.3, .35]) b.s(x, 0, z, .028, 1.05, BEYAZ, .028, 8); const n = 9; for (let i = 0; i < n; i++) b.k(-.8 + i * .2, 1.02, .03, .2, .05, .95, i % 2 ? BEYAZ : c[0], .012, { rx: .16 }).k(-.8 + i * .2, .88, .505, .2, .12, .03, i % 2 ? BEYAZ : c[0], .01);
    [[-.55, KIRMIZI], [-.18, '#F5A742'], [.18, '#7CC47A'], [.55, '#9C89E0']].forEach(([x, r]) => { b.k(x, .37, .05, .32, .07, .42, '#E3B583', .01); for (let i = 0; i < 9; i++) b.t(x - .09 + (i % 3) * .09, .46, -.06 + ((i / 3) | 0) * .11, .048, r); });
  },
  kumes(b, c, s) {
    b.k(0, 0, 0, 1.92, .05, 1.92, s.cim, .02); for (const x of [-.7, -.1]) for (const z of [-.65, -.15]) b.k(x, 0, z, .06, .3, .06, AHSAPK, .01); b.k(-.4, .26, -.4, .85, .55, .75, c[0], .03).kalkan(-.4, .8, -.05, .82, .32, .05, c[0]).kalkan(-.4, .8, -.75, .82, .32, .05, c[0]).cati(-.4, .84, -.4, 1.08, .4, .98, BEYAZ, .07).k(-.4, .34, -.015, .26, .3, .03, KOYU, .02).e([[0, 0], [.5, .3], [.5, .27], [.04, 0]], .22, AHSAP, -.4, .03, .5, { ry: G90 }, 0).pen(.03, .45, -.4, .2, .2, 1);
    hayvanYer(b, 'tavuk', .5, .1, -.4, .95, .04); hayvanYer(b, 'tavuk', .15, .62, 2.6, .9, .04); b.hareket('gaga', [.62, .05, .65], 1, a => HAYVAN.tavuk(a)); for (const [x, z] of [[.75, .35], [.62, .42], [.8, .5]]) b.t(x, .08, z, .035, '#FFE28A').t(x + .035, .11, z, .022, '#FFE28A');
    for (let i = 0; i < 8; i++) b.k(-.85 + i * .243, 0, .88, .05, .3, .03, BEYAZ, .01); b.k(0, .16, .88, 1.8, .04, .02, BEYAZ, .006);
  },
  kirevi(b, c, s) {
    b.k(0, 0, 0, 1.92, .045, 1.92, s.cim, .02); yol(b, 0, .72, .34, .5, '#EBCFA4'); b.k(0, 0, -.15, 1.5, .7, 1.1, KREM, .03).k(0, 0, -.15, 1.54, .16, 1.14, TASK, .02); for (const x of [-.72, 0, .72]) b.k(x, .1, .4, .07, .6, .05, AHSAP, .01); b.k(0, .64, .4, 1.5, .07, .05, AHSAP, .01);
    b.ekle(sakla('kr', () => { const g = new T.CylinderGeometry(.42, 1, 1, 4, 1); g.rotateY(Math.PI / 4); return g.toNonIndexed(); }), c[0], 0, .97, -.15, { sx: 1.32, sy: .56, sz: 1.05 }).k(0, 1.22, -.15, .78, .06, .6, c[1], .02).k(.42, .85, -.45, .2, .62, .2, TAS, .02).k(.42, 1.45, -.45, .25, .06, .25, TASK, .02);
    b.kapi(0, .04, .41, .3, .5, 0, c[1]).pen(-.45, .3, .405, .28, .25).pen(.45, .3, .405, .28, .25).pen(.755, .3, -.15, .3, .25, 1).pen(-.755, .3, -.15, .3, .25, 3).k(0, .84, .32, .36, .32, .3, KREM, .02).cati(0, 1.12, .33, .5, .2, .42, c[1], .05).pen(0, .88, .475, .18, .18); cicekler(b, -.58, .66, 9, .22, ['#F48FB1', '#FFD66B', '#B9A7F2'], 3); cicekler(b, .58, .66, 9, .22, ['#F48FB1', '#FFD66B', BEYAZ], 5); topAgac(b, .78, -.75, .2, .3, s.agac, 8);
    b.hareket('duman', [.42, 1.55, -.45], 1, a => a.t(0, 0, 0, .07, BEYAZ));
  },
  agil(b, c, s) {
    b.k(0, 0, 0, 2.92, .05, 1.92, s.cim, .02); const cit = (x1, z1, x2, z2) => { const u = Math.hypot(x2 - x1, z2 - z1), n = Math.round(u / .48); for (let i = 0; i <= n; i++) b.k(x1 + (x2 - x1) * i / n, 0, z1 + (z2 - z1) * i / n, .07, .4, .07, AHSAP, .015); for (const y of [.14, .28]) b.k((x1 + x2) / 2, y, (z1 + z2) / 2, x1 === x2 ? .035 : u, .05, x1 === x2 ? u : .035, AHSAP, .01); }; cit(-1.38, -.88, 1.38, -.88); cit(-1.38, -.88, -1.38, .88); cit(1.38, -.88, 1.38, .88); cit(-1.38, .88, -.3, .88); cit(.4, .88, 1.38, .88);
    b.k(-.85, .04, -.5, .85, .06, .6, '#E3B583', .01); for (const x of [-1.24, -.46]) b.k(x, 0, -.24, .06, .6, .06, AHSAPK, .01).k(x, 0, -.78, .06, .72, .06, AHSAPK, .01); b.k(-.85, .62, -.5, 1.05, .06, .8, c[0], .02, { rx: .18 }); b.k(1.0, .03, -.62, .55, .16, .22, AHSAPK, .02).k(1.0, .12, -.62, .47, .07, .15, '#EBCB74', .01);
    hayvanYer(b, 'koyun', .35, -.2, .6, 1.05, .04); hayvanYer(b, 'koyun', -.35, .45, 2.8, 1, .04); hayvanYer(b, 'koyun', -.85, -.42, .2, .85, .1); b.hareket('ot', [.85, .04, .38], 1, a => HAYVAN.koyun(a));
  },
  golet(b, c, s) {
    b.k(0, 0, 0, 2.92, .05, 2.92, s.cim, .02); const yass = (r, y, h, renk) => b.ekle(sakla('gl', () => { const sh = new T.Shape(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.283, q = 1 + .13 * Math.sin(a * 2 + .5) + .07 * Math.sin(a * 3); i ? sh.lineTo(Math.cos(a) * q, Math.sin(a) * q) : sh.moveTo(Math.cos(a) * q, Math.sin(a) * q); } const g = new T.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false }); g.rotateX(-G90); return g; }), renk, 0, y, 0, { sx: r, sy: h, sz: r * .88 }); yass(1.2, .01, .07, KUM); yass(1.08, .02, .075, SU); yass(.7, .03, .069, '#7CCDF3');
    b.e([[-.95, 0], [-.55, .24], [0, .33], [.55, .24], [.95, 0], [.95, -.07], [.55, .15], [0, .23], [-.55, .15], [-.95, -.07]], .42, AHSAP, .15, .1, -.35, { ry: .5 }, .01); for (const x of [-.9, -.3, .3, .9]) for (const z of [-.2, .2]) { const X = .15 + Math.cos(.5) * x + Math.sin(.5) * z, Z = -.35 - Math.sin(.5) * x + Math.cos(.5) * z, h = .1 + .32 * (1 - x * x); b.k(X, h - .05, Z, .04, .32, .04, c[1], .01); } for (const z of [-.2, .2]) { const P = x => [.15 + Math.cos(.5) * x + Math.sin(.5) * z, .1 + .32 * (1 - x * x) + .25, -.35 - Math.sin(.5) * x + Math.cos(.5) * z]; for (const [a, d] of [[-.9, -.3], [-.3, .3], [.3, .9]]) b.c(P(a), P(d), .018, c[0]); }
    for (const [x, z, r] of [[-.55, .5, .14], [-.3, .68, .1], [.75, .2, .12]]) b.s(x, .095, z, r, .012, '#6FC28A', r, 16).t(x + .02, .13, z, .035, '#F48FB1'); b.hareket('ordek', [.25, .1, .42], .35, a => HAYVAN.ordek(a)).hareket('ordek', [-.1, .1, .35], .27, a => HAYVAN.ordek(a), { faz: 2 }); for (const [x, z, r] of [[1.15, .85, .16], [-1.2, -.5, .13], [-1.05, .9, .1]]) b.t(x, .06, z, r, TASK, { sy: .7 }); for (let i = 0; i < 6; i++) b.s(-1.12 + i * .05, 0, .3 + (i % 3) * .06, .012, .42 + (i % 2) * .1, '#5FAF63', .008, 5).s(-1.12 + i * .05, .38 + (i % 2) * .1, .3 + (i % 3) * .06, .024, .1, '#8A5A3C', .024, 7); topAgac(b, 1.18, -1.15, .26, .38, s.agac, 4);
  },
  traktor(b, c) {
    const teker = (x, z, r, k) => b.s(x, r - k / 2, z, r, k, '#34344F', r, 22, { rx: G90 }).s(x, r - (k + .02) / 2, z, r * .52, k + .02, '#FFE28A', r * .52, 16, { rx: G90 }); teker(-.32, -.26, .27, .15); teker(-.32, .26, .27, .15); teker(.42, -.22, .16, .1); teker(.42, .22, .16, .1);
    b.k(.22, .26, 0, .72, .27, .28, c[0], .05).k(.6, .3, 0, .04, .19, .24, KOYU, .01).k(-.3, .24, 0, .46, .22, .36, c[1], .04).k(-.34, .46, 0, .18, .05, .24, KOYU, .02).k(-.44, .46, 0, .05, .2, .24, KOYU, .02); for (const x of [-.5, -.08]) for (const z of [-.17, .17]) b.c([x, .44, z], [x, .98, z], .017, KOYU); b.k(-.29, .96, 0, .56, .05, .46, c[0], .02).s(.4, .5, .08, .022, .28, KOYU, .022, 8).h(-.08, .6, 0, .07, .012, KOYU, { ry: G90, rx: .5 }); for (const z of [-.26, .26]) b.k(-.32, .5, z, .5, .04, .19, c[0], .02); for (const z of [-.09, .09]) b.t(.62, .43, z, .035, '#FFF1B8');
    b.k(-.78, .18, 0, .3, .05, .5, AHSAP, .01); b.s(-.78, .12, 0, .16, .4, '#EBCB74', .16, 18, { rx: G90 });
  },
  sera(b, c, s) {
    b.k(0, 0, 0, 1.92, .05, 2.92, s.cim, .02); yol(b, 0, 1.3, .36, .3, '#EBCFA4'); b.k(0, .03, -.1, 1.6, .14, 2.4, BEYAZ, .03); const n = 12, yay = []; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; yay.push([Math.cos(a) * .76, Math.sin(a) * .82 + .3]); }
    for (let k = 0; k < 7; k++) { const z = -1.25 + k * .383; for (let i = 0; i < n; i++) b.c([yay[i][0], yay[i][1] + .1, z], [yay[i + 1][0], yay[i + 1][1] + .1, z], .022, c[0], 5); for (const x of [-.76, .76]) b.c([x, .1, z], [x, .4, z], .022, c[0], 5); } for (const i of [0, 3, 6, 9, 12]) b.c([yay[i][0], yay[i][1] + .1, -1.25], [yay[i][0], yay[i][1] + .1, 1.05], .016, c[1], 5);
    for (const x of [-.46, .46]) { b.k(x, .14, -.1, .42, .16, 2.1, AHSAP, .02).k(x, .28, -.1, .36, .04, 2.04, '#7A5238', .01); for (let j = 0; j < 8; j++) { const z = -1.0 + j * .26, r = ['#E8604F', '#F7CB56', '#F48FB1', '#9C89E0'][j % 4]; b.t(x, .42, z, .12, s.kar ? '#5FAF63' : s.yaprak[0]).t(x + .06, .5, z + .03, .04, r).t(x - .05, .47, z - .05, .04, r).t(x + .02, .52, z - .05, .035, r); } } b.k(0, .17, 1.07, .42, .72, .04, c[1], .02).k(0, .22, 1.08, .32, .6, .04, CAMA, .01);
  },
  firin(b, c, s) {
    b.k(0, 0, 0, 1.92, .05, 1.92, '#EBCFA4', .02); b.k(-.15, 0, -.25, 1.4, .85, 1.2, KREM, .04).k(-.15, 0, -.25, 1.44, .2, 1.24, TASK, .03).cati(-.15, .92, -.25, 1.7, .5, 1.42, c[0], .1).kalkan(-.15, .83, .325, 1.36, .44, .05, KREM).kalkan(-.15, .83, -.825, 1.36, .44, .05, KREM).k(-.55, .95, -.5, .3, .75, .3, '#C9785C', .03).k(-.55, 1.66, -.5, .36, .08, .36, TAS, .02).hareket('duman', [-.55, 1.8, -.5], 1.2, a => a.t(0, 0, 0, .09, BEYAZ));
    b.kapi(-.5, .04, .36, .3, .55, 0, c[1]).k(.18, .22, .36, .58, .42, .05, BEYAZ, .02).k(.18, .25, .375, .5, .36, .05, CAM, .01).tente(.18, .7, .37, .7, c[0]).yazi('FIRIN', -.15, .98, .358, .17, { renk: c[1] }).k(.18, .2, .5, .62, .04, .24, AHSAP, .01); for (const x of [-.02, .13, .28, .42]) b.t(x, .28, .5, .06, '#E2A25A', { sx: 1.1, sz: 1.5, sy: .8 });
    b.k(.68, 0, .15, .5, .3, .5, TASK, .03).t(.68, .32, .15, .26, '#E79A78', { sy: .95 }).k(.68, .33, .39, .2, .16, .06, KOYU, .05).t(.68, .37, .4, .05, '#F9A63E').s(.68, .52, .08, .05, .22, TASK, .05, 10); for (let i = 0; i < 6; i++) b.s(.55 + (i % 3) * .11, .0 + ((i / 3) | 0) * .1, .72, .05, .3, AHSAP, .05, 10, { rx: G90 }).liste.at(-1).translate(0, .05 - .15 + .0, 0); b.pen(.555, .3, -.4, .26, .3, 1); saksi(b, -.78, .04, .72, c[1], s.yaprak);
  },
  sukule(b, c) { for (const [x, z] of [[-.28, -.28], [.28, -.28], [-.28, .28], [.28, .28]]) b.c([x * 1.25, 0, z * 1.25], [x * .85, 1.3, z * .85], .035, AHSAPK); for (const y of [.45, .9]) { const k = .33 - y * .05; b.c([-k, y, k], [k, y, k], .018, AHSAP).c([-k, y, -k], [k, y, -k], .018, AHSAP).c([k, y, -k], [k, y, k], .018, AHSAP).c([-k, y, -k], [-k, y, k], .018, AHSAP); } b.s(0, 1.28, 0, .42, .06, AHSAP, .42, 24).s(0, 1.33, 0, .36, .62, c[0], .36, 28).h(0, 1.45, 0, .362, .018, c[1], { rx: G90 }).h(0, 1.8, 0, .362, .018, c[1], { rx: G90 }).ekle(sakla('skc', () => new T.ConeGeometry(.44, .34, 28)), BEYAZ, 0, 2.11, 0).t(0, 2.3, 0, .04, c[1]).c([.4, .05, .1], [.3, 1.3, .1], .015, METAL).c([.4, .05, -.05], [.3, 1.3, -.05], .015, METAL); for (let i = 1; i < 9; i++) b.c([.4 - i * .011, i * .14, .1], [.4 - i * .011, i * .14, -.05], .012, METAL, 5); },
  degirmen(b, c, s) {
    b.k(0, 0, 0, 1.92, .05, 1.92, s.cim, .02); b.s(0, 0, -.05, .72, .3, TASK, .68, 28).s(0, .28, -.05, .66, 1.35, KREM, .47, 28).h(0, .3, -.05, .67, .035, TAS, { rx: G90 }).h(0, 1.62, -.05, .48, .045, c[1], { rx: G90 }).ekle(sakla('dgc', () => { const g = new T.SphereGeometry(1, 24, 12, 0, 6.2832, 0, G90); return g; }), c[0], 0, 1.62, -.05, { sx: .53, sy: .55, sz: .53 });
    b.kapi(0, .05, .66, .3, .52, 0, c[1]).pen(0, .92, .5, .2, .24).pen(.62, .6, -.05, .2, .24, 1).pen(-.62, .6, -.05, .2, .24, 3).s(0, 1.72, .28, .05, .4, AHSAPK, .05, 10, { rx: G90 });
    b.hareket('don', [0, 1.78, .62], .55, a => { a.s(0, -.05, 0, .09, .1, KOYU, .09, 16, { rx: G90 }); for (let i = 0; i < 4; i++) { const t = i * G90 + .4, C = Math.cos(t), S = Math.sin(t), P = (u, v) => [C * u - S * v, S * u + C * v, .02]; a.c([0, 0, .02], P(1.15, 0), .026, AHSAPK).ekle(sakla('kan', () => new T.BoxGeometry(.82, .26, .015)), BEYAZ, ...P(.7, .14), { rz: t }); for (const u of [.3, .5, .7, .9, 1.1]) a.c(P(u, 0), P(u, .28), .01, c[0], 4); a.c(P(.29, .27), P(1.11, .27), .012, c[0], 4); } }, { eksen: 'z' });
    for (let i = 0; i < 14; i++) { const x = -.85 + (i % 7) * .11, z = .72 + ((i / 7) | 0) * .13; b.s(x, 0, z, .011, .28, '#E0B04A', .009, 5).t(x, .32, z, .03, '#F2C75C', { sy: 2.2 }); } for (const x of [.68, .8]) b.k(x, .02, .68 + (x - .68), .2, .2, .16, '#E8D3AE', .05);
  },
  ahir(b, c, s) {
    b.k(0, 0, 0, 2.92, .05, 2.92, s.cim, .02); yol(b, 0, 1.15, .9, .6, '#EBCFA4'); const g = [[-1.05, 0], [-1.05, .95], [-.72, 1.5], [0, 1.85], [.72, 1.5], [1.05, .95], [1.05, 0]]; b.e(g, 2.0, c[0], 0, .04, -.25, undefined, .01); const ust = [[-1.2, .84], [-.8, 1.53], [0, 1.93], [.8, 1.53], [1.2, .84], [1.13, .8], [.75, 1.43], [0, 1.8], [-.75, 1.43], [-1.13, .8]]; b.e(ust, 2.25, '#8C86A8', 0, .06, -.25, undefined, .012); b.k(0, 0, -.25, 2.14, .14, 2.04, TASK, .02);
    for (const x of [-.27, .27]) { b.k(x, .06, .76, .5, .82, .05, c[1], .015).k(x, .06, .79, .5, .06, .03, BEYAZ, .008).k(x, .82, .79, .5, .06, .03, BEYAZ, .008).k(x - .22, .06, .79, .05, .82, .03, BEYAZ, .008).k(x + .22, .06, .79, .05, .82, .03, BEYAZ, .008).c([x - .2, .1, .8], [x + .2, .83, .8], .022, BEYAZ).c([x + .2, .1, .8], [x - .2, .83, .8], .022, BEYAZ); } b.k(0, 1.12, .76, .42, .4, .05, BEYAZ, .02).k(0, 1.15, .775, .34, .34, .05, KOYU, .01).k(0, 1.15, .8, .3, .12, .06, '#EBCB74', .03);
    for (const z of [-.8, -.25, .3]) b.pen(1.055, .45, z, .26, .26, 1).pen(-1.055, .45, z, .26, .26, 3); for (const [x, y, z] of [[1.15, 0, .95], [1.15, 0, 1.28], [1.15, .3, 1.1]]) b.s(x - 0, y, z, .16, .32, '#EBCB74', .16, 18, { rz: G90 }).liste.at(-1).translate(0, 0, 0); b.s(-1.18, 0, -1.0, .22, 1.7, METAL, .22, 20).t(-1.18, 1.7, -1.0, .22, c[0], { sy: .8 }); for (const y of [.4, .8, 1.2]) b.h(-1.18, y, -1.0, .222, .012, TASK, { rx: G90 }); hayvanYer(b, 'tavuk', -.95, 1.15, -.6, 1, .04);
  },
  agacev(b, c, s) {
    b.k(0, 0, 0, 1.92, .05, 1.92, s.cim, .02).s(0, 0, -.1, .3, 1.5, AHSAPK, .19, 14); for (const [x, z] of [[-.5, .35], [.5, .35], [-.5, -.55], [.5, -.55]]) b.c([x * .3, .6, z * .4 - .05], [x, 1.05, z], .05, AHSAPK); b.s(0, 1.02, -.1, .88, .09, AHSAP, .88, 8, { ry: .39 }); b.k(0, 1.1, -.12, .9, .6, .8, KREM, .03).cati(0, 1.72, -.12, 1.14, .42, 1.02, c[0], .08).kalkan(0, 1.68, .245, .86, .34, .04, KREM).kapi(-.18, 1.11, .285, .24, .44, 0, c[1]).pen(.22, 1.28, .285, .22, .22).pen(.455, 1.28, -.12, .24, .22, 1);
    for (const [x, z] of [[-.78, .25], [-.4, .68], [.4, .68], [.78, .25], [.8, -.4], [-.8, -.4]]) b.k(x, 1.08, z, .045, .28, .045, AHSAPK, .01); b.c([-.4, 1.32, .68], [.4, 1.32, .68], .02, AHSAP).c([.4, 1.32, .68], [.78, 1.32, .25], .02, AHSAP).c([.78, 1.32, .25], [.8, 1.32, -.4], .02, AHSAP).c([-.78, 1.32, .25], [-.8, 1.32, -.4], .02, AHSAP);
    for (const x of [-.7, -.48]) b.c([x, .03, .85], [x + .08, 1.12, .5], .022, AHSAP); for (let i = 1; i < 8; i++) { const t = i / 8; b.c([-.7 + .08 * t, 1.1 * t, .85 - .35 * t], [-.48 + .08 * t, 1.1 * t, .85 - .35 * t], .018, AHSAP, 5); } const kay = []; for (let i = 0; i <= 8; i++) { const t = i / 8; kay.push([.55 + t * .35, 1.12 - 1.05 * Math.sin(t * G90) , .55 + .0 * t]); } b.k(.72, .5, .72, .3, .04, 1.2, c[0], .01, { rx: 1.02 }).k(.57, .5, .74, .035, .12, 1.2, c[1], .01, { rx: 1.02 }).k(.87, .5, .74, .035, .12, 1.2, c[1], .01, { rx: 1.02 });
    for (const [x, y, z, r] of [[-.45, 2.15, -.55, .5], [.5, 2.2, -.5, .46], [0, 2.55, -.35, .5]]) { b.t(x, y, z, r * .93, s.agac[1]); b.yaprak(210, .1, s.agac, (u, v) => { const a = u * 6.283, p = Math.acos(2 * v - 1); return [x + Math.sin(p) * Math.cos(a) * r, y + Math.cos(p) * r, z + Math.sin(p) * Math.sin(a) * r]; }, x * 10 + 9 | 0); }
  },
  balon(b, c, s) {
    b.k(0, 0, 0, 1.92, .05, 1.92, s.cim, .02).s(0, .02, 0, .7, .05, KREM, .7, 32).s(0, .03, 0, .5, .05, c[2], .5, 28); for (const [x, z] of [[-.7, -.7], [.7, .7], [-.7, .7]]) b.k(x, 0, z, .07, .18, .07, AHSAPK, .015); for (let i = 0; i < 3; i++) b.k(.62 - i * .02, .03 + i * .1, -.6, .3, .1, .22 - i * .05, AHSAP, .015);
    b.hareket('balon', [0, .5, 0], .6, a => { a.k(0, 0, 0, .42, .3, .42, '#C99A63', .05).k(0, .27, 0, .47, .06, .47, AHSAPK, .025); for (const y of [.08, .17]) a.k(0, y, 0, .43, .025, .43, AHSAP, .01); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) a.c([x * .2, .3, z * .2], [x * .27, .82, z * .27], .012, AHSAPK, 5); a.s(0, .42, 0, .05, .1, METAL, .05, 10).t(0, .58, 0, .045, '#FFB347', { sy: 1.8 }); const n = 16, p = [[.3, .8], [.52, 1.05], [.74, 1.4], [.8, 1.75], [.68, 2.1], [.4, 2.36], [.02, 2.45]]; const dil = sakla('bdil', () => { const g = new T.LatheGeometry(p.map(q => new T.Vector2(...q)).flatMap((q, i, l) => i < l.length - 1 ? [q, new T.Vector2((q.x + l[i + 1].x) / 2 * 1.01, (q.y + l[i + 1].y) / 2)] : [q]), 3, 0, 6.2832 / n); return g; }); for (let i = 0; i < n; i++) a.ekle(dil, [c[0], KREM, c[1], KREM][i % 4], 0, 0, 0, { ry: i / n * 6.2832 }); a.h(0, .81, 0, .3, .03, c[1], { rx: G90 }); });
  },
  sato(b, c, s) {
    b.k(0, 0, 0, 4.92, .05, 3.92, s.cim, .02); yol(b, 0, 1.55, .8, .75, '#EBCFA4'); const mazgal = (x, y, z, w, d) => { const n = Math.round(w / .26), m = Math.round(d / .26); for (let i = 0; i < n; i++) for (const q of [-1, 1]) if (i % 2 === 0) b.k(x - w / 2 + (i + .5) * w / n, y, z + q * (d / 2 - .04), w / n, .13, .09, TASK, .01); for (let i = 0; i < m; i++) for (const q of [-1, 1]) if (i % 2 === 0) b.k(x + q * (w / 2 - .04), y, z - d / 2 + (i + .5) * d / m, .09, .13, d / m, TASK, .01); };
    const sur = (x, z, w, d, h) => { b.k(x, .02, z, w, h, d, TAS, .02); mazgal(x, h, z, w, d); }; sur(0, 1.15, 3.6, .3, .95); sur(0, -1.4, 3.6, .3, .95); sur(-1.8, -.12, .3, 2.5, .95); sur(1.8, -.12, .3, 2.5, .95);
    const kule = (x, z, r, h, cat = .7) => { b.s(x, 0, z, r * 1.06, h, TAS, r, 22).s(x, h - .06, z, r * 1.05, .14, TASK, r * 1.18, 22).ekle(sakla(`kc${r}|${cat}`, () => new T.ConeGeometry(r * 1.32, cat, 24)), c[0], x, h + .08 + cat / 2, z).s(x, h + cat, z, .015, .34, METAL, .012, 6).k(x, h * .62, z + r * .96, .1, .22, .08, KOYU, .03).k(x + r * .96, h * .62, z, .08, .22, .1, KOYU, .03); }; for (const x of [-1.8, 1.8]) for (const z of [-1.4, 1.15]) kule(x, z, .33, 1.35); for (const x of [-.52, .52]) kule(x, 1.18, .25, 1.45, .6);
    b.k(0, .02, 1.28, .62, .85, .12, TASK, .03).k(0, .02, 1.33, .46, .7, .08, AHSAPK, .1); for (const x of [-.13, 0, .13]) b.k(x, .02, 1.38, .02, .62, .02, KOYU, 0); b.k(0, .02, 1.7, .6, .05, .65, AHSAP, .01);
    b.k(0, .02, -.45, 1.9, 1.5, 1.3, KREM, .03).k(0, 1.48, -.45, 2.0, .1, 1.4, TASK, .02); mazgal(0, 1.56, -.45, 1.98, 1.38); for (const x of [-.6, 0, .6]) b.pen(x, .85, .205, .2, .36, 0, TASK, '#FFE28A'); for (const z of [-.75, -.15]) b.pen(.955, .85, z, .2, .36, 1, TASK, '#FFE28A'); b.kapi(0, .05, .21, .34, .55, 0, c[1], TASK); kule(-.75, -.95, .3, 2.3, .85); kule(.75, -.95, .3, 2.3, .85); kule(0, -.55, .42, 2.75, 1.05); for (const x of [-.4, .4]) b.k(x, .75, 1.32, .2, .4, .02, c[0], .01);
    b.hareket('bayrak', [0, 4.0, -.55], 1, a => a.k(.2, 0, 0, .38, .22, .015, c[1], .004)).hareket('bayrak', [-.52, 2.28, 1.18], 1.2, a => a.k(.13, 0, 0, .24, .15, .012, c[1], .004)).hareket('bayrak', [.52, 2.28, 1.18], 1.1, a => a.k(.13, 0, 0, .24, .15, .012, c[1], .004)); selvi(b, -2.2, 1.65, .8, s, 2); selvi(b, 2.2, 1.65, .8, s, 3);
  },

  // SÜS
  cicek(b, c, s) { b.k(0, 0, 0, .82, .06, .82, '#9B6A48', .03).k(0, .0, 0, .9, .045, .9, KREM, .02); b.yaprak(46, .05, s.yaprak.slice(0, 2), (u, v) => [(u - .5) * .68, .08 + (u * v * 7 % 1) * .04, (v - .5) * .68]); let i = 0; for (const x of [-.27, -.09, .09, .27]) for (const z of [-.27, -.09, .09, .27]) { const r = [c[0], BEYAZ, c[2], '#FFD66B'][i++ % 4], h = .15 + (i % 3) * .035; b.s(x, .05, z, .01, h, '#4E9C57', .01, 5); for (let k = 0; k < 5; k++) b.t(x + Math.cos(k * 1.257) * .034, h + .06, z + Math.sin(k * 1.257) * .034, .03, r, { sy: .55 }); b.t(x, h + .075, z, .022, r === '#FFD66B' ? '#E98A4E' : '#FFE28A'); } },
  cit(b, c) { for (let i = 0; i < 5; i++) b.k(-.4 + i * .2, 0, 0, .1, .36, .045, BEYAZ, .015).ekle(sakla('ctu', () => new T.ConeGeometry(.071, .08, 4)), BEYAZ, -.4 + i * .2, .39, 0, { ry: Math.PI / 4, sz: .45 }); for (const y of [.11, .24]) b.k(0, y, -.025, 1, .05, .03, c[0], .01); },
  cali(b, c, s) { b.t(0, .26, 0, .3, s.yaprak[1]).yaprak(230, .07, s.yaprak, (u, v) => { const a = u * 6.283, p = Math.acos(2 * v - 1); return [Math.sin(p) * Math.cos(a) * .32, Math.max(.05, .27 + Math.cos(p) * .3), Math.sin(p) * Math.sin(a) * .32]; }, 3); for (let i = 0; i < 9; i++) b.t(Math.cos(i * 2.4) * .29, .22 + (i % 4) * .07, Math.sin(i * 2.4) * .29, .035, c[0]); },
  selvi(b, c, s) { selvi(b, 0, 0, 1.35, s, 2); },
  agac(b, c, s) { topAgac(b, 0, 0, .42, .5, s.agac, 5); },
  bank(b, c) { bank(b, 0, 0, 0); b.s(.42, 0, .05, .07, .22, c[0], .08, 12).s(.42, .2, .05, .088, .025, KOYU, .088, 12); },
  lamba(b) { lamba(b, 0, -.25, 0, 1.5); },
  kopek(b, c) { b.k(-.12, 0, -.2, .5, .34, .42, AHSAP, .02).cati(-.12, .36, -.2, .66, .24, .54, c[0], .06).kalkan(-.12, .33, -.01, .48, .2, .03, AHSAP).k(-.12, .03, .015, .22, .24, .03, KOYU, .06); hayvanYer(b, 'kopek', .12, .28, -.7, .95); b.s(-.28, 0, .3, .07, .04, KIRMIZI, .08, 14).s(-.28, .03, .3, .055, .015, '#8A5A3C', .055, 12); },
  araba(b, c) { b.k(0, 0, 0, 1.7, .03, .86, '#A79CC6', .01); for (const z of [-.4, .4]) b.k(0, .025, z, 1.6, .012, .03, KREM, 0); tasitYer(b, 0, 0, 0, c); b.liste.forEach((g, i) => { if (i > 2) g.scale(1.3, 1.3, 1.3); }); },
  pano(b, c) { for (const x of [-.45, .45]) b.s(x, 0, 0, .04, .8, METAL, .035, 10); b.k(0, .72, 0, 1.7, .85, .1, c[1], .04).k(0, .77, .035, 1.58, .74, .06, c[0], .02).yazi('BAŞARIRSIN!', 0, 1.24, .07, .2).yazi('her gün bir ders', 0, 1.0, .07, .13, { renk: '#FFF3DF' }); },
};
export const ARAC = { araba: (b, c) => tasitYer(b, 0, 0, 0, c), kamyonet: (b, c) => tasitYer(b, 0, 0, 0, c, { kasa: 1 }), otobus(b, c) { b.k(0, .1, 0, 1.75, .56, .52, c[0], .07).k(0, .32, 0, 1.76, .2, .53, CAM, .02).k(0, .6, 0, 1.6, .08, .48, BEYAZ, .03); for (let i = 0; i < 6; i++) b.k(-.68 + i * .26, .31, 0, .035, .22, .535, c[0], .004); b.k(.86, .3, 0, .05, .24, .44, CAMA, .015).k(-.3, .66, 0, .3, .05, .26, '#E8E6F0', .02); for (const x of [-.55, .55]) for (const z of [-.22, .22]) b.s(x, .06, z, .11, .08, '#34344F', .11, 14, { rx: G90 }); for (const z of [-.17, .17]) b.k(.88, .16, z, .02, .06, .1, '#FFF1B8', .008); } };
export const ORTAM = { selvi, topAgac, lamba, cicekler, bank,
  gemi(b, c) { b.e([[-1.6, .45], [-1.45, 0], [1.2, 0], [1.75, .5]], .9, c[0], 0, 0, 0, undefined, .06).e([[-1.55, .2], [-1.45, 0], [1.2, 0], [1.4, .2]], .94, c[1], 0, -.02, 0, undefined, .04).k(0, .42, 0, 3.0, .05, .8, '#E8E3EF', .02); const r = [KIRMIZI, '#74ACEC', '#6FC28A', '#F7CB56']; for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 1 + (i + j) % 3; k++) b.k(-.35 + i * .33, .47 + k * .2, -.18 + j * .36, .3, .19, .33, r[(i * 3 + j + k) % 4], .02); b.k(-1.15, .46, 0, .5, .5, .66, BEYAZ, .04).k(-1.1, .78, 0, .46, .13, .68, CAM, .02).k(-1.2, .95, 0, .4, .1, .5, c[0], .03).s(-1.3, 1.0, 0, .08, .3, KIRMIZI, .08, 12); } };

const GEO = new Map();
function kurulum(ad, b) { const g = { geo: b.bitir(), yazilar: b.yazilar, parca: b.parca.map(p => ({ ...p, geo: p.yapi.bitir(), yapi: null })) }; b.liste.length = 0; GEO.set(ad, g); return g; }
// sv: 1-3 yükseltme seviyesi
export function modelAl(id, renk, mevsim, sv = 1) {
  const ad = `${id}|${renk}|${mevsim}|${sv}`; if (GEO.has(ad)) return GEO.get(ad);
  const b = new Yapi(), c = RENKLER[renk] || RENKLER[0], s = MEVSIM[mevsim], taban = a => (MODEL[id] || SAHIL[id] || EFSANE[id])(a, c, s, sv);
  if (sv > 1 && YUKSELT[id]) YUKSELT[id](b, c, s, sv, taban); else taban(b); return kurulum(ad, b);
}
export function ozelModel(ad, kur) { if (GEO.has(ad)) return GEO.get(ad); const b = new Yapi(); kur(b); return kurulum(ad, b); }
export const kabinModel = i => ozelModel('kabin' + i, b => { const r = [KIRMIZI, '#F7CB56', '#74ACEC', '#6FC28A', '#9C89E0', '#F19BB7'][i % 6]; b.k(0, -.36, 0, .34, .15, .38, r, .04).k(0, -.12, 0, .38, .05, .42, r, .025); for (const x of [-.14, .14]) for (const z of [-.16, .16]) b.c([x, -.24, z], [x, -.1, z], .012, BEYAZ, 5); b.c([0, -.08, -.2], [0, .02, -.2], .012, METAL, 5).c([0, -.08, .2], [0, .02, .2], .012, METAL, 5); });

// ---------------------------------------------------------------- karakter (öğrencinin avatarına göre)
// o: cozAvatar() çıktısı, S: SECENEK. Dönen: { govde, kol, bacak } geometrileri; omuz ve kalça noktaları sabit
export function karakterModel(o, S) {
  const ad = 'kar' + Object.values(o).join('-');
  const ten = S.ten[o.ten], sac = S.sacRenk[o.sacRenk], ky = S.kiyafetRenk[o.kiyafetRenk], kk = '#' + new T.Color(ky).multiplyScalar(.72).getHexString(), pan = ky === '#2D2A4A' ? '#74ACEC' : '#4B5C94', kiz = o.cinsiyet === 1;
  const govde = ozelModel(ad + 'g', b => {
    b.k(0, .27, 0, .27, .1, .19, pan, .045).k(0, .33, 0, .29, .28, .21, ky, .075); if (o.kiyafet === 3) for (const y of [.38, .46, .53]) b.k(0, y, 0, .295, .03, .215, BEYAZ, .012); if (o.kiyafet === 1) b.h(0, .58, -.02, .09, .035, kk, { rx: G90 }).k(0, .37, .1, .16, .08, .02, kk, .02).c([-.035, .56, .105], [-.035, .49, .11], .007, BEYAZ, 5).c([.035, .56, .105], [.035, .49, .11], .007, BEYAZ, 5); if (o.kiyafet === 2) { b.k(0, .35, .105, .02, .22, .012, BEYAZ, 0); for (const y of [.4, .47, .54]) b.t(0, y, .115, .01, KOYU); for (const x of [-1, 1]) b.k(x * .045, .57, .085, .07, .035, .04, BEYAZ, .01, { rz: x * .4 }); }
    b.s(0, .58, 0, .05, .07, ten, .05, 10);
    const hy = .82; b.k(0, hy - .2, 0, .42, .39, .38, ten, .17); for (const x of [-1, 1]) b.t(x * .215, hy - .02, 0, .045, ten, { sx: .6 });
    // yüz (ön: +z)
    for (const x of [-1, 1]) { const gz = o.ifade === 3 && x === 1; if (gz) b.h(x * .085, hy - .015, .186, .026, .008, KOYU, {}, Math.PI); else b.t(x * .085, hy, .183, .033, '#FFFFFF', { sy: 1.25, sz: .35 }).t(x * .083, hy, .194, .022, S.goz[o.goz], { sy: 1.25, sz: .35 }).t(x * .083, hy, .2, .012, '#26233A', { sy: 1.25, sz: .35 }).t(x * .083 + .008, hy + .012, .204, .006, '#FFFFFF', { sz: .5 }); b.k(x * .085, hy + .055, .183, .06, .014, .016, sac, .006, { rz: -x * .1 }).t(x * .135, hy - .065, .17, .026, '#F49A8E', { sz: .25, sy: .7 }); }
    b.t(0, hy - .04, .195, .02, ten, { sy: .8 }); if (o.ifade === 2) b.t(0, hy - .098, .182, .022, '#8C3B3B', { sz: .4, sy: 1.2 }); else if (o.ifade === 1) b.t(0, hy - .095, .18, .042, '#8C3B3B', { sz: .35, sy: .65 }).k(0, hy - .088, .19, .06, .014, .008, '#FFFFFF', .004); else b.h(0, hy - .075, .185, .035, .008, '#9A4A42', { rz: Math.PI }, Math.PI);
    if (o.gozluk) { const r = [0, KOYU, KOYU, '#2B2B3A', ky][o.gozluk]; for (const x of [-1, 1]) { if (o.gozluk === 3) b.k(x * .088, hy - .045, .19, .135, .09, .028, '#26233A', .025).k(x * .1, hy + .012, .206, .03, .012, .004, '#8C8AB0', 0); else if (o.gozluk === 2) { b.k(x * .088, hy + .04, .2, .12, .014, .014, r, .004).k(x * .088, hy - .05, .2, .12, .014, .014, r, .004).k(x * .034, hy - .05, .2, .014, .1, .014, r, .004).k(x * .142, hy - .05, .2, .014, .1, .014, r, .004); } else b.h(x * .088, hy, .2, .052, .009, r); b.c([x * .145, hy + .01, .19], [x * .212, hy + .01, .02], .008, r, 5); } b.c([-.035, hy + .015, .203], [.035, hy + .015, .203], .009, r, 5); }
    // saç
    const kep = o.aksesuar === 1 || o.aksesuar === 2 || o.aksesuar === 6, st = o.sacStil, kivir = !kiz && st === 3 || kiz && st === 5;
    if (!kiz && st === 5) b.k(0, hy + .075, -.015, .425, .13, .375, sac, .06); else { b.k(0, hy + .07, -.02, .45, .16, .41, sac, .075).k(0, hy - .1, -.13, .45, .26, .17, sac, .07); for (const x of [-1, 1]) b.k(x * .2, hy - .03, .0, .06, .16, .2, sac, .025); }
    if (!kep && !kivir && !(st === 5 && !kiz)) { if (!kiz && st === 1) for (let i = 0; i < 11; i++) b.ekle(sakla('kirpi', () => new T.ConeGeometry(.055, .15, 6)), sac, -.15 + (i % 4) * .1, hy + .25, -.12 + ((i / 4) | 0) * .11, { rx: ((i / 4 | 0) - 1) * .4, rz: -(-.15 + (i % 4) * .1) * 2 }); else b.k(-.05, hy + .13, .15, .3, .09, .1, sac, .04, { rz: .12 }).k(.12, hy + .125, .15, .16, .08, .1, sac, .035, { rz: -.3 }).k(0, hy + .17, -.02, .36, .1, .32, sac, .05); }
    if (kivir) { let q = 5; const rs = () => (q = q * 16807 % 2147483647) / 2147483647; const m = kiz ? 74 : 46; for (let i = 0; i < m; i++) { const a = rs() * 6.283, p = kiz ? .05 + rs() * 2.0 : .05 + rs() * 1.25, R = kiz ? .27 : .235, z = Math.sin(p) * Math.sin(a) * R; if (z > .1 && p > .95) continue; if (kep && p < .9) continue; b.t(Math.sin(p) * Math.cos(a) * R, hy + .03 + Math.cos(p) * R * .95, z - .02, .068, sac); } }
    if (!kiz && st === 4) b.k(0, hy - .22, -.15, .42, .3, .13, sac, .06); if (kiz) { if (st === 0) b.k(0, hy - .36, -.15, .44, .48, .14, sac, .06).k(-.21, hy - .3, -.02, .06, .36, .16, sac, .028).k(.21, hy - .3, -.02, .06, .36, .16, sac, .028); if (st === 4) b.k(0, hy - .2, -.12, .48, .28, .2, sac, .07).k(-.215, hy - .17, .02, .065, .24, .2, sac, .03).k(.215, hy - .17, .02, .065, .24, .2, sac, .03); if (st === 1) b.t(0, hy + .06, -.26, .07, sac).k(0, hy - .3, -.3, .14, .36, .12, sac, .055).h(0, hy + .06, -.225, .05, .016, ky); if (st === 2) b.t(0, hy + .29, -.06, .11, sac).h(0, hy + .215, -.06, .07, .016, ky, { rx: G90 }); if (st === 3) for (const x of [-1, 1]) b.t(x * .25, hy + .03, -.06, .06, sac).k(x * .275, hy - .26, -.06, .11, .27, .11, sac, .05).h(x * .245, hy + .03, -.06, .045, .014, ky, { ry: G90 }); }
    // aksesuar
    const tp = hy + .2; switch (o.aksesuar) { case 1: b.k(0, hy + .1, -.01, .47, .17, .43, ky, .085).k(0, hy + .1, .27, .34, .03, .2, kk, .014).t(0, hy + .27, -.01, .02, kk); break; case 2: b.k(0, hy + .1, -.01, .47, .2, .43, ky, .09).k(0, hy + .08, -.01, .485, .08, .445, kk, .035).t(0, hy + .33, -.01, .06, BEYAZ); break; case 3: b.h(0, hy + .07, 0, .25, .022, KOYU, {}, Math.PI); for (const x of [-1, 1]) b.s(x * .24, hy - .06, 0, .065, .06, ky, .065, 16, { rz: G90 }); break; case 4: for (const x of [-1, 1]) b.t(.14 + x * .055, tp + .06, .08, .055, '#F06C9B', { sy: .8, sz: .5 }); b.t(.14, tp + .06, .09, .024, '#D34A7C'); break; case 5: for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; b.t(Math.cos(a) * .22, hy + .17, Math.sin(a) * .2 - .01, .042, ['#F48FB1', '#FFD66B', '#B9A7F2', BEYAZ][i % 4]); } break; case 6: b.s(0, hy + .17, 0, .33, .02, '#6F5BD6', .33, 28).ekle(sakla('sih', () => new T.ConeGeometry(.21, .46, 24)), '#6F5BD6', 0, hy + .41, 0).h(0, hy + .2, 0, .2, .02, '#FFD66B', { rx: G90 }).t(.08, hy + .36, .13, .025, '#FFD66B').t(-.06, hy + .46, .1, .02, '#FFD66B'); break; case 7: b.h(0, tp + .035, -.01, .17, .024, '#F9C846', { rx: G90 }); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + G90; b.ekle(sakla('tac', () => new T.ConeGeometry(.045, .13, 5)), '#F9C846', Math.cos(a) * .17, tp + .1, Math.sin(a) * .17 - .01).t(Math.cos(a) * .17, tp + .17, Math.sin(a) * .17 - .01, .016, KIRMIZI); } }
  });
  const kol = ozelModel(ad + 'k', b => b.k(0, -.13, 0, .085, .16, .1, ky, .04).k(0, -.22, 0, .07, .13, .08, o.kiyafet === 0 ? ten : ky, .034).t(0, -.24, 0, .045, ten));
  const bacak = ozelModel(ad + 'b', b => b.k(0, -.21, 0, .11, .24, .13, pan, .04).k(0, -.29, .03, .12, .09, .19, '#F7F5FB', .035).k(0, -.29, .03, .125, .03, .195, KIRMIZI, .01));
  return { govde, kol, bacak };
}

// Çalışma odası ("Derse başla")
export const odaModel = (c = RENKLER[1]) => ozelModel('oda', b => {
  b.k(0, -.12, 0, 4.4, .12, 4.4, '#D9A777', .04); for (let i = 0; i < 8; i++) b.k(-1.93 + i * .55, -.005, 0, .012, .008, 4.3, '#C28F60', 0); b.k(-2.2, -.12, 0, .12, 3.0, 4.4, '#CFC4F4', .03).k(0, -.12, -2.2, 4.4, 3.0, .12, '#DDD5F8', .03).k(0, 0, -2.13, 4.3, .14, .04, BEYAZ, .01).k(-2.13, 0, 0, .04, .14, 4.3, BEYAZ, .01);
  b.s(.35, 0, -.3, 1.35, .025, '#F19BB7', 1.35, 40).s(.35, .01, -.3, 1.1, .025, '#FACFDC', 1.1, 40); b.k(.2, 1.15, -2.13, 1.5, 1.15, .06, BEYAZ, .03).k(.2, 1.22, -2.11, 1.36, 1.0, .05, '#3D3F78', .01).k(.2, 1.22, -2.09, .05, 1.0, .05, BEYAZ, .01).k(.2, 1.7, -2.09, 1.36, .05, .05, BEYAZ, .01).t(.55, 1.98, -2.08, .11, '#FFF1B0', { sz: .2 }); for (const [x, y] of [[-.25, 2.02], [-.05, 1.5], [.7, 1.45], [-.35, 1.42], [.35, 1.85]]) b.t(x, y, -2.075, .016, '#FFFFFF'); for (const x of [-.72, 1.12]) b.k(x, 1.0, -2.06, .3, 1.5, .1, c[0], .05); b.c([-1, 2.5, -2.05], [1.4, 2.5, -2.05], .025, AHSAPK);
  b.k(.35, .62, -.35, 2.0, .08, .95, AHSAP, .025); for (const [x, z] of [[-.55, -.72], [1.25, -.72], [-.55, .02], [1.25, .02]]) b.k(x, 0, z, .09, .63, .09, AHSAPK, .015); b.k(1.0, .3, -.35, .5, .33, .8, AHSAPK, .02).k(1.0, .36, .06, .42, .2, .03, AHSAP, .01).t(1.0, .46, .09, .02, '#FFD66B');
  b.k(.18, .7, -.33, .32, .03, .44, BEYAZ, .008, { rz: .05 }).k(.5, .7, -.33, .32, .03, .44, BEYAZ, .008, { rz: -.05 }).k(.34, .69, -.33, .7, .015, .48, '#74ACEC', .005); for (let i = 0; i < 5; i++) b.k(.18, .738, -.48 + i * .075, .22, .003, .012, '#B9B2D6', 0).k(.5, .738, -.48 + i * .075, .22, .003, .012, '#B9B2D6', 0);
  b.s(-.4, .7, -.6, .13, .03, c[1], .12, 18).c([-.4, .72, -.6], [-.5, 1.1, -.62], .02, KOYU).c([-.5, 1.1, -.62], [-.22, 1.32, -.52], .02, KOYU).ekle(sakla('abj', () => new T.ConeGeometry(.17, .2, 18)), c[0], -.17, 1.28, -.5, { rz: .7 }).t(-.13, 1.2, -.48, .07, '#FFF4C9'); b.s(1.05, .7, -.5, .06, .13, '#6FC28A', .065, 14); for (const [i, r] of [[0, KIRMIZI], [1, '#F7CB56'], [2, '#9C89E0']]) b.c([1.02 + i * .03, .75, -.5], [.98 + i * .06, .96, -.52], .011, r, 5); b.s(-.35, .7, -.12, .05, .1, '#F19BB7', .055, 14).h(-.28, .755, -.12, .03, .009, '#F19BB7');
  b.k(-1.85, 0, -1.2, .5, 2.0, 1.3, AHSAP, .02); for (let k = 0; k < 4; k++) { b.k(-1.8, .08 + k * .47, -1.2, .46, .41, 1.18, AHSAPK, .005); let z = -1.72; for (let i = 0; i < 9 && z < -.72; i++) { const w = .07 + (i * 7 + k * 3) % 4 * .018, h = .24 + (i * 5 + k) % 4 * .035; b.k(-1.68, .1 + k * .47, z, .3, h, w, [KIRMIZI, '#74ACEC', '#F7CB56', '#6FC28A', '#9C89E0', '#F19BB7'][(i + k * 2) % 6], .008); z += w + .012; } } b.t(-1.8, 2.15, -1.45, .15, '#74ACEC').s(-1.8, 2.0, -1.45, .08, .03, AHSAPK, .08, 12);
  b.k(-1.72, 0, .95, .85, .3, 1.7, AHSAPK, .03).k(-1.72, .25, .95, .8, .18, 1.62, BEYAZ, .06).k(-1.7, .34, 1.2, .84, .14, 1.15, '#74ACEC', .06).k(-1.72, .4, .32, .55, .14, .35, BEYAZ, .06); b.s(1.75, 0, -1.75, .17, .3, c[0], .21, 18); for (let i = 0; i < 9; i++) b.t(1.75 + Math.cos(i * 2.4) * .19, .62 + (i % 4) * .13, -1.75 + Math.sin(i * 2.4) * .17, .15, ['#5FAF63', '#7CC47A', '#4E9C57'][i % 3], { sy: 1.4, sx: .6 }); b.s(1.65, 1.95, -2.12, .22, .05, BEYAZ, .22, 26, { rx: G90 }).k(1.65, 1.97, -2.075, .02, .15, .01, KOYU, 0).k(1.7, 1.965, -2.075, .1, .02, .01, KOYU, 0);
  // sandalye
  b.k(.35, .36, -1.12, .5, .06, .46, c[0], .025).k(.35, .42, -1.34, .46, .5, .06, c[0], .025); for (const [x, z] of [[.15, -.94], [.55, -.94], [.15, -1.3], [.55, -1.3]]) b.k(x, 0, z, .05, .37, .05, AHSAPK, .01);
});

export { sakla, G90, KREM, BEYAZ, CAM, CAMA, KOYU, METAL, AHSAP, AHSAPK, TAS, TASK, KIRMIZI, SU, SUA, KUM, selvi, topAgac, bank, cicekler, saksi, yol, saha, hayvanYer, direkIsik };
