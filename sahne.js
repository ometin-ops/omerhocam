// Öğrenci paneli karşılama kartı: seçilen temaya göre animasyonlu mevsim sahnesi.
// Öğrencinin kendi avatarı ve arkadaşları sahnede oynar. İlk açılışta (ve tema değişince) sinematik giriş yapar.
// mevsimSahnesiHtml({ avatarKey, tema, giris }) -> HTML
import { avatarSvg, ozelMi, kodlaAvatar } from './avatar.js';

const AZ = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const an = s => (AZ ? '' : s);
const kol = (a, v, dur = '1s', ek = {}) => (AZ || !v ? a : { a, v, dur, ...ek });
const rast = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const f = n => Math.round(n * 10) / 10;

const TEMEL = { cinsiyet: 0, ten: 1, sacStil: 0, sacRenk: 1, goz: 0, gozluk: 0, kiyafet: 0, kiyafetRenk: 0, arka: 0, ifade: 0, aksesuar: 0 };
const ARK = {
  ela: { cinsiyet: 1, ten: 1, sacStil: 1, sacRenk: 1, goz: 0, gozluk: 0, kiyafet: 1, kiyafetRenk: 3, arka: 0, ifade: 1, aksesuar: 0 },
  can: { cinsiyet: 0, ten: 3, sacStil: 3, sacRenk: 0, goz: 0, gozluk: 0, kiyafet: 0, kiyafetRenk: 2, arka: 0, ifade: 0, aksesuar: 0 },
  zeynep: { cinsiyet: 1, ten: 0, sacStil: 3, sacRenk: 3, goz: 3, gozluk: 1, kiyafet: 3, kiyafetRenk: 5, arka: 0, ifade: 1, aksesuar: 0 },
  emir: { cinsiyet: 0, ten: 2, sacStil: 1, sacRenk: 2, goz: 1, gozluk: 0, kiyafet: 2, kiyafetRenk: 4, arka: 0, ifade: 3, aksesuar: 0 },
};
const ark = (ad, ek = {}) => kodlaAvatar({ ...ARK[ad], ...ek });

function injectStyles() {
  if (document.getElementById('sahne-styles')) return;
  const st = document.createElement('style');
  st.id = 'sahne-styles';
  st.textContent = `
  .ms { position: absolute; inset: 0; display: block; width: 100%; height: 100%; overflow: hidden; cursor: pointer; text-align: left; }
  .ms:focus-visible { outline: 4px solid var(--primary, #6C5CE7); outline-offset: -4px; }
  .ms-kam { position: absolute; inset: 0; transform-origin: 50% 78%; }
  .ms-kam > svg { display: block; width: 100%; height: 100%; }
  @media (max-width: 560px) { .ms-kam > svg { position: absolute; bottom: 0; left: -30%; width: 160%; height: auto; } }
  .ms-perde { position: absolute; inset: 0; background: #1E1B33; opacity: 0; pointer-events: none; }
  .ms-serit { position: absolute; left: 0; right: 0; height: 0; background: #1E1B33; pointer-events: none; }
  .ms-serit.ust { top: 0; } .ms-serit.alt { bottom: 0; }
  .ms-baslik { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #fff; opacity: 0; pointer-events: none; text-align: center; text-shadow: 0 4px 18px rgba(30,27,51,.55); }
  .ms-baslik b { font-family: 'Baloo 2', sans-serif; font-size: 2.1rem; line-height: 1; font-weight: 700; }
  .ms-baslik span { font-size: .8rem; font-weight: 800; letter-spacing: .3em; text-transform: uppercase; margin-top: .35rem; opacity: .9; }
  .ms-giris .ms-kam { animation: msKamera 3.4s cubic-bezier(.2,.7,.2,1) both; }
  .ms-giris .ms-perde { animation: msPerde 3s ease both; }
  .ms-giris .ms-serit { animation: msSerit 3.8s cubic-bezier(.6,0,.2,1) both; }
  .ms-giris .ms-baslik { animation: msBaslik 3.6s ease both; }
  @keyframes msKamera { from { transform: scale(2.3) translateY(-4%) rotate(-3deg); filter: blur(3px); } 35% { filter: blur(0); } to { transform: none; } }
  @keyframes msPerde { from { opacity: .92; } 55% { opacity: .2; } to { opacity: 0; } }
  @keyframes msSerit { from { height: 50%; } 28% { height: 14%; } 72% { height: 14%; } to { height: 0; } }
  @keyframes msBaslik { 0%,15% { opacity: 0; letter-spacing: .12em; transform: scale(.94); } 35%,70% { opacity: 1; transform: none; } 100% { opacity: 0; letter-spacing: .3em; } }
  @media (prefers-reduced-motion: reduce) { .ms-giris .ms-kam, .ms-giris .ms-perde, .ms-giris .ms-serit, .ms-giris .ms-baslik { animation: none; } }`;
  document.head.appendChild(st);
}

