// "Burayı anlamadım": ders videosu durur, yan panelde (telefonda alttan açılan sayfada) o anın anlatımı gelir:
// kalemle yazan sesli kısa anlatım, özet, adımlar, sonuç, örnek ve ipucu. "Tam anlamadım" denirse daha basit anlatır.
// Anlatımlar önceden hazırlanır: anlat/<YouTube kimliği>.json. Çalışırken ücretli bir servis kullanılmaz;
// sesi cihazın Türkçe okuma sesi verir.
//   const a = anlatKur({ stage, player, videoId, yan, fmt, sor });  a.destroy()
import { icon } from './ikon.js';

const HAZIR = ['zH63Uf8gJOQ', 'BFxsGbg_eBk', 'D9kmsV9zUcc'];   // anlat/ klasörüne dosya ekleyince buraya da yaz
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const yazi = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const sakin = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const bekle = ms => new Promise(r => setTimeout(r, ms));

const CSS = `
.an-ac { position: absolute; top: .9rem; right: .9rem; z-index: 6; height: 2.9rem; padding: 0 1.1rem 0 .85rem; border-radius: 9999px; display: inline-flex; align-items: center; gap: .5rem; background: #FFC629; color: #2D2A4A; font-weight: 800; font-size: .95rem; box-shadow: 0 10px 24px -8px rgba(24,20,48,.6); transition: background .15s, transform .12s; touch-action: manipulation; }
.an-ac:hover { background: #FFB400; } .an-ac:active { transform: scale(.96); }
.an-ac:focus-visible, .an button:focus-visible, .an-d button:focus-visible { outline: 3px solid #2D2A4A; outline-offset: 2px; }
.an-ac svg { width: 1.3rem; height: 1.3rem; }
.lp-stage.panel-open .an-ac, .lp-stage:not(:has([data-ui])) .an-ac { display: none; }
.lp-stage:has(.lp-gizli) .an-ac { padding: 0; width: 2.9rem; justify-content: center; } .lp-stage:has(.lp-gizli) .an-ac span { display: none; }
@media (max-width: 480px) { .an-ac { top: .55rem; right: .55rem; height: 2.5rem; font-size: .84rem; padding: 0 .85rem 0 .65rem; } .lp-stage:has(.lp-gizli) .an-ac { width: 2.5rem; } }
.an { display: flex; flex-direction: column; min-height: 0; background: #fff; border-radius: 2rem; box-shadow: 0 20px 40px -22px rgba(45,42,74,.45); overflow: hidden; color: #2D2A4A; animation: anGel .28s cubic-bezier(.2,.8,.3,1) both; }
.an-var > :not(.an) { display: none !important; }
.an.alt { position: fixed; left: 0; right: 0; bottom: 0; z-index: 70; border-radius: 1.75rem 1.75rem 0 0; box-shadow: 0 -18px 50px -12px rgba(45,42,74,.5); animation-name: anCik; }
@media (min-width: 768px) { .an.alt { left: auto; right: 1rem; bottom: 1rem; width: 25rem; border-radius: 1.75rem; } }
.an-bas { display: flex; align-items: center; gap: .6rem; padding: .85rem .85rem .7rem 1.15rem; border-bottom: 1px solid #F3EBD3; }
.an-bas b { flex: 1; min-width: 0; font-weight: 800; font-size: 1.02rem; }
.an-x { width: 2.6rem; height: 2.6rem; border-radius: .95rem; display: grid; place-items: center; background: #FFF6DC; } .an-x:hover { background: #FFE9A8; } .an-x svg { width: 1.15rem; height: 1.15rem; }
.an-akis { position: relative; flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 1rem; display: flex; flex-direction: column; gap: .75rem; scrollbar-width: thin; }
.an-akis > * { flex-shrink: 0; } .an-akis > .yeni { animation: anGel .3s cubic-bezier(.2,.8,.3,1) both; }
.an-ben { align-self: flex-end; max-width: 88%; padding: .6rem .95rem; border-radius: 1.2rem 1.2rem .35rem 1.2rem; background: #FFC629; font-weight: 800; font-size: .95rem; display: inline-flex; align-items: center; gap: .5rem; }
.an-ben i { font-style: normal; font-size: .82rem; font-variant-numeric: tabular-nums; display: inline-flex; align-items: center; gap: .2rem; } .an-ben i svg { width: .7rem; height: .7rem; fill: currentColor; }
.an-bol { font-weight: 800; font-size: 1.08rem; line-height: 1.35; margin-top: .1rem; }
.an-b { padding: .8rem 1rem; border-radius: 1.15rem; background: #F1EEFB; font-weight: 500; font-size: .97rem; line-height: 1.55; }
.an b b, .an-b b, .an-ad b, .an-k b, .an-bol b { font-weight: 800; background: linear-gradient(transparent 62%, #FFD95E 62%); }
.an-ad { display: grid; gap: .65rem; counter-reset: a; } .an-ad li { display: flex; gap: .7rem; font-weight: 500; font-size: .97rem; line-height: 1.5; list-style: none; }
.an-ad li::before { counter-increment: a; content: counter(a); flex-shrink: 0; width: 1.8rem; height: 1.8rem; border-radius: 9999px; display: grid; place-items: center; background: #E7E1FA; font-weight: 800; font-size: .9rem; }
.an-k { padding: .75rem 1rem; border-radius: 1.15rem; background: #FFF6DC; font-weight: 500; font-size: .97rem; line-height: 1.5; } .an-k > strong { display: block; font-size: .84rem; font-weight: 800; color: #9A4408; margin-bottom: .1rem; }
.an-k.son { background: #DDF7EF; } .an-k.son > strong { color: #11604C; }
.an-v { position: relative; display: block; width: 100%; aspect-ratio: 16/9; border-radius: 1.15rem; overflow: hidden; background: #FFFEFA; box-shadow: inset 0 0 0 2px #EFE6CC; } .an-v svg.tahta { display: block; width: 100%; height: 100%; }
.an-v::after { content: ''; position: absolute; inset: 0; background: linear-gradient(transparent 35%, rgba(45,42,74,.5)); }
.an-v .oy { position: absolute; z-index: 1; left: 50%; top: 50%; width: 3.6rem; height: 3.6rem; margin: -1.8rem 0 0 -1.8rem; border-radius: 9999px; display: grid; place-items: center; background: #FFC629; box-shadow: 0 10px 24px -6px rgba(24,20,48,.6); transition: transform .15s; } .an-v:hover .oy { transform: scale(1.07); } .an-v .oy svg { width: 1.5rem; height: 1.5rem; margin-left: .15rem; fill: currentColor; }
.an-v .sn { position: absolute; z-index: 1; left: .8rem; bottom: .6rem; color: #fff; font-weight: 800; font-size: .85rem; }
.an-nokta { align-self: flex-start; display: inline-flex; align-items: center; gap: .6rem; padding: .7rem 1rem; border-radius: 1.15rem; background: #F1EEFB; font-weight: 700; font-size: .9rem; } .an-nokta i { display: inline-flex; gap: .25rem; } .an-nokta u { width: .45rem; height: .45rem; border-radius: 9999px; background: #7A62C9; animation: anNokta 1s infinite ease-in-out; } .an-nokta u:nth-child(2) { animation-delay: .15s; } .an-nokta u:nth-child(3) { animation-delay: .3s; }
.an-alt { display: grid; grid-template-columns: 1fr 1fr; gap: .5rem; padding: .75rem; border-top: 1px solid #F3EBD3; padding-bottom: max(.75rem, env(safe-area-inset-bottom)); }
.an-alt button { min-height: 3.1rem; border-radius: 1.1rem; font-weight: 800; font-size: .97rem; background: #F6F1E1; touch-action: manipulation; } .an-alt button:hover { background: #EFE6CC; } .an-alt button.ana { background: #FFC629; } .an-alt button.ana:hover { background: #FFB400; } .an-alt button.tek { grid-column: 1 / -1; } .an-alt button:disabled { opacity: .5; }
.an-d { width: min(60rem, 96vw); max-width: none; max-height: 96dvh; padding: .9rem; border: 0; border-radius: 1.75rem; background: #2D2A4A; color: #fff; overflow: hidden; } .an-d::backdrop { background: rgba(24,20,48,.72); }
.an-d[open] { animation: anGel .25s ease both; }
.an-d header { display: flex; align-items: center; gap: .75rem; padding: 0 0 .75rem .35rem; } .an-d header b { flex: 1; min-width: 0; font-weight: 800; font-size: 1.05rem; line-height: 1.3; }
.an-db { min-width: 2.9rem; height: 2.9rem; border-radius: 1rem; display: grid; place-items: center; background: rgba(255,255,255,.12); color: #fff; touch-action: manipulation; } .an-db:hover { background: rgba(255,255,255,.22); } .an-db.ana { background: #FFC629; color: #2D2A4A; } .an-db svg { width: 1.3rem; height: 1.3rem; } .an-d button:focus-visible { outline-color: #FFC629; }
.an-tahta { position: relative; width: min(100%, calc((96dvh - 9.5rem) * 16 / 9)); margin: 0 auto; aspect-ratio: 16/9; border-radius: 1.1rem; overflow: hidden; background: #FFFEFA; cursor: pointer; } .an-tahta svg { display: block; width: 100%; height: 100%; }
.an-oku { min-height: 2.9em; margin: .6rem .35rem 0; font-weight: 600; font-size: .95rem; line-height: 1.45; } .an-oku[hidden] { display: none; }
.an-d footer { display: flex; align-items: center; gap: .7rem; padding-top: .75rem; } .an-d footer time { font-weight: 800; font-size: .85rem; font-variant-numeric: tabular-nums; white-space: nowrap; }
.an-d input[type=range] { flex: 1; min-width: 0; height: 1.6rem; accent-color: #FFC629; cursor: pointer; }
.tahta text { font-family: Caveat, 'Baloo 2', cursive; font-weight: 700; }
@keyframes anGel { from { opacity: 0; transform: translateY(10px); } } @keyframes anCik { from { transform: translateY(100%); } } @keyframes anNokta { 0%, 60%, 100% { transform: none; opacity: .5; } 30% { transform: translateY(-4px); opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .an, .an-akis > .yeni, .an-d[open], .an-nokta u { animation: none; } }`;

