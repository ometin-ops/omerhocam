// Ders videosu için video arası çoktan seçmeli sorular üretir (Claude API).
// Sadece admin çağırabilir. Üretilen sorular kaydedilmez; admin panelinde
// öğretmen kontrol edip düzelttikten sonra videoyla birlikte kaydedilir.
//
// Gerekli Vercel ortam değişkenleri:
//   ANTHROPIC_API_KEY        = Anthropic Console > API Keys bölümünden alınan anahtar
//   FIREBASE_SERVICE_ACCOUNT = (zaten var) admin oturumunu doğrulamak için

const { initializeApp, getApps, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const AnthropicModule = require('@anthropic-ai/sdk');
const { betaZodOutputFormat } = require('@anthropic-ai/sdk/helpers/beta/zod');
const { z } = require('zod');

const Anthropic = AnthropicModule.default || AnthropicModule;
const ADMIN_EMAIL = 'omerfarukmetin037@gmail.com';

function getAdminApp() {
  if (getApps().length) return getApps()[0];
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT ortam değişkeni tanımlı değil.');
  return initializeApp({ credential: cert(JSON.parse(raw)) });
}

const QuestionSet = z.object({
  sorular: z.array(z.object({
    soru: z.string(),
    secenekler: z.array(z.string()),
    dogru: z.number().int(),
    cozum: z.string(),
  })),
});

const SYSTEM = `Sen Türkiye'de ortaokul ve lise öğrencilerine matematik öğreten deneyimli bir öğretmensin.
Bir ders videosunun arasında öğrenciye sorulacak, konuyu pekiştiren çoktan seçmeli sorular hazırlıyorsun.

Kurallar:
- Sorular verilen konu ve sınıf düzeyine uygun, MEB müfredatı ve LGS/YKS tarzında olsun.
- Kolaydan zora doğru sırala; ilk sorular videonun başındaki temel bilgiyi, son sorular ileri uygulamayı ölçsün.
- Her sorunun tek bir doğru cevabı olsun. Cevabı kendin baştan çözerek doğrula; şıklardan yalnızca biri doğru olmalı.
- Yanlış şıklar öğrencilerin sık yaptığı hatalardan gelsin (rastgele sayılar olmasın).
- Şekil, grafik veya tablo gerektiren soru yazma; soru metinden anlaşılabilsin.
- Matematiksel ifadeleri düz metin ve Unicode ile yaz (ör. 2³, √12, ½, ×, ÷, ≤). LaTeX, Markdown veya HTML kullanma.
- Şıklara "A)", "B)" gibi harf ekleme; sadece şıkkın içeriğini yaz.
- "dogru" alanı doğru şıkkın 0'dan başlayan sırasıdır (A=0, B=1, ...).
- Çözüm kısa, adım adım ve öğrencinin anlayacağı sade Türkçe ile olsun (en fazla 5-6 cümle).`;

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Sadece POST isteği kabul edilir.' });
  }

  // Admin doğrulaması
  try {
    const token = (req.headers.authorization || '').replace(/^Bearer /, '');
    const decoded = await getAuth(getAdminApp()).verifyIdToken(token);
    if (decoded.email !== ADMIN_EMAIL) {
      return res.status(403).json({ message: 'Bu işlem için yetkiniz yok.' });
    }
  } catch (err) {
    const msg = String(err?.message || '').includes('FIREBASE_SERVICE_ACCOUNT') ? err.message : 'Oturum doğrulanamadı. Tekrar giriş yapın.';
    return res.status(401).json({ message: msg });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ message: 'ANTHROPIC_API_KEY ortam değişkeni Vercel\'de tanımlı değil.' });
  }

  const body = req.body || {};
  const title = String(body.title || '').trim().slice(0, 200);
  const konu = String(body.konu || '').trim().slice(0, 100);
  const grade = String(body.grade || '').trim().slice(0, 40);
  const description = String(body.description || '').trim().slice(0, 1500);
  const count = Math.min(10, Math.max(1, parseInt(body.count, 10) || 6));
  if (!title && !konu) {
    return res.status(400).json({ message: 'Soru üretmek için önce başlık ya da konu yaz.' });
  }

  const gradeNum = parseInt((grade.match(/\d+/) || ['0'])[0], 10);
  const optionCount = gradeNum >= 9 ? 5 : 4; // Lise (YKS) 5 şık, ortaokul (LGS) 4 şık
  const level = !grade || grade === 'Tümü' ? 'ortaokul ve lise öğrencileri (karışık düzey)' : grade;

  const prompt = `Video başlığı: ${title || '(yok)'}
Konu: ${konu || '(başlıktan çıkar)'}
Sınıf düzeyi: ${level}
${description ? `Öğretmenin video açıklaması: ${description}\n` : ''}
Bu video için ${count} adet çoktan seçmeli soru hazırla. Her soruda tam ${optionCount} şık olsun.`;

  try {
    const client = new Anthropic();
    const response = await client.beta.messages.parse({
      model: 'claude-opus-5-5',
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: {
        effort: 'high',
        format: betaZodOutputFormat(QuestionSet),
      },
      system: SYSTEM,
      messages: [{ role: 'user', content: prompt }],
    });

    if (response.stop_reason === 'refusal') {
      return res.status(422).json({ message: 'Yapay zekâ bu konu için soru üretmedi. Başlığı ya da konuyu değiştirip tekrar dene.' });
    }
    if (response.stop_reason === 'max_tokens' || !response.parsed_output) {
      return res.status(502).json({ message: 'Sorular tamamlanamadı. Daha az soru isteyip tekrar dene.' });
    }

    // Biçim kontrolü: şık sayısı ve doğru cevap sırası geçerli olanları al
    const sorular = response.parsed_output.sorular
      .map(q => ({
        soru: String(q.soru || '').trim(),
        secenekler: (q.secenekler || []).map(s => String(s).trim()).filter(Boolean),
        dogru: q.dogru,
        cozum: String(q.cozum || '').trim(),
      }))
      .filter(q => q.soru && q.secenekler.length >= 2 && q.secenekler.length <= 5
        && Number.isInteger(q.dogru) && q.dogru >= 0 && q.dogru < q.secenekler.length);

    if (!sorular.length) {
      return res.status(502).json({ message: 'Geçerli soru üretilemedi. Tekrar dene.' });
    }
    return res.status(200).json({ sorular, model: response.model });
  } catch (err) {
    console.error('soru-uret hatası:', err);
    if (err instanceof Anthropic.AuthenticationError) {
      return res.status(500).json({ message: 'Anthropic API anahtarı geçersiz. Vercel\'deki ANTHROPIC_API_KEY değerini kontrol et.' });
    }
    if (err instanceof Anthropic.PermissionDeniedError) {
      return res.status(500).json({ message: 'Anthropic hesabında bu işlem için izin yok (ödeme bilgisi ya da bakiye eksik olabilir).' });
    }
    if (err instanceof Anthropic.RateLimitError) {
      return res.status(429).json({ message: 'Çok sık istek gönderildi. Biraz bekleyip tekrar dene.' });
    }
    if (err instanceof Anthropic.BadRequestError) {
      return res.status(400).json({ message: 'İstek reddedildi: ' + err.message });
    }
    if (err instanceof Anthropic.APIConnectionError) {
      return res.status(502).json({ message: 'Yapay zekâ servisine bağlanılamadı. Tekrar dene.' });
    }
    if (err instanceof Anthropic.APIError) {
      return res.status(502).json({ message: 'Yapay zekâ servisinde geçici bir sorun var. Biraz sonra tekrar dene.' });
    }
    return res.status(500).json({ message: 'Sunucu hatası: ' + err.message });
  }
};

// Diğer API fonksiyonları yönetici kontrolünde aynı adresi kullanır (api/_ortak.js)
module.exports.ADMIN_EMAIL = ADMIN_EMAIL;
