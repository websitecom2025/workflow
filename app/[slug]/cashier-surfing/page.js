"use client";
import React, { useState, useEffect } from 'react';
import { supabase } from '../../../lib/supabase';
import { Waves, User, Calendar, CreditCard, RefreshCw, PlusCircle, Trash2, CheckCircle2, ShieldAlert } from 'lucide-react';

export default function CashierSurfingPage({ params }) {
  const [rentals, setRentals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showCheckout, setShowCheckout] = useState(null);
  const [checkoutData, setCheckoutData] = useState({ paymentMethod: 'CASH', receivedAmount: 0 });

  const loadRentals = async () => {
    setLoading(true);
    try {
      const { data } = await supabase
        .from('industrial_reservations')
        .select('*')
        .eq('business_slug', params.slug)
        .order('created_at', { ascending: false });

      if (data) setRentals(data.filter(r => r.service_name.includes("Rental")));
    } catch (_) {}
    setLoading(false);
  };

  useEffect(() => {
    loadRentals();
  }, [params.slug]);

  const handleCheckoutComplete = async () => {
    if (!showCheckout) return;
    try {
      const { error } = await supabase
        .from('industrial_reservations')
        .update({ status: 'COMPLETED', payment_method: checkoutData.paymentMethod })
        .eq('id', showCheckout.id);

      if (error) throw error;
      alert("Checkout Selesai!");
      setShowCheckout(null);
      loadRentals();
    } catch (err) {
      alert("Gagal menyelesaikan checkout: " + err.message);
    }
  };

  return (
    <div style={{ background: '#02090c', color: 'white', minHeight: '100vh', fontFamily: "'Outfit', 'Inter', sans-serif", padding: '30px' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '20px', marginBottom: '35px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 900, display: 'flex', alignItems: 'center', gap: '10px', color: '#00e1d9' }}>
            <Waves /> SURFING CASHIER POS
          </h1>
          <p style={{ color: '#5e7e8c', fontSize: '12px', margin: '5px 0 0' }}>Pantai & Rental Management Console: {params.slug}</p>
        </div>
        <button onClick={loadRentals} style={{ background: '#0b161b', border: '1px solid rgba(255,255,255,0.08)', padding: '12px', borderRadius: '12px', color: 'white', cursor: 'pointer' }}>
          <RefreshCw className={loading ? "animate-spin" : ""} size={16} />
        </button>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '25px' }}>
        {/* Active Rentals Grid */}
        <div style={{ background: '#0b161b', borderRadius: '24px', border: '1px solid rgba(255,255,255,0.05)', padding: '25px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#00e1d9', marginBottom: '20px' }}>AKTIF RENTAL & LES</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
            {rentals.map((r) => (
              <div key={r.id} style={{ background: '#030c10', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '20px', padding: '20px', position: 'relative' }}>
                <span style={{ position: 'absolute', top: '20px', right: '20px', background: r.status === 'COMPLETED' ? '#003300' : '#2d1e00', color: r.status === 'COMPLETED' ? '#00ff88' : '#ffaa00', padding: '4px 10px', borderRadius: '8px', fontSize: '10px', fontWeight: 'bold' }}>
                  {r.status}
                </span>
                <h3 style={{ fontSize: '16px', fontWeight: 800, margin: '0 0 5px', color: '#fff' }}>{r.customer_name}</h3>
                <p style={{ color: '#5e7e8c', fontSize: '12px', margin: '0 0 15px' }}>WA: {r.customer_whatsapp}</p>
                <div style={{ borderTop: '1px dashed rgba(255,255,255,0.08)', paddingTop: '15px', marginTop: '15px' }}>
                  <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#00e1d9', marginBottom: '10px' }}>{r.service_name}</div>
                  <div style={{ fontSize: '11px', color: '#888' }}>Rencana Kembali: {r.booking_date} {r.booking_time}</div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px' }}>
                  <div style={{ fontSize: '16px', fontWeight: '900', color: '#00ff88' }}>Rp {r.total_price.toLocaleString()}</div>
                  {r.status === 'PENDING' && (
                    <button onClick={() => setShowCheckout(r)} style={{ background: '#00e1d9', color: 'black', border: 'none', padding: '10px 20px', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer', fontSize: '12px' }}>
                      Bayar / Kembali
                    </button>
                  )}
                </div>
              </div>
            ))}
            {rentals.length === 0 && (
              <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '40px', color: '#5e7e8c' }}>Belum ada rental papan selancar aktif saat ini.</div>
            )}
          </div>
        </div>
      </div>

      {/* Checkout Modal */}
      {showCheckout && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(8px)' }}>
          <div style={{ background: '#0b161b', borderRadius: '24px', border: '1px solid #00e1d9', padding: '30px', width: '100%', maxWidth: '450px' }}>
            <h3 style={{ fontSize: '20px', fontWeight: 900, marginBottom: '20px', color: '#00e1d9' }}>CHECKOUT RENTAL PAPAN</h3>
            <div style={{ background: '#030c10', padding: '20px', borderRadius: '15px', marginBottom: '20px' }}>
              <div style={{ fontSize: '11px', color: '#5e7e8c', marginBottom: '5px' }}>CUSTOMER</div>
              <div style={{ fontSize: '16px', fontWeight: 'bold' }}>{showCheckout.customer_name}</div>
              <div style={{ fontSize: '12px', color: '#888', marginTop: '2px' }}>{showCheckout.service_name}</div>
              <div style={{ borderTop: '1px dashed rgba(255,255,255,0.08)', marginTop: '15px', paddingTop: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '12px', color: '#aaa' }}>TOTAL TAGIHAN</span>
                <span style={{ fontSize: '20px', fontWeight: '900', color: '#00ff88' }}>Rp {showCheckout.total_price.toLocaleString()}</span>
              </div>
            </div>
            <div style={{ marginBottom: '25px' }}>
              <label style={{ fontSize: '11px', color: '#5e7e8c', display: 'block', marginBottom: '5px' }}>METODE PEMBAYARAN</label>
              <select style={{ background: '#030c10', border: '1px solid rgba(255,255,255,0.08)', padding: '12px', borderRadius: '10px', color: 'white', width: '100%', outline: 'none' }} value={checkoutData.paymentMethod} onChange={e => setCheckoutData({ ...checkoutData, paymentMethod: e.target.value })}>
                <option value="CASH">Tunai (Cash)</option>
                <option value="QRIS">QRIS ShopeePay/GOPAY</option>
                <option value="TRANSFER">Transfer Bank</option>
              </select>
            </div>
            <div style={{ display: 'flex', gap: '15px' }}>
              <button onClick={handleCheckoutComplete} style={{ flex: 1, background: '#00ff88', color: 'black', border: 'none', padding: '15px', borderRadius: '15px', fontWeight: '900', cursor: 'pointer' }}>KONFIRMASI BAYAR</button>
              <button onClick={() => setShowCheckout(null)} style={{ background: 'transparent', border: '1px solid #ff4444', color: '#ff4444', padding: '15px', borderRadius: '15px', cursor: 'pointer', fontWeight: 'bold' }}>BATAL</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
