"use client";
import { useState, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { Loader2, Upload, CheckCircle, X } from 'lucide-react';

export default function Register() {
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', slug: '', email: '', whatsapp: '' });

  // ✅ BACKUP IMPORT STATE
  const [backupData, setBackupData] = useState(null);
  const [backupMeta, setBackupMeta] = useState(null); // { studioName, backupDate, originalSlug, totalRecords }
  const fileInputRef = useRef(null);

  // ==============================================================================
  // PARSE FILE BACKUP — Auto-fill form & simpan payload
  // ==============================================================================
  const handleBackupFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const raw = evt.target?.result;
        const backup = JSON.parse(raw);

        if (!backup.version || !backup.data || !backup.originalSlug) {
          return alert('❌ FORMAT FILE TIDAK VALID.\nPastikan file yang dipilih adalah file backup Flowra (.json) yang valid.');
        }

        const totalRecords = Object.values(backup.data).reduce((acc, arr) => acc + (arr?.length || 0), 0);
        setBackupData(backup);
        setBackupMeta({
          studioName: backup.studioName || backup.originalSlug,
          backupDate: backup.backupDate?.slice(0, 10) || '-',
          originalSlug: backup.originalSlug,
          totalRecords,
        });

        // Auto-fill form dari data backup
        const st = backup.data?.studio_settings?.[0];
        const biz = backup.data?.businesses?.[0];
        setForm({
          name: st?.studio_name || biz?.name || '',
          slug: backup.originalSlug || '',
          email: st?.email_notif || '',
          whatsapp: biz?.whatsapp || st?.whatsapp || '',
        });
      } catch {
        alert('❌ Gagal membaca file backup. Pastikan file tidak rusak dan berformat JSON.');
      }
    };
    reader.readAsText(file);
  };

  const clearBackup = () => {
    setBackupData(null);
    setBackupMeta(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // ==============================================================================
  // REGISTER — Normal atau dengan import dari backup
  // ==============================================================================
  const handleRegister = async () => {
    if (!form.name || !form.slug || !form.whatsapp) return alert("DATA TIDAK LENGKAP!");
    setLoading(true);
    const cleanSlug = form.slug.toLowerCase().trim().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    if (!cleanSlug) { setLoading(false); return alert('ID Website tidak valid. Gunakan huruf kecil, angka, dan tanda strip saja.'); }

    try {
      // Step 1: Daftarkan bisnis baru
      const { error: err1 } = await supabase.from('businesses').insert([{ name: form.name, slug: cleanSlug, whatsapp: form.whatsapp }]);
      if (err1) {
        // Cek apakah error adalah unique constraint violation (23505)
        if (err1.code === '23505') {
          throw new Error("ID Website '" + cleanSlug + "' sudah digunakan! Pilih ID lain.");
        } else {
          throw new Error("Gagal mendaftar bisnis: " + (err1.message || err1));
        }
      }

      if (!backupData) {
        // === MODE NORMAL: Tanpa backup ===
        await supabase.from('studio_settings').insert([{ business_slug: cleanSlug, studio_name: form.name, whatsapp: form.whatsapp, email_notif: form.email }]);
        window.location.href = `/${cleanSlug}/admin`;
        return;
      }

      // === MODE RESTORE: Dengan backup file ===
      alert(`⏳ Mendaftarkan bisnis dan memulihkan ${backupMeta.totalRecords} catatan data backup...\nHarap tunggu, jangan tutup halaman ini.`);

      const originalSlug = backupData.originalSlug;
      const d = backupData.data;

      // Helper: ganti semua referensi originalSlug ke cleanSlug
      const reslug = (obj) => {
        if (!obj) return obj;
        const str = JSON.stringify(obj).replace(new RegExp(`"${originalSlug}"`, 'g'), `"${cleanSlug}"`);
        return JSON.parse(str);
      };

      const clean = (arr) => reslug(arr).map((row) => {
        const { id: _id, created_at: _ca, ...rest } = row;
        return rest;
      });

      const cleanSingle = (obj) => {
        if (!obj) return null;
        const { id: _id, created_at: _ca, ...rest } = reslug(obj);
        return rest;
      };

      // Insert settings (override nama & WA dari form)
      const settingsPayload = {
        ...cleanSingle(d.studio_settings?.[0] || {}),
        business_slug: cleanSlug,
        studio_name: form.name,
        whatsapp: form.whatsapp,
        email_notif: form.email,
      };
      await supabase.from('studio_settings').insert(settingsPayload);

      if (d.studio_preferences?.[0]) {
        await supabase.from('studio_preferences').insert(cleanSingle(d.studio_preferences[0]));
      }
      if (d.studio_wallets?.[0]) {
        await supabase.from('studio_wallets').insert(cleanSingle(d.studio_wallets[0]));
      }

      // Batch insert semua tabel array
      const batchInsert = async (table, rows) => {
        if (!rows || rows.length === 0) return;
        const chunkSize = 50;
        for (let i = 0; i < rows.length; i += chunkSize) {
          const chunk = rows.slice(i, i + chunkSize);
          const { error } = await supabase.from(table).insert(chunk);
          if (error) console.warn(`[Restore Register Warning] ${table}:`, error.message);
        }
      };

      await batchInsert('kapsters', clean(d.kapsters || []));
      await batchInsert('studio_services', clean(d.studio_services || []));
      await batchInsert('products_store', clean(d.products_store || []));
      await batchInsert('studio_collections', clean(d.studio_collections || []));
      await batchInsert('studio_academy', clean(d.studio_academy || []));
      await batchInsert('studio_members', clean(d.studio_members || []));
      await batchInsert('product_addons', clean(d.product_addons || []));
      await batchInsert('raw_materials', clean(d.raw_materials || []));
      await batchInsert('hq_operational_expenses', clean(d.hq_operational_expenses || []));
      await batchInsert('kapster_attendance', clean(d.kapster_attendance || []));
      await batchInsert('industrial_reservations', clean(d.industrial_reservations || []));
      if (d.product_recipes && d.product_recipes.length > 0) {
        await batchInsert('product_recipes', clean(d.product_recipes));
      }

      alert(`✅ BERHASIL!\n\nBisnis "${form.name}" (${cleanSlug}) telah berhasil dibuat dan ${backupMeta.totalRecords} catatan dari backup telah dipulihkan.\n\nMenuju ke Admin Panel...`);
      window.location.href = `/${cleanSlug}/admin`;

    } catch (e) {
      alert('❌ ' + e.message);
      setLoading(false);
    }
  };

  const inputStyle = {
    background: '#111', border: '1px solid #222', borderRadius: '20px',
    padding: '20px', color: 'white', textAlign: 'center', outline: 'none', width: '100%',
    boxSizing: 'border-box', fontSize: '14px', fontWeight: 'bold',
  };

  return (
    <div style={{ background: '#000', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div style={{ background: '#0a0a0a', borderRadius: '60px', padding: '60px 40px', border: '1px solid #1a1a1a', width: '100%', maxWidth: '420px', textAlign: 'center' }}>
        <h1 style={{ color: '#FFD700', fontStyle: 'italic', fontWeight: '900', fontSize: '35px', margin: 0 }}>JOIN PLATFORM</h1>
        <p style={{ color: '#555', fontSize: '10px', letterSpacing: '3px', marginBottom: '40px' }}>START YOUR DIGITAL LEGACY</p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <input style={inputStyle} placeholder="NAMA STUDIO / BISNIS" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          <input style={{ ...inputStyle, color: backupData ? '#FFD700' : 'white' }} placeholder="ID-WEBSITE-ANDA (slug)" value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') })} />
          <input style={inputStyle} placeholder="EMAIL NOTIFIKASI" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
          <input style={{ ...inputStyle, color: '#00ff88' }} placeholder="WHATSAPP (628...)" value={form.whatsapp} onChange={e => setForm({ ...form, whatsapp: e.target.value })} />

          <button
            style={{ background: '#FFD700', color: 'black', borderRadius: '30px', padding: '20px', fontWeight: '900', border: 'none', cursor: loading ? 'not-allowed' : 'pointer', marginTop: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', opacity: loading ? 0.7 : 1, transition: 'all 0.3s' }}
            onClick={handleRegister}
            disabled={loading}
          >
            {loading ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> : null}
            {loading ? 'MEMPROSES...' : backupData ? '🔄 AKTIFKAN & RESTORE DATA' : 'AKTIFKAN WEBSITE SAYA'}
          </button>
        </div>

        {/* ================================================================ */}
        {/* IMPORT DARI FILE BACKUP                                          */}
        {/* ================================================================ */}
        <div style={{ marginTop: '30px', borderTop: '1px solid #1a1a1a', paddingTop: '30px' }}>
          <p style={{ color: '#444', fontSize: '10px', letterSpacing: '2px', marginBottom: '15px' }}>ATAU IMPOR DARI FILE BACKUP</p>

          {!backupMeta ? (
            <label style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px',
              background: 'rgba(255,215,0,0.05)', border: '2px dashed rgba(255,215,0,0.3)',
              borderRadius: '20px', padding: '20px', cursor: 'pointer', color: '#666',
              fontSize: '12px', fontWeight: 'bold', transition: 'all 0.3s',
            }}>
              <Upload size={16} color="#FFD700" />
              UPLOAD FILE BACKUP (.json)
              <input ref={fileInputRef} type="file" hidden accept=".json,application/json" onChange={handleBackupFileSelect} />
            </label>
          ) : (
            <div style={{ background: 'rgba(0,255,136,0.05)', border: '1px solid rgba(0,255,136,0.3)', borderRadius: '20px', padding: '20px', textAlign: 'left', position: 'relative' }}>
              <button onClick={clearBackup} style={{ position: 'absolute', top: 12, right: 12, background: 'transparent', border: 'none', cursor: 'pointer', color: '#666' }}>
                <X size={16} />
              </button>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                <CheckCircle size={16} color="#00ff88" />
                <span style={{ color: '#00ff88', fontSize: '11px', fontWeight: '900' }}>FILE BACKUP TERDETEKSI</span>
              </div>
              <p style={{ color: 'white', fontSize: '13px', fontWeight: '900', margin: '0 0 4px' }}>{backupMeta.studioName}</p>
              <p style={{ color: '#555', fontSize: '10px', margin: '0 0 2px' }}>Tanggal Backup: <span style={{ color: '#888' }}>{backupMeta.backupDate}</span></p>
              <p style={{ color: '#555', fontSize: '10px', margin: '0 0 2px' }}>Slug Asal: <span style={{ color: '#FFD700' }}>{backupMeta.originalSlug}</span></p>
              <p style={{ color: '#555', fontSize: '10px', margin: '0' }}>Total Data: <span style={{ color: '#00ff88', fontWeight: 'bold' }}>{backupMeta.totalRecords} catatan</span></p>
              <p style={{ color: '#333', fontSize: '9px', marginTop: '10px', fontStyle: 'italic' }}>
                ✏️ Form di atas sudah terisi otomatis. Edit ID Website jika diperlukan, lalu klik tombol Aktifkan.
              </p>
            </div>
          )}
        </div>
      </div>
      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        input::placeholder { color: #333; font-weight: normal; }
        label:hover { border-color: rgba(255,215,0,0.6) !important; color: #FFD700 !important; }
      `}</style>
    </div>
  );
}
