// Site sesleri (Web Audio).
//   sayfaSesi(hiz)  — kâğıt sayfa çevirme: sesler/kagit.mp3 kaydı; yüklenemezse tarayıcıda üretilen hışırtı
//   kapiSesi()      — atölye kapısı: kilit dönerken tık tık, kilit açılınca "klank", kanatlar kayarken uğultu, ışıkla birlikte çan sesi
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

// ---------------- kapı ----------------
// Zaman çizelgesi kapi.js ile aynı: 0 sn kilit dönmeye başlar (0,6 sn), 0,55 sn kanatlar açılır (1,05 sn), ışık parlar
const KAPI = 2.6;
async function kapiUret() {
  const sr = 44100, o = new OfflineAudioContext(2, Math.ceil(sr * KAPI), sr);
  const ana = kazanc(o, .9); ana.connect(o.destination);
  // kısa yankı (atölye odası)
  const yd = o.createDelay(); yd.delayTime.value = .085; const yg = kazanc(o, .22), yl = filtre(o, 'lowpass', 2500);
  ana.connect(yd); zincir(yd, yl, yg, yd); yg.connect(o.destination);
  const beyaz = gurultu(o, .05), pembe = gurultu(o, KAPI, 'pembe'), kahve = gurultu(o, KAPI, 'kahve');
  // 1) kilit dönerken mekanik tıklar (hızlanan)
  [.05, .16, .25, .32, .38, .43].forEach((t, i) => {
    const hp = filtre(o, 'bandpass', 2600 + i * 180, 3), g = kazanc(o, 0);
    zincir(hp, g, ana); kaynak(o, beyaz, t, hp);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.9, t + .002); g.gain.exponentialRampToValueAtTime(.001, t + .035);
    const os = o.createOscillator(), og = kazanc(o, 0); os.frequency.value = 1900 + i * 60; os.type = 'triangle';
    zincir(os, og, ana); os.start(t); os.stop(t + .06);
    og.gain.setValueAtTime(.12, t); og.gain.exponentialRampToValueAtTime(.001, t + .05);
  });
  // 2) kilit açılınca "klank": metal + gövde
  const tk = .55;
  const kl = o.createOscillator(), klg = kazanc(o, 0); kl.type = 'sine';
  kl.frequency.setValueAtTime(170, tk); kl.frequency.exponentialRampToValueAtTime(70, tk + .18);
  zincir(kl, klg, ana); kl.start(tk); kl.stop(tk + .3);
  klg.gain.setValueAtTime(0, tk); klg.gain.linearRampToValueAtTime(.8, tk + .004); klg.gain.exponentialRampToValueAtTime(.001, tk + .25);
  [[620, .22], [1250, .12], [2870, .06]].forEach(([f, v]) => {
    const m = o.createOscillator(), mg = kazanc(o, 0); m.frequency.value = f;
    zincir(m, mg, ana); m.start(tk); m.stop(tk + .5);
    mg.gain.setValueAtTime(v, tk); mg.gain.exponentialRampToValueAtTime(.001, tk + .35 + f / 9000);
  });
  const kn = filtre(o, 'lowpass', 900), kng = kazanc(o, 0);
  zincir(kn, kng, ana); kaynak(o, beyaz, tk, kn);
  kng.gain.setValueAtTime(1, tk); kng.gain.exponentialRampToValueAtTime(.001, tk + .05);
  // 3) kanatlar kayarak açılır: alçak uğultu + hava süpürmesi (hız eğrisine uyumlu: yavaş başla, hızlan, yavaşla)
  const t0 = .57, T = 1.05;
  const ru = filtre(o, 'lowpass', 220, .9), rug = kazanc(o, 0);
  zincir(ru, rug, ana); kaynak(o, kahve, 0, ru);
  const wh = filtre(o, 'bandpass', 400, .8), whg = kazanc(o, 0);
  zincir(wh, whg, ana); kaynak(o, pembe, 0, wh);
  for (let k = 0; k <= 24; k++) {
    const u = k / 24, t = t0 + u * T;
    // cubic-bezier(.7,0,.25,1) hızına yakın çan eğrisi
    const v = Math.exp(-(((u - .52) / .2) ** 2));
    rug.gain.linearRampToValueAtTime(.9 * v + .02, t);
    whg.gain.linearRampToValueAtTime(.55 * v, t);
    wh.frequency.linearRampToValueAtTime(350 + 1500 * v, t);
  }
  rug.gain.linearRampToValueAtTime(0, t0 + T + .2); whg.gain.linearRampToValueAtTime(0, t0 + T + .1);
  // 4) ışık parlarken çan: yumuşak, yükselen dörtlü (Do-Mi-Sol-Do)
  [1046.5, 1318.5, 1568, 2093].forEach((f, i) => {
    const t = .62 + i * .075;
    for (const [carp, v] of [[1, .13], [2.01, .035], [3.0, .015]]) {
      const os = o.createOscillator(), g = kazanc(o, 0); os.frequency.value = f * carp;
      zincir(os, g, ana); os.start(t); os.stop(t + 1.4);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + 1.3 - i * .1);
    }
  });
  return o.startRendering();
}
let kapiBuf = null;
export function kapiHazirla() { ctx(); kapiBuf ||= kapiUret().catch(() => null); return kapiBuf; }
// Kapı animasyonuyla aynı anda çağrılır (kilit dönmeye başladığı an)
export async function kapiSesi(ses = .7) {
  const o = ctx(); if (!o) return;
  const b = await kapiHazirla(); if (!b) return;
  if (o.state !== 'running') { try { await Promise.race([o.resume(), new Promise(r => setTimeout(r, 120))]); } catch {} }
  if (o.state !== 'running') return;
  const s = o.createBufferSource(); s.buffer = b;
  const g = kazanc(o, ses); zincir(s, g, o.destination); s.start();
}
