// Giriş ve veli sunucusuna (api/giris.js) istek ve veli bağlama kodu
export async function girisApi(auth, govde) {
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error('Oturum bulunamadı. Tekrar giriş yap.');
  let res;
  try {
    res = await fetch('/api/giris', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify(govde) });
  } catch { throw new Error('Bağlantı kurulamadı. İnternetini kontrol et.'); }
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(d.message || 'İşlem yapılamadı. Biraz sonra tekrar dene.'), { durum: res.status, neden: d.neden });
  return d;
}
// Öğrencinin velisine gönderdiği bağlantıdaki kod (/giris#veli-ABCD2345), veli giriş yapana kadar bu sekmede tutulur
export const kodYaz = k => { try { k ? sessionStorage.setItem('veli-kod', k) : sessionStorage.removeItem('veli-kod'); } catch { /* gizli sekme */ } };
export const kodOku = () => { try { return sessionStorage.getItem('veli-kod') || ''; } catch { return ''; } };
// 6 haneli veli kodu: "482915" -> "482 915"
export const kodBicim = k => { const t = String(k || '').replace(/\D/g, '').slice(0, 6); return t.length > 3 ? t.slice(0, 3) + ' ' + t.slice(3) : t; };
