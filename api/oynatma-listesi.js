// YouTube oynatma listesindeki videoları getirir (kimlik, başlık, süre, sıra).
// Yönetici bir listedeki videoları siteye toplu eklemek için kullanır. Sadece yönetici çağırabilir.
// Ücretsizdir: YouTube API anahtarı gerekmez, listenin sayfası okunur.
// Liste "Herkese açık" ya da "Liste dışı" olmalı ("Gizli" listeler okunamaz).

const { initializeApp, getApps, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { ADMIN_EMAIL } = require('./ogrenci-hesap.js');

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const MAX_SAYFA = 15; // en fazla ~1500 video

function getAdminApp() {
  if (getApps().length) return getApps()[0];
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT ortam değişkeni tanımlı değil.');
  return initializeApp({ credential: cert(JSON.parse(raw)) });
}

// Sayfadaki "<ad> = {...};" JSON'unu çıkarır
function extractJson(html, marker) {
  const start = html.indexOf(marker);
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

// Liste öğelerini ve devam belirtecini toplar (YouTube'un yeni "lockupViewModel" ve eski "playlistVideoRenderer" biçimleri)
function topla(kok, videolar, gorulen) {
  let devam = null;
  (function gez(o) {
    if (!o || typeof o !== 'object') return;
    if (o.lockupViewModel) {
      const l = o.lockupViewModel;
      if (l.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO' && l.contentId && !gorulen.has(l.contentId)) {
        gorulen.add(l.contentId);
        const s = JSON.stringify(l.contentImage || {}).match(/"text":"(\d{1,2}(?::\d{2}){1,2})"/);
        videolar.push({ id: l.contentId, title: l.metadata?.lockupMetadataViewModel?.title?.content || '', sure: s ? s[1] : '' });
      }
      return;
    }
    if (o.playlistVideoRenderer) {
      const v = o.playlistVideoRenderer;
      if (v.videoId && !gorulen.has(v.videoId)) {
        gorulen.add(v.videoId);
        videolar.push({ id: v.videoId, title: v.title?.runs?.map(r => r.text).join('') || v.title?.simpleText || '', sure: v.lengthText?.simpleText || '' });
      }
      return;
    }
    const cont = o.continuationItemRenderer || o.continuationItemViewModel;
    if (cont) {
      const t = JSON.stringify(cont).match(/"token":"([^"]+)"/);
      if (t && !devam) devam = t[1];   // ilk belirteç listenin kendisine ait
      return;
    }
    for (const k in o) gez(o[k]);
  })(kok);
  return devam;
}

// Listeyi okur: { baslik, videolar: [{ id, title, sure, sira }] }; okunamazsa hata fırlatır (err.durum = HTTP kodu)
async function listeOku(list) {
  const hata = (durum, msg) => Object.assign(new Error(msg), { durum });
  const r = await fetch(`https://www.youtube.com/playlist?list=${list}&hl=tr`, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'tr-TR,tr;q=0.9', Cookie: 'CONSENT=YES+cb; SOCS=CAI' },
  });
  const html = await r.text();
  const data = extractJson(html, 'ytInitialData = {');
  if (!data) throw hata(502, 'Oynatma listesi okunamadı.');
  const baslik = data.metadata?.playlistMetadataRenderer?.title
    || (html.match(/<title>([^<]*)<\/title>/)?.[1] || '').replace(/\s*-\s*YouTube\s*$/, '');
  const videolar = [], gorulen = new Set();
  // Sadece listenin kendi içeriği (yan önerileri karıştırmamak için)
  let devam = topla(data.contents, videolar, gorulen);
  if (!videolar.length && !devam) throw hata(404, 'Listede video bulunamadı. Liste "Gizli" ise "Liste dışı" ya da "Herkese açık" yap.');
  // 100'den fazla video varsa sonraki sayfalar
  const surum = html.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/)?.[1] || '2.20240101.00.00';
  for (let s = 0; devam && s < MAX_SAYFA; s++) {
    const r2 = await fetch('https://www.youtube.com/youtubei/v1/browse?prettyPrint=false', {
      method: 'POST',
      headers: { 'User-Agent': UA, 'Content-Type': 'application/json', Cookie: 'CONSENT=YES+cb; SOCS=CAI' },
      body: JSON.stringify({ context: { client: { clientName: 'WEB', clientVersion: surum, hl: 'tr', gl: 'TR' } }, continuation: devam }),
    });
    if (!r2.ok) break;
    const j = await r2.json();
    devam = topla(j.onResponseReceivedActions || j, videolar, gorulen);
  }
  return { baslik, videolar: videolar.map((v, i) => ({ ...v, sira: i + 1 })) };
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Sadece POST isteği kabul edilir.' });

  try {
    const decoded = await getAuth(getAdminApp()).verifyIdToken((req.headers.authorization || '').replace(/^Bearer /, ''));
    if (decoded.email !== ADMIN_EMAIL) return res.status(403).json({ message: 'Bu işlem için yetkiniz yok.' });
  } catch {
    return res.status(401).json({ message: 'Oturum doğrulanamadı. Tekrar giriş yapın.' });
  }

  const list = String((req.body || {}).list || '');
  if (!/^[\w-]{10,64}$/.test(list)) return res.status(400).json({ message: 'Geçersiz oynatma listesi bağlantısı.' });

  try {
    return res.status(200).json(await listeOku(list));
  } catch (err) {
    if (err.durum) return res.status(err.durum).json({ message: err.message });
    console.error('oynatma-listesi hata', err);
    return res.status(502).json({ message: 'YouTube\'a ulaşılamadı. Biraz sonra tekrar dene.' });
  }
};
module.exports.listeOku = listeOku;
