// İçerik ekleme: yöneticinin bağladığı YouTube oynatma listelerindeki yeni videoları ve Google Drive
// klasörlerindeki PDF'leri siteye kendiliğinden ekler. Klasörün alt klasörleri de taranır.
//  - Video: başlığındaki kod ("6MAT1") ya da konu adına göre konusuna yerleşir.
//  - Her video Kalemo ya da öğretmen anlatımıdır: başlığında "Kalemo" / "Öğretmen" geçiyorsa o, geçmiyorsa listenin
//    ayarı (ayar yoksa Kalemo). Aynı dersin iki anlatımı tek kartta birleşir.
//  - "5. Sınıf Matematik 1. Dönem 2. Yazılı - 1.pdf" -> Yazılılar bölümüne eklenir.
//  - "... - Cevap Anahtarı.pdf" -> aynı adlı yazılının cevap anahtarı olur.
//  - "6MAT1.pdf" -> aynı kodlu videonun çalışma kâğıdı olur.
// Adından anlaşılamayan dosyalar rapordaki "bekleyen" listesine yazılır; yönetici İçerik sayfasında tamamlar.
//
// Ne zaman çalışır?
//  - Her gün bir kez Vercel zamanlayıcısı ile (vercel.json > crons)
//  - Öğrenci paneli ya da yöneticinin İçerik sayfası açıldığında (en fazla 15 dakikada bir)
//  - Yönetici "Şimdi kontrol et"e bastığında ya da yeni kaynak bağladığında (hemen)
//
// İşlemler (POST, body.islem):
//   esitle     (herkes, giriş yapmış) -> eşitle (yönetici zorla: true ile beklemeden)
//   durum      (yönetici) -> kayıtlı kaynaklar ve son eşitleme raporu
//   kaydet     (yönetici) -> kaynak listesini kaydet: [{ tur: 'youtube'|'drive', id, grade, ders, baslik }] (grade/ders boş = adlardan bul)
//   tani       (yönetici) -> yapıştırılan bağlantının ne olduğunu ve bilgilerini bul
//   ekle       (yönetici) -> tek video / yazılı / ders PDF'i / kütüphane kitabı ekle
//   sil        (yönetici) -> içeriği sil ve otomatik eklemenin onu geri getirmesini engelle
//   gosterme   (yönetici) -> bekleyen bir dosyayı bir daha sorma
// Ayarlar Firestore'da ayarlar/otomatik belgesinde durur; sunucu yönetici yetkisiyle yazar.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { initializeApp, getApps, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue, Timestamp } = require('firebase-admin/firestore');
const { ADMIN_EMAIL } = require('./ogrenci-hesap.js');
const { listeOku } = require('./oynatma-listesi.js');
const { videoBilgi } = require('./video-bilgi.js');
const { SINIFLAR, kodBul, sinifBul, videoDersKodu, dosyaSinifla, klasorOku, dosyaBilgi, baglantiCoz } = require('./_icerik.js');

const BEKLE_MS = 15 * 60 * 1000;   // panel açılışlarında en sık eşitleme aralığı
const TUR_BASI_EN_FAZLA = 20;      // bir eşitlemede en fazla bu kadar yeni video (kalanı sonrakinde)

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
// Bu kural video.js'teki asilAnlatim ile aynıdır
const ANLATIMLAR = ['kalemo', 'ogretmen'];
const asilAnlatim = v => (ANLATIMLAR.includes(v.anlatim) ? v.anlatim : v.kalemo_url ? 'ogretmen' : 'kalemo');
const kimAnlatiyor = (ad, varsayilan) => (/kalemo/i.test(ad || '') ? 'kalemo' : /öğretmen/i.test(ad || '') ? 'ogretmen' : ANLATIMLAR.includes(varsayilan) ? varsayilan : 'kalemo');
const videoKimlikleri = v => [ytId(v), v.kalemo_id, v.ogretmen_id].filter(Boolean);
const DERSLER = ['matematik', 'turkce', 'fen'];

