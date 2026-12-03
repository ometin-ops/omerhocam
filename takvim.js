// Öğrenci paneli: masa takvimi. Önceki günlerin yaprakları arkaya doğru çevrilir, sonunda bugünün yaprağı kalır.
// const t = mountTakvim(el); t.ders('Bugünkü ders adı'); t.oynat();
const AZ = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const GERI = 6; // kaç günlük yaprak çevrilecek

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function stil() {
  if (document.getElementById('takvim-styles')) return;
  const st = document.createElement('style');
  st.id = 'takvim-styles';
  st.textContent = `
  .tk { position: relative; height: 100%; min-height: 15rem; border-radius: 2rem; padding: 1.5rem 1.1rem 2.3rem; cursor: pointer; overflow: hidden; isolation: isolate;
    background: radial-gradient(120% 80% at 50% 0%, #FFFFFF 0%, #F6F3FF 60%, #EEE9FF 100%); box-shadow: 0 1px 0 #fff inset, 0 18px 36px -22px rgba(45,42,74,.35); }
  .tk::before { content: ''; position: absolute; inset: auto -20% -40% -20%; height: 60%; background: radial-gradient(closest-side, rgba(108,92,231,.14), transparent); z-index: -1; }
  .tk:focus-visible { outline: 4px solid var(--primary, #6C5CE7); outline-offset: 2px; }
  .tk-sahne { position: relative; height: 100%; max-width: 14.5rem; margin: 0 auto; perspective: 1100px; perspective-origin: 50% -20%; }
  .tk-govde { position: absolute; inset: .55rem 0 .7rem; border-radius: 1.1rem; background: linear-gradient(160deg, #4A3C86, #2E2558); box-shadow: 0 22px 30px -18px rgba(30,24,64,.75), 0 2px 0 rgba(255,255,255,.12) inset; }
  .tk-govde::after { content: ''; position: absolute; left: 6%; right: 6%; bottom: -.6rem; height: .6rem; border-radius: 0 0 1rem 1rem; background: linear-gradient(#2A2150, #1E1838); }
  .tk-yigin { position: absolute; left: 4%; right: 4%; top: 1.15rem; bottom: .95rem; }
  .tk-yigin i { position: absolute; left: 0; right: 0; height: 100%; border-radius: .85rem; background: #EDE8F8; box-shadow: 0 1px 0 #D9D2EE; }
  .tk-yigin i:nth-child(1) { transform: translateY(5px) scaleX(.985); background: #E3DDF3; }
  .tk-yigin i:nth-child(2) { transform: translateY(2.5px) scaleX(.993); }
  .tk-sayfa { position: absolute; left: 4%; right: 4%; top: 1.15rem; bottom: .95rem; transform-origin: 50% -.55rem; transform-style: preserve-3d; will-change: transform; }
  .tk-yuz, .tk-arka { position: absolute; inset: 0; border-radius: .85rem; backface-visibility: hidden; -webkit-backface-visibility: hidden; overflow: hidden; }
  .tk-yuz { background: linear-gradient(180deg, #FFFFFF 0%, #FFFDF8 70%, #FBF7EE 100%); box-shadow: 0 1px 2px rgba(45,42,74,.12); display: flex; flex-direction: column; }
  .tk-arka { transform: rotateX(180deg); background: repeating-linear-gradient(0deg, #F3EFFA 0 11px, #ECE6F7 11px 12px); }
  .tk-bant { position: relative; flex: none; height: 2.35rem; display: flex; align-items: flex-end; justify-content: center; padding-bottom: .4rem;
    background: linear-gradient(135deg, #FF8A65 0%, #FF6A7E 100%); color: #fff; font-weight: 900; font-size: .72rem; letter-spacing: .32em; text-indent: .32em; text-transform: uppercase; }
  .tk-bant::after { content: ''; position: absolute; left: 0; right: 0; bottom: -1px; height: 2px; background: radial-gradient(circle, #FFFDF8 1.2px, transparent 1.6px) 0 0 / 6px 2px repeat-x; }
  .tk-delik { position: absolute; top: .45rem; width: .55rem; height: .55rem; border-radius: 9999px; background: #3A2E6A; box-shadow: inset 0 1px 2px rgba(0,0,0,.5); }
  .tk-orta { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 0; }
  .tk-gun { font-family: 'Baloo 2', sans-serif; font-weight: 700; line-height: .82; font-size: clamp(3.6rem, 9vw, 5.2rem); letter-spacing: -.04em;
    background: linear-gradient(180deg, #3B3366 0%, #2D2A4A 100%); -webkit-background-clip: text; background-clip: text; color: transparent; }
  .tk-hs .tk-gun { background-image: linear-gradient(180deg, #FF7A59, #E5484D); }
  .tk-hg { margin-top: .35rem; font-size: .78rem; font-weight: 900; letter-spacing: .14em; text-transform: uppercase; color: var(--primary, #6C5CE7); }
  .tk-alt { flex: none; display: flex; justify-content: space-between; padding: .45rem .7rem .55rem; border-top: 1px dashed #E8E2F4; font-size: .66rem; font-weight: 800; color: #9A94B8; }
  .tk-golge { position: absolute; inset: 0; border-radius: inherit; pointer-events: none; opacity: 0; background: linear-gradient(180deg, rgba(30,24,64,.32), rgba(30,24,64,0) 70%); }
  .tk-isik { position: absolute; inset: 0; border-radius: inherit; pointer-events: none; opacity: 0; background: linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,.65) 50%, rgba(255,255,255,0) 100%); }
  .tk-halka { position: absolute; top: .05rem; width: .7rem; height: 1.6rem; border-radius: .5rem; z-index: 200;
    background: linear-gradient(90deg, #8E96AA 0%, #F7F8FB 42%, #C9CEDA 60%, #7D8599 100%); box-shadow: 0 2px 3px rgba(0,0,0,.35); }
  .tk-halka::after { content: ''; position: absolute; left: 22%; top: 12%; width: 18%; height: 55%; border-radius: 9999px; background: rgba(255,255,255,.8); }
  .tk-serit { position: absolute; right: -.35rem; top: 3.9rem; z-index: 210; padding: .28rem .6rem .28rem .7rem; border-radius: .6rem 0 0 .6rem; background: linear-gradient(135deg, #7C6CF0, #5B4BD8);
    color: #fff; font-size: .68rem; font-weight: 900; letter-spacing: .04em; box-shadow: 0 8px 16px -8px rgba(91,75,216,.9); opacity: 0; transform: translateX(1rem); transition: opacity .5s ease, transform .6s cubic-bezier(.3,1.5,.5,1); }
  .tk-serit::after { content: ''; position: absolute; right: 0; bottom: -.35rem; border-width: .35rem .35rem 0 0; border-style: solid; border-color: #3E31A8 transparent transparent; }
  .tk-bitti .tk-serit { opacity: 1; transform: none; }
  .tk-ders { position: absolute; left: .9rem; right: .9rem; bottom: .55rem; z-index: 210; text-align: center; font-size: .7rem; font-weight: 800; color: var(--muted, #8A84A3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; opacity: 0; transition: opacity .6s ease .2s; }
  .tk-ders b { color: var(--ink, #2D2A4A); }
  .tk-bitti .tk-ders { opacity: 1; }
  .tk-pirilti { position: absolute; z-index: 220; width: .55rem; height: .55rem; pointer-events: none; opacity: 0; background: #FFC94D;
    clip-path: polygon(50% 0, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0 50%, 38% 38%); }
  .tk-bitti .tk-pirilti { animation: tkPir 1.1s ease-out forwards; }
  @keyframes tkPir { 0% { opacity: 0; transform: translate(0,0) scale(.3) rotate(0); } 25% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--x), var(--y)) scale(1.1) rotate(90deg); } }
  @keyframes tkCevir { 0% { transform: rotateX(0); } 100% { transform: rotateX(-178deg); } }
  @keyframes tkSon { 0%, 70% { opacity: 1; } 100% { opacity: 0; } }
  @keyframes tkGolge { 0% { opacity: .9; } 100% { opacity: 0; } }
  @keyframes tkIsik { 0% { opacity: 0; transform: translateY(-60%); } 40% { opacity: .9; } 100% { opacity: 0; transform: translateY(60%); } }
  @keyframes tkKon { 0% { transform: translateY(0); } 40% { transform: translateY(-3px) scale(1.015); } 100% { transform: none; } }
  .tk-bitti .tk-sayfa.bugun { animation: tkKon .7s cubic-bezier(.3,1.4,.5,1); }
  .tk-bitti .tk-sayfa.bugun .tk-isik { animation: tkIsik 1.1s ease .1s; }
  @media (prefers-reduced-motion: reduce) { .tk-serit, .tk-ders { transition: none; } .tk-bitti .tk-pirilti, .tk-bitti .tk-sayfa.bugun, .tk-bitti .tk-sayfa.bugun .tk-isik { animation: none; } }`;
  document.head.appendChild(st);
}

