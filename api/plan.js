// Öğrencinin planlama takvimi. Her öğrencinin planı tek belgede durur: planlar/{uid} = { veri: '{ id: iş }' (JSON metni), guncel }
// (Metin olarak saklanır; yüzlerce iş Firestore'un belge başına dizin sınırına takılmaz. Eski belgelerde isler alanı vardır.)
//
// İşlemler (POST, body.islem) — öğrenci yalnızca kendi planını okur ve yazar:
//   liste                       -> { isler: [...] }
//   kaydet   { is }             -> yeni iş ya da var olanı düzenleme (tamamlanan günler korunur)
//   tamam    { id, tarih, deger }
//   tasi     { id, tarih, hedef, bas, bit, yeniId } -> bir günkü işi başka güne/saate taşır (tekrarlananda yalnızca o gün)
//   akilli   { bas, isler }     -> bas gününden sonraki yapılmamış akıllı plan işlerini yenileriyle değiştirir (boşsa kaldırır)
//   sil      { id, kapsam: 'hepsi' | 'gun' | 'sonrasi', tarih }
//
// Yazma sunucuda yapıldığı için firestore.rules değişikliği gerekmez.

const { initializeApp, getApps, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

const TURLER = ['ders', 'tekrar', 'soru', 'odev', 'sinav', 'diger'];
const TEKRARLAR = ['yok', 'gun', 'haftaici', 'hafta'];
const EN_FAZLA = 1500, AKILLI_EN_FAZLA = 400, BOYUT = 900000;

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

const metin = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
function gun(v, bosOlur) {
  if (bosOlur && !v) return '';
  const s = String(v || ''), t = Date.parse(s + 'T00:00:00Z');
  if (!/^20\d\d-\d\d-\d\d$/.test(s) || Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== s) throw new Hata(400, 'Geçerli bir tarih seç.');
  return s;
}
function saat(v) {
  if (!v) return '';
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) throw new Hata(400, 'Geçerli bir saat gir.');
  return v;
}
const kimlik = v => { if (!/^[a-z0-9]{6,24}$/.test(String(v || ''))) throw new Hata(400, 'Geçersiz kayıt.'); return v; };
const oncekiGun = iso => new Date(Date.parse(iso + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10);

function isDuzelt(g, eski) {
  const x = {
    id: kimlik(g?.id),
    tur: TURLER.includes(g.tur) ? g.tur : 'diger',
    baslik: metin(g.baslik, 80),
    ders: metin(g.ders, 40),
    tarih: gun(g.tarih),
    bas: saat(g.bas), bit: saat(g.bit),
    tekrar: TEKRARLAR.includes(g.tekrar) ? g.tekrar : 'yok',
    son: gun(g.son, true),
    not: String(g.not ?? '').trim().slice(0, 300),
    // Akıllı planın bağladığı video / kitap; öğrenci düzenlerse bağ kalır, iş artık öğrencinin sayılır
    kaynak: eski ? eski.kaynak || '' : /^[vtpkr]:[\w:#-]{1,90}$/.test(g.kaynak || '') ? g.kaynak : '', oto: false,
    tamam: eski?.tamam || [], haric: eski?.haric || [],
  };
  if (!x.baslik) throw new Hata(400, 'Ne yapacağını yaz.');
  if (!x.bas) x.bit = '';
  if (x.bit && x.bit <= x.bas) throw new Hata(400, 'Bitiş saati başlangıçtan sonra olmalı.');
  if (x.tekrar === 'yok') x.son = '';
  if (x.son && x.son < x.tarih) throw new Hata(400, 'Tekrarın bitiş tarihi başlangıçtan önce olamaz.');
  return x;
}

async function isle(req) {
  const body = req.body || {};
  const app = getAdminApp(), db = veritabani(app);
  let u;
  try { u = await getAuth(app).verifyIdToken((req.headers.authorization || '').replace(/^Bearer /, '')); }
  catch { throw new Hata(401, 'Oturum doğrulanamadı. Tekrar giriş yap.'); }
  const s = u.email ? await db.collection('approved_students').where('email', '==', u.email).limit(1).get() : { empty: true };
  if (s.empty) throw new Hata(403, 'Bu işlem için yetkin yok.');

  const ref = db.doc('planlar/' + u.uid);
  const oku = d => d?.veri ? JSON.parse(d.veri) : { ...(d?.isler || {}) };
  if (body.islem === 'liste') return { isler: Object.values(oku((await ref.get()).data())) };

  // Yazmalar: oku, değiştir, yaz (iki cihazdan aynı anda yazılsa da kayıp olmaz)
  const degistir = f => db.runTransaction(async tx => {
    const isler = oku((await tx.get(ref)).data());
    const sonuc = f(isler) || { ok: true };
    const veri = JSON.stringify(isler);
    if (Buffer.byteLength(veri) > BOYUT) throw new Hata(400, 'Takvimin doldu. Eski işlerden bazılarını sil.');
    tx.set(ref, { veri, guncel: FieldValue.serverTimestamp() });
    return sonuc;
  });
  const bul = (isler, id) => { const x = Object.hasOwn(isler, kimlik(id)) && isler[id]; if (!x) throw new Hata(404, 'Bu iş bulunamadı. Sayfayı yenile.'); return x; };

  if (body.islem === 'kaydet') return degistir(isler => {
    const x = isDuzelt(body.is, Object.hasOwn(isler, String(body.is?.id)) ? isler[body.is.id] : null);
    if (!Object.hasOwn(isler, x.id) && Object.keys(isler).length >= EN_FAZLA) throw new Hata(400, 'Takvimin doldu. Eski işlerden bazılarını sil.');
    isler[x.id] = x;
    return { is: x };
  });
  if (body.islem === 'tamam') return degistir(isler => {
    const x = bul(isler, body.id), t = gun(body.tarih), k = x.tamam.filter(d => d !== t);
    isler[x.id] = { ...x, tamam: body.deger ? [...k, t].slice(-400) : k };
  });
  if (body.islem === 'tasi') return degistir(isler => {
    const x = bul(isler, body.id), t = gun(body.tarih), hedef = gun(body.hedef), bas = saat(body.bas), bit = bas ? saat(body.bit) : '';
    if (bit && bit <= bas) throw new Hata(400, 'Bitiş saati başlangıçtan sonra olmalı.');
    const yeni = { ...x, tarih: hedef, bas, bit, tekrar: 'yok', son: '', haric: [], tamam: x.tamam.includes(t) ? [hedef] : [], oto: false };
    if (x.tekrar === 'yok') { isler[x.id] = yeni; return; }
    yeni.id = kimlik(body.yeniId);
    if (Object.hasOwn(isler, yeni.id)) throw new Hata(400, 'Geçersiz kayıt.');
    isler[x.id] = { ...x, tamam: x.tamam.filter(d => d !== t), haric: [...x.haric.filter(d => d !== t), t].slice(-400) };
    isler[yeni.id] = yeni;
  });
  if (body.islem === 'akilli') {
    if (!Array.isArray(body.isler) || body.isler.length > AKILLI_EN_FAZLA) throw new Hata(400, 'Plan çok uzun.');
    const bas = gun(body.bas), yeniler = body.isler.map(g => ({ ...isDuzelt({ ...g, tekrar: 'yok' }), oto: true }));
    return degistir(isler => {
      // Yapılmamış eski akıllı işler: bugünden sonrakiler yenisiyle değişir, bir aydan eskiler temizlenir
      const eskiSinir = new Date(Date.parse(bas + 'T00:00:00Z') - 30 * 864e5).toISOString().slice(0, 10);
      for (const x of Object.values(isler)) if (x.oto && !x.tamam.length && (x.tarih >= bas || x.tarih < eskiSinir)) delete isler[x.id];
      for (const x of yeniler) { if (Object.hasOwn(isler, x.id)) throw new Hata(400, 'Geçersiz kayıt.'); isler[x.id] = x; }
      if (Object.keys(isler).length > EN_FAZLA) throw new Hata(400, 'Takvimin doldu. Eski işlerden bazılarını sil.');
    });
  }
  if (body.islem === 'sil') return degistir(isler => {
    const x = bul(isler, body.id);
    if (x.tekrar === 'yok' || body.kapsam === 'hepsi') { delete isler[x.id]; return; }
    const t = gun(body.tarih);
    if (body.kapsam === 'gun') isler[x.id] = { ...x, haric: [...x.haric.filter(d => d !== t), t].slice(-400) };
    else if (body.kapsam === 'sonrasi') { if (t <= x.tarih) delete isler[x.id]; else isler[x.id] = { ...x, son: oncekiGun(t) }; }
    else throw new Hata(400, 'Neyin silineceğini seç.');
  });
  throw new Hata(400, 'Bilinmeyen işlem.');
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Sadece POST isteği kabul edilir.' });
  try { return res.status(200).json(await isle(req)); }
  catch (err) {
    if (err instanceof Hata) return res.status(err.kod).json({ message: err.message });
    console.error('plan hatası', err);
    return res.status(500).json({ message: 'İşlem yapılamadı. Biraz sonra tekrar dene.' });
  }
};
