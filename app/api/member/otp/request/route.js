// POST /api/member/otp/request
// Body: { slug, name?, phone, email, purpose: 'REGISTER' | 'LOGIN' }
//
// Aturan: nomor & email dinormalisasi di server, rate limit dihitung dari
// member_otps (3/jam per nomor, 10/jam per IP, jeda 60 detik), kode tidak
// pernah dikembalikan kecuali MEMBER_OTP_DEV_ECHO=1 di luar produksi.

import { adminClient, ConfigError } from '../../../../../lib/member/db.mjs';
import { json, fail, cors, preflight, errorResponse, clientIp } from '../../../../../lib/member/http.mjs';
import { normalizePhone } from '../../../../../lib/member/phone.mjs';
import { generateOtp, hashOtp } from '../../../../../lib/member/otp.mjs';
import {
  decideChannel,
  isWithinRateLimit,
  retryAfterSeconds,
  OTP_TTL_SECONDS,
  OTP_RESEND_SECONDS,
  OTP_IP_MAX_PER_HOUR,
  maskEmail,
  maskPhone,
} from '../../../../../lib/member/otp-policy.mjs';
import { sendOtpEmail, sendOtpWhatsApp } from '../../../../../lib/member/notify.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,62}$/;
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function isSlug(value) {
  return typeof value === 'string' && SLUG_PATTERN.test(value);
}

function normalizeEmail(value) {
  return String(value ?? '').trim().toLowerCase();
}

export async function OPTIONS(request) {
  return preflight(request);
}

