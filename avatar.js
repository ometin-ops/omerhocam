// Öğrenci avatarları: Microsoft Fluent Emoji 3D seti (MIT lisansı)
// https://github.com/microsoft/fluentui-emoji

const BASE = 'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets';

// key: kayıtta tutulan değer, name: ekranda görünen ad, folder: setteki klasör adı
export const AVATARS = [
  ['tilki', 'Tilki', 'Fox'],
  ['rakun', 'Rakun', 'Raccoon'],
  ['panda', 'Panda', 'Panda'],
  ['baykus', 'Baykuş', 'Owl'],
  ['aslan', 'Aslan', 'Lion'],
  ['kaplan', 'Kaplan', 'Tiger face'],
  ['kedi', 'Kedi', 'Cat face'],
  ['kopek', 'Köpek', 'Dog face'],
  ['ayi', 'Ayı', 'Bear'],
  ['kutup-ayisi', 'Kutup Ayısı', 'Polar bear'],
  ['koala', 'Koala', 'Koala'],
  ['tavsan', 'Tavşan', 'Rabbit face'],
  ['penguen', 'Penguen', 'Penguin'],
  ['kurbaga', 'Kurbağa', 'Frog'],
  ['maymun', 'Maymun', 'Monkey face'],
  ['unicorn', 'Unicorn', 'Unicorn'],
  ['ejderha', 'Ejderha', 'Dragon face'],
  ['hamster', 'Hamster', 'Hamster'],
  ['kurt', 'Kurt', 'Wolf'],
  ['kirpi', 'Kirpi', 'Hedgehog'],
  ['tembel-hayvan', 'Tembel Hayvan', 'Sloth'],
  ['civciv', 'Civciv', 'Hatching chick'],
  ['papagan', 'Papağan', 'Parrot'],
  ['yunus', 'Yunus', 'Dolphin'],
  ['balina', 'Balina', 'Spouting whale'],
  ['ahtapot', 'Ahtapot', 'Octopus'],
  ['kaplumbaga', 'Kaplumbağa', 'Turtle'],
  ['kelebek', 'Kelebek', 'Butterfly'],
  ['robot', 'Robot', 'Robot'],
  ['uzayli', 'Uzaylı', 'Alien'],
].map(([key, name, folder]) => ({
  key,
  name,
  url: `${BASE}/${encodeURIComponent(folder)}/3D/${folder.toLowerCase().replace(/ /g, '_')}_3d.png`,
}));

const BY_KEY = Object.fromEntries(AVATARS.map(a => [a.key, a]));

export function avatarUrl(key) {
  return BY_KEY[key]?.url || null;
}

export function avatarName(key) {
  return BY_KEY[key]?.name || '';
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Avatar ya da (seçilmemişse) ismin baş harfi. sizeCls ör. "w-11 h-11 text-lg"
export function avatarHtml(key, name, sizeCls = 'w-11 h-11 text-lg', extra = '') {
  const url = avatarUrl(key);
  if (url) {
    return `<span class="${sizeCls} ${extra} rounded-2xl bg-gradient-to-br from-[#efe9ff] to-[#d9ccff] flex items-center justify-center shrink-0 overflow-hidden"><img src="${esc(url)}" alt="${esc(avatarName(key))} avatarı" class="w-[88%] h-[88%] object-contain drop-shadow-sm" loading="lazy"></span>`;
  }
  const initial = (String(name || '?').trim().charAt(0) || '?').toLocaleUpperCase('tr-TR');
  return `<span class="${sizeCls} ${extra} rounded-2xl bg-[#6b46ff] text-[#d4ff00] flex items-center justify-center font-black shrink-0">${esc(initial)}</span>`;
}
