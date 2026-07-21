const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// ==========================================
// ⚙️ KONFIGURASI RESTORASI (DATABASE TUJUAN)
// ==========================================
const SUPABASE_URL = 'https://krbxnaessenpbwmmasss.supabase.co';

// Gunakan Service Role Key database tujuan (baik database lama atau project baru Anda)
const SUPABASE_SERVICE_ROLE_KEY = 'REMOVED';

// Nama file backup JSON yang ingin Anda restorasi
const BACKUP_FILE_NAME = 'supabase_backup_2026-07-13T19-56-33-728Z.json';

if (BACKUP_FILE_NAME === 'MASUKKAN_NAMA_FILE_BACKUP_DI_SINI') {
  console.error('❌ ERROR: Harap masukkan nama file backup JSON Anda di BACKUP_FILE_NAME!');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

function sanitizeRow(row) {
  const clean = { ...row };
  for (const key of Object.keys(clean)) {
    // 🛡️ Ubah string kosong "" menjadi null agar tidak memicu error "invalid input syntax for type numeric/date"
    if (clean[key] === '') {
      clean[key] = null;
    }
  }
  return clean;
}

async function restoreTable(tableName, rows) {
  console.log(`⏳ Memulai restorasi tabel: "${tableName}" (${rows.length} baris)...`);
  
  const cleanRows = rows.map(sanitizeRow);
  
  // Masukkan data secara bertahap (chunking) per 100 baris agar tidak melebihi batas payload API
  const chunkSize = 100;
  for (let i = 0; i < cleanRows.length; i += chunkSize) {
    const chunk = cleanRows.slice(i, i + chunkSize);
    
    // Gunakan upsert agar jika data sudah ada, data tersebut di-update (tidak membuat duplikasi/error primary key)
    const { error } = await supabase
      .from(tableName)
      .upsert(chunk);

    if (error) {
      console.error(`❌ Gagal merestorasi tabel "${tableName}" pada baris ke ${i}:`, error.message);
      return false;
    }
  }

  console.log(`✅ Sukses merestorasi "${tableName}".`);
  return true;
}

async function runRestore() {
  const filePath = path.join(__dirname, BACKUP_FILE_NAME);
  
  if (!fs.existsSync(filePath)) {
    console.error(`❌ ERROR: File backup "${filePath}" tidak ditemukan!`);
    process.exit(1);
  }

  const rawData = fs.readFileSync(filePath, 'utf-8');
  const backupData = JSON.parse(rawData);

  console.log('==========================================');
  console.log('🏁 MEMULAI PROSES RESTORASI DATABASE');
  console.log('==========================================\n');

  // Lakukan restorasi untuk setiap tabel yang ada di file backup
  for (const tableName of Object.keys(backupData)) {
    const rows = backupData[tableName];
    if (rows && rows.length > 0) {
      await restoreTable(tableName, rows);
    }
  }

  console.log('\n==========================================');
  console.log('🎉 RESTORASI SELESAI!');
  console.log('Silakan periksa database Anda.');
  console.log('==========================================');
  
  console.log('\n⚠️ PENTING SETELAH RESTORASI:');
  console.log('Jika tabel menggunakan ID auto-increment (sequences), Anda mungkin perlu mereset sequence ID');
  console.log('di SQL Editor Supabase agar pendaftaran transaksi baru tidak mengalami error "duplicate key".');
  console.log('Query untuk mereset sequence secara otomatis:');
  console.log('SELECT setval(pg_get_serial_sequence(\'nama_tabel\', \'id\'), coalesce(max(id),0) + 1, false) FROM nama_tabel;');
}

runRestore();
