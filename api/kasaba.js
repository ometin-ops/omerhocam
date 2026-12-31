// "Dünyam" oyunu: öğrencinin yıldız puanla (YP) kurduğu yapılar. kasaba/{uid} = { b: { yapı: aşama }, r: { yapı: renk }, guncel }
// Harcama ayrı tutulmaz, kurulan aşamalardan hesaplanır; puanlar belgesindeki YP hiç azalmaz (seviye ve liderlik etkilenmez).
// İşlemler (POST, body.islem): oku · kur { id, asama } · renk { id, renk }
const { initializeApp, getApps, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { ADMIN_EMAIL } = require('./ogrenci-hesap.js');

// kasaba.js'deki (tarayıcı) MALIYET ile aynı olmalı
const MALIYET = {
  sera: [15, 30, 60], agacev: [20, 40, 80], degirmen: [30, 60, 110], balon: [35, 70, 130], dolap: [45, 90, 160], sato: [60, 110, 200],
  kumkale: [30, 60, 110], dondurma: [40, 80, 140], gemi: [50, 100, 180], denizalti: [60, 120, 210], kaydirak: [70, 140, 240], fener: [80, 150, 260],
  ayaraba: [50, 100, 180], robot: [60, 120, 210], kubbe: [70, 140, 250], rasathane: [80, 160, 280], roket: [100, 200, 340], istasyon: [120, 230, 400],
};
const DUNYA = [['sera', 'agacev', 'degirmen', 'balon', 'dolap', 'sato'], ['kumkale', 'dondurma', 'gemi', 'denizalti', 'kaydirak', 'fener'], ['ayaraba', 'robot', 'kubbe', 'rasathane', 'roket', 'istasyon']];
const GEREK = 9;   // bir sonraki dünyanın açılması için bitirilecek aşama sayısı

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
const harcanan = b => Object.entries(b).reduce((t, [id, n]) => t + (MALIYET[id] || []).slice(0, n).reduce((x, y) => x + y, 0), 0);
const acik = (b, id) => { const i = DUNYA.findIndex(d => d.includes(id)); return i === 0 || DUNYA[i - 1].reduce((t, k) => t + (b[k] || 0), 0) >= GEREK; };

async function isle(req) {
  const app = getAdminApp(), db = veritabani(app), body = req.body || {};
  let u;
  try { u = await getAuth(app).verifyIdToken((req.headers.authorization || '').replace(/^Bearer /, '')); }
  catch { throw new Hata(401, 'Oturum doğrulanamadı. Tekrar giriş yap.'); }
  const s = u.email && u.email !== ADMIN_EMAIL ? await db.collection('approved_students').where('email', '==', u.email).limit(1).get() : { empty: true };
  if (s.empty) throw new Hata(403, 'Bu işlem için yetkin yok.');

  const ref = db.doc('kasaba/' + u.uid);
  const veri = v => ({ b: v?.b || {}, r: v?.r || {} });
  if (body.islem === 'oku') return veri((await ref.get()).data());

  const id = String(body.id || '');
  if (!Object.prototype.hasOwnProperty.call(MALIYET, id)) throw new Hata(400, 'Geçersiz istek.');
  if (body.islem === 'kur') {
    return db.runTransaction(async tx => {
      const v = veri((await tx.get(ref)).data());
      const yp = (await tx.get(db.doc('puanlar/' + u.email.toLowerCase()))).data()?.yp || 0;
      const n = v.b[id] || 0;
      if (body.asama <= n) return v;   // aynı istek ikinci kez gelmiş
      if (body.asama !== n + 1 || n >= 3) throw new Hata(409, 'Dünyan başka bir yerde değişmiş. Sayfayı yenile.');
      if (!acik(v.b, id)) throw new Hata(403, 'Bu dünya henüz açılmadı.');
      if (yp - harcanan(v.b) < MALIYET[id][n]) throw new Hata(402, 'Yıldız puanın yetmiyor.');
      v.b = { ...v.b, [id]: n + 1 };
      tx.set(ref, { ...v, guncel: FieldValue.serverTimestamp() });
      return v;
    });
  }
  if (body.islem === 'renk') {
    if (!Number.isInteger(body.renk) || body.renk < 0 || body.renk > 5) throw new Hata(400, 'Geçersiz istek.');
    return db.runTransaction(async tx => {
      const v = veri((await tx.get(ref)).data());
      if (!v.b[id]) throw new Hata(400, 'Önce bu yapıyı kur.');
      v.r = { ...v.r, [id]: body.renk };
      tx.set(ref, { ...v, guncel: FieldValue.serverTimestamp() });
      return v;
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
