// Google Drive'daki yazılı PDF'ini site üzerinden aktarır; böylece PDF sitede açılıp
// üzerine kalemle yazılabilir (tarayıcı Drive dosyasını doğrudan okuyamıyor).
// Sadece giriş yapmış kullanıcılar çağırabilir. Dosya Drive'da "Bağlantıya sahip olan herkes" ile paylaşılmalı.

const { initializeApp, getApps, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { Readable } = require('stream');

function getAdminApp() {
  if (getApps().length) return getApps()[0];
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT ortam değişkeni tanımlı değil.');
  return initializeApp({ credential: cert(JSON.parse(raw)) });
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ message: 'Sadece GET isteği kabul edilir.' });

  try {
    await getAuth(getAdminApp()).verifyIdToken((req.headers.authorization || '').replace(/^Bearer /, ''));
  } catch {
    return res.status(401).json({ message: 'Oturum doğrulanamadı. Tekrar giriş yapın.' });
  }

  const id = String(req.query.id || '');
  if (!/^[\w-]{20,100}$/.test(id)) return res.status(400).json({ message: 'Geçersiz dosya kimliği.' });

  try {
    const r = await fetch(`https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; omerhocam-pdf/1.0)' },
      redirect: 'follow',
    });
    const type = r.headers.get('content-type') || '';
    if (!r.ok || type.includes('text/html')) {
      return res.status(403).json({ message: 'PDF açılamadı. Drive\'da dosyanın paylaşımı "Bağlantıya sahip olan herkes" olmalı.' });
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Cache-Control', 'private, max-age=3600');
    const len = r.headers.get('content-length');
    if (len) res.setHeader('Content-Length', len);
    Readable.fromWeb(r.body).pipe(res);
  } catch (err) {
    console.error('pdf aktarma hatası', err);
    return res.status(502).json({ message: 'Drive\'a ulaşılamadı. "PDF indir" ile açmayı dene.' });
  }
};
