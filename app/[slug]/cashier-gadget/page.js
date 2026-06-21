"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../../lib/supabase';
import { Smartphone, ShoppingCart, Trash2, Printer, Search, Barcode, Wrench, RefreshCw, X, CreditCard, Tag, CheckCircle } from 'lucide-react';
import jsPDF from 'jspdf';

export default function GadgetCashierPage({ params }) {
  const [products, setProducts] = useState([]);
  const [repairs, setRepairs] = useState([]);
  const [settings, setSettings] = useState({});
  
  // POS Cart State
  const [cart, setCart] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [imeiInput, setImeiInput] = useState({}); // productId => array of IMEIs
  const [tradeInVoucher, setTradeInVoucher] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  
  // Checkout Customer Info
  const [customerInfo, setCustomerInfo] = useState({
    name: '',
    phone: '',
    paymentMethod: 'CASH'
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load database entities
  const loadData = async () => {
    try {
      const { data: prodData } = await supabase.from('products_store').select('*').eq('business_slug', params.slug);
      const { data: repData } = await supabase.from('gadget_repairs').select('*').eq('business_slug', params.slug).order('created_at', { ascending: false });
      const { data: set } = await supabase.from('studio_settings').select('*').eq('business_slug', params.slug).maybeSingle();
      
      if (prodData) setProducts(prodData);
      if (repData) setRepairs(repData);
      if (set) setSettings(set);
    } catch (_) {}
  };

  useEffect(() => {
    loadData();
  }, [params.slug]);

  // Cart Operations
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

  // Filtered Products for quick lookup
  const filteredProducts = useMemo(() => {
    return products.filter(p => p.name?.toLowerCase().includes(searchQuery.toLowerCase()) || p.brand?.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [products, searchQuery]);

  // Lookup trade-in voucher code
  const handleApplyVoucher = async () => {
    if (!tradeInVoucher.trim()) return;
    try {
      const { data: voucher, error } = await supabase.from('gadget_trade_ins')
        .select('*')
        .eq('business_slug', params.slug)
        .eq('voucher_code', tradeInVoucher.trim())
        .eq('status', 'PENDING')
        .maybeSingle();

      if (error) throw error;
      if (!voucher) return alert('Kode Voucher tidak valid atau sudah digunakan!');

      setAppliedVoucher(voucher);
      alert(`Voucher Berhasil Diterapkan! Potongan: Rp ${voucher.appraised_value.toLocaleString('id-ID')}`);
    } catch (err) {
      alert('Gagal mengecek voucher: ' + err.message);
    }
  };

  // Cart totals
  const subTotal = useMemo(() => {
    return cart.reduce((s, item) => s + (item.price * item.qty), 0);
  }, [cart]);

  const discountAmount = useMemo(() => {
    return appliedVoucher ? appliedVoucher.appraised_value : 0;
  }, [appliedVoucher]);

  const grandTotal = useMemo(() => {
    return Math.max(0, subTotal - discountAmount);
  }, [subTotal, discountAmount]);

  // IMEI/SN submission validation
  const handleImeiChange = (productId, idx, val) => {
    setImeiInput(prev => {
      const arr = [...(prev[productId] || [])];
      arr[idx] = val;
      return { ...prev, [productId]: arr };
    });
  };

  // Complete sale checkout
  const handleCheckout = async () => {
    if (cart.length === 0) return alert('Keranjang belanja kosong!');
    if (!customerInfo.name.trim() || !customerInfo.phone.trim()) return alert('Mohon isi nama & whatsapp pelanggan!');

    // Ensure all gadgets in cart have IMEIs inputted
    let imeiLog = [];
    for (const item of cart) {
      const imeis = imeiInput[item.id] || [];
      if (item.category === 'GADGET' || item.name?.toLowerCase().includes('phone') || item.name?.toLowerCase().includes('laptop')) {
        for (let i = 0; i < item.qty; i++) {
          if (!imeis[i] || !imeis[i].trim()) {
            return alert(`Mohon isi nomor IMEI untuk unit ${item.name} ke-${i + 1}`);
          }
          imeiLog.push({ product_id: item.id, product_name: item.name, imei: imeis[i].trim() });
        }
      }
    }

    setIsSubmitting(true);
    const invoiceNum = `INV-GD-${Date.now().toString().slice(-8)}`;

    try {
      // 1. Log transaction to industrial_reservations
      const serviceNamePayload = `[GADGET_SALES] Invoice: ${invoiceNum} - Items: ${cart.map(i => `${i.name} (x${i.qty})`).join(', ')}`;
      await supabase.from('industrial_reservations').insert({
        business_slug: params.slug,
        customer_name: customerInfo.name,
        customer_whatsapp: customerInfo.phone,
        service_name: serviceNamePayload,
        booking_date: new Date().toISOString().split('T')[0],
        booking_time: new Date().toTimeString().split(' ')[0],
        payment_method: customerInfo.paymentMethod,
        total_price: grandTotal,
        status: 'COMPLETED'
      });

      // 2. Insert serial records for sold IMEIs
      if (imeiLog.length > 0) {
        for (const record of imeiLog) {
          await supabase.from('gadget_serials').insert({
            business_slug: params.slug,
            product_id: record.product_id,
            product_name: record.product_name,
            serial_number: record.imei,
            status: 'SOLD',
            invoice_number: invoiceNum,
            warranty_expiry: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString() // 1 year warranty
          });
        }
      }

      // 3. Mark applied trade-in voucher as USED
      if (appliedVoucher) {
        await supabase.from('gadget_trade_ins').update({ status: 'COMPLETED' }).eq('id', appliedVoucher.id);
      }

      alert('Transaksi Berhasil Disimpan!');
      
      // Print Invoice PDF
      printInvoice(invoiceNum, imeiLog);

      // Reset
      setCart([]);
      setImeiInput({});
      setAppliedVoucher(null);
      setTradeInVoucher('');
      setCustomerInfo({ name: '', phone: '', paymentMethod: 'CASH' });
      loadData();
    } catch (err) {
      alert('Checkout gagal: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Update repair ticket status from panel
  const handleUpdateRepair = async (id, status) => {
    try {
      const { error } = await supabase.from('gadget_repairs').update({ status }).eq('id', id);
      if (error) throw error;
      alert(`Tiket servis berhasil diupdate ke status ${status}`);
      loadData();
    } catch (err) {
      alert('Gagal update tiket: ' + err.message);
    }
  };

  const printInvoice = (invNum, imeiLog) => {
    const doc = new jsPDF({ format: [80, 160] });
    doc.setFontSize(10);
    doc.text(settings.studio_name || 'GADGET SHOP', 40, 10, { align: 'center' });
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
      
      // print serial number inside invoice if present
      const matchImei = imeiLog.filter(il => il.product_id === item.id);
      matchImei.forEach(mi => {
        y += 4;
        doc.setFontSize(6);
        doc.text(`IMEI/SN: ${mi.imei}`, 8, y);
        doc.setFontSize(8);
      });
      y += 6;
    });

    if (discountAmount > 0) {
      doc.text(`Diskon Trade-In:`, 5, y);
      doc.text(`- Rp ${discountAmount.toLocaleString('id-ID')}`, 75, y, { align: 'right' });
      y += 6;
    }
    
    doc.text('-------------------------------------------', 40, y, { align: 'center' });
    y += 6;
    doc.setFontSize(10);
    doc.text(`TOTAL BAYAR:`, 5, y);
    doc.text(`Rp ${grandTotal.toLocaleString('id-ID')}`, 75, y, { align: 'right' });
    y += 8;
    doc.setFontSize(8);
    doc.text('Terima kasih atas pembelian Anda!', 40, y, { align: 'center' });
    doc.text('Garansi hardware dilacak via SN/IMEI', 40, y+4, { align: 'center' });

    doc.save(`Invoice_${invNum}.pdf`);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans p-6" style={{ fontFamily: "'Outfit', sans-serif" }}>
      <header className="flex justify-between items-center border-b border-slate-800 pb-4 mb-6">
        <div>
          <h1 className="text-2xl font-black tracking-tight uppercase flex items-center gap-2 text-cyan-400">
            <Smartphone /> Gadget POS & Servis Kasir
          </h1>
          <p className="text-slate-400 text-xs mt-1">Sistem Validasi IMEI & Taksiran Tukar Tambah Terpusat</p>
        </div>
        <button onClick={loadData} className="bg-slate-900 border border-slate-800 p-2.5 rounded-xl hover:bg-slate-800 transition-all">
          <RefreshCw size={18} />
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left column - Product catalog & search */}
        <div className="lg:col-span-2 space-y-6">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-3.5 text-slate-400" />
            <input 
              type="text" placeholder="Cari gadget, aksesoris, atau sparepart..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-2xl p-3.5 pl-10 text-slate-100 text-sm outline-none focus:border-cyan-500" 
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {filteredProducts.map(p => (
              <div 
                key={p.id} 
                onClick={() => addToCart(p)}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-4 cursor-pointer hover:border-cyan-500/30 transition-all flex flex-col justify-between"
              >
                <div>
                  <span className="text-[9px] text-cyan-400 font-bold uppercase">{p.brand || 'Tech Item'}</span>
                  <h4 className="font-bold text-sm truncate mt-0.5">{p.name}</h4>
                  <p className="text-[10px] text-slate-400 mt-1 truncate">{p.category || 'Spareparts'}</p>
                </div>
                <div className="flex justify-between items-center mt-4 border-t border-slate-800/50 pt-2 text-xs">
                  <span className="text-slate-400">Ready: {p.stock_qty || 0}</span>
                  <span className="font-bold text-cyan-400">Rp {p.price?.toLocaleString('id-ID')}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Servis / Repair Queue Panel */}
          <div className="space-y-4 pt-6 border-t border-slate-800">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <Wrench className="text-cyan-400" /> Antrean Perbaikan (Repair Tickets)
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {repairs.map(rep => (
                <div key={rep.id} className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-sm">{rep.device_name}</h4>
                      <p className="text-[10px] text-slate-400">Pelanggan: {rep.customer_name} ({rep.customer_phone})</p>
                    </div>
                    <select
                      value={rep.status}
                      onChange={e => handleUpdateRepair(rep.id, e.target.value)}
                      className="bg-slate-950 text-slate-300 text-[10px] rounded-lg p-1 border border-slate-800"
                    >
                      <option value="PENDING">PENDING</option>
                      <option value="DIAGNOSING">DIAGNOSE</option>
                      <option value="REPAIRING">REPAIR</option>
                      <option value="QC">QC PROCESS</option>
                      <option value="READY">READY</option>
                      <option value="COMPLETED">COMPLETED</option>
                      <option value="CANCELLED">CANCELLED</option>
                    </select>
                  </div>
                  <p className="text-xs text-slate-400">Kendala: {rep.issue_description}</p>
                  <div className="flex justify-between items-center text-[10px] border-t border-slate-800/50 pt-2">
                    <span className="text-slate-400">Estimasi Jasa:</span>
                    <span className="font-bold text-cyan-400">Rp {rep.estimated_cost?.toLocaleString('id-ID')}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right column - Cart summary & Checkout */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 h-fit shadow-xl space-y-6">
          <h3 className="text-xl font-bold flex items-center gap-2 border-b border-slate-800 pb-3">
            <ShoppingCart className="text-cyan-400" /> POS Cart
          </h3>

          <div className="space-y-4 max-h-96 overflow-y-auto pr-1">
            {cart.map(item => {
              const needsImei = item.category === 'GADGET' || item.name?.toLowerCase().includes('phone') || item.name?.toLowerCase().includes('laptop');
              const imeis = imeiInput[item.id] || [];

              return (
                <div key={item.id} className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-sm">{item.name}</h4>
                      <p className="text-[10px] text-cyan-400">Rp {item.price.toLocaleString('id-ID')}</p>
                    </div>
                    <button onClick={() => removeFromCart(item.id)} className="text-red-400 hover:text-red-300">
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Kuantitas:</span>
                    <div className="flex items-center gap-2">
                      <button onClick={() => updateCartQty(item.id, item.qty - 1)} className="bg-slate-900 px-2 py-0.5 rounded">-</button>
                      <span>{item.qty}</span>
                      <button onClick={() => updateCartQty(item.id, item.qty + 1)} className="bg-slate-900 px-2 py-0.5 rounded">+</button>
                    </div>
                  </div>

                  {needsImei && (
                    <div className="space-y-2 pt-2 border-t border-slate-800/50">
                      <span className="text-[10px] text-amber-400 font-bold flex items-center gap-1">
                        <Barcode size={12} /> Unit IMEI Required
                      </span>
                      {Array.from({ length: item.qty }).map((_, idx) => (
                        <input 
                          key={idx}
                          type="text" required placeholder={`Masukkan IMEI Unit ${idx + 1}`}
                          value={imeis[idx] || ''}
                          onChange={e => handleImeiChange(item.id, idx, e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-slate-100 outline-none focus:border-cyan-500" 
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Voucher input */}
          <div className="space-y-2 pt-4 border-t border-slate-800">
            <label className="block text-xs text-slate-400">Klaim Voucher Trade-in</label>
            <div className="flex gap-2">
              <input 
                type="text" placeholder="Masukkan kode voucher"
                value={tradeInVoucher}
                onChange={e => setTradeInVoucher(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 flex-1 outline-none" 
              />
              <button 
                onClick={handleApplyVoucher}
                className="bg-cyan-500 hover:bg-cyan-600 text-slate-950 px-4 rounded-xl text-xs font-bold transition-all"
              >
                Terapkan
              </button>
            </div>
            {appliedVoucher && (
              <p className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
                <CheckCircle size={10} /> Voucher Applied: Potongan Rp {appliedVoucher.appraised_value.toLocaleString('id-ID')}
              </p>
            )}
          </div>

          {/* Billing Form */}
          <div className="space-y-3 pt-4 border-t border-slate-800">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Nama Pembeli</label>
              <input 
                type="text" placeholder="Nama Pelanggan"
                value={customerInfo.name}
                onChange={e => setCustomerInfo(prev => ({ ...prev, name: e.target.value }))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 outline-none focus:border-cyan-500" 
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">WhatsApp Pembeli</label>
              <input 
                type="tel" placeholder="Nomor WA Pelanggan"
                value={customerInfo.phone}
                onChange={e => setCustomerInfo(prev => ({ ...prev, phone: e.target.value }))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 outline-none focus:border-cyan-500" 
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Metode Pembayaran</label>
              <select
                value={customerInfo.paymentMethod}
                onChange={e => setCustomerInfo(prev => ({ ...prev, paymentMethod: e.target.value }))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 outline-none focus:border-cyan-500"
              >
                <option value="CASH">CASH / TUNAI</option>
                <option value="DEBIT">KARTU DEBIT</option>
                <option value="QRIS">QRIS MERCHANT</option>
              </select>
            </div>
          </div>

          <div className="space-y-2 bg-slate-950 p-4 border border-slate-800 rounded-2xl">
            <div className="flex justify-between text-xs text-slate-400">
              <span>Subtotal:</span>
              <span>Rp {subTotal.toLocaleString('id-ID')}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-xs text-red-400 font-semibold">
                <span>Voucher Diskon Trade-in:</span>
                <span>- Rp {discountAmount.toLocaleString('id-ID')}</span>
              </div>
            )}
            <div className="flex justify-between font-bold border-t border-slate-800 pt-2 text-sm">
              <span>Grand Total:</span>
              <span className="text-cyan-400">Rp {grandTotal.toLocaleString('id-ID')}</span>
            </div>
          </div>

          <button 
            onClick={handleCheckout} disabled={isSubmitting || cart.length === 0}
            className="w-full bg-cyan-500 hover:bg-cyan-600 disabled:bg-slate-800 text-slate-950 py-4 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all"
          >
            Selesaikan Checkout <Printer size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
