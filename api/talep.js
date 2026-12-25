// Öğrenci talepleri: birebir özel ders ve koçluk görüşmesi + telefona anlık bildirim (web push, ücretsiz).
//
// İşlemler (POST, body.islem):
//   durum       (öğrenci)   -> haftalık koçluk hakkı, kayıtlı telefonu, bekleyen özel ders talebi
//   ozel-ders   (öğrenci)   -> { telefon, konu, sure, not }
//   kocluk      (öğrenci)   -> { telefon, uygun: [{ tarih, araliklar }], not, ucretliOnay }
//   liste / guncelle / cihaz-kod / cihaz-sil / deneme   (yönetici)
//   cihaz-ekle  (tek kullanımlık kodla) -> telefonu bildirim listesine ekler, cihaza özel anahtar döner
//   cihaz-liste / cihaz-guncelle        (cihaz anahtarıyla) -> bildirimin geldiği telefonda talepleri gösterir
//
// Her şeyi sunucu yönetici yetkisiyle yazar; talepler ve ayarlar/bildirim belgesi tarayıcıdan okunamaz.
// Bu yüzden haftalık sınır tarayıcıdan aşılamaz ve firestore.rules değişikliği gerekmez.

const crypto = require('crypto');
const webpush = require('web-push');
const { initializeApp, getApps, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue, Timestamp } = require('firebase-admin/firestore');
const { ADMIN_EMAIL } = require('./ogrenci-hesap.js');

const HAFTALIK_HAK = 2;               // haftada ücretsiz koçluk görüşmesi
const HAFTALIK_EN_FAZLA = 6;          // ücretli dahil, haftada en fazla koçluk talebi
const BEKLEYEN_EN_FAZLA = 3;          // aynı anda bekleyen özel ders talebi
const SURELER = ['1-2 gün içinde', '3-5 gün içinde', '1 hafta içinde', 'Acelem yok'];
const ARALIKLAR = ['09:00-12:00', '12:00-15:00', '15:00-18:00', '18:00-21:00'];
const DURUMLAR = ['yeni', 'tamam', 'iptal'];
const TURLER = ['ozel-ders', 'kocluk'];
const KOD_SURE_MS = 24 * 60 * 60 * 1000;
const TR_FARK = 3 * 60 * 60 * 1000;   // Türkiye saati (UTC+3, yaz saati yok)
const GUN = 24 * 60 * 60 * 1000;
// Bildirimler yalnızca tarayıcıların kendi bildirim sunucularına gönderilir
const PUSH_SUNUCU = /^(fcm\.googleapis\.com|([\w-]+\.)*google\.com|([\w-]+\.)*push\.apple\.com|([\w-]+\.)*push\.services\.mozilla\.com|([\w-]+\.)*notify\.windows\.com)$/;

class Hata extends Error { constructor(kod, mesaj, ek) { super(mesaj); this.kod = kod; this.ek = ek; } }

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
  dbTek.settings({ preferRest: true });
  return dbTek;
}

const ozet = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const metin = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const isoTr = ms => new Date(ms + TR_FARK).toISOString().slice(0, 10);
function haftaBasi(ms = Date.now()) {          // içinde bulunulan haftanın pazartesisi, "2026-12-21"
  const gun = (new Date(ms + TR_FARK).getUTCDay() + 6) % 7;
  return isoTr(ms - gun * GUN);
}
const gunEkle = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * GUN).toISOString().slice(0, 10);
function telefonDuzelt(v) {
  let d = String(v || '').replace(/\D/g, '');
  if (d.startsWith('0')) d = d.slice(1);
  if (d.length === 10) d = '90' + d;
  return /^905\d{9}$/.test(d) ? d : null;
}
const gunYaz = iso => new Date(iso + 'T00:00:00Z').toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

