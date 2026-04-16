"use client";
import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Loader2 } from 'lucide-react';

export default function Register() {
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', slug: '', email: '', whatsapp: '' });

  const handleRegister = async () => {
    if (!form.name || !form.slug || !form.whatsapp) return alert("DATA TIDAK LENGKAP!");
    setLoading(true);
    const cleanSlug = form.slug.toLowerCase().trim().replace(/\s+/g, '-');

    try {
      const { error: err1 } = await supabase.from('businesses').insert([{ name: form.name, slug: cleanSlug, whatsapp: form.whatsapp }]);
      if (err1) throw new Error("ID Website sudah ada!");

      await supabase.from('studio_settings').insert([{ business_slug: cleanSlug, studio_name: form.name, whatsapp: form.whatsapp, email_notif: form.email }]);

      // AUTO REDIRECT KE ADMIN
      window.location.href = `/${cleanSlug}/admin`;
    } catch (e) {
      alert(e.message);
      setLoading(false);
    }
  };

  return (
    <div style={{ background: '#000', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div style={{ background: '#0a0a0a', borderRadius: '60px', padding: '60px 40px', border: '1px solid #1a1a1a', width: '100%', maxWidth: '420px', textAlign: 'center' }}>
        <h1 style={{ color: '#FFD700', fontStyle: 'italic', fontWeight: '900', fontSize: '35px', margin: 0 }}>JOIN PLATFORM</h1>
        <p style={{ color: '#555', fontSize: '10px', letterSpacing: '3px', marginBottom: '40px' }}>START YOUR DIGITAL LEGACY</p>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <input style={{ background: '#111', border: '1px solid #222', borderRadius: '20px', padding: '20px', color: 'white', textAlign: 'center', outline: 'none' }} placeholder="NAMA STUDIO / BISNIS" onChange={e => setForm({...form, name: e.target.value})} />
          <input style={{ background: '#111', border: '1px solid #222', borderRadius: '20px', padding: '20px', color: 'white', textAlign: 'center', outline: 'none' }} placeholder="ID-WEBSITE-ANDA" onChange={e => setForm({...form, slug: e.target.value})} />
          <input style={{ background: '#111', border: '1px solid #222', borderRadius: '20px', padding: '20px', color: 'white', textAlign: 'center', outline: 'none' }} placeholder="EMAIL NOTIFIKASI" onChange={e => setForm({...form, email: e.target.value})} />
          <input style={{ background: '#111', border: '1px solid #222', borderRadius: '20px', padding: '20px', color: '#00ff88', textAlign: 'center', outline: 'none' }} placeholder="WHATSAPP (628...)" onChange={e => setForm({...form, whatsapp: e.target.value})} />
          
          <button style={{ background: '#FFD700', color: 'black', borderRadius: '30px', padding: '20px', fontWeight: '900', border: 'none', cursor: 'pointer', marginTop: '20px' }} onClick={handleRegister}>
            {loading ? <Loader2 style={{margin:'0 auto', animation: 'spin 1s linear infinite'}}/> : "AKTIFKAN WEBSITE SAYA"}
          </button>
        </div>
      </div>
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
