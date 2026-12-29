// Dosya ve video adlarından sınıf, ders, dönem, yazılı ve cevap anahtarı bilgisini çıkaran yardımcılar.
// (Adı "_" ile başladığı için Vercel bunu ayrı bir sunucu fonksiyonu saymaz.)
// Örnekler:
//   "5. Sınıf Matematik 1. Dönem 2. Yazılı - 3.pdf"                  -> yazılı
//   "5. Sınıf Matematik 1. Dönem 2. Yazılı - 3 - Cevap Anahtarı.pdf" -> o yazılının cevap anahtarı
//   "6MAT1.pdf"                                                      -> 6MAT1 kodlu videonun çalışma kâğıdı

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

// Türkçe harfleri sadeleştir: "SINIF", "Sınıf", "sinif" aynı olsun
const duz = s => String(s || '').normalize('NFC').toLocaleLowerCase('tr-TR')
  .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u');

const SINIFLAR = { 5: '5. Sınıf', 6: '6. Sınıf', 7: '7. Sınıf', 8: '8. Sınıf (LGS)', 9: '9. Sınıf', 10: '10. Sınıf', 11: '11. Sınıf', 12: '12. Sınıf (YKS)' };

// "6MAT1", "6 FEN 2", "6TÜR3" -> "6MAT1", "6FEN2", "6TUR3"
const kodBul = s => {
  const m = String(s || '').normalize('NFC').match(/(?:^|[^\d])(\d{1,2})\s*(MAT|FEN|T[UÜ]R)\s*(\d{1,2})(?!\d)/i);
  return m ? `${Number(m[1])}${/^t/i.test(m[2]) ? 'TUR' : m[2].toUpperCase()}${Number(m[3])}` : null;
};

function sinifBul(s) {
  const m = duz(s).match(/(?:^|[^\d])(\d{1,2})\s*[.\-_]?\s*sinif/);
  const n = m ? m[1] : kodBul(s)?.match(/^\d+/)[0];
  return SINIFLAR[Number(n)] || null;
}

// Sıra önemli: "inkılap tarihi", "tarih"ten önce denenir
const DERS_ADLARI = [
  [/inkilap/, 'T.C. İnkılap Tarihi ve Atatürkçülük'], [/din kultur/, 'Din Kültürü ve Ahlak Bilgisi'], [/edebiyat/, 'Türk Dili ve Edebiyatı'],
  [/sosyal/, 'Sosyal Bilgiler'], [/matematik|\d\s*mat\s*\d/, 'Matematik'], [/turkce|\d\s*tur\s*\d/, 'Türkçe'], [/\bfen\b|\d\s*fen\s*\d/, 'Fen Bilimleri'],
  [/ingilizce/, 'İngilizce'], [/fizik/, 'Fizik'], [/kimya/, 'Kimya'], [/biyoloji/, 'Biyoloji'], [/cografya/, 'Coğrafya'], [/felsefe/, 'Felsefe'], [/tarih/, 'Tarih'],
];
const dersBul = s => { const t = duz(s); return DERS_ADLARI.find(([re]) => re.test(t))?.[1] || null; };
const VIDEO_DERS = { Matematik: 'matematik', 'Türkçe': 'turkce', 'Fen Bilimleri': 'fen' };
const videoDersKodu = s => VIDEO_DERS[dersBul(s)] || '';
const DERS_AD = { matematik: 'Matematik', turkce: 'Türkçe', fen: 'Fen Bilimleri' };

// Drive'daki PDF ne? dosya: { ad, yol } (yol = içinde bulunduğu klasörlerin adları), kaynak: { grade, ders }
function dosyaSinifla(dosya, kaynak = {}) {
  const ad = dosya.ad.normalize('NFC').replace(/\.pdf$/i, '').trim(), yol = dosya.yol || '';
  const t = duz(ad), ty = duz(yol);
  const kod = kodBul(ad);
  const cevap = /cevap/.test(t) || /cevap\s*anahtar/.test(ty);
  const yazili = !kod && (/\d\s*[._-]?\s*yazili/.test(t) || /yazili/.test(t) && /donem/.test(t) || /yazili/.test(ty) || cevap && /yazili/.test(t));
  const grade = sinifBul(ad) || sinifBul(yol) || (kaynak.grade && kaynak.grade !== 'Tümü' ? kaynak.grade : null);
  const ders = dersBul(ad) || dersBul(yol) || DERS_AD[kaynak.ders] || null;
  const donem = Number(t.match(/([12])\s*[._-]?\s*donem/)?.[1] || ty.match(/([12])\s*[._-]?\s*donem/)?.[1]) || null;
  const sinav = Number(t.match(/([123])\s*[._-]?\s*yazili/)?.[1] || ty.match(/([123])\s*[._-]?\s*yazili/)?.[1]) || null;
  // Yazılı ile cevap anahtarını eşleştiren ortak ad: sınıf + "cevap anahtarı" ve sınıf yazısı atılmış ad
  const es = `${grade || ''}|${t.replace(/cevap(\s*anahtari?)?(lari)?/g, ' ').replace(/\d{1,2}\s*[.\-_]?\s*sinif/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim()}`;
  const eksik = [!grade && 'sınıf', !ders && 'ders', !donem && 'dönem', !sinav && 'kaçıncı yazılı olduğu'].filter(Boolean);
  const baslik = ad.replace(/\(?\d{1,2}\s*\.?\s*s[ıi]n[ıi]f\)?/i, '').replace(/^[\s\-–_·]+|[\s\-–_·]+$/g, '').replace(/\s{2,}/g, ' ').slice(0, 100) || ad.slice(0, 100);
  return { tur: yazili ? 'yazili' : 'pdf', cevap, kod, grade, ders, donem, sinav, es, eksik, baslik };
}

