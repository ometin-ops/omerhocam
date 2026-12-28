// Öğrenci avatarları.
// Eski hayvan avatarları: Microsoft Fluent Emoji 3D seti (MIT lisansı) — eski kayıtlar için hâlâ çizilir.
// Yeni avatarlar: öğrencinin kendi tasarladığı karakter (aşağıda, "c:" ile başlayan anahtarlar)
// https://github.com/microsoft/fluentui-emoji

const BASE = 'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets';

// key: kayıtta tutulan değer, name: ekranda görünen ad, folder: setteki klasör adı
export const AVATARS = [
  ['tilki', 'Tilki', 'Fox'],
  ['panda', 'Panda', 'Panda'],
  ['baykus', 'Baykuş', 'Owl'],
  ['aslan', 'Aslan', 'Lion'],
  ['kaplan', 'Kaplan', 'Tiger face'],
  ['kedi', 'Kedi', 'Cat face'],
  ['kopek', 'Köpek', 'Dog face'],
  ['ayi', 'Ayı', 'Bear'],
  ['kutup-ayisi', 'Kutup Ayısı', 'Polar bear'],
  ['koala', 'Koala', 'Koala'],
  ['tavsan', 'Tavşan', 'Rabbit face'],
  ['penguen', 'Penguen', 'Penguin'],
  ['kurbaga', 'Kurbağa', 'Frog'],
  ['maymun', 'Maymun', 'Monkey face'],
  ['unicorn', 'Unicorn', 'Unicorn'],
  ['ejderha', 'Ejderha', 'Dragon face'],
  ['hamster', 'Hamster', 'Hamster'],
  ['kurt', 'Kurt', 'Wolf'],
  ['kirpi', 'Kirpi', 'Hedgehog'],
  ['tembel-hayvan', 'Tembel Hayvan', 'Sloth'],
  ['civciv', 'Civciv', 'Hatching chick'],
  ['papagan', 'Papağan', 'Parrot'],
  ['yunus', 'Yunus', 'Dolphin'],
  ['balina', 'Balina', 'Spouting whale'],
  ['ahtapot', 'Ahtapot', 'Octopus'],
  ['kaplumbaga', 'Kaplumbağa', 'Turtle'],
  ['kelebek', 'Kelebek', 'Butterfly'],
  ['robot', 'Robot', 'Robot'],
  ['uzayli', 'Uzaylı', 'Alien'],
].map(([key, name, folder]) => ({
  key,
  name,
  url: `${BASE}/${encodeURIComponent(folder)}/3D/${folder.toLowerCase().replace(/ /g, '_')}_3d.png`,
}));

const BY_KEY = Object.fromEntries(AVATARS.map(a => [a.key, a]));
BY_KEY[['ra', 'kun'].join('')] = BY_KEY.tilki;   // kaldırılan eski avatarı seçmiş olanlar tilki görünür

// ---------------------------------------------------------------------------
// KİŞİSEL AVATAR: öğrencinin kendi tasarladığı karakter (SVG, dosya indirmeden çizilir)
// Kayıt: "c:" + her seçenek için bir karakter (36'lık taban). Örn. "c:0213040120"
// ---------------------------------------------------------------------------
export const SECENEK = {
  cinsiyet: [{ ad: 'Erkek' }, { ad: 'Kız' }],
  ten: ['#FDDCC4', '#F6C9A4', '#E8AE84', '#C98A5E', '#9C6440', '#6E4329'],
  sacStil: [
    ['Kısa', 'Kirpi', 'Yandan ayrık', 'Kıvırcık', 'Uzun', 'Kazınmış'],
    ['Uzun düz', 'At kuyruğu', 'Topuz', 'İki kuyruk', 'Kısa küt', 'Kıvırcık'],
  ],
  sacRenk: ['#2B2222', '#4A3020', '#7A4A2A', '#B5652E', '#E3B65A', '#D9D4CF', '#6C5CE7', '#FF7EB6', '#4FB3F0'],
  goz: ['#5A3A22', '#8A6A2E', '#3E8E5A', '#3A7BD5', '#2B2B33'],
  gozluk: ['Yok', 'Yuvarlak', 'Kare', 'Güneş gözlüğü', 'Renkli çerçeve'],
  kiyafet: ['Tişört', 'Kapüşonlu', 'Gömlek', 'Çizgili kazak'],
  kiyafetRenk: ['#6C5CE7', '#FF7A59', '#2BB58F', '#4FA3F7', '#FFC94D', '#FF6B9A', '#2D2A4A', '#F4F2FA', '#E5484D', '#8BC34A'],
  arka: ['#E9E3FF', '#FFE3D6', '#D9F5EC', '#DDEEFF', '#FFF2C7', '#FFE0EC', '#E6E4EE', '#C9F0FF', '#B8ACFF', '#FFB8A3'],
  ifade: ['Gülümseme', 'Kahkaha', 'Şaşkın', 'Göz kırpma'],
  // Aksesuarlar seviye atladıkça açılır (sv: gereken seviye)
  aksesuar: [
    { ad: 'Yok', sv: 1 }, { ad: 'Kep', sv: 2 }, { ad: 'Bere', sv: 3 }, { ad: 'Kulaklık', sv: 4 },
    { ad: 'Fiyonk', sv: 5 }, { ad: 'Çiçek tacı', sv: 6 }, { ad: 'Sihirbaz şapkası', sv: 8 }, { ad: 'Taç', sv: 10 },
  ],
};
export const ALANLAR = ['cinsiyet', 'ten', 'sacStil', 'sacRenk', 'goz', 'gozluk', 'kiyafet', 'kiyafetRenk', 'arka', 'ifade', 'aksesuar'];
const boyut = a => a === 'sacStil' ? 6 : SECENEK[a].length;
export const ozelMi = key => typeof key === 'string' && key.startsWith('c:');
export function cozAvatar(key) {
  const k = ozelMi(key) ? key.slice(2) : '';
  const o = {};
  ALANLAR.forEach((a, i) => { const n = parseInt(k[i] || '0', 36); o[a] = Number.isFinite(n) && n >= 0 && n < boyut(a) ? n : 0; });
  return o;
}
export const kodlaAvatar = o => 'c:' + ALANLAR.map(a => Math.max(0, Math.min(boyut(a) - 1, o[a] | 0)).toString(36)).join('');
export function rastgeleAvatar(sabit = {}) {
  const o = {};
  ALANLAR.forEach(a => { o[a] = Math.floor(Math.random() * boyut(a)); });
  return { ...o, ...sabit };
}

// Renk koyulaştır / açıklaştır (f < 0 koyu, f > 0 açık)
function ton(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const t = f < 0 ? 0 : 255, p = Math.abs(f);
  r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

function sacCiz(o, renk, katman) {
  const k = ton(renk, -.22), parl = ton(renk, .28);
  const P = (d, f = renk) => `<path d="${d}" fill="${f}"/>`;
  const C = (x, y, r, f = renk) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  const isik = d => `<path d="${d}" fill="none" stroke="${parl}" stroke-width="2.2" stroke-linecap="round" opacity=".55"/>`;
  const kiz = o.cinsiyet === 1, st = o.sacStil;
  if (katman === 'arka') {
    if (!kiz) return st === 4 ? P('M35 50 C35 33 47 26 60 26 C73 26 85 33 85 50 L86 86 Q80 90 74 86 L46 86 Q40 90 34 86 Z', k) : '';
    if (st === 0) return P('M33 58 C31 34 45 25 60 25 C75 25 89 34 87 58 L89 100 Q74 106 60 101 Q46 106 31 100 Z', k);
    if (st === 1) return P('M80 38 C99 40 101 64 93 84 C91 74 87 64 79 56 Z', k) + `<circle cx="81" cy="40" r="3.6" fill="#FF6B9A"/>`;
    if (st === 2) return C(60, 24, 11, k) + C(56, 21, 4, ton(renk, .1));
    if (st === 3) return `<ellipse cx="29" cy="70" rx="8" ry="13" fill="${k}"/><ellipse cx="91" cy="70" rx="8" ry="13" fill="${k}"/>` + C(34, 57, 3.2, '#FF6B9A') + C(86, 57, 3.2, '#FF6B9A');
    if (st === 4) return P('M34 56 C32 33 46 26 60 26 C74 26 88 33 86 56 L87 82 Q80 86 74 82 L46 82 Q40 86 33 82 Z', k);
    if (st === 5) return [[34, 50, 10], [30, 64, 10], [33, 79, 10], [38, 92, 9], [86, 50, 10], [90, 64, 10], [87, 79, 10], [82, 92, 9], [46, 32, 11], [60, 28, 11], [74, 32, 11]].map(([x, y, r]) => C(x, y, r, k)).join('');
    return '';
  }
  // ön katman
  if (!kiz) {
    if (st === 0) return P('M36.5 58 C35 40 45 30 60 30 C75 30 85 40 83.5 58 C82 49 79 45 75 43 C70 47 58 48 49 44 C44 47 40 51 36.5 58 Z') + isik('M50 35 Q58 32 66 34');
    if (st === 1) return P('M37 57 C36 46 40 38 44 35 L45 26 L51 32 L55 23 L60 31 L65 23 L69 32 L75 26 L76 35 C80 38 84 46 83 57 C81 49 77 44 72 42 C64 45 55 45 48 42 C43 44 39 49 37 57 Z') + isik('M52 36 Q60 34 68 36');
    if (st === 2) return P('M36.5 59 C34 40 46 29 61 29 C77 29 86 40 83.5 58 C82 50 80 46 77 44 C69 41 57 43 47 49 C43 51 39 54 36.5 59 Z') + isik('M58 33 Q68 32 76 38');
    if (st === 3) return [[39, 52, 6], [41, 43, 7], [48, 36, 7.5], [57, 32, 7.5], [66, 32, 7.5], [74, 36, 7.5], [80, 43, 7], [82, 52, 6], [53, 40, 6], [63, 39, 6], [72, 42, 5]].map(([x, y, r]) => C(x, y, r)).join('') + C(55, 33, 2.4, parl) + C(70, 35, 2, parl);
    if (st === 4) return P('M36 60 C34 38 46 29 60 29 C74 29 86 38 84 60 C83 50 78 44 72 41 C66 43 63 40 60 36 C57 40 54 43 48 41 C42 44 37 50 36 60 Z') + P('M36 52 Q33 70 37 86 L42 86 Q39 70 41 55 Z') + P('M84 52 Q87 70 83 86 L78 86 Q81 70 79 55 Z') + isik('M64 33 Q72 34 78 40');
    if (st === 5) return `<path d="M37 55 C36 40 46 31.5 60 31.5 C74 31.5 84 40 83 55 C80 46 72 41 60 41 C48 41 40 46 37 55Z" fill="${renk}" opacity=".88"/>`;
  }
  if (st === 0) return P('M36.5 60 C35 40 45 30 60 30 C75 30 85 40 83.5 60 C82 51 79 47 76 45 C71 49 64 50 60 46 C56 50 49 49 44 45 C41 47 38 52 36.5 60 Z') + P('M36 52 Q32 74 35 96 L41 96 Q38 74 41 55 Z') + P('M84 52 Q88 74 85 96 L79 96 Q82 74 79 55 Z') + isik('M48 35 Q56 32 64 33');
  if (st === 1 || st === 2) return P('M36.5 58 C35 39 46 30 60 30 C74 30 85 39 83.5 58 C82 50 79 46 75 44 C68 43 61 41 56 37 C52 41 45 44 41 47 C39 50 37 54 36.5 58 Z') + isik('M50 34 Q58 32 66 34');
  if (st === 3) return P('M36.5 59 C35 40 45 30 60 30 C75 30 85 40 83.5 59 C82 50 79 45 74 43 C68 44 63 41 60 36 C57 41 52 44 46 43 C41 45 38 51 36.5 59 Z') + isik('M64 34 Q71 35 76 40');
  if (st === 4) return P('M37 56 C36 37 46 30 60 30 C74 30 84 37 83 56 L82 47 Q60 42 38 47 Z') + P('M36 50 Q33 66 36 80 L41 80 Q38 66 40 53 Z') + P('M84 50 Q87 66 84 80 L79 80 Q82 66 80 53 Z') + isik('M48 34 Q58 31 68 34');
  if (st === 5) return [[39, 52, 6.5], [41, 42, 7.5], [49, 35, 8], [59, 31, 8], [69, 32, 8], [77, 38, 7.5], [81, 48, 6.5], [37, 62, 5], [83, 60, 5]].map(([x, y, r]) => C(x, y, r)).join('') + C(52, 33, 2.4, parl) + C(70, 33, 2, parl);
  return '';
}

// Sahnelerde kol pozu: spec sayı (sabit açı, derece) ya da { a, v:'a;b;c', dur, kt, begin } (omuz etrafında dönen animasyon)
function kolCiz(taraf, spec, renk, ten, elde = '') {
  const sx = taraf === 'sol' ? 37 : 83, d = taraf === 'sol' ? -6 : 6;
  const a = typeof spec === 'number' ? spec : (spec?.a ?? 0);
  const anim = spec && typeof spec === 'object' && spec.v
    ? `<animateTransform attributeName="transform" type="rotate" values="${spec.v.split(';').map(x => `${x} ${sx} 97`).join(';')}" dur="${spec.dur || '1s'}" begin="${spec.begin || '0s'}"${spec.kt ? ` keyTimes="${spec.kt}"` : ''} repeatCount="indefinite"/>` : '';
  return `<g transform="rotate(${a} ${sx} 97)"><path d="M${sx} 97 Q${sx + d} 116 ${sx + d} 134" fill="none" stroke="${renk}" stroke-width="10.5" stroke-linecap="round"/><circle cx="${sx + d}" cy="139" r="5.4" fill="${ten}"/>${elde}${anim}</g>`;
}

function kiyafetCiz(o, ten, tamBoy = false, poz = null) {
  const r = SECENEK.kiyafetRenk[o.kiyafetRenk];
  const k = ton(r, -.2), a = ton(r, .35);
  let s = '';
  let govde = 'M16 120 C17 100 33 90 60 90 C87 90 103 100 104 120 Z';
  if (tamBoy) {
    // bacaklar, ayakkabılar, kollar (biri el sallıyor)
    const pant = '#3E4A7A';
    s += `<path d="M36 146 L37.5 181 L58 181 L59.5 158 L60.5 158 L62 181 L82.5 181 L84 146 Z" fill="${pant}"/><path d="M60 158 L60 178" stroke="${ton(pant, -.25)}" stroke-width="1.2"/>`;
    s += `<path d="M35 181 H59 Q60 190 54 190 H38 Q33 190 35 181 Z M61 181 H85 Q87 190 82 190 H66 Q60 190 61 181 Z" fill="#2D2A4A"/><path d="M36 187.5 H58 M62 187.5 H84" stroke="#fff" stroke-width="1.6" opacity=".8"/>`;
    if (poz) s += kolCiz('sol', poz.sol ?? 8, r, ten, poz.solElde) + kolCiz('sag', poz.sag ?? -8, r, ten, poz.sagElde);
    else {
      s += `<path d="M37 97 Q27 113 28.5 135" fill="none" stroke="${r}" stroke-width="10.5" stroke-linecap="round"/><circle cx="28.8" cy="140" r="5.4" fill="${ten}"/>`;
      s += `<path d="M83 97 Q96 91 99 73" fill="none" stroke="${r}" stroke-width="10.5" stroke-linecap="round"/><circle cx="99.6" cy="67.5" r="5.8" fill="${ten}"/><path d="M96.6 63.5 L95.6 60.2 M99.6 62 L99.6 58.6 M102.6 63.5 L103.6 60.2" stroke="${ten}" stroke-width="2.4" stroke-linecap="round"/>`;
    }
    govde = 'M33 103 C33 93 44 89.5 60 89.5 C76 89.5 87 93 87 103 L86 150 Q60 156 34 150 Z';
  }
  s += `<path d="${govde}" fill="${r}"/>`;
  if (o.kiyafet === 3) s += `<clipPath id="gv"><path d="${govde}"/></clipPath><g clip-path="url(#gv)" fill="${a}">${[101, 112, 123, 134, 145].map(y => `<rect x="0" y="${y}" width="120" height="5"/>`).join('')}</g>`;
  if (!tamBoy) s += `<path d="M33 106 Q36 113 34 120 M87 106 Q84 113 86 120" fill="none" stroke="${k}" stroke-width="1.6" opacity=".55" stroke-linecap="round"/>`;
  else s += `<path d="M38 146 Q60 151 82 146" fill="none" stroke="${k}" stroke-width="2.4" opacity=".6"/>`;
  // boyun
  s += `<path d="M51 74 L51 92 Q60 98 69 92 L69 74 Z" fill="${ten}"/><path d="M51 80 Q60 86 69 80 L69 76 L51 76 Z" fill="#000" opacity=".1"/>`;
  if (o.kiyafet === 0 || o.kiyafet === 3) s += `<path d="M48.5 90.5 Q60 101 71.5 90.5" fill="none" stroke="${k}" stroke-width="3" stroke-linecap="round"/>`;
  if (o.kiyafet === 1) s += `<path d="M38 97 Q44 86 60 86 Q76 86 82 97 Q72 92 60 104 Q48 92 38 97 Z" fill="${k}"/><path d="M55 101 L54 113 M65 101 L66 113" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".85"/><circle cx="54" cy="114" r="1.4" fill="#fff"/><circle cx="66" cy="114" r="1.4" fill="#fff"/>`;
  if (o.kiyafet === 2) s += `<path d="M60 99 L60 120" stroke="${k}" stroke-width="1.4"/><circle cx="60" cy="106" r="1.2" fill="${k}"/><circle cx="60" cy="113" r="1.2" fill="${k}"/><path d="M50 89 L60 99 L55 104 L45 93 Z M70 89 L60 99 L65 104 L75 93 Z" fill="#fff" stroke="${ton('#ffffff', -.12)}" stroke-width=".8"/>`;
  return s;
}

function yuzCiz(o, tenR) {
  const goz = SECENEK.goz[o.goz], kas = ton(SECENEK.sacRenk[o.sacRenk], -.15), kiz = o.cinsiyet === 1;
  const g = (x, kirp) => kirp
    ? `<path d="M${x - 4} 60.5 Q${x} 57 ${x + 4} 60.5" fill="none" stroke="#2D2A4A" stroke-width="1.8" stroke-linecap="round"/>`
    : `<ellipse cx="${x}" cy="60" rx="4" ry="4.6" fill="#fff"/><circle cx="${x}" cy="60.6" r="2.9" fill="${goz}"/><circle cx="${x}" cy="60.8" r="1.5" fill="#1D1A2B"/><circle cx="${x + 1}" cy="59.3" r=".9" fill="#fff"/>`;
  let s = g(51, false) + g(69, o.ifade === 3);
  if (kiz) s += `<path d="M47.2 57.2 L45 55.6 M48.4 56.2 L47 54.2 M72.8 57.2 L75 55.6 M71.6 56.2 L73 54.2" stroke="#2D2A4A" stroke-width="1.1" stroke-linecap="round"/>`;
  s += `<path d="M46.5 52.5 Q51 50 55.5 52 M64.5 52 Q69 50 73.5 52.5" fill="none" stroke="${kas}" stroke-width="${kiz ? 1.6 : 2.2}" stroke-linecap="round"/>`;
  s += `<path d="M58.6 63.2 Q60.3 66 62 63.6" fill="none" stroke="${ton(tenR, -.25)}" stroke-width="1.5" stroke-linecap="round"/>`;
  s += `<ellipse cx="45.5" cy="67.5" rx="3.6" ry="2.2" fill="#FF8A8A" opacity=".35"/><ellipse cx="74.5" cy="67.5" rx="3.6" ry="2.2" fill="#FF8A8A" opacity=".35"/>`;
  const dud = kiz ? '#B8434F' : '#8A3B3B';
  if (o.ifade === 0 || o.ifade === 3) s += `<path d="M53.5 70.5 Q60 76.5 66.5 70.5" fill="none" stroke="${dud}" stroke-width="2" stroke-linecap="round"/>`;
  if (o.ifade === 1) s += `<path d="M52.5 69.5 Q60 81 67.5 69.5 Z" fill="${dud}"/><path d="M53.8 70.2 Q60 72.6 66.2 70.2 L65.6 71.6 Q60 73.8 54.4 71.6 Z" fill="#fff"/><path d="M56 76.2 Q60 73.6 64 76.2 Q60 78.4 56 76.2 Z" fill="#FF8A9A"/>`;
  if (o.ifade === 2) s += `<ellipse cx="60" cy="72.5" rx="2.6" ry="3.3" fill="${dud}"/>`;
  return s;
}

function gozlukCiz(o) {
  const c = '#2D2A4A';
  const kol = `<path d="M44.6 59 L38 57.2 M75.4 59 L82 57.2" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`;
  if (o.gozluk === 1) return kol + `<circle cx="51" cy="60" r="6.3" fill="#fff" fill-opacity=".12" stroke="${c}" stroke-width="1.8"/><circle cx="69" cy="60" r="6.3" fill="#fff" fill-opacity=".12" stroke="${c}" stroke-width="1.8"/><path d="M57.3 59.6 Q60 57.8 62.7 59.6" fill="none" stroke="${c}" stroke-width="1.6"/>`;
  if (o.gozluk === 2) return kol + `<rect x="44.3" y="54.6" width="13.4" height="11" rx="3" fill="#fff" fill-opacity=".12" stroke="${c}" stroke-width="1.9"/><rect x="62.3" y="54.6" width="13.4" height="11" rx="3" fill="#fff" fill-opacity=".12" stroke="${c}" stroke-width="1.9"/><path d="M57.7 59 Q60 57.6 62.3 59" fill="none" stroke="${c}" stroke-width="1.7"/>`;
  if (o.gozluk === 3) return kol + `<path d="M43.8 55 H57.6 V60.5 Q57.6 66.4 51 66.4 Q43.8 66.4 43.8 60 Z M62.4 55 H76.2 V60 Q76.2 66.4 69 66.4 Q62.4 66.4 62.4 60.5 Z" fill="#1F1C33" stroke="${c}" stroke-width="1.4"/><path d="M57.6 57 Q60 55.6 62.4 57" fill="none" stroke="${c}" stroke-width="1.8"/><path d="M46.5 57.5 L50 57.5 M65 57.5 L68.5 57.5" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".45"/>`;
  if (o.gozluk === 4) return kol.replace(new RegExp(c, 'g'), '#E5484D') + `<rect x="44" y="54.4" width="14" height="11.4" rx="5" fill="#fff" fill-opacity=".12" stroke="#E5484D" stroke-width="2.6"/><rect x="62" y="54.4" width="14" height="11.4" rx="5" fill="#fff" fill-opacity=".12" stroke="#E5484D" stroke-width="2.6"/><path d="M58 59 Q60 57.4 62 59" fill="none" stroke="#E5484D" stroke-width="2.2"/>`;
  return '';
}

function aksesuarCiz(o) {
  const r = SECENEK.kiyafetRenk[o.kiyafetRenk], k = ton(r, -.22), a = ton(r, .5);
  switch (o.aksesuar) {
    case 1: return `<path d="M36 46 C36 30 47 25 60 25 C73 25 84 30 84 46 Z" fill="${r}"/><path d="M60 25.5 V45" stroke="${k}" stroke-width="1.2" opacity=".6"/><path d="M35 45.5 Q62 39 93 47 Q90 52 81 50.5 Q60 46.5 36 50.5 Z" fill="${k}"/><circle cx="60" cy="25.8" r="2.2" fill="${k}"/>`;
    case 2: return `<path d="M35 47 C34 29 46 22 60 22 C74 22 86 29 85 47 Z" fill="${r}"/>${[42, 48, 54, 60, 66, 72, 78].map(x => `<path d="M${x} ${x === 60 ? 23 : 26} V43" stroke="${k}" stroke-width="1.1" opacity=".45"/>`).join('')}<rect x="33" y="42" width="54" height="9" rx="4.5" fill="${a}"/><rect x="33" y="42" width="54" height="9" rx="4.5" fill="none" stroke="${k}" stroke-width="1" opacity=".35"/><circle cx="60" cy="19" r="6.2" fill="${a}"/><circle cx="58" cy="17.2" r="2" fill="#fff" opacity=".6"/>`;
    case 3: return `<path d="M34.5 58 C33 28 87 28 85.5 58" fill="none" stroke="#2D2A4A" stroke-width="4.2" stroke-linecap="round"/><rect x="29" y="51" width="10" height="18" rx="4.5" fill="${r}"/><rect x="81" y="51" width="10" height="18" rx="4.5" fill="${r}"/><rect x="31.5" y="54" width="5" height="12" rx="2.5" fill="${k}"/><rect x="83.5" y="54" width="5" height="12" rx="2.5" fill="${k}"/>`;
    case 4: return `<g transform="translate(77 37) rotate(18)"><path d="M0 0 L-11 -7 Q-13 0 -11 7 Z M0 0 L11 -7 Q13 0 11 7 Z" fill="#FF6B9A"/><path d="M0 0 L-11 -7 Q-13 0 -11 7 Z M0 0 L11 -7 Q13 0 11 7 Z" fill="none" stroke="#E0457A" stroke-width="1"/><circle r="3.4" fill="#E0457A"/></g>`;
    case 5: return [[38, 44, '#FF8FB8'], [44, 36.5, '#FFD166'], [52, 31.5, '#B8ACFF'], [60, 30, '#FF8FB8'], [68, 31.5, '#7ED9B8'], [76, 36.5, '#FFD166'], [82, 44, '#B8ACFF']].map(([x, y, c]) => `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map(d => `<circle cx="${(Math.cos(d * Math.PI / 180) * 2.6).toFixed(2)}" cy="${(Math.sin(d * Math.PI / 180) * 2.6).toFixed(2)}" r="2.3" fill="${c}"/>`).join('')}<circle r="1.6" fill="#FFF3C4"/></g>`).join('') + `<path d="M36 47 Q60 24 84 47" fill="none" stroke="#5DBB8A" stroke-width="1.4" opacity=".7"/>`;
    case 6: return `<path d="M39 41 L58 4 Q60 1 62 4 L81 41 Z" fill="#5B4BD6"/><path d="M39 41 L58 4 Q60 1 62 4 L81 41 Z" fill="none" stroke="#3F32A8" stroke-width="1"/><path d="M53 18 l1.2 2.6 2.8.3 -2.1 1.9 .6 2.8 -2.5 -1.4 -2.5 1.4 .6 -2.8 -2.1 -1.9 2.8 -.3z M66 29 l.9 1.9 2 .2 -1.5 1.4 .4 2 -1.8 -1 -1.8 1 .4 -2 -1.5 -1.4 2 -.2z" fill="#FFD166"/><ellipse cx="60" cy="42" rx="28" ry="5.5" fill="#3F32A8"/>`;
    case 7: return `<path d="M41 41 L39.5 24 L49.5 32 L60 18.5 L70.5 32 L80.5 24 L79 41 Z" fill="#FFC93C" stroke="#E0A100" stroke-width="1.2" stroke-linejoin="round"/><rect x="40.5" y="38" width="39" height="5" rx="2" fill="#E0A100"/><circle cx="60" cy="30" r="2.6" fill="#E5484D"/><circle cx="49.5" cy="35" r="1.8" fill="#4FA3F7"/><circle cx="70.5" cy="35" r="1.8" fill="#2BB58F"/><circle cx="39.5" cy="24" r="2" fill="#FFE08A"/><circle cx="60" cy="18.5" r="2" fill="#FFE08A"/><circle cx="80.5" cy="24" r="2" fill="#FFE08A"/>`;
    default: return '';
  }
}

// Avatarın SVG metni. arkaplan=false: şeffaf zemin; tamBoy=true: baştan ayağa 
export function avatarSvg(key, { arkaplan = true, tamBoy = false, poz = null, ek = '' } = {}) {
  const o = cozAvatar(key);
  const tenR = SECENEK.ten[o.ten], sac = SECENEK.sacRenk[o.sacRenk];
  const zemin = arkaplan ? `<rect width="120" height="200" fill="${SECENEK.arka[o.arka]}"/><circle cx="96" cy="22" r="20" fill="#fff" opacity=".28"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${tamBoy ? '8 2 106 190' : '6 10 108 108'}">${zemin}`
    + sacCiz(o, sac, 'arka')
    + kiyafetCiz(o, tenR, tamBoy, tamBoy ? poz : null)
    + `<circle cx="37" cy="61" r="5.5" fill="${tenR}"/><circle cx="83" cy="61" r="5.5" fill="${tenR}"/><circle cx="37.5" cy="61" r="2.6" fill="${ton(tenR, -.12)}"/><circle cx="82.5" cy="61" r="2.6" fill="${ton(tenR, -.12)}"/>`
    + `<ellipse cx="60" cy="57" rx="23" ry="25" fill="${tenR}"/>`
    + sacCiz(o, sac, 'on')
    + aksesuarCiz(o)
    + yuzCiz(o, tenR)
    + gozlukCiz(o)
    + ek
    + '</svg>';
}
const svgUrlCache = new Map();
function ozelUrl(key, arkaplan = true, tamBoy = false) {
  const c = key + (arkaplan ? '' : '|t') + (tamBoy ? '|b' : '');
  if (!svgUrlCache.has(c)) svgUrlCache.set(c, 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(avatarSvg(key, { arkaplan, tamBoy })));
  return svgUrlCache.get(c);
}

export function avatarUrl(key, { arkaplan = true, tamBoy = false } = {}) {
  if (ozelMi(key)) return ozelUrl(key, arkaplan, tamBoy);
  return BY_KEY[key]?.url || null;
}

export function avatarName(key) {
  if (ozelMi(key)) return 'Avatarın';
  return BY_KEY[key]?.name || '';
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Avatar ya da (seçilmemişse) ismin baş harfi. sizeCls ör. "w-11 h-11 text-lg"
export function avatarHtml(key, name, sizeCls = 'w-11 h-11 text-lg', extra = '') {
  if (ozelMi(key)) {
    return `<span class="${sizeCls} ${extra} rounded-2xl flex items-center justify-center shrink-0 overflow-hidden"><img src="${ozelUrl(key)}" alt="${esc(name || 'Öğrenci')} avatarı" class="w-full h-full block"></span>`;
  }
  const url = avatarUrl(key);
  if (url) {
    return `<span class="${sizeCls} ${extra} rounded-2xl bg-gradient-to-br from-[#efe9ff] to-[#d9ccff] flex items-center justify-center shrink-0 overflow-hidden"><img src="${esc(url)}" alt="${esc(avatarName(key))} avatarı" class="w-[88%] h-[88%] object-contain drop-shadow-sm" loading="lazy"></span>`;
  }
  const initial = (String(name || '?').trim().charAt(0) || '?').toLocaleUpperCase('tr-TR');
  return `<span class="${sizeCls} ${extra} rounded-2xl bg-[#2D2A4A] text-[#FFC94D] flex items-center justify-center font-black shrink-0">${esc(initial)}</span>`;
}
