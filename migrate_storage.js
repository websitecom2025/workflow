const { createClient } = require('@supabase/supabase-js');

// ==========================================
// ⚙️ KONFIGURASI MIGRASI FILE STORAGE
// ==========================================
const OLD_URL = 'https://mvuvkwgxmyvhmjpokdxp.supabase.co';
const OLD_KEY = 'REMOVED'; // Key Supabase Lama

const NEW_URL = 'https://krbxnaessenpbwmmasss.supabase.co';
const NEW_KEY = 'REMOVED'; // Key Supabase Baru

const oldSupabase = createClient(OLD_URL, OLD_KEY);
const newSupabase = createClient(NEW_URL, NEW_KEY);

// Daftar nama bucket storage yang ada di Supabase Anda
// Biasanya 'portofolio', 'proofs' (bukti transfer), 'receipts', dll.
const BUCKETS = ['portofolio', 'proofs', 'receipts'];

async function migrateFile(bucketName, filePath) {
  try {
    // 1. Download file dari Supabase Lama
    const { data: fileData, error: downloadError } = await oldSupabase.storage
      .from(bucketName)
      .download(filePath);

    if (downloadError) {
      console.error(`❌ Gagal download ${bucketName}/${filePath}:`, downloadError.message);
      return;
    }

    // 2. Upload file ke Supabase Baru
    const { error: uploadError } = await newSupabase.storage
      .from(bucketName)
      .upload(filePath, fileData, {
        upsert: true,
        contentType: fileData.type
      });

    if (uploadError) {
      console.error(`❌ Gagal upload ${bucketName}/${filePath}:`, uploadError.message);
    } else {
      console.log(`✅ Sukses memindahkan: ${bucketName}/${filePath}`);
    }
  } catch (err) {
    console.error(`❌ Error pada file ${bucketName}/${filePath}:`, err.message);
  }
}

async function listAndMigrateAll(bucketName, folderPath = '') {
  const { data: items, error } = await oldSupabase.storage
    .from(bucketName)
    .list(folderPath, {
      limit: 100,
      offset: 0,
      sortBy: { column: 'name', order: 'asc' }
    });

  if (error) {
    console.error(`❌ Gagal membaca list item di bucket "${bucketName}":`, error.message);
    return;
  }

  for (const item of items) {
    const fullPath = folderPath ? `${folderPath}/${item.name}` : item.name;
    
    if (item.id === null) {
      // Ini adalah folder, jelajahi secara rekursif
      await listAndMigrateAll(bucketName, fullPath);
    } else {
      // Ini adalah file, pindahkan
      await migrateFile(bucketName, fullPath);
    }
  }
}

async function runStorageMigration() {
  console.log('==========================================');
  console.log('🏁 MEMULAI MIGRASI FILE STORAGE (BUKTI TRANSFER & GAMBAR)');
  console.log('==========================================\n');

  for (const bucket of BUCKETS) {
    console.log(`\n📂 Memulai migrasi bucket: "${bucket}"...`);
    
    // Pastikan bucket baru sudah dibuat di Supabase tujuan
    const { error: createBucketError } = await newSupabase.storage.createBucket(bucket, {
      public: true // Set public agar url gambarnya bisa diakses
    });

    if (createBucketError && createBucketError.message !== 'Bucket already exists') {
      console.warn(`⚠️ Warning saat membuat bucket "${bucket}":`, createBucketError.message);
    }

    await listAndMigrateAll(bucket);
  }

  console.log('\n==========================================');
  console.log('🎉 MIGRASI STORAGE SELESAI!');
  console.log('==========================================');
}

runStorageMigration();
