// Site sesleri (Web Audio).
//   sayfaSesi(hiz)  — kâğıt sayfa çevirme: sesler/kagit.mp3 kaydı; yüklenemezse tarayıcıda üretilen hışırtı
//   daktiloSesi(tur) — panel açılışındaki daktilo: tuş vuruşu, satır başı, çan, kâğıt çekme
// Tarayıcı, sayfaya hiç dokunulmadan ses çalmaya izin vermeyebilir; o durumda sessiz kalır.

let ac = null;
function ctx() {
  if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = new C(); }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  return ac;
}
// İlk dokunuşta sesi aç (tarayıcı kuralları gereği)
if (typeof window !== 'undefined') {
  const ac1 = () => { if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); };
  window.addEventListener('pointerdown', ac1, { passive: true });
  window.addEventListener('keydown', ac1);
}

function gurultu(o, sure, renk = 'beyaz') {
  const n = Math.ceil(o.sampleRate * sure), b = o.createBuffer(1, n, o.sampleRate), d = b.getChannelData(0);
  let son = 0, p = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 2 - 1;
    if (renk === 'kahve') { son = (son + .02 * w) / 1.02; d[i] = son * 3.5; }
    else if (renk === 'pembe') { p[0] = .99765 * p[0] + w * .099; p[1] = .963 * p[1] + w * .2965; p[2] = .57 * p[2] + w * 1.0527; d[i] = (p[0] + p[1] + p[2] + w * .1848) * .2; }
    else d[i] = w;
  }
  return b;
}
function kaynak(o, buf, t, hedef) { const s = o.createBufferSource(); s.buffer = buf; s.connect(hedef); s.start(t); return s; }
function filtre(o, tip, f, q = .7) { const b = o.createBiquadFilter(); b.type = tip; b.frequency.value = f; b.Q.value = q; return b; }
function kazanc(o, v = 1) { const g = o.createGain(); g.gain.value = v; return g; }
function zincir(...n) { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[0]; }