// Ayakları (x, y) noktasında duran tam boy karakter. govde: iç gruba eklenecek animasyon(lar)
function kisi(key, x, y, { h = 92, flip = false, poz = null, ek = '', govde = '', sen = false } = {}) {
  const w = h * 106 / 190;
  const svg = avatarSvg(key, { arkaplan: false, tamBoy: true, poz, ek })
    .replace('<svg ', `<svg x="${f(-w / 2)}" y="${-h}" width="${f(w)}" height="${h}" overflow="visible" `);
  const etiket = sen ? `<g transform="translate(0 ${-h - 13})"><rect x="-15" y="-9" width="30" height="16" rx="8" fill="#6C5CE7"/><text x="0" y="3" text-anchor="middle" font-size="10" font-weight="800" font-family="Nunito, sans-serif" fill="#fff">Sen</text></g>` : '';
  return `<g transform="translate(${x} ${y})${flip ? ' scale(-1 1)' : ''}"><ellipse cx="0" cy="1" rx="${f(w * .4)}" ry="3.5" fill="#2D2A4A" opacity=".14"/><g>${govde}${svg}${etiket}</g></g>`;
}
// Animasyon kısayolları
const tr = (values, dur, { begin = '0s', kt = '', ek = '' } = {}) => an(`<animateTransform attributeName="transform" type="translate" values="${values}" dur="${dur}" begin="${begin}"${kt ? ` keyTimes="${kt}"` : ''} repeatCount="indefinite" additive="sum"${ek}/>`);
const rot = (values, dur, { begin = '0s', kt = '' } = {}) => an(`<animateTransform attributeName="transform" type="rotate" values="${values}" dur="${dur}" begin="${begin}"${kt ? ` keyTimes="${kt}"` : ''} repeatCount="indefinite" additive="sum"/>`);
const op = (values, dur, kt, begin = '0s') => an(`<animate attributeName="opacity" values="${values}" keyTimes="${kt}" dur="${dur}" begin="${begin}" repeatCount="indefinite"/>`);
const zipla = (dy, dur, begin = '0s') => tr(`0 0;0 ${-dy};0 0`, dur, { begin, kt: '0;.5;1', ek: ' calcMode="spline" keySplines=".3 0 .6 1;.4 0 .7 1"' });
const gokyuzu = (id, ust, alt) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ust}"/><stop offset="1" stop-color="${alt}"/></linearGradient></defs><rect width="900" height="240" fill="url(#${id})"/>`;
const bulut = (x, y, s, renk = '#fff', dur = 40) => `<g transform="translate(${x} ${y}) scale(${s})">${tr(`0 0;60 0;0 0`, dur + 's')}<g fill="${renk}"><ellipse cx="0" cy="0" rx="30" ry="12"/><ellipse cx="-14" cy="-8" rx="14" ry="11"/><ellipse cx="10" cy="-12" rx="17" ry="14"/></g></g>`;

// Uçan top / kartopu: t0..t1 arasında yol boyunca gider, dışında görünmez
function ucan(sekil, yol, dur, begin, t0, t1) {
  if (AZ) return '';
  return `<g opacity="0">${sekil}<animateMotion path="${yol}" dur="${dur}" begin="${begin}" repeatCount="indefinite" keyPoints="0;0;1;1" keyTimes="0;${t0};${t1};1" calcMode="linear"/>`
    + `<animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;${t0 - .01};${t0};${t1};${t1 + .01};1" dur="${dur}" begin="${begin}" repeatCount="indefinite"/></g>`;
}
function puf(x, y, dur, begin, t, renk = '#fff') {
  if (AZ) return '';
  return `<circle cx="${x}" cy="${y}" r="0" fill="none" stroke="${renk}" stroke-width="3" opacity="0">
    <animate attributeName="r" values="0;0;14;14" keyTimes="0;${t};${t + .12};1" dur="${dur}" begin="${begin}" repeatCount="indefinite"/>
    <animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;${t};${t + .01};${t + .12};1" dur="${dur}" begin="${begin}" repeatCount="indefinite"/></circle>`;
}
// Düşen tanecikler (kar, yağmur, yaprak, çiçek yaprağı)
function yagis(n, seed, ciz, { dx = 30, dy = 270, sure = [6, 12], dondur = false, alan = [0, 900], ust = -15 } = {}) {
  if (AZ) return '';
  const r = rast(seed);
  return Array.from({ length: n }, (_, i) => {
    const x = f(alan[0] + r() * (alan[1] - alan[0])), d = f(sure[0] + r() * (sure[1] - sure[0])), b = f(-r() * d);
    const sx = f((r() - .5) * 2 * dx);
    const don = dondur ? `<animateTransform attributeName="transform" type="rotate" values="0;${r() > .5 ? 360 : -360}" dur="${f(d / 2)}s" begin="${b}s" repeatCount="indefinite"/>` : '';
    return `<g transform="translate(${x} ${ust})"><g><animateTransform attributeName="transform" type="translate" values="0 0;${sx} ${dy}" dur="${d}s" begin="${b}s" repeatCount="indefinite"/><g>${ciz(i, r)}${don}</g></g></g>`;
  }).join('');
}

// ---------------- KIŞ ----------------
function cam(x, y, s) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-4" y="-14" width="8" height="16" fill="#8A5A3C"/>
    ${[[0, 60, 30], [-18, 44, 24], [-34, 30, 18]].map(([ty, w, hh]) => `<path d="M0 ${ty - hh - 14} L${w / 2} ${ty - 14} L${-w / 2} ${ty - 14} Z" fill="#2F8F5B"/><path d="M${-w / 2 + 4} ${ty - 14} Q${-w / 4} ${ty - 20} 0 ${ty - 16} Q${w / 4} ${ty - 20} ${w / 2 - 4} ${ty - 14} Z" fill="#fff"/>`).join('')}
    <path d="M0 -82 L2.4 -76.6 L8 -76 L3.8 -72.2 L5 -66.6 L0 -69.4 L-5 -66.6 L-3.8 -72.2 L-8 -76 L-2.4 -76.6 Z" fill="#FFCC33"/></g>`;
}
function kardanAdam(x, y) {
  return `<g transform="translate(${x} ${y})">
    <ellipse cx="0" cy="0" rx="26" ry="4" fill="#2D2A4A" opacity=".1"/>
    <circle cx="0" cy="-22" r="24" fill="#fff" stroke="#DCE6F4" stroke-width="2"/><circle cx="0" cy="-58" r="17" fill="#fff" stroke="#DCE6F4" stroke-width="2"/><circle cx="0" cy="-84" r="12.5" fill="#fff" stroke="#DCE6F4" stroke-width="2"/>
    <path d="M-15 -58 L-36 -72 M-30 -68 L-36 -66 M15 -58 L36 -74 M30 -70 L37 -69" stroke="#8A5A3C" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="-4.5" cy="-87" r="1.8" fill="#2D2A4A"/><circle cx="4.5" cy="-87" r="1.8" fill="#2D2A4A"/><path d="M0 -84 L12 -81.5 L0 -80 Z" fill="#FF8A3D"/>
    <circle cx="0" cy="-60" r="1.8" fill="#2D2A4A"/><circle cx="0" cy="-52" r="1.8" fill="#2D2A4A"/><circle cx="0" cy="-30" r="2" fill="#2D2A4A"/>
    <path d="M-12 -72 Q0 -66 12 -72 L13 -68 Q0 -61 -13 -68 Z M6 -69 L9 -56 L4 -56 Z" fill="#E5484D"/>
    <g>${rot('-4 0 -96;4 0 -96;-4 0 -96', '3s')}<rect x="-11" y="-104" width="22" height="13" rx="2" fill="#2D2A4A"/><rect x="-16" y="-94" width="32" height="4" rx="2" fill="#2D2A4A"/><rect x="-11" y="-97" width="22" height="3" fill="#E5484D"/></g></g>`;
}
function kureme() {
  const teker = cx => `<g transform="translate(${cx} -9)"><circle r="10" fill="#2D2A4A"/><g>${rot('0;360', '.8s')}<circle r="4" fill="#C9D2E0"/><path d="M-7 0 H7 M0 -7 V7" stroke="#C9D2E0" stroke-width="1.6"/></g></g>`;
  const kar = an([0, 1, 2, 3, 4].map(i => `<circle cx="146" cy="-14" r="${3 + (i % 3)}" fill="#fff"><animateTransform attributeName="transform" type="translate" values="0 0;${18 + i * 5} ${-20 - i * 6}" dur=".7s" begin="${-i * .14}s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0" dur=".7s" begin="${-i * .14}s" repeatCount="indefinite"/></circle>`).join(''));
  return `<g>${an('<animateTransform attributeName="transform" type="translate" values="-220 236;1080 236" dur="15s" begin="-6s" repeatCount="indefinite"/>')}
    <rect x="6" y="-30" width="108" height="20" rx="5" fill="#FFB020"/><rect x="6" y="-16" width="108" height="5" fill="#E0931A"/>
    <rect x="52" y="-56" width="46" height="28" rx="6" fill="#FF8A3D"/><rect x="58" y="-51" width="34" height="15" rx="3" fill="#DDF1FF"/>
    <rect x="68" y="-63" width="12" height="7" rx="2" fill="#FF4D4D">${op('1;.25;1', '.8s', '0;.5;1')}</rect>
    <path d="M114 -24 L126 -24 L136 -34 L148 -38 L150 -2 L136 -2 L126 -12 L114 -12 Z" fill="#8C9AAE"/><path d="M148 -38 L150 -2" stroke="#6D7B90" stroke-width="3"/>
    ${kar}${teker(30)}${teker(92)}</g>`;
}
function kis(sen) {
  const top = '<circle r="5.5" fill="#fff" stroke="#C9D8EE" stroke-width="1.5"/>';
  const at = (b) => kol(-15, '-15;-15;-165;-70;-15', '2.4s', { kt: '0;.15;.32;.4;1', begin: b });
  return gokyuzu('ms-g-kis', '#BCD7FF', '#EEF5FF')
    + `<circle cx="760" cy="52" r="26" fill="#FFF6D8" opacity=".85"/>`
    + bulut(180, 46, 1, '#fff', 50) + bulut(560, 34, .8, '#fff', 44)
    + `<path d="M0 150 L80 108 L150 140 L240 92 L330 135 L420 104 L520 142 L610 96 L700 136 L800 102 L900 132 V240 H0 Z" fill="#DCE8F8"/>`
    + `<path d="M0 166 Q150 150 300 162 T600 158 T900 162 V240 H0 Z" fill="#FFFFFF"/>`
    + cam(70, 180, 1.15) + cam(140, 174, .8) + cam(220, 172, .62) + cam(850, 178, 1.1) + kardanAdam(752, 200)
    + kisi(ark('ela', { aksesuar: 2, kiyafet: 1 }), 300, 200, { poz: { sag: at('-.8s'), sol: 10 }, govde: zipla(3, '1.2s') })
    + kisi(sen, 430, 200, { poz: { sag: at('0s'), sol: 10 }, govde: zipla(3, '1.2s', '-.4s'), sen: true })
    + kisi(ark('can', { aksesuar: 2, kiyafet: 1 }), 570, 200, { flip: true, poz: { sag: at('-1.6s'), sol: 10 }, govde: zipla(3, '1.2s', '-.8s') })
    + ucan(top, 'M461 146 Q505 96 548 152', '2.4s', '0s', .38, .62) + puf(548, 152, '2.4s', '0s', .62)
    + ucan(top, 'M331 146 Q372 98 414 152', '2.4s', '-.8s', .38, .62) + puf(414, 152, '2.4s', '-.8s', .62)
    + ucan(top, 'M539 146 Q494 98 448 150', '2.4s', '-1.6s', .38, .62) + puf(448, 150, '2.4s', '-1.6s', .62)
    + `<rect x="0" y="210" width="900" height="30" fill="#B7C5D6"/><path d="M0 211 Q30 203 60 210 T120 209 T180 210 T240 208 T300 210 T360 209 T420 210 T480 208 T540 210 T600 209 T660 210 T720 208 T780 210 T840 209 T900 210 V214 H0 Z" fill="#fff"/>`
    + `<path d="M0 227 H900" stroke="#fff" stroke-width="2.5" stroke-dasharray="18 14" opacity=".8"/>`
    + kureme()
    + yagis(34, 7, (i, r) => `<circle r="${f(1.4 + r() * 1.8)}" fill="#fff" opacity=".95"/>`, { dx: 30 });
}

// ---------------- SONBAHAR ----------------
function agac(x, y, s, renkler) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-5 0 L-3 -46 L3 -46 L5 0 Z M0 -34 L-12 -50 M0 -28 L12 -44" stroke="#7A4A2A" stroke-width="3" fill="#7A4A2A"/>
    <g>${rot('-1.5 0 0;1.5 0 0;-1.5 0 0', '5s')}${[[-16, -58, 22], [14, -60, 22], [0, -78, 24], [-22, -78, 16], [22, -80, 16]].map(([cx, cy, r], i) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${renkler[i % renkler.length]}"/>`).join('')}</g></g>`;
}
function araba(renk, y, ters, dur, begin) {
  const teker = cx => `<g transform="translate(${cx} -7)"><circle r="8" fill="#2D2A4A"/><g>${rot('0;360', '.6s')}<circle r="3" fill="#D9DCE6"/><path d="M-5 0 H5" stroke="#D9DCE6" stroke-width="1.5"/></g></g>`;
  const su = an([0, 1, 2].map(i => `<circle cx="6" cy="-4" r="2.5" fill="#B9D3F0"><animateTransform attributeName="transform" type="translate" values="0 0;${-12 - i * 6} ${-8 - i * 3}" dur=".5s" begin="${-i * .17}s" repeatCount="indefinite"/><animate attributeName="opacity" values=".9;0" dur=".5s" begin="${-i * .17}s" repeatCount="indefinite"/></circle>`).join(''));
  const yol = ters ? `1060 ${y};-160 ${y}` : `-160 ${y};1060 ${y}`;
  return `<g>${an(`<animateTransform attributeName="transform" type="translate" values="${yol}" dur="${dur}" begin="${begin}" repeatCount="indefinite"/>`)}${AZ ? `<g transform="translate(${ters ? 720 : 140} ${y})">` : '<g>'}<g${ters ? ' transform="scale(-1 1) translate(-96 0)"' : ''}>
    <path d="M86 -20 L130 -30 L130 -6 L90 -10 Z" fill="#FFF3B0" opacity=".35"/>
    <path d="M4 -10 Q2 -24 14 -25 L24 -26 L36 -40 Q40 -43 48 -43 L66 -43 Q74 -43 78 -36 L86 -26 Q94 -25 94 -16 L94 -10 Z" fill="${renk}"/>
    <path d="M40 -38 L48 -38 L48 -27 L30 -27 Z M53 -38 L66 -38 Q70 -38 73 -33 L77 -27 L53 -27 Z" fill="#DDF1FF"/>
    <rect x="88" y="-22" width="6" height="5" rx="2" fill="#FFE27A"/><rect x="2" y="-21" width="5" height="5" rx="2" fill="#FF6B6B"/>
    ${su}${teker(22)}${teker(74)}</g></g></g>`;
}
function semsiye(renk) {
  return `<path d="M88 58 L87 -24" stroke="#5B5675" stroke-width="2.6"/><path d="M88 58 q0 8 -6 8 q-5 0 -5 -5" fill="none" stroke="#5B5675" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M24 -14 Q86 -78 150 -14 Q134 -22 118 -14 Q102 -22 87 -14 Q71 -22 56 -14 Q40 -22 24 -14 Z" fill="${renk}"/>
    <path d="M87 -50 Q70 -36 56 -14 M87 -50 Q104 -36 118 -14" fill="none" stroke="#fff" stroke-width="2" opacity=".35"/><circle cx="87" cy="-50" r="2.6" fill="#5B5675"/>`;
}
function sonbahar(sen) {
  const yuru = b => zipla(2.5, '.55s', b) + rot('-2;2;-2', '1.1s', { begin: b });
  const kisiSem = (key, x, renk, b, isSen) => kisi(key, x, 192, { h: 88, poz: { sag: -165, sagElde: '', sol: kol(5, '-12;18;-12', '1.1s', { begin: b }) }, ek: semsiye(renk), govde: yuru(b), sen: isSen });
  const yaprak = (i, r) => `<path d="M0 -4 Q5 0 0 5 Q-5 0 0 -4 Z" fill="${['#F0873E', '#D95B3A', '#F2B13C'][i % 3]}"/>`;
  return gokyuzu('ms-g-son', '#B6C0D4', '#F3E2CF')
    + bulut(150, 40, 1.3, '#E3E6EE', 60) + bulut(470, 30, 1.6, '#D7DBE6', 70) + bulut(760, 46, 1.2, '#E3E6EE', 55)
    + `<path d="M0 150 h40 v-30 h30 v20 h40 v-40 h30 v50 h50 V186 H0 Z M560 186 v-56 h40 v26 h36 v-44 h30 v74 Z M820 186 v-60 h30 v30 h50 v30 Z" fill="#DCCDBF"/>`
    + `<g><rect x="40" y="98" width="190" height="88" fill="#F6C9A8"/><path d="M30 102 L135 62 L240 102 Z" fill="#D9714E"/><circle cx="135" cy="86" r="8" fill="#FFF6EA"/><path d="M135 81 V86 H139" stroke="#D9714E" stroke-width="1.6" fill="none"/>
      <rect x="98" y="106" width="74" height="17" rx="4" fill="#fff"/><text x="135" y="119" text-anchor="middle" font-size="11.5" font-weight="900" font-family="Nunito, sans-serif" fill="#D9714E" letter-spacing="2">OKUL</text>
      ${[52, 76, 182, 206].map(x => `<rect x="${x}" y="110" width="16" height="16" rx="2" fill="#CFE6FF"/><rect x="${x}" y="140" width="16" height="16" rx="2" fill="#CFE6FF"/>`).join('')}
      <rect x="118" y="140" width="34" height="46" rx="3" fill="#8A5A3C"/><path d="M135 140 V186" stroke="#6E4329" stroke-width="2"/></g>`
    + `<g><rect x="706" y="128" width="92" height="58" fill="#FFE2B8"/><path d="M696 132 L752 92 L808 132 Z" fill="#B5523B"/><rect x="780" y="100" width="10" height="18" fill="#8E3F2E"/>
      <rect x="742" y="156" width="20" height="30" rx="2" fill="#8A5A3C"/><rect x="716" y="142" width="18" height="16" rx="2" fill="#FFE7A0"/><rect x="770" y="142" width="18" height="16" rx="2" fill="#FFE7A0"/></g>`
    + agac(288, 188, 1.05, ['#F0873E', '#E46A35', '#F2A23C']) + agac(640, 188, .95, ['#F2A23C', '#D95B3A', '#F0873E']) + agac(862, 188, 1.15, ['#E46A35', '#F2B13C'])
    + yagis(5, 3, yaprak, { alan: [260, 320], ust: 120, dy: 90, dx: 40, sure: [4, 7], dondur: true })
    + yagis(5, 5, yaprak, { alan: [612, 668], ust: 124, dy: 86, dx: 40, sure: [4, 7], dondur: true })
    + yagis(5, 9, yaprak, { alan: [830, 895], ust: 118, dy: 92, dx: 40, sure: [4, 7], dondur: true })
    + `<rect x="0" y="186" width="900" height="13" fill="#E6D6C6"/><rect x="0" y="197" width="900" height="4" fill="#CDBBA8"/>`
    + `<ellipse cx="470" cy="193" rx="24" ry="3" fill="#AFC3DA"/>` + (AZ ? '' : [0, 1].map(i => `<ellipse cx="${462 + i * 16}" cy="193" rx="0" ry="0" fill="none" stroke="#fff" stroke-width="1"><animate attributeName="rx" values="0;8" dur="1.2s" begin="${-i * .6}s" repeatCount="indefinite"/><animate attributeName="ry" values="0;2" dur="1.2s" begin="${-i * .6}s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0" dur="1.2s" begin="${-i * .6}s" repeatCount="indefinite"/></ellipse>`).join(''))
    + `<g>${an('<animateTransform attributeName="transform" type="translate" values="0 0;300 0" dur="30s" repeatCount="indefinite"/>')}${op('0;1;1;0', '30s', '0;.05;.95;1')}`
    + kisiSem(ark('ela', { kiyafet: 1 }), 250, '#FF7A59', '0s') + kisiSem(sen, 318, '#6C5CE7', '-.2s', true) + kisiSem(ark('emir'), 386, '#2BB58F', '-.4s')
    + `</g>`
    + `<rect x="0" y="201" width="900" height="39" fill="#6F7685"/><path d="M0 221 H900" stroke="#F2F2F2" stroke-width="2.5" stroke-dasharray="22 16" opacity=".8"/>`
    + araba('#4FA3F7', 218, true, '11s', '-3s') + araba('#FF6B9A', 239, false, '8s', '-1s') + araba('#FFC94D', 239, false, '8s', '-5.5s')
    + yagis(70, 11, () => '<path d="M0 0 L-3 11" stroke="#8FA8CC" stroke-width="1.4" stroke-linecap="round" opacity=".75"/>', { dx: 0, sure: [.7, 1.1], dy: 280, ust: -20 });
}

// ---------------- YAZ ----------------
function gunes(x, y, r) {
  return `<g transform="translate(${x} ${y})"><g>${rot('0;360', '24s')}${Array.from({ length: 12 }, (_, i) => `<path d="M0 ${-r - 6} L4 ${-r - 18} L-4 ${-r - 18} Z" fill="#FFC93C" transform="rotate(${i * 30})"/>`).join('')}</g>
    <circle r="${r + 8}" fill="#FFE27A" opacity=".45"/><circle r="${r}" fill="#FFD24D"/></g>`;
}
function yaz(sen) {
  const futbolTopu = `<g>${rot('0;-360', '.9s')}<circle r="6.5" fill="#fff" stroke="#2D2A4A" stroke-width="1.2"/><path d="M0 -2.6 L2.5 -.8 L1.6 2.2 L-1.6 2.2 L-2.5 -.8 Z" fill="#2D2A4A"/></g>`;
  const voleybol = `<g>${rot('0;360', '1.2s')}<circle r="7" fill="#fff" stroke="#3A7BD5" stroke-width="1.2"/><path d="M-7 0 Q0 -3 7 0 M0 -7 Q3 0 0 7" fill="none" stroke="#FFC94D" stroke-width="2"/></g>`;
  const T = '3.2s';
  return gokyuzu('ms-g-yaz', '#86CEFF', '#E8F7FF') + gunes(820, 54, 24)
    + bulut(200, 44, 1.1, '#fff', 46) + bulut(520, 30, .9, '#fff', 38)
    + `<path d="M0 156 Q60 132 120 150 T240 146 T380 152 T520 144 T660 152 T780 140 T900 150 V170 H0 Z" fill="#6CC08A"/>`
    + `<rect x="0" y="160" width="900" height="80" fill="#8BD17C"/>${Array.from({ length: 8 }, (_, i) => `<rect x="${i * 120}" y="160" width="60" height="80" fill="#82C973"/>`).join('')}`
    + `<path d="M150 236 Q330 176 520 236" fill="none" stroke="#fff" stroke-width="2.5" opacity=".6"/>`
    + `<path d="M600 240 Q610 178 700 176 Q800 174 830 184 Q890 200 900 240 Z" fill="#F7DFA0"/>`
    // kale
    + `<g><path d="M178 196 L184 120 L282 120 L276 196" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>
      <g stroke="#fff" stroke-width="1" opacity=".55">${Array.from({ length: 9 }, (_, i) => `<path d="M${190 + i * 10} 124 L${188 + i * 10} 194"/>`).join('')}${[134, 148, 162, 176, 190].map(y => `<path d="M184 ${y} H278"/>`).join('')}</g></g>`
    + kisi(ark('emir', { aksesuar: 1 }), 231, 198, { h: 84, poz: { sol: kol(110, '100;130;100', '1.6s'), sag: kol(-110, '-100;-130;-100', '1.6s') }, govde: tr('-14 0;16 0;-14 0', T) })
    + kisi(sen, 430, 200, { poz: { sol: kol(30, '30;45;20;30', T, { kt: '0;.1;.18;1' }), sag: kol(-30, '-30;-50;-15;-30', T, { kt: '0;.1;.18;1' }) }, govde: rot('0;-7;8;0;0', T, { kt: '0;.1;.17;.3;1' }), sen: true })
    + (AZ ? `<g transform="translate(446 194)">${futbolTopu}</g>` : `<g>${futbolTopu}<animateMotion path="M446 194 Q350 92 252 150" dur="${T}" repeatCount="indefinite" keyPoints="0;0;1;1" keyTimes="0;.16;.5;1" calcMode="linear"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;.06;.55;.62;1" dur="${T}" repeatCount="indefinite"/></g>`)
    + puf(252, 150, T, '0s', .5, '#FFE27A')
    // voleybol
    + kisi(ark('ela', { kiyafet: 0, kiyafetRenk: 8 }), 652, 198, { h: 88, poz: { sol: 150, sag: -150 }, govde: tr('0 -16;0 0;0 0;0 -16', '2.6s', { kt: '0;.2;.8;1' }) })
    + kisi(ark('zeynep', { kiyafet: 0 }), 776, 200, { h: 88, flip: true, poz: { sol: 150, sag: -150 }, govde: tr('0 0;0 0;0 -16;0 0;0 0', '2.6s', { kt: '0;.3;.5;.7;1' }) })
    + `<g><rect x="684" y="112" width="56" height="26" fill="none" stroke="#fff" stroke-width="2"/>${[694, 704, 714, 724].map(x => `<path d="M${x} 112 V138" stroke="#fff" stroke-width="1" opacity=".7"/>`).join('')}<path d="M684 125 H740" stroke="#fff" stroke-width="1" opacity=".7"/><path d="M684 112 V200 M740 112 V200" stroke="#8A5A3C" stroke-width="3"/></g>`
    + (AZ ? `<g transform="translate(712 60)">${voleybol}</g>` : `<g>${voleybol}<animateMotion path="M652 106 Q714 10 776 108 Q714 10 652 106" dur="2.6s" repeatCount="indefinite" calcMode="linear"/></g>`);
}

