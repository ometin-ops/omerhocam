// Otomatik ekleme: yöneticinin kaydettiği YouTube oynatma listelerindeki yeni videoları siteye ekler,
// başlığında "Kalemo" geçenleri ("6MAT1 Kalemo" gibi) aynı kodlu dersin ikinci anlatımı yapar,
// Google Drive klasörlerindeki PDF'leri ("6MAT1.pdf" gibi) aynı kodlu videoya bağlar.
//
// Ne zaman çalışır?
//  - Her gün bir kez Vercel zamanlayıcısı ile (vercel.json > crons)
//  - Öğrenci ya da yönetici paneli açıldığında (en fazla 15 dakikada bir)
//  - Yönetici "Şimdi eşitle"ye bastığında (hemen)
//
// İşlemler (POST, body.islem):
//   durum  (yönetici)  -> kayıtlı kaynaklar ve son eşitleme raporu
//   kaydet (yönetici)  -> kaynak listesini kaydet: [{ tur: 'youtube'|'drive', id, grade, baslik }]
//   esitle (herkes, giriş yapmış) -> eşitle (yönetici zorla: true ile beklemeden)
// Ayarlar Firestore'da ayarlar/otomatik belgesinde durur; sunucu yönetici yetkisiyle yazar.

const fs = require('fs');
const path = require('path');
const { initializeApp, getApps, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue, Timestamp } = require('firebase-admin/firestore');
const { ADMIN_EMAIL } = require('./ogrenci-hesap.js');
const { listeOku } = require('./oynatma-listesi.js');
const { videoBilgi } = require('./video-bilgi.js');

const BEKLE_MS = 15 * 60 * 1000;   // panel açılışlarında en sık eşitleme aralığı
const TUR_BASI_EN_FAZLA = 20;      // bir eşitlemede en fazla bu kadar yeni video (kalanı sonrakinde)
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

function getAdminApp() {
  if (getApps().length) return getApps()[0];
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT ortam değişkeni tanımlı değil.');
  return initializeApp({ credential: cert(JSON.parse(raw)) });
}

// Sitenin müfredat dosyası (konular.js) tarayıcı modülü; burada aynı kodu kullanmak için okunur
let mufredat = null;
function konular() {
  if (mufredat) return mufredat;
  // Dosya olduğu gibi (export'lu) ya da Vercel'in CommonJS'e çevirdiği haliyle gelebilir; ikisi de desteklenir
  const src = fs.readFileSync(path.join(process.cwd(), 'konular.js'), 'utf8').replace(/^export /gm, '');
  const mod = { exports: {} };
  const sonuc = new Function('exports', 'module', 'require', `${src}
return typeof konuListesi === 'function' ? { konuListesi, videoKonusu, konuBul, videoDersi } : null;`)(mod.exports, mod, require);
  mufredat = sonuc || (mod.exports.konuListesi ? mod.exports : null);
  if (!mufredat) throw new Error('Müfredat dosyası okunamadı.');
  return mufredat;
}

const ytId = v => v.video_id || String(v.url || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/)?.[1] || null;
const kalemoMu = s => /kalemo/i.test(s || '');
// "6MAT1", "6 FEN 2", "6TÜR3" -> "6MAT1", "6FEN2", "6TUR3"
const kodBul = s => { const m = String(s || '').match(/(?:^|[^\d])(\d{1,2})\s*(MAT|FEN|T[UÜ]R)\s*(\d{1,2})(?!\d)/i); return m ? `${Number(m[1])}${/^t/i.test(m[2]) ? 'TUR' : m[2].toUpperCase()}${Number(m[3])}` : null; };
const DERSLER = ['matematik', 'turkce', 'fen'];

// Drive klasöründeki dosyalar: [{ id, ad }] (klasör "Bağlantıya sahip olan herkes" ile paylaşılmalı)
async function klasorOku(id) {
  const r = await fetch(`https://drive.google.com/embeddedfolderview?id=${id}`, { headers: { 'User-Agent': UA } });
  if (r.status === 401 || r.status === 403) throw new Error('Drive klasörü paylaşıma kapalı. "Bağlantıya sahip olan herkes" yap.');
  if (!r.ok) throw new Error('Drive klasörü bulunamadı.');
  const html = await r.text();
  const out = [];
  const re = /id="entry-([\w-]{20,})"[\s\S]*?flip-entry-title">([^<]*)</g;
  let m;
  while ((m = re.exec(html))) out.push({ id: m[1], ad: m[2].replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim() });
  return out;
}

async function esitle(db) {
  const ayar = (await db.doc('ayarlar/otomatik').get()).data() || {};
  const kaynaklar = ayar.kaynaklar || [];
  const rapor = { eklenen: [], kalemo: [], pdf: [], hatalar: [] };
  if (!kaynaklar.length) return rapor;
  const { konuListesi, videoKonusu, konuBul, videoDersi } = konular();

  const snap = await db.collection('videolar').get();
  const videolar = snap.docs.map(d => ({ ref: d.ref, ...d.data() }));
  // Öğrenciler videoları sınıfa göre sorgular; sınıfı hiç yazılmamış eski kayıtlar "Tümü" olsun ki kaybolmasın
  for (const v of videolar.filter(v => v.grade == null)) { await v.ref.update({ grade: 'Tümü' }); v.grade = 'Tümü'; }
  const var_ = new Set(videolar.flatMap(v => [ytId(v), v.kalemo_id]).filter(Boolean));
  const bekleyenKalemo = [];         // ders videoları eklendikten sonra bağlanır

  // 1) YouTube listelerindeki yeni videolar
  let kalan = TUR_BASI_EN_FAZLA;
  for (const k of kaynaklar.filter(k => k.tur === 'youtube')) {
    let liste;
    try { liste = await listeOku(k.id); } catch (err) { rapor.hatalar.push(`${k.baslik || k.id}: ${err.message}`); continue; }
    const ks = konuListesi(k.grade);
    for (const v of liste.videolar) {
      if (var_.has(v.id)) continue;
      if (kalemoMu(v.title)) { bekleyenKalemo.push({ ...v, grade: k.grade, ders: k.ders }); continue; }
      if (kalan-- <= 0) break;
      let info = {};
      try { info = await videoBilgi(v.id); } catch { /* bilgisiz ekle */ }
      const title = (info.title || v.title).slice(0, 120);
      const ders = videoDersi({ title, ders: k.ders });
      const konu = videoKonusu({ title, ders }, ks);
      const data = {
        title, url: `https://youtu.be/${v.id}`, grade: k.grade, ders,
        konuId: konu?.id || null, tarih: info.tarih || null, sure: info.sure || null, description: (info.description || '').slice(0, 1500),
        siklik: 'orta', sorular: [], test: [], bolumler: info.bolumler || [], pdfler: [], kind: 'youtube', video_id: v.id,
        otomatik: true, kaynak: k.id, createdAt: FieldValue.serverTimestamp(),
      };
      if (konu) data.konu = konu.ad;
      const ref = await db.collection('videolar').add(data);
      videolar.push({ ref, ...data });
      var_.add(v.id);
      rapor.eklenen.push(title);
    }
  }

  // 1b) Kalemo anlatımları -> aynı kodlu (yoksa aynı konulu) dersin ikinci videosu
  for (const v of bekleyenKalemo) {
    if (var_.has(v.id)) continue;
    const kod = kodBul(v.title), ks = konuListesi(v.grade), konu = videoKonusu({ title: v.title, ders: v.ders }, ks);
    const bos = videolar.filter(x => !x.kalemo_url);
    const hedef = (kod && bos.find(x => kodBul(x.title) === kod))
      || (konu && bos.find(x => x.konuId === konu.id || (!x.konuId && x.grade === v.grade && videoKonusu(x, ks)?.id === konu.id)));
    if (!hedef) continue;             // dersi henüz yok (ya da zaten Kalemo anlatımı var); sonraki eşitlemede yine denenir
    let info = {};
    try { info = await videoBilgi(v.id); } catch { /* bölümsüz bağla */ }
    const ek = { kalemo_url: `https://youtu.be/${v.id}`, kalemo_id: v.id, kalemo_bolumler: info.bolumler || [] };
    await hedef.ref.update({ ...ek, updatedAt: FieldValue.serverTimestamp() });
    Object.assign(hedef, ek);
    var_.add(v.id);
    rapor.kalemo.push(`${v.title} → ${hedef.title}`);
  }

  // 2) Drive klasörlerindeki PDF'ler -> aynı kodlu (yoksa aynı konulu ilk) video
  for (const k of kaynaklar.filter(k => k.tur === 'drive')) {
    let dosyalar;
    try { dosyalar = await klasorOku(k.id); } catch (err) { rapor.hatalar.push(`${k.baslik || 'Drive klasörü'}: ${err.message}`); continue; }
    const ks = konuListesi(k.grade);
    for (const f of dosyalar.filter(f => /\.pdf$/i.test(f.ad))) {
      if (videolar.some(v => (v.pdfler || []).some(p => p.drive_id === f.id))) continue;   // zaten bağlı
      const kod = kodBul(f.ad);
      let hedef = kod ? videolar.find(v => kodBul(v.title) === kod) : null;
      if (!hedef) {
        const konu = videoKonusu({ title: f.ad.replace(/\.pdf$/i, ''), ders: k.ders }, ks);
        if (konu) hedef = videolar.find(v => v.konuId === konu.id || (!v.konuId && videoKonusu(v, ks)?.id === konu.id));
      }
      if (!hedef) continue;   // videosu henüz yok; video gelince sonraki eşitlemede bağlanır
      const konuAd = hedef.konuId ? konuBul(hedef.konuId)?.ad : null;
      const pdf = { ad: (konuAd ? `${konuAd} çalışma kâğıdı` : f.ad.replace(/\.pdf$/i, '')).slice(0, 120), tur: 'calisma', drive_id: f.id };
      hedef.pdfler = [...(hedef.pdfler || []), pdf];
      await hedef.ref.update({ pdfler: hedef.pdfler, updatedAt: FieldValue.serverTimestamp() });
      rapor.pdf.push(`${f.ad} → ${hedef.title}`);
    }
  }
  return rapor;
}

// Aynı anda iki eşitleme olmasın, panel açılışlarında 15 dakikada bir
async function sirayaAl(db, zorla) {
  const ref = db.doc('ayarlar/otomatik');
  return db.runTransaction(async tx => {
    const d = (await tx.get(ref)).data() || {};
    const son = d.sonEsitleme?.toMillis?.() || 0;
    if (!zorla && Date.now() - son < BEKLE_MS) return false;
    if (zorla && Date.now() - son < 15 * 1000) return false;   // çift tıklamaya karşı
    tx.set(ref, { sonEsitleme: Timestamp.now() }, { merge: true });
    return true;
  });
}

async function calistir(db, zorla) {
  if (!(await sirayaAl(db, zorla))) return { atlandi: true };
  let rapor;
  try { rapor = await esitle(db); }
  catch (err) { console.error('otomatik-ekle hata', err); rapor = { eklenen: [], kalemo: [], pdf: [], hatalar: [err.message] }; }
  await db.doc('ayarlar/otomatik').set({ sonRapor: { ...rapor, zaman: Timestamp.now() } }, { merge: true });
  return rapor;
}

let dbTek = null;
function veritabani(app) {
  if (dbTek) return dbTek;
  dbTek = getFirestore(app);
  dbTek.settings({ preferRest: true });   // sunucusuz ortamda gRPC bağlantısı takılabiliyor
  return dbTek;
}

async function isle(req, res) {
  const app = getAdminApp();
  const db = veritabani(app);

  // Günlük zamanlayıcı (Vercel Cron GET isteği atar)
  if (req.method === 'GET') {
    // CRON_SECRET tanımlıysa ve doğruysa beklemeden; değilse en fazla 15 dakikada bir (dışarıdan çağrılara karşı)
    const gizli = process.env.CRON_SECRET;
    const r = await calistir(db, !!gizli && req.headers.authorization === `Bearer ${gizli}`);
    return res.status(200).json({ atlandi: !!r.atlandi, eklenen: r.eklenen?.length || 0, pdf: r.pdf?.length || 0, hata: r.hatalar?.length || 0 });
  }
  if (req.method !== 'POST') return res.status(405).json({ message: 'Sadece POST isteği kabul edilir.' });

  let email;
  try { email = (await getAuth(app).verifyIdToken((req.headers.authorization || '').replace(/^Bearer /, ''))).email; }
  catch { return res.status(401).json({ message: 'Oturum doğrulanamadı. Tekrar giriş yapın.' }); }
  const yonetici = email === ADMIN_EMAIL;
  const body = req.body || {};

  try {
    if (body.islem === 'esitle') return res.status(200).json(await calistir(db, yonetici && body.zorla === true));
    if (!yonetici) return res.status(403).json({ message: 'Bu işlem için yetkiniz yok.' });

    if (body.islem === 'durum') {
      const d = (await db.doc('ayarlar/otomatik').get()).data() || {};
      return res.status(200).json({
        kaynaklar: d.kaynaklar || [],
        sonRapor: d.sonRapor ? { ...d.sonRapor, zaman: d.sonRapor.zaman?.toMillis?.() || null } : null,
      });
    }
    if (body.islem === 'kaydet') {
      const kaynaklar = (Array.isArray(body.kaynaklar) ? body.kaynaklar : []).slice(0, 40).map(k => ({
        tur: k.tur === 'drive' ? 'drive' : 'youtube',
        id: String(k.id || ''),
        grade: String(k.grade || '').slice(0, 40),
        ders: DERSLER.includes(k.ders) ? k.ders : 'matematik',
        baslik: String(k.baslik || '').slice(0, 120),
      })).filter(k => /^[\w-]{10,80}$/.test(k.id) && k.grade);
      await db.doc('ayarlar/otomatik').set({ kaynaklar }, { merge: true });
      return res.status(200).json({ kaynaklar });
    }
    return res.status(400).json({ message: 'Bilinmeyen işlem.' });
  } catch (err) {
    console.error('otomatik-ekle hata', err);
    return res.status(500).json({ message: 'İşlem yapılamadı: ' + err.message });
  }
}

module.exports = async function handler(req, res) {
  try { return await isle(req, res); }
  catch (err) {
    console.error('otomatik-ekle beklenmeyen hata', err);
    if (err?.code === 7 || /PERMISSION_DENIED/.test(err?.message || '')) {
      return res.status(500).json({ message: 'Sunucunun Firestore izni yok. Google Cloud Console > IAM\'de Vercel\'deki hizmet hesabına "Cloud Datastore User" rolünü ver.' });
    }
    return res.status(500).json({ message: 'Eşitleme yapılamadı: ' + (err?.message || 'bilinmeyen hata') });
  }
};
