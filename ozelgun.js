// Takvimde önemli günler: her güne küçük, hareketli bir çizim.
// Çizimler (0,0) merkezli, yaklaşık 64 birimlik kutuya sığar; SVG içinde <g> olarak ya da ozelSvgHtml ile tek başına kullanılır.
// Dini bayramlar ay takvimine bağlı olduğu için Diyanet'in açıkladığı tarihlerle elle girilir (yıl ekledikçe güncelleyin).

const DINI = {
  // [ay(1-12), gün, gün sayısı]
  2026: { ramazan: [3, 20, 3], kurban: [5, 27, 4] },
  2027: { ramazan: [3, 9, 3], kurban: [5, 16, 4] },
  2028: { ramazan: [2, 26, 3], kurban: [5, 4, 4] },
};
const nthSunday = (y, m, n) => { const d = new Date(y, m, 1); while (d.getDay() !== 0) d.setDate(d.getDate() + 1); d.setDate(d.getDate() + 7 * (n - 1)); return d.getDate(); };

// Tarihe göre özel gün: { key, ad, kisa, mesaj } ya da null
export function ozelGun(date) {
  const y = date.getFullYear(), m = date.getMonth() + 1, g = date.getDate();
  const F = (key, ad, kisa, mesaj) => ({ key, ad, kisa, mesaj });
  const dn = DINI[y];
  let arife = null;
  if (dn) {
    for (const [tip, [am, ag, n]] of Object.entries(dn)) {
      const bas = new Date(y, am - 1, ag), fark = Math.round((new Date(y, m - 1, g) - bas) / 864e5);
      if (fark >= 0 && fark < n) return tip === 'ramazan'
        ? F('ramazan', `Ramazan Bayramı ${fark + 1}. gün`, 'Ramazan B.', 'Ramazan Bayramınız mübarek olsun! Bol şekerli, bol neşeli bir bayram dileriz.')
        : F('kurban', `Kurban Bayramı ${fark + 1}. gün`, 'Kurban B.', 'Kurban Bayramınız mübarek olsun! Sevdiklerinizle güzel bir bayram geçirin.');
      if (fark === -1) arife = F(tip === 'ramazan' ? 'ramazan' : 'kurban', `${tip === 'ramazan' ? 'Ramazan' : 'Kurban'} Bayramı arifesi`, 'Arife', 'Yarın bayram! Şimdiden iyi bayramlar.');
    }
  }
  const k = `${m}-${g}`;
  const yil = n => y - n;
  switch (k) {
    case '1-1': return F('yilbasi', 'Yılbaşı', 'Yılbaşı', `Mutlu yıllar! ${y} sana bol başarı getirsin.`);
    case '3-8': return F('kadin', 'Dünya Kadınlar Günü', 'Kadınlar G.', 'Tüm kadınların Dünya Kadınlar Günü kutlu olsun!');
    case '3-12': return F('istiklal', 'İstiklal Marşı\'nın Kabulü', 'İstiklal M.', `İstiklal Marşı'nın kabulünün ${yil(1921)}. yılı. Mehmet Akif Ersoy'u saygıyla anıyoruz.`);
    case '3-14': return F('pi', 'Pi Günü', 'Pi Günü', 'π = 3,14159... Matematiğin en ünlü sayısının günü kutlu olsun!');
    case '3-18': return F('canakkale', 'Çanakkale Zaferi', 'Çanakkale', `Çanakkale Zaferi'nin ${yil(1915)}. yılında şehitlerimizi rahmetle anıyoruz.`);
    case '4-23': return F('cocuk', '23 Nisan Ulusal Egemenlik ve Çocuk Bayramı', '23 Nisan', `Ulusal Egemenlik ve Çocuk Bayramı'nın ${yil(1920)}. yılı kutlu olsun!`);
    case '5-19': return F('genclik', '19 Mayıs Atatürk\'ü Anma, Gençlik ve Spor Bayramı', '19 Mayıs', `19 Mayıs Gençlik ve Spor Bayramı'nın ${yil(1919)}. yılı kutlu olsun!`);
    case '7-15': return F('demokrasi', 'Demokrasi ve Millî Birlik Günü', '15 Temmuz', '15 Temmuz şehitlerimizi rahmetle anıyoruz.');
    case '8-30': return F('zafer', '30 Ağustos Zafer Bayramı', 'Zafer B.', `Zafer Bayramı'nın ${yil(1922)}. yılı kutlu olsun!`);
    case '10-29': return F('cumhuriyet', '29 Ekim Cumhuriyet Bayramı', 'Cumhuriyet B.', `Cumhuriyetimizin ${yil(1923)}. yılı kutlu olsun!`);
    case '11-10': return F('ataturk', '10 Kasım Atatürk\'ü Anma Günü', '10 Kasım', `Ulu Önder Mustafa Kemal Atatürk'ü ebediyete intikalinin ${yil(1938)}. yılında saygı, sevgi ve özlemle anıyoruz.`);
    case '11-24': return F('ogretmen', 'Öğretmenler Günü', 'Öğretmenler G.', 'Tüm öğretmenlerimizin Öğretmenler Günü kutlu olsun!');
    case '12-31': return F('yilbasi', 'Yılbaşı gecesi', 'Yılbaşı', 'Yeni yıla sayılı saatler kaldı!');
  }
  if (m === 5 && g === nthSunday(y, 4, 2)) return F('anne', 'Anneler Günü', 'Anneler G.', 'Tüm annelerin Anneler Günü kutlu olsun!');
  if (m === 6 && g === nthSunday(y, 5, 3)) return F('baba', 'Babalar Günü', 'Babalar G.', 'Tüm babaların Babalar Günü kutlu olsun!');
  return arife;
}

