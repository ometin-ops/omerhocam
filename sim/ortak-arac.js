// Simülasyonların ortak yazı yardımcıları
// 30000 → "30 000", 2.5 → "2,5"
export function sayi(n) {
  let [t, o = ''] = Number(n.toPrecision(11)).toFixed(9).split('.'); o = o.replace(/0+$/, '');
  if (t.length > 4) t = t.replace(/\B(?=(\d{3})+$)/g, '\u00a0');
  return t + (o ? ',' + o : '');
}
export const kes = (a, b) => `<span class="sm-kes" aria-label="${a} bölü ${b}"><i>${a}</i><i>${b}</i></span>`;
export const ebob = (a, b) => (b ? ebob(b, a % b) : a);
