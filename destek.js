// Sağ alttaki destek düğmesi: tek hapta iki seçenek, "Özel ders" ve "Koçluk".
// Talepler sunucuda (api/talep.js) kaydedilir; öğretmenin / koçun telefonuna bildirim gider.
// mountDestek({ auth, grade }) -> { goster(bool) }
import { icon } from './ikon.js';
import { sadeIkon } from './sade-ikon.js';
import { sinifDersleri } from './konular.js';
import { attachPhoneMask, formatPhoneInput } from './telefon.js';

const SURELER = ['1-2 gün içinde', '3-5 gün içinde', '1 hafta içinde', 'Acelem yok'];
const ARALIKLAR = ['09:00-12:00', '12:00-15:00', '15:00-18:00', '18:00-21:00'];
const HAK = 2;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const CSS = `
  /* Bilgisayar: tek hap, iki seçenek. Telefon: sağ kenara yapışık yarım daire, dokununca seçenekler açılır */
  .ds { position: fixed; right: 1.5rem; bottom: 1.5rem; z-index: 45; animation: dsGel .5s .4s cubic-bezier(.2,.9,.3,1) backwards; }
  .ds[hidden] { display: none; }
  @media (min-width: 1440px) { .ds { right: calc((100vw - 1440px) / 2 + 1.75rem); } }
  .ds-kap { position: relative; display: flex; padding: .4rem; border-radius: 2rem; box-shadow: 0 14px 28px -12px rgba(20,18,28,.75); }
  /* Siyah zeminde akan sarı dalgalar; parlak dalga yazının altında kalır ki yazı hep okunsun */
  .ds-dalga { position: absolute; inset: 0; overflow: hidden; border-radius: inherit; background: linear-gradient(100deg, #14121C, #2B2310 50%, #14121C); }
  .ds-dalga::before, .ds-dalga::after { content: ''; position: absolute; top: 0; bottom: 0; left: -220px; right: 0; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='60' viewBox='0 0 220 60' preserveAspectRatio='none'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0.23' stop-color='%23FFC629' stop-opacity='0.18'/%3E%3Cstop offset='1' stop-color='%23FFC629' stop-opacity='0.55'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath fill='url%28%23g%29' d='M0 26C50 26 55 14 110 14S170 26 220 26V60H0z'/%3E%3C/svg%3E") repeat-x 0 0 / 220px 100%; animation: dsAk 7s linear infinite; }
  .ds-dalga::after { left: 0; right: -160px; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='60' viewBox='0 0 160 60' preserveAspectRatio='none'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0.70' stop-color='%23FFC629' stop-opacity='0.75'/%3E%3Cstop offset='1' stop-color='%23FFC629' stop-opacity='1'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath fill='url%28%23g%29' d='M0 54C36 54 40 42 80 42S124 54 160 54V60H0z'/%3E%3C/svg%3E") repeat-x 0 0 / 160px 100%; animation: dsAk2 4.5s linear infinite; }
  .ds-sec { position: relative; display: flex; align-items: center; gap: .55rem; height: 3.1rem; padding: 0 1.15rem 0 .95rem; border-radius: 9999px; color: #fff; font-weight: 800; font-size: .95rem; white-space: nowrap; transition: background .18s, color .18s; }
  .ds-sec svg { width: 1.6rem; height: 1.6rem; flex-shrink: 0; animation: dsKipir 9s 2.5s ease-in-out infinite; } .ds-sec + .ds-sec svg { animation-delay: 2.9s; }
  .ds-sec:hover, .ds-sec[aria-busy=true] { background: #FFC629; color: #2D2A4A; --ikon-sari: #fff; }
  .ds-sec:active { background: #FFB400; }
  .ds-sec:focus-visible, .ds-tut:focus-visible, .ds-d button:focus-visible { outline: 3px solid #FFB400; outline-offset: 3px; }
  .ds-tut { display: none; }
  @keyframes dsAk { to { transform: translateX(220px); } }
  @keyframes dsAk2 { to { transform: translateX(-160px); } }
  @keyframes dsGel { from { opacity: 0; transform: translateY(2.5rem); } }
  @keyframes dsKipir { 0%, 9%, 100% { transform: none; } 3% { transform: rotate(-10deg) scale(1.12); } 6% { transform: rotate(8deg) scale(1.08); } }
  @media (max-width: 767px) {
    .ds { right: 0; bottom: auto; top: calc(50% - 2.6rem); animation-name: dsGelYan; }
    .ds-tut { position: relative; display: grid; place-items: center; width: 2.6rem; height: 5.2rem; padding-left: .35rem; border-radius: 2.6rem 0 0 2.6rem; color: #fff; box-shadow: -6px 8px 20px -8px rgba(20,18,28,.7); }
    .ds-tut svg { position: relative; grid-area: 1 / 1; width: 1.6rem; height: 1.6rem; transition: transform .25s, opacity .2s; }
    .ds-tut svg:last-child, .ds-acik .ds-tut svg { opacity: 0; transform: rotate(-60deg) scale(.6); } .ds-acik .ds-tut svg:last-child { opacity: 1; transform: none; }
    .ds-kap { position: absolute; right: 3.1rem; top: 50%; flex-direction: column; border-radius: 1.6rem; visibility: hidden; opacity: 0; transform: translate(2.5rem, -50%) scale(.85); transform-origin: right center; transition: transform .3s cubic-bezier(.2,1.2,.4,1), opacity .2s, visibility .3s; }
    .ds-acik .ds-kap { visibility: visible; opacity: 1; transform: translate(0, -50%); }
    .ds-sec { height: 3rem; }
    .ds-kap { padding-bottom: 1.15rem; } .ds-kap .ds-dalga::before, .ds-kap .ds-dalga::after { top: auto; height: 3.7rem; }
    .ds-tut .ds-dalga::after { top: -35%; }
  }
  @keyframes dsGelYan { from { transform: translateX(100%); } }

  .ds-ikon { width: 2.3rem; height: 2.3rem; flex-shrink: 0; }
  .ds-d { width: min(560px, calc(100vw - 1rem)); max-height: min(92dvh, 820px); margin: auto; padding: 0; border: 0; border-radius: 1.9rem; background: #fff; color: var(--ink); box-shadow: 0 30px 70px -25px rgba(45,42,74,.55); overflow: hidden; }
  .ds-d[open] { display: flex; flex-direction: column; animation: dsPop .28s cubic-bezier(.2,1.1,.4,1) both; }
  .ds-d::backdrop { background: rgba(45,42,74,.45); backdrop-filter: blur(4px); }
  @keyframes dsPop { from { opacity: 0; transform: translateY(18px) scale(.96); } to { opacity: 1; transform: none; } }
  .ds-d form { display: flex; flex-direction: column; min-height: 0; }
  .ds-bas { display: flex; align-items: center; gap: .8rem; padding: 1.2rem 1.25rem .9rem; }
  .ds-bas h2 { flex: 1; font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: 1.35rem; line-height: 1.15; }
  .ds-govde { overflow-y: auto; padding: 0 1.25rem 1.1rem; display: grid; gap: 1.15rem; }
  .ds-alt { padding: .9rem 1.25rem; background: #FFFDF6; border-top: 1px solid var(--line); }
  .ds-alt .btn { width: 100%; }
  .ds-alt .btn:disabled { opacity: .65; }
  .ds-hata { font-size: .85rem; font-weight: 700; color: #B3331F; margin-bottom: .6rem; }
  .ds-hata:empty { display: none; }
  .ds-bilgi { display: flex; gap: .7rem; border-radius: 1.2rem; padding: .85rem 1rem; font-size: .88rem; font-weight: 600; line-height: 1.45; }
  .ds-bilgi b { font-weight: 800; display: block; }
  .ds-bilgi svg { flex-shrink: 0; margin-top: .1rem; }
  .ds-et { display: block; font-weight: 800; font-size: .92rem; margin-bottom: .5rem; }
  .ds-et i { font-style: normal; font-weight: 600; color: #6B6888; }
  .ds-ip { font-size: .78rem; font-weight: 600; color: #6B6888; margin-top: .4rem; }
  .ds-cipler { display: grid; grid-template-columns: 1fr 1fr; gap: .5rem; }
  .ds-cip { min-height: 2.75rem; padding: .5rem .4rem; border-radius: 1rem; background: #FAF4E6; font-weight: 800; font-size: .86rem; color: var(--ink); border: 2px solid transparent; transition: background .15s, border-color .15s, color .15s; font-variant-numeric: tabular-nums; }
  .ds-cip:hover { background: #FBF5E5; }
  .ds-cip[aria-pressed=true] { background: var(--primary-50); border-color: var(--primary); color: #7A3A00; }
  .ds-gunler { display: grid; grid-template-columns: repeat(7, 1fr); gap: .35rem; }
  .ds-gunler .ds-cip { padding: .45rem 0; line-height: 1.2; font-size: .75rem; }
  .ds-gunler .ds-cip b { display: block; font-size: 1.1rem; font-weight: 800; }
  .ds-gun { border-radius: 1.2rem; border: 1.5px solid var(--line); padding: .75rem .8rem .8rem; }
  .ds-gun strong { display: block; font-size: .88rem; font-weight: 800; margin-bottom: .5rem; }
  @media (min-width: 520px) { .ds-gun .ds-cipler { grid-template-columns: repeat(4, 1fr); } .ds-gun .ds-cip { font-size: .8rem; } }
  .ds-onay { display: flex; gap: .7rem; align-items: center; font-weight: 700; font-size: .88rem; cursor: pointer; }
  .ds-onay input { width: 1.25rem; height: 1.25rem; accent-color: var(--primary); flex-shrink: 0; }

  .ds-ok { text-align: center; padding: 2.6rem 1.5rem 1.6rem; position: relative; overflow: hidden; }
  .ds-ok h2 { font-family: 'Baloo 2', sans-serif; font-weight: 700; font-size: 1.55rem; line-height: 1.2; margin-top: 1.3rem; text-wrap: balance; animation: dsYuk .5s .55s both; }
  .ds-ok p { font-weight: 600; color: #5F5C7D; margin: .6rem auto 1.5rem; max-width: 25rem; line-height: 1.5; animation: dsYuk .5s .7s both; }
  .ds-ok .btn { animation: dsYuk .5s .85s both; min-width: 10rem; }
  .ds-tik { width: 7rem; height: 7rem; margin: 0 auto; position: relative; }
  .ds-tik svg { position: relative; width: 100%; height: 100%; overflow: visible; }
  .ds-tik .daire { fill: #DDF7EF; transform-origin: center; animation: dsDaire .5s cubic-bezier(.2,1.5,.4,1) both; }
  .ds-tik .cizgi { fill: none; stroke: #159A7A; stroke-width: 7; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 70; stroke-dashoffset: 70; animation: dsCiz .45s .35s ease-out forwards; }
  .ds-tik i { position: absolute; left: 50%; top: 50%; width: .6rem; height: .6rem; margin: -.3rem; border-radius: 35%; opacity: 0; animation: dsKonfeti .9s .4s ease-out; }
  @keyframes dsDaire { from { transform: scale(0); } to { transform: none; } }
  @keyframes dsCiz { to { stroke-dashoffset: 0; } }
  @keyframes dsYuk { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
  @keyframes dsKonfeti { 0% { opacity: 1; transform: rotate(var(--a)) translateX(2rem) scale(.4); } 70% { opacity: 1; } 100% { opacity: 0; transform: rotate(var(--a)) translateX(6.4rem) scale(1); } }
  @media (prefers-reduced-motion: reduce) { .ds, .ds-sec svg, .ds-dalga::before, .ds-dalga::after { animation: none; } .ds-kap, .ds-tut svg { transition: none; } .ds-d[open], .ds-ok *, .ds-tik * { animation-duration: .01s !important; animation-delay: 0s !important; } }`;

