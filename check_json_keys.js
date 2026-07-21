const fs = require('fs');
const path = require('path');

const BACKUP_FILE = 'supabase_backup_2026-07-13T19-56-33-728Z.json';
const filePath = path.join(__dirname, BACKUP_FILE);

if (!fs.existsSync(filePath)) {
  console.error(`File ${BACKUP_FILE} tidak ditemukan!`);
  process.exit(1);
}

const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
let output = '';

const TARGET_TABLES = [
  'studio_preferences',
  'industrial_reservations',
  'platform_tenants',
  'product_addons',
  'kapster_attendance',
  'raw_materials',
  'product_recipes',
  'inventory_audit_logs'
];

for (const tableName of TARGET_TABLES) {
  const rows = data[tableName];
  if (rows && rows.length > 0) {
    output += `\n--- TABLE: ${tableName} ---\n`;
    output += Object.keys(rows[0]).join('\n') + '\n';
  } else {
    output += `\n--- TABLE: ${tableName} (Kosong/Tidak Ada data di JSON) ---\n`;
  }
}

fs.writeFileSync(path.join(__dirname, 'json_keys.txt'), output, 'utf-8');
console.log('Keys written to json_keys.txt');
