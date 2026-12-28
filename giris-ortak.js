// Giriş ve veli sunucusuna (api/giris.js) istek + bu cihazda en son hangi panelin kullanıldığı
export async function girisApi(auth, govde) {
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error('Oturum bulunamadı. Tekrar giriş yap.');
  let res;
  try {
    res = await fetch('/api/giris', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify(govde) });
  } catch { throw new Error('Bağlantı kurulamadı. İnternetini kontrol et.'); }
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(d.message || 'İşlem yapılamadı. Biraz sonra tekrar dene.'), { durum: res.status });
  return d;
}
// Veli, çocuğuyla aynı Gmail hesabını kullandığı için rol hesaptan anlaşılmaz; seçim cihazda tutulur
export const rolYaz = r => { try { localStorage.setItem('giris-rol', r); } catch { /* gizli sekme */ } };
export const rolOku = () => { try { return localStorage.getItem('giris-rol') === 'veli' ? 'veli' : 'ogrenci'; } catch { return 'ogrenci'; } };