// ---------- Bildirim ----------
const ayarRef = db => db.doc('ayarlar/bildirim');
// Bildirim anahtarları ilk kullanımda üretilir ve sunucuda saklanır
async function ayarOku(db) {
  return db.runTransaction(async tx => {
    const d = (await tx.get(ayarRef(db))).data() || {};
    if (d.vapid) return d;
    d.vapid = webpush.generateVAPIDKeys();
    tx.set(ayarRef(db), { vapid: d.vapid }, { merge: true });
    return d;
  });
}
async function bildir(db, tur, mesaj, sadeceId) {
  const ayar = await ayarOku(db);
  const hedef = (ayar.cihazlar || []).filter(c => sadeceId ? c.id === sadeceId : c.turler.includes(tur));
  const olu = [];
  const sonuc = await Promise.all(hedef.map(async c => {
    try {
      await webpush.sendNotification(c.abone, JSON.stringify(mesaj), {
        vapidDetails: { subject: 'https://www.omerhocam.com', ...ayar.vapid }, TTL: 2 * 24 * 60 * 60, urgency: 'high', timeout: 8000,
      });
      return true;
    } catch (err) {
      if (err.statusCode === 404 || err.statusCode === 410) olu.push(c.id);   // telefon bildirimi kapatmış
      console.error('bildirim gitmedi', err.statusCode || err.message);
      return false;
    }
  }));
  if (olu.length) await cihazlariYaz(db, l => l.filter(c => !olu.includes(c.id)));
  return { hedef: hedef.length, giden: sonuc.filter(Boolean).length };
}
const cihazlariYaz = (db, f) => db.runTransaction(async tx => {
  const l = (await tx.get(ayarRef(db))).data()?.cihazlar || [];
  tx.set(ayarRef(db), { cihazlar: f(l) }, { merge: true });
});

// ---------- Talepler ----------
const disari = d => { const v = d.data(); return { id: d.id, tur: v.tur, ad: v.ad, grade: v.grade, telefon: v.telefon, konu: v.konu || '', sure: v.sure || '', uygun: v.uygun || [], not: v.not || '', ucretli: !!v.ucretli, durum: v.durum, zaman: v.createdAt?.toMillis?.() || null }; };
async function talepListe(db, turler) {
  const s = await db.collection('talepler').orderBy('createdAt', 'desc').limit(100).get();
  return s.docs.map(disari).filter(t => turler.includes(t.tur));
}
async function durumYaz(db, body, turler) {
  if (!DURUMLAR.includes(body.durum) || !/^[\w-]{5,60}$/.test(body.id || '')) throw new Hata(400, 'Geçersiz istek.');
  const ref = db.collection('talepler').doc(body.id);
  const d = await ref.get();
  if (!d.exists || !turler.includes(d.data().tur)) throw new Hata(404, 'Talep bulunamadı.');
  await ref.update({ durum: body.durum, updatedAt: FieldValue.serverTimestamp() });
  return { ok: true };
}
function hakOzeti(talepler) {
  const hafta = haftaBasi();
  const kullanilan = talepler.filter(t => t.tur === 'kocluk' && t.hafta === hafta && t.durum !== 'iptal').length;
  return { hak: HAFTALIK_HAK, kullanilan, kalan: Math.max(0, HAFTALIK_HAK - kullanilan), yenilenme: gunEkle(hafta, 7) };
}

