// Öğrenci paneli > Oyunlar: Halat Çekme ve Mendil Kapmaca (mendil.js).
// İki takım (1'e 1'den 6'ya 6'ya kadar) aynı anda soru çözer; her doğru cevap halatı kendi takımına çeker.
// Eksik yerler "sanal yarışmacı" ile dolar. Sanal yarışmacıların cevap zamanları odanın tohumundan (seed)
// üretildiği için her ekranda aynı sonuç görünür; ayrı bir sunucu gerekmez.
// Sorular öğrencinin sınıfında bugüne kadar işlenen konulardan gelir (halat-sorular.js).
//
// Firestore:
//  halat_odalar/{oda}        = { durum: 'bekliyor'|'oyun'|'bitti', kurucu, olusturma, seed, sure, baslangic, takimBoyu, botlar, kazanan }
//  halat_oyuncular/{oda_uid} = { oda, uid, ad, avatar, takim: 'A'|'B', dogru, yanlis, guncel }
// Gizlilik: sadece ad + soyadın baş harfi yazılır.
import { ypGunluk } from './puan.js';
import { collection, doc, addDoc, setDoc, updateDoc, deleteDoc, getDocs, onSnapshot, query, where } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js";
import { icon } from './ikon.js';
import { AW, AH, GROUND, ZONE, SC, HEAD, ROPE_Y, TEAM, posOf, hash, arenaBack, rigSvg, faceBadge, SAHNE_CSS } from './halat-sahne.js';
import { konuHavuzu, soruUret } from './halat-sorular.js';
import { mountMendil, mendilKartSvg } from './mendil.js';

const SURE = 90;            // saniye
const HEDEF = 6;            // takım başına ortalama bu kadar net doğru farkı = kurdele bölgeye girer
const LOBI_MS = 25000;
const GERI_SAYIM = 4000;
const MAX_TAKIM = 6;
const CANLI_MS = 25000;
const BOT_ADLAR = ['Ece', 'Kaan', 'Defne', 'Arda', 'Zeynep', 'Emir', 'Nehir', 'Ali', 'Mira', 'Efe', 'Lina', 'Can'];

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const kisaAd = name => { const p = String(name || '').trim().split(/\s+/).filter(Boolean); if (!p.length) return 'Öğrenci'; return p.length > 1 ? `${p[0]} ${p[p.length - 1][0].toLocaleUpperCase('tr-TR')}.` : p[0]; };

// Sanal yarışmacının cevap takvimi: [zaman(ms), doğru mu]
function botPlan(seed, i) {
  const R = rng(seed * 31 + i * 977 + 7);
  const isabet = .66 + R() * .14;
  const plan = [];
  let t = 1500 + R() * 1800;
  while (t < SURE * 1000) { plan.push([t, R() < isabet]); t += 2800 + R() * 3000; }
  return plan;
}

// ------------------------------------------------------------------
// Ses (WebAudio ile üretilir, dosya yok). Kapatılabilir.
// ------------------------------------------------------------------
const Ses = {
  on: localStorage.getItem('hl-ses') !== '0',
  ctx: null,
  tone(f, dur = .12, type = 'triangle', vol = .1, to = 0, delay = 0) {
    if (!this.on) return;
    try {
      this.ctx ||= new (window.AudioContext || window.webkitAudioContext)();
      const c = this.ctx, t = c.currentTime + delay;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + .02);
    } catch { /* ses yoksa sessiz devam */ }
  },
  dogru() { this.tone(660, .1); this.tone(990, .16, 'triangle', .1, 0, .07); },
  yanlis() { this.tone(200, .25, 'sawtooth', .07, 110); },
  bip(son) { this.tone(son ? 880 : 520, son ? .3 : .12, 'square', .06); },
  duduk() { this.tone(2200, .35, 'triangle', .1, 1900); this.tone(2200, .25, 'triangle', .08, 2000, .4); },
  cek() { this.tone(240, .07, 'triangle', .04, 180); },
  kazandi() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, .22, 'triangle', .1, 0, i * .11)); },
  kaybetti() { [392, 330, 262].forEach((f, i) => this.tone(f, .28, 'triangle', .08, 0, i * .16)); },
};

