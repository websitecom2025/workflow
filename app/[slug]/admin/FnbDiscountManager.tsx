"use client";
import React, { useState, useEffect } from "react";
import { supabase } from "../../../lib/supabase";
import { Trash2, Edit3, PlusCircle, Check, Play, Ban, Save, X, Calendar, Clock } from "lucide-react";

interface Product {
  id: string;
  name: string;
  price: number;
  category?: string;
  image_url?: string;
}

interface FnbDiscount {
  id?: string;
  business_slug: string;
  name: string;
  discount_type: 'BUY_X_GET_Y' | 'PERCENTAGE' | 'VOLUME_THRESHOLD' | 'CROSS_SELL';
  is_active: boolean;
  rule_data: {
    buy_product_ids?: string[];
    buy_qty?: number;
    get_product_ids?: string[];
    get_qty?: number;
    get_discount_pct?: number;
    discount_pct?: number;
    product_ids?: string[];
    min_amount?: number;
    discount_amount?: number;
    trigger_product_ids?: string[];
    target_product_ids?: string[];
    target_discount_pct?: number;
  };
  schedule: {
    type: 'ALWAYS' | 'DATE_RANGE' | 'RECURRING';
    start_date?: string;
    end_date?: string;
    start_time?: string;
    end_time?: string;
    days?: number[]; // 0=Sunday, 1=Monday...
  };
  created_at?: string;
}

interface FnbDiscountManagerProps {
  params: { slug: string };
  products: Product[];
  pColor: string;
  cBg: string;
  tColor: string;
  stColor: string;
  cfmt: (amount: number) => string;
  businessType?: string;
}

