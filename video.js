// Ders videosu bağlantılarını çözer: YouTube (normal, kısa, shorts, embed, canlı) ve Google Drive.
// parseVideoUrl(url) -> { kind, id, embed, thumb } ya da geçersizse null

export function parseVideoUrl(raw) {
  let url;
  try {
    url = new URL(String(raw || '').trim());
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\.|^m\./, '');

  // YouTube
  let yt = null;
  if (host === 'youtu.be') {
    yt = url.pathname.slice(1).split('/')[0];
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com' || host === 'music.youtube.com') {
    if (url.searchParams.get('v')) yt = url.searchParams.get('v');
    else {
      const m = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?#]+)/);
      if (m) yt = m[1];
    }
  }
  if (yt && /^[A-Za-z0-9_-]{11}$/.test(yt)) {
    return {
      kind: 'youtube',
      id: yt,
      embed: `https://www.youtube-nocookie.com/embed/${yt}?rel=0&modestbranding=1&autoplay=1`,
      thumb: `https://i.ytimg.com/vi/${yt}/mqdefault.jpg`,      // 320×180, tam 16:9 (siyah bant yok)
      thumbHq: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`,
    };
  }

  // Google Drive (dosya paylaşımı "Bağlantıya sahip olan herkes" olmalı)
  if (host === 'drive.google.com' || host === 'docs.google.com') {
    const m = url.pathname.match(/\/file\/d\/([^/]+)/);
    const id = m ? m[1] : url.searchParams.get('id');
    if (id && /^[A-Za-z0-9_-]{10,}$/.test(id)) {
      return {
        kind: 'drive',
        id,
        embed: `https://drive.google.com/file/d/${id}/preview`,
        thumb: null,
      };
    }
  }
  return null;
}

// ---------------------------------------------------------------
// İki anlatım: her dersin asıl videosu (url) ve isteğe bağlı ikinci anlatımı vardır.
//   anlatim: 'kalemo' | 'ogretmen'  -> asıl videoyu kim anlatıyor (yazmıyorsa Kalemo)
//   ogretmen_url / kalemo_url (+ _id, _ad, _sure, _bolumler) -> diğer kişinin anlatımı
// Aynı kural api/otomatik-ekle.js içinde de var; birini değiştirirsen ötekini de değiştir.
// ---------------------------------------------------------------
export const ANLATIMLAR = [{ id: 'ogretmen', ad: 'Öğretmen', dinle: 'Öğretmenden dinle', icon: 'graduation-cap' }, { id: 'kalemo', ad: 'Kalemo', dinle: "Kalemo'dan dinle", icon: 'pencil' }];
export const asilAnlatim = v => (v.anlatim === 'ogretmen' || v.anlatim === 'kalemo' ? v.anlatim : v.kalemo_url ? 'ogretmen' : 'kalemo');
export const digerAnlatim = kim => (kim === 'kalemo' ? 'ogretmen' : 'kalemo');
// Dersin seçilen kişiden anlatımı (yoksa null). Video arası sorular asıl videonun anlarına bağlı olduğu için ikincide çıkmaz.
export function anlatimVideosu(v, kim) {
  if (asilAnlatim(v) === kim) return parseVideoUrl(v.url) ? v : null;
  const url = v[`${kim}_url`];
  if (!parseVideoUrl(url || '')) return null;
  return { ...v, url, title: v[`${kim}_ad`] || v.title, sure: v[`${kim}_sure`] || null, bolumler: v[`${kim}_bolumler`] || [], sorular: [] };
}