// ------------------------------------------------------------------
// Stil
// ------------------------------------------------------------------
function injectStyles() {
  if (document.getElementById('hl-styles')) return;
  const st = document.createElement('style');
  st.id = 'hl-styles';
  st.textContent = SAHNE_CSS + `
  .og-card { position: relative; display: flex; flex-direction: column; overflow: hidden; border-radius: 2rem; background: #fff; box-shadow: 0 18px 40px -24px rgba(45,42,74,.45); transition: transform .2s, box-shadow .2s; }
  .og-card:hover { transform: translateY(-4px); box-shadow: 0 26px 50px -26px rgba(45,42,74,.55); }
  .og-soon { border: 2.5px dashed #F6E9C7; background: transparent; box-shadow: none; }
  .og-soon:hover { transform: none; box-shadow: none; }
  .hl-wrap { position: relative; border-radius: 1.75rem; overflow: hidden; background: #BFE6FF; box-shadow: 0 30px 60px -34px rgba(30,20,60,.6); }
  .hl-wrap.shake { animation: hlShakeCam .5s cubic-bezier(.36,.07,.19,.97); }
  @keyframes hlShakeCam { 20% { transform: translate(-6px, 3px); } 40% { transform: translate(5px, -3px); } 60% { transform: translate(-4px, 2px); } 80% { transform: translate(2px, -1px); } }
  .hl-board { display: grid; grid-template-columns: minmax(0,1fr) auto minmax(0,1fr); align-items: center; gap: .75rem; }
  .hl-score { min-width: 0; position: relative; display: flex; align-items: center; gap: .7rem; padding: .6rem .9rem; border-radius: 1.3rem; background: #fff; box-shadow: 0 1px 3px rgba(45,42,74,.08); overflow: hidden; }
  .hl-score b { font-family: 'Baloo 2', sans-serif; font-size: 2.1rem; line-height: 1; font-weight: 800; font-variant-numeric: tabular-nums; display: inline-block; }
  .hl-score b.pop { animation: hlScorePop .4s cubic-bezier(.3,1.8,.5,1); }
  @keyframes hlScorePop { 40% { transform: scale(1.35); } }
  .hl-score.B { flex-direction: row-reverse; text-align: right; }
  .hl-score .faces { display: flex; margin-left: auto; }
  .hl-score.B .faces { margin-left: 0; margin-right: auto; flex-direction: row-reverse; }
  .hl-score .faces span { width: 1.9rem; height: 1.9rem; border-radius: 9999px; margin-left: -.45rem; border: 2px solid #fff; overflow: hidden; display: flex; align-items: center; justify-content: center; }
  .hl-timer { --p: 100%; position: relative; width: 4.6rem; height: 4.6rem; border-radius: 9999px; display: grid; place-items: center; background: conic-gradient(var(--tc, #FFC94D) var(--p), #FAF3E1 0); }
  .hl-timer::before { content: ''; position: absolute; inset: 6px; border-radius: 9999px; background: #2D2A4A; }
  .hl-timer span { position: relative; color: #fff; font-family: 'Baloo 2', sans-serif; font-weight: 800; font-size: 1.6rem; line-height: 1; font-variant-numeric: tabular-nums; }
  .hl-timer.low { --tc: #FF6B5A; animation: hlBeat 1s ease-in-out infinite; }
  @keyframes hlBeat { 50% { transform: scale(1.07); } }
  .hl-meter { position: relative; height: .8rem; border-radius: 9999px; background: linear-gradient(90deg, #6C5CE7 0 35%, #B9B1F7 35% 50%, #FFC9A8 50% 65%, #FF8A4C 65% 100%); }
  .hl-meter i { position: absolute; top: 50%; width: 1.4rem; height: 1.4rem; margin: -.7rem 0 0 -.7rem; border-radius: 9999px; background: #fff; border: 4px solid #E4573E; box-shadow: 0 2px 6px rgba(0,0,0,.25); }
  .hl-q { position: relative; border-radius: 1.75rem; background: #fff; padding: 1.25rem; box-shadow: 0 18px 40px -28px rgba(45,42,74,.45); border: 3px solid transparent; transition: border-color .2s; }
  .hl-q.flash-ok { border-color: #3CC9A6; }
  .hl-q.flash-no { border-color: #FF8A6B; animation: hlShake .35s; }
  .hl-qtext { font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: clamp(1.5rem, 3.6vw, 2.3rem); line-height: 1.15; color: #2D2A4A; text-align: center; min-height: 2.7rem; }
  .hl-qtext.in { animation: hlQIn .35s cubic-bezier(.3,1.4,.5,1); }
  @keyframes hlQIn { from { opacity: 0; transform: translateY(10px) scale(.96); } }
  .hl-qtext sup, .hl-qtext sub { font-size: .55em; }
  .hl-fr { display: inline-flex; flex-direction: column; vertical-align: middle; text-align: center; font-size: .72em; line-height: 1.05; margin: 0 .08em; }
  .hl-fr i { font-style: normal; padding: 0 .12em; }
  .hl-fr i:first-child { border-bottom: .09em solid currentColor; }
  .hl-ops { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: .65rem; margin-top: 1rem; }
  @media (min-width: 768px) { .hl-ops { grid-template-columns: repeat(4, minmax(0,1fr)); } }
  .hl-op { position: relative; min-height: 3.7rem; padding: .4rem .6rem; border-radius: 1.1rem; font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: 1.4rem; line-height: 1.1; color: #2D2A4A; background: #FDFAF3; border: 2.5px solid transparent; box-shadow: 0 4px 0 #F9EFD7; transition: transform .1s, background .15s; font-variant-numeric: tabular-nums; }
  .hl-op kbd { position: absolute; top: .35rem; left: .45rem; font: 800 .62rem 'Plus Jakarta Sans', sans-serif; color: #A49FC0; }
  .hl-op:hover:not(:disabled) { background: #FCF7EA; transform: translateY(-1px); }
  .hl-op:active:not(:disabled) { transform: translateY(3px); box-shadow: 0 1px 0 #F9EFD7; }
  .hl-op.ok { background: #DDF7EF; border-color: #3CC9A6; box-shadow: 0 4px 0 #9FE3CF; color: #138A6C; animation: hlOk .35s cubic-bezier(.3,1.8,.5,1); }
  .hl-op.no { background: #FFE6E0; border-color: #FF8A6B; box-shadow: 0 4px 0 #FFC3B3; color: #C2412A; animation: hlShake .35s; }
  .hl-op:disabled { cursor: default; }
  .hl-ops.locked .hl-op:not(.ok):not(.no) { opacity: .55; }
  @keyframes hlOk { 40% { transform: scale(1.06); } }
  @keyframes hlShake { 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }
  .hl-lock { position: absolute; left: 1.25rem; right: 1.25rem; bottom: .55rem; height: .3rem; border-radius: 9999px; background: #FFE0D8; overflow: hidden; opacity: 0; }
  .hl-lock.on { opacity: 1; }
  .hl-lock i { display: block; height: 100%; background: #FF8A6B; transform-origin: left; }
  .hl-lock.on i { animation: hlLock var(--d, 1.2s) linear forwards; }
  @keyframes hlLock { from { transform: scaleX(1); } to { transform: scaleX(0); } }
  .hl-overlay { position: absolute; inset: 0; z-index: 5; display: flex; align-items: center; justify-content: center; pointer-events: none; }
  .hl-count { font-family: 'Baloo 2', sans-serif; font-weight: 800; font-size: clamp(4rem, 14vw, 9rem); color: #fff; -webkit-text-stroke: 3px #2D2A4A; paint-order: stroke fill; text-shadow: 0 8px 0 rgba(45,42,74,.35); animation: hlPop .9s ease both; }
  .hl-count.go { color: #FFC94D; }
  @keyframes hlPop { from { transform: scale(2.4); opacity: 0; } 25% { transform: scale(1); opacity: 1; } 75% { transform: scale(1); opacity: 1; } to { transform: scale(.85); opacity: 0; } }
  .hl-game { position: relative; }
  .hl-final { position: absolute; inset: 0; z-index: 6; display: none; align-items: center; justify-content: center; padding: 1rem; border-radius: 1.75rem; background: linear-gradient(180deg, rgba(255,248,236,0) 0, rgba(255,248,236,.55) 55%); }
  .hl-final.on { display: flex; }
  .hl-result { pointer-events: auto; text-align: center; padding: 1.4rem 1.8rem; border-radius: 1.75rem; background: rgba(255,255,255,.96); box-shadow: 0 30px 60px -20px rgba(30,20,60,.5); animation: hlRise .6s cubic-bezier(.3,1.5,.5,1) .5s both; max-width: 27rem; }
  @keyframes hlRise { from { transform: translateY(30px) scale(.9); opacity: 0; } }
  .hl-confetti { position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 4; }
  .hl-confetti i { position: absolute; top: -14px; width: 9px; height: 14px; border-radius: 2px; animation: hlConf var(--d) linear var(--dl) forwards; }
  @keyframes hlConf { to { transform: translate3d(var(--dx), 520px, 0) rotate(var(--r)); } }
  .hl-slot { display: flex; align-items: center; gap: .55rem; padding: .4rem; border-radius: 1rem; background: #fff; min-height: 3.1rem; }
  .hl-slot.in { animation: hlRise .4s cubic-bezier(.3,1.5,.5,1); }
  .hl-slot.empty { background: transparent; border: 2px dashed rgba(45,42,74,.12); justify-content: center; color: #ADA9C2; font-size: .78rem; font-weight: 800; }
  .hl-face { width: 2.4rem; height: 2.4rem; border-radius: .9rem; flex-shrink: 0; overflow: hidden; display: flex; align-items: center; justify-content: center; }
  .hl-chip { display: inline-flex; align-items: center; gap: .3rem; font-size: .72rem; font-weight: 900; letter-spacing: .02em; padding: .3rem .65rem; border-radius: 9999px; }
  .hl-streak { position: absolute; top: .9rem; right: 1rem; }
  .hl-streak.hidden { display: none; }
  .hl-streak.pop { animation: hlScorePop .45s cubic-bezier(.3,1.8,.5,1); }
  .hl-snd { width: 2.4rem; height: 2.4rem; border-radius: .9rem; display: grid; place-items: center; background: #fff; color: #6B6790; box-shadow: 0 1px 3px rgba(45,42,74,.1); }
  @media (max-width: 640px) { .hl-score .faces { display: none; } .hl-score b { font-size: 1.7rem; } .hl-timer { width: 3.9rem; height: 3.9rem; } }
  @media (prefers-reduced-motion: reduce) { .hl-wrap.shake, .hl-timer.low, .hl-confetti i, .hl-qtext.in { animation: none !important; } }`;
  document.head.appendChild(st);
}

