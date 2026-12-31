// Mevsim temaları: panel kabuğunun üst kenarında canlı bir sahne.
//  kış: kar yağar, kar küreme aracı yolu temizler, kardan adam el sallar, solda karlı bir çam ağacı
//  sonbahar: ağaçlar yaprak döker, yapraklar rüzgârla sayfanın aşağısına savrulur
//  yaz: deniz, kum, şemsiye ve şezlong, güneş, yelkenli, martılar
//  ilkbahar: çimenlerin üstünde çiçekler ve çiçek açan ağaçlar büyür, kelebekler uçar
// startTheme() kabuk.js'den çağrılır. mountThemePicker(el) öğrencinin tema seçicisini çizer.
import { icon } from './ikon.js';

export const THEMES = [
  { key: 'ilkbahar', label: 'İlkbahar', icon: 'sprout', color: '#3CC9A6' },
  { key: 'yaz', label: 'Yaz', icon: 'sun', color: '#F5A524' },
  { key: 'sonbahar', label: 'Sonbahar', icon: 'leaf', color: '#FF8A6B' },
  { key: 'kis', label: 'Kış', icon: 'snowflake', color: '#4DB5F0' },
];
const KEY = 'omerhocam-tema';

function seasonal() {
  const m = new Date().getMonth();
  return m === 11 || m <= 1 ? 'kis' : m <= 4 ? 'ilkbahar' : m <= 7 ? 'yaz' : 'sonbahar';
}
export function getTheme() {
  let t = null;
  try { t = localStorage.getItem(KEY); } catch { /* gizli sekme */ }
  return THEMES.some(x => x.key === t) ? t : seasonal();
}

// ------------------------------------------------------------------
// Yardımcılar
// ------------------------------------------------------------------
function rng(seed) {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const clamp01 = v => Math.max(0, Math.min(1, v));
const easeBack = v => { const c = 1.7; return v <= 0 ? 0 : v >= 1 ? 1 : 1 + (c + 1) * Math.pow(v - 1, 3) + c * Math.pow(v - 1, 2); };
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function circle(ctx, x, y, r, fill) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); if (fill) { ctx.fillStyle = fill; ctx.fill(); } }
const OUTLINE = 'rgba(108,92,231,.3)';

