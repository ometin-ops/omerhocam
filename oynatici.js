// Ders videosu oynatıcısı: YouTube IFrame API + video arası sorular + bölüm takibi + izleme yüzdesi.
// Google Drive videoları sade iframe ile oynar (soru, bölüm atlama ve takip yapılamaz).
//
// const p = createLessonPlayer(stageEl, video, {
//   onProgress(pct), onQuiz({ correct, answered, total }), onTime(sec), onReady()
// });
// p.seek(sec), p.time(), p.pause(), p.canControl, p.destroy()

import { parseVideoUrl } from './video.js';
import { icon } from './ikon.js';

const LETTERS = ['A', 'B', 'C', 'D', 'E'];
const FREQ = {
  az: { label: 'Az', count: 2 },
  orta: { label: 'Orta', count: 4 },
  cok: { label: 'Çok', count: Infinity },
};
const FREQ_KEY = 'omerhocam_soru_siklik';

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function injectStyles() {
  if (document.getElementById('oynatici-styles')) return;
  const st = document.createElement('style');
  st.id = 'oynatici-styles';
  st.textContent = `
    .lp-stage.panel-open { aspect-ratio: auto !important; min-height: min(78vh, 620px); }
    .lp-stage { container-type: size; -webkit-tap-highlight-color: transparent; }
    .lp-kutu { position: absolute; inset: 0; margin: auto; width: min(100cqw, 100cqh * 16 / 9); height: min(100cqh, 100cqw * 9 / 16); overflow: hidden; }
    .lp-kirp { position: absolute; left: 0; right: 0; top: -130px; bottom: -130px; pointer-events: none; }
    .lp-kirp iframe { pointer-events: none; }
    .lp-poster { position: absolute; inset: 0; z-index: 2; background: #2D2A4A; transition: opacity .5s ease; }
    .lp-poster img { width: 100%; height: 100%; object-fit: cover; }
    .lp-poster.lp-gitti { opacity: 0; pointer-events: none; }
    .lp-hit { position: absolute; inset: 0; z-index: 3; cursor: pointer; touch-action: manipulation; }
    .lp-gizli .lp-hit { cursor: none; }
    .lp-dalga { position: absolute; top: 0; bottom: 0; width: 38%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .3rem; color: #fff; opacity: 0; pointer-events: none; transition: opacity .25s ease; }
    .lp-dalga b { font-size: .85rem; font-weight: 900; }
    .lp-dalga.sol { left: 0; border-radius: 0 50% 50% 0 / 0 50% 50% 0; background: radial-gradient(circle at 30% 50%, rgba(255,255,255,.22), rgba(255,255,255,.06) 70%); }
    .lp-dalga.sag { right: 0; border-radius: 50% 0 0 50% / 50% 0 0 50%; background: radial-gradient(circle at 70% 50%, rgba(255,255,255,.22), rgba(255,255,255,.06) 70%); }
    .lp-dalga.acik { opacity: 1; }
    .lp-dalga.acik svg { animation: lpPop .35s ease both; }
    .lp-orta { position: absolute; left: 50%; top: 50%; z-index: 4; width: 4.75rem; height: 4.75rem; margin: -2.375rem 0 0 -2.375rem; border-radius: 9999px; display: grid; place-items: center; background: #FFC94D; color: #2D2A4A; box-shadow: 0 14px 34px -8px rgba(0,0,0,.5); transition: transform .2s ease, opacity .2s ease; }
    .lp-orta:hover { transform: scale(1.07); }
    .lp-orta.lp-yok { opacity: 0; pointer-events: none; transform: scale(.8); }
    .lp-durdu .lp-hit { background: rgba(45,42,74,.28); }
    .lp-ui { position: absolute; left: 0; right: 0; bottom: 0; z-index: 5; padding: 2.2rem .9rem .6rem; color: #fff; background: linear-gradient(180deg, transparent, rgba(24,20,48,.82)); transition: opacity .25s ease, transform .25s ease; }
    .lp-gizli .lp-ui { opacity: 0; transform: translateY(8px); pointer-events: none; }
    .lp-bar { position: relative; height: 1.25rem; display: flex; align-items: center; cursor: pointer; touch-action: none; outline: none; }
    .lp-ray { position: relative; flex: 1; height: .4rem; border-radius: 9999px; background: rgba(255,255,255,.25); overflow: hidden; transition: height .15s; }
    .lp-bar:hover .lp-ray, .lp-bar:focus-visible .lp-ray { height: .55rem; }
    .lp-ray i { position: absolute; left: 0; top: 0; bottom: 0; }
    .lp-ray [data-yuklu] { background: rgba(255,255,255,.3); }
    .lp-ray [data-dolu] { background: linear-gradient(90deg, #8B7CF6, #FFC94D); border-radius: 9999px; }
    .lp-ray s { position: absolute; top: 0; bottom: 0; width: 3px; margin-left: -1.5px; background: rgba(24,20,48,.7); }
    .lp-tut { position: absolute; top: 50%; width: 1rem; height: 1rem; margin: -.5rem 0 0 -.5rem; border-radius: 9999px; background: #fff; box-shadow: 0 0 0 4px rgba(255,201,77,.55); pointer-events: none; }
    .lp-ipucu { position: absolute; bottom: 1.6rem; transform: translateX(-50%); padding: .15rem .45rem; border-radius: .5rem; background: rgba(24,20,48,.9); font-size: .72rem; font-weight: 800; opacity: 0; pointer-events: none; white-space: nowrap; }
    .lp-bar:hover .lp-ipucu { opacity: 1; }
    .lp-sira { display: flex; align-items: center; gap: .3rem; margin-top: .35rem; }
    .lp-btn { position: relative; height: 2.5rem; min-width: 2.5rem; padding: 0 .55rem; border-radius: .9rem; display: inline-flex; align-items: center; justify-content: center; color: #fff; transition: background .15s; }
    .lp-btn:hover, .lp-btn:focus-visible { background: rgba(255,255,255,.16); outline: none; }
    .lp-sar b { position: absolute; font-size: .55rem; font-weight: 900; top: 50%; left: 50%; transform: translate(-50%, -42%); }
    .lp-hiz { font-size: .85rem; font-weight: 900; min-width: 3rem; }
    .lp-zaman { margin-left: .35rem; font-size: .82rem; font-weight: 800; font-variant-numeric: tabular-nums; white-space: nowrap; opacity: .95; }
    @media (max-width: 480px) { .lp-ui { padding: 1.6rem .4rem .35rem; } .lp-btn { height: 2.25rem; min-width: 2.25rem; padding: 0 .4rem; } .lp-zaman { font-size: .72rem; margin-left: .15rem; } .lp-orta { width: 3.6rem; height: 3.6rem; margin: -1.8rem 0 0 -1.8rem; top: 40%; } }
    .lp-stage:fullscreen { border-radius: 0; background: #000; }
    .lp-stage.lp-sahte-tam { position: fixed !important; inset: 0; z-index: 1000; border-radius: 0 !important; aspect-ratio: auto !important; background: #000; }
    html.lp-kilit, html.lp-kilit body { overflow: hidden; }
    @keyframes lpIn { from { opacity: 0; transform: translateY(12px) scale(.98); } to { opacity: 1; transform: none; } }
    .lp-in { animation: lpIn .35s cubic-bezier(.16,1,.3,1) both; }
    @keyframes lpPop { 0% { transform: scale(.6); opacity: 0; } 70% { transform: scale(1.08); } 100% { transform: scale(1); opacity: 1; } }
    .lp-pop { animation: lpPop .4s cubic-bezier(.34,1.56,.64,1) both; }
    .lp-opt { width: 100%; text-align: left; display: flex; align-items: center; gap: .75rem; padding: .8rem 1rem; border-radius: 1rem;
      background: rgba(255,255,255,.08); border: 2px solid rgba(255,255,255,.12); color: #fff; font-weight: 700; transition: all .15s; }
    .lp-opt:not(:disabled):hover { background: rgba(255,255,255,.14); border-color: #FFC94D; }
    .lp-opt .lp-letter { width: 2rem; height: 2rem; flex-shrink: 0; border-radius: .7rem; display: flex; align-items: center; justify-content: center; background: rgba(255,255,255,.12); font-weight: 900; }
    .lp-opt.is-correct { background: rgba(16,185,129,.22); border-color: #34d399; }
    .lp-opt.is-correct .lp-letter { background: #10b981; color: #fff; }
    .lp-opt.is-wrong { background: rgba(239,68,68,.2); border-color: #f87171; }
    .lp-opt.is-wrong .lp-letter { background: #ef4444; color: #fff; }
    .lp-opt:disabled { cursor: default; }
    .lp-freq { padding: .9rem 1rem; border-radius: 1.1rem; border: 2px solid rgba(255,255,255,.15); background: rgba(255,255,255,.06); color: #fff; text-align: left; transition: all .15s; }
    .lp-freq:hover { border-color: rgba(255,201,77,.7); }
    .lp-freq.is-on { border-color: #FFC94D; background: rgba(255,201,77,.14); }
  `;
  document.head.appendChild(st);
}