const gecerliSinif = g => Object.values(SINIFLAR).includes(g) || g === 'Tümü';
// Aynı içerik iki kez eklenmesin: belge adı YouTube / Drive kimliğinden türetilir
const belgeAdi = (on, id) => `${on}-${crypto.createHash('sha1').update(id).digest('hex').slice(0, 20)}`;
const zatenVar = err => err?.code === 6 || /ALREADY_EXISTS|already exists/i.test(err?.message || '');
const dogalSira = (a, b) => a.localeCompare(b, 'tr', { numeric: true });
const yaziliAdi = (ders, donem, sinav) => `${ders} ${donem}. Dönem ${sinav}. Yazılı`;

// Bir YouTube videosunun siteye yazılacak bilgileri (grade / ders / konuId verilmezse adından bulunur)
function videoVerisi(id, ad, info, { grade, ders, konuId, title, otomatik, kaynak }) {
  const { konuListesi, videoKonusu, konuBul, videoDersi } = konular();
  const baslik = (title || info.title || ad || '').slice(0, 120);
  const d = videoDersi({ title: baslik, ders });
  const konu = konuId === undefined ? videoKonusu({ title: baslik, ders: d }, konuListesi(grade)) : konuBul(konuId);
  return {
    title: baslik, url: `https://youtu.be/${id}`, grade, ders: d,
    konuId: konu?.id || null, ...(konu ? { konu: konu.ad } : {}), tarih: info.tarih || null, sure: info.sure || null, description: (info.description || '').slice(0, 1500),
    siklik: 'orta', sorular: [], test: [], bolumler: info.bolumler || [], pdfler: [], kind: 'youtube', video_id: id,
    ...(otomatik ? { otomatik: true, kaynak } : {}),
  };
}
function yaziliVerisi(id, { title, grade, ders, donem, sinav, cevapId, otomatik, kaynak }) {
  return {
    title: title || yaziliAdi(ders, donem, sinav), grade, ders, donem, sinav, drive_id: id, pdf_url: `https://drive.google.com/file/d/${id}/view`,
    cevaplar: null, sorular: null, soru_sayisi: 0, sik: 4, tarandi: false, ...(cevapId ? { cevap_id: cevapId } : {}),
    ...(otomatik ? { otomatik: true, kaynak } : {}),
  };
}

// yeni videonun, aynı kodlu (yoksa aynı konulu) ve henüz yalnızca diğer kişinin anlattığı dersi
function ikinciAnlatimYeri(videolar, yeni) {
  const { konuListesi, videoKonusu } = konular();
  const bos = videolar.filter(x => asilAnlatim(x) !== yeni.anlatim && !x[`${yeni.anlatim}_url`]).sort((a, b) => dogalSira(a.title || '', b.title || ''));
  const kod = kodBul(yeni.title), ks = konuListesi(yeni.grade);
  return (kod && bos.find(x => kodBul(x.title) === kod))
    || (yeni.konuId && bos.find(x => x.konuId === yeni.konuId || (!x.konuId && x.grade === yeni.grade && videoKonusu(x, ks)?.id === yeni.konuId))) || null;
}
const ikinciAnlatim = d => ({ [`${d.anlatim}_url`]: d.url, [`${d.anlatim}_id`]: d.video_id, [`${d.anlatim}_ad`]: d.title, [`${d.anlatim}_sure`]: d.sure || null, [`${d.anlatim}_bolumler`]: d.bolumler || [] });

