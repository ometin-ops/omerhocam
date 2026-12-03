// API fonksiyonlarının ortak yardımcıları (dosya adı "_" ile başladığı için Vercel bunu ayrı bir uç nokta yapmaz).
const { initializeApp, getApps, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');

function getAdminApp() {
  if (getApps().length) return getApps()[0];
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT ortam değişkeni tanımlı değil.');
  return initializeApp({ credential: cert(JSON.parse(raw)) });
}

// Yönetici değilse cevabı gönderir ve false döner
async function adminMi(req, res) {
  const { ADMIN_EMAIL } = require('./soru-uret.js');
  try {
    const token = (req.headers.authorization || '').replace(/^Bearer /, '');
    const decoded = await getAuth(getAdminApp()).verifyIdToken(token);
    if (!ADMIN_EMAIL || decoded.email !== ADMIN_EMAIL) { res.status(403).json({ message: 'Bu işlem için yetkiniz yok.' }); return false; }
    return true;
  } catch (err) {
    const msg = String(err?.message || '').includes('FIREBASE_SERVICE_ACCOUNT') ? err.message : 'Oturum doğrulanamadı. Tekrar giriş yapın.';
    res.status(401).json({ message: msg });
    return false;
  }
}

// Drive'daki ("Bağlantıya sahip olan herkes" ile paylaşılmış) dosyayı indir
async function driveIndir(id) {
  const r = await fetch(`https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; omerhocam-pdf/1.0)' },
    redirect: 'follow',
  });
  const type = r.headers.get('content-type') || '';
  if (!r.ok || type.includes('text/html')) {
    const e = new Error('PDF açılamadı. Drive\'da dosyanın paylaşımı "Bağlantıya sahip olan herkes" olmalı.');
    e.status = 403; throw e;
  }
  return Buffer.from(await r.arrayBuffer());
}

// Anthropic hatalarını Türkçe mesaja çevir
function aiHatasi(Anthropic, err) {
  if (err instanceof Anthropic.AuthenticationError) return [500, 'Anthropic API anahtarı geçersiz. Vercel\'deki ANTHROPIC_API_KEY değerini kontrol et.'];
  if (err instanceof Anthropic.PermissionDeniedError) return [500, 'Anthropic hesabında bu işlem için izin yok (ödeme bilgisi ya da bakiye eksik olabilir).'];
  if (err instanceof Anthropic.RateLimitError) return [429, 'Çok sık istek gönderildi. Biraz bekleyip tekrar dene.'];
  if (err instanceof Anthropic.BadRequestError) return [400, 'İstek reddedildi: ' + err.message];
  if (err instanceof Anthropic.APIConnectionError) return [502, 'Yapay zekâ servisine bağlanılamadı. Tekrar dene.'];
  if (err instanceof Anthropic.APIError) return [502, 'Yapay zekâ servisinde geçici bir sorun var. Biraz sonra tekrar dene.'];
  return [500, 'Sunucu hatası: ' + err.message];
}

module.exports = { getAdminApp, adminMi, driveIndir, aiHatasi };