// ------------------------------------------------------------------
// ÇİZİMLER
// ------------------------------------------------------------------
const ATATURK_IMG = 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a8/Ataturk1930s.jpg/250px-Ataturk1930s.jpg'; // kamu malı (Wikimedia Commons)
const RED = '#E30A17';
let uid = 0;

function star(cx, cy, r, fill) {
  let d = '';
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .4 : r; d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * rr).toFixed(2)} ${(cy + Math.sin(a) * rr).toFixed(2)}`; }
  return `<path d="${d}Z" fill="${fill}"/>`;
}
// Dalgalanan Türk bayrağı (direk solda)
function bayrak(x = 0, y = 0, s = 1) {
  const d1 = 'M-20 -22 Q-8 -27 4 -22 T28 -22 L28 8 Q16 3 4 8 T-20 8 Z';
  const d2 = 'M-20 -22 Q-8 -17 4 -22 T28 -22 L28 8 Q16 13 4 8 T-20 8 Z';
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <rect x="-24" y="-28" width="4" height="58" rx="2" fill="#8A8FB5"/><circle cx="-22" cy="-29" r="3.4" fill="#FFC94D"/>
    <path d="${d1}" fill="${RED}"><animate attributeName="d" values="${d1};${d2};${d1}" dur="1.8s" repeatCount="indefinite"/></path>
    <g><animateTransform attributeName="transform" type="translate" values="0 0;0 1.6;0 0" dur="1.8s" repeatCount="indefinite"/>
      <circle cx="-3" cy="-7" r="8" fill="#fff"/><circle cx="-1" cy="-7" r="6.4" fill="${RED}"/>${star(7.5, -7, 4, '#fff')}</g>
    <path d="${d1}" fill="url(#ozShine)" opacity=".5"><animate attributeName="d" values="${d1};${d2};${d1}" dur="1.8s" repeatCount="indefinite"/></path>
  </g>`;
}
function burst(x, y, c, delay) {
  return `<g transform="translate(${x} ${y})">${Array.from({ length: 8 }, (_, i) => {
    const a = i * Math.PI / 4;
    return `<line x1="${(Math.cos(a) * 3).toFixed(1)}" y1="${(Math.sin(a) * 3).toFixed(1)}" x2="${(Math.cos(a) * 9).toFixed(1)}" y2="${(Math.sin(a) * 9).toFixed(1)}" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`;
  }).join('')}<animateTransform attributeName="transform" type="scale" additive="sum" values="0;1.1;1" keyTimes="0;.5;1" dur="1.6s" begin="${delay}s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;1;0" dur="1.6s" begin="${delay}s" repeatCount="indefinite"/></g>`;
}
const bob = (dur = 2, amp = 3) => `<animateTransform attributeName="transform" type="translate" additive="sum" values="0 0;0 -${amp};0 0" dur="${dur}s" repeatCount="indefinite"/>`;
const swing = (deg = 8, dur = 2, ox = 0, oy = 0) => `<animateTransform attributeName="transform" type="rotate" additive="sum" values="-${deg} ${ox} ${oy};${deg} ${ox} ${oy};-${deg} ${ox} ${oy}" dur="${dur}s" repeatCount="indefinite"/>`;

