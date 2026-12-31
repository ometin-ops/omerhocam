// Yıldız Puan (YP) ve seviye.
// Öğrenci sitede yaptığı her iş için YP kazanır; her iş (anahtar) yalnızca bir kez sayılır.
//   import { ypKazan, ypDinle, seviye, YP_KURALLAR } from './puan.js';
//   ypKazan('vt:' + videoId, 20, 'Dersi bitirdin');
//
// Firestore: puanlar/{e-posta} = { yp: sayı, k: { anahtar: kazanılan YP }, guncel }   (sadece öğrencinin kendisi okur)
//            liderlik/{auth uid} = { ad: "Caner Y.", avatar, grade, yp }              (öğrenciler okur; ilk 20 listesi)
// Kurallar her yazımda yeni bir anahtar eklenmesini, en fazla 50 YP artışı ve liderlik puanının
// gerçek puanla aynı olmasını ister (bkz. firestore.rules).
// Gizlilik: liderlikte sadece ad + soyadın baş harfi, avatar ve sınıf durur (e-posta / telefon asla).
import { auth, db } from './firebase-config.js';
import { doc, getDoc, setDoc, onSnapshot, runTransaction, collection, query, orderBy, limit, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js";
import { ADMIN_EMAIL } from './yonetici.js';

export const YP_KURALLAR = [
  { tur: 'gun', ikon: 'play', ad: 'Her gün "Derse başla"ya bas (günde 1 kez)', yp: '5' },
  { tur: 'v', ikon: 'play-circle', ad: 'Ders videosunun yarısını izle / bitir', yp: '10 + 20' },
  { tur: 'vq', ikon: 'circle-help', ad: 'Video sorularının hepsini doğru yap', yp: '10' },
  { tur: 't', ikon: 'file-pen-line', ad: 'Test çöz (her doğru +2)', yp: '10–50' },
  { tur: 'o', ikon: 'gamepad', ad: 'Oyun oyna (günde 3 oyun sayılır)', yp: '8–15' },
  { tur: 'k', ikon: 'library', ad: 'Kütüphanede çalış (2 dakikaya 1, günde 3 kez)', yp: '3–20' },
  { tur: 'hb', ikon: 'calendar-days', ad: 'Bir haftada 4 farklı gün çalış', yp: '40' },
  { tur: 'n', ikon: 'clipboard-list', ad: 'Yazılı notunu gir', yp: '5' },
  { tur: 'y', ikon: 'message-circle', ad: 'Derse yorum yaz', yp: '3' },
  { tur: 'p', ikon: 'smile', ad: 'Avatar seç ve profilini doldur', yp: '10 + 15' },
];
// Oyundaki fiyat ve seviyeler (sehir-katalog.json) 6-9 aylık kullanıma göre ayarlı. Hesap: haftada 5 gün çalışan öğrenci ~450-500,
// 2-3 gün çalışan ~150-200 YP kazanır. Video ve test dışındaki işlerin günlük sınırı bu yüzden düşüktür (en çok 110 YP).
export const HAFTA_HEDEF = 4, HAFTA_ODUL = 40;
const gunYaz = d => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
const haftaBasi = () => { const d = new Date(); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return gunYaz(d); };
// Bu haftanın çalışılan günleri: "gunluk" içinde hf = { h: haftanın pazartesisi, g: [günler] }
export const haftaDurum = v => { const f = v?.gunluk?.hf, g = f?.h === haftaBasi() ? f.g || [] : []; return { gunler: g, n: g.length, tamam: g.length >= HAFTA_HEDEF }; };
// Günün görevleri: puanlar belgesindeki "gunluk" sayaçlarından okunur
export const GOREVLER = [
  { id: 'v', ad: 'Bir ders videosu izle', hedef: 1, ikon: 'play-circle', link: '#videolar' },
  { id: 't', ad: 'Bir test çöz', hedef: 1, ikon: 'file-pen-line', link: '#yazililar' },
  { id: 'k', ad: 'Kütüphanede 25 dk çalış', hedef: 25, birim: 'dk', ikon: 'library', link: '#kutuphane' },
];
export const GOREV_BONUS = 15;
// Bugünün sayaçları ve seri: { v, t, k }, { n, son, bugunYapti, tehlikede }
export function gunlukDurum(v) {
  const g = v?.gunluk?.tarih === bugun() ? v.gunluk : {};
  const sr = v?.seri || {};
  const bugunYapti = sr.son === bugun();
  const devam = bugunYapti || sr.son === dun();
  return { sayac: { v: g.v || 0, t: g.t || 0, k: g.k || 0 }, seri: { n: devam ? (sr.n || 0) : 0, bugunYapti, tehlikede: !bugunYapti && sr.son === dun() && (sr.n || 0) > 0 } };
}
// Anahtarın ilk parçasından kazanılan işin türü
export const turOf = key => {
  const t = String(key).split(':')[0];
  return t === 'vt' || t === 'vy' ? 'v' : t === 'avatar' || t === 'profil' ? 'p' : t;
};

const UNVAN = [[1, 'Çaylak'], [3, 'Meraklı'], [5, 'Çalışkan'], [7, 'Azimli'], [10, 'Usta'], [15, 'Bilge'], [20, 'Efsane']];
// Seviye L'ye ulaşmak için gereken toplam: 25·(L−1)·(L+2) → 0, 100, 250, 450, 700, 1000...
const esik = L => 25 * (L - 1) * (L + 2);
export function seviye(yp = 0) {
  let sv = 1;
  while (esik(sv + 1) <= yp) sv++;
  const alt = esik(sv), ust = esik(sv + 1);
  const unvan = [...UNVAN].reverse().find(([l]) => sv >= l)[1];
  return { sv, unvan, alt, ust, kalan: ust - yp, oran: (yp - alt) / (ust - alt) };
}
export const fmtYp = n => Number(n || 0).toLocaleString('tr-TR');

let veri = null, yuk = null, email = null;
const dinleyenler = new Set();
const yay = () => dinleyenler.forEach(cb => { try { cb(veri || { yp: 0, k: {} }); } catch {} });

function kullanici() {
  const u = auth.currentUser;
  if (!u || !u.email || u.email === ADMIN_EMAIL) return null;
  return u.email.toLowerCase();
}
const ref = () => doc(db, 'puanlar', email);

function yukle() {
  const e = kullanici();
  if (!e) return Promise.resolve(null);
  if (e !== email) { email = e; veri = null; yuk = null; }
  if (!yuk) yuk = getDoc(ref()).then(s => { veri = s.exists() ? s.data() : { yp: 0, k: {} }; veri.k ||= {}; yay(); return veri; })
    .catch(() => { yuk = null; return null; });
  return yuk;
}

// Canlı dinleme: cb({ yp, k })
let unsub = null;
export function ypDinle(cb) {
  dinleyenler.add(cb);
  if (veri) cb(veri);
  const e = kullanici();
  if (e && !unsub) {
    email = e;
    unsub = onSnapshot(ref(), s => { veri = s.exists() ? s.data() : { yp: 0, k: {} }; veri.k ||= {}; yuk = Promise.resolve(veri); yay(); }, e => { console.warn("Puan okunamadı (firestore.rules yayında mı?)", e?.code); if (!veri) yay(); });
  }
  return () => dinleyenler.delete(cb);
}

export const temizAnahtar = key => String(key).replace(/[^A-Za-z0-9:_-]/g, '_').slice(0, 80);

// YP kazandır. Aynı anahtar daha önce sayıldıysa bir şey yapmaz. Kazanılan YP'yi döndürür.
const yolda = new Set();
export async function ypKazan(key, yp, mesaj = '', ek = {}) {
  yp = Math.max(1, Math.min(50, Math.round(yp)));
  key = temizAnahtar(key);
  if (!kullanici() || yolda.has(key)) return 0;
  const v = await yukle();
  if (!v || v.k[key] != null) return 0;
  yolda.add(key);
  const once = seviye(v.yp || 0).sv;
  let yeniYp = 0;
  try {
    const kim = await kimlik();
    await runTransaction(db, async tx => {
      const sn = await tx.get(ref());
      const d = sn.exists() ? sn.data() : { yp: 0, k: {} };
      if (d.k?.[key] != null) throw new Error('zaten sayıldı');
      yeniYp = (d.yp || 0) + yp;
      // günün görev sayaçları ve seri (seri: gerçek bir iş yapılan art arda günler)
      const gun = bugun(), tur = turOf(key);
      const g = d.gunluk?.tarih === gun ? { ...d.gunluk } : { tarih: gun, v: 0, t: 0, k: 0, o: 0, ...(d.gunluk?.hf && { hf: d.gunluk.hf }) };
      if (tur === 'v') g.v = (g.v || 0) + 1;
      if (tur === 't' || tur === 'vq') g.t = (g.t || 0) + 1;
      if (tur === 'k') g.k = (g.k || 0) + Math.max(0, Math.min(300, ek.dk || 0));
      if (tur === 'o') g.o = (g.o || 0) + 1;
      let seri = d.seri || { n: 0, son: '' };
      if (!['p', 'gb', 'hb'].includes(tur)) { const h = haftaBasi(), l = g.hf?.h === h ? g.hf.g || [] : []; if (!l.includes(gun)) g.hf = { h, g: [...l, gun] }; }
      if (!['p', 'gb', 'hb'].includes(tur) && seri.son !== gun) seri = { n: seri.son === dun() ? (seri.n || 0) + 1 : 1, son: gun };
      tx.set(ref(), { yp: yeniYp, k: { ...(d.k || {}), [key]: yp }, gunluk: g, seri, guncel: serverTimestamp() });
      v.gunluk = g; v.seri = seri;
      if (kim) tx.set(liderRef(), { ...kim, yp: yeniYp });
    });
  } catch (err) {
    yolda.delete(key);
    console.warn('YP yazılamadı', err.message);
    return 0;
  }
  yolda.delete(key);
  v.k[key] = yp; v.yp = Math.max(v.yp || 0, yeniYp);
  yay();
  const s = seviye(v.yp);
  bildir(yp, mesaj, s.sv > once ? s : null);
  if (turOf(key) !== 'hb' && haftaDurum(v).tamam) ypKazan('hb:' + haftaBasi(), HAFTA_ODUL, `Bu hafta ${HAFTA_HEDEF} gün çalıştın`);
  return yp;
}

// ---------- liderlik (ilk 20) ----------
const kisaAd = name => { const p = String(name || '').trim().split(/\s+/).filter(Boolean); if (!p.length) return 'Öğrenci'; return p.length > 1 ? `${p[0]} ${p[p.length - 1][0].toLocaleUpperCase('tr-TR')}.` : p[0]; };
const liderRef = () => doc(db, 'liderlik', auth.currentUser.uid);
let kimlikP = null;
// Liderlikte görünecek bilgiler; sayfa biliyorsa ypKimlik ile verir, bilmiyorsa öğrenci kaydından okunur
export function ypKimlik({ name, avatar, grade }) {
  kimlikP = Promise.resolve({ ad: kisaAd(name).slice(0, 40), avatar: String(avatar || '').slice(0, 40), grade: String(grade || '').slice(0, 40) });
  return kimlikP;
}
function kimlik() {
  if (!kimlikP) kimlikP = getDoc(doc(db, 'approved_students', email)).then(s => s.exists() ? ypKimlik(s.data()) : null).catch(() => null);
  return kimlikP;
}
// Liderlik kaydını güncel ad / avatar ile yeniler (avatar değişince, panel açılınca)
export async function liderlikEsitle() {
  const v = await yukle();
  if (!v || !(v.yp > 0)) return;
  const kim = await kimlik();
  if (kim) await setDoc(liderRef(), { ...kim, yp: v.yp }).catch(err => console.warn('Liderlik yazılamadı', err.message));
}
// İlk 20: cb([{ id, ad, avatar, grade, yp, ben }])
export function liderDinle(cb, n = 20) {
  return onSnapshot(query(collection(db, 'liderlik'), orderBy('yp', 'desc'), limit(n)), s => {
    const uid = auth.currentUser?.uid;
    const list = s.docs.map(d => ({ id: d.id, ...d.data(), ben: d.id === uid })).sort((a, b) => (b.yp || 0) - (a.yp || 0)).slice(0, n);
    cb(list);
  }, err => { console.warn('Liderlik okunamadı', err.message); cb(null); });
}

const dun = () => { const d = new Date(); d.setDate(d.getDate() - 1); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; };
export const bugun = () => { const d = new Date(); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; };
// Günlük işler (oyun, kütüphane): aynı gün en fazla `tavan` kez sayılır
export async function ypGunluk(tur, tavan, yp, mesaj, ek = {}) {
  const v = await yukle();
  if (!v) return 0;
  for (let i = 1; i <= tavan; i++) {
    const key = `${tur}:${bugun()}:${i}`;
    if (v.k[key] == null && !yolda.has(key)) return ypKazan(key, yp, mesaj, ek);
  }
  return 0;
}

// ---------- bildirim ----------
const CSS = `
  .yp-tost { position: fixed; right: 1.25rem; bottom: 1.25rem; z-index: 99998; display: flex; align-items: center; gap: .7rem; padding: .7rem 1.1rem .7rem .75rem; border-radius: 1.3rem; background: #fff; color: #2D2A4A; box-shadow: 0 22px 44px -18px rgba(45,42,74,.5), 0 0 0 1px rgba(45,42,74,.06); font-family: inherit; animation: ypIn .45s cubic-bezier(.3,1.5,.5,1) both; max-width: min(22rem, calc(100vw - 2.5rem)); }
  .yp-tost.git { animation: ypOut .3s ease both; }
  .yp-tost .yp-yildiz { width: 2.6rem; height: 2.6rem; border-radius: 1rem; background: linear-gradient(135deg, #FFE27A, #FFB627); display: grid; place-items: center; flex-shrink: 0; box-shadow: inset 0 -3px 0 rgba(0,0,0,.08); animation: ypDon .7s cubic-bezier(.3,1.4,.5,1) .1s both; }
  .yp-tost .yp-yildiz svg { width: 1.45rem; height: 1.45rem; color: #fff; filter: drop-shadow(0 1px 1px rgba(180,110,0,.5)); }
  .yp-tost b { display: block; font-family: 'Baloo 2', sans-serif; font-size: 1.25rem; line-height: 1; color: #E59A00; }
  .yp-tost .yp-yazi { min-width: 0; }
  .yp-tost small { display: block; font-size: .82rem; font-weight: 700; color: #6B6888; margin-top: .2rem; line-height: 1.3; }
  .yp-tost.sv .yp-yildiz { background: linear-gradient(135deg, #FF9A3D, #FF5E7E); }
  .yp-tost.sv b { color: var(--vurgu, #B5500B); }
  @keyframes ypIn { from { opacity: 0; transform: translateY(16px) scale(.9); } }
  @keyframes ypOut { to { opacity: 0; transform: translateY(10px) scale(.96); } }
  @keyframes ypDon { from { transform: rotate(-120deg) scale(.4); } }
  @media (max-width: 767px) { .yp-tost { right: .75rem; left: .75rem; bottom: 5.5rem; } }
  @media (prefers-reduced-motion: reduce) { .yp-tost, .yp-tost .yp-yildiz { animation: none; } }`;
const YILDIZ = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.6l2.85 5.9 6.45.9-4.7 4.5 1.15 6.4L12 17.2l-5.75 3.1 1.15-6.4-4.7-4.5 6.45-.9z"/></svg>';
export const yildizSvg = (cls = '') => YILDIZ.replace('<svg ', `<svg class="${cls}" `);
let kuyruk = Promise.resolve();
function bildir(yp, mesaj, yeniSv) {
  if (!document.getElementById('yp-css')) { const s = document.createElement('style'); s.id = 'yp-css'; s.textContent = CSS; document.head.appendChild(s); }
  const goster = (cls, ust, alt) => new Promise(res => {
    const el = document.createElement('div');
    el.className = 'yp-tost ' + cls;
    el.setAttribute('role', 'status');
    el.innerHTML = `<div class="yp-yildiz">${YILDIZ}</div><div class="yp-yazi"><b></b><small></small></div>`;
    el.querySelector('b').textContent = ust;
    el.querySelector('small').textContent = alt;
    document.body.appendChild(el);
    setTimeout(() => { el.classList.add('git'); setTimeout(() => { el.remove(); res(); }, 300); }, cls ? 3600 : 2600);
  });
  kuyruk = kuyruk.then(() => goster('', `+${yp} YP`, mesaj || 'Yıldız puan kazandın'));
  if (yeniSv) kuyruk = kuyruk.then(() => goster('sv', `Seviye ${yeniSv.sv}!`, `Tebrikler, artık "${yeniSv.unvan}" oldun.`));
}
