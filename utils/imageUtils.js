// ✅ ENTERPRISE IMAGE COMPRESSION UTILITY
// Menggunakan Canvas API (browser-native, zero dependency)
// Target: maks 800x800px, quality 0.75, format WebP
// Penghematan: 70-80% ukuran file dibanding original

/**
 * Kompres gambar sebelum upload ke Supabase Storage
 * @param {File} file - File gambar original dari input[type=file]
 * @param {number} maxWidth - Lebar maksimal (default 800px)
 * @param {number} maxHeight - Tinggi maksimal (default 800px)
 * @param {number} quality - Kualitas kompresi 0-1 (default 0.75)
 * @returns {Promise<File>} File terkompresi dalam format WebP
 */
export const compressImage = (file, maxWidth = 800, maxHeight = 800, quality = 0.75) => {
  return new Promise((resolve) => {
    // Safety: jika bukan gambar atau ukuran sudah kecil (<100KB), skip kompresi
    if (!file.type.startsWith('image/') || file.size < 102400) {
      resolve(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;

        // Scale down proporsional agar tidak distorsi
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        // Isi background putih (penting untuk PNG transparan -> WebP)
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        // Coba WebP dulu, fallback ke JPEG jika tidak support
        const mimeType = canvas.toDataURL('image/webp').startsWith('data:image/webp')
          ? 'image/webp'
          : 'image/jpeg';

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              // Jika canvas.toBlob gagal, kembalikan file original
              resolve(file);
              return;
            }
            const ext = mimeType === 'image/webp' ? '.webp' : '.jpg';
            const newName = file.name.replace(/\.[^.]+$/, ext);
            const compressed = new File([blob], newName, { type: mimeType });

            // Jika kompresi malah lebih besar dari original, gunakan original
            if (compressed.size >= file.size) {
              resolve(file);
            } else {
              resolve(compressed);
            }
          },
          mimeType,
          quality
        );
      };

      img.onerror = () => resolve(file);
      img.src = e.target.result;
    };

    reader.onerror = () => resolve(file);
    reader.readAsDataURL(file);
  });
};

/**
 * Kompres gambar khusus untuk foto bukti/struk (1200x1200, q=0.70)
 */
export const compressProofImage = (file) => compressImage(file, 1200, 1200, 0.70);

/**
 * Kompres gambar profil/avatar (600x600, q=0.80)
 */
export const compressProfileImage = (file) => compressImage(file, 600, 600, 0.80);

/**
 * Kompres gambar produk (800x800, q=0.75)
 */
export const compressProductImage = (file) => compressImage(file, 800, 800, 0.75);
