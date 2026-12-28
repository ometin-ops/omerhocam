// Oyunlar > Mendil Kapmaca.
// Okul bahçesinde iki koşucu: sen (Mor) ve sanal rakip (Turuncu). Ortada ebe mendili havada tutar.
// Her turda bir soru gelir; soruyu doğru cevaplayan koşar, mendili kapar ve kendi çizgisine döner.
// Rakip de doğru cevaplayıp peşine düşerse ve çizgiye varmadan yakalarsa puan kovalayanın olur.
// İlk 5 puana ulaşan kazanır. Sorular öğrencinin sınıfında bugüne kadar işlenen konulardan gelir.
import { icon } from './ikon.js';
import { TEAM, gorunus, headSvg, faceBadge, hash } from './halat-sahne.js';
import { konuHavuzu, soruUret } from './halat-sorular.js';

const W = 1000, H = 440, G = 380;                 // sahne ölçüsü, zemin çizgisi
const HOME = { A: 150, B: 850 }, MID = 500, SC = 1.2;
const V_RUN = 390, V_CARRY = 270, V_CHASE = 345, V_WALK = 430, YAKALA = 30, KAP = 14;
const HEDEF = 5, MAX_TUR = 9, TUR_SURE = 22000;
const SEVIYE = {
  kolay: { ad: 'Kolay', ilk: [5600, 9000], p: .6, tekrar: [2000, 3400], renk: '#3CC9A6', acik: '#DDF7EF', koyu: '#138A6C', metin: 'Rakip düşünerek cevaplar. Isınmak için ideal.' },
  orta: { ad: 'Orta', ilk: [3900, 6600], p: .72, tekrar: [1600, 2700], renk: '#FFC94D', acik: '#FFF4D6', koyu: '#9A6B00', metin: 'Hızlı ama ara sıra yanılır. Dengeli bir yarış.' },
  zor: { ad: 'Zor', ilk: [2600, 4600], p: .84, tekrar: [1200, 2100], renk: '#FF8A6B', acik: '#FFE6E0', koyu: '#C2412A', metin: 'Çok hızlı koşar. Mendili kapmak için hızlı düşün!' },
};
const RAKIPLER = ['Ece', 'Kaan', 'Defne', 'Arda', 'Zeynep', 'Emir', 'Nehir', 'Mira', 'Efe', 'Lina', 'Deniz', 'Ada'];

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const arada = (R, [a, b]) => a + R() * (b - a);

// ------------------------------------------------------------------
// ÇİZİM
// ------------------------------------------------------------------
const limb = (d, c, w) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const shoe = (x, y, T) => `<g transform="translate(${x} ${y})"><path d="M-8 0 Q-9 -7 -2 -7 L4 -6 Q11 -4 11 0 Z" fill="#fff"/><rect x="-9" y="-1.5" width="21" height="4" rx="2" fill="${T.koyu}"/><path d="M0 -6 l3 4" stroke="${T.renk}" stroke-width="1.8"/></g>`;

// Koşucu (sağa bakar, ayaklar 0,0). Kol/bacaklar kendi eklem noktalarında döner.
function kisi(id, team, cls = 'idle') {
  const g = gorunus(id), T = TEAM[team], [skin] = g.skin;
  const leg = (c, k, col) => `<g transform="translate(${k} -48)"><g class="mk-leg ${c}">${limb('M0 0 L4 21 L0 41', col, 11)}${shoe(2, 44, T)}</g></g>`;
  const arm = (c, col) => `<g transform="translate(0 -83)"><g class="mk-arm ${c}">${limb('M0 0 Q7 12 15 16', skin, 8.5)}${limb('M0 0 L4 8', col, 10.5)}<circle cx="15.5" cy="16" r="5" fill="${skin}"/></g></g>`;
  return `<g class="hl-team mood-n mk-p ${cls}"><g class="mk-bob"><g class="mk-lean">
    ${arm('mk-a2', T.koyu)}
    ${leg('mk-l2', 3, '#3B4170')}
    <g class="mk-up2">${limb('M-3 -84 Q-12 -112 -12 -138', skin, 8.5)}<circle cx="-12" cy="-140" r="5.4" fill="${skin}"/></g>
    ${limb('M0 -50 L-1 -86', T.forma, 27)}${limb('M-6 -60 L-6 -80', T.serit, 5)}
    <rect x="-13" y="-60" width="26" height="15" rx="6" fill="#2F3456"/>
    ${leg('mk-l1', -3, '#2F3456')}
    ${headSvg(g, 1, -106, team)}
    ${arm('mk-a1', T.forma)}
    <g class="mk-up1">${limb('M3 -84 Q12 -112 12 -138', skin, 8.5)}${limb('M3 -84 L6 -94', T.forma, 10.5)}<circle cx="12" cy="-140" r="5.4" fill="${skin}"/></g>
  </g></g></g>`;
}

// Ebe: önden görünür, hakem formalı; mendili başının üstünde tutar.
function ebeSvg() {
  const skin = '#F0C29E', shade = '#DDA47C';
  return `<g transform="translate(${MID} ${G - 26}) scale(1.06)" class="mk-ebe" data-ebe>
    <ellipse cx="0" cy="2" rx="30" ry="6" fill="#173512" opacity=".22"/>
    <rect x="-12" y="-48" width="9.5" height="45" rx="4.5" fill="#2F3456"/><rect x="2.5" y="-48" width="9.5" height="45" rx="4.5" fill="#3B4170"/>
    <path d="M-17 -2 q0 -6 7 -6 h4 v8z M17 -2 q0 -6 -7 -6 h-4 v8z" fill="#fff"/>
    <rect x="-15" y="-56" width="30" height="14" rx="5" fill="#1E1E2E"/>
    <rect x="-20" y="-94" width="40" height="44" rx="12" fill="url(#mkStripe)"/>
    <path d="M-8 -94 l8 9 l8 -9" fill="none" stroke="#1E1E2E" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-6 -92 q6 22 9 24" stroke="#E5484D" stroke-width="1.6" fill="none"/><rect x="0" y="-70" width="8" height="5" rx="2" fill="#C9CDD8" stroke="#8A8FA3" stroke-width="1"/>
    ${limb('M-18 -88 Q-30 -70 -26 -52', skin, 8.5)}${limb('M-18 -88 L-22 -80', '#1E1E2E', 10)}<circle cx="-26" cy="-50" r="5.2" fill="${skin}"/>
    <rect x="-6" y="-104" width="12" height="12" rx="4" fill="${shade}"/>
    <circle cx="0" cy="-116" r="19" fill="${skin}"/>
    <path d="M-19 -118 Q-18 -138 0 -138 Q18 -138 19 -118 Q10 -126 0 -126 Q-10 -126 -19 -118Z" fill="#1E1E2E"/>
    <path d="M-20 -121 Q0 -131 20 -121 L27 -118 Q0 -124 -20 -117Z" fill="#E5484D"/>
    <circle cx="-19" cy="-114" r="4" fill="${skin}" stroke="${shade}" stroke-width="1.5"/><circle cx="19" cy="-114" r="4" fill="${skin}" stroke="${shade}" stroke-width="1.5"/>
    <circle cx="-8" cy="-107" r="3.4" fill="#FF8FA3" opacity=".45"/><circle cx="8" cy="-107" r="3.4" fill="#FF8FA3" opacity=".45"/>
    <g class="eb-h"><path d="M-10 -115 q3 -4 6 0 M4 -115 q3 -4 6 0" stroke="#2D2A4A" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M-6 -104 q6 6 12 0" stroke="#2D2A4A" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>
    <g class="eb-o"><circle cx="-7" cy="-115" r="3.2" fill="#fff" stroke="#2D2A4A" stroke-width="1.5"/><circle cx="-7" cy="-115" r="1.4" fill="#2D2A4A"/><circle cx="7" cy="-115" r="3.2" fill="#fff" stroke="#2D2A4A" stroke-width="1.5"/><circle cx="7" cy="-115" r="1.4" fill="#2D2A4A"/><ellipse cx="0" cy="-103" rx="3.4" ry="4.2" fill="#7A2E3A"/></g>
    <g class="eb-arm">${limb('M17 -88 Q34 -128 2 -170', skin, 8.5)}${limb('M17 -88 L22 -80', '#1E1E2E', 10)}<circle cx="0" cy="-172" r="5.6" fill="${skin}"/></g>
    <g class="eb-down">${limb('M17 -88 Q30 -70 26 -52', skin, 8.5)}${limb('M17 -88 L22 -80', '#1E1E2E', 10)}<circle cx="26" cy="-50" r="5.2" fill="${skin}"/></g>
  </g>`;
}
const EBE_EL = [MID, G - 26 - 172 * 1.06];