const haftaNo = d => {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const g = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - g);
  const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - y) / 864e5 + 1) / 7);
};

function sayfaHtml(d, i, bugun) {
  const ay = d.toLocaleDateString('tr-TR', { month: 'long' });
  const hg = d.toLocaleDateString('tr-TR', { weekday: 'long' });
  const hs = d.getDay() === 0 || d.getDay() === 6;
  return `<div class="tk-sayfa${bugun ? ' bugun' : ''}${hs ? ' tk-hs' : ''}" style="z-index:${100 - i}" data-i="${i}">
    <div class="tk-yuz">
      <div class="tk-bant"><span class="tk-delik" style="left:22%"></span><span class="tk-delik" style="right:22%"></span>${esc(ay)}</div>
      <div class="tk-orta"><span class="tk-gun">${d.getDate()}</span><span class="tk-hg">${esc(hg)}</span></div>
      <div class="tk-alt"><span>${d.getFullYear()}</span><span>${haftaNo(d)}. hafta</span></div>
      <span class="tk-golge"></span><span class="tk-isik"></span>
    </div>
    <div class="tk-arka"></div>
  </div>`;
}

export function mountTakvim(el) {
  if (!el) return null;
  stil();
  let dersAdi = '', zaman = [];
  const kur = (anim = true) => {
    zaman.forEach(clearTimeout); zaman = [];
    const bugun = new Date(); bugun.setHours(12, 0, 0, 0);
    const gunler = Array.from({ length: GERI + 1 }, (_, k) => { const d = new Date(bugun); d.setDate(d.getDate() - (GERI - k)); return d; });
    const uzun = bugun.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' });
    el.innerHTML = `<div class="tk" role="button" tabindex="0" aria-label="Takvim: bugün ${esc(uzun)}. Animasyonu tekrar oynatmak için tıkla">
      <div class="tk-sahne" aria-hidden="true">
        <div class="tk-govde"></div>
        <div class="tk-yigin"><i></i><i></i></div>
        ${gunler.map((d, i) => sayfaHtml(d, i, i === GERI)).join('')}
        <span class="tk-halka" style="left:calc(4% + 22% - .1rem)"></span><span class="tk-halka" style="right:calc(4% + 22% - .1rem)"></span>
        <span class="tk-serit">Bugün</span>
        ${[[-38, -30], [42, -26], [-30, 34], [36, 30], [0, -44]].map(([x, y], k) => `<span class="tk-pirilti" style="left:calc(50% - .27rem);top:45%;--x:${x}px;--y:${y}px;animation-delay:${k * .06}s"></span>`).join('')}
      </div>
      <p class="tk-ders"></p>
    </div>`;
    yazDers();
    const tk = el.querySelector('.tk');
    const sayfalar = [...el.querySelectorAll('.tk-sayfa')];
    if (AZ || !anim) { sayfalar.slice(0, GERI).forEach(s => s.remove()); tk.classList.add('tk-bitti'); return tk; }
    // Yavaş başlar, hızlanır, son yaprakta yavaşlar
    const sure = [900, 620, 430, 380, 470, 760].slice(-GERI);
    let t = 450;
    sayfalar.slice(0, GERI).forEach((s, i) => {
      const d = sure[i], alt = sayfalar[i + 1];
      s.style.animation = `tkCevir ${d}ms cubic-bezier(.5,.02,.3,1) ${t}ms forwards, tkSon ${d}ms linear ${t}ms forwards`;
      if (alt) alt.querySelector('.tk-golge').style.animation = `tkGolge ${d}ms ease-out ${t}ms both`;
      zaman.push(setTimeout(() => s.remove(), t + d + 30));
      t += d - 140;
    });
    zaman.push(setTimeout(() => tk.classList.add('tk-bitti'), t + 140));
    return tk;
  };
  const yazDers = () => {
    const p = el.querySelector('.tk-ders');
    if (p) p.innerHTML = dersAdi ? `Bugün: <b>${esc(dersAdi)}</b>` : 'Bugün ders yok, tekrar zamanı';
  };
  let tk = null, oynadi = false;
  const oynat = () => { tk = kur(); tk.addEventListener('click', oynat); tk.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); oynat(); } }); };
  // Görünür olunca bir kez oynat
  // (giriş kapısı açılana kadar bekler)
  const bekleOynat = () => (document.querySelector('.kp:not(.kp-acik)') ? setTimeout(bekleOynat, 250) : setTimeout(oynat, document.querySelector('.kp') ? 500 : 0));
  kur(false);
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => {
    if (es.some(e => e.isIntersecting) && !oynadi) { oynadi = true; io.disconnect(); bekleOynat(); }
  }, { threshold: .4 }) : null;
  if (io) io.observe(el); else { oynadi = true; bekleOynat(); }
  return {
    ders(ad) { dersAdi = String(ad || '').split('|').slice(-2, -1)[0]?.trim() || String(ad || ''); yazDers(); },
    oynat,
  };
}
