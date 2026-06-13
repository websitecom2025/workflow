/**
 * STEP 6 — OFFLINE MODE HOOK (useOfflineSync)
 * Menyediakan: deteksi koneksi, offline queue, cache data kasir ke localStorage.
 * Zero impact pada alur online yang sudah ada.
 */
import { useState, useEffect, useCallback } from 'react';

const CACHE_KEY_PREFIX = 'flowra_offline_';
const QUEUE_KEY = 'flowra_tx_queue';

/**
 * Cache data kasir ke localStorage agar tersedia saat offline.
 * @param {string} slug - business_slug tenant
 * @param {object} data - data lengkap dari loadAll()
 */
export function cacheCashierData(slug, data) {
  try {
    localStorage.setItem(`${CACHE_KEY_PREFIX}${slug}`, JSON.stringify({ data, cachedAt: Date.now() }));
  } catch (e) {
    console.warn('[OFFLINE-CACHE] Write failed:', e);
  }
}

/**
 * Baca data kasir yang sudah di-cache.
 * @param {string} slug
 * @returns {object|null}
 */
export function readCachedData(slug) {
  try {
    const raw = localStorage.getItem(`${CACHE_KEY_PREFIX}${slug}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed.data || null;
  } catch (e) {
    return null;
  }
}

/**
 * Tambahkan satu transaksi ke antrian offline.
 * @param {object} tx - payload transaksi
 */
export function enqueueOfflineTx(tx) {
  try {
    const queue = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
    queue.push({ ...tx, _offline: true, _queuedAt: Date.now() });
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
    console.log('[OFFLINE-QUEUE] Transaksi antre:', queue.length);
  } catch (e) {
    console.warn('[OFFLINE-QUEUE] Write failed:', e);
  }
}

/**
 * Ambil semua transaksi yang mengantre.
 * @returns {Array}
 */
export function getOfflineQueue() {
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
  } catch (e) {
    return [];
  }
}

/**
 * Bersihkan antrian setelah sync berhasil.
 */
export function clearOfflineQueue() {
  try {
    localStorage.removeItem(QUEUE_KEY);
  } catch (e) {}
}

/**
 * HOOK UTAMA: useOfflineSync
 * Mendeteksi status koneksi dan memberikan callback untuk sync saat online kembali.
 * @param {function} onBackOnline - dipanggil saat koneksi kembali
 * @returns {{ isOnline: boolean, queueLength: number }}
 */
export function useOfflineSync(onBackOnline) {
  const [isOnline, setIsOnline] = useState(typeof window !== 'undefined' ? navigator.onLine : true);
  const [queueLength, setQueueLength] = useState(0);

  const refreshQueueCount = useCallback(() => {
    setQueueLength(getOfflineQueue().length);
  }, []);

  useEffect(() => {
    const handleOnline = async () => {
      setIsOnline(true);
      refreshQueueCount();
      const queue = getOfflineQueue();
      if (queue.length > 0 && onBackOnline) {
        console.log(`[OFFLINE-SYNC] Koneksi kembali. Sync ${queue.length} transaksi...`);
        await onBackOnline(queue);
        clearOfflineQueue();
        setQueueLength(0);
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
      refreshQueueCount();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Check initial state
    refreshQueueCount();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [onBackOnline, refreshQueueCount]);

  return { isOnline, queueLength };
}
