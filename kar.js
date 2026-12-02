// Kış teması: panel kabuğunun üst kenarına kar yağar, bir kar küreme aracı yolu temizler,
// küreği ittiği karlar kenardan aşağı dökülür. Sadece Aralık–Şubat arası ve tablet/bilgisayarda çalışır.
// startWinter() kabuk.js'den çağrılır.

const KIS_AYLARI = [11, 0, 1];
const COL = 2;           // kar yüksekliği haritasında bir sütunun genişliği (px)
const MAX_H = 16;        // en fazla kar kalınlığı (px)
const BELOW = 240;       // kenarın altında dökülen karlar için ayrılan alan (px)

export function startWinter() {
  if (!KIS_AYLARI.includes(new Date().getMonth())) return;
  if (document.getElementById('kis-canvas')) return;
  const shell = document.querySelector('.app-inner');
  if (!shell) return;
  document.body.classList.add('kis');

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = window.matchMedia('(min-width: 768px)');
  const cv = document.createElement('canvas');
  cv.id = 'kis-canvas';
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:absolute; pointer-events:none; z-index:25; left:0; top:0;';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');

  let W = 0, E = 0, dpr = 1, h = new Float32Array(0);
  let flakes = [], chunks = [], puffs = [];
  const plow = { x: 40, dir: 1, wait: 0, wheel: 0, beacon: 0 };

  function layout() {
    if (!wide.matches) { cv.style.display = 'none'; return; }
    cv.style.display = '';
    const r = shell.getBoundingClientRect();
    const side = document.querySelector('.side');
    const sr = side && getComputedStyle(side).display !== 'none' ? side.getBoundingClientRect() : null;
    const left = (sr ? sr.right + 16 : r.left + 40) + window.scrollX;
    const right = r.right - 40 + window.scrollX;
    const top = r.top + window.scrollY;
    const newW = Math.max(200, Math.round(right - left));
    E = Math.round(top);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.style.left = left + 'px';
    cv.style.width = newW + 'px';
    cv.style.height = (E + BELOW) + 'px';
    cv.width = Math.round(newW * dpr);
    cv.height = Math.round((E + BELOW) * dpr);
    const old = h;
    h = new Float32Array(Math.ceil(newW / COL) + 1);
    for (let i = 0; i < h.length; i++) h[i] = old.length ? old[Math.min(old.length - 1, Math.round(i * old.length / h.length))] : 2 + Math.random() * 4;
    W = newW;
    plow.x = Math.min(Math.max(plow.x, 40), W - 40);
    if (reduce) draw();
  }

  // ---- Kar taneleri ----
  function spawnFlake() {
    flakes.push({ x: Math.random() * W, y: -6, r: .8 + Math.random() * 1.9, vy: 16 + Math.random() * 26, ph: Math.random() * 6.28, sw: 6 + Math.random() * 14 });
  }
  function deposit(x, amount) {
    const c = Math.round(x / COL);
    for (let k = -3; k <= 3; k++) {
      const i = c + k; if (i < 0 || i >= h.length) continue;
      h[i] = Math.min(MAX_H, h[i] + amount * (1 - Math.abs(k) / 4));
    }
  }

  // ---- Kar küreme aracı ----
  function updatePlow(dt) {
    if (plow.wait > 0) { plow.wait -= dt; return; }
    const speed = 62;
    const prevBlade = plow.x + plow.dir * 36;
    plow.x += plow.dir * speed * dt;
    plow.wheel += plow.dir * speed * dt / 7;
    const blade = plow.x + plow.dir * 36;
    // Küreğin geçtiği sütunlardaki karı kaldır, kenardan dökülen parçacıklara çevir
    const a = Math.min(prevBlade, blade), b = Math.max(prevBlade, blade);
    for (let i = Math.max(0, Math.floor(a / COL)); i <= Math.min(h.length - 1, Math.ceil(b / COL)); i++) {
      const amt = h[i] - .6;
      if (amt <= 0) continue;
      h[i] = .6;
      const n = Math.min(4, Math.ceil(amt / 3.5));
      for (let k = 0; k < n; k++) {
        chunks.push({
          x: i * COL + plow.dir * (2 + Math.random() * 6), y: E - Math.random() * amt - 2,
          vx: plow.dir * (30 + Math.random() * 90), vy: -(40 + Math.random() * 110),
          r: 1.2 + Math.random() * 2.6, life: 0,
        });
      }
    }
    // Arkasında temiz yol kalsın (sadece incecik bir kar izi)
    const back = plow.x - plow.dir * 30;
    for (let i = Math.max(0, Math.floor(Math.min(back, plow.x) / COL)); i <= Math.min(h.length - 1, Math.ceil(Math.max(back, plow.x) / COL)); i++) h[i] = Math.min(h[i], .6);
    if (Math.random() < dt * 3) puffs.push({ x: plow.x - plow.dir * 24, y: E - 36, r: 3, life: 0 });
    // Uca gelince dön
    if ((plow.dir > 0 && plow.x > W - 44) || (plow.dir < 0 && plow.x < 44)) { plow.dir *= -1; plow.wait = 1.2; }
  }

  function drawPlow() {
    const { x, dir } = plow;
    ctx.save();
    ctx.translate(x, E);
    ctx.scale(dir, 1);
    // gölge
    ctx.fillStyle = 'rgba(45,42,74,.12)';
    ctx.beginPath(); ctx.ellipse(0, 1, 34, 3, 0, 0, Math.PI * 2); ctx.fill();
    // kürek kolu
    ctx.fillStyle = '#6B6888';
    ctx.fillRect(16, -14, 12, 4);
    // kürek
    const g = ctx.createLinearGradient(26, -26, 40, 0);
    g.addColorStop(0, '#E9E6F5'); g.addColorStop(1, '#8B88A6');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(26, -26); ctx.quadraticCurveTo(38, -16, 40, 0); ctx.lineTo(30, 0); ctx.quadraticCurveTo(30, -14, 24, -24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#FFC94D'; ctx.fillRect(30, -3, 10, 3);
    // gövde
    ctx.fillStyle = '#FFC94D';
    roundRect(-30, -24, 50, 16, 5); ctx.fill();
    ctx.fillStyle = '#F0B43A'; ctx.fillRect(-30, -13, 50, 4);
    // kabin
    ctx.fillStyle = '#FF8A6B';
    roundRect(-14, -40, 24, 18, 5); ctx.fill();
    ctx.fillStyle = '#D8F0FF';
    roundRect(-8, -37, 15, 9, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(-6, -36, 3, 7);
    // egzoz
    ctx.fillStyle = '#4A4766'; ctx.fillRect(-27, -34, 4, 11);
    // döner lamba
    const on = Math.floor(plow.beacon * 3) % 2 === 0;
    ctx.fillStyle = on ? '#FF6B3D' : '#FFB199';
    roundRect(-4, -45, 8, 5, 2); ctx.fill();
    if (on) { ctx.fillStyle = 'rgba(255,107,61,.22)'; ctx.beginPath(); ctx.arc(0, -43, 9, 0, Math.PI * 2); ctx.fill(); }
    // tekerlekler
    for (const wx of [-19, 9]) {
      ctx.fillStyle = '#2D2A4A'; ctx.beginPath(); ctx.arc(wx, -6, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#C9C5DD'; ctx.beginPath(); ctx.arc(wx, -6, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#C9C5DD'; ctx.lineWidth = 1.2;
      for (let k = 0; k < 3; k++) { const an = plow.wheel + k * 2.09; ctx.beginPath(); ctx.moveTo(wx, -6); ctx.lineTo(wx + Math.cos(an) * 5, -6 + Math.sin(an) * 5); ctx.stroke(); }
    }
    ctx.restore();
  }
  function roundRect(x, y, w, hh, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + hh, r); ctx.arcTo(x + w, y + hh, x, y + hh, r);
    ctx.arcTo(x, y + hh, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function drawSnowCap() {
    ctx.beginPath();
    ctx.moveTo(0, E);
    for (let i = 0; i < h.length; i++) {
      const taper = Math.min(1, i / 14, (h.length - 1 - i) / 14); // uçlarda incelir
      ctx.lineTo(i * COL, E - h[i] * taper);
    }
    ctx.lineTo(W, E); ctx.closePath();
    const g = ctx.createLinearGradient(0, E - MAX_H, 0, E);
    g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#EEF3FF');
    ctx.fillStyle = g;
    ctx.fill();
    // üst çizgi: krem/beyaz zemin üstünde de kar seçilsin
    ctx.beginPath();
    for (let i = 0; i < h.length; i++) {
      const taper = Math.min(1, i / 14, (h.length - 1 - i) / 14);
      if (i === 0) ctx.moveTo(0, E - h[0] * taper); else ctx.lineTo(i * COL, E - h[i] * taper);
    }
    ctx.strokeStyle = 'rgba(108,92,231,.32)'; ctx.lineWidth = 1.3; ctx.stroke();
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, E + BELOW);
    ctx.fillStyle = '#FFFFFF';
    for (const f of flakes) { ctx.globalAlpha = .9; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
    drawSnowCap();
    if (!reduce) drawPlow();
    for (const p of puffs) { ctx.globalAlpha = Math.max(0, .5 - p.life * .4); ctx.fillStyle = '#E9E6F5'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); }
    for (const c of chunks) {
      const below = Math.max(0, c.y - E);
      ctx.globalAlpha = Math.max(0, 1 - below / BELOW);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(108,92,231,.25)'; ctx.lineWidth = .8; ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  let last = performance.now(), acc = 0;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (W && cv.style.display !== 'none') {
      // yeni kar taneleri (genişliğe göre)
      acc += dt * 22 * (W / 1000);
      while (acc > 1) { spawnFlake(); acc--; }
      for (const f of flakes) {
        f.ph += dt; f.y += f.vy * dt; f.x += Math.sin(f.ph * 1.6) * f.sw * dt;
        const c = Math.round(f.x / COL);
        if (c >= 0 && c < h.length && f.y >= E - h[c]) { deposit(f.x, .9 * f.r / 1.8); f.dead = true; }
        else if (f.x < -10 || f.x > W + 10) f.dead = true;
      }
      flakes = flakes.filter(f => !f.dead);
      // karın yumuşak tümsekler halinde oturması
      for (let i = 1; i < h.length - 1; i++) h[i] += ((h[i - 1] + h[i + 1]) / 2 - h[i]) * Math.min(1, dt * 1.5);
      updatePlow(dt);
      plow.beacon += dt;
      for (const c of chunks) {
        c.life += dt; c.vy += 420 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vx *= (1 - dt * .8);
        if (c.y > E + BELOW || c.x < -20 || c.x > W + 20) c.dead = true;
      }
      chunks = chunks.filter(c => !c.dead);
      for (const p of puffs) { p.life += dt; p.y -= 14 * dt; p.x -= plow.dir * 6 * dt; p.r += 6 * dt; if (p.life > 1.2) p.dead = true; }
      puffs = puffs.filter(p => !p.dead);
      draw();
    }
    requestAnimationFrame(frame);
  }

  layout();
  window.addEventListener('resize', layout);
  wide.addEventListener?.('change', layout);
  if ('ResizeObserver' in window) new ResizeObserver(() => layout()).observe(shell);
  if (reduce) { draw(); return; }
  requestAnimationFrame(frame);
}
