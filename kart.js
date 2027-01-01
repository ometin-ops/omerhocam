// Bilgi kartları: konu sayfasındaki giriş kartı ve tam ekran deste.
// Kartların içeriği kart/<sınıf>.js, canlı çizimleri kart/cizim.js içindedir; ikisi de ancak deste açılınca yüklenir.
// Yeni sınıf: kart/<sınıf>.js yaz (konu kimliği -> kartlar), aşağıdaki SINIFLAR listesine ekle.
import { icon } from './ikon.js';
import { konuListesi } from './konular.js';

const SINIFLAR = { '5mat-': '5', '6mat-': '6', '7mat-': '7' };
const KART_SAYISI = 10;
const dosyasi = id => SINIFLAR[String(id || '').match(/^\d+[a-z]+-/)?.[0]];
export const kartVar = id => !!dosyasi(id);
export const kartBitti = id => { try { return localStorage.getItem('kart-' + id) === '1'; } catch { return false; } };

const TUR = { k: ['Kavram', '#FFC629', '#FFF3CF'], r: ['Kural', '#5FD9B3', '#DDF7EE'], h: ['Hesapla', '#8DBBFF', '#E3EEFF'], d: ['Dikkat', '#FF9F86', '#FFE8E1'] };

const CSS = `
.kt-giris { display: flex; align-items: center; gap: 1.1rem; width: 100%; text-align: left; border-radius: 1.4rem; background: #E3EEFF; padding: 1.1rem 1rem 1.1rem 1.3rem; overflow: hidden; touch-action: manipulation; color: #2D2A4A; transition: background .15s; }
.kt-giris:hover { background: #D6E5FF; } .kt-giris:active { transform: scale(.99); } .kt-giris:focus-visible { outline: 3px solid #2D2A4A; outline-offset: 2px; }
.kt-yel { position: relative; width: 7.4rem; height: 6.4rem; flex-shrink: 0; } .kt-yel i { position: absolute; left: 50%; top: .35rem; width: 4rem; height: 5.5rem; margin-left: -2rem; border-radius: .8rem; box-shadow: 0 6px 14px -6px rgba(45,42,74,.5); transform-origin: 50% 115%; transition: transform .3s cubic-bezier(.3,1.5,.5,1); display: grid; place-items: center; }
.kt-yel i:nth-child(1) { background: #FF9F86; transform: rotate(-16deg); } .kt-yel i:nth-child(2) { background: #5FD9B3; transform: rotate(-5deg); } .kt-yel i:nth-child(3) { background: #FFC629; transform: rotate(7deg); } .kt-yel svg { width: 2rem; height: 2rem; }
.kt-giris:hover i:nth-child(1) { transform: rotate(-26deg); } .kt-giris:hover i:nth-child(2) { transform: rotate(-4deg); } .kt-giris:hover i:nth-child(3) { transform: rotate(18deg); }
.kt-giris > span:nth-child(2) { flex: 1; min-width: 0; } .kt-giris b { display: block; font-weight: 800; font-size: 1.15rem; line-height: 1.25; } .kt-giris small { display: block; font-size: .88rem; font-weight: 600; color: #4b4769; line-height: 1.4; margin-top: .15rem; }
.kt-git { flex-shrink: 0; height: 2.6rem; padding: 0 1.1rem; border-radius: 9999px; display: inline-flex; align-items: center; background: #FFC629; font-weight: 800; font-size: .92rem; }
@media (min-width: 640px) { .kt-giris b { font-size: 1.25rem; } .kt-giris small { font-size: .95rem; } .kt-giris { padding: 1.1rem 1.3rem 1.1rem 1.9rem; gap: 1.6rem; } } @media (max-width: 420px) { .kt-giris { gap: .7rem; padding-left: .7rem; } .kt-yel { width: 5.6rem; } .kt-yel i { width: 3.3rem; margin-left: -1.65rem; height: 4.7rem; top: .7rem; } .kt-git { padding: 0 .9rem; } }

.kt-d { position: fixed; inset: 0; width: 100vw; height: 100dvh; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; overflow: hidden; color: #2D2A4A; background: var(--zemin, #FFF3CF); transition: background .45s; font-family: 'Plus Jakarta Sans', sans-serif; user-select: none; -webkit-user-select: none; } .kt-d, .kt-d * { font-variant-ligatures: no-contextual; }
.kt-d::backdrop { background: #FFF3CF; } .kt-d button { touch-action: manipulation; } .kt-d button:focus-visible { outline: 3px solid #2D2A4A; outline-offset: 3px; }
.kt-sar { position: absolute; inset: 0; display: flex; flex-direction: column; padding: max(.8rem, env(safe-area-inset-top)) 1rem max(1rem, env(safe-area-inset-bottom)); gap: .6rem; }
.kt-ust { display: flex; align-items: center; gap: .6rem; } .kt-ust > div { flex: 1; min-width: 0; } .kt-ust h2 { font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: 1.25rem; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.kt-cub { display: flex; gap: .25rem; margin-top: .4rem; max-width: 24rem; } .kt-cub i { flex: 1; height: .5rem; border-radius: 9px; background: rgba(45,42,74,.14); transition: background .25s; } .kt-cub i.var { background: #0FA57A; }
.kt-ik { width: 2.9rem; height: 2.9rem; flex-shrink: 0; border-radius: 1rem; display: grid; place-items: center; background: #fff; } .kt-ik:hover { background: #FFF8E4; } .kt-ik:disabled { opacity: .4; } .kt-ik svg { width: 1.3rem; height: 1.3rem; }
.kt-alan { flex: 1; min-height: 0; display: grid; grid-template: minmax(0, 1fr) auto / 1fr auto 1fr; gap: .5rem .6rem; align-items: center; }
.kt-masa { grid-area: 1 / 1 / 2 / 4; align-self: stretch; min-height: 0; position: relative; z-index: 1; display: grid; place-items: center; perspective: 1500px; pointer-events: none; } .kt-deste { pointer-events: auto; }
.kt-deste { position: relative; width: min(100% - .6rem, 27.5rem, 62dvh); height: min(100% - 3.4rem, 39rem); margin-bottom: 1.6rem; }
.kt-kart { position: absolute; inset: 0; transition: transform .42s cubic-bezier(.25,1.25,.45,1), opacity .25s; will-change: transform; }
.kt-kart[data-y="1"] { transform: translateY(1.9rem) scale(.95) rotate(2.4deg); } .kt-kart[data-y="2"] { transform: translateY(3.3rem) scale(.9) rotate(-2.8deg); } .kt-kart[data-y="3"] { transform: translateY(3.6rem) scale(.86); opacity: 0; } .kt-kart[data-y]:not([data-y="0"]) { pointer-events: none; }
.kt-kart[data-y="0"] { cursor: grab; touch-action: none; } .kt-kart.tut { cursor: grabbing; transition: none; } .kt-kart[data-y="y"] { transition: transform .5s cubic-bezier(.3,.9,.35,1); } .kt-deste.donuk .kt-kart { transition: none; }
.kt-egik { position: absolute; inset: 0; transform-style: preserve-3d; transition: transform .25s ease-out; } .kt-ic { position: absolute; inset: 0; transform-style: preserve-3d; transition: transform .5s cubic-bezier(.3,1.15,.45,1); } .kt-ic.cev { transform: rotateY(180deg); } .kt-d .tut .kt-ic { transition: none; }
.kt-yuz { position: absolute; inset: 0; border-radius: 1.9rem; backface-visibility: hidden; -webkit-backface-visibility: hidden; display: flex; flex-direction: column; padding: 1rem 1rem 1.3rem; box-shadow: 0 26px 46px -26px rgba(45,42,74,.6), 0 2px 0 rgba(45,42,74,.12); overflow: hidden; }
.kt-on { background: var(--renk); } .kt-arka { background: #fff; transform: rotateY(180deg); }
.kt-yuz::after { content: ''; position: absolute; inset: 0; pointer-events: none; background: radial-gradient(22rem 22rem at var(--px, 20%) var(--py, 0%), rgba(255,255,255,.34), transparent 70%); } .kt-arka::after { display: none; }
.kt-tur { font-weight: 800; font-size: .95rem; padding: .1rem .35rem .6rem; } .kt-pan { border-radius: 1.2rem; flex: 1 1 58%; min-height: 0; display: grid; place-items: center; overflow: hidden; padding: .4rem; } .kt-on .kt-pan { background: rgba(255,255,255,.55); } .kt-arka .kt-pan { background: var(--acik); }
.kt-pan svg { width: 100%; height: 100%; font-family: 'Baloo 2', sans-serif; font-weight: 700; display: block; }
.kt-yaz { flex: 1 1 36%; min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: .7rem .5rem 0; } .kt-on .kt-yaz p { font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: clamp(1.3rem, 3.1dvh, 1.75rem); line-height: 1.22; text-wrap: balance; } .kt-on .kt-yaz p.uzun { font-size: clamp(1.1rem, 2.6dvh, 1.42rem); }
.kt-arka .kt-yaz strong { font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: clamp(1.45rem, 3.6dvh, 2.05rem); line-height: 1.15; text-wrap: balance; } .kt-arka .kt-yaz strong.uzun { font-size: clamp(1.2rem, 2.9dvh, 1.55rem); } .kt-arka .kt-yaz p { font-weight: 600; font-size: clamp(.93rem, 2dvh, 1.05rem); line-height: 1.45; color: #474364; margin-top: .45rem; text-wrap: pretty; }
.kt-alan button { white-space: nowrap; font-weight: 800; font-size: 1rem; transition: transform .12s, opacity .2s; } .kt-alan button:active { transform: scale(.96); }
.kt-cevir, .kt-don { grid-row: 2; height: 3.6rem; border-radius: 1.3rem; padding: 0 1.5rem; background: #2D2A4A; color: #fff; } .kt-cevir { grid-column: 2; } .kt-don { background: #fff; color: inherit; }
.kt-d.tek .kt-alan { grid-template-columns: 1fr auto auto 1fr; } .kt-d.tek .kt-masa { grid-column: 1 / 5; } .kt-d.tek .kt-don { grid-column: 3; } .kt-d.tek .kt-yon { display: none; }
.kt-yer { grid-row: 2; display: grid; justify-items: center; gap: .55rem; --r: #C7401F; --z: #FFE1D8; } .kt-tek { grid-column: 1; } .kt-bil { grid-column: 3; --r: #0A7A5A; --z: #D2F3E6; }
.kt-yuva { width: 3.5rem; height: 5.1rem; border-radius: .7rem; border: 2px dashed var(--r); background: var(--z); color: var(--r); display: grid; place-items: center; transition: transform .2s cubic-bezier(.3,1.5,.5,1), box-shadow .2s; } .kt-yuva svg { width: 45%; height: auto; }
.kt-ad { display: flex; align-items: center; gap: .4rem; color: var(--r); background: rgba(255,255,255,.9); border-radius: .8rem; padding: .25rem .35rem .25rem .65rem; font-size: .95rem; } .kt-ad em { font-style: normal; min-width: 1.5rem; height: 1.5rem; padding: 0 .35rem; border-radius: .5rem; display: grid; place-items: center; font-size: .85rem; background: var(--r); color: #fff; font-variant-numeric: tabular-nums; } .kt-ad em.zip { animation: ktZip .28s; }
.kt-yer.yak .kt-yuva { transform: scale(1.12); box-shadow: 0 0 0 .35rem var(--z), 0 0 0 .5rem var(--r); }
.kt-yon { position: absolute; left: .8rem; right: .8rem; bottom: .9rem; display: flex; justify-content: space-between; opacity: 0; } .oyna .kt-yon { opacity: 1; transition: opacity .25s .35s; } .kt-yon span { display: inline-flex; align-items: center; gap: .35rem; height: 2.3rem; padding: 0 .8rem; border-radius: .8rem; font-weight: 800; font-size: .92rem; background: #FFE1D8; color: #B23616; transition: transform .2s cubic-bezier(.3,1.5,.5,1), opacity .2s; cursor: pointer; } .kt-yon span + span { background: #0A7A5A; color: #fff; } .kt-yon svg { width: 1.15rem; height: 1.15rem; }
.oyna .kt-yon svg { animation: ktOk 1.1s ease-in-out infinite; --o: -5px; } .oyna .kt-yon span + span svg { --o: 5px; } @keyframes ktOk { 50% { transform: translateX(var(--o)); } }
.kt-d.sagda .kt-yon span + span, .kt-d.solda .kt-yon span:first-child { transform: scale(1.14); } .kt-d.sagda .kt-yon span:first-child, .kt-d.solda .kt-yon span + span { opacity: .25; }
.kt-d.goster .kt-kart[data-y="0"] { transition: transform .5s cubic-bezier(.35,0,.3,1); } .kt-d.goster.sagda .kt-kart[data-y="0"] { transform: translateX(3rem) rotate(5deg); } .kt-d.goster.solda .kt-kart[data-y="0"] { transform: translateX(-3rem) rotate(-5deg); }
.kt-arka .kt-yaz { padding-bottom: 2.5rem; } .kt-d.tek .kt-arka .kt-yaz { padding-bottom: 0; }
@media (min-width: 860px) { .kt-alan { grid-template-columns: 1fr min(27.5rem, 62dvh) 1fr; } .kt-masa { grid-column: 2; } .kt-cevir { justify-self: center; } .kt-yer { grid-row: 1; gap: 1.3rem; } .kt-tek { justify-self: end; margin-right: clamp(1.5rem, 5vw, 5rem); } .kt-bil { justify-self: start; margin-left: clamp(1.5rem, 5vw, 5rem); } .kt-yuva { width: min(10rem, 24dvh); height: min(14.2rem, 34dvh); border-radius: 1.1rem; } .kt-ad { font-size: 1.1rem; padding: .35rem .45rem .35rem .85rem; } .kt-d.tek .kt-masa { grid-column: 1 / 5; } }
@keyframes ktZip { 40% { transform: scale(1.35); } }

.kt-son { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; align-items: center; padding: 1rem 0 1.5rem; } .kt-son h3 { font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: clamp(1.7rem, 5vw, 2.5rem); line-height: 1.15; text-align: center; text-wrap: balance; } .kt-son > p { font-weight: 600; font-size: 1.05rem; color: #474364; margin: .4rem 0 1.5rem; text-align: center; max-width: 34rem; }
.kt-alb { display: grid; grid-template-columns: repeat(auto-fit, minmax(9.4rem, 1fr)); gap: .8rem; width: min(100%, 58rem); } .kt-alb button { border-radius: 1.1rem; background: var(--renk); padding: .5rem; display: flex; flex-direction: column; text-align: center; animation: ktGel .4s cubic-bezier(.25,1.2,.45,1) var(--g) both; transition: transform .15s; } .kt-alb button:hover { transform: translateY(-4px) rotate(-1deg); } .kt-alb .kt-pan { flex: none; width: 100%; aspect-ratio: 16/10; border-radius: .8rem; background: rgba(255,255,255,.72); padding: .2rem; } .kt-alb button > span { display: block; margin: auto 0; font-weight: 800; font-size: .87rem; line-height: 1.3; padding: .5rem .2rem .25rem; }
.kt-alb .kt-pan .kn { font-size: calc(var(--b) * .42rem); } .kt-alb .kt-pan .kp, .kt-alb .kt-pan .kl, .kt-alb .kt-pan .kz { zoom: .42; }
@keyframes ktGel { from { opacity: 0; transform: translateY(18px) rotate(3deg); } }
.kt-dug { display: flex; flex-wrap: wrap; justify-content: center; gap: .7rem; margin-top: 1.6rem; } .kt-dug button { height: 3.3rem; padding: 0 1.6rem; border-radius: 1.2rem; background: #fff; font-weight: 800; display: inline-flex; align-items: center; gap: .5rem; } .kt-dug button:first-child { background: #2D2A4A; color: #fff; } .kt-dug svg { width: 1.15rem; height: 1.15rem; }

.kt-d .kes { display: inline-flex; flex-direction: column; vertical-align: middle; font-size: .74em; line-height: 1.08; text-align: center; margin: 0 .14em; } .kt-d .kes i { font-style: normal; padding: 0 .22em; } .kt-d .kes i + i { border-top: .09em solid currentColor; }
.kt-pan .kn { font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: calc(var(--b) * 1rem); line-height: 1.25; text-align: center; display: grid; gap: .1em; font-variant-numeric: tabular-nums; } .kt-pan .kn p { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 0 .28em; } .kt-pan .kn .sor { display: inline-grid; justify-items: center; } .kt-pan .kn .sor > * { grid-area: 1/1; } .kt-pan .kn span { display: inline-block; } .kt-pan .kn .sor { display: inline-grid; } .kt-pan .kn .bos { place-self: center stretch; height: .95em; min-width: .7em; border-radius: .22em; border: .07em dashed rgba(45,42,74,.38); } .kt-pan .kn .kes { display: inline-flex; }
@media (max-width: 480px) { .kt-deste .kt-pan .kn { font-size: calc(var(--b) * .82rem); } }
.kt-pan .kp { display: flex; flex-wrap: wrap; justify-content: center; gap: .45rem; max-width: 20rem; } .kt-pan .kp i { font-style: normal; min-width: 2.9rem; height: 2.9rem; padding: 0 .7rem; border-radius: .9rem; display: grid; place-items: center; background: #fff; box-shadow: 0 4px 0 #D9CEAE; font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: 1.3rem; } .kt-pan .kp.cok i { min-width: 2.35rem; height: 2.35rem; font-size: 1.1rem; padding: 0 .4rem; border-radius: .7rem; }
.kt-pan .kl { display: grid; gap: .4rem; width: 100%; max-width: 21rem; list-style: none; padding: 0 .3rem; margin: 0; } .kt-pan .kl li { display: flex; align-items: center; gap: .6rem; background: #fff; border-radius: .9rem; padding: .35rem .7rem .35rem .4rem; font-weight: 700; font-size: .97rem; line-height: 1.25; text-align: left; min-height: 2.6rem; } .kt-pan .kl b { width: 1.9rem; height: 1.9rem; flex-shrink: 0; border-radius: .65rem; display: grid; place-items: center; background: #2D2A4A; color: #fff; font-family: 'Baloo 2', sans-serif; }
.kt-pan .kz { display: grid; grid-template-columns: 1fr 1fr; gap: .6rem; width: 100%; height: 100%; padding: .2rem; } .kt-pan .kz > div { border-radius: 1rem; padding: .5rem; display: flex; flex-direction: column; gap: .35rem; background: #D5F3E8; min-width: 0; } .kt-pan .kz .z1 { background: #E6DEFF; } .kt-pan .kz b { text-align: center; font-family: 'Baloo 2', sans-serif; font-size: 1.05rem; line-height: 1.2; } .kt-pan .kz span { background: #fff; border-radius: .7rem; padding: .35rem .5rem; font-weight: 700; font-size: .86rem; line-height: 1.25; text-align: center; }

/* Canlı çizim: .c ön yüzde gizli, arka yüzde (.oyna) sırayla gelir; .git ön yüzde yerinde, arkada yerine kayar */
.kt-pan .c { opacity: 0; transform-box: fill-box; transform-origin: center; } .kt-d .son .c { opacity: 1; } .kt-d .son .gider { opacity: 0; } .kt-d .son .git { transform: translate(var(--x), var(--y)) rotate(var(--a)); } .kt-d .son .sec { background: var(--r); color: #fff; box-shadow: 0 4px 0 var(--g); }
.kt-d .oyna .c { animation: ktPop .4s cubic-bezier(.3,1.6,.5,1) var(--d) both; } .kt-d .oyna .c.sol { animation: ktSol .4s var(--d) both; } .kt-d .oyna .c.dus { animation: ktDus .42s cubic-bezier(.3,1.3,.5,1) var(--d) both; } .kt-d .oyna .c.boy { transform-origin: 50% 100%; animation: ktBoy .5s cubic-bezier(.3,1.3,.5,1) var(--d) both; } .kt-d .oyna .c.en { transform-origin: 0 50%; animation: ktEn 1.5s cubic-bezier(.4,.1,.4,1) var(--d) both; }
.kt-d .oyna .c.ciz { animation: ktSol .05s var(--d) both; } .kt-d .oyna .c.ciz path { stroke-dasharray: 1; animation: ktCiz .42s ease-out var(--d) both; } .kt-d .oyna .gider { animation: ktSol .2s var(--d) reverse both; } .kt-d .oyna .git { animation: ktGit .8s cubic-bezier(.4,.1,.2,1) var(--d) both; } .kt-d .oyna .git.uzun { animation: ktGit 1.5s cubic-bezier(.4,.1,.4,1) var(--d) both; } .kt-d .oyna .sec { animation: ktSec .4s cubic-bezier(.3,1.5,.5,1) var(--d) both; }
@keyframes ktPop { from { opacity: 0; transform: scale(.3); } to { opacity: 1; transform: none; } } @keyframes ktSol { from { opacity: 0; } to { opacity: 1; } } @keyframes ktDus { from { opacity: 0; transform: translateY(-26px); } to { opacity: 1; transform: none; } } @keyframes ktBoy { from { opacity: 0; transform: scaleY(0); } to { opacity: 1; transform: none; } } @keyframes ktEn { from { opacity: 1; transform: scaleX(0); } to { opacity: 1; transform: none; } } @keyframes ktCiz { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
@keyframes ktGit { from { transform: none; } to { transform: translate(var(--x), var(--y)) rotate(var(--a)); } } @keyframes ktSec { 50% { transform: translateY(-7px) scale(1.1); } to { background: var(--r); color: #fff; box-shadow: 0 4px 0 var(--g); } }
@media (max-height: 620px) { .kt-yuz { padding: .6rem .7rem .8rem; } .kt-tur { padding-bottom: .3rem; } .kt-cevir, .kt-don { height: 3rem; } .kt-yon { bottom: .6rem; } .kt-yon span { height: 1.9rem; font-size: .82rem; } .kt-arka .kt-yaz { padding-bottom: 1.9rem; } .kt-pan .kl { gap: .2rem; } .kt-pan .kl li { font-size: .82rem; padding-block: .15rem; } }
@media (max-height: 720px) and (max-width: 859px) { .kt-deste { height: calc(100% - 2.4rem); margin-bottom: 1.3rem; } .kt-alan { gap: .2rem .6rem; } .kt-yer { gap: .3rem; } .kt-yuva { width: 2.4rem; height: 3.3rem; } .kt-ad { font-size: .85rem; padding-block: .1rem; } .kt-yuz { padding: .6rem .6rem .7rem; } .kt-tur { padding-bottom: .25rem; } .kt-yon { bottom: .55rem; left: .6rem; right: .6rem; } .kt-yon span { height: 1.8rem; font-size: .82rem; } .kt-yaz { padding-top: .35rem; } .kt-arka .kt-yaz { padding-bottom: 1.75rem; } .kt-arka .kt-yaz p { margin-top: .25rem; line-height: 1.35; } .kt-pan .kl { gap: .2rem; } .kt-pan .kl li { font-size: .82rem; padding-block: .1rem; min-height: 2.2rem; } }
@media (max-height: 500px) and (min-width: 560px) { .kt-sar { padding-block: .5rem; gap: .3rem; } .kt-ik { height: 2.4rem; } .kt-alan, .kt-d.tek .kt-alan { gap: .2rem .6rem; } .kt-alan { grid-template-columns: 1fr min(34rem, 60vw) 1fr; } .kt-masa { grid-column: 2; } .kt-deste { width: 100%; height: calc(100% - 1.5rem); margin-bottom: .8rem; } .kt-d.tek .kt-deste { width: min(34rem, 60vw); } .kt-kart[data-y="1"] { transform: translateY(.9rem) scale(.96) rotate(1deg); } .kt-kart[data-y="2"] { transform: translateY(1.5rem) scale(.92) rotate(-1.2deg); }
.kt-yuz { display: grid; grid-template: auto minmax(0, 1fr) / 1fr 1fr; gap: 0 .7rem; padding: .6rem; } .kt-tur { grid-column: 2; grid-row: 1; padding: .2rem .5rem; text-align: right; } .kt-pan { grid-column: 1; grid-row: 1 / 3; align-self: stretch; } .kt-yaz { grid-column: 2; grid-row: 2; padding-top: 0; } .kt-arka .kt-yaz { grid-row: 1 / 3; padding-bottom: 2rem; } .kt-arka .kt-yaz p { font-size: .88rem; line-height: 1.35; } .kt-yon { left: calc(50% + .2rem); } .kt-yon span { padding: 0 .55rem; font-size: .78rem; }
.kt-cevir, .kt-don { height: 2.4rem; justify-self: center; } .kt-yer { grid-row: 1; } .kt-tek { margin-right: .8rem; justify-self: end; } .kt-bil { margin-left: .8rem; justify-self: start; } .kt-yuva { width: 6.4rem; height: 3.7rem; } .kt-pan .kl { gap: .15rem; } .kt-pan .kl li { font-size: .76rem; padding-block: 0; min-height: 2rem; } .kt-deste .kt-pan .kn { font-size: calc(var(--b) * .66rem); } .kt-pan .kp { zoom: .8; } .kt-pan .kz span { padding: .2rem .35rem; font-size: .76rem; } .kt-pan .kz > div { gap: .2rem; padding: .3rem; } }
@media (prefers-reduced-motion: reduce) { .kt-d *, .kt-yel i { animation-duration: .01s !important; animation-delay: 0s !important; transition-duration: .01s !important; animation-iteration-count: 1 !important; } }`;
function css() { if (document.getElementById('kt-css')) return; const s = document.createElement('style'); s.id = 'kt-css'; s.textContent = CSS; document.head.append(s); }

export function kartGiris(id) {
  if (!kartVar(id)) return ''; css();
  return `<button type="button" class="kt-giris" data-kart="${id}"><span class="kt-yel" aria-hidden="true"><i></i><i></i><i>${icon('lightbulb', '', 2.2)}</i></span><span><b>Bilgi Kartları</b><small>${KART_SAYISI} kart. Çevir, hatırla, desteyi bitir.</small></span><span class="kt-git">${kartBitti(id) ? 'Yeniden' : 'Başla'}</span></button>`;
}

// ---------- ses ----------
let ac = null, sesli = true; try { sesli = localStorage.getItem('sim-ses') !== '0'; } catch { /* gizli sekme */ }
function nota(f, guc, sure, gec = 0) { if (!sesli) return; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const t = ac.currentTime + gec, g = ac.createGain(), o = ac.createOscillator(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(guc, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + sure); o.frequency.value = f; o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + sure); } catch { /* ses yok */ } }
function kagit() { if (!sesli) return; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const n = ac.sampleRate * .16 | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n) ** 2; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = .7; g.gain.value = .22; s.connect(f); f.connect(g); g.connect(ac.destination); s.start(); } catch { /* ses yok */ } }

export function kartAc(id, kapaninca) {
  if (!kartVar(id)) return; css();
  const ad = konuListesi(`${dosyasi(id)}. Sınıf`).find(k => k.id === id)?.ad || 'Bilgi Kartları';
  const d = document.createElement('dialog'); d.className = 'kt-d'; d.setAttribute('aria-label', `${ad} bilgi kartları`);
  document.body.append(d); d.showModal(); document.documentElement.style.overflow = 'hidden';
  d.addEventListener('close', () => { d.remove(); document.documentElement.style.overflow = ''; kapaninca?.(); });
  d.addEventListener('keydown', e => e.stopPropagation());   // ders videosunun kısayolları çalışmasın
  Promise.all([import(`./kart/${dosyasi(id)}.js`), import('./kart/cizim.js')]).then(([m, c]) => { if (d.open) deste(d, id, ad, m.default[id], c.kesir); }).catch(e => {
    console.error('Bilgi kartları açılamadı', e);
    d.innerHTML = '<div class="kt-sar"><div class="kt-son" style="justify-content:center"><h3>Kartlar açılamadı</h3><p>İnternetini kontrol edip yeniden dene.</p><div class="kt-dug"><button type="button">Kapat</button></div></div></div>';
    d.querySelector('button').addEventListener('click', () => d.close());
  });
  return d;
}

