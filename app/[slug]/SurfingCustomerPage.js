"use client";
import React, { useState } from 'react';
import { Calendar, Clock, SurfBoard, Users, ChevronRight, CheckCircle2, Shield, Sparkles, MessageCircle } from 'lucide-react';

export default function SurfingCustomerPage({ data, params, handleOmniAction, platformStatus, platformMsg, hiddenMenus, loadAll }) {
  const [selectedBoard, setSelectedBoard] = useState("Shortboard 6'0");
  const [selectedGuide, setSelectedGuide] = useState(data.kapsters[0]?.id || "");
  const [bookingDate, setBookingDate] = useState("");
  const [bookingTime, setBookingTime] = useState("08:00");
  const [rentalHours, setRentalHours] = useState(2);
  const [needCoach, setNeedCoach] = useState(false);
  const [loading, setLoading] = useState(false);
  const [booked, setBooked] = useState(false);

  const pColor = data.prefs?.primary_color || '#00e1d9'; // tropical teal
  const cBg = data.prefs?.card_bg_color || '#0b161b'; // dark slate ocean
  const tColor = data.prefs?.text_color || '#ffffff';
  const stColor = data.prefs?.subtext_color || '#7e9aa6';

  const boards = [
    { name: "Performance Shortboard 6'0", desc: "Designed for intermediate to advanced surfers", price: 150000 },
    { name: "Classic Longboard 9'2", desc: "Stable and perfect for beginners to catch easy waves", price: 200000 },
    { name: "Soft Top Funboard 8'0", desc: "High buoyancy and extra safety for first-timers", price: 120000 },
    { name: "Stand-Up Paddleboard (SUP)", desc: "Includes paddle, great for calm waters", price: 250000 }
  ];

  const handleBooking = async (e) => {
    e.preventDefault();
    if (!bookingDate) return alert("Pilih tanggal booking!");
    setLoading(true);
    try {
      const selectedB = boards.find(b => b.name === selectedBoard);
      const price = (selectedB?.price || 150000) * rentalHours + (needCoach ? 200000 : 0);
      
      const { error } = await supabase.from('industrial_reservations').insert([{
        business_slug: params.slug,
        customer_name: e.target.name.value,
        customer_whatsapp: e.target.wa.value,
        service_name: `Rental: ${selectedBoard} (${rentalHours} Jam) ${needCoach ? "+ Guide" : ""}`,
        kapster_id: needCoach ? selectedGuide : null,
        booking_date: bookingDate,
        booking_time: bookingTime,
        payment_method: "CASH",
        total_price: price,
        status: "PENDING"
      }]);

      if (error) throw error;
      setBooked(true);
      if (loadAll) loadAll();
    } catch (err) {
      alert("Booking Gagal: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ background: '#020b0e', color: tColor, minHeight: '100vh', fontFamily: "'Outfit', 'Inter', sans-serif" }}>
      {/* Hero Section */}
      <div style={{ position: 'relative', overflow: 'hidden', padding: '80px 20px', textAlign: 'center', background: 'radial-gradient(circle at top, #062b35 0%, #020b0e 70%)' }}>
        <div style={{ position: 'absolute', top: '10%', left: '50%', transform: 'translateX(-50%)', width: '300px', height: '300px', background: pColor, filter: 'blur(150px)', opacity: 0.15, borderRadius: '50%', pointerEvents: 'none' }} />
        <h1 style={{ fontSize: '3.5rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '-1px', margin: '0 0 10px', color: '#fff' }}>
          Ride the <span style={{ color: pColor }}>Perfect Wave</span>
        </h1>
        <p style={{ color: stColor, fontSize: '1.1rem', maxWidth: '600px', margin: '0 auto 30px' }}>
          Sewa papan selancar premium dan pesan instruktur berpengalaman langsung dari pantai terbaik.
        </p>
      </div>

      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 20px 80px', display: 'grid', gridTemplateColumns: '1fr', gap: '30px' }}>
        {booked ? (
          <div style={{ background: cBg, borderRadius: '30px', border: `1px solid ${pColor}`, padding: '40px', textAlign: 'center', maxWidth: '500px', margin: '0 auto' }}>
            <CheckCircle2 size={60} color={pColor} style={{ margin: '0 auto 20px' }} />
            <h2 style={{ fontSize: '24px', fontWeight: 900, marginBottom: '10px' }}>RESERVASI BERHASIL!</h2>
            <p style={{ color: stColor, fontSize: '14px', marginBottom: '30px' }}>Pesanan Anda telah kami terima. Silakan konfirmasi pembayaran di loket pantai kami saat pengambilan papan.</p>
            <button onClick={() => setBooked(false)} style={{ background: pColor, color: 'black', border: 'none', padding: '15px 30px', borderRadius: '50px', fontWeight: 'bold', cursor: 'pointer' }}>Pesan Lagi</button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '30px' }}>
            {/* Catalog */}
            <div style={{ background: cBg, borderRadius: '30px', border: '1px solid rgba(255,255,255,0.05)', padding: '30px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: 900, marginBottom: '20px', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Sparkles size={20} color={pColor} /> PILIH PAPAN SELANCAR
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
                {boards.map((b) => (
                  <div key={b.name} onClick={() => setSelectedBoard(b.name)} style={{ background: selectedBoard === b.name ? 'rgba(0, 225, 217, 0.05)' : 'rgba(0,0,0,0.2)', border: `2px solid ${selectedBoard === b.name ? pColor : 'rgba(255,255,255,0.05)'}`, borderRadius: '20px', padding: '20px', cursor: 'pointer', transition: '0.2s' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: 800, margin: '0 0 5px' }}>{b.name}</h3>
                    <p style={{ color: stColor, fontSize: '12px', margin: '0 0 15px' }}>{b.desc}</p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '14px', fontWeight: '900', color: pColor }}>Rp {b.price.toLocaleString()}/Jam</span>
                      <span style={{ fontSize: '11px', background: selectedBoard === b.name ? pColor : '#111', color: selectedBoard === b.name ? 'black' : '#888', padding: '4px 10px', borderRadius: '10px', fontWeight: 'bold' }}>
                        {selectedBoard === b.name ? 'SELECTED' : 'SELECT'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleBooking} style={{ background: cBg, borderRadius: '30px', border: '1px solid rgba(255,255,255,0.05)', padding: '30px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: 900, marginBottom: '20px', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Calendar size={20} color={pColor} /> FORM RESERVASI SEWA & LES
              </h2>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px', marginBottom: '20px' }}>
                <input className="input-surf" required name="name" placeholder="Nama Lengkap Anda" />
                <input className="input-surf" required name="wa" placeholder="No. WhatsApp (Aktif)" />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '15px', marginBottom: '20px' }}>
                <div>
                  <label style={{ fontSize: '11px', color: stColor, display: 'block', marginBottom: '5px' }}>TANGGAL</label>
                  <input className="input-surf" required type="date" value={bookingDate} onChange={e => setBookingDate(e.target.value)} />
                </div>
                <div>
                  <label style={{ fontSize: '11px', color: stColor, display: 'block', marginBottom: '5px' }}>JAM</label>
                  <input className="input-surf" required type="time" value={bookingTime} onChange={e => setBookingTime(e.target.value)} />
                </div>
                <div>
                  <label style={{ fontSize: '11px', color: stColor, display: 'block', marginBottom: '5px' }}>DURASI SEWA (JAM)</label>
                  <select className="input-surf" value={rentalHours} onChange={e => setRentalHours(Number(e.target.value))}>
                    {[1, 2, 3, 4, 6, 8].map(h => <option key={h} value={h}>{h} Jam</option>)}
                  </select>
                </div>
              </div>

              <div style={{ background: 'rgba(0,0,0,0.2)', padding: '20px', borderRadius: '20px', marginBottom: '30px', border: '1px solid rgba(255,255,255,0.02)' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                  <input type="checkbox" checked={needCoach} onChange={e => setNeedCoach(e.target.checked)} style={{ width: '18px', height: '18px', accentColor: pColor }} />
                  <div>
                    <span style={{ fontSize: '14px', fontWeight: 'bold' }}>Butuh Instruktur Berselancar?</span>
                    <p style={{ color: stColor, fontSize: '11px', margin: 0 }}>Tambahkan instruktur surf guide pribadi (+Rp 200.000 / sesi)</p>
                  </div>
                </label>
                
                {needCoach && data.kapsters.length > 0 && (
                  <div style={{ marginTop: '15px' }}>
                    <label style={{ fontSize: '11px', color: stColor, display: 'block', marginBottom: '5px' }}>PILIH INSTRUKTUR</label>
                    <select className="input-surf" value={selectedGuide} onChange={e => setSelectedGuide(e.target.value)}>
                      {data.kapsters.map(k => (
                        <option key={k.id} value={k.id}>{k.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <button type="submit" disabled={loading} style={{ background: pColor, color: 'black', width: '100%', padding: '18px', borderRadius: '50px', fontWeight: '900', fontSize: '15px', textTransform: 'uppercase', border: 'none', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px' }}>
                {loading ? <Loader2 size={18} className="animate-spin" /> : "PROSES RESERVASI SEKARANG"}
              </button>
            </form>
          </div>
        )}
      </div>

      <style>{`
        .input-surf {
          background: rgba(0,0,0,0.4);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 12px;
          padding: 12px 15px;
          color: white;
          width: 100%;
          outline: none;
          font-family: inherit;
        }
        .input-surf:focus {
          border-color: ${pColor};
        }
      `}</style>
    </div>
  );
}
