"use client";
import React, { useState, useEffect } from "react";
import { supabase } from "../../../lib/supabase";
import { Bed, Users, ShieldAlert, Sparkles, RefreshCw, Calendar, ClipboardList, Plus, Trash2, Edit, Save, X, Clock } from "lucide-react";

interface AdminHotelPageProps {
  params: { slug: string };
  settings: any;
}

export default function AdminHotelPage({ params, settings }: AdminHotelPageProps) {
  const [rooms, setRooms] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [housekeepers, setHousekeepers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Form & Edit states
  const [newRoom, setNewRoom] = useState({ roomNumber: "", roomType: "Standard Room", price: 350000 });
  const [editingRoom, setEditingRoom] = useState<any | null>(null);

  const [newBooking, setNewBooking] = useState({
    customerName: "",
    customerPhone: "",
    roomId: "",
    checkIn: "",
    checkOut: "",
    bedPreference: "King Size",
    totalPrice: 350000
  });

  const loadAllData = async () => {
    setLoading(true);
    try {
      const { data: rm } = await supabase.from("hotel_rooms").select("*").eq("business_slug", params.slug).order("room_number", { ascending: true });
      const { data: bk } = await supabase.from("hotel_bookings").select("*, hotel_rooms(*)").eq("business_slug", params.slug).order("created_at", { ascending: false });
      const { data: hk } = await supabase.from("kapsters").select("*").eq("business_slug", params.slug);

      if (rm) setRooms(rm);
      if (bk) setBookings(bk);
      if (hk) {
        // Filter staff with housekeeping roles
        const filtered = hk.filter(h => {
          const role = h.service_commissions?.__role || "";
          return role.toLowerCase().includes("housekeeper") || role.toLowerCase().includes("supervisor");
        });
        setHousekeepers(filtered);
      }
    } catch (_) {}
    setLoading(false);
  };

  useEffect(() => {
    loadAllData();
  }, [params.slug]);

  // Rooms CRUD
  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoom.roomNumber.trim()) return alert("Nomor kamar wajib diisi!");
    try {
      const { error } = await supabase.from("hotel_rooms").insert({
        business_slug: params.slug,
        room_number: newRoom.roomNumber.trim(),
        room_type: newRoom.roomType,
        price_per_night: newRoom.price,
        status: "CLEAN"
      });
      if (error) throw error;
      setNewRoom({ roomNumber: "", roomType: "Standard Room", price: 350000 });
      loadAllData();
    } catch (err: any) {
      alert("Gagal membuat kamar: " + err.message);
    }
  };

  const handleUpdateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRoom) return;
    try {
      const { error } = await supabase.from("hotel_rooms").update({
        room_number: editingRoom.room_number,
        room_type: editingRoom.room_type,
        price_per_night: editingRoom.price_per_night
      }).eq("id", editingRoom.id);
      if (error) throw error;
      setEditingRoom(null);
      loadAllData();
    } catch (err: any) {
      alert("Gagal update kamar: " + err.message);
    }
  };

  const handleUpdateRoomStatus = async (id: string, status: string) => {
    try {
      const { error } = await supabase.from("hotel_rooms").update({ status }).eq("id", id);
      if (error) throw error;
      loadAllData();
    } catch (err: any) {
      alert("Gagal update status: " + err.message);
    }
  };

  const handleDeleteRoom = async (id: string) => {
    if (!window.confirm("Apakah Anda yakin ingin menghapus kamar ini?")) return;
    try {
      const { error } = await supabase.from("hotel_rooms").delete().eq("id", id);
      if (error) throw error;
      loadAllData();
    } catch (err: any) {
      alert("Gagal menghapus kamar: " + err.message);
    }
  };

  // Bookings CRUD
  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBooking.customerName || !newBooking.roomId) return alert("Nama tamu dan Kamar wajib diisi!");
    try {
      const selectedRoom = rooms.find(r => r.id === newBooking.roomId);
      const price = selectedRoom ? selectedRoom.price_per_night : 350000;
      
      const { error } = await supabase.from("hotel_bookings").insert({
        business_slug: params.slug,
        room_id: newBooking.roomId,
        customer_name: newBooking.customerName,
        customer_phone: newBooking.customerPhone,
        check_in: newBooking.checkIn,
        check_out: newBooking.checkOut,
        bed_preference: newBooking.bedPreference,
        total_price: price,
        status: "CHECKED_IN"
      });
      if (error) throw error;
      
      // Update room status to dirty/occupied
      await supabase.from("hotel_rooms").update({ status: "DIRTY" }).eq("id", newBooking.roomId);

      setNewBooking({
        customerName: "",
        customerPhone: "",
        roomId: "",
        checkIn: "",
        checkOut: "",
        bedPreference: "King Size",
        totalPrice: 350000
      });
      loadAllData();
    } catch (err: any) {
      alert("Gagal membuat booking: " + err.message);
    }
  };

  const handleUpdateBookingStatus = async (id: string, status: string, roomId?: string) => {
    try {
      const { error } = await supabase.from("hotel_bookings").update({ status }).eq("id", id);
      if (error) throw error;
      
      if (status === "CHECKED_OUT" && roomId) {
        await supabase.from("hotel_rooms").update({ status: "DIRTY" }).eq("id", roomId);
      }
      loadAllData();
    } catch (err: any) {
      alert("Gagal update status booking: " + err.message);
    }
  };

  const handleDeleteBooking = async (id: string) => {
    if (!window.confirm("Apakah Anda yakin ingin menghapus riwayat inap ini?")) return;
    try {
      const { error } = await supabase.from("hotel_bookings").delete().eq("id", id);
      if (error) throw error;
      loadAllData();
    } catch (err: any) {
      alert("Gagal menghapus booking: " + err.message);
    }
  };

  return (
    <div style={{ background: '#030712', color: '#f3f4f6', minHeight: '100vh', padding: '30px', fontFamily: "'Outfit', sans-serif" }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #1f2937', paddingBottom: '20px', marginBottom: '30px' }}>
        <div>
          <h2 style={{ fontSize: '24px', fontWeight: 900, textTransform: 'uppercase', color: '#10b981', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Bed /> HOTEL HUB ADMIN
          </h2>
          <p style={{ color: '#9ca3af', fontSize: '12px', margin: '5px 0 0' }}>Manajemen Kamar & Reservasi Tamu: {settings?.studio_name || "Hotel"}</p>
        </div>
        <button onClick={loadAllData} style={{ background: '#111827', border: '1px solid #1f2937', padding: '12px', borderRadius: '12px', color: 'white', cursor: 'pointer' }}>
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
        </button>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '30px', marginBottom: '30px' }}>
        {/* Quick Create Room */}
        <div style={{ background: '#111827', border: '1px solid #1f2937', borderRadius: '24px', padding: '25px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#10b981', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Plus size={16} /> TAMBAH UNIT KAMAR BARU
          </h3>
          <form onSubmit={handleCreateRoom} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <input className="input-hotel" placeholder="Nomor Kamar (Contoh: 101)" value={newRoom.roomNumber} onChange={e => setNewRoom({ ...newRoom, roomNumber: e.target.value })} required />
            <select className="input-hotel" value={newRoom.roomType} onChange={e => {
              const price = e.target.value.includes("Suite") ? 950000 : e.target.value.includes("Deluxe") ? 550000 : 350000;
              setNewRoom({ ...newRoom, roomType: e.target.value, price });
            }}>
              <option value="Standard Room">Standard Room (Rp 350K)</option>
              <option value="Deluxe Room">Deluxe Room (Rp 550K)</option>
              <option value="Executive Suite">Executive Suite (Rp 950K)</option>
            </select>
            <input className="input-hotel" type="number" placeholder="Tarif Per Malam" value={newRoom.price} onChange={e => setNewRoom({ ...newRoom, price: Number(e.target.value) })} required />
            <button type="submit" style={{ background: '#10b981', color: 'black', fontWeight: 'bold', padding: '14px', borderRadius: '12px', border: 'none', cursor: 'pointer' }}>SIMPAN UNIT KAMAR</button>
          </form>
        </div>

        {/* Quick Create Booking */}
        <div style={{ background: '#111827', border: '1px solid #1f2937', borderRadius: '24px', padding: '25px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#10b981', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Calendar size={16} /> RESERVASI TAMU MANUAL
          </h3>
          <form onSubmit={handleCreateBooking} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <input className="input-hotel" placeholder="Nama Tamu" value={newBooking.customerName} onChange={e => setNewBooking({ ...newBooking, customerName: e.target.value })} required />
            <input className="input-hotel" placeholder="Nomor WhatsApp" value={newBooking.customerPhone} onChange={e => setNewBooking({ ...newBooking, customerPhone: e.target.value })} />
            <select className="input-hotel" value={newBooking.roomId} onChange={e => setNewBooking({ ...newBooking, roomId: e.target.value })} required>
              <option value="">Pilih Kamar Tersedia...</option>
              {rooms.filter(r => r.status === 'CLEAN').map(r => (
                <option key={r.id} value={r.id}>Kamar {r.room_number} - {r.room_type}</option>
              ))}
            </select>
            <div style={{ display: 'flex', gap: '10px' }}>
              <input className="input-hotel" type="date" value={newBooking.checkIn} onChange={e => setNewBooking({ ...newBooking, checkIn: e.target.value })} required />
              <input className="input-hotel" type="date" value={newBooking.checkOut} onChange={e => setNewBooking({ ...newBooking, checkOut: e.target.value })} required />
            </div>
            <button type="submit" style={{ background: '#10b981', color: 'black', fontWeight: 'bold', padding: '14px', borderRadius: '12px', border: 'none', cursor: 'pointer' }}>PROSES CHECK-IN</button>
          </form>
        </div>
      </div>

      {/* Edit Room Modal */}
      {editingRoom && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#111827', border: '1px solid #10b981', borderRadius: '24px', padding: '30px', width: '90%', maxWidth: '400px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 900, marginBottom: '20px', color: '#10b981' }}>EDIT UNIT KAMAR</h3>
            <form onSubmit={handleUpdateRoom} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <input className="input-hotel" value={editingRoom.room_number} onChange={e => setEditingRoom({ ...editingRoom, room_number: e.target.value })} required />
              <select className="input-hotel" value={editingRoom.room_type} onChange={e => setEditingRoom({ ...editingRoom, room_type: e.target.value })}>
                <option value="Standard Room">Standard Room</option>
                <option value="Deluxe Room">Deluxe Room</option>
                <option value="Executive Suite">Executive Suite</option>
              </select>
              <input className="input-hotel" type="number" value={editingRoom.price_per_night} onChange={e => setEditingRoom({ ...editingRoom, price_per_night: Number(e.target.value) })} required />
              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="submit" style={{ flex: 1, background: '#10b981', color: 'black', fontWeight: 'bold', padding: '12px', borderRadius: '10px', border: 'none', cursor: 'pointer' }}>SIMPAN</button>
                <button type="button" onClick={() => setEditingRoom(null)} style={{ background: 'transparent', border: '1px solid #ef4444', color: '#ef4444', padding: '12px 20px', borderRadius: '10px', cursor: 'pointer' }}>BATAL</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Rooms & Housekeeping Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '30px', marginBottom: '30px' }} className="grid-responsive">
        {/* Rooms Inventory */}
        <div style={{ background: '#111827', border: '1px solid #1f2937', borderRadius: '24px', padding: '25px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#10b981', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ClipboardList size={18} /> STATUS & LAYANAN UNIT KAMAR
          </h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ color: '#9ca3af', borderBottom: '1px solid #1f2937' }}>
                  <th style={{ padding: '12px' }}>NO. KAMAR</th>
                  <th style={{ padding: '12px' }}>TIPE</th>
                  <th style={{ padding: '12px' }}>TARIF</th>
                  <th style={{ padding: '12px' }}>STATUS</th>
                  <th style={{ padding: '12px', textAlign: 'right' }}>AKSI</th>
                </tr>
              </thead>
              <tbody>
                {rooms.map(r => (
                  <tr key={r.id} style={{ borderBottom: '1px solid #1f2937' }}>
                    <td style={{ padding: '12px', fontWeight: 'bold' }}>Kamar {r.room_number}</td>
                    <td style={{ padding: '12px' }}>{r.room_type}</td>
                    <td style={{ padding: '12px', color: '#10b981' }}>Rp {r.price_per_night.toLocaleString()}</td>
                    <td style={{ padding: '12px' }}>
                      <select value={r.status} onChange={e => handleUpdateRoomStatus(r.id, e.target.value)} style={{ background: '#030712', color: '#f3f4f6', border: '1px solid #374151', padding: '5px', borderRadius: '8px', fontSize: '12px' }}>
                        <option value="CLEAN">🟢 CLEAN (SIAP)</option>
                        <option value="DIRTY">🔴 DIRTY (KOTOR)</option>
                        <option value="CLEANING">🔵 CLEANING</option>
                        <option value="INSPECTING">🟡 INSPECTING</option>
                        <option value="MAINTENANCE">⚠️ REPAIR</option>
                      </select>
                    </td>
                    <td style={{ padding: '12px', textAlign: 'right', display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                      <button onClick={() => setEditingRoom(r)} style={{ background: 'transparent', border: 'none', color: '#60a5fa', cursor: 'pointer' }}><Edit size={16} /></button>
                      <button onClick={() => handleDeleteRoom(r.id)} style={{ background: 'transparent', border: 'none', color: '#f87171', cursor: 'pointer' }}><Trash2 size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Housekeeping Shifts */}
        <div style={{ background: '#111827', border: '1px solid #1f2937', borderRadius: '24px', padding: '25px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#10b981', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Clock size={18} /> HOUSEKEEPING & STAFF
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {housekeepers.map(h => (
              <div key={h.id} style={{ background: '#030712', border: '1px solid #1f2937', borderRadius: '16px', padding: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 'bold' }}>{h.name}</div>
                  <div style={{ fontSize: '11px', color: '#9ca3af', marginTop: '2px' }}>
                    {h.service_commissions?.__role} | Break: {h.break_start || "-"}-{h.break_end || "-"}
                  </div>
                </div>
                <span style={{ fontSize: '10px', background: h.is_available ? '#064e3b' : '#7f1d1d', color: h.is_available ? '#10b981' : '#f87171', padding: '4px 8px', borderRadius: '8px', fontWeight: 'bold' }}>
                  {h.is_available ? "ACTIVE" : "OFF DAY"}
                </span>
              </div>
            ))}
            {housekeepers.length === 0 && (
              <div style={{ textAlign: 'center', color: '#9ca3af', padding: '20px' }}>Belum ada staff terdaftar dengan jabatan Housekeeper.</div>
            )}
          </div>
        </div>
      </div>

      {/* Bookings Queue */}
      <div style={{ background: '#111827', border: '1px solid #1f2937', borderRadius: '24px', padding: '25px' }}>
        <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#10b981', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Calendar size={18} /> RIWAYAT & JADWAL INAP KAMAR
        </h3>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ color: '#9ca3af', borderBottom: '1px solid #1f2937' }}>
                <th style={{ padding: '12px' }}>TAMU</th>
                <th style={{ padding: '12px' }}>NO. KAMAR</th>
                <th style={{ padding: '12px' }}>CHECK-IN</th>
                <th style={{ padding: '12px' }}>CHECK-OUT</th>
                <th style={{ padding: '12px' }}>BED PREF</th>
                <th style={{ padding: '12px' }}>TAGIHAN</th>
                <th style={{ padding: '12px' }}>STATUS</th>
                <th style={{ padding: '12px', textAlign: 'right' }}>AKSI</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map(b => (
                <tr key={b.id} style={{ borderBottom: '1px solid #1f2937' }}>
                  <td style={{ padding: '12px' }}>
                    <span style={{ fontWeight: 'bold' }}>{b.customer_name}</span>
                    <div style={{ fontSize: '11px', color: '#9ca3af' }}>{b.customer_phone}</div>
                  </td>
                  <td style={{ padding: '12px' }}>Kamar {b.hotel_rooms?.room_number || "TBA"}</td>
                  <td style={{ padding: '12px' }}>{b.check_in}</td>
                  <td style={{ padding: '12px' }}>{b.check_out}</td>
                  <td style={{ padding: '12px' }}>{b.bed_preference}</td>
                  <td style={{ padding: '12px', fontWeight: 'bold', color: '#10b981' }}>Rp {b.total_price.toLocaleString()}</td>
                  <td style={{ padding: '12px' }}>
                    <select value={b.status} onChange={e => handleUpdateBookingStatus(b.id, e.target.value, b.room_id)} style={{ background: '#030712', color: '#f3f4f6', border: '1px solid #374151', padding: '5px', borderRadius: '8px', fontSize: '11px' }}>
                      <option value="CHECKED_IN">CHECKED IN</option>
                      <option value="CHECKED_OUT">CHECKED OUT</option>
                      <option value="CANCELLED">CANCELLED</option>
                    </select>
                  </td>
                  <td style={{ padding: '12px', textAlign: 'right' }}>
                    <button onClick={() => handleDeleteBooking(b.id)} style={{ background: 'transparent', border: 'none', color: '#f87171', cursor: 'pointer' }}><Trash2 size={16} /></button>
                  </td>
                </tr>
              ))}
              {bookings.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ padding: '20px', textAlign: 'center', color: '#9ca3af' }}>Belum ada riwayat booking saat ini.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <style>{`
        .input-hotel {
          background: #030712;
          border: 1px solid #374151;
          border-radius: 12px;
          padding: 12px;
          color: white;
          width: 100%;
          outline: none;
          font-family: inherit;
        }
        .input-hotel:focus {
          border-color: #10b981;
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