const CIZ = {
  cumhuriyet: () => `${bayrak(0, 2, 1)}${burst(-20, -24, '#FFC94D', 0)}${burst(24, -26, '#FF7EB3', .6)}${burst(26, 20, '#4DB5F0', 1.1)}`,
  demokrasi: () => bayrak(0, 2, 1),
  zafer: () => `${bayrak(2, -2, .85)}<g fill="#3CA24A">${[0, 1, 2, 3, 4].map(i => `<ellipse cx="${-22 + i * 4}" cy="${26 - i * 5}" rx="4.5" ry="2.2" transform="rotate(${-40 + i * 6} ${-22 + i * 4} ${26 - i * 5})"/>`).join('')}${[0, 1, 2, 3, 4].map(i => `<ellipse cx="${22 - i * 4}" cy="${26 - i * 5}" rx="4.5" ry="2.2" transform="rotate(${40 - i * 6} ${22 - i * 4} ${26 - i * 5})"/>`).join('')}</g>`,
  canakkale: () => `${bayrak(-2, -4, .8)}<g transform="translate(16 18)"><g>${swing(6, 2.6, 0, 8)}${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-6" rx="5" ry="6.5" fill="#E4573E" transform="rotate(${a})"/>`).join('')}<circle r="3.4" fill="#2D2A4A"/></g></g><text x="-8" y="30" text-anchor="middle" font-size="10" font-weight="900" fill="#2D2A4A">1915</text>`,
  istiklal: () => `<g transform="translate(0 6)"><path d="M-26 -14 Q-13 -20 0 -14 Q13 -20 26 -14 L26 16 Q13 10 0 16 Q-13 10 -26 16Z" fill="#fff" stroke="#C9C3E3" stroke-width="2"/><path d="M0 -14 V16" stroke="#C9C3E3" stroke-width="2"/>${[-6, 0, 6].map(y => `<path d="M-21 ${y} h16 M5 ${y} h16" stroke="#B5AFD3" stroke-width="2" stroke-linecap="round"/>`).join('')}</g>${bayrak(6, -16, .5)}`,
  genclik: () => `${bayrak(-6, -2, .75)}<g transform="translate(18 10)"><path d="M-4 0 L4 0 L2 22 L-2 22Z" fill="#8A5A3C"/><rect x="-6" y="-3" width="12" height="5" rx="2" fill="#FFC94D"/><path d="M0 -24 Q10 -12 5 -4 Q0 0 -5 -4 Q-9 -12 0 -24Z" fill="#FF8A4C">${swing(6, .6, 0, -3)}</path><path d="M0 -15 Q5 -8 2 -5 Q0 -3 -2 -5 Q-4 -9 0 -15Z" fill="#FFE27A">${swing(8, .5, 0, -3)}</path></g>`,
  ataturk: (id) => `<defs><clipPath id="ozAt${id}"><circle r="25"/></clipPath><filter id="ozGr${id}"><feColorMatrix type="saturate" values="0"/></filter></defs>
    <circle r="28" fill="#fff"/><circle r="27" fill="none" stroke="#2D2A4A" stroke-width="2.5"/>
    <image href="${ATATURK_IMG}" x="-26" y="-30" width="52" height="66" clip-path="url(#ozAt${id})" filter="url(#ozGr${id})" preserveAspectRatio="xMidYMin slice"/>
    <g transform="translate(19 19)"><path d="M-6 -8 L0 0 L6 -8 M0 0 L-5 12 M0 0 L5 12" stroke="#1E1E2E" stroke-width="4.5" stroke-linecap="round" fill="none"/></g>`,
  yilbasi: () => `<g>${bob(2.4, 2)}<path d="M-20 10 Q-14 -22 10 -24 Q22 -22 24 -6 L18 -6 Q14 -14 6 -10 Q10 -2 18 10Z" fill="#E4573E"/><path d="M-20 10 Q-14 -22 10 -24" stroke="#fff" stroke-width="2" opacity=".35" fill="none"/><rect x="-24" y="6" width="44" height="11" rx="5.5" fill="#fff"/><circle cx="22" cy="-4" r="6" fill="#fff"/></g>${[[-24, -20, 0], [26, -24, .8], [-28, 22, 1.4], [28, 18, .4]].map(([x, y, d]) => `<g transform="translate(${x} ${y})"><path d="M0 -4 V4 M-3.5 -2 L3.5 2 M-3.5 2 L3.5 -2" stroke="#9FD4FF" stroke-width="1.6" stroke-linecap="round"/><animateTransform attributeName="transform" type="translate" additive="sum" values="0 -4;0 6;0 -4" dur="3s" begin="${d}s" repeatCount="indefinite"/></g>`).join('')}`,
  ramazan: () => `<path d="M-6 -26 A18 18 0 1 0 14 4 A14 14 0 1 1 -6 -26Z" fill="#FFC94D"/>${star(14, -16, 5, '#FFC94D')}
    <g transform="translate(18 -2)"><g>${swing(10, 2.2, 0, -10)}<path d="M0 -10 V-2" stroke="#8A6A4E" stroke-width="1.6"/><path d="M-6 -2 h12 l2 4 q0 10 -8 12 q-8 -2 -8 -12z" fill="#6C5CE7"/><rect x="-4" y="3" width="8" height="8" rx="2" fill="#FFE27A"><animate attributeName="opacity" values="1;.55;1" dur="1.4s" repeatCount="indefinite"/></rect></g></g>
    <g transform="translate(-14 20)"><g>${bob(1.8, 2)}<path d="M-12 0 l5 -4 v8z M12 0 l-5 -4 v8z" fill="#FF7EB3"/><ellipse rx="8" ry="5.5" fill="#FF7EB3"/><path d="M-4 -4 l3 8 M2 -4 l3 8" stroke="#fff" stroke-width="1.4" opacity=".7"/></g></g>`,
  kurban: () => `<g>${bob(2, 2)}<g fill="#fff" stroke="#E3DEF0" stroke-width="1.5">${[[-12, 0], [-4, -6], [6, -6], [12, 2], [2, 6], [-8, 8]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9"/>`).join('')}</g><g fill="#3A3F63"><rect x="-11" y="12" width="4" height="12" rx="2"/><rect x="6" y="12" width="4" height="12" rx="2"/></g><ellipse cx="20" cy="-6" rx="8" ry="9" fill="#3A3F63"/><ellipse cx="14" cy="-12" rx="5" ry="2.6" fill="#3A3F63" transform="rotate(-30 14 -12)"/><circle cx="22" cy="-8" r="1.6" fill="#fff"/><path d="M18 -16 q-4 -6 2 -8" stroke="#E3DEF0" stroke-width="2.4" fill="none"/></g><path d="M-28 26 h56" stroke="#9BD27E" stroke-width="3" stroke-linecap="round"/>`,
  cocuk: () => [['#E30A17', -14, 0, 2.2], ['#fff', 2, -6, 2.6], ['#FFC94D', 16, 2, 2]].map(([c, x, y, d]) => `<g transform="translate(${x} ${y})"><g>${bob(d, 4)}<path d="M0 12 Q-3 20 1 30" stroke="#8B88A6" stroke-width="1.2" fill="none"/><ellipse rx="10" ry="12" fill="${c}" stroke="${c === '#fff' ? '#E3DEF0' : 'none'}" stroke-width="1.5"/><path d="M-2 12 h4 l-2 3z" fill="${c === '#fff' ? '#E3DEF0' : c}"/><ellipse cx="-4" cy="-5" rx="2.4" ry="4" fill="#fff" opacity=".5"/></g></g>`).join('') + `<g transform="translate(2 -6) scale(.45)"><circle cx="-3" cy="-1" r="8" fill="${RED}"/><circle cx="-1" cy="-1" r="6.4" fill="#fff"/></g>`,
  ogretmen: () => `<g>${bob(2.2, 2)}<path d="M0 -12 Q-14 -20 -20 -6 Q-24 10 -10 20 Q-4 24 0 20 Q4 24 10 20 Q24 10 20 -6 Q14 -20 0 -12Z" fill="#E4573E"/><path d="M-12 -6 Q-14 2 -10 8" stroke="#fff" stroke-width="2.6" opacity=".45" fill="none" stroke-linecap="round"/><path d="M0 -12 Q2 -20 6 -24" stroke="#6E4630" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M4 -18 Q14 -26 18 -16 Q10 -12 4 -18Z" fill="#3CA24A"/></g><g transform="translate(20 18)"><path d="M0 4 C-8 -2 -6 -8 -2 -8 C0 -8 0 -6 0 -6 C0 -6 0 -8 2 -8 C6 -8 8 -2 0 4Z" fill="#FF7EB3">${bob(1.2, 2)}</path></g>`,
  pi: () => `<circle r="25" fill="#EFECFF"/><circle r="25" fill="none" stroke="#6C5CE7" stroke-width="3" stroke-dasharray="6 5">${'<animateTransform attributeName="transform" type="rotate" values="0;360" dur="8s" repeatCount="indefinite"/>'}</circle><text y="10" text-anchor="middle" font-family="Georgia, serif" font-size="32" font-weight="700" fill="#4433B8">π</text>`,
  kadin: () => `<path d="M0 26 Q-2 6 0 -2" stroke="#3CA24A" stroke-width="3" fill="none"/><path d="M0 14 Q-12 8 -14 -2 Q-4 2 0 10Z" fill="#3CA24A"/><g>${swing(5, 2.4, 0, 0)}<path d="M0 -2 Q-12 -6 -11 -22 Q-6 -16 -3 -18 Q0 -28 3 -18 Q6 -16 11 -22 Q12 -6 0 -2Z" fill="#E4573E"/><path d="M0 -4 Q-5 -8 -3 -18" stroke="#fff" stroke-width="1.6" opacity=".4" fill="none"/></g>`,
  anne: () => `<g>${bob(1.6, 2)}<path d="M0 18 C-24 2 -18 -20 -6 -20 C-2 -20 0 -16 0 -16 C0 -16 2 -20 6 -20 C18 -20 24 2 0 18Z" fill="#FF7EB3"/><path d="M-10 -12 Q-14 -6 -10 0" stroke="#fff" stroke-width="2.4" opacity=".5" fill="none" stroke-linecap="round"/></g>${CIZ_MINI_FLOWER(18, 18)}`,
  baba: () => `<g>${bob(1.8, 2)}<path d="M-6 -24 h12 l-2 6 h-8z" fill="#2D2A4A"/><path d="M-4 -18 h8 l6 30 l-10 12 l-10 -12z" fill="#4DB5F0"/><path d="M-6 -6 l12 4 M-8 4 l15 4" stroke="#fff" stroke-width="2" opacity=".55"/></g><g transform="translate(20 16)"><path d="M0 4 C-8 -2 -6 -8 -2 -8 C0 -8 0 -6 0 -6 C0 -6 0 -8 2 -8 C6 -8 8 -2 0 4Z" fill="#E4573E"/></g>`,
};
function CIZ_MINI_FLOWER(x, y) {
  return `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-5" rx="3.5" ry="5" fill="#FFC94D" transform="rotate(${a})"/>`).join('')}<circle r="2.8" fill="#E4573E"/></g>`;
}

// SVG içine konacak grup (merkez 0,0; s ölçeği)
export function ozelSvg(key, s = 1) {
  const f = CIZ[key];
  if (!f) return '';
  const id = ++uid;
  return `<g class="oz-art" transform="scale(${s})">${f(id)}</g>`;
}
// Tek başına (HTML içinde) kullanılacak SVG
export function ozelSvgHtml(key, px = 40) {
  return `<svg viewBox="-32 -32 64 64" width="${px}" height="${px}" aria-hidden="true" style="overflow:visible;display:block">${OZ_DEFS}${ozelSvg(key)}</svg>`;
}
// Sayfada bir kez: bayrak parlaklığı
export const OZ_DEFS = `<defs><linearGradient id="ozShine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity=".35"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient></defs>`;
// Yılbaşında gün dairesinin üstüne oturan Noel şapkası (daire yarıçapı r)
export function noelSapkasi(r) {
  return `<g transform="translate(${r * .15} ${-r * .72}) rotate(14)"><path d="M${-r * .95} 0 Q${-r * .6} ${-r * 1.5} ${r * .5} ${-r * 1.55} Q${r * 1.2} ${-r * 1.4} ${r * 1.25} ${-r * .55} L${r * .85} ${-r * .6} Q${r * .7} ${-r * 1} ${r * .3} ${-r * .8} Q${r * .5} ${-r * .3} ${r * .9} 0Z" fill="#E4573E"/><rect x="${-r * 1.1}" y="${-r * .22}" width="${r * 2.15}" height="${r * .5}" rx="${r * .25}" fill="#fff"/><circle cx="${r * 1.2}" cy="${-r * .5}" r="${r * .3}" fill="#fff"/></g>`;
}
