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
    .lp-cc { position: absolute; top: .7rem; right: .7rem; z-index: 6; display: inline-flex; align-items: center; gap: .35rem; padding: .4rem .7rem; border-radius: 9999px; background: rgba(45,42,74,.78); color: #fff; font: 800 .72rem 'Plus Jakarta Sans', sans-serif; backdrop-filter: blur(4px); transition: background .15s, opacity .2s; opacity: .85; }
    .lp-cc:hover { opacity: 1; background: rgba(45,42,74,.92); }
    .lp-cc[aria-pressed="true"] { background: #FFC94D; color: #2D2A4A; }
    .lp-stage.panel-open .lp-cc { display: none; }
    .lp-stage.panel-open { aspect-ratio: auto !important; min-height: min(78vh, 620px); }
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
const CC_KEY = 'omerhocam-altyazi-kapali';
const ccKapali = () => localStorage.getItem(CC_KEY) !== '0'; // varsayılan: kapalı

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
      <img src="${esc(p.thumb)}" alt="" class="absolute inset-0 w-full h-full object-cover">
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

  // Altyazı: YouTube'un kendi CC düğmesi video soru sonrası devam edince ya da sarınca altyazıyı geri açabiliyor
  // ve kapanıp açıldığını bize haber vermiyor. Bu yüzden altyazıyı kendi düğmemizle yönetiyoruz:
  // kapalıyken her saniye kapalı tutulur (varsayılan kapalı), açıkken Türkçe altyazı yüklenir.
  let ccSay = 0;
  function ccKapat() { try { player.setOption?.('captions', 'track', {}); player.unloadModule?.('captions'); player.unloadModule?.('cc'); } catch {} }
  function ccAc() { try { player.loadModule?.('captions'); player.setOption?.('captions', 'track', { languageCode: 'tr' }); } catch {} }
  function ccResume() { if (ccKapali()) { setTimeout(ccKapat, 250); setTimeout(ccKapat, 1200); } else setTimeout(ccAc, 400); }
  function ccKontrol() { if (ccKapali() && ++ccSay % 2 === 0) ccKapat(); }
  function ccDugme() {
    let b = stage.querySelector('[data-cc]');
    if (!b) {
      stage.insertAdjacentHTML('beforeend', `<button type="button" data-cc class="lp-cc"></button>`);
      b = stage.querySelector('[data-cc]');
      b.addEventListener('click', () => {
        localStorage.setItem(CC_KEY, ccKapali() ? '0' : '1');
        if (ccKapali()) ccKapat(); else ccAc();
        ccDugme();
      });
    }
    const off = ccKapali();
    b.setAttribute('aria-pressed', String(!off));
    b.title = off ? 'Altyazıyı aç' : 'Altyazıyı kapat';
    b.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 10.5a2 2 0 1 0 0 3M17 10.5a2 2 0 1 0 0 3"/>${off ? '<path d="M3 3l18 18"/>' : ''}</svg><span>Altyazı ${off ? 'kapalı' : 'açık'}</span>`;
  }

  function startWithoutQuestions(atSec) { if (!player) { hidePanels(); start(null, atSec); } else seek(atSec); }

  async function start(freqKey, atSec) {
    session = freqKey ? { picks: pickQuestions(questions, freqKey), stops: null, asked: new Set(), correct: 0, answered: 0 } : null;
    host.innerHTML = '<div data-yt class="absolute inset-0"></div><p data-loading class="absolute inset-0 flex items-center justify-center text-white/70 font-bold text-sm">Video yükleniyor...</p>';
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
      playerVars: { autoplay: 1, rel: 0, modestbranding: 1, playsinline: 1, cc_load_policy: ccKapali() ? 0 : 1, cc_lang_pref: 'tr', start: Math.floor(atSec ?? pendingStart ?? 0) },
      events: {
        onReady: e => {
          host.querySelector('[data-loading]')?.remove();
          e.target.getIframe().classList.add('absolute', 'inset-0', 'w-full', 'h-full');
          e.target.playVideo();
          ccDugme();
          ccResume();
          cb.onReady?.();
        },
        onStateChange: e => {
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
