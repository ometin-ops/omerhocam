// Sade iki renkli ikonlar: tek kalınlıkta çizgi (yazı rengi) + tek sarı parça (--ikon-sari).
// Giriş seçenekleri ve destek düğmesi kullanır; hepsi 32x32 ızgarada çizildi.
const V = 'fill="var(--ikon-sari, #FFC629)"';
const YOL = {
  // Öğretmen ve tahta
  'ozel-ders': `<path d="M13 5h12a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3h-5"/><path d="M19 11h4"/><circle cx="10.5" cy="12.5" r="4" ${V}/><path d="M3.5 27a7 7 0 0 1 14 0"/>`,
  // Dizüstü bilgisayar ve oynat
  sistem: `<rect x="5.5" y="5.5" width="21" height="15.5" rx="3"/><path d="M3 26h26"/><path d="M13.8 10.2v6.1l5.2-3.05z" ${V}/>`,
  // Sırt çantası
  ogrenci: `<path d="M12 6.3V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v1.3"/><path d="M7 14.5a9 9 0 0 1 18 0V25a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3z"/><path d="M11.5 28v-5.5a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2V28" ${V}/><path d="M12.5 14h7"/>`,
  // Yetişkin ve çocuk
  veli: `<circle cx="12" cy="9" r="4.5"/><path d="M3.5 27v-1.5a8.5 8.5 0 0 1 12-7.7"/><circle cx="22" cy="17" r="3.2" ${V}/><path d="M16 27a6 6 0 0 1 12 0"/>`,
  // Konuşma balonu: destek
  destek: `<path d="M16 4.5c7 0 12.5 4.6 12.5 10.7S23 26 16 26c-1.6 0-3.1-.2-4.5-.7L5.5 28l1.6-5.2c-2.2-2-3.6-4.6-3.6-7.6C3.5 9.1 9 4.5 16 4.5z"/><circle cx="16" cy="15.3" r="3" ${V}/>`,
  // Pusula: yol gösteren koç
  kocluk: `<circle cx="16" cy="16" r="12.5"/><path d="M21.5 10.5l-3.2 7.8-7.8 3.2 3.2-7.8z" ${V}/>`,
};
export const sadeIkon = (ad, cls = '') => `<svg class="${cls}" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${YOL[ad]}</svg>`;
