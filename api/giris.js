// Giriş, kayıt ve veli takibi.
//
// İki kapı vardır:
//   Özel ders     -> öğrenci ve veli, öğretmenin tanımladığı telefon + şifreyle girer
//                    (905XXXXXXXXX@ogrenci.omerhocam.com / 905XXXXXXXXX@veli.omerhocam.com)
//   Sisteme giriş -> herkes Google hesabıyla girer; veli, çocuğunun Gmail hesabıyla veli panelini açar
//
// İşlemler (POST, body.islem):
//   durum                      -> { rol: 'yonetici' | 'ogrenci' | 'veli' | 'yeni', acik }
//   kayit   { ad, sinif, onay }  (Google hesabı)  -> sistem öğrencisi kaydı açar
//   sinif   { sinif }            (sistem öğrencisi) -> sınıfını değiştirir
//   veli-ozet { sira }           (veli) -> çocuğun durumu (salt okunur özet)
//   ayar { acik? } / veli-liste / veli-ekle / veli-sifre / veli-kaldir / veli-temizle   (yönetici)
//
// veliler ve ayarlar koleksiyonlarını yalnızca sunucu okur ve yazar; tarayıcıya kapalıdır.

const { initializeApp, getApps, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { ADMIN_EMAIL } = require('./ogrenci-hesap.js');

const VELI_ALAN = '@veli.omerhocam.com';
const SINIFLAR = ['5. Sınıf', '6. Sınıf', '7. Sınıf', '8. Sınıf (LGS)', '9. Sınıf', '10. Sınıf', '11. Sınıf', '12. Sınıf (YKS)'];
const TR_FARK = 3 * 60 * 60 * 1000, GUN = 864e5;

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
const ms = t => t?.toMillis ? t.toMillis() : 0;
const isoTr = t => new Date(t + TR_FARK).toISOString().slice(0, 10);
const gunEkle = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * GUN).toISOString().slice(0, 10);
const hg = iso => (new Date(iso + 'T00:00:00Z').getUTCDay() + 6) % 7;     // pazartesi = 0
function telefonDuzelt(v) {
  let d = String(v || '').replace(/\D/g, '');
  if (d.startsWith('0')) d = d.slice(1);
  if (d.length === 10) d = '90' + d;
  return /^905\d{9}$/.test(d) ? d : null;
}

const googleMi = u => u.firebase?.sign_in_provider === 'google.com' && u.email_verified === true;
const veliTelefon = u => u.email?.endsWith(VELI_ALAN) ? u.email.slice(0, -VELI_ALAN.length) : null;
async function ogrenciBul(db, email) {
  if (!email) return null;
  const s = await db.collection('approved_students').where('email', '==', email).limit(1).get();
  return s.empty ? null : { ref: s.docs[0].ref, ...s.docs[0].data() };
}
const ayarRef = db => db.doc('ayarlar/giris');
const kayitAcik = async db => (await ayarRef(db).get()).data()?.acik === true;

// ---------------------------------------------------------------- Veli özeti
function planVar(x, t) {
  if (t < x.tarih || (x.son && t > x.son) || x.haric?.includes(t)) return false;
  if (x.tekrar === 'gun') return true;
  if (x.tekrar === 'haftaici') return hg(t) < 5;
  if (x.tekrar === 'hafta') return hg(t) === hg(x.tarih);
  return t === x.tarih;
}

