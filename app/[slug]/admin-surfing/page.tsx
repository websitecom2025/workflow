"use client";
import React, { useState, useEffect } from "react";
import { supabase } from "../../../lib/supabase";
import { Award, Compass, RefreshCw, Calendar, ClipboardList, CheckSquare, Plus, Waves, ShieldAlert, Sparkles } from "lucide-react";

interface AdminSurfingPageProps {
  params: { slug: string };
  settings: any;
}

export default function AdminSurfingPage({ params, settings }: AdminSurfingPageProps) {
  const [reservations, setReservations] = useState<any[]>([]);
  const [instructors, setInstructors] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const { data: res } = await supabase
        .from("industrial_reservations")
        .select("*")
        .eq("business_slug", params.slug)
        .order("created_at", { ascending: false });

      const { data: inst } = await supabase
        .from("kapsters")
        .select("*")
        .eq("business_slug", params.slug);

      if (res) setReservations(res);
      if (inst) setInstructors(inst);
    } catch (_) {}
    setLoading(false);
  };

  useEffect(() => {
    loadAllData();
  }, [params.slug]);

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      const { error } = await supabase.from("industrial_reservations").update({ status }).eq("id", id);
      if (error) throw error;
      loadAllData();
    } catch (err: any) {
      alert("Gagal update status: " + err.message);
    }
  };

  return (
    <div className="bg-slate-950 text-slate-100 min-h-screen p-6 font-sans">
      <header className="flex justify-between items-center border-b border-slate-800 pb-4 mb-6">
        <div>
          <h2 className="text-2xl font-black uppercase text-cyan-400 tracking-tight flex items-center gap-2">
            <Waves /> SURFING ADMIN PORTAL
          </h2>
          <p className="text-slate-400 text-xs mt-1">Beach Management Hub: {settings?.studio_name || "Surfing Camp"}</p>
        </div>
        <button onClick={loadAllData} className="bg-slate-900 border border-slate-800 p-2.5 rounded-xl hover:bg-slate-800 transition-all">
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
        </button>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '30px' }}>
        {/* Active Coaching & Rental Bookings */}
        <div style={{ background: '#07161b', padding: '25px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.05)' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 900, color: '#00ff88', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ClipboardList size={18} /> JADWAL RESERVASI PAPAN & LES SURFING
          </h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', minWidth: '800px', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ color: '#00ff88', borderBottom: '2px solid rgba(0,255,136,0.3)' }}>
                  <th style={{ padding: '12px' }}>PELANGGAN</th>
                  <th style={{ padding: '12px' }}>DETAIL SESI / PAPAN</th>
                  <th style={{ padding: '12px' }}>TANGGAL / WAKTU</th>
                  <th style={{ padding: '12px' }}>HARGA</th>
                  <th style={{ padding: '12px' }}>STATUS</th>
                  <th style={{ padding: '12px' }}>AKSI</th>
                </tr>
              </thead>
              <tbody>
                {reservations.map((r) => (
                  <tr key={r.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '12px' }}>
                      <span style={{ fontWeight: 'bold' }}>{r.customer_name}</span>
                      <div style={{ fontSize: '11px', color: '#888' }}>{r.customer_whatsapp}</div>
                    </td>
                    <td style={{ padding: '12px' }}>{r.service_name}</td>
                    <td style={{ padding: '12px' }}>{r.booking_date} pada {r.booking_time}</td>
                    <td style={{ padding: '12px', color: '#00ff88', fontWeight: 'bold' }}>Rp {r.total_price.toLocaleString()}</td>
                    <td style={{ padding: '12px' }}>
                      <span style={{ background: r.status === 'COMPLETED' ? '#003300' : '#221100', color: r.status === 'COMPLETED' ? '#00ff88' : '#ffaa00', padding: '4px 10px', borderRadius: '10px', fontSize: '10px', fontWeight: 'bold' }}>
                        {r.status}
                      </span>
                    </td>
                    <td style={{ padding: '12px' }}>
                      {r.status === 'PENDING' && (
                        <button onClick={() => handleUpdateStatus(r.id, 'COMPLETED')} style={{ background: '#00ff88', color: 'black', border: 'none', padding: '5px 10px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '11px' }}>
                          Selesai & Lunas
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {reservations.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ padding: '20px', textAlign: 'center', color: '#666' }}>Belum ada reservasi surfing hari ini.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