async function esitle(db) {
  const ayar = (await db.doc('ayarlar/otomatik').get()).data() || {};
  const kaynaklar = ayar.kaynaklar || [], haric = new Set(ayar.haric || []);
  const rapor = { eklenen: [], anlatim: [], pdf: [], yazili: [], cevap: [], bekleyen: [], hatalar: [], kalan: 0 };
  if (!kaynaklar.length) return rapor;
  const { konuListesi, videoKonusu, konuBul } = konular();

  const snap = await db.collection('videolar').get();
  const videolar = snap.docs.map(d => ({ ref: d.ref, ...d.data() }));
  // Öğrenciler videoları sınıfa göre sorgular; sınıfı hiç yazılmamış eski kayıtlar "Tümü" olsun ki kaybolmasın
  for (const v of videolar.filter(v => v.grade == null)) { await v.ref.update({ grade: 'Tümü' }); v.grade = 'Tümü'; }
  const var_ = new Set(videolar.flatMap(videoKimlikleri).filter(Boolean));

  // 1) YouTube listelerindeki yeni videolar
  let kalan = TUR_BASI_EN_FAZLA;
  for (const k of kaynaklar.filter(k => k.tur === 'youtube')) {
    let liste;
    try { liste = await listeOku(k.id); } catch (err) { rapor.hatalar.push(`${k.baslik || k.id}: ${err.message}`); continue; }
    const yeniler = [];
    for (const v of liste.videolar) {
      if (var_.has(v.id) || haric.has(v.id)) continue;
      const grade = k.grade || sinifBul(v.title) || sinifBul(liste.baslik);
      const ders = k.ders || videoDersKodu(v.title) || videoDersKodu(liste.baslik) || undefined;
      if (!grade) { rapor.bekleyen.push({ id: v.id, tur: 'video', ad: v.title, neden: 'Sınıfı anlaşılamadı' }); continue; }
      if (kalan <= 0) { rapor.kalan++; continue; }
      kalan--;
      var_.add(v.id);
      yeniler.push({ ...v, grade, ders, kim: kimAnlatiyor(v.title, k.anlatim) });
    }
    for (let i = 0; i < yeniler.length; i += 4) {   // bilgiler dörder dörder alınır
      const bilgiler = await Promise.all(yeniler.slice(i, i + 4).map(v => videoBilgi(v.id).catch(() => ({}))));
      for (const [j, info] of bilgiler.entries()) {
        const v = yeniler[i + j];
        const data = { ...videoVerisi(v.id, v.title, info, { grade: v.grade, ders: v.ders, otomatik: true, kaynak: k.id }), anlatim: v.kim };
        // Aynı dersin diğer kişiden anlatımı sitedeyse yeni kart açılmaz, o derse ikinci anlatım olur
        const hedef = ikinciAnlatimYeri(videolar, data);
        if (hedef) {
          const ek = ikinciAnlatim(data);
          await hedef.ref.update({ ...ek, updatedAt: FieldValue.serverTimestamp() });
          Object.assign(hedef, ek);
          rapor.anlatim.push(`${data.title} → ${hedef.title}`);
          continue;
        }
        const ref = db.collection('videolar').doc(belgeAdi('yt', v.id));
        try { await ref.create({ ...data, createdAt: FieldValue.serverTimestamp() }); } catch (err) { if (zatenVar(err)) continue; throw err; }
        videolar.push({ ref, ...data });
        rapor.eklenen.push(data.title);
      }
    }
  }

  // 2) Drive klasörleri (alt klasörleriyle): yazılılar, cevap anahtarları ve ders PDF'leri
  const dosyalar = [], gorulen = new Set();
  for (const k of kaynaklar.filter(k => k.tur === 'drive')) {
    try {
      for (const f of (await klasorOku(k.id)).dosyalar) {
        if (gorulen.has(f.id)) continue;
        gorulen.add(f.id);
        dosyalar.push({ ...f, k, s: dosyaSinifla(f, k), haric: haric.has(f.id) });
      }
    } catch (err) { rapor.hatalar.push(`${k.baslik || 'Drive klasörü'}: ${err.message}`); }
  }
  await yazililariEkle(db, dosyalar.filter(f => f.s.tur === 'yazili'), rapor);

  // 2b) Ders PDF'leri -> aynı kodlu (yoksa aynı konulu ilk) video
  const videoBul = f => {
    const kodlu = f.s.kod && videolar.find(v => kodBul(v.title) === f.s.kod);
    if (kodlu) return kodlu;
    const ks = konuListesi(f.s.grade), konu = videoKonusu({ title: f.ad.replace(/\.pdf$/i, ''), ders: videoDersKodu(f.ad) || videoDersKodu(f.yol) || f.k.ders || undefined }, ks);
    return konu ? videolar.find(v => v.konuId === konu.id || (!v.konuId && videoKonusu(v, ks)?.id === konu.id)) : null;
  };
  const dersPdf = dosyalar.filter(f => f.s.tur === 'pdf' && !f.haric).sort((a, b) => a.s.cevap - b.s.cevap);   // önce kâğıtlar, sonra cevapları
  for (const f of dersPdf) {
    if (videolar.some(v => (v.pdfler || []).some(p => p.drive_id === f.id || p.cevap_id === f.id))) continue;   // zaten bağlı
    const hedef = videoBul(f);
    const kagit = f.s.cevap ? (hedef?.pdfler || []).findIndex(p => !p.cevap_id) : -1;
    if (!hedef || (f.s.cevap && kagit < 0)) {   // videosu henüz yok; video gelince sonraki eşitlemede bağlanır
      rapor.bekleyen.push({ id: f.id, tur: 'pdf', ad: f.ad, neden: hedef ? 'Bu cevap anahtarının çalışma kâğıdı bulunamadı' : 'Videosu henüz sitede yok', kod: f.s.kod || null });
      continue;
    }
    if (f.s.cevap) hedef.pdfler = hedef.pdfler.map((p, i) => i === kagit ? { ...p, cevap_id: f.id } : p);
    else {
      const konuAd = hedef.konuId ? konuBul(hedef.konuId)?.ad : null;
      hedef.pdfler = [...(hedef.pdfler || []), { ad: (konuAd ? `${konuAd} çalışma kâğıdı` : f.ad.replace(/\.pdf$/i, '')).slice(0, 120), tur: 'calisma', drive_id: f.id }];
    }
    await hedef.ref.update({ pdfler: hedef.pdfler, updatedAt: FieldValue.serverTimestamp() });
    rapor.pdf.push(`${f.ad} → ${hedef.title}`);
  }
  rapor.bekleyen = rapor.bekleyen.slice(0, 100);
  return rapor;
}

