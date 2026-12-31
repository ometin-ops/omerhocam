// "Dünyam" oyunu: öğrencinin yıldız puanla (YP) kurduğu şehir, spor tesisi ve kasaba.
// kasaba/{uid} = { a: { sehir: [yapı], spor: [yapı], kasaba: [yapı] }, p: { sehir: ['3,0'], ... }, v: sürüm, guncel }
//   yapı = { t: tür, x, z: kare, y: yön 0-3, r: renk 0-5, s: yükseltme 2-3 (1 ise yazılmaz) }, p = satın alınan arsalar 'bx,bz'
// Harcama ayrı tutulmaz, haritadaki yapılardan ve arsa sayısından hesaplanır; puanlar belgesindeki YP hiç azalmaz (seviye ve liderlik etkilenmez).
// İşlemler (POST, body.islem): oku · yaz { a, p, v }  (bütün harita gönderilir, burada baştan doğrulanır)
const { initializeApp, getApps, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { ADMIN_EMAIL } = require('./ogrenci-hesap.js');
const KAT = require('../sehir-katalog.json');

const ALANLAR = Object.keys(KAT.alan), B = KAT.blok, ARSA = KAT.arsa, SAHIL = ARSA.z[1] + 1;   // SAHIL: kumsal şeridinin arsa satırı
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

const bas = (x, z) => x >= ARSA.bas[0] && x <= ARSA.bas[1] && z >= ARSA.bas[0] && z <= ARSA.bas[1];
const bol = n => Math.floor(n / B);
const urun = t => typeof t === 'string' && Object.prototype.hasOwnProperty.call(KAT.urun, t) ? KAT.urun[t] : null;

// Satın alınan arsalar: harita içinde, tekrarsız ve açık alana bitişik zincir hâlinde olmalı
function arsalar(liste, bozuk) {
  if (!Array.isArray(liste) || liste.length > 25) bozuk();
  const kalan = new Set(), acik = new Set();
  for (const k of liste) {
    const m = typeof k === 'string' && /^(-?\d),(-?\d)$/.exec(k), x = m && +m[1], z = m && +m[2];
    if (!m || k !== `${x},${z}` || !tam(x, ...ARSA.x) || !tam(z, ...ARSA.z) || bas(x, z) || kalan.has(k)) bozuk();
    kalan.add(k);
  }
  const var_ = (x, z) => bas(x, z) || acik.has(`${x},${z}`);
  for (let degisti = true; degisti;) {
    degisti = false;
    for (const k of kalan) { const [x, z] = k.split(',').map(Number); if (var_(x + 1, z) || var_(x - 1, z) || var_(x, z + 1) || var_(x, z - 1)) { acik.add(k); kalan.delete(k); degisti = true; } }
  }
  if (kalan.size) bozuk();
  return var_;
}

// Haritayı baştan kurar: bilinmeyen alanlar atılır, kural dışı yapı isteği reddettirir
// eski: kayıtlı harita. Fiyat ya da seviye sonradan değişirse öğrencinin kurduğu yapılar korunur:
// elindeki türler seviye kilidine takılmaz, harcaması eskisini aşmadıkça puan sınırına takılmaz.
const deger = e => (urun(e.t)?.yp || 0) * (KAT.kat[(e.s || 1) - 1] || 0);
const arsaDeger = n => n * ARSA.fiyat + ARSA.artis * n * (n - 1) / 2;
function dogrula(a, p, yp, eski = {}) {
  const bozuk = () => { throw new Hata(400, 'Harita kaydedilemedi. Sayfayı yenileyip tekrar dene.'); };
  if (!a || typeof a !== 'object' || !p || typeof p !== 'object') bozuk();
  const sonuc = { a: {}, p: {} }, sv = seviye(yp); let toplam = 0, adet = 0;
  const eskiler = Object.values(sahileTasi(eski.a)).flat(), vardi = new Set(eskiler.map(e => e.t));
  const eskiToplam = eskiler.reduce((t, e) => t + deger(e), 0) + ALANLAR.reduce((t, k) => t + arsaDeger((eski.p?.[k] || []).length), 0);
  for (const alan of ALANLAR) {
    const liste = a[alan] === undefined ? [] : a[alan], dolu = new Set(), yer = p[alan] === undefined ? [] : p[alan], var_ = arsalar(yer, bozuk);
    sonuc.a[alan] = []; sonuc.p[alan] = [...yer]; toplam += arsaDeger(yer.length);
    if (!Array.isArray(liste) || (adet += liste.length) > KAT.enCok) bozuk();
    for (const e of liste) {
      const u = e && urun(e.t), s = e?.s === undefined ? 1 : e.s;
      if (!u || (u.a !== alan && u.a !== 'sus' && u.a !== 'plaj') || !tam(e.y, 0, 3) || !tam(e.r, 0, 5) || !tam(s, 1, u.yk ? 3 : 1) || !tam(e.x, ARSA.x[0] * B, ARSA.x[1] * B + B - 1) || !tam(e.z, ARSA.z[0] * B, SAHIL * B + B - 1)) bozuk();
      if (u.sv > sv && !vardi.has(e.t)) throw new Hata(403, `${u.ad} ${u.sv}. seviyede açılıyor.`);
      const [w, d] = e.y % 2 ? [u.d, u.w] : [u.w, u.d], bx = bol(e.x), bz = bol(e.z), sahilde = bz === SAHIL;
      if (bx !== bol(e.x + w - 1) || bz !== bol(e.z + d - 1) || !var_(bx, sahilde ? SAHIL - 1 : bz)) bozuk();
      // Kara yapısı karaya, sahil yapısı kumsala, iskele kumsalın denize bakan ucuna kurulur
      if (sahilde ? !u.yer : u.yer && u.yer !== 'her') bozuk();
      if (u.yer === 'kiyi' && (e.y || e.z + d !== SAHIL * B + B)) bozuk();
      for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { const k = (e.x + i) * 100 + e.z + j; if (dolu.has(k)) bozuk(); dolu.add(k); }
      toplam += deger(e); sonuc.a[alan].push({ t: e.t, x: e.x, z: e.z, y: e.y, r: e.r, ...(s > 1 && { s }) });
    }
  }
  if (toplam > Math.max(yp + KAT.hediye, eskiToplam)) throw new Hata(402, 'Yıldız puanın yetmiyor.');
  return sonuc;
}

// Sahil gelmeden önce karaya kurulmuş plaj yapılarını kumsala taşır; yer yoksa kaldırır (puanı döner)
function sahileTasi(a = {}) {
  const sonuc = {};
  for (const alan of ALANLAR) {
    const liste = a[alan] || [], karada = e => { const y = urun(e.t)?.yer; return (y === 'plaj' || y === 'kiyi') && bol(e.z) !== SAHIL; };
    sonuc[alan] = liste.filter(e => !karada(e));
    for (const e of liste.filter(karada)) {
      const { w, d } = KAT.urun[e.t]; let yeni = null;
      for (let x = 0; x < 3 * B && !yeni; x++) for (let z = SAHIL * B; z + d <= SAHIL * B + B && !yeni; z++) if (bol(x) === bol(x + w - 1) && !sonuc[alan].some(q => { const u = KAT.urun[q.t], [m, n] = q.y % 2 ? [u.d, u.w] : [u.w, u.d]; return x < q.x + m && q.x < x + w && z < q.z + n && q.z < z + d; })) yeni = { ...e, x, z, y: 0 };
      if (yeni) sonuc[alan].push(yeni);
    }
  }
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
  if (body.islem === 'oku') { const v = (await ref.get()).data(); return { a: sahileTasi(v?.a), p: v?.p || {}, v: v?.v || 0 }; }
  if (body.islem === 'yaz') {
    return db.runTransaction(async tx => {
      const eski = (await tx.get(ref)).data(), v = eski?.v || 0;
      const yp = (await tx.get(db.doc('puanlar/' + u.email.toLowerCase()))).data()?.yp || 0;
      if (body.v !== v) throw new Hata(409, 'Haritan başka bir ekranda değişmiş, son hâli yüklendi.');
      tx.set(ref, { ...dogrula(body.a, body.p === undefined ? eski?.p || {} : body.p, yp, eski), v: v + 1, guncel: FieldValue.serverTimestamp() });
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
