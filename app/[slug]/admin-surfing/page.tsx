"use client";
import React, { useState, useEffect } from "react";
import { supabase } from "../../../lib/supabase";
import { Waves, RefreshCw, Calendar, ClipboardList, Plus, Trash2, Edit, Award, Info, Sparkles } from "lucide-react";

interface AdminSurfingPageProps {
  params: { slug: string };
  settings: any;
}

export default function AdminSurfingPage({ params, settings }: AdminSurfingPageProps) {
  const [reservations, setReservations] = useState<any[]>([]);
  const [coaches, setCoaches] = useState<any[]>([]);
  const [boards, setBoards] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Form states
  const [newReservation, setNewReservation] = useState({
    customerName: "",
    customerWhatsapp: "",
    boardName: "Performance Shortboard 6'0",
    bookingDate: "",
    bookingTime: "08:00",
    needCoach: false,
    coachId: "",
    hours: 2
  });

  const [newBoard, setNewBoard] = useState({
    name: "",
    price: 150000,
    stock: 5
  });

  const [editingBoard, setEditingBoard] = useState<any | null>(null);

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

      const { data: prod } = await supabase
        .from("products_store")
        .select("*")
        .eq("business_slug", params.slug)
        .eq("category", "Surfboards");

      if (res) setReservations(res);
      if (prod) setBoards(prod);
      if (inst) {
        const filtered = inst.filter(i => {
          const role = i.service_commissions?.__role || "";
          return role.toLowerCase().includes("coach") || role.toLowerCase().includes("guide");
        });
        setCoaches(filtered);
      }
    } catch (_) {}
    setLoading(false);
  };

  useEffect(() => {
    loadAllData();
  }, [params.slug]);

  // Reservation Actions
  const handleCreateReservation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReservation.customerName || !newReservation.bookingDate) return alert("Nama pelanggan dan tanggal wajib diisi!");
    try {
      const basePrice = 150000 * newReservation.hours;
      const finalPrice = basePrice + (newReservation.needCoach ? 200000 : 0);

      const { error } = await supabase.from("industrial_reservations").insert({
        business_slug: params.slug,
        customer_name: newReservation.customerName,
        customer_whatsapp: newReservation.customerWhatsapp,
        service_name: `Rental: ${newReservation.boardName} (${newReservation.hours} Jam) ${newReservation.needCoach ? "+ Coach" : ""}`,
        kapster_id: newReservation.needCoach ? newReservation.coachId || null : null,
        booking_date: newReservation.bookingDate,
        booking_time: newReservation.bookingTime,
        total_price: finalPrice,
        payment_method: "CASH",
        status: "PENDING"
      });
      if (error) throw error;

      setNewReservation({
        customerName: "",
        customerWhatsapp: "",
        boardName: "Performance Shortboard 6'0",
        bookingDate: "",
        bookingTime: "08:00",
        needCoach: false,
        coachId: "",
        hours: 2
      });
      loadAllData();
    } catch (err: any) {
      alert("Gagal membuat reservasi: " + err.message);
    }
  };

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      const { error } = await supabase.from("industrial_reservations").update({ status }).eq("id", id);
      if (error) throw error;
      loadAllData();
    } catch (err: any) {
      alert("Gagal update status: " + err.message);
    }
  };

  const handleDeleteReservation = async (id: string) => {
    if (!window.confirm("Hapus log reservasi ini?")) return;
    try {
      const { error } = await supabase.from("industrial_reservations").delete().eq("id", id);
      if (error) throw error;
      loadAllData();
    } catch (err: any) {
      alert("Gagal menghapus: " + err.message);
    }
  };

  // Surfboard CRUD
  const handleCreateBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBoard.name.trim()) return alert("Nama papan wajib diisi!");
    try {
      const { error } = await supabase.from("products_store").insert({
        business_slug: params.slug,
        name: newBoard.name.trim(),
        price: newBoard.price,
        stock_qty: newBoard.stock,
        category: "Surfboards"
      });
      if (error) throw error;
      setNewBoard({ name: "", price: 150000, stock: 5 });
      loadAllData();
    } catch (err: any) {
      alert("Gagal membuat papan: " + err.message);
    }
  };

  const handleUpdateBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBoard) return;
    try {
      const { error } = await supabase.from("products_store").update({
        name: editingBoard.name,
        price: editingBoard.price,
        stock_qty: editingBoard.stock_qty
      }).eq("id", editingBoard.id);
      if (error) throw error;
      setEditingBoard(null);
      loadAllData();
    } catch (err: any) {
      alert("Gagal update papan: " + err.message);
    }
  };

  const handleDeleteBoard = async (id: string) => {
    if (!window.confirm("Hapus papan dari inventori?")) return;
    try {
      const { error } = await supabase.from("products_store").delete().eq("id", id);
      if (error) throw error;
      loadAllData();
    } catch (err: any) {
      alert("Gagal menghapus: " + err.message);
    }
  };

  return (
    <div style={{ background: '#020b0e', color: '#f0f9ff', minHeight: '100vh', padding: '30px', fontFamily: "'Outfit', sans-serif" }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #082f49', paddingBottom: '20px', marginBottom: '30px' }}>
        <div>
          <h2 style={{ fontSize: '24px', fontWeight: 900, textTransform: 'uppercase', color: '#00e1d9', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Waves /> SURFING PORTAL ADMIN
          </h2>
          <p style={{ color: '#7dd3fc', fontSize: '12px', margin: '5px 0 0' }}>Sewa Papan & Penjadwalan Kelas Surfing: {settings?.studio_name || "Surf Camp"}</p>
        </div>
        <button onClick={loadAllData} style={{ background: '#0c4a6e', border: '1px solid #0284c7', padding: '12px', borderRadius: '12px', color: 'white', cursor: 'pointer' }}>
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
        </button>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '30px', marginBottom: '30px' }}>
        {/* Reservation Creator */}
        <div style={{ background: '#071e26', border: '1px solid #082f49', borderRadius: '24px', padding: '25px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#00e1d9', marginBottom: '20px' }}>BUAT RESERVASI SURF BARU</h3>
          <form onSubmit={handleCreateReservation} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <input className="input-surf" placeholder="Nama Pelanggan" value={newReservation.customerName} onChange={e => setNewReservation({ ...newReservation, customerName: e.target.value })} required />
            <input className="input-surf" placeholder="No. WhatsApp" value={newReservation.customerWhatsapp} onChange={e => setNewReservation({ ...newReservation, customerWhatsapp: e.target.value })} />
            <select className="input-surf" value={newReservation.boardName} onChange={e => setNewReservation({ ...newReservation, boardName: e.target.value })}>
              {boards.map(b => (
                <option key={b.id} value={b.name}>{b.name} - Rp {b.price.toLocaleString()}/jam</option>
              ))}
              {boards.length === 0 && (
                <>
                  <option value="Performance Shortboard 6'0">Performance Shortboard 6'0</option>
                  <option value="Classic Longboard 9'2">Classic Longboard 9'2</option>
                </>
              )}
            </select>
            <div style={{ display: 'flex', gap: '10px' }}>
              <input className="input-surf" type="date" value={newReservation.bookingDate} onChange={e => setNewReservation({ ...newReservation, bookingDate: e.target.value })} required />
              <input className="input-surf" type="time" value={newReservation.bookingTime} onChange={e => setNewReservation({ ...newReservation, bookingTime: e.target.value })} required />
            </div>
            <select className="input-surf" value={newReservation.hours} onChange={e => setNewReservation({ ...newReservation, hours: Number(e.target.value) })}>
              {[1, 2, 3, 4, 6, 8].map(h => <option key={h} value={h}>{h} Jam</option>)}
            </select>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#7dd3fc', cursor: 'pointer' }}>
              <input type="checkbox" checked={newReservation.needCoach} onChange={e => setNewReservation({ ...newReservation, needCoach: e.target.checked })} />
              Butuh Instruktur (+Rp 200K)
            </label>
            {newReservation.needCoach && (
              <select className="input-surf" value={newReservation.coachId} onChange={e => setNewReservation({ ...newReservation, coachId: e.target.value })}>
                <option value="">Pilih Instruktur...</option>
                {coaches.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            )}
            <button type="submit" style={{ background: '#00e1d9', color: 'black', fontWeight: 'bold', padding: '14px', borderRadius: '12px', border: 'none', cursor: 'pointer' }}>SIMPAN RESERVASI</button>
          </form>
        </div>

        {/* Board Inventory Creator */}
        <div style={{ background: '#071e26', border: '1px solid #082f49', borderRadius: '24px', padding: '25px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#00e1d9', marginBottom: '20px' }}>TAMBAH PAPAN INVENTORI</h3>
          <form onSubmit={handleCreateBoard} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <input className="input-surf" placeholder="Model / Tipe Papan (Contoh: Funboard 8'0)" value={newBoard.name} onChange={e => setNewBoard({ ...newBoard, name: e.target.value })} required />
            <input className="input-surf" type="number" placeholder="Tarif Sewa per Jam" value={newBoard.price} onChange={e => setNewBoard({ ...newBoard, price: Number(e.target.value) })} required />
            <input className="input-surf" type="number" placeholder="Jumlah Stok" value={newBoard.stock} onChange={e => setNewBoard({ ...newBoard, stock: Number(e.target.value) })} required />
            <button type="submit" style={{ background: '#00e1d9', color: 'black', fontWeight: 'bold', padding: '14px', borderRadius: '12px', border: 'none', cursor: 'pointer' }}>SIMPAN PAPAN</button>
          </form>
        </div>
      </div>

      {/* Edit Board Modal */}
      {editingBoard && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#071e26', border: '1px solid #00e1d9', borderRadius: '24px', padding: '30px', width: '90%', maxWidth: '400px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 900, marginBottom: '20px', color: '#00e1d9' }}>EDIT PAPAN SELANCAR</h3>
            <form onSubmit={handleUpdateBoard} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <input className="input-surf" value={editingBoard.name} onChange={e => setEditingBoard({ ...editingBoard, name: e.target.value })} required />
              <input className="input-surf" type="number" value={editingBoard.price} onChange={e => setEditingBoard({ ...editingBoard, price: Number(e.target.value) })} required />
              <input className="input-surf" type="number" value={editingBoard.stock_qty} onChange={e => setEditingBoard({ ...editingBoard, stock_qty: Number(e.target.value) })} required />
              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="submit" style={{ flex: 1, background: '#00e1d9', color: 'black', fontWeight: 'bold', padding: '12px', borderRadius: '10px', border: 'none', cursor: 'pointer' }}>SIMPAN</button>
                <button type="button" onClick={() => setEditingBoard(null)} style={{ background: 'transparent', border: '1px solid #ef4444', color: '#ef4444', padding: '12px 20px', borderRadius: '10px', cursor: 'pointer' }}>BATAL</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '30px', marginBottom: '30px' }} className="grid-responsive">
        {/* Surfboards list */}
        <div style={{ background: '#071e26', border: '1px solid #082f49', borderRadius: '24px', padding: '25px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#00e1d9', marginBottom: '20px' }}>DAFTAR INVENTORI PAPAN SELANCAR</h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ color: '#7dd3fc', borderBottom: '1px solid #082f49' }}>
                  <th style={{ padding: '12px' }}>NAMA PAPAN</th>
                  <th style={{ padding: '12px' }}>TARIF / JAM</th>
                  <th style={{ padding: '12px' }}>STOK UNIT</th>
                  <th style={{ padding: '12px', textAlign: 'right' }}>AKSI</th>
                </tr>
              </thead>
              <tbody>
                {boards.map(b => (
                  <tr key={b.id} style={{ borderBottom: '1px solid #082f49' }}>
                    <td style={{ padding: '12px', fontWeight: 'bold' }}>{b.name}</td>
                    <td style={{ padding: '12px', color: '#00e1d9' }}>Rp {b.price.toLocaleString()}</td>
                    <td style={{ padding: '12px' }}>{b.stock_qty} unit</td>
                    <td style={{ padding: '12px', textAlign: 'right', display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                      <button onClick={() => setEditingBoard(b)} style={{ background: 'transparent', border: 'none', color: '#38bdf8', cursor: 'pointer' }}><Edit size={16} /></button>
                      <button onClick={() => handleDeleteBoard(b.id)} style={{ background: 'transparent', border: 'none', color: '#f87171', cursor: 'pointer' }}><Trash2 size={16} /></button>
                    </td>
                  </tr>
                ))}
                {boards.length === 0 && (
                  <tr>
                    <td colSpan={4} style={{ padding: '20px', textAlign: 'center', color: '#38bdf8' }}>Belum ada papan terdaftar di inventori.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Coaches / Guides List */}
        <div style={{ background: '#071e26', border: '1px solid #082f49', borderRadius: '24px', padding: '25px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#00e1d9', marginBottom: '20px' }}>COACH & GUIDE SURF</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {coaches.map(c => (
              <div key={c.id} style={{ background: '#020b0e', border: '1px solid #082f49', borderRadius: '16px', padding: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 'bold' }}>{c.name}</div>
                  <div style={{ fontSize: '11px', color: '#7dd3fc', marginTop: '2px' }}>{c.service_commissions?.__role}</div>
                </div>
                <span style={{ fontSize: '10px', background: c.is_available ? '#064e3b' : '#7f1d1d', color: c.is_available ? '#34d399' : '#f87171', padding: '4px 8px', borderRadius: '8px', fontWeight: 'bold' }}>
                  {c.is_available ? "READY" : "OFF"}
                </span>
              </div>
            ))}
            {coaches.length === 0 && (
              <div style={{ textAlign: 'center', color: '#7dd3fc', padding: '20px' }}>Belum ada coach/guide terdaftar.</div>
            )}
          </div>
        </div>
      </div>

      {/* Reservations log */}
      <div style={{ background: '#071e26', border: '1px solid #082f49', borderRadius: '24px', padding: '25px' }}>
        <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#00e1d9', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ClipboardList size={18} /> LOG ANTRIAN RENTAL & LES SURFING
        </h3>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ color: '#7dd3fc', borderBottom: '1px solid #082f49' }}>
                <th style={{ padding: '12px' }}>PELANGGAN</th>
                <th style={{ padding: '12px' }}>LAYANAN</th>
                <th style={{ padding: '12px' }}>JADWAL</th>
                <th style={{ padding: '12px' }}>TOTAL TAGIHAN</th>
                <th style={{ padding: '12px' }}>STATUS</th>
                <th style={{ padding: '12px', textAlign: 'right' }}>AKSI</th>
              </tr>
            </thead>
            <tbody>
              {reservations.map(r => (
                <tr key={r.id} style={{ borderBottom: '1px solid #082f49' }}>
                  <td style={{ padding: '12px' }}>
                    <span style={{ fontWeight: 'bold' }}>{r.customer_name}</span>
                    <div style={{ fontSize: '11px', color: '#7dd3fc' }}>{r.customer_whatsapp}</div>
                  </td>
                  <td style={{ padding: '12px' }}>{r.service_name}</td>
                  <td style={{ padding: '12px' }}>{r.booking_date} {r.booking_time}</td>
                  <td style={{ padding: '12px', fontWeight: 'bold', color: '#00e1d9' }}>Rp {r.total_price.toLocaleString()}</td>
                  <td style={{ padding: '12px' }}>
                    <select value={r.status} onChange={e => handleUpdateStatus(r.id, e.target.value)} style={{ background: '#020b0e', color: '#f0f9ff', border: '1px solid #082f49', padding: '5px', borderRadius: '8px', fontSize: '11px' }}>
                      <option value="PENDING">PENDING</option>
                      <option value="COMPLETED">COMPLETED</option>
                      <option value="CANCELLED">CANCELLED</option>
                    </select>
                  </td>
                  <td style={{ padding: '12px', textAlign: 'right' }}>
                    <button onClick={() => handleDeleteReservation(r.id)} style={{ background: 'transparent', border: 'none', color: '#f87171', cursor: 'pointer' }}><Trash2 size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <style>{`
        .input-surf {
          background: #020b0e;
          border: 1px solid #082f49;
          border-radius: 12px;
          padding: 12px;
          color: white;
          width: 100%;
          outline: none;
          font-family: inherit;
        }
        .input-surf:focus {
          border-color: #00e1d9;
        }
        @media (max-width: 768px) {
          .grid-responsive {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