export async function POST(request) {
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return fail('INVALID_JSON', 'Permintaan tidak bisa dibaca.', 400, cors(request));
    }

    const slug = String(body?.slug || '').trim().toLowerCase();
    const purpose = String(body?.purpose || 'REGISTER').trim().toUpperCase();
    const headers = cors(request);

    if (!isSlug(slug)) return fail('INVALID_SLUG', 'Studio tidak dikenali.', 400, headers);
    if (purpose !== 'REGISTER' && purpose !== 'LOGIN') {
      return fail('INVALID_PURPOSE', 'Jenis permintaan OTP tidak dikenali.', 400, headers);
    }

    let phone;
    try {
      phone = normalizePhone(body?.phone);
    } catch {
      return fail('INVALID_PHONE', 'Nomor HP tidak valid. Contoh: 081234567890.', 400, headers);
    }

    const client = adminClient();
    const settings = await readSettings(client, slug);
    if (!settings) return fail('UNKNOWN_STUDIO', 'Studio tidak ditemukan.', 404, headers);

    const existing = await readMember(client, slug, phone);
    if (purpose === 'LOGIN' && !existing) {
      return fail('MEMBER_NOT_FOUND', 'Nomor belum terdaftar. Daftar dulu, ya.', 409, headers);
    }
    if (purpose === 'LOGIN' && existing?.status && existing.status !== 'ACTIVE') {
      return fail('MEMBER_INACTIVE', 'Akun member tidak aktif. Hubungi kasir.', 403, headers);
    }

    const email = normalizeEmail(body?.email) || normalizeEmail(existing?.email);
    if (email && !EMAIL_PATTERN.test(email)) {
      return fail('INVALID_EMAIL', 'Format email tidak valid.', 400, headers);
    }
    if (purpose === 'REGISTER' && !email) {
      return fail('INVALID_EMAIL', 'Email wajib diisi untuk mendaftar.', 400, headers);
    }

    // Satu email hanya boleh dipakai satu nomor. Dicek lebih awal supaya
    // pengguna tidak menunggu kode yang pasti gagal saat verifikasi.
    if (purpose === 'REGISTER' && email) {
      const { data: emailOwner, error: emailError } = await client
        .from('studio_members')
        .select('id, phone')
        .eq('business_slug', slug)
        .ilike('email', email)
        .maybeSingle();
      if (emailError) throw emailError;
      if (emailOwner && emailOwner.phone !== phone) {
        return fail('EMAIL_ALREADY_USED', 'Email sudah dipakai nomor lain. Masuk dengan nomor tersebut.', 409, headers);
      }
    }

    const now = new Date();
    const hourAgo = new Date(now.getTime() - 3600 * 1000).toISOString();

    const { data: recentPhone, error: phoneError } = await client
      .from('member_otps')
      .select('created_at')
      .eq('business_slug', slug)
      .eq('phone', phone)
      .gte('created_at', hourAgo)
      .order('created_at', { ascending: false })
      .limit(20);
    if (phoneError) throw phoneError;

    const phoneTimes = (recentPhone || []).map((row) => row.created_at);
    if (!isWithinRateLimit(phoneTimes, now)) {
      const retryAfter = retryAfterSeconds(phoneTimes, now) || OTP_RESEND_SECONDS;
      return json(
        { ok: false, code: 'RATE_LIMITED', message: `Terlalu sering meminta kode. Coba lagi dalam ${retryAfter} detik.`, retryAfter },
        429,
        { ...headers, 'Retry-After': String(retryAfter) }
      );
    }

    const ip = clientIp(request);
    if (ip) {
      const { count, error: ipError } = await client
        .from('member_otps')
        .select('id', { count: 'exact', head: true })
        .eq('business_slug', slug)
        .eq('ip', ip)
        .gte('created_at', hourAgo);
      if (ipError) throw ipError;
      if ((count || 0) >= OTP_IP_MAX_PER_HOUR) {
        return json(
          { ok: false, code: 'RATE_LIMITED', message: 'Terlalu banyak permintaan kode dari jaringan ini. Coba lagi nanti.', retryAfter: 900 },
          429,
          { ...headers, 'Retry-After': '900' }
        );
      }
    }

    const waReady = Boolean(String(settings.fonnte_token || '').trim());
    const configured = decideChannel(settings);
    let channel = null;

    if (configured === 'EMAIL' && email) channel = 'EMAIL';
    else if (configured === 'WHATSAPP' || waReady) channel = 'WHATSAPP';

    if (!channel) {
      if (configured === 'EMAIL' && !email) {
        return fail(
          'NOTIFICATION_NOT_CONFIGURED',
          'Nomor ini belum punya email. Minta kode lewat WhatsApp setelah Token Fonnte diatur di Admin → Pengaturan.',
          503,
          headers
        );
      }
      return fail(
        'NOTIFICATION_NOT_CONFIGURED',
        'Pengiriman kode belum diatur. Isi SMTP atau Token Fonnte di Admin → Pengaturan.',
        503,
        headers
      );
    }

    const pepper = process.env.MEMBER_OTP_PEPPER;
    if (!pepper) {
      return fail('SERVER_NOT_CONFIGURED', 'MEMBER_OTP_PEPPER belum diisi di server.', 503, headers);
    }

    const code = generateOtp();
    const expiresAt = new Date(now.getTime() + OTP_TTL_SECONDS * 1000).toISOString();

    const { data: inserted, error: insertError } = await client
      .from('member_otps')
      .insert({
        business_slug: slug,
        phone,
        email: email || null,
        name: purpose === 'REGISTER' ? String(body?.name || '').trim() || null : null,
        purpose,
        code_hash: hashOtp(code, pepper),
        ip: ip || null,
        user_agent: String(request.headers.get('user-agent') || '').slice(0, 300) || null,
        expires_at: expiresAt,
      })
      .select('id')
      .single();
    if (insertError) throw insertError;

    try {
      if (channel === 'EMAIL') {
        await sendOtpEmail({ to: email, code, studioName: settings.studio_name, smtp: settings });
      } else {
        await sendOtpWhatsApp({ target: phone, code, studioName: settings.studio_name, token: settings.fonnte_token });
      }
    } catch (err) {
      // Baris OTP tidak berguna bila kode tidak pernah sampai ke pengguna.
      await client.from('member_otps').delete().eq('id', inserted.id).then(() => {}, () => {});
      throw err;
    }

    const payload = {
      ok: true,
      channel,
      expiresIn: OTP_TTL_SECONDS,
      resendAfter: OTP_RESEND_SECONDS,
      sentTo: channel === 'EMAIL' ? maskEmail(email) : maskPhone(phone),
    };

    if (process.env.NODE_ENV !== 'production' && process.env.MEMBER_OTP_DEV_ECHO === '1') {
      payload.devCode = code;
    }

    return json(payload, 200, headers);
  } catch (err) {
    if (err instanceof ConfigError) return errorResponse(err, request);
    return errorResponse(err, request);
  }
}

async function readSettings(client, slug) {
  const { data, error } = await client
    .from('studio_settings')
    .select('business_slug, studio_name, smtp_email, smtp_password, email_notif, fonnte_token')
    .eq('business_slug', slug)
    .maybeSingle();
  if (error) throw error;
  return data || null;
}

async function readMember(client, slug, phone) {
  const { data, error } = await client
    .from('studio_members')
    .select('id, phone, email, status')
    .eq('business_slug', slug)
    .eq('phone', phone)
    .maybeSingle();
  if (error) throw error;
  return data || null;
}
