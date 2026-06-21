"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { Smartphone, Laptop, Wrench, Shield, CheckCircle, ArrowRight, Star, RefreshCw, Cpu, Database, Info, Loader2, Sparkles, MessageCircle } from 'lucide-react';

export default function GadgetCustomerPage({
  data,
  params,
  handleOmniAction,
  platformStatus,
  platformMsg,
  hiddenMenus,
  loadAll
}) {
  const [selectedBrand, setSelectedBrand] = useState('All');
  const [selectedSpec, setSelectedSpec] = useState('All');
  const [activeTab, setActiveTab] = useState('catalog'); // catalog, repair, trade-in
  
  // Repair Form State
  const [repairForm, setRepairForm] = useState({
    name: '',
    phone: '',
    deviceName: '',
    deviceSerial: '',
    issue: '',
    estimatedCost: 150000
  });
  const [isSubmittingRepair, setIsSubmittingRepair] = useState(false);
  const [activeRepairs, setActiveRepairs] = useState([]);

  // Trade-in Calculator State
  const [tradeInForm, setTradeInForm] = useState({
    name: '',
    phone: '',
    deviceModel: '',
    deviceSerial: '',
    grade: 'A',
    marketValue: 2000000
  });
  const [tradeInEstimate, setTradeInEstimate] = useState(null);
  const [isSubmittingTradeIn, setIsSubmittingTradeIn] = useState(false);

  // Specifications/RAM filters
  const specFilters = ['All', '8GB RAM', '16GB RAM', '128GB Storage', '256GB Storage', '512GB Storage'];

  // Catalog Products
  const products = useMemo(() => {
    return (data.products || []).filter(p => {
      const brandMatch = selectedBrand === 'All' || p.brand === selectedBrand || p.category === selectedBrand;
      const specMatch = selectedSpec === 'All' || p.description?.includes(selectedSpec) || p.name?.includes(selectedSpec);
      return brandMatch && specMatch;
    });
  }, [data.products, selectedBrand, selectedSpec]);

  // List of brands from product list
  const brands = useMemo(() => {
    const list = new Set(['All']);
    (data.products || []).forEach(p => {
      if (p.brand) list.add(p.brand);
      if (p.category) list.add(p.category);
    });
    return Array.from(list);
  }, [data.products]);

  // Fetch active repairs for this user
  useEffect(() => {
    const phone = localStorage.getItem(`gadget_phone_${params.slug}`);
    if (phone) {
      supabase.from('gadget_repairs')
        .select('*')
        .eq('business_slug', params.slug)
        .eq('customer_phone', phone)
        .order('created_at', { ascending: false })
        .then(({ data: repairs }) => {
          if (repairs) setActiveRepairs(repairs);
        });
    }
  }, [params.slug, isSubmittingRepair]);

  // Calculate trade-in value
  const calculatedTradeInValue = useMemo(() => {
    const market = Number(tradeInForm.marketValue) || 0;
    if (tradeInForm.grade === 'A') return Math.round(market * 0.90);
    if (tradeInForm.grade === 'B') return Math.round(market * 0.80);
    if (tradeInForm.grade === 'C') return Math.round(market * 0.65);
    return Math.round(market * 0.45);
  }, [tradeInForm.marketValue, tradeInForm.grade]);

  const handleRepairSubmit = async (e) => {
    e.preventDefault();
    if (!repairForm.name.trim() || !repairForm.phone.trim() || !repairForm.deviceName.trim() || !repairForm.issue.trim()) {
      return alert('Mohon isi semua data wajib!');
    }
    setIsSubmittingRepair(true);
    const cleanPhone = repairForm.phone.replace(/\D/g, '').replace(/^0/, '62');

    try {
      const { error: dbErr } = await supabase.from('gadget_repairs').insert({
        business_slug: params.slug,
        customer_name: repairForm.name,
        customer_phone: cleanPhone,
        device_name: repairForm.deviceName,
        device_serial: repairForm.deviceSerial || null,
        issue_description: repairForm.issue,
        estimated_cost: repairForm.estimatedCost,
        status: 'PENDING'
      });
      if (dbErr) throw dbErr;

      // also insert to industrial_reservations
      const serviceNamePayload = `[SERVIS] Antrean Servis Gadget: ${repairForm.deviceName} - Masalah: ${repairForm.issue}`;
      await supabase.from('industrial_reservations').insert({
        business_slug: params.slug,
        customer_name: repairForm.name,
        customer_whatsapp: cleanPhone,
        service_name: serviceNamePayload,
        booking_date: new Date().toISOString().split('T')[0],
        booking_time: new Date().toTimeString().split(' ')[0],
        payment_method: 'CASH',
        total_price: repairForm.estimatedCost,
        status: 'PENDING'
      });

      localStorage.setItem(`gadget_phone_${params.slug}`, cleanPhone);

      const waMsg = `Halo Admin ${data.settings?.studio_name || 'Gadget Shop'} 👋\n\nBOOKING SERVIS GADGET BARU!\n\n📱 *Perangkat:* ${repairForm.deviceName}\n🔑 *IMEI/SN:* ${repairForm.deviceSerial || '-'}\n⚠️ *Kerusakan:* ${repairForm.issue}\n💰 *Estimasi Biaya:* Rp ${repairForm.estimatedCost.toLocaleString('id-ID')}\n\n👤 *Pelanggan:* ${repairForm.name}\n📞 *WhatsApp:* ${cleanPhone}\n\nMohon antrean dikonfirmasi. Terima kasih!`;
      const waLink = `https://api.whatsapp.com/send?phone=${data.settings?.whatsapp_notif || data.settings?.whatsapp_number || ''}&text=${encodeURIComponent(waMsg)}`;
      
      alert('🎉 Tiket servis Anda berhasil dibuat!');
      window.location.href = waLink;

      setRepairForm({ name: '', phone: '', deviceName: '', deviceSerial: '', issue: '', estimatedCost: 150000 });
    } catch (err) {
      alert('Booking servis gagal: ' + err.message);
    } finally {
      setIsSubmittingRepair(false);
    }
  };

  const handleTradeInSubmit = async (e) => {
    e.preventDefault();
    if (!tradeInForm.name.trim() || !tradeInForm.phone.trim() || !tradeInForm.deviceModel.trim()) {
      return alert('Mohon lengkapi formulir taksiran!');
    }
    setIsSubmittingTradeIn(true);
    const cleanPhone = tradeInForm.phone.replace(/\D/g, '').replace(/^0/, '62');
    const voucherCode = `TI-${params.slug.substring(0, 3).toUpperCase()}-${Date.now().toString().slice(-6)}`;

    try {
      const { error: dbErr } = await supabase.from('gadget_trade_ins').insert({
        business_slug: params.slug,
        customer_name: tradeInForm.name,
        customer_phone: cleanPhone,
        device_model: tradeInForm.deviceModel,
        device_serial: tradeInForm.deviceSerial || null,
        condition_grade: tradeInForm.grade,
        appraised_value: calculatedTradeInValue,
        voucher_code: voucherCode,
        status: 'PENDING'
      });
      if (dbErr) throw dbErr;

      // also insert to industrial_reservations as an offer / voucher booking
      const serviceNamePayload = `[TRADE-IN] Taksiran Tukar Tambah: ${tradeInForm.deviceModel} (Grade ${tradeInForm.grade}) - Kode Voucher: ${voucherCode}`;
      await supabase.from('industrial_reservations').insert({
        business_slug: params.slug,
        customer_name: tradeInForm.name,
        customer_whatsapp: cleanPhone,
        service_name: serviceNamePayload,
        booking_date: new Date().toISOString().split('T')[0],
        booking_time: new Date().toTimeString().split(' ')[0],
        payment_method: 'CASH',
        total_price: calculatedTradeInValue,
        status: 'PENDING'
      });

      localStorage.setItem(`gadget_phone_${params.slug}`, cleanPhone);

      const waMsg = `Halo Admin ${data.settings?.studio_name || 'Gadget Shop'} 👋\n\nAJUAN TUKAR TAMBAH (TRADE-IN)!\n\n♻️ *Perangkat:* ${tradeInForm.deviceModel}\n🔑 *IMEI/SN:* ${tradeInForm.deviceSerial || '-'}\n📊 *Kondisi:* Grade ${tradeInForm.grade}\n💰 *Taksiran Nilai:* Rp ${calculatedTradeInValue.toLocaleString('id-ID')}\n🎟️ *Kode Voucher:* ${voucherCode}\n\n👤 *Pelanggan:* ${tradeInForm.name}\n📞 *WhatsApp:* ${cleanPhone}\n\nSaya ingin menukarkan unit ini ke toko Anda. Terima kasih!`;
      const waLink = `https://api.whatsapp.com/send?phone=${data.settings?.whatsapp_notif || data.settings?.whatsapp_number || ''}&text=${encodeURIComponent(waMsg)}`;

      setTradeInEstimate({ code: voucherCode, value: calculatedTradeInValue });
      alert(`🎉 Taksiran nilai berhasil! Simpan Kode Voucher Anda: ${voucherCode}`);
      window.location.href = waLink;
    } catch (err) {
      alert('Tukar tambah gagal disimpan: ' + err.message);
    } finally {
      setIsSubmittingTradeIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 pb-20 text-slate-100 font-sans" style={{ fontFamily: "'Outfit', sans-serif" }}>
      {/* Cyber Hero Banner */}
      <div className="relative h-64 md:h-80 bg-cover bg-center flex items-end" style={{ backgroundImage: `linear-gradient(to bottom, rgba(15, 23, 42, 0.5), rgba(15, 23, 42, 0.98)), url('https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&q=80&w=1200')` }}>
        <div className="max-w-6xl mx-auto px-6 pb-6 w-full flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2 text-cyan-400 font-semibold uppercase tracking-wider text-xs">
              <Shield size={16} /> Certified Gadgets & Premium Service
            </div>
            <h1 className="text-3xl md:text-5xl font-black tracking-tight">{data.settings?.studio_name || 'Gadget & Tech Store'}</h1>
            <p className="text-slate-400 text-sm mt-2 flex items-center gap-1">
              <Smartphone size={16} className="text-cyan-400" /> {data.settings?.address || 'Indonesia'}
            </p>
          </div>
          
          <div className="flex gap-2 bg-slate-900 border border-slate-800 p-1 rounded-2xl">
            <button 
              onClick={() => setActiveTab('catalog')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === 'catalog' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Katalog HP & Laptop
            </button>
            <button 
              onClick={() => setActiveTab('repair')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === 'repair' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Booking Servis
            </button>
            <button 
              onClick={() => setActiveTab('tradein')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === 'tradein' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Tukar Tambah
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 mt-8">
        {activeTab === 'catalog' && (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-4 items-center justify-between">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <Smartphone className="text-cyan-400" /> Unit Tersedia
              </h2>
              {/* Filters */}
              <div className="flex flex-wrap gap-2">
                {brands.map(b => (
                  <button
                    key={b}
                    onClick={() => setSelectedBrand(b)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${selectedBrand === b ? 'bg-cyan-500 text-slate-950' : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'}`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {products.length > 0 ? (
                products.map(p => (
                  <div key={p.id} className="bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col justify-between hover:border-cyan-500/30 transition-all shadow-lg">
                    <div>
                      <div className="h-40 bg-slate-950 rounded-2xl flex items-center justify-center text-slate-700 relative overflow-hidden mb-4 bg-cover bg-center" style={{ backgroundImage: `url(${p.image_url || 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&q=80&w=200'})` }}>
                        {!p.image_url && <Smartphone size={48} />}
                      </div>
                      <span className="text-xs text-cyan-400 font-bold uppercase tracking-wider">{p.brand || 'Premium Unit'}</span>
                      <h3 className="text-lg font-bold mt-1">{p.name}</h3>
                      <p className="text-xs text-slate-400 mt-2 leading-relaxed h-12 overflow-hidden">{p.description || 'Spesifikasi standar pabrik. Kondisi baru garansi resmi Indonesia.'}</p>
                      
                      <div className="flex gap-2 mt-4">
                        <span className="flex items-center gap-1 bg-slate-950 border border-slate-800 px-2 py-1 rounded-md text-[10px] text-slate-400">
                          <Cpu size={10} className="text-cyan-400" /> Ram & SoC Check
                        </span>
                        <span className="flex items-center gap-1 bg-slate-950 border border-slate-800 px-2 py-1 rounded-md text-[10px] text-slate-400">
                          <Database size={10} className="text-cyan-400" /> Storage Ready
                        </span>
                      </div>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-slate-800/50 pt-4">
                      <div>
                        <p className="text-[10px] text-slate-400">Harga Tunai</p>
                        <p className="text-sm font-black text-cyan-400">Rp {p.price?.toLocaleString('id-ID') || 'N/A'}</p>
                      </div>
                      <button 
                        onClick={() => {
                          const waMsg = `Halo Admin ${data.settings?.studio_name || 'Gadget Shop'} 👋\n\nSaya tertarik dengan produk:\n📱 *Perangkat:* ${p.name}\n💰 *Harga:* Rp ${p.price?.toLocaleString('id-ID')}\n\nApakah stok unit ini masih ready?`;
                          window.location.href = `https://api.whatsapp.com/send?phone=${data.settings?.whatsapp_notif || data.settings?.whatsapp_number || ''}&text=${encodeURIComponent(waMsg)}`;
                        }}
                        className="bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-bold text-xs py-2.5 px-4 rounded-xl flex items-center gap-1 transition-all"
                      >
                        Beli Unit <ArrowRight size={14} />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-3 text-center py-20 text-slate-500 border border-dashed border-slate-800 rounded-3xl">
                  Tidak ada unit gadget yang cocok dengan filter aktif.
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'repair' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <Wrench className="text-cyan-400" /> Form Booking Antrean Servis Gadget
              </h2>
              <form onSubmit={handleRepairSubmit} className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-400 font-semibold mb-1">Nama Lengkap</label>
                    <input 
                      type="text" required placeholder="Contoh: Andi Wijaya"
                      value={repairForm.name}
                      onChange={e => setRepairForm(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 outline-none focus:border-cyan-500 text-sm" 
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 font-semibold mb-1">Nomor WhatsApp</label>
                    <input 
                      type="tel" required placeholder="Contoh: 08129876543"
                      value={repairForm.phone}
                      onChange={e => setRepairForm(prev => ({ ...prev, phone: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 outline-none focus:border-cyan-500 text-sm" 
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-400 font-semibold mb-1">Tipe Device / Gadget</label>
                    <input 
                      type="text" required placeholder="Contoh: iPhone 14 Pro Max / Asus ROG"
                      value={repairForm.deviceName}
                      onChange={e => setRepairForm(prev => ({ ...prev, deviceName: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 outline-none focus:border-cyan-500 text-sm" 
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 font-semibold mb-1">Serial Number / IMEI (Opsional)</label>
                    <input 
                      type="text" placeholder="Masukkan 15 digit IMEI"
                      value={repairForm.deviceSerial}
                      onChange={e => setRepairForm(prev => ({ ...prev, deviceSerial: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 outline-none focus:border-cyan-500 text-sm" 
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 font-semibold mb-1">Deskripsi Kerusakan</label>
                  <textarea 
                    rows="3" required placeholder="Jelaskan kendala: layar pecah, tidak bisa dicas, bootloop..."
                    value={repairForm.issue}
                    onChange={e => setRepairForm(prev => ({ ...prev, issue: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 outline-none focus:border-cyan-500 text-sm"
                  ></textarea>
                </div>

                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Info size={16} className="text-cyan-400" />
                    <span className="text-xs text-slate-400">Estimasi biaya perbaikan awal jasa (di luar sparepart)</span>
                  </div>
                  <span className="text-sm font-black text-cyan-400">Rp 150.000</span>
                </div>

                <button 
                  type="submit" disabled={isSubmittingRepair}
                  className="w-full bg-cyan-500 hover:bg-cyan-600 disabled:bg-slate-800 text-slate-950 font-bold py-4 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all"
                >
                  {isSubmittingRepair ? <Loader2 className="animate-spin" /> : 'Kirim Booking Antrean'}
                </button>
              </form>
            </div>

            {/* Repair List */}
            <div className="space-y-6">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <CheckCircle className="text-cyan-400" /> Tiket Servis Aktif Anda
              </h3>
              {activeRepairs.length > 0 ? (
                activeRepairs.map(r => (
                  <div key={r.id} className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-3 shadow-md">
                    <div className="flex justify-between items-center">
                      <h4 className="font-bold text-sm">{r.device_name}</h4>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${r.status === 'READY' || r.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'}`}>
                        {r.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">{r.issue_description}</p>
                    <div className="flex justify-between items-center text-[10px] border-t border-slate-800/50 pt-2">
                      <span className="text-slate-400">Estimasi Biaya Jasa:</span>
                      <span className="font-bold text-cyan-400">Rp {r.estimated_cost?.toLocaleString('id-ID')}</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-10 border border-slate-800 rounded-3xl text-slate-500 text-xs">
                  Tidak ada tiket servis aktif terikat nomor Anda.
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'tradein' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <RefreshCw className="text-cyan-400" /> Kalkulator Taksiran Tukar Tambah (Trade-In)
              </h2>
              
              <form onSubmit={handleTradeInSubmit} className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-400 font-semibold mb-1">Nama Pemilik</label>
                    <input 
                      type="text" required placeholder="Contoh: Rian Pratama"
                      value={tradeInForm.name}
                      onChange={e => setTradeInForm(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 outline-none focus:border-cyan-500 text-sm" 
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 font-semibold mb-1">Nomor WhatsApp</label>
                    <input 
                      type="tel" required placeholder="Contoh: 08128765432"
                      value={tradeInForm.phone}
                      onChange={e => setTradeInForm(prev => ({ ...prev, phone: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 outline-none focus:border-cyan-500 text-sm" 
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-400 font-semibold mb-1">Model Device / Gadget Bekas</label>
                    <input 
                      type="text" required placeholder="Contoh: iPhone 12 Pro 128GB"
                      value={tradeInForm.deviceModel}
                      onChange={e => setTradeInForm(prev => ({ ...prev, deviceModel: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 outline-none focus:border-cyan-500 text-sm" 
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 font-semibold mb-1">IMEI / SN (Opsional)</label>
                    <input 
                      type="text" placeholder="Masukkan serial number jika ada"
                      value={tradeInForm.deviceSerial}
                      onChange={e => setTradeInForm(prev => ({ ...prev, deviceSerial: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 outline-none focus:border-cyan-500 text-sm" 
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-400 font-semibold mb-1">Kondisi Fisik & Fungsi (Grade)</label>
                    <select 
                      value={tradeInForm.grade}
                      onChange={e => setTradeInForm(prev => ({ ...prev, grade: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 outline-none focus:border-cyan-500 text-sm"
                    >
                      <option value="A">Grade A (Mulus 99%, Semua Fitur Lancar)</option>
                      <option value="B">Grade B (Lecet Halus, Fungsi Normal)</option>
                      <option value="C">Grade C (Lecet Pemakaian, Layar Shadow)</option>
                      <option value="D">Grade D (Kondisi Retak/Fungsi Rusak)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 font-semibold mb-1">Perkiraan Harga Pasar Baru/Seken Normal</label>
                    <input 
                      type="number" required placeholder="Masukkan harga seken wajar"
                      value={tradeInForm.marketValue}
                      onChange={e => setTradeInForm(prev => ({ ...prev, marketValue: parseInt(e.target.value) || 0 }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 outline-none focus:border-cyan-500 text-sm" 
                    />
                  </div>
                </div>

                <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 flex justify-between items-center">
                  <div>
                    <h4 className="font-bold text-sm">Estimasi Nilai Taksiran Tukar Tambah</h4>
                    <p className="text-[10px] text-slate-400 mt-1">Gunakan kode voucher ini sebagai diskon pembelian unit baru di POS Kasir</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-black text-emerald-400">Rp {calculatedTradeInValue.toLocaleString('id-ID')}</p>
                  </div>
                </div>

                <button 
                  type="submit" disabled={isSubmittingTradeIn}
                  className="w-full bg-cyan-500 hover:bg-cyan-600 disabled:bg-slate-800 text-slate-950 font-bold py-4 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all"
                >
                  {isSubmittingTradeIn ? <Loader2 className="animate-spin" /> : 'Klaim Kode Voucher Taksiran'}
                </button>
              </form>
            </div>

            {/* Voucher Result Display */}
            <div>
              <h3 className="text-lg font-bold flex items-center gap-2 mb-4">
                <Info className="text-cyan-400" /> Hasil Taksiran Voucher Anda
              </h3>
              {tradeInEstimate ? (
                <div className="bg-slate-900 border border-cyan-500/20 rounded-3xl p-6 space-y-4 shadow-xl">
                  <div className="text-center py-4 border-2 border-dashed border-cyan-500/30 rounded-2xl bg-slate-950">
                    <p className="text-[10px] text-slate-400 uppercase tracking-widest">KODE VOUCHER ANDA</p>
                    <p className="text-xl font-mono font-black text-cyan-400 tracking-wider mt-1">{tradeInEstimate.code}</p>
                  </div>
                  <div className="space-y-2 text-xs text-slate-400 border-t border-slate-800 pt-4">
                    <div className="flex justify-between">
                      <span>Nilai Taksiran Potongan:</span>
                      <span className="font-bold text-slate-100">Rp {tradeInEstimate.value.toLocaleString('id-ID')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Status:</span>
                      <span className="font-bold text-amber-400">Menunggu Verifikasi Fisik</span>
                    </div>
                  </div>
                  <p className="text-[10px] text-slate-500 leading-relaxed">
                    *Tunjukkan kode voucher ini dan perangkat fisik Anda ke kasir / staff toko gadget kami untuk pengecekan fisik menyeluruh sebelum transaksi tukar tambah diselesaikan.
                  </p>
                </div>
              ) : (
                <div className="text-center py-10 border border-slate-800 rounded-3xl text-slate-500 text-xs">
                  Belum ada voucher taksiran aktif. Isi formulir kalkulator di samping.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
