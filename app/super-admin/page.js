"use client";
import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase'; // Masih dipakai untuk audit member & keys
import { Shield, Activity, Lock, Unlock, Eye, EyeOff, RefreshCw, X, AlertTriangle, PlayCircle, Database, Key, Loader2, UploadCloud, FileJson, QrCode, Search } from 'lucide-react';

const gColor = '#00ff88'; 
const bgDark = '#050505';
const cardBg = '#111111';
const AVAILABLE_MENUS = [
  'settings', 'finance', 'payroll', 'crm', 'membership', 'personnel', 'academy', 'collections', 'service', 'product', 'gudang', 'audit', 'wallet',
  'cust_store', 'cust_academy', 'cust_booking', 'cust_maps', 'cust_music', 'cust_language',
  'pos_payment', 'pos_history', 'pos_modal_awal', 'pos_petty_cash', 'pos_expense', 'pos_member', 'pos_checkout', 'pos_end_shift',
  'hr_off_day', 'hr_kasbon', 'hr_payroll', 'hr_attendance', 'fin_export', 'fin_delete', 'fin_delete_ops', 'fin_entry_ops', 'fin_reset_period', 'inv_stock', 'inv_audit', 'pref_ui', 'admin_branch', 'admin_save',
  'kapster_home', 'kapster_profile', 'kapster_attendance_in', 'kapster_attendance_out', 'store_buy_now'
];
// FITUR BARU: Rute Halaman yang bisa digembok total / di-hide
const AVAILABLE_ROUTES = ['customer', 'admin', 'cashier', 'finance', 'kapster', 'membership'];

const safeArray = (arr) => {
   if (Array.isArray(arr)) return arr;
   if (typeof arr === 'string') {
      try {
         const parsed = JSON.parse(arr);
         return Array.isArray(parsed) ? parsed : [];
      } catch (e) {
         return [];
      }
   }
   return [];
};

