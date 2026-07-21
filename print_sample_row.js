const fs = require('fs');
const path = require('path');

const BACKUP_FILE = 'supabase_backup_2026-07-13T19-56-33-728Z.json';
const filePath = path.join(__dirname, BACKUP_FILE);

const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
const row = data['studio_preferences'][0];

console.log(JSON.stringify(row, null, 2));
fs.writeFileSync(path.join(__dirname, 'sample_row.txt'), JSON.stringify(row, null, 2), 'utf-8');
