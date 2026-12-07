// lib/cashier-notify.mjs — notifikasi order Cashier FnB
// Audio lokal dengan fallback ke URL Mixkit, vibration guard, dan deskripsi order untuk UI.
export const MIXKIT_URL = 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3';

export function describeIncoming(order = {}) {
  const nameRaw = order.customer_name || '';
  const nameClean = nameRaw
    .replace(/\[POS\]/gi, '')
    .replace(/\[MBR\]/gi, '')
    .replace(/\[MANUAL WA\]/gi, '')
    .trim();
  const name = nameClean || 'Customer';
  const memberId = order.member_id || null;
  const isMember = Boolean(memberId);
  const serviceName = order.service_name || '';
  const detail = serviceName ? `• ${serviceName}` : '• Pesanan baru';
  const discount_total = Number(order.discount_total || 0);
  return {
    name,
    memberLabel: memberId || '',
    isMember,
    detail,
    discountTotal: discount_total > 0 ? discount_total : null,
  };
}

export function shouldVibrate(api) {
  try {
    return Boolean(api && typeof api.vibrate === 'function');
  } catch {
    return false;
  }
}

let audioEl = null;
let audioUnlocked = false;

function getAudio() {
  if (!audioEl) {
    audioEl = new Audio('/sounds/new-order.wav');
  }
  return audioEl;
}

function tryPlay(url) {
  const a = getAudio();
  a.src = url;
  return a.play().then(() => {
    a.pause();
    a.currentTime = 0;
  });
}

export async function playOrderChime() {
  try {
    await tryPlay('/sounds/new-order.wav');
    return 'local';
  } catch (e1) {
    try {
      await tryPlay(MIXKIT_URL);
      return 'mixkit';
    } catch (e2) {
      // Tangkap error diam-diam; tidak melempar ke console.error
      return null;
    }
  }
}

export function unlockAudio() {
  if (audioUnlocked) return;
  audioUnlocked = true;
  const unlock = () => {
    const a = getAudio();
    try {
      a.play().then(() => {
        a.pause();
        a.currentTime = 0;
      });
    } catch {
      // ignored
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
  }
}

// notifyNewOrder — dipanggil realtime handler INSERT industrial_reservations
// Mengembalikan {name, memberLabel, isMember, detail}
export function notifyNewOrder(order) {
  unlockAudio();
  playOrderChime();

  const vibrateTarget = typeof navigator !== 'undefined' ? navigator : null;
  if (shouldVibrate(vibrateTarget)) {
    try {
      navigator.vibrate([180, 90, 180, 90, 320]);
    } catch {
      // ignored
    }
  }

  const d = describeIncoming(order);
  const title = d.isMember ? `${d.name} [MBR]` : d.name;
  if (typeof document !== 'undefined') {
    document.title = `(1) Order Baru — ${title}`;
  }
  return d;
}