// Yazılı kâğıtlarını ekle, cevap anahtarlarını aynı adlı yazılıya bağla
async function yazililariEkle(db, dosyalar, rapor) {
  if (!dosyalar.length) return;
  const snap = await db.collection('yazililar').get();
  const mevcut = new Map(snap.docs.map(d => [d.data().drive_id, { ref: d.ref, ...d.data() }]));
  const bagliCevap = new Set([...mevcut.values()].map(y => y.cevap_id).filter(Boolean));
  const cevaplar = new Map();
  for (const f of dosyalar) if (f.s.cevap && !cevaplar.has(f.s.es)) cevaplar.set(f.s.es, f);
  const kagitlar = dosyalar.filter(f => !f.s.cevap).sort((a, b) => dogalSira(a.ad, b.ad));
  const simdi = Date.now();
  const kullanilan = new Set();
  for (const [i, f] of kagitlar.entries()) {
    const c = cevaplar.get(f.s.es);
    if (c) kullanilan.add(c.id);
    const y = mevcut.get(f.id);
    if (y) {
      if (c && !y.cevap_id) { await y.ref.update({ cevap_id: c.id, updatedAt: FieldValue.serverTimestamp() }); rapor.cevap.push(y.title); }
      continue;
    }
    if (f.haric) continue;            // yönetici silmiş; geri getirme
    if (f.s.eksik.length) {
      rapor.bekleyen.push({ id: f.id, tur: 'yazili', ad: f.ad, neden: `Adında ${f.s.eksik.join(', ')} yazmıyor` });
      continue;
    }
    const { grade, ders, donem, sinav, baslik } = f.s;
    // Öğrenci listesinde yeni eklenen üstte çıkar; "- 1" en üstte kalsın diye saatler birer saniye kaydırılır
    const ref = db.collection('yazililar').doc(belgeAdi('dr', f.id));
    try { await ref.create({ ...yaziliVerisi(f.id, { title: baslik, grade, ders, donem, sinav, cevapId: c?.id, otomatik: true, kaynak: f.k.id }), createdAt: Timestamp.fromMillis(simdi - i * 1000) }); }
    catch (err) { if (zatenVar(err)) continue; throw err; }
    rapor.yazili.push(`${baslik} (${grade})`);
    if (c) rapor.cevap.push(baslik);
  }
  for (const c of dosyalar) if (c.s.cevap && !c.haric && !kullanilan.has(c.id) && !bagliCevap.has(c.id)) {
    rapor.bekleyen.push({ id: c.id, tur: 'cevap', ad: c.ad, neden: 'Aynı adlı yazılı bulunamadı' });
  }
}

// Yapıştırılan bağlantıyı tanı: ne olduğu, bulunan bilgiler ve sitede olup olmadığı
async function tani(db, url) {
  const b = baglantiCoz(url);
  if (!b) throw Object.assign(new Error('Bağlantı tanınmadı. YouTube videosu ya da oynatma listesi, Google Drive klasörü ya da dosyası yapıştır.'), { durum: 400 });
  const { konuListesi, videoKonusu, videoDersi } = konular();
  const ayar = (await db.doc('ayarlar/otomatik').get()).data() || {};
  const bagli = (ayar.kaynaklar || []).some(k => k.id === b.id);

  if (b.tur === 'video') {
    const info = await videoBilgi(b.id), grade = sinifBul(info.title) || '', ders = videoDersi({ title: info.title });
    const snap = await db.collection('videolar').get();
    return { ...b, baslik: info.title, sure: info.sure, grade, ders, anlatim: kimAnlatiyor(info.title), konuId: videoKonusu({ title: info.title, ders }, konuListesi(grade))?.id || '',
      varMi: snap.docs.some(d => videoKimlikleri(d.data()).includes(b.id)) };
  }
  if (b.tur === 'liste') {
    const l = await listeOku(b.id), snap = await db.collection('videolar').get();
    const var_ = new Set(snap.docs.flatMap(d => videoKimlikleri(d.data())));
    return { ...b, baslik: l.baslik, bagli, toplam: l.videolar.length, yeni: l.videolar.filter(v => !var_.has(v.id)).length,
      grade: sinifBul(l.baslik) || '', ders: videoDersKodu(l.baslik) || '', sinifsiz: l.videolar.filter(v => !sinifBul(v.title)).length, anlatim: kimAnlatiyor(l.baslik),
      ornek: l.videolar.slice(0, 4).map(v => v.title) };
  }
  if (b.tur === 'klasor') {
    const k = await klasorOku(b.id), hepsi = k.dosyalar.map(f => ({ ...f, s: dosyaSinifla(f) }));
    const yazili = hepsi.filter(f => f.s.tur === 'yazili' && !f.s.cevap), siniflar = {};
    yazili.forEach(f => { if (f.s.grade) siniflar[f.s.grade] = (siniflar[f.s.grade] || 0) + 1; });
    return { ...b, baslik: k.baslik, bagli, toplam: hepsi.length, yazili: yazili.length, cevap: hepsi.filter(f => f.s.tur === 'yazili' && f.s.cevap).length,
      pdf: hepsi.filter(f => f.s.tur === 'pdf').length, siniflar, sinifsiz: hepsi.filter(f => !f.s.grade && !f.s.kod).length,
      grade: sinifBul(k.baslik) || '', ders: videoDersKodu(k.baslik) || '', ornek: hepsi.slice(0, 4).map(f => f.ad) };
  }
  const d = await dosyaBilgi(b.id);
  if (d.video) {
    const ad = d.ad.replace(/\.\w{2,4}$/, ''), grade = sinifBul(ad) || '', ders = videoDersi({ title: ad });
    const snap = await db.collection('videolar').get();
    return { tur: 'drive-video', id: b.id, baslik: ad, grade, ders, anlatim: kimAnlatiyor(ad), konuId: videoKonusu({ title: ad, ders }, konuListesi(grade))?.id || '', varMi: snap.docs.some(x => videoKimlikleri(x.data()).includes(b.id)) };
  }
  if (!d.pdf) throw Object.assign(new Error(`"${d.ad}" bir PDF ya da video değil.`), { durum: 400 });
  const s = dosyaSinifla(d), y = await db.collection('yazililar').get();
  return { tur: 'pdf', id: b.id, ad: d.ad, oneri: s.tur, cevap: s.cevap, kod: s.kod, baslik: s.baslik, grade: s.grade || '', ders: s.ders || 'Matematik', donem: s.donem, sinav: s.sinav,
    varMi: y.docs.some(x => x.data().drive_id === b.id) };
}

