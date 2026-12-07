// Aturan bisnis top up & tukar poin. Modul murni supaya bisa diuji tanpa DB.

import { createHash, randomBytes, randomUUID } from 'node:crypto';

export const TOPUP_MIN = 10_000;
export const TOPUP_MAX = 5_000_000;
export const TOPUP_STEP = 1_000;
export const TOPUP_METHODS = ['MANUAL_TRANSFER', 'MIDTRANS'];

const CLAIM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function ruleError(code, message, status = 400) {
  const err = new Error(message || code);
  err.code = code;
  err.status = status;
  return err;
}

export function validateTopupAmount(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || !Number.isInteger(amount)) {
    throw ruleError('AMOUNT_INVALID', 'Nominal top up tidak valid.');
  }
  if (amount < TOPUP_MIN || amount > TOPUP_MAX) {
    throw ruleError(
      'AMOUNT_OUT_OF_RANGE',
      `Nominal top up antara Rp${TOPUP_MIN.toLocaleString('id-ID')} dan Rp${TOPUP_MAX.toLocaleString('id-ID')}.`
    );
  }
  if (amount % TOPUP_STEP !== 0) {
    throw ruleError('AMOUNT_NOT_ROUND', `Nominal top up harus kelipatan Rp${TOPUP_STEP.toLocaleString('id-ID')}.`);
  }
  return amount;
}

export function validateTopupMethod(value) {
  const method = String(value || '').trim().toUpperCase();
  if (!TOPUP_METHODS.includes(method)) {
    throw ruleError('METHOD_INVALID', 'Metode top up tidak dikenali.');
  }
  return method;
}

// sha512(order_id + status_code + gross_amount + server_key), sesuai dokumen Midtrans.
export function midtransSignature({ order_id, status_code, gross_amount, server_key } = {}) {
  return createHash('sha512')
    .update(`${String(order_id ?? '')}${String(status_code ?? '')}${String(gross_amount ?? '')}${String(server_key ?? '')}`)
    .digest('hex');
}

export function verifyMidtransSignature(payload = {}, serverKey) {
  if (!serverKey) return false;
  const expected = midtransSignature({
    order_id: payload.order_id,
    status_code: payload.status_code,
    gross_amount: payload.gross_amount,
    server_key: serverKey,
  });
  const given = String(payload.signature_key || '').toLowerCase();
  if (given.length !== expected.length) return false;

  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) {
    diff |= expected.charCodeAt(i) ^ given.charCodeAt(i);
  }
  return diff === 0;
}

// Pemetaan status Midtrans -> status topup lokal. `pending` tidak mengubah apa pun.
export function topupStatusFor(transactionStatus, fraudStatus) {
  const status = String(transactionStatus || '').toLowerCase();
  if (status === 'settlement' || status === 'capture') {
    if (String(fraudStatus || '').toLowerCase() === 'deny') return 'REJECTED';
    return 'PAID';
  }
  if (status === 'deny') return 'REJECTED';
  if (status === 'expire' || status === 'cancel') return 'EXPIRED';
  return null;
}

export function newClaimId() {
  return randomUUID();
}

export function generateClaimCode() {
  const bytes = randomBytes(6);
  let code = '';
  for (let i = 0; i < 6; i += 1) code += CLAIM_ALPHABET[bytes[i] % CLAIM_ALPHABET.length];
  return `RW-${code}`;
}

// Katalog reward disimpan di studio_settings.reward_catalog dengan bentuk
// { id, name, points }. `stars`/`cost` diterima sebagai cadangan.
export function resolveReward(catalog, rewardId) {
  const list = Array.isArray(catalog) ? catalog : [];
  const wanted = String(rewardId ?? '').trim();
  if (!wanted) return null;

  const found = list.find((item) => item && String(item.id) === wanted);
  if (!found) return null;

  const stars = Number(found.points ?? found.stars ?? found.cost ?? 0);
  if (!Number.isFinite(stars) || stars <= 0) return null;

  return { id: String(found.id), name: String(found.name || 'Reward'), stars: Math.trunc(stars) };
}
