// Öğrenci giriş hesaplarını yöneten sunucu fonksiyonu (sadece admin çağırabilir).
// İşlemler: olustur (telefon + şifre ile hesap aç), sifre (şifre değiştir), sil.
//
// Not: Bu fonksiyon sadece Firebase Authentication hesaplarıyla ilgilenir.
// approved_students (izin listesi) kaydını admin-ogrenciler.html sayfası, yöneticinin
// kendi oturumuyla Firestore'a yazar/siler.
//
// Gerekli Vercel ortam değişkeni:
//   FIREBASE_SERVICE_ACCOUNT = Firebase Console > Proje Ayarları > Hizmet Hesapları >
//   "Yeni özel anahtar oluştur" ile indirilen JSON dosyasının tüm içeriği.

const { initializeApp, getApps, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');

const ADMIN_EMAIL = 'omerfarukmetin037@gmail.com';
const STUDENT_EMAIL_DOMAIN = 'ogrenci.omerhocam.com';

function getAdminApp() {
  if (getApps().length) return getApps()[0];
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT ortam değişkeni tanımlı değil.');
  return initializeApp({ credential: cert(JSON.parse(raw)) });
}

// "0532 123 45 67", "+90 532...", "532..." → "905321234567"
function normalizePhone(input) {
  let digits = String(input || '').replace(/\D/g, '');
  if (digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length === 10) digits = '90' + digits;
  if (!/^905\d{9}$/.test(digits)) return null;
  return digits;
}

function phoneToEmail(phone) {
  return `${phone}@${STUDENT_EMAIL_DOMAIN}`;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Sadece POST isteği kabul edilir.' });
  }

  let auth;
  try {
    auth = getAuth(getAdminApp());
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }

  // Çağıranın admin olduğunu doğrula
  const token = (req.headers.authorization || '').replace(/^Bearer /, '');
  try {
    const decoded = await auth.verifyIdToken(token);
    if (decoded.email !== ADMIN_EMAIL) {
      return res.status(403).json({ message: 'Bu işlem için yetkiniz yok.' });
    }
  } catch {
    return res.status(401).json({ message: 'Oturum doğrulanamadı. Tekrar giriş yapın.' });
  }

  const { action, phone, password, name } = req.body || {};
  const normalized = normalizePhone(phone);
  if (!normalized) {
    return res.status(400).json({ message: 'Geçerli bir cep telefonu numarası girin (05XX XXX XX XX).' });
  }
  const email = phoneToEmail(normalized);

  try {
    if (action === 'olustur') {
      if (!name || !String(name).trim()) {
        return res.status(400).json({ message: 'Öğrenci adı gerekli.' });
      }
      if (!password || String(password).length < 6) {
        return res.status(400).json({ message: 'Şifre en az 6 karakter olmalı.' });
      }
      const displayName = String(name).trim();
      try {
        await auth.createUser({ email, password: String(password), displayName });
      } catch (err) {
        if (err.code !== 'auth/email-already-exists') throw err;
        // Hesap daha önce açılmış (ör. yarım kalan bir ekleme): şifre ve adı güncelle.
        // İzin listesinde zaten kayıtlı olup olmadığını sayfa kendisi kontrol eder.
        const user = await auth.getUserByEmail(email);
        await auth.updateUser(user.uid, { password: String(password), displayName });
      }
      return res.status(200).json({ success: true, email, phone: normalized });
    }

    if (action === 'sifre') {
      if (!password || String(password).length < 6) {
        return res.status(400).json({ message: 'Şifre en az 6 karakter olmalı.' });
      }
      const user = await auth.getUserByEmail(email);
      await auth.updateUser(user.uid, { password: String(password) });
      // Eski oturumları kapat
      await auth.revokeRefreshTokens(user.uid);
      return res.status(200).json({ success: true });
    }

    if (action === 'sil') {
      try {
        const user = await auth.getUserByEmail(email);
        await auth.deleteUser(user.uid);
      } catch (err) {
        if (err.code !== 'auth/user-not-found') throw err;
      }
      return res.status(200).json({ success: true });
    }

    return res.status(400).json({ message: 'Bilinmeyen işlem.' });
  } catch (err) {
    console.error('ogrenci-hesap hatası:', err);
    if (err.code === 'auth/user-not-found') {
      return res.status(404).json({ message: 'Bu numaraya ait öğrenci hesabı bulunamadı.' });
    }
    return res.status(500).json({ message: 'Sunucu hatası: ' + err.message });
  }
};

// Diğer sunucu fonksiyonları yönetici kontrolü için kullanır
module.exports.ADMIN_EMAIL = ADMIN_EMAIL;