// Tek içerik ekle: { tur: 'video'|'drive-video'|'yazili'|'ders-pdf'|'kutuphane', id, ...bilgiler }
async function ekle(db, g) {
  const hata = m => Object.assign(new Error(m), { durum: 400 });
  const id = String(g.id || ''), title = String(g.title || '').trim().slice(0, 120);
  if (!/^[\w-]{11,80}$/.test(id)) throw hata('Geçersiz bağlantı.');
  if (g.tur !== 'ders-pdf' && !gecerliSinif(g.grade)) throw hata('Sınıfı seç.');
  const sunucuZamani = { createdAt: FieldValue.serverTimestamp() };
  const yaz = async (kol, on, data) => {
    const ref = db.collection(kol).doc(belgeAdi(on, id));
    try { await ref.create({ ...data, ...sunucuZamani }); } catch (err) { if (zatenVar(err)) throw hata('Bu içerik zaten sitede.'); throw err; }
    return { id: ref.id };
  };
  let sonuc;
  if (g.tur === 'video' || g.tur === 'drive-video') {
    const drive = g.tur === 'drive-video';
    if (drive && !title) throw hata('Başlık yaz.');
    const snap = await db.collection('videolar').get();
    if (snap.docs.some(d => videoKimlikleri(d.data()).includes(id))) throw hata('Bu video zaten sitede.');
    const info = drive ? {} : await videoBilgi(id).catch(() => ({}));
    const data = { ...videoVerisi(id, title, info, { title, grade: g.grade, ders: DERSLER.includes(g.ders) ? g.ders : undefined, konuId: String(g.konuId || '') }),
      ...(drive ? { url: `https://drive.google.com/file/d/${id}/view`, kind: 'drive' } : {}), anlatim: kimAnlatiyor('', g.anlatim) };
    const hedef = ikinciAnlatimYeri(snap.docs.map(d => ({ ref: d.ref, ...d.data() })), data);
    if (hedef) {
      await hedef.ref.update({ ...ikinciAnlatim(data), updatedAt: FieldValue.serverTimestamp() });
      sonuc = { id: hedef.ref.id, birlesti: hedef.title };
    } else sonuc = await yaz('videolar', drive ? 'dv' : 'yt', data);
  } else if (g.tur === 'yazili') {
    const donem = Number(g.donem), sinav = Number(g.sinav), ders = String(g.ders || '').slice(0, 60);
    if (![1, 2].includes(donem) || ![1, 2, 3].includes(sinav) || !ders) throw hata('Ders, dönem ve yazılı numarasını seç.');
    const snap = await db.collection('yazililar').get();
    if (snap.docs.some(d => d.data().drive_id === id)) throw hata('Bu yazılı zaten sitede.');
    sonuc = await yaz('yazililar', 'dr', yaziliVerisi(id, { title, grade: g.grade, ders, donem, sinav }));
  } else if (g.tur === 'ders-pdf') {
    const ref = db.collection('videolar').doc(String(g.videoId || '-')), v = (await ref.get()).data();
    if (!v) throw hata('PDF\'in bağlanacağı videoyu seç.');
    if ((v.pdfler || []).some(p => p.drive_id === id)) throw hata('Bu PDF o videoda zaten var.');
    await ref.update({ pdfler: [...(v.pdfler || []), { ad: title || 'Çalışma kâğıdı', tur: 'calisma', drive_id: id }], updatedAt: FieldValue.serverTimestamp() });
    sonuc = { id: ref.id };
  } else if (g.tur === 'kutuphane') {
    if (!title) throw hata('Başlık yaz.');
    sonuc = await yaz('library_pdfs', 'dr', { title, category: g.grade.replace(/ \(.*\)$/, ''), theme: 'violet', fileUrl: `https://drive.google.com/file/d/${id}/view`, customBadge: '', isFeatured: false, sayfa: null, konuSayfa: {}, views: 0 });
  } else throw hata('Bilinmeyen içerik türü.');
  await db.doc('ayarlar/otomatik').set({ haric: FieldValue.arrayRemove(id) }, { merge: true });   // daha önce silinmişse artık istenen içerik
  return sonuc;
}