export default function FnbDiscountManager({
  params,
  products = [],
  pColor,
  cBg,
  tColor,
  stColor,
  cfmt,
  businessType = 'fnb'
}: FnbDiscountManagerProps) {
  const [discounts, setDiscounts] = useState<FnbDiscount[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState("");
  const [discountType, setDiscountType] = useState<FnbDiscount["discount_type"]>("BUY_X_GET_Y");
  const [isActive, setIsActive] = useState(true);

  // Rule specific states
  const [buyProductIds, setBuyProductIds] = useState<string[]>([]);
  const [buyQty, setBuyQty] = useState(2);
  const [getProductIds, setGetProductIds] = useState<string[]>([]);
  const [getQty, setGetQty] = useState(1);
  const [getDiscountPct, setGetDiscountPct] = useState(100);

  const [discountPct, setDiscountPct] = useState(10);
  const [productIds, setProductIds] = useState<string[]>([]);

  const [minAmount, setMinAmount] = useState(100000);

  const [triggerProductIds, setTriggerProductIds] = useState<string[]>([]);
  const [targetProductIds, setTargetProductIds] = useState<string[]>([]);
  const [targetDiscountPct, setTargetDiscountPct] = useState(50);

  // Schedule states
  const [scheduleType, setScheduleType] = useState<FnbDiscount["schedule"]["type"]>("ALWAYS");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [startTime, setStartTime] = useState("00:00");
  const [endTime, setEndTime] = useState("23:59");
  const [days, setDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);

  const fetchDiscounts = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("fnb_discounts")
        .select("*")
        .eq("business_slug", params.slug)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setDiscounts(data || []);
    } catch (err) {
      console.error("Gagal memuat daftar diskon:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDiscounts();
  }, [params.slug]);

  const resetForm = () => {
    setName("");
    setDiscountType("BUY_X_GET_Y");
    setIsActive(true);
    setBuyProductIds([]);
    setBuyQty(2);
    setGetProductIds([]);
    setGetQty(1);
    setGetDiscountPct(100);
    setDiscountPct(10);
    setProductIds([]);
    setMinAmount(100000);
    setTriggerProductIds([]);
    setTargetProductIds([]);
    setTargetDiscountPct(50);
    setScheduleType("ALWAYS");
    setStartDate("");
    setEndDate("");
    setStartTime("00:00");
    setEndTime("23:59");
    setDays([0, 1, 2, 3, 4, 5, 6]);
    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (d: FnbDiscount) => {
    setEditingId(d.id || null);
    setName(d.name);
    setDiscountType(d.discount_type);
    setIsActive(d.is_active);

    // Populate rule data
    setBuyProductIds(d.rule_data.buy_product_ids || []);
    setBuyQty(d.rule_data.buy_qty ?? 2);
    setGetProductIds(d.rule_data.get_product_ids || []);
    setGetQty(d.rule_data.get_qty ?? 1);
    setGetDiscountPct(d.rule_data.get_discount_pct ?? 100);

    setDiscountPct(d.rule_data.discount_pct ?? 10);
    setProductIds(d.rule_data.product_ids || []);

    setMinAmount(d.rule_data.min_amount ?? 100000);

    setTriggerProductIds(d.rule_data.trigger_product_ids || []);
    setTargetProductIds(d.rule_data.target_product_ids || []);
    setTargetDiscountPct(d.rule_data.target_discount_pct ?? 50);

    // Populate schedule
    setScheduleType(d.schedule.type);
    setStartDate(d.schedule.start_date || "");
    setEndDate(d.schedule.end_date || "");
    setStartTime(d.schedule.start_time || "00:00");
    setEndTime(d.schedule.end_time || "23:59");
    setDays(d.schedule.days || [0, 1, 2, 3, 4, 5, 6]);

    setShowForm(true);
  };

  const toggleDay = (dayIndex: number) => {
    if (days.includes(dayIndex)) {
      setDays(days.filter((d) => d !== dayIndex));
    } else {
      setDays([...days, dayIndex].sort());
    }
  };

  const handleSave = async () => {
    if (!name.trim()) return alert("Nama promosi wajib diisi!");

    setIsSaving(true);

    const ruleData: any = {};
    if (discountType === "BUY_X_GET_Y") {
      if (buyProductIds.length === 0) return alert("Pilih produk pembelian (X)!");
      if (getProductIds.length === 0) return alert("Pilih produk bonus (Y)!");
      ruleData.buy_product_ids = buyProductIds;
      ruleData.buy_qty = buyQty;
      ruleData.get_product_ids = getProductIds;
      ruleData.get_qty = getQty;
      ruleData.get_discount_pct = getDiscountPct;
    } else if (discountType === "PERCENTAGE") {
      if (productIds.length === 0) return alert("Pilih produk yang didiskon!");
      ruleData.product_ids = productIds;
      ruleData.discount_pct = discountPct;
    } else if (discountType === "VOLUME_THRESHOLD") {
      ruleData.min_amount = minAmount;
      ruleData.discount_pct = discountPct;
    } else if (discountType === "CROSS_SELL") {
      if (triggerProductIds.length === 0) return alert("Pilih produk pemicu!");
      if (targetProductIds.length === 0) return alert("Pilih produk target diskon!");
      ruleData.trigger_product_ids = triggerProductIds;
      ruleData.target_product_ids = targetProductIds;
      ruleData.target_discount_pct = targetDiscountPct;
    }

    const scheduleData: any = {
      type: scheduleType,
      start_time: startTime,
      end_time: endTime,
      days: days
    };

    if (scheduleType === "DATE_RANGE") {
      if (!startDate || !endDate) return alert("Pilih tanggal mulai dan berakhir!");
      scheduleData.start_date = startDate;
      scheduleData.end_date = endDate;
    }

    const payload: FnbDiscount = {
      business_slug: params.slug,
      name,
      discount_type: discountType,
      is_active: isActive,
      rule_data: ruleData,
      schedule: scheduleData
    };

    try {
      if (editingId) {
        const { error } = await supabase
          .from("fnb_discounts")
          .update(payload)
          .eq("id", editingId);
        if (error) throw error;
        alert("✅ Promosi berhasil diperbarui!");
      } else {
        const { error } = await supabase
          .from("fnb_discounts")
          .insert([payload]);
        if (error) throw error;
        alert("✅ Promosi baru berhasil dibuat!");
      }
      resetForm();
      fetchDiscounts();
    } catch (err: any) {
      alert("❌ Gagal menyimpan diskon: " + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const toggleActive = async (id: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from("fnb_discounts")
        .update({ is_active: !currentStatus })
        .eq("id", id);
      if (error) throw error;
      setDiscounts(
        discounts.map((d) => (d.id === id ? { ...d, is_active: !currentStatus } : d))
      );
    } catch (err: any) {
      alert("Gagal memperbarui status: " + err.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus promosi ini?")) return;
    try {
      const { error } = await supabase
        .from("fnb_discounts")
        .delete()
        .eq("id", id);
      if (error) throw error;
      alert("🗑️ Promosi berhasil dihapus.");
      fetchDiscounts();
    } catch (err: any) {
      alert("Gagal menghapus promosi: " + err.message);
    }
  };

  const toggleSelectProductId = (id: string, listType: "buy" | "get" | "pct" | "trigger" | "target") => {
    let current: string[] = [];
    let setter: (val: string[]) => void = () => {};

    if (listType === "buy") { current = buyProductIds; setter = setBuyProductIds; }
    else if (listType === "get") { current = getProductIds; setter = setGetProductIds; }
    else if (listType === "pct") { current = productIds; setter = setProductIds; }
    else if (listType === "trigger") { current = triggerProductIds; setter = setTriggerProductIds; }
    else if (listType === "target") { current = targetProductIds; setter = setTargetProductIds; }

    if (current.includes(id)) {
      setter(current.filter((x) => x !== id));
    } else {
      setter([...current, id]);
    }
  };

  const selectAllProducts = (listType: "buy" | "get" | "pct" | "trigger" | "target") => {
    const allIds = products.map(p => p.id);
    let setter: (val: string[]) => void = () => {};

    if (listType === "buy") setter = setBuyProductIds;
    else if (listType === "get") setter = setGetProductIds;
    else if (listType === "pct") setter = setProductIds;
    else if (listType === "trigger") setter = setTriggerProductIds;
    else if (listType === "target") setter = setTargetProductIds;

    setter(allIds);
  };

  const deselectAllProducts = (listType: "buy" | "get" | "pct" | "trigger" | "target") => {
    let setter: (val: string[]) => void = () => {};

    if (listType === "buy") setter = setBuyProductIds;
    else if (listType === "get") setter = setGetProductIds;
    else if (listType === "pct") setter = setProductIds;
    else if (listType === "trigger") setter = setTriggerProductIds;
    else if (listType === "target") setter = setTargetProductIds;

    setter([]);
  };

  const formatScheduleText = (d: FnbDiscount) => {
    let t = "";
    if (d.schedule.type === "ALWAYS") {
      t += "Selalu Aktif";
    } else if (d.schedule.type === "DATE_RANGE") {
      t += `${d.schedule.start_date} s/d ${d.schedule.end_date}`;
    }

    if (d.schedule.start_time && d.schedule.end_time) {
      t += ` (${d.schedule.start_time} - ${d.schedule.end_time})`;
    }

    if (d.schedule.days && d.schedule.days.length < 7) {
      const dayLabels = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
      const dayNames = d.schedule.days.map((idx) => dayLabels[idx]).join(", ");
      t += ` · Hari: ${dayNames}`;
    }

    return t;
  };

  const bt = businessType || 'fnb';
  let promoTitle = "⚙️ F&B DISCOUNT & PROMOTIONS";
  let promoSubtitle = "Kelola diskon paket, happy hour, buy 2 get 1, dan cross-selling produk";
  if (bt === 'hotel') {
    promoTitle = "⚙️ HOTEL DISCOUNT & PROMOTIONS";
    promoSubtitle = "Kelola diskon inap durasi (Stay 3 Pay 2), diskon kamar, dan promosi musiman";
  } else if (bt === 'gadget') {
    promoTitle = "⚙️ GADGET DISCOUNT & PROMOTIONS";
    promoSubtitle = "Kelola diskon paket bundling, potongan trade-in, dan kupon diskon servis";
  } else if (bt === 'vape') {
    promoTitle = "⚙️ VAPE DISCOUNT & PROMOTIONS";
    promoSubtitle = "Kelola diskon bundle liquid + device, rewick gratis, dan promo lounge";
  }

  return (
    <div style={{ paddingBottom: "100px", color: tColor }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <div>
          <h2 style={{ color: pColor, margin: 0, fontSize: "18px", fontWeight: "900" }}>{promoTitle}</h2>
          <p style={{ margin: 0, fontSize: "11px", color: stColor }}>{promoSubtitle}</p>
        </div>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            style={{
              background: pColor,
              color: "black",
              padding: "10px 20px",
              borderRadius: "15px",
              border: "none",
              fontWeight: "900",
              cursor: "pointer",
              fontSize: "12px",
              display: "flex",
              alignItems: "center",
              gap: "6px"
            }}
          >
            <PlusCircle size={16} /> TAMBAH PROMOSI BARU
          </button>
        )}
      </div>

      {showForm && (
        <div style={{ background: "rgba(0,0,0,0.5)", border: `1px solid ${pColor}55`, borderRadius: "25px", padding: "25px", marginBottom: "25px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", borderBottom: "1px dashed #333", paddingBottom: "15px" }}>
            <h3 style={{ margin: 0, color: pColor, fontSize: "15px", fontWeight: "900" }}>
              {editingId ? "📝 EDIT PROMOSI / KELOMPOK DISKON" : "✨ BUAT PROMOSI BARU"}
            </h3>
            <button onClick={resetForm} style={{ background: "transparent", border: "none", color: stColor, cursor: "pointer" }}>
              <X size={20} />
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginBottom: "20px" }}>
            <div>
              <label style={{ fontSize: "11px", color: stColor, display: "block", marginBottom: "6px", fontWeight: "bold" }}>NAMA PROMOSI (Tampil di Kasir & Struk)</label>
              <input
                className="input-lux"
                type="text"
                placeholder="Misal: Promo Weekend Buy 2 Get 1 Matcha, Happy Hour Kopi"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{ margin: 0 }}
              />
            </div>
            <div>
              <label style={{ fontSize: "11px", color: stColor, display: "block", marginBottom: "6px", fontWeight: "bold" }}>TIPE PROMOSI / DISKON</label>
              <select
                className="input-lux"
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as FnbDiscount["discount_type"])}
                style={{ margin: 0 }}
              >
                <option value="BUY_X_GET_Y">Beli X Gratis Y (Buy X Get Y)</option>
                <option value="PERCENTAGE">Diskon Persentase pada Item Terpilih (1% - 100%)</option>
                <option value="VOLUME_THRESHOLD">Diskon Belanja Minimum (Volume/Spend Threshold)</option>
                <option value="CROSS_SELL">Cross-Selling (Beli A dapat Diskon % untuk B)</option>
              </select>
            </div>
          </div>

          {/* ================= RULES CONFIGURATION ================= */}
          <div style={{ background: "#000", border: "1px solid #222", padding: "20px", borderRadius: "15px", marginBottom: "20px" }}>
            <h4 style={{ margin: "0 0 15px", color: pColor, fontSize: "13px", fontWeight: "900" }}>⚙️ ATURAN & KONDISI DISKON</h4>

            {discountType === "BUY_X_GET_Y" && (
              <div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginBottom: "15px" }}>
                  <div>
                    <label style={{ fontSize: "11px", color: stColor, display: "block", marginBottom: "6px", fontWeight: "bold" }}>Jumlah Beli (X)</label>
                    <input className="input-lux" type="number" value={buyQty} onChange={(e) => setBuyQty(Math.max(1, parseInt(e.target.value) || 0))} style={{ margin: 0 }} />
                  </div>
                  <div>
                    <label style={{ fontSize: "11px", color: stColor, display: "block", marginBottom: "6px", fontWeight: "bold" }}>Jumlah Gratis (Y)</label>
                    <input className="input-lux" type="number" value={getQty} onChange={(e) => setGetQty(Math.max(1, parseInt(e.target.value) || 0))} style={{ margin: 0 }} />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginBottom: "15px" }}>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                      <label style={{ fontSize: "11px", color: stColor, fontWeight: "bold" }}>Produk yang Harus Dibeli (X)</label>
                      <div style={{ display: "flex", gap: "5px" }}>
                        <button onClick={() => selectAllProducts("buy")} style={{ background: "#222", color: "white", fontSize: "9px", border: "none", borderRadius: "4px", padding: "2px 6px", cursor: "pointer" }}>Semua</button>
                        <button onClick={() => deselectAllProducts("buy")} style={{ background: "#222", color: "white", fontSize: "9px", border: "none", borderRadius: "4px", padding: "2px 6px", cursor: "pointer" }}>Reset</button>
                      </div>
                    </div>
                    <div style={{ background: "#111", border: "1px solid #333", height: "150px", overflowY: "auto", padding: "10px", borderRadius: "10px" }} className="no-scrollbar">
                      {products.map((p) => {
                        const active = buyProductIds.includes(p.id);
                        return (
                          <div key={p.id} onClick={() => toggleSelectProductId(p.id, "buy")} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "6px 8px", cursor: "pointer", background: active ? "rgba(0,255,136,0.1)" : "transparent", borderRadius: "6px", marginBottom: "4px" }}>
                            <div style={{ width: "16px", height: "16px", border: "1px solid #666", borderRadius: "4px", display: "flex", alignItems: "center", justifyContent: "center", background: active ? "#00ff88" : "transparent" }}>
                              {active && <Check size={12} color="black" />}
                            </div>
                            <span style={{ fontSize: "11px", color: active ? "#00ff88" : "white" }}>{p.name} ({cfmt(p.price)})</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                      <label style={{ fontSize: "11px", color: stColor, fontWeight: "bold" }}>Produk Bonus/Gratis yang Didapatkan (Y)</label>
                      <div style={{ display: "flex", gap: "5px" }}>
                        <button onClick={() => selectAllProducts("get")} style={{ background: "#222", color: "white", fontSize: "9px", border: "none", borderRadius: "4px", padding: "2px 6px", cursor: "pointer" }}>Semua</button>
                        <button onClick={() => deselectAllProducts("get")} style={{ background: "#222", color: "white", fontSize: "9px", border: "none", borderRadius: "4px", padding: "2px 6px", cursor: "pointer" }}>Reset</button>
                      </div>
                    </div>
                    <div style={{ background: "#111", border: "1px solid #333", height: "150px", overflowY: "auto", padding: "10px", borderRadius: "10px" }} className="no-scrollbar">
                      {products.map((p) => {
                        const active = getProductIds.includes(p.id);
                        return (
                          <div key={p.id} onClick={() => toggleSelectProductId(p.id, "get")} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "6px 8px", cursor: "pointer", background: active ? "rgba(0,255,136,0.1)" : "transparent", borderRadius: "6px", marginBottom: "4px" }}>
                            <div style={{ width: "16px", height: "16px", border: "1px solid #666", borderRadius: "4px", display: "flex", alignItems: "center", justifyContent: "center", background: active ? "#00ff88" : "transparent" }}>
                              {active && <Check size={12} color="black" />}
                            </div>
                            <span style={{ fontSize: "11px", color: active ? "#00ff88" : "white" }}>{p.name}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: "11px", color: stColor, display: "block", marginBottom: "6px", fontWeight: "bold" }}>Persentase Diskon untuk Item Gratis (Y) - Default 100% untuk Gratis Total</label>
                  <input className="input-lux" type="number" min="1" max="100" value={getDiscountPct} onChange={(e) => setGetDiscountPct(Math.min(100, Math.max(1, parseInt(e.target.value) || 0)))} style={{ margin: 0, width: "150px" }} />
                </div>
              </div>
            )}

            {discountType === "PERCENTAGE" && (
              <div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: "20px" }}>
                  <div>
                    <label style={{ fontSize: "11px", color: stColor, display: "block", marginBottom: "6px", fontWeight: "bold" }}>Persentase Diskon (%)</label>
                    <input className="input-lux" type="number" min="1" max="100" value={discountPct} onChange={(e) => setDiscountPct(Math.min(100, Math.max(1, parseInt(e.target.value) || 0)))} style={{ margin: 0 }} />
                  </div>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                      <label style={{ fontSize: "11px", color: stColor, fontWeight: "bold" }}>Pilih Produk yang Terkena Diskon</label>
                      <div style={{ display: "flex", gap: "5px" }}>
                        <button onClick={() => selectAllProducts("pct")} style={{ background: "#222", color: "white", fontSize: "9px", border: "none", borderRadius: "4px", padding: "2px 6px", cursor: "pointer" }}>Semua</button>
                        <button onClick={() => deselectAllProducts("pct")} style={{ background: "#222", color: "white", fontSize: "9px", border: "none", borderRadius: "4px", padding: "2px 6px", cursor: "pointer" }}>Reset</button>
                      </div>
                    </div>
                    <div style={{ background: "#111", border: "1px solid #333", height: "180px", overflowY: "auto", padding: "10px", borderRadius: "10px" }} className="no-scrollbar">
                      {products.map((p) => {
                        const active = productIds.includes(p.id);
                        return (
                          <div key={p.id} onClick={() => toggleSelectProductId(p.id, "pct")} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "6px 8px", cursor: "pointer", background: active ? "rgba(0,255,136,0.1)" : "transparent", borderRadius: "6px", marginBottom: "4px" }}>
                            <div style={{ width: "16px", height: "16px", border: "1px solid #666", borderRadius: "4px", display: "flex", alignItems: "center", justifyContent: "center", background: active ? "#00ff88" : "transparent" }}>
                              {active && <Check size={12} color="black" />}
                            </div>
                            <span style={{ fontSize: "11px", color: active ? "#00ff88" : "white" }}>{p.name} ({cfmt(p.price)})</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {discountType === "VOLUME_THRESHOLD" && (
              <div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
                  <div>
                    <label style={{ fontSize: "11px", color: stColor, display: "block", marginBottom: "6px", fontWeight: "bold" }}>Minimal Jumlah Pembelian/Belanja (Rp)</label>
                    <input className="input-lux" type="number" value={minAmount} onChange={(e) => setMinAmount(Math.max(0, parseInt(e.target.value) || 0))} style={{ margin: 0 }} />
                  </div>
                  <div>
                    <label style={{ fontSize: "11px", color: stColor, display: "block", marginBottom: "6px", fontWeight: "bold" }}>Diskon Persentase (%)</label>
                    <input className="input-lux" type="number" min="1" max="100" value={discountPct} onChange={(e) => setDiscountPct(Math.min(100, Math.max(1, parseInt(e.target.value) || 0)))} style={{ margin: 0 }} />
                  </div>
                </div>
              </div>
            )}

            {discountType === "CROSS_SELL" && (
              <div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginBottom: "15px" }}>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                      <label style={{ fontSize: "11px", color: stColor, fontWeight: "bold" }}>1. Produk Pemicu (Beli ini...)</label>
                      <div style={{ display: "flex", gap: "5px" }}>
                        <button onClick={() => selectAllProducts("trigger")} style={{ background: "#222", color: "white", fontSize: "9px", border: "none", borderRadius: "4px", padding: "2px 6px", cursor: "pointer" }}>Semua</button>
                        <button onClick={() => deselectAllProducts("trigger")} style={{ background: "#222", color: "white", fontSize: "9px", border: "none", borderRadius: "4px", padding: "2px 6px", cursor: "pointer" }}>Reset</button>
                      </div>
                    </div>
                    <div style={{ background: "#111", border: "1px solid #333", height: "150px", overflowY: "auto", padding: "10px", borderRadius: "10px" }} className="no-scrollbar">
                      {products.map((p) => {
                        const active = triggerProductIds.includes(p.id);
                        return (
                          <div key={p.id} onClick={() => toggleSelectProductId(p.id, "trigger")} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "6px 8px", cursor: "pointer", background: active ? "rgba(0,255,136,0.1)" : "transparent", borderRadius: "6px", marginBottom: "4px" }}>
                            <div style={{ width: "16px", height: "16px", border: "1px solid #666", borderRadius: "4px", display: "flex", alignItems: "center", justifyContent: "center", background: active ? "#00ff88" : "transparent" }}>
                              {active && <Check size={12} color="black" />}
                            </div>
                            <span style={{ fontSize: "11px", color: active ? "#00ff88" : "white" }}>{p.name}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                      <label style={{ fontSize: "11px", color: stColor, fontWeight: "bold" }}>2. Produk Target (...Dapatkan diskon untuk ini)</label>
                      <div style={{ display: "flex", gap: "5px" }}>
                        <button onClick={() => selectAllProducts("target")} style={{ background: "#222", color: "white", fontSize: "9px", border: "none", borderRadius: "4px", padding: "2px 6px", cursor: "pointer" }}>Semua</button>
                        <button onClick={() => deselectAllProducts("target")} style={{ background: "#222", color: "white", fontSize: "9px", border: "none", borderRadius: "4px", padding: "2px 6px", cursor: "pointer" }}>Reset</button>
                      </div>
                    </div>
                    <div style={{ background: "#111", border: "1px solid #333", height: "150px", overflowY: "auto", padding: "10px", borderRadius: "10px" }} className="no-scrollbar">
                      {products.map((p) => {
                        const active = targetProductIds.includes(p.id);
                        return (
                          <div key={p.id} onClick={() => toggleSelectProductId(p.id, "target")} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "6px 8px", cursor: "pointer", background: active ? "rgba(0,255,136,0.1)" : "transparent", borderRadius: "6px", marginBottom: "4px" }}>
                            <div style={{ width: "16px", height: "16px", border: "1px solid #666", borderRadius: "4px", display: "flex", alignItems: "center", justifyContent: "center", background: active ? "#00ff88" : "transparent" }}>
                              {active && <Check size={12} color="black" />}
                            </div>
                            <span style={{ fontSize: "11px", color: active ? "#00ff88" : "white" }}>{p.name}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: "11px", color: stColor, display: "block", marginBottom: "6px", fontWeight: "bold" }}>Persentase Diskon untuk Produk Target (%)</label>
                  <input className="input-lux" type="number" min="1" max="100" value={targetDiscountPct} onChange={(e) => setTargetDiscountPct(Math.min(100, Math.max(1, parseInt(e.target.value) || 0)))} style={{ margin: 0, width: "150px" }} />
                </div>
              </div>
            )}
          </div>

          {/* ================= SCHEDULING CONFIGURATION ================= */}
          <div style={{ background: "#000", border: "1px solid #222", padding: "20px", borderRadius: "15px", marginBottom: "25px" }}>
            <h4 style={{ margin: "0 0 15px", color: pColor, fontSize: "13px", fontWeight: "900", display: "flex", alignItems: "center", gap: "6px" }}>
              <Calendar size={16} /> JADWAL KEAKTIFAN PROMO (SCHEDULING)
            </h4>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginBottom: "15px" }}>
              <div>
                <label style={{ fontSize: "11px", color: stColor, display: "block", marginBottom: "6px", fontWeight: "bold" }}>Metode Penjadwalan</label>
                <select className="input-lux" value={scheduleType} onChange={(e) => setScheduleType(e.target.value as any)} style={{ margin: 0 }}>
                  <option value="ALWAYS">Selalu Aktif (Tanpa Batas Tanggal)</option>
                  <option value="DATE_RANGE">Aktif Pada Periode Tanggal Tertentu</option>
                </select>
              </div>
              {scheduleType === "DATE_RANGE" && (
                <div style={{ display: "flex", gap: "10px" }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: "10px", color: stColor }}>Mulai Tanggal</label>
                    <input type="date" className="input-lux" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={{ margin: 0 }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: "10px", color: stColor }}>Sampai Tanggal</label>
                    <input type="date" className="input-lux" value={endDate} onChange={(e) => setEndDate(e.target.value)} style={{ margin: 0 }} />
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginBottom: "15px" }}>
              <div style={{ display: "flex", gap: "10px" }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: "10px", color: stColor }}><Clock size={12} style={{ verticalAlign: "middle", marginRight: "3px" }} /> Jam Mulai</label>
                  <input type="time" className="input-lux time-fix" value={startTime} onChange={(e) => setStartTime(e.target.value)} style={{ margin: 0 }} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: "10px", color: stColor }}><Clock size={12} style={{ verticalAlign: "middle", marginRight: "3px" }} /> Jam Selesai</label>
                  <input type="time" className="input-lux time-fix" value={endTime} onChange={(e) => setEndTime(e.target.value)} style={{ margin: 0 }} />
                </div>
              </div>
              <div>
                <label style={{ fontSize: "11px", color: stColor, display: "block", marginBottom: "6px", fontWeight: "bold" }}>Pilih Hari Aktif (Minggu - Sabtu)</label>
                <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
                  {["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((lbl, idx) => {
                    const active = days.includes(idx);
                    return (
                      <button
                        key={idx}
                        onClick={() => toggleDay(idx)}
                        style={{
                          background: active ? pColor : "#222",
                          color: active ? "black" : "white",
                          border: "none",
                          borderRadius: "8px",
                          padding: "6px 10px",
                          fontSize: "11px",
                          fontWeight: "bold",
                          cursor: "pointer"
                        }}
                      >
                        {lbl}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: "10px" }}>
            <button
              onClick={handleSave}
              disabled={isSaving}
              style={{
                flex: 1,
                background: pColor,
                color: "black",
                border: "none",
                padding: "15px",
                borderRadius: "15px",
                fontWeight: "bold",
                cursor: isSaving ? "not-allowed" : "pointer",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                gap: "8px"
              }}
            >
              {isSaving ? "Menyimpan..." : editingId ? <><Save size={16} /> PERBARUI PROMO</> : <><PlusCircle size={16} /> AKTIFKAN PROMO</>}
            </button>
            <button
              onClick={resetForm}
              style={{
                background: "transparent",
                color: "white",
                border: "1px solid #333",
                padding: "15px 25px",
                borderRadius: "15px",
                fontWeight: "bold",
                cursor: "pointer"
              }}
            >
              BATAL
            </button>
          </div>
        </div>
      )}

      {/* ================= DISCOUNTS LIST TABLE ================= */}
      {loading ? (
        <div style={{ padding: "40px 0", textAlign: "center", color: pColor }}>Memuat data promosi...</div>
      ) : discounts.length === 0 ? (
        <div style={{ background: "#111", padding: "40px", borderRadius: "20px", textAlign: "center", color: stColor, border: "1px solid #222" }}>
          <Ban size={40} style={{ marginBottom: "15px" }} />
          <p style={{ margin: 0, fontWeight: "bold" }}>Belum Ada Promosi yang Dibuat</p>
          <p style={{ margin: "5px 0 0", fontSize: "11px" }}>Buat grup diskon untuk meningkatkan omset dan upselling.</p>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "15px" }}>
          {discounts.map((d) => (
            <div
              key={d.id}
              style={{
                background: d.is_active ? "rgba(0,255,136,0.02)" : "transparent",
                border: d.is_active ? "1px solid rgba(0,255,136,0.15)" : "1px solid #222",
                padding: "20px",
                borderRadius: "20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center"
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                  <h4 style={{ margin: 0, fontSize: "15px", fontWeight: "900", color: d.is_active ? "white" : stColor }}>{d.name}</h4>
                  <span
                    style={{
                      fontSize: "9px",
                      fontWeight: "bold",
                      padding: "2px 8px",
                      borderRadius: "10px",
                      background:
                        d.discount_type === "BUY_X_GET_Y" ? "rgba(255,215,0,0.15)" :
                        d.discount_type === "PERCENTAGE" ? "rgba(0,204,255,0.15)" :
                        d.discount_type === "VOLUME_THRESHOLD" ? "rgba(167,139,250,0.15)" :
                        "rgba(255,140,0,0.15)",
                      color:
                        d.discount_type === "BUY_X_GET_Y" ? pColor :
                        d.discount_type === "PERCENTAGE" ? "#00ccff" :
                        d.discount_type === "VOLUME_THRESHOLD" ? "#a78bfa" :
                        "#ff8c00"
                    }}
                  >
                    {d.discount_type === "BUY_X_GET_Y" && "BUY X GET Y"}
                    {d.discount_type === "PERCENTAGE" && `ITEM DISCOUNT ${d.rule_data.discount_pct}%`}
                    {d.discount_type === "VOLUME_THRESHOLD" && `VOLUME DISK. ${d.rule_data.discount_pct}%`}
                    {d.discount_type === "CROSS_SELL" && "CROSS-SELLING"}
                  </span>
                </div>

                <div style={{ fontSize: "11px", color: stColor }}>
                  {d.discount_type === "BUY_X_GET_Y" && (
                    <p style={{ margin: "0 0 4px" }}>
                      Beli {d.rule_data.buy_qty}x [
                      {d.rule_data.buy_product_ids?.map((id) => products.find((p) => p.id === id)?.name).join(", ")}
                      ] Gratis {d.rule_data.get_qty}x [
                      {d.rule_data.get_product_ids?.map((id) => products.find((p) => p.id === id)?.name).join(", ")}
                      ] ({d.rule_data.get_discount_pct}% Off)
                    </p>
                  )}
                  {d.discount_type === "PERCENTAGE" && (
                    <p style={{ margin: "0 0 4px" }}>
                      Diskon {d.rule_data.discount_pct}% untuk produk: [
                      {d.rule_data.product_ids?.map((id) => products.find((p) => p.id === id)?.name).join(", ")}
                      ]
                    </p>
                  )}
                  {d.discount_type === "VOLUME_THRESHOLD" && (
                    <p style={{ margin: "0 0 4px" }}>
                      Minimal belanja {cfmt(d.rule_data.min_amount || 0)} mendapatkan potongan {d.rule_data.discount_pct}%
                    </p>
                  )}
                  {d.discount_type === "CROSS_SELL" && (
                    <p style={{ margin: "0 0 4px" }}>
                      Beli [
                      {d.rule_data.trigger_product_ids?.map((id) => products.find((p) => p.id === id)?.name).join(", ")}
                      ] untuk dapat diskon {d.rule_data.target_discount_pct}% pada [
                      {d.rule_data.target_product_ids?.map((id) => products.find((p) => p.id === id)?.name).join(", ")}
                      ]
                    </p>
                  )}
                  <p style={{ margin: 0, fontSize: "10px", color: d.is_active ? "#00ff88" : stColor }}>
                    📅 {formatScheduleText(d)}
                  </p>
                </div>
              </div>

              <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                <button
                  onClick={() => toggleActive(d.id!, d.is_active)}
                  style={{
                    background: d.is_active ? "rgba(0,255,136,0.15)" : "#222",
                    color: d.is_active ? "#00ff88" : "#888",
                    border: "none",
                    padding: "8px 12px",
                    borderRadius: "10px",
                    cursor: "pointer",
                    fontSize: "11px",
                    fontWeight: "bold",
                    display: "flex",
                    alignItems: "center",
                    gap: "5px"
                  }}
                >
                  {d.is_active ? (
                    <><Play size={12} /> AKTIF</>
                  ) : (
                    <><Ban size={12} /> NON-AKTIF</>
                  )}
                </button>
                <button
                  onClick={() => handleEdit(d)}
                  style={{
                    background: "rgba(255,255,255,0.05)",
                    border: "1px solid #333",
                    color: "white",
                    padding: "8px",
                    borderRadius: "10px",
                    cursor: "pointer"
                  }}
                >
                  <Edit3 size={15} />
                </button>
                <button
                  onClick={() => handleDelete(d.id!)}
                  style={{
                    background: "rgba(255,68,68,0.1)",
                    border: "none",
                    color: "#ff4444",
                    padding: "8px",
                    borderRadius: "10px",
                    cursor: "pointer"
                  }}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
