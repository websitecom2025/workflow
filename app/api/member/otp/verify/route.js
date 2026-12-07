// POST /api/member/otp/verify
// Body: { slug, phone, code, purpose }
// Sukses: { token, expiresAt, member, isNew }. Kode hanya bisa dipakai sekali;
// percobaan salah menambah `attempts` dan terkunci setelah 5 kali.

import { adminClient } from '../../../../../lib/member/db.mjs';
import { json, fail, cors, preflight, errorResponse } from '../../../../../lib/member/http.mjs';
import { normalizePhone } from '../../../../../lib/member/phone.mjs';
import { hashOtp, safeEqual } from '../../../../../lib/member/otp.mjs';
import { otpErrorCode, OTP_MAX_ATTEMPTS } from '../../../../../lib/member/otp-policy.mjs';
import { createSession } from '../../../../../lib/member/session.mjs';
import { memberView, MEMBER_VIEW_FIELDS } from '../../../../../lib/member/view.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,62}$/;
const CODE_PATTERN = /^\d{6}$/;

const OTP_MESSAGES = {
  OTP_INVALID: 'Kode salah. Periksa lagi, ya.',
  OTP_EXPIRED: 'Kode sudah kedaluwarsa. Minta kode baru.',
  OTP_ATTEMPTS_EXCEEDED: 'Terlalu banyak percobaan. Minta kode baru.',
};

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

    const headers = cors(request);
    const slug = String(body?.slug || '').trim().toLowerCase();
    const purpose = String(body?.purpose || 'REGISTER').trim().toUpperCase();
    const code = String(body?.code || '').trim();

    if (typeof slug !== 'string' || !SLUG_PATTERN.test(slug)) {
      return fail('INVALID_SLUG', 'Studio tidak dikenali.', 400, headers);
    }
    if (purpose !== 'REGISTER' && purpose !== 'LOGIN') {
      return fail('INVALID_PURPOSE', 'Jenis permintaan OTP tidak dikenali.', 400, headers);
    }

    let phone;
    try {
      phone = normalizePhone(body?.phone);
    } catch {
      return fail('INVALID_PHONE', 'Nomor HP tidak valid.', 400, headers);
    }

    if (!CODE_PATTERN.test(code)) {
      return fail('OTP_INVALID', OTP_MESSAGES.OTP_INVALID, 400, headers);
    }

    const pepper = process.env.MEMBER_OTP_PEPPER;
    if (!pepper) return fail('SERVER_NOT_CONFIGURED', 'MEMBER_OTP_PEPPER belum diisi di server.', 503, headers);

    const client = adminClient();
    const now = new Date();

    const { data: otp, error: otpError } = await client
      .from('member_otps')
      .select('id, email, name, code_hash, attempts, expires_at')
      .eq('business_slug', slug)
      .eq('phone', phone)
      .eq('purpose', purpose)
      .is('consumed_at', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (otpError) throw otpError;

    if (!otp) return fail('OTP_INVALID', 'Kode tidak ditemukan. Minta kode baru.', 400, headers);

    const blocked = otpErrorCode(otp, now);
    if (blocked) return fail(blocked, OTP_MESSAGES[blocked] || OTP_MESSAGES.OTP_INVALID, 400, headers);

    if (!safeEqual(hashOtp(code, pepper), otp.code_hash)) {
      const attempts = Number(otp.attempts || 0) + 1;
      const { error: attemptError } = await client
        .from('member_otps')
        .update({ attempts })
        .eq('id', otp.id);
      if (attemptError) throw attemptError;

      if (attempts >= OTP_MAX_ATTEMPTS) {
        return fail('OTP_ATTEMPTS_EXCEEDED', OTP_MESSAGES.OTP_ATTEMPTS_EXCEEDED, 400, headers);
      }
      return fail('OTP_INVALID', OTP_MESSAGES.OTP_INVALID, 400, {
        ...headers,
        'X-Attempts-Left': String(OTP_MAX_ATTEMPTS - attempts),
      });
    }

    // Tandai terpakai lebih dulu dan secara atomik: dua permintaan bersamaan
    // tidak boleh sama-sama lolos dengan kode yang sama.
    const { data: consumed, error: consumeError } = await client
      .from('member_otps')
      .update({ consumed_at: now.toISOString() })
      .eq('id', otp.id)
      .is('consumed_at', null)
      .select('id');
    if (consumeError) throw consumeError;
    if (!consumed || consumed.length === 0) {
      return fail('OTP_INVALID', 'Kode sudah dipakai. Minta kode baru.', 400, headers);
    }

    let member;
    let isNew = false;

    if (purpose === 'REGISTER') {
      const { data: before, error: beforeError } = await client
        .from('studio_members')
        .select('id')
        .eq('business_slug', slug)
        .eq('phone', phone)
        .maybeSingle();
      if (beforeError) throw beforeError;
      isNew = !before;

      const { data: registered, error: registerError } = await client.rpc('member_register', {
        p_slug: slug,
        p_name: otp.name || 'Member',
        p_phone: phone,
        p_email: otp.email || '',
      });

      if (registerError) {
        const message = String(registerError.message || '');
        if (message.includes('EMAIL_ALREADY_USED')) {
          return fail('EMAIL_ALREADY_USED', 'Email sudah dipakai nomor lain. Masuk dengan nomor tersebut.', 409, headers);
        }
        throw registerError;
      }

      member = Array.isArray(registered) ? registered[0] : registered;
      if (!member?.member_id) throw new Error('MEMBER_REGISTER_EMPTY');
    } else {
      const { data: existing, error: memberError } = await client
        .from('studio_members')
        .select(MEMBER_VIEW_FIELDS)
        .eq('business_slug', slug)
        .eq('phone', phone)
        .maybeSingle();
      if (memberError) throw memberError;
      if (!existing) return fail('MEMBER_NOT_FOUND', 'Nomor belum terdaftar. Daftar dulu, ya.', 409, headers);
      if (existing.status && existing.status !== 'ACTIVE') {
        return fail('MEMBER_INACTIVE', 'Akun member tidak aktif. Hubungi kasir.', 403, headers);
      }

      const { data: touched, error: touchError } = await client
        .from('studio_members')
        .update({ last_login_at: now.toISOString(), updated_at: now.toISOString() })
        .eq('id', existing.id)
        .select(MEMBER_VIEW_FIELDS)
        .single();
      if (touchError) throw touchError;
      member = touched;
    }

    const { token, expiresAt } = await createSession(member, slug);

    return json({ ok: true, token, expiresAt, member: memberView(member), isNew }, 200, headers);
  } catch (err) {
    return errorResponse(err, request);
  }
}
