// Pengiriman OTP lewat SMTP tenant atau Fonnte. Tidak ada kode yang dicetak
// ke log: bila pengiriman gagal, pesan error menyebut penyebab yang bisa
// ditindaklanjuti, bukan isi pesan.

import nodemailer from 'nodemailer';

export class NotifyError extends Error {
  constructor(code, message, status = 502) {
    super(message || code);
    this.name = 'NotifyError';
    this.code = code;
    this.status = status;
  }
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function sendOtpEmail({ to, code, studioName, smtp }) {
  const senderEmail = String(smtp?.smtp_email || '').trim();
  const senderPass = String(smtp?.smtp_password || '').trim();

  if (!senderEmail || !senderPass) {
    throw new NotifyError(
      'SMTP_NOT_CONFIGURED',
      'SMTP belum diatur. Isi email dan password SMTP di Admin → Pengaturan.',
      503
    );
  }
  if (!to) {
    throw new NotifyError('INVALID_EMAIL', 'Email penerima belum diisi.', 400);
  }

  // Konfigurasi mengikuti /api/send-email yang sudah dipakai studio (Gmail 465 SSL).
  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user: senderEmail, pass: senderPass },
  });

  const name = String(studioName || 'Amber Coffee');
  const html = `
    <div style="font-family:Arial,sans-serif;color:#16241d;line-height:1.5">
      <p>Halo,</p>
      <p>Kode verifikasi ${escapeHtml(name)} Anda:</p>
      <p style="font-size:28px;letter-spacing:6px;font-weight:700;margin:16px 0">${escapeHtml(code)}</p>
      <p>Kode berlaku 5 menit dan hanya bisa dipakai sekali.</p>
      <p>Bila Anda tidak meminta kode ini, abaikan email ini dan jangan berikan kode kepada siapa pun.</p>
    </div>`;

  try {
    await transporter.sendMail({
      from: `"${name}" <${senderEmail}>`,
      to,
      subject: `Kode verifikasi ${name}`,
      text: `Kode verifikasi ${name}: ${code}. Berlaku 5 menit. Jangan berikan kode ini kepada siapa pun.`,
      html,
    });
  } catch (err) {
    throw new NotifyError('SEND_FAILED', `Email gagal dikirim: ${err?.message || 'tidak diketahui'}`, 502);
  }

  return { ok: true };
}

export async function sendOtpWhatsApp({ target, code, studioName, token }) {
  const fonnteToken = String(token || '').trim();
  if (!fonnteToken) {
    throw new NotifyError(
      'WA_NOT_CONFIGURED',
      'Token Fonnte belum diatur. Isi Token Fonnte di Admin → Pengaturan.',
      503
    );
  }
  if (!target) {
    throw new NotifyError('INVALID_PHONE', 'Nomor WhatsApp penerima belum diisi.', 400);
  }

  const message = `Kode verifikasi ${String(studioName || 'Amber Coffee')}: ${code}\nBerlaku 5 menit. Jangan berikan kode ini kepada siapa pun.`;

  let response;
  try {
    response = await fetch('https://api.fonnte.com/send', {
      method: 'POST',
      headers: {
        Authorization: fonnteToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ target, message, countryCode: '62' }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch (err) {
    throw new NotifyError('SEND_FAILED', `WhatsApp gagal dikirim: ${err?.message || 'jaringan tidak tersedia'}`, 502);
  }

  let result = null;
  try {
    result = await response.json();
  } catch {
    result = null;
  }

  if (!response.ok || !result || result.status === false) {
    const reason = result?.reason || `HTTP ${response.status}`;
    throw new NotifyError('SEND_FAILED', `WhatsApp gagal dikirim: ${reason}`, 502);
  }

  return { ok: true };
}
