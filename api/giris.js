// Giriş, kayıt ve veli takibi.
//
// İki kapı vardır:
//   Özel ders     -> öğrenci ve veli, öğretmenin tanımladığı telefon + şifreyle girer
//                    (905XXXXXXXXX@ogrenci.omerhocam.com / 905XXXXXXXXX@veli.omerhocam.com)
//   Sisteme giriş -> herkes kendi Google hesabıyla girer. Veli, çocuğunun gönderdiği tek kullanımlık
//                    bağlantıyla (kodla) bir kez bağlanır; öğretmenin bir şey yapması gerekmez.
//                    Bir hesap ya öğrencidir ya veli: ikisi birden olamaz.
//
// İşlemler (POST, body.islem):
//   durum                      -> { rol: 'yonetici' | 'ogrenci' | 'veli' | 'yeni', acik }
//   kayit   { ad, sinif, onay }  (Google hesabı)  -> sistem öğrencisi kaydı açar
//   sinif   { sinif }            (sistem öğrencisi) -> sınıfını değiştirir
//   veli-kod { tur }             (sistem öğrencisi) -> { kod, son }: tek kullanımlık. tur 'baglanti': WhatsApp bağlantısı, 24 saat;
//                                tur 'kod': elle yazılan 6 haneli kod, 15 dakika. Aynı türden öncekini geçersiz kılar
//   velilerim / veli-cikar { id }  (sistem öğrencisi) -> bağlı velileri görür, bağı kaldırır
//   veli-bagla { kod, onay, donustur? }  (Google hesabı) -> hesabı veli olarak çocuğa bağlar
//   cocuk-cikar { sira }         (Google velisi) -> çocukla bağı kaldırır
//   rehber                       (sistem öğrencisi) -> veli ekleme rehberi görüldü, bir daha açılmaz
//   hesap-sil { onay: true }     (Google hesabı: öğrenci ya da veli) -> hesabı ve bütün verilerini kalıcı siler
//   veli-ozet { sira }           (veli) -> çocuğun durumu (salt okunur özet)
//   ayar { acik? } / veli-liste / veli-ekle / veli-sifre / veli-kaldir / veli-temizle   (yönetici)
//
// Belgeler: veliler/{905XXXXXXXXX} (özel ders) · veliler/g_{uid} (Google velisi) · veli_kodlari/{kodun özeti}
// veliler, veli_kodlari ve ayarlar koleksiyonlarını yalnızca sunucu okur ve yazar; tarayıcıya kapalıdır.

const crypto = require('crypto');
const { initializeApp, getApps, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { ADMIN_EMAIL } = require('./ogrenci-hesap.js');

const VELI_ALAN = '@veli.omerhocam.com';
const SINIFLAR = ['5. Sınıf', '6. Sınıf', '7. Sınıf', '8. Sınıf (LGS)', '9. Sınıf', '10. Sınıf', '11. Sınıf', '12. Sınıf (YKS)'];
const VELI_EN_FAZLA = 4, COCUK_EN_FAZLA = 6;      // bir öğrencinin velisi / bir velinin çocuğu
const KOD_HARF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', KOD_BOY = 8;   // bağlantıdaki kod; karışan 0/O ve 1/I yok
const KISA_SURE = 15 * 60 * 1000, YANLIS_EN_FAZLA = 5;     // 6 haneli kodun ömrü; aynı sürede hesap başına yanlış deneme hakkı
const TR_FARK = 3 * 60 * 60 * 1000, GUN = 864e5;

class Hata extends Error { constructor(kod, mesaj, neden) { super(mesaj); this.kod = kod; this.neden = neden; } }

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
const kodOzet = k => crypto.createHash('sha256').update(k).digest('hex');
const googleVeli = u => 'veliler/g_' + u.uid;
const bagliVeliler = async (db, email) => (await db.collection('veliler').where('ogrenciler', 'array-contains', email).get()).docs.map(d => ({ id: d.id, ...d.data() }));
// "ayse.kaya@gmail.com" -> "ay…a@gmail.com"
const gizle = e => { const [a, b] = String(e || '').split('@'); return b ? `${a.slice(0, 2)}…${a.slice(-1)}@${b}` : ''; };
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
    db.collection('videolar').where('grade', 'in', [...new Set([ogr.grade || '', 'Tümü', ''])]).select('title', 'grade').get(),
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
  if (!tel && !googleMi(u)) throw new Hata(403, 'Bu işlem için yetkin yok.');
  const v = (await db.doc(tel ? 'veliler/' + tel : googleVeli(u)).get()).data();
  if (!v && tel) throw new Hata(403, 'Veli girişin kapatılmış. Ömer Hoca\'ya ulaş.');
  if (!v && await ogrenciBul(db, u.email)) throw new Hata(403, 'Bu Gmail bir öğrenci hesabı.', 'ogrenci');
  const cocuklar = (await Promise.all((v?.ogrenciler || []).map(e => ogrenciBul(db, e)))).filter(Boolean);
  if (!cocuklar.length) throw new Hata(404, tel ? 'Hesabına bağlı bir öğrenci yok. Ömer Hoca\'ya ulaş.' : 'Henüz bir çocuğa bağlı değilsiniz.', tel ? undefined : 'bagsiz');
  const sira = Number.isInteger(body.sira) && cocuklar[body.sira] ? body.sira : 0, c = cocuklar[sira];
  return {
    cocuklar: cocuklar.map(x => ({ ad: x.name || 'Öğrenci', sinif: x.grade || '', avatar: x.avatar || null })), sira,
    ozelDers: !!c.phone, google: !tel, ...await cocukOzeti(app, db, c),
  };
}