// ------------------------------------------------------------------ tahta
const R = { '#': '#7A3EB1', '!': '#D9472B', '*': '#1B7F55', '': '#2456B8' };
const YAY = ['#E5603F', '#F0A500', '#1B9E77', '#2456B8', '#7A3EB1', '#C2417F'];
const cz = (d, r = '#2D2A4A', w = 4, f = 'none') => `<path d="${d}" pathLength="1" fill="${f}" stroke="${r}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" class="c"/>`;
const tx = (x, y, s, b = 44, r = '#2D2A4A') => `<text x="${x}" y="${y}" font-size="${b}" fill="${r}" text-anchor="middle">${esc(s)}</text>`;
const daire = (x, y, r) => `M${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}`;
const asal = n => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
// Şekiller 550x560'lık alana çizilir; her dizi öğesi sırayla belirir
const SEKIL = {
  gok({ n, s = [] }) {   // çarpanların gökkuşağı
    const a = 530 / (n.length - 1), X = i => 10 + a * i, o = n.map((v, i) => (s.includes(i) ? `<rect x="${X(i) - 30}" y="402" width="60" height="58" rx="12" fill="#FFE9A8" stroke="#F0A500" stroke-width="3"/>` : '') + tx(X(i), 446, v, 46, s.includes(i) ? R['!'] : '#2D2A4A'));
    for (let i = 0; i < Math.floor(n.length / 2); i++) { const x1 = X(i), x2 = X(n.length - 1 - i), r = (x2 - x1) / 2; o.push(cz(`M${x1} 392A${r} ${Math.max(40, r * 1.1)} 0 0 1 ${x2} 392`, YAY[i % 6], 8)); }
    return o;
  },
  dik({ k }) {   // birim karelerden dikdörtgenler
    const sat = k.reduce((t, [r]) => t + r, 0), h = Math.min(54, 480 / Math.max(...k.map(x => x[1])), (540 - k.length * 64) / sat), o = [];
    let y = (560 - sat * h - k.length * 64) / 2;
    k.forEach(([r, c], j) => {
      const x = (550 - c * h) / 2; o.push(tx(275, y + 42, `${r} × ${c}`, 44, YAY[(j * 2) % 6])); y += 58;
      let d = ''; for (let i = 1; i < r; i++) d += `M${x} ${y + i * h}h${c * h}`; for (let i = 1; i < c; i++) d += `M${x + i * h} ${y}v${r * h}`;
      o.push(`<rect x="${x}" y="${y}" width="${c * h}" height="${r * h}" fill="${YAY[(j * 2) % 6]}22"/>` + cz(`M${x} ${y}h${c * h}v${r * h}h${-c * h}z`, YAY[(j * 2) % 6], 5) + (d ? cz(d, YAY[(j * 2) % 6], 2) : '')); y += r * h + 6;
    });
    return o;
  },
  dogru({ a, n }) {   // sayı doğrusunda eşit atlayışlar
    const w = 510 / n, X = i => 20 + w * i, o = [cz('M5 340H545', '#2D2A4A', 5) + tx(X(0), 400, 0, 42)];
    for (let i = 1; i <= n; i++) o.push(cz(`M${X(i - 1)} 330Q${X(i - .5)} ${330 - w * 1.1} ${X(i)} 330`, YAY[(i - 1) % 6], 6) + cz(`M${X(i)} 326v28`, '#2D2A4A', 4) + tx(X(i), 400, a * i, 42, R['!']));
    return o;
  },
  rakam({ s, v, t }) {   // basamak kutuları
    const c = [...s], g = Math.min(120, 530 / c.length), x0 = (550 - g * c.length) / 2;
    const o = c.map((d, i) => `<rect x="${x0 + i * g + 5}" y="180" width="${g - 10}" height="130" rx="20" fill="${v.includes(i) ? '#FFD95E' : '#F4F1E6'}" stroke="${v.includes(i) ? '#F0A500' : '#D8D0B8'}" stroke-width="4"/>` + tx(x0 + (i + .5) * g, 274, d, 92, v.includes(i) ? '#2D2A4A' : '#8A86A0'));
    if (t) o.push(tx(275, 400, t, 58, R['*']));
    return o;
  },
  agac({ d }) {   // çarpan ağacı
    const o = [], der = x => (x.length > 1 ? 1 + Math.max(der(x[1]), der(x[2])) : 0), kat = Math.min(150, 440 / Math.max(1, der(d)));
    (function gez(x, px, y) {
      const uc = x.length === 1;
      o.push((uc ? cz(daire(px, y, 36), '#1B9E77', 5, '#DDF7EF') : '') + tx(px, y + 17, x[0], 56, uc ? '#11604C' : '#2D2A4A'));
      if (uc) return;
      o.push(cz(`M${px - 12} ${y + 30}L${px - 74} ${y + kat - 40}M${px + 12} ${y + 30}L${px + 74} ${y + kat - 40}`, '#8A6B3D', 5));
      gez(x[1], px - 92, y + kat); gez(x[2], px + 92, y + kat);
    })(d, der(d) > 2 ? 195 : 235, 60);
    return o;
  },
  bolme({ n, p, g }) {   // asal çarpan algoritması
    const h = Math.min(92, 480 / (p.length + 1)), o = [cz(`M285 30V${40 + h * (p.length + 1)}`, '#2D2A4A', 5)]; let k = n;
    p.forEach((a, i) => { const y = 78 + i * h; o.push(tx(205, y, g ? (i ? '…' : g) : k, 60)); o.push(tx(345, y, a, 60, '#11604C')); k /= a; });
    o.push(tx(205, 78 + p.length * h, 1, 60, R['!']));
    return o;
  },
  kume({ a, b, sa, so, sb }) {   // kesişen iki küme
    const say = (l, x, r) => l.map((v, i) => tx(x, 300 + (i - (l.length - 1) / 2) * 62, v, 50, r));
    return [cz(daire(185, 290, 172), '#2456B8', 6, '#2456B81c') + tx(140, 84, a, 44, '#2456B8'), cz(daire(365, 290, 172), '#E5603F', 6, '#E5603F1c') + tx(410, 84, b, 44, '#D9472B'), ...say(sa, 98, '#2456B8'), ...say(sb, 452, '#D9472B'), ...say(so, 275, '#1B7F55')];
  },
  kalbur({ n, s = 10 }) {   // Eratosten Kalburu
    const sat = Math.ceil(n / s), g = Math.min(550 / s, 540 / sat, 84), x0 = (550 - g * s) / 2, y0 = (560 - g * sat) / 2, X = i => x0 + ((i - 1) % s + .5) * g, Y = i => y0 + (Math.floor((i - 1) / s) + .5) * g;
    const L = Array.from({ length: n }, (_, i) => i + 1), o = [L.map(i => tx(X(i), Y(i) + g * .2, i, g * .6)).join('')];
    const el = (f, r) => { const l = L.filter(f); if (l.length) o.push(l.map(i => cz(`M${X(i) - g * .32} ${Y(i) + g * .3}L${X(i) + g * .32} ${Y(i) - g * .3}`, r, 4)).join('')); };
    el(i => i === 1, '#D9472B'); el(i => i > 2 && i % 2 === 0, '#2456B8'); el(i => i > 3 && i % 3 === 0 && i % 2, '#E5603F'); el(i => i > 5 && i % 5 === 0 && i % 2 && i % 3, '#F0A500'); el(i => i > 7 && i % 7 === 0 && i % 2 && i % 3 && i % 5, '#7A3EB1');
    o.push(L.filter(asal).map(i => cz(daire(X(i), Y(i), g * .42), '#1B9E77', 4)).join(''));
    return o;
  },
  bitisik({ h, w }) {   // yan yana iki dikdörtgen
    const b = Math.min(380 / h, 440 / (w[0] + w[1])), x = (550 - b * (w[0] + w[1])) / 2, y = 80, x2 = x + w[0] * b;
    return [cz(`M${x} ${y}h${w[0] * b}v${h * b}h${-w[0] * b}z`, '#2456B8', 6, '#2456B81c') + tx(x + w[0] * b / 2, y + h * b + 50, w[0], 52, '#2456B8'), cz(`M${x2} ${y}h${w[1] * b}v${h * b}h${-w[1] * b}z`, '#E5603F', 6, '#E5603F1c') + tx(x2 + w[1] * b / 2, y + h * b + 50, w[1], 52, '#D9472B'), tx(x - 30, y + h * b / 2 + 16, h, 52, R['*'])];
  },
};
const KALEM = '<g class="kalem" opacity="0"><path d="M0 0l7-26 62-70 20 18-62 70z" fill="#2D2A4A"/><path d="M0 0l7-26 20 18z" fill="#F3D9A4"/><path d="M0 0l3-10 7 6z" fill="#2456B8"/><path d="M69-96l8-9q6-6 13 0l7 6q6 6 1 12l-9 9z" fill="#FFC629"/></g>';