async function cocukOzeti(app, db, ogr) {
  const benim = c => db.collection(c).where('student_email', '==', ogr.email).get().then(s => s.docs.map(d => d.data()));
  const uid = await getAuth(app).getUserByEmail(ogr.email).then(u => u.uid, () => null);
  const [videoS, izleme, cozum, notlar, deneme, isaret, puan, plan] = await Promise.all([
    db.collection('videolar').select('title', 'grade').get(),
    benim('izleme'), benim('cozumler'), benim('notlar'), benim('denemeler'), benim('anlamadim'),
    db.doc('puanlar/' + ogr.email).get(),
    uid ? db.doc('planlar/' + uid).get() : null,
  ]);
  const videolar = new Map(videoS.docs.map(d => [d.id, d.data()]).filter(([, v]) => !v.grade || v.grade === 'Tümü' || v.grade === ogr.grade));
  const isaretSay = {};
  isaret.forEach(x => { isaretSay[x.video_id] = (isaretSay[x.video_id] || 0) + 1; });

  const p = puan.data() || {};
  const pl = plan?.data();
  const isler = Object.values(pl?.veri ? JSON.parse(pl.veri) : pl?.isler || {});
  const izlendi = new Set(izleme.filter(x => (x.izleme_yuzde || 0) >= 90).map(x => 'v:' + x.video_id));
  const testler = new Set([...izleme.filter(x => x.test_toplam).map(x => 't:' + x.video_id)]);
  const bugun = isoTr(Date.now()), pzt = gunEkle(bugun, -hg(bugun));
  const takvim = [];
  for (let i = 0; i < 14; i++) {
    const t = gunEkle(pzt, i);
    for (const x of isler) if (planVar(x, t)) takvim.push({
      tarih: t, tur: x.tur, baslik: x.baslik, ders: x.ders || '', bas: x.bas || '', bit: x.bit || '',
      bitti: !!x.tamam?.includes(t) || izlendi.has(x.kaynak) || testler.has(x.kaynak),
    });
  }
  takvim.sort((a, b) => (a.tarih + (a.bas || '99')).localeCompare(b.tarih + (b.bas || '99')));

  return {
    videoSayisi: videolar.size,
    dersler: izleme.map(x => ({
      baslik: videolar.get(x.video_id)?.title || x.video_title || 'Ders', yuzde: Math.round(x.izleme_yuzde || 0),
      soru: x.soru_toplam ? [x.soru_dogru || 0, x.soru_toplam] : null, test: x.test_toplam ? [x.test_dogru || 0, x.test_toplam] : null,
      takildi: isaretSay[x.video_id] || 0, sinif: videolar.has(x.video_id), zaman: ms(x.updatedAt),
    })).sort((a, b) => b.zaman - a.zaman),
    testler: cozum.map(x => ({ baslik: x.baslik || 'Test', dogru: x.dogru || 0, yanlis: x.yanlis || 0, bos: x.bos || 0, soru: x.soru || 0, sure: x.sure || 0, zaman: ms(x.tarih) }))
      .sort((a, b) => b.zaman - a.zaman).slice(0, 100),
    notlar: notlar.map(x => ({ yil: x.yil, ders: x.ders, donem: x.donem, sinav: x.sinav, puan: x.puan })),
    denemeler: deneme.map(x => ({
      tur: x.type, bicim: x.format || '', ad: x.title || 'Deneme', tarih: x.date || '', net: Number(x.total_net) || 0,
      dersler: (x.subjects || []).map(s => ({ ad: s.name, dogru: s.dogru || 0, yanlis: s.yanlis || 0, net: Number(s.net) || 0 })),
    })).sort((a, b) => b.tarih.localeCompare(a.tarih)).slice(0, 60),
    puan: { yp: p.yp || 0, seri: p.seri ? { n: p.seri.n || 0, son: p.seri.son || '' } : null, zaman: ms(p.guncel) },
    takvim, bugun, haftaBasi: pzt,
  };
}

async function veliOzet(app, db, u, body) {
  const tel = veliTelefon(u);
  let epostalar;
  if (tel) {
    const v = (await db.doc('veliler/' + tel).get()).data();
    if (!v) throw new Hata(403, 'Veli girişin kapatılmış. Ömer Hoca\'ya ulaş.');
    epostalar = v.ogrenciler || [];
  } else if (googleMi(u)) epostalar = [u.email];
  else throw new Hata(403, 'Bu işlem için yetkin yok.');
  const cocuklar = (await Promise.all(epostalar.map(e => ogrenciBul(db, e)))).filter(Boolean);
  if (!cocuklar.length) throw new Hata(404, tel ? 'Hesabına bağlı bir öğrenci yok. Ömer Hoca\'ya ulaş.' : 'Bu Gmail adresiyle kayıtlı bir öğrenci yok.');
  const sira = Number.isInteger(body.sira) && cocuklar[body.sira] ? body.sira : 0, c = cocuklar[sira];
  return {
    cocuklar: cocuklar.map(x => ({ ad: x.name || 'Öğrenci', sinif: x.grade || '', avatar: x.avatar || null })), sira,
    ozelDers: !!c.phone, ...await cocukOzeti(app, db, c),
  };
}

// ---------------------------------------------------------------- Yönetici: özel ders velileri
const sifreDuzelt = v => { const s = String(v || ''); if (s.length < 6 || s.length > 100) throw new Hata(400, 'Şifre en az 6 karakter olmalı.'); return s; };

async function veliHesap(auth, tel, sifre, ad) {      // hesabı açar ya da şifresini yeniler
  const email = tel + VELI_ALAN;
  const eski = await auth.getUserByEmail(email).catch(e => { if (e.code === 'auth/user-not-found') return null; throw e; });
  if (!eski) { await auth.createUser({ email, password: sifre, ...(ad ? { displayName: ad } : {}) }); return; }
  await auth.updateUser(eski.uid, { password: sifre, ...(ad ? { displayName: ad } : {}) });
  await auth.revokeRefreshTokens(eski.uid);
}
async function veliAyir(auth, db, tel, ogrenci) {     // öğrenciyle bağını koparır; başka çocuğu yoksa hesabı kapatır
  const ref = db.doc('veliler/' + tel), v = (await ref.get()).data();
  if (!v) return;
  const kalan = (v.ogrenciler || []).filter(e => e !== ogrenci);
  if (kalan.length) { await ref.update({ ogrenciler: kalan }); return; }
  await ref.delete();
  const h = await auth.getUserByEmail(tel + VELI_ALAN).catch(e => { if (e.code === 'auth/user-not-found') return null; throw e; });
  if (h) await auth.deleteUser(h.uid);
}

async function yonetici(app, db, body) {
  const auth = getAuth(app);
  const bagli = async e => (await db.collection('veliler').where('ogrenciler', 'array-contains', e).get()).docs.map(d => ({ telefon: d.id, ...d.data() }));
  if (body.islem === 'ayar') {
    if (typeof body.acik === 'boolean') await ayarRef(db).set({ acik: body.acik }, { merge: true });
    return { acik: await kayitAcik(db) };
  }
  const ogrenci = metin(body.ogrenci, 120);
  if (body.islem === 'veli-liste') return { veliler: (await bagli(ogrenci)).map(v => ({ telefon: v.telefon, ad: v.ad || '', cocuk: (v.ogrenciler || []).length })) };
  if (body.islem === 'veli-temizle') { for (const v of await bagli(ogrenci)) await veliAyir(auth, db, v.telefon, ogrenci); return { ok: true }; }

  const tel = telefonDuzelt(body.telefon);
  if (!tel) throw new Hata(400, 'Geçerli bir cep telefonu numarası gir (05XX XXX XX XX).');
  const ref = db.doc('veliler/' + tel);
  if (body.islem === 'veli-ekle') {
    const o = await ogrenciBul(db, ogrenci);
    if (!o) throw new Hata(404, 'Öğrenci bulunamadı.');
    if (!o.phone) throw new Hata(400, 'Sistem öğrencisinin velisi, çocuğunun Gmail hesabıyla girer.');
    const eski = (await ref.get()).data();
    if (eski?.ogrenciler?.includes(o.email)) throw new Hata(409, 'Bu numara zaten bu öğrencinin velisi.');
    // Aynı veli ikinci çocuğa bağlanırken şifre boş bırakılabilir; eski şifresi geçerli kalır
    if (!eski || body.sifre) await veliHesap(auth, tel, sifreDuzelt(body.sifre), metin(body.ad, 60));
    await ref.set({
      ad: metin(body.ad, 60) || eski?.ad || '', ogrenciler: [...(eski?.ogrenciler || []), o.email],
      ...(eski ? {} : { createdAt: FieldValue.serverTimestamp() }),
    }, { merge: true });
    return { ok: true, telefon: tel, eskiVeli: !!eski };
  }
  if (!(await ref.get()).exists) throw new Hata(404, 'Bu numarada bir veli yok.');
  if (body.islem === 'veli-sifre') { await veliHesap(auth, tel, sifreDuzelt(body.sifre)); return { ok: true }; }
  if (body.islem === 'veli-kaldir') { await veliAyir(auth, db, tel, ogrenci); return { ok: true }; }
  throw new Hata(400, 'Bilinmeyen işlem.');
}

