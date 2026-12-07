import test from 'node:test';
import assert from 'node:assert/strict';
import { cors, json, fail, preflight } from '../http.mjs';

const req = (origin) => ({ headers: { get: (name) => (name.toLowerCase() === 'origin' ? origin : null) } });

test('cors hanya mengizinkan origin terdaftar', () => {
  delete process.env.MEMBER_ALLOWED_ORIGINS;

  assert.equal(cors(req('capacitor://localhost'))['Access-Control-Allow-Origin'], 'capacitor://localhost');
  assert.equal(cors(req('http://localhost:5173'))['Access-Control-Allow-Origin'], 'http://localhost:5173');
  assert.equal(cors(req('https://jahat.example'))['Access-Control-Allow-Origin'], undefined);
  assert.equal(cors(req(''))['Access-Control-Allow-Origin'], undefined);
  assert.equal(cors(req('http://localhost')).Vary, 'Origin');
});

test('cors mengikuti MEMBER_ALLOWED_ORIGINS bila diisi', () => {
  process.env.MEMBER_ALLOWED_ORIGINS = 'https://amber.example, http://localhost:3000';
  try {
    assert.equal(cors(req('https://amber.example'))['Access-Control-Allow-Origin'], 'https://amber.example');
    assert.equal(cors(req('https://lain.example'))['Access-Control-Allow-Origin'], undefined);
  } finally {
    delete process.env.MEMBER_ALLOWED_ORIGINS;
  }
});

test('json menolak cache dan membawa status', async () => {
  const res = json({ ok: true }, 201, { 'x-uji': '1' });
  assert.equal(res.status, 201);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.equal(res.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.equal(res.headers.get('x-uji'), '1');
  assert.deepEqual(await res.json(), { ok: true });
});

test('fail membawa kode dan pesan yang bisa ditindaklanjuti', async () => {
  const res = fail('INVALID_PHONE', 'Nomor tidak valid', 400);
  assert.equal(res.status, 400);
  assert.deepEqual(await res.json(), { ok: false, code: 'INVALID_PHONE', message: 'Nomor tidak valid' });
});

test('preflight menjawab 204 dengan header CORS', () => {
  const res = preflight(req('capacitor://localhost'));
  assert.equal(res.status, 204);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), 'capacitor://localhost');
  assert.match(res.headers.get('Access-Control-Allow-Headers'), /authorization/);
});