// ---------------- sayfa çevirme ----------------
const SURE = .78;
async function sayfaUret(tohum) {
  const sr = 44100, o = new OfflineAudioContext(1, Math.ceil(sr * SURE), sr);
  const hs = zincir(kazanc(o, .9), filtre(o, 'lowpass', 9000, .5), o.destination);   // ortak çıkış
  // 1) Hava + kâğıdın sürtünmesi: pembe gürültü, bant geçiren süzgeç yukarı-aşağı kayar
  const sw = kazanc(o, 0), bp = filtre(o, 'bandpass', 900, .9), lp = filtre(o, 'lowpass', 5200, .5);
  zincir(bp, lp, sw, hs);
  kaynak(o, gurultu(o, SURE, 'pembe'), 0, bp);
  const a = .02 + tohum * .03;
  bp.frequency.setValueAtTime(700, 0);
  bp.frequency.linearRampToValueAtTime(2300 + tohum * 600, SURE * .4);
  bp.frequency.linearRampToValueAtTime(1100, SURE * .78);
  sw.gain.setValueAtTime(0, 0);
  sw.gain.linearRampToValueAtTime(.55, SURE * (.28 + a));
  sw.gain.linearRampToValueAtTime(.32, SURE * .62);
  sw.gain.linearRampToValueAtTime(.05, SURE * .8);
  sw.gain.linearRampToValueAtTime(0, SURE);
  // havada pır pır (yaprağın titreşimi)
  const lfo = o.createOscillator(), lfoG = kazanc(o, .22);
  lfo.frequency.setValueAtTime(18 + tohum * 6, 0); lfo.frequency.linearRampToValueAtTime(34, SURE * .7);
  zincir(lfo, lfoG); lfoG.connect(sw.gain); lfo.start(0); lfo.stop(SURE);
  // 2) Kâğıt çıtırtısı: sık, kısa tıkırtılar; kalkarken ve inerken yoğun
  const n = Math.ceil(sr * SURE), cb = o.createBuffer(1, n, sr), cd = cb.getChannelData(0);
  const yogun = t => .25 + 1.3 * Math.exp(-(((t - .12) / .09) ** 2)) + .5 * Math.exp(-(((t - .5) / .15) ** 2)) + 1.1 * Math.exp(-(((t - .76) / .05) ** 2));
  let r = 1234 + tohum * 999;
  const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  for (let i = 0; i < n; i += 22) {
    const t = i / n;
    if (rnd() < .06 * yogun(t)) {
      const L = 40 + Math.floor(rnd() * 160), A = (.25 + rnd() * .75) * (rnd() < .1 ? 1.6 : 1);
      for (let k = 0; k < L && i + k < n; k++) cd[i + k] += (rnd() * 2 - 1) * A * Math.exp(-k / (L * .28));
    }
  }
  const crHp = filtre(o, 'highpass', 1800, .6), crPk = filtre(o, 'peaking', 4200, 1.2); crPk.gain.value = 5;
  const crG = kazanc(o, .17);
  zincir(crHp, crPk, crG, hs); kaynak(o, cb, 0, crHp);
  // 3) Sayfa yerine oturunca "pat": kısa, gövdeli bir hava darbesi
  const t3 = SURE * .76;
  const pat = kazanc(o, 0), plp = filtre(o, 'lowpass', 1400, .5), pk = filtre(o, 'peaking', 260, 1.1); pk.gain.value = 9;
  zincir(plp, pk, pat, hs);
  kaynak(o, gurultu(o, .18, 'pembe'), t3, plp);
  pat.gain.setValueAtTime(0, t3); pat.gain.linearRampToValueAtTime(1.1, t3 + .006); pat.gain.exponentialRampToValueAtTime(.001, t3 + .16);
  const buf = await o.startRendering();
  // uç tepe değerini dengele
  const d = buf.getChannelData(0); let m = 0; for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i]));
  if (m > 0) { const k = .85 / m; for (let i = 0; i < d.length; i++) d[i] *= k; }
  return buf;
}
let sayfaBuf = null;
function sayfaHazirla() { sayfaBuf ||= Promise.all([0, .5, 1].map(sayfaUret)).catch(() => null); return sayfaBuf; }
// Asıl sayfa sesi: kaydedilmiş gerçek kâğıt çevirme sesi (sesler/kagit.mp3). Yüklenemezse üretilen ses çalar.
const KAGIT = { url: '/sesler/kagit.mp3', bas: .08, sure: .86, sonma: .1 };
let kagitBuf = null;
function kagitHazirla() {
  const o = ctx(); if (!o) return Promise.resolve(null);
  kagitBuf ||= fetch(KAGIT.url).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then(b => new Promise((res, rej) => o.decodeAudioData(b, res, rej))).catch(() => null);
  return kagitBuf;
}
let sonCalinan = -1;
export async function sayfaSesi(hiz = 1, ses = .55) {
  const o = ctx(); if (!o) return;
  const kagit = await kagitHazirla();
  if (o.state !== 'running') return;
  if (kagit) {
    const s = o.createBufferSource(); s.buffer = kagit;
    const oran = hiz * (.95 + Math.random() * .1);           // her çevirişte biraz farklı tını
    s.playbackRate.value = oran;
    const g = o.createGain(), t = o.currentTime, son = KAGIT.sure / oran;
    const v = Math.min(1, ses * 1.6);
    g.gain.setValueAtTime(v, t);
    g.gain.setValueAtTime(v, t + son - KAGIT.sonma);
    g.gain.linearRampToValueAtTime(0, t + son);
    zincir(s, g, o.destination);
    s.start(t, KAGIT.bas, KAGIT.sure);
    return;
  }
  const list = await sayfaHazirla(); if (!list) return;
  let k = Math.floor(Math.random() * list.length); if (k === sonCalinan) k = (k + 1) % list.length; sonCalinan = k;
  const s = o.createBufferSource(); s.buffer = list[k];
  s.playbackRate.value = hiz * (.96 + Math.random() * .08);
  const g = kazanc(o, ses);
  zincir(s, g, o.destination); s.start();
}
export function sesHazirla() { ctx(); kagitHazirla(); }