async function isle(req) {
  const app = getAdminApp(), db = veritabani(app), body = req.body || {};
  let u;
  try { u = await getAuth(app).verifyIdToken((req.headers.authorization || '').replace(/^Bearer /, '')); }
  catch { throw new Hata(401, 'Oturum doğrulanamadı. Tekrar giriş yap.'); }
  const admin = u.email === ADMIN_EMAIL && u.email_verified === true;

  if (body.islem === 'durum') {
    if (admin) return { rol: 'yonetici' };
    const tel = veliTelefon(u);
    if (tel) return { rol: (await db.doc('veliler/' + tel).get()).exists ? 'veli' : 'yok' };
    if (await ogrenciBul(db, u.email)) return { rol: 'ogrenci' };
    return googleMi(u) ? { rol: 'yeni', acik: await kayitAcik(db) } : { rol: 'yok' };
  }
  if (body.islem === 'veli-ozet') return veliOzet(app, db, u, body);
  if (body.islem === 'kayit') {
    if (!googleMi(u) || admin) throw new Hata(403, 'Kayıt için Google hesabınla giriş yap.');
    if (await ogrenciBul(db, u.email)) return { ok: true };
    if (!await kayitAcik(db)) throw new Hata(403, 'Yeni kayıtlar şu an kapalı.');
    const ad = metin(body.ad, 60);
    if (ad.length < 2) throw new Hata(400, 'Adını ve soyadını yaz.');
    if (!SINIFLAR.includes(body.sinif)) throw new Hata(400, 'Sınıfını seç.');
    if (body.onay !== true) throw new Hata(400, 'Devam etmek için koşulları onayla.');
    await db.doc('approved_students/' + u.email).set({
      name: ad, grade: body.sinif, email: u.email, tur: 'sistem', onay: FieldValue.serverTimestamp(), createdAt: FieldValue.serverTimestamp(),
    });
    return { ok: true };
  }
  if (body.islem === 'sinif') {
    const o = await ogrenciBul(db, u.email);
    if (!o || !googleMi(u) || o.phone) throw new Hata(403, 'Sınıfını öğretmenin değiştirebilir.');
    if (!SINIFLAR.includes(body.sinif)) throw new Hata(400, 'Sınıfını seç.');
    await o.ref.update({ grade: body.sinif });
    return { ok: true };
  }
  if (!admin) throw new Hata(403, 'Bu işlem için yetkin yok.');
  return yonetici(app, db, body);
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Sadece POST isteği kabul edilir.' });
  res.setHeader?.('Cache-Control', 'no-store');
  try { return res.status(200).json(await isle(req)); }
  catch (err) {
    if (err instanceof Hata) return res.status(err.kod).json({ message: err.message });
    console.error('giriş hatası', err);
    return res.status(500).json({ message: 'İşlem yapılamadı. Biraz sonra tekrar dene.' });
  }
};
