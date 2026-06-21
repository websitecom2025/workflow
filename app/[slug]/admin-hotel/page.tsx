"use client";
import React, { useState, useEffect } from "react";
import { supabase } from "../../../lib/supabase";
import { Bed, Users, ShieldAlert, Sparkles, RefreshCw, Calendar, ClipboardList, CheckSquare, Plus, Clock, Wrench } from "lucide-react";

interface AdminHotelPageProps {
  params: { slug: string };
  settings: any;
}

export default function AdminHotelPage({ params, settings }: AdminHotelPageProps) {
  const [rooms, setRooms] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [shifts, setShifts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // New room form
  const [newRoom, setNewRoom] = useState({
    roomNumber: "",
    roomType: "Standard Room",
    price: 350000
  });

  // New shift form
  const [newShift, setNewShift] = useState({
    staffName: "",
    role: "Housekeeper",
    startTime: "08:00",
    endTime: "17:00"
  });

  const loadAllData = async () => {
    setLoading(true);
    try {
      const { data: rm } = await supabase.from("hotel_rooms").select("*").eq("business_slug", params.slug).order("room_number", { ascending: true });
      const { data: bk } = await supabase.from("hotel_bookings").select("*, hotel_rooms(*)").eq("business_slug", params.slug).order("created_at", { ascending: false });
      
      if (rm) setRooms(rm);
      if (bk) setBookings(bk);
      
      // Mock shifts for visual completeness
      setShifts([
        { id: "1", name: "Siti Rahma", role: "Housekeeper", shift: "Pagi (08:00 - 17:00)", status: "Active" },
        { id: "2", name: "Joko Susilo", role: "Supervisor", shift: "Pagi (08:00 - 17:00)", status: "Active" },
        { id: "3", name: "Rian Hidayat", role: "Housekeeper", shift: "Malam (17:00 - 02:00)", status: "Scheduled" }
      ]);
    } catch (_) {}
    setLoading(false);
  };

  useEffect(() => {
    loadAllData();
  }, [params.slug]);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoom.roomNumber.trim()) return alert("Nomor kamar wajib diisi!");
    
    try {
      const { error } = await supabase.from("hotel_rooms").insert({
        business_slug: params.slug,
        room_number: newRoom.roomNumber,
        room_type: newRoom.roomType,
        price_per_night: newRoom.price,
        status: "CLEAN"
      });
      if (error) throw error;
      
      alert("Kamar berhasil dibuat!");
      setNewRoom({ roomNumber: "", roomType: "Standard Room", price: 350000 });
      loadAllData();
    } catch (err: any) {
      alert("Gagal membuat kamar: " + err.message);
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

  return (
    <div className="bg-slate-950 text-slate-100 min-h-screen p-6 font-sans">
      <header className="flex justify-between items-center border-b border-slate-800 pb-4 mb-6">
        <div>
          <h2 className="text-2xl font-black uppercase text-emerald-400 tracking-tight flex items-center gap-2">
            <Bed /> HOTEL ADMIN PANEL
          </h2>
          <p className="text-slate-400 text-xs mt-1">Management Hub: {settings?.studio_name || "Hotel"}</p>
        </div>
        <button onClick={loadAllData} className="bg-slate-900 border border-slate-800 p-2.5 rounded-xl hover:bg-slate-800 transition-all">
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left column - Create & Manage Rooms */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Quick Create Room */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <h3 className="font-bold text-sm uppercase tracking-wider text-emerald-400 flex items-center gap-2">
              <Plus size={16} /> Tambah Kamar Baru
            </h3>
            
            <form onSubmit={handleCreateRoom} className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[10px] text-slate-400 font-bold uppercase mb-1">No. Kamar</label>
                <input 
                  type="text" required placeholder="Contoh: 101"
                  value={newRoom.roomNumber}
                  onChange={e => setNewRoom(prev => ({ ...prev, roomNumber: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 outline-none focus:border-emerald-500" 
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 font-bold uppercase mb-1">Tipe Kamar</label>
                <select 
                  value={newRoom.roomType}
                  onChange={e => {
                    const price = e.target.value.includes("Suite") ? 950000 : e.target.value.includes("Deluxe") ? 550000 : 350000;
                    setNewRoom(prev => ({ ...prev, roomType: e.target.value, price }));
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 outline-none focus:border-emerald-500"
                >
                  <option value="Standard Room">Standard Room</option>
                  <option value="Deluxe Room">Deluxe Room</option>
                  <option value="Executive Suite">Executive Suite</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 font-bold uppercase mb-1">Tarif Per Malam (Rp)</label>
                <input 
                  type="number" required
                  value={newRoom.price}
                  onChange={e => setNewRoom(prev => ({ ...prev, price: parseInt(e.target.value) || 0 }))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 outline-none focus:border-emerald-500" 
                />
              </div>
              <button 
                type="submit"
                className="col-span-1 md:col-span-3 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs py-3 px-4 rounded-xl uppercase tracking-wider transition-all"
              >
                Buat Unit Kamar
              </button>
            </form>
          </div>

          {/* Rooms Inventory */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <h3 className="font-bold text-sm uppercase tracking-wider text-emerald-400 flex items-center gap-2">
              <ClipboardList size={16} /> Status Pembersihan & Kelayakan Kamar
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-widest text-[10px]">
                    <th className="pb-3">No. Kamar</th>
                    <th className="pb-3">Tipe</th>
                    <th className="pb-3">Harga Inap</th>
                    <th className="pb-3">Status Terkini</th>
                    <th className="pb-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {rooms.map(room => (
                    <tr key={room.id} className="border-b border-slate-800/50 hover:bg-slate-900/50">
                      <td className="py-3.5 font-bold text-slate-200">{room.room_number}</td>
                      <td className="py-3.5 text-slate-400">{room.room_type}</td>
                      <td className="py-3.5 text-emerald-400 font-semibold">Rp {room.price_per_night.toLocaleString('id-ID')}</td>
                      <td className="py-3.5">
                        <span className={`px-2 py-0.5 rounded-full font-bold uppercase text-[9px] ${
                          room.status === 'CLEAN' ? 'bg-emerald-500/10 text-emerald-400' :
                          room.status === 'DIRTY' ? 'bg-amber-500/10 text-amber-400' :
                          room.status === 'CLEANING' ? 'bg-cyan-500/10 text-cyan-400' : 'bg-red-500/10 text-red-400'
                        }`}>
                          {room.status}
                        </span>
                      </td>
                      <td className="py-3.5 text-right space-x-2">
                        <select 
                          value={room.status}
                          onChange={e => handleUpdateRoomStatus(room.id, e.target.value)}
                          className="bg-slate-950 text-slate-300 text-[10px] rounded p-1 border border-slate-800 outline-none"
                        >
                          <option value="CLEAN">CLEAN</option>
                          <option value="DIRTY">DIRTY</option>
                          <option value="CLEANING">CLEANING</option>
                          <option value="INSPECTING">INSPECT</option>
                          <option value="MAINTENANCE">MAINTENANCE</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right column - Housekeeping shift & Maintenance */}
        <div className="space-y-6">
          
          {/* Housekeeping list */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <h3 className="font-bold text-sm uppercase tracking-wider text-emerald-400 flex items-center gap-2">
              <Clock size={16} /> Housekeeping Shifts
            </h3>
            
            <div className="space-y-3">
              {shifts.map(s => (
                <div key={s.id} className="bg-slate-950 p-4 border border-slate-800 rounded-2xl flex justify-between items-center text-xs">
                  <div>
                    <h4 className="font-bold">{s.name}</h4>
                    <p className="text-[10px] text-slate-400 mt-0.5">{s.role} | {s.shift}</p>
                  </div>
                  <span className="text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full font-bold">
                    {s.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Maintenance list */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <h3 className="font-bold text-sm uppercase tracking-wider text-emerald-400 flex items-center gap-2">
              <Wrench size={16} /> Kamar Dalam Perbaikan
            </h3>
            
            <div className="space-y-3">
              {rooms.filter(r => r.status === 'MAINTENANCE').map(r => (
                <div key={r.id} className="bg-slate-950 p-4 border border-red-500/20 rounded-2xl flex justify-between items-center text-xs">
                  <div>
                    <h4 className="font-bold">Kamar {r.room_number} ({r.room_type})</h4>
                    <p className="text-[10px] text-red-400 mt-1">Status: Out of Service (Butuh Perbaikan)</p>
                  </div>
                  <button 
                    onClick={() => handleUpdateRoomStatus(r.id, 'CLEANING')}
                    className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold px-3 py-1.5 rounded-lg text-[10px]"
                  >
                    Perbaikan Selesai
                  </button>
                </div>
              ))}
              {rooms.filter(r => r.status === 'MAINTENANCE').length === 0 && (
                <p className="text-center py-6 text-slate-500 text-xs">Tidak ada kamar dalam perbaikan.</p>
              )}
            </div>
          </div>
        </div>

      </div>

      {/* Bookings log */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl mt-8 space-y-4">
        <h3 className="font-bold text-sm uppercase tracking-wider text-emerald-400 flex items-center gap-2">
          <Calendar size={16} /> Log Inap Kamar (Bookings History)
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-widest text-[10px]">
                <th className="pb-3">Tamu</th>
                <th className="pb-3">WhatsApp</th>
                <th className="pb-3">Kamar</th>
                <th className="pb-3">Check-In</th>
                <th className="pb-3">Check-Out</th>
                <th className="pb-3">Bed</th>
                <th className="pb-3">Total Tagihan</th>
                <th className="pb-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map(b => (
                <tr key={b.id} className="border-b border-slate-800/50 hover:bg-slate-900/50">
                  <td className="py-3.5 font-bold text-slate-200">{b.customer_name}</td>
                  <td className="py-3.5 text-slate-400">{b.customer_phone}</td>
                  <td className="py-3.5 text-slate-200">No. {b.hotel_rooms?.room_number || "TBA"}</td>
                  <td className="py-3.5 text-slate-400">{b.check_in}</td>
                  <td className="py-3.5 text-slate-400">{b.check_out}</td>
                  <td className="py-3.5 text-slate-400">{b.bed_preference}</td>
                  <td className="py-3.5 text-emerald-400 font-semibold">Rp {b.total_price.toLocaleString('id-ID')}</td>
                  <td className="py-3.5 text-right">
                    <span className={`px-2 py-0.5 rounded-full font-bold uppercase text-[9px] ${
                      b.status === 'CHECKED_OUT' ? 'bg-slate-800 text-slate-400' :
                      b.status === 'CHECKED_IN' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'
                    }`}>
                      {b.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
