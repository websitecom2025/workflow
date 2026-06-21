"use client";
import React, { useState, useEffect } from "react";
import { supabase } from "../../../lib/supabase";
import { Smartphone, Shield, Wrench, Barcode, ClipboardList, Sparkles, RefreshCw, Plus, Search, Tag, CheckCircle } from "lucide-react";

interface AdminGadgetPageProps {
  params: { slug: string };
  settings: any;
}

export default function AdminGadgetPage({ params, settings }: AdminGadgetPageProps) {
  const [serials, setSerials] = useState<any[]>([]);
  const [repairs, setRepairs] = useState<any[]>([]);
  const [tradeIns, setTradeIns] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState('imei'); // imei, repairs, trade-ins

  // Form states
  const [newImei, setNewImei] = useState({
    productId: "",
    serialNumber: "",
    notes: ""
  });

  const loadAllData = async () => {
    setLoading(true);
    try {
      const { data: ser } = await supabase.from("gadget_serials").select("*").eq("business_slug", params.slug).order("created_at", { ascending: false });
      const { data: rep } = await supabase.from("gadget_repairs").select("*").eq("business_slug", params.slug).order("created_at", { ascending: false });
      const { data: tr } = await supabase.from("gadget_trade_ins").select("*").eq("business_slug", params.slug).order("created_at", { ascending: false });
      const { data: pr } = await supabase.from("products_store").select("*").eq("business_slug", params.slug);
      
      if (ser) setSerials(ser);
      if (rep) setRepairs(rep);
      if (tr) setTradeIns(tr);
      if (pr) setProducts(pr);
    } catch (_) {}
    setLoading(false);
  };

  useEffect(() => {
    loadAllData();
  }, [params.slug]);

  // Insert Serial Number/IMEI record
  const handleCreateImei = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newImei.productId || !newImei.serialNumber.trim()) {
      return alert("Mohon pilih produk dan isi serial number!");
    }

    const prod = products.find(p => p.id === newImei.productId);
    if (!prod) return;

    try {
      const { error } = await supabase.from("gadget_serials").insert({
        business_slug: params.slug,
        product_id: newImei.productId,
        product_name: prod.name,
        serial_number: newImei.serialNumber.trim(),
        status: "IN_STOCK",
        notes: newImei.notes
      });
      if (error) throw error;
      
      alert("Serial Number (IMEI) berhasil ditambahkan!");
      setNewImei({ productId: "", serialNumber: "", notes: "" });
      loadAllData();
    } catch (err: any) {
      alert("Gagal menambahkan serial number: " + err.message);
    }
  };

  const handleUpdateRepairStatus = async (id: string, status: string) => {
    try {
      const { error } = await supabase.from("gadget_repairs").update({ status }).eq("id", id);
      if (error) throw error;
      alert("Status servis diupdate!");
      loadAllData();
    } catch (err: any) {
      alert("Gagal update status: " + err.message);
    }
  };

  const handleUpdateTradeInStatus = async (id: string, status: string) => {
    try {
      const { error } = await supabase.from("gadget_trade_ins").update({ status }).eq("id", id);
      if (error) throw error;
      alert("Status tukar tambah diupdate!");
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
            <Smartphone /> GADGET STORE ADMIN
          </h2>
          <p className="text-slate-400 text-xs mt-1">Management Hub: {settings?.studio_name || "Gadget Shop"}</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex gap-2 bg-slate-900 border border-slate-800 p-1 rounded-xl">
            <button 
              onClick={() => setActiveSubTab('imei')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${activeSubTab === 'imei' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400'}`}
            >
              IMEI / SN Stock
            </button>
            <button 
              onClick={() => setActiveSubTab('repairs')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${activeSubTab === 'repairs' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400'}`}
            >
              Repairs Queue
            </button>
            <button 
              onClick={() => setActiveSubTab('tradeins')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${activeSubTab === 'tradeins' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400'}`}
            >
              Trade-Ins
            </button>
          </div>
          <button onClick={loadAllData} className="bg-slate-900 border border-slate-800 p-2.5 rounded-xl hover:bg-slate-800 transition-all">
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </header>

      {activeSubTab === 'imei' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Quick Create Serial Number */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <h3 className="font-bold text-sm uppercase tracking-wider text-cyan-400 flex items-center gap-2">
              <Plus size={16} /> Registrasi IMEI Baru
            </h3>
            
            <form onSubmit={handleCreateImei} className="space-y-4">
              <div>
                <label className="block text-[10px] text-slate-400 font-bold uppercase mb-1">Pilih Unit Gadget</label>
                <select 
                  value={newImei.productId}
                  onChange={e => setNewImei(prev => ({ ...prev, productId: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 outline-none focus:border-cyan-500"
                >
                  <option value="">-- Pilih Produk --</option>
                  {products.filter(p => p.category === 'GADGET' || p.brand).map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 font-bold uppercase mb-1">IMEI / Serial Number</label>
                <input 
                  type="text" required placeholder="Contoh: 358298716253412"
                  value={newImei.serialNumber}
                  onChange={e => setNewImei(prev => ({ ...prev, serialNumber: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 outline-none focus:border-cyan-500" 
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 font-bold uppercase mb-1">Catatan Tambahan</label>
                <input 
                  type="text" placeholder="Warna, garansi, kondisi dll"
                  value={newImei.notes}
                  onChange={e => setNewImei(prev => ({ ...prev, notes: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 outline-none focus:border-cyan-500" 
                />
              </div>

              <button 
                type="submit"
                className="w-full bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-bold text-xs py-3 rounded-xl uppercase tracking-wider transition-all"
              >
                Registrasikan Unit SN
              </button>
            </form>
          </div>

          {/* Serial List Table */}
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <h3 className="font-bold text-sm uppercase tracking-wider text-cyan-400 flex items-center gap-2">
              <Barcode size={16} /> Inventory Serial Number Tracker
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-widest text-[10px]">
                    <th className="pb-3">Unit Gadget</th>
                    <th className="pb-3">IMEI / SN</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3">Warranty Expiry</th>
                    <th className="pb-3 text-right">Invoice</th>
                  </tr>
                </thead>
                <tbody>
                  {serials.map(s => (
                    <tr key={s.id} className="border-b border-slate-800/50 hover:bg-slate-900/50">
                      <td className="py-3.5 font-bold text-slate-200">{s.product_name}</td>
                      <td className="py-3.5 font-mono text-cyan-400">{s.serial_number}</td>
                      <td className="py-3.5">
                        <span className={`px-2 py-0.5 rounded-full font-bold uppercase text-[9px] ${
                          s.status === 'IN_STOCK' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-800 text-slate-400'
                        }`}>
                          {s.status}
                        </span>
                      </td>
                      <td className="py-3.5 text-slate-400">
                        {s.warranty_expiry ? new Date(s.warranty_expiry).toLocaleDateString('id-ID') : '-'}
                      </td>
                      <td className="py-3.5 text-right text-slate-400 font-semibold">{s.invoice_number || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === 'repairs' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <h3 className="font-bold text-sm uppercase tracking-wider text-cyan-400 flex items-center gap-2">
            <Wrench size={16} /> Alur Pengerjaan Servis Gadget
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-widest text-[10px]">
                  <th className="pb-3">Pelanggan</th>
                  <th className="pb-3">Device / IMEI</th>
                  <th className="pb-3">Kerusakan</th>
                  <th className="pb-3">Tgl Masuk</th>
                  <th className="pb-3">Estimasi Biaya</th>
                  <th className="pb-3">Status Servis</th>
                  <th className="pb-3 text-right">Aksi Status</th>
                </tr>
              </thead>
              <tbody>
                {repairs.map(rep => (
                  <tr key={rep.id} className="border-b border-slate-800/50 hover:bg-slate-900/50">
                    <td className="py-3.5 font-bold text-slate-200">
                      <div>{rep.customer_name}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{rep.customer_phone}</div>
                    </td>
                    <td className="py-3.5 font-bold text-slate-200">
                      <div>{rep.device_name}</div>
                      <div className="text-[9px] font-mono text-cyan-400 mt-0.5">{rep.device_serial || '-'}</div>
                    </td>
                    <td className="py-3.5 text-slate-400 max-w-xs truncate">{rep.issue_description}</td>
                    <td className="py-3.5 text-slate-400">{new Date(rep.created_at).toLocaleDateString('id-ID')}</td>
                    <td className="py-3.5 text-cyan-400 font-semibold">Rp {rep.estimated_cost?.toLocaleString('id-ID')}</td>
                    <td className="py-3.5">
                      <span className={`px-2 py-0.5 rounded-full font-bold uppercase text-[9px] ${
                        rep.status === 'COMPLETED' ? 'bg-slate-800 text-slate-400' :
                        rep.status === 'READY' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-cyan-500/10 text-cyan-400'
                      }`}>
                        {rep.status}
                      </span>
                    </td>
                    <td className="py-3.5 text-right">
                      <select 
                        value={rep.status}
                        onChange={e => handleUpdateRepairStatus(rep.id, e.target.value)}
                        className="bg-slate-950 text-slate-300 text-[10px] rounded p-1 border border-slate-800 outline-none"
                      >
                        <option value="PENDING">PENDING</option>
                        <option value="DIAGNOSING">DIAGNOSING</option>
                        <option value="REPAIRING">REPAIRING</option>
                        <option value="QC">QC PROCESS</option>
                        <option value="READY">READY</option>
                        <option value="COMPLETED">COMPLETED</option>
                        <option value="CANCELLED">CANCELLED</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeSubTab === 'tradeins' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <h3 className="font-bold text-sm uppercase tracking-wider text-cyan-400 flex items-center gap-2">
            <RefreshCw size={16} /> Riwayat Taksiran Tukar Tambah
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-widest text-[10px]">
                  <th className="pb-3">Pelanggan</th>
                  <th className="pb-3">Device Trade-In</th>
                  <th className="pb-3">Grade Fisik</th>
                  <th className="pb-3">Voucher Code</th>
                  <th className="pb-3">Tgl Ajuan</th>
                  <th className="pb-3">Nilai Taksiran</th>
                  <th className="pb-3">Status Voucher</th>
                  <th className="pb-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {tradeIns.map(t => (
                  <tr key={t.id} className="border-b border-slate-800/50 hover:bg-slate-900/50">
                    <td className="py-3.5 font-bold text-slate-200">
                      <div>{t.customer_name}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{t.customer_phone}</div>
                    </td>
                    <td className="py-3.5 font-bold text-slate-200">
                      <div>{t.device_model}</div>
                      <div className="text-[9px] font-mono text-cyan-400 mt-0.5">{t.device_serial || '-'}</div>
                    </td>
                    <td className="py-3.5 text-center font-bold text-cyan-400">{t.condition_grade}</td>
                    <td className="py-3.5 font-mono text-slate-300">{t.voucher_code}</td>
                    <td className="py-3.5 text-slate-400">{new Date(t.created_at).toLocaleDateString('id-ID')}</td>
                    <td className="py-3.5 text-emerald-400 font-semibold">Rp {t.appraised_value?.toLocaleString('id-ID')}</td>
                    <td className="py-3.5">
                      <span className={`px-2 py-0.5 rounded-full font-bold uppercase text-[9px] ${
                        t.status === 'COMPLETED' ? 'bg-slate-800 text-slate-400' : 'bg-amber-500/10 text-amber-400'
                      }`}>
                        {t.status}
                      </span>
                    </td>
                    <td className="py-3.5 text-right">
                      <select 
                        value={t.status}
                        onChange={e => handleUpdateTradeInStatus(t.id, e.target.value)}
                        className="bg-slate-950 text-slate-300 text-[10px] rounded p-1 border border-slate-800 outline-none"
                      >
                        <option value="PENDING">PENDING</option>
                        <option value="COMPLETED">COMPLETED</option>
                        <option value="CANCELLED">CANCELLED</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