const coz = s => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();

// Tek klasörün içi: { baslik, dosyalar: [{id, ad}], klasorler: [{id, ad}] }
async function klasorSayfa(id) {
  const r = await fetch(`https://drive.google.com/embeddedfolderview?id=${id}`, { headers: { 'User-Agent': UA } });
  if (r.status === 401 || r.status === 403) throw new Error('Drive klasörü paylaşıma kapalı. Drive\'da "Bağlantıya sahip olan herkes" yap.');
  if (!r.ok) throw new Error('Drive klasörü bulunamadı.');
  const html = await r.text();
  const out = { baslik: coz(html.match(/<title>([^<]*)/)?.[1] || ''), dosyalar: [], klasorler: [] };
  const re = /id="entry-([\w-]{20,})"([\s\S]*?)flip-entry-title">([^<]*)</g;
  let m;
  while ((m = re.exec(html))) (/\/folders\/|google-apps\.folder/.test(m[2]) ? out.klasorler : out.dosyalar).push({ id: m[1], ad: coz(m[3]) });
  return out;
}

// Klasör ve alt klasörlerindeki bütün PDF'ler: { baslik, dosyalar: [{ id, ad, yol }] }
async function klasorOku(kok, { derinlik = 4, enFazlaKlasor = 80 } = {}) {
  const ilk = await klasorSayfa(kok);
  const dosyalar = [], gorulen = new Set([kok]);
  let sira = [{ ...ilk, yol: ilk.baslik }];
  for (let d = 0; sira.length; d++) {
    const alt = [];
    for (const k of sira) {
      for (const f of k.dosyalar) if (/\.pdf$/i.test(f.ad)) dosyalar.push({ ...f, yol: k.yol });
      for (const a of k.klasorler) if (d < derinlik && !gorulen.has(a.id) && gorulen.size < enFazlaKlasor) { gorulen.add(a.id); alt.push({ ...a, yol: `${k.yol} / ${a.ad}` }); }
    }
    sira = [];
    for (let i = 0; i < alt.length; i += 8) {   // Drive'ı yormadan sekizer sekizer
      sira.push(...await Promise.all(alt.slice(i, i + 8).map(async a => ({ ...await klasorSayfa(a.id), yol: a.yol }))));
    }
  }
  return { baslik: ilk.baslik, dosyalar };
}

// Tek Drive dosyasının adı ve türü (içeriği indirilmez)
async function dosyaBilgi(id) {
  const c = new AbortController();
  try {
    const r = await fetch(`https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`, { headers: { 'User-Agent': UA }, signal: c.signal });
    const cd = r.headers.get('content-disposition') || '';
    if (!r.ok || !cd) throw new Error('Dosya açılamadı. Drive\'da paylaşımı "Bağlantıya sahip olan herkes" yap.');
    const yildiz = cd.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
    const ad = yildiz ? decodeURIComponent(yildiz) : Buffer.from(cd.match(/filename="([^"]*)"/)?.[1] || '', 'latin1').toString('utf8');
    const tip = r.headers.get('content-type') || '';
    return { ad: ad.normalize('NFC'), pdf: /\.pdf$/i.test(ad) || /pdf/.test(tip), video: /\.(mp4|mov|m4v|webm|mkv|avi)$/i.test(ad) || /^video\//.test(tip) };
  } finally { c.abort(); }
}

// Yapıştırılan bağlantı ne?
function baglantiCoz(url) {
  const u = String(url || '').trim();
  const drive = /(?:^|\/\/|\.)(?:drive|docs)\.google\.com\//i.test(u), yt = /(?:youtube\.com|youtu\.be)\//i.test(u);
  let m;
  if (yt) {
    if ((m = u.match(/[?&]list=([\w-]{10,64})/)) && (/\/playlist/.test(u) || !/(?:v=|youtu\.be\/)[\w-]{11}/.test(u))) return { tur: 'liste', id: m[1] };
    if ((m = u.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/))) return { tur: 'video', id: m[1] };
  }
  if (drive) {
    if ((m = u.match(/\/folders\/([\w-]{10,80})/))) return { tur: 'klasor', id: m[1] };
    if ((m = u.match(/\/file\/(?:u\/\d+\/)?d\/([\w-]{20,80})/) || u.match(/[?&]id=([\w-]{20,80})/))) return { tur: 'dosya', id: m[1] };
  }
  return null;
}

module.exports = { duz, SINIFLAR, kodBul, sinifBul, dersBul, videoDersKodu, dosyaSinifla, klasorOku, dosyaBilgi, baglantiCoz };
