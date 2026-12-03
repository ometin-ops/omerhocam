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
  const blur = s => `filter="url(#ms-bl${s})"`;
  // Pencere dışı: yıldızlar, şehir, ay
  const yildiz = Array.from({ length: 20 }, () => `<circle cx="${f(334 + r() * 232)}" cy="${f(28 + r() * 58)}" r="${f(.5 + r() * 1)}" fill="#fff">${op('.15;1;.15', `${f(2 + r() * 4)}s`, '0;.5;1', `${f(-r() * 4)}s`)}</circle>`).join('');
  const uzak = [[334, 104], [350, 96], [368, 110], [384, 90], [404, 106], [424, 98], [446, 112], [470, 94], [492, 104], [512, 92], [534, 108], [552, 100]];
  const uzakSehir = `<path d="M330 150 ${uzak.map(([x, y], i) => `L${x} ${y} L${uzak[i + 1] ? uzak[i + 1][0] : 570} ${y}`).join(' ')} L570 150 Z" fill="#4B3A80" opacity=".85"/>`;
  const yakin = [[330, 122, 22], [356, 108, 18], [378, 128, 26], [408, 116, 16], [428, 132, 24], [456, 112, 20], [480, 126, 28], [512, 104, 16], [532, 124, 22], [556, 114, 18]];
  const pencereler = yakin.flatMap(([x, y, w]) => Array.from({ length: 5 }, () => [f(x + 3 + Math.floor(r() * ((w - 6) / 5)) * 5), f(y + 5 + Math.floor(r() * ((148 - y) / 6)) * 6)]));
  const yakinSehir = yakin.map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${150 - y}" fill="#221A45"/>`).join('')
    + `<rect x="512" y="80" width="2" height="24" fill="#221A45"/><circle cx="513" cy="80" r="1.8" fill="#FF5A5A">${op('1;.1;1', '1.4s', '0;.5;1')}</circle>`
    + pencereler.map(([x, y], i) => `<rect x="${x}" y="${y}" width="3" height="3.5" rx=".5" fill="${i % 3 ? '#FFD98A' : '#FFC07A'}" opacity="${f(.55 + r() * .45)}">${i % 6 === 0 ? op('1;1;.1;1', `${f(5 + r() * 6)}s`, '0;.55;.65;1', `${f(-r() * 6)}s`) : ''}</rect>`).join('');
  const kayan = an(`<g opacity="0"><path d="M0 0 L-26 9" stroke="url(#ms-g-kay)" stroke-width="1.6" stroke-linecap="round"/><animateTransform attributeName="transform" type="translate" values="560 30;470 61" keyTimes="0;1" dur="9s" begin="2s" repeatCount="indefinite" calcMode="spline" keySplines=".2 .6 .4 1"/><animate attributeName="opacity" values="0;1;0;0" keyTimes="0;.03;.09;1" dur="9s" begin="2s" repeatCount="indefinite"/></g>`);
  // Pencere üstü ışık zinciri
  const P0 = [322, 18], P1 = [450, 46], P2 = [578, 18];
  const bez = t => [0, 1].map(k => (1 - t) ** 2 * P0[k] + 2 * (1 - t) * t * P1[k] + t * t * P2[k]);
  const ampul = Array.from({ length: 13 }, (_, i) => {
    const [x, y] = bez((i + .5) / 13), c = ['#FFD27A', '#FF9EC4', '#9EE6FF'][i % 3];
    return `<g transform="translate(${f(x)} ${f(y + 3)})"><circle r="7" fill="${c}" opacity=".35" ${blur(3)}>${op('.25;.6;.25', `${f(1.6 + (i % 4) * .5)}s`, '0;.5;1', `${-i * .3}s`)}</circle><path d="M-1 -3 h2 v1.5 h-2z" fill="#3A2E50"/><ellipse cy="1" rx="2.3" ry="3" fill="${c}"/></g>`;
  }).join('');
  // Perde (kıvrımlı, bağlı)
  const perde = ayna => `<g${ayna ? ' transform="translate(900 0) scale(-1 1)"' : ''}>${rot('-.8 318 10;.8 318 10;-.8 318 10', ayna ? '8s' : '7s')}
    <path d="M286 10 H352 Q348 62 328 104 Q346 140 352 184 H282 Q290 140 304 104 Q290 62 286 10 Z" fill="url(#ms-g-perde)"/>
    <path d="M286 10 H352 Q348 62 328 104 Q346 140 352 184 H282 Q290 140 304 104 Q290 62 286 10 Z" fill="url(#ms-g-perdeG)"/>
    <path d="M302 100 Q316 108 332 100 L333 108 Q316 116 301 108 Z" fill="#E2B04A"/><circle cx="317" cy="108" r="3" fill="#F6D27A"/></g>`;
  // Pano
  const pano = `<g transform="translate(0 20)"><rect x="176" y="38" width="112" height="84" rx="5" fill="#6E4A33"/><rect x="182" y="44" width="100" height="72" rx="2" fill="url(#ms-p-mantar)"/>
    <g transform="rotate(-5 202 62)"><rect x="189" y="50" width="28" height="26" fill="#FFE27A"/><path d="M193 58 h18 M193 64 h14 M193 70 h17" stroke="#C9A43A" stroke-width="1.4"/></g>
    <g transform="rotate(3 248 60)"><rect x="224" y="50" width="52" height="22" rx="1.5" fill="#fff"/><text x="250" y="65" text-anchor="middle" font-size="9" font-weight="900" font-family="Nunito, sans-serif" fill="#6C5CE7">a²+b²=c²</text></g>
    <g transform="rotate(-4 205 96)"><rect x="190" y="82" width="30" height="28" fill="#FF9EC4"/><path d="M194 90 l2 2 4 -4 M194 98 l2 2 4 -4 M194 106 l2 2 4 -4" stroke="#fff" stroke-width="1.6" fill="none"/><path d="M204 90 h11 M204 98 h9 M204 106 h11" stroke="#fff" stroke-width="1.4"/></g>
    <g transform="rotate(6 254 94)"><rect x="238" y="78" width="32" height="34" fill="#fff"/><rect x="241" y="81" width="26" height="22" fill="#8ED0F5"/><circle cx="262" cy="86" r="3" fill="#FFE27A"/><path d="M241 103 L250 92 L257 99 L262 94 L267 103 Z" fill="#4FAE6A"/><text x="254" y="110" text-anchor="middle" font-size="4.5" font-weight="800" font-family="Nunito, sans-serif" fill="#8A84A3">LGS 2027</text></g>
    ${[[203, 51, '#E5484D'], [250, 51, '#4FA3F7'], [205, 83, '#2BB58F'], [254, 79, '#FFC94D']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${c}"/><circle cx="${x - .8}" cy="${y - .8}" r=".9" fill="#fff" opacity=".7"/>`).join('')}</g>`;
  // Saat
  const saat = `<g transform="translate(658 70)"><circle r="23" fill="#0B0716" opacity=".25" transform="translate(2 3)" ${blur(2)}/><circle r="22" fill="#E9E3F6"/><circle r="18.5" fill="#FFFDF7"/>
    ${Array.from({ length: 12 }, (_, i) => `<rect x="-.8" y="-17" width="1.6" height="${i % 3 ? 2.4 : 4}" rx=".8" fill="#4A4568" transform="rotate(${i * 30})"/>`).join('')}
    <path d="M0 2 V-9" stroke="#2D2A4A" stroke-width="2.6" stroke-linecap="round" transform="rotate(-60)">${rot('-60;300', '720s')}</path>
    <path d="M0 2 V-14" stroke="#2D2A4A" stroke-width="1.8" stroke-linecap="round" transform="rotate(50)">${rot('50;410', '60s')}</path>
    <path d="M0 4 V-15" stroke="#FF5E3A" stroke-width=".9" stroke-linecap="round">${an('<animateTransform attributeName="transform" type="rotate" values="0;6;12;18;24;30;36;42;48;54;60;66;72;78;84;90;96;102;108;114;120;126;132;138;144;150;156;162;168;174;180;186;192;198;204;210;216;222;228;234;240;246;252;258;264;270;276;282;288;294;300;306;312;318;324;330;336;342;348;354" calcMode="discrete" dur="60s" repeatCount="indefinite"/>')}</path>
    <circle r="2.2" fill="#FF5E3A"/></g>`;
  // Raf
  const kitaplar = [[622, 30, 9, '#FF7A59'], [632, 34, 10, '#4FA3F7'], [643, 27, 8, '#FFC94D'], [652, 32, 11, '#2BB58F'], [664, 29, 9, '#B8ACFF']];
  const raf = `<g transform="translate(0 26)"><rect x="616" y="96" width="128" height="6" rx="2" fill="#7C573E"/><rect x="616" y="101" width="128" height="2" fill="#0B0716" opacity=".3"/>
    ${kitaplar.map(([x, h, w, c]) => `<rect x="${x}" y="${96 - h}" width="${w}" height="${h}" rx="1.5" fill="${c}"/><rect x="${x + 1.5}" y="${96 - h + 4}" width="${w - 3}" height="2" fill="#fff" opacity=".35"/><rect x="${x + 1.5}" y="${96 - 8}" width="${w - 3}" height="1.5" fill="#fff" opacity=".25"/>`).join('')}
    <rect x="676" y="70" width="9" height="27" rx="1.5" fill="#E5484D" transform="rotate(16 676 96)"/>
    <g transform="translate(704 96)"><path d="M-7 0 h14 l-2 -4 h-10 z" fill="#C98A2E"/><rect x="-1.5" y="-10" width="3" height="6" fill="#E9B640"/><path d="M-8 -22 h16 q0 12 -8 12 q-8 0 -8 -12 z" fill="#FFC93C"/><path d="M-8 -20 q-6 0 -5 5 q1 3 5 2 M8 -20 q6 0 5 5 q-1 3 -5 2" fill="none" stroke="#FFC93C" stroke-width="2"/><path d="M-4 -20 q0 6 3 8" stroke="#fff" stroke-width="1.4" opacity=".6" fill="none"/></g>
    <g transform="translate(730 96)"><path d="M-9 0 L-11 -15 H11 L9 0 Z" fill="#D9714E"/><rect x="-12" y="-17" width="24" height="4" rx="1.5" fill="#E58463"/>
      <g fill="#4FAE6A">${rot('-3 0 -16;3 0 -16;-3 0 -16', '6s')}<path d="M0 -16 Q-6 -34 -14 -30 Q-8 -22 0 -16 Z"/><path d="M0 -16 Q4 -38 12 -34 Q8 -24 0 -16 Z"/><path d="M2 -16 Q16 -22 18 -14 Q10 -12 2 -16 Z"/><path d="M8 -14 Q14 2 10 14 Q6 6 8 -14 Z" fill="#5DBB79"/><path d="M-6 -14 Q-14 0 -10 10 Q-4 2 -6 -14 Z" fill="#5DBB79"/></g></g></g>`;
  // Lamba (eklemli masa lambası)
  const lamba = `<g><ellipse cx="236" cy="201" rx="24" ry="5.5" fill="#15121F"/><ellipse cx="236" cy="199.5" rx="20" ry="3.6" fill="#3A3552"/>
    <path d="M236 198 L254 152" stroke="#4A4568" stroke-width="5" stroke-linecap="round"/><path d="M238 198 L256 152" stroke="#6E6894" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M254 152 L294 130" stroke="#4A4568" stroke-width="5" stroke-linecap="round"/><path d="M255 150 L295 128" stroke="#6E6894" stroke-width="1.4" stroke-linecap="round"/>
    <circle cx="254" cy="152" r="5" fill="#5A5578"/><circle cx="254" cy="152" r="2" fill="#8E88B5"/><circle cx="294" cy="130" r="4.5" fill="#5A5578"/>
    <g transform="translate(300 134) rotate(32)"><path d="M-7 -13 L9 -13 L24 10 L-20 10 Z" fill="url(#ms-g-sapka)"/><path d="M-5 -11 L1 -11 L-10 8 L-16 8 Z" fill="#fff" opacity=".25"/>
      <ellipse cx="2" cy="10" rx="22" ry="4.2" fill="#FFF6D6"/><ellipse cx="2" cy="10" rx="14" ry="3" fill="#fff"/></g>
    <circle cx="297" cy="144" r="16" fill="#FFF1C4" opacity=".7" ${blur(6)}>${op('.6;.8;.55;.75;.6', '3.5s', '0;.25;.5;.8;1')}</circle></g>`;
  // Masa üstü
  const kalem = '<path d="M88 141 L101 121" stroke="#FFC94D" stroke-width="4.5" stroke-linecap="round"/><path d="M99.5 123 L104 116" stroke="#2D2A4A" stroke-width="2.4" stroke-linecap="round"/><path d="M86 143.5 L88.5 139.5" stroke="#FF9EC4" stroke-width="4.5" stroke-linecap="round"/>';
  const sayfa = a => `M453 200 Q${f((453 + a[0]) / 2)} ${a[1] - 2} ${a[0]} ${a[1]} L${a[2]} 207.6 Q${f((453 + a[2]) / 2)} 205 453 207.6 Z`;
  const kitap = `<g><path d="M372 198.5 H532 L540 209.5 H364 Z" fill="#2F6E5B"/><path d="M372 198.5 H532" stroke="#4E9A82" stroke-width="1"/>
    ${[392, 412, 432, 472, 492, 512].map(x => `<path d="M${x} 199 L${x - 3} 209" stroke="#4E9A82" stroke-width=".5" opacity=".6"/>`).join('')}
    <path d="M398 207.8 Q424 205.5 451 208.6 L451 210 Q424 207.2 396 209.6 Z" fill="#C9BBA0"/>
    <path d="M451 200 Q426 197.5 401 199.6 L396 207.6 Q424 205 451 207.6 Z" fill="#FFFCF2" stroke="#E3D8C2" stroke-width=".6"/>
    <path d="M453 200 Q478 197.5 504 199.6 L510 207.6 Q480 205 453 207.6 Z" fill="#FFFCF2" stroke="#E3D8C2" stroke-width=".6"/>
    <path d="M452 200 V207.8" stroke="#CFC3AA" stroke-width="1.2"/>
    ${[201.8, 203.6, 205.4].map(y => `<path d="M${404 + (y - 201) * -.7} ${y} Q426 ${y - 1.6} 447 ${y + .2} M457 ${y + .2} Q478 ${y - 1.6} ${500 + (y - 201) * .7} ${y}" stroke="#B9B2D6" stroke-width=".55" fill="none"/>`).join('')}
    ${AZ ? '' : `<path d="${sayfa([504, 199.6, 510])}" fill="#FFF8E6" stroke="#E3D8C2" stroke-width=".6"><animate attributeName="d" values="${sayfa([504, 199.6, 510])};${sayfa([504, 199.6, 510])};${sayfa([478, 186, 482])};${sayfa([452, 182, 452])};${sayfa([424, 186, 420])};${sayfa([401, 199.6, 396])};${sayfa([401, 199.6, 396])}" keyTimes="0;.84;.87;.9;.93;.96;1" dur="12s" repeatCount="indefinite"/></path>`}</g>`;
  const fikir = AZ ? '' : ['π', 'x²', '√', '+', '∑', '%'].map((t, i) => `<text x="${430 + (i % 3) * 22}" y="196" text-anchor="middle" font-size="${10 + (i % 2) * 3}" font-weight="900" font-family="Nunito, sans-serif" fill="#FFE3A3" opacity="0">${t}<animateTransform attributeName="transform" type="translate" values="0 0;${(i % 2 ? 1 : -1) * 8} -46" dur="4.8s" begin="${f(i * 1.6)}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;.9;0" dur="4.8s" begin="${f(i * 1.6)}s" repeatCount="indefinite"/></text>`).join('');
  const buhar = AZ ? '' : [0, 1, 2].map(i => `<path d="M${605 + i * 5} 175 q-4 -6 0 -12 q4 -6 0 -12" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="0"><animateTransform attributeName="transform" type="translate" values="0 4;0 -14" dur="2.6s" begin="${-i * .85}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;.4;0" dur="2.6s" begin="${-i * .85}s" repeatCount="indefinite"/></path>`).join('');
  const toz = yagis(14, 31, () => '<circle r="1" fill="#FFE7B0" opacity=".8"/>', { alan: [270, 470], ust: 130, dy: 70, dx: 30, sure: [9, 16] });
  return `<defs>
      <filter id="ms-bl2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>
      <filter id="ms-bl3" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
      <filter id="ms-bl6" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
      <linearGradient id="ms-g-oda" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1E1838"/><stop offset="1" stop-color="#3A2D5E"/></linearGradient>
      <pattern id="ms-p-duvar" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M11 3 l3 8 -3 8 -3 -8z" fill="#fff" opacity=".035"/></pattern>
      <pattern id="ms-p-mantar" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="#C8955F"/><circle cx="2" cy="2" r=".8" fill="#A97845"/><circle cx="5.5" cy="5" r=".6" fill="#DDB07A"/></pattern>
      <linearGradient id="ms-g-pen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14143D"/><stop offset=".45" stop-color="#3B2E78"/><stop offset=".78" stop-color="#9A5296"/><stop offset="1" stop-color="#F28C68"/></linearGradient>
      <linearGradient id="ms-g-kay" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <linearGradient id="ms-g-cerceve" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7A5640"/><stop offset="1" stop-color="#4A3226"/></linearGradient>
      <linearGradient id="ms-g-perde" x1="0" y1="0" x2="14" y2="0" gradientUnits="userSpaceOnUse" spreadMethod="reflect"><stop offset="0" stop-color="#8B5DB8"/><stop offset="1" stop-color="#5D3B8C"/></linearGradient>
      <linearGradient id="ms-g-perdeG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B0716" stop-opacity=".35"/><stop offset=".5" stop-color="#0B0716" stop-opacity="0"/><stop offset="1" stop-color="#0B0716" stop-opacity=".3"/></linearGradient>
      <linearGradient id="ms-g-sapka" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFD866"/><stop offset="1" stop-color="#E39A2E"/></linearGradient>
      <radialGradient id="ms-g-isik"><stop offset="0" stop-color="#FFC978" stop-opacity=".5"/><stop offset=".5" stop-color="#FF9F5A" stop-opacity=".14"/><stop offset="1" stop-color="#FF9F5A" stop-opacity="0"/></radialGradient>
      <radialGradient id="ms-g-ay"><stop offset="0" stop-color="#BFD0FF" stop-opacity=".35"/><stop offset="1" stop-color="#BFD0FF" stop-opacity="0"/></radialGradient>
      <linearGradient id="ms-g-koni" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#FFE6AE" stop-opacity=".6"/><stop offset="1" stop-color="#FFE6AE" stop-opacity=".04"/></linearGradient>
      <radialGradient id="ms-g-havuz"><stop offset="0" stop-color="#FFE6AE" stop-opacity=".55"/><stop offset="1" stop-color="#FFE6AE" stop-opacity="0"/></radialGradient>
      <linearGradient id="ms-g-masa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9A6A45"/><stop offset="1" stop-color="#B98257"/></linearGradient>
      <linearGradient id="ms-g-masaon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#70462A"/><stop offset="1" stop-color="#4E301C"/></linearGradient>
      <linearGradient id="ms-g-kupa" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FF8F6B"/><stop offset="1" stop-color="#E0603E"/></linearGradient>
      <radialGradient id="ms-g-vin" cx=".5" cy=".5" r=".72"><stop offset=".55" stop-color="#07040F" stop-opacity="0"/><stop offset="1" stop-color="#07040F" stop-opacity=".62"/></radialGradient>
      <clipPath id="ms-cam"><rect x="334" y="26" width="232" height="124"/></clipPath>
    </defs>
    <rect width="900" height="240" fill="url(#ms-g-oda)"/><rect width="900" height="240" fill="url(#ms-p-duvar)"/>
    <circle cx="300" cy="140" r="190" fill="url(#ms-g-isik)">${op('.9;1;.85;.97;.9', '4s', '0;.3;.5;.8;1')}</circle>
    ${pano}${saat}${raf}
    <g><rect x="318" y="12" width="264" height="152" rx="6" fill="url(#ms-g-cerceve)"/><rect x="326" y="20" width="248" height="136" rx="2" fill="#2A1C14"/>
      <rect x="334" y="26" width="232" height="124" fill="url(#ms-g-pen)"/>
      <g clip-path="url(#ms-cam)">${yildiz}${kayan}
        <circle cx="392" cy="54" r="30" fill="url(#ms-g-ay)"/><circle cx="392" cy="54" r="11" fill="#FFF4D6"/><circle cx="388" cy="51" r="2.2" fill="#EFE2BC"/><circle cx="396" cy="58" r="1.6" fill="#EFE2BC"/>
        ${bulut(500, 70, .75, '#B66FA3', 46)}${bulut(370, 92, .55, '#C981A8', 38)}
        ${uzakSehir}${yakinSehir}
        <path d="M334 26 L380 26 L334 90 Z M398 26 L420 26 L334 140 L334 122 Z" fill="#fff" opacity=".05"/>
        <rect x="334" y="26" width="232" height="12" fill="#07040F" opacity=".25"/></g>
      <rect x="447" y="26" width="6" height="124" fill="url(#ms-g-cerceve)"/><rect x="334" y="85" width="232" height="6" fill="url(#ms-g-cerceve)"/>
      <rect x="312" y="160" width="276" height="9" rx="2.5" fill="#8A6247"/><rect x="312" y="160" width="276" height="2" rx="1" fill="#A97C5C"/><rect x="316" y="169" width="268" height="3" fill="#07040F" opacity=".3"/>
      <g transform="translate(556 160)"><path d="M-7 0 L-6 -9 H6 L7 0 Z" fill="#F4F2FA"/><path d="M0 -9 q-7 -5 -5 -12 q4 3 5 12 M0 -9 q6 -6 5 -13 q-5 4 -5 13 M0 -9 q-2 -8 1 -14 q3 6 -1 14" fill="#6BCB8B"/></g></g>
    <path d="M280 9 H620" stroke="#2A2340" stroke-width="3.5" stroke-linecap="round"/><circle cx="280" cy="9" r="4" fill="#E2B04A"/><circle cx="620" cy="9" r="4" fill="#E2B04A"/>
    <path d="M${P0[0]} ${P0[1]} Q${P1[0]} ${P1[1]} ${P2[0]} ${P2[1]}" fill="none" stroke="#2A2340" stroke-width="1.2"/>${ampul}
    ${perde(false)}${perde(true)}
    <ellipse cx="452" cy="128" rx="70" ry="60" fill="url(#ms-g-ay)" opacity=".7"/>
    <path d="M408 206 V146 Q408 120 434 120 H470 Q496 120 496 146 V206 Z" fill="#191430"/><path d="M412 204 V147 Q412 124 434 124 H470 Q492 124 492 147" fill="none" stroke="#3A2F5E" stroke-width="2"/>
    ${kisi(sen, 452, 241, { h: 160, poz: { sol: -16, sag: kol(18, '16;22;17;21;16', '1.3s'), sagElde: kalem }, govde: rot('-1;1;-1', '6s') })}
    <path d="M168 197 H732 L764 211 H136 Z" fill="url(#ms-g-masa)"/><path d="M168 197 H732" stroke="#D7A274" stroke-width="1.4"/>
    <rect x="136" y="211" width="628" height="29" fill="url(#ms-g-masaon)"/><rect x="136" y="211" width="628" height="2" fill="#C08B5F" opacity=".6"/>
    <rect x="392" y="218" width="120" height="15" rx="3" fill="#5E3A22"/><rect x="392" y="218" width="120" height="2" rx="1" fill="#7A5136"/><rect x="440" y="223" width="24" height="4" rx="2" fill="#C48E63"/>
    <ellipse cx="400" cy="204" rx="150" ry="12" fill="url(#ms-g-havuz)">${op('.85;1;.8;.95;.85', '3.5s', '0;.25;.5;.8;1')}</ellipse>
    ${kitap}
    <g><path d="M556 206 L548 202 L592 196 L600 200 Z" fill="#FFE27A"/><path d="M548 202 L556 206 L556 207.5 L548 203.5 Z" fill="#D9B54A"/></g>
    <g><rect x="320" y="181" width="15" height="19" rx="3" fill="#4FA3F7"/><rect x="320" y="181" width="4" height="19" rx="2" fill="#fff" opacity=".25"/><path d="M323 181 L320 165 M328 181 L329 162 M332 181 L336 166" stroke-width="2.6" stroke-linecap="round" stroke="#FFC94D"/><path d="M329 162 l0 -3" stroke="#2D2A4A" stroke-width="2.6" stroke-linecap="round"/><path d="M336 166 l1.5 -3" stroke="#E5484D" stroke-width="2.6" stroke-linecap="round"/></g>
    <g><rect x="642" y="188" width="60" height="10" rx="2" fill="#2BB58F"/><rect x="642" y="188" width="60" height="2.5" rx="1" fill="#fff" opacity=".3"/><rect x="646" y="178" width="54" height="10" rx="2" fill="#FF7A59"/><rect x="699" y="179" width="2" height="8" fill="#FFF3E6"/><rect x="640" y="168" width="56" height="10" rx="2" fill="#6C5CE7"/><rect x="694" y="169" width="2" height="8" fill="#F4F1FF"/></g>
    <g><ellipse cx="607" cy="199" rx="15" ry="3" fill="#07040F" opacity=".3"/><path d="M595 177 H619 V193 Q619 199 613 199 H601 Q595 199 595 193 Z" fill="url(#ms-g-kupa)"/><path d="M619 181 q9 0 9 7 q0 7 -9 7" fill="none" stroke="#E0603E" stroke-width="3"/><ellipse cx="607" cy="177.5" rx="12" ry="2.6" fill="#6E3B22"/><rect x="598" y="181" width="3" height="13" rx="1.5" fill="#fff" opacity=".3"/>${buhar}</g>
    <path d="M281 133 L318 153 L470 206 L232 206 Z" fill="url(#ms-g-koni)">${op('.85;1;.8;.95;.85', '3.5s', '0;.25;.5;.8;1')}</path>
    ${lamba}${toz}${fikir}
    <rect width="900" height="240" fill="url(#ms-g-vin)"/>`;
}

export function calismaOdasiHtml({ avatarKey, giris = true }) {
  injectStyles();
  const sen = ozelMi(avatarKey) ? avatarKey : kodlaAvatar(TEMEL);
  return `<button type="button" data-open-avatar class="ms${giris && !AZ ? ' ms-giris' : ''}" aria-label="Akşam çalışma odası: masanda ders çalışıyorsun. Avatarını değiştirmek için tıkla">
    <span class="ms-kam" aria-hidden="true" style="background:#1E1838"><svg viewBox="0 0 900 240" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">${oda(sen)}</svg></span>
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
