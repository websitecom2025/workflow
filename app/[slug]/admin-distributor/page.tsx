"use client";
import React, { useState, useEffect, useRef } from "react";
import { supabase } from "../../../lib/supabase";
import { 
  TrendingUp, 
  Truck, 
  Store, 
  Package, 
  Trash2, 
  Edit, 
  CheckCircle, 
  AlertTriangle, 
  FileText, 
  DollarSign, 
  MapPin, 
  Calendar, 
  UserCheck, 
  RefreshCw, 
  UploadCloud,
  FileCheck
} from "lucide-react";

interface AdminDistributorPageProps {
  params: { slug: string };
  settings: any;
}

export default function AdminDistributorPage({ params, settings }: AdminDistributorPageProps) {
  const pColor = "#FFD700";
  const cBg = "#111111";

  // Data lists
  const [stores, setStores] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [salesmen, setSalesmen] = useState<any[]>([]);
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Active sub-tab
  const [subTab, setSubTab] = useState<"dashboard" | "pelanggan" | "produk" | "kirim" | "retur" | "piutang">("dashboard");

  // Form states
  const [storeForm, setStoreForm] = useState({
    id: "",
    member_id: "",
    name: "",
    phone: "",
    address: "",
    region: "",
    payment_terms_days: 14
  });

  const [productForm, setProductForm] = useState({
    id: "",
    name: "",
    base_price: 0,
    price: 0,
    stock_qty: 0,
    low_stock_threshold: 10,
    category: "Frozen Food"
  });

  const [deliveryForm, setDeliveryForm] = useState({
    storeId: "",
    productId: "",
    qty: 1,
    salesmanId: "",
    paymentMethod: "PIUTANG",
    bookingDate: new Date().toISOString().split("T")[0],
    proofUrl: ""
  });

  const [returnForm, setReturnForm] = useState({
    storeId: "",
    productId: "",
    qty: 1,
    bookingDate: new Date().toISOString().split("T")[0],
    reason: "Damaged / Expired"
  });

  // Canvas Signature pad
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Stores (from studio_members)
      const { data: stData } = await supabase
        .from("studio_members")
        .select("*")
        .eq("business_slug", params.slug)
        .order("created_at", { ascending: false });

      // 2. Fetch Products
      const { data: prodData } = await supabase
        .from("products_store")
        .select("*")
        .eq("business_slug", params.slug)
        .order("created_at", { ascending: false });

      // 3. Fetch Salesmen
      const { data: salesData } = await supabase
        .from("kapsters")
        .select("*")
        .eq("business_slug", params.slug);

      // 4. Fetch Deliveries (Reservations)
      const { data: delData } = await supabase
        .from("industrial_reservations")
        .select("*")
        .eq("business_slug", params.slug)
        .order("created_at", { ascending: false });

      if (stData) setStores(stData);
      if (prodData) setProducts(prodData);
      if (salesData) setSalesmen(salesData);
      if (delData) setDeliveries(delData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [params.slug]);

  // Clean Canvas
  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
  };

  // Canvas Handlers
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.beginPath();
        const rect = canvas.getBoundingClientRect();
        ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#00ff88";
        setIsDrawing(true);
      }
    }
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        const rect = canvas.getBoundingClientRect();
        ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
        ctx.stroke();
      }
    }
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  // Upload proof of delivery file
  const handleProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const cleanFileName = file.name.replace(/\s+/g, "_").replace(/[^a-zA-Z0-9_.]/g, "");
      const path = `${params.slug}/distributor/proof_${Date.now()}_${cleanFileName}`;
      const { error: uploadError } = await supabase.storage.from("portofolio").upload(path, file);
      if (uploadError) throw uploadError;
      const { data: url } = supabase.storage.from("portofolio").getPublicUrl(path);
      setDeliveryForm(prev => ({ ...prev, proofUrl: url.publicUrl }));
      alert("Bukti Foto Berhasil Diunggah! ✅");
    } catch (err: any) {
      alert("Upload gagal: " + err.message);
    }
  };

  // Store CRUD
  const saveStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeForm.name || !storeForm.phone) return alert("Nama Toko & Kontak wajib diisi!");
    try {
      const payload = {
        business_slug: params.slug,
        member_id: storeForm.member_id || `T${Date.now().toString().slice(-4)}`,
        name: storeForm.name,
        phone: storeForm.phone,
        address: storeForm.address,
        region: storeForm.region,
        payment_terms_days: Number(storeForm.payment_terms_days),
        expiry_date: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0] // default fallback
      };

      if (storeForm.id) {
        await supabase.from("studio_members").update(payload).eq("id", storeForm.id);
      } else {
        await supabase.from("studio_members").insert([payload]);
      }

      setStoreForm({ id: "", member_id: "", name: "", phone: "", address: "", region: "", payment_terms_days: 14 });
      loadData();
      alert("Toko berhasil disimpan! 🏪");
    } catch (err: any) {
      alert("Error: " + err.message);
    }
  };

  const deleteStore = async (id: string) => {
    if (!confirm("Hapus Toko ini?")) return;
    await supabase.from("studio_members").delete().eq("id", id);
    loadData();
  };

  // Product CRUD
  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.name || productForm.price <= 0) return alert("Lengkapi data produk!");
    try {
      const payload = {
        business_slug: params.slug,
        name: productForm.name,
        base_price: Number(productForm.base_price),
        price: Number(productForm.price),
        stock_qty: Number(productForm.stock_qty),
        low_stock_threshold: Number(productForm.low_stock_threshold),
        category: productForm.category
      };

      if (productForm.id) {
        await supabase.from("products_store").update(payload).eq("id", productForm.id);
      } else {
        await supabase.from("products_store").insert([payload]);
      }

      setProductForm({ id: "", name: "", base_price: 0, price: 0, stock_qty: 0, low_stock_threshold: 10, category: "Frozen Food" });
      loadData();
      alert("Produk berhasil disimpan! 📦");
    } catch (err: any) {
      alert("Error: " + err.message);
    }
  };

  const deleteProduct = async (id: string) => {
    if (!confirm("Hapus Produk ini?")) return;
    await supabase.from("products_store").delete().eq("id", id);
    loadData();
  };

  // Delivery Submission
  const submitDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deliveryForm.storeId || !deliveryForm.productId || deliveryForm.qty <= 0) return alert("Pilih Toko, Produk, dan Qty!");

    const store = stores.find(s => s.id === deliveryForm.storeId);
    const product = products.find(p => p.id === deliveryForm.productId);
    const salesman = salesmen.find(sm => sm.id === deliveryForm.salesmanId);

    if (!store || !product) return;

    // Check stock
    if (product.stock_qty < deliveryForm.qty) {
      if (!confirm(`Peringatan: Stok sistem (${product.stock_qty}) kurang dari Qty Kirim (${deliveryForm.qty}). Lanjutkan?`)) return;
    }

    try {
      const grossVal = product.price * deliveryForm.qty;
      const cogsVal = product.base_price * deliveryForm.qty;

      // Extract Signature Base64
      let finalProofUrl = deliveryForm.proofUrl;
      const canvas = canvasRef.current;
      if (canvas) {
        const dataUrl = canvas.toDataURL();
        // check if blank (roughly)
        if (dataUrl.length > 2000) {
          finalProofUrl = dataUrl; // save local canvas signature base64
        }
      }

      // 1. Record transaction delivery
      const { error } = await supabase.from("industrial_reservations").insert({
        business_slug: params.slug,
        customer_name: store.name,
        customer_whatsapp: store.phone,
        service_name: product.name,
        kapster_id: salesman?.id || null,
        booking_date: deliveryForm.bookingDate,
        booking_time: "12:00:00",
        payment_method: deliveryForm.paymentMethod,
        total_price: grossVal,
        original_price: cogsVal, // HPP
        item_qty: deliveryForm.qty,
        status: deliveryForm.paymentMethod === "PIUTANG" ? "PENDING" : "COMPLETED",
        proof_url: finalProofUrl,
        discount_note: String(store.payment_terms_days) // Tempo days
      });

      if (error) throw error;

      // 2. Reduce product stock
      const newStock = Math.max(0, product.stock_qty - deliveryForm.qty);
      await supabase.from("products_store").update({ stock_qty: newStock }).eq("id", product.id);

      // 3. Update store balance if PIUTANG
      if (deliveryForm.paymentMethod === "PIUTANG") {
        const newBalance = Number(store.balance || 0) + grossVal;
        await supabase.from("studio_members").update({ balance: newBalance }).eq("id", store.id);
      }

      setDeliveryForm({
        storeId: "",
        productId: "",
        qty: 1,
        salesmanId: "",
        paymentMethod: "PIUTANG",
        bookingDate: new Date().toISOString().split("T")[0],
        proofUrl: ""
      });
      clearSignature();
      loadData();
      alert("Pengiriman Berhasil Dicatat! 🚚");
    } catch (err: any) {
      alert("Gagal memproses pengiriman: " + err.message);
    }
  };

  // Return Submission
  const submitReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnForm.storeId || !returnForm.productId || returnForm.qty <= 0) return alert("Lengkapi data retur!");

    const store = stores.find(s => s.id === returnForm.storeId);
    const product = products.find(p => p.id === returnForm.productId);

    if (!store || !product) return;

    try {
      const grossVal = product.price * returnForm.qty;
      const cogsVal = product.base_price * returnForm.qty;

      // 1. Record Return as a specific status in reservations
      const { error } = await supabase.from("industrial_reservations").insert({
        business_slug: params.slug,
        customer_name: store.name,
        customer_whatsapp: store.phone,
        service_name: `[RETUR] ${product.name}`,
        booking_date: returnForm.bookingDate,
        booking_time: "12:00:00",
        payment_method: "RETUR",
        total_price: -grossVal, // negative omzet
        original_price: -cogsVal, // negative HPP
        item_qty: returnForm.qty,
        status: "RETURNED",
        notes: returnForm.reason
      });

      if (error) throw error;

      // 2. Return stock to warehouse
      const newStock = product.stock_qty + returnForm.qty;
      await supabase.from("products_store").update({ stock_qty: newStock }).eq("id", product.id);

      // 3. Deduct store A.R. balance if applicable
      const newBalance = Math.max(0, Number(store.balance || 0) - grossVal);
      await supabase.from("studio_members").update({ balance: newBalance }).eq("id", store.id);

      setReturnForm({
        storeId: "",
        productId: "",
        qty: 1,
        bookingDate: new Date().toISOString().split("T")[0],
        reason: "Damaged / Expired"
      });
      loadData();
      alert("Data Retur Berhasil Disimpan & Stok Dikembalikan! 📦🔄");
    } catch (err: any) {
      alert("Error: " + err.message);
    }
  };

  // Settle Account Receivable (A.R.)
  const settleBill = async (deliveryId: string) => {
    const delivery = deliveries.find(d => d.id === deliveryId);
    if (!delivery) return;

    const store = stores.find(s => s.name === delivery.customer_name);
    if (!store) return;

    if (!confirm(`Selesaikan piutang senilai Rp ${delivery.total_price.toLocaleString()} dari toko ${delivery.customer_name}?`)) return;

    try {
      // 1. Update reservation status to COMPLETED
      await supabase.from("industrial_reservations").update({ status: "COMPLETED" }).eq("id", deliveryId);

      // 2. Reduce store balance
      const newBalance = Math.max(0, Number(store.balance || 0) - delivery.total_price);
      await supabase.from("studio_members").update({ balance: newBalance }).eq("id", store.id);

      loadData();
      alert("Tagihan Piutang Toko Berhasil Dilunasi! 💳✅");
    } catch (err: any) {
      alert("Gagal melunasi: " + err.message);
    }
  };

  // Calculations for Dashboards
  // Filter out returns to compute net values
  const activeDeliveries = deliveries.filter(d => d.status !== "RETURNED");
  const returns = deliveries.filter(d => d.status === "RETURNED");

  const totalOmzet = deliveries.reduce((acc, d) => acc + Number(d.total_price), 0); // returns are negative, so totalOmzet is Net Sales
  const totalHPP = deliveries.reduce((acc, d) => acc + Number(d.original_price || 0), 0);
  const totalLabaKotor = totalOmzet - totalHPP;
  
  // Total Return values
  const totalRetur = Math.abs(returns.reduce((acc, r) => acc + Number(r.total_price), 0));
  
  // Outstanding A.R.
  const totalPiutang = stores.reduce((acc, s) => acc + Number(s.balance || 0), 0);

  // Performance calculations
  // 1. Sales per Toko
  const storeStats: Record<string, { omzet: number; profit: number }> = {};
  deliveries.forEach(d => {
    const storeName = d.customer_name;
    if (!storeStats[storeName]) {
      storeStats[storeName] = { omzet: 0, profit: 0 };
    }
    storeStats[storeName].omzet += Number(d.total_price);
    storeStats[storeName].profit += (Number(d.total_price) - Number(d.original_price || 0));
  });

  // 2. Sales per Produk
  const productStats: Record<string, { qty: number; profit: number }> = {};
  deliveries.forEach(d => {
    const pName = d.service_name.replace("[RETUR] ", "");
    if (!productStats[pName]) {
      productStats[pName] = { qty: 0, profit: 0 };
    }
    const qty = Number(d.item_qty || 1);
    const sign = d.status === "RETURNED" ? -1 : 1;
    productStats[pName].qty += (qty * sign);
    productStats[pName].profit += (Number(d.total_price) - Number(d.original_price || 0));
  });

  // 3. Sales per Salesman
  const salesStats: Record<string, { count: number; value: number }> = {};
  activeDeliveries.forEach(d => {
    if (d.kapster_id) {
      const sm = salesmen.find(s => s.id === d.kapster_id);
      const smName = sm ? sm.name : "Unknown Sales";
      if (!salesStats[smName]) {
        salesStats[smName] = { count: 0, value: 0 };
      }
      salesStats[smName].count += 1;
      salesStats[smName].value += Number(d.total_price);
    }
  });

  return (
    <div style={{ color: "white", paddingBottom: "100px" }}>
      {/* HEADER */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "25px" }}>
        <div>
          <h2 style={{ color: pColor, fontSize: "22px", margin: 0, fontWeight: "900", textTransform: "uppercase" }}>
            🚚 FMCG & FOOD DISTRIBUTOR CONSOLE
          </h2>
          <p style={{ color: "#888", fontSize: "12px", margin: "4px 0 0" }}>
            Sistem Supply Chain, Monitor Piutang Toko & Logistik Multirute
          </p>
        </div>
        <button onClick={loadData} disabled={loading} style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "white", padding: "10px 18px", borderRadius: "15px", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px", fontWeight: "bold" }}>
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> REFRESH DATA
        </button>
      </div>

      {/* SUB-TABS */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "25px", overflowX: "auto" }} className="no-scrollbar">
        {[
          { id: "dashboard", label: "📊 DASHBOARD & KINERJA", icon: TrendingUp },
          { id: "pelanggan", label: "🏪 MASTER OUTLET / TOKO", icon: Store },
          { id: "produk", label: "📦 SKU / STOK GUDANG", icon: Package },
          { id: "kirim", label: "🚚 CATAT PENGIRIMAN", icon: Truck },
          { id: "retur", label: "🔄 KELOLA RETUR BARANG", icon: RefreshCw },
          { id: "piutang", label: "💳 TAGIHAN PIUTANG TOKO", icon: DollarSign }
        ].map(t => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id as any)}
            style={{
              background: subTab === t.id ? pColor : "transparent",
              color: subTab === t.id ? "black" : "#aaa",
              border: subTab === t.id ? "none" : "1px solid rgba(255,255,255,0.1)",
              padding: "12px 20px",
              borderRadius: "20px",
              fontWeight: "900",
              fontSize: "12px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              whiteSpace: "nowrap"
            }}
          >
            <t.icon size={16} /> {t.label}
          </button>
        ))}
      </div>

      {/* ==============================================================
          1. DASHBOARD TAB
          ============================================================== */}
      {subTab === "dashboard" && (
        <div>
          {/* STATS HIGHLIGHT */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "15px", marginBottom: "30px" }}>
            {[
              { label: "NET OMZET", value: totalOmzet, color: "#00ff88", sub: "Penjualan setelah retur" },
              { label: "HPP BARANG", value: totalHPP, color: "#aaa", sub: "Harga Pokok Pembelian" },
              { label: "LABA KOTOR", value: totalLabaKotor, color: pColor, sub: "Margin Kotor Distribusi" },
              { label: "TOTAL RETUR", value: totalRetur, color: "#ff4444", sub: "Barang rusak / kedaluwarsa" },
              { label: "PIUTANG JALAN", value: totalPiutang, color: "#ff8800", sub: "Tagihan jatuh tempo" }
            ].map(item => (
              <div key={item.label} style={{ background: "rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.05)", padding: "20px", borderRadius: "20px" }}>
                <p style={{ margin: 0, fontSize: "11px", color: "#888", fontWeight: "bold" }}>{item.label}</p>
                <h2 style={{ margin: "10px 0 5px", fontSize: "22px", color: item.color, fontWeight: "900" }}>
                  Rp {item.value.toLocaleString()}
                </h2>
                <p style={{ margin: 0, fontSize: "9px", color: "#555" }}>{item.sub}</p>
              </div>
            ))}
          </div>

          {/* CRITICAL STOCK ALERTS */}
          {products.some(p => p.stock_qty <= (p.low_stock_threshold || 10)) && (
            <div style={{ background: "rgba(255,136,0,0.05)", border: "1px solid rgba(255,136,0,0.3)", padding: "20px", borderRadius: "25px", marginBottom: "30px" }}>
              <h3 style={{ color: "#ff8800", margin: "0 0 10px", fontSize: "14px", fontWeight: "bold", display: "flex", alignItems: "center", gap: "8px" }}>
                <AlertTriangle size={18} /> PERINGATAN GUDANG: STOK DI BAWAH MINIMUM!
              </h3>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                {products.filter(p => p.stock_qty <= (p.low_stock_threshold || 10)).map(p => (
                  <span key={p.id} style={{ background: "#222", border: "1px solid #ff8800", color: "#ff8800", padding: "6px 12px", borderRadius: "10px", fontSize: "11px", fontWeight: "bold" }}>
                    {p.name} ({p.stock_qty} pcs tersisa - Batas Min: {p.low_stock_threshold})
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* PERFORMANCE GRIDS */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "20px" }}>
            
            {/* 1. Dashboard Kinerja Toko */}
            <div style={{ background: "rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.05)", padding: "20px", borderRadius: "25px" }}>
              <h3 style={{ color: pColor, fontSize: "14px", margin: "0 0 15px", fontWeight: "bold" }}>🏪 KINERJA OUTLET / TOKO</h3>
              <div style={{ maxHeight: "250px", overflowY: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #333", color: "#888" }}>
                      <th style={{ textAlign: "left", padding: "8px" }}>NAMA TOKO</th>
                      <th style={{ textAlign: "right", padding: "8px" }}>OMZET</th>
                      <th style={{ textAlign: "right", padding: "8px" }}>MARGIN PROFIT</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.keys(storeStats).map(sName => (
                      <tr key={sName} style={{ borderBottom: "1px solid #222" }}>
                        <td style={{ padding: "8px", fontWeight: "bold" }}>{sName}</td>
                        <td style={{ padding: "8px", textAlign: "right" }}>Rp {storeStats[sName].omzet.toLocaleString()}</td>
                        <td style={{ padding: "8px", textAlign: "right", color: "#00ff88" }}>Rp {storeStats[sName].profit.toLocaleString()}</td>
                      </tr>
                    ))}
                    {Object.keys(storeStats).length === 0 && (
                      <tr><td colSpan={3} style={{ textAlign: "center", padding: "20px", color: "#555" }}>Belum ada data pengiriman</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 2. Dashboard Kinerja Produk */}
            <div style={{ background: "rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.05)", padding: "20px", borderRadius: "25px" }}>
              <h3 style={{ color: pColor, fontSize: "14px", margin: "0 0 15px", fontWeight: "bold" }}>📦 SKU PRODUK TERLARIS</h3>
              <div style={{ maxHeight: "250px", overflowY: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #333", color: "#888" }}>
                      <th style={{ textAlign: "left", padding: "8px" }}>PRODUK</th>
                      <th style={{ textAlign: "right", padding: "8px" }}>TERJUAL</th>
                      <th style={{ textAlign: "right", padding: "8px" }}>EST. UNTUNG</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.keys(productStats).map(pName => (
                      <tr key={pName} style={{ borderBottom: "1px solid #222" }}>
                        <td style={{ padding: "8px", fontWeight: "bold" }}>{pName}</td>
                        <td style={{ padding: "8px", textAlign: "right" }}>{productStats[pName].qty} pcs</td>
                        <td style={{ padding: "8px", textAlign: "right", color: "#00ff88" }}>Rp {productStats[pName].profit.toLocaleString()}</td>
                      </tr>
                    ))}
                    {Object.keys(productStats).length === 0 && (
                      <tr><td colSpan={3} style={{ textAlign: "center", padding: "20px", color: "#555" }}>Belum ada data produk terjual</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 3. Kinerja Tim Sales Lapangan */}
            <div style={{ background: "rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.05)", padding: "20px", borderRadius: "25px" }}>
              <h3 style={{ color: pColor, fontSize: "14px", margin: "0 0 15px", fontWeight: "bold" }}>👔 PRESTASI TIM SALES LAPANGAN</h3>
              <div style={{ maxHeight: "250px", overflowY: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #333", color: "#888" }}>
                      <th style={{ textAlign: "left", padding: "8px" }}>NAMA SALES</th>
                      <th style={{ textAlign: "center", padding: "8px" }}>PENGIRIMAN</th>
                      <th style={{ textAlign: "right", padding: "8px" }}>NILAI DISTRIBUSI</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.keys(salesStats).map(smName => (
                      <tr key={smName} style={{ borderBottom: "1px solid #222" }}>
                        <td style={{ padding: "8px", fontWeight: "bold" }}>{smName}</td>
                        <td style={{ padding: "8px", textAlign: "center" }}>{salesStats[smName].count} Toko</td>
                        <td style={{ padding: "8px", textAlign: "right", color: pColor }}>Rp {salesStats[smName].value.toLocaleString()}</td>
                      </tr>
                    ))}
                    {Object.keys(salesStats).length === 0 && (
                      <tr><td colSpan={3} style={{ textAlign: "center", padding: "20px", color: "#555" }}>Belum ada data kunjungan sales</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ==============================================================
          2. OUTLET / PELANGGAN TAB
          ============================================================== */}
      {subTab === "pelanggan" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "25px" }}>
          {/* Add / Edit Form */}
          <div style={{ background: "rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.05)", padding: "25px", borderRadius: "25px", height: "fit-content" }}>
            <h3 style={{ color: pColor, margin: "0 0 20px" }}>
              {storeForm.id ? "🔄 EDIT DATA OUTLET" : "➕ REGISTRASI OUTLET BARU"}
            </h3>
            <form onSubmit={saveStore} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ fontSize: "10px", color: "#888" }}>Kode/ID Toko</label>
                <input className="input-lux" style={{ margin: 0 }} placeholder="Contoh: T001 (Kosongkan untuk auto)" value={storeForm.member_id} onChange={e => setStoreForm({ ...storeForm, member_id: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: "10px", color: "#888" }}>Nama Toko / Outlet *</label>
                <input className="input-lux" style={{ margin: 0 }} required placeholder="Contoh: Minimarket Alfamidi Juanda" value={storeForm.name} onChange={e => setStoreForm({ ...storeForm, name: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: "10px", color: "#888" }}>Nomor PIC/Kontak Toko *</label>
                <input className="input-lux" style={{ margin: 0 }} required placeholder="Contoh: 6281234567" value={storeForm.phone} onChange={e => setStoreForm({ ...storeForm, phone: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: "10px", color: "#888" }}>Alamat Lengkap Toko</label>
                <input className="input-lux" style={{ margin: 0 }} placeholder="Contoh: Jalan Raya Juanda No. 12, Sidoarjo" value={storeForm.address} onChange={e => setStoreForm({ ...storeForm, address: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: "10px", color: "#888" }}>Wilayah Rute Distribusi</label>
                <input className="input-lux" style={{ margin: 0 }} placeholder="Contoh: Sidoarjo Timur" value={storeForm.region} onChange={e => setStoreForm({ ...storeForm, region: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: "10px", color: "#888" }}>Jatuh Tempo Piutang (Hari)</label>
                <input type="number" min={0} className="input-lux" style={{ margin: 0 }} placeholder="Contoh: 14 Hari" value={storeForm.payment_terms_days} onChange={e => setStoreForm({ ...storeForm, payment_terms_days: Number(e.target.value) })} />
              </div>
              <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
                <button type="submit" style={{ flex: 2, background: "#00ff88", color: "black", border: "none", padding: "12px", borderRadius: "15px", fontWeight: "900", cursor: "pointer" }}>
                  SIMPAN TOKO
                </button>
                {storeForm.id && (
                  <button type="button" onClick={() => setStoreForm({ id: "", member_id: "", name: "", phone: "", address: "", region: "", payment_terms_days: 14 })} style={{ flex: 1, background: "transparent", color: "#888", border: "1px solid #333", padding: "12px", borderRadius: "15px", fontWeight: "bold", cursor: "pointer" }}>
                    BATAL
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Stores List */}
          <div style={{ background: "rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.05)", padding: "25px", borderRadius: "25px" }}>
            <h3 style={{ color: pColor, margin: "0 0 20px" }}>🏪 DAFTAR OUTLET / TOKO AKTIF</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {stores.map(s => (
                <div key={s.id} style={{ background: "#000", border: "1px solid #222", padding: "15px", borderRadius: "15px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                    <span style={{ fontSize: "13px", fontWeight: "900", color: pColor }}>{s.member_id} - {s.name}</span>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <Edit size={16} style={{ cursor: "pointer", color: "#aaa" }} onClick={() => setStoreForm({ id: s.id, member_id: s.member_id, name: s.name, phone: s.phone, address: s.address || "", region: s.region || "", payment_terms_days: s.payment_terms_days || 14 })} />
                      <Trash2 size={16} style={{ cursor: "pointer", color: "#ff4444" }} onClick={() => deleteStore(s.id)} />
                    </div>
                  </div>
                  <p style={{ margin: "0 0 5px", fontSize: "11px", color: "#aaa" }}>📍 {s.address || "Belum ada alamat"}</p>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "10px", color: "#666" }}>
                    <span>📞 {s.phone} | Rute: {s.region || "Umum"}</span>
                    <span style={{ color: "#ff8800", fontWeight: "bold" }}>Tempo: {s.payment_terms_days || 14} Hari</span>
                  </div>
                </div>
              ))}
              {stores.length === 0 && (
                <p style={{ textAlign: "center", color: "#555", padding: "40px" }}>Belum ada toko yang terdaftar.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==============================================================
          3. SKU / STOK GUDANG TAB
          ============================================================== */}
      {subTab === "produk" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "25px" }}>
          {/* Add / Edit Form */}
          <div style={{ background: "rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.05)", padding: "25px", borderRadius: "25px", height: "fit-content" }}>
            <h3 style={{ color: pColor, margin: "0 0 20px" }}>
              {productForm.id ? "🔄 EDIT SKU PRODUK" : "➕ TAMBAH SKU BARU"}
            </h3>
            <form onSubmit={saveProduct} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ fontSize: "10px", color: "#888" }}>Nama Produk / SKU *</label>
                <input className="input-lux" style={{ margin: 0 }} required placeholder="Contoh: Nugget Ayam 500gr" value={productForm.name} onChange={e => setProductForm({ ...productForm, name: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: "10px", color: "#888" }}>Kategori Makanan / Barang</label>
                <select className="input-lux" style={{ margin: 0 }} value={productForm.category} onChange={e => setProductForm({ ...productForm, category: e.target.value })}>
                  <option value="Frozen Food">Frozen Food (Butuh Pendingin)</option>
                  <option value="Dry Food / Snack">Dry Food / Snack</option>
                  <option value="Minuman / FMCG">Minuman / FMCG</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: "10px", color: "#888" }}>Harga Beli Pabrik (HPP) *</label>
                <input type="number" className="input-lux" style={{ margin: 0 }} required placeholder="Contoh: 15000" value={productForm.base_price === 0 ? "" : productForm.base_price} onChange={e => setProductForm({ ...productForm, base_price: Number(e.target.value) })} />
              </div>
              <div>
                <label style={{ fontSize: "10px", color: "#888" }}>Harga Jual ke Toko *</label>
                <input type="number" className="input-lux" style={{ margin: 0 }} required placeholder="Contoh: 18500" value={productForm.price === 0 ? "" : productForm.price} onChange={e => setProductForm({ ...productForm, price: Number(e.target.value) })} />
              </div>
              <div>
                <label style={{ fontSize: "10px", color: "#888" }}>Stok Awal Gudang</label>
                <input type="number" className="input-lux" style={{ margin: 0 }} placeholder="Contoh: 100" value={productForm.stock_qty === 0 ? "" : productForm.stock_qty} onChange={e => setProductForm({ ...productForm, stock_qty: Number(e.target.value) })} />
              </div>
              <div>
                <label style={{ fontSize: "10px", color: "#888" }}>Batas Minimum Restock Alert</label>
                <input type="number" className="input-lux" style={{ margin: 0 }} placeholder="Contoh: 10" value={productForm.low_stock_threshold} onChange={e => setProductForm({ ...productForm, low_stock_threshold: Number(e.target.value) })} />
              </div>
              <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
                <button type="submit" style={{ flex: 2, background: "#00ff88", color: "black", border: "none", padding: "12px", borderRadius: "15px", fontWeight: "900", cursor: "pointer" }}>
                  SIMPAN PRODUK
                </button>
                {productForm.id && (
                  <button type="button" onClick={() => setProductForm({ id: "", name: "", base_price: 0, price: 0, stock_qty: 0, low_stock_threshold: 10, category: "Frozen Food" })} style={{ flex: 1, background: "transparent", color: "#888", border: "1px solid #333", padding: "12px", borderRadius: "15px", fontWeight: "bold", cursor: "pointer" }}>
                    BATAL
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Products List */}
          <div style={{ background: "rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.05)", padding: "25px", borderRadius: "25px" }}>
            <h3 style={{ color: pColor, margin: "0 0 20px" }}>📦 SKU GUDANG & PERSEDIAAN</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {products.map(p => {
                const isLow = p.stock_qty <= (p.low_stock_threshold || 10);
                return (
                  <div key={p.id} style={{ background: "#000", border: `1px solid ${isLow ? "#ff8800" : "#222"}`, padding: "15px", borderRadius: "15px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                      <span style={{ fontSize: "13px", fontWeight: "900", color: pColor }}>{p.name}</span>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <Edit size={16} style={{ cursor: "pointer", color: "#aaa" }} onClick={() => setProductForm({ id: p.id, name: p.name, base_price: p.base_price || 0, price: p.price, stock_qty: p.stock_qty || 0, low_stock_threshold: p.low_stock_threshold || 10, category: p.category || "Frozen Food" })} />
                        <Trash2 size={16} style={{ cursor: "pointer", color: "#ff4444" }} onClick={() => deleteProduct(p.id)} />
                      </div>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "#aaa", marginBottom: "5px" }}>
                      <span>HPP: Rp {Number(p.base_price || 0).toLocaleString()} | Jual: Rp {p.price.toLocaleString()}</span>
                      <span style={{ color: "#00ff88", fontWeight: "bold" }}>Margin: Rp {Math.max(0, p.price - Number(p.base_price || 0)).toLocaleString()}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "10px", color: "#666" }}>
                      <span>🏷️ Kategori: {p.category || "Frozen Food"}</span>
                      <span style={{ background: isLow ? "#ff8800" : "#111", color: isLow ? "black" : "white", padding: "4px 8px", borderRadius: "6px", fontWeight: "bold" }}>
                        STOK: {p.stock_qty || 0} pcs {isLow && "⚠️"}
                      </span>
                    </div>
                  </div>
                );
              })}
              {products.length === 0 && (
                <p style={{ textAlign: "center", color: "#555", padding: "40px" }}>Belum ada produk terdaftar.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==============================================================
          4. CATAT PENGIRIMAN TAB
          ============================================================== */}
      {subTab === "kirim" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "25px" }}>
          {/* Dispatch creation Form */}
          <div style={{ background: "rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.05)", padding: "25px", borderRadius: "25px" }}>
            <h3 style={{ color: pColor, margin: "0 0 20px" }}>🚚 CATAT PENGIRIMAN (DISPATCH DELIVERY)</h3>
            <form onSubmit={submitDelivery} style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
              <div>
                <label style={{ fontSize: "11px", color: "#888", display: "block", marginBottom: "4px" }}>Pilih Toko / Outlet Tujuan *</label>
                <select className="input-lux" style={{ margin: 0 }} required value={deliveryForm.storeId} onChange={e => setDeliveryForm({ ...deliveryForm, storeId: e.target.value })}>
                  <option value="">-- Pilih Outlet --</option>
                  {stores.map(s => <option key={s.id} value={s.id}>{s.name} (Rute: {s.region || "Umum"})</option>)}
                </select>
              </div>
              
              <div style={{ display: "flex", gap: "10px" }}>
                <div style={{ flex: 2 }}>
                  <label style={{ fontSize: "11px", color: "#888", display: "block", marginBottom: "4px" }}>Pilih SKU Produk *</label>
                  <select className="input-lux" style={{ margin: 0 }} required value={deliveryForm.productId} onChange={e => setDeliveryForm({ ...deliveryForm, productId: e.target.value })}>
                    <option value="">-- Pilih Barang --</option>
                    {products.map(p => <option key={p.id} value={p.id}>{p.name} (Harga: Rp {p.price.toLocaleString()})</option>)}
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: "11px", color: "#888", display: "block", marginBottom: "4px" }}>Qty (pcs) *</label>
                  <input type="number" min={1} required className="input-lux" style={{ margin: 0 }} value={deliveryForm.qty} onChange={e => setDeliveryForm({ ...deliveryForm, qty: Number(e.target.value) })} />
                </div>
              </div>

              <div style={{ display: "flex", gap: "10px" }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: "11px", color: "#888", display: "block", marginBottom: "4px" }}>Sales / Driver *</label>
                  <select className="input-lux" style={{ margin: 0 }} required value={deliveryForm.salesmanId} onChange={e => setDeliveryForm({ ...deliveryForm, salesmanId: e.target.value })}>
                    <option value="">-- Pilih Personel --</option>
                    {salesmen.map(sm => <option key={sm.id} value={sm.id}>{sm.name}</option>)}
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: "11px", color: "#888", display: "block", marginBottom: "4px" }}>Metode Bayar *</label>
                  <select className="input-lux" style={{ margin: 0 }} required value={deliveryForm.paymentMethod} onChange={e => setDeliveryForm({ ...deliveryForm, paymentMethod: e.target.value })}>
                    <option value="PIUTANG">Piutang (Tempo Toko)</option>
                    <option value="CASH">Lunas (Cash / Transfer)</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: "11px", color: "#888", display: "block", marginBottom: "4px" }}>Tanggal Pengiriman</label>
                <input type="date" className="input-lux" style={{ margin: 0 }} value={deliveryForm.bookingDate} onChange={e => setDeliveryForm({ ...deliveryForm, bookingDate: e.target.value })} />
              </div>

              {/* Upload Proof */}
              <div>
                <label style={{ fontSize: "11px", color: "#888", display: "block", marginBottom: "4px" }}>Upload Bukti Foto / Surat Jalan</label>
                <label className="input-lux" style={{ margin: 0, textAlign: "center", cursor: "pointer", display: "block", background: "#222" }}>
                  <UploadCloud size={16} style={{ verticalAlign: "middle", marginRight: "8px" }} /> 
                  {deliveryForm.proofUrl ? "Foto Berhasil Terpilih! ✅" : "Pilih File Gambar"}
                  <input type="file" hidden accept="image/*" onChange={handleProofUpload} />
                </label>
              </div>

              {/* Digital Signature */}
              <div>
                <label style={{ fontSize: "11px", color: "#888", display: "block", marginBottom: "4px" }}>Tanda Tangan Digital Penerima Toko (Canvas)</label>
                <canvas 
                  ref={canvasRef} 
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  style={{ background: "#000", border: "1px solid #333", borderRadius: "15px", width: "100%", height: "120px", cursor: "crosshair" }} 
                />
                <button type="button" onClick={clearSignature} style={{ background: "transparent", color: "#ff4444", border: "none", cursor: "pointer", fontSize: "11px", marginTop: "5px", padding: 0 }}>
                  🧹 Bersihkan Tanda Tangan
                </button>
              </div>

              <button type="submit" style={{ background: "#00ff88", color: "black", border: "none", padding: "15px", borderRadius: "20px", fontWeight: "900", cursor: "pointer", marginTop: "10px" }}>
                🚀 REKAM DATA PENGIRIMAN
              </button>
            </form>
          </div>

          {/* Delivery History Log */}
          <div style={{ background: "rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.05)", padding: "25px", borderRadius: "25px" }}>
            <h3 style={{ color: pColor, margin: "0 0 20px" }}>📋 LOG PENGIRIMAN TERBARU</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "15px", maxHeight: "650px", overflowY: "auto" }}>
              {activeDeliveries.map(d => {
                const sm = salesmen.find(sm => sm.id === d.kapster_id);
                return (
                  <div key={d.id} style={{ background: "#000", border: "1px solid #222", padding: "15px", borderRadius: "15px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "5px" }}>
                      <span style={{ fontSize: "11px", color: "#888" }}>📅 {d.booking_date}</span>
                      <span style={{ background: d.status === "COMPLETED" ? "#00ff88" : "#ff8800", color: "black", padding: "2px 8px", borderRadius: "6px", fontSize: "9px", fontWeight: "bold" }}>
                        {d.status === "COMPLETED" ? "LUNAS" : "PIUTANG"}
                      </span>
                    </div>
                    <h4 style={{ margin: "5px 0", color: pColor, fontSize: "14px" }}>{d.customer_name}</h4>
                    <p style={{ margin: "0 0 8px", fontSize: "12px", color: "white" }}>
                      {d.service_name} ({d.item_qty} pcs)
                    </p>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "10px", color: "#666" }}>
                      <span>Nominal: Rp {d.total_price.toLocaleString()}</span>
                      <span>Sales: {sm ? sm.name : "Langsung"}</span>
                    </div>
                    {/* Render Signature Image or uploaded photo proof if exists */}
                    {d.proof_url && (
                      <div style={{ marginTop: "10px", paddingTop: "10px", borderTop: "1px solid #222" }}>
                        <p style={{ margin: "0 0 5px", fontSize: "9px", color: "#4488ff" }}>PROOF OF ACCEPTANCE / SIGNATURE:</p>
                        {d.proof_url.startsWith("data:image/") ? (
                          <img src={d.proof_url} style={{ height: "45px", background: "white", borderRadius: "5px", padding: "2px" }} alt="Tanda Tangan" />
                        ) : (
                          <a href={d.proof_url} target="_blank" rel="noreferrer" style={{ fontSize: "10px", color: "#00ff88", textDecoration: "none" }}>📸 Buka Foto Lampiran</a>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
              {activeDeliveries.length === 0 && (
                <p style={{ textAlign: "center", color: "#555", padding: "40px" }}>Belum ada log pengiriman.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==============================================================
          5. KELOLA RETUR BARANG TAB
          ============================================================== */}
      {subTab === "retur" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "25px" }}>
          {/* Return creation Form */}
          <div style={{ background: "rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.05)", padding: "25px", borderRadius: "25px", height: "fit-content" }}>
            <h3 style={{ color: pColor, margin: "0 0 20px" }}>🔄 CATAT RETUR BARANG (REFUND RETURN)</h3>
            <form onSubmit={submitReturn} style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
              <div>
                <label style={{ fontSize: "11px", color: "#888", display: "block", marginBottom: "4px" }}>Pilih Toko / Outlet *</label>
                <select className="input-lux" style={{ margin: 0 }} required value={returnForm.storeId} onChange={e => setReturnForm({ ...returnForm, storeId: e.target.value })}>
                  <option value="">-- Pilih Outlet --</option>
                  {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              
              <div style={{ display: "flex", gap: "10px" }}>
                <div style={{ flex: 2 }}>
                  <label style={{ fontSize: "11px", color: "#888", display: "block", marginBottom: "4px" }}>Pilih SKU Produk *</label>
                  <select className="input-lux" style={{ margin: 0 }} required value={returnForm.productId} onChange={e => setReturnForm({ ...returnForm, productId: e.target.value })}>
                    <option value="">-- Pilih Barang --</option>
                    {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: "11px", color: "#888", display: "block", marginBottom: "4px" }}>Qty Retur *</label>
                  <input type="number" min={1} required className="input-lux" style={{ margin: 0 }} value={returnForm.qty} onChange={e => setReturnForm({ ...returnForm, qty: Number(e.target.value) })} />
                </div>
              </div>

              <div>
                <label style={{ fontSize: "11px", color: "#888", display: "block", marginBottom: "4px" }}>Alasan Retur</label>
                <input className="input-lux" style={{ margin: 0 }} placeholder="Contoh: Kemasan Pecah / Expired" value={returnForm.reason} onChange={e => setReturnForm({ ...returnForm, reason: e.target.value })} />
              </div>

              <div>
                <label style={{ fontSize: "11px", color: "#888", display: "block", marginBottom: "4px" }}>Tanggal Retur</label>
                <input type="date" className="input-lux" style={{ margin: 0 }} value={returnForm.bookingDate} onChange={e => setReturnForm({ ...returnForm, bookingDate: e.target.value })} />
              </div>

              <button type="submit" style={{ background: "#ff4444", color: "white", border: "none", padding: "15px", borderRadius: "20px", fontWeight: "900", cursor: "pointer", marginTop: "10px" }}>
                🔄 REKAM & RETUR KE GUDANG
              </button>
            </form>
          </div>

          {/* Returns Log list */}
          <div style={{ background: "rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.05)", padding: "25px", borderRadius: "25px" }}>
            <h3 style={{ color: pColor, margin: "0 0 20px" }}>📋 LOG RETUR BARANG TERBARU</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "15px", maxHeight: "550px", overflowY: "auto" }}>
              {returns.map(r => (
                <div key={r.id} style={{ background: "#000", border: "1px solid #ff4444", padding: "15px", borderRadius: "15px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "5px" }}>
                    <span style={{ fontSize: "11px", color: "#ff4444" }}>🔄 RETUR ({r.booking_date})</span>
                    <span style={{ background: "rgba(255,68,68,0.2)", color: "#ff4444", border: "1px solid #ff4444", padding: "2px 8px", borderRadius: "6px", fontSize: "9px", fontWeight: "bold" }}>
                      DITERIMA KEMBALI
                    </span>
                  </div>
                  <h4 style={{ margin: "5px 0", color: pColor, fontSize: "14px" }}>{r.customer_name}</h4>
                  <p style={{ margin: "0 0 8px", fontSize: "12px", color: "white" }}>
                    {r.service_name} ({r.item_qty} pcs)
                  </p>
                  <p style={{ margin: "0 0 8px", fontSize: "11px", color: "#888", fontStyle: "italic" }}>
                    Alasan: {r.notes || "Tidak ada detail"}
                  </p>
                  <div style={{ fontSize: "10px", color: "#666" }}>
                    Nilai Pengurangan: Rp {r.total_price.toLocaleString()}
                  </div>
                </div>
              ))}
              {returns.length === 0 && (
                <p style={{ textAlign: "center", color: "#555", padding: "40px" }}>Belum ada log retur barang.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==============================================================
          6. TAGIHAN PIUTANG TOKO TAB
          ============================================================== */}
      {subTab === "piutang" && (
        <div style={{ background: "rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.05)", padding: "25px", borderRadius: "25px" }}>
          <h3 style={{ color: pColor, margin: "0 0 20px" }}>💳 REKAPITULASI PIUTANG JATUH TEMPO OUTLET</h3>
          
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #333", color: "#888", textTransform: "uppercase" }}>
                  <th style={{ textAlign: "left", padding: "12px" }}>NAMA OUTLET / TOKO</th>
                  <th style={{ textAlign: "left", padding: "12px" }}>INVOICE REF</th>
                  <th style={{ textAlign: "left", padding: "12px" }}>BARANG DISUPLAI</th>
                  <th style={{ textAlign: "center", padding: "12px" }}>TGL KIRIM</th>
                  <th style={{ textAlign: "center", padding: "12px" }}>TEMPO</th>
                  <th style={{ textAlign: "center", padding: "12px" }}>SISA HARI</th>
                  <th style={{ textAlign: "right", padding: "12px" }}>NOMINAL TAGIHAN</th>
                  <th style={{ textAlign: "center", padding: "12px" }}>AKSI</th>
                </tr>
              </thead>
              <tbody>
                {deliveries.filter(d => d.status === "PENDING" && d.payment_method === "PIUTANG").map(d => {
                  // Calculate due date
                  const deliveryDate = new Date(d.booking_date);
                  const tempoDays = Number(d.discount_note || 14);
                  const dueDate = new Date(deliveryDate.getTime() + tempoDays * 24 * 60 * 60 * 1000);
                  const today = new Date();
                  const diffTime = dueDate.getTime() - today.getTime();
                  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                  const isOverdue = diffDays < 0;

                  return (
                    <tr key={d.id} style={{ borderBottom: "1px solid #222" }}>
                      <td style={{ padding: "12px", fontWeight: "bold" }}>{d.customer_name}</td>
                      <td style={{ padding: "12px", color: "#aaa" }}>INV-{d.id.slice(-6).toUpperCase()}</td>
                      <td style={{ padding: "12px" }}>{d.service_name} ({d.item_qty} pcs)</td>
                      <td style={{ padding: "12px", textAlign: "center" }}>{d.booking_date}</td>
                      <td style={{ padding: "12px", textAlign: "center" }}>{tempoDays} Hari</td>
                      <td style={{ padding: "12px", textAlign: "center", color: isOverdue ? "#ff4444" : "#00ff88", fontWeight: "bold" }}>
                        {isOverdue ? `Lewat ${Math.abs(diffDays)} Hari 🚨` : `${diffDays} Hari` }
                      </td>
                      <td style={{ padding: "12px", textAlign: "right", fontWeight: "bold" }}>Rp {d.total_price.toLocaleString()}</td>
                      <td style={{ padding: "12px", textAlign: "center" }}>
                        <button 
                          onClick={() => settleBill(d.id)}
                          style={{ background: "#00ff88", color: "black", border: "none", padding: "6px 12px", borderRadius: "8px", fontWeight: "bold", fontSize: "10px", cursor: "pointer" }}
                        >
                          💸 LUNASI
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {deliveries.filter(d => d.status === "PENDING" && d.payment_method === "PIUTANG").length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ textAlign: "center", padding: "40px", color: "#555" }}>
                      🎉 Hebat! Tidak ada piutang jatuh tempo. Semua tagihan telah lunas.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}
