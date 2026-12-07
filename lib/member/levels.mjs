// Level member mengikuti ambang yang sudah tampil di aplikasi Amber
// (src/screens/Rewards.jsx: Green 0 / Gold 500 / Platinum 1500).

export const LEVELS = Object.freeze([
  { name: 'Green', min: 0 },
  { name: 'Gold', min: 500 },
  { name: 'Platinum', min: 1500 },
]);

export function levelForStars(stars) {
  const s = Number(stars) || 0;
  let current = LEVELS[0];
  for (const lvl of LEVELS) {
    if (s >= lvl.min) current = lvl;
  }
  return current.name;
}

export function nextLevelForStars(stars) {
  const s = Number(stars) || 0;
  const next = LEVELS.find((lvl) => lvl.min > s);
  return next ? { name: next.name, min: next.min } : null;
}
