// utility untuk mendeteksi ukuran layar (mobile < 768px)
export function isMobile(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 768;
}