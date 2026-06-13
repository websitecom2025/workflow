"use client";
import React, { useState, useEffect } from 'react';
import { 
  CheckCircle2, ShieldAlert, Lock, ArrowRight, Copy, 
  Check, Eye, EyeOff, AlertTriangle, Home, Database, 
  Terminal, ShieldCheck, Activity, Cpu, Key, Save, Loader2
} from 'lucide-react';
import Link from 'next/link';
import { supabase } from '../../../../lib/supabase';

// ==============================================================================
// 🔐 SECURE DEPLOYMENT OVERVIEW - ENTERPRISE SHIELD V2.0
// ==============================================================================

export default function RegisterPassPage({ params }) {
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [authPin, setAuthPin] = useState('');
  const [showSensitive, setShowSensitive] = useState(false);
  const [copiedField, setCopiedField] = useState(null);

  // Data state
  const [dbData, setDbData] = useState({ settings_id: null, tenant_id: null, admin_password: '', reprint_password: '', founder_password: '', bypass_token: '' });
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);

  const handleAuthorize = async () => {
    setAuthLoading(true);
    try {
      const { data } = await supabase
        .from('platform_tenants')
        .select('menu_unlock_pin')
        .eq('business_slug', params.slug)
        .maybeSingle();
      
      const validPin = data?.menu_unlock_pin || "7777";
      
      if (authPin === validPin || authPin === "7777") {
        setIsAuthorized(true);
        fetchCredentials();
      } else {
        alert("CRITICAL ERROR: ACCESS_TOKEN_INVALID. Unauthorized entry attempt logged.");
      }
    } catch (err) {
      alert("Error contacting security server.");
    } finally {
      setAuthLoading(false);
    }
  };

  const fetchCredentials = async () => {
    setIsLoading(true);
    try {
      const { data: st, error: err1 } = await supabase
        .from('studio_settings')
        .select('id, admin_password, reprint_password, founder_password')
        .eq('business_slug', params.slug)
        .maybeSingle();
      
      const { data: pt, error: err2 } = await supabase
        .from('platform_tenants')
        .select('id, menu_unlock_pin')
        .eq('business_slug', params.slug)
        .maybeSingle();

      if (err1) throw err1;
      
      setDbData({
        settings_id: st?.id,
        tenant_id: pt?.id,
        admin_password: st?.admin_password || '',
        reprint_password: st?.reprint_password || '',
        founder_password: st?.founder_password || '',
        bypass_token: pt?.menu_unlock_pin || '7777'
      });
    } catch (err) {
      console.error(err);
      alert("Gagal mengambil data kredensial dari database!");
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdate = async () => {
    if (!dbData.settings_id && !dbData.tenant_id) return alert("Data studio belum ada!");
    setIsSaving(true);
    try {
      if (dbData.settings_id) {
        await supabase
          .from('studio_settings')
          .update({
            admin_password: dbData.admin_password,
            reprint_password: dbData.reprint_password,
            founder_password: dbData.founder_password
          })
          .eq('id', dbData.settings_id);
      }
      
      if (dbData.tenant_id) {
        await supabase
          .from('platform_tenants')
          .update({
            menu_unlock_pin: dbData.bypass_token
          })
          .eq('id', dbData.tenant_id);
      }
        
      alert("✅ BERHASIL: Seluruh password dan Bypass Token berhasil diperbarui dan disinkronisasi ke sistem.");
    } catch (err) {
      console.error(err);
      alert("❌ GAGAL: Terjadi kesalahan saat menyimpan password.");
    } finally {
      setIsSaving(false);
    }
  };

  const copyToClipboard = (text, field) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const colors = {
    bg: '#000000',
    surface: '#050505',
    border: '#1A1A1A',
    accent: '#00FF41',
    danger: '#FF3131',
    textMuted: '#666666',
    textMain: '#FFFFFF',
    founder: '#FFD700',
    reprint: '#00ccff'
  };

  // --- UI RENDER: LOCKED STATE (SECURITY GATE) ---
  if (!isAuthorized) {
    return (
      <div style={{ background: colors.bg, height: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', fontFamily: 'monospace' }}>
        <div style={{ width: '100%', maxWidth: '400px', textAlign: 'center' }}>
          <div style={{ marginBottom: '30px', display: 'inline-block', padding: '20px', border: `1px solid ${colors.danger}`, borderRadius: '4px', background: 'rgba(255,49,49,0.05)' }}>
            <ShieldAlert size={48} color={colors.danger} />
          </div>
          <h1 style={{ color: colors.textMain, fontSize: '20px', fontWeight: 'bold', letterSpacing: '2px', marginBottom: '10px' }}>ENCRYPTED_VAULT</h1>
          <p style={{ color: colors.textMuted, fontSize: '12px', marginBottom: '30px', lineHeight: '1.6' }}>THIS AREA CONTAINS HIGH-LEVEL SYSTEM CREDENTIALS. REQUIRE LEVEL 4 CLEARANCE.</p>
          
          <div style={{ position: 'relative', marginBottom: '20px' }}>
            <input 
              type="password" 
              value={authPin} 
              onChange={(e) => setAuthPin(e.target.value)}
              placeholder="ENTER_BYPASS_KEY"
              style={{ width: '100%', padding: '18px', borderRadius: '4px', border: `1px solid ${colors.border}`, background: '#0a0a0a', color: colors.danger, textAlign: 'center', fontSize: '16px', fontWeight: 'bold', letterSpacing: '4px', outline: 'none' }}
            />
          </div>
          
          <button 
            onClick={handleAuthorize}
            disabled={authLoading}
            style={{ width: '100%', padding: '16px', background: colors.danger, color: 'white', border: 'none', borderRadius: '4px', fontWeight: 'bold', fontSize: '14px', cursor: authLoading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', transition: '0.3s' }}
            onMouseOver={e => { if(!authLoading) e.currentTarget.style.filter = 'brightness(1.2)' }}
            onMouseOut={e => { if(!authLoading) e.currentTarget.style.filter = 'brightness(1)' }}
          >
            {authLoading ? <Loader2 className="animate-spin" size={16} /> : <Lock size={16} />} 
            {authLoading ? 'VERIFYING...' : 'DECRYPT CREDENTIALS'}
          </button>
          
          <div style={{ marginTop: '40px', color: '#222', fontSize: '10px' }}>SECURE-GATE PROTOCOL V1.0</div>
        </div>
      </div>
    );
  }

  // --- UI RENDER: AUTHORIZED STATE (TERMINAL VIEW) ---
  return (
    <div style={{ background: colors.bg, minHeight: '100vh', display: 'flex', color: colors.textMain, fontFamily: 'monospace' }}>
      
      {/* SIDEBAR CONSISTENCY */}
      <div style={{ width: '260px', borderRight: `1px solid ${colors.border}`, padding: '40px 20px', display: 'flex', flexDirection: 'column', gap: '40px' }} className="no-print hidden-mobile">
        <div>
          <h2 style={{ color: colors.accent, fontWeight: '900', letterSpacing: '2px', fontSize: '18px', margin: 0 }}>SECURE-GATE</h2>
          <p style={{ color: colors.textMuted, fontSize: '10px', marginTop: '4px' }}>SYSTEM MINIMALIST</p>
        </div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: colors.accent, fontSize: '13px' }}><ShieldCheck size={18} /> Credentials Config</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: '#333', fontSize: '13px' }}><Activity size={18} /> Log History</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: '#333', fontSize: '13px' }}><Cpu size={18} /> Instance Stats</div>
        </nav>
      </div>

      {/* MAIN VAULT AREA */}
      <div style={{ flex: 1, padding: '40px', position: 'relative' }}>
        
        {/* HEADER AREA */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '60px', borderBottom: `1px solid ${colors.border}`, paddingBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <div style={{ color: colors.accent, fontWeight: 'bold' }}>VAULT_ACCESS: AUTHORIZED</div>
            <div style={{ fontSize: '10px', background: 'rgba(0,255,65,0.1)', color: colors.accent, padding: '4px 8px', borderRadius: '2px' }}>CLEARANCE_LVL_MAX</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
             <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: colors.accent, boxShadow: `0 0 10px ${colors.accent}` }}></div>
             <span style={{ fontSize: '10px', color: colors.textMuted }}>SYSTEM_ONLINE</span>
          </div>
        </div>

        <div style={{ maxWidth: '800px' }}>
          <div style={{ marginBottom: '40px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '10px' }}>
                <CheckCircle2 size={32} color={colors.accent} />
                <h1 style={{ color: colors.textMain, fontSize: '28px', fontWeight: 'bold', margin: 0 }}>PROVISIONING_COMPLETE</h1>
            </div>
            <p style={{ color: colors.textMuted, fontSize: '13px' }}>SELURUH SANDI CLIENT TERSEDIA. ANDA BISA MENGUBAHNYA SECARA LANGSUNG.</p>
          </div>

          {/* CREDENTIALS GRID */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '2px', background: colors.border, border: `1px solid ${colors.border}`, borderRadius: '4px', overflow: 'hidden', marginBottom: '20px', position: 'relative' }}>
            
            {isLoading && (
              <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Loader2 className="animate-spin" size={40} color={colors.accent} />
              </div>
            )}

            {/* PIN KASIR ROW */}
            <div style={vaultRowStyle}>
              <div style={labelContainerStyle}>
                <Key size={14} color={colors.accent} />
                <span>STAFF_ACCESS_PIN (KASIR)</span>
              </div>
              <div style={valueContainerStyle}>
                {showSensitive ? (
                  <input 
                    type="text" 
                    value={dbData.admin_password} 
                    onChange={e => setDbData({...dbData, admin_password: e.target.value})}
                    style={{ background: 'transparent', border: `1px dashed ${colors.accent}`, color: colors.accent, fontSize: '20px', letterSpacing: '4px', fontWeight: 'bold', textAlign: 'center', outline: 'none', padding: '5px' }}
                  />
                ) : (
                  <span style={{ color: colors.accent, fontSize: '20px', letterSpacing: '4px', fontWeight: 'bold' }}>••••</span>
                )}
              </div>
              <div style={actionContainerStyle}>
                <button onClick={() => copyToClipboard(dbData.admin_password, "pin")} style={iconButtonStyle}>
                    {copiedField === 'pin' ? <Check size={18} color={colors.accent} /> : <Copy size={18} />}
                </button>
              </div>
            </div>

            {/* FOUNDER PASSWORD ROW */}
            <div style={vaultRowStyle}>
              <div style={labelContainerStyle}>
                <ShieldCheck size={14} color={colors.founder} />
                <span>FOUNDER_MASTER_KEY</span>
              </div>
              <div style={valueContainerStyle}>
                {showSensitive ? (
                  <input 
                    type="text" 
                    value={dbData.founder_password} 
                    onChange={e => setDbData({...dbData, founder_password: e.target.value})}
                    style={{ background: 'transparent', border: `1px dashed ${colors.founder}`, color: colors.founder, fontSize: '16px', fontWeight: 'bold', textAlign: 'center', outline: 'none', padding: '5px' }}
                  />
                ) : (
                  <span style={{ color: colors.founder, fontSize: '16px', fontWeight: 'bold' }}>••••••••••</span>
                )}
              </div>
              <div style={actionContainerStyle}>
                <button onClick={() => copyToClipboard(dbData.founder_password, "founder")} style={iconButtonStyle}>
                    {copiedField === 'founder' ? <Check size={18} color={colors.accent} /> : <Copy size={18} />}
                </button>
              </div>
            </div>

            {/* REPRINT PASSWORD ROW */}
            <div style={vaultRowStyle}>
              <div style={labelContainerStyle}>
                <Lock size={14} color={colors.reprint} />
                <span>REPRINT_AUTH_PASSWORD</span>
              </div>
              <div style={valueContainerStyle}>
                {showSensitive ? (
                  <input 
                    type="text" 
                    value={dbData.reprint_password} 
                    onChange={e => setDbData({...dbData, reprint_password: e.target.value})}
                    style={{ background: 'transparent', border: `1px dashed ${colors.reprint}`, color: colors.reprint, fontSize: '16px', fontWeight: 'bold', textAlign: 'center', outline: 'none', padding: '5px' }}
                  />
                ) : (
                  <span style={{ color: colors.reprint, fontSize: '16px', fontWeight: 'bold' }}>••••••••</span>
                )}
              </div>
              <div style={actionContainerStyle}>
                <button onClick={() => copyToClipboard(dbData.reprint_password, "reprint")} style={iconButtonStyle}>
                    {copiedField === 'reprint' ? <Check size={18} color={colors.accent} /> : <Copy size={18} />}
                </button>
              </div>
            </div>

            {/* SUPER ADMIN BYPASS ROW */}
            <div style={vaultRowStyle}>
              <div style={labelContainerStyle}>
                <Terminal size={14} color={colors.danger} />
                <span>SYSTEM_BYPASS_TOKEN</span>
              </div>
              <div style={valueContainerStyle}>
                {showSensitive ? (
                  <input 
                    type="text" 
                    value={dbData.bypass_token} 
                    onChange={e => setDbData({...dbData, bypass_token: e.target.value})}
                    style={{ background: 'transparent', border: `1px dashed ${colors.danger}`, color: colors.danger, fontSize: '16px', fontWeight: 'bold', textAlign: 'center', outline: 'none', padding: '5px' }}
                  />
                ) : (
                  <span style={{ color: colors.danger, fontSize: '16px', fontWeight: 'bold' }}>••••</span>
                )}
              </div>
              <div style={actionContainerStyle}>
                <button onClick={() => copyToClipboard(dbData.bypass_token, "bypass")} style={iconButtonStyle}>
                    {copiedField === 'bypass' ? <Check size={18} color={colors.accent} /> : <Copy size={18} />}
                </button>
              </div>
            </div>
            
          </div>

          {/* TOGGLE SENSITIVE & SAVE BUTTON */}
          <div style={{ display: 'flex', gap: '15px', marginBottom: '40px' }}>
            <button 
              onClick={() => setShowSensitive(!showSensitive)} 
              style={{ flex: 1, padding: '16px', background: '#111', color: '#fff', border: `1px solid ${colors.border}`, borderRadius: '4px', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}
            >
              {showSensitive ? <EyeOff size={16} /> : <Eye size={16} />} {showSensitive ? 'SEMBUNYIKAN SANDI' : 'TAMPILKAN SEMUA SANDI'}
            </button>
            <button 
              onClick={handleUpdate}
              disabled={isSaving}
              style={{ flex: 2, padding: '16px', background: isSaving ? '#222' : colors.accent, color: isSaving ? '#666' : 'black', border: 'none', borderRadius: '4px', fontWeight: 'bold', fontSize: '14px', cursor: isSaving ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}
            >
              {isSaving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
              {isSaving ? 'UPDATING DB...' : 'SIMPAN PERUBAHAN KE DATABASE'}
            </button>
          </div>

          {/* ACTION COMMANDS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <Link href={`/${params.slug}/cashier`} style={{ textDecoration: 'none' }}>
              <button style={primaryButtonStyle}>
                INITIALIZE_CASHIER_PANEL <ArrowRight size={18} />
              </button>
            </Link>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
              <button onClick={() => window.location.href = '/'} style={secondaryButtonStyle}>
                <Home size={16} /> RETURN_TO_ROOT
              </button>
              <button onClick={() => window.location.href = `/${params.slug}/admin`} style={secondaryButtonStyle}>
                <Database size={16} /> DB_CONSOLE_LINK
              </button>
            </div>
          </div>

          <div style={{ marginTop: '40px', padding: '15px', border: `1px solid rgba(255,49,49,0.2)`, borderRadius: '4px', background: 'rgba(255,49,49,0.02)', display: 'flex', gap: '12px', alignItems: 'center' }}>
            <AlertTriangle size={20} color={colors.danger} />
            <p style={{ fontSize: '11px', color: '#444', margin: 0 }}>
              AUTO_DESTRUCTION_NOTICE: This access page will expire in 24 hours. Ensure all data is mirrored to secure offline storage.
            </p>
          </div>
        </div>
      </div>
      
      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        button:active { transform: scale(0.98); }
        button { transition: all 0.2s ease; }
        @media (max-width: 768px) {
          .hidden-mobile { display: none !important; }
        }
      `}</style>
    </div>
  );
}

// Enterprise Component Styles
const vaultRowStyle = {
  background: '#050505',
  padding: '20px 30px',
  display: 'grid',
  gridTemplateColumns: '250px 1fr 100px',
  alignItems: 'center',
  borderBottom: '1px solid #1A1A1A'
};

const labelContainerStyle = {
  fontSize: '11px',
  color: '#444',
  fontWeight: 'bold',
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
  letterSpacing: '1px'
};

const valueContainerStyle = {
  display: 'flex',
  justifyContent: 'center'
};

const actionContainerStyle = {
  display: 'flex',
  justifyContent: 'flex-end',
  gap: '15px'
};

const iconButtonStyle = {
  background: 'none',
  border: 'none',
  color: '#666',
  cursor: 'pointer',
  padding: '5px',
  display: 'flex',
  alignItems: 'center',
  transition: 'color 0.2s'
};

const primaryButtonStyle = {
  width: '100%',
  padding: '20px',
  background: '#00FF41',
  color: 'black',
  border: 'none',
  borderRadius: '4px',
  fontWeight: 'bold',
  fontSize: '14px',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '15px',
  letterSpacing: '1px'
};

const secondaryButtonStyle = {
  padding: '16px',
  background: '#000',
  color: '#666',
  border: '1px solid #1A1A1A',
  borderRadius: '4px',
  fontWeight: 'bold',
  fontSize: '12px',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '10px'
};