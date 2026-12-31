// "Dünyam" oyunu: öğrencinin yıldız puanla (YP) kurduğu şehir, spor tesisi ve kasaba.
// kasaba/{uid} = { a: { sehir: [yapı], spor: [yapı], kasaba: [yapı] }, v: sürüm, guncel }, yapı = { t: tür, x, z: kare, y: yön 0-3, r: renk 0-5 }
// Harcama ayrı tutulmaz, haritadaki yapılardan hesaplanır; puanlar belgesindeki YP hiç azalmaz (seviye ve liderlik etkilenmez).
// İşlemler (POST, body.islem): oku · yaz { a, v }  (bütün harita gönderilir, burada baştan doğrulanır)
const { initializeApp, getApps, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { ADMIN_EMAIL } = require('./ogrenci-hesap.js');
const KAT = require('../sehir-katalog.json');

const ALANLAR = Object.keys(KAT.alan), KARE = 3 * KAT.blok;
class Hata extends Error { constructor(kod, mesaj) { super(mesaj); this.kod = kod; } }

function getAdminApp() {
  if (getApps().length) return getApps()[0];
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT ortam değişkeni tanımlı değil.');
  return initializeApp({ credential: cert(JSON.parse(raw)) });
}
let dbTek = null;
function veritabani(app) {
  if (dbTek) return dbTek;
  dbTek = getFirestore(app);
  try { dbTek.settings({ preferRest: true }); } catch { /* aynı sunucuda başka fonksiyon ayarlamış */ }
  return dbTek;
}
// puan.js'deki seviye() ile aynı
const seviye = yp => { let s = 1; while (25 * s * (s + 3) <= yp) s++; return s; };
const tam = (n, alt, ust) => Number.isInteger(n) && n >= alt && n <= ust;

// Haritayı baştan kurar: bilinmeyen alanlar atılır, kural dışı yapı isteği reddettirir
function dogrula(a, yp) {
  const bozuk = () => { throw new Hata(400, 'Harita kaydedilemedi. Sayfayı yenileyip tekrar dene.'); };
  if (!a || typeof a !== 'object') bozuk();
  const sonuc = {}, sv = seviye(yp); let toplam = 0, adet = 0;
  for (const alan of ALANLAR) {
    const liste = a[alan] === undefined ? [] : a[alan], dolu = new Set(); sonuc[alan] = [];
    if (!Array.isArray(liste) || (adet += liste.length) > KAT.enCok) bozuk();
    for (const e of liste) {
      const u = e && typeof e.t === 'string' && Object.prototype.hasOwnProperty.call(KAT.urun, e.t) ? KAT.urun[e.t] : null;
      if (!u || (u.a !== alan && u.a !== 'sus') || !tam(e.y, 0, 3) || !tam(e.r, 0, 5) || !tam(e.x, 0, KARE - 1) || !tam(e.z, 0, KARE - 1)) bozuk();
      if (u.sv > sv) throw new Hata(403, `${u.ad} ${u.sv}. seviyede açılıyor.`);
      const [w, d] = e.y % 2 ? [u.d, u.w] : [u.w, u.d], b = n => Math.floor(n / KAT.blok);
      if (b(e.x) !== b(e.x + w - 1) || b(e.z) !== b(e.z + d - 1)) bozuk();
      for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { const k = (e.x + i) * 100 + e.z + j; if (dolu.has(k)) bozuk(); dolu.add(k); }
      toplam += u.yp; sonuc[alan].push({ t: e.t, x: e.x, z: e.z, y: e.y, r: e.r });
    }
  }
  if (toplam > yp + KAT.hediye) throw new Hata(402, 'Yıldız puanın yetmiyor.');
  return sonuc;
}

async function isle(req) {
  const app = getAdminApp(), db = veritabani(app), body = req.body || {};
  let u;
  try { u = await getAuth(app).verifyIdToken((req.headers.authorization || '').replace(/^Bearer /, '')); }
  catch { throw new Hata(401, 'Oturum doğrulanamadı. Tekrar giriş yap.'); }
  const s = u.email && u.email !== ADMIN_EMAIL ? await db.collection('approved_students').where('email', '==', u.email).limit(1).get() : { empty: true };
  if (s.empty) throw new Hata(403, 'Bu işlem için yetkin yok.');

  const ref = db.doc('kasaba/' + u.uid);
  if (body.islem === 'oku') { const v = (await ref.get()).data(); return { a: v?.a || {}, v: v?.v || 0 }; }
  if (body.islem === 'yaz') {
    return db.runTransaction(async tx => {
      const v = (await tx.get(ref)).data()?.v || 0;
      const yp = (await tx.get(db.doc('puanlar/' + u.email.toLowerCase()))).data()?.yp || 0;
      if (body.v !== v) throw new Hata(409, 'Haritan başka bir ekranda değişmiş, son hâli yüklendi.');
      tx.set(ref, { a: dogrula(body.a, yp), v: v + 1, guncel: FieldValue.serverTimestamp() });
      return { v: v + 1 };
    });
  }
  throw new Hata(400, 'Bilinmeyen işlem.');
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Sadece POST isteği kabul edilir.' });
  try { return res.status(200).json(await isle(req)); }
  catch (err) {
    if (err instanceof Hata) return res.status(err.kod).json({ message: err.message });
    console.error('kasaba hatası', err);
    return res.status(500).json({ message: 'İşlem yapılamadı. Biraz sonra tekrar dene.' });
  }
};