function deste(d, id, ad, kartlar, kesir) {
  const n = kartlar.length;
  let sira, sol, sag, tekrar, gecmis, yuzu, bak, ogretti;   // sira: ortadaki deste, sol/sag: yanda biriken kartlar, bak: bitiş ekranından açılan tek kart
  let sonuc = null;
  const ust = ic => `<div class="kt-sar"><div class="kt-ust"><div><h2>${ad}</h2><div class="kt-cub" aria-hidden="true">${kartlar.map(() => '<i></i>').join('')}</div></div>${ic}<button type="button" class="kt-ik" data-ses></button><button type="button" class="kt-ik" data-kapat aria-label="Kartları kapat">${icon('x', '', 2.6)}</button></div>`;
  const $ = s => d.querySelector(s);
  const sesKur = () => { const b = $('[data-ses]'), ciz = () => { b.innerHTML = icon(sesli ? 'volume-2' : 'volume-x', '', 2.4); b.setAttribute('aria-label', sesli ? 'Sesi kapat' : 'Sesi aç'); }; ciz(); b.onclick = () => { sesli = !sesli; try { localStorage.setItem('sim-ses', sesli ? '1' : '0'); } catch { /* gizli sekme */ } ciz(); nota(523, .09, .2); }; $('[data-kapat]').onclick = () => bak ? bitis() : d.close(); };
  const cubuk = () => d.querySelectorAll('.kt-cub i').forEach((b, i) => b.classList.toggle('var', i < sag.length));
  const uzun = (t, s) => t.length > s ? ' class="uzun"' : '';

  function kartYap(i, y) {
    const [t, soru, cevap, acik, ciz] = kartlar[i], [ta, renk, ac_] = TUR[t], el = document.createElement('article'); el.className = 'kt-kart'; el.dataset.i = i; el.dataset.y = y; el.style.cssText = `--renk:${renk};--acik:${ac_};z-index:${9 - y}`;
    el.innerHTML = `<div class="kt-egik"><div class="kt-ic"><div class="kt-yuz kt-on"><div class="kt-tur">${ta}</div><div class="kt-pan">${ciz}</div><div class="kt-yaz"><p${uzun(soru, 62)}>${kesir(soru)}</p></div></div><div class="kt-yuz kt-arka" aria-hidden="true"><div class="kt-pan">${ciz}</div><div class="kt-yaz"><strong${uzun(cevap, 26)}>${kesir(cevap)}</strong><p>${kesir(acik)}</p></div><div class="kt-yon" aria-hidden="true"><span data-yon="sol">${icon('arrow-left', '', 2.8)}Tekrar sor</span><span data-yon="sag">Biliyorum${icon('arrow-right', '', 2.8)}</span></div></div></div></div>`;
    return el;
  }
  const ustteki = () => $('.kt-kart[data-y="0"]');
  const yon = (x, goster) => { d.classList.toggle('sagda', x > 0); d.classList.toggle('solda', x < 0); d.classList.toggle('goster', !!goster); $('.kt-bil')?.classList.toggle('yak', x > 0); $('.kt-tek')?.classList.toggle('yak', x < 0); };
  const onYuz = e => { const a = e.querySelector('.kt-arka'); e.querySelector('.kt-ic').classList.remove('cev'); a.classList.remove('oyna'); a.setAttribute('aria-hidden', 'true'); e.querySelector('.kt-on').removeAttribute('aria-hidden'); };
  function yiginlar(al) {   // soldaki ve sağdaki kartları yuvalarının üstüne dizer
    const r = $('.kt-deste').getBoundingClientRect();
    for (const [l, s] of [[sol, '.kt-tek'], [sag, '.kt-bil']]) {
      const h = $(s + ' .kt-yuva'), q = h.getBoundingClientRect(), x = q.left + q.width / 2 - r.left - r.width / 2, y = q.top + q.height / 2 - r.top - r.height / 2, o = Math.min(h.offsetWidth / r.width, h.offsetHeight / r.height), k = h.offsetWidth / 160;
      l.forEach((i, no) => { const e = al(i); e.dataset.y = 'y'; e.style.zIndex = 10 + no; onYuz(e); e.querySelector('.kt-egik').style.transform = ''; e.style.transform = `translate(${(x + ((no * 31 + i * 7) % 9 - 4) * 2.2 * k).toFixed(1)}px, ${(y - no * 3 * k).toFixed(1)}px) rotate(${(no * 47 + i * 13) % 19 - 9}deg) scale(${o.toFixed(3)})`; });
    }
  }
  function diz() {   // her kartı yerine koyar: ortadaki deste, soldaki ve sağdaki yığın
    const m = $('.kt-deste'), var_ = new Map([...m.children].map(e => [+e.dataset.i, e])), al = i => { let e = var_.get(i); if (!e) { e = kartYap(i, 3); m.append(e); void e.offsetWidth; } var_.delete(i); return e; };
    yon(0); sira.slice(0, 3).forEach((i, y) => { const e = al(i); e.dataset.y = y; e.style.zIndex = 9 - y; e.style.transform = ''; onYuz(e); });
    if (!bak) yiginlar(al);
    for (const e of var_.values()) { if (e.dataset.y === 'y') { e.dataset.y = 3; e.style.zIndex = 5; e.style.transform = ''; setTimeout(() => { if (e.dataset.y === '3') e.remove(); }, 450); } else e.remove(); }
    yuzu = false; const e = ustteki(); if (e) d.style.setProperty('--zemin', e.style.getPropertyValue('--acik')); durum();
  }
  function durum() {
    cubuk(); const g = $('[data-geri]'); if (g) g.disabled = !gecmis.length || !sira.length;
    if (!bak) for (const [s, l] of [['.kt-tek', sol], ['.kt-bil', sag]]) { const b = $(s); b.disabled = !yuzu; b.querySelector('em').textContent = l.length; }
    const [, soru, cevap, acik] = kartlar[sira[0]] || []; $('.kt-okur').textContent = yuzu ? `Cevap: ${cevap}. ${acik} Biliyorsan sağ ok, tekrar sormak için sol ok.` : soru || '';
  }
  // İlk kartta: kart önce sağa, sonra sola eğilir; gideceği yer yanar
  function ogret(e) {
    const bekle = () => yuzu && !ogretti && e === ustteki() && !e.classList.contains('tut'); let no = 0;
    const adim = () => { if (!bekle()) return; const x = [1, 0, -1, 0][no++]; yon(x, true); if (no < 4) setTimeout(adim, x ? 950 : 420); else { ogretti = true; setTimeout(() => { if (e === ustteki() && !e.classList.contains('tut')) yon(0); }, 500); } };
    setTimeout(adim, 1500);
  }
  function cevir() {
    const e = ustteki(); if (!e) return; yuzu = !yuzu; kagit();
    const ic = e.querySelector('.kt-ic'), arka = e.querySelector('.kt-arka'); ic.style.transform = ''; ic.classList.toggle('cev', yuzu); arka.classList.remove('oyna'); yon(0); arka.setAttribute('aria-hidden', !yuzu); e.querySelector('.kt-on').setAttribute('aria-hidden', yuzu);
    if (yuzu) { void arka.offsetWidth; setTimeout(() => { if (e.isConnected && ic.classList.contains('cev')) arka.classList.add('oyna'); }, 200); if (!ogretti && !bak) ogret(e); }
    durum();
  }
  const ani = () => ({ sira: [...sira], sol: [...sol], sag: [...sag], tekrar: new Set(tekrar) });
  function at(bildi) {
    const e = ustteki(); if (!e || !yuzu) return; if (bak) { bitis(); return; }
    gecmis.push(ani()); const i = sira.shift(); if (bildi) sag.push(i); else { tekrar.add(i); sol.push(i); }
    ogretti = true; e.classList.remove('tut'); diz();
    if (bildi) { nota(587, .1, .25); nota(880, .07, .3, .07); } else nota(294, .1, .22);
    const s = $(bildi ? '.kt-bil em' : '.kt-tek em'); s.classList.remove('zip'); void s.offsetWidth; s.classList.add('zip');
    if (sira.length) return;
    // Deste bitti: soldakiler ortaya döner, sol da boşsa bitiş ekranı açılır
    setTimeout(() => { if (!d.open || sira.length) return; if (sol.length) { sira = sol; sol = []; kagit(); diz(); return; } sonuc = { tekrar: tekrar.size }; try { localStorage.setItem('kart-' + id, '1'); } catch { /* gizli sekme */ } bitis(); }, 850);
  }
  function geriAl() { if (!gecmis.length || !sira.length) return; ({ sira, sol, sag, tekrar } = gecmis.pop()); kagit(); diz(); }

  function oyna(liste, tek) {
    sira = liste; bak = tek; gecmis = []; ogretti = false; d.classList.toggle('tek', !!tek); if (!tek) { sol = []; sag = []; tekrar = new Set(); }
    const yer = (c, a, o) => `<button type="button" class="kt-yer ${c}"><span class="kt-yuva" aria-hidden="true">${icon(o, '', 2.4)}</span><span class="kt-ad">${a}<em>0</em></span></button>`, cv = '<button type="button" class="kt-cevir">Çevir</button>';
    d.innerHTML = `${ust(tek ? '' : `<button type="button" class="kt-ik" data-geri aria-label="Önceki kart">${icon('undo', '', 2.4)}</button>`)}<div class="kt-alan"><div class="kt-masa"><div class="kt-deste"></div></div>
      ${tek ? `${cv}<button type="button" class="kt-don">Kartlara dön</button>` : yer('kt-tek', 'Tekrar sor', 'arrow-left') + cv + yer('kt-bil', 'Biliyorum', 'arrow-right')}</div><p class="sr-only kt-okur" aria-live="polite"></p></div>`;
    sesKur(); $('.kt-cevir').onclick = cevir; if (tek) $('.kt-don').onclick = bitis; else { $('[data-geri]').onclick = geriAl; $('.kt-bil').onclick = () => at(true); $('.kt-tek').onclick = () => at(false); }
    diz(); tutKur(); $('.kt-cevir').focus({ preventScroll: true });
  }

  // Parmakla: ön yüz sürüklenince kart parmağı izleyerek döner, arka yüz sürüklenince desteye atılır; dokununca çevrilir
  function tutKur() {
    const m = $('.kt-deste'); let t = null;
    const yak = x => yon(Math.abs(x) > 40 ? x : 0);
    m.addEventListener('pointerdown', ev => { const e = ev.target.closest('.kt-kart'); if (!e || e !== ustteki() || ev.button) return; if (d.classList.contains('goster')) { ogretti = true; yon(0); } t = { e, hedef: ev.target.closest('[data-yon]')?.dataset.yon, x: ev.clientX, y: ev.clientY, no: ev.pointerId, dx: 0, oynadi: false }; try { m.setPointerCapture(ev.pointerId); } catch { /* eski tarayıcı */ } });
    m.addEventListener('pointermove', ev => {
      if (!t) { if (ev.pointerType === 'mouse') egil(ev); return; } if (ev.pointerId !== t.no) return; t.dx = ev.clientX - t.x; const dy = ev.clientY - t.y; if (!t.oynadi && Math.hypot(t.dx, dy) < 7) return; if (!t.oynadi) { t.oynadi = true; t.e.classList.add('tut'); t.e.querySelector('.kt-egik').style.transform = ''; }
      if (yuzu) { t.e.style.transform = `translate(${t.dx}px, ${dy * .5}px) rotate(${t.dx * .06}deg)`; if (!bak) yak(t.dx); } else t.e.querySelector('.kt-ic').style.transform = `rotateY(${Math.max(-180, Math.min(180, t.dx / m.offsetWidth * 200))}deg)`;
    });
    const birak = ev => {
      if (!t || ev.pointerId !== t.no) return; const q = t; t = null; yak(0); q.e.classList.remove('tut'); if (q.e !== ustteki()) return;
      const iptal = ev.type === 'pointercancel';
      if (!q.oynadi) { if (!iptal) yuzu && q.hedef && !bak ? at(q.hedef === 'sag') : cevir(); return; }
      if (!yuzu) { const ic = q.e.querySelector('.kt-ic'); if (!iptal && Math.abs(q.dx) > 55) { if (q.dx < 0) { ic.style.transition = 'none'; const a = Math.max(-180, q.dx / m.offsetWidth * 200); ic.style.transform = `rotateY(${a + 360}deg)`; void ic.offsetWidth; ic.style.transition = ''; } cevir(); } else ic.style.transform = ''; return; }
      if (!iptal && Math.abs(q.dx) > 90) at(q.dx > 0); else q.e.style.transform = '';
    };
    m.addEventListener('pointerup', birak); m.addEventListener('pointercancel', birak);
    const egil = ev => { const e = ustteki(); if (!e) return; const r = m.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height; e.querySelector('.kt-egik').style.transform = `rotateX(${((.5 - y) * 9).toFixed(1)}deg) rotateY(${((x - .5) * 11).toFixed(1)}deg)`; e.style.setProperty('--px', `${(x * 100).toFixed(0)}%`); e.style.setProperty('--py', `${(y * 100).toFixed(0)}%`); };
    m.addEventListener('pointerleave', () => { const e = ustteki(); if (e && !t) e.querySelector('.kt-egik').style.transform = ''; });
  }

  function bitis() {
    bak = false; d.style.setProperty('--zemin', '#FFF3CF'); const k = sonuc.tekrar;
    d.innerHTML = `${ust('')}<div class="kt-son"><h3 tabindex="-1" style="outline:none">${n} kartın hepsini bildin</h3><p>${k ? `${k} kartı bir kez daha sordun, sonunda onları da bildin.` : 'Hiçbirini ikinci kez sormadın.'} Açmak istediğin karta dokun.</p>
      <div class="kt-alb">${kartlar.map(([t, soru, , , ciz], i) => `<button type="button" data-no="${i}" style="--renk:${TUR[t][1]};--g:${(i * .05).toFixed(2)}s"><div class="kt-pan son">${ciz}</div><span>${kesir(soru)}</span></button>`).join('')}</div>
      <div class="kt-dug"><button type="button" data-bastan>${icon('rotate-ccw', '', 2.4)}Karıştır, baştan başla</button><button type="button" data-tamam>Kapat</button></div></div></div>`;
    sesKur(); cubuk(); $('h3').focus({ preventScroll: true });
    d.querySelectorAll('[data-no]').forEach(b => b.onclick = () => oyna([+b.dataset.no], true)); $('[data-tamam]').onclick = () => d.close();
    $('[data-bastan]').onclick = () => { const l = kartlar.map((_, i) => i); for (let i = l.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } oyna(l); };
  }
  d.addEventListener('cancel', e => { if (bak) { e.preventDefault(); bitis(); } });
  d.addEventListener('keydown', e => { if (!$('.kt-deste') || e.target.closest?.('button') && (e.key === ' ' || e.key === 'Enter')) return; if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); cevir(); } else if (e.key === 'ArrowRight') at(true); else if (e.key === 'ArrowLeft') at(false); });
  const boyut = () => { const m = $('.kt-deste'); if (!m || bak) return; m.classList.add('donuk'); yiginlar(i => m.querySelector(`[data-i="${i}"]`)); void m.offsetWidth; m.classList.remove('donuk'); };
  addEventListener('resize', boyut); d.addEventListener('close', () => removeEventListener('resize', boyut));
  oyna(kartlar.map((_, i) => i));
}

document.addEventListener('click', e => { const b = e.target.closest?.('[data-kart]'); if (b) kartAc(b.dataset.kart, () => { const g = b.querySelector('.kt-git'); if (g && kartBitti(b.dataset.kart)) g.textContent = 'Yeniden'; if (b.isConnected) b.focus({ preventScroll: true }); }); });
