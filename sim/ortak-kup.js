// Küpleri r'li sıralara dizen ortak yardımcı (Küp Fabrikası ve ortak bölen görevi kullanır)
export const carpanlar = n => Array.from({ length: n }, (_, i) => i + 1).filter(i => n % i === 0);
// Küpleri "sıra" satıra eşit böler; artanlar yana ayrılıp mercan rengine döner. { sutun, artan, w, d } döner
export function diz(S, kupler, sira, { renk, x0 = 0, z0 = 0, hiz = 1 } = {}) {
  const n = kupler.length, sutun = Math.floor(n / sira), artan = n - sutun * sira, w = sutun, d = sira;
  kupler.forEach((k, i) => {
    const tam = i < sutun * sira, r = Math.floor(i / Math.max(1, sutun)), c = i % Math.max(1, sutun), j = i - sutun * sira;
    const x = tam ? x0 + c - (w - 1) / 2 : x0 + w / 2 + 1.6 + Math.floor(j / Math.max(3, d)) * 1.05, z = tam ? z0 + r - (d - 1) / 2 : z0 - (Math.max(3, d) - 1) / 2 + (j % Math.max(3, d)) * 1.05;
    S.renkle(k, tam ? renk : S.RENK.mercan); S.git(k, { x, y: .47, z, ry: tam ? 0 : .5, ark: 1.1 }, .55 * hiz, i * Math.min(.016, .35 / n), 'yumusak');
  });
  return { sutun, artan, w, d };
}
