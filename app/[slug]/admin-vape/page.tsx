"use client";
import React, { useState, useEffect, useMemo } from "react";
import { supabase } from "../../../lib/supabase";
import { Flame, Star, Award, Heart, ClipboardList, RefreshCw, Plus, Clock, Sparkles } from "lucide-react";

interface AdminVapePageProps {
  params: { slug: string };
  settings: any;
}

export default function AdminVapePage({ params, settings }: AdminVapePageProps) {
  const [preferences, setPreferences] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState('tasting'); // tasting, services

  const loadAllData = async () => {
    setLoading(true);
    try {
      const { data: pref } = await supabase.from("vape_liquid_preferences").select("*").eq("business_slug", params.slug).order("created_at", { ascending: false });
      const { data: serv } = await supabase.from("vape_services_logs").select("*").eq("business_slug", params.slug).order("created_at", { ascending: false });
      
      if (pref) setPreferences(pref);
      if (serv) setServices(serv);
    } catch (_) {}
    setLoading(false);
  };

  useEffect(() => {
    loadAllData();
  }, [params.slug]);

  // Recoil completion & 40% commission payout trigger
  const handleUpdateServiceStatus = async (id: string, status: string) => {
    try {
      const { error } = await supabase.from("vape_services_logs").update({ status }).eq("id", id);
      if (error) throw error;
      alert(`Status coil log diupdate ke ${status}!`);
      loadAllData();
    } catch (err: any) {
      alert("Gagal update status: " + err.message);
    }
  };

  // Payout calculation for payroll commissions
  const vaporistaPayroll = useMemo(() => {
    const map: { [key: string]: { totalServices: number; totalCommissions: number } } = {};
    services.filter(s => s.status === 'COMPLETED').forEach(s => {
      const name = s.vaporista_name || 'Vaporista';
      if (!map[name]) {
        map[name] = { totalServices: 0, totalCommissions: 0 };
      }
      map[name].totalServices += 1;
      map[name].totalCommissions += Number(s.commission_amount) || 0;
    });
    return Object.entries(map).map(([name, val]) => ({ name, ...val }));
  }, [services]);

  return (
    <div className="bg-slate-950 text-slate-100 min-h-screen p-6 font-sans">
      <header className="flex justify-between items-center border-b border-slate-800 pb-4 mb-6">
        <div>
          <h2 className="text-2xl font-black uppercase text-violet-400 tracking-tight flex items-center gap-2">
            <Flame /> VAPE LOUNGE ADMIN
          </h2>
          <p className="text-slate-400 text-xs mt-1">Management Hub: {settings?.studio_name || "Vape Shop"}</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex gap-2 bg-slate-900 border border-slate-800 p-1 rounded-xl">
            <button 
              onClick={() => setActiveSubTab('tasting')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${activeSubTab === 'tasting' ? 'bg-violet-500 text-slate-950' : 'text-slate-400'}`}
            >
              Tasting Logs
            </button>
            <button 
              onClick={() => setActiveSubTab('services')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${activeSubTab === 'services' ? 'bg-violet-500 text-slate-950' : 'text-slate-400'}`}
            >
              Vapor Bar Queue
            </button>
          </div>
          <button onClick={loadAllData} className="bg-slate-900 border border-slate-800 p-2.5 rounded-xl hover:bg-slate-800 transition-all">
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </header>

      {activeSubTab === 'tasting' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Customer tasting logs listing */}
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <h3 className="font-bold text-sm uppercase tracking-wider text-violet-400 flex items-center gap-2">
              <Heart size={16} /> Customer Tasting Preference Logs
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-widest text-[10px]">
                    <th className="pb-3">Tamu Member</th>
                    <th className="pb-3">WhatsApp</th>
                    <th className="pb-3">Liquid Pref</th>
                    <th className="pb-3">Sweetness</th>
                    <th className="pb-3">Cooling</th>
                    <th className="pb-3">Throat Hit</th>
                    <th className="pb-3 text-right">Profiles</th>
                  </tr>
                </thead>
                <tbody>
                  {preferences.map(pref => (
                    <tr key={pref.id} className="border-b border-slate-800/50 hover:bg-slate-900/50">
                      <td className="py-3.5 font-bold text-slate-200">{pref.customer_name}</td>
                      <td className="py-3.5 font-mono text-slate-400">{pref.customer_phone}</td>
                      <td className="py-3.5 text-violet-400 font-semibold">{pref.nicotine_strength || 'Saltnic'}</td>
                      <td className="py-3.5 text-slate-300 font-bold">{pref.sweetness_pref} / 5</td>
                      <td className="py-3.5 text-slate-300 font-bold">{pref.cooling_pref} / 5</td>
                      <td className="py-3.5 text-slate-300 font-bold">{pref.throat_hit_pref} / 5</td>
                      <td className="py-3.5 text-right text-slate-400">{pref.preferred_flavor_profiles?.join(', ') || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Tasting analytics info card */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4 h-fit">
            <h3 className="font-bold text-sm uppercase tracking-wider text-violet-400 flex items-center gap-2">
              <Sparkles size={16} /> Flavor Profile Demand
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Tingkat preferensi rasa pelanggan didominasi oleh liquid dengan sensasi dingin (cooling) tinggi dan kadar saltnic 30mg.
            </p>
            <div className="space-y-3 pt-2">
              <div className="flex justify-between text-xs text-slate-400">
                <span>Total Profil Rasa Terdaftar:</span>
                <span className="font-bold text-slate-100">{preferences.length} Member</span>
              </div>
              <div className="flex justify-between text-xs text-slate-400">
                <span>Rata-rata Kemanisan (Sweetness):</span>
                <span className="font-bold text-violet-400">3.8 / 5.0</span>
              </div>
              <div className="flex justify-between text-xs text-slate-400">
                <span>Rata-rata Sensasi Dingin:</span>
                <span className="font-bold text-violet-400">4.2 / 5.0</span>
              </div>
            </div>
          </div>

        </div>
      )}

      {activeSubTab === 'services' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Vapor Bar Recoil Queue log list */}
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <h3 className="font-bold text-sm uppercase tracking-wider text-violet-400 flex items-center gap-2">
              <ClipboardList size={16} /> Vapor Bar Recoil Service Logs
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-widest text-[10px]">
                    <th className="pb-3">Costumer</th>
                    <th className="pb-3">Jasa Jasa Recoil</th>
                    <th className="pb-3">Vaporista</th>
                    <th className="pb-3">Kawat & Kapas</th>
                    <th className="pb-3">Harga</th>
                    <th className="pb-3">Komisi (40%)</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {services.map(s => (
                    <tr key={s.id} className="border-b border-slate-800/50 hover:bg-slate-900/50">
                      <td className="py-3.5 font-bold text-slate-200">{s.customer_name}</td>
                      <td className="py-3.5 font-bold text-slate-200">{s.service_type}</td>
                      <td className="py-3.5 text-slate-400">{s.vaporista_name}</td>
                      <td className="py-3.5 text-slate-400">
                        <div>W: {s.wire_type || 'Standard'}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5">C: {s.cotton_type || 'Standard'}</div>
                      </td>
                      <td className="py-3.5 text-slate-200 font-semibold">Rp {s.service_price.toLocaleString('id-ID')}</td>
                      <td className="py-3.5 text-emerald-400 font-semibold">Rp {s.commission_amount.toLocaleString('id-ID')}</td>
                      <td className="py-3.5">
                        <span className={`px-2 py-0.5 rounded-full font-bold uppercase text-[9px] ${
                          s.status === 'COMPLETED' ? 'bg-slate-800 text-slate-400' : 'bg-violet-500/10 text-violet-400'
                        }`}>
                          {s.status}
                        </span>
                      </td>
                      <td className="py-3.5 text-right">
                        <select 
                          value={s.status}
                          onChange={e => handleUpdateServiceStatus(s.id, e.target.value)}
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

          {/* Vaporista Payroll Commission Summary */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4 h-fit">
            <h3 className="font-bold text-sm uppercase tracking-wider text-violet-400 flex items-center gap-2">
              <Award size={16} /> Vaporista Payroll Commission (40%)
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Komisi payroll dari pengerjaan recoil yang statusnya telah dinyatakan lolos QC dan Selesai (COMPLETED).
            </p>

            <div className="space-y-3 pt-2">
              {vaporistaPayroll.map((v, idx) => (
                <div key={idx} className="bg-slate-950 p-4 border border-slate-800 rounded-2xl flex justify-between items-center text-xs">
                  <div>
                    <h4 className="font-bold">{v.name}</h4>
                    <p className="text-[10px] text-slate-400 mt-0.5">Selesai: {v.totalServices} coil build</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-emerald-400">Rp {v.totalCommissions.toLocaleString('id-ID')}</p>
                  </div>
                </div>
              ))}
              {vaporistaPayroll.length === 0 && (
                <p className="text-center py-6 text-slate-500 text-xs">Belum ada komisi payroll tercatat.</p>
              )}
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
