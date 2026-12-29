// Sağ alttaki destek düğmesi: "Birebir özel ders istiyorum" ve "Koçumla görüşmek istiyorum".
// Talepler sunucuda (api/talep.js) kaydedilir; öğretmenin / koçun telefonuna bildirim gider.
// mountDestek({ auth, grade }) -> { goster(bool) }
import { icon } from './ikon.js';
import { sinifDersleri } from './konular.js';
import { attachPhoneMask, formatPhoneInput } from './telefon.js';

const SURELER = ['1-2 gün içinde', '3-5 gün içinde', '1 hafta içinde', 'Acelem yok'];
const ARALIKLAR = ['09:00-12:00', '12:00-15:00', '15:00-18:00', '18:00-21:00'];
const HAK = 2;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const CSS = `
  .ds { position: fixed; right: 1.5rem; bottom: 1.5rem; z-index: 45; display: flex; flex-direction: column; align-items: flex-end; gap: 2.4rem; pointer-events: none; }
  .ds > * { pointer-events: auto; }
  .ds[hidden] { display: none; }
  @media (min-width: 1440px) { .ds { right: calc((100vw - 1440px) / 2 + 1.75rem); } }

  /* Düğme: koyu zemin, üst kenarından taşan koç ve sarı ışık halkası */
  .ds-ana { position: relative; display: flex; align-items: center; height: 4.25rem; padding: 0 .7rem 0 6.35rem; border-radius: 1.7rem; background: #2D2A4A; color: #fff; text-align: left; box-shadow: 0 0 0 4px #fff, 0 20px 34px -12px rgba(45,42,74,.7); transition: transform .2s cubic-bezier(.3,1.4,.5,1), background .2s; animation: dsGel .6s .5s cubic-bezier(.25,1.3,.45,1) backwards; }
  .ds-ana:hover { background: #3a3660; transform: translateY(-4px); }
  .ds-ana:active { transform: scale(.97); }
  .ds-ana::before { content: ''; position: absolute; inset: -4px; border-radius: 1.95rem; box-shadow: 0 0 0 4px #FFC629; opacity: 0; animation: dsHalka 5s 1.6s ease-out infinite; pointer-events: none; }
  .ds-ana[aria-expanded=true]::before { animation: none; }
  .ds-koc { position: absolute; left: .35rem; bottom: 0; width: 5.6rem; height: 5.9rem; overflow: hidden; border-radius: 0 0 0 1.4rem; }
  .ds-koc img { position: absolute; left: 0; bottom: 0; width: 100%; transform-origin: 50% 100%; animation: dsCik .7s 1s cubic-bezier(.25,1.5,.45,1) both, dsSelam 5s 2.2s ease-in-out infinite; }
  .ds-yazi { white-space: nowrap; } .ds-yazi b { display: block; font-size: 1.02rem; font-weight: 800; line-height: 1.25; } .ds-yazi small { display: block; font-size: .8rem; font-weight: 600; color: #FFE08A; margin-top: .1rem; }
  .ds-ok2 { flex-shrink: 0; width: 2.4rem; height: 2.4rem; margin-left: .9rem; display: grid; place-items: center; border-radius: 9999px; background: #FFC629; color: #2D2A4A; }
  .ds-ok2 .kapa { display: none; } .ds-ana[aria-expanded=true] .ac { display: none; } .ds-ana[aria-expanded=true] .kapa { display: block; }
  .ds-etiket { display: none; }
  @keyframes dsGel { from { opacity: 0; transform: translateY(5rem); } }
  @keyframes dsCik { from { transform: translateY(100%); } }
  @keyframes dsSelam { 0%, 24%, 100% { transform: none; } 5%, 15% { transform: rotate(-4deg) translateY(-2px); } 10%, 20% { transform: rotate(4deg); } }
  @keyframes dsHalka { 0% { opacity: .95; transform: none; } 26%, 100% { opacity: 0; transform: scale(1.09, 1.32); } }

  /* Telefon: açılışta yazılı gelir, sayfa kaydırılınca ya da birkaç saniye sonra yuvarlağa küçülür */
  @media (max-width: 767px) {
    .ds { right: 1rem; bottom: calc(6.4rem + env(safe-area-inset-bottom) * .5); }
    .ds-ana { height: 3.75rem; padding-left: 5.3rem; } .ds-koc { width: 4.7rem; height: 5rem; left: .2rem; } .ds-yazi b { font-size: .95rem; } .ds-ok2 { width: 2.1rem; height: 2.1rem; margin-left: .7rem; }
    .ds-kucuk .ds-ana { width: 4.4rem; height: 4.4rem; padding: 0; border-radius: 9999px; } .ds-kucuk .ds-yazi, .ds-kucuk .ds-ok2 { display: none; } .ds-kucuk .ds-ana::before { border-radius: 9999px; }
    .ds-kucuk .ds-koc { inset: 0; width: 100%; height: 100%; border-radius: 9999px; } .ds-kucuk .ds-koc img { bottom: -.1rem; }
    .ds-kucuk .ds-etiket { display: block; position: absolute; left: 50%; bottom: -.65rem; transform: translateX(-50%); padding: .12rem .6rem; border-radius: 9999px; background: #FFC629; color: #2D2A4A; font-size: .74rem; font-weight: 800; white-space: nowrap; box-shadow: 0 0 0 2px #fff; }
    @keyframes dsHalka { 0% { opacity: .95; transform: none; } 26%, 100% { opacity: 0; transform: scale(1.25); } }
  }

  .ds-menu { width: min(24rem, calc(100vw - 2rem)); background: #fff; border-radius: 2rem; padding: 1.25rem 1rem 1rem; box-shadow: 0 30px 70px -20px rgba(45,42,74,.65); transform-origin: 85% 100%; animation: dsAc .3s cubic-bezier(.2,1.25,.4,1) both; }
  .ds-menu[hidden] { display: none; }
  .ds-menu h2 { font-family: 'Baloo 2', sans-serif; font-size: 1.4rem; font-weight: 700; line-height: 1.15; color: var(--ink); padding: 0 .4rem .9rem; }
  .ds-sec { position: relative; width: 100%; min-height: 6.4rem; display: flex; align-items: center; gap: .6rem; text-align: left; padding: .8rem .9rem .8rem 7.2rem; border-radius: 1.5rem; overflow: hidden; background: #FFE9A8; transition: transform .18s, box-shadow .18s; animation: dsYuk .4s .08s backwards; }
  .ds-sec + .ds-sec { margin-top: .7rem; background: #CDF1E6; animation-delay: .15s; }
  .ds-sec:hover { transform: translateY(-3px); box-shadow: 0 16px 26px -16px rgba(45,42,74,.55); }
  .ds-sec img { position: absolute; left: .55rem; bottom: 0; width: 6.1rem; transition: transform .3s cubic-bezier(.3,1.5,.5,1); transform-origin: bottom; } .ds-sec:hover img { transform: scale(1.07); }
  .ds-sec span { flex: 1; } .ds-sec b { display: block; font-weight: 800; font-size: 1.05rem; line-height: 1.25; color: #2D2A4A; }
  .ds-sec small { display: block; font-size: .84rem; font-weight: 600; line-height: 1.35; margin-top: .2rem; color: #4d4a68; }
  .ds-sec > svg { flex-shrink: 0; color: #2D2A4A; }
  .ds-resim { flex-shrink: 0; width: 4rem; height: 4rem; padding: .25rem .25rem 0; border-radius: 1.2rem; overflow: hidden; display: grid; place-items: end center; } .ds-resim img { width: 100%; }
  .ds-ana:focus-visible, .ds-sec:focus-visible, .ds-d button:focus-visible { outline: 3px solid #FFB400; outline-offset: 4px; }
  @keyframes dsAc { from { opacity: 0; transform: scale(.85) translateY(12px); } to { opacity: 1; transform: none; } }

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
  @media (prefers-reduced-motion: reduce) { .ds-ana, .ds-ana::before, .ds-koc img { animation: none; } .ds-menu, .ds-sec, .ds-d[open], .ds-ok *, .ds-tik * { animation-duration: .01s !important; animation-delay: 0s !important; } }`;

