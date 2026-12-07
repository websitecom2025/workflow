// Normalisasi nomor HP Indonesia. Satu bentuk kanonik: 62xxxxxxxxxx
// Dipakai sebelum rate limit, pencarian member, dan pengiriman WA/email.

export function normalizePhone(input) {
  const digits = String(input ?? '').replace(/\D/g, '');
  let n = digits;

  if (n.startsWith('620')) n = '62' + n.slice(3);
  else if (n.startsWith('0')) n = '62' + n.slice(1);
  else if (n.startsWith('8')) n = '62' + n;

  if (!n.startsWith('62')) throw new Error('INVALID_PHONE');
  if (n.length < 10 || n.length > 15) throw new Error('INVALID_PHONE');

  return n;
}

export function isValidPhone(input) {
  try {
    normalizePhone(input);
    return true;
  } catch {
    return false;
  }
}

// Untuk ditampilkan: 6281234567890 -> 0812-3456-7890
export function formatPhoneId(canonical) {
  const n = String(canonical ?? '').replace(/\D/g, '');
  if (!n.startsWith('62')) return n;
  const local = '0' + n.slice(2);
  const parts = [local.slice(0, 4), local.slice(4, 8), local.slice(8)].filter(Boolean);
  return parts.join('-');
}
