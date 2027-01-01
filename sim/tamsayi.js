// Asansör (7MAT1): tam sayılar, zıt sayı, mutlak değer, rasyonel sayıların yeri
import { hedefler } from './ortak-gorev.js';
import { dogru, nt } from './ortak-yedi.js';
import { kutular } from './arastirma.js';
import { kes } from './ortak-arac.js';
function asansor(S) {
  let k = 0; const H = .95, y = f => (f + 4) * H + .6; S.ekle(S.kutuG(4.4, 9 * H + .5, .5, .16), S.mal(S.RENK.krem), .4, (9 * H + .5) / 2, -1); for (let f = -4; f <= 4; f++) { S.ekle(S.kutuG(4.2, .1, 1.5, .04), S.mal(f ? (f < 0 ? S.RENK.mavi : S.RENK.altin) : S.RENK.nane), .4, y(f) - .46, 0); S.etiket(nt(f), -2.5, y(f), .2, f ? (f < 0 ? 'm' : '') : 'y'); } S.etiket('zemin', 3.6, y(0), .2, 'y'); const c = S.ekle(S.kutuG(1.1, .74, 1, .14), S.mal(S.RENK.mercan, { clearcoat: 1 }), .4, y(0), 0); S.kadraj(0, 4.6, 0, 8, 9.4, 3);
  const h = hedefler(S, [{ soz: 'Zeminin 3 kat altına in.', ok: v => v === -3, tamam: 'Zeminin altı eksi: −3.' }, { soz: 'Şimdi −3’ün zıttı olan kata çık.', ok: v => v === 3, tamam: '−3 ile 3 zeminden eşit uzakta, zıt yönde.' }, { soz: 'Mutlak değeri 4 olan negatif kata git.', ok: v => v === -4, tamam: '−4, zemine 4 kat uzak: |−4| = 4.' }], ['Mutlak değer uzaklıktır', 'Mutlak değer, sayının <strong>sıfıra uzaklığıdır</strong>, bu yüzden negatif olmaz. |−4| = |4| = 4. Zıt sayıların mutlak değerleri eşittir.']);
  const yen = () => { S.git(c, { y: y(k) }, .35); S.oku(`Kat <span class="${k < 0 ? 'm' : 'y'}">${nt(k)}</span>, |${nt(k)}| = ${Math.abs(k)}`); }; S.adim(S.kontrol(''), 'Kat', 0, -4, 4, v => { k = v; yen(); h(v); }); yen();
}
function yer(S) {
  const D = dogru(S, -3, 3, { c: .25 }), h = hedefler(S, [{ soz: 'Topu −3/4’e götür.', ok: v => v === -.75, tamam: '0 ile −1 arasını 4’e böldük, sola 3 parça gittin.' }, { soz: 'Şimdi 1 tam 1/2’ye götür.', ok: v => v === 1.5, tamam: '1 ile 2’nin tam ortası.' }, { soz: 'Son olarak −9/4’e götür.', ok: v => v === -2.25, tamam: '−9/4 = −2 tam 1/4, yani −2’nin biraz solu.' }], ['Rasyonel sayılar', 'İki tam sayının bölümü olarak yazılabilen sayılara <strong>rasyonel sayı</strong> denir. Tam sayılar da rasyoneldir: −2 = −8/4.']);
  const yen = v => { D.git(v); const p = Math.round(Math.abs(v) * 4); S.oku(`${v < 0 ? '−' : ''}${kes(p, 4)}`); }; const s = S.surgu(S.kontrol(''), 'Top', 0, -3, 3, .25, v => { S.ses.tik((v + 3) * 2); yen(v); h(v); }, () => ''); s.el.querySelector('input').setAttribute('aria-label', 'Topun yeri'); yen(0);
}
export default { gorevler: [{ ad: 'Hangi kat?', soz: '', yaw: .22, egim: .22, kur: asansor }, { ad: 'Yerini bul', soz: '', yaw: .08, egim: .6, kur: yer },
  { ad: 'Tam sayı mı?', soz: '', yaw: .2, egim: .5, kur: kutular(['Tam sayı', 'Tam sayı değil'], [['6/3', 0, '6 ÷ 3 = 2, tam sayı.'], ['3/5', 1, '3, 5’e tam bölünmez: 0,6.'], ['−8/2', 0, '−8 ÷ 2 = −4, tam sayı.'], ['0', 0, '0 da bir tam sayıdır.'], ['−2,5', 1, '−3 ile −2 arasında kalır.'], ['−7', 0, 'Negatif tam sayı.']], ['Hepsi rasyonel', 'Kutulara attığın sayıların <strong>hepsi rasyonel</strong>, ama yalnızca bir kısmı tam sayı. Kesir gibi yazılmış olmasına aldanma, önce böl.']) }] };
