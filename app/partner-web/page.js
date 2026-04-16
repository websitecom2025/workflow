"use client";
import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Globe, Smartphone, RefreshCcw, Trash2 } from 'lucide-react';

export default function PartnerMonitor() {
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    const { data } = await supabase.from('businesses').select('*');
    setPartners(data || []);
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const handleDelete = async (id, slug) => {
    const pwd = prompt(`Masukkan password governor untuk menghapus permanen studio /${slug}`);
    if (pwd === "igo_12345") {
      // PENYEMBUHAN: HAPUS AKAR KE SEMUA LACI AGAR WEB BENAR-BENAR MATI
      const tables = ['studio_settings', 'studio_wallets', 'studio_preferences', 'kapsters', 'studio_services', 'products_store', 'industrial_reservations'];
      for (let t of tables) { await supabase.from(t).delete().eq('business_slug', slug); }
      
      // Terakhir baru hapus dari daftar Induk
      await supabase.from('businesses').delete().eq('id', id);
      alert("🗑️ PARTNER & SEMUA DATANYA BERHASIL DIHAPUS PERMANEN.");
      loadData();
    } else if (pwd !== null) {
      alert("KATA SANDI SALAH !");
    }
  };

  return (
    <div style={{ background: '#000', minHeight: '100vh', padding: '30px', color: 'white', fontFamily: 'sans-serif' }}>
      <header style={{ textAlign: 'center', marginBottom: '40px' }}>
        <h1 style={{ color: '#FFD700', fontSize: '38px', fontStyle: 'italic', fontWeight: '900', margin: 0 }}>GOVERNOR HUB</h1>
        <button onClick={loadData} style={{ marginTop: '15px', background: 'transparent', border: '1px solid #FFD700', color: '#FFD700', padding: '10px 20px', borderRadius: '20px', fontWeight: 'bold', cursor: 'pointer' }}>
          REFRESH DATABASE
        </button>
      </header>

      <div style={{ maxWidth: '700px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {partners.map(p => (
          <div key={p.id} style={{ background: '#0a0a0a', padding: '25px', borderRadius: '30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: '1px solid #222' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '22px', textTransform: 'uppercase' }}>{p.name}</h3>
              <p style={{ color: '#FFD700', fontSize: '12px', fontWeight: 'bold' }}>SLUG: /{p.slug}</p>
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <a href={`/${p.slug}/admin`} target="_blank" style={{ background: '#111', color: 'white', padding: '12px 20px', borderRadius: '15px', textDecoration: 'none', fontSize: '10px', fontWeight: 'bold' }}>ADMIN</a>
              <a href={`/${p.slug}`} target="_blank" style={{ background: '#FFD700', color: 'black', padding: '12px 20px', borderRadius: '15px', textDecoration: 'none', fontSize: '10px', fontWeight: 'bold' }}>WEB</a>
              <button onClick={() => handleDelete(p.id, p.slug)} style={{ background: '#330000', border: 'none', color: 'red', padding: '12px', borderRadius: '15px', cursor: 'pointer' }}><Trash2 size={16}/></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
