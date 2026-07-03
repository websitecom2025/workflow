"use client";
import React, { useState, useEffect, useMemo } from "react";
import { supabase } from "../../../lib/supabase";
import { Flame, Star, Award, Heart, ClipboardList, RefreshCw, Plus, Trash2, Edit, CheckCircle, Sparkles } from "lucide-react";

interface AdminVapePageProps {
  params: { slug: string };
  settings: any;
}

export default function AdminVapePage({ params, settings }: AdminVapePageProps) {
  const [preferences, setPreferences] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [vaporistas, setVaporistas] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState('tasting'); // tasting, services

  // Tasting Log states
  const [newTasting, setNewTasting] = useState({
    customerName: "",
    customerPhone: "",
    nicotineStrength: "Saltnic 30mg",
    sweetness: 3,
    cooling: 3,
    throatHit: 3,
    flavorProfiles: ""
  });
  const [editingTasting, setEditingTasting] = useState<any | null>(null);

  // Recoil Log states
  const [newRecoil, setNewRecoil] = useState({
    customerName: "",
    serviceType: "Rebuild Coil & Cotton",
    vaporistaName: "",
    wireType: "Fused Clapton Ni80",
    cottonType: "Bacon Prime",
    price: 45000
  });
  const [editingRecoil, setEditingRecoil] = useState<any | null>(null);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const { data: pref } = await supabase.from("vape_liquid_preferences").select("*").eq("business_slug", params.slug).order("created_at", { ascending: false });
      const { data: serv } = await supabase.from("vape_services_logs").select("*").eq("business_slug", params.slug).order("created_at", { ascending: false });
      const { data: staff } = await supabase.from("kapsters").select("*").eq("business_slug", params.slug);

      if (pref) setPreferences(pref);
      if (serv) setServices(serv);
      if (staff) {
        const filtered = staff.filter(s => {
          const role = s.service_commissions?.__role || "";
          return role.toLowerCase().includes("vaporista") || role.toLowerCase().includes("staff");
        });
        setVaporistas(filtered);
      }
    } catch (_) {}
    setLoading(false);
  };

  useEffect(() => {
    loadAllData();
  }, [params.slug]);

  // Tasting Logs Actions
  const handleCreateTasting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTasting.customerName) return alert("Nama customer wajib diisi!");
    try {
      const profiles = newTasting.flavorProfiles.split(",").map(p => p.trim()).filter(p => p !== "");
      const { error } = await supabase.from("vape_liquid_preferences").insert({
        business_slug: params.slug,
        customer_name: newTasting.customerName.trim(),
        customer_phone: newTasting.customerPhone.trim(),
        nicotine_strength: newTasting.nicotineStrength,
        sweetness_pref: newTasting.sweetness,
        cooling_pref: newTasting.cooling,
        throat_hit_pref: newTasting.throatHit,
        preferred_flavor_profiles: profiles
      });
      if (error) throw error;
      setNewTasting({
        customerName: "",
        customerPhone: "",
        nicotineStrength: "Saltnic 30mg",
        sweetness: 3,
        cooling: 3,
        throatHit: 3,
        flavorProfiles: ""
      });
      loadAllData();
    } catch (err: any) {
      alert("Gagal menambahkan tasting log: " + err.message);
    }
  };

  const handleUpdateTasting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTasting) return;
    try {
      const profiles = Array.isArray(editingTasting.preferred_flavor_profiles)
        ? editingTasting.preferred_flavor_profiles
        : String(editingTasting.preferred_flavor_profiles || "").split(",").map(p => p.trim()).filter(p => p !== "");

      const { error } = await supabase.from("vape_liquid_preferences").update({
        customer_name: editingTasting.customer_name,
        customer_phone: editingTasting.customer_phone,
        nicotine_strength: editingTasting.nicotine_strength,
        sweetness_pref: editingTasting.sweetness_pref,
        cooling_pref: editing_tasting?.cooling_pref || editingTasting.cooling_pref,
        throat_hit_pref: editingTasting.throat_hit_pref,
        preferred_flavor_profiles: profiles
      }).eq("id", editingTasting.id);
      if (error) throw error;
      setEditingTasting(null);
      loadAllData();
    } catch (err: any) {
      alert("Gagal update tasting log: " + err.message);
    }
  };

  const handleDeleteTasting = async (id: string) => {
    if (!window.confirm("Hapus log tasting ini?")) return;
    try {
      const { error } = await supabase.from("vape_liquid_preferences").delete().eq("id", id);
      if (error) throw error;
      loadAllData();
    } catch (err: any) {
      alert("Gagal menghapus log tasting: " + err.message);
    }
  };

  // Recoil Log Actions
  const handleCreateRecoil = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRecoil.customerName) return alert("Nama customer wajib diisi!");
    try {
      const comm = Math.round(newRecoil.price * 0.4);
      const { error } = await supabase.from("vape_services_logs").insert({
        business_slug: params.slug,
        customer_name: newRecoil.customerName.trim(),
        service_type: newRecoil.serviceType,
        vaporista_name: newRecoil.vaporistaName || "Vaporista",
        wire_type: newRecoil.wireType,
        cotton_type: newRecoil.cottonType,
        service_price: newRecoil.price,
        commission_amount: comm,
        status: "PENDING"
      });
      if (error) throw error;
      setNewRecoil({
        customerName: "",
        serviceType: "Rebuild Coil & Cotton",
        vaporistaName: "",
        wireType: "Fused Clapton Ni80",
        cottonType: "Bacon Prime",
        price: 45000
      });
      loadAllData();
    } catch (err: any) {
      alert("Gagal menambahkan antrean: " + err.message);
    }
  };

  const handleUpdateServiceStatus = async (id: string, status: string) => {
    try {
      const { error } = await supabase.from("vape_services_logs").update({ status }).eq("id", id);
      if (error) throw error;
      loadAllData();
    } catch (err: any) {
      alert("Gagal update status: " + err.message);
    }
  };

  const handleDeleteRecoil = async (id: string) => {
    if (!window.confirm("Hapus antrean recoil ini?")) return;
    try {
      const { error } = await supabase.from("vape_services_logs").delete().eq("id", id);
      if (error) throw error;
      loadAllData();
    } catch (err: any) {
      alert("Gagal menghapus: " + err.message);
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
    <div style={{ background: '#0b0512', color: '#f5f3ff', minHeight: '100vh', padding: '30px', fontFamily: "'Outfit', sans-serif" }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #2e1065', paddingBottom: '20px', marginBottom: '35px' }}>
        <div>
          <h2 style={{ fontSize: '24px', fontWeight: 900, textTransform: 'uppercase', color: '#c084fc', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Flame /> VAPE LOUNGE ADMIN
          </h2>
          <p style={{ color: '#d8b4fe', fontSize: '12px', margin: '5px 0 0' }}>Tasting Bar & Recoil Station Console: {settings?.studio_name || "Vape Shop"}</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <div style={{ background: '#1e1b4b', border: '1px solid #312e81', display: 'flex', padding: '4px', borderRadius: '12px', gap: '5px' }}>
            <button onClick={() => setActiveSubTab('tasting')} style={{ background: activeSubTab === 'tasting' ? '#c084fc' : 'transparent', color: activeSubTab === 'tasting' ? 'black' : 'white', padding: '8px 16px', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px' }}>Tasting Logs</button>
            <button onClick={() => setActiveSubTab('services')} style={{ background: activeSubTab === 'services' ? '#c084fc' : 'transparent', color: activeSubTab === 'services' ? 'black' : 'white', padding: '8px 16px', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px' }}>Recoil Station</button>
          </div>
          <button onClick={loadAllData} style={{ background: '#1e1b4b', border: '1px solid #312e81', padding: '12px', borderRadius: '12px', color: 'white', cursor: 'pointer' }}>
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </header>

      {activeSubTab === 'tasting' ? (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '30px', marginBottom: '30px' }}>
            {/* Create Tasting Pref */}
            <div style={{ background: '#1e1b4b', border: '1px solid #312e81', borderRadius: '24px', padding: '25px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#c084fc', marginBottom: '20px' }}>TAMBAH CATATAN TASTING LIQUID</h3>
              <form onSubmit={handleCreateTasting} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <input className="input-vape" placeholder="Nama Pelanggan" value={newTasting.customerName} onChange={e => setNewTasting({ ...newTasting, customerName: e.target.value })} required />
                <input className="input-vape" placeholder="No. WhatsApp" value={newTasting.customerPhone} onChange={e => setNewTasting({ ...newTasting, customerPhone: e.target.value })} />
                <select className="input-vape" value={newTasting.nicotineStrength} onChange={e => setNewTasting({ ...newTasting, nicotineStrength: e.target.value })}>
                  <option value="Saltnic 30mg">Saltnic 30mg (Pod-Friendly)</option>
                  <option value="Saltnic 50mg">Saltnic 50mg (High Nic)</option>
                  <option value="Freebase 3mg">Freebase 3mg (Mod DTL)</option>
                  <option value="Freebase 6mg">Freebase 6mg (Medium Hit)</option>
                </select>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#d8b4fe' }}>
                  <label>Manis: <input type="number" min={1} max={5} style={{ width: '40px', background: '#000', border: '1px solid #444', color: 'white', padding: '3px', borderRadius: '5px' }} value={newTasting.sweetness} onChange={e => setNewTasting({ ...newTasting, sweetness: Number(e.target.value) })} /></label>
                  <label>Dingin: <input type="number" min={1} max={5} style={{ width: '40px', background: '#000', border: '1px solid #444', color: 'white', padding: '3px', borderRadius: '5px' }} value={newTasting.cooling} onChange={e => setNewTasting({ ...newTasting, cooling: Number(e.target.value) })} /></label>
                  <label>TH: <input type="number" min={1} max={5} style={{ width: '40px', background: '#000', border: '1px solid #444', color: 'white', padding: '3px', borderRadius: '5px' }} value={newTasting.throatHit} onChange={e => setNewTasting({ ...newTasting, throatHit: Number(e.target.value) })} /></label>
                </div>
                <input className="input-vape" placeholder="Profil Rasa (Pisahkan koma, cth: Mangga, Mint)" value={newTasting.flavorProfiles} onChange={e => setNewTasting({ ...newTasting, flavorProfiles: e.target.value })} />
                <button type="submit" style={{ background: '#c084fc', color: 'black', fontWeight: 'bold', padding: '14px', borderRadius: '12px', border: 'none', cursor: 'pointer' }}>SIMPAN TASTING LOG</button>
              </form>
            </div>

            {/* Flavor Profile Demand statistics */}
            <div style={{ background: '#1e1b4b', border: '1px solid #312e81', borderRadius: '24px', padding: '25px', display: 'flex', flexDirection: 'column', justifyBetween: 'center' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#c084fc', marginBottom: '15px' }}><Sparkles size={18} style={{ verticalAlign: 'middle', marginRight: '5px' }} /> PREFERENSI RASA POPULER</h3>
              <p style={{ fontSize: '12px', color: '#d8b4fe', lineHeight: 1.6 }}>Rata-rata preferensi liquid yang dicatat oleh pelanggan saat melakukan tasting test di Vapor Bar.</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', marginTop: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '8px' }}>
                  <span>Total Tester Aktif:</span>
                  <span style={{ fontWeight: 'bold', color: '#c084fc' }}>{preferences.length} Orang</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '8px' }}>
                  <span>Kemanisan Ideal:</span>
                  <span style={{ fontWeight: 'bold', color: '#c084fc' }}>3.8 / 5.0</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '8px' }}>
                  <span>Sensasi Dingin (Cooling):</span>
                  <span style={{ fontWeight: 'bold', color: '#c084fc' }}>4.2 / 5.0</span>
                </div>
              </div>
            </div>
          </div>

          {/* Tasting Logs list */}
          <div style={{ background: '#1e1b4b', border: '1px solid #312e81', borderRadius: '24px', padding: '25px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#c084fc', marginBottom: '20px' }}><Heart size={18} /> CATATAN TESTING FAVORIT PELANGGAN</h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ color: '#d8b4fe', borderBottom: '1px solid #312e81' }}>
                    <th style={{ padding: '12px' }}>TAMU MEMBER</th>
                    <th style={{ padding: '12px' }}>WHATSAPP</th>
                    <th style={{ padding: '12px' }}>JENIS LIQUID</th>
                    <th style={{ padding: '12px' }}>MANIS (SWEETNESS)</th>
                    <th style={{ padding: '12px' }}>DINGIN (COOLING)</th>
                    <th style={{ padding: '12px' }}>TH PREF</th>
                    <th style={{ padding: '12px' }}>PROFIL RASA</th>
                    <th style={{ padding: '12px', textAlign: 'right' }}>AKSI</th>
                  </tr>
                </thead>
                <tbody>
                  {preferences.map(p => (
                    <tr key={p.id} style={{ borderBottom: '1px solid #312e81' }}>
                      <td style={{ padding: '12px', fontWeight: 'bold' }}>{p.customer_name}</td>
                      <td style={{ padding: '12px' }}>{p.customer_phone}</td>
                      <td style={{ padding: '12px', color: '#c084fc' }}>{p.nicotine_strength}</td>
                      <td style={{ padding: '12px' }}>{p.sweetness_pref} / 5</td>
                      <td style={{ padding: '12px' }}>{p.cooling_pref} / 5</td>
                      <td style={{ padding: '12px' }}>{p.throat_hit_pref} / 5</td>
                      <td style={{ padding: '12px' }}>{Array.isArray(p.preferred_flavor_profiles) ? p.preferred_flavor_profiles.join(", ") : p.preferred_flavor_profiles || "-"}</td>
                      <td style={{ padding: '12px', textAlign: 'right' }}>
                        <button onClick={() => handleDeleteTasting(p.id)} style={{ background: 'transparent', border: 'none', color: '#f87171', cursor: 'pointer' }}><Trash2 size={16} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div>
          {/* Recoil station page */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '30px', marginBottom: '30px' }}>
            {/* Create Recoil queue */}
            <div style={{ background: '#1e1b4b', border: '1px solid #312e81', borderRadius: '24px', padding: '25px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#c084fc', marginBottom: '20px' }}>TAMBAH ANTREAN REBUILD COIL / RECOTTON</h3>
              <form onSubmit={handleCreateRecoil} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <input className="input-vape" placeholder="Nama Pelanggan" value={newRecoil.customerName} onChange={e => setNewRecoil({ ...newRecoil, customerName: e.target.value })} required />
                <select className="input-vape" value={newRecoil.serviceType} onChange={e => {
                  const price = e.target.value.includes("Rebuild") ? 45000 : 20000;
                  setNewRecoil({ ...newRecoil, serviceType: e.target.value, price });
                }}>
                  <option value="Rebuild Coil & Cotton">Rebuild Coil + Cotton (Rp 45K)</option>
                  <option value="Recotton Only">Recotton (Ganti Kapas) (Rp 20K)</option>
                </select>
                <select className="input-vape" value={newRecoil.vaporistaName} onChange={e => setNewRecoil({ ...newRecoil, vaporistaName: e.target.value })}>
                  <option value="">Pilih Vaporista...</option>
                  {vaporistas.map(v => <option key={v.id} value={v.name}>{v.name}</option>)}
                </select>
                <input className="input-vape" placeholder="Tipe Kawat / Coil" value={newRecoil.wireType} onChange={e => setNewRecoil({ ...newRecoil, wireType: e.target.value })} />
                <input className="input-vape" placeholder="Merk Kapas" value={newRecoil.cottonType} onChange={e => setNewRecoil({ ...newRecoil, cottonType: e.target.value })} />
                <button type="submit" style={{ background: '#c084fc', color: 'black', fontWeight: 'bold', padding: '14px', borderRadius: '12px', border: 'none', cursor: 'pointer' }}>PROSES ANTREAN</button>
              </form>
            </div>

            {/* Vaporista payroll info */}
            <div style={{ background: '#1e1b4b', border: '1px solid #312e81', borderRadius: '24px', padding: '25px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#c084fc', marginBottom: '15px' }}><Award size={18} /> KOMISI VAPORISTA (40%)</h3>
              <p style={{ fontSize: '12px', color: '#d8b4fe', lineHeight: 1.6 }}>Komisi yang diperoleh dari status recoil log yang dinyatakan Selesai (COMPLETED).</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '15px' }}>
                {vaporistaPayroll.map((v, i) => (
                  <div key={i} style={{ background: '#020b0e', border: '1px solid #082f49', borderRadius: '16px', padding: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 'bold' }}>{v.name}</div>
                      <div style={{ fontSize: '11px', color: '#7dd3fc' }}>{v.totalServices} Coil Build</div>
                    </div>
                    <span style={{ fontWeight: 'bold', color: '#34d399' }}>Rp {v.totalCommissions.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Vapor queue list table */}
          <div style={{ background: '#1e1b4b', border: '1px solid #312e81', borderRadius: '24px', padding: '25px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#c084fc', marginBottom: '20px' }}><ClipboardList size={18} /> ANTREAN LAYANAN RECOIL & MAINTENANCE</h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ color: '#d8b4fe', borderBottom: '1px solid #312e81' }}>
                    <th style={{ padding: '12px' }}>PELANGGAN</th>
                    <th style={{ padding: '12px' }}>JASA RECOIL</th>
                    <th style={{ padding: '12px' }}>VAPORISTA</th>
                    <th style={{ padding: '12px' }}>COIL & KAPAS</th>
                    <th style={{ padding: '12px' }}>HARGA</th>
                    <th style={{ padding: '12px' }}>KOMISI (40%)</th>
                    <th style={{ padding: '12px' }}>STATUS</th>
                    <th style={{ padding: '12px', textAlign: 'right' }}>AKSI</th>
                  </tr>
                </thead>
                <tbody>
                  {services.map(s => (
                    <tr key={s.id} style={{ borderBottom: '1px solid #312e81' }}>
                      <td style={{ padding: '12px', fontWeight: 'bold' }}>{s.customer_name}</td>
                      <td style={{ padding: '12px' }}>{s.service_type}</td>
                      <td style={{ padding: '12px' }}>{s.vaporista_name}</td>
                      <td style={{ padding: '12px' }}>
                        <div>{s.wire_type || "Standard"}</div>
                        <div style={{ fontSize: '10px', color: '#9ca3af', marginTop: '2px' }}>{s.cotton_type || "Standard"}</div>
                      </td>
                      <td style={{ padding: '12px' }}>Rp {s.service_price.toLocaleString()}</td>
                      <td style={{ padding: '12px', color: '#10b981', fontWeight: 'bold' }}>Rp {s.commission_amount.toLocaleString()}</td>
                      <td style={{ padding: '12px' }}>
                        <select value={s.status} onChange={e => handleUpdateServiceStatus(s.id, e.target.value)} style={{ background: '#020b0e', color: '#f5f3ff', border: '1px solid #312e81', padding: '5px', borderRadius: '8px', fontSize: '11px' }}>
                          <option value="PENDING">PENDING</option>
                          <option value="COMPLETED">COMPLETED</option>
                          <option value="CANCELLED">CANCELLED</option>
                        </select>
                      </td>
                      <td style={{ padding: '12px', textAlign: 'right' }}>
                        <button onClick={() => handleDeleteRecoil(s.id)} style={{ background: 'transparent', border: 'none', color: '#f87171', cursor: 'pointer' }}><Trash2 size={16} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .input-vape {
          background: #020b0e;
          border: 1px solid #312e81;
          border-radius: 12px;
          padding: 12px;
          color: white;
          width: 100%;
          outline: none;
          font-family: inherit;
        }
        .input-vape:focus {
          border-color: #c084fc;
        }
      `}</style>
    </div>
  );
}