export function mountDestek({ auth, grade }) {
  if (!document.getElementById('ds-css')) document.head.insertAdjacentHTML('beforeend', `<style id="ds-css">${CSS}</style>`);
  let hak = null;        // { hak, kalan, yenilenme }
  let telefon = '';
  let mesgul = false;

  const kok = document.createElement('div');
  kok.className = 'ds';
  kok.innerHTML = `
    <button type="button" class="ds-tut" aria-label="Özel ders ve koçluk" aria-expanded="false" aria-controls="ds-kap"><span class="ds-dalga"></span>${sadeIkon('destek')}${icon('x', '', 2.6)}</button>
    <div class="ds-kap" id="ds-kap"><span class="ds-dalga"></span>
      <button type="button" class="ds-sec" data-ac="ozel-ders" aria-haspopup="dialog">${sadeIkon('ozel-ders')}Özel ders</button>
      <button type="button" class="ds-sec" data-ac="kocluk" aria-haspopup="dialog">${sadeIkon('kocluk')}Koçluk</button></div>`;
  document.body.appendChild(kok);
  kok.setAttribute('role', 'group'); kok.setAttribute('aria-label', 'Özel ders ve koçluk');
  let acan = null;       // pencere kapanınca odak bu düğmeye döner

  async function api(veri) {
    const token = await auth.currentUser.getIdToken();
    let r;
    try { r = await fetch('/api/talep', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(veri) }); }
    catch { throw new Error('Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.'); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.message || 'İşlem yapılamadı. Biraz sonra tekrar dene.'), { ek: j });
    return j;
  }
  async function durumCek() {
    try { const d = await api({ islem: 'durum' }); hak = d.kocluk; telefon = d.telefon || ''; } catch { /* genel metin kalır */ }
  }
  // Telefondaki yarım daire (bilgisayarda gizli)
  const tut = kok.querySelector('.ds-tut');
  const ac = v => { kok.classList.toggle('ds-acik', v); tut.setAttribute('aria-expanded', v); };
  const acik = () => kok.classList.contains('ds-acik');
  tut.addEventListener('click', () => ac(!acik()));
  document.addEventListener('click', e => { if (acik() && !kok.contains(e.target)) ac(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && acik()) { ac(false); tut.focus(); } });
  kok.querySelectorAll('[data-ac]').forEach(b => b.addEventListener('click', async () => {
    if (mesgul) return;
    mesgul = true; acan = getComputedStyle(tut).display !== 'none' ? tut : b; b.setAttribute('aria-busy', 'true');
    try {
      await durumCek();      // pencere güncel hak bilgisiyle açılsın
      if (b.dataset.ac === 'kocluk') kocluk(); else ozelDers();
    } finally { ac(false); mesgul = false; b.removeAttribute('aria-busy'); }
  }));

  // ---------- Ortak pencere ----------
  function pencere({ baslik, ikon, govde, dugme }) {
    const d = document.createElement('dialog');
    d.className = 'ds-d';
    d.setAttribute('aria-labelledby', 'ds-baslik');
    d.innerHTML = `
      <form novalidate>
        <div class="ds-bas">${sadeIkon(ikon, 'ds-ikon')}<h2 id="ds-baslik">${baslik}</h2>
          <button type="button" class="icon-btn !w-10 !h-10 bg-[#FAF4E6]" data-kapat aria-label="Kapat">${icon('x', 'w-5 h-5', 2.5)}</button></div>
        <div class="ds-govde">${govde}
          <div><label class="ds-et" for="ds-tel">Sana ulaşabileceğimiz numara</label><input id="ds-tel" type="tel" class="field" autocomplete="tel" placeholder="05XX XXX XX XX"></div>
          <div><label class="ds-et" for="ds-not">Eklemek istediğin bir şey var mı? <i>(isteğe bağlı)</i></label><textarea id="ds-not" class="field" rows="2" maxlength="300"></textarea></div>
        </div>
        <div class="ds-alt"><p class="ds-hata" role="alert"></p><button type="submit" class="btn btn-primary">${dugme}</button></div>
      </form>`;
    document.body.appendChild(d);
    const tel = d.querySelector('#ds-tel');
    tel.value = telefon ? formatPhoneInput(telefon).value : '';
    attachPhoneMask(tel);
    d.addEventListener('close', () => { d.remove(); acan?.focus({ preventScroll: true }); });
    d.addEventListener('click', e => { if (e.target.closest('[data-kapat]')) d.close(); });
    d.showModal();
    return d;
  }
  const hata = (d, m) => { d.querySelector('.ds-hata').textContent = m; };
  function telAl(d) {
    const v = d.querySelector('#ds-tel').value.replace(/\D/g, '');
    if (!/^05\d{9}$/.test(v)) { hata(d, 'Cep telefonu numaranı 05XX XXX XX XX biçiminde yaz.'); d.querySelector('#ds-tel').focus(); return null; }
    return v;
  }
  async function gonder(d, veri, bitti) {
    const btn = d.querySelector('[type=submit]'), yazi = btn.innerHTML;
    hata(d, ''); btn.disabled = true; btn.textContent = 'Gönderiliyor...';
    try {
      const r = await api({ ...veri, not: d.querySelector('#ds-not').value.trim() });
      hak = r.kocluk;
      bitti(r);
    } catch (err) {
      btn.disabled = false; btn.innerHTML = yazi;
      return err;
    }
  }
  function basarili(d, baslik, alt) {
    const renk = ['#FFC629', '#FF8A6B', '#FFC94D', '#3CC9A6', '#4DB5F0', '#FF7EB3'];
    d.innerHTML = `<div class="ds-ok" role="status">
      <div class="ds-tik" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<i style="--a:${i * 30}deg;background:${renk[i % 6]}"></i>`).join('')}
        <svg viewBox="0 0 100 100"><circle class="daire" cx="50" cy="50" r="48"/><path class="cizgi" d="M30 52l14 14 27-30"/></svg></div>
      <h2 id="ds-baslik">${baslik}</h2><p>${alt}</p>
      <button type="button" class="btn btn-primary" data-kapat>Tamam</button></div>`;
    d.querySelector('[data-kapat]').focus({ preventScroll: true });
  }
  const secili = (kap, b) => kap.querySelectorAll('.ds-cip').forEach(x => x.setAttribute('aria-pressed', x === b));

  // ---------- Özel ders ----------
  function ozelDers() {
    const dersler = sinifDersleri(grade) || [];
    const konular = dersler.flatMap(d => d.uniteler);
    const d = pencere({
      baslik: 'Birebir özel ders', ikon: 'ozel-ders', dugme: 'Talebimi gönder',
      govde: `
        <div class="ds-bilgi bg-[#FFF5DA] text-[#6B4E00]">${icon('ticket', 'w-5 h-5', 2.3)}<span><b>Sana özel indirimli fiyat</b>Özel ders ücretlidir. Sistemimizi kullanan öğrencilere normal fiyatın altında, indirimli fiyat uygulanır. Fiyatı öğretmenin sana iletir.</span></div>
        <div><label class="ds-et" for="ds-konu">Hangi konudan destek almak istiyorsun?</label>
          ${konular.length ? `<select id="ds-konu" class="field"><option value="">Konu seç</option>${konular.map(u => `<optgroup label="${esc(u.unite)}">${u.konular.map(k => `<option value="${esc(k.kod ? `${k.kod} · ${k.ad}` : k.ad)}">${esc(k.ad)}</option>`).join('')}</optgroup>`).join('')}<option value="*">Başka bir konu</option></select>` : ''}
          <input id="ds-konu2" class="field ${konular.length ? 'hidden mt-2' : ''}" maxlength="100" placeholder="Konuyu yaz" aria-label="Konuyu yaz"></div>
        <div><span class="ds-et" id="ds-sure-et">Dersi ne zaman almak istersin?</span>
          <div class="ds-cipler" role="group" aria-labelledby="ds-sure-et">${SURELER.map(s => `<button type="button" class="ds-cip" data-sure="${s}" aria-pressed="false">${s}</button>`).join('')}</div></div>`,
    });
    let sure = '';
    const sec = d.querySelector('#ds-konu'), yaz = d.querySelector('#ds-konu2');
    sec?.addEventListener('change', () => { const o = sec.value === '*'; yaz.classList.toggle('hidden', !o); if (o) yaz.focus(); });
    d.querySelectorAll('[data-sure]').forEach(b => b.addEventListener('click', () => { sure = b.dataset.sure; secili(b.parentNode, b); }));
    d.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault();
      const konu = sec && sec.value !== '*' ? sec.value : yaz.value.trim();
      if (!konu) { hata(d, 'Hangi konudan destek istediğini seç.'); (sec && sec.value !== '*' ? sec : yaz).focus(); return; }
      if (!sure) { hata(d, 'Dersi ne zaman almak istediğini seç.'); return; }
      const tel = telAl(d); if (!tel) return;
      const err = await gonder(d, { islem: 'ozel-ders', konu, sure, telefon: tel }, () => basarili(d, 'Öğretmenin en kısa sürede sana ulaşacaktır', 'Talebin öğretmenine iletildi. Ders saatini ve sana özel indirimli fiyatı birlikte konuşacaksınız.'));
      if (err) hata(d, err.message);
    });
  }

  // ---------- Koçluk ----------
  function kocluk() {
    const gunler = Array.from({ length: 7 }, (_, i) => { const t = new Date(); t.setHours(12, 0, 0, 0); t.setDate(t.getDate() + i + 1); return t; });
    const iso = t => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    const uzun = t => t.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
    const d = pencere({
      baslik: 'Koçluk görüşmesi', ikon: 'kocluk', dugme: 'Görüşme iste',
      govde: `<div data-hakbox class="grid gap-3"></div>
        <div><span class="ds-et" id="ds-gun-et">Hangi günler müsaitsin?</span>
          <div class="ds-gunler" role="group" aria-labelledby="ds-gun-et">${gunler.map((t, i) => `<button type="button" class="ds-cip" data-gun="${i}" aria-pressed="false" aria-label="${uzun(t)}">${t.toLocaleDateString('tr-TR', { weekday: 'short' })}<b>${t.getDate()}</b></button>`).join('')}</div>
          <p class="ds-ip">Birden fazla gün seçebilirsin. Koçun sana WhatsApp'tan yazıp randevuyu bu saatlere göre planlar.</p></div>
        <div data-saatler class="grid gap-2.5 empty:hidden"></div>`,
    });
    const sec = new Map();   // gün sırası -> Set(aralık)
    const ucretli = () => !!hak && hak.kalan <= 0;
    function hakBox() {
      const u = ucretli();
      d.querySelector('[data-hakbox]').innerHTML = u ? `
        <div class="ds-bilgi bg-[#FFF5DA] text-[#6B4E00]">${icon('ticket', 'w-5 h-5', 2.3)}<span><b>Bu haftaki ${HAK} ücretsiz görüşme hakkını kullandın</b>${hak.yenilenme ? `Yeni hakkın ${uzun(new Date(hak.yenilenme + 'T12:00:00'))} günü açılır. ` : ''}Beklemek istemezsen ücretli görüşme isteyebilirsin; ücretini koçun sana iletir.</span></div>
        <label class="ds-onay"><input type="checkbox" data-onay>Bu görüşmenin ücretli olduğunu biliyorum</label>`
        : `<div class="ds-bilgi bg-[#DDF7EF] text-[#0B5B47]">${icon('award', 'w-5 h-5', 2.3)}<span><b>${hak ? `Bu hafta ${hak.kalan} ücretsiz görüşme hakkın kaldı` : `Haftada ${HAK} görüşme ücretsiz`}</b>Her hafta ${HAK} görüşme ücretsizdir, daha fazlası ücretlidir.</span></div>`;
      d.querySelector('[type=submit]').textContent = u ? 'Ücretli görüşme iste' : 'Görüşme iste';
    }
    function saatler() {
      const kap = d.querySelector('[data-saatler]');
      kap.innerHTML = [...sec.keys()].sort((a, b) => a - b).map(i => `<div class="ds-gun" role="group" aria-label="${uzun(gunler[i])} saatleri"><strong>${uzun(gunler[i])}, hangi saatler?</strong>
        <div class="ds-cipler">${ARALIKLAR.map(a => `<button type="button" class="ds-cip" data-g="${i}" data-a="${a}" aria-pressed="${sec.get(i).has(a)}">${a.replace('-', ' - ')}</button>`).join('')}</div></div>`).join('');
    }
    hakBox();
    d.addEventListener('click', e => {
      const g = e.target.closest('[data-gun]'), a = e.target.closest('[data-a]');
      if (g) {
        const i = Number(g.dataset.gun);
        if (sec.has(i)) sec.delete(i); else sec.set(i, new Set());
        g.setAttribute('aria-pressed', sec.has(i)); saatler();
      } else if (a) {
        const s = sec.get(Number(a.dataset.g));
        if (s.has(a.dataset.a)) s.delete(a.dataset.a); else s.add(a.dataset.a);
        a.setAttribute('aria-pressed', s.has(a.dataset.a));
      }
    });
    d.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault();
      if (!sec.size) { hata(d, 'Müsait olduğun en az bir gün seç.'); return; }
      const bos = [...sec].sort(([a], [b]) => a - b).find(([, s]) => !s.size);
      if (bos) { hata(d, `${uzun(gunler[bos[0]])} için saat aralığı seç.`); return; }
      if (ucretli() && !d.querySelector('[data-onay]').checked) { hata(d, 'Devam etmek için görüşmenin ücretli olduğunu onayla.'); d.querySelector('[data-onay]').focus(); return; }
      const tel = telAl(d); if (!tel) return;
      const err = await gonder(d, { islem: 'kocluk', telefon: tel, ucretliOnay: ucretli(), uygun: [...sec].map(([i, s]) => ({ tarih: iso(gunler[i]), araliklar: [...s] })) },
        r => basarili(d, 'Koçun en kısa sürede sana ulaşacaktır', `Koçun WhatsApp'tan yazıp randevunu planlayacak. ${r.ucretli ? 'Bu görüşme ücretli; ücretini koçun sana iletecek.' : r.kocluk.kalan ? `Bu hafta ${r.kocluk.kalan} ücretsiz görüşme hakkın kaldı.` : 'Bu haftaki ücretsiz görüşme haklarını kullandın.'}`));
      if (err) {
        if (err.ek?.kocluk) { hak = err.ek.kocluk; hakBox(); d.querySelector('.ds-govde').scrollTop = 0; }   // hak bu arada başka cihazda dolmuş
        hata(d, err.message);
      }
    });
  }

  return { goster: v => { kok.hidden = !v; if (!v) ac(false); } };
}