const VOL_ON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.4 18.4a9 9 0 0 0 0-12.8"/></svg>';
const VOL_OFF = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/></svg>';

// ------------------------------------------------------------------
// MONTAJ
// ------------------------------------------------------------------
export function mountOyunlar({ root, db, me, dersler = () => [] }) {
  injectStyles();
  const self = { id: me.uid, ad: kisaAd(me.name) };
  let ekran = 'hub';
  let odaId = null, oda = null, oyuncular = [];
  let unsubOda = null, unsubOyuncu = null;
  let heartbeat = null, raf = 0, lobiTimer = 0;
  let benim = { dogru: 0, yanlis: 0 }, seri = 0, soruR = null, soru = null, kilit = 0, havuz = [];
  let bitti = false, faz = 'bekle', sonSayi = -1;
  let rigX = 0, rigV = 0, sonT = 0;
  let teams = { A: [], B: [] }, botPlanlari = [], sonCizim = '', sonSkor = { A: 0, B: 0 };
  const onceki = new Map();
  let mendilOyun = null;
  const $ = s => root.querySelector(s);
  const odaRef = id => doc(db, 'halat_odalar', id);
  const oyuncuRef = () => doc(db, 'halat_oyuncular', `${odaId}_${me.uid}`);

  // ---------------- HUB ----------------
  function hub() {
    temizle();
    mendilOyun?.destroy(); mendilOyun = null;
    ekran = 'hub';
    const konular = [...new Set(konuHavuzu(me.grade, dersler()).map(h => h.key))].length;
    root.innerHTML = `
      <div class="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <h2 class="sec-title"><b>Oyunlar</b> <span>öğrenirken eğlen</span></h2>
          <p class="text-sm font-semibold text-muted mt-0.5">Arkadaşlarınla takım kur, soruları çöz, yarışı kazan.</p>
        </div>
      </div>
      <div class="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <article class="og-card">
          <div class="relative">
            <svg viewBox="0 0 ${AW} ${AH}" class="hl-svg" aria-hidden="true">${arenaBack()}<g transform="translate(0 0)">${rigSvg(demoTeams(), me.uid, 's')}</g></svg>
            <span class="absolute top-3 left-3 hl-chip bg-white text-[var(--vurgu,#B5500B)] shadow-sm">${icon('users', 'w-3.5 h-3.5', 2.6)} 1'e 1 · 6'ya 6</span>
          </div>
          <div class="p-5 flex flex-col gap-3 flex-1">
            <div>
              <h3 class="font-display text-2xl font-semibold text-ink leading-tight">Halat Çekme</h3>
              <p class="text-sm font-semibold text-muted mt-1">İki takım aynı anda soru çözer. Her doğru cevap halatı senin takımına çeker. Kırmızı kurdeleyi kendi bölgene ilk getiren takım kazanır.</p>
              <div class="flex flex-wrap gap-2 mt-3">
                <span class="hl-chip bg-[#FFF1C7] text-[var(--vurgu,#B5500B)]">${icon('graduation-cap', 'w-3.5 h-3.5', 2.6)} ${esc(me.grade || 'Sınıfın')} konuları</span>
                <span class="hl-chip bg-[#DDF7EF] text-[#138A6C]">${icon('book-open', 'w-3.5 h-3.5', 2.6)} Bugüne kadar işlenen ${konular} konu</span>
                <span class="hl-chip bg-[#FFF4D6] text-[#9A6B00]">${icon('timer', 'w-3.5 h-3.5', 2.6)} ${SURE} saniye</span>
              </div>
            </div>
            <details class="rounded-2xl bg-[#FDFBF4] px-4 py-3">
              <summary class="cursor-pointer font-extrabold text-sm text-ink">Nasıl oynanır?</summary>
              <ol class="space-y-2.5 text-sm font-semibold text-muted mt-3">
                ${[['users', 'Takımını seç ya da sistem seni az kişili tarafa koysun.'], ['circle-help', 'Ekrana gelen soruyu çöz. 1-4 tuşlarıyla da seçebilirsin.'], ['flame', 'Her doğru cevap halatı çeker. Seri yaptıkça takımın coşar.'], ['trophy', 'Kurdeleyi kendi bölgene getir ya da süre bitince önde ol.']]
                  .map(([ic, t], i) => `<li class="flex gap-3 items-start"><span class="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${['bg-[#FFF1C7] text-[var(--vurgu,#B5500B)]', 'bg-[#E3F3FF] text-[#2B7BB9]', 'bg-[#FFF0E6] text-[#D9551F]', 'bg-[#FFF4D6] text-[#9A6B00]'][i]}">${icon(ic, 'w-4 h-4', 2.5)}</span><span class="pt-1">${t}</span></li>`).join('')}
              </ol>
            </details>
            <div class="flex flex-wrap gap-2 mt-auto">
              <button type="button" class="btn btn-primary" data-act="katil">${icon('users', 'w-5 h-5', 2.4)} Arkadaşlarla oyna</button>
              <button type="button" class="btn btn-ghost" data-act="solo">${icon('play', 'w-5 h-5', 2.4)} Sanal rakibe karşı</button>
            </div>
          </div>
        </article>
        <article class="og-card">
          <div class="relative">
            ${mendilKartSvg(me.uid)}
            <span class="absolute top-3 left-3 hl-chip bg-white text-[#D9551F] shadow-sm">${icon('sparkles', 'w-3.5 h-3.5', 2.6)} Yeni oyun</span>
          </div>
          <div class="p-5 flex flex-col gap-3 flex-1">
            <div>
              <h3 class="font-display text-2xl font-semibold text-ink leading-tight">Mendil Kapmaca</h3>
              <p class="text-sm font-semibold text-muted mt-1">Ebe mendili havada tutuyor. Soruyu ilk doğru cevaplayan koşar, mendili kapar ve çizgisine döner. Rakibin peşine düşüp yakalarsa puan onun olur!</p>
              <div class="flex flex-wrap gap-2 mt-3">
                <span class="hl-chip bg-[#FFF1C7] text-[var(--vurgu,#B5500B)]">${icon('graduation-cap', 'w-3.5 h-3.5', 2.6)} ${esc(me.grade || 'Sınıfın')} konuları</span>
                <span class="hl-chip bg-[#FFF4D6] text-[#9A6B00]">${icon('trophy', 'w-3.5 h-3.5', 2.6)} İlk 5 puan kazanır</span>
                <span class="hl-chip bg-[#FFE6E0] text-[#C2412A]">${icon('target', 'w-3.5 h-3.5', 2.6)} Kolay · Orta · Zor</span>
              </div>
            </div>
            <details class="rounded-2xl bg-[#FFF8F2] px-4 py-3">
              <summary class="cursor-pointer font-extrabold text-sm text-ink">Nasıl oynanır?</summary>
              <ol class="space-y-2.5 text-sm font-semibold text-muted mt-3">
                ${[['circle-help', 'Ebe düdüğü çalınca soru gelir. 1-4 tuşlarıyla da cevaplayabilirsin.'], ['play', 'İlk doğru cevaplayan koşar ve mendili kapar.'], ['target', 'Mendili kapan çizgisine döner. Rakip doğru cevaplarsa peşine düşer.'], ['trophy', 'Çizgiye varırsan ya da rakibi yakalarsan 1 puan. İlk 5 puan kazanır.']]
                  .map(([ic, t], i) => `<li class="flex gap-3 items-start"><span class="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${['bg-[#E3F3FF] text-[#2B7BB9]', 'bg-[#FFF1C7] text-[var(--vurgu,#B5500B)]', 'bg-[#FFF0E6] text-[#D9551F]', 'bg-[#FFF4D6] text-[#9A6B00]'][i]}">${icon(ic, 'w-4 h-4', 2.5)}</span><span class="pt-1">${t}</span></li>`).join('')}
              </ol>
            </details>
            <div class="flex flex-wrap gap-2 mt-auto">
              <button type="button" class="btn btn-coral" data-act="mendil">${icon('play', 'w-5 h-5', 2.4)} Oyna</button>
            </div>
          </div>
        </article>
      </div>`;
  }
  function demoTeams() {
    return {
      A: [{ id: me.uid, ad: 'Sen' }, { id: 'demo-ece', ad: 'Ece' }, { id: 'demo-kaan2', ad: 'Kaan' }],
      B: [{ id: 'demo-arda', ad: 'Arda' }, { id: 'demo-mira', ad: 'Mira' }, { id: 'demo-efe4', ad: 'Efe' }],
    };
  }

  // ---------------- ODA ----------------
  async function katil(solo) {
    temizle();
    ekran = 'yukleniyor';
    root.innerHTML = `<div class="soft p-10 text-center font-bold text-muted">Oda hazırlanıyor...</div>`;
    try {
      let id = null;
      if (!solo) {
        const snap = await getDocs(query(collection(db, 'halat_odalar'), where('durum', '==', 'bekliyor')));
        const now = Date.now();
        const acik = snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(r => now - (r.olusturma || 0) < LOBI_MS - 3000).sort((a, b) => a.olusturma - b.olusturma);
        id = acik[0]?.id || null;
      }
      if (!id) {
        const ref = await addDoc(collection(db, 'halat_odalar'), { durum: 'bekliyor', kurucu: me.uid, olusturma: Date.now(), seed: Math.floor(Math.random() * 1e9), sure: SURE, baslangic: 0, takimBoyu: 0, botlar: [], kazanan: null });
        id = ref.id;
      }
      odaId = id;
      const mevcut = await getDocs(query(collection(db, 'halat_oyuncular'), where('oda', '==', id)));
      const say = { A: 0, B: 0 };
      mevcut.docs.forEach(d => { const t = d.data().takim; if (t) say[t]++; });
      const takim = say.A <= say.B ? 'A' : 'B';
      benim = { dogru: 0, yanlis: 0 };
      await setDoc(oyuncuRef(), { oda: id, uid: me.uid, ad: self.ad, avatar: null, takim, dogru: 0, yanlis: 0, guncel: Date.now() });
      dinle();
      heartbeat = setInterval(() => { if (odaId && oda?.durum === 'bekliyor') updateDoc(oyuncuRef(), { guncel: Date.now() }).catch(() => {}); }, 8000);
      if (solo) await baslat(true);
    } catch (err) {
      console.warn('Halat çekme odası açılamadı', err);
      root.innerHTML = `<div class="soft p-8 text-center">
        <p class="font-extrabold text-ink">Oyun odası açılamadı.</p>
        <p class="text-sm font-semibold text-muted mt-1">Bağlantını kontrol edip tekrar dene.</p>
        <button type="button" class="btn btn-ghost mt-4" data-act="hub">${icon('arrow-left', 'w-4 h-4', 2.5)} Oyunlara dön</button></div>`;
    }
  }
  function dinle() {
    unsubOda = onSnapshot(odaRef(odaId), s => {
      oda = s.exists() ? s.data() : null;
      if (!oda) { if (ekran !== 'hub') hub(); return; }
      if (oda.durum === 'bekliyor') lobiCiz();
      else if (oda.durum === 'oyun' && ekran !== 'oyun') oyunAc();
      else if (oda.durum === 'bitti' && ekran === 'oyun' && !bitti) bitir(oda.kazanan);
    });
    unsubOyuncu = onSnapshot(query(collection(db, 'halat_oyuncular'), where('oda', '==', odaId)), s => {
      oyuncular = s.docs.map(d => d.data());
      if (ekran === 'lobi') lobiCiz();
      if (ekran === 'oyun') {
        for (const p of oyuncular) {
          const prev = onceki.get(p.uid) ?? 0;
          if ((p.dogru || 0) > prev && p.uid !== me.uid && faz === 'oyun') cek(p.takim, p.uid);
          onceki.set(p.uid, p.dogru || 0);
        }
        rosterGuncelle();
      }
    });
  }
  const aktifOyuncular = () => {
    const now = Date.now();
    return oyuncular.filter(p => oda?.durum !== 'bekliyor' || p.uid === me.uid || now - (p.guncel || 0) < CANLI_MS);
  };

  // ---------------- LOBİ ----------------
  const lobiGoruldu = new Set();
  function lobiCiz() {
    if (ekran !== 'lobi') {
      ekran = 'lobi';
      lobiGoruldu.clear();
      root.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
          <button type="button" class="btn btn-ghost !px-4" data-act="ayril">${icon('arrow-left', 'w-4 h-4', 2.5)} Ayrıl</button>
          <span class="hl-chip bg-[#FFF4D6] text-[#9A6B00] !text-sm" data-lobi-sayac></span>
        </div>
        <div class="hl-wrap mb-4"><svg viewBox="0 0 ${AW} ${AH}" class="hl-svg" aria-hidden="true">${arenaBack()}<g data-lobi-rig></g></svg></div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4" data-lobi-takimlar></div>
        <div class="soft p-5 mt-4 flex flex-wrap items-center gap-3 justify-between">
          <p class="text-sm font-bold text-muted max-w-xl">Arkadaşların "Arkadaşlarla oyna"ya bastığında bu odaya katılır. Eksik yerler sanal yarışmacılarla dolar. En fazla 6'ya 6.</p>
          <div class="flex gap-2">
            <button type="button" class="btn btn-ghost" data-act="degis">${icon('rotate-ccw', 'w-4 h-4', 2.5)} Takım değiştir</button>
            <button type="button" class="btn btn-primary" data-act="basla">${icon('play', 'w-5 h-5', 2.4)} Hemen başlat</button>
          </div>
        </div>`;
      clearInterval(lobiTimer);
      lobiTimer = setInterval(lobiTick, 500);
    }
    const ps = aktifOyuncular();
    const takim = t => ps.filter(p => p.takim === t).map(p => ({ id: p.uid, ad: p.ad }));
    const tm = { A: takim('A'), B: takim('B') };
    const n = Math.max(tm.A.length, tm.B.length, 1);
    const goster = { A: [...tm.A], B: [...tm.B] };
    ['A', 'B'].forEach(t => { while (goster[t].length < n) goster[t].push({ id: `bekleyen-${t}${goster[t].length}`, ad: 'Sanal', bot: true }); });
    $('[data-lobi-rig]').innerHTML = rigSvg(goster, me.uid, 'h');
    $('[data-lobi-takimlar]').innerHTML = ['A', 'B'].map(t => `
      <div class="rounded-[1.5rem] p-4" style="background:${TEAM[t].acik}">
        <div class="flex items-center justify-between mb-3">
          <p class="font-display text-lg font-semibold" style="color:${TEAM[t].koyu}">${TEAM[t].ad}</p>
          <span class="text-xs font-black" style="color:${TEAM[t].koyu}">${tm[t].length}/${MAX_TAKIM}</span>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
          ${Array.from({ length: MAX_TAKIM }, (_, i) => {
            const p = tm[t][i];
            if (!p) return `<div class="hl-slot empty">${i < n ? 'Sanal yarışmacı' : 'Boş'}</div>`;
            const yeni = !lobiGoruldu.has(p.id); lobiGoruldu.add(p.id);
            return `<div class="hl-slot ${yeni ? 'in' : ''}"><span class="hl-face" style="background:${TEAM[t].acik}">${faceBadge(p.id, t, 38)}</span>
              <span class="text-sm font-extrabold text-ink truncate">${p.id === me.uid ? 'Sen' : esc(p.ad)}</span></div>`;
          }).join('')}
        </div>
      </div>`).join('');
    lobiTick();
  }
  function lobiTick() {
    if (ekran !== 'lobi' || !oda) return;
    const kalan = Math.max(0, Math.ceil((oda.olusturma + LOBI_MS - Date.now()) / 1000));
    const el = $('[data-lobi-sayac]');
    if (el) el.innerHTML = `${icon('timer', 'w-4 h-4', 2.5)} ${kalan ? `Oyun ${kalan} sn içinde başlıyor` : 'Başlıyor...'}`;
    const ps = aktifOyuncular();
    const lider = ps.map(p => p.uid).sort()[0];
    const dolu = ps.filter(p => p.takim === 'A').length >= MAX_TAKIM && ps.filter(p => p.takim === 'B').length >= MAX_TAKIM;
    if ((kalan === 0 || dolu) && lider === me.uid) baslat();
  }
  let basliyor = false;
  async function baslat(solo) {
    if (basliyor || !odaId) return;
    if (!solo && oda?.durum !== 'bekliyor') return;
    basliyor = true;
    const ps = solo ? [{ uid: me.uid, takim: 'A' }] : aktifOyuncular();
    const say = { A: ps.filter(p => p.takim === 'A').length, B: ps.filter(p => p.takim === 'B').length };
    const boy = Math.min(MAX_TAKIM, Math.max(say.A, say.B, 1));
    const seed = oda?.seed ?? Math.floor(Math.random() * 1e9);
    const R = rng(seed);
    const adlar = [...BOT_ADLAR].sort(() => R() - .5);
    const botlar = [];
    for (const t of ['A', 'B']) for (let i = say[t]; i < boy; i++) {
      botlar.push({ id: `bot${botlar.length}-${seed % 9973}`, ad: `Sanal ${adlar[botlar.length % adlar.length]}`, takim: t });
    }
    try {
      await updateDoc(odaRef(odaId), { durum: 'oyun', baslangic: Date.now() + GERI_SAYIM, takimBoyu: boy, botlar });
    } catch (err) { console.warn('Oyun başlatılamadı', err); }
    basliyor = false;
  }
  async function ayril() {
    const id = odaId;
    const yalniz = aktifOyuncular().filter(p => p.uid !== me.uid).length === 0;
    const benim = id && oyuncuRef(), odaSil = yalniz && oda?.kurucu === me.uid && oda?.durum === 'bekliyor';
    hub();   // ekran hemen döner, kayıt arkada silinir
    if (id) {
      await deleteDoc(benim).catch(() => {});
      if (odaSil) await deleteDoc(odaRef(id)).catch(() => {});
    }
  }
  async function degis() {
    const benimP = oyuncular.find(p => p.uid === me.uid);
    if (!benimP) return;
    const hedef = benimP.takim === 'A' ? 'B' : 'A';
    if (aktifOyuncular().filter(p => p.takim === hedef).length >= MAX_TAKIM) { window.toast?.error?.('O takım dolu.'); return; }
    await updateDoc(oyuncuRef(), { takim: hedef, guncel: Date.now() }).catch(() => {});
  }

  // ---------------- OYUN ----------------
  function kadro() {
    const insan = aktifOyuncular().filter(p => p.takim === 'A' || p.takim === 'B');
    const t = { A: [], B: [] };
    const sira = (a, b) => (a.uid === me.uid ? -1 : b.uid === me.uid ? 1 : (a.uid < b.uid ? -1 : 1));
    for (const team of ['A', 'B']) {
      insan.filter(p => p.takim === team).sort(sira).forEach(p => t[team].push({ id: p.uid, ad: p.ad }));
      (oda.botlar || []).filter(b => b.takim === team).forEach(b => t[team].push({ ...b, bot: true }));
    }
    return t;
  }
  function oyunAc() {
    clearInterval(lobiTimer);
    ekran = 'oyun';
    bitti = false; seri = 0; kilit = 0; faz = 'bekle'; sonSayi = -1;
    rigX = 0; rigV = 0; sonT = 0; sonSkor = { A: 0, B: 0 };
    onceki.clear();
    benim = { dogru: 0, yanlis: 0 };
    oyuncular.forEach(p => onceki.set(p.uid, p.dogru || 0));
    botPlanlari = (oda.botlar || []).map((b, i) => ({ ...b, plan: botPlan(oda.seed, i), sayilan: 0 }));
    soruR = rng((oda.seed ^ hash(me.uid)) >>> 0);
    havuz = konuHavuzu(me.grade, dersler());
    const takimim = benimTakim();
    root.innerHTML = `<div class="hl-game">
      <div class="hl-board mb-3">
        <div class="hl-score A"><span class="w-2.5 h-11 rounded-full" style="background:${TEAM.A.renk}"></span><div><p class="text-[11px] font-black tracking-wider" style="color:${TEAM.A.koyu}">MOR TAKIM${takimim === 'A' ? ' · SEN' : ''}</p><b data-skor="A" style="color:${TEAM.A.koyu}">0</b></div><div class="faces" data-faces="A"></div></div>
        <div class="flex flex-col items-center gap-1.5">
          <div class="hl-timer" data-sure role="timer"><span>${SURE}</span></div>
        </div>
        <div class="hl-score B"><span class="w-2.5 h-11 rounded-full" style="background:${TEAM.B.renk}"></span><div><p class="text-[11px] font-black tracking-wider" style="color:${TEAM.B.koyu}">TURUNCU TAKIM${takimim === 'B' ? ' · SEN' : ''}</p><b data-skor="B" style="color:${TEAM.B.koyu}">0</b></div><div class="faces" data-faces="B"></div></div>
      </div>
      <div class="flex items-center gap-3 mb-3">
        <div class="hl-meter flex-1" aria-hidden="true"><i data-meter style="left:50%"></i></div>
        <button type="button" class="hl-snd" data-act="ses" aria-label="Sesi aç/kapat">${Ses.on ? VOL_ON : VOL_OFF}</button>
      </div>
      <div class="hl-wrap mb-4" data-wrap>
        <svg viewBox="0 0 ${AW} ${AH}" class="hl-svg" data-cam aria-label="Halat çekme sahası">${arenaBack()}<g data-rig></g><g data-splash></g></svg>
        <div class="hl-confetti" data-confetti></div>
        <div class="hl-overlay" data-overlay></div>
      </div>
      <div class="hl-q" data-qbox>
        <span class="hl-streak hl-chip bg-[#FFF0E6] text-[#D9551F] hidden" data-seri></span>
        <div class="flex justify-center flex-wrap gap-2 mb-2">
          <span class="hl-chip bg-[#FFF1C7] text-[var(--vurgu,#B5500B)]" data-konu>${icon('book-open', 'w-3.5 h-3.5', 2.6)} Hazır ol</span>
        </div>
        <div class="hl-qtext" data-qtext>Halatı sıkı tut!</div>
        <div class="hl-ops" data-ops></div>
        <p class="text-center text-sm font-bold text-muted mt-3" data-ben>Sen: 0 doğru · 0 yanlış</p>
        <div class="hl-lock" data-lock><i></i></div>
      </div>
      <div class="hl-final" data-result></div></div>`;
    rosterGuncelle(true);
    yeniSoru();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(dongu);
  }
  function rosterGuncelle(force) {
    teams = kadro();
    const sig = ['A', 'B'].map(t => teams[t].map(p => p.id).join(',')).join('|');
    if (!force && sig === sonCizim) return;
    sonCizim = sig;
    const rig = $('[data-rig]');
    if (rig) rig.innerHTML = rigSvg(teams, me.uid, 's');
    // az oyuncuda kamera yaklaşır
    const n = Math.max(teams.A.length, teams.B.length);
    const w = n <= 1 ? 680 : n === 2 ? 780 : n === 3 ? 880 : AW;
    const h = w * AH / AW;
    $('[data-cam]')?.setAttribute('viewBox', `${(AW - w) / 2} ${AH - h} ${w} ${h}`);
    for (const t of ['A', 'B']) {
      const f = $(`[data-faces="${t}"]`);
      if (f) f.innerHTML = teams[t].slice(0, 6).map(p => `<span style="background:${TEAM[t].acik}">${faceBadge(p.id, t, 28)}</span>`).join('');
    }
  }
  function skorlar(t) {
    const s = { A: 0, B: 0 };
    for (const p of oyuncular) if (p.takim === 'A' || p.takim === 'B') s[p.takim] += p.uid === me.uid ? benim.dogru : (p.dogru || 0);
    for (const b of botPlanlari) {
      let c = 0;
      for (const [tm, ok] of b.plan) { if (tm > t) break; if (ok) c++; }
      if (c > b.sayilan) { b.sayilan = c; if (t > 0 && !bitti) cek(b.takim, b.id); }
      s[b.takim] += c;
    }
    return s;
  }
  function dongu(now) {
    if (ekran !== 'oyun') return;
    const t = Date.now() - oda.baslangic;
    const dt = Math.min(.05, sonT ? (now - sonT) / 1000 : .016);
    sonT = now;
    if (t < 0) {
      const n = Math.ceil(-t / 1000);
      if (n !== sonSayi && n <= 3) { sonSayi = n; $('[data-overlay]').innerHTML = `<span class="hl-count">${n}</span>`; Ses.bip(false); }
    } else if (faz === 'bekle') {
      faz = 'oyun';
      $('[data-overlay]').innerHTML = `<span class="hl-count go">ÇEK!</span>`;
      Ses.duduk();
      opsiyonlariAc();
      setTimeout(() => { const o = $('[data-overlay] .hl-count'); if (o && !bitti) o.remove(); }, 900);
    }
    const tt = Math.max(0, t);
    const s = skorlar(tt);
    const boy = Math.max(1, oda.takimBoyu || 1);
    const fark = (s.A - s.B) / boy;
    const oran = Math.max(-1, Math.min(1, fark / HEDEF));
    for (const k of ['A', 'B']) if (s[k] !== sonSkor[k]) { const b = $(`[data-skor="${k}"]`); b.textContent = s[k]; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
    sonSkor = s;
    // yaylı halat hareketi + gerginlik titreşimi
    const hedefX = -oran * ZONE;
    const a = (hedefX - rigX) * 26 - rigV * 8.5;
    rigV += a * dt; rigX += rigV * dt;
    const titre = faz === 'oyun' ? Math.sin(now / 45) * .6 + Math.sin(now / 130) * .8 : 0;
    const rig = $('[data-rig]');
    rig?.setAttribute('transform', `translate(${(rigX + titre).toFixed(2)} 0)`);
    const rib = rig?.querySelector('[data-ribbon]');
    rib?.setAttribute('transform', `translate(${AW / 2} ${ROPE_Y}) rotate(${Math.max(-35, Math.min(35, -rigV * .35 + Math.sin(now / 320) * 5)).toFixed(1)})`);
    $('[data-meter]').style.left = `${Math.max(0, Math.min(100, 50 + (rigX / ZONE) * 50))}%`;
    const kalanMs = Math.max(0, SURE * 1000 - tt);
    const st = $('[data-sure]');
    st.querySelector('span').textContent = Math.ceil(kalanMs / 1000);
    st.style.setProperty('--p', `${(kalanMs / (SURE * 10)).toFixed(2)}%`);
    st.classList.toggle('low', kalanMs <= 10000);
    if (faz === 'oyun' && (Math.abs(fark) >= HEDEF || tt >= SURE * 1000)) {
      bitir(fark > 0 ? 'A' : fark < 0 ? 'B' : 'berabere', s);
    }
    raf = requestAnimationFrame(dongu);
  }
  // Bir takım çekti: o takım geriye yaslanır, rakip öne kayar, ayaklardan toz kalkar, oyuncunun üstünde +1 çıkar
  function cek(team, pid) {
    const g = root.querySelector(`.hl-team-${team}`), o = root.querySelector(`.hl-team-${team === 'A' ? 'B' : 'A'}`);
    if (!g) return;
    for (const [el, c] of [[g, 'heave'], [o, 'slip']]) { if (!el) continue; el.classList.remove(c); void el.getBBox?.(); el.classList.add(c); clearTimeout(el._t?.[c]); (el._t ||= {})[c] = setTimeout(() => el.classList.remove(c), 560); }
    const crowd = root.querySelector(`.hl-crowd-${team}`);
    if (crowd) { crowd.classList.remove('yay'); void crowd.getBBox?.(); crowd.classList.add('yay'); setTimeout(() => crowd.classList.remove('yay'), 700); }
    const fx = g.querySelector(`[data-fx="${team}"]`);
    if (!fx) return;
    const dir = team === 'A' ? 1 : -1;
    const list = teams[team];
    const i = Math.max(0, list.findIndex(p => p.id === pid));
    const x = posOf(team, i);
    const hx = x + HEAD[0] * SC * dir, hy = GROUND + (HEAD[1] - 52) * SC;
    const puff = (px, k) => `<circle class="hl-puff" cx="${px}" cy="${GROUND - 3}" r="${6 + k * 2}" fill="#D8C2A0" style="--dx:${-dir * (10 + k * 6)}px"/>`;
    const id = 'f' + Math.random().toString(36).slice(2, 7);
    fx.insertAdjacentHTML('beforeend', `<g data-id="${id}">${puff(x + 26 * SC * dir, 0)}${puff(x - 4 * SC * dir, 1)}
      <g transform="translate(${hx} ${hy})"><text class="hl-float" text-anchor="middle" font-family="'Baloo 2', sans-serif" font-weight="800" font-size="24" fill="${pid === me.uid ? '#FFC94D' : '#fff'}" stroke="${TEAM[team].koyu}" stroke-width="5" paint-order="stroke">+1</text></g></g>`);
    setTimeout(() => fx.querySelector(`[data-id="${id}"]`)?.remove(), 1050);
    if (pid !== me.uid) Ses.cek();
  }

  // ---------------- SORU ----------------
  function yeniSoru() {
    soru = soruUret(soruR, havuz);
    const qt = $('[data-qtext]');
    const duz = soru.q.replace(/<[^>]+>/g, '');
    const sozel = /[a-zçğıöşü]{3,}/.test(duz.replace(/log/g, ''));
    qt.innerHTML = soru.q + (/\?$/.test(duz) ? '' : sozel ? ' <span class="text-muted">?</span>' : ' <span class="text-muted">= ?</span>');
    qt.classList.remove('in'); void qt.offsetWidth; qt.classList.add('in');
    $('[data-konu]').innerHTML = `${icon('book-open', 'w-3.5 h-3.5', 2.6)} ${esc(soru.konu)}`;
    const ops = $('[data-ops]');
    ops.classList.remove('locked');
    ops.innerHTML = soru.ops.map((v, i) => `<button type="button" class="hl-op" data-op="${esc(v)}" ${faz !== 'oyun' ? 'disabled' : ''}><kbd>${i + 1}</kbd>${v.replace(/(−?)(\d+)\/(\d+)/g, '$1<span class="hl-fr"><i>$2</i><i>$3</i></span>')}</button>`).join('');
  }
  function opsiyonlariAc() { root.querySelectorAll('[data-op]').forEach(b => { b.disabled = false; }); }
  function cevapla(btn) {
    if (bitti || faz !== 'oyun' || Date.now() < kilit || btn.disabled) return;
    const ok = btn.dataset.op === soru.a;
    $('[data-ops]').classList.add('locked');
    root.querySelectorAll('[data-op]').forEach(b => { b.disabled = true; });
    const box = $('[data-qbox]');
    box.classList.remove('flash-ok', 'flash-no'); void box.offsetWidth;
    if (ok) {
      btn.classList.add('ok'); box.classList.add('flash-ok');
      benim.dogru++; seri++;
      cek(benimTakim(), me.uid);
      Ses.dogru();
    } else {
      btn.classList.add('no'); box.classList.add('flash-no');
      [...root.querySelectorAll('[data-op]')].find(b => b.dataset.op === soru.a)?.classList.add('ok');
      benim.yanlis++; seri = 0;
      kilit = Date.now() + 1300;
      const l = $('[data-lock]'); l.classList.remove('on'); void l.offsetWidth; l.style.setProperty('--d', '1.3s'); l.classList.add('on');
      Ses.yanlis();
    }
    const sr = $('[data-seri]');
    sr.classList.toggle('hidden', seri < 3);
    if (seri >= 3) { sr.innerHTML = `${icon('flame', 'w-3.5 h-3.5', 2.6)} ${seri} seri`; sr.classList.remove('pop'); void sr.offsetWidth; sr.classList.add('pop'); }
    $('[data-ben]').textContent = `Sen: ${benim.dogru} doğru · ${benim.yanlis} yanlış`;
    setDoc(oyuncuRef(), { oda: odaId, uid: me.uid, ad: self.ad, avatar: null, takim: benimTakim(), dogru: benim.dogru, yanlis: benim.yanlis, guncel: Date.now() }).catch(err => console.warn('Cevap yazılamadı', err));
    setTimeout(() => { if (!bitti) { box.classList.remove('flash-ok', 'flash-no'); $('[data-lock]')?.classList.remove('on'); yeniSoru(); } }, ok ? 420 : 1300);
  }
  const benimTakim = () => oyuncular.find(p => p.uid === me.uid)?.takim || 'A';

  // ---------------- SONUÇ ----------------
  function bitir(kazanan, s) {
    if (bitti) return;
    bitti = true; faz = 'bitti';
    s = s || skorlar(Date.now() - (oda?.baslangic || 0));
    root.querySelectorAll('[data-op]').forEach(b => { b.disabled = true; });
    $('[data-ops]')?.classList.add('locked');
    if (oda && oda.durum === 'oyun') updateDoc(odaRef(odaId), { durum: 'bitti', kazanan }).catch(() => {});
    const takimim = benimTakim();
    const kazandim = kazanan === takimim;
    const rig = $('[data-rig]');
    if (kazanan !== 'berabere') {
      const kaybeden = kazanan === 'A' ? 'B' : 'A';
      // kurdele bölgeye kayar, kaybeden takım çamura düşer, kazananlar zıplar
      const hedefX = (kazanan === 'A' ? -1 : 1) * (ZONE + 46);
      const bas = rigX, t0 = performance.now();
      cancelAnimationFrame(raf);
      const kay = now => { const k = Math.min(1, (now - t0) / 700); const e = 1 - (1 - k) ** 3; rigX = bas + (hedefX - bas) * e; rig?.setAttribute('transform', `translate(${rigX.toFixed(1)} 0)`); $('[data-meter]').style.left = `${Math.max(0, Math.min(100, 50 + (rigX / ZONE) * 50))}%`; if (k < 1) raf = requestAnimationFrame(kay); };
      raf = requestAnimationFrame(kay);
      const kg = root.querySelector(`.hl-team-${kaybeden}`), wg = root.querySelector(`.hl-team-${kazanan}`);
      kg?.classList.replace('mood-s', 'mood-o');
      setTimeout(() => { kg?.classList.add('fall'); camur(); $('[data-wrap]')?.classList.add('shake'); }, 450);
      wg?.classList.replace('mood-s', 'mood-h');
      setTimeout(() => wg?.classList.add('cheer'), 700);
      root.querySelector(`.hl-crowd-${kazanan}`)?.classList.add('yay');
    } else {
      cancelAnimationFrame(raf);
      root.querySelectorAll('.hl-team').forEach(g => g.classList.replace('mood-s', 'mood-n'));
    }
    if (kazandim) { konfeti(); Ses.kazandi(); } else if (kazanan !== 'berabere') Ses.kaybetti();
    if (benim.dogru > 0) ypGunluk('o', 10, kazandim ? 15 : 8, kazandim ? 'Oyunu kazandın' : 'Oyun oynadın');
    // en çok doğru yapan
    const herkes = [...oyuncular.filter(p => p.takim).map(p => ({ ad: p.uid === me.uid ? 'Sen' : p.ad, n: p.uid === me.uid ? benim.dogru : (p.dogru || 0) })), ...botPlanlari.map(b => ({ ad: b.ad, n: b.sayilan }))];
    const yildiz = herkes.sort((a, b) => b.n - a.n)[0];
    const top = benim.dogru + benim.yanlis;
    const baslik = kazanan === 'berabere' ? 'Berabere!' : `${TEAM[kazanan].ad} kazandı!`;
    $('[data-overlay]').innerHTML = '';
    $('[data-result]').classList.add('on');
    $('[data-result]').innerHTML = `
      <div class="hl-result">
        <span class="mx-auto mb-2 w-14 h-14 rounded-2xl flex items-center justify-center" style="background:${kazanan === 'berabere' ? '#FCF7EA' : TEAM[kazanan].acik};color:${kazanan === 'berabere' ? '#2D2A4A' : TEAM[kazanan].koyu}">${icon(kazanan === 'berabere' ? 'hand' : 'trophy', 'w-7 h-7', 2.2)}</span>
        <p class="font-display text-3xl font-semibold text-ink leading-tight">${baslik}</p>
        <p class="text-sm font-bold text-muted mt-1">${kazanan === 'berabere' ? 'Halat ortada kaldı. Bir rövanş?' : kazandim ? 'Takımınla halatı kendi bölgene çektin. Harika!' : 'Bu sefer olmadı, bir dahakine halatı sıkı tut!'}</p>
        <div class="flex justify-center gap-2 mt-4 text-sm font-extrabold">
          <span class="px-3 py-1.5 rounded-full" style="background:${TEAM.A.acik};color:${TEAM.A.koyu}">Mor ${s.A}</span>
          <span class="px-3 py-1.5 rounded-full" style="background:${TEAM.B.acik};color:${TEAM.B.koyu}">Turuncu ${s.B}</span>
        </div>
        <div class="grid grid-cols-3 gap-2 mt-4">
          <div class="rounded-2xl bg-[#DDF7EF] py-2"><p class="font-display text-xl font-bold text-[#138A6C] leading-none">${benim.dogru}</p><p class="text-[11px] font-extrabold text-[#138A6C] mt-1">doğru</p></div>
          <div class="rounded-2xl bg-[#FFE6E0] py-2"><p class="font-display text-xl font-bold text-[#C2412A] leading-none">${benim.yanlis}</p><p class="text-[11px] font-extrabold text-[#C2412A] mt-1">yanlış</p></div>
          <div class="rounded-2xl bg-[#FFF1C7] py-2"><p class="font-display text-xl font-bold text-[var(--vurgu,#B5500B)] leading-none">${top ? Math.round(benim.dogru / top * 100) : 0}%</p><p class="text-[11px] font-extrabold text-[var(--vurgu,#B5500B)] mt-1">isabet</p></div>
        </div>
        ${yildiz && yildiz.n ? `<p class="text-xs font-extrabold text-muted mt-3 flex items-center justify-center gap-1.5">${icon('star', 'w-3.5 h-3.5', 2.6)} Maçın yıldızı: <span class="text-ink">${esc(yildiz.ad)}</span> (${yildiz.n} doğru)</p>` : ''}
        <div class="flex flex-wrap justify-center gap-2 mt-4">
          <button type="button" class="btn btn-primary" data-act="tekrar">${icon('rotate-ccw', 'w-4 h-4', 2.5)} Tekrar oyna</button>
          <button type="button" class="btn btn-ghost" data-act="hub">Oyunlara dön</button>
        </div>
      </div>`;
    $('[data-konu]').innerHTML = `${icon('flag', 'w-3.5 h-3.5', 2.6)} Oyun bitti`;
    sonSolo = (oda?.botlar || []).length > 0 && oyuncular.filter(p => p.takim).length === 1;
  }
  let sonSolo = false;
  function camur() {
    const R = rng(Date.now() & 0xffff);
    const el = $('[data-splash]');
    if (!el) return;
    el.innerHTML = Array.from({ length: 22 }, () => {
      const a = Math.PI * (1.05 + R() * .9), d = 40 + R() * 90;
      return `<circle class="hl-splash" cx="${AW / 2 + (R() - .5) * 120}" cy="${GROUND}" r="${(3 + R() * 6).toFixed(1)}" fill="${R() < .5 ? '#7A4E33' : '#94603F'}" style="--dx:${(Math.cos(a) * d).toFixed(0)}px;--dy:${(Math.sin(a) * d * .8).toFixed(0)}px;animation-delay:${(R() * .15).toFixed(2)}s"/>`;
    }).join('');
  }
  function konfeti() {
    const R = rng(Date.now() & 0xffff);
    const C = ['#6C5CE7', '#FF8A4C', '#FFC94D', '#3CC9A6', '#FF7EB3', '#4DB5F0'];
    $('[data-confetti]').innerHTML = Array.from({ length: 80 }, () => `<i style="left:${(R() * 100).toFixed(1)}%;background:${C[Math.floor(R() * C.length)]};--d:${(2.2 + R() * 2).toFixed(2)}s;--dl:${(.4 + R() * .8).toFixed(2)}s;--dx:${((R() - .5) * 180).toFixed(0)}px;--r:${Math.floor(360 + R() * 720)}deg;${R() < .4 ? 'border-radius:50%;width:9px;height:9px' : ''}"></i>`).join('');
  }

  // ---------------- genel ----------------
  function temizle() {
    cancelAnimationFrame(raf);
    clearInterval(heartbeat); clearInterval(lobiTimer);
    unsubOda?.(); unsubOyuncu?.();
    unsubOda = unsubOyuncu = null;
    odaId = null; oda = null; oyuncular = []; sonCizim = '';
  }
  root.addEventListener('click', e => {
    if (ekran === 'mendil') return;
    const op = e.target.closest('[data-op]');
    if (op) { cevapla(op); return; }
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'katil') katil(false);
    else if (a === 'solo') katil(true);
    else if (a === 'tekrar') katil(sonSolo);
    else if (a === 'hub') hub();
    else if (a === 'mendil') {
      temizle();
      ekran = 'mendil';
      root.innerHTML = '';
      mendilOyun = mountMendil({ root, me, dersler, Ses, onExit: () => { mendilOyun = null; hub(); }, volOn: VOL_ON, volOff: VOL_OFF });
    }
    else if (a === 'ayril') ayril();
    else if (a === 'degis') degis();
    else if (a === 'basla') baslat();
    else if (a === 'ses') {
      Ses.on = !Ses.on;
      localStorage.setItem('hl-ses', Ses.on ? '1' : '0');
      e.target.closest('[data-act]').innerHTML = Ses.on ? VOL_ON : VOL_OFF;
    }
  });
  document.addEventListener('keydown', e => {
    if (ekran !== 'oyun' || root.closest('.hidden') || !/^[1-4]$/.test(e.key)) return;
    if (/input|textarea/i.test(document.activeElement?.tagName || '')) return;
    const b = root.querySelectorAll('[data-op]')[Number(e.key) - 1];
    if (b) cevapla(b);
  });
  window.addEventListener('pagehide', () => { if (odaId && ekran === 'lobi') deleteDoc(oyuncuRef()).catch(() => {}); });

  hub();
  return {
    leave() { if (ekran === 'lobi') ayril(); else if (ekran === 'mendil') mendilOyun?.duraklat(); },
    update(next) { Object.assign(me, next); if (ekran === 'hub') hub(); },
    refresh() { if (ekran === 'hub') hub(); },
  };
}
