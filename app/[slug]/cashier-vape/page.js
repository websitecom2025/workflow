"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../../lib/supabase';
import { Flame, Search, ShoppingCart, Trash2, Printer, RefreshCw, Star, Heart, CheckCircle, Award, User, X, Sparkles } from 'lucide-react';
import jsPDF from 'jspdf';

export default function VapeCashierPage({ params }) {
  const [products, setProducts] = useState([]);
  const [preferences, setPreferences] = useState([]);
  const [services, setServices] = useState([]);
  const [settings, setSettings] = useState({});
  
  // Tasting Log Match State
  const [customerPhoneInput, setCustomerPhoneInput] = useState('');
  const [activeCustomerPreference, setActiveCustomerPreference] = useState(null);

  // POS State
  const [cart, setCart] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [customerInfo, setCustomerInfo] = useState({ name: '', phone: '', paymentMethod: 'CASH' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load database items
  const loadData = async () => {
    try {
      const { data: prodData } = await supabase.from('products_store').select('*').eq('business_slug', params.slug);
      const { data: prefData } = await supabase.from('vape_liquid_preferences').select('*').eq('business_slug', params.slug);
      const { data: servData } = await supabase.from('vape_services_logs').select('*').eq('business_slug', params.slug).order('created_at', { ascending: false });
      const { data: set } = await supabase.from('studio_settings').select('*').eq('business_slug', params.slug).maybeSingle();
      
      if (prodData) setProducts(prodData);
      if (prefData) setPreferences(prefData);
      if (servData) setServices(servData);
      if (set) setSettings(set);
    } catch (_) {}
  };

  useEffect(() => {
    loadData();
  }, [params.slug]);

  // Lookup tasting log for matching recommendation
  const handleSearchPreferences = () => {
    if (!customerPhoneInput.trim()) return;
    const cleanPhone = customerPhoneInput.replace(/\D/g, '').replace(/^0/, '62');
    const matched = preferences.find(p => p.customer_phone === cleanPhone);
    if (matched) {
      setActiveCustomerPreference(matched);
      setCustomerInfo(prev => ({ ...prev, name: matched.customer_name, phone: matched.customer_phone }));
      alert(`Profil rasa ${matched.customer_name} dimuat! Menampilkan tingkat kecocokan liquid.`);
    } else {
      alert('Tamu belum memiliki tasting log / profil rasa terdaftar.');
      setActiveCustomerPreference(null);
    }
  };

  // Compute flavor match percentage for a product
  const computeMatchPercentage = (product) => {
    if (!activeCustomerPreference) return null;
    let matchPoints = 0;
    let totalPoints = 3; // sweetness, cooling, throat hit

    const desc = product.description?.toLowerCase() || '';
    const name = product.name?.toLowerCase() || '';

    // Sweetness match (1-5 range)
    const sweets = activeCustomerPreference.sweetness_pref;
    if (sweets >= 4 && (desc.includes('sweet') || desc.includes('manis'))) matchPoints += 1;
    else if (sweets <= 2 && !(desc.includes('sweet') || desc.includes('manis'))) matchPoints += 1;
    else if (sweets === 3) matchPoints += 0.8;

    // Cooling match
    const cooling = activeCustomerPreference.cooling_pref;
    if (cooling >= 4 && (desc.includes('mint') || desc.includes('menthol') || desc.includes('ice') || desc.includes('dingin'))) matchPoints += 1;
    else if (cooling <= 2 && !(desc.includes('mint') || desc.includes('menthol') || desc.includes('ice') || desc.includes('dingin'))) matchPoints += 1;
    else if (cooling === 3) matchPoints += 0.8;

    // Profiles array match
    const profiles = activeCustomerPreference.preferred_flavor_profiles || [];
    if (profiles.length > 0) {
      totalPoints += 1;
      const matchedProfile = profiles.some(p => desc.includes(p.toLowerCase()) || name.includes(p.toLowerCase()));
      if (matchedProfile) matchPoints += 1;
    }

    return Math.round((matchPoints / totalPoints) * 100);
  };

  // Cart operations
  const addToCart = (product) => {
    const existing = cart.find(item => item.id === product.id);
    if (existing) {
      setCart(prev => prev.map(item => item.id === product.id ? { ...item, qty: item.qty + 1 } : item));
    } else {
      setCart(prev => [...prev, { ...product, qty: 1 }]);
    }
  };

  const removeFromCart = (productId) => {
    setCart(prev => prev.filter(item => item.id !== productId));
  };

  const updateCartQty = (productId, qty) => {
    setCart(prev => prev.map(item => item.id === productId ? { ...item, qty: Math.max(1, qty) } : item));
  };

  // Filtered Products with Match Scoring
  const filteredProducts = useMemo(() => {
    return products.filter(p => p.name?.toLowerCase().includes(searchQuery.toLowerCase()) || p.category?.toLowerCase().includes(searchQuery.toLowerCase()))
      .map(p => {
        const score = computeMatchPercentage(p);
        return { ...p, matchScore: score };
      })
      .sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));
  }, [products, searchQuery, activeCustomerPreference]);

  const subTotal = useMemo(() => {
    return cart.reduce((s, item) => s + (item.price * item.qty), 0);
  }, [cart]);

  // POS Checkout save
  const handleCheckout = async () => {
    if (cart.length === 0) return alert('Keranjang belanja kosong!');
    if (!customerInfo.name.trim() || !customerInfo.phone.trim()) return alert('Mohon isi nama & whatsapp pelanggan!');

    setIsSubmitting(true);
    const invoiceNum = `INV-VP-${Date.now().toString().slice(-8)}`;

    try {
      const serviceNamePayload = `[VAPE_SALES] Invoice: ${invoiceNum} - Items: ${cart.map(i => `${i.name} (x${i.qty})`).join(', ')}`;
      await supabase.from('industrial_reservations').insert({
        business_slug: params.slug,
        customer_name: customerInfo.name,
        customer_whatsapp: customerInfo.phone,
        service_name: serviceNamePayload,
        booking_date: new Date().toISOString().split('T')[0],
        booking_time: new Date().toTimeString().split(' ')[0],
        payment_method: customerInfo.paymentMethod,
        total_price: subTotal,
        status: 'COMPLETED'
      });

      alert('Transaksi Liquid Berhasil Disimpan!');
      
      printInvoice(invoiceNum);

      setCart([]);
      setCustomerInfo({ name: '', phone: '', paymentMethod: 'CASH' });
      setActiveCustomerPreference(null);
      setCustomerPhoneInput('');
      loadData();
    } catch (err) {
      alert('Checkout gagal: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Complete rewick/recoil service ticket and release commission
  const handleCompleteRecoil = async (id) => {
    try {
      const { error } = await supabase.from('vape_services_logs').update({ status: 'COMPLETED' }).eq('id', id);
      if (error) throw error;
      alert('Recoil Selesai! Komisi Vaporista sebesar 40% dilepaskan ke laporan payroll.');
      loadData();
    } catch (err) {
      alert('Gagal menyelesaikan jasa recoil: ' + err.message);
    }
  };

  const printInvoice = (invNum) => {
    const doc = new jsPDF({ format: [80, 150] });
    doc.setFontSize(10);
    doc.text(settings.studio_name || 'VAPE LOUNGE', 40, 10, { align: 'center' });
    doc.setFontSize(8);
    doc.text(settings.address || 'Indonesia', 40, 14, { align: 'center' });
    doc.text('-------------------------------------------', 40, 18, { align: 'center' });
    doc.text(`Invoice: ${invNum}`, 5, 24);
    doc.text(`Tgl: ${new Date().toLocaleDateString('id-ID')}`, 5, 28);
    doc.text(`Pelanggan: ${customerInfo.name}`, 5, 32);
    doc.text(`WhatsApp: ${customerInfo.phone}`, 5, 36);
    doc.text('-------------------------------------------', 40, 42, { align: 'center' });
    
    let y = 48;
    cart.forEach(item => {
      doc.text(`${item.name} (x${item.qty})`, 5, y);
      doc.text(`Rp ${(item.price * item.qty).toLocaleString('id-ID')}`, 75, y, { align: 'right' });
      y += 6;
    });

    doc.text('-------------------------------------------', 40, y, { align: 'center' });
    y += 6;
    doc.setFontSize(10);
    doc.text(`TOTAL BAYAR:`, 5, y);
    doc.text(`Rp ${subTotal.toLocaleString('id-ID')}`, 75, y, { align: 'right' });
    y += 8;
    doc.setFontSize(8);
    doc.text('Keep on Cloud! Hati-hati di jalan.', 40, y, { align: 'center' });

    doc.save(`Invoice_${invNum}.pdf`);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans p-6" style={{ fontFamily: "'Outfit', sans-serif" }}>
      <header className="flex justify-between items-center border-b border-slate-800 pb-4 mb-6">
        <div>
          <h1 className="text-2xl font-black tracking-tight uppercase flex items-center gap-2 text-violet-400">
            <Flame /> Vape POS & Recoil Bar Kasir
          </h1>
          <p className="text-slate-400 text-xs mt-1">Flavor Profile Matching & Vaporista Service Queue Engine</p>
        </div>
        <button onClick={loadData} className="bg-slate-900 border border-slate-800 p-2.5 rounded-xl hover:bg-slate-800 transition-all">
          <RefreshCw size={18} />
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left column - Tasting Log Matcher & Catalog */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Flavor Match Box */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl">
            <h3 className="text-sm font-bold flex items-center gap-2 text-violet-400">
              <Heart size={16} /> Tasting Log Matcher (Rekomendasi Rasa)
            </h3>
            
            <div className="flex gap-2">
              <input 
                type="tel" placeholder="Masukkan WhatsApp Costumer (Contoh: 6281234...)"
                value={customerPhoneInput}
                onChange={e => setCustomerPhoneInput(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-slate-100 flex-1 outline-none" 
              />
              <button 
                onClick={handleSearchPreferences}
                className="bg-violet-500 hover:bg-violet-600 text-slate-950 px-5 rounded-xl text-xs font-bold transition-all"
              >
                Cari Profil
              </button>
            </div>

            {activeCustomerPreference && (
              <div className="bg-slate-950 p-4 border border-violet-500/20 rounded-2xl flex justify-between items-center text-xs">
                <div>
                  <p className="font-bold text-slate-200">Profil Rasa: {activeCustomerPreference.customer_name}</p>
                  <p className="text-slate-400 mt-1 text-[10px]">
                    Manis: {activeCustomerPreference.sweetness_pref}/5 | Dingin: {activeCustomerPreference.cooling_pref}/5 | Nic: {activeCustomerPreference.nicotine_strength}
                  </p>
                  <p className="text-[10px] text-slate-400">Profiles: {activeCustomerPreference.preferred_flavor_profiles?.join(', ') || '-'}</p>
                </div>
                <button 
                  onClick={() => setActiveCustomerPreference(null)}
                  className="bg-slate-900 hover:bg-slate-800 text-slate-400 p-2 rounded-full"
                >
                  <X size={14} />
                </button>
              </div>
            )}
          </div>

          {/* Liquid Grid */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-md font-bold">Produk E-Juice / Liquid Lounge</h3>
              <input 
                type="text" placeholder="Cari brand/nama liquid..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 w-64 outline-none focus:border-violet-500" 
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {filteredProducts.map(p => (
                <div 
                  key={p.id}
                  onClick={() => addToCart(p)}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-4 cursor-pointer hover:border-violet-500/30 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex justify-between items-start">
                      <span className="text-[9px] bg-slate-950 border border-slate-800 px-2 py-0.5 rounded text-violet-400 uppercase font-bold">{p.category || 'Liquid'}</span>
                      {p.matchScore != null && (
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${p.matchScore >= 80 ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-slate-950 text-slate-400'}`}>
                          🎯 Match: {p.matchScore}%
                        </span>
                      )}
                    </div>
                    <h4 className="font-bold text-sm truncate mt-2">{p.name}</h4>
                    <p className="text-[10px] text-slate-400 mt-1 truncate">{p.description || 'Premium flavour'}</p>
                  </div>
                  <div className="flex justify-between items-center mt-4 border-t border-slate-800/50 pt-2 text-xs">
                    <span className="text-slate-400">Stock: {p.stock_qty || 0}</span>
                    <span className="font-bold text-violet-400">Rp {p.price?.toLocaleString('id-ID')}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Vaporista Recoil Queue */}
          <div className="space-y-4 pt-6 border-t border-slate-800">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <Award className="text-violet-400" /> Antrean Vaporista Bar
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {services.map(s => (
                <div key={s.id} className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-sm">{s.service_type}</h4>
                      <p className="text-[10px] text-slate-400">Vaporista: {s.vaporista_name} | Kapas: {s.cotton_type || 'Custom'}</p>
                    </div>
                    {s.status === 'PENDING' ? (
                      <button 
                        onClick={() => handleCompleteRecoil(s.id)}
                        className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-[10px] py-1.5 px-3 rounded-lg flex items-center gap-1"
                      >
                        Selesaikan
                      </button>
                    ) : (
                      <span className="text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 rounded-full font-bold">
                        QC PASSED
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400">Kawat: {s.wire_type || 'Roundwire'}</p>
                  <div className="flex justify-between items-center text-[10px] border-t border-slate-800/50 pt-2">
                    <span className="text-slate-400">Komisi 40%:</span>
                    <span className="font-bold text-violet-400">Rp {s.commission_amount?.toLocaleString('id-ID')}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right column - Cart details & payment */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 h-fit shadow-xl space-y-6">
          <h3 className="text-xl font-bold flex items-center gap-2 border-b border-slate-800 pb-3">
            <ShoppingCart className="text-violet-400" /> POS Cart
          </h3>

          <div className="space-y-4 max-h-96 overflow-y-auto pr-1">
            {cart.map(item => (
              <div key={item.id} className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex justify-between items-start">
                <div>
                  <h4 className="font-bold text-sm">{item.name}</h4>
                  <p className="text-[10px] text-violet-400">Rp {item.price.toLocaleString('id-ID')}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <button onClick={() => updateCartQty(item.id, item.qty - 1)} className="bg-slate-900 text-xs px-2 py-0.5 rounded">-</button>
                    <span className="text-xs">{item.qty}</span>
                    <button onClick={() => updateCartQty(item.id, item.qty + 1)} className="bg-slate-900 text-xs px-2 py-0.5 rounded">+</button>
                  </div>
                </div>
                <button onClick={() => removeFromCart(item.id)} className="text-red-400 hover:text-red-300">
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-3 pt-4 border-t border-slate-800">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Nama Pembeli</label>
              <input 
                type="text" placeholder="Nama Pelanggan"
                value={customerInfo.name}
                onChange={e => setCustomerInfo(prev => ({ ...prev, name: e.target.value }))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 outline-none focus:border-violet-500" 
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">WhatsApp Pembeli</label>
              <input 
                type="tel" placeholder="Nomor WA Pelanggan"
                value={customerInfo.phone}
                onChange={e => setCustomerInfo(prev => ({ ...prev, phone: e.target.value }))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 outline-none focus:border-violet-500" 
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Metode Pembayaran</label>
              <select
                value={customerInfo.paymentMethod}
                onChange={e => setCustomerInfo(prev => ({ ...prev, paymentMethod: e.target.value }))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 outline-none focus:border-violet-500"
              >
                <option value="CASH">CASH / TUNAI</option>
                <option value="DEBIT">KARTU DEBIT</option>
                <option value="QRIS">QRIS MERCHANT</option>
              </select>
            </div>
          </div>

          <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl flex justify-between items-center">
            <span className="font-bold text-sm">Grand Total:</span>
            <span className="text-xl font-black text-violet-400">Rp {subTotal.toLocaleString('id-ID')}</span>
          </div>

          <button 
            onClick={handleCheckout} disabled={isSubmitting || cart.length === 0}
            className="w-full bg-violet-500 hover:bg-violet-600 disabled:bg-slate-800 text-slate-950 py-4 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all"
          >
            Selesaikan Transaksi <Printer size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
