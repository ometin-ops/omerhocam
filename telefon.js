// Telefon numarası alanlarını yazarken "0555 123 45 67" (4-3-2-2) biçiminde gruplar.
// Kullanım: import { attachPhoneMask } from './telefon.js'; attachPhoneMask(inputElement);

export function formatPhoneInput(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  // +90 / 90 ile yapıştırılan numaralar: başındaki 90'ı at
  if (d.startsWith('90') && d.length >= 12) d = d.slice(2);
  // Başında 0 yoksa ekle (ör. "555..." → "0555...")
  let prepended = false;
  if (d && d[0] !== '0') { d = '0' + d; prepended = true; }
  d = d.slice(0, 11);
  const parts = [d.slice(0, 4), d.slice(4, 7), d.slice(7, 9), d.slice(9, 11)].filter(Boolean);
  return { value: parts.join(' '), prepended };
}

export function attachPhoneMask(input) {
  if (!input || input.dataset.phoneMask) return;
  input.dataset.phoneMask = '1';
  input.setAttribute('inputmode', 'tel');
  input.setAttribute('maxlength', '14');

  const apply = () => {
    const pos = input.selectionStart ?? input.value.length;
    const digitsBefore = input.value.slice(0, pos).replace(/\D/g, '').length;
    const { value, prepended } = formatPhoneInput(input.value);
    if (value === input.value) return;
    input.value = value;
    // İmleci aynı rakamın arkasında tut
    const target = digitsBefore + (prepended ? 1 : 0);
    let count = 0;
    let i = 0;
    while (i < value.length && count < target) {
      if (/\d/.test(value[i])) count++;
      i++;
    }
    if (document.activeElement === input) input.setSelectionRange(i, i);
  };

  // Boşluğun hemen arkasında Backspace'e basılırsa boşluk yerine önündeki rakamı sil
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Backspace') return;
    const pos = input.selectionStart;
    if (pos && pos === input.selectionEnd && input.value[pos - 1] === ' ') {
      input.setSelectionRange(pos - 1, pos - 1);
    }
  });
  input.addEventListener('input', apply);
  // Tarayıcının otomatik doldurduğu değerleri de biçimlendir
  if (input.value) apply();
}
