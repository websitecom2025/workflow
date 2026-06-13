'use client';
import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import Image from 'next/image';

const SERVICES_FILTER = ['Semua', 'Barbershop', 'Grooming', 'Haircut', 'Coloring', 'Academy'];
const CITY_ALL = 'Semua Kota';

export default function MarketplacePage() {
  const [studios, setStudios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterService, setFilterService] = useState('Semua');
  const [filterCity, setFilterCity] = useState(CITY_ALL);
  const [cities, setCities] = useState([CITY_ALL]);

  useEffect(() => {
    const loadStudios = async () => {
      try {
        const { data, error } = await supabase
          .from('platform_tenants')
          .select('business_slug, business_name, business_category, business_city, logo_url, cover_url, tagline, status, whatsapp')
          .eq('status', 'ACTIVE')
          .order('created_at', { ascending: false });

        if (error) throw error;
        setStudios(data || []);

        // Build city list
        const uniqueCities = [CITY_ALL, ...new Set((data || []).map(s => s.business_city).filter(Boolean))];
        setCities(uniqueCities);
      } catch (err) {
        console.error('[MARKETPLACE] Load error:', err.message);
      } finally {
        setLoading(false);
      }
    };
    loadStudios();
  }, []);

  const filtered = studios.filter(s => {
    const matchSearch = !search || (s.business_name || '').toLowerCase().includes(search.toLowerCase());
    const matchService = filterService === 'Semua' || (s.business_category || '').toLowerCase().includes(filterService.toLowerCase());
    const matchCity = filterCity === CITY_ALL || s.business_city === filterCity;
    return matchSearch && matchService && matchCity;
  });

  return (
    <>
      <style>{`
        * { box-sizing: border-box; }
        body { background: #050505; color: white; font-family: 'Inter', sans-serif; margin: 0; }
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&display=swap');
        .hero-gradient { background: linear-gradient(135deg, #0a0a0a 0%, #111 40%, #1a1200 100%); }
        .card-hover { transition: transform 0.25s cubic-bezier(.4,0,.2,1), box-shadow 0.25s; }
        .card-hover:hover { transform: translateY(-6px); box-shadow: 0 20px 60px rgba(255,215,0,0.15); }
        .filter-btn { background: transparent; border: 1px solid #333; color: #aaa; padding: 8px 18px; border-radius: 30px; cursor: pointer; font-size: 12px; font-weight: bold; transition: 0.2s; }
        .filter-btn.active { background: #FFD700; color: black; border-color: #FFD700; }
        .filter-btn:hover:not(.active) { border-color: #FFD700; color: #FFD700; }
        .search-input { background: rgba(255,255,255,0.05); border: 1px solid #333; color: white; padding: 14px 20px; border-radius: 15px; font-size: 14px; width: 100%; outline: none; transition: 0.2s; }
        .search-input:focus { border-color: #FFD700; box-shadow: 0 0 0 3px rgba(255,215,0,0.1); }
        .studio-card { background: #0f0f0f; border: 1px solid #1a1a1a; border-radius: 24px; overflow: hidden; cursor: pointer; display: flex; flex-direction: column; }
        .badge-active { background: #003300; color: #00ff88; border: 1px solid #00ff88; padding: 3px 10px; border-radius: 20px; font-size: 9px; font-weight: bold; display: inline-block; }
        .no-result { text-align: center; padding: 80px 20px; color: #555; }
        @media (max-width: 600px) { .grid-studios { grid-template-columns: 1fr !important; } }
      `}</style>

      {/* HEADER */}
      <div style={{ background: '#050505', borderBottom: '1px solid #1a1a1a', padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, zIndex: 100, backdropFilter: 'blur(20px)' }}>
        <div>
          <span style={{ fontWeight: '900', fontSize: '18px', color: '#FFD700', letterSpacing: '1px' }}>✦ FLOWRA</span>
          <span style={{ color: '#555', fontSize: '12px', marginLeft: '8px' }}>Studio Discovery</span>
        </div>
        <a href="/" style={{ color: '#FFD700', fontSize: '12px', textDecoration: 'none', border: '1px solid #FFD700', padding: '6px 14px', borderRadius: '20px' }}>
          Platform Kami →
        </a>
      </div>

      {/* HERO */}
      <div className="hero-gradient" style={{ padding: '60px 24px 50px', textAlign: 'center' }}>
        <div style={{ maxWidth: '700px', margin: '0 auto' }}>
          <span style={{ background: 'rgba(255,215,0,0.1)', border: '1px solid rgba(255,215,0,0.3)', color: '#FFD700', padding: '6px 16px', borderRadius: '20px', fontSize: '11px', fontWeight: 'bold', letterSpacing: '2px' }}>
            ✦ TEMUKAN STUDIO TERBAIK
          </span>
          <h1 style={{ fontSize: 'clamp(28px, 6vw, 52px)', fontWeight: '900', margin: '20px 0 10px', lineHeight: 1.1 }}>
            Book Kapster Favorit<br /><span style={{ color: '#FFD700' }}>Kapan Saja, Di Mana Saja</span>
          </h1>
          <p style={{ color: '#777', fontSize: '14px', marginBottom: '35px', lineHeight: 1.6 }}>
            Platform booking barbershop & grooming studio terpercaya.<br />
            Pilih kapster, pilih waktu, bayar — selesai dalam 60 detik.
          </p>

          {/* SEARCH BAR */}
          <div style={{ position: 'relative', maxWidth: '500px', margin: '0 auto' }}>
            <span style={{ position: 'absolute', left: '18px', top: '50%', transform: 'translateY(-50%)', fontSize: '18px' }}>🔍</span>
            <input
              className="search-input"
              style={{ paddingLeft: '48px' }}
              placeholder="Cari nama studio atau kota..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* FILTERS */}
      <div style={{ background: '#050505', borderBottom: '1px solid #111', padding: '16px 24px' }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto', display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ color: '#555', fontSize: '11px', fontWeight: 'bold', marginRight: '4px' }}>KATEGORI:</span>
          {SERVICES_FILTER.map(s => (
            <button key={s} className={`filter-btn ${filterService === s ? 'active' : ''}`} onClick={() => setFilterService(s)}>
              {s}
            </button>
          ))}
          <span style={{ color: '#555', fontSize: '11px', fontWeight: 'bold', marginLeft: '12px' }}>KOTA:</span>
          <select
            style={{ background: '#111', border: '1px solid #333', color: 'white', padding: '8px 14px', borderRadius: '20px', fontSize: '12px', cursor: 'pointer', outline: 'none' }}
            value={filterCity}
            onChange={e => setFilterCity(e.target.value)}
          >
            {cities.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      {/* STUDIO GRID */}
      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '40px 24px 80px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '80px', color: '#FFD700' }}>
            <div style={{ fontSize: '32px', marginBottom: '16px' }}>✦</div>
            <p style={{ color: '#555' }}>Memuat studio partner...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="no-result">
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>✂️</div>
            <h3 style={{ color: '#333', marginBottom: '8px' }}>Tidak ada studio ditemukan</h3>
            <p style={{ fontSize: '13px' }}>Coba ubah filter atau kata kunci pencarian Anda.</p>
          </div>
        ) : (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h2 style={{ margin: 0, fontSize: '14px', color: '#555' }}>
                <span style={{ color: '#FFD700', fontWeight: '900', fontSize: '18px' }}>{filtered.length}</span> Studio Aktif Ditemukan
              </h2>
            </div>
            <div className="grid-studios" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
              {filtered.map(studio => (
                <div
                  key={studio.business_slug}
                  className="studio-card card-hover"
                  onClick={() => window.open(`/${studio.business_slug}`, '_blank')}
                >
                  {/* COVER IMAGE */}
                  <div style={{ position: 'relative', width: '100%', height: '160px', background: '#111', overflow: 'hidden' }}>
                    {studio.cover_url ? (
                      <Image src={studio.cover_url} alt={studio.business_name} fill style={{ objectFit: 'cover' }} sizes="400px" />
                    ) : (
                      <div style={{ height: '100%', background: 'linear-gradient(135deg, #111 0%, #1a1200 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <span style={{ fontSize: '40px', opacity: 0.3 }}>✂️</span>
                      </div>
                    )}
                    {/* Logo overlay */}
                    {studio.logo_url && (
                      <div style={{ position: 'absolute', bottom: '-24px', left: '20px', width: '48px', height: '48px', borderRadius: '12px', overflow: 'hidden', border: '2px solid #111', background: '#000' }}>
                        <Image src={studio.logo_url} alt="logo" fill style={{ objectFit: 'cover' }} sizes="48px" />
                      </div>
                    )}
                  </div>

                  {/* CONTENT */}
                  <div style={{ padding: studio.logo_url ? '36px 20px 20px' : '20px', flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                      <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '900', color: 'white', lineHeight: 1.2 }}>
                        {studio.business_name || studio.business_slug}
                      </h3>
                      <span className="badge-active">● AKTIF</span>
                    </div>

                    {studio.tagline && (
                      <p style={{ margin: 0, fontSize: '12px', color: '#666', lineHeight: 1.4, fontStyle: 'italic' }}>
                        "{studio.tagline}"
                      </p>
                    )}

                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '4px' }}>
                      {studio.business_category && (
                        <span style={{ background: 'rgba(255,215,0,0.1)', color: '#FFD700', border: '1px solid rgba(255,215,0,0.2)', padding: '3px 10px', borderRadius: '20px', fontSize: '10px', fontWeight: 'bold' }}>
                          {studio.business_category}
                        </span>
                      )}
                      {studio.business_city && (
                        <span style={{ background: 'rgba(255,255,255,0.05)', color: '#888', border: '1px solid #222', padding: '3px 10px', borderRadius: '20px', fontSize: '10px' }}>
                          📍 {studio.business_city}
                        </span>
                      )}
                    </div>

                    {/* CTA */}
                    <button
                      style={{ marginTop: 'auto', paddingTop: '12px', background: 'linear-gradient(135deg, #FFD700, #FFA500)', color: 'black', border: 'none', padding: '12px', borderRadius: '12px', fontWeight: '900', fontSize: '13px', cursor: 'pointer', letterSpacing: '0.5px', width: '100%' }}
                      onClick={e => { e.stopPropagation(); window.open(`/${studio.business_slug}`, '_blank'); }}
                    >
                      ✦ BOOKING SEKARANG →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* FOOTER */}
      <div style={{ background: '#000', borderTop: '1px solid #111', padding: '40px 24px', textAlign: 'center' }}>
        <p style={{ color: '#FFD700', fontWeight: '900', fontSize: '16px', margin: '0 0 8px' }}>✦ FLOWRA STUDIO PLATFORM</p>
        <p style={{ color: '#444', fontSize: '12px', margin: 0 }}>Enterprise Barbershop & Grooming SaaS Solution</p>
      </div>
    </>
  );
}