// ---------------------------------------------------------------- Veli bağlama (sistem)
async function kodUret(db, u, ogr, tur) {
  if ((await bagliVeliler(db, ogr.email)).length >= VELI_EN_FAZLA) throw new Hata(409, `En fazla ${VELI_EN_FAZLA} veli bağlanabilir. Yenisini eklemek için birini kaldır.`);
  const kol = db.collection('veli_kodlari'), kisa = tur === 'kod';
  const eski = await kol.where('ogrenci', '==', ogr.email).get();
  await Promise.all(eski.docs.filter(d => (d.data().kisa === true) === kisa || d.data().son < Date.now()).map(d => d.ref.delete()));
  const son = Date.now() + (kisa ? KISA_SURE : GUN);
  for (let i = 0; i < 8; i++) {
    const kod = kisa ? String(crypto.randomInt(1e6)).padStart(6, '0') : Array.from({ length: KOD_BOY }, () => KOD_HARF[crypto.randomInt(KOD_HARF.length)]).join('');
    const ref = kol.doc(kodOzet(kod));
    const oldu = await db.runTransaction(async tx => {      // başka öğrencinin geçerli kodunun üstüne yazma
      const x = (await tx.get(ref)).data();
      if (x && x.son > Date.now()) return false;
      tx.set(ref, { ogrenci: ogr.email, kisa, son });
      return true;
    });
    if (oldu) return { kod, son };
  }
  throw new Hata(503, 'Kod oluşturulamadı. Tekrar dene.');
}
// 6 haneli kod tahmin edilemesin: hesap başına 15 dakikada en fazla 5 yanlış. Hesap silinip açılınca sıfırlanmasın diye e-postanın özetine yazılır
const denemeRef = (db, u) => db.doc('veli_deneme/' + kodOzet(u.email));
async function denemeSay(db, u, geri = false) {
  const ref = denemeRef(db, u);
  await db.runTransaction(async tx => {
    const d = (await tx.get(ref)).data(), t = Date.now(), n = d && d.son > t ? d.n : 0;
    if (geri) { if (n) tx.set(ref, { n: n - 1, son: d.son }); return; }
    if (n >= YANLIS_EN_FAZLA) throw new Hata(429, 'Çok fazla yanlış kod denendi. 15 dakika sonra tekrar deneyin ya da çocuğunuzdan WhatsApp bağlantısı isteyin.');
    tx.set(ref, { n: n + 1, son: n ? d.son : t + KISA_SURE });
  });
}
// Yanlışlıkla öğrenci olarak açılmış, hiç kullanılmamış bir hesap mı?
async function bosOgrenci(db, email) {
  const l = await Promise.all(['izleme', 'cozumler', 'notlar', 'denemeler'].map(c => db.collection(c).where('student_email', '==', email).limit(1).get()));
  return l.every(x => x.empty) && !(await bagliVeliler(db, email)).length;
}
async function veliBagla(db, u, body) {
  if (!googleMi(u)) throw new Hata(403, 'Bağlanmak için kendi Google hesabınızla giriş yapın.');
  if (body.onay !== true) throw new Hata(400, 'Devam etmek için koşulları onaylayın.');
  const kod = String(body.kod || '').toLocaleUpperCase('en-US').replace(/[^A-Z0-9]/g, '');
  const kodRef = kod.length === KOD_BOY || /^\d{6}$/.test(kod) ? db.doc('veli_kodlari/' + kodOzet(kod)) : null;
  const yanlis = () => new Hata(404, 'Kod geçersiz ya da süresi dolmuş. Çocuğunuz profilinden yeni bir kod ya da bağlantı oluştursun.', 'kod');
  if (kodRef) await denemeSay(db, u);
  const k = kodRef && (await kodRef.get()).data();
  if (!k || k.son < Date.now()) throw yanlis();
  await denemeSay(db, u, true);                  // doğru kod deneme hakkından düşmez (sayaç sıfırlanmaz: araya kendi kodunu sokup sınırı aşamasın)
  if (k.ogrenci === u.email) throw new Hata(409, 'Bu, çocuğunuzun Gmail hesabı. Kendi Gmail hesabınızla giriş yapın.', 'ogrenci');
  const cocuk = await ogrenciBul(db, k.ogrenci);
  if (!cocuk) throw yanlis();
  const kendi = await ogrenciBul(db, u.email);
  if (kendi) {
    if (kendi.phone || !await bosOgrenci(db, u.email)) throw new Hata(409, 'Bu Gmail bir öğrenci hesabı olarak kullanılıyor. Kendi Gmail hesabınızla giriş yapın.', 'ogrenci');
    if (body.donustur !== true) throw new Hata(409, 'Bu Gmail sistemde öğrenci olarak kayıtlı ama hiç kullanılmamış.', 'donustur');
  }
  const ref = db.doc(googleVeli(u));
  await db.runTransaction(async tx => {         // kod aynı anda iki kişi tarafından kullanılamasın
    const [kd, vd] = [await tx.get(kodRef), await tx.get(ref)];
    if (!kd.exists) throw yanlis();
    const v = vd.data(), l = v?.ogrenciler || [];
    if (!l.includes(cocuk.email) && l.length >= COCUK_EN_FAZLA) throw new Hata(409, `En fazla ${COCUK_EN_FAZLA} çocuk bağlanabilir.`);
    tx.delete(kodRef);
    if (kendi) tx.delete(kendi.ref);
    tx.set(ref, {
      ad: metin(u.name, 60), email: u.email, ogrenciler: l.includes(cocuk.email) ? l : [...l, cocuk.email],
      ...(v ? {} : { onay: FieldValue.serverTimestamp(), createdAt: FieldValue.serverTimestamp() }),
    }, { merge: true });
  });
  return { ok: true, ad: cocuk.name || 'Öğrenci' };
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
  if (tel.startsWith('g_')) { await ref.update({ ogrenciler: [] }); return; }   // Google velisi yeni kodla yeniden bağlanabilir
  await ref.delete();
  const h = await auth.getUserByEmail(tel + VELI_ALAN).catch(e => { if (e.code === 'auth/user-not-found') return null; throw e; });
  if (h) await auth.deleteUser(h.uid);
}

