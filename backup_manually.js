const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// ==========================================
// ⚙️ KONFIGURASI BACKUP
// ==========================================
const SUPABASE_URL = 'https://mvuvkwgxmyvhmjpokdxp.supabase.co';

// Gunakan Service Role Key agar bisa membaca semua data melewati RLS (Row Level Security).
// Dapatkan di: Settings -> API -> service_role key (secret)
const SUPABASE_SERVICE_ROLE_KEY = 'REMOVED';

// Daftar seluruh tabel yang ada pada rancangan sistem Anda
const TABLES = [
  'businesses',
  'studio_settings',
  'studio_preferences',
  'studio_wallets',
  'kapsters',
  'studio_services',
  'products_store',
  'studio_collections',
  'studio_academy',
  'industrial_reservations',
  'studio_members',
  'platform_tenants',
  'product_addons',
  'kapster_attendance',
  'raw_materials',
  'product_recipes',
  'hq_operational_expenses',
  'kapster_attendance_requests',
  'kapster_ratings',
  'fnb_discounts',
  'inventory_audit_logs',
  'fnb_product_ratings',
  'hotel_rooms',
  'hotel_bookings',
  'gadget_serials',
  'gadget_repairs',
  'gadget_trade_ins',
  'vape_liquid_preferences',
  'vape_services_logs'
];

if (SUPABASE_SERVICE_ROLE_KEY === 'MASUKKAN_SERVICE_ROLE_KEY_ANDA_DI_SINI') {
  console.error('❌ ERROR: Harap masukkan SUPABASE_SERVICE_ROLE_KEY Anda terlebih dahulu!');
  console.log('Dapatkan key ini di Dashboard Supabase -> Settings -> API -> service_role');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function backupTable(tableName) {
  let allData = [];
  let from = 0;
  let to = 999;
  let hasMore = true;

  console.log(`⏳ Memulai backup tabel: "${tableName}"...`);

  while (hasMore) {
    const { data, error } = await supabase
      .from(tableName)
      .select('*')
      .range(from, to);

    if (error) {
      // Jika error karena tabel belum dibuat, lewati saja
      if (error.code === '42P01') {
        console.log(`⚠️  Tabel "${tableName}" belum ada di database (dilewati).`);
      } else {
        console.error(`❌ Gagal mengambil data tabel "${tableName}":`, error.message);
      }
      return null;
    }

    if (!data || data.length === 0) {
      hasMore = false;
    } else {
      allData = allData.concat(data);
      if (data.length < 1000) {
        hasMore = false;
      } else {
        from += 1000;
        to += 1000;
      }
    }
  }

  console.log(`✅ Sukses membackup "${tableName}": ${allData.length} baris data.`);
  return allData;
}

async function runBackup() {
  const backupResult = {};
  
  for (const table of TABLES) {
    const data = await backupTable(table);
    if (data !== null && data.length > 0) {
      backupResult[table] = data;
    }
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const fileName = `supabase_backup_${timestamp}.json`;
  const filePath = path.join(__dirname, fileName);

  fs.writeFileSync(filePath, JSON.stringify(backupResult, null, 2), 'utf-8');
  console.log('\n==========================================');
  console.log(`🎉 BACKUP SELESAI!`);
  console.log(`💾 File cadangan disimpan di: ${filePath}`);
  console.log('==========================================');
}

runBackup();
