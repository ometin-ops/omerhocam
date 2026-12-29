// Video kartının üzerine fareyle gelince kısa, sessiz önizleme (YouTube videoları).
// mountOnizleme(kok): kok içindeki [data-onizle="<YouTube kimliği>"] kartlarını dinler. İsteğe bağlı data-sure (sn).
// Önce videonun içinden üç kare gösterilir, arkada açılan video hazır olunca ona geçilir. Dokunmatik ekranda çalışmaz.
// YouTube ilk 4 saniye ekranın ortasında duraklatma simgesi gösterdiği için video o süre dolunca görünür.
const BEKLE = 250, UZUNLUK = 16000, YT_SIMGE = 4500;
const YT = 'https://www.youtube-nocookie.com';

const css = `
  .onz { position: absolute; inset: 0; overflow: hidden; opacity: 0; transition: opacity .35s ease; pointer-events: none; background: #000; }
  .onz img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; animation: onzKare 3.6s linear infinite; }
  @keyframes onzKare { 0% { opacity: 0; transform: scale(1.02); } 7%, 33% { opacity: 1; } 42%, 100% { opacity: 0; transform: scale(1.08); } }
  .onz iframe { opacity: 0; transition: opacity .4s ease; position: absolute; left: 0; top: -50%; width: 100%; height: 200%; border: 0; pointer-events: none; }  /* YouTube'un başlık ve logosu kırpılan alanda kalır */
  .onz i { position: absolute; left: 0; bottom: 0; height: 4px; width: 100%; transform-origin: 0 50%; transform: scaleX(0); background: #FFC629; }
  .onz.acik { opacity: 1; } .onz.video iframe { opacity: 1; } .onz.acik i { animation: onzYol ${UZUNLUK}ms linear forwards; }
  @keyframes onzYol { to { transform: scaleX(1); } }
  [data-onizle].onz-acik :is(.vk-oynat, .ks-oynat, .vk-sure) { opacity: 0; transition: opacity .25s; }`;

export function mountOnizleme(kok) {
  if (!matchMedia('(hover: hover)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  let kart = null, kutu = null, zaman = [];
  const sonra = (f, ms) => zaman.push(setTimeout(f, ms));

  function kapat() {
    zaman.forEach(clearTimeout); zaman = [];
    if (kutu) { const k = kutu; k.classList.remove('acik'); setTimeout(() => k.remove(), 350); }
    kart?.classList.remove('onz-acik');
    kutu = null; kart = null;
  }
  function ac() {
    const yer = kart.querySelector('[data-onizle-yer]') || kart, sure = Number(kart.dataset.sure) || 0;
    const bas = sure > 60 ? Math.min(Math.round(sure * .12), 90) : sure ? 0 : 8;      // jeneriği atla, anlatımdan göster
    kutu = document.createElement('span'); kutu.className = 'onz'; kutu.setAttribute('aria-hidden', 'true');
    const f = document.createElement('iframe');
    f.tabIndex = -1; f.allow = 'autoplay'; f.title = 'Önizleme';
    f.src = `${YT}/embed/${encodeURIComponent(kart.dataset.onizle)}?autoplay=1&mute=1&controls=0&disablekb=1&fs=0&rel=0&playsinline=1&iv_load_policy=3&cc_load_policy=0&cc_lang_pref=xx&enablejsapi=1&start=${bas}&origin=${encodeURIComponent(location.origin)}`;
    f.addEventListener('load', () => f.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 'onz' }), '*'));
    for (const n of [1, 2, 3]) {
      const r = new Image(); r.alt = ''; r.style.animationDelay = `${(n - 1) * 1.2}s`;
      r.onload = () => { if (r.naturalWidth < 200) r.remove(); else ac2(); }; r.onerror = () => r.remove();
      r.src = `https://i.ytimg.com/vi/${encodeURIComponent(kart.dataset.onizle)}/hq${n}.jpg`; kutu.append(r);
    }
    kutu.append(f, document.createElement('i'));
    const oynat = yer.querySelector('.vk-oynat, .ks-perde');
    yer.insertBefore(kutu, oynat);
    sonra(() => { const k = kart; kapat(); bitti = k; }, UZUNLUK);
  }
  function ac2() { if (!kutu || kutu.classList.contains('acik')) return; kutu.classList.add('acik'); kart.classList.add('onz-acik'); }
  let oynadi = null;
  addEventListener('message', e => {
    const f = kutu?.querySelector('iframe');
    if (!f || e.source !== f.contentWindow || oynadi === kutu) return;
    let d; try { d = JSON.parse(e.data); } catch { return; }
    const durum = d.event === 'onStateChange' ? d.info : d.info?.playerState;
    if (durum !== 1) return;
    f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'unloadModule', args: ['captions'] }), '*');   // altyazı görünmesin
    oynadi = kutu;
    sonra(() => { kutu?.classList.add('video'); ac2(); }, YT_SIMGE);
  });
  let bitti = null;     // önizlemesi biten kart, fare üzerinden ayrılmadan yeniden başlamaz
  kok.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse') return;
    const k = e.target.closest('[data-onizle]');
    if (k === kart || (k && k === bitti)) return;
    kapat(); bitti = null;
    if (!k || !k.dataset.onizle) return;
    kart = k; sonra(ac, BEKLE);
  });
  kok.addEventListener('pointerleave', () => { kapat(); bitti = null; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) kapat(); });
}
