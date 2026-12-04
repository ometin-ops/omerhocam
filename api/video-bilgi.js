// YouTube video bilgilerini getirir (başlık, yayın tarihi, açıklama, süre, bölümler).
// Yönetici video eklerken formu otomatik doldurmak için kullanılır. Sadece yönetici çağırabilir.
// Ücretsizdir: YouTube API anahtarı gerekmez, videonun sayfası okunur
// ("Liste dışı" videolar da olur, "Gizli" videolar olmaz).

const { initializeApp, getApps, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { ADMIN_EMAIL } = require('./ogrenci-hesap.js');

function getAdminApp() {
  if (getApps().length) return getApps()[0];
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT ortam değişkeni tanımlı değil.');
  return initializeApp({ credential: cert(JSON.parse(raw)) });
}

// Sayfadaki "ytInitialPlayerResponse = {...};" JSON'unu çıkarır
function extractPlayerResponse(html) {
  const start = html.indexOf('ytInitialPlayerResponse = {');
  if (start === -1) return null;
  const i = html.indexOf('{', start);
  let depth = 0, inStr = false, esc = false;
  for (let j = i; j < html.length; j++) {
    const c = html[j];
    if (inStr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) {
      try { return JSON.parse(html.slice(i, j + 1)); } catch { return null; }
    }
  }
  return null;
}

// Açıklamadaki "0:00 Giriş" satırlarından bölüm listesi
function chaptersFrom(desc) {
  const out = [];
  for (const line of String(desc || '').split('\n')) {
    const m = line.match(/^\s*[-–•]?\s*\(?((?:\d{1,2}:)?\d{1,2}:\d{2})\)?\s*[-–:|]?\s*(.+?)\s*$/);
    if (!m) continue;
    const sec = m[1].split(':').map(Number).reduce((a, n) => a * 60 + n, 0);
    out.push({ zaman: sec, baslik: m[2].slice(0, 80) });
  }
  // YouTube'daki gibi: en az 2 bölüm ve ilki 0:00 olmalı
  return out.length >= 2 && out[0].zaman === 0 ? out : [];
}

// ISO tarihini Türkiye saatine göre YYYY-AA-GG yapar
function trDate(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return null;
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

// Videonun sayfasından bilgileri okur; bulunamazsa hata fırlatır (err.durum = 404)
async function videoBilgi(id) {
  const r = await fetch(`https://www.youtube.com/watch?v=${id}&hl=tr`, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
      'Accept-Language': 'tr-TR,tr;q=0.9',
      Cookie: 'CONSENT=YES+cb; SOCS=CAI',
    },
  });
  const pr = extractPlayerResponse(await r.text());
  const vd = pr?.videoDetails;
  const mf = pr?.microformat?.playerMicroformatRenderer || {};
  if (!vd || vd.videoId !== id) {
    const status = pr?.playabilityStatus?.status;
    throw Object.assign(new Error(status && status !== 'OK' ? 'Video bulunamadı ya da "Gizli". YouTube\'da "Liste dışı" ya da "Herkese açık" yap.' : 'Video bilgileri okunamadı.'), { durum: 404 });
  }
  const description = vd.shortDescription || '';
  return ({
    title: vd.title || '',
    description,
    tarih: trDate(mf.publishDate || mf.uploadDate),
    sure: Number(vd.lengthSeconds) || null,
    bolumler: chaptersFrom(description),
  });
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Sadece POST isteği kabul edilir.' });

  try {
    const decoded = await getAuth(getAdminApp()).verifyIdToken((req.headers.authorization || '').replace(/^Bearer /, ''));
    if (decoded.email !== ADMIN_EMAIL) return res.status(403).json({ message: 'Bu işlem için yetkiniz yok.' });
  } catch {
    return res.status(401).json({ message: 'Oturum doğrulanamadı. Tekrar giriş yapın.' });
  }

  const id = String((req.body || {}).id || '');
  if (!/^[\w-]{11}$/.test(id)) return res.status(400).json({ message: 'Geçersiz YouTube video kimliği.' });

  try {
    return res.status(200).json(await videoBilgi(id));
  } catch (err) {
    if (err.durum) return res.status(err.durum).json({ message: err.message });
    console.error('video-bilgi hata', err);
    return res.status(502).json({ message: 'YouTube\'a ulaşılamadı. Bilgileri elle yazabilirsin.' });
  }
};
module.exports.videoBilgi = videoBilgi;
