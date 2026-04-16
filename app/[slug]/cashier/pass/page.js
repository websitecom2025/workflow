"use client";
import { useState, useEffect } from 'react';
import { supabase } from '../../../../lib/supabase';
import { Lock, Eye } from 'lucide-react';

export default function MasterVault() {
  const [isLocked, setIsLocked] = useState(true);
  const [masterInput, setMasterInput] = useState('');
  const [dbMasterPass, setDbMasterPass] = useState('pass_partner');
  const [studios, setStudios] = useState([]);

  useEffect(() => {
    const fetchMaster = async () => {
      const { data } = await supabase.from('founder_settings').select('master_password').eq('id', 1).single();
      if(data) setDbMasterPass(data.master_password);
    };
    fetchMaster();
  }, []);

  const handleLogin = async () => {
    if(masterInput === dbMasterPass) {
      setIsLocked(false);
      // Jika berhasil login, tarik semua data studio & passwordnya
      const { data: businesses } = await supabase.from('businesses').select('slug, name');
      const { data: settings } = await supabase.from('studio_settings').select('business_slug, admin_password');
      
      const merged = businesses.map(b => {
         const match = settings.find(s => s.business_slug === b.slug);
         return { ...b, password: match ? match.admin_password : 'BELUM DISET' };
      });
      setStudios(merged);
    } else {
      alert("MASTER PASSWORD SALAH!");
    }
  };

  const changeMasterPass = async () => {
    const newPass = prompt("Masukkan Master Password Baru:");
    if(newPass) {
       await supabase.from('founder_settings').update({ master_password: newPass }).eq('id', 1);
       setDbMasterPass(newPass); alert("Password Master Berhasil Diganti!");
    }
  }

  if(isLocked) return (
    <div style={{ background: '#000', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
         <Lock size={60} color="red" style={{marginBottom: 20}} />
         <h1 style={{ color: 'red', fontStyle: 'italic' }}>FOUNDER VAULT</h1>
         <input type="password" value={masterInput} onChange={e=>setMasterInput(e.target.value)} style={{ padding: 15, borderRadius: 10, border: 'none', textAlign: 'center', display: 'block', width: 300, marginBottom: 15 }} placeholder="Master Password" />
         <button onClick={handleLogin} style={{ background: 'red', color: 'white', padding: 15, width: 300, border: 'none', borderRadius: 10, fontWeight: 'bold' }}>UNLOCK DATA</button>
      </div>
    </div>
  );

  return (
    <div style={{ background: '#050505', minHeight: '100vh', padding: '30px', color: 'white' }}>
       <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30, borderBottom: '1px solid #333', paddingBottom: 20 }}>
         <h1 style={{ color: '#FFD700' }}>MASTER VAULT DATA</h1>
         <button onClick={changeMasterPass} style={{ background: '#333', color: 'white', padding: '10px 20px', border: 'none', borderRadius: 10, cursor: 'pointer' }}>GANTI MASTER PASSWORD</button>
       </div>

       <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
         {studios.map(s => (
           <div key={s.slug} style={{ background: '#111', padding: 25, borderRadius: 20, border: '1px solid #222' }}>
             <h2 style={{ margin: '0 0 5px', fontSize: 18 }}>{s.name}</h2>
             <p style={{ color: '#888', fontSize: 12, margin: '0 0 15px' }}>Slug: /{s.slug}</p>
             <div style={{ background: '#000', padding: 15, borderRadius: 10, display: 'flex', justifyContent: 'space-between' }}>
               <span style={{color: '#FFD700', fontWeight: 'bold'}}>{s.password}</span>
               <Eye size={18} color="#555" />
             </div>
           </div>
         ))}
       </div>
    </div>
  )
}