// ---------------------------------------------------------------- Hesap silme (sistem)
async function hepsiniSil(sorgu) {
  for (;;) {
    const s = await sorgu.limit(200).get();
    await Promise.all(s.docs.map(d => d.ref.delete()));
    if (s.docs.length < 200) return;
  }
}
async function hesapSil(app, db, u) {
  const auth = getAuth(app), e = u.email, o = await ogrenciBul(db, e);
  if (o?.phone) throw new Hata(403, 'Hesabını öğretmenin silebilir. Ömer Hoca\'ya yaz.');
  const den = (await denemeRef(db, u).get()).data();
  if (den && den.son < Date.now()) await denemeRef(db, u).delete();
  // Önce öğrenci kaydı: açık kalan bir sekme silme sürerken yeni veri yazamasın. Yarıda kalırsa işlem yeniden çağrılabilir.
  if (o) await o.ref.delete();
  for (const v of await bagliVeliler(db, e)) await veliAyir(auth, db, v.id, e);
  const c = ad => db.collection(ad);
  await Promise.all([
    ...['izleme', 'cozumler', 'notlar', 'denemeler', 'anlamadim', 'homeworks', 'qa_box', 'weekly_schedule'].map(ad => hepsiniSil(c(ad).where('student_email', '==', e))),
    hepsiniSil(c('pdfs').where('assigned_to', '==', e)),
    hepsiniSil(c('yorumlar').where('author_email', '==', e)),
    hepsiniSil(c('veli_kodlari').where('ogrenci', '==', e)),
    hepsiniSil(c('kutuphane_sohbet').where('uid', '==', u.uid)),
    hepsiniSil(c('halat_oyuncular').where('uid', '==', u.uid)),
    hepsiniSil(c('halat_odalar').where('kurucu', '==', u.uid)),
    hepsiniSil(c('talepler').where('uid', '==', u.uid)),
    ...['puanlar/' + e, 'planlar/' + u.uid, 'kutuphane/' + u.uid, 'liderlik/' + u.uid, 'kasaba/' + u.uid, googleVeli(u)].map(yol => db.doc(yol).delete()),
  ]);
  await auth.deleteUser(u.uid).catch(err => { if (err.code !== 'auth/user-not-found') throw err; });
  return { ok: true };
}

