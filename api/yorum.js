// Ders yorumları. Tarayıcıya yazarın e-postası / telefonu hiç gitmez; yalnızca kısa ad ("Ayşe K.") ve avatar gider.
// İşlemler (POST, body.islem): liste { video } · ekle { video, metin } · sil { id }
const { initializeApp, getApps, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { ADMIN_EMAIL } = require('./ogrenci-hesap.js');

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
const kisaAd = ad => { const p = String(ad || '').trim().split(/\s+/).filter(Boolean); return !p.length ? 'Öğrenci' : p.length > 1 ? `${p[0]} ${p[p.length - 1][0].toLocaleUpperCase('tr-TR')}.` : p[0]; };
const kimlik = v => { if (!/^[\w-]{3,60}$/.test(String(v || ''))) throw new Hata(400, 'Geçersiz istek.'); return v; };

async function isle(req) {
  const app = getAdminApp(), db = veritabani(app), body = req.body || {};
  let u;
  try { u = await getAuth(app).verifyIdToken((req.headers.authorization || '').replace(/^Bearer /, '')); }
  catch { throw new Hata(401, 'Oturum doğrulanamadı. Tekrar giriş yap.'); }
  const admin = u.email === ADMIN_EMAIL && u.email_verified === true;
  let ogr = null;
  if (!admin) {
    const s = u.email ? await db.collection('approved_students').where('email', '==', u.email).limit(1).get() : { empty: true };
    if (s.empty) throw new Hata(403, 'Bu işlem için yetkin yok.');
    ogr = s.docs[0].data();
  }
  const col = db.collection('yorumlar');
  if (body.islem === 'liste') {
    const s = await col.where('video_id', '==', kimlik(body.video)).get();
    return { yorumlar: s.docs.map(d => { const v = d.data(); return {
      id: d.id, metin: v.text || '', ogretmen: !!v.is_teacher, avatar: v.avatar || null, zaman: v.createdAt?.toMillis?.() || 0,
      ad: v.is_teacher || admin ? v.author_name || 'Öğrenci' : kisaAd(v.author_name), benim: admin || (!v.is_teacher && v.author_email === u.email),
    }; }).sort((a, b) => b.zaman - a.zaman).slice(0, 200) };
  }
  if (body.islem === 'ekle') {
    const text = String(body.metin || '').trim().slice(0, 800);
    if (!text) throw new Hata(400, 'Yorumunu yaz.');
    const video = kimlik(body.video);
    if (!(await db.doc('videolar/' + video).get()).exists) throw new Hata(404, 'Ders bulunamadı.');
    await col.doc().set({
      video_id: video, text, author_email: u.email, author_name: admin ? 'Ömer Hoca' : ogr.name || 'Öğrenci', avatar: ogr?.avatar || null,
      is_teacher: admin, createdAt: FieldValue.serverTimestamp(),
    });
    return { ok: true };
  }
  if (body.islem === 'sil') {
    const ref = col.doc(kimlik(body.id)), v = (await ref.get()).data();
    if (!v) return { ok: true };
    if (!admin && v.author_email !== u.email) throw new Hata(403, 'Yalnızca kendi yorumunu silebilirsin.');
    await ref.delete();
    return { ok: true };
  }
  throw new Hata(400, 'Bilinmeyen işlem.');
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Sadece POST isteği kabul edilir.' });
  try { return res.status(200).json(await isle(req)); }
  catch (err) {
    if (err instanceof Hata) return res.status(err.kod).json({ message: err.message });
    console.error('yorum hatası', err);
    return res.status(500).json({ message: 'İşlem yapılamadı. Biraz sonra tekrar dene.' });
  }
};
