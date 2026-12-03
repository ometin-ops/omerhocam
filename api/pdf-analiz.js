// Yönetici: Drive'daki yazılı / test PDF'ini yapay zekâya okutur (Claude API).
// Tek tıkla: başlık, sınıf, ders, dönem, yazılı no, soru sayısı, şık sayısı ve her sorunun cevabı.
//  - PDF'te cevap anahtarı varsa cevaplar oradan okunur.
//  - Yoksa yapay zekâ soruları kendisi çözer; emin olmadıklarını işaretler (öğretmen kontrol eder).
//  - Her sorunun sayfadaki yaklaşık yeri de döner (metni olmayan taranmış PDF'ler için).
// Sonuç kaydedilmez; yönetici panelinde form doldurulur, öğretmen kontrol edip kaydeder.
//
// Gerekli Vercel ortam değişkenleri: ANTHROPIC_API_KEY, FIREBASE_SERVICE_ACCOUNT (ikisi de soru-uret için zaten var)

const AnthropicModule = require('@anthropic-ai/sdk');
const { betaZodOutputFormat } = require('@anthropic-ai/sdk/helpers/beta/zod');
const { z } = require('zod');
const { adminMi, driveIndir, aiHatasi } = require('./_ortak.js');

const Anthropic = AnthropicModule.default || AnthropicModule;
const MAX_MB = 24;