async function talepKaydet(db, kisi, tur, body) {
  const telefon = telefonDuzelt(body.telefon);
  if (!telefon) throw new Hata(400, 'Geçerli bir cep telefonu numarası yaz.');
  const veri = { tur, telefon, not: metin(body.not, 300) };
  if (tur === 'ozel-ders') {
    veri.konu = metin(body.konu, 120);
    if (!veri.konu) throw new Hata(400, 'Hangi konuda destek istediğini seç.');
    if (!SURELER.includes(body.sure)) throw new Hata(400, 'Dersi ne zaman almak istediğini seç.');
    veri.sure = body.sure;
  } else {
    const bugun = isoTr(Date.now()), son = gunEkle(bugun, 14);
    const gunler = new Map();
    for (const g of Array.isArray(body.uygun) ? body.uygun.slice(0, 14) : []) {
      const a = ARALIKLAR.filter(x => Array.isArray(g?.araliklar) && g.araliklar.includes(x));
      if (/^\d{4}-\d\d-\d\d$/.test(g?.tarih) && g.tarih >= bugun && g.tarih <= son && a.length) gunler.set(g.tarih, a);
    }
    veri.uygun = [...gunler].sort(([a], [b]) => a < b ? -1 : 1).map(([tarih, araliklar]) => ({ tarih, araliklar }));
    if (!veri.uygun.length) throw new Hata(400, 'En az bir gün ve saat aralığı seç.');
  }

  const kol = db.collection('talepler');
  const hak = await db.runTransaction(async tx => {
    const eski = (await tx.get(kol.where('uid', '==', kisi.uid))).docs.map(d => d.data());
    const h = hakOzeti(eski);
    if (tur === 'ozel-ders') {
      if (eski.filter(t => t.tur === tur && t.durum === 'yeni').length >= BEKLEYEN_EN_FAZLA) throw new Hata(429, 'Bekleyen taleplerin var. Öğretmenin sana ulaşınca yenisini gönderebilirsin.');
    } else {
      if (h.kullanilan >= HAFTALIK_EN_FAZLA) throw new Hata(429, 'Bu hafta için çok sayıda görüşme talebin var. Koçun sana ulaşacak.');
      veri.ucretli = h.kalan <= 0;
      // Öğrenci ücretli olduğunu görmeden ücretli talep oluşmasın
      if (veri.ucretli && body.ucretliOnay !== true) throw new Hata(409, 'Bu haftaki ücretsiz görüşme hakkın doldu.', { kocluk: h });
      h.kullanilan++; h.kalan = Math.max(0, h.kalan - 1);
      veri.hafta = haftaBasi();
    }
    tx.set(kol.doc(), { ...veri, uid: kisi.uid, email: kisi.email, ad: kisi.ad, grade: kisi.grade, durum: 'yeni', createdAt: FieldValue.serverTimestamp() });
    return h;
  });

  // Bildirimde telefon numarası yazmaz (kilit ekranında görünmesin); dokununca açılan sayfada görünür
  const kim = [kisi.ad, kisi.grade].filter(Boolean).join(' · ');
  const mesaj = tur === 'ozel-ders'
    ? { baslik: 'Yeni özel ders talebi', metin: `${kim}\n${veri.konu}\n${veri.sure}` }
    : { baslik: `Yeni koçluk görüşmesi talebi${veri.ucretli ? ' (ücretli)' : ''}`, metin: `${kim}\n${veri.uygun.slice(0, 3).map(g => `${gunYaz(g.tarih)} ${g.araliklar.join(', ')}`).join('\n')}${veri.uygun.length > 3 ? `\n+${veri.uygun.length - 3} gün daha` : ''}` };
  try { await bildir(db, tur, mesaj); } catch (err) { console.error('bildirim hatası', err); }   // talep kayıtlı; panelde görünür
  return { ok: true, kocluk: hak, ucretli: !!veri.ucretli };
}

// ---------- Cihaz (bildirim alan telefon) ----------
async function cihazEkle(db, body) {
  const a = body.abone || {};
  let host = '';
  try { const u = new URL(a.endpoint); if (u.protocol === 'https:' && !u.port) host = u.hostname; } catch { /* geçersiz */ }
  if (!PUSH_SUNUCU.test(host) || !/^[\w-]{80,100}=*$/.test(a.keys?.p256dh || '') || !/^[\w-]{20,30}=*$/.test(a.keys?.auth || '')) throw new Hata(400, 'Bu tarayıcı bildirimleri desteklemiyor.');
  const anahtar = crypto.randomBytes(32).toString('base64url');
  return db.runTransaction(async tx => {
    const d = (await tx.get(ayarRef(db))).data() || {};
    const kodlar = (d.kodlar || []).filter(k => k.son > Date.now());
    const kod = kodlar.find(k => k.ozet === ozet(body.kod || ''));
    if (!kod) throw new Hata(403, 'Bu bağlantı kullanılmış ya da süresi dolmuş. Yönetici panelinden yeni bağlantı oluştur.');
    const cihaz = { id: crypto.randomBytes(8).toString('hex'), ad: kod.ad, turler: kod.turler, anahtarOzet: ozet(anahtar), abone: { endpoint: a.endpoint, keys: { p256dh: a.keys.p256dh, auth: a.keys.auth } }, eklendi: Date.now() };
    tx.set(ayarRef(db), {
      kodlar: kodlar.filter(k => k !== kod),
      cihazlar: [...(d.cihazlar || []).filter(c => c.abone.endpoint !== a.endpoint), cihaz],
    }, { merge: true });
    return { anahtar, ad: cihaz.ad, turler: cihaz.turler };
  });
}
async function cihazBul(db, body) {
  const o = ozet(body.anahtar || '');
  const c = ((await ayarRef(db).get()).data()?.cihazlar || []).find(x => x.anahtarOzet === o);
  if (!c) throw new Hata(403, 'Bu telefon bildirim listesinde değil. Yönetici panelinden yeni bağlantı oluştur.');
  return c;
}

