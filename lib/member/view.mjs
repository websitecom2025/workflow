// Bentuk data member yang boleh dilihat klien. Satu tempat supaya /verify,
// /me, dan /login mengembalikan struktur yang sama.

import { levelForStars, nextLevelForStars } from './levels.mjs';

export const MEMBER_VIEW_FIELDS =
  'id, business_slug, member_id, name, phone, email, balance, stars, expiry_date, status, last_login_at';

export function memberView(member) {
  const stars = Number(member?.stars) || 0;
  const next = nextLevelForStars(stars);

  return {
    member_id: member?.member_id || null,
    name: member?.name || null,
    phone: member?.phone || null,
    email: member?.email || null,
    balance: Number(member?.balance) || 0,
    stars,
    level: levelForStars(stars),
    nextLevel: next ? next.name : null,
    starsToNext: next ? Math.max(0, next.min - stars) : 0,
    expiry_date: member?.expiry_date || null,
  };
}