let apiPromise = null;
function loadYouTubeApi() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if (prev) prev(); resolve(window.YT); };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => { apiPromise = null; reject(new Error('YouTube oynatıcısı yüklenemedi.')); };
    document.head.appendChild(s);
  });
  return apiPromise;
}

export function pickQuestions(qs, freqKey) {
  const n = Math.min(FREQ[freqKey]?.count ?? 4, qs.length);
  if (qs.every(q => typeof q.zaman === 'number')) qs = [...qs].sort((a, b) => a.zaman - b.zaman);
  if (n >= qs.length) return [...qs];
  return Array.from({ length: n }, (_, i) => qs[Math.floor(i * qs.length / n)]);
}

export function createLessonPlayer(stage, video, cb = {}) {
  injectStyles();
  stage.classList.add('lp-stage');
  stage.innerHTML = `
    <div data-host class="absolute inset-0"></div>
    <div data-freq class="hidden absolute inset-0 overflow-y-auto bg-[#2D2A4A]/92 backdrop-blur-sm text-white z-10"></div>
    <div data-quiz class="hidden absolute inset-0 overflow-y-auto bg-[#2D2A4A] text-white z-10"></div>`;
  const host = stage.querySelector('[data-host]');
  const freqEl = stage.querySelector('[data-freq]');
  const quizEl = stage.querySelector('[data-quiz]');
  const p = parseVideoUrl(video.url);
  const questions = video.sorular || [];

  let player = null;
  let timer = null;
  let destroyed = false;
  let session = null;
  let furthest = 0;   // videoda ulaşılan en ileri an (ileri sarınca da sayılır)
  let lastPct = -1;
  let pendingStart = 0;
  const api = { canControl: p?.kind === 'youtube', seek, time, pause, destroy, startWithoutQuestions };

  function showPanel(el, html) {
    el.innerHTML = html;
    el.classList.remove('hidden');
    stage.classList.add('panel-open');
    el.scrollTop = 0;
  }
  function hidePanels() {
    freqEl.classList.add('hidden');
    quizEl.classList.add('hidden');
    stage.classList.remove('panel-open');
  }

  if (!p) {
    host.innerHTML = '<div class="absolute inset-0 flex items-center justify-center text-white/80 font-bold p-6 text-center">Bu videonun bağlantısı açılamadı.</div>';
    return api;
  }
  if (p.kind !== 'youtube') {
    host.innerHTML = `<iframe class="absolute inset-0 w-full h-full" src="${esc(p.embed.replace('autoplay=1', 'autoplay=0'))}" title="Ders videosu" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    return api;
  }

  // Kapak + başlat
  host.innerHTML = `
    <button type="button" data-start-cover class="group absolute inset-0 w-full h-full">
      <img src="${esc(p.thumbHq || p.thumb)}" alt="" class="absolute inset-0 w-full h-full object-cover">
      <span class="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></span>
      <span class="absolute inset-0 m-auto w-20 h-20 rounded-full bg-[#FFC94D] text-[#2D2A4A] flex items-center justify-center shadow-2xl transition-transform group-hover:scale-110" aria-hidden="true">
        ${icon('play', 'w-9 h-9 ml-1', 2.5)}
      </span>
      <span class="sr-only">Videoyu başlat</span>
    </button>`;
  host.querySelector('[data-start-cover]').addEventListener('click', () => {
    if (questions.length) askFrequency();
    else start(null);
  });

  function askFrequency() {
    let choice = localStorage.getItem(FREQ_KEY) || video.siklik || 'orta';
    if (!FREQ[choice]) choice = 'orta';
    const btn = (key, sub) => `
      <button type="button" data-f="${key}" class="lp-freq ${choice === key ? 'is-on' : ''}" aria-pressed="${choice === key}">
        <span class="block font-black text-lg">${FREQ[key].label}</span>
        <span class="block text-xs font-semibold text-white/70 mt-0.5">${sub}</span>
      </button>`;
    showPanel(freqEl, `
      <div class="min-h-full flex items-center justify-center p-5 sm:p-8">
        <div class="w-full max-w-lg lp-in">
          <p style="font-family:Caveat,cursive" class="text-[#FFC94D] text-3xl leading-none">Video arası sorular</p>
          <p class="text-white/85 font-semibold mt-2 text-sm">Bu videoda ${questions.length} soru var. İzlerken video durur, soruyu cevaplarsın, sonra çözümü görürsün. Ne sıklıkla soru gelsin?</p>
          <div class="grid grid-cols-3 gap-2.5 mt-5">
            ${btn('az', `${Math.min(2, questions.length)} soru`)}
            ${btn('orta', `${Math.min(4, questions.length)} soru`)}
            ${btn('cok', `${questions.length} soru`)}
          </div>
          <div class="flex flex-col sm:flex-row gap-2.5 mt-5">
            <button type="button" data-go class="flex-1 bg-[#FFC94D] text-[#2D2A4A] py-3.5 rounded-2xl font-black shadow-md hover:brightness-95 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2">${icon('play', 'w-5 h-5', 2.5)} Başla</button>
            <button type="button" data-skip class="px-5 py-3.5 rounded-2xl font-bold text-white/80 hover:bg-white/10">Sorusuz izle</button>
          </div>
        </div>
      </div>`);
    freqEl.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => {
      choice = b.dataset.f;
      freqEl.querySelectorAll('[data-f]').forEach(x => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on); });
    }));
    freqEl.querySelector('[data-go]').addEventListener('click', () => { localStorage.setItem(FREQ_KEY, choice); hidePanels(); start(choice); });
    freqEl.querySelector('[data-skip]').addEventListener('click', () => { hidePanels(); start(null); });
  }

  // Altyazı hiçbir zaman gösterilmez. YouTube altyazı modülünü yüklediği anda onApiChange olayı gelir;
  // modül orada hemen kaldırılır. Ek güvenlik için oynatma başlarken/sararken ve her tick'te de kapatılır.
  function ccKapat() { try { player.setOption?.('captions', 'track', {}); player.unloadModule?.('captions'); player.unloadModule?.('cc'); } catch {} }
  function ccResume() { ccKapat(); setTimeout(ccKapat, 120); setTimeout(ccKapat, 600); }
  function ccKontrol() { ccKapat(); }

  // ------------------------------------------------------------------
  // Site tasarımında oynatıcı kontrolleri. YouTube'un kendi arayüzü (başlık, logo, "Diğer videolar")
  // kırpılarak gizlenir, iframe'e tıklanamaz; tüm kontrol bu katmandan yapılır.
  // ------------------------------------------------------------------
  const SVG = {
    play: '<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.6-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor" stroke="none"/>',
    pause: '<rect x="6" y="5" width="4.2" height="14" rx="1.3" fill="currentColor" stroke="none"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.3" fill="currentColor" stroke="none"/>',
    geri: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>',
    ileri: '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/>',
    ses: '<path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>',
    sessiz: '<path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/>',
    tam: '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
    kucuk: '<path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/>',
  };
  const svg = (k, c = 'w-5 h-5') => `<svg class="${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SVG[k]}</svg>`;
  const HIZLAR = [1, 1.25, 1.5, 1.75, 2, 0.75];
  let ui = null;

  function kurUI() {
    const bolumler = (video.bolumler || []).filter(c => typeof c.zaman === 'number');
    host.insertAdjacentHTML('beforeend', `
      <div data-poster class="lp-poster"><img src="${esc(p.thumbHq || p.thumb)}" alt=""></div>
      <div data-hit class="lp-hit" aria-hidden="true">
        <span class="lp-dalga sol" data-dalga="-1">${svg('geri', 'w-7 h-7')}<b>5 sn</b></span>
        <span class="lp-dalga sag" data-dalga="1">${svg('ileri', 'w-7 h-7')}<b>5 sn</b></span>
      </div>
      <button type="button" data-orta class="lp-orta" aria-label="Oynat">${svg('play', 'w-9 h-9 ml-1')}</button>
      <div data-ui class="lp-ui">
        <div data-bar class="lp-bar" role="slider" tabindex="0" aria-label="Video zamanı" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
          <div class="lp-ray"><i data-yuklu></i><i data-dolu></i>${bolumler.map(c => `<s data-bz="${c.zaman}"></s>`).join('')}</div>
          <span data-tut class="lp-tut"></span>
          <span data-ipucu class="lp-ipucu"></span>
        </div>
        <div class="lp-sira">
          <button type="button" data-k="oynat" class="lp-btn" aria-label="Oynat / durdur">${svg('play')}</button>
          <button type="button" data-k="geri" class="lp-btn lp-sar" aria-label="5 saniye geri">${svg('geri')}<b>5</b></button>
          <button type="button" data-k="ileri" class="lp-btn lp-sar" aria-label="5 saniye ileri">${svg('ileri')}<b>5</b></button>
          <span data-zaman class="lp-zaman">0:00 / 0:00</span>
          <span class="flex-1"></span>
          <button type="button" data-k="hiz" class="lp-btn lp-hiz" aria-label="Oynatma hızı">1x</button>
          <button type="button" data-k="ses" class="lp-btn" aria-label="Sesi aç / kapat">${svg('ses')}</button>
          <button type="button" data-k="tam" class="lp-btn" aria-label="Tam ekran">${svg('tam')}</button>
        </div>
      </div>`);
    const $ = s => host.querySelector(s);
    ui = { poster: $('[data-poster]'), hit: $('[data-hit]'), orta: $('[data-orta]'), bar: $('[data-bar]'), dolu: $('[data-dolu]'), yuklu: $('[data-yuklu]'),
      tut: $('[data-tut]'), ipucu: $('[data-ipucu]'), zaman: $('[data-zaman]'), oynat: $('[data-k="oynat"]'), hiz: $('[data-k="hiz"]'), ses: $('[data-k="ses"]'), tam: $('[data-k="tam"]'),
      hizI: 0, gizleT: null, surukle: null, posterAcik: true };

    ui.oynat.addEventListener('click', () => { oynatDurdur(); goster(); });
    ui.orta.addEventListener('click', () => { oynatDurdur(); goster(); });
    $('[data-k="geri"]').addEventListener('click', () => { sar(-5); goster(); });
    $('[data-k="ileri"]').addEventListener('click', () => { sar(5); goster(); });
    ui.hiz.addEventListener('click', () => {
      ui.hizI = (ui.hizI + 1) % HIZLAR.length;
      try { player.setPlaybackRate(HIZLAR[ui.hizI]); } catch {}
      ui.hiz.textContent = `${HIZLAR[ui.hizI]}x`.replace('.', ',');
      goster();
    });
    ui.ses.addEventListener('click', () => {
      try { player.isMuted() ? player.unMute() : player.mute(); } catch {}
      setTimeout(guncelle, 60); goster();
    });
    ui.tam.addEventListener('click', tamEkran);
    document.addEventListener('fullscreenchange', guncelle);
    document.addEventListener('webkitfullscreenchange', guncelle);

    // İlerleme çubuğu: tıkla / sürükle
    const oran = e => { const r = ui.bar.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
    ui.bar.addEventListener('pointerdown', e => { ui.surukle = oran(e); ui.bar.setPointerCapture(e.pointerId); cizBar(); goster(); });
    ui.bar.addEventListener('pointermove', e => {
      const d = player?.getDuration?.() || 0, o = oran(e);
      ui.ipucu.textContent = fmtTime(o * d); ui.ipucu.style.left = `${o * 100}%`;
      if (ui.surukle !== null) { ui.surukle = o; cizBar(); }
    });
    ui.bar.addEventListener('pointerup', () => {
      if (ui.surukle === null) return;
      const d = player?.getDuration?.() || 0;
      try { player.seekTo(ui.surukle * d, true); } catch {}
      ui.surukle = null; ccResume(); setTimeout(guncelle, 80);
    });
    ui.bar.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); sar(e.key === 'ArrowLeft' ? -5 : 5); } });

    // Videoya dokunma: tek dokunuş oynat/durdur (fare) ya da kontrolleri göster (dokunmatik),
    // sağ/sol yarıya çift dokunuş 5 sn ileri/geri; seri dokunuşlar her seferinde 5 sn daha sarar.
    let sonDok = 0, sonTaraf = 0, tekT = null, seri = 0;
    ui.hit.addEventListener('pointerup', e => {
      const r = ui.hit.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const taraf = x < 0.4 ? -1 : x > 0.6 ? 1 : 0;
      const simdi = performance.now();
      const dokunmatik = e.pointerType !== 'mouse';
      if (taraf && taraf === sonTaraf && simdi - sonDok < (seri ? 650 : 320)) {
        clearTimeout(tekT); tekT = null;
        seri++; sar(taraf * 5); dalga(taraf, seri);
        sonDok = simdi; return;
      }
      seri = 0; sonDok = simdi; sonTaraf = taraf;
      clearTimeout(tekT);
      tekT = setTimeout(() => {
        tekT = null;
        if (dokunmatik && !host.classList.contains('lp-gizli') && oynuyor()) { host.classList.add('lp-gizli'); return; }
        if (dokunmatik) { goster(); if (!oynuyor()) oynatDurdur(); return; }
        oynatDurdur(); goster();
      }, 300);
    });
    ui.hit.addEventListener('dblclick', e => e.preventDefault());
    host.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') goster(); });
    host.addEventListener('mouseleave', () => { if (oynuyor()) host.classList.add('lp-gizli'); });

    clearInterval(ui.t); ui.t = setInterval(guncelle, 250);
    guncelle(); goster();
  }

  function oynuyor() { try { const s = player.getPlayerState(); return s === 1 || s === 3; } catch { return false; } }
  function oynatDurdur() {
    if (!player) return;
    try { if (player.getPlayerState() === 1) player.pauseVideo(); else { player.playVideo(); ccResume(); } } catch {}
    setTimeout(guncelle, 60);
  }
  function sar(d) {
    if (!player?.getCurrentTime) return;
    const sure = player.getDuration?.() || 0;
    const t = Math.min(Math.max(0, player.getCurrentTime() + d), sure ? sure - 0.5 : Infinity);
    try { player.seekTo(t, true); } catch {}
    ccResume(); setTimeout(guncelle, 60);
  }
  function dalga(taraf, n) {
    const el = host.querySelector(`[data-dalga="${taraf}"]`); if (!el) return;
    el.querySelector('b').textContent = `${n * 5} sn`;
    el.classList.remove('acik'); void el.offsetWidth; el.classList.add('acik');
    clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('acik'), 700);
  }
  function goster() {
    host.classList.remove('lp-gizli');
    clearTimeout(ui?.gizleT);
    if (ui) ui.gizleT = setTimeout(() => { if (oynuyor() && ui.surukle === null) host.classList.add('lp-gizli'); }, 2600);
  }
  function tamMi() { return !!(document.fullscreenElement || document.webkitFullscreenElement) || stage.classList.contains('lp-sahte-tam'); }
  function tamEkran() {
    if (tamMi()) {
      if (stage.classList.contains('lp-sahte-tam')) { stage.classList.remove('lp-sahte-tam'); document.documentElement.classList.remove('lp-kilit'); }
      else (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
    } else if (stage.requestFullscreen || stage.webkitRequestFullscreen) {
      Promise.resolve((stage.requestFullscreen || stage.webkitRequestFullscreen).call(stage)).catch(() => { stage.classList.add('lp-sahte-tam'); document.documentElement.classList.add('lp-kilit'); });
    } else { stage.classList.add('lp-sahte-tam'); document.documentElement.classList.add('lp-kilit'); }
    setTimeout(guncelle, 120); goster();
  }
  function cizBar() {
    const d = player?.getDuration?.() || 0;
    const o = ui.surukle ?? (d ? (player.getCurrentTime() || 0) / d : 0);
    ui.dolu.style.width = `${o * 100}%`; ui.tut.style.left = `${o * 100}%`;
    ui.bar.setAttribute('aria-valuenow', String(Math.round(o * 100)));
    if (d) ui.zaman.textContent = `${fmtTime(ui.surukle !== null ? o * d : player.getCurrentTime())} / ${fmtTime(d)}`;
  }
  function guncelle() {
    if (!ui || !player?.getPlayerState) return;
    let st; try { st = player.getPlayerState(); } catch { return; }
    const oyn = st === 1 || st === 3;
    ui.oynat.innerHTML = svg(oyn ? 'pause' : 'play');
    ui.orta.classList.toggle('lp-yok', oyn);
    host.classList.toggle('lp-durdu', !oyn);
    if (!oyn) host.classList.remove('lp-gizli');
    try { ui.ses.innerHTML = svg(player.isMuted() ? 'sessiz' : 'ses'); } catch {}
    ui.tam.innerHTML = svg(tamMi() ? 'kucuk' : 'tam');
    try { ui.yuklu.style.width = `${(player.getVideoLoadedFraction() || 0) * 100}%`; } catch {}
    const d = player.getDuration?.() || 0;
    if (d) host.querySelectorAll('[data-bz]').forEach(s => { s.style.left = `${Number(s.dataset.bz) / d * 100}%`; });
    cizBar();
    // Kapak: video ilk kez akmaya başladıktan kısa süre sonra kalkar (altyazı/başlık parlaması görünmesin)
    if (ui.posterAcik && st === 1) {
      ui.posterAcik = false;
      setTimeout(() => { ccKapat(); ui.poster.classList.add('lp-gitti'); }, 900);
    }
    if (st === 0) { ui.poster.classList.remove('lp-gitti'); ui.posterAcik = true; }
  }
  // Klavye: ← → 5 sn, boşluk / K oynat-durdur, F tam ekran, M ses
  function klavye(e) {
    if (!player || !ui || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (!quizEl.classList.contains('hidden') || !freqEl.classList.contains('hidden')) return;
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'arrowright') { e.preventDefault(); const y = k === 'arrowleft' ? -1 : 1; sar(y * 5); dalga(y, 1); goster(); }
    else if (k === ' ' || k === 'k') { if (t?.tagName === 'BUTTON' && k === ' ' && !host.contains(t)) return; e.preventDefault(); oynatDurdur(); goster(); }
    else if (k === 'f') { e.preventDefault(); tamEkran(); }
    else if (k === 'm') { e.preventDefault(); ui.ses.click(); }
  }
  document.addEventListener('keydown', klavye);

  function startWithoutQuestions(atSec) { if (!player) { hidePanels(); start(null, atSec); } else seek(atSec); }

  async function start(freqKey, atSec) {
    session = freqKey ? { picks: pickQuestions(questions, freqKey), stops: null, asked: new Set(), correct: 0, answered: 0 } : null;
    host.innerHTML = '<div class="lp-kutu"><div class="lp-kirp"><div data-yt></div></div></div><p data-loading class="absolute inset-0 z-[6] flex items-center justify-center text-white/80 font-bold text-sm pointer-events-none">Video yükleniyor...</p>';
    let YT;
    try { YT = await loadYouTubeApi(); }
    catch {
      host.innerHTML = `<iframe class="absolute inset-0 w-full h-full" src="${esc(p.embed)}" title="Ders videosu" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
      api.canControl = false;
      return;
    }
    if (destroyed) return;
    player = new YT.Player(host.querySelector('[data-yt]'), {
      host: 'https://www.youtube-nocookie.com',
      videoId: p.id,
      width: '100%', height: '100%',
      playerVars: { autoplay: 1, controls: 0, disablekb: 1, fs: 0, rel: 0, modestbranding: 1, playsinline: 1, cc_load_policy: 0, iv_load_policy: 3, cc_lang_pref: 'xx', hl: 'tr', start: Math.floor(atSec ?? pendingStart ?? 0) },
      events: {
        onReady: e => {
          host.querySelector('[data-loading]')?.remove();
          e.target.getIframe().classList.add('absolute', 'inset-0', 'w-full', 'h-full');
          e.target.getIframe().setAttribute('tabindex', '-1');
          ccKapat();
          kurUI();
          e.target.playVideo();
          ccResume();
          cb.onReady?.();
        },
        onApiChange: () => ccKapat(),
        onStateChange: e => {
          guncelle();
          if (e.data === YT.PlayerState.PLAYING || e.data === YT.PlayerState.BUFFERING) ccResume();
          if (e.data === YT.PlayerState.ENDED) {
            reportProgress(true);
            if (session?.answered) showSummary();
            cb.onEnded?.();
          }
        },
      },
    });
    api._player = player;
    timer = setInterval(tick, 500);
  }

  function tick() {
    if (!player?.getCurrentTime || destroyed) return;
    ccKontrol();
    const t = player.getCurrentTime();
    const d = player.getDuration?.() || 0;
    cb.onTime?.(t, d);
    const playing = player.getPlayerState?.() === 1;
    if (playing && d > 0) {
      if (t > furthest) furthest = t;
      reportProgress(false);
    }
    if (!session) return;
    if (!session.stops && d > 0) {
      const n = session.picks.length;
      const st = Math.min(20, d * 0.1), en = Math.max(st + 1, d - 10);
      session.stops = session.picks.map((q, i) => (typeof q.zaman === 'number' && q.zaman > 0 && q.zaman < d - 1) ? q.zaman : st + (en - st) * (i + 1) / (n + 1));
    }
    if (!session.stops || !quizEl.classList.contains('hidden') || !playing) return;
    const idx = session.stops.findIndex((s, i) => t >= s && !session.asked.has(i));
    if (idx !== -1) ask(idx);
  }

  function reportProgress(ended) {
    const d = player?.getDuration?.() || 0;
    if (!d) return;
    const pct = ended ? 100 : Math.min(100, Math.round(furthest / d * 100));
    if (pct !== lastPct && (pct - lastPct >= 5 || pct === 100 || lastPct < 0)) {
      lastPct = pct;
      cb.onProgress?.(pct);
    }
  }

  function ask(i) {
    session.asked.add(i);
    try { player.pauseVideo(); } catch {}
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    const q = session.picks[i];
    const total = session.picks.length;
    const dots = session.picks.map((_, k) => `<span class="h-1.5 flex-1 rounded-full ${k < i ? 'bg-[#FFC94D]' : k === i ? 'bg-white' : 'bg-white/20'}"></span>`).join('');
    showPanel(quizEl, `
      <div class="min-h-full flex items-center justify-center p-5 sm:p-8">
        <div class="w-full max-w-2xl lp-in">
          <div class="flex items-center gap-3 mb-4">
            <span class="shrink-0 text-xs font-extrabold uppercase tracking-wide text-[#FFC94D]">Soru ${i + 1} / ${total}</span>
            <div class="flex-1 flex gap-1" aria-hidden="true">${dots}</div>
          </div>
          <p class="text-lg sm:text-xl font-extrabold leading-snug whitespace-pre-wrap" data-qtext>${esc(q.soru)}</p>
          <div class="mt-5 space-y-2.5">
            ${q.secenekler.map((s, j) => `<button type="button" class="lp-opt" data-o="${j}"><span class="lp-letter">${LETTERS[j]}</span><span class="flex-1 min-w-0 whitespace-pre-wrap">${esc(s)}</span></button>`).join('')}
          </div>
          <div data-res class="hidden mt-5"></div>
        </div>
      </div>`);
    quizEl.querySelectorAll('[data-o]').forEach(b => b.addEventListener('click', () => answer(i, Number(b.dataset.o))));
    quizEl.querySelector('[data-o]')?.focus();
  }

  function answer(i, chosen) {
    const q = session.picks[i];
    const ok = chosen === q.dogru;
    session.answered++;
    if (ok) session.correct++;
    quizEl.querySelectorAll('[data-o]').forEach(b => {
      const j = Number(b.dataset.o);
      b.disabled = true;
      if (j === q.dogru) b.classList.add('is-correct');
      else if (j === chosen) b.classList.add('is-wrong');
      else b.classList.add('opacity-50');
    });
    const last = session.asked.size === session.picks.length;
    const res = quizEl.querySelector('[data-res]');
    res.innerHTML = `
      <div class="lp-pop inline-flex items-center gap-2 px-4 py-2 rounded-full font-black ${ok ? 'bg-emerald-500' : 'bg-red-500'} text-white">
        ${ok ? `${icon('check-circle', 'w-5 h-5', 2.5)} Doğru! Harikasın` : `${icon('circle-alert', 'w-5 h-5', 2.5)} Yanlış. Doğru cevap: ${LETTERS[q.dogru]}`}
      </div>
      ${q.cozum ? `<div class="mt-4 rounded-2xl bg-white/10 border border-white/15 p-4"><p class="text-xs font-extrabold uppercase tracking-wide text-[#FFC94D] mb-1.5">Çözüm</p><p class="text-white/90 font-medium whitespace-pre-wrap leading-relaxed">${esc(q.cozum)}</p></div>` : ''}
      <button type="button" data-cont class="mt-5 w-full sm:w-auto bg-[#FFC94D] text-[#2D2A4A] px-7 py-3.5 rounded-2xl font-black shadow-md hover:brightness-95 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2">${icon('play', 'w-5 h-5', 2.5)} ${last ? 'Videoyu bitir' : 'Videoya devam et'}</button>`;
    res.classList.remove('hidden');
    const cont = res.querySelector('[data-cont]');
    cont.addEventListener('click', () => { hidePanels(); try { player.playVideo(); ccResume(); } catch {} });
    cont.focus({ preventScroll: true });
    res.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    cb.onQuiz?.({ correct: session.correct, answered: session.answered, total: session.picks.length });
  }

  function showSummary() {
    const { correct, picks } = session;
    const pct = Math.round(correct / picks.length * 100);
    const msg = pct === 100 ? 'Mükemmel! Hepsini bildin.' : pct >= 70 ? 'Çok iyi gidiyorsun!' : pct >= 40 ? 'Fena değil, yanlış yaptıklarını tekrar et.' : 'Bu konuyu bir kez daha izlemekte fayda var.';
    showPanel(quizEl, `
      <div class="min-h-full flex items-center justify-center p-6">
        <div class="text-center lp-in">
          <span class="mx-auto mb-3 w-14 h-14 rounded-2xl bg-[#FFC94D] text-[#2D2A4A] flex items-center justify-center">${icon('trophy', 'w-7 h-7')}</span>
          <p style="font-family:Caveat,cursive" class="text-[#FFC94D] text-4xl leading-none">Video bitti!</p>
          <p class="lp-pop text-6xl font-black mt-4 tabular-nums">${correct}<span class="text-white/50">/${picks.length}</span></p>
          <p class="text-white/85 font-bold mt-2">${msg}</p>
          <button type="button" data-ok class="mt-6 px-6 py-3 rounded-2xl font-black bg-[#FFC94D] text-[#2D2A4A]">Tamam</button>
        </div>
      </div>`);
    quizEl.querySelector('[data-ok]').addEventListener('click', hidePanels);
  }

  function seek(sec) {
    if (!player) {
      pendingStart = sec;
      if (questions.length && freqEl.classList.contains('hidden')) askFrequency();
      else if (!questions.length) start(null, sec);
      return;
    }
    try { player.seekTo(sec, true); player.playVideo(); ccResume(); } catch {}
  }
  function time() { try { return player?.getCurrentTime?.() || 0; } catch { return 0; } }
  function pause() { try { player?.pauseVideo?.(); } catch {} }
  function destroy() {
    destroyed = true;
    clearInterval(timer);
    clearInterval(ui?.t);
    document.removeEventListener('keydown', klavye);
    try { player?.destroy(); } catch {}
    stage.innerHTML = '';
  }

  return api;
}

export function fmtTime(sec) {
  if (sec === null || sec === undefined || Number.isNaN(sec)) return '';
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}