export function mountDestek({ auth, grade }) {
  if (!document.getElementById('ds-css')) document.head.insertAdjacentHTML('beforeend', `<style id="ds-css">${CSS}</style>`);
  let hak = null;        // { hak, kalan, yenilenme }
  let telefon = '';
  let mesgul = false;

  const kok = document.createElement('div');
  kok.className = 'ds';
  kok.innerHTML = `
    <div class="ds-menu" id="ds-menu" role="group" aria-labelledby="ds-menu-ad" hidden>
      <h2 id="ds-menu-ad">Nasıl yardımcı olalım?</h2>
      <button type="button" class="ds-sec" data-ac="ozel-ders"><img src="/gorsel/ozel-ders.webp" alt=""><span><b>Birebir özel ders</b><small>Takıldığın konuyu öğretmeninle çalış. Sana özel indirimli</small></span>${icon('chevron-right', 'w-5 h-5', 2.8)}</button>
      <button type="button" class="ds-sec" data-ac="kocluk"><img src="/gorsel/koc.webp" alt=""><span><b>Koçumla görüşme</b><small data-hak></small></span>${icon('chevron-right', 'w-5 h-5', 2.8)}</button>
    </div>
    <button type="button" class="ds-ana" aria-label="Özel ders ve koçluk" aria-expanded="false" aria-controls="ds-menu">
      <span class="ds-koc"><img src="/gorsel/koc.webp" alt=""></span>
      <span class="ds-yazi"><b>Özel ders ve koçluk</b><small>Takıldın mı? Yanındayız</small></span>
      <span class="ds-ok2"><span class="ac -rotate-90">${icon('chevron-right', 'w-5 h-5', 3)}</span><span class="kapa">${icon('x', 'w-5 h-5', 3)}</span></span>
      <span class="ds-etiket">Destek</span></button>`;
  document.body.appendChild(kok);
  const ana = kok.querySelector('.ds-ana'), menu = kok.querySelector('.ds-menu');

  async function api(veri) {
    const token = await auth.currentUser.getIdToken();
    let r;
    try { r = await fetch('/api/talep', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(veri) }); }
    catch { throw new Error('Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.'); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.message || 'İşlem yapılamadı. Biraz sonra tekrar dene.'), { ek: j });
    return j;
  }
  function hakYaz() {
    kok.querySelector('[data-hak]').textContent = !hak ? `Haftada ${HAK} ücretsiz görüşme`
      : hak.kalan ? `Bu hafta ${hak.kalan} ücretsiz hakkın kaldı` : "Bu haftaki ücretsiz hakkın doldu";
  }
  async function durumCek() {
    try { const d = await api({ islem: 'durum' }); hak = d.kocluk; telefon = d.telefon || ''; } catch { /* genel metin kalır */ }
    hakYaz();
  }
  const kucult = () => kok.classList.add('ds-kucuk');   // yalnızca telefonda görünümü değiştirir
  setTimeout(kucult, 7000);
  addEventListener('scroll', () => { if (scrollY > 80) kucult(); }, { passive: true });
  function menuAc(ac) {
    menu.hidden = !ac;
    ana.setAttribute('aria-expanded', ac);
    if (ac) durumCek();
  }
  hakYaz();
  ana.addEventListener('click', () => menuAc(menu.hidden));
  document.addEventListener('click', e => { if (!menu.hidden && !kok.contains(e.target)) menuAc(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { menuAc(false); ana.focus(); } });
  kok.querySelectorAll('[data-ac]').forEach(b => b.addEventListener('click', async () => {
    if (mesgul) return;
    mesgul = true;
    try {
      if (!hak) await durumCek();      // pop-up doğru hak bilgisiyle açılsın
      menuAc(false);
      if (b.dataset.ac === 'kocluk') kocluk(); else ozelDers();
    } finally { mesgul = false; }
  }));

  // ---------- Ortak pencere ----------
  function pencere({ baslik, resim, ton, govde, dugme }) {
    const d = document.createElement('dialog');
    d.className = 'ds-d';
    d.setAttribute('aria-labelledby', 'ds-baslik');
    d.innerHTML = `
      <form novalidate>
        <div class="ds-bas"><span class="ds-resim" style="background:${ton}"><img src="/gorsel/${resim}.webp" alt=""></span><h2 id="ds-baslik">${baslik}</h2>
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
    d.addEventListener('close', () => { d.remove(); ana.focus({ preventScroll: true }); });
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
      hak = r.kocluk; hakYaz();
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
      baslik: 'Birebir özel ders', resim: 'ozel-ders', ton: '#FFE9A8', dugme: 'Talebimi gönder',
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
      baslik: 'Koçluk görüşmesi', resim: 'koc', ton: '#CDF1E6', dugme: 'Görüşme iste',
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
        if (err.ek?.kocluk) { hak = err.ek.kocluk; hakYaz(); hakBox(); d.querySelector('.ds-govde').scrollTop = 0; }   // hak bu arada başka cihazda dolmuş
        hata(d, err.message);
      }
    });
  }

  return { goster: v => { kok.hidden = !v; if (!v) menuAc(false); } };
}