function mendilSvg() {
  return `<g data-mendil transform="translate(${EBE_EL[0]} ${EBE_EL[1]})"><g data-mflip><g transform="scale(.86)"><g class="mk-cloth">
    <path d="M0 0 C 9 3 20 12 19 34 C 11 41 -4 44 -15 37 C -18 19 -10 6 0 0Z" fill="#E5484D"/>
    <path d="M0 0 C 4 10 4 26 1 40" stroke="#B8323A" stroke-width="1.6" fill="none" opacity=".7"/>
    ${[[7, 12], [12, 25], [-7, 22], [-2, 33], [3, 20], [-9, 33], [13, 34]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.1" fill="#fff" opacity=".92"/>`).join('')}
    <path d="M19 34 C 11 41 -4 44 -15 37" stroke="#fff" stroke-width="2" fill="none" stroke-dasharray="3 3" opacity=".8"/>
  </g></g></g></g>`;
}

function arkaPlan() {
  const bunt = (y0, n, off) => {
    const C = ['#6C5CE7', '#FFC94D', '#FF8A4C', '#3CC9A6', '#FF7EB3', '#4DB5F0'];
    let o = `<path d="M-10 ${y0} Q500 ${y0 + 46} 1010 ${y0}" stroke="#8B7A66" stroke-width="2" fill="none"/>`;
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n, x = -10 + t * 1020, y = y0 + 4 * 46 * t * (1 - t) * .5 * 2;
      o += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><path class="mk-bunt" style="animation-delay:${(-(i + off) * .23).toFixed(2)}s" d="M-11 0 L11 0 L0 22Z" fill="${C[(i + off) % C.length]}"/></g>`;
    }
    return o;
  };
  const pencere = (x, y) => `<rect x="${x}" y="${y}" width="30" height="34" rx="4" fill="#BFE3FF" stroke="#fff" stroke-width="3"/><path d="M${x + 15} ${y} v34 M${x} ${y + 17} h30" stroke="#fff" stroke-width="2.4"/><path d="M${x + 4} ${y + 5} l8 0 l-8 9z" fill="#fff" opacity=".6"/>`;
  const agac = (x, y, s, c1, c2) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-6" y="-10" width="12" height="40" rx="5" fill="#9A6B45"/><circle cx="0" cy="-34" r="30" fill="${c1}"/><circle cx="-20" cy="-18" r="20" fill="${c1}"/><circle cx="20" cy="-20" r="22" fill="${c2}"/><circle cx="6" cy="-50" r="16" fill="${c2}" opacity=".7"/></g>`;
  return `<defs>
      <linearGradient id="mkSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ED8FF"/><stop offset="1" stop-color="#E4F5FF"/></linearGradient>
      <linearGradient id="mkGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7ED37A"/><stop offset="1" stop-color="#4FAE5A"/></linearGradient>
      <pattern id="mkStripe" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#fff"/><rect width="5" height="10" fill="#1E1E2E"/></pattern>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#mkSky)"/>
    <g transform="translate(880 70)"><circle r="44" fill="#FFE07A" opacity=".35"/><circle r="30" fill="#FFD24D"/></g>
    <g class="hl-cloud"><path d="M120 90 q10 -26 36 -18 q14 -20 38 -6 q26 -4 26 20 q14 10 -4 18 h-92 q-20 -4 -4 -14z" fill="#fff" opacity=".95"/></g>
    <g class="hl-cloud hl-cloud-2"><path d="M520 60 q10 -22 32 -14 q14 -16 32 -4 q22 -2 20 16 q10 8 -4 14 h-76 q-16 -4 -4 -12z" fill="#fff" opacity=".85"/></g>
    <path d="M0 250 Q160 196 330 238 T700 226 T1000 232 V310 H0Z" fill="#B9E3A8"/>
    <path d="M0 268 Q220 232 420 262 T820 250 T1000 258 V310 H0Z" fill="#9FD58E"/>
    <!-- okul binası -->
    <g transform="translate(250 164)">
      <rect x="-6" y="-8" width="272" height="10" rx="4" fill="#E06B4E"/>
      <rect x="0" y="0" width="260" height="136" rx="6" fill="#FFE3B8"/><rect x="0" y="0" width="260" height="14" fill="#F7CF94"/>
      <path d="M96 -8 L130 -48 L164 -8Z" fill="#E06B4E"/><circle cx="130" cy="-22" r="12" fill="#fff" stroke="#C5543A" stroke-width="3"/><path d="M130 -30 v8 l6 3" stroke="#2D2A4A" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      ${pencere(18, 28)}${pencere(62, 28)}${pencere(168, 28)}${pencere(212, 28)}${pencere(18, 82)}${pencere(212, 82)}
      <rect x="106" y="70" width="48" height="66" rx="6" fill="#8C6BE0"/><path d="M130 70 v66" stroke="#6C4FCF" stroke-width="2.4"/><circle cx="124" cy="104" r="2.4" fill="#FFC94D"/><circle cx="136" cy="104" r="2.4" fill="#FFC94D"/>
      <rect x="92" y="40" width="76" height="20" rx="6" fill="#fff"/><text x="130" y="55" text-anchor="middle" font-family="'Baloo 2', sans-serif" font-weight="700" font-size="13" fill="#6C5CE7">OKUL</text>
      <rect x="-30" y="-74" width="4" height="210" rx="2" fill="#C9CDD8"/><path class="hl-flag" d="M-26 -72 h40 q-6 11 0 22 h-40z" fill="#E5484D"/><circle cx="-6" cy="-61" r="5" fill="#fff"/><circle cx="-4.4" cy="-61" r="4" fill="#E5484D"/>
    </g>
    ${agac(90, 268, 1.05, '#5DBB63', '#74CB6E')}${agac(640, 262, .9, '#62C06A', '#80D37A')}${agac(760, 270, 1.15, '#55B25C', '#6FC86A')}${agac(950, 266, .95, '#5DBB63', '#7BD076')}
    <!-- çit -->
    <g fill="#fff" opacity=".9">${Array.from({ length: 34 }, (_, i) => `<rect x="${i * 30 + 4}" y="280" width="9" height="28" rx="3"/>`).join('')}<rect x="0" y="287" width="${W}" height="5" rx="2"/><rect x="0" y="299" width="${W}" height="5" rx="2"/></g>
    ${bunt(18, 22, 0)}
    <!-- çimen -->
    <rect x="0" y="306" width="${W}" height="${H - 306}" fill="url(#mkGrass)"/>
    ${Array.from({ length: 10 }, (_, i) => `<path d="M${i * 110 - 40} 306 L${i * 110 + 15} 306 L${i * 110 - 25} ${H} L${i * 110 - 95} ${H}Z" fill="#fff" opacity=".06"/>`).join('')}
    <!-- takım bölgeleri ve çizgiler -->
    <ellipse cx="${HOME.A - 70}" cy="${G + 6}" rx="120" ry="30" fill="${TEAM.A.renk}" opacity=".16"/>
    <ellipse cx="${HOME.B + 70}" cy="${G + 6}" rx="120" ry="30" fill="${TEAM.B.renk}" opacity=".16"/>
    <path d="M${HOME.A - 6} ${G - 34} L${HOME.A + 6} ${G - 34} L${HOME.A + 12} ${G + 40} L${HOME.A} ${G + 40}Z" fill="#fff" opacity=".9"/>
    <path d="M${HOME.B - 6} ${G - 34} L${HOME.B + 6} ${G - 34} L${HOME.B} ${G + 40} L${HOME.B - 12} ${G + 40}Z" fill="#fff" opacity=".9"/>
    <ellipse cx="${MID}" cy="${G + 2}" rx="78" ry="18" fill="none" stroke="#fff" stroke-width="4" opacity=".85"/>
    <ellipse cx="${MID}" cy="${G + 2}" rx="7" ry="3" fill="#fff" opacity=".9"/>
    <path d="M${MID - 160} ${G + 30} h320" stroke="#fff" stroke-width="3" stroke-dasharray="10 12" opacity=".55"/>
    ${[[HOME.A - 30, 'A'], [HOME.B + 30, 'B']].map(([x, t]) => `<g transform="translate(${x} ${G - 30})"><rect x="-1.5" y="-46" width="3" height="50" fill="#fff"/><path class="hl-flag" d="M1.5 -46 h${t === 'A' ? 26 : -26} l${t === 'A' ? -6 : 6} 9 l${t === 'A' ? 6 : -6} 9 h${t === 'A' ? -26 : 26}z" fill="${TEAM[t].renk}" transform="${t === 'B' ? 'translate(-3 0)' : ''}"/></g>`).join('')}`;
}

