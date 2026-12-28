// Talep kartları: yönetici sayfası (admin-talepler) ve bildirim gelen telefon sayfası (bildirim) aynı görünümü kullanır.
import { icon } from './ikon.js';

export const TUR = { 'ozel-ders': { ad: 'Özel ders', ikon: 'graduation-cap', ton: 't-coral' }, kocluk: { ad: 'Koçluk görüşmesi', ikon: 'messages-square', ton: 't-mint' } };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const telYaz = p => { const d = String(p || ''); return /^90\d{10}$/.test(d) ? `0${d.slice(2, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10)}` : d; };
const gun = iso => new Date(iso + 'T12:00:00').toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });

export async function talepApi(veri, token) {
  let r;
  try { r = await fetch('/api/talep', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(veri) }); }
  catch { throw new Error('Bağlantı kurulamadı.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.message || 'İşlem yapılamadı.'), { kod: r.status });
  return j;
}

function kart(t) {
  const k = TUR[t.tur], tel = String(t.telefon || '').replace(/\D/g, ''), ad = String(t.ad || '').split(' ')[0];
  const mesaj = t.tur === 'kocluk' ? `Merhaba ${ad}, koçluk görüşmesi talebin için yazıyorum. Randevumuzu planlayalım.` : `Merhaba ${ad}, özel ders talebin için yazıyorum.`;
  const yeni = t.durum === 'yeni';
  return `<li class="card p-4 sm:p-5 ${yeni ? '' : 'opacity-75'}">
    <div class="flex items-start gap-3">
      <span class="tile ${k.ton} w-11 h-11">${icon(k.ikon, 'w-5 h-5', 2.3)}</span>
      <div class="min-w-0 flex-1">
        <p class="font-extrabold leading-snug break-words">${esc(t.ad)} <span class="font-semibold text-[#6B6888]">${esc(t.grade)}</span></p>
        <p class="text-sm font-bold text-[#6B6888]">${k.ad}${t.zaman ? ` · ${new Date(t.zaman).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : ''}</p>
      </div>
      ${t.durum === 'yeni' ? '<span class="pill bg-[#FFF1C7] text-[var(--vurgu,#B5500B)]">Yeni</span>' : t.durum === 'tamam' ? '<span class="pill bg-[#DDF7EF] text-[#0B6B53]">Görüşüldü</span>' : '<span class="pill bg-[#F1EFF7] text-[#6B6888]">İptal</span>'}
    </div>
    <dl class="mt-3 space-y-1.5 text-sm font-semibold">
      ${t.konu ? `<div><dt class="inline text-[#6B6888]">Konu:</dt> <dd class="inline">${esc(t.konu)}</dd></div>` : ''}
      ${t.sure ? `<div><dt class="inline text-[#6B6888]">Ne zaman:</dt> <dd class="inline">${esc(t.sure)}</dd></div>` : ''}
      ${t.uygun.length ? `<div><dt class="text-[#6B6888]">Müsait olduğu zamanlar</dt>${t.uygun.map(g => `<dd class="mt-1">${gun(g.tarih)}: <b>${g.araliklar.map(esc).join(', ')}</b></dd>`).join('')}</div>` : ''}
      ${t.not ? `<div><dt class="inline text-[#6B6888]">Not:</dt> <dd class="inline break-words">${esc(t.not)}</dd></div>` : ''}
      ${t.tur === 'kocluk' ? `<div><dt class="inline text-[#6B6888]">Ücret:</dt> <dd class="inline">${t.ucretli ? '<b class="text-[#9A6B00]">Ücretli görüşme (haftalık hakkı dolmuş)</b>' : 'Ücretsiz haktan'}</dd></div>` : ''}
    </dl>
    <div class="flex flex-wrap gap-2 mt-4">
      <a href="https://wa.me/${tel}?text=${encodeURIComponent(mesaj)}" target="_blank" rel="noopener" class="btn btn-primary !py-2.5 !px-4 text-sm">${icon('message-circle', 'w-4 h-4', 2.4)}WhatsApp'tan yaz</a>
      <a href="tel:+${tel}" class="btn btn-ghost !py-2.5 !px-4 text-sm">${telYaz(tel)}</a>
      ${yeni ? `<button type="button" class="btn !py-2.5 !px-4 text-sm bg-[#DDF7EF] text-[#0B6B53]" data-durum="tamam" data-id="${esc(t.id)}">${icon('check', 'w-4 h-4', 2.6)}Görüşüldü</button>
      <button type="button" class="btn !py-2.5 !px-4 text-sm text-[#6B6888]" data-durum="iptal" data-id="${esc(t.id)}">İptal et</button>`
        : `<button type="button" class="btn !py-2.5 !px-4 text-sm text-[#6B6888]" data-durum="yeni" data-id="${esc(t.id)}">Geri al</button>`}
    </div></li>`;
}

// kap: <ul>; durumDegis(id, durum) -> Promise
export function talepCiz(kap, talepler, durumDegis) {
  const sira = [...talepler].sort((a, b) => (b.durum === 'yeni') - (a.durum === 'yeni') || b.zaman - a.zaman);
  kap.innerHTML = sira.length ? sira.map(kart).join('') : '<li class="card p-8 text-center font-bold text-[#6B6888] lg:col-span-2">Henüz talep yok. Öğrenciler talep gönderince burada görünür.</li>';
  kap.querySelectorAll('[data-durum]').forEach(b => b.addEventListener('click', async () => {
    b.disabled = true;
    try { await durumDegis(b.dataset.id, b.dataset.durum); } catch (err) { b.disabled = false; window.toast.error(esc(err.message)); }
  }));
}
