"use client";
import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Globe, Smartphone, RefreshCcw, Trash2, Lock, ShieldCheck } from 'lucide-react';

// === GOVERNOR PIN — sama dengan PIN penghapusan data client ===
const GOVERNOR_PIN = "igo_12345";
const SESSION_KEY = "gov_hub_unlocked";

// === Keyframe animations injected once ===
const STYLES = `
  @keyframes govShake {
    0%, 100% { transform: translateX(0); }
    20%       { transform: translateX(-10px); }
    40%       { transform: translateX(10px); }
    60%       { transform: translateX(-8px); }
    80%       { transform: translateX(8px); }
  }
  @keyframes govPulse {
    0%, 100% { box-shadow: 0 0 0 0 rgba(255,215,0,0.4); }
    50%       { box-shadow: 0 0 0 18px rgba(255,215,0,0); }
  }
  @keyframes govFadeIn {
    from { opacity: 0; transform: translateY(24px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes govSpin {
    from { transform: rotate(0deg); }
    to   { transform: rotate(360deg); }
  }
  .gov-card   { animation: govFadeIn 0.55s cubic-bezier(0.22,1,0.36,1) both; }
  .gov-shake  { animation: govShake 0.45s ease both; }
  .gov-pulse  { animation: govPulse 2s infinite; }
`;