let kimlik = 0;
// Bir anlatımın tahtası: her an (saniye) için çizilebilir, böylece ileri-geri sarılabilir
function tahtaKur(d) {
  const sekilVar = d[7].some(a => a.slice(1).some(x => typeof x === 'object')), en = sekilVar ? 590 : 1140;
  const satirSay = d[7].reduce((t, a) => t + a.slice(1).filter(x => typeof x === 'string').length, 0), ara = Math.min(84, 590 / Math.max(1, satirSay - 1));
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 1280 720'); svg.setAttribute('class', 'tahta'); svg.setAttribute('aria-hidden', 'true');
  const no = ++kimlik, parca = [], adim = []; let t = .2, sira = 0, html = '', oncekiSekil = null;
  d[7].forEach(a => {
    const bas = t; let c = bas + .25;
    a.slice(1).forEach(x => {
      if (typeof x === 'string') {
        const r = R[x[0]] && x[0] !== '' ? x[0] : '', m = r ? x.slice(1) : x, y = 88 + sira++ * ara, sure = Math.max(.5, m.length * .055);
        html += `<clipPath id="k${no}-${parca.length}"><rect x="56" y="${y - 70}" width="0" height="110"/></clipPath><g clip-path="url(#k${no}-${parca.length})" data-p="${parca.length}"><text x="70" y="${y}" font-size="${(r === '#' ? 64 : 58) + (sekilVar ? 0 : 10)}" fill="${R[r]}">${esc(m)}</text></g>`;
        parca.push({ tur: 'yazi', bas: c, son: c + sure, y }); c += sure + .2;
      } else {
        const l = SEKIL[x.f](x), yavas = !x.h && ['gok', 'agac', 'bolme', 'kalbur', 'kume'].includes(x.f), sure = Math.min(4, Math.max(1.2, l.length * .28));
        html += `<g data-p="${parca.length}" transform="translate(${690} 84)" opacity="0">${l.map(g => `<g class="e">${g}</g>`).join('')}</g>`;
        const p = { tur: 'sekil', bas: c, son: c + sure, bitis: Infinity, yavas }; if (oncekiSekil) oncekiSekil.bitis = c; oncekiSekil = p;
        parca.push(p); c += yavas ? 0 : sure + .2;
      }
    });
    t = Math.max(c + .2, bas + a[0].length / 12 + .7);
    adim.push({ bas, cizim: c, son: t, soz: a[0] });
  });
  svg.innerHTML = html + KALEM;
  parca.forEach(p => { if (p.yavas) p.son = Math.max(p.son, Math.min(p.bitis - .5, t * .8)); });   // anlatımla birlikte yavaş yavaş çizilen şekiller
  const kalem = svg.querySelector('.kalem'), sure = t;
  parca.forEach((p, i) => {
    p.el = svg.querySelector(`[data-p="${i}"]`);
    if (p.tur === 'yazi') { p.kirp = svg.querySelector(`#k${no}-${i} rect`); p.yazi = p.el.querySelector('text'); } else { p.e = [...p.el.children].map(g => ({ g, c: [...g.querySelectorAll('.c')] })); p.e.forEach(e => e.c.forEach(c => { c.style.strokeDasharray = 1; })); }
  });
  // Uzun satır sığmıyorsa yazı küçülür (yazı tipi yüklendikten ve ekrana konduktan sonra ölçülür)
  function olc() { parca.forEach(p => { if (p.tur !== 'yazi') return; const w = p.yazi.getComputedTextLength(); if (!w) return; if (w > en) { p.yazi.setAttribute('font-size', Number(p.yazi.getAttribute('font-size')) * en / w); p.w = en; } else p.w = w; }); }
  function ciz(an) {
    let k = null;
    parca.forEach(p => {
      const o = Math.min(1, Math.max(0, (an - p.bas) / (p.son - p.bas)));
      if (p.tur === 'yazi') { p.kirp.setAttribute('width', o ? (o === 1 ? 1260 : 14 + (p.w || 500) * o + 6) : 0); if (o > 0 && o < 1) k = [70 + (p.w || 500) * o, p.y - 12 + Math.sin(an * 34) * 11]; return; }
      const gider = an > p.bitis ? Math.max(0, 1 - (an - p.bitis) * 4) : 1; p.el.setAttribute('opacity', o ? gider : 0);
      p.e.forEach((e, i) => { const q = Math.min(1, Math.max(0, o * p.e.length - i)); e.g.setAttribute('opacity', q ? Math.min(1, q * 2) : 0); e.c.forEach(c => { c.style.strokeDashoffset = 1 - q; }); });
    });
    kalem.setAttribute('opacity', k ? 1 : 0); if (k) kalem.setAttribute('transform', `translate(${k[0]} ${k[1]})`);
  }
  return { svg, adim, sure, olc, ciz };
}
let yaziTipi = null;
const yaziYukle = () => yaziTipi ||= new Promise(r => {
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Caveat:wght@700&display=swap';
  const bit = () => Promise.race([document.fonts.load('700 58px Caveat', 'AaĞğŞşİı×÷1'), bekle(2500)]).then(r, r); l.onload = bit; l.onerror = () => r(); document.head.append(l);
});

// ------------------------------------------------------------------ ses
const S = typeof speechSynthesis === 'undefined' ? null : speechSynthesis;
function trSes() {
  const l = (S?.getVoices() || []).filter(v => /^tr/i.test(v.lang)), puan = v => (/natural|online|premium|neural/i.test(v.name) ? 4 : 0) + (/enhanced|gelişmiş/i.test(v.name) ? 3 : 0) + (/google/i.test(v.name) ? 2 : 0) + (v.default ? 1 : 0);
  return l.sort((a, b) => puan(b) - puan(a))[0] || null;
}
let acik = true; try { acik = localStorage.getItem('anlat-ses') !== '0'; } catch { /* gizli sekme */ }

const dkSn = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function oynaticiAc(d) {
  const T = tahtaKur(d), el = document.createElement('dialog'); el.className = 'an-d'; el.setAttribute('aria-label', `Kısa anlatım: ${d[1]}`);
  el.innerHTML = `<header><b>${esc(d[1])}</b><button type="button" class="an-db" data-x aria-label="Kapat">${icon('x', '', 2.6)}</button></header><div class="an-tahta"></div><p class="an-oku" hidden></p>
    <footer><button type="button" class="an-db ana" data-o></button><input type="range" min="0" max="${T.sure.toFixed(2)}" step="0.05" value="0" aria-label="Anlatımın neresinde"><time></time><button type="button" class="an-db" data-s></button></footer>`;
  const $ = s => el.querySelector(s), tahta = $('.an-tahta'), cubuk = $('input'), oku = $('.an-oku'); tahta.append(T.svg); document.body.append(el); el.showModal(); T.olc();
  let an = 0, oynuyor = true, son = performance.now(), i = -1, konusuyor = false, konusT = 0, bitti = false, z = 0, sozT = 0;
  const sus = () => { clearTimeout(sozT); konusuyor = false; S?.cancel(); };
  function soyle(k) {
    sus(); oku.textContent = T.adim[k].soz;
    if (!acik || !S) return; const v = trSes(); if (!v) return;
    const u = new SpeechSynthesisUtterance(T.adim[k].soz); u.voice = v; u.lang = 'tr-TR'; u.rate = .94;
    konusuyor = true; konusT = performance.now(); u.onend = u.onerror = () => { if (i === k) konusuyor = false; };
    sozT = setTimeout(() => S.speak(u), 50);   // iptal edilir edilmez konuşunca bazı tarayıcılar cümleyi yutuyor
  }
  function dugme() {
    $('[data-o]').innerHTML = icon(bitti ? 'rotate-ccw' : oynuyor ? 'pause' : 'play', '', 2.6); $('[data-o]').setAttribute('aria-label', bitti ? 'Baştan izle' : oynuyor ? 'Durdur' : 'Oynat');
    const ses = acik && !!S && !!trSes(); $('[data-s]').innerHTML = icon(ses ? 'volume-2' : 'volume-x', '', 2.4); $('[data-s]').setAttribute('aria-label', ses ? 'Sesi kapat' : 'Sesi aç'); oku.hidden = ses;
  }
  function goster() { T.ciz(an); cubuk.value = an; $('time').textContent = `${dkSn(an)} / ${dkSn(T.sure)}`; }
  function kare(simdi) {
    z = requestAnimationFrame(kare); const dt = Math.min(.1, (simdi - son) / 1000); son = simdi; if (!oynuyor) return;
    const a = T.adim[i];
    if (!a || an >= a.son) {
      // Cümle bitmeden sonrakine geçme (ses hiç bitmezse takılı kalmasın diye sınırlı)
      if (a && konusuyor && simdi - konusT < (a.soz.length / 7 + 4) * 1000) return;
      if (i + 1 >= T.adim.length) { oynuyor = false; bitti = true; an = T.sure; goster(); dugme(); return; }
      i++; soyle(i);
    }
    const b = T.adim[i], hizli = an > b.cizim && !konusuyor && acik && trSes() ? 3 : 1;   // ses erken bittiyse boşluğu kısalt
    an = Math.min(b.son, an + dt * hizli); goster();
  }
  function oyna(v) { if (v && bitti) { an = 0; i = -1; bitti = false; } oynuyor = v; if (!v) sus(); else if (i >= 0) soyle(i); son = performance.now(); dugme(); }
  function git(v) { bitti = false; an = v; i = T.adim.findIndex(a => v < a.son); if (i < 0) i = T.adim.length - 1; sus(); goster(); if (oynuyor) { an = Math.max(0, T.adim[i].bas); soyle(i); } dugme(); }
  cubuk.addEventListener('input', () => git(Number(cubuk.value)));
  $('[data-o]').addEventListener('click', () => oyna(!oynuyor)); tahta.addEventListener('click', () => oyna(!oynuyor));
  $('[data-s]').addEventListener('click', () => { acik = !acik; try { localStorage.setItem('anlat-ses', acik ? '1' : '0'); } catch { /* gizli sekme */ } if (!acik) sus(); else if (oynuyor && i >= 0) soyle(i); dugme(); });
  const gizli = () => { if (document.hidden && oynuyor) oyna(false); };
  document.addEventListener('visibilitychange', gizli); S?.addEventListener?.('voiceschanged', dugme);
  el.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); oyna(!oynuyor); } });   // arkadaki ders videosu tuşlara tepki vermesin
  el.addEventListener('click', e => { if (e.target === el) el.close(); }); $('[data-x]').addEventListener('click', () => el.close());
  el.addEventListener('close', () => { cancelAnimationFrame(z); sus(); document.removeEventListener('visibilitychange', gizli); S?.removeEventListener?.('voiceschanged', dugme); el.remove(); });
  dugme(); goster(); $('[data-o]').focus(); z = requestAnimationFrame(t => { son = t; kare(t); });
  return el;
}

// ------------------------------------------------------------------ panel
export function anlatKur({ stage, player, videoId, yan, fmt, sor }) {
  if (!HAZIR.includes(videoId)) return { destroy() {} };
  if (!document.getElementById('anlat-css')) { const s = document.createElement('style'); s.id = 'anlat-css'; s.textContent = CSS; document.head.append(s); }
  S?.getVoices();
  const ac = document.createElement('button'); ac.type = 'button'; ac.className = 'an-ac'; ac.setAttribute('aria-label', 'Burayı anlamadım'); ac.innerHTML = `${icon('circle-help', '', 2.5)}<span>Burayı anlamadım</span>`; stage.append(ac);
  let veri = null, kutu = null, akis = null, altB = null, tur = 0, oynatici = null; const genis = matchMedia('(min-width: 1280px)');
  const yukle = () => veri ||= fetch(`/anlat/${videoId}.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { veri = null; throw e; });
  ac.addEventListener('pointerenter', () => { yukle().catch(() => {}); yaziYukle(); }, { once: true });

  function yerlestir() {
    if (!kutu) return; const g = genis.matches; kutu.classList.toggle('alt', !g); yan.classList.toggle('an-var', g);
    if (g) { yan.prepend(kutu); kutu.style.height = `${Math.max(520, Math.min(innerHeight - 32, stage.parentElement.getBoundingClientRect().bottom - yan.parentElement.getBoundingClientRect().top))}px`; }
    else { if (kutu.parentElement !== document.body) document.body.append(kutu); kutu.style.height = innerWidth >= 768 ? 'min(40rem, calc(100dvh - 2rem))' : `${Math.max(innerHeight * .58, innerHeight - stage.offsetHeight - 12)}px`; }
  }
  function kutuAc() {
    if (kutu) return; kutu = document.createElement('section'); kutu.className = 'an'; kutu.setAttribute('aria-label', 'Anlamadığın yerin anlatımı');
    kutu.innerHTML = `<div class="an-bas"><b>Bir daha anlatalım</b><button type="button" class="an-x" aria-label="Paneli kapat">${icon('x', '', 2.6)}</button></div><div class="an-akis" aria-live="polite"></div><div class="an-alt"></div>`;
    akis = kutu.querySelector('.an-akis'); altB = kutu.querySelector('.an-alt'); kutu.querySelector('.an-x').addEventListener('click', () => kapat(false));
    kutu.addEventListener('keydown', e => { if (e.key === 'Escape') kapat(false); });
    yerlestir(); if (innerWidth < 768) stage.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  function kapat(devam) { tur++; kutu?.remove(); kutu = null; yan.classList.remove('an-var'); if (devam) { try { player._player.playVideo(); } catch { /* video hazır değil */ } } ac.focus({ preventScroll: true }); }

  const ekle = h => { const s = document.createElement('div'); s.innerHTML = h; const e = s.firstElementChild; e.classList.add('yeni'); akis.append(e); return e; };
  const ben = (m, t) => ekle(`<p class="an-ben">${t === undefined ? '' : `<i>${icon('play', '', 2)}${fmt(t)}</i>`}${esc(m)}</p>`);
  function dugmeler(l) { altB.innerHTML = l.map(([m, c]) => `<button type="button" class="${c || ''}">${esc(m)}</button>`).join(''); [...altB.children].forEach((b, i) => b.addEventListener('click', l[i][2])); }
  function videoKart(d) {
    const T = tahtaKur(d), b = ekle(`<button type="button" class="an-v" aria-label="Kısa anlatımı izle: ${esc(d[1])}"><span class="oy">${icon('play', '', 2)}</span><span class="sn">${dkSn(T.sure)}</span></button>`);
    b.prepend(T.svg); T.ciz(T.sure); yaziYukle().then(() => { T.olc(); T.ciz(T.sure); });
    b.addEventListener('click', () => { try { player.pause(); } catch { /* video hazır değil */ } oynatici = oynaticiAc(d); });
  }
  async function sirayla(l) { const k = tur; for (const f of l) { if (k !== tur) return false; f(); if (!sakin()) await bekle(130); } return k === tur; }
  const anlatim = d => [
    () => ekle(`<p class="an-bol">${esc(d[1])}</p>`), () => videoKart(d), () => ekle(`<p class="an-b">${yazi(d[2])}</p>`),
    () => ekle(`<ol class="an-ad">${d[3].map(x => `<li><span>${yazi(x)}</span></li>`).join('')}</ol>`),
    ...(d[4] ? [() => ekle(`<p class="an-k son"><strong>Sonuç</strong>${yazi(d[4])}</p>`)] : []), ...(d[5] ? [() => ekle(`<p class="an-k"><strong>Örnek</strong>${yazi(d[5])}</p>`)] : []), ...(d[6] ? [() => ekle(`<p class="an-k"><strong>İpucu</strong>${yazi(d[6])}</p>`)] : [])];

  async function basla() {
    let t = 0; try { t = Math.floor(player.time() || 0); player.pause(); } catch { /* video hazır değil */ }
    if (document.fullscreenElement || document.webkitFullscreenElement) { try { await (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch { /* zaten kapalı */ } }
    if (stage.classList.contains('lp-sahte-tam')) { stage.classList.remove('lp-sahte-tam'); document.documentElement.classList.remove('lp-kilit'); }
    kutuAc(); const k = ++tur, b = ben('Burayı anlamadım', t); altB.innerHTML = '<button type="button" class="ana" disabled>Anladım</button><button type="button" disabled>Tam anlamadım</button>';
    const n = ekle('<p class="an-nokta"><i><u></u><u></u><u></u></i>Takıldığın yere bakıyorum</p>'); akis.scrollTop = akis.scrollHeight;
    let v; try { [v] = await Promise.all([yukle(), sakin() ? 0 : bekle(450)]); } catch { if (k !== tur) return; n.remove(); ekle('<p class="an-b">Anlatım yüklenemedi. İnternet bağlantını kontrol edip yeniden dene.</p>'); dugmeler([['Yeniden dene', 'ana tek', () => { akis.innerHTML = ''; basla(); }]]); return; }
    if (k !== tur) return; n.remove();
    let d = v.d[0]; for (const x of v.d) if (x[0] <= t) d = x;
    await sirayla(anlatim(d)); if (k !== tur) return; akis.scrollTo({ top: b.offsetTop - 12, behavior: 'smooth' });
    dugmeler([['Anladım', 'ana', () => kapat(true)], ['Tam anlamadım', '', () => basit(v, d)]]);
  }
  const yeniden = async (l, sonra) => { const b = ben('Tam anlamadım'); altB.querySelectorAll('button').forEach(x => { x.disabled = true; }); if (!await sirayla(l)) return; akis.scrollTo({ top: b.offsetTop - 12, behavior: 'smooth' }); sonra(); };
  const basit = (v, d) => yeniden([() => ekle(`<p class="an-bol">En çok takılınan nokta: <b>${esc(d[8].b)}</b></p>`), ...d[8].p.map(x => () => ekle(`<p class="an-b">${yazi(x)}</p>`)), ...(d[8].e ? [() => ekle(`<p class="an-k"><strong>Örnek</strong>${yazi(d[8].e)}</p>`)] : [])],
    () => dugmeler([['Şimdi oldu', 'ana', () => kapat(true)], ['Tam anlamadım', '', () => (v.d[d[9]] ? temel(v, v.d[d[9]], d) : bitir(d))]]));
  const temel = (v, d, ilk) => yeniden([() => ekle('<p class="an-b">O zaman bunun dayandığı konuya dönelim. Burası oturunca gerisi kolay gelir.</p>'), ...anlatim(d)], () => dugmeler([['Şimdi oldu', 'ana', () => kapat(true)], ['Tam anlamadım', '', () => bitir(ilk)]]));
  const bitir = d => yeniden([() => ekle(`<p class="an-b">Takılmak normal, bazen ikinci izleyişte oturur. Videoyu <b>${fmt(d[0])}</b> dakikasından yeniden izleyebilir ya da sorunu yorumlara yazabilirsin.</p>`)],
    () => dugmeler([['Baştan izle', 'ana', () => { kapat(false); player.seek(d[0]); }], ['Sorumu yaz', '', () => { kapat(false); sor(); }]]));

  ac.addEventListener('click', basla); addEventListener('resize', yerlestir);
  return { destroy() { if (oynatici?.open) oynatici.close(); tur++; kutu?.remove(); kutu = null; yan.classList.remove('an-var'); ac.remove(); removeEventListener('resize', yerlestir); } };
}