// ---------------- İLKBAHAR ----------------
function cicekAgaci(x, y, s) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-5 0 L-3 -50 L3 -50 L5 0 Z" fill="#8A5A3C"/><path d="M0 -36 L-14 -52 M0 -30 L13 -46" stroke="#8A5A3C" stroke-width="3"/>
    <g>${rot('-1.5 0 0;1.5 0 0;-1.5 0 0', '5s')}${[[-18, -60, 22, '#FFC1D9'], [16, -62, 22, '#FFB0CE'], [0, -82, 25, '#FFD2E2'], [-24, -82, 16, '#FFB0CE'], [24, -84, 16, '#FFC1D9']].map(([cx, cy, r, c]) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}"/>`).join('')}
    ${[[-12, -70], [8, -88], [20, -66], [-4, -58], [-22, -86], [12, -76]].map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="2.4" fill="#fff"/>`).join('')}</g></g>`;
}
function cicek(x, y, renk, i) {
  const yap = [0, 72, 144, 216, 288].map(d => `<circle cx="${f(Math.cos(d * Math.PI / 180) * 4.2)}" cy="${f(Math.sin(d * Math.PI / 180) * 4.2)}" r="3.6" fill="${renk}"/>`).join('');
  const buyu = an(`<animateTransform attributeName="transform" type="scale" values="0;1.15;1" keyTimes="0;.7;1" dur="1s" begin="${f(.4 + i * .12)}s" fill="freeze"/>`);
  return `<g transform="translate(${x} ${y})"><g${AZ ? '' : ' transform="scale(0)"'}>${buyu}<g>${rot('-6;6;-6', `${3 + (i % 3)}s`)}<path d="M0 0 Q-2 -8 0 -16" stroke="#4FAE6A" stroke-width="2" fill="none"/><path d="M0 -6 Q-7 -10 -8 -4 Q-4 -2 0 -6 Z" fill="#6BCB8B"/>
    <g transform="translate(0 -18)">${yap}<circle r="2.8" fill="#FFD84D"/></g></g></g></g>`;
}
function kelebek(yol, renk, dur, begin) {
  const kanat = (s) => `<g transform="scale(${s} 1)">${an(`<animateTransform attributeName="transform" type="scale" values="${s} 1;${s * .2} 1;${s} 1" dur=".28s" repeatCount="indefinite"/>`)}<ellipse cx="5" cy="-3" rx="5.5" ry="4.5" fill="${renk}"/><ellipse cx="4" cy="3" rx="3.5" ry="3" fill="${renk}" opacity=".8"/></g>`;
  return `<g>${an(`<animateMotion path="${yol}" dur="${dur}" begin="${begin}" repeatCount="indefinite"/>`)}${kanat(1)}${kanat(-1)}<rect x="-.8" y="-5" width="1.6" height="10" rx=".8" fill="#2D2A4A"/></g>`;
}
function ilkbahar(sen) {
  const D = '1s';
  // ip: iki uç (361,160) ve (499,160), orta kontrol noktası dönerek iner/kalkar
  const ipD = cy => `M361 160 Q430 ${cy} 499 160`;
  const ip = AZ ? `<path d="${ipD(240)}" fill="none" stroke="#E5484D" stroke-width="2.6" stroke-linecap="round"/>`
    : `<path d="${ipD(240)}" fill="none" stroke="#E5484D" stroke-width="2.6" stroke-linecap="round"><animate attributeName="d" values="${[250, 120, -60, 120, 250].map(ipD).join(';')}" keyTimes="0;.25;.5;.75;1" dur="${D}" repeatCount="indefinite"/></path>`;
  const cevir = b => kol(-60, '-52;-68;-52', D, { begin: b });
  const r = rast(4);
  const renk = ['#FF9EC4', '#B8ACFF', '#FFD84D', '#FF7A59', '#FFFFFF', '#7CC8FF'];
  const cicekler = Array.from({ length: 22 }, (_, i) => cicek(f(20 + i * 40 + r() * 18), f(214 + r() * 20), renk[i % renk.length], i)).join('');
  return gokyuzu('ms-g-ilk', '#C8E8FF', '#F1FBEA') + gunes(800, 50, 20)
    + bulut(180, 44, 1, '#fff', 48) + bulut(520, 32, .8, '#fff', 40)
    + `<path d="M0 160 Q120 112 260 150 T520 146 T760 130 T900 150 V240 H0 Z" fill="#B9EBC3"/><path d="M0 178 Q200 150 420 172 T900 168 V240 H0 Z" fill="#9ADBA9"/>`
    + cicekAgaci(100, 190, 1.15) + cicekAgaci(190, 182, .75) + cicekAgaci(810, 192, 1.2)
    + yagis(6, 13, (i) => `<ellipse rx="3.2" ry="2" fill="${i % 2 ? '#FFB0CE' : '#FFD2E2'}"/>`, { alan: [60, 140], ust: 110, dy: 100, dx: 40, sure: [5, 8], dondur: true })
    + yagis(6, 17, (i) => `<ellipse rx="3.2" ry="2" fill="${i % 2 ? '#FFB0CE' : '#FFD2E2'}"/>`, { alan: [770, 860], ust: 106, dy: 100, dx: 40, sure: [5, 8], dondur: true })
    + kisi(ark('zeynep', { aksesuar: 5 }), 330, 200, { poz: { sol: 10, sag: cevir('0s') }, govde: zipla(2, D) })
    + kisi(sen, 430, 200, { poz: { sol: 35, sag: -35 }, govde: an(`<animateTransform attributeName="transform" type="translate" values="0 -24;0 0;0 0;0 -24" keyTimes="0;.32;.68;1" dur="${D}" repeatCount="indefinite" additive="sum"/>`), sen: true })
    + kisi(ark('can'), 530, 200, { flip: true, poz: { sol: 10, sag: cevir('0s') }, govde: zipla(2, D, '-.5s') })
    + ip
    + kisi(ark('ela', { aksesuar: 4, kiyafet: 2, kiyafetRenk: 6 }), 640, 202, { h: 86, poz: { sol: kol(30, '30;5;30', '.5s'), sag: kol(-30, '-30;-5;-30', '.5s') }, govde: zipla(5, '1s') })
    + cicekler
    + kelebek('M250 120 C300 60 360 140 420 90 S560 60 600 120 S420 160 250 120', '#FFB34D', '14s', '0s')
    + kelebek('M720 110 C680 60 600 90 560 60 S480 100 540 140 S700 150 720 110', '#B8ACFF', '11s', '-4s');
}


// ---------------- ÇALIŞMA ODASI (akşam) ----------------
function oda(sen) {
  const r = rast(21);
  const yildiz = Array.from({ length: 16 }, (_, i) => `<circle cx="${f(316 + r() * 268)}" cy="${f(28 + r() * 70)}" r="${f(.6 + r() * 1.1)}" fill="#fff">${op('.2;1;.2', `${f(2 + r() * 3)}s`, '0;.5;1', `${f(-r() * 3)}s`)}</circle>`).join('');
  const binalar = [[310, 118, 30], [338, 96, 24], [360, 126, 30], [388, 108, 22], [408, 132, 34], [440, 114, 26], [464, 100, 20], [482, 124, 30], [510, 110, 26], [534, 130, 24], [556, 104, 34]];
  const sehir = binalar.map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${160 - y}" fill="#2A2350"/>`).join('')
    + binalar.flatMap(([x, y, w]) => Array.from({ length: 4 }, () => [f(x + 4 + r() * (w - 10)), f(y + 6 + r() * (150 - y))])).map(([x, y], i) => `<rect x="${x}" y="${y}" width="3.5" height="4" fill="#FFD98A"${i % 4 === 0 ? '' : ` opacity="${f(.5 + r() * .5)}"`}>${i % 5 === 0 ? op('1;1;.15;1', `${f(4 + r() * 6)}s`, '0;.6;.7;1', `${f(-r() * 5)}s`) : ''}</rect>`).join('');
  const toz = yagis(12, 31, () => '<circle r="1.1" fill="#FFE7B0" opacity=".7"/>', { alan: [290, 480], ust: 120, dy: 80, dx: 30, sure: [9, 16] });
  const buhar = AZ ? '' : [0, 1, 2].map(i => `<path d="M${595 + i * 5} 176 q-4 -6 0 -12 q4 -6 0 -12" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="0"><animateTransform attributeName="transform" type="translate" values="0 4;0 -14" dur="2.6s" begin="${-i * .85}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;.45;0" dur="2.6s" begin="${-i * .85}s" repeatCount="indefinite"/></path>`).join('');
  const kalem = '<path d="M88 141 L101 121" stroke="#FFC94D" stroke-width="4.5" stroke-linecap="round"/><path d="M99.5 123 L104 116" stroke="#2D2A4A" stroke-width="2.4" stroke-linecap="round"/><path d="M86 143.5 L88.5 139.5" stroke="#FF9EC4" stroke-width="4.5" stroke-linecap="round"/>';
  const sayfa = (a) => `M454 200 L${a[0]} ${a[1]} L${a[2]} 208 L454 208 Z`;
  return `<defs>
      <linearGradient id="ms-g-oda" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#241C3A"/><stop offset="1" stop-color="#43345E"/></linearGradient>
      <linearGradient id="ms-g-pen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2B2A6B"/><stop offset=".55" stop-color="#8A5BA8"/><stop offset="1" stop-color="#FF9E6E"/></linearGradient>
      <radialGradient id="ms-g-isik"><stop offset="0" stop-color="#FFD68C" stop-opacity=".55"/><stop offset="1" stop-color="#FFD68C" stop-opacity="0"/></radialGradient>
      <linearGradient id="ms-g-koni" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE3A3" stop-opacity=".55"/><stop offset="1" stop-color="#FFE3A3" stop-opacity=".08"/></linearGradient>
      <radialGradient id="ms-g-vin" cx=".5" cy=".55" r=".75"><stop offset=".55" stop-color="#0B0716" stop-opacity="0"/><stop offset="1" stop-color="#0B0716" stop-opacity=".6"/></radialGradient>
      <clipPath id="ms-cam"><rect x="310" y="24" width="280" height="134"/></clipPath>
    </defs>
    <rect width="900" height="240" fill="url(#ms-g-oda)"/>
    <circle cx="340" cy="150" r="150" fill="url(#ms-g-isik)">${op('.85;1;.8;.95;.85', '4s', '0;.3;.5;.8;1')}</circle>
    <g><rect x="40" y="66" width="120" height="74" rx="6" fill="#FFF6E6" transform="rotate(-3 100 103)"/><text x="100" y="98" text-anchor="middle" transform="rotate(-3 100 103)" font-size="17" font-weight="900" font-family="Nunito, sans-serif" fill="#6C5CE7">a² + b² = c²</text><text x="100" y="122" text-anchor="middle" transform="rotate(-3 100 103)" font-size="12" font-weight="800" font-family="Nunito, sans-serif" fill="#FF7A59">π ≈ 3,14</text></g>
    <g transform="translate(212 52)"><circle r="21" fill="#FFF6E6" stroke="#6B4A35" stroke-width="4"/>${[0, 90, 180, 270].map(d => `<rect x="-1" y="-17" width="2" height="4" fill="#6B4A35" transform="rotate(${d})"/>`).join('')}
      <path d="M0 0 V-10" stroke="#2D2A4A" stroke-width="2.6" stroke-linecap="round">${rot('0;360', '120s')}</path><path d="M0 0 V-15" stroke="#FF5E3A" stroke-width="1.6" stroke-linecap="round">${rot('0;360', '10s')}</path><circle r="2" fill="#2D2A4A"/></g>
    <g><rect x="300" y="14" width="300" height="154" rx="4" fill="#6B4A35"/><rect x="310" y="24" width="280" height="134" fill="url(#ms-g-pen)"/>
      <g clip-path="url(#ms-cam)">${yildiz}<circle cx="532" cy="150" r="40" fill="#FFB36B" opacity=".35"/><circle cx="532" cy="150" r="22" fill="#FFC98A"/>
        <path d="M352 52 a13 13 0 1 0 12 -16 a10 10 0 1 1 -12 16 Z" fill="#FFF3C4"/>
        ${bulut(420, 72, .7, '#C98FB8', 50)}${sehir}
        ${an('<g><circle r="1.6" fill="#FF6B6B"><animate attributeName="opacity" values="1;0;1" dur="1s" repeatCount="indefinite"/></circle><animateTransform attributeName="transform" type="translate" values="300 44;600 34" dur="26s" repeatCount="indefinite"/></g>')}</g>
      <rect x="447" y="24" width="6" height="134" fill="#6B4A35"/><rect x="310" y="88" width="280" height="6" fill="#6B4A35"/>
      <rect x="288" y="166" width="324" height="9" rx="3" fill="#7C573E"/></g>
    <path d="M248 8 H652" stroke="#2D2A4A" stroke-width="4" stroke-linecap="round"/>
    <g>${rot('-1 290 8;1.2 290 8;-1 290 8', '7s')}<path d="M262 8 H320 Q314 60 322 110 Q312 150 326 190 H258 Q268 150 260 110 Q268 60 262 8 Z" fill="#8E5BB0"/><path d="M280 10 Q276 100 282 188 M300 10 Q296 100 304 188" stroke="#7A4A9C" stroke-width="3" fill="none"/></g>
    <g>${rot('1 610 8;-1.2 610 8;1 610 8', '7.5s')}<path d="M580 8 H638 Q632 60 640 110 Q630 150 642 190 H574 Q586 150 578 110 Q586 60 580 8 Z" fill="#8E5BB0"/><path d="M598 10 Q594 100 600 188 M618 10 Q614 100 622 188" stroke="#7A4A9C" stroke-width="3" fill="none"/></g>
    <g><rect x="700" y="82" width="150" height="6" rx="2" fill="#7C573E"/>${[[708, '#FF7A59', 30], [720, '#4FA3F7', 34], [733, '#FFC94D', 28], [744, '#2BB58F', 32]].map(([x, c, h]) => `<rect x="${x}" y="${82 - h}" width="11" height="${h}" rx="1.5" fill="${c}"/>`).join('')}
      <path d="M800 82 L796 64 H824 L820 82 Z" fill="#D9714E"/><path d="M810 64 Q800 44 790 48 M810 64 Q812 40 822 38 M810 64 Q824 50 832 54" stroke="#4FAE6A" stroke-width="4" fill="none" stroke-linecap="round"/></g>
    ${kisi(sen, 452, 239, { h: 150, poz: { sol: -16, sag: kol(18, '16;22;17;21;16', '1.3s'), sagElde: kalem }, govde: rot('-1.2;1.2;-1.2', '6s') })}
    <path d="M196 198 H708 L726 212 H178 Z" fill="#A0704C"/><path d="M196 198 H708" stroke="#C48E63" stroke-width="2"/>
    <rect x="178" y="212" width="548" height="28" fill="#7A5136"/><rect x="380" y="218" width="144" height="14" rx="3" fill="#6B4630"/><circle cx="452" cy="225" r="2.4" fill="#C48E63"/>
    <g><path d="M400 199 L452 200 L452 209 L392 208 Z" fill="#FFFDF5" stroke="#E2D9C6"/><path d="M454 200 L506 199 L514 208 L454 209 Z" fill="#FFFDF5" stroke="#E2D9C6"/>
      ${[202, 205].map(y => `<path d="M404 ${y} H446 M460 ${y} H504" stroke="#C9C2E0" stroke-width="1"/>`).join('')}
      ${AZ ? '' : `<path d="${sayfa([506, 199, 514])}" fill="#FFF9EA" stroke="#E2D9C6"><animate attributeName="d" values="${sayfa([506, 199, 514])};${sayfa([506, 199, 514])};${sayfa([470, 184, 476])};${sayfa([440, 186, 436])};${sayfa([402, 199, 394])};${sayfa([402, 199, 394])}" keyTimes="0;.86;.9;.93;.96;1" dur="11s" repeatCount="indefinite"/></path>`}</g>
    <g><rect x="222" y="178" width="16" height="22" rx="3" fill="#4FA3F7"/><path d="M226 178 L223 162 M231 178 L232 160 M235 178 L239 164" stroke="#FFC94D" stroke-width="3" stroke-linecap="round"/></g>
    <g><rect x="640" y="188" width="56" height="9" rx="2" fill="#2BB58F"/><rect x="644" y="179" width="50" height="9" rx="2" fill="#FF7A59"/><rect x="638" y="170" width="54" height="9" rx="2" fill="#6C5CE7"/></g>
    <g><rect x="586" y="178" width="22" height="21" rx="4" fill="#FF7A59"/><path d="M608 183 q8 0 8 6 q0 6 -8 6" fill="none" stroke="#FF7A59" stroke-width="3"/><ellipse cx="597" cy="179" rx="9" ry="2" fill="#7A4A2A"/>${buhar}</g>
    <path d="M300 140 L344 140 L520 212 L236 212 Z" fill="url(#ms-g-koni)">${op('.9;1;.85;1;.9', '3.5s', '0;.25;.5;.8;1')}</path>
    <g><ellipse cx="268" cy="199" rx="24" ry="5" fill="#2D2A4A"/><path d="M268 197 L286 150 L318 126" fill="none" stroke="#2D2A4A" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="286" cy="150" r="4" fill="#4A4568"/>
      <g transform="translate(322 130) rotate(24)"><path d="M-17 -9 L17 -9 L24 11 L-24 11 Z" fill="#FFC94D"/><ellipse cx="0" cy="11" rx="24" ry="4.5" fill="#FFF3C4"/></g></g>
    ${toz}
    <rect width="900" height="240" fill="url(#ms-g-vin)"/>`;
}

export function calismaOdasiHtml({ avatarKey, giris = true }) {
  injectStyles();
  const sen = ozelMi(avatarKey) ? avatarKey : kodlaAvatar(TEMEL);
  return `<button type="button" data-open-avatar class="ms${giris && !AZ ? ' ms-giris' : ''}" aria-label="Akşam çalışma odası: masanda ders çalışıyorsun. Avatarını değiştirmek için tıkla">
    <span class="ms-kam" aria-hidden="true" style="background:#241C3A"><svg viewBox="0 0 900 240" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">${oda(sen)}</svg></span>
    <span class="ms-perde" aria-hidden="true"></span><span class="ms-serit ust" aria-hidden="true"></span><span class="ms-serit alt" aria-hidden="true"></span>
    <span class="ms-baslik" aria-hidden="true"><b>Ders zamanı</b><span>Odaklan</span></span>
  </button>`;
}

const SAHNE = { kis, sonbahar, yaz, ilkbahar };
const GOK = { kis: '#BCD7FF', sonbahar: '#B6C0D4', yaz: '#86CEFF', ilkbahar: '#C8E8FF' };
const BASLIK = {
  kis: ['Kış', 'Karda bir gün'], sonbahar: ['Sonbahar', 'Okul dönüşü'],
  yaz: ['Yaz', 'Maç zamanı'], ilkbahar: ['İlkbahar', 'Bahçede oyun'],
};

export function mevsimSahnesiHtml({ avatarKey, tema = 'ilkbahar', giris = false }) {
  injectStyles();
  const t = SAHNE[tema] ? tema : 'ilkbahar';
  const sen = ozelMi(avatarKey) ? avatarKey : kodlaAvatar(TEMEL);
  const [bas, alt] = BASLIK[t];
  return `<button type="button" data-open-avatar class="ms${giris && !AZ ? ' ms-giris' : ''}" aria-label="${bas} sahnesi: sen ve arkadaşların. Avatarını değiştirmek için tıkla">
    <span class="ms-kam" aria-hidden="true" style="background:${GOK[t]}"><svg viewBox="0 0 900 240" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">${SAHNE[t](sen)}</svg></span>
    <span class="ms-perde" aria-hidden="true"></span><span class="ms-serit ust" aria-hidden="true"></span><span class="ms-serit alt" aria-hidden="true"></span>
    <span class="ms-baslik" aria-hidden="true"><b>${bas}</b><span>${alt}</span></span>
  </button>`;
}