async function yonetici(app, db, body) {
  const auth = getAuth(app);
  if (body.islem === 'ayar') {
    if (typeof body.acik === 'boolean') await ayarRef(db).set({ acik: body.acik }, { merge: true });
    return { acik: await kayitAcik(db) };
  }
  const ogrenci = metin(body.ogrenci, 120);
  if (body.islem === 'veli-liste') return { veliler: (await bagliVeliler(db, ogrenci)).map(v => ({ id: v.id, telefon: v.id.startsWith('g_') ? '' : v.id, email: v.email || '', ad: v.ad || '', cocuk: (v.ogrenciler || []).length })) };
  if (body.islem === 'veli-temizle') { for (const v of await bagliVeliler(db, ogrenci)) await veliAyir(auth, db, v.id, ogrenci); return { ok: true }; }

  if (body.islem === 'veli-kaldir' && /^g_[\w-]{1,128}$/.test(body.id || '')) { await veliAyir(auth, db, body.id, ogrenci); return { ok: true }; }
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
    if (googleMi(u) && (await db.doc(googleVeli(u)).get()).exists) return { rol: 'veli' };
    return googleMi(u) ? { rol: 'yeni', acik: await kayitAcik(db) } : { rol: 'yok' };
  }
  if (body.islem === 'veli-ozet') return veliOzet(app, db, u, body);
  if (body.islem === 'kayit') {
    if (!googleMi(u) || admin) throw new Hata(403, 'Kayıt için Google hesabınla giriş yap.');
    if (await ogrenciBul(db, u.email)) return { ok: true };
    if ((await db.doc(googleVeli(u)).get()).exists) throw new Hata(409, 'Bu Gmail bir veli hesabı. Öğrenci için başka bir Google hesabı kullan.');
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
  if (body.islem === 'hesap-sil') {
    if (admin || !googleMi(u)) throw new Hata(403, 'Bu hesabı öğretmen silebilir.');
    if (body.onay !== true) throw new Hata(400, 'Silme işlemi onaylanmadı.');
    return hesapSil(app, db, u);
  }
  if (body.islem === 'rehber') {
    const o = googleMi(u) ? await ogrenciBul(db, u.email) : null;
    if (o && !o.phone) await o.ref.update({ rehber: true });
    return { ok: true };
  }
  if (body.islem === 'veli-bagla' && !admin) return veliBagla(db, u, body);
  if (body.islem === 'cocuk-cikar') {
    const v = googleMi(u) && (await db.doc(googleVeli(u)).get()).data();
    // sıra, veli-ozet'teki listeyle aynıdır (kaydı silinmiş çocuklar listede yoktur)
    const e = (await Promise.all((v?.ogrenciler || []).map(x => ogrenciBul(db, x)))).filter(Boolean)[body.sira]?.email;
    if (!e) throw new Hata(404, 'Bağlı çocuk bulunamadı.');
    await db.doc(googleVeli(u)).update({ ogrenciler: v.ogrenciler.filter(x => x !== e) });
    return { ok: true };
  }
  if (['veli-kod', 'velilerim', 'veli-cikar'].includes(body.islem) && !admin) {
    const o = googleMi(u) ? await ogrenciBul(db, u.email) : null;
    if (!o || o.phone) throw new Hata(403, 'Velini öğretmenin ekler.');
    if (body.islem === 'veli-kod') return kodUret(db, u, o, body.tur);
    const l = (await bagliVeliler(db, o.email)).filter(v => v.id.startsWith('g_'));
    if (body.islem === 'velilerim') return { veliler: l.map(v => ({ id: v.id, ad: v.ad || 'Veli', email: gizle(v.email) })) };
    const v = l.find(x => x.id === body.id);
    if (v) await veliAyir(getAuth(app), db, v.id, o.email);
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
    if (err instanceof Hata) return res.status(err.kod).json({ message: err.message, ...(err.neden ? { neden: err.neden } : {}) });
    console.error('giriş hatası', err);
    return res.status(500).json({ message: 'İşlem yapılamadı. Biraz sonra tekrar dene.' });
  }
};