async function isle(req) {
  const app = getAdminApp();
  const db = veritabani(app);
  const body = req.body || {};

  // Oturum gerektirmeyen (kodla / cihaz anahtarıyla) işlemler
  if (body.islem === 'anahtar') return { anahtar: (await ayarOku(db)).vapid.publicKey };
  if (body.islem === 'cihaz-ekle') return cihazEkle(db, body);
  if (body.islem === 'cihaz-liste') { const c = await cihazBul(db, body); return { ad: c.ad, turler: c.turler, talepler: await talepListe(db, c.turler) }; }
  if (body.islem === 'cihaz-guncelle') { const c = await cihazBul(db, body); return durumYaz(db, body, c.turler); }

  let u;
  try { u = await getAuth(app).verifyIdToken((req.headers.authorization || '').replace(/^Bearer /, '')); }
  catch { throw new Hata(401, 'Oturum doğrulanamadı. Tekrar giriş yap.'); }

  if (u.email === ADMIN_EMAIL && u.email_verified) {
    if (body.islem === 'liste') {
      const ayar = (await ayarRef(db).get()).data() || {};
      return { talepler: await talepListe(db, TURLER), cihazlar: (ayar.cihazlar || []).map(c => ({ id: c.id, ad: c.ad, turler: c.turler, eklendi: c.eklendi })) };
    }
    if (body.islem === 'guncelle') return durumYaz(db, body, TURLER);
    if (body.islem === 'cihaz-kod') {
      const turler = TURLER.filter(t => (body.turler || []).includes(t));
      if (!turler.length) throw new Hata(400, 'Hangi taleplerin bildirileceğini seç.');
      const kod = crypto.randomBytes(18).toString('base64url');
      await db.runTransaction(async tx => {
        const l = ((await tx.get(ayarRef(db))).data()?.kodlar || []).filter(k => k.son > Date.now()).slice(-9);
        tx.set(ayarRef(db), { kodlar: [...l, { ozet: ozet(kod), ad: metin(body.ad, 40) || 'Telefon', turler, son: Date.now() + KOD_SURE_MS }] }, { merge: true });
      });
      return { kod };
    }
    if (body.islem === 'cihaz-sil') { await cihazlariYaz(db, l => l.filter(c => c.id !== body.id)); return { ok: true }; }
    if (body.islem === 'deneme') return bildir(db, null, { baslik: 'Deneme bildirimi', metin: 'Bildirimler bu telefona geliyor.' }, String(body.id || '-'));
    throw new Hata(400, 'Bilinmeyen işlem.');
  }

  const s = u.email ? await db.collection('approved_students').where('email', '==', u.email).limit(1).get() : { empty: true };
  if (s.empty) throw new Hata(403, 'Bu işlem için yetkin yok.');
  const ogr = s.docs[0].data();
  const kisi = { uid: u.uid, email: u.email, ad: metin(ogr.name, 60) || 'Öğrenci', grade: metin(ogr.grade, 40) };
  if (body.islem === 'durum') {
    const t = (await db.collection('talepler').where('uid', '==', u.uid).get()).docs.map(d => d.data());
    return { kocluk: hakOzeti(t), bekleyenDers: t.filter(x => x.tur === 'ozel-ders' && x.durum === 'yeni').length, telefon: telefonDuzelt(ogr.phone || u.email.split('@')[0]) };
  }
  if (TURLER.includes(body.islem)) return talepKaydet(db, kisi, body.islem, body);
  throw new Hata(400, 'Bilinmeyen işlem.');
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Sadece POST isteği kabul edilir.' });
  try { return res.status(200).json(await isle(req)); }
  catch (err) {
    if (err instanceof Hata) return res.status(err.kod).json({ message: err.message, ...err.ek });
    console.error('talep hatası', err);
    return res.status(500).json({ message: 'İşlem yapılamadı. Biraz sonra tekrar dene.' });
  }
};