function sahneSvg(ben, rakip, takimA, takimB) {
  const runner = (p, team, x) => `<g data-r="${team}" transform="translate(${x} ${G})">
      <ellipse cx="0" cy="1" rx="26" ry="5" fill="#173512" opacity=".26" data-shadow/>
      <g data-flip transform="scale(${team === 'A' ? SC : -SC} ${SC})">${kisi(p.id, team, 'ready')}</g>
      <g transform="translate(0 -${Math.round(166 * SC)})">
        <rect x="${-(p.etiket.length * 7 + 22) / 2}" y="-12" width="${p.etiket.length * 7 + 22}" height="23" rx="11.5" fill="${team === 'A' ? '#FFC94D' : 'rgba(30,28,56,.75)'}"/>
        <text x="0" y="4" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif" font-weight="800" font-size="12" fill="${team === 'A' ? '#2D2A4A' : '#fff'}">${esc(p.etiket)}</text>
      </g>
      <g data-bubble transform="translate(${team === 'A' ? 40 : -40} -${Math.round(146 * SC)})"></g>
    </g>`;
  const mate = (p, team, x, i) => `<g data-mate="${team}" transform="translate(${x} ${G - 22}) scale(${team === 'A' ? .94 : -.94} .94)"><ellipse cx="0" cy="1" rx="22" ry="4.5" fill="#173512" opacity=".2"/><g style="--i:${i}">${kisi(p.id, team, 'idle')}</g></g>`;
  return `${arkaPlan()}
    <g data-mates>${takimA.map((p, i) => mate(p, 'A', [52, 96][i], i)).join('')}${takimB.map((p, i) => mate(p, 'B', [948, 904][i], i)).join('')}</g>
    ${ebeSvg()}
    <g data-fx></g>
    ${runner(rakip, 'B', HOME.B)}${runner(ben, 'A', HOME.A)}
    ${mendilSvg()}
    <g data-pop></g>`;
}

