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
    ? `<a href="${esc(it.href)}" class="${cls}" data-nav="${esc(it.key)}" title="${esc(it.label)}">${it.html ? `<span class="side-av" data-side-av>${it.html}</span>` : icon(it.icon, 'w-6 h-6', 2.1)}<span>${esc(it.label)}</span><span class="side-badge hidden" data-badge="${esc(it.key)}"></span></a>`
    : `<button type="button" class="${cls}" data-nav="${esc(it.key)}" title="${esc(it.label)}">${icon(it.icon, 'w-6 h-6', 2.1)}<span>${esc(it.label)}</span></button>`;
  if (side) {
    side.innerHTML = `
      <a href="${esc(logoHref)}" class="side-logo" aria-label="Ana sayfa"><img src="/logo-kare.png" alt="Ömer Hoca"></a>
      <nav class="flex flex-col items-center gap-1.5" aria-label="Menü">${items.map(it => link(it, 'side-link')).join('')}</nav>
      <div class="side-spacer"></div>
      <div class="flex flex-col items-center gap-1.5">${footer.map(it => link(it, 'side-link')).join('')}</div>`;
  }
  if (bottom) {
    bottom.innerHTML = [...items, ...footer.filter(f => f.mobile)].map(it => link(it, '')).join('');
  }
  document.querySelectorAll('[data-nav]').forEach(el => {
    const it = [...items, ...footer].find(x => x.key === el.dataset.nav);
    if (it?.onClick) el.addEventListener('click', e => { e.preventDefault(); it.onClick(); });
  });
  setActive(active);
  requestAnimationFrame(() => startTheme());
}

export function setActive(key) {
  document.querySelectorAll('[data-nav]').forEach(el => {
    const on = el.dataset.nav === key;
    el.classList.toggle('is-on', on);
    if (on) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
  });
}

export function setBadge(key, n) {
  document.querySelectorAll(`[data-badge="${key}"]`).forEach(b => {
    b.textContent = n > 9 ? '9+' : n;
    b.classList.toggle('hidden', !n);
  });
}

// Yönetici menüsü (tüm yönetici sayfalarında aynı)
export const ADMIN_NAV = [
  { key: 'ogrenciler', label: 'Öğrenciler', icon: 'users', href: '/admin-ogrenciler' },
  { key: 'talepler', label: 'Talepler', icon: 'message-circle', href: '/admin-talepler' },
  { key: 'videolar', label: 'Videolar', icon: 'play-circle', href: '/admin-videolar' },
  { key: 'yazililar', label: 'Yazılılar', icon: 'file-pen-line', href: '/admin-yazililar' },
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
