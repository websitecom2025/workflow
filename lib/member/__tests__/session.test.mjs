import test from 'node:test';
import assert from 'node:assert/strict';
import { parseBearer, buildSessionPayload } from '../session.mjs';

test('parseBearer menolak header kosong', () => {
  assert.equal(parseBearer(undefined), null);
  assert.equal(parseBearer('Basic abc'), null);
  assert.equal(parseBearer('Bearer tok'), 'tok');
});

test('payload sesi memuat sub, mid, slug, sid', () => {
  const p = buildSessionPayload({ id: 'u1', member_id: 'MBR-1' }, 'ambercoffe', 's1');
  assert.deepEqual(p, { sub: 'u1', mid: 'MBR-1', slug: 'ambercoffe', sid: 's1' });
});

test('parseBearer tidak peduli besar-kecil dan spasi berlebih', () => {
  assert.equal(parseBearer('  bearer abc.def  '), 'abc.def');
  assert.equal(parseBearer('Bearer'), null);
  assert.equal(parseBearer('Bearer a b'), null);
});