// =====================================================================
// LAYAR KUNCI PIN
// =====================================================================
function PinLockScreen({ onUnlock }) {
  const [pin, setPin]       = useState('');
  const [error, setError]   = useState('');
  const [shake, setShake]   = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      if (pin === GOVERNOR_PIN) {
        sessionStorage.setItem(SESSION_KEY, "1");
        onUnlock();
      } else {
        setError("PIN salah. Akses ditolak.");
        setPin('');
        setShake(true);
        setTimeout(() => setShake(false), 500);
      }
      setLoading(false);
    }, 350); // slight delay for UX
  };

  return (
    <div style={{
      background: 'radial-gradient(ellipse at center, #0d0d0d 0%, #000 70%)',
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: "'Segoe UI', system-ui, sans-serif",
      padding: '20px',
    }}>
      {/* Subtle gold grid overlay */}
      <div style={{
        position: 'fixed', inset: 0, pointerEvents: 'none',
        backgroundImage: 'linear-gradient(rgba(255,215,0,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,215,0,0.03) 1px, transparent 1px)',
        backgroundSize: '60px 60px',
      }} />

      <div
        className={`gov-card${shake ? ' gov-shake' : ''}`}
        style={{
          width: '100%',
          maxWidth: '400px',
          background: 'rgba(10,10,10,0.95)',
          border: '1px solid rgba(255,215,0,0.25)',
          borderRadius: '28px',
          padding: '48px 40px 44px',
          backdropFilter: 'blur(20px)',
          boxShadow: '0 32px 80px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,215,0,0.08)',
          textAlign: 'center',
          position: 'relative',
        }}
      >
        {/* Lock icon with pulse */}
        <div
          className="gov-pulse"
          style={{
            width: '72px', height: '72px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #1a1400, #332800)',
            border: '2px solid rgba(255,215,0,0.5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 28px',
          }}
        >
          <Lock size={32} color="#FFD700" strokeWidth={2} />
        </div>

        {/* Title */}
        <h1 style={{
          color: '#FFD700',
          fontSize: '26px',
          fontWeight: '900',
          fontStyle: 'italic',
          letterSpacing: '3px',
          margin: '0 0 6px',
        }}>
          GOVERNOR HUB
        </h1>
        <p style={{ color: '#555', fontSize: '12px', margin: '0 0 36px', letterSpacing: '1px' }}>
          AKSES TERBATAS — MASUKKAN PIN GOVERNOR
        </p>

        {/* PIN Form */}
        <form onSubmit={handleSubmit} autoComplete="off">
          <input
            type="password"
            value={pin}
            onChange={e => { setPin(e.target.value); setError(''); }}
            placeholder="● ● ● ● ● ● ● ●"
            maxLength={20}
            required
            style={{
              width: '100%',
              padding: '16px 20px',
              background: 'rgba(255,255,255,0.04)',
              border: `1px solid ${error ? 'rgba(255,60,60,0.6)' : 'rgba(255,215,0,0.2)'}`,
              borderRadius: '14px',
              color: '#FFD700',
              fontSize: '18px',
              letterSpacing: '4px',
              textAlign: 'center',
              outline: 'none',
              boxSizing: 'border-box',
              transition: 'border-color 0.2s',
            }}
            onFocus={e => { if (!error) e.target.style.borderColor = 'rgba(255,215,0,0.6)'; }}
            onBlur={e => { if (!error) e.target.style.borderColor = 'rgba(255,215,0,0.2)'; }}
          />

          {/* Error message */}
          {error && (
            <p style={{
              color: '#ff4444',
              fontSize: '12px',
              margin: '10px 0 0',
              letterSpacing: '0.5px',
            }}>
              ⚠ {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || pin.length === 0}
            style={{
              marginTop: '24px',
              width: '100%',
              padding: '16px',
              background: loading || pin.length === 0
                ? 'rgba(255,215,0,0.15)'
                : 'linear-gradient(135deg, #FFD700, #e6b800)',
              border: 'none',
              borderRadius: '14px',
              color: loading || pin.length === 0 ? 'rgba(255,215,0,0.4)' : '#000',
              fontWeight: '900',
              fontSize: '13px',
              letterSpacing: '3px',
              cursor: loading || pin.length === 0 ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
            }}
          >
            <ShieldCheck size={16} />
            {loading ? 'MEMVERIFIKASI...' : 'UNLOCK GOVERNOR HUB'}
          </button>
        </form>

        {/* Footer */}
        <p style={{ color: '#2a2a2a', fontSize: '10px', marginTop: '28px', letterSpacing: '1px' }}>
          SISTEM INTERNAL — DILARANG AKSES TANPA OTORISASI
        </p>
      </div>
    </div>
  );
}

// =====================================================================
// KOMPONEN UTAMA
// =====================================================================
export default function PartnerMonitor() {
  const [partners, setPartners]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [isUnlocked, setIsUnlocked] = useState(false);

  // Cek sessionStorage saat mount — jika sudah unlock di sesi ini, langsung masuk
  useEffect(() => {
    if (sessionStorage.getItem(SESSION_KEY) === "1") {
      setIsUnlocked(true);
    }
  }, []);

  const loadData = async () => {
    setLoading(true);
    const { data } = await supabase.from('businesses').select('*');
    setPartners(data || []);
    setLoading(false);
  };

  useEffect(() => {
    if (isUnlocked) loadData();
  }, [isUnlocked]);

  const handleDelete = async (id, slug) => {
    const pwd = prompt(`Masukkan password governor untuk menghapus permanen studio /${slug}`);
    if (pwd === GOVERNOR_PIN) {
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

  // === Inject CSS animations sekali saja ===
  useEffect(() => {
    if (document.getElementById('gov-hub-styles')) return;
    const tag = document.createElement('style');
    tag.id = 'gov-hub-styles';
    tag.textContent = STYLES;
    document.head.appendChild(tag);
  }, []);

  // === LAYAR KUNCI — tampil jika belum di-unlock ===
  if (!isUnlocked) {
    return <PinLockScreen onUnlock={() => setIsUnlocked(true)} />;
  }

  // === KONTEN UTAMA (sama seperti sebelumnya) ===
  return (
    <div style={{ background: '#000', minHeight: '100vh', padding: '30px', color: 'white', fontFamily: 'sans-serif' }}>
      <header style={{ textAlign: 'center', marginBottom: '40px' }}>
        <h1 style={{ color: '#FFD700', fontSize: '38px', fontStyle: 'italic', fontWeight: '900', margin: 0 }}>GOVERNOR HUB</h1>
        <button onClick={loadData} style={{ marginTop: '15px', background: 'transparent', border: '1px solid #FFD700', color: '#FFD700', padding: '10px 20px', borderRadius: '20px', fontWeight: 'bold', cursor: 'pointer' }}>
          REFRESH DATABASE
        </button>
      </header>

      <div style={{ maxWidth: '700px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {loading && <p style={{ textAlign: 'center', color: '#555' }}>Memuat data...</p>}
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