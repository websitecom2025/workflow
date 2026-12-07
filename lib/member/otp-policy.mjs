// Aturan OTP yang murni (tanpa DB, tanpa jaringan) supaya bisa diuji
// `node --test`. Route handler memakai fungsi ini sebagai satu-satunya
// sumber kebenaran untuk kanal, rate limit, dan pemetaan error.

export const OTP_TTL_SECONDS = 300;
export const OTP_RESEND_SECONDS = 60;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_PHONE_MAX_PER_HOUR = 3;
export const OTP_IP_MAX_PER_HOUR = 10;

// SMTP tenant lebih dulu (lebih murah & bisa diaudit), lalu Fonnte.
// Null berarti tenant belum mengatur apa pun -> 503 NOTIFICATION_NOT_CONFIGURED.
export function decideChannel(settings = {}) {
  const smtpEmail = String(settings?.smtp_email || '').trim();
  const smtpPassword = String(settings?.smtp_password || '').trim();
  const fonnteToken = String(settings?.fonnte_token || '').trim();

  if (smtpEmail && smtpPassword) return 'EMAIL';
  if (fonnteToken) return 'WHATSAPP';
  return null;
}

// `true` berarti boleh mengirim. Dua pagar: jeda kirim ulang dan kuota per jam.
export function isWithinRateLimit(timestamps, now = new Date(), options = {}) {
  const { maxPerHour = OTP_PHONE_MAX_PER_HOUR, minGapSeconds = OTP_RESEND_SECONDS } = options;
  const nowMs = new Date(now).getTime();

  const times = (Array.isArray(timestamps) ? timestamps : [])
    .map((value) => (value instanceof Date ? value.getTime() : new Date(value).getTime()))
    .filter((value) => Number.isFinite(value) && value <= nowMs)
    .sort((a, b) => b - a);

  if (!times.length) return true;
  if (minGapSeconds > 0 && nowMs - times[0] < minGapSeconds * 1000) return false;

  const withinHour = times.filter((value) => nowMs - value < 3600 * 1000).length;
  return withinHour < maxPerHour;
}

// Selisih detik sampai pengguna boleh meminta kode lagi (minimal 1).
export function retryAfterSeconds(timestamps, now = new Date(), minGapSeconds = OTP_RESEND_SECONDS) {
  const nowMs = new Date(now).getTime();
  const latest = (Array.isArray(timestamps) ? timestamps : [])
    .map((value) => (value instanceof Date ? value.getTime() : new Date(value).getTime()))
    .filter((value) => Number.isFinite(value) && value <= nowMs)
    .sort((a, b) => b - a)[0];

  if (!latest) return 0;
  return Math.max(1, Math.ceil(minGapSeconds - (nowMs - latest) / 1000));
}

// Urutan penting: kunci terkunci lebih dulu daripada pesan kedaluwarsa,
// supaya pengguna tahu harus minta kode baru, bukan menebak kode lama.
export function otpErrorCode(row, now = new Date()) {
  if (!row) return 'OTP_INVALID';
  if (Number(row.attempts || 0) >= OTP_MAX_ATTEMPTS) return 'OTP_ATTEMPTS_EXCEEDED';
  if (new Date(row.expires_at).getTime() <= new Date(now).getTime()) return 'OTP_EXPIRED';
  return null;
}

export function maskEmail(email) {
  const value = String(email || '').trim();
  const at = value.indexOf('@');
  if (at < 1) return '';
  const local = value.slice(0, at);
  const visible = local.slice(0, 1);
  return `${visible}${'*'.repeat(Math.max(2, local.length - 1))}${value.slice(at)}`;
}

export function maskPhone(phone) {
  const value = String(phone || '').replace(/\D/g, '');
  if (value.length < 6) return '';
  const local = value.startsWith('62') ? `0${value.slice(2)}` : value;
  return `${local.slice(0, 4)}${'*'.repeat(Math.max(2, local.length - 6))}${local.slice(-2)}`;
}