const STYLES = `
  .mk-p .mk-leg, .mk-p .mk-arm, .mk-p .mk-lean, .mk-p .mk-bob { transition: transform .22s cubic-bezier(.3,1.3,.5,1); }
  .mk-p .mk-up1, .mk-p .mk-up2 { display: none; }
  .mk-p.idle .mk-bob { animation: mkBreath 1.8s ease-in-out infinite alternate; animation-delay: calc(var(--i, 0) * -.6s); }
  @keyframes mkBreath { to { transform: translateY(-1.8px); } }
  .mk-p.ready .mk-lean { transform: rotate(10deg) translateY(5px); }
  .mk-p.ready .mk-l1 { transform: rotate(-24deg); } .mk-p.ready .mk-l2 { transform: rotate(24deg); }
  .mk-p.ready .mk-a1 { transform: rotate(-30deg); } .mk-p.ready .mk-a2 { transform: rotate(55deg); }
  .mk-p.ready .mk-bob { animation: mkReady .9s ease-in-out infinite alternate; }
  @keyframes mkReady { to { transform: translateY(2px); } }
  .mk-p.run .mk-lean, .mk-p.carry .mk-lean { transform: rotate(14deg); }
  .mk-p.run .mk-l1, .mk-p.carry .mk-l1 { animation: mkLeg .28s ease-in-out infinite alternate; }
  .mk-p.run .mk-l2, .mk-p.carry .mk-l2 { animation: mkLeg .28s ease-in-out infinite alternate-reverse; }
  @keyframes mkLeg { from { transform: rotate(-46deg); } to { transform: rotate(40deg); } }
  .mk-p.run .mk-a1 { animation: mkArm .28s ease-in-out infinite alternate-reverse; }
  .mk-p.run .mk-a2, .mk-p.carry .mk-a2 { animation: mkArm .28s ease-in-out infinite alternate; }
  @keyframes mkArm { from { transform: rotate(-62deg); } to { transform: rotate(48deg); } }
  .mk-p.run .mk-bob, .mk-p.carry .mk-bob { animation: mkBob .14s ease-in-out infinite alternate; }
  @keyframes mkBob { to { transform: translateY(-6px); } }
  .mk-p.carry .mk-a1 { display: none; } .mk-p.carry .mk-up1 { display: inline; }
  .mk-p.walk .mk-l1 { animation: mkLeg .42s ease-in-out infinite alternate; } .mk-p.walk .mk-l2 { animation: mkLeg .42s ease-in-out infinite alternate-reverse; }
  .mk-p.walk .mk-a1 { animation: mkArm .42s ease-in-out infinite alternate-reverse; } .mk-p.walk .mk-a2 { animation: mkArm .42s ease-in-out infinite alternate; }
  .mk-p.walk .mk-lean { transform: rotate(4deg) scale(.98); }
  .mk-p.yay .mk-a1, .mk-p.yay .mk-a2 { display: none; } .mk-p.yay .mk-up1, .mk-p.yay .mk-up2 { display: inline; }
  .mk-p.yay .mk-bob { animation: mkJump .42s cubic-bezier(.3,0,.5,1) infinite alternate; animation-delay: calc(var(--i, 0) * -.15s); }
  @keyframes mkJump { from { transform: translateY(0); } to { transform: translateY(-18px); } }
  .mk-p.sad .mk-lean { transform: rotate(7deg) translateY(3px); } .mk-p.sad .mk-a1 { transform: rotate(18deg); } .mk-p.sad .mk-a2 { transform: rotate(10deg); }
  .mk-p.fall .mk-lean { transform: rotate(-84deg) translate(-6px, 6px); transition-duration: .55s; transition-timing-function: cubic-bezier(.5,-.3,.7,1); }
  .mk-p.fall .mk-l1 { transform: rotate(-30deg); } .mk-p.fall .mk-l2 { transform: rotate(30deg); } .mk-p.fall .mk-a1 { transform: rotate(-120deg); } .mk-p.fall .mk-a2 { transform: rotate(-90deg); }
  .mk-ebe .eb-o, .mk-ebe .eb-down { display: none; }
  .mk-ebe.bos .eb-arm, .mk-ebe.bos .eb-h { display: none; } .mk-ebe.bos .eb-o, .mk-ebe.bos .eb-down { display: inline; }
  .mk-ebe { transition: transform .2s; }
  .mk-cloth { animation: mkCloth 1.1s ease-in-out infinite alternate; }
  @keyframes mkCloth { from { transform: rotate(-7deg) skewX(3deg); } to { transform: rotate(7deg) skewX(-4deg); } }
  .mk-cloth.flap { animation: mkFlap .16s ease-in-out infinite alternate; }
  @keyframes mkFlap { from { transform: rotate(-62deg) skewY(8deg); } to { transform: rotate(-74deg) skewY(-6deg); } }
  .mk-bunt { transform-box: fill-box; transform-origin: 50% 0; animation: hlPennant 2.2s ease-in-out infinite; }
  .mk-dust { transform-box: fill-box; transform-origin: center; animation: mkDust .6s ease-out forwards; }
  @keyframes mkDust { from { opacity: .7; transform: scale(.4); } to { opacity: 0; transform: translate(var(--dx), -8px) scale(1.6); } }
  .mk-ring { transform-box: fill-box; transform-origin: center; animation: mkRing .7s ease-out forwards; }
  @keyframes mkRing { from { opacity: .9; transform: scale(.2); } to { opacity: 0; transform: scale(1.8); } }
  .mk-bub { transform-box: fill-box; transform-origin: 50% 100%; animation: mkBub 1s cubic-bezier(.3,1.6,.5,1) forwards; }
  @keyframes mkBub { 0% { transform: scale(0); opacity: 0; } 18% { transform: scale(1.1); opacity: 1; } 30% { transform: scale(1); } 80% { opacity: 1; } 100% { opacity: 0; transform: translateY(-8px); } }
  .mk-board { display: grid; grid-template-columns: minmax(0,1fr) auto minmax(0,1fr); gap: .75rem; align-items: center; }
  .mk-side { min-width: 0; display: flex; align-items: center; gap: .7rem; padding: .55rem .8rem; border-radius: 1.3rem; background: #fff; box-shadow: 0 1px 3px rgba(45,42,74,.08); }
  .mk-side.B { flex-direction: row-reverse; text-align: right; }
  .mk-side .fb { width: 2.9rem; height: 2.9rem; border-radius: 1rem; flex-shrink: 0; display: grid; place-items: center; overflow: hidden; }
  .mk-side b { font-family: 'Baloo 2', sans-serif; font-weight: 800; font-size: 2.1rem; line-height: 1; display: inline-block; font-variant-numeric: tabular-nums; }
  .mk-side b.pop { animation: hlScorePop .45s cubic-bezier(.3,1.8,.5,1); }
  .mk-pips { display: flex; gap: .25rem; margin-top: .2rem; } .mk-side.B .mk-pips { justify-content: flex-end; }
  .mk-pips i { width: .62rem; height: .62rem; border-radius: 9999px; background: #FBF4E4; transition: background .3s, transform .3s; }
  .mk-pips i.on { transform: scale(1.15); }
  .mk-mid { display: flex; flex-direction: column; align-items: center; gap: .15rem; padding: .45rem .95rem; border-radius: 1.2rem; background: #2D2A4A; color: #fff; }
  .mk-mid small { font-size: .62rem; font-weight: 900; letter-spacing: .12em; opacity: .7; }
  .mk-mid span { font-family: 'Baloo 2', sans-serif; font-size: 1.5rem; font-weight: 800; line-height: 1; }
  .mk-banner { position: absolute; left: 50%; top: 12%; z-index: 5; transform: translateX(-50%); pointer-events: none; white-space: nowrap; }
  .mk-banner > div { display: inline-flex; align-items: center; gap: .5rem; padding: .55rem 1.3rem; border-radius: 9999px; font-family: 'Baloo 2', sans-serif; font-weight: 800; font-size: clamp(1.05rem, 2.6vw, 1.7rem); color: #fff;
    box-shadow: 0 14px 30px -12px rgba(30,20,60,.55); animation: mkBan 1.9s cubic-bezier(.3,1.5,.5,1) forwards; }
  @keyframes mkBan { 0% { transform: translateY(-14px) scale(.6); opacity: 0; } 12% { transform: none; opacity: 1; } 82% { opacity: 1; } 100% { opacity: 0; transform: translateY(-6px); } }
  .mk-time { position: absolute; left: 1.25rem; right: 1.25rem; top: .55rem; height: .28rem; border-radius: 9999px; background: #FCF7EA; overflow: hidden; }
  .mk-time i { display: block; height: 100%; background: linear-gradient(90deg, #6C5CE7, #A59BFF); transform-origin: left; }
  .mk-lvl { position: relative; text-align: left; border-radius: 1.6rem; padding: 1.1rem; background: #fff; border: 3px solid transparent; box-shadow: 0 14px 30px -24px rgba(45,42,74,.5); transition: transform .2s, border-color .2s; }
  .mk-lvl:hover { transform: translateY(-3px); }
  .mk-lvl.is-on { border-color: var(--lv); }
  .mk-lvl .chk { position: absolute; top: .8rem; right: .8rem; width: 1.6rem; height: 1.6rem; border-radius: 9999px; display: none; place-items: center; color: #fff; background: var(--lv); }
  .mk-lvl.is-on .chk { display: grid; }
  @media (max-width: 640px) { .mk-side .fb { display: none; } .mk-side b { font-size: 1.7rem; } .mk-mid span { font-size: 1.2rem; } }
  @media (prefers-reduced-motion: reduce) { .mk-cloth, .mk-bunt, .mk-p .mk-bob { animation: none !important; } }`;

function stilYukle() {
  if (document.getElementById('mk-styles')) return;
  const st = document.createElement('style'); st.id = 'mk-styles'; st.textContent = STYLES; document.head.appendChild(st);
}
export function mendilKartSvg(meUid) {
  stilYukle();
  return `<svg viewBox="0 0 ${W} ${H}" class="hl-svg" aria-hidden="true">${sahneSvg({ id: meUid, etiket: 'SEN' }, { id: 'demo-rakip-defne', etiket: 'Defne' }, [{ id: 'demo-ece' }, { id: 'demo-kaan2' }], [{ id: 'demo-arda' }, { id: 'demo-mira' }])}</svg>`;
}