// ---------------- daktilo ----------------
// tur: 'tus' harf vuruşu, 'bosluk' boşluk tuşu, 'satir' satır başı kolu, 'zil' bitiş çanı, 'cek' kâğıdın çekilmesi
function vurus(o, ana, t, f, v, sure, tip = 'bandpass', q = 1.2) {
  const s = filtre(o, tip, f, q), g = kazanc(o, 0);
  zincir(s, g, ana); kaynak(o, gurultu(o, sure + .02), t, s);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .0012); g.gain.exponentialRampToValueAtTime(.0008, t + sure);
}
function tini(o, ana, t, f, v, sure, tip = 'sine', f2 = f) {
  const s = o.createOscillator(), g = kazanc(o, 0); s.type = tip;
  s.frequency.setValueAtTime(f, t); if (f2 !== f) s.frequency.exponentialRampToValueAtTime(f2, t + sure);
  zincir(s, g, ana); s.start(t); s.stop(t + sure + .02);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .002); g.gain.exponentialRampToValueAtTime(.0006, t + sure);
}
function daktiloUret(tur, k = 0) {
  const sure = { tus: .14, bosluk: .12, satir: .42, zil: 1.7, cek: .7 }[tur], sr = 44100;
  const o = new OfflineAudioContext(1, Math.ceil(sr * sure), sr), ana = kazanc(o, .9); ana.connect(o.destination);
  if (tur === 'tus') {                                   // tuş inişi, çubuğun merdaneye vuruşu, gövdenin tok sesi
    vurus(o, ana, 0, 3600 + k * 260, .35, .012);
    vurus(o, ana, .008, 2300 + k * 190, 1.1, .03, 'bandpass', .9);
    vurus(o, ana, .008, 620 + k * 40, .9, .05, 'lowpass', .8);
    tini(o, ana, .008, 190 + k * 9, .5, .06, 'sine', 95);
    tini(o, ana, .009, 4100 + k * 330, .05, .05);
  } else if (tur === 'bosluk') {
    vurus(o, ana, 0, 900, .7, .045, 'lowpass'); tini(o, ana, 0, 150, .4, .06, 'sine', 80);
  } else if (tur === 'satir') {                          // dişli tırtırı ve durağa vuruş
    for (let i = 0; i < 11; i++) vurus(o, ana, .02 + i * .019, 2600 + i * 90, .28, .012);
    vurus(o, ana, .25, 1500, .8, .04); tini(o, ana, .25, 160, .6, .09, 'sine', 70);
  } else if (tur === 'zil') {
    [[2093, .5], [4212, .2], [6480, .07]].forEach(([f, v]) => tini(o, ana, 0, f, v, 1.6 - f / 9000));
    tini(o, ana, .12, 3136, .22, 1.3);
  } else {
    const bp = filtre(o, 'bandpass', 500, .8), g = kazanc(o, 0);
    zincir(bp, g, ana); kaynak(o, gurultu(o, sure, 'pembe'), 0, bp);
    bp.frequency.linearRampToValueAtTime(2800, .42); g.gain.linearRampToValueAtTime(.8, .3); g.gain.linearRampToValueAtTime(0, sure);
  }
  return o.startRendering();
}
let daktiloBuf = null;
export function daktiloHazirla() {
  if (!ctx()) return Promise.resolve(null);
  daktiloBuf ||= Promise.all([
    Promise.all([0, 1, 2, 3].map(k => daktiloUret('tus', k))),
    ...['bosluk', 'satir', 'zil', 'cek'].map(t => daktiloUret(t)),
  ]).then(([tus, bosluk, satir, zil, cek]) => { daktiloBuf.hazir = { tus, bosluk: [bosluk], satir: [satir], zil: [zil], cek: [cek] }; }).catch(() => null);
  return daktiloBuf;
}
const DUZEY = { tus: .34, bosluk: .26, satir: .3, zil: .16, cek: .3 };
export function daktiloSesi(tur, guc = 1) {
  const o = ctx(), l = daktiloBuf?.hazir?.[tur];
  if (!o || !l || o.state !== 'running') return;         // tarayıcı izin vermiyorsa sessiz
  const s = o.createBufferSource(); s.buffer = l[Math.floor(Math.random() * l.length)];
  s.playbackRate.value = tur === 'tus' ? .94 + Math.random() * .12 : 1;
  zincir(s, kazanc(o, DUZEY[tur] * guc), o.destination); s.start();
}