// Sil ve otomatik ekleme geri getirmesin
async function sil(db, kol, id) {
  if (!['videolar', 'yazililar'].includes(kol) || !/^[\w-]{1,80}$/.test(id)) throw Object.assign(new Error('Geçersiz içerik.'), { durum: 400 });
  const ref = db.collection(kol).doc(id), d = (await ref.get()).data();
  if (!d) return;
  const kimlik = (kol === 'videolar' ? videoKimlikleri(d) : [d.drive_id]).filter(Boolean);
  if (kimlik.length) await db.doc('ayarlar/otomatik').set({ haric: FieldValue.arrayUnion(...kimlik) }, { merge: true });
  await ref.delete();
}

// Aynı anda iki eşitleme olmasın, panel açılışlarında 15 dakikada bir
async function sirayaAl(db, zorla, hemen) {
  const ref = db.doc('ayarlar/otomatik');
  return db.runTransaction(async tx => {
    const d = (await tx.get(ref)).data() || {};
    const son = d.sonEsitleme?.toMillis?.() || 0;
    if (!zorla && Date.now() - son < BEKLE_MS) return false;
    if (zorla && !hemen && Date.now() - son < 15 * 1000) return false;   // çift tıklamaya karşı
    tx.set(ref, { sonEsitleme: Timestamp.now() }, { merge: true });
    return true;
  });
}

async function calistir(db, zorla, hemen = false) {
  if (!(await sirayaAl(db, zorla, hemen))) return { atlandi: true };
  let rapor;
  try { rapor = await esitle(db); }
  catch (err) { console.error('otomatik-ekle hata', err); rapor = { eklenen: [], anlatim: [], pdf: [], yazili: [], cevap: [], bekleyen: [], hatalar: [err.message], kalan: 0 }; }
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
    return res.status(200).json({ atlandi: !!r.atlandi, eklenen: r.eklenen?.length || 0, yazili: r.yazili?.length || 0, pdf: r.pdf?.length || 0, hata: r.hatalar?.length || 0 });
  }
  if (req.method !== 'POST') return res.status(405).json({ message: 'Sadece POST isteği kabul edilir.' });

  let email;
  try { email = (await getAuth(app).verifyIdToken((req.headers.authorization || '').replace(/^Bearer /, ''))).email; }
  catch { return res.status(401).json({ message: 'Oturum doğrulanamadı. Tekrar giriş yapın.' }); }
  const yonetici = email === ADMIN_EMAIL;
  const body = req.body || {};

  try {
    if (body.islem === 'esitle') {
      const r = await calistir(db, yonetici && body.zorla === true, yonetici && body.hemen === true);
      return res.status(200).json(yonetici ? r : { atlandi: !!r.atlandi });   // rapor yalnızca yöneticiye
    }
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
        grade: gecerliSinif(k.grade) ? k.grade : '',        // boş = adlardan bul
        ders: DERSLER.includes(k.ders) ? k.ders : '',
        baslik: String(k.baslik || '').slice(0, 120),
        ...(k.tur === 'drive' ? {} : { anlatim: ANLATIMLAR.includes(k.anlatim) ? k.anlatim : 'kalemo' }),
      })).filter(k => /^[\w-]{10,80}$/.test(k.id));
      await db.doc('ayarlar/otomatik').set({ kaynaklar }, { merge: true });
      return res.status(200).json({ kaynaklar });
    }
    if (body.islem === 'tani') return res.status(200).json(await tani(db, body.url));
    if (body.islem === 'ekle') return res.status(200).json(await ekle(db, body.icerik || {}));
    if (body.islem === 'sil') { await sil(db, String(body.koleksiyon || ''), String(body.id || '')); return res.status(200).json({ tamam: true }); }
    if (body.islem === 'gosterme') {
      const id = String(body.id || '');
      if (!/^[\w-]{11,80}$/.test(id)) return res.status(400).json({ message: 'Geçersiz dosya.' });
      const ref = db.doc('ayarlar/otomatik'), rapor = (await ref.get()).data()?.sonRapor;
      await ref.set({ haric: FieldValue.arrayUnion(id), ...(rapor ? { sonRapor: { ...rapor, bekleyen: (rapor.bekleyen || []).filter(b => b.id !== id) } } : {}) }, { merge: true });
      return res.status(200).json({ tamam: true });
    }
    return res.status(400).json({ message: 'Bilinmeyen işlem.' });
  } catch (err) {
    if (err.durum) return res.status(err.durum).json({ message: err.message });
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