// ------------------------------------------------------------------
// OYUN
// ------------------------------------------------------------------
export function mountMendil({ root, me, dersler = () => [], Ses, onExit, volOn = '', volOff = '' }) {
  stilYukle();
  let seviye = localStorage.getItem('mk-seviye') || 'orta';
  if (!SEVIYE[seviye]) seviye = 'orta';
  let raf = 0, timers = [], aktif = true;
  let R, havuz, soru, faz, tur, skor, t0, son, kilit, bot, mendil, rakip, stats, olay, bitti, sonFx;
  const run = { A: null, B: null };
  const $ = s => root.querySelector(s);
  const later = (fn, ms) => { const t = setTimeout(() => { if (aktif) fn(); }, ms); timers.push(t); return t; };
  const temizle = () => { cancelAnimationFrame(raf); timers.forEach(clearTimeout); timers = []; };

  // ---------------- seviye seçimi ----------------
  function secim() {
    temizle();
    faz = 'secim';
    const ad = RAKIPLER[hash(me.uid + new Date().toDateString()) % RAKIPLER.length];
    rakip = { id: `mk-rakip-${ad}`, ad, etiket: ad };
    const konular = [...new Set(konuHavuzu(me.grade, dersler()).map(h => h.key))].length;
    root.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <button type="button" class="btn btn-ghost !py-2.5" data-mk="hub">${icon('arrow-left', 'w-4 h-4', 2.6)} Oyunlar</button>
        <span class="hl-chip bg-[#FFF1C7] text-[var(--vurgu,#B5500B)]">${icon('book-open', 'w-3.5 h-3.5', 2.6)} ${esc(me.grade || 'Sınıfın')} · ${konular} konu</span>
      </div>
      <div class="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <article class="og-card lg:col-span-3">
          ${mendilKartSvg(me.uid).replace('demo-rakip-defne', rakip.id).replace('>Defne<', `>${esc(rakip.ad)}<`)}
          <div class="p-5">
            <h2 class="font-display text-3xl font-semibold text-ink leading-tight">Mendil Kapmaca</h2>
            <p class="text-sm font-semibold text-muted mt-1 max-w-xl">Ebe mendili havada tutuyor. Soruyu ilk doğru cevaplayan koşar, mendili kapar ve çizgisine döner. Rakip de doğru cevaplarsa peşine düşer; çizgiye varmadan yakalanırsan puan onun olur.</p>
            <div class="flex flex-wrap gap-2 mt-3">
              <span class="hl-chip bg-[#FFF4D6] text-[#9A6B00]">${icon('trophy', 'w-3.5 h-3.5', 2.6)} İlk ${HEDEF} puan kazanır</span>
              <span class="hl-chip bg-[#E3F3FF] text-[#2B7BB9]">${icon('timer', 'w-3.5 h-3.5', 2.6)} Hızlı düşün, hızlı koş</span>
              <span class="hl-chip bg-[#FFE6E0] text-[#C2412A]">${icon('target', 'w-3.5 h-3.5', 2.6)} Kovala ve yakala</span>
            </div>
          </div>
        </article>
        <div class="lg:col-span-2 flex flex-col gap-3">
          <p class="font-display text-lg font-semibold text-ink">Rakibinin hızını seç</p>
          ${Object.entries(SEVIYE).map(([k, s]) => `
            <button type="button" class="mk-lvl ${k === seviye ? 'is-on' : ''}" data-lvl="${k}" style="--lv:${s.renk}" aria-pressed="${k === seviye}">
              <span class="chk">${icon('check', 'w-4 h-4', 3)}</span>
              <span class="flex items-center gap-3">
                <span class="w-12 h-12 rounded-2xl grid place-items-center shrink-0" style="background:${s.acik}">${faceBadge(rakip.id, 'B', 44, k === 'zor' ? 's' : k === 'kolay' ? 'n' : 'h')}</span>
                <span class="min-w-0">
                  <span class="flex items-center gap-2"><b class="font-display text-xl font-semibold text-ink">${s.ad}</b><span class="flex gap-0.5">${[1, 2, 3].map(n => `<i class="w-2 h-2 rounded-full" style="background:${n <= ['kolay', 'orta', 'zor'].indexOf(k) + 1 ? s.renk : '#FBF4E4'}"></i>`).join('')}</span></span>
                  <span class="block text-sm font-semibold text-muted leading-snug">${s.metin}</span>
                </span>
              </span>
            </button>`).join('')}
          <button type="button" class="btn btn-primary !py-4 !text-lg mt-1" data-mk="basla">${icon('play', 'w-5 h-5', 2.6)} ${esc(rakip.ad)} ile yarış</button>
          <p class="text-xs font-bold text-muted text-center">Cevapları 1-4 tuşlarıyla da seçebilirsin.</p>
        </div>
      </div>`;
  }

  // ---------------- oyun ekranı ----------------
  function basla() {
    temizle();
    localStorage.setItem('mk-seviye', seviye);
    faz = 'geri'; tur = 0; skor = { A: 0, B: 0 }; bitti = false; kilit = 0; sonFx = 0;
    stats = { dogru: 0, yanlis: 0, hiz: [], kacis: 0, yakalama: 0, yakalandi: 0 };
    R = rng((Date.now() ^ hash(me.uid)) >>> 0);
    havuz = konuHavuzu(me.grade, dersler());
    const ben = { id: me.uid, etiket: 'SEN' };
    const S = SEVIYE[seviye];
    const pips = t => Array.from({ length: HEDEF }, () => `<i style="--c:${TEAM[t].renk}"></i>`).join('');
    root.innerHTML = `<div class="hl-game">
      <div class="mk-board mb-3">
        <div class="mk-side A"><span class="fb" style="background:${TEAM.A.acik}">${faceBadge(me.uid, 'A', 42, 'h')}</span><div class="min-w-0"><p class="text-[11px] font-black tracking-wider truncate" style="color:${TEAM.A.koyu}">SEN</p><b data-skor="A" style="color:${TEAM.A.koyu}">0</b><div class="mk-pips" data-pips="A">${pips('A')}</div></div></div>
        <div class="mk-mid"><small>TUR</small><span data-tur>1</span></div>
        <div class="mk-side B"><span class="fb" style="background:${TEAM.B.acik}">${faceBadge(rakip.id, 'B', 42, 'h')}</span><div class="min-w-0"><p class="text-[11px] font-black tracking-wider truncate" style="color:${TEAM.B.koyu}">${esc(rakip.ad.toLocaleUpperCase('tr-TR'))} · ${S.ad.toLocaleUpperCase('tr-TR')}</p><b data-skor="B" style="color:${TEAM.B.koyu}">0</b><div class="mk-pips" data-pips="B">${pips('B')}</div></div></div>
      </div>
      <div class="hl-wrap mb-4" data-wrap>
        <svg viewBox="0 0 ${W} ${H}" class="hl-svg" aria-label="Mendil kapmaca sahası">${sahneSvg(ben, rakip, [{ id: 'mk-takim-a1' }, { id: 'mk-takim-a2' }], [{ id: 'mk-takim-b1' }, { id: 'mk-takim-b2' }])}</svg>
        <div class="hl-confetti" data-confetti></div>
        <div class="hl-overlay" data-overlay></div>
        <div class="mk-banner" data-banner></div>
        <button type="button" class="hl-snd absolute top-3 right-3 z-[6]" data-mk="ses" aria-label="Sesi aç/kapat">${Ses.on ? volOn : volOff}</button>
      </div>
      <div class="hl-q" data-qbox>
        <div class="mk-time" aria-hidden="true"><i data-time style="transform:scaleX(1)"></i></div>
        <div class="flex justify-center flex-wrap gap-2 mb-2 mt-1">
          <span class="hl-chip bg-[#FFF1C7] text-[var(--vurgu,#B5500B)]" data-konu>${icon('book-open', 'w-3.5 h-3.5', 2.6)} Hazır ol</span>
        </div>
        <div class="hl-qtext" data-qtext>Ebe mendili kaldırıyor...</div>
        <div class="hl-ops" data-ops></div>
        <p class="text-center text-sm font-bold text-muted mt-3" data-durum>Soruyu ilk doğru cevaplayan koşar!</p>
        <div class="hl-lock" data-lock><i></i></div>
      </div>
      <div class="hl-final" data-result></div></div>`;
    for (const t of ['A', 'B']) run[t] = { x: HOME[t], st: 'wait', face: t === 'A' ? 1 : -1, until: 0, el: $(`[data-r="${t}"]`), flip: $(`[data-r="${t}"] [data-flip]`), p: $(`[data-r="${t}"] .mk-p`), cls: 'ready', dust: 0 };
    mendil = { holder: null, el: $('[data-mendil]'), flip: $('[data-mflip]'), cloth: $('[data-mendil] .mk-cloth') };
    son = performance.now();
    raf = requestAnimationFrame(dongu);
    geriSayim();
  }

  function geriSayim() {
    const ov = $('[data-overlay]');
    [3, 2, 1, 'BAŞLA!'].forEach((n, i) => later(() => {
      ov.innerHTML = `<span class="hl-count ${typeof n === 'string' ? 'go' : ''}" style="${typeof n === 'string' ? 'font-size:clamp(3rem,10vw,6.5rem)' : ''}">${n}</span>`;
      typeof n === 'string' ? Ses.duduk() : Ses.bip(false);
    }, i * 850));
    later(() => { ov.innerHTML = ''; yeniTur(); }, 4 * 850 + 200);
  }

  function banner(txt, bg, ic) {
    $('[data-banner]').innerHTML = `<div style="background:${bg}">${ic ? icon(ic, 'w-5 h-5', 2.6) : ''}${esc(txt)}</div>`;
  }

  function yeniTur() {
    if (!aktif) return;
    tur++;
    faz = 'soru'; olay = null;
    $('[data-tur]').textContent = tur > MAX_TUR ? 'ALTIN' : tur;
    for (const t of ['A', 'B']) Object.assign(run[t], { st: 'wait', x: HOME[t], face: t === 'A' ? 1 : -1, react: 0 });
    mendil.holder = null;
    $('[data-ebe]').classList.remove('bos');
    setMood('A', 'n'); setMood('B', 'n');
    $('[data-mates]').querySelectorAll('.mk-p').forEach(p => { p.classList.remove('yay', 'sad'); p.classList.add('idle'); });
    Ses.duduk();
    if (tur > MAX_TUR) banner('Altın tur! Kim kaparsa kazanır', '#E4573E', 'flame');
    soru = soruUret(R, havuz);
    const S = SEVIYE[seviye];
    bot = { next: 0, p: S.p };
    t0 = performance.now();
    bot.next = t0 + arada(R, S.ilk) * (soru.q.length > 40 ? 1.25 : 1);
    kilit = 0;
    const qt = $('[data-qtext]');
    const duz = soru.q.replace(/<[^>]+>/g, '');
    const sozel = /[a-zçğıöşü]{3,}/.test(duz.replace(/log/g, ''));
    qt.innerHTML = soru.q + (/\?$/.test(duz) ? '' : sozel ? ' <span class="text-muted">?</span>' : ' <span class="text-muted">= ?</span>');
    qt.classList.remove('in'); void qt.offsetWidth; qt.classList.add('in');
    $('[data-konu]').innerHTML = `${icon('book-open', 'w-3.5 h-3.5', 2.6)} ${esc(soru.konu)}`;
    const ops = $('[data-ops]');
    ops.classList.remove('locked');
    ops.innerHTML = soru.ops.map((v, i) => `<button type="button" class="hl-op" data-op="${esc(v)}"><kbd>${i + 1}</kbd>${v.replace(/(−?)(\d+)\/(\d+)/g, '$1<span class="hl-fr"><i>$2</i><i>$3</i></span>')}</button>`).join('');
    $('[data-durum]').textContent = 'Soruyu ilk doğru cevaplayan koşar!';
    $('[data-qbox]').classList.remove('flash-ok', 'flash-no');
  }

  function setMood(t, m) {
    const p = t === 'A' || t === 'B' ? run[t].p : t;
    p.classList.remove('mood-n', 'mood-s', 'mood-h', 'mood-o');
    p.classList.add(`mood-${m}`);
  }
  function poz(t, cls) {
    const r = run[t];
    if (r.cls === cls) return;
    r.p.classList.remove(r.cls); r.p.classList.add(cls); r.cls = cls;
  }
  function baloncuk(t, txt, bg) {
    const b = $(`[data-r="${t}"] [data-bubble]`);
    b.innerHTML = `<g class="mk-bub"><path d="M-17 -34 h34 a10 10 0 0 1 10 10 v12 a10 10 0 0 1 -10 10 h-12 l-5 8 l-5 -8 h-12 a10 10 0 0 1 -10 -10 v-12 a10 10 0 0 1 10 -10z" fill="${bg}" stroke="#fff" stroke-width="2.5"/><text x="0" y="-11" text-anchor="middle" font-family="'Baloo 2', sans-serif" font-weight="800" font-size="20" fill="#fff">${txt}</text></g>`;
  }

  // Doğru cevap: koşmaya başla (ya da kovalamaya)
  function harekete(t, now) {
    const r = run[t], o = run[t === 'A' ? 'B' : 'A'];
    if (r.st !== 'wait' || faz !== 'soru' && faz !== 'kosu') return;
    r.react = now - t0;
    if (mendil.holder === (t === 'A' ? 'B' : 'A')) { r.st = 'chase'; banner(t === 'A' ? 'Peşinden koş, yakala!' : `${rakip.ad} peşinde!`, t === 'A' ? TEAM.A.renk : TEAM.B.renk, 'target'); }
    else r.st = 'run';
    faz = 'kosu';
    setMood(t, 's');
    halka(r.x, G);
    if (t === 'A') $('[data-durum]').textContent = r.st === 'chase' ? 'Yakalamak için koş!' : 'Koş! Mendili kap!';
    else if (o.st === 'wait' && r.st === 'run') $('[data-durum]').textContent = `${rakip.ad} koşuyor! Doğru cevapla, peşine düş!`;
  }

  function cevapla(btn) {
    if (bitti || btn.disabled) return;
    const now = performance.now();
    if (now < kilit || run.A.st !== 'wait' || (faz !== 'soru' && faz !== 'kosu')) return;
    const box = $('[data-qbox]');
    box.classList.remove('flash-ok', 'flash-no'); void box.offsetWidth;
    if (btn.dataset.op === soru.a) {
      btn.classList.add('ok'); box.classList.add('flash-ok');
      $('[data-ops]').classList.add('locked');
      root.querySelectorAll('[data-op]').forEach(b => { b.disabled = true; });
      stats.dogru++; stats.hiz.push(now - t0);
      Ses.dogru();
      baloncuk('A', '!', '#3CC9A6');
      harekete('A', now);
    } else {
      btn.classList.add('no'); btn.disabled = true; box.classList.add('flash-no');
      stats.yanlis++;
      kilit = now + 1400;
      root.querySelectorAll('[data-op]').forEach(b => { b.disabled = true; });
      const l = $('[data-lock]'); l.classList.remove('on'); void l.offsetWidth; l.style.setProperty('--d', '1.4s'); l.classList.add('on');
      Ses.yanlis();
      baloncuk('A', '?', '#FF8A6B');
      setMood('A', 'o');
      later(() => {
        if (run.A.st !== 'wait' || bitti) return;
        root.querySelectorAll('[data-op]').forEach(b => { if (!b.classList.contains('no') && !b.classList.contains('ok')) b.disabled = false; });
        $('[data-lock]').classList.remove('on');
        setMood('A', 'n');
      }, 1400);
    }
  }

  // ---------------- döngü ----------------
  function dongu(now) {
    raf = requestAnimationFrame(dongu);
    const dt = Math.min(.05, (now - son) / 1000); son = now;
    if (faz === 'soru' || faz === 'kosu') {
      // sanal rakip
      if (run.B.st === 'wait' && now >= bot.next && bot.next) {
        if (R() < bot.p) { baloncuk('B', '!', TEAM.B.renk); Ses.tone(520, .08, 'triangle', .05); harekete('B', now); bot.next = 0; }
        else { baloncuk('B', '?', '#8B88A6'); setMood('B', 'o'); bot.p = Math.min(.95, bot.p + .12); bot.next = now + arada(R, SEVIYE[seviye].tekrar); later(() => run.B.st === 'wait' && setMood('B', 'n'), 900); }
      }
      // tur süresi
      const kalan = Math.max(0, 1 - (now - t0) / TUR_SURE);
      const tb = $('[data-time]'); if (tb) tb.style.transform = `scaleX(${faz === 'soru' ? kalan : 0})`;
      if (faz === 'soru' && kalan <= 0) turBitti(null, 'sure');
    }
    for (const t of ['A', 'B']) adim(t, dt, now);
    ciz(now);
  }

  function adim(t, dt, now) {
    const r = run[t], ot = t === 'A' ? 'B' : 'A', o = run[ot];
    const icDir = t === 'A' ? 1 : -1;          // merkeze doğru
    if (r.st === 'run') {
      r.face = icDir;
      r.x += icDir * V_RUN * dt;
      if (icDir * (r.x - MID) >= -KAP) {
        if (mendil.holder == null) { kap(t, now); }
        else if (mendil.holder === ot) r.st = 'chase';
        else r.x = MID - icDir * KAP;
      }
    } else if (r.st === 'grab') {
      if (now >= r.until) r.st = 'carry';
      if (o.st === 'chase' && Math.abs(o.x - r.x) < YAKALA) yakala(ot);
    } else if (r.st === 'carry') {
      r.face = -icDir;
      r.x -= icDir * V_CARRY * dt;
      if (icDir * (r.x - HOME[t]) <= 0) { r.x = HOME[t]; turBitti(t, 'kacti'); }
    } else if (r.st === 'chase') {
      const d = o.x - r.x;
      r.face = Math.sign(d) || r.face;
      r.x += Math.sign(d) * Math.min(Math.abs(d), V_CHASE * dt);
      if (Math.abs(o.x - r.x) < YAKALA && (o.st === 'carry' || o.st === 'grab')) yakala(t);
    } else if (r.st === 'back') {
      const d = HOME[t] - r.x;
      r.face = Math.sign(d) || icDir;
      r.x += Math.sign(d) * Math.min(Math.abs(d), V_WALK * dt);
      if (Math.abs(d) < 1) { r.x = HOME[t]; r.st = 'home'; r.face = icDir; }
    }
    // toz
    if ((r.st === 'run' || r.st === 'carry' || r.st === 'chase') && now - r.dust > 90) { r.dust = now; toz(r.x - r.face * 14, G); }
  }

  function kap(t, now) {
    const r = run[t];
    mendil.holder = t;
    r.st = 'grab'; r.until = now + 120; r.x = MID - (t === 'A' ? KAP : -KAP);
    $('[data-ebe]').classList.add('bos');
    setMood(t, 'h');
    Ses.tone(880, .1, 'triangle', .1); Ses.tone(1320, .12, 'triangle', .08, 0, .06);
    halka(MID, EBE_EL[1] + 30, '#FFC94D');
    const o = run[t === 'A' ? 'B' : 'A'];
    if (t === 'A') { banner('Mendili kaptın! Çizgine koş!', TEAM.A.renk, 'flame'); $('[data-durum]').textContent = o.st === 'wait' ? 'Çizgine dön! Rakip yetişmeden!' : 'Rakip peşinde, hızlan!'; }
    else { banner(`${rakip.ad} mendili kaptı!`, TEAM.B.renk); if (run.A.st === 'wait') $('[data-durum]').textContent = 'Hemen doğru cevapla ve peşine düş!'; }
  }

  function yakala(t) {
    if (faz === 'tur-sonu') return;
    const ot = t === 'A' ? 'B' : 'A';
    run[ot].st = 'fall';
    run[t].st = 'stop';
    if (t === 'A') stats.yakalama++; else stats.yakalandi++;
    const w = $('[data-wrap]'); w.classList.remove('shake'); void w.offsetWidth; w.classList.add('shake');
    Ses.tone(300, .18, 'square', .07, 160);
    halka(run[ot].x, G - 60, '#FF6B5A');
    turBitti(t, 'yakaladi');
  }

  function turBitti(kazanan, neden) {
    if (faz === 'tur-sonu' || bitti) return;
    faz = 'tur-sonu';
    root.querySelectorAll('[data-op]').forEach(b => { b.disabled = true; });
    $('[data-ops]').classList.add('locked');
    if (!soruBos()) [...root.querySelectorAll('[data-op]')].find(b => b.dataset.op === soru.a)?.classList.add('ok');
    if (neden === 'sure') {
      banner('Süre doldu! Kimse koşmadı', '#8B88A6', 'timer');
      $('[data-durum]').textContent = 'Doğru cevap yeşil ile gösterildi.';
      Ses.bip(true);
      later(sonraki, 1900);
      return;
    }
    skor[kazanan]++;
    if (kazanan === 'A' && neden === 'kacti') stats.kacis++;
    const sk = $(`[data-skor="${kazanan}"]`); sk.textContent = skor[kazanan]; sk.classList.remove('pop'); void sk.offsetWidth; sk.classList.add('pop');
    $(`[data-pips="${kazanan}"]`).querySelectorAll('i').forEach((p, i) => { if (i < skor[kazanan]) { p.classList.add('on'); p.style.background = TEAM[kazanan].renk; } });
    const ben = kazanan === 'A';
    const metin = neden === 'kacti' ? (ben ? 'Kaçtın! +1 puan' : `${rakip.ad} kaçtı`) : (ben ? 'Yakaladın! +1 puan' : 'Yakalandın!');
    banner(metin, ben ? '#3CC9A6' : '#FF8A6B', ben ? 'party-popper' : null);
    $('[data-durum]').textContent = ben ? 'Harika! Takımın seninle gurur duyuyor.' : 'Bir sonraki turda daha hızlı ol!';
    ben ? Ses.kazandi() : Ses.kaybetti();
    // takımlar
    $('[data-mates]').querySelectorAll(`[data-mate="${kazanan}"] .mk-p`).forEach(p => { p.classList.remove('idle'); p.classList.add('yay'); setMood(p, 'h'); });
    $('[data-mates]').querySelectorAll(`[data-mate="${kazanan === 'A' ? 'B' : 'A'}"] .mk-p`).forEach(p => { p.classList.remove('idle'); p.classList.add('sad'); setMood(p, 'o'); });
    run[kazanan].st = 'won'; setMood(kazanan, 'h');
    const kt = kazanan === 'A' ? 'B' : 'A';
    if (run[kt].st !== 'fall') run[kt].st = 'lost';
    setMood(kt, 'o');
    later(() => {
      mendil.holder = null;
      $('[data-ebe]').classList.remove('bos');
      for (const t of ['A', 'B']) { run[t].st = 'back'; setMood(t, 'n'); }
    }, 1500);
    later(sonraki, 2600);
  }
  const soruBos = () => !soru;

  function sonraki() {
    if (skor.A >= HEDEF || skor.B >= HEDEF || (tur >= MAX_TUR && skor.A !== skor.B)) { bitir(); return; }
    const evde = () => run.A.st !== 'back' && run.B.st !== 'back';
    const bekle = () => { if (evde()) yeniTur(); else later(bekle, 120); };
    bekle();
  }

  // ---------------- çizim ----------------
  function ciz(now) {
    for (const t of ['A', 'B']) {
      const r = run[t];
      r.el.setAttribute('transform', `translate(${r.x.toFixed(1)} ${G})`);
      r.flip.setAttribute('transform', `scale(${(r.face * SC).toFixed(2)} ${SC})`);
      const cls = { wait: 'ready', run: 'run', chase: 'run', grab: 'carry', carry: 'carry', back: 'walk', home: 'ready', won: 'yay', lost: 'sad', fall: 'fall', stop: 'yay' }[r.st] || 'ready';
      poz(t, faz === 'bitti' ? (r.st === 'won' ? 'yay' : r.st === 'fall' ? 'fall' : 'sad') : cls);
    }
    const h = mendil.holder;
    if (h) {
      const r = run[h];
      const x = r.x + r.face * 12 * SC, bob = (r.st === 'carry') ? Math.sin(now / 45) * 3 : 0;
      mendil.el.setAttribute('transform', `translate(${x.toFixed(1)} ${(G - 140 * SC + bob).toFixed(1)})`);
      mendil.flip.setAttribute('transform', `scale(${-r.face} 1)`);
      mendil.cloth.classList.toggle('flap', r.st === 'carry' || r.st === 'grab');
    } else {
      mendil.el.setAttribute('transform', `translate(${EBE_EL[0]} ${EBE_EL[1]})`);
      mendil.flip.setAttribute('transform', 'scale(1 1)');
      mendil.cloth.classList.remove('flap');
    }
  }
  function toz(x, y) {
    const fx = $('[data-fx]'); if (!fx) return;
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    g.setAttribute('cx', x.toFixed(1)); g.setAttribute('cy', (y - 2).toFixed(1)); g.setAttribute('r', (5 + R() * 5).toFixed(1));
    g.setAttribute('fill', '#E9DFC6'); g.setAttribute('class', 'mk-dust'); g.style.setProperty('--dx', `${((R() - .5) * 20).toFixed(0)}px`);
    fx.appendChild(g); setTimeout(() => g.remove(), 650);
  }
  function halka(x, y, c = '#fff') {
    const fx = $('[data-fx]'); if (!fx) return;
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    g.setAttribute('cx', x.toFixed(1)); g.setAttribute('cy', y.toFixed(1)); g.setAttribute('r', '30');
    g.setAttribute('fill', 'none'); g.setAttribute('stroke', c); g.setAttribute('stroke-width', '5'); g.setAttribute('class', 'mk-ring');
    fx.appendChild(g); setTimeout(() => g.remove(), 750);
  }

  // ---------------- sonuç ----------------
  function bitir() {
    bitti = true; faz = 'bitti';
    const kazandi = skor.A > skor.B;
    run.A.st = kazandi ? 'won' : 'lost'; run.B.st = kazandi ? 'lost' : 'won';
    setMood('A', kazandi ? 'h' : 'o'); setMood('B', kazandi ? 'o' : 'h');
    $('[data-mates]').querySelectorAll('.mk-p').forEach(p => { const a = p.closest('[data-mate]').dataset.mate === 'A'; p.classList.remove('idle', 'yay', 'sad'); p.classList.add(a === kazandi ? 'yay' : 'sad'); setMood(p, a === kazandi ? 'h' : 'o'); });
    kazandi ? Ses.kazandi() : Ses.kaybetti();
    if (kazandi) {
      const C = ['#6C5CE7', '#FF8A4C', '#FFC94D', '#3CC9A6', '#FF7EB3', '#4DB5F0'];
      $('[data-confetti]').innerHTML = Array.from({ length: 80 }, () => `<i style="left:${(R() * 100).toFixed(1)}%;background:${C[Math.floor(R() * C.length)]};--d:${(2.2 + R() * 2).toFixed(2)}s;--dl:${(.2 + R() * .8).toFixed(2)}s;--dx:${((R() - .5) * 180).toFixed(0)}px;--r:${Math.floor(360 + R() * 720)}deg;${R() < .4 ? 'border-radius:50%;width:9px;height:9px' : ''}"></i>`).join('');
    }
    const top = stats.dogru + stats.yanlis;
    const isabet = top ? Math.round(stats.dogru / top * 100) : 0;
    const hiz = stats.hiz.length ? (Math.min(...stats.hiz) / 1000).toFixed(1).replace('.', ',') : '—';
    $('[data-result]').innerHTML = `
      <div class="hl-result">
        <span class="mx-auto mb-2 w-14 h-14 rounded-2xl grid place-items-center ${kazandi ? 'bg-[#FFF4D6] text-[#E0A100]' : 'bg-[#FFF1C7] text-[var(--vurgu,#B5500B)]'}">${icon(kazandi ? 'trophy' : 'rotate-ccw', 'w-7 h-7', 2.2)}</span>
        <p class="font-display text-3xl font-semibold text-ink leading-tight">${kazandi ? 'Mendil senin!' : `${esc(rakip.ad)} kazandı`}</p>
        <p class="font-display text-5xl font-semibold mt-1"><span style="color:${TEAM.A.koyu}">${skor.A}</span><span class="text-muted mx-2">-</span><span style="color:${TEAM.B.koyu}">${skor.B}</span></p>
        <p class="text-sm font-semibold text-muted mt-1">${kazandi ? 'Hızlı düşündün, hızlı koştun. Harika yarıştın!' : 'Az kaldı! Biraz daha hızlı cevaplarsan mendili sen kaparsın.'}</p>
        <div class="grid grid-cols-3 gap-2 mt-4 text-center">
          <div class="rounded-2xl bg-[#FDFBF4] p-2"><b class="block font-display text-2xl text-ink">%${isabet}</b><span class="text-[11px] font-bold text-muted">isabet</span></div>
          <div class="rounded-2xl bg-[#FDFBF4] p-2"><b class="block font-display text-2xl text-ink">${hiz}${hiz === '—' ? '' : ' sn'}</b><span class="text-[11px] font-bold text-muted">en hızlı cevap</span></div>
          <div class="rounded-2xl bg-[#FDFBF4] p-2"><b class="block font-display text-2xl text-ink">${stats.yakalama}</b><span class="text-[11px] font-bold text-muted">yakalama</span></div>
        </div>
        <div class="flex flex-wrap justify-center gap-2 mt-4">
          <button type="button" class="btn btn-primary" data-mk="basla">${icon('rotate-ccw', 'w-5 h-5', 2.4)} Tekrar oyna</button>
          <button type="button" class="btn btn-ghost" data-mk="secim">Rakibi değiştir</button>
          <button type="button" class="btn btn-ghost" data-mk="hub">Oyunlar</button>
        </div>
      </div>`;
    later(() => $('[data-result]')?.classList.add('on'), 900);
  }

  // ---------------- olaylar ----------------
  const onClick = e => {
    const op = e.target.closest('[data-op]');
    if (op && faz !== 'secim') { cevapla(op); return; }
    const lv = e.target.closest('[data-lvl]');
    if (lv) { seviye = lv.dataset.lvl; root.querySelectorAll('[data-lvl]').forEach(b => { const on = b === lv; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); }); return; }
    const a = e.target.closest('[data-mk]')?.dataset.mk;
    if (a === 'basla') basla();
    else if (a === 'secim') secim();
    else if (a === 'hub') { destroy(); onExit?.(); }
    else if (a === 'ses') { Ses.on = !Ses.on; localStorage.setItem('hl-ses', Ses.on ? '1' : '0'); e.target.closest('[data-mk]').innerHTML = Ses.on ? volOn : volOff; }
  };
  const onKey = e => {
    if (!aktif || faz === 'secim' || root.closest('.hidden') || !/^[1-4]$/.test(e.key)) return;
    if (/input|textarea|select/i.test(document.activeElement?.tagName || '')) return;
    const b = root.querySelectorAll('[data-op]')[Number(e.key) - 1];
    if (b) cevapla(b);
  };
  root.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
  function destroy() {
    aktif = false; temizle();
    root.removeEventListener('click', onClick);
    document.removeEventListener('keydown', onKey);
  }

  secim();
  return { destroy, duraklat: () => { if (faz !== 'secim' && !bitti) secim(); } };
}
