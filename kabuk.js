// Panel kabuğu: sol menü (tablet/bilgisayar) ve alt menü (telefon) tek yerden çizilir.
// mountShell({ items: [{ key, label, icon, href }], footer: [{ key, label, icon, html?, href?, onClick? }], active })
// html: ikon yerine gösterilecek resim (örn. öğrencinin avatarı); sonradan [data-side-av] ile güncellenir
// setBadge(key, sayı)  ·  setActive(key)
import { icon } from './ikon.js';
import { startTheme } from './tema.js';

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function mountShell({ items, footer = [], active, logoHref = '/' }) {
  const side = document.querySelector('[data-shell-side]');
  const bottom = document.querySelector('[data-shell-bottom]');
  const link = (it, cls) => it.href
    ? `<a href="${esc(it.href)}" class="${cls}" data-nav="${esc(it.key)}">${it.html ? `<span class="side-av" data-side-av>${it.html}</span>` : icon(it.icon, 'w-6 h-6', 2.1)}<span class="nav-ad">${esc(it.label)}</span><span class="side-badge hidden" data-badge="${esc(it.key)}"></span></a>`
    : `<button type="button" class="${cls}" data-nav="${esc(it.key)}">${icon(it.icon, 'w-6 h-6', 2.1)}<span class="nav-ad">${esc(it.label)}</span></button>`;
  if (side) {
    side.innerHTML = `
      <a href="${esc(logoHref)}" class="side-logo" aria-label="Ana sayfa"><img src="/logo-kare.png" alt="Ömer Hoca"></a>
      <nav class="flex flex-col items-center gap-1.5" aria-label="Menü">${items.map(it => link(it, 'side-link')).join('')}</nav>
      <div class="side-spacer"></div>
      <div class="flex flex-col items-center gap-1.5">${footer.map(it => link(it, 'side-link')).join('')}</div>`;
  }
  if (bottom) {
    // Alt menüde en çok 5 düğme: fazlası varsa ilk 4'ü + "Daha fazla"; kalanlar sağda dikey açılır
    const alt = [...items, ...footer.filter(f => f.mobile)], tasan = alt.length > 5 ? alt.splice(4) : [];
    bottom.innerHTML = alt.map(it => link(it, '')).join('');
    if (tasan.length) dahaMenu(bottom, tasan.map(it => link(it, 'side-link')).join(''));
  }
  document.querySelectorAll('[data-nav]').forEach(el => {
    const it = [...items, ...footer].find(x => x.key === el.dataset.nav);
    if (it?.onClick) el.addEventListener('click', e => { e.preventDefault(); it.onClick(); });
  });
  setActive(active);
  // Ders ve yazılı sayfaları, bağlantının üstüne gelince ya da basınca önden indirilir (destekleyen tarayıcılarda)
  if (HTMLScriptElement.supports?.('speculationrules') && !document.getElementById('on-yukle')) {
    const s = document.createElement('script'); s.type = 'speculationrules'; s.id = 'on-yukle';
    s.textContent = JSON.stringify({ prefetch: [{ where: { or: [{ href_matches: '/ders*' }, { href_matches: '/yazili*' }] }, eagerness: 'moderate' }] });
    document.head.appendChild(s);
  }
  requestAnimationFrame(() => startTheme());
}

function dahaMenu(bottom, linkler) {
  bottom.classList.add('bes');
  bottom.insertAdjacentHTML('beforeend', `<button type="button" data-daha aria-expanded="false" aria-controls="yan-menu"><span class="daha-ik" aria-hidden="true"><i></i><i></i><i></i></span><span class="nav-ad">Daha fazla</span><span class="side-badge hidden" data-daha-badge></span></button>`);
  bottom.insertAdjacentHTML('afterend', `<div class="yan-perde" data-yan-kapat></div><nav id="yan-menu" class="yan-menu" aria-label="Diğer sayfalar">${linkler}</nav>`);
  const btn = bottom.querySelector('[data-daha]'), menu = document.getElementById('yan-menu');
  [...menu.children].forEach((el, i) => el.style.setProperty('--i', i));
  const ac = v => { document.documentElement.classList.toggle('yan-acik', v); btn.setAttribute('aria-expanded', v); };
  btn.addEventListener('click', () => ac(btn.getAttribute('aria-expanded') !== 'true'));
  document.querySelector('[data-yan-kapat]').addEventListener('click', () => ac(false));
  menu.addEventListener('click', e => { if (e.target.closest('[data-nav]')) ac(false); });
  bottom.addEventListener('click', e => { if (e.target.closest('[data-nav]')) ac(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { ac(false); btn.focus(); } });
  matchMedia('(min-width: 768px)').addEventListener('change', e => { if (e.matches) ac(false); });
}

export function setActive(key) {
  document.querySelectorAll('[data-nav]').forEach(el => {
    const on = el.dataset.nav === key;
    el.classList.toggle('is-on', on);
    if (on) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
  });
  document.querySelector('[data-daha]')?.classList.toggle('is-on', !!document.querySelector('.yan-menu .is-on'));
}

export function setBadge(key, n) {
  document.querySelectorAll(`[data-badge="${key}"]`).forEach(b => {
    b.textContent = n > 9 ? '9+' : n;
    b.classList.toggle('hidden', !n);
  });
  const d = document.querySelector('[data-daha-badge]');
  if (d) {
    const t = [...document.querySelectorAll('.yan-menu [data-badge]:not(.hidden)')].reduce((a, b) => a + (parseInt(b.textContent) || 0), 0);
    d.textContent = t > 9 ? '9+' : t; d.classList.toggle('hidden', !t);
  }
}

// Yönetici menüsü (tüm yönetici sayfalarında aynı)
export const ADMIN_NAV = [
  { key: 'ogrenciler', label: 'Öğrenciler', icon: 'users', href: '/admin-ogrenciler' },
  { key: 'talepler', label: 'Talepler', icon: 'message-circle', href: '/admin-talepler' },
  { key: 'icerik', label: 'İçerik', icon: 'layers', href: '/admin-icerik' },
  { key: 'kutuphane', label: 'Kütüphane', icon: 'library', href: '/kutuphane-admin' },
  { key: 'oyunlar', label: 'Oyunlar', icon: 'gamepad', href: '/oyun-admin' },
];

// Öğrenci menüsü. Panel içinde base = '' (#plan), diğer sayfalarda base = '/ogrenci-paneli'
export const studentNav = (base = '') => [
  { key: 'plan', label: 'Ana sayfa', icon: 'home', href: `${base}#plan` },
  { key: 'planlama', label: 'Takvim', icon: 'calendar-days', href: `${base}#planlama` },
  { key: 'videolar', label: 'Videolar', icon: 'play-circle', href: `${base}#videolar` },
  { key: 'yazililar', label: 'Yazılılar', icon: 'file-pen-line', href: `${base}#yazililar` },
  { key: 'denemeler', label: 'Denemeler', icon: 'chart-line', href: `${base}#denemeler` },
  { key: 'kutuphane', label: 'Kütüphane', icon: 'library', href: `${base}#kutuphane` },
  { key: 'oyunlar', label: 'Oyunlar', icon: 'gamepad', href: `${base}#oyunlar` },
];
