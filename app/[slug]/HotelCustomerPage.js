"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { Calendar, User, Users, Coffee, Bed, ArrowRight, ShieldCheck, MapPin, CheckCircle, MessageCircle, Star, Phone, Clock, Loader2, Sparkles } from 'lucide-react';

export default function HotelCustomerPage({
  data,
  params,
  handleOmniAction,
  platformStatus,
  platformMsg,
  hiddenMenus,
  loadAll
}) {
  const [rooms, setRooms] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guests, setGuests] = useState(1);
  const [bedPreference, setBedPreference] = useState('Single');
  const [extraBreakfast, setExtraBreakfast] = useState(false);
  
  const [bookingForm, setBookingForm] = useState({
    name: '',
    phone: '',
    email: '',
    paymentMethod: 'CASH',
    notes: ''
  });
  
  const [proofUrl, setProofUrl] = useState(null);
  const [uploadingProof, setUploadingProof] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeBookings, setActiveBookings] = useState([]);

  // Fetch rooms from hotel_rooms table
  useEffect(() => {
    supabase.from('hotel_rooms').select('*').eq('business_slug', params.slug)
      .then(({ data: roomData, error }) => {
        if (!error && roomData && roomData.length > 0) {
          setRooms(roomData);
        } else {
          // Mock rooms if database is empty for template preview
          setRooms([
            { id: '1', room_number: '101', room_type: 'Standard Room', price_per_night: 350000, status: 'CLEAN', description: 'Cozy room with standard amenities, high-speed WiFi, and working desk.' },
            { id: '2', room_number: '202', room_type: 'Deluxe Room', price_per_night: 550000, status: 'CLEAN', description: 'Spacious room with pool view, smart TV, mini fridge, and balcony.' },
            { id: '3', room_number: '303', room_type: 'Executive Suite', price_per_night: 950000, status: 'CLEAN', description: 'Luxury living with separate lounge area, bathtub, premium coffee maker, and city view.' }
          ]);
        }
      });
  }, [params.slug]);

  // Fetch customer's own active bookings
  useEffect(() => {
    const phone = localStorage.getItem(`hotel_phone_${params.slug}`);
    if (phone) {
      supabase.from('hotel_bookings')
        .select('*, hotel_rooms(room_number, room_type)')
        .eq('business_slug', params.slug)
        .eq('customer_phone', phone)
        .order('created_at', { ascending: false })
        .then(({ data: bookings }) => {
          if (bookings) setActiveBookings(bookings);
        });
    }
  }, [params.slug, isSubmitting]);

  // Calculations
  const durationNights = useMemo(() => {
    if (!checkIn || !checkOut) return 0;
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const diffTime = end.getTime() - start.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  }, [checkIn, checkOut]);

  const totalRoomPrice = useMemo(() => {
    if (!selectedRoom || durationNights <= 0) return 0;
    return selectedRoom.price_per_night * durationNights;
  }, [selectedRoom, durationNights]);

  const breakfastPrice = useMemo(() => {
    if (!extraBreakfast || durationNights <= 0) return 0;
    return 75000 * guests * durationNights;
  }, [extraBreakfast, guests, durationNights]);

  const grandTotal = useMemo(() => {
    return totalRoomPrice + breakfastPrice;
  }, [totalRoomPrice, breakfastPrice]);

  const handleProofUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingProof(true);
    try {
      const path = `${params.slug}/hotel_proof_${Date.now()}_${file.name.replace(/\s/g,'_')}`;
      const { error: uploadError } = await supabase.storage.from('portofolio').upload(path, file);
      if (uploadError) throw uploadError;
      const { data: res } = supabase.storage.from('portofolio').getPublicUrl(path);
      setProofUrl(res.publicUrl);
    } catch (err) {
      alert('Gagal upload bukti transfer: ' + err.message);
    } finally {
      setUploadingProof(false);
    }
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    if (!checkIn || !checkOut || durationNights <= 0) return alert('Silakan tentukan tanggal inap yang valid!');
    if (!selectedRoom) return alert('Silakan pilih kamar terlebih dahulu!');
    if (!bookingForm.name.trim()) return alert('Nama lengkap wajib diisi!');
    if (!bookingForm.phone.trim()) return alert('Nomor WhatsApp wajib diisi!');
    if (bookingForm.paymentMethod === 'TRANSFER' && !proofUrl) return alert('Silakan upload bukti transfer!');

    setIsSubmitting(true);
    const cleanPhone = bookingForm.phone.replace(/\D/g, '').replace(/^0/, '62');

    try {
      // 1. Insert into hotel_bookings
      const { data: bookingData, error: bookingError } = await supabase.from('hotel_bookings').insert({
        business_slug: params.slug,
        customer_name: bookingForm.name,
        customer_phone: cleanPhone,
        room_id: selectedRoom.id === '1' || selectedRoom.id === '2' || selectedRoom.id === '3' ? null : selectedRoom.id,
        check_in: checkIn,
        check_out: checkOut,
        status: 'PENDING',
        guests_count: guests,
        bed_preference: bedPreference,
        extra_breakfast: extraBreakfast,
        total_price: grandTotal,
        extra_charges: JSON.stringify([{ item: 'Kamar ' + selectedRoom.room_type, cost: totalRoomPrice }, { item: 'Extra Breakfast', cost: breakfastPrice }])
      }).select().single();

      if (bookingError) throw bookingError;

      // 2. Also insert into industrial_reservations for global notifications & dashboard integrations
      const serviceNamePayload = `[HOTEL] Booking Kamar ${selectedRoom.room_number || ''} (${selectedRoom.room_type}) - ${durationNights} Malam - ${guests} Tamu - Bed: ${bedPreference}${extraBreakfast ? ' + Breakfast' : ''}`;
      const { error: resError } = await supabase.from('industrial_reservations').insert({
        business_slug: params.slug,
        customer_name: bookingForm.name,
        customer_whatsapp: cleanPhone,
        service_name: serviceNamePayload,
        booking_date: checkIn,
        booking_time: '14:00:00', // standard hotel checkin time
        payment_method: bookingForm.paymentMethod === 'TRANSFER' ? 'QR ONLINE' : 'CASH',
        proof_url: proofUrl,
        total_price: grandTotal,
        status: 'PENDING'
      });

      if (resError) throw resError;

      // Save phone to localStorage
      localStorage.setItem(`hotel_phone_${params.slug}`, cleanPhone);

      // WhatsApp notification
      const waMsg = `Halo Admin ${data.settings?.studio_name || 'Hotel'} 👋\n\nBOOKING HOTEL BARU!\n\n🛏️ *Kamar:* ${selectedRoom.room_type} (No: ${selectedRoom.room_number || 'TBA'})\n📅 *Check-In:* ${checkIn}\n📅 *Check-Out:* ${checkOut} (${durationNights} Malam)\n👥 *Tamu:* ${guests} orang\n🛌 *Bed:* ${bedPreference}\n🍳 *Extra Breakfast:* ${extraBreakfast ? 'Ya' : 'Tidak'}\n\n👤 *Atas Nama:* ${bookingForm.name}\n📞 *WhatsApp:* ${cleanPhone}\n💰 *Total Bayar:* Rp ${grandTotal.toLocaleString('id-ID')}\n💳 *Metode:* ${bookingForm.paymentMethod}\n\n${proofUrl ? `📷 *Bukti Bayar:* ${proofUrl}` : '💵 Bayar saat Check-In'}\n\nMohon segera dikonfirmasi. Terima kasih!`;
      const waLink = `https://api.whatsapp.com/send?phone=${data.settings?.whatsapp_notif || data.settings?.whatsapp_number || ''}&text=${encodeURIComponent(waMsg)}`;
      
      alert('🎉 Booking Anda berhasil dikirim! Silakan konfirmasi via WhatsApp.');
      window.location.href = waLink;

      // Reset state
      setSelectedRoom(null);
      setCheckIn('');
      setCheckOut('');
      setGuests(1);
      setExtraBreakfast(false);
      setBookingForm(prev => ({ ...prev, name: '', phone: '', email: '', notes: '' }));
      setProofUrl(null);
    } catch (err) {
      alert('Booking gagal: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const pColor = data.prefs?.primary_color || '#10B981'; // default emerald for hotel
  const cBg = data.prefs?.card_bg_color || '#1E293B';
  const tColor = data.prefs?.text_color || '#F8FAFC';

  return (
    <div className="min-h-screen bg-slate-950 pb-20 text-slate-100 font-sans" style={{ fontFamily: "'Outfit', sans-serif" }}>
      {/* Hero Banner */}
      <div className="relative h-72 md:h-96 bg-cover bg-center flex items-end" style={{ backgroundImage: `linear-gradient(to bottom, rgba(15, 23, 42, 0.4), rgba(15, 23, 42, 0.95)), url('https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&q=80&w=1200')` }}>
        <div className="max-w-6xl mx-auto px-6 pb-8 w-full flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2 text-emerald-400 font-semibold uppercase tracking-wider text-xs">
              <Sparkles size={16} /> Luxury Stay & Hospitality
            </div>
            <h1 className="text-3xl md:text-5xl font-black tracking-tight">{data.settings?.studio_name || 'Hotel Global'}</h1>
            <p className="text-slate-400 text-sm md:text-base mt-2 flex items-center gap-1">
              <MapPin size={16} className="text-emerald-400" /> {data.settings?.address || 'Indonesia'}
            </p>
          </div>
          <div className="bg-slate-900/80 backdrop-blur-md border border-slate-800 p-4 rounded-2xl flex items-center gap-3">
            <span className="text-emerald-400 font-bold text-2xl">4.8</span>
            <div className="text-xs text-slate-400">
              <div className="flex text-amber-400">★ ★ ★ ★ ★</div>
              <div>Berdasarkan 120+ ulasan tamu</div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Room list & Details */}
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Bed className="text-emerald-400" /> Pilih Tipe Kamar Huni
          </h2>

          <div className="grid grid-cols-1 gap-6">
            {rooms.map(room => (
              <div key={room.id} className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden hover:border-emerald-500/30 transition-all duration-300 flex flex-col md:flex-row shadow-xl">
                <div className="md:w-1/3 relative h-48 md:h-auto bg-cover bg-center" style={{ backgroundImage: `url(${room.room_type.includes('Suite') ? 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&q=80&w=600' : room.room_type.includes('Deluxe') ? 'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&q=80&w=600' : 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&q=80&w=600'})` }}>
                  <span className="absolute top-3 left-3 bg-slate-900/90 text-emerald-400 text-xs px-3 py-1 rounded-full font-bold border border-emerald-500/20">
                    Rp {room.price_per_night.toLocaleString('id-ID')} / Malam
                  </span>
                </div>
                <div className="p-6 md:w-2/3 flex flex-col justify-between">
                  <div>
                    <h3 className="text-xl font-bold">{room.room_type} (No: {room.room_number})</h3>
                    <p className="text-slate-400 text-xs mt-2 leading-relaxed">{room.description || 'Fasilitas lengkap dengan AC, TV, kamar mandi dalam, perlengkapan mandi premium, air minum, dan pembersihan harian.'}</p>
                    <div className="flex gap-4 mt-4 text-xs text-slate-400">
                      <span className="flex items-center gap-1"><Users size={14} className="text-emerald-400" /> Max 2 Dewasa</span>
                      <span className="flex items-center gap-1"><Coffee size={14} className="text-emerald-400" /> WiFi Gratis</span>
                      <span className="flex items-center gap-1"><ShieldCheck size={14} className="text-emerald-400" /> Breakfast Option</span>
                    </div>
                  </div>
                  <button 
                    onClick={() => setSelectedRoom(room)}
                    className={`mt-6 py-3 px-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${selectedRoom?.id === room.id ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 hover:bg-slate-700 text-slate-100'}`}
                  >
                    {selectedRoom?.id === room.id ? 'Terpilih ✓' : 'Pilih Kamar'} <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column - Booking Form */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 h-fit shadow-xl space-y-6">
          <h3 className="text-xl font-bold flex items-center gap-2 border-b border-slate-800 pb-3">
            <Calendar className="text-emerald-400" /> Detail Booking
          </h3>
          
          <div className="space-y-4">
            <div>
              <label className="block text-xs text-slate-400 font-semibold uppercase tracking-wider mb-2">Tanggal Check-In</label>
              <input 
                type="date" 
                value={checkIn}
                min={new Date().toISOString().split('T')[0]}
                onChange={e => setCheckIn(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 outline-none focus:border-emerald-500" 
              />
            </div>
            
            <div>
              <label className="block text-xs text-slate-400 font-semibold uppercase tracking-wider mb-2">Tanggal Check-Out</label>
              <input 
                type="date" 
                value={checkOut}
                min={checkIn || new Date().toISOString().split('T')[0]}
                onChange={e => setCheckOut(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 outline-none focus:border-emerald-500" 
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-400 font-semibold uppercase tracking-wider mb-2">Jumlah Tamu</label>
                <select 
                  value={guests} 
                  onChange={e => setGuests(parseInt(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 outline-none focus:border-emerald-500"
                >
                  <option value="1">1 Orang</option>
                  <option value="2">2 Orang</option>
                  <option value="3">3 Orang</option>
                  <option value="4">4 Orang</option>
                </select>
              </div>
              
              <div>
                <label className="block text-xs text-slate-400 font-semibold uppercase tracking-wider mb-2">Tipe Ranjang</label>
                <select 
                  value={bedPreference} 
                  onChange={e => setBedPreference(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 outline-none focus:border-emerald-500"
                >
                  <option value="Single">Single Bed</option>
                  <option value="Double">Double Bed</option>
                  <option value="Twin">Twin Bed</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between bg-slate-950 border border-slate-800 p-4 rounded-xl mt-2">
              <div className="flex items-center gap-2">
                <Coffee className="text-emerald-400" />
                <div>
                  <p className="text-sm font-semibold">Extra Breakfast</p>
                  <p className="text-xs text-slate-400">Rp 75k / pax / hari</p>
                </div>
              </div>
              <input 
                type="checkbox" 
                checked={extraBreakfast}
                onChange={e => setExtraBreakfast(e.target.checked)}
                className="w-5 h-5 accent-emerald-500"
              />
            </div>
          </div>

          {selectedRoom && durationNights > 0 && (
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex justify-between text-xs text-slate-400">
                <span>{selectedRoom.room_type} ({durationNights} malam)</span>
                <span>Rp {totalRoomPrice.toLocaleString('id-ID')}</span>
              </div>
              {extraBreakfast && (
                <div className="flex justify-between text-xs text-slate-400">
                  <span>Extra Breakfast ({guests} tamu)</span>
                  <span>Rp {breakfastPrice.toLocaleString('id-ID')}</span>
                </div>
              )}
              <div className="flex justify-between font-bold border-t border-slate-800 pt-2 text-sm">
                <span>Total Estimasi</span>
                <span className="text-emerald-400">Rp {grandTotal.toLocaleString('id-ID')}</span>
              </div>
            </div>
          )}

          {/* Guest Contact & Booking Form */}
          <form onSubmit={handleBookingSubmit} className="space-y-4 pt-4 border-t border-slate-800">
            <div>
              <label className="block text-xs text-slate-400 font-semibold mb-1">Nama Lengkap Sesuai KTP</label>
              <input 
                type="text" 
                required
                placeholder="Contoh: Budi Santoso"
                value={bookingForm.name}
                onChange={e => setBookingForm(prev => ({ ...prev, name: e.target.value }))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 outline-none focus:border-emerald-500 text-sm" 
              />
            </div>
            
            <div>
              <label className="block text-xs text-slate-400 font-semibold mb-1">Nomor WhatsApp Aktif</label>
              <input 
                type="tel" 
                required
                placeholder="Contoh: 08123456789"
                value={bookingForm.phone}
                onChange={e => setBookingForm(prev => ({ ...prev, phone: e.target.value }))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 outline-none focus:border-emerald-500 text-sm" 
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 font-semibold mb-1">Metode Pembayaran</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setBookingForm(prev => ({ ...prev, paymentMethod: 'CASH' }))}
                  className={`p-3 rounded-xl border text-center font-bold text-xs transition-all ${bookingForm.paymentMethod === 'CASH' ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400' : 'border-slate-800 bg-slate-950 hover:bg-slate-800'}`}
                >
                  Bayar di Hotel
                </button>
                <button
                  type="button"
                  onClick={() => setBookingForm(prev => ({ ...prev, paymentMethod: 'TRANSFER' }))}
                  className={`p-3 rounded-xl border text-center font-bold text-xs transition-all ${bookingForm.paymentMethod === 'TRANSFER' ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400' : 'border-slate-800 bg-slate-950 hover:bg-slate-800'}`}
                >
                  Transfer Bank
                </button>
              </div>
            </div>

            {bookingForm.paymentMethod === 'TRANSFER' && (
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                <p className="text-xs text-slate-400 leading-relaxed">
                  Silakan transfer senilai total tagihan ke Rekening Hotel:<br />
                  <strong>Mandiri 123-00-9876543-2</strong><br />
                  a.n. PT Hospitality Sukses Makmur
                </p>
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={handleProofUpload}
                  className="w-full text-xs text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-slate-800 file:text-slate-200 hover:file:bg-slate-700" 
                />
                {uploadingProof && <p className="text-xs text-emerald-400 animate-pulse">Mengunggah bukti...</p>}
                {proofUrl && <p className="text-xs text-emerald-400">Bukti transfer terunggah ✓</p>}
              </div>
            )}

            <button 
              type="submit" 
              disabled={isSubmitting || !selectedRoom || durationNights <= 0}
              className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-800 disabled:text-slate-600 text-slate-950 py-4 px-6 rounded-2xl font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all mt-4"
            >
              {isSubmitting ? <Loader2 className="animate-spin" size={18} /> : 'Konfirmasi Booking'}
            </button>
          </form>
        </div>
      </div>

      {/* Booking History Section */}
      {activeBookings.length > 0 && (
        <div className="max-w-6xl mx-auto px-6 mt-12 space-y-6">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <CheckCircle className="text-emerald-400" /> Riwayat Booking Anda
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {activeBookings.map(b => (
              <div key={b.id} className="bg-slate-900 border border-slate-800 p-6 rounded-3xl flex justify-between items-start">
                <div>
                  <h4 className="font-bold text-lg">{b.hotel_rooms?.room_type || 'Kamar Inap'}</h4>
                  <p className="text-xs text-slate-400 mt-1">In: {new Date(b.check_in).toLocaleDateString('id-ID')} | Out: {new Date(b.check_out).toLocaleDateString('id-ID')}</p>
                  <p className="text-xs text-slate-400">Tamu: {b.guests_count} orang ({b.bed_preference} Bed)</p>
                  <p className="text-xs font-bold text-emerald-400 mt-3">Total: Rp {b.total_price.toLocaleString('id-ID')}</p>
                </div>
                <span className={`text-xs px-3 py-1 rounded-full font-bold ${b.status === 'APPROVED' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'}`}>
                  {b.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
