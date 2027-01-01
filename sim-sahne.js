// Simülasyonların ortak 3B stüdyosu: ışık, gölge, malzeme, kamera, hareket, arayüz ve ses.
// Sahne dosyası (sim/*.js): export default { gorevler: [{ ad, soz, kur(S) }] }  — S aşağıdaki araçlardır.
import * as T from './sim-3b.js';
import { icon } from './ikon.js';

const CSS = `
.sim-d canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; }
.sm-isik { position: absolute; inset: 0; pointer-events: none; background: radial-gradient(90% 75% at 30% 12%, rgba(255,240,190,.08), transparent 60%), radial-gradient(120% 105% at 50% 46%, transparent 58%, rgba(140,70,0,.2)); }
.sm-ust { position: absolute; left: 0; right: 0; top: 0; padding: max(.8rem, env(safe-area-inset-top)) 1rem 0; display: flex; align-items: flex-start; gap: .6rem; pointer-events: none; } .sm-ust > * { pointer-events: auto; }
.sm-gorev { flex: 1; min-width: 0; max-width: 34rem; padding: .8rem 1.1rem .9rem; border-radius: 1.4rem; background: #fff; box-shadow: 0 14px 30px -18px rgba(90,60,0,.55); }
.sm-gorev b { display: block; font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: 1.25rem; line-height: 1.2; } .sm-gorev p { font-weight: 600; font-size: .97rem; line-height: 1.45; color: #474364; margin-top: .15rem; min-height: 1.45em; }
.sm-nok { display: flex; gap: .35rem; margin-bottom: .45rem; } .sm-nok button { height: 1.9rem; min-width: 1.9rem; padding: 0 .5rem; border-radius: 9999px; background: #F3EBD3; font-weight: 800; font-size: .85rem; display: grid; place-items: center; position: relative; } .sm-nok button::after { content: ''; position: absolute; inset: -.35rem -.15rem; } .sm-nok button.on { background: #2D2A4A; color: #fff; } .sm-nok button.ok:not(.on) { background: #BFEBDC; color: #0F5744; } .sm-nok svg { width: .95rem; height: .95rem; }
.sm-sag { margin-left: auto; display: flex; gap: .45rem; } .sm-ik { width: 2.9rem; height: 2.9rem; border-radius: 1rem; display: grid; place-items: center; background: #fff; box-shadow: 0 14px 30px -18px rgba(90,60,0,.55); } .sm-ik:hover { background: #FFF1C7; } .sm-ik svg { width: 1.3rem; height: 1.3rem; }
.sm-alt { position: absolute; left: 0; right: 0; bottom: 0; padding: 0 1rem max(1rem, env(safe-area-inset-bottom)); display: flex; flex-direction: column; align-items: center; gap: .6rem; pointer-events: none; }
.sm-okuma { font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: clamp(1.6rem, 4.2vw, 2.6rem); line-height: 1.1; text-align: center; font-variant-numeric: tabular-nums; } .sm-okuma .k { color: #B93A1E; } .sm-okuma .y { color: #0F6A50; } .sm-okuma .m { color: #2456B8; }
.sm-kutu { pointer-events: auto; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: .6rem .9rem; max-width: 100%; padding: .7rem .8rem; border-radius: 1.6rem; background: #fff; box-shadow: 0 18px 40px -20px rgba(90,60,0,.6); } .sm-kutu:empty { display: none; }
.sm-kutu button { touch-action: manipulation; }
.sm-b { height: 3.1rem; padding: 0 1.3rem; border-radius: 1.1rem; background: #FFC629; font-weight: 800; font-size: 1rem; display: inline-flex; align-items: center; justify-content: center; gap: .45rem; transition: transform .1s, background .15s; } .sm-b:hover { background: #FFB400; } .sm-b:active { transform: scale(.96); } .sm-b:disabled { opacity: .45; } .sm-b.ikinci { background: #F6F1E1; } .sm-b.ikinci:hover { background: #EFE6CC; } .sm-b svg { width: 1.15rem; height: 1.15rem; }
.sm-ad { display: inline-flex; align-items: center; gap: .35rem; font-weight: 800; } .sm-ad > span { font-size: .92rem; margin-right: .2rem; } .sm-ad output { min-width: 2.4rem; text-align: center; font-family: 'Baloo 2', sans-serif; font-size: 1.7rem; font-weight: 700; line-height: 1; font-variant-numeric: tabular-nums; } .sm-ad button { width: 3rem; height: 3rem; border-radius: 1rem; background: #F6F1E1; font-weight: 800; font-size: 1.5rem; line-height: 1; } .sm-ad button:hover { background: #EFE6CC; } .sm-ad button:active { transform: scale(.94); } .sm-ad button:disabled { opacity: .35; }
.sm-sec { display: inline-flex; flex-wrap: wrap; justify-content: center; gap: .35rem; } .sm-sec button { min-width: 3rem; height: 3rem; padding: 0 .7rem; border-radius: 1rem; background: #F6F1E1; font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: 1.35rem; } .sm-sec button:hover { background: #EFE6CC; } .sm-sec button[aria-pressed=true] { background: #2D2A4A; color: #fff; } .sm-sec button:disabled { opacity: .35; }
.sm-surgu { display: inline-flex; align-items: center; gap: .7rem; font-weight: 800; font-size: .95rem; } .sm-surgu input { width: min(19rem, 38vw); height: 3rem; accent-color: #2D2A4A; cursor: pointer; } .sm-surgu output { min-width: 3.2rem; font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: 1.4rem; font-variant-numeric: tabular-nums; }
.sm-sec button.ok { background: #BFEBDC; color: #0F5744; opacity: 1; } .sm-soru button { height: auto; min-height: 3rem; padding: .3rem 1rem; line-height: 1.15; }
.sm-kes { display: inline-flex; flex-direction: column; vertical-align: middle; font-size: .68em; line-height: 1.05; text-align: center; margin: 0 .12em; } .sm-kes i { font-style: normal; padding: 0 .25em; } .sm-kes i + i { border-top: .09em solid currentColor; }
.sm-okuma .metin { display: block; max-width: 40rem; margin: 0 auto; font-size: clamp(1.15rem, 2.4vw, 1.5rem); line-height: 1.25; text-wrap: balance; }
.sm-kom { display: flex; flex-wrap: wrap; justify-content: center; gap: .3rem; flex-basis: 100%; min-height: 2.3rem; } .sm-kom i { font-style: normal; height: 2.3rem; padding: 0 .7rem; border-radius: .75rem; display: grid; place-items: center; font-weight: 800; font-size: .9rem; background: #E4EBFF; color: #1B3F94; } .sm-kom i.on { background: #2456B8; color: #fff; } .sm-kom small { align-self: center; font-weight: 700; font-size: .9rem; color: #6a6688; }
.sm-cip { display: inline-flex; flex-wrap: wrap; justify-content: center; gap: .3rem; } .sm-cip i { font-style: normal; min-width: 2.2rem; height: 2.2rem; padding: 0 .45rem; border-radius: .75rem; display: grid; place-items: center; font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: 1.1rem; background: #DDF7EF; color: #0F5744; } .sm-cip i.bos { background: none; box-shadow: inset 0 0 0 2px #E6DBB9; color: transparent; }
.sm-basamak { display: inline-flex; gap: .4rem; } .sm-basamak div { display: grid; justify-items: center; gap: .1rem; } .sm-basamak button { width: 3rem; height: 2.3rem; border-radius: .8rem; background: #F6F1E1; font-weight: 800; font-size: 1.25rem; line-height: 1; } .sm-basamak button:hover { background: #EFE6CC; } .sm-basamak b { font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: 1.9rem; line-height: 1.15; }
.sm-et { position: absolute; left: 0; top: 0; transform-origin: 50% 50%; font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: clamp(1.1rem, 2.4vw, 1.7rem); line-height: 1; padding: .25rem .6rem .2rem; border-radius: .8rem; background: #2D2A4A; color: #fff; pointer-events: none; white-space: nowrap; transition: opacity .2s; } .sm-et.k { background: #D9472B; } .sm-et.y { background: #157A5D; } .sm-et.m { background: #2456B8; }
.sm-kural { pointer-events: auto; width: min(34rem, 100%); padding: 1.1rem 1.2rem 1.2rem; border-radius: 1.6rem; background: #fff; box-shadow: 0 24px 50px -20px rgba(90,60,0,.7); animation: smGel .3s cubic-bezier(.2,.8,.3,1) both; } .sm-kural b { font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: 1.3rem; } .sm-kural p { font-weight: 600; line-height: 1.5; margin: .2rem 0 .9rem; } .sm-kural p strong { font-weight: 800; background: linear-gradient(transparent 62%, #FFD95E 62%); } .sm-kural div { display: flex; flex-wrap: wrap; gap: .5rem; }
.sm-alt:has(.sm-kural) .sm-kutu { display: none; }
.sim-d button:focus-visible { outline: 3px solid #2D2A4A; outline-offset: 2px; }
@keyframes smGel { from { opacity: 0; transform: translateY(14px); } }
@media (max-width: 640px) { .sm-ust { padding-left: .6rem; padding-right: .6rem; flex-wrap: wrap; } .sm-gorev { order: 2; flex-basis: 100%; padding: .65rem .9rem .7rem; } .sm-gorev b { font-size: 1.1rem; } .sm-gorev p { font-size: .9rem; } .sm-alt { padding-left: .6rem; padding-right: .6rem; } .sm-kutu { gap: .5rem .6rem; padding: .6rem; } .sm-b { padding: 0 1.05rem; } .sm-sec button { min-width: 2.75rem; padding: 0 .5rem; } }
@media (max-height: 520px) { .sm-gorev p { font-size: .86rem; } .sm-okuma { font-size: 1.4rem; } }
@media (prefers-reduced-motion: reduce) { .sm-kural { animation: none; } }`;

export const RENK = { sari: 0xFFB000, mercan: 0xFF4526, nane: 0x00B880, mavi: 0x1765FF, mor: 0x7B57E0, krem: 0xFFF3D6, lacivert: 0x2D2A4A, pembe: 0xFF6FA5, ahsap: 0xE0A462, beyaz: 0xFFFDF8, altin: 0xFFC93C };
const YOL = { yumusak: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, cik: t => 1 - Math.pow(1 - t, 3), gir: t => t * t * t, duz: t => t, yay: t => { const c = 1.35; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }, sek: t => { const n = 7.5625, d = 2.75; return t < 1 / d ? n * t * t : t < 2 / d ? n * (t -= 1.5 / d) * t + .75 : t < 2.5 / d ? n * (t -= 2.25 / d) * t + .9375 : n * (t -= 2.625 / d) * t + .984375; } };

export function sahneKur(kok, { ad, sim, bitti }) {
  if (!document.getElementById('sm-css')) { const s = document.createElement('style'); s.id = 'sm-css'; s.textContent = CSS; document.head.append(s); }
  kok.innerHTML = `<canvas aria-hidden="true"></canvas><div class="sm-isik"></div><div data-et></div>
    <div class="sm-ust"><div class="sm-gorev"><div class="sm-nok" role="group" aria-label="Görevler"></div><b></b><p aria-live="polite"></p></div><div class="sm-sag"><button type="button" class="sm-ik" data-ses></button><button type="button" class="sm-ik" data-bas aria-label="Görevi baştan al">${icon('rotate-ccw', '', 2.5)}</button><button type="button" class="sm-ik" data-kapat aria-label="Simülasyonu kapat">${icon('x', '', 2.6)}</button></div></div>
    <div class="sm-alt"><div class="sm-okuma" aria-live="polite"></div><div class="sm-kutu"></div></div>`;
  const $ = s => kok.querySelector(s), tuval = $('canvas'), etKat = $('[data-et]'), kutu = $('.sm-kutu'), okuma = $('.sm-okuma'), altB = $('.sm-alt'), ustB = $('.sm-ust');
  const sakin = matchMedia('(prefers-reduced-motion: reduce)').matches, dokunmatik = matchMedia('(pointer: coarse)').matches;

  // ---------- çizim ----------
  const r = new T.WebGLRenderer({ canvas: tuval, antialias: true, powerPreference: 'high-performance' });
  r.shadowMap.enabled = true; r.shadowMap.type = T.VSMShadowMap; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.06;
  const sc = new T.Scene(), ZEMIN = new T.Color(0xFBD27A); sc.background = ZEMIN; sc.fog = new T.Fog(ZEMIN, 60, 170);
  const pm = new T.PMREMGenerator(r), cevre = pm.fromScene(new T.RoomEnvironment(), .04); sc.environment = cevre.texture; sc.environmentIntensity = .3; pm.dispose();
  const kam = new T.PerspectiveCamera(30, 1, .5, 400);
  const gunes = new T.DirectionalLight(0xFFE9C4, 3.1); gunes.castShadow = true; gunes.shadow.mapSize.set(dokunmatik ? 1024 : 2048, dokunmatik ? 1024 : 2048); gunes.shadow.bias = -.0005; gunes.shadow.radius = 7; gunes.shadow.blurSamples = 18; sc.add(gunes, gunes.target);
  sc.add(new T.HemisphereLight(0xFFF2DC, 0xFF9E4A, .5)); const dolgu = new T.DirectionalLight(0xBFD2FF, .55); dolgu.position.set(12, 6, 4); sc.add(dolgu);
  const zemin = new T.Mesh(new T.PlaneGeometry(600, 600), new T.MeshStandardMaterial({ color: 0xF6C55E, roughness: .9, metalness: 0 })); zemin.rotation.x = -Math.PI / 2; zemin.receiveShadow = true; sc.add(zemin);
  // Arkadaki sade oyuncak dekor; kamerayla birlikte ölçeklenir, konunun önüne geçmez
  const dekor = new T.Group(); sc.add(dekor);
  function dekorKur() {
    const m = (c, o) => mal(c, { roughness: .45, clearcoat: .3, ...o }), k = (g, c, x, y, z, o) => ekle(g, m(c, o), x, y, z, dekor);
    k(topG(1.9), 0xFF7A52, -10.5, 1.9, -9.5); k(topG(.8), 0xFFF3D6, -7.4, .8, -7.6); k(pulG(2.1, 1.1), 0x1FB58A, 10.6, .55, -9.2); k(topG(1.15), 0xFFD15C, 10.6, 2.25, -9.2);
    const y = k(geo('kemer', () => new T.TorusGeometry(2.9, .62, 24, 64, Math.PI)), 0x4B8DFF, 1.5, 0, -13.5); y.rotation.y = .12; k(geo('kemer2', () => new T.TorusGeometry(1.6, .55, 24, 64, Math.PI)), 0xFFF3D6, 1.5, 0, -13.5).rotation.y = .12;
    const ko = k(geo('koni', () => { const p = [[0, 0], [1.35, 0], [1.5, .12], [1.45, .3], [.2, 3.1], [.1, 3.2], [0, 3.22]].map(a => new T.Vector2(a[0], a[1])); return new T.LatheGeometry(p, 48); }), 0x7B57E0, -4.8, 0, -12.5); ko.castShadow = true; k(kutuG(1.5, 1.5, 1.5, .28, 5), 0xFF9EC2, 7.3, .75, -11.6).rotation.y = .5;
  }
  let bes = null, ao = null, kalite = dokunmatik ? 1 : 2, W = 0, H = 0;
  function bestele() {
    bes?.dispose(); bes = null; if (kalite < 2) return;
    bes = new T.EffectComposer(r, new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }));
    bes.addPass(new T.RenderPass(sc, kam)); ao = new T.GTAOPass(sc, kam, 4, 4); ao.blendIntensity = .9; ao.updateGtaoMaterial({ radius: .9, distanceExponent: 1.6, thickness: 1.2, scale: 1.1, samples: 12 }); ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, radiusExponent: 1, rings: 2, samples: 12 }); bes.addPass(ao); bes.addPass(new T.OutputPass());
  }
  bestele();

  // ---------- kamera: konuyu arayüzün arasındaki boşluğa sığdırır ----------
  const bak = { m: new T.Vector3(0, 1, 0), b: new T.Vector3(8, 2, 8), yaw: .5, egim: .72, uzak: 30, hm: new T.Vector3(0, 1, 0), hu: 30, hkay: 0, kay: 0 }; let ilkKadraj = true;
  function uzaklik() {
    const ust = ustB.offsetHeight + 10, alt = altB.offsetHeight + 14, dar = W < 700, yuk = Math.max(H * .3, H - (dar ? ust : Math.min(ust, 90)) - alt), ty = Math.tan(kam.fov * Math.PI / 360) * (yuk / H) * .97, tx = Math.tan(kam.fov * Math.PI / 360) * (W / H) * .94;
    bak.hkay = (alt - (dar ? ust : Math.min(ust, 90))) / 2;
    const cy = Math.cos(bak.yaw), sy = Math.sin(bak.yaw), ce = Math.cos(bak.egim), se = Math.sin(bak.egim); let d = 4;
    for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) {
      const x = i * bak.b.x / 2, y = j * bak.b.y / 2, z = k * bak.b.z / 2, sx = x * cy - z * sy, oz = x * sy + z * cy, yk = y * ce - oz * se, dn = y * se + oz * ce;
      d = Math.max(d, dn + Math.abs(sx) / tx, dn + Math.abs(yk) / ty);
    }
    bak.hu = d;
  }
  function kadraj(x, y, z, w, h, d, yaw, egim) { bak.hm.set(x, y, z); bak.b.set(w, h, d); if (yaw !== undefined) bak.yaw = yaw; if (egim !== undefined) bak.egim = egim; uzaklik(); if (ilkKadraj) { bak.m.copy(bak.hm); bak.uzak = bak.hu * 1.25; bak.kay = bak.hkay; ilkKadraj = false; } uyan(); }
  function kamera(dt) {
    const k = sakin ? 1 : 1 - Math.exp(-dt * 4.5); bak.m.lerp(bak.hm, k); bak.uzak += (bak.hu - bak.uzak) * k; bak.kay += (bak.hkay - bak.kay) * k;
    const ce = Math.cos(bak.egim); kam.position.set(bak.m.x + Math.sin(bak.yaw) * ce * bak.uzak, bak.m.y + Math.sin(bak.egim) * bak.uzak, bak.m.z + Math.cos(bak.yaw) * ce * bak.uzak); kam.lookAt(bak.m);
    kam.setViewOffset(W, H, 0, bak.kay, W, H); sc.fog.near = bak.uzak * 1.6; sc.fog.far = bak.uzak * 4.5; kam.far = bak.uzak * 6; kam.updateProjectionMatrix();
    const g = Math.max(7, bak.uzak * .62); gunes.target.position.copy(bak.m); gunes.position.set(bak.m.x - g * 1.15, bak.m.y + g * 1.55, bak.m.z + g * .45); const o = bak.uzak / 27; dekor.scale.setScalar(o); dekor.position.set(bak.m.x, 0, bak.m.z - bak.b.z * .3); dekor.rotation.y = bak.yaw * .55;
    const s = gunes.shadow.camera; s.left = s.bottom = -g; s.right = s.top = g; s.near = g * .2; s.far = g * 5; s.updateProjectionMatrix();
    return Math.abs(bak.hu - bak.uzak) + bak.m.distanceTo(bak.hm) + Math.abs(bak.hkay - bak.kay) * .02 > .02;
  }

  // ---------- hareket ----------
  const har = new Map(), zamanli = new Set(); let simdiS = 0;
  // git(nesne, { x,y,z, rx,ry,rz, s, ark }, süre, gecikme, yol) -> Promise
  function git(o, h, sure = .6, gec = 0, yol = 'yumusak') {
    const es = har.get(o); if (es?.h.ark && es.b && !('y' in h)) h = { ...h, y: 'y' in es.h ? es.h.y : es.b.y };
    uyan(); if (sakin) { sure = Math.min(sure, .01); gec = Math.min(gec, .2); }
    har.get(o)?.bit(); return new Promise(bit => har.set(o, { h, sure, t0: simdiS + gec, yol: YOL[yol], b: null, bit }));
  }
  function adimla() {
    for (const [o, a] of har) {
      const q = Math.min(1, (simdiS - a.t0) / a.sure); if (q < 0) continue;
      a.b ||= { x: o.position.x, y: o.position.y, z: o.position.z, rx: o.rotation.x, ry: o.rotation.y, rz: o.rotation.z, s: o.scale.x, sx: o.scale.x, sy: o.scale.y, sz: o.scale.z };
      const e = a.yol(q), v = k => a.b[k] + (a.h[k] - a.b[k]) * e;
      for (const k of ['x', 'y', 'z']) if (k in a.h) o.position[k] = v(k);
      if (a.h.ark) o.position.y = ('y' in a.h ? o.position.y : a.b.y) + (q < 1 ? Math.sin(q * Math.PI) * a.h.ark : 0);
      for (const k of ['x', 'y', 'z']) if ('r' + k in a.h) o.rotation[k] = v('r' + k);
      for (const k of ['x', 'y', 'z']) if ('s' + k in a.h) o.scale[k] = Math.max(.0001, v('s' + k));
      if ('s' in a.h) o.scale.setScalar(Math.max(.0001, v('s')));
      if (q >= 1) { har.delete(o); a.bit(); }
    }
    for (const z of zamanli) if (simdiS >= z.t) { zamanli.delete(z); z.f(); }
  }
  const sonra = (sn, f) => { const z = { t: simdiS + (sakin ? Math.min(sn, .25) : sn), f }; zamanli.add(z); uyan(); return z; };
  const bekle = sn => new Promise(f => sonra(sn, f));

  // ---------- nesneler ----------
  const geoK = new Map(), malK = new Map(), dokuK = new Map(); let grup = new T.Group(); sc.add(grup);
  const geo = (ad, f) => { if (!geoK.has(ad)) geoK.set(ad, f()); return geoK.get(ad); };
  function mal(renk, o = {}) { const k = renk + JSON.stringify(o); if (!malK.has(k)) malK.set(k, new T.MeshPhysicalMaterial({ color: renk, roughness: .38, metalness: 0, clearcoat: .55, clearcoatRoughness: .28, sheen: 0, ...o })); return malK.get(k); }
  function ekle(g, m, x = 0, y = 0, z = 0, ust = grup) { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.position.set(x, y, z); ust.add(o); return o; }
  const kutuG = (w, h, d, y = .12, s = 4) => geo(`k${w}|${h}|${d}|${y}|${s}`, () => new T.RoundedBoxGeometry(w, h, d, s, y));
  const kup = (renk, x, y, z, b = .94) => ekle(kutuG(b, b, b, .13), mal(renk), x, y, z);
  const pulG = (rr, h) => geo(`p${rr}|${h}`, () => { const k = Math.min(.09, h * .4), p = [new T.Vector2(0, -h / 2)], n = 5; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI / 2; p.push(new T.Vector2(rr - k + Math.cos(a) * k, -h / 2 + k + Math.sin(a) * k)); } for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; p.push(new T.Vector2(rr - k + Math.cos(a) * k, h / 2 - k + Math.sin(a) * k)); } p.push(new T.Vector2(0, h / 2)); return new T.LatheGeometry(p, 48); });
  const topG = rr => geo('t' + rr, () => new T.SphereGeometry(rr, 48, 32));
  // Nesnenin üstüne yazılan sayı
  function yazMal(m, renk) {
    const k = m + '|' + renk; if (!dokuK.has(k)) { const c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d'); x.font = "700 104px 'Baloo 2', sans-serif"; x.font = `700 ${Math.min(104, 104 * 150 / x.measureText(m).width)}px 'Baloo 2', sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = renk; x.fillText(m, 80, 90); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; dokuK.set(k, t); }
    const mk = 'yaz' + k; if (!malK.has(mk)) malK.set(mk, new T.MeshStandardMaterial({ map: dokuK.get(k), transparent: true, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false })); return malK.get(mk);
  }
  function yaz(o, m, boy, y, renk = '#2D2A4A', dik) {
    const p = new T.Mesh(geo('yz', () => new T.PlaneGeometry(1, 1)), yazMal(m, renk)); p.userData.m = m; p.scale.setScalar(boy); if (dik) p.position.set(0, 0, y); else { p.rotation.x = -Math.PI / 2; p.position.y = y; } p.receiveShadow = true; p.raycast = () => {}; o.add(p); return p;
  }
  // Yatay levha: [x, z] köşeleri verilen çokgen, h kalınlığında. Geometrisi kendine aittir (oz), silinince atılır
  function levhaG(p, h) { const k = Math.min(.07, h * .3), g = new T.ExtrudeGeometry(new T.Shape(p.map(a => new T.Vector2(a[0], -a[1]))), { depth: h - 2 * k, bevelEnabled: true, bevelThickness: k, bevelSize: k, bevelOffset: -k, bevelSegments: 3, curveSegments: 8 }); g.rotateX(-Math.PI / 2); g.translate(0, k, 0); return g; }
  function levha(p, h, renk, y = 0, ust = grup) { const o = ekle(levhaG(p, h), mal(renk), 0, y, 0, ust); o.userData.oz = true; return o; }
  function levhaAyar(o, p, h) { o.geometry.dispose(); o.geometry = levhaG(p, h); uyan(); }
  // Açı dilimi: a0'dan a1'e (radyan, saat yönünün tersi). Merkezi kendi başlangıç noktasıdır, rotation.y ile döner
  function dilim(rr, aci, h, renk, a0 = 0, ust = grup) { const n = Math.max(3, Math.ceil(aci / .12)), p = aci > 6.27 ? [] : [[0, 0]]; for (let i = 0; i <= n; i++) p.push([Math.cos(aci * i / n) * rr, -Math.sin(aci * i / n) * rr]); if (aci > 6.27) p.pop(); const o = levha(p, h, renk, 0, ust); o.rotation.y = a0; return o; }
  // İki nokta arasında çubuk
  const YUK = new T.Vector3(0, 1, 0);
  function cizgiAyar(o, x1, z1, x2, z2, kal, y) { const d = new T.Vector3(x2 - x1, 0, z2 - z1), L = Math.max(.001, d.length()); o.position.set((x1 + x2) / 2, y, (z1 + z2) / 2); o.scale.set(kal, L, kal); o.quaternion.setFromUnitVectors(YUK, d.divideScalar(L)); uyan(); }
  function cizgi(x1, z1, x2, z2, kal, renk, y = .1) { const o = ekle(geo('cz', () => new T.CylinderGeometry(1, 1, 1, 16)), mal(renk)); cizgiAyar(o, x1, z1, x2, z2, kal, y); return o; }
  const at = o => o.traverse(c => { if (c.userData.oz) c.geometry.dispose(); });
  function renkle(o, renk, ek) { o.material = mal(renk, ek); for (const c of o.children) if (c.userData.m) c.material = yazMal(c.userData.m, renk === RENK.mavi || renk === RENK.mercan ? '#FFFFFF' : '#2D2A4A'); uyan(); }
  // 3B noktaya tutunan yazı
  const etler = new Set(), nokta = new T.Vector3();
  function etiket(m, x, y, z, cls = '') { const e = document.createElement('span'); e.className = 'sm-et ' + cls; e.textContent = m; etKat.append(e); const o = { e, p: new T.Vector3(x, y, z), yaz(t) { e.textContent = t; }, sil() { etler.delete(o); e.remove(); } }; etler.add(o); uyan(); return o; }
  function etYerles() { etler.forEach(o => { nokta.copy(o.p).project(kam); o.e.style.transform = `translate(${((nokta.x + 1) / 2 * W).toFixed(1)}px,${((1 - nokta.y) / 2 * H).toFixed(1)}px) translate(-50%,-50%)`; }); }

  dekorKur();

  // ---------- döngü: yalnızca hareket varken çizer ----------
  let hiz = 1, z = 0, son = 0, uyanik = 0, yavas = 0, say = 0, isindi = false, kapali = false;
  function uyan() { uyanik = performance.now() + 500; if (!z && !kapali) { son = performance.now(); z = requestAnimationFrame(kare); } }
  function ciz() { if (bes) bes.render(); else r.render(sc, kam); }
  function kare(t) {
    z = 0; if (kapali) return; const ham = t - son, dt = Math.min(.05, Math.max(0, ham / 1000)); son = t; simdiS += dt * hiz; adimla(); const oynak = kamera(dt); if (surukle || oynak || har.size || zamanli.size) uyanik = t + 250;
    ciz(); etYerles();
    // Cihaz yetişemiyorsa önce köşe gölgeleri, sonra çözünürlük azalır
    if (ham < 300 && !document.hidden) { say++; if (ham > 30) yavas++; if (say >= 60) { if (isindi && yavas > 36 && kalite > 0) { kalite--; bestele(); boy(); } say = yavas = 0; isindi = true; } }
    if (t < uyanik && !z) z = requestAnimationFrame(kare);
  }
  function boy() { W = kok.clientWidth; H = kok.clientHeight; if (!W || !H) return; const pr = Math.min(devicePixelRatio || 1, kalite === 2 ? 1.5 : kalite === 1 ? 2 : 1.25); r.setPixelRatio(pr); r.setSize(W, H, false); if (bes) { bes.setPixelRatio(pr); bes.setSize(W, H); } kam.aspect = W / H; uzaklik(); uyan(); }
  const go = new ResizeObserver(boy); go.observe(kok); const go2 = new ResizeObserver(() => { uzaklik(); uyan(); }); go2.observe(altB); go2.observe(ustB);

  // ---------- dokunma: boşlukta sürükle = döndür, nesneye dokun = seç ----------
  let surukle = null, secilen = null; const isin = new T.Raycaster(), fare = new T.Vector2();
  const bul = e => { if (!secilen) return null; fare.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); isin.setFromCamera(fare, kam); const k = isin.intersectObjects(secilen.l(), true)[0]; let o = k?.object; while (o && !secilen.l().includes(o)) o = o.parent; return o || null; };
  // Tutamaklar: parmağa en yakın olanı yakalar, yatay düzlemde taşır
  let tutamak = null, tutulan = null; const yatay = new T.Plane(new T.Vector3(0, 1, 0), 0), carp = new T.Vector3();
  const yakin = e => { if (!tutamak) return null; let en = dokunmatik ? 46 : 30, b = null; for (const o of tutamak.l) { o.getWorldPosition(nokta).project(kam); const u = Math.hypot((nokta.x + 1) / 2 * W - e.clientX, (1 - nokta.y) / 2 * H - e.clientY); if (u < en) { en = u; b = o; } } return b; };
  tuval.addEventListener('pointerdown', e => { const o = yakin(e); if (!o) return; tutulan = o; tuval.setPointerCapture(e.pointerId); tuval.style.cursor = 'grabbing'; e.stopImmediatePropagation(); });
  tuval.addEventListener('pointermove', e => { if (!tutulan) { if (tutamak && !surukle && !dokunmatik && yakin(e)) { tuval.style.cursor = 'grab'; e.stopImmediatePropagation(); } return; } e.stopImmediatePropagation(); fare.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); isin.setFromCamera(fare, kam); yatay.constant = -tutamak.y; if (isin.ray.intersectPlane(yatay, carp)) { tutamak.tasi(tutulan, carp.x, carp.z); uyan(); } });
  for (const ad of ['pointerup', 'pointercancel']) tuval.addEventListener(ad, e => { if (!tutulan) return; const o = tutulan; tutulan = null; tuval.style.cursor = 'grab'; e.stopImmediatePropagation(); tutamak?.birak?.(o); });
  tuval.addEventListener('pointerdown', e => { surukle = { x: e.clientX, y: e.clientY, yaw: bak.yaw, egim: bak.egim, git: false }; tuval.setPointerCapture(e.pointerId); uyan(); });
  tuval.addEventListener('pointermove', e => { if (!surukle) { if (!dokunmatik) tuval.style.cursor = bul(e) ? 'pointer' : 'grab'; return; } const dx = e.clientX - surukle.x, dy = e.clientY - surukle.y; if (!surukle.git && Math.hypot(dx, dy) < 7) return; surukle.git = true; bak.yaw = T.MathUtils.clamp(surukle.yaw - dx * .006, -1.1, 1.1); bak.egim = T.MathUtils.clamp(surukle.egim + dy * .005, .3, 1.35); uzaklik(); uyan(); });
  tuval.addEventListener('pointerup', e => { const s = surukle; surukle = null; if (s && !s.git) { const o = bul(e); if (o) secilen.f(o); } }); tuval.addEventListener('pointercancel', () => { surukle = null; });

  // ---------- ses ----------
  let ac = null, sesli = true; try { sesli = localStorage.getItem('sim-ses') !== '0'; } catch { /* gizli sekme */ }
  function nota(f, guc = .16, sure = .35, gec = 0) { if (!sesli) return; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const t = ac.currentTime + gec, g = ac.createGain(); g.connect(ac.destination); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(guc, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + sure); for (const [k, v] of [[1, 1], [3.93, .22]]) { const o = ac.createOscillator(), gg = ac.createGain(); o.frequency.value = f * k; gg.gain.value = v; o.connect(gg); gg.connect(g); o.start(t); o.stop(t + sure); } } catch { /* ses yok */ } }
  const GAM = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880];
  const ses = { tik: i => nota(GAM[((i || 0) % 10 + 10) % 10], .09, .22), tok: () => nota(150, .2, .14), olmaz: () => { nota(196, .13, .25); nota(165, .13, .3, .12); }, oldu: () => [523, 659, 784].forEach((f, i) => nota(f, .13, .5, i * .09)) };
  const sesD = $('[data-ses]'), sesCiz = () => { sesD.innerHTML = icon(sesli ? 'volume-2' : 'volume-x', '', 2.4); sesD.setAttribute('aria-label', sesli ? 'Sesi kapat' : 'Sesi aç'); }; sesCiz();
  sesD.addEventListener('click', () => { sesli = !sesli; try { localStorage.setItem('sim-ses', sesli ? '1' : '0'); } catch { /* gizli sekme */ } sesCiz(); if (sesli) ses.tik(4); });

  // ---------- görevler ----------
  let no = 0; const tamam = new Set(), nok = $('.sm-nok');
  const S = { T, RENK, levha, levhaAyar, dilim, cizgi, cizgiAyar, git, sonra, bekle, geo, mal, ekle, kutuG, kup, pulG, topG, yaz, renkle, etiket, kadraj, ses, uyan, sakin,
    get grup() { return grup; }, get dar() { return W < 700; },
    soz(m) { $('.sm-gorev p').textContent = m; }, oku(h) { okuma.innerHTML = h; },
    sec(l, f) { secilen = l ? { l: typeof l === 'function' ? l : () => l, f } : null; },
    tut(l, y, tasi, birak) { tutamak = l ? { l, y, tasi, birak } : null; },
    tabla(w, d, x = 0, z = 0, h = .4) { return ekle(kutuG(w, h, d, Math.min(.18, h * .4), 5), mal(RENK.ahsap, { roughness: .55, clearcoat: .25 }), x, h / 2, z); },
    sil(o) { o && (at(o), har.get(o)?.bit(), har.delete(o), o.parent?.remove(o)); },
    kontrol(h) { kutu.innerHTML = h; return kutu; },
    // "−  sayı  +" düğmesi
    adim(k, ad_, v, en, ust, f) { const d = document.createElement('div'); d.className = 'sm-ad'; d.innerHTML = `<span>${ad_}</span><button type="button" aria-label="${ad_} azalt">−</button><output>${v}</output><button type="button" aria-label="${ad_} artır">+</button>`; const [a, b] = d.querySelectorAll('button'), o = d.querySelector('output'), ciz_ = () => { o.textContent = String(v).replace('-', '−'); a.disabled = v <= en; b.disabled = v >= ust; }; const de = x => { v = Math.max(en, Math.min(ust, v + x)); ciz_(); ses.tik(v); f(v); }; a.addEventListener('click', () => de(-1)); b.addEventListener('click', () => de(1)); ciz_(); k.append(d); return { el: d, ayar(x, e2 = en, u2 = ust) { v = x; en = e2; ust = u2; ciz_(); } }; },
    dugme(k, m, f, cls = '') { const b = document.createElement('button'); b.type = 'button'; b.className = 'sm-b ' + cls; b.textContent = m; b.addEventListener('click', f); k.append(b); return b; },
    surgu(k, ad_, v, en, ust, adim_, f, goster = x => x) { const d = document.createElement('label'); d.className = 'sm-surgu'; d.innerHTML = `<span>${ad_}</span><input type="range" min="${en}" max="${ust}" step="${adim_}" value="${v}"><output>${goster(v)}</output>`; const i = d.querySelector('input'), o = d.querySelector('output'); i.addEventListener('input', () => { o.textContent = goster(+i.value); f(+i.value); }); k.append(d); return { el: d, ayar(x) { i.value = x; o.textContent = goster(x); } }; },
    // Seçenekli soru: [değer, yazı, yanlışsa açıklama]; doğru olan değer "dogru"
    soru(k, secenekler, dogru, f) { let yanlis = false; const d = document.createElement('div'); d.className = 'sm-sec sm-soru'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Seçenekler'); for (const [v, yazi, neden] of secenekler) { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = yazi ?? v; b.dataset.v = v; b.addEventListener('click', () => { if (v === dogru) { [...d.children].forEach(x => { x.disabled = true; }); b.classList.add('ok'); ses.tik(7); if (yanlis) S.soz('Evet, doğrusu bu.'); f(); } else { yanlis = true; b.disabled = true; ses.olmaz(); if (neden) S.soz(neden); } }); d.append(b); } k.append(d); uyan(); return d; },
    bitti(baslik, metin) {   // görevin sonunda öğrencinin keşfettiği kural
      if (gosterildi) return; gosterildi = true; tamam.add(no); noktalar(); ses.oldu(); bitti(); const sonu = no + 1 >= sim.gorevler.length, k = document.createElement('div'); k.className = 'sm-kural';
      k.innerHTML = `<b>${baslik}</b><p>${metin}</p><div><button type="button" class="sm-b">${sonu ? 'Bitir' : 'Sıradaki görev'}</button><button type="button" class="sm-b ikinci">Burada kal</button></div>`; altB.append(k); const [a, b] = k.querySelectorAll('button');
      a.addEventListener('click', () => (sonu ? kok.close() : basla(no + 1))); b.addEventListener('click', () => { k.remove(); uzaklik(); uyan(); }); a.focus({ preventScroll: true });
    } };
  function noktalar() { nok.innerHTML = sim.gorevler.map((g, i) => `<button type="button" class="${i === no ? 'on' : ''} ${tamam.has(i) ? 'ok' : ''}" aria-label="${i + 1}. görev: ${g.ad}${tamam.has(i) ? ', tamamlandı' : ''}" ${i === no ? 'aria-current="true"' : ''}>${tamam.has(i) && i !== no ? icon('check', '', 3.4) : i + 1}</button>`).join(''); [...nok.children].forEach((b, i) => b.addEventListener('click', () => basla(i))); }
  let tur = 0, gosterildi = false;
  function basla(i) {
    no = i; tur++; gosterildi = false; har.forEach(a => a.bit()); har.clear(); zamanli.clear(); at(grup); tutamak = tutulan = null; sc.remove(grup); grup = new T.Group(); sc.add(grup); etler.forEach(o => o.sil()); secilen = null; kutu.innerHTML = ''; okuma.innerHTML = ''; altB.querySelector('.sm-kural')?.remove(); noktalar();
    const g = sim.gorevler[i]; $('.sm-gorev b').textContent = g.ad; S.soz(g.soz); const t = tur; S.gecerli = () => t === tur && !kapali; const dar = W < 700; bak.yaw = (g.yaw ?? .42) * (dar ? .5 : 1); bak.egim = (g.egim ?? .62) + (dar ? .16 : 0); g.kur(Object.assign(Object.create(S, { gecerli: { value: () => t === tur && !kapali } }))); uzaklik(); uyan();
  }
  $('[data-bas]').addEventListener('click', () => { ses.tok(); basla(no); }); $('[data-kapat]').addEventListener('click', () => kok.close());
  W = kok.clientWidth; H = kok.clientHeight; kam.aspect = W / H;
  (document.fonts?.load ? Promise.race([document.fonts.load("700 104px 'Baloo 2'", '0123456789'), new Promise(f => setTimeout(f, 1200))]) : Promise.resolve()).catch(() => {}).then(() => { if (!kapali) { boy(); basla(0); } });
  return { S, basla, get secilen() { return secilen; }, get tutamak() { return tutamak; }, set hiz(x) { hiz = x; }, resim: () => { ciz(); return tuval.toDataURL('image/webp', .86); }, get kalite() { return kalite; }, olc(n = 40) { const t0 = performance.now(); for (let i = 0; i < n; i++) ciz(); r.getContext().finish(); return (performance.now() - t0) / n; },
    kapat() { kapali = true; cancelAnimationFrame(z); go.disconnect(); go2.disconnect(); geoK.forEach(g => g.dispose()); malK.forEach(m => m.dispose()); dokuK.forEach(t => t.dispose()); at(grup); cevre.dispose(); bes?.dispose(); r.dispose(); r.forceContextLoss(); ac?.close?.(); } };
}
