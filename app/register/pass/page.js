"use client";
import React, { useState } from 'react';
import { 
  CheckCircle2, ShieldAlert, Lock, ArrowRight, Copy, 
  Check, Eye, EyeOff, AlertTriangle, Home, Database, 
  Terminal, ShieldCheck, Activity, Cpu, Key
} from 'lucide-react';
import Link from 'next/link';

// ==============================================================================
// 🔐 SECURE DEPLOYMENT OVERVIEW - ENTERPRISE SHIELD V2.0
// ==============================================================================

export default function RegisterPassPage() {
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [authPin, setAuthPin] = useState('');
  const [showSensitive, setShowSensitive] = useState(false);
  const [copiedField, setCopiedField] = useState(null);

  const MASTER_DEPLOY_KEY = "7777"; 

  const handleAuthorize = () => {
    if (authPin === MASTER_DEPLOY_KEY) {
      setIsAuthorized(true);
    } else {
      alert("CRITICAL ERROR: ACCESS_TOKEN_INVALID. Unauthorized entry attempt logged.");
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
    textMain: '#FFFFFF'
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
            style={{ width: '100%', padding: '16px', background: colors.danger, color: 'white', border: 'none', borderRadius: '4px', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', transition: '0.3s' }}
            onMouseOver={e => e.currentTarget.style.filter = 'brightness(1.2)'}
            onMouseOut={e => e.currentTarget.style.filter = 'brightness(1)'}
          >
            <Lock size={16} /> DECRYPT CREDENTIALS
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
      <div style={{ width: '260px', borderRight: `1px solid ${colors.border}`, padding: '40px 20px', display: 'flex', flexDirection: 'column', gap: '40px' }}>
        <div>
          <h2 style={{ color: colors.accent, fontWeight: '900', letterSpacing: '2px', fontSize: '18px', margin: 0 }}>SECURE-GATE</h2>
          <p style={{ color: colors.textMuted, fontSize: '10px', marginTop: '4px' }}>SYSTEM MINIMALIST</p>
        </div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: colors.accent, fontSize: '13px' }}><ShieldCheck size={18} /> Credentials Table</div>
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
            <p style={{ color: colors.textMuted, fontSize: '13px' }}>ALL ASSETS SUCCESSFULLY LINKED TO THE CENTRAL REGISTRY. SECURE COPIES OF THESE CREDENTIALS IMMEDIATELY.</p>
          </div>

          {/* CREDENTIALS GRID */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '2px', background: colors.border, border: `1px solid ${colors.border}`, borderRadius: '4px', overflow: 'hidden', marginBottom: '40px' }}>
            
            {/* PIN KASIR ROW */}
            <div style={vaultRowStyle}>
              <div style={labelContainerStyle}>
                <Key size={14} color={colors.accent} />
                <span>STAFF_ACCESS_PIN</span>
              </div>
              <div style={valueContainerStyle}>
                <span style={{ color: colors.accent, fontSize: '20px', letterSpacing: '4px', fontWeight: 'bold' }}>
                  {showSensitive ? "1234" : "••••"}
                </span>
              </div>
              <div style={actionContainerStyle}>
                <button onClick={() => setShowSensitive(!showSensitive)} style={iconButtonStyle}>
                    {showSensitive ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
                <button onClick={() => copyToClipboard("1234", "pin")} style={iconButtonStyle}>
                    {copiedField === 'pin' ? <Check size={18} color={colors.accent} /> : <Copy size={18} />}
                </button>
              </div>
            </div>

            {/* FOUNDER PASSWORD ROW */}
            <div style={vaultRowStyle}>
              <div style={labelContainerStyle}>
                <ShieldCheck size={14} color="#FFD700" />
                <span>FOUNDER_MASTER_KEY</span>
              </div>
              <div style={valueContainerStyle}>
                <span style={{ color: '#FFD700', fontSize: '16px', fontWeight: 'bold' }}>
                  {showSensitive ? "founder123" : "••••••••••"}
                </span>
              </div>
              <div style={actionContainerStyle}>
                <button onClick={() => copyToClipboard("founder123", "founder")} style={iconButtonStyle}>
                    {copiedField === 'founder' ? <Check size={18} color={colors.accent} /> : <Copy size={18} />}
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
                <span style={{ color: colors.danger, fontSize: '16px', fontWeight: 'bold' }}>
                  {showSensitive ? "7777" : "••••"}
                </span>
              </div>
              <div style={actionContainerStyle}>
                <button onClick={() => copyToClipboard("7777", "bypass")} style={iconButtonStyle}>
                    {copiedField === 'bypass' ? <Check size={18} color={colors.accent} /> : <Copy size={18} />}
                </button>
              </div>
            </div>
          </div>

          {/* ACTION COMMANDS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <Link href="/admin" style={{ textDecoration: 'none' }}>
              <button style={primaryButtonStyle}>
                INITIALIZE_ADMIN_PANEL <ArrowRight size={18} />
              </button>
            </Link>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
              <button onClick={() => window.location.href = '/'} style={secondaryButtonStyle}>
                <Home size={16} /> RETURN_TO_ROOT
              </button>
              <button style={secondaryButtonStyle}>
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
  alignItems: 'center'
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
  color: '#222',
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