export default function EnterpriseSuperAdmin() {
  const [isGodMode, setIsGodMode] = useState(false);
  const [godPin, setGodPin] = useState('');
  
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });
  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3000);
  };

  const [configModal, setConfigModal] = useState(null); 
  const [memberAuditModal, setMemberAuditModal] = useState(null); 
  const [auditedMembers, setAuditedMembers] = useState([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false); // State untuk upload Lottie/QR

  const [keysModal, setKeysModal] = useState(null);
  const [loadingKeys, setLoadingKeys] = useState(false);

  const loginGodMode = () => {
    const actualPin = process.env.NEXT_PUBLIC_SUPER_ADMIN_PIN || 'CEO10M$';
    if (godPin === actualPin) {
      setIsGodMode(true);
      fetchTenants();
      showToast("AUTENTIKASI DEWA DITERIMA.", "success");
    } else {
      showToast("AKSES DITOLAK.", "error");
    }
  };

  // ============================================================
  // 🔐 HELPER: Call API Route dengan service_role bypass RLS
  // Token = godPin yang sudah divalidasi saat login
  // ============================================================
  const callSuperAdminAPI = async (method, body = null) => {
    const actualPin = process.env.NEXT_PUBLIC_SUPER_ADMIN_PIN || 'CEO10M$';
    const res = await fetch('/api/super-admin', {
      method,
      headers: {
        'Content-Type': 'application/json',
        'x-super-admin-token': actualPin, // Kirim PIN sebagai auth token ke server
      },
      body: body ? JSON.stringify(body) : null,
    });
    const json = await res.json();
    if (!res.ok || json.error) {
      throw new Error(json.error || `HTTP ${res.status}`);
    }
    return json;
  };

  const fetchTenants = async () => {
    setLoading(true);
    try {
      const json = await callSuperAdminAPI('GET');
      setTenants(json.data || []);
    } catch (err) {
      showToast('Gagal memuat database: ' + err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveConfig = async () => {
    const slugRegex = /^[a-z0-9-]+$/;
    if (!slugRegex.test(configModal.business_slug)) return showToast('SLUG TIDAK VALID!', 'error');

    setIsSaving(true);
    try {
      // BULLETPROOF PAYLOAD: Hanya kirim kolom yang DIKETAHUI ada di tabel database
      const payload = {
        business_slug: configModal.business_slug,
        owner_name: configModal.owner_name || '',
        phone_number: configModal.phone_number || '',
        status: configModal.status || 'ACTIVE',
        suspend_message: configModal.suspend_message || '',
        locked_menus: safeArray(configModal.locked_menus),
        hidden_menus: safeArray(configModal.hidden_menus),
        locked_routes: safeArray(configModal.locked_routes),
        menu_unlock_pin: configModal.menu_unlock_pin || '7777',
        animation_url: configModal.animation_url || '',
        billing_qr_url: configModal.billing_qr_url || '',
      };

      if (configModal.id) {
        // ✅ UPDATE VIA SECURE API ROUTE — Bypass RLS mutlak
        const result = await callSuperAdminAPI('PUT', { id: configModal.id, payload });
        console.log('[OMNI-LOCK VERIFY] locked_menus saved:', result.data?.locked_menus);
        console.log('[OMNI-LOCK VERIFY] hidden_menus saved:', result.data?.hidden_menus);
        console.log('[OMNI-LOCK VERIFY] locked_routes saved:', result.data?.locked_routes);
      } else {
        // ✅ INSERT VIA SECURE API ROUTE — Bypass RLS mutlak
        await callSuperAdminAPI('POST', { payload });
      }

      showToast('✅ PROTOKOL TERSIMPAN MUTLAK — RLS BYPASSED.', 'success');
      setConfigModal(null);
      fetchTenants();
    } catch (err) {
      showToast('GAGAL MENYIMPAN: ' + err.message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // FIX BUG CRASH BLANK SCREEN: Penanganan data null secara aman
  const handleAuditMembers = async (slug) => {
    setMemberAuditModal(slug);
    setLoadingMembers(true);
    try {
      const { data, error } = await supabase.from('studio_members').select('*').eq('business_slug', slug).order('balance', { ascending: false });
      if (error) throw error;
      setAuditedMembers(data || []);
    } catch (err) {
      showToast("Gagal memuat audit: " + err.message, "error");
    } finally {
      setLoadingMembers(false);
    }
  };

  const openKeysManager = async (slug, ownerName) => {
    setKeysModal({ slug, ownerName, admin_password: '', founder_password: '', reprint_password: '', exists: false });
    setLoadingKeys(true);
    try {
       const { data } = await supabase.from('studio_settings').select('*').eq('business_slug', slug).maybeSingle();
       if (data) {
          setKeysModal({ slug, ownerName, admin_password: data.admin_password || '', founder_password: data.founder_password || '', reprint_password: data.reprint_password || '', exists: true });
       } else {
          showToast("Partner belum setup (Setting belum ada).", "error");
       }
    } catch (err) {
       showToast("Gagal memuat sandi: " + err.message, "error");
    } finally {
       setLoadingKeys(false);
    }
  };

  // FIX BUG PASSWORD TIDAK TERSINKRON: Gunakan eq('business_slug') bukan id
  const handleSaveKeys = async () => {
    if (!keysModal.exists) return;
    setIsSaving(true);
    try {
       const { error } = await supabase.from('studio_settings').update({
          admin_password: keysModal.admin_password,
          founder_password: keysModal.founder_password,
          reprint_password: keysModal.reprint_password
       }).eq('business_slug', keysModal.slug);
       
       if (error) throw error;
       showToast("PASSWORD BERHASIL DIUBAH MUTLAK.", "success");
       setKeysModal(null);
    } catch(err) {
       showToast("Gagal mengubah sandi: " + err.message, "error");
    } finally {
       setIsSaving(false);
    }
  };

  const toggleMenuLock = (menuName) => {
     let currentLocked = safeArray(configModal.locked_menus);
     if (currentLocked.includes(menuName)) { setConfigModal({...configModal, locked_menus: currentLocked.filter(m => m !== menuName)}); } 
     else { setConfigModal({...configModal, locked_menus: [...currentLocked, menuName]}); }
  };

  const toggleMenuHide = (menuName) => {
     let currentHidden = safeArray(configModal.hidden_menus);
     if (currentHidden.includes(menuName)) { setConfigModal({...configModal, hidden_menus: currentHidden.filter(m => m !== menuName)}); } 
     else { setConfigModal({...configModal, hidden_menus: [...currentHidden, menuName]}); }
  };

  // FITUR BARU: ROUTE LOCKDOWN
  const toggleRouteLock = (routeName) => {
     let currentLocked = safeArray(configModal.locked_routes);
     if (currentLocked.includes(routeName)) { setConfigModal({...configModal, locked_routes: currentLocked.filter(r => r !== routeName)}); } 
     else { setConfigModal({...configModal, locked_routes: [...currentLocked, routeName]}); }
  };

  // FITUR BARU: UPLOAD FILE LOTTIE / QR DI SUPER ADMIN
  const handleUploadFile = async (e, field) => {
      const file = e.target.files[0]; if(!file) return;
      setUploadingFile(true);
      try {
         const cleanName = file.name.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_.-]/g, '');
         const path = `superadmin/${Date.now()}_${cleanName}`;
         const { error } = await supabase.storage.from('portofolio').upload(path, file);
         if (error) throw error;
         const { data: url } = supabase.storage.from('portofolio').getPublicUrl(path);
         setConfigModal({...configModal, [field]: url.publicUrl});
         showToast("File berhasil diupload!", "success");
      } catch (err) {
         showToast("Upload Gagal: " + err.message, "error");
      } finally {
         setUploadingFile(false);
      }
  };

  useEffect(() => {}, []);

  if (!isGodMode) {
    return (
      <div className="god-container" style={{ background: bgDark }}>
        {toast.show && <div className={`custom-toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}>{toast.message}</div>}
        <div className="god-card">
          <Shield size={60} color={gColor} style={{ margin: '0 auto 20px' }} />
          <h1 className="god-title">GOD MODE</h1>
          <p className="god-subtitle">Super Admin Authorization Required</p>
          <input type="password" placeholder="Enter Otoritas Token" value={godPin} onChange={e => setGodPin(e.target.value)} onKeyDown={e => e.key === 'Enter' && loginGodMode()} className="god-input" />
          <button onClick={loginGodMode} className="god-btn">INITIALIZE OVERRIDE</button>
        </div>
        <style>{styles}</style>
      </div>
    );
  }

  const activeTenants = tenants.filter(t => t.status === 'ACTIVE').length;
  const suspendedTenants = tenants.filter(t => t.status === 'SUSPENDED').length;

  return (
    <div style={{ background: bgDark, color: 'white', minHeight: '100vh', fontFamily: 'monospace', padding: '20px', paddingBottom: '100px' }}>
      {toast.show && <div className={`custom-toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}>{toast.message}</div>}

      <header className="dash-header">
        <div>
           <h1 style={{ color: gColor, fontSize: '24px', margin: '0 0 5px', fontWeight: '900', letterSpacing:'2px' }}><Activity size={24} style={{verticalAlign:'middle'}}/> ENTERPRISE CONTROL HUB</h1>
           <p style={{ color: '#888', fontSize: '12px', margin: 0 }}>System Version 4.5.0 | Valuasi $10M Tracker</p>
        </div>
        <button onClick={fetchTenants} disabled={loading} className="refresh-btn">
           {loading ? <Loader2 className="animate-spin" size={16}/> : <RefreshCw size={16}/>} REFRESH DATA
        </button>
      </header>

      <div className="stats-grid">
         <div className="stat-card" style={{ borderLeftColor: gColor }}><p className="stat-label">STUDIO AKTIF</p><h2 className="stat-value">{activeTenants} <span className="stat-unit" style={{color:gColor}}>Tenants</span></h2></div>
         <div className="stat-card" style={{ borderLeftColor: '#ff4444' }}><p className="stat-label">TERKUNCI (SUSPEND)</p><h2 className="stat-value" style={{color:'#ff4444'}}>{suspendedTenants} <span className="stat-unit">Tenants</span></h2></div>
         <div className="stat-card" style={{ borderLeftColor: '#FFD700' }}><p className="stat-label">TOTAL DATABASE</p><h2 className="stat-value" style={{color:'#FFD700'}}>{tenants.length} <span className="stat-unit">Records</span></h2></div>
      </div>

      <div className="table-container">
         <div className="table-header-row">
            <h2 style={{ color: 'white', margin: 0, fontSize: '18px' }}><Database size={18} style={{verticalAlign:'middle', marginRight:'8px'}}/> DAFTAR STUDIO PARTNER</h2>
            <button onClick={() => setConfigModal({ business_slug: '', owner_name: '', phone_number: '', status: 'ACTIVE', suspend_message: 'Masa aktif Anda telah habis. Harap lakukan pembayaran.', locked_menus: [], hidden_menus: [], locked_routes: [], menu_unlock_pin: '7777', animation_url: '', billing_qr_url: '' })} className="god-btn" style={{width:'auto', padding:'10px 20px', borderRadius:'8px', fontSize:'12px'}}>+ REGISTRASI TENANT BARU</button>
         </div>

         <div style={{overflowX: 'auto'}}>
            <table className="god-table">
               <thead><tr><th>SLUG DB (URL)</th><th>OWNER INFO</th><th>STATUS</th><th>ROUTES LOCKED</th><th>SUPERVISORY CONTROLS</th></tr></thead>
               <tbody>
                  {tenants.length === 0 ? <tr><td colSpan="5" style={{textAlign:'center', padding:'30px', color:'#888'}}>Belum ada data tenant.</td></tr> : 
                     tenants.map(t => (
                        <tr key={t.id}>
                           <td><b style={{color:'white', fontSize:'14px'}}>{t.business_slug}</b></td>
                           <td><span style={{color:'#ccc'}}>{t.owner_name || 'Tanpa Nama'}</span><br/><span style={{color:'#888', fontSize:'10px'}}>{t.phone_number || '-'}</span></td>
                           <td><span className={`status-badge ${t.status}`}>{t.status}</span></td>
                           <td style={{color:'#ff8888', fontWeight:'bold', fontSize:'10px'}}>{(safeArray(t.locked_routes)).length > 0 ? (safeArray(t.locked_routes)).join(', ').toUpperCase() : <span style={{color:'#888'}}>Akses Penuh</span>}</td>
                           <td>
                              <div style={{display:'flex', gap:'10px'}}>
                                 <button onClick={() => setConfigModal(t)} className="action-btn btn-config"><Lock size={12}/> KONFIG</button>
                                 <button onClick={() => handleAuditMembers(t.business_slug)} className="action-btn btn-audit"><Eye size={12}/> AUDIT</button>
                                 <button onClick={() => openKeysManager(t.business_slug, t.owner_name)} className="action-btn btn-keys"><Key size={12}/> KEYS</button>
                              </div>
                           </td>
                        </tr>
                     ))
                  }
               </tbody>
            </table>
         </div>
      </div>

      {configModal && (
        <div className="god-modal-overlay" onClick={() => setConfigModal(null)}>
           <div className="god-modal-card" onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}><h2 style={{ margin: 0, color: gColor, fontSize:'18px', fontWeight:'900' }}><Shield size={20} style={{verticalAlign:'middle'}}/> TENANT CONTROLLER</h2><X style={{cursor:'pointer', color: 'white'}} onClick={() => setConfigModal(null)}/></div>

              <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:'10px', marginBottom:'15px'}}>
                 <div><label className="modal-label">BUSINESS SLUG (ID Unik URL)</label><input className="modal-input" placeholder="contoh: teduhhairstudio" value={configModal.business_slug} onChange={e => setConfigModal({...configModal, business_slug: e.target.value.toLowerCase().replace(/\s+/g, '')})} disabled={!!configModal.id} /></div>
                 <div><label className="modal-label">STATUS LAYANAN</label><select className={`modal-input ${configModal.status === 'ACTIVE' ? 'text-green' : 'text-red'}`} style={{fontWeight:'bold'}} value={configModal.status} onChange={e => setConfigModal({...configModal, status: e.target.value})}><option value="ACTIVE">🟢 ACTIVE (AMAN)</option><option value="SUSPENDED">🔴 SUSPEND (KUNCI TOTAL)</option><option value="MAINTENANCE">🟡 MAINTENANCE</option></select></div>
              </div>

              {/* FITUR BARU: KUNCI PAGE SECARA SPESIFIK (ROUTE LOCKDOWN) */}
              <div style={{ background: '#0a0a0a', padding: '15px', borderRadius: '10px', border: '1px solid #333', marginBottom: '20px' }}>
                 <p style={{fontSize:'12px', color:'#0088ff', margin:'0 0 10px', fontWeight:'bold'}}><Shield size={14} style={{verticalAlign:'middle'}}/> ROUTE LOCKDOWN (KUNCI HALAMAN)</p>
                 <p style={{fontSize:'9px', color:'#888', margin:'0 0 10px'}}>Kunci halaman spesifik agar tidak bisa diakses sama sekali oleh customer/partner.</p>
                 <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    {AVAILABLE_ROUTES.map(route => {
                       const isLockedRoute = (safeArray(configModal.locked_routes)).includes(route);
                       return (<button key={route} onClick={() => toggleRouteLock(route)} className={`menu-lock-btn ${isLockedRoute ? 'locked' : ''}`}><span style={{textTransform:'uppercase'}}>/{route}</span>{isLockedRoute ? <Lock size={12}/> : <Unlock size={12} color="#444"/>}</button>)
                    })}
                 </div>
              </div>

              {(configModal.status === 'SUSPENDED' || configModal.status === 'MAINTENANCE' || safeArray(configModal.locked_routes).length > 0) && (
                 <div className="kill-switch-box">
                    <p className="kill-switch-title"><AlertTriangle size={12}/> PESAN KUNCI LAYAR / TAGIHAN</p>
                    <textarea className="modal-input kill-switch-input" style={{height:'60px', marginBottom:'10px'}} value={configModal.suspend_message || ''} onChange={e => setConfigModal({...configModal, suspend_message: e.target.value})} />
                    
                    <p className="kill-switch-title"><FileJson size={12}/> LOTTIE ANIMATION / GAMBAR (.json/.png)</p>
                    <div style={{display:'flex', gap:'5px', marginBottom:'10px'}}>
                        <input className="modal-input kill-switch-input" placeholder="URL Lottie JSON / Gambar" value={configModal.animation_url || ''} onChange={e => setConfigModal({...configModal, animation_url: e.target.value})} />
                        <label className="god-btn" style={{width:'auto', padding:'12px', background:'#222', color:'white', cursor:'pointer'}}>{uploadingFile ? <Loader2 size={16} className="animate-spin"/> : <UploadCloud size={16}/>}<input type="file" hidden onChange={e => handleUploadFile(e, 'animation_url')} /></label>
                    </div>

                    <p className="kill-switch-title"><QrCode size={12}/> UPLOAD QR CODE PEMBAYARAN (Opsional)</p>
                    <div style={{display:'flex', gap:'5px'}}>
                        <input className="modal-input kill-switch-input" placeholder="URL QR Code Tagihan" value={configModal.billing_qr_url || ''} onChange={e => setConfigModal({...configModal, billing_qr_url: e.target.value})} />
                        <label className="god-btn" style={{width:'auto', padding:'12px', background:'#222', color:'white', cursor:'pointer'}}>{uploadingFile ? <Loader2 size={16} className="animate-spin"/> : <UploadCloud size={16}/>}<input type="file" hidden accept="image/*" onChange={e => handleUploadFile(e, 'billing_qr_url')} /></label>
                    </div>
                 </div>
              )}

              <div className="menu-lock-box">
                 <p style={{fontSize:'12px', color:gColor, margin:'0 0 5px', fontWeight:'bold'}}><Lock size={14}/> OMNI-LOCK & HIDE ENGINE (ALL BUTTONS)</p>
                 <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom:'15px', marginTop:'10px' }}>
                    {AVAILABLE_MENUS.map(menu => {
                       const isLocked = safeArray(configModal.locked_menus).includes(menu);
                       const isHidden = safeArray(configModal.hidden_menus).includes(menu);
                       return (
                         <div key={menu} style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
                           <div style={{ flex: 1, padding: '10px', background: '#111', borderRadius: '8px', fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase', color: 'white', border: '1px solid #333' }}>{menu.replace('cust_', 'CUST: ')}</div>
                           <button onClick={() => toggleMenuLock(menu)} style={{ padding: '8px', borderRadius: '8px', cursor: 'pointer', background: isLocked ? '#330000' : '#222', color: isLocked ? '#ff4444' : '#888', border: `1px solid ${isLocked ? '#ff4444' : '#333'}` }}>{isLocked ? <Lock size={14}/> : <Unlock size={14}/>}</button>
                           <button onClick={() => toggleMenuHide(menu)} style={{ padding: '8px', borderRadius: '8px', cursor: 'pointer', background: isHidden ? '#333300' : '#222', color: isHidden ? '#FFD700' : '#888', border: `1px solid ${isHidden ? '#FFD700' : '#333'}` }}>{isHidden ? <EyeOff size={14}/> : <Eye size={14}/>}</button>
                         </div>
                       );
                    })}
                 </div>
                 <p style={{fontSize:'10px', color:gColor, margin:'0 0 5px', fontWeight:'bold'}}>PIN BUKA GEMBOK MENU (Untuk Partner CEO)</p>
                 <input type="text" className="pin-input" placeholder="Contoh: 7777" value={configModal.menu_unlock_pin || ''} onChange={e => setConfigModal({...configModal, menu_unlock_pin: e.target.value})} />
              </div>
              <button onClick={handleSaveConfig} disabled={isSaving || !configModal.business_slug} className="god-btn" style={{width:'100%', padding:'15px'}}>{isSaving ? 'UPLOADING PROTOCOL...' : 'SAVE & APPLY PROTOCOL'}</button>
           </div>
        </div>
      )}

      {keysModal && (
        <div className="god-modal-overlay" onClick={() => setKeysModal(null)}>
           <div className="god-modal-card" style={{ borderColor: '#FFD700', boxShadow: '0 0 50px rgba(255,215,0,0.1)' }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}><h2 style={{ margin: 0, color: '#FFD700', fontSize:'18px', fontWeight:'900' }}><Key size={20} style={{verticalAlign:'middle'}}/> SECURITY KEYS</h2><X style={{cursor:'pointer', color: 'white'}} onClick={() => setKeysModal(null)}/></div>
              {loadingKeys ? <div style={{textAlign:'center', padding:'30px'}}><Loader2 className="animate-spin" color="#FFD700" size={40}/></div> : 
                 (!keysModal.exists ? <p style={{color:'#888', textAlign:'center'}}>Data tidak ditemukan.</p> :
                 <div style={{display:'flex', flexDirection:'column', gap:'15px'}}>
                    <div><label className="modal-label">PIN KASIR (Admin Reguler)</label><input className="modal-input" type="text" value={keysModal.admin_password} onChange={e => setKeysModal({...keysModal, admin_password: e.target.value})} style={{color:'#00ff88', fontWeight:'bold'}} /></div>
                    <div><label className="modal-label">PASSWORD FOUNDER (Full Access)</label><input className="modal-input" type="text" value={keysModal.founder_password} onChange={e => setKeysModal({...keysModal, founder_password: e.target.value})} style={{color:'#FFD700', fontWeight:'bold'}} /></div>
                    <div><label className="modal-label">PASSWORD REPRINT (Izin Hapus Data)</label><input className="modal-input" type="text" value={keysModal.reprint_password} onChange={e => setKeysModal({...keysModal, reprint_password: e.target.value})} style={{color:'#ff4444', fontWeight:'bold'}} /></div>
                    <button onClick={handleSaveKeys} disabled={isSaving} className="god-btn" style={{width:'100%', padding:'15px', background:'#FFD700'}}>{isSaving ? 'OVERWRITING...' : 'OVERWRITE PASSWORDS'}</button>
                 </div>
                 )
              }
           </div>
        </div>
      )}

      {memberAuditModal && (
        <div className="god-modal-overlay" onClick={() => setMemberAuditModal(null)}>
           <div className="god-modal-card" style={{ maxWidth: '600px', borderColor: '#0088ff', boxShadow: '0 0 50px rgba(0,136,255,0.1)' }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}><h2 style={{ margin: 0, color: '#0088ff', fontSize:'18px', fontWeight:'900' }}><Search size={20} style={{verticalAlign:'middle'}}/> AUDIT: MEMBERSHIP</h2><X style={{cursor:'pointer', color: 'white'}} onClick={() => setMemberAuditModal(null)}/></div>
              {loadingMembers ? <div style={{textAlign:'center', padding:'30px'}}><Loader2 className="animate-spin" color="#0088ff" size={40}/></div> : 
                 <div style={{ overflowX: 'auto' }}>
                    <table className="god-table" style={{ borderBottomColor: '#0088ff' }}>
                       <thead><tr><th style={{color: '#0088ff'}}>NAMA</th><th style={{color: '#0088ff'}}>NO. WA</th><th style={{color: '#0088ff', textAlign:'right'}}>SALDO (RP)</th><th style={{color: '#0088ff', textAlign:'right'}}>STARS</th></tr></thead>
                       <tbody>
                          {auditedMembers.length === 0 ? <tr><td colSpan="4" style={{textAlign:'center', padding:'20px', color:'#888'}}>Belum ada member.</td></tr> : 
                             auditedMembers.map(m => (<tr key={m.id}><td><b style={{color:'white', fontSize:'14px'}}>{m.name}</b></td><td style={{color:'#ccc'}}>{m.phone}</td><td style={{color:'#00ff88', fontWeight:'bold', textAlign:'right'}}>{(m.balance || 0).toLocaleString()}</td><td style={{color:'#FFD700', fontWeight:'bold', textAlign:'right'}}>{m.stars || 0}</td></tr>))
                          }
                       </tbody>
                    </table>
                 </div>
              }
           </div>
        </div>
      )}

      <style>{styles}</style>
    </div>
  );
}

const styles = `
.no-scrollbar::-webkit-scrollbar { display: none; }
.text-green { color: #00ff88; } .text-red { color: #ff4444; }
.dash-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; background: #111; padding: 20px; border-radius: 15px; border: 1px solid #333; }
.refresh-btn { background: transparent; border: 1px solid #00ff88; color: #00ff88; padding: 10px 20px; border-radius: 10px; cursor: pointer; font-weight: bold; display: flex; align-items: center; gap: 8px; transition: 0.2s; }
.refresh-btn:disabled { opacity: 0.5; border-color: #555; color: #555; }
.stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 30px; }
.stat-card { background: #111; padding: 25px; border-radius: 15px; border: 1px solid #222; border-left-width: 5px; }
.stat-label { margin: 0 0 10px; color: #888; font-size: 12px; }
.stat-value { margin: 0; color: white; font-size: 36px; font-weight: 900; }
.stat-unit { font-size: 14px; }
.table-container { background: #111; padding: 30px; border-radius: 15px; border: 1px solid #222; }
.table-header-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.god-table { width: 100%; min-width: 900px; text-align: left; border-collapse: collapse; font-size: 12px; }
.god-table thead { background: #000; border-bottom: 2px solid #00ff88; }
.god-table th { padding: 15px; color: #00ff88; }
.god-table td { padding: 15px; border-bottom: 1px solid #222; }
.status-badge { padding: 5px 10px; border-radius: 8px; font-weight: bold; font-size: 10px; }
.status-badge.ACTIVE { background: #003311; color: #00ff88; }
.status-badge.SUSPENDED { background: #330000; color: #ff4444; }
.status-badge.MAINTENANCE { background: #333300; color: #FFD700; }
.action-btn { border-radius: 8px; cursor: pointer; font-size: 10px; font-weight: bold; display: flex; align-items: center; gap: 5px; padding: 8px 12px; }
.btn-config { background: #222; color: white; border: 1px solid #444; }
.btn-audit { background: #002244; color: #0088ff; border: 1px solid #0088ff; }
.btn-keys { background: #332200; color: #FFD700; border: 1px solid #FFD700; }
.god-modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.95); z-index: 10000; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(10px); padding: 20px; }
.god-modal-card { width: 100%; max-width: 500px; max-height: 90vh; overflow-y: auto; background: #111; padding: 30px; border-radius: 20px; border: 1px solid #00ff88; box-shadow: 0 0 50px rgba(0,255,136,0.1); }
.modal-label { font-size: 10px; color: #888; margin-bottom: 5px; display: block; text-transform:uppercase; }
.modal-input { width: 100%; padding: 12px; background: #000; border: 1px solid #333; color: white; border-radius: 8px; outline: none; box-sizing: border-box; }
.modal-input:focus { border-color: #00ff88; }
.kill-switch-box { background: #330000; padding: 15px; border-radius: 10px; border: 1px solid #ff4444; margin-bottom: 20px; }
.kill-switch-title { font-size: 10px; color: #ff8888; margin: 0 0 5px; font-weight: bold; display:flex; align-items:center; gap:5px; }
.kill-switch-input { border-color: #ff4444; font-size: 12px; }
.menu-lock-box { background: #000; padding: 20px; border-radius: 10px; border: 1px solid #333; margin-bottom: 20px; }
.menu-lock-btn { background: #111; color: white; border: 1px solid #333; padding: 10px; border-radius: 8px; cursor: pointer; font-size: 10px; font-weight: bold; display: flex; justify-content: space-between; align-items: center; }
.menu-lock-btn.locked { background: #330000; color: #ff4444; border-color: #ff4444; }
.pin-input { width: 100%; padding: 12px; background: #111; border: 1px dashed #00ff88; color: #00ff88; border-radius: 8px; outline: none; letter-spacing: 5px; font-weight: 900; text-align: center; font-size: 16px; box-sizing: border-box; }
.god-btn { width: 100%; padding: 10px; background: #00ff88; color: black; border: none; border-radius: 10px; font-weight: 900; cursor: pointer; letter-spacing: 1px; transition: 0.2s; box-sizing: border-box; display:flex; align-items:center; justify-content:center; gap:8px;}
.god-container { height: 100dvh; width: 100vw; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 20px; font-family: monospace; }
.god-card { background: #111; padding: 40px; border-radius: 20px; width: 100%; max-width: 400px; text-align: center; border: 1px solid #00ff88; box-shadow: 0 0 50px rgba(0,255,136,0.2); }
.god-title { color: #00ff88; margin: 0 0 5px; font-size: 28px; font-weight: 900; letter-spacing: 2px; }
.god-subtitle { color: #888; font-size: 12px; margin-bottom: 30px; text-transform: uppercase; letter-spacing: 1px; }
.god-input { width: 100%; padding: 15px; border-radius: 10px; border: 1px solid #333; background: #000; color: #00ff88; margin-bottom: 20px; text-align: center; outline: none; letter-spacing: 3px; font-weight: bold; box-sizing: border-box; }
.custom-toast { position: fixed; top: 20px; left: 50%; transform: translateX(-50%); padding: 15px 30px; border-radius: 10px; font-weight: bold; font-size: 12px; z-index: 999999; animation: slideDown 0.3s ease forwards; letter-spacing: 1px; box-shadow: 0 10px 30px rgba(0,0,0,0.8); }
.toast-success { background: #00ff88; color: black; border: 1px solid white; }
.toast-error { background: #ff4444; color: white; border: 1px solid #ff8888; }
@keyframes slideDown { 0% { top: -50px; opacity: 0; } 100% { top: 20px; opacity: 1; } }
`;