// ------------------------------------------------------------------
// KIŞ
// ------------------------------------------------------------------
function kis(env) {
  const COL = 2, MAX_H = 16;
  let h = new Float32Array(0), flakes = [], chunks = [], puffs = [];
  const plow = { x: 110, dir: 1, wait: 0, wheel: 0 };
  const TREE_X = 30, PLOW_MIN = 104;
  const snowX = () => env.W - 60;
  const plowEnd = () => snowX() - 70;

  function deposit(x, amount) {
    const c = Math.round(x / COL);
    for (let k = -3; k <= 3; k++) { const i = c + k; if (i >= 0 && i < h.length) h[i] = Math.min(MAX_H, h[i] + amount * (1 - Math.abs(k) / 4)); }
  }
  function capY(i) { const taper = Math.min(1, i / 14, (h.length - 1 - i) / 14); return env.E - h[i] * taper; }

  function drawPlow(ctx) {
    ctx.save(); ctx.translate(plow.x, env.E); ctx.scale(plow.dir, 1);
    ctx.fillStyle = 'rgba(45,42,74,.12)'; ctx.beginPath(); ctx.ellipse(0, 1, 34, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6B6888'; ctx.fillRect(16, -14, 12, 4);
    const g = ctx.createLinearGradient(26, -26, 40, 0); g.addColorStop(0, '#E9E6F5'); g.addColorStop(1, '#8B88A6');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(26, -26); ctx.quadraticCurveTo(38, -16, 40, 0); ctx.lineTo(30, 0); ctx.quadraticCurveTo(30, -14, 24, -24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#FFC94D'; ctx.fillRect(30, -3, 10, 3);
    rr(ctx, -30, -24, 50, 16, 5); ctx.fillStyle = '#FFC94D'; ctx.fill();
    ctx.fillStyle = '#F0B43A'; ctx.fillRect(-30, -13, 50, 4);
    rr(ctx, -14, -40, 24, 18, 5); ctx.fillStyle = '#FF8A6B'; ctx.fill();
    rr(ctx, -8, -37, 15, 9, 3); ctx.fillStyle = '#D8F0FF'; ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(-6, -36, 3, 7);
    ctx.fillStyle = '#4A4766'; ctx.fillRect(-27, -34, 4, 11);
    const on = Math.floor(env.t * 3) % 2 === 0;
    rr(ctx, -4, -45, 8, 5, 2); ctx.fillStyle = on ? '#FF6B3D' : '#FFB199'; ctx.fill();
    if (on) circle(ctx, 0, -43, 9, 'rgba(255,107,61,.22)');
    for (const wx of [-19, 9]) {
      circle(ctx, wx, -6, 6.5, '#2D2A4A'); circle(ctx, wx, -6, 2.6, '#C9C5DD');
      ctx.strokeStyle = '#C9C5DD'; ctx.lineWidth = 1.2;
      for (let k = 0; k < 3; k++) { const an = plow.wheel + k * 2.09; ctx.beginPath(); ctx.moveTo(wx, -6); ctx.lineTo(wx + Math.cos(an) * 5, -6 + Math.sin(an) * 5); ctx.stroke(); }
    }
    ctx.restore();
  }

  // Çam ağacı: üç kat dal, üstlerinde kar, tepede parlayan yıldız; rüzgârda hafifçe sallanır
  function drawTree(ctx) {
    const t = env.t, x = TREE_X, y = env.E + 1;
    ctx.save(); ctx.translate(x, y);
    // dibindeki kar yığını
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(0, -1, 26, 5.5, 0, Math.PI, 0); ctx.fill();
    // gövde
    rr(ctx, -4, -14, 8, 14, 2); ctx.fillStyle = '#8A5A3A'; ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(1, -14, 3, 14);
    ctx.rotate(Math.sin(t * 1.1) * .018 + Math.sin(t * 2.7) * .006);
    // katlar (alttan üste): [taban y, yarım genişlik, yükseklik]
    const katlar = [[-11, 26, 26], [-27, 21, 23], [-42, 15.5, 20]];
    katlar.forEach(([by, hw, hh], k) => {
      const g = ctx.createLinearGradient(-hw, 0, hw, 0);
      g.addColorStop(0, '#2E9C6E'); g.addColorStop(.55, '#3CB680'); g.addColorStop(1, '#25845C');
      ctx.beginPath();
      ctx.moveTo(0, by - hh);
      ctx.quadraticCurveTo(hw * .45, by - hh * .45, hw, by);
      ctx.quadraticCurveTo(hw * .5, by + 3.5, 0, by + 1.5);
      ctx.quadraticCurveTo(-hw * .5, by + 3.5, -hw, by);
      ctx.quadraticCurveTo(-hw * .45, by - hh * .45, 0, by - hh);
      ctx.closePath(); ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.2; ctx.stroke();
      // dal uçlarındaki kar: dalgalı beyaz şerit
      ctx.beginPath();
      const sy = by - hh * .52, sw = hw * .56;
      ctx.moveTo(0, by - hh + .5);
      ctx.quadraticCurveTo(sw * .7, sy - hh * .1, sw, sy);
      ctx.quadraticCurveTo(sw * .55, sy + 4, sw * .3, sy + 1.5);
      ctx.quadraticCurveTo(0, sy + 5, -sw * .3, sy + 1.5);
      ctx.quadraticCurveTo(-sw * .55, sy + 4, -sw, sy);
      ctx.quadraticCurveTo(-sw * .7, sy - hh * .1, 0, by - hh + .5);
      ctx.closePath(); ctx.fillStyle = '#FFFFFF'; ctx.fill();
      // kat altındaki kar damlaları
      for (const dx of [-.62, .1, .7]) circle(ctx, hw * dx, by + .8 - Math.abs(dx) * 1.5, 2.1, '#FFFFFF');
      // süs topları
      const top = [['#FF6B5A', -.45, .7], ['#FFC94D', .4, .78], ['#4DB5F0', -.05, .55]][k];
      circle(ctx, hw * top[1], by - hh * (1 - top[2]) + 2, 2.3, top[0]);
      circle(ctx, hw * top[1] - .7, by - hh * (1 - top[2]) + 1.3, .7, 'rgba(255,255,255,.8)');
    });
    // tepede yıldız (parıldar)
    const p = .85 + Math.sin(t * 3.2) * .15;
    ctx.save(); ctx.translate(0, -62); ctx.scale(p, p);
    circle(ctx, 0, 0, 8, 'rgba(255,201,77,.22)');
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 2.4 : 5.6, an = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); }
    ctx.closePath(); ctx.fillStyle = '#FFC94D'; ctx.fill(); ctx.strokeStyle = '#F0B43A'; ctx.lineWidth = .8; ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  function drawSnowman(ctx) {
    const t = env.t, x = snowX(), y = env.E + 1;
    ctx.save(); ctx.translate(x, y);
    // zemindeki kar yığını
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(0, -1, 22, 5, 0, Math.PI, 0); ctx.fill();
    ctx.lineWidth = 1.2; ctx.strokeStyle = OUTLINE;
    // sol kol (sabit)
    ctx.strokeStyle = '#8A5A3A'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-8, -34); ctx.lineTo(-21, -41); ctx.moveTo(-17, -39); ctx.lineTo(-19, -45); ctx.stroke();
    // sağ kol: arada bir el sallar
    const ph = t % 7, wave = ph < 1.6 ? Math.sin(ph / 1.6 * Math.PI * 4) * .45 : 0;
    ctx.save(); ctx.translate(8, -34); ctx.rotate(-.35 + wave);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(14, 0); ctx.moveTo(10, 0); ctx.lineTo(13, -5); ctx.stroke(); ctx.restore();
    // gövde
    for (const [cy, r] of [[-13, 13], [-33, 9.5], [-48, 7]]) { circle(ctx, 0, cy, r, '#FFFFFF'); ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.2; ctx.stroke(); }
    // düğmeler, gözler, ağız
    for (const by of [-36, -30, -16, -10]) circle(ctx, 0, by, 1.2, '#2D2A4A');
    circle(ctx, -2.6, -49.5, 1.1, '#2D2A4A'); circle(ctx, 2.6, -49.5, 1.1, '#2D2A4A');
    for (const mx of [-2.5, -.8, .8, 2.5]) circle(ctx, mx, -45.2 + Math.abs(mx) * -.3, .55, '#2D2A4A');
    // havuç burun
    ctx.fillStyle = '#FF8A3D'; ctx.beginPath(); ctx.moveTo(0, -48.5); ctx.lineTo(9, -47.2); ctx.lineTo(0, -46.3); ctx.closePath(); ctx.fill();
    // atkı ve uçuşan ucu
    ctx.fillStyle = '#E5484D'; rr(ctx, -8.5, -42.5, 17, 4, 2); ctx.fill();
    const fl = Math.sin(t * 3) * 2.5;
    ctx.beginPath(); ctx.moveTo(3, -40); ctx.quadraticCurveTo(9 + fl, -36, 11 + fl, -30); ctx.lineTo(7 + fl * .6, -30); ctx.quadraticCurveTo(6, -35, 1, -39); ctx.closePath(); ctx.fill();
    // şapka
    ctx.save(); ctx.translate(0, -54); ctx.rotate(Math.sin(t * .8) * .06);
    ctx.fillStyle = '#2D2A4A'; rr(ctx, -6, -8, 12, 8, 1.5); ctx.fill(); rr(ctx, -9.5, -1, 19, 2.6, 1.3); ctx.fill();
    ctx.fillStyle = '#FF7EB3'; ctx.fillRect(-6, -2.8, 12, 1.8);
    ctx.restore();
    ctx.restore();
  }

  return {
    below: () => 240,
    resize() {
      const old = h;
      h = new Float32Array(Math.ceil(env.W / COL) + 1);
      for (let i = 0; i < h.length; i++) h[i] = old.length ? old[Math.min(old.length - 1, Math.round(i * old.length / h.length))] : 3 + Math.random() * 5;
      plow.x = Math.min(Math.max(plow.x, PLOW_MIN), Math.max(PLOW_MIN + 10, plowEnd()));
    },
    update(dt) {
      if (env.static) return;
      env.acc = (env.acc || 0) + dt * 22 * (env.W / 1000);
      while (env.acc > 1) { flakes.push({ x: Math.random() * env.W, y: -6, r: .8 + Math.random() * 1.9, vy: 16 + Math.random() * 26, ph: Math.random() * 6.28, sw: 6 + Math.random() * 14 }); env.acc--; }
      for (const f of flakes) {
        f.ph += dt; f.y += f.vy * dt; f.x += Math.sin(f.ph * 1.6) * f.sw * dt;
        const c = Math.round(f.x / COL);
        if (c >= 0 && c < h.length && f.y >= env.E - h[c]) { deposit(f.x, .9 * f.r / 1.8); f.dead = true; }
        else if (f.x < -10 || f.x > env.W + 10) f.dead = true;
      }
      flakes = flakes.filter(f => !f.dead);
      for (let i = 1; i < h.length - 1; i++) h[i] += ((h[i - 1] + h[i + 1]) / 2 - h[i]) * Math.min(1, dt * 1.5);
      // kar küreme aracı
      if (plow.wait > 0) plow.wait -= dt;
      else {
        const speed = 62, prevBlade = plow.x + plow.dir * 36;
        plow.x += plow.dir * speed * dt; plow.wheel += plow.dir * speed * dt / 7;
        const blade = plow.x + plow.dir * 36;
        const a = Math.min(prevBlade, blade), b = Math.max(prevBlade, blade);
        for (let i = Math.max(0, Math.floor(a / COL)); i <= Math.min(h.length - 1, Math.ceil(b / COL)); i++) {
          const amt = h[i] - .6; if (amt <= 0) continue;
          h[i] = .6;
          const n = Math.min(4, Math.ceil(amt / 3.5));
          for (let k = 0; k < n; k++) chunks.push({ x: i * COL + plow.dir * (2 + Math.random() * 6), y: env.E - Math.random() * amt - 2, vx: plow.dir * (30 + Math.random() * 90), vy: -(40 + Math.random() * 110), r: 1.2 + Math.random() * 2.6 });
        }
        const back = plow.x - plow.dir * 30;
        for (let i = Math.max(0, Math.floor(Math.min(back, plow.x) / COL)); i <= Math.min(h.length - 1, Math.ceil(Math.max(back, plow.x) / COL)); i++) h[i] = Math.min(h[i], .6);
        if (Math.random() < dt * 3) puffs.push({ x: plow.x - plow.dir * 24, y: env.E - 36, r: 3, life: 0 });
        if ((plow.dir > 0 && plow.x > plowEnd()) || (plow.dir < 0 && plow.x < PLOW_MIN)) { plow.dir *= -1; plow.wait = 1.2; }
      }
      for (const c of chunks) { c.vy += 420 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vx *= (1 - dt * .8); if (c.y > env.E + 240 || c.x < -20 || c.x > env.W + 20) c.dead = true; }
      chunks = chunks.filter(c => !c.dead);
      for (const p of puffs) { p.life += dt; p.y -= 14 * dt; p.x -= plow.dir * 6 * dt; p.r += 6 * dt; if (p.life > 1.2) p.dead = true; }
      puffs = puffs.filter(p => !p.dead);
    },
    draw(ctx) {
      ctx.fillStyle = '#FFFFFF';
      for (const f of flakes) { ctx.globalAlpha = .9; circle(ctx, f.x, f.y, f.r, '#FFFFFF'); }
      ctx.globalAlpha = 1;
      // kar örtüsü
      ctx.beginPath(); ctx.moveTo(0, env.E);
      for (let i = 0; i < h.length; i++) ctx.lineTo(i * COL, capY(i));
      ctx.lineTo(env.W, env.E); ctx.closePath();
      const g = ctx.createLinearGradient(0, env.E - MAX_H, 0, env.E); g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#EEF3FF');
      ctx.fillStyle = g; ctx.fill();
      ctx.beginPath(); for (let i = 0; i < h.length; i++) { if (i) ctx.lineTo(i * COL, capY(i)); else ctx.moveTo(0, capY(0)); }
      ctx.strokeStyle = 'rgba(108,92,231,.32)'; ctx.lineWidth = 1.3; ctx.stroke();
      drawTree(ctx);
      drawSnowman(ctx);
      drawPlow(ctx);
      for (const p of puffs) { ctx.globalAlpha = Math.max(0, .5 - p.life * .4); circle(ctx, p.x, p.y, p.r, '#E9E6F5'); }
      for (const c of chunks) {
        ctx.globalAlpha = Math.max(0, 1 - Math.max(0, c.y - env.E) / 240);
        circle(ctx, c.x, c.y, c.r, '#FFFFFF'); ctx.strokeStyle = 'rgba(108,92,231,.25)'; ctx.lineWidth = .8; ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },
  };
}

// ------------------------------------------------------------------
// SONBAHAR
// ------------------------------------------------------------------
const LEAF_COLORS = ['#E8843C', '#D9552B', '#F2B544', '#C2452B', '#E9A23B', '#B5652A'];
function drawLeaf(ctx, l, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(l.x, l.y); ctx.rotate(l.rot);
  ctx.scale(1, .45 + .55 * Math.abs(Math.cos(l.ph)));
  const s = l.s;
  ctx.beginPath(); ctx.moveTo(-s, 0); ctx.quadraticCurveTo(0, -s * .75, s, 0); ctx.quadraticCurveTo(0, s * .75, -s, 0);
  ctx.fillStyle = l.c; ctx.fill();
  ctx.strokeStyle = 'rgba(80,30,10,.28)'; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(-s - 1.5, 0); ctx.lineTo(s * .8, 0); ctx.stroke();
  ctx.restore();
}
function sonbahar(env) {
  const r = rng(11);
  let trees = [], leaves = [], gust = 0, gustT = 5, acc = 0;
  const pick = () => LEAF_COLORS[Math.floor(r() * LEAF_COLORS.length)];
  const BELOW = () => Math.max(320, Math.round(window.innerHeight * .85));
  const wind = () => .55 + .35 * Math.sin(env.t * .4) + gust;

  function newLeaf(x, y, landed = false) {
    return { x, y, vx: 0, vy: 10, rot: r() * 6.28, vr: (r() - .5) * 5, ph: r() * 6.28, s: 4 + r() * 3.5, c: pick(), land: r() < .22, landed, rest: landed ? 3 + r() * 12 : 0 };
  }
  function drawTree(ctx, tr) {
    const sway = env.static ? 0 : Math.sin(env.t * .9 + tr.ph) * .02 + (wind() - .5) * .04;
    ctx.save(); ctx.translate(tr.x, env.E); ctx.rotate(sway);
    ctx.fillStyle = 'rgba(45,42,74,.1)'; ctx.beginPath(); ctx.ellipse(0, 0, 18, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8A5A3A';
    ctx.beginPath(); ctx.moveTo(-3.5, 0); ctx.lineTo(-2, -tr.th); ctx.lineTo(2, -tr.th); ctx.lineTo(3.5, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8A5A3A'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -tr.th * .6); ctx.lineTo(-9, -tr.th - 2); ctx.moveTo(0, -tr.th * .7); ctx.lineTo(9, -tr.th - 4); ctx.stroke();
    for (const b of tr.blobs) circle(ctx, b.dx + 1.5, -tr.th - 8 + b.dy + 2, b.r, 'rgba(120,40,10,.18)');
    for (const b of tr.blobs) circle(ctx, b.dx, -tr.th - 8 + b.dy, b.r, b.c);
    ctx.restore();
  }
  return {
    below: BELOW,
    resize() {
      const n = Math.max(3, Math.round(env.W / 250));
      trees = [...Array(n)].map((_, i) => ({
        x: (i + .5) * env.W / n + (r() - .5) * 60, th: 26 + r() * 8, ph: r() * 6,
        blobs: [...Array(9)].map(() => ({ dx: (r() - .5) * 40, dy: (r() - .5) * 16, r: 10 + r() * 7, c: pick() })),
      }));
      if (!leaves.length) leaves = [...Array(Math.round(env.W / 34))].map(() => newLeaf(r() * env.W, env.E - 1, true));
    },
    update(dt) {
      if (env.static) return;
      gustT -= dt; if (gustT <= 0) { gust = 1.1; gustT = 6 + r() * 7; }
      gust *= 1 - dt * .5;
      const w = wind();
      acc += dt * trees.length * (.5 + w * .8);
      while (acc > 1 && leaves.length < 140) {
        const tr = trees[Math.floor(r() * trees.length)], b = tr.blobs[Math.floor(r() * tr.blobs.length)];
        const l = newLeaf(tr.x + b.dx + (r() - .5) * b.r, env.E - tr.th - 8 + b.dy); l.c = b.c; leaves.push(l); acc--;
      }
      acc = Math.min(acc, 3);
      const below = BELOW();
      for (const l of leaves) {
        if (l.landed) {
          l.rest -= dt;
          if (l.rest <= 0 && w > .8) { l.landed = false; l.land = false; l.vy = -25 - r() * 20; l.vr = (r() - .5) * 8; }
          continue;
        }
        l.ph += dt * (2 + l.s * .2);
        const term = 26 + l.s * 3;
        l.vy += (term - l.vy) * Math.min(1, dt * 1.6);
        const tx = w * 60 + Math.sin(l.ph * 1.3) * 26;
        l.vx += (tx - l.vx) * Math.min(1, dt * 1.8);
        l.x += l.vx * dt; l.y += l.vy * dt; l.rot += l.vr * dt;
        if (l.land && l.y >= env.E - 1.5 && l.y < env.E + 6) { l.landed = true; l.y = env.E - 1.5; l.rest = 4 + r() * 10; l.ph = 0; }
        if (l.y > env.E + below || l.x > env.W + 30 || l.x < -30) l.dead = true;
      }
      leaves = leaves.filter(l => !l.dead);
    },
    draw(ctx) {
      const below = BELOW();
      for (const tr of trees) drawTree(ctx, tr);
      for (const l of leaves) {
        const a = l.y > env.E ? Math.max(0, 1 - (l.y - env.E) / below) : 1;
        if (a > 0) drawLeaf(ctx, l, a);
      }
    },
  };
}

// ------------------------------------------------------------------
// YAZ
// ------------------------------------------------------------------
function yaz(env) {
  const r = rng(5);
  let boat = { x: 120 }, gulls = [], clouds = [], crab = { x: 0, dir: 1, wait: 0 };
  const umbX = () => Math.max(80, env.W * .16);
  function drawSun(ctx) {
    const x = env.W * .86, y = env.E - 50, t = env.static ? 0 : env.t;
    const g = ctx.createRadialGradient(x, y, 4, x, y, 30); g.addColorStop(0, 'rgba(255,201,77,.45)'); g.addColorStop(1, 'rgba(255,201,77,0)');
    circle(ctx, x, y, 30, g);
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * .25);
    ctx.strokeStyle = '#FFC94D'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, l = k % 2 ? 4 : 6.5; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 15, Math.sin(a) * 15); ctx.lineTo(Math.cos(a) * (15 + l), Math.sin(a) * (15 + l)); ctx.stroke(); }
    ctx.restore();
    circle(ctx, x, y, 11.5, '#FFC94D'); circle(ctx, x - 3, y - 3, 4, 'rgba(255,255,255,.55)');
  }
  function drawCloud(ctx, c) {
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    for (const [dx, dy, rr2] of [[0, 0, 7], [8, -3, 9], [17, 0, 7], [9, 2, 7]]) circle(ctx, c.x + dx * c.s, c.y + dy * c.s, rr2 * c.s, 'rgba(255,255,255,.92)');
  }
  function drawUmbrella(ctx) {
    const x = umbX(), t = env.static ? 0 : env.t;
    ctx.fillStyle = 'rgba(45,42,74,.12)'; ctx.beginPath(); ctx.ellipse(x + 14, env.E - 2, 28, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(x, env.E - 2); ctx.rotate(-.12 + Math.sin(t * 1.1) * .025);
    ctx.strokeStyle = '#8B6A4A'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -48); ctx.stroke();
    ctx.translate(0, -48);
    const R = 27;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.ellipse(0, 0, R, R * .55, 0, Math.PI + i * Math.PI / 6, Math.PI + (i + 1) * Math.PI / 6);
      ctx.closePath(); ctx.fillStyle = i % 2 ? '#FFFFFF' : '#FF8A6B'; ctx.fill();
    }
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(0, 0, R, R * .55, 0, Math.PI, 0); ctx.stroke();
    for (let i = 0; i < 6; i++) { const cx = -R + R / 6 + i * R / 3; ctx.beginPath(); ctx.arc(cx, 0, R / 6, 0, Math.PI); ctx.fillStyle = i % 2 ? '#FF8A6B' : '#FFFFFF'; ctx.fill(); }
    circle(ctx, 0, -R * .55 - 1, 2.2, '#FF8A6B');
    ctx.restore();
  }
  function drawChair(ctx) {
    const x = umbX() + 26, y = env.E - 1;
    ctx.strokeStyle = '#B9853C'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 14, y); ctx.lineTo(x + 4, y - 22); ctx.moveTo(x + 10, y); ctx.lineTo(x - 4, y - 11); ctx.moveTo(x - 10, y - 5); ctx.lineTo(x + 12, y - 5); ctx.stroke();
    ctx.lineWidth = 5; ctx.lineJoin = 'round';
    ctx.strokeStyle = '#3CC9A6'; ctx.beginPath(); ctx.moveTo(x + 3, y - 21); ctx.lineTo(x - 7, y - 7); ctx.lineTo(x + 13, y - 6); ctx.stroke();
    ctx.setLineDash([3, 3]); ctx.strokeStyle = '#FFFFFF'; ctx.stroke(); ctx.setLineDash([]);
    // havlu üstünde küçük bir kitap :)
    ctx.fillStyle = '#6C5CE7'; ctx.fillRect(x + 4, y - 10, 6, 3);
  }
  function drawBall(ctx) {
    const t = env.static ? 0 : env.t, x = umbX() + 62, y = env.E - 6 - Math.abs(Math.sin(t * 2.6)) * 12;
    ctx.fillStyle = 'rgba(45,42,74,.12)'; ctx.beginPath(); ctx.ellipse(x, env.E - 1, 5, 1.6, 0, 0, Math.PI * 2); ctx.fill();
    const cols = ['#FF7EB3', '#FFFFFF', '#4DB5F0', '#FFFFFF', '#FFC94D', '#FFFFFF'];
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, 5.5, t * 3 + i * Math.PI / 3, t * 3 + (i + 1) * Math.PI / 3); ctx.closePath(); ctx.fillStyle = cols[i]; ctx.fill(); }
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = .8; circle(ctx, x, y, 5.5); ctx.stroke();
  }
  function drawBoat(ctx) {
    const t = env.static ? 0 : env.t, x = boat.x, y = env.E - 29 + Math.sin(t * 1.6) * 1.2;
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.3) * .04);
    ctx.fillStyle = '#FF8A6B'; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(12, 0); ctx.lineTo(8, 5); ctx.lineTo(-8, 5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2D2A4A'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -20); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.moveTo(1, -19); ctx.lineTo(11, -2); ctx.lineTo(1, -2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = .8; ctx.stroke();
    ctx.fillStyle = '#FFF1CC'; ctx.beginPath(); ctx.moveTo(-1, -15); ctx.lineTo(-8, -2); ctx.lineTo(-1, -2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#FF7EB3'; ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(5, -18.5); ctx.lineTo(0, -17); ctx.fill();
    ctx.restore();
  }
  function drawCrab(ctx) {
    const t = env.static ? 0 : env.t, x = crab.x, y = env.E - 3;
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = '#E5484D'; ctx.lineWidth = 1.1;
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const lift = Math.sin(t * 14 + k + (s > 0 ? 1 : 0)) * .8; ctx.beginPath(); ctx.moveTo(s * 3, 0); ctx.lineTo(s * (6 + k), 2.5 + lift); ctx.stroke(); }
    ctx.fillStyle = '#FF6B5E'; ctx.beginPath(); ctx.ellipse(0, 0, 5, 3.4, 0, 0, Math.PI * 2); ctx.fill();
    circle(ctx, -6.5, -3, 1.8, '#FF6B5E'); circle(ctx, 6.5, -3, 1.8, '#FF6B5E');
    circle(ctx, -1.6, -3.6, 1, '#2D2A4A'); circle(ctx, 1.6, -3.6, 1, '#2D2A4A');
    ctx.restore();
  }
  return {
    below: () => 40,
    resize() {
      gulls = [...Array(3)].map((_, i) => ({ x: r() * env.W, y: env.E - 58 + r() * 14, v: 26 + r() * 18, ph: r() * 6 }));
      clouds = [...Array(Math.max(2, Math.round(env.W / 400)))].map(() => ({ x: r() * env.W, y: env.E - 60 + r() * 10, s: .7 + r() * .5, v: 4 + r() * 5 }));
      crab.x = Math.min(env.W - 40, umbX() + 140);
    },
    update(dt) {
      if (env.static) return;
      boat.x += 13 * dt; if (boat.x > env.W + 30) boat.x = -30;
      for (const g of gulls) { g.x += g.v * dt; if (g.x > env.W + 20) { g.x = -20; g.y = env.E - 58 + r() * 14; } }
      for (const c of clouds) { c.x += c.v * dt; if (c.x > env.W + 30) c.x = -40; }
      if (crab.wait > 0) crab.wait -= dt;
      else { crab.x += crab.dir * 16 * dt; if (r() < dt * .4) { crab.dir *= -1; crab.wait = 1 + r() * 2; } crab.x = Math.max(umbX() + 90, Math.min(env.W * .7, crab.x)); }
    },
    draw(ctx) {
      const t = env.static ? 0 : env.t, W = env.W, E = env.E, H0 = E - 40, S = E - 9;
      for (const c of clouds) drawCloud(ctx, c);
      drawSun(ctx);
      // deniz
      const g = ctx.createLinearGradient(0, H0, 0, S);
      g.addColorStop(0, '#3FA9E8'); g.addColorStop(1, '#9EDDF8');
      rr(ctx, 0, H0, W, E - H0, 10); ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.2;
      for (let k = 0; k < 3; k++) {
        ctx.globalAlpha = .7 - k * .15; ctx.beginPath();
        for (let x = 6; x <= W - 6; x += 6) { const y = H0 + 7 + k * 8 + Math.sin(x * .045 + t * (1 + k * .35) + k * 2) * 1.6; if (x === 6) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (let i = 0; i < W / 70; i++) { const sx = (i * 70 + t * 9) % W, tw = (Math.sin(t * 3 + i * 1.7) + 1) / 2; circle(ctx, sx, H0 + 6 + (i % 3) * 7, .6 + tw * 1.1, `rgba(255,255,255,${.3 + tw * .6})`); }
      drawBoat(ctx);
      // kum ve köpük
      const shore = Math.sin(t * .9) * 2.2;
      ctx.beginPath(); ctx.moveTo(0, E);
      for (let x = 0; x <= W; x += 8) ctx.lineTo(x, S + Math.sin(x * .03) * 1.4 + shore * .4);
      ctx.lineTo(W, E); ctx.closePath(); ctx.fillStyle = '#F7E3B5'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath();
      for (let x = 4; x <= W - 4; x += 6) { const y = S - 1 + Math.sin(x * .08 + t * 2) * .9 + shore * .4; if (x === 4) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      ctx.stroke();
      for (let i = 0; i < W / 90; i++) circle(ctx, 30 + i * 90 + (i % 2) * 30, E - 3, 1.1, '#E2C287');
      drawUmbrella(ctx); drawChair(ctx); drawBall(ctx); drawCrab(ctx);
      // martılar
      ctx.strokeStyle = '#2D2A4A'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
      for (const gl of gulls) {
        const f = Math.sin(t * 7 + gl.ph) * 3;
        ctx.beginPath(); ctx.moveTo(gl.x - 7, gl.y - f); ctx.quadraticCurveTo(gl.x - 3, gl.y - 3 - f * .3, gl.x, gl.y); ctx.quadraticCurveTo(gl.x + 3, gl.y - 3 - f * .3, gl.x + 7, gl.y - f); ctx.stroke();
      }
    },
  };
}

// ------------------------------------------------------------------
// İLKBAHAR
// ------------------------------------------------------------------
const FLOWER_COLORS = ['#FF7EB3', '#FFC94D', '#9B8CF5', '#FF8A6B', '#4DB5F0'];
const BLOSSOM = ['#FFC2DA', '#FF9FC6', '#FFD9E8', '#FFB3D1'];
function ilkbahar(env) {
  let blades = [], flowers = [], trees = [], petals = [], flies = [], start = 0, acc = 0;
  const r = rng(21);
  const age = d => env.static ? 99 : env.t - start - d;
  const sway = x => env.static ? 0 : Math.sin(env.t * 1.6 + x * .04) * 2;

  function drawFlower(ctx, f) {
    const a = age(f.d), g = clamp01(a / 1.1), b = easeBack(clamp01((a - .9) / .7));
    if (g <= 0) return;
    const sx = sway(f.x) * 1.2, top = env.E - f.stem * g;
    ctx.strokeStyle = '#3FA35B'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(f.x, env.E); ctx.quadraticCurveTo(f.x + sx * .3, env.E - f.stem * g * .5, f.x + sx, top); ctx.stroke();
    if (g > .5) { ctx.fillStyle = '#5BC46E'; ctx.beginPath(); ctx.ellipse(f.x + sx * .3 + 3, env.E - f.stem * g * .4, 3.6, 1.6, -.5, 0, Math.PI * 2); ctx.fill(); }
    if (b <= 0) return;
    ctx.save(); ctx.translate(f.x + sx, top); ctx.scale(b, b); ctx.rotate(sx * .04);
    if (f.type === 0) { for (let k = 0; k < 5; k++) { const an = k * 1.2566; circle(ctx, Math.cos(an) * 3.4, Math.sin(an) * 3.4, 3.1, f.c); } circle(ctx, 0, 0, 2.3, '#FFE27A'); }
    else if (f.type === 1) { ctx.fillStyle = f.c; ctx.beginPath(); ctx.moveTo(-4.5, -1); ctx.lineTo(-4.5, -7); ctx.lineTo(-2, -4.5); ctx.lineTo(0, -8); ctx.lineTo(2, -4.5); ctx.lineTo(4.5, -7); ctx.lineTo(4.5, -1); ctx.quadraticCurveTo(0, 4, -4.5, -1); ctx.fill(); }
    else { for (let k = 0; k < 8; k++) { ctx.save(); ctx.rotate(k * .785); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(0, -4, 1.7, 3.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = OUTLINE; ctx.lineWidth = .5; ctx.stroke(); ctx.restore(); } circle(ctx, 0, 0, 2.3, '#FFC94D'); }
    ctx.restore();
  }
  function drawTree(ctx, tr) {
    const a = age(tr.d), g = clamp01(a / 1.4), c = easeBack(clamp01((a - 1.1) / 1.1));
    if (g <= 0) return;
    const th = tr.th * g, sw = env.static ? 0 : Math.sin(env.t * .8 + tr.d) * .015;
    ctx.save(); ctx.translate(tr.x, env.E); ctx.rotate(sw);
    ctx.fillStyle = '#8A5A3A'; ctx.beginPath(); ctx.moveTo(-3.2, 0); ctx.lineTo(-1.8, -th); ctx.lineTo(1.8, -th); ctx.lineTo(3.2, 0); ctx.closePath(); ctx.fill();
    if (c > 0) {
      ctx.save(); ctx.translate(0, -th - 6); ctx.scale(c, c);
      for (const bl of tr.blobs) circle(ctx, bl.dx, bl.dy, bl.r, bl.c);
      for (const d of tr.dots) circle(ctx, d.dx, d.dy, 1.3, '#FF7EB3');
      ctx.restore();
    }
    ctx.restore();
  }
  function drawFly(ctx, f) {
    const t = env.static ? 0 : env.t, x = f.x, y = env.E - 30 + Math.sin(t * 1.4 + f.ph) * 11, flap = .25 + Math.abs(Math.sin(t * 13 + f.ph)) * .75;
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.4 + f.ph) * .2);
    for (const s of [-1, 1]) { ctx.save(); ctx.scale(s * flap, 1); ctx.fillStyle = f.c; ctx.beginPath(); ctx.ellipse(3.2, -2, 3.4, 2.8, -.4, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(2.6, 2, 2.4, 2, .4, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = '#2D2A4A'; ctx.fillRect(-.6, -3.5, 1.2, 7);
    ctx.restore();
  }
  return {
    below: () => 260,
    resize() {
      start = env.t;
      blades = []; for (let x = 2; x < env.W - 2; x += 4) blades.push({ x: x + (r() - .5) * 2, h: 5 + r() * 8, c: ['#4FBF6A', '#5FCB75', '#3FA35B', '#6FD884'][Math.floor(r() * 4)] });
      const n = Math.max(8, Math.round(env.W / 34));
      flowers = [...Array(n)].map((_, i) => ({ x: (i + .5) * env.W / n + (r() - .5) * 18, stem: 10 + r() * 16, type: Math.floor(r() * 3), c: FLOWER_COLORS[Math.floor(r() * FLOWER_COLORS.length)], d: .3 + r() * 3.2 }));
      const tn = Math.max(2, Math.round(env.W / 420));
      trees = [...Array(tn)].map((_, i) => ({
        x: (i + .5) * env.W / tn + (r() - .5) * 80, th: 28 + r() * 6, d: r() * 1.5,
        blobs: [...Array(9)].map(() => ({ dx: (r() - .5) * 40, dy: (r() - .5) * 16, r: 10 + r() * 6, c: BLOSSOM[Math.floor(r() * BLOSSOM.length)] })),
        dots: [...Array(10)].map(() => ({ dx: (r() - .5) * 40, dy: (r() - .5) * 18 })),
      }));
      flies = [...Array(3)].map(() => ({ x: r() * env.W, v: 18 + r() * 14, ph: r() * 6, c: ['#FFC94D', '#9B8CF5', '#4DB5F0'][Math.floor(r() * 3)] }));
    },
    update(dt) {
      if (env.static) return;
      for (const f of flies) { f.x += f.v * dt; if (f.x > env.W + 15) f.x = -15; }
      const grown = trees.filter(tr => age(tr.d) > 2.4);
      acc += dt * grown.length * .9;
      while (acc > 1 && petals.length < 60) {
        const tr = grown[Math.floor(r() * grown.length)], b = tr.blobs[Math.floor(r() * tr.blobs.length)];
        petals.push({ x: tr.x + b.dx, y: env.E - tr.th - 6 + b.dy, vx: 0, vy: 6, rot: r() * 6, vr: (r() - .5) * 4, ph: r() * 6, s: 2.6 + r() * 1.6, c: b.c });
        acc--;
      }
      acc = Math.min(acc, 2);
      for (const p of petals) {
        p.ph += dt * 2.2; p.vy += (16 + p.s * 2 - p.vy) * Math.min(1, dt * 1.5);
        p.vx += ((22 + Math.sin(p.ph) * 18) - p.vx) * Math.min(1, dt * 1.5);
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        if (p.y > env.E + 260 || p.x > env.W + 20) p.dead = true;
      }
      petals = petals.filter(p => !p.dead);
    },
    draw(ctx) {
      for (const tr of trees) drawTree(ctx, tr);
      // çimen
      const gg = clamp01(age(0) / .8);
      rr(ctx, 0, env.E - 3 * gg, env.W, 3 * gg + 1, 2); ctx.fillStyle = '#6CCB5F'; ctx.fill();
      ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      for (const b of blades) {
        const hh = b.h * gg, s = sway(b.x);
        ctx.strokeStyle = b.c; ctx.beginPath(); ctx.moveTo(b.x, env.E); ctx.quadraticCurveTo(b.x + s * .4, env.E - hh * .6, b.x + s, env.E - hh); ctx.stroke();
      }
      for (const f of flowers) drawFlower(ctx, f);
      for (const p of petals) {
        const a = p.y > env.E ? Math.max(0, 1 - (p.y - env.E) / 260) : 1;
        ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, .5 + .5 * Math.abs(Math.cos(p.ph)));
        ctx.fillStyle = p.c; ctx.beginPath(); ctx.ellipse(0, 0, p.s, p.s * .65, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      for (const f of flies) drawFly(ctx, f);
    },
  };
}

const FACTORIES = { kis, sonbahar, yaz, ilkbahar };

// ------------------------------------------------------------------
// MOTOR
// ------------------------------------------------------------------
const env = { W: 0, E: 0, t: 0, static: false };
let cv = null, ctx = null, dpr = 1, current = null, shell = null, wide = null, running = false;

function layout() {
  if (!cv) return;
  if (!wide.matches) { cv.style.display = 'none'; return; }
  cv.style.display = '';
  const r = shell.getBoundingClientRect();
  const side = document.querySelector('.side');
  const sr = side && getComputedStyle(side).display !== 'none' ? side.getBoundingClientRect() : null;
  const left = (sr ? sr.right + 16 : r.left + 40) + window.scrollX;
  const right = r.right - 40 + window.scrollX;
  const W = Math.max(200, Math.round(right - left));
  const changed = W !== env.W;
  env.W = W; env.E = Math.round(r.top + window.scrollY);
  const H = env.E + (current ? current.below() : 60);
  dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.style.left = left + 'px'; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  if (changed || !current._sized) { current.resize(); current._sized = true; }
  if (env.static) paint();
}
function paint() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, env.W, cv.height / dpr);
  current.draw(ctx);
}

export function setTheme(key) {
  if (!FACTORIES[key]) return;
  try { localStorage.setItem(KEY, key); } catch { /* yok say */ }
  if (!cv) return;
  current = FACTORIES[key](env);
  current._sized = false;
  layout();
  document.dispatchEvent(new CustomEvent('tema-degisti', { detail: key }));
}

export function startTheme() {
  if (cv) return;
  shell = document.querySelector('.app-inner');
  if (!shell) return;
  document.body.classList.add('tema-on');
  env.static = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  wide = window.matchMedia('(min-width: 768px)');
  cv = document.createElement('canvas');
  cv.id = 'tema-canvas';
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:absolute; pointer-events:none; z-index:25; left:0; top:0;';
  document.body.appendChild(cv);
  ctx = cv.getContext('2d');
  current = FACTORIES[getTheme()](env);
  layout();
  window.addEventListener('resize', layout);
  wide.addEventListener?.('change', layout);
  if ('ResizeObserver' in window) new ResizeObserver(() => layout()).observe(shell);
  if (env.static || running) return;
  running = true;
  let last = performance.now();
  const frame = now => {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (env.W && cv.style.display !== 'none' && !document.body.classList.contains('plan-acik')) { env.t += dt; current.update(dt); paint(); }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// ------------------------------------------------------------------
// Tema seçici (öğrenci paneli üst çubuğu)
// ------------------------------------------------------------------
function pickerStyles() {
  if (document.getElementById('tema-styles')) return;
  const st = document.createElement('style');
  st.id = 'tema-styles';
  st.textContent = `
  .tema-pick { display: flex; align-items: center; gap: .2rem; background: #fff; border-radius: 9999px; padding: .3rem; box-shadow: 0 8px 22px -16px rgba(45,42,74,.4); }
  .tema-pick .tp { display: inline-flex; align-items: center; justify-content: center; gap: .35rem; height: 2.5rem; min-width: 2.5rem; padding: 0 .55rem; border-radius: 9999px;
    color: #8B88A6; font-weight: 800; font-size: .8rem; transition: background .2s, color .2s, padding .2s; white-space: nowrap; }
  .tema-pick .tp span { display: none; }
  .tema-pick .tp:hover { color: var(--c); background: #F6F4FC; }
  .tema-pick .tp[aria-checked="true"] { background: var(--c); color: #fff; padding: 0 .95rem 0 .75rem; box-shadow: 0 8px 16px -10px var(--c); }
  .tema-pick .tp[aria-checked="true"] span { display: inline; }
  .tema-pick .tp:focus-visible { outline: 3px solid var(--primary, #FFC629); outline-offset: 2px; }`;
  document.head.appendChild(st);
}
export function mountThemePicker(el) {
  if (!el) return;
  pickerStyles();
  const paint = () => {
    const cur = getTheme();
    el.innerHTML = `<div class="tema-pick" role="radiogroup" aria-label="Sayfa teması">${THEMES.map(t => `
      <button type="button" role="radio" class="tp" data-tema="${t.key}" aria-checked="${t.key === cur}" title="${t.label} teması" style="--c:${t.color}">
        ${icon(t.icon, 'w-[18px] h-[18px]', 2.3)}<span>${t.label}</span>
      </button>`).join('')}</div>`;
  };
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-tema]'); if (!b) return;
    setTheme(b.dataset.tema); paint();
    el.querySelector(`[data-tema="${b.dataset.tema}"]`)?.focus();
  });
  paint();
}
