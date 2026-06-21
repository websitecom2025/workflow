"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { Heart, Activity, Settings, Info, ShoppingBag, Plus, Sparkles, MessageCircle, Clock, CheckCircle, Flame, Star, Loader2 } from 'lucide-react';

export default function VapeCustomerPage({
  data,
  params,
  handleOmniAction,
  platformStatus,
  platformMsg,
  hiddenMenus,
  loadAll
}) {
  const [selectedType, setSelectedType] = useState('All'); // All, Saltnic, Freebase
  const [selectedProfile, setSelectedProfile] = useState('All'); // Menthol, Sweet, Creamy, Fruity
  const [activeTab, setActiveTab] = useState('liquids'); // liquids, tasting-log, vapor-bar
  
  // Tasting Log Preference State
  const [tastingLog, setTastingLog] = useState({
    name: '',
    phone: '',
    nicStrength: 'Saltnic',
    sweetness: 3,
    cooling: 3,
    throatHit: 3,
    profiles: []
  });
  const [isSavingTasting, setIsSavingTasting] = useState(false);
  const [hasTastingLog, setHasTastingLog] = useState(false);

  // Recoil Booking Form State
  const [recoilForm, setRecoilForm] = useState({
    name: '',
    phone: '',
    vaporista: 'Vaporista Pro',
    serviceType: 'Recoil Alien Clapton',
    wireType: 'Alien Clapton 24g',
    cottonType: 'Cotton Bacon Prime',
    price: 35000
  });
  const [isSubmittingRecoil, setIsSubmittingRecoil] = useState(false);
  const [activeRecoilBookings, setActiveRecoilBookings] = useState([]);

  // Fetch user tasting log and active coil builds
  useEffect(() => {
    const phone = localStorage.getItem(`vape_phone_${params.slug}`);
    if (phone) {
      // Tasting log check
      supabase.from('vape_liquid_preferences')
        .select('*')
        .eq('business_slug', params.slug)
        .eq('customer_phone', phone)
        .maybeSingle()
        .then(({ data: log }) => {
          if (log) {
            setTastingLog({
              name: log.customer_name,
              phone: log.customer_phone,
              nicStrength: log.nicotine_strength || 'Saltnic',
              sweetness: log.sweetness_pref,
              cooling: log.cooling_pref,
              throatHit: log.throat_hit_pref,
              profiles: log.preferred_flavor_profiles || []
            });
            setHasTastingLog(true);
          }
        });

      // Active coil service check
      supabase.from('vape_services_logs')
        .select('*')
        .eq('business_slug', params.slug)
        .eq('customer_name', phone) // or name matches
        .order('created_at', { ascending: false })
        .then(({ data: logs }) => {
          if (logs) setActiveRecoilBookings(logs);
        });
    }
  }, [params.slug, isSavingTasting, isSubmittingRecoil]);

  // Handle save tasting log
  const handleSaveTastingLog = async (e) => {
    e.preventDefault();
    if (!tastingLog.name.trim() || !tastingLog.phone.trim()) {
      return alert('Nama dan Nomor WhatsApp wajib diisi!');
    }
    setIsSavingTasting(true);
    const cleanPhone = tastingLog.phone.replace(/\D/g, '').replace(/^0/, '62');

    try {
      const { error: dbErr } = await supabase.from('vape_liquid_preferences').upsert({
        business_slug: params.slug,
        customer_name: tastingLog.name,
        customer_phone: cleanPhone,
        nicotine_strength: tastingLog.nicStrength,
        sweetness_pref: tastingLog.sweetness,
        cooling_pref: tastingLog.cooling,
        throat_hit_pref: tastingLog.throatHit,
        preferred_flavor_profiles: tastingLog.profiles
      }, { onConflict: 'business_slug,customer_phone' });

      if (dbErr) throw dbErr;

      localStorage.setItem(`vape_phone_${params.slug}`, cleanPhone);
      setHasTastingLog(true);
      alert('⭐ Tasting Log / Profil Rasa Anda berhasil disimpan! Kasir akan menyesuaikan rekomendasi liquid Anda.');
    } catch (err) {
      alert('Gagal menyimpan profil rasa: ' + err.message);
    } finally {
      setIsSavingTasting(false);
    }
  };

  // Handle submit recoil/rewick booking
  const handleRecoilSubmit = async (e) => {
    e.preventDefault();
    if (!recoilForm.name.trim() || !recoilForm.phone.trim()) {
      return alert('Mohon lengkapi data kontak Anda!');
    }
    setIsSubmittingRecoil(true);
    const cleanPhone = recoilForm.phone.replace(/\D/g, '').replace(/^0/, '62');
    const comm = Math.round(recoilForm.price * 0.40); // 40% commission for Vaporista

    try {
      // 1. insert to vape_services_logs
      const { error: dbErr } = await supabase.from('vape_services_logs').insert({
        business_slug: params.slug,
        customer_name: recoilForm.name,
        vaporista_name: recoilForm.vaporista,
        service_type: recoilForm.serviceType,
        wire_type: recoilForm.wireType,
        cotton_type: recoilForm.cottonType,
        service_price: recoilForm.price,
        commission_amount: comm,
        status: 'PENDING'
      });
      if (dbErr) throw dbErr;

      // 2. insert to industrial_reservations
      const serviceNamePayload = `[VAPOR_BAR] ${recoilForm.serviceType} - Kawat: ${recoilForm.wireType} - Kapas: ${recoilForm.cottonType} (Vaporista: ${recoilForm.vaporista})`;
      await supabase.from('industrial_reservations').insert({
        business_slug: params.slug,
        customer_name: recoilForm.name,
        customer_whatsapp: cleanPhone,
        service_name: serviceNamePayload,
        booking_date: new Date().toISOString().split('T')[0],
        booking_time: new Date().toTimeString().split(' ')[0],
        payment_method: 'CASH',
        total_price: recoilForm.price,
        status: 'PENDING'
      });

      localStorage.setItem(`vape_phone_${params.slug}`, cleanPhone);

      const waMsg = `Halo Admin ${data.settings?.studio_name || 'Vape Shop'} 👋\n\nBOOKING VAPOR BAR REC-OIL!\n\n🛠️ *Jasa:* ${recoilForm.serviceType}\n⚙️ *Kawat/Coil:* ${recoilForm.wireType}\n☁️ *Kapas:* ${recoilForm.cottonType}\n👨‍🎨 *Vaporista:* ${recoilForm.vaporista}\n💰 *Harga:* Rp ${recoilForm.price.toLocaleString('id-ID')}\n\n👤 *Costumer:* ${recoilForm.name}\n📞 *WhatsApp:* ${cleanPhone}\n\nMohon siapkan slot bar. Terima kasih!`;
      const waLink = `https://api.whatsapp.com/send?phone=${data.settings?.whatsapp_notif || data.settings?.whatsapp_number || ''}&text=${encodeURIComponent(waMsg)}`;

      alert('🎉 Booking slot Vapor Bar berhasil dikirim!');
      window.location.href = waLink;
      
      setRecoilForm(prev => ({ ...prev, name: '', phone: '' }));
    } catch (err) {
      alert('Gagal memesan recoil slot: ' + err.message);
    } finally {
      setIsSubmittingRecoil(false);
    }
  };

  const handleProfileToggle = (profile) => {
    setTastingLog(prev => {
      const current = prev.profiles || [];
      const updated = current.includes(profile)
        ? current.filter(p => p !== profile)
        : [...current, profile];
      return { ...prev, profiles: updated };
    });
  };

  // Filter products (liquids)
  const filteredProducts = useMemo(() => {
    return (data.products || []).filter(p => {
      const typeMatch = selectedType === 'All' || p.description?.toLowerCase().includes(selectedType.toLowerCase()) || p.category?.toLowerCase().includes(selectedType.toLowerCase());
      const profileMatch = selectedProfile === 'All' || p.description?.toLowerCase().includes(selectedProfile.toLowerCase()) || p.name?.toLowerCase().includes(selectedProfile.toLowerCase());
      return typeMatch && profileMatch;
    });
  }, [data.products, selectedType, selectedProfile]);

  return (
    <div className="min-h-screen bg-slate-950 pb-20 text-slate-100 font-sans" style={{ fontFamily: "'Outfit', sans-serif" }}>
      {/* Vape Theme Hero */}
      <div className="relative h-64 md:h-80 bg-cover bg-center flex items-end" style={{ backgroundImage: `linear-gradient(to bottom, rgba(15, 23, 42, 0.4), rgba(15, 23, 42, 0.98)), url('https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&q=80&w=1200')` }}>
        <div className="max-w-6xl mx-auto px-6 pb-6 w-full flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2 text-violet-400 font-semibold uppercase tracking-wider text-xs">
              <Flame size={16} /> Vapor Tasting Lounge & Premium Wire
            </div>
            <h1 className="text-3xl md:text-5xl font-black tracking-tight">{data.settings?.studio_name || 'Vape Shop & Lounge'}</h1>
            <p className="text-slate-400 text-sm mt-2 flex items-center gap-1">
              <Sparkles size={16} className="text-violet-400" /> {data.settings?.address || 'Indonesia'}
            </p>
          </div>
          
          <div className="flex gap-2 bg-slate-900 border border-slate-800 p-1 rounded-2xl">
            <button 
              onClick={() => setActiveTab('liquids')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === 'liquids' ? 'bg-violet-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Liquids Catalog
            </button>
            <button 
              onClick={() => setActiveTab('tasting-log')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === 'tasting-log' ? 'bg-violet-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Tasting Log (Profil Rasa)
            </button>
            <button 
              onClick={() => setActiveTab('vapor-bar')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === 'vapor-bar' ? 'bg-violet-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Vapor Bar (Recoil)
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 mt-8">
        {activeTab === 'liquids' && (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-4 items-center justify-between">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <ShoppingBag className="text-violet-400" /> Catalog Liquid
              </h2>
              {/* Type Filter */}
              <div className="flex gap-2">
                {['All', 'Saltnic', 'Freebase'].map(t => (
                  <button
                    key={t}
                    onClick={() => setSelectedType(t)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${selectedType === t ? 'bg-violet-500 text-slate-950' : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {filteredProducts.length > 0 ? (
                filteredProducts.map(p => (
                  <div key={p.id} className="bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col justify-between hover:border-violet-500/30 transition-all shadow-lg">
                    <div>
                      <div className="h-40 bg-slate-950 rounded-2xl flex items-center justify-center text-slate-700 relative overflow-hidden mb-4 bg-cover bg-center" style={{ backgroundImage: `url(${p.image_url || 'https://images.unsplash.com/photo-1527689368864-3a821dbccc34?auto=format&fit=crop&q=80&w=200'})` }}>
                        {!p.image_url && <Flame size={48} />}
                      </div>
                      <span className="text-xs text-violet-400 font-bold uppercase tracking-wider">{p.category || 'Liquid E-Juice'}</span>
                      <h3 className="text-lg font-bold mt-1">{p.name}</h3>
                      <p className="text-xs text-slate-400 mt-2 leading-relaxed h-12 overflow-hidden">{p.description || 'Premium liquid juice. Sensasi rasa seimbang dengan uap pekat.'}</p>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-slate-800/50 pt-4">
                      <div>
                        <p className="text-[10px] text-slate-400">Harga</p>
                        <p className="text-sm font-black text-violet-400">Rp {p.price?.toLocaleString('id-ID') || 'N/A'}</p>
                      </div>
                      <button 
                        onClick={() => {
                          const waMsg = `Halo Admin ${data.settings?.studio_name || 'Vape Lounge'} 👋\n\nSaya tertarik memesan:\n💨 *Liquid:* ${p.name}\n💰 *Harga:* Rp ${p.price?.toLocaleString('id-ID')}\n\nApakah item ini ready stock?`;
                          window.location.href = `https://api.whatsapp.com/send?phone=${data.settings?.whatsapp_notif || data.settings?.whatsapp_number || ''}&text=${encodeURIComponent(waMsg)}`;
                        }}
                        className="bg-violet-500 hover:bg-violet-600 text-slate-950 font-bold text-xs py-2.5 px-4 rounded-xl flex items-center gap-1 transition-all"
                      >
                        Order Liquid <ArrowRight size={14} />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-3 text-center py-20 text-slate-500 border border-dashed border-slate-800 rounded-3xl">
                  Tidak ada liquid yang cocok dengan filter yang Anda cari.
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'tasting-log' && (
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="text-center">
              <h2 className="text-2xl font-bold flex items-center justify-center gap-2">
                <Heart className="text-violet-400" /> Tasting Log / Register Profil Rasa
              </h2>
              <p className="text-slate-400 text-xs mt-2">Daftarkan kecocokan manis, dingin, dan throat hit Anda agar Vaporista kami dapat menyajikan liquid dengan tingkat kecocokan terbaik di bar.</p>
            </div>

            <form onSubmit={handleSaveTastingLog} className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6 shadow-xl">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 font-semibold mb-1">Nama Member</label>
                  <input 
                    type="text" required placeholder="Nama Anda"
                    value={tastingLog.name}
                    onChange={e => setTastingLog(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 outline-none focus:border-violet-500 text-sm" 
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 font-semibold mb-1">Nomor WhatsApp</label>
                  <input 
                    type="tel" required placeholder="Nomor WhatsApp"
                    value={tastingLog.phone}
                    onChange={e => setTastingLog(prev => ({ ...prev, phone: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 outline-none focus:border-violet-500 text-sm" 
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 font-semibold mb-2">Jenis Liquid Paling Disukai</label>
                <div className="grid grid-cols-2 gap-3">
                  {['Saltnic', 'Freebase'].map(type => (
                    <button
                      key={type} type="button"
                      onClick={() => setTastingLog(prev => ({ ...prev, nicStrength: type }))}
                      className={`p-3 rounded-xl border text-center font-bold text-xs transition-all ${tastingLog.nicStrength === type ? 'border-violet-500 bg-violet-500/10 text-violet-400' : 'border-slate-800 bg-slate-950 hover:bg-slate-800'}`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Range Preferences */}
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>Tingkat Kemanisan (Sweetness):</span>
                    <span className="text-violet-400">Level {tastingLog.sweetness} / 5</span>
                  </div>
                  <input 
                    type="range" min="1" max="5" 
                    value={tastingLog.sweetness}
                    onChange={e => setTastingLog(prev => ({ ...prev, sweetness: parseInt(e.target.value) }))}
                    className="w-full accent-violet-500" 
                  />
                </div>
                
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>Sensasi Dingin (Cooling):</span>
                    <span className="text-violet-400">Level {tastingLog.cooling} / 5</span>
                  </div>
                  <input 
                    type="range" min="1" max="5" 
                    value={tastingLog.cooling}
                    onChange={e => setTastingLog(prev => ({ ...prev, cooling: parseInt(e.target.value) }))}
                    className="w-full accent-violet-500" 
                  />
                </div>
                
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>Throat Hit (Gatal Tenggorokan):</span>
                    <span className="text-violet-400">Level {tastingLog.throatHit} / 5</span>
                  </div>
                  <input 
                    type="range" min="1" max="5" 
                    value={tastingLog.throatHit}
                    onChange={e => setTastingLog(prev => ({ ...prev, throatHit: parseInt(e.target.value) }))}
                    className="w-full accent-violet-500" 
                  />
                </div>
              </div>

              {/* Profiles */}
              <div>
                <label className="block text-xs text-slate-400 font-semibold mb-2">Profil Rasa Utama (Pilih yang Cocok)</label>
                <div className="flex flex-wrap gap-2">
                  {['Creamy', 'Fruity', 'Menthol', 'Sweet', 'Tobacco', 'Beverage'].map(p => {
                    const isSelected = tastingLog.profiles?.includes(p);
                    return (
                      <button
                        key={p} type="button"
                        onClick={() => handleProfileToggle(p)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all ${isSelected ? 'border-violet-500 bg-violet-500/10 text-violet-400' : 'border-slate-800 bg-slate-950'}`}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button 
                type="submit" disabled={isSavingTasting}
                className="w-full bg-violet-500 hover:bg-violet-600 disabled:bg-slate-800 text-slate-950 font-bold py-4 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all"
              >
                {isSavingTasting ? <Loader2 className="animate-spin" /> : 'Simpan Profil Rasa'}
              </button>
            </form>
          </div>
        )}

        {activeTab === 'vapor-bar' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <Flame className="text-violet-400" /> Booking Antrean Recoil & Vapor Bar
              </h2>
              
              <form onSubmit={handleRecoilSubmit} className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-400 font-semibold mb-1">Nama Lengkap</label>
                    <input 
                      type="text" required placeholder="Contoh: Ryan"
                      value={recoilForm.name}
                      onChange={e => setRecoilForm(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 outline-none focus:border-violet-500 text-sm" 
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 font-semibold mb-1">Nomor WhatsApp</label>
                    <input 
                      type="tel" required placeholder="Contoh: 0812678912"
                      value={recoilForm.phone}
                      onChange={e => setRecoilForm(prev => ({ ...prev, phone: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 outline-none focus:border-violet-500 text-sm" 
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-400 font-semibold mb-1">Tipe Pengerjaan (Service)</label>
                    <select 
                      value={recoilForm.serviceType}
                      onChange={e => {
                        const price = e.target.value.includes('Rewick') ? 15000 : 35000;
                        setRecoilForm(prev => ({ ...prev, serviceType: e.target.value, price }));
                      }}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 outline-none focus:border-violet-500 text-sm"
                    >
                      <option value="Recoil Alien Clapton">Recoil Alien Clapton (Rp 35k)</option>
                      <option value="Recoil Fused Clapton">Recoil Fused Clapton (Rp 30k)</option>
                      <option value="Rewick Kapas Premium">Rewick Kapas Premium (Rp 15k)</option>
                      <option value="Atomizer Cleaning & Recoil">Atomizer Cleaning + Recoil (Rp 45k)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 font-semibold mb-1">Pilih Vaporista (Staf)</label>
                    <select 
                      value={recoilForm.vaporista}
                      onChange={e => setRecoilForm(prev => ({ ...prev, vaporista: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 outline-none focus:border-violet-500 text-sm"
                    >
                      <option value="Vaporista Pro">Vaporista Pro</option>
                      <option value="Yudha Coil Builder">Yudha Coil Builder</option>
                      <option value="Fikri Vaporista">Fikri Vaporista</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-400 font-semibold mb-1">Preferensi Coil Wire</label>
                    <input 
                      type="text" placeholder="Contoh: Alien Clapton 0.18 ohm / Roundwire"
                      value={recoilForm.wireType}
                      onChange={e => setRecoilForm(prev => ({ ...prev, wireType: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 outline-none focus:border-violet-500 text-sm" 
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 font-semibold mb-1">Preferensi Kapas (Cotton)</label>
                    <input 
                      type="text" placeholder="Contoh: Cotton Bacon / Kendo Gold"
                      value={recoilForm.cottonType}
                      onChange={e => setRecoilForm(prev => ({ ...prev, cottonType: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 outline-none focus:border-violet-500 text-sm" 
                    />
                  </div>
                </div>

                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex justify-between items-center">
                  <span className="text-xs text-slate-400 font-semibold">Total Tagihan Jasa</span>
                  <span className="text-sm font-black text-violet-400">Rp {recoilForm.price.toLocaleString('id-ID')}</span>
                </div>

                <button 
                  type="submit" disabled={isSubmittingRecoil}
                  className="w-full bg-violet-500 hover:bg-violet-600 disabled:bg-slate-800 text-slate-950 font-bold py-4 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all"
                >
                  {isSubmittingRecoil ? <Loader2 className="animate-spin" /> : 'Booking Coil Slot Now'}
                </button>
              </form>
            </div>

            {/* Coil Build List */}
            <div className="space-y-6">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <CheckCircle className="text-violet-400" /> Pengerjaan Coil Anda
              </h3>
              
              {activeRecoilBookings.length > 0 ? (
                activeRecoilBookings.map(b => (
                  <div key={b.id} className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-3 shadow-md">
                    <div className="flex justify-between items-center">
                      <h4 className="font-bold text-sm">{b.service_type}</h4>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${b.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-violet-500/10 text-violet-400 border-violet-500/20'}`}>
                        {b.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">Vaporista: {b.vaporista_name} | Kapas: {b.cotton_type || 'Standar'}</p>
                    <div className="flex justify-between items-center text-[10px] border-t border-slate-800/50 pt-2">
                      <span className="text-slate-400">Harga Jasa Recoil:</span>
                      <span className="font-bold text-violet-400">Rp {b.service_price?.toLocaleString('id-ID')}</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-10 border border-slate-800 rounded-3xl text-slate-500 text-xs">
                  Belum ada riwayat pengerjaan coil aktif.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
