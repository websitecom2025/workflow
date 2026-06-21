"use client";
import React, { useState, useEffect } from 'react';
import { supabase } from '../../../lib/supabase';
import { Bed, User, Users, Calendar, DollarSign, Printer, CheckCircle, AlertTriangle, ShieldAlert, Sparkles, RefreshCw, X, LogOut, CheckSquare } from 'lucide-react';
import jsPDF from 'jspdf';

export default function HotelCashierPage({ params }) {
  const [rooms, setRooms] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [settings, setSettings] = useState({});
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [showCheckOutModal, setShowCheckOutModal] = useState(false);
  
  // Check-In Form
  const [checkInForm, setCheckInForm] = useState({
    customerName: '',
    customerPhone: '',
    durationNights: 1,
    guestsCount: 1,
    bedPreference: 'Single',
    extraBreakfast: false,
    paymentMethod: 'CASH',
    deposit: 100000
  });

  // Check-Out Calculation
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [extraCharges, setExtraCharges] = useState([]);
  const [newExtraItem, setNewExtraItem] = useState({ name: '', cost: 0 });

  // Fetch hotel data
  const loadData = async () => {
    try {
      const { data: rmData } = await supabase.from('hotel_rooms').select('*').eq('business_slug', params.slug).order('room_number', { ascending: true });
      const { data: bkData } = await supabase.from('hotel_bookings').select('*, hotel_rooms(*)').eq('business_slug', params.slug).order('created_at', { ascending: false });
      const { data: stData } = await supabase.from('studio_settings').select('*').eq('business_slug', params.slug).maybeSingle();
      
      if (rmData) setRooms(rmData);
      if (bkData) setBookings(bkData);
      if (stData) setSettings(stData);
    } catch (_) {}
  };

  useEffect(() => {
    loadData();
  }, [params.slug]);

  // Update room status
  const updateRoomStatus = async (roomId, newStatus) => {
    try {
      const { error } = await supabase.from('hotel_rooms').update({ status: newStatus }).eq('id', roomId);
      if (error) throw error;
      loadData();
    } catch (err) {
      alert('Gagal update status kamar: ' + err.message);
    }
  };

  // Handle direct check-in from cashier
  const handleCheckInSubmit = async (e) => {
    e.preventDefault();
    if (!checkInForm.customerName.trim() || !checkInForm.customerPhone.trim()) {
      return alert('Mohon lengkapi data tamu!');
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const outDate = new Date();
    outDate.setDate(outDate.getDate() + Number(checkInForm.durationNights));
    const checkOutStr = outDate.toISOString().split('T')[0];

    const roomPriceTotal = selectedRoom.price_per_night * checkInForm.durationNights;
    const breakfastPriceTotal = checkInForm.extraBreakfast ? (75000 * checkInForm.guestsCount * checkInForm.durationNights) : 0;
    const grandTotal = roomPriceTotal + breakfastPriceTotal;

    try {
      // 1. Insert Booking
      const { data: bk, error: bkErr } = await supabase.from('hotel_bookings').insert({
        business_slug: params.slug,
        customer_name: checkInForm.customerName,
        customer_phone: checkInForm.customerPhone,
        room_id: selectedRoom.id,
        check_in: todayStr,
        check_out: checkOutStr,
        status: 'CHECKED_IN',
        guests_count: checkInForm.guestsCount,
        bed_preference: checkInForm.bedPreference,
        extra_breakfast: checkInForm.extraBreakfast,
        total_price: grandTotal,
        extra_charges: JSON.stringify([
          { item: 'Sewa Kamar ' + selectedRoom.room_type, cost: roomPriceTotal },
          { item: 'Extra Breakfast', cost: breakfastPriceTotal },
          { item: 'Security Deposit', cost: checkInForm.deposit }
        ])
      }).select().single();

      if (bkErr) throw bkErr;

      // 2. Set Room Status to OCCUPIED (or maintenance status check)
      await supabase.from('hotel_rooms').update({ status: 'INSPECTING' }).eq('id', selectedRoom.id);

      // 3. Log to general reservations
      await supabase.from('industrial_reservations').insert({
        business_slug: params.slug,
        customer_name: checkInForm.customerName,
        customer_whatsapp: checkInForm.customerPhone,
        service_name: `[HOTEL] Check-in Kamar ${selectedRoom.room_number} (${selectedRoom.room_type})`,
        booking_date: todayStr,
        booking_time: new Date().toTimeString().split(' ')[0],
        payment_method: checkInForm.paymentMethod,
        total_price: grandTotal,
        status: 'COMPLETED'
      });

      alert('Check-in Berhasil!');
      setShowCheckInModal(false);
      loadData();
    } catch (err) {
      alert('Gagal check-in: ' + err.message);
    }
  };

  // Handle adding custom items during check-out
  const addExtraChargeItem = () => {
    if (!newExtraItem.name.trim() || Number(newExtraItem.cost) <= 0) return;
    setExtraCharges(prev => [...prev, { item: newExtraItem.name, cost: Number(newExtraItem.cost) }]);
    setNewExtraItem({ name: '', cost: 0 });
  };

  // Handle final checkout guest
  const handleCheckOutSubmit = async () => {
    if (!selectedBooking) return;
    const additionalCost = extraCharges.reduce((s, c) => s + c.cost, 0);
    const finalTotal = selectedBooking.total_price + additionalCost;

    try {
      // 1. Mark booking as CHECKED_OUT
      await supabase.from('hotel_bookings').update({
        status: 'CHECKED_OUT',
        total_price: finalTotal,
        extra_charges: JSON.stringify([
          ...JSON.parse(selectedBooking.extra_charges || '[]'),
          ...extraCharges
        ])
      }).eq('id', selectedBooking.id);

      // 2. Mark Room Status as DIRTY (ready for housekeeping)
      await supabase.from('hotel_rooms').update({ status: 'DIRTY' }).eq('id', selectedBooking.room_id);

      alert('Tamu Berhasil Check-out! Kamar diubah ke status kotor (DIRTY).');
      
      // Print Invoice PDF
      printInvoice(selectedBooking, extraCharges, finalTotal);

      setShowCheckOutModal(false);
      loadData();
    } catch (err) {
      alert('Gagal check-out: ' + err.message);
    }
  };

  // Receipt printing via jsPDF
  const printInvoice = (booking, extras, total) => {
    const doc = new jsPDF({ format: [80, 150] }); // standard 80mm cash receipt
    doc.setFontSize(10);
    doc.text(settings.studio_name || 'HOTEL GLOBAL', 40, 10, { align: 'center' });
    doc.setFontSize(8);
    doc.text(settings.address || 'Indonesia', 40, 14, { align: 'center' });
    doc.text('-------------------------------------------', 40, 18, { align: 'center' });
    doc.text(`Tamu: ${booking.customer_name}`, 5, 24);
    doc.text(`Phone: ${booking.customer_phone}`, 5, 28);
    doc.text(`Kamar: ${booking.hotel_rooms?.room_number || 'TBA'} (${booking.hotel_rooms?.room_type || 'Standard'})`, 5, 32);
    doc.text(`Periode: ${booking.check_in} s/d ${booking.check_out}`, 5, 36);
    doc.text('-------------------------------------------', 40, 42, { align: 'center' });
    
    let y = 48;
    doc.text(`Sewa Kamar (Estimasi Awal):`, 5, y);
    doc.text(`Rp ${booking.total_price.toLocaleString('id-ID')}`, 75, y, { align: 'right' });
    
    extras.forEach(item => {
      y += 6;
      doc.text(`+ ${item.item}:`, 5, y);
      doc.text(`Rp ${item.cost.toLocaleString('id-ID')}`, 75, y, { align: 'right' });
    });
    
    y += 10;
    doc.setFontSize(10);
    doc.text(`TOTAL AKHIR CHECKOUT:`, 5, y);
    doc.text(`Rp ${total.toLocaleString('id-ID')}`, 75, y, { align: 'right' });
    y += 8;
    doc.setFontSize(8);
    doc.text('Terima kasih atas kunjungan Anda!', 40, y, { align: 'center' });
    
    doc.save(`Invoice_${booking.customer_name}_${Date.now()}.pdf`);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans p-6" style={{ fontFamily: "'Outfit', sans-serif" }}>
      <header className="flex justify-between items-center border-b border-slate-800 pb-4 mb-6">
        <div>
          <h1 className="text-2xl font-black tracking-tight uppercase flex items-center gap-2 text-emerald-400">
            <Bed /> Frontdesk Cashier & Room Grid
          </h1>
          <p className="text-slate-400 text-xs mt-1">Management Status Inap & Billing Terintegrasi</p>
        </div>
        <button onClick={loadData} className="bg-slate-900 border border-slate-800 p-2.5 rounded-xl hover:bg-slate-800 transition-all">
          <RefreshCw size={18} />
        </button>
      </header>

      {/* Rooms Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
        {rooms.map(room => {
          const activeBooking = bookings.find(b => b.room_id === room.id && b.status === 'CHECKED_IN');
          
          let statusColor = 'border-slate-800 bg-slate-900';
          let textColor = 'text-slate-400';
          if (room.status === 'CLEAN') {
            statusColor = 'border-emerald-500/30 bg-emerald-500/5 hover:bg-emerald-500/10';
            textColor = 'text-emerald-400';
          } else if (room.status === 'DIRTY') {
            statusColor = 'border-amber-500/30 bg-amber-500/5 hover:bg-amber-500/10';
            textColor = 'text-amber-400';
          } else if (room.status === 'CLEANING') {
            statusColor = 'border-cyan-500/30 bg-cyan-500/5 hover:bg-cyan-500/10';
            textColor = 'text-cyan-400';
          } else if (room.status === 'MAINTENANCE') {
            statusColor = 'border-red-500/30 bg-red-500/5 hover:bg-red-500/10';
            textColor = 'text-red-400';
          } else if (room.status === 'INSPECTING') {
            statusColor = 'border-violet-500/30 bg-violet-500/5 hover:bg-violet-500/10';
            textColor = 'text-violet-400';
          }

          return (
            <div key={room.id} className={`border rounded-2xl p-4 flex flex-col justify-between h-44 transition-all shadow-md ${statusColor}`}>
              <div className="flex justify-between items-start">
                <div>
                  <span className="font-bold text-lg">{room.room_number}</span>
                  <p className="text-[10px] text-slate-400">{room.room_type}</p>
                </div>
                <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${textColor}`}>
                  {room.status}
                </span>
              </div>

              {activeBooking ? (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-200 truncate flex items-center gap-1"><User size={12} /> {activeBooking.customer_name}</p>
                  <p className="text-[10px] text-slate-400">Out: {activeBooking.check_out}</p>
                  <button 
                    onClick={() => {
                      setSelectedBooking(activeBooking);
                      setExtraCharges([]);
                      setShowCheckOutModal(true);
                    }}
                    className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs py-1.5 px-2 rounded-lg flex items-center justify-center gap-1 transition-all"
                  >
                    Check-Out <LogOut size={12} />
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-[10px] text-slate-400">Rate: Rp {room.price_per_night.toLocaleString('id-ID')}</p>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      onClick={() => {
                        setSelectedRoom(room);
                        setShowCheckInModal(true);
                      }}
                      className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-[10px] py-1.5 rounded-lg text-center"
                    >
                      Check-In
                    </button>
                    <select
                      value={room.status}
                      onChange={e => updateRoomStatus(room.id, e.target.value)}
                      className="bg-slate-950 text-slate-300 text-[10px] rounded-lg p-1 border border-slate-800"
                    >
                      <option value="CLEAN">CLEAN</option>
                      <option value="DIRTY">DIRTY</option>
                      <option value="CLEANING">CLEANING</option>
                      <option value="INSPECTING">INSPECT</option>
                      <option value="MAINTENANCE">MAINT</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* CHECK-IN MODAL */}
      {showCheckInModal && selectedRoom && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-lg space-y-4 shadow-2xl">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold">Check-In Kamar {selectedRoom.room_number} ({selectedRoom.room_type})</h3>
              <button onClick={() => setShowCheckInModal(false)}><X size={20} className="text-slate-400" /></button>
            </div>

            <form onSubmit={handleCheckInSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Nama Tamu</label>
                  <input 
                    type="text" required placeholder="Contoh: Budi Santoso"
                    value={checkInForm.customerName}
                    onChange={e => setCheckInForm(prev => ({ ...prev, customerName: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 text-sm focus:border-emerald-500 outline-none" 
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Nomor WhatsApp</label>
                  <input 
                    type="tel" required placeholder="Contoh: 6281234567"
                    value={checkInForm.customerPhone}
                    onChange={e => setCheckInForm(prev => ({ ...prev, customerPhone: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 text-sm focus:border-emerald-500 outline-none" 
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Durasi (Malam)</label>
                  <input 
                    type="number" min="1" required
                    value={checkInForm.durationNights}
                    onChange={e => setCheckInForm(prev => ({ ...prev, durationNights: parseInt(e.target.value) || 1 }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 text-sm focus:border-emerald-500 outline-none" 
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Jumlah Tamu</label>
                  <input 
                    type="number" min="1" max="4" required
                    value={checkInForm.guestsCount}
                    onChange={e => setCheckInForm(prev => ({ ...prev, guestsCount: parseInt(e.target.value) || 1 }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 text-sm focus:border-emerald-500 outline-none" 
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Ranjang</label>
                  <select
                    value={checkInForm.bedPreference}
                    onChange={e => setCheckInForm(prev => ({ ...prev, bedPreference: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 text-sm focus:border-emerald-500 outline-none"
                  >
                    <option value="Single">Single Bed</option>
                    <option value="Double">Double Bed</option>
                    <option value="Twin">Twin Bed</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-between items-center bg-slate-950 p-4 border border-slate-800 rounded-xl">
                <div>
                  <span className="text-xs font-bold block">Extra Breakfast</span>
                  <span className="text-[10px] text-slate-400">Rp 75.000 / pax / hari</span>
                </div>
                <input 
                  type="checkbox"
                  checked={checkInForm.extraBreakfast}
                  onChange={e => setCheckInForm(prev => ({ ...prev, extraBreakfast: e.target.checked }))}
                  className="w-5 h-5 accent-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Jaminan (Security Deposit)</label>
                  <input 
                    type="number" required
                    value={checkInForm.deposit}
                    onChange={e => setCheckInForm(prev => ({ ...prev, deposit: parseInt(e.target.value) || 0 }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 text-sm focus:border-emerald-500 outline-none" 
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Metode Pembayaran</label>
                  <select
                    value={checkInForm.paymentMethod}
                    onChange={e => setCheckInForm(prev => ({ ...prev, paymentMethod: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 text-sm focus:border-emerald-500 outline-none"
                  >
                    <option value="CASH">Tunai (Cash)</option>
                    <option value="QRIS">QRIS / Online</option>
                    <option value="DEBIT">Debit Card</option>
                  </select>
                </div>
              </div>

              <button 
                type="submit"
                className="w-full bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold py-4 rounded-xl text-xs uppercase tracking-wider transition-all"
              >
                Simpan & Aktifkan Kamar Inap
              </button>
            </form>
          </div>
        </div>
      )}

      {/* CHECK-OUT MODAL */}
      {showCheckOutModal && selectedBooking && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-lg space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="text-xl font-bold text-amber-400">Checkout Tamu: {selectedBooking.customer_name}</h3>
              <button onClick={() => setShowCheckOutModal(false)}><X size={20} className="text-slate-400" /></button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Tipe Kamar:</span>
                <span className="font-bold text-slate-100">{selectedBooking.hotel_rooms?.room_type} (No: {selectedBooking.hotel_rooms?.room_number})</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Masa Inap:</span>
                <span className="font-bold text-slate-100">{selectedBooking.check_in} s/d {selectedBooking.check_out}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Rincian Kamar Awal:</span>
                <span className="font-bold text-slate-100">Rp {selectedBooking.total_price.toLocaleString('id-ID')}</span>
              </div>
            </div>

            {/* Extra Billing Form */}
            <div className="bg-slate-950 border border-slate-800 p-4 rounded-2xl space-y-3">
              <span className="text-xs font-bold block text-slate-300">Biaya Tambahan Lainnya (Mini Bar, Kerusakan, Laundry)</span>
              
              <div className="flex gap-2">
                <input 
                  type="text" placeholder="Nama Biaya (contoh: Snack Lays)"
                  value={newExtraItem.name}
                  onChange={e => setNewExtraItem(prev => ({ ...prev, name: e.target.value }))}
                  className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 flex-1 outline-none" 
                />
                <input 
                  type="number" placeholder="Rp"
                  value={newExtraItem.cost || ''}
                  onChange={e => setNewExtraItem(prev => ({ ...prev, cost: parseInt(e.target.value) || 0 }))}
                  className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 w-24 outline-none" 
                />
                <button 
                  onClick={addExtraChargeItem}
                  className="bg-slate-800 border border-slate-700 px-4 rounded-xl text-xs font-bold hover:bg-slate-700"
                >
                  Tambah
                </button>
              </div>

              {extraCharges.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-slate-800 text-xs">
                  {extraCharges.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-slate-400">
                      <span>• {item.item}</span>
                      <span className="font-semibold text-slate-200">Rp {item.cost.toLocaleString('id-ID')}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-between items-center border-t border-slate-800 pt-3">
              <span className="font-bold text-sm">Grand Total Checkout:</span>
              <span className="text-xl font-black text-amber-400">
                Rp {(selectedBooking.total_price + extraCharges.reduce((s, c) => s + c.cost, 0)).toLocaleString('id-ID')}
              </span>
            </div>

            <button 
              onClick={handleCheckOutSubmit}
              className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-4 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-1 transition-all"
            >
              Check-out Tamu & Cetak Invoice <Printer size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