const SYSTEM = `Sen Türkiye'de ortaokul ve lise öğretmenlerine yardım eden, sınav kâğıtlarını titizlikle inceleyen bir asistansın.
Sana bir yazılı sınav, test ya da çalışma kâğıdı PDF'i veriliyor. Görevin kâğıdı okuyup bilgilerini ve cevaplarını çıkarmak.

Kurallar:
- Sınıf, ders, dönem ve kaçıncı yazılı olduğu bilgisini başlıktan, üst bilgiden ve soruların konusundan çıkar. Emin değilsen en olası değeri seç; hiç ipucu yoksa dönem/yazılı için 0 yaz.
- Başlık kısa olsun (ör. "Matematik 1. Dönem 1. Yazılı", "Üslü Sayılar Tarama Testi"). Okul adı, öğretmen adı ve öğrenci bilgisi yazma.
- Her soruyu sırayla listele. Bir sorunun alt maddeleri (a, b, c) varsa bunları tek soru say.
- Çoktan seçmeli soruda "tur" = "sik" ve cevap tek büyük harftir (A, B, C, D ya da E).
- Açık uçlu soruda "tur" = "acik". Cevap kısa bir sonuçsa (sayı, kesir, ifade, tek kelime) onu yaz: sayılarda ondalık için virgül kullan (ör. 2,5), birim yazma. Birden çok doğru yazılış varsa "|" ile ayır (ör. 0,5|1/2). Cevap uzun bir açıklama, ispat, çizim ya da yorumsa cevabı boş bırak ("").
- PDF'te cevap anahtarı (ya da işaretli cevaplar) varsa cevapları oradan al ve "kaynak" = "anahtar" yaz.
- Cevap anahtarı yoksa soruyu dikkatle, adım adım kendin çöz ve "kaynak" = "cozum" yaz. Çözümünü doğrula. Şekil okunamıyorsa ya da cevaptan emin değilsen "emin" = false yap.
- "sayfa" sorunun bulunduğu sayfa numarasıdır (1'den başlar; cevap anahtarı sayfası soru sayılmaz).
- "ust", "alt", "sol", "sag" sorunun sayfadaki kutusudur: sayfa genişliği ve yüksekliğine oranla 0 ile 1 arasında (ust = sorunun numarasının hemen üstü, alt = son şıkkın ya da cevap boşluğunun altı). Kabaca doğru olması yeterli.`;

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Sadece POST isteği kabul edilir.' });
  if (!(await adminMi(req, res))) return;
  if (!process.env.ANTHROPIC_API_KEY) return res.status(500).json({ message: 'ANTHROPIC_API_KEY ortam değişkeni Vercel\'de tanımlı değil.' });

  const body = req.body || {};
  const id = String(body.id || '');
  if (!/^[\w-]{20,100}$/.test(id)) return res.status(400).json({ message: 'Geçersiz Drive bağlantısı.' });
  const keyId = /^[\w-]{20,100}$/.test(String(body.keyId || '')) ? String(body.keyId) : null;

  // Sınıf ve ders listesi sayfadan gelir (yazili-ortak.js); biçimini doğrula
  const dersler = body.dersler && typeof body.dersler === 'object' ? body.dersler : {};
  const siniflar = Object.keys(dersler).filter(k => typeof k === 'string' && k.length < 40).slice(0, 20);
  const tumDersler = [...new Set(siniflar.flatMap(k => Array.isArray(dersler[k]) ? dersler[k] : []).map(String).filter(d => d.length < 60))].slice(0, 60);

  let pdf, key = null;
  try {
    pdf = await driveIndir(id);
    if (keyId) key = await driveIndir(keyId).catch(() => null);
  } catch (err) {
    return res.status(err.status || 502).json({ message: err.status ? err.message : 'Drive\'a ulaşılamadı. Tekrar dene.' });
  }
  if (pdf.length > MAX_MB * 1024 * 1024 || (key && key.length > 8 * 1024 * 1024)) {
    return res.status(413).json({ message: `PDF çok büyük (en fazla ${MAX_MB} MB). Daha düşük çözünürlükte kaydetmeyi dene.` });
  }
  if (pdf.subarray(0, 5).toString() !== '%PDF-') return res.status(415).json({ message: 'Bu bağlantı bir PDF dosyası değil.' });

  const Analiz = z.object({
    baslik: z.string(),
    sinif: siniflar.length ? z.enum([...siniflar, 'Bilinmiyor']) : z.string(),
    ders: tumDersler.length ? z.enum([...tumDersler, 'Bilinmiyor']) : z.string(),
    donem: z.number().int(),
    sinav: z.number().int(),
    sik_sayisi: z.number().int(),
    cevap_anahtari_var: z.boolean(),
    sorular: z.array(z.object({
      no: z.number().int(),
      sayfa: z.number().int(),
      tur: z.enum(['sik', 'acik']),
      cevap: z.string(),
      kaynak: z.enum(['anahtar', 'cozum']),
      emin: z.boolean(),
      ust: z.number(), alt: z.number(), sol: z.number(), sag: z.number(),
    })),
  });

  const content = [{ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: pdf.toString('base64') }, title: 'Sınav kâğıdı' }];
  if (key) content.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: key.toString('base64') }, title: 'Cevap anahtarı' });
  content.push({ type: 'text', text: `${key ? 'İkinci belge bu kâğıdın cevap anahtarıdır.\n' : ''}Sınıflar: ${siniflar.join(', ') || '(serbest)'}\nDersler: ${tumDersler.join(', ') || '(serbest)'}\n\nBu kâğıdı incele: bilgilerini, tüm soruları ve cevaplarını çıkar.` });

  try {
    const client = new Anthropic();
    const response = await client.beta.messages.parse({
      model: 'claude-opus-5-5',
      max_tokens: 20000,
      thinking: { type: 'adaptive' },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'high', format: betaZodOutputFormat(Analiz) },
      system: SYSTEM,
      messages: [{ role: 'user', content }],
    });
    if (response.stop_reason === 'refusal') return res.status(422).json({ message: 'Yapay zekâ bu PDF\'i işlemedi.' });
    if (response.stop_reason === 'max_tokens' || !response.parsed_output) return res.status(502).json({ message: 'Analiz tamamlanamadı (kâğıt çok uzun olabilir). Tekrar dene.' });

    const o = response.parsed_output;
    const sayi = (v, a, b) => Math.min(b, Math.max(a, Number(v) || 0));
    const sorular = (o.sorular || [])
      .filter(q => Number.isInteger(q.no) && q.no >= 1 && q.no <= 200)
      .sort((a, b) => a.no - b.no)
      .map(q => {
        let cevap = String(q.cevap || '').trim().slice(0, 40);
        if (q.tur === 'sik') cevap = /^[A-Ea-e]$/.test(cevap) ? cevap.toUpperCase() : '';
        const ust = sayi(q.ust, 0, 1), alt = sayi(q.alt, 0, 1), sol = sayi(q.sol, 0, 1), sag = sayi(q.sag, 0, 1);
        return { no: q.no, sayfa: Math.max(1, q.sayfa | 0), tur: q.tur, cevap, kaynak: q.kaynak, emin: !!q.emin,
          kutu: alt > ust + .02 && sag > sol + .05 ? { y0: ust, y1: alt, x0: sol, x1: sag } : null };
      });
    return res.status(200).json({
      baslik: String(o.baslik || '').trim().slice(0, 100),
      sinif: siniflar.includes(o.sinif) ? o.sinif : '',
      ders: tumDersler.includes(o.ders) ? o.ders : '',
      donem: [1, 2].includes(o.donem) ? o.donem : 0,
      sinav: [1, 2, 3].includes(o.sinav) ? o.sinav : 0,
      sik: o.sik_sayisi === 5 ? 5 : 4,
      cevap_anahtari_var: !!o.cevap_anahtari_var,
      sorular,
    });
  } catch (err) {
    console.error('pdf-analiz hatası:', err);
    const [st, msg] = aiHatasi(Anthropic, err);
    return res.status(st).json({ message: msg });
  }
};
