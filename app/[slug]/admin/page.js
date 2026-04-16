"use client";
import React, { useState, useEffect, useMemo, useCallback } from "react";
import { supabase } from "../../../lib/supabase"; 
import {
  Save,
  Camera,
  Trash2,
  Menu,
  Loader2,
  X,
  Calendar,
  Download,
  UploadCloud,
  Music,
  Lock,
  ToggleLeft,
  ToggleRight,
  Clock,
  MessageCircle,
  GraduationCap,
  Image as ImageIcon,
  PlusCircle,
  Ban,
  FileText,
  Star,
  Wallet,
  QrCode,
  BarChart,
  Gift,
  Link,
  PlayCircle,
  AlertTriangle,
  Mail,
  MapPin,
  Users
} from "lucide-react";

// ==============================================================================
// 🛠️ HELPER FUNCTIONS PURE JS (AMN PADA SEMUA DEVICE KASIR)
// ==============================================================================
const safeArray = (val) => {
  if (!val) return [];
  if (typeof val === "string") {
    try {
      return JSON.parse(val);
    } catch (e) {
      return [];
    }
  }
  return Array.isArray(val) ? val : [];
};

const safeObj = (val) => {
  if (!val) return {};
  if (typeof val === "string") {
    try {
      return JSON.parse(val);
    } catch (e) {
      return {};
    }
  }
  return typeof val === "object" ? val : {};
};

// 🛡️ ANTI CSV-INJECTION SANITIZER
const sanitizeCSV = (str) => {
  if (!str) return "";
  let cleanStr = str.toString().replace(/"/g, '""');
  if (/^[=+\-@]/.test(cleanStr)) {
    cleanStr = "'" + cleanStr;
  }
  return `"${cleanStr}"`;
};

// FORMAT WA KHUSUS ANALISA CRM
const pureFormatWA = (num) => {
    if (!num) return "";
    let clean = num.replace(/\D/g, "");
    if (clean.startsWith("62")) return clean;
    if (clean.startsWith("0")) return "62" + clean.substring(1);
    return clean;
};

// ==============================================================================
// 🚀 MASTER COMPONENT ADMIN HUB
// ==============================================================================
export default function EnterpriseAdminHub({ params }) {
  const [isLocked, setIsLocked] = useState(true);
  const [inputPassword, setInputPassword] = useState("");
  const [actualPassword, setActualPassword] = useState("1234");

  const [platformStatus, setPlatformStatus] = useState("ACTIVE");
  const [platformMsg, setPlatformMsg] = useState("");
  const [platformLottie, setPlatformLottie] = useState("");
  const [lockedMenus, setLockedMenus] = useState([]);
  const [unlockPin, setUnlockPin] = useState("7777");
  const [pinModalForMenu, setPinModalForMenu] = useState(null);
  const [inputMenuPin, setInputMenuPin] = useState("");

  const [tab, setTab] = useState("finance");
  const [loading, setLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showConfig, setShowConfig] = useState(false);
  
  // GEOLOCATION HELPER LOADING STATE
  const [loadingGps, setLoadingGps] = useState(false);

  const [filterStartDate, setFilterStartDate] = useState("");
  const [filterEndDate, setFilterEndDate] = useState("");
  const [proofModal, setProofModal] = useState(null);

  const [adminCalTarget, setAdminCalTarget] = useState(null);
  const [calMonth, setCalMonth] = useState(new Date().getMonth());
  const [calYear, setCalYear] = useState(new Date().getFullYear());

  const [showManualModal, setShowManualModal] = useState(false);
  const [manualForm, setManualForm] = useState({
    name: "", wa: "", date: "", time: "", kapster_id: "", service_name: "", price: 0, proof_url: null
  });
  const [manualUploading, setManualUploading] = useState(false);
  const [availableTimes, setAvailableTimes] = useState([]);

  const [showMemberModal, setShowMemberModal] = useState(false);
  const [memberForm, setMemberForm] = useState({ name: "", phone: "" });
  const [topUpModal, setTopUpModal] = useState(null);
  const [topUpAmount, setTopUpAmount] = useState("");
  const [cardModal, setCardModal] = useState(null);

  const [portfolioUrlInput, setPortfolioUrlInput] = useState({});
  
  const [data, setData] = useState({
    kapsters: [], services: [], products: [], collections: [], academy: [], members: [], settings: {}, wallet: {}, prefs: {}, finances: []
  });

  const getActiveSchedule = useCallback((dateStr) => {
    let openT = data.prefs?.open_time || "10:00";
    let closeT = data.prefs?.close_time || "22:00";
    const sources = [ data.prefs?.special_days, data.prefs?.special_events, data.prefs?.time_overrides, data.settings?.special_days ];
    for (let val of sources) {
      let arr = safeArray(val);
      if (arr && arr.length > 0) {
        const found = arr.find((x) => x.date === dateStr || x.tanggal === dateStr);
        if (found) {
          if (found.open_time || found.start_time || found.jam_buka || found.open) openT = (found.open_time || found.start_time || found.jam_buka || found.open).replace(".", ":");
          if (found.close_time || found.end_time || found.jam_tutup || found.close) closeT = (found.close_time || found.end_time || found.jam_tutup || found.close).replace(".", ":");
          break;
        }
      }
    }
    return { openT, closeT };
  }, [data.prefs, data.settings]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const { data: tenantRules } = await supabase.from("platform_tenants").select("*").eq("business_slug", params.slug).maybeSingle();
      if (tenantRules) {
        if (tenantRules.status === "SUSPENDED" || tenantRules.status === "MAINTENANCE") {
          setPlatformStatus(tenantRules.status); setPlatformMsg(tenantRules.suspend_message); setPlatformLottie(tenantRules.animation_url); setLoading(false);
          return;
        }
        setLockedMenus(safeArray(tenantRules.locked_menus));
        setUnlockPin(tenantRules.menu_unlock_pin || "7777");
      }

      const [ { data: st }, { data: k }, { data: s }, { data: p }, { data: col }, { data: aca }, { data: wl }, { data: pr }, { data: fin }, { data: mbr } ] = await Promise.all([
        supabase.from("studio_settings").select("*").eq("business_slug", params.slug).maybeSingle(),
        supabase.from("kapsters").select("*").eq("business_slug", params.slug).order("created_at", { ascending: false }),
        supabase.from("studio_services").select("*").eq("business_slug", params.slug).order("created_at", { ascending: false }),
        supabase.from("products_store").select("*").eq("business_slug", params.slug).order("created_at", { ascending: false }),
        supabase.from("studio_collections").select("*").eq("business_slug", params.slug).order("created_at", { ascending: false }),
        supabase.from("studio_academy").select("*").eq("business_slug", params.slug).order("created_at", { ascending: false }),
        supabase.from("studio_wallets").select("*").eq("business_slug", params.slug).maybeSingle(),
        supabase.from("studio_preferences").select("*").eq("business_slug", params.slug).maybeSingle(),
        supabase.from("industrial_reservations").select("*").eq("business_slug", params.slug).order("created_at", { ascending: false }),
        supabase.from("studio_members").select("*").order("created_at", { ascending: false })
      ]);

      if (st?.admin_password) setActualPassword(st.admin_password);
      let prFallback = pr || {};
      let specialDaysClean = safeArray(prFallback.special_days);
      if (specialDaysClean.length === 0) { const alt1 = safeArray(prFallback.special_events); const alt2 = safeArray(prFallback.override_waktu); specialDaysClean = alt1.length > 0 ? alt1 : alt2; }
      
      specialDaysClean = specialDaysClean.map((sd) => ({
        id: sd.id || Date.now() + Math.random(),
        date: sd.date || sd.tanggal,
        open_time: (sd.open_time || sd.start_time || sd.jam_buka || sd.open || "10:00").replace(".", ":"),
        close_time: (sd.close_time || sd.end_time || sd.jam_tutup || sd.close || "22:00").replace(".", ":"),
      }));

      setData({
        kapsters: (k || []).map((kap) => ({ ...kap, portfolio_media: safeArray(kap.portfolio_media), off_days: safeArray(kap.off_days), service_commissions: safeObj(kap.service_commissions), })),
        services: (s || []).map((svc) => ({ ...svc, kapster_prices: safeObj(svc.kapster_prices), disabled_kapsters: safeArray(svc.disabled_kapsters), })),
        products: p || [], collections: col || [], academy: aca || [], finances: fin || [], members: mbr || [],
        settings: {
          id: st?.id, studio_name: st?.studio_name || "", address_detail: st?.address_detail || "", footer_desc: st?.footer_desc || "",
          admin_password: st?.admin_password || "1234", founder_password: st?.founder_password || "founder123", reprint_password: st?.reprint_password || "reprint123",
          branches: safeArray(st?.branches), smtp_email: st?.smtp_email || "", smtp_password: st?.smtp_password || "",
          email_notif: st?.email_notif || "", whatsapp_notif: st?.whatsapp_notif || "", ig_username: st?.ig_username || "",
          tiktok_username: st?.tiktok_username || "", receipt_notes: st?.receipt_notes || "", maps_url: st?.maps_url || "", yt_url: st?.yt_url || "",
          reward_catalog: safeArray(st?.reward_catalog),
        },
        wallet: wl || { bank_name: "", account_number: "", account_name: "", qr_url: "", is_cash_active: true, is_qr_active: true, },
        prefs: {
          ...prFallback, booking_interval: prFallback.booking_interval || 45, open_time: prFallback.open_time || "10:00", close_time: prFallback.close_time || "22:00",
          global_break_start: prFallback.global_break_start || "", global_break_end: prFallback.global_break_end || "",
          bg_color: prFallback.bg_color || "#050505", text_color: prFallback.text_color || "#ffffff", primary_color: prFallback.primary_color || "#FFD700",
          card_bg_color: prFallback.card_bg_color || "#111111", subtext_color: prFallback.subtext_color || "#888888", portfolio_height: prFallback.portfolio_height || "550px", base_font_size: prFallback.base_font_size || "14px",
          special_days: specialDaysClean, use_text_splash: prFallback.use_text_splash || false, splash_text_logo: prFallback.splash_text_logo || "",
          splash_sub_text: prFallback.splash_sub_text || "", allow_today_booking: prFallback.allow_today_booking || false,
          store_lat: prFallback.store_lat || "", store_long: prFallback.store_long || "", store_radius_meter: prFallback.store_radius_meter || "50"
        },
      });
    } catch (e) { console.error("Load Error:", e); } finally { setLoading(false); }
  };

  useEffect(() => { loadAll(); }, []);

  useEffect(() => {
    const checkAvailability = async () => {
      if (!manualForm.date || !manualForm.kapster_id) { setAvailableTimes([]); return; }
      const interval = Number(data.prefs?.booking_interval) || 45;
      const { openT, closeT } = getActiveSchedule(manualForm.date);
      const openParts = openT.split(":"); const closeParts = closeT.split(":");
      let startMins = parseInt(openParts[0], 10) * 60 + parseInt(openParts[1] || "0", 10);
      let endMins = parseInt(closeParts[0], 10) * 60 + parseInt(closeParts[1] || "0", 10);
      
      if (endMins <= startMins) endMins += 1440;
      const { data: books } = await supabase.from("industrial_reservations").select("booking_time, service_name").eq("business_slug", params.slug).eq("kapster_id", manualForm.kapster_id).eq("booking_date", manualForm.date);
      const bookedBlocks = (books || []).map((b) => {
        const tStr = b.booking_time.substring(0, 5); const [h, m] = tStr.split(":").map(Number); let bStart = h * 60 + m;
        if (bStart < startMins) bStart += 1440;
        const bookedSvc = data.services.find((s) => s.name === b.service_name); const duration = Number(bookedSvc?.duration_minutes) || interval;
        return { start: bStart, end: bStart + duration };
      });
      let slots = []; let currentMin = startMins;
      const kap = data.kapsters.find((k) => k.id === manualForm.kapster_id);
      let kBreakStart = -1, kBreakEnd = -1;
      if (kap?.break_start && kap?.break_end) {
        kBreakStart = parseInt(kap.break_start.split(":")[0], 10) * 60 + parseInt(kap.break_start.split(":")[1], 10); kBreakEnd = parseInt(kap.break_end.split(":")[0], 10) * 60 + parseInt(kap.break_end.split(":")[1], 10);
        if (kBreakStart < startMins) kBreakStart += 1440; if (kBreakEnd < startMins) kBreakEnd += 1440; if (kBreakEnd <= kBreakStart) kBreakEnd += 1440; 
      }
      let gBreakStart = -1, gBreakEnd = -1;
      if (data.prefs?.global_break_start && data.prefs?.global_break_end) {
        gBreakStart = parseInt(data.prefs.global_break_start.split(":")[0], 10) * 60 + parseInt(data.prefs.global_break_start.split(":")[1], 10); gBreakEnd = parseInt(data.prefs.global_break_end.split(":")[0], 10) * 60 + parseInt(data.prefs.global_break_end.split(":")[1], 10);
        if (gBreakStart < startMins) gBreakStart += 1440; if (gBreakEnd < startMins) gBreakEnd += 1440; if (gBreakEnd <= gBreakStart) gBreakEnd += 1440; 
      }

      while (currentMin + interval <= endMins) {
        const slotEndMins = currentMin + interval;
        const h = Math.floor(currentMin / 60) % 24; const m = currentMin % 60;
        const timeString = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
        let isBreak = false;
        if (kBreakStart !== -1 && Math.max(currentMin, kBreakStart) < Math.min(slotEndMins, kBreakEnd)) { isBreak = true; }
        if (gBreakStart !== -1 && Math.max(currentMin, gBreakStart) < Math.min(slotEndMins, gBreakEnd)) { isBreak = true; }
        let isBooked = false;
        for (let block of bookedBlocks) { if (Math.max(currentMin, block.start) < Math.min(slotEndMins, block.end)) { isBooked = true; break; } }
        if (!isBreak && !isBooked) { slots.push(timeString); } currentMin += interval;
      }
      setAvailableTimes(slots);
    };
    checkAvailability();
  }, [manualForm.date, manualForm.kapster_id, data, getActiveSchedule, params.slug]);

  const handleLogin = () => { if (inputPassword === actualPassword) { setIsLocked(false); } else { alert("[GAGAL] KATA SANDI SALAH!"); } };

  const updateArr = (arr, index, field, val) => { const newData = { ...data }; newData[arr][index][field] = val; setData(newData); };
  const updateNestedArr = (arr, index, nestedField, nestedKey, val) => {
    const newData = { ...data }; if (!newData[arr][index][nestedField]) { newData[arr][index][nestedField] = {}; } newData[arr][index][nestedField][nestedKey] = val; setData(newData);
  };

  const getLocationAuto = () => {
    setLoadingGps(true);
    if (navigator.geolocation) {
       navigator.geolocation.getCurrentPosition(
          (position) => {
             setData(prev => ({...prev, prefs: { ...prev.prefs, store_lat: String(position.coords.latitude), store_long: String(position.coords.longitude) } }));
             setLoadingGps(false);
          },
          (error) => {
             alert("Akses Lokasi diblokir atau gagal: " + error.message + "\nIzinkan peramban Anda untuk akses Lokasi GPS!");
             setLoadingGps(false);
          },
          { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
       );
    } else {
       alert("Peramban Anda tidak mensupport GPS mutlak!");
       setLoadingGps(false);
    }
  };

  const saveConfigData = async (table, payload) => { const { id, created_at, ...cleanPayload } = payload; const { error } = await supabase.from(table).upsert({ business_slug: params.slug, ...cleanPayload }, { onConflict: "business_slug" }); if (error) throw new Error(`Gagal menyimpan ${table}: ${error.message}`); };

  const handleGlobalSave = async () => {
    if (!window.confirm("Simpan Semua Perubahan Pengaturan & Item?")) return;
    setLoading(true);
    try {
      const cleanPrefs = { ...data.prefs };
      delete cleanPrefs.temp_special_date; delete cleanPrefs.temp_special_open; delete cleanPrefs.temp_special_close;
      if (cleanPrefs.open_time === "") cleanPrefs.open_time = null; if (cleanPrefs.close_time === "") cleanPrefs.close_time = null; if (cleanPrefs.global_break_start === "") cleanPrefs.global_break_start = null; if (cleanPrefs.global_break_end === "") cleanPrefs.global_break_end = null;
      await saveConfigData("studio_settings", data.settings); await saveConfigData("studio_wallets", data.wallet); await saveConfigData("studio_preferences", cleanPrefs);
      for (let k of data.kapsters) { if (k.id) { const { id, created_at, business_slug, ...cleanK } = k; if (cleanK.break_start === "") cleanK.break_start = null; if (cleanK.break_end === "") cleanK.break_end = null; await supabase.from("kapsters").update(cleanK).eq("id", k.id); } }
      for (let s of data.services) { if (s.id) { const { id, created_at, business_slug, ...cleanS } = s; await supabase.from("studio_services").update(cleanS).eq("id", s.id); } }
      for (let p of data.products) { if (p.id) { const { id, created_at, business_slug, ...cleanP } = p; await supabase.from("products_store").update(cleanP).eq("id", p.id); } }
      for (let c of data.collections) { if (c.id) { const { id, created_at, business_slug, ...cleanC } = c; await supabase.from("studio_collections").update(cleanC).eq("id", c.id); } }
      for (let a of data.academy) { if (a.id) { const { id, created_at, business_slug, ...cleanA } = a; await supabase.from("studio_academy").update(cleanA).eq("id", a.id); } }
      alert("[SUKSES] DATA TERSIMPAN AMAN! SISTEM BERJALAN SEMPURNA."); loadAll(); setActualPassword(data.settings.admin_password || "1234");
    } catch (e) { alert("[CRITICAL ERROR] " + e.message); console.error(e); } finally { setLoading(false); }
  };

  const uploadFile = async (e, id, table, field, index = null) => {
    const file = e.target.files?.[0]; if (!file) return; setLoading(true);
    try {
      const safeSlug = params.slug.toLowerCase().replace(/[^a-z0-9-]/g, ""); const cleanFileName = file.name.replace(/\s+/g, "_").replace(/[^a-zA-Z0-9_.]/g, "");
      const path = `${safeSlug}/${Date.now()}_${Math.random().toString(36).substring(7)}_${cleanFileName}`;
      const { error: uploadError } = await supabase.storage.from("portofolio").upload(path, file);
      if (uploadError) throw uploadError; const { data: url } = supabase.storage.from("portofolio").getPublicUrl(path);
      if (field === "portfolio_media" && index !== null) { updateArr("kapsters", index, "portfolio_media", [...(data.kapsters[index].portfolio_media || []), url.publicUrl]); } 
      else if (table === "prefs") { setData((prev) => ({ ...prev, prefs: { ...prev.prefs, [field]: url.publicUrl } })); } 
      else if (table === "studio_wallets") { setData((prev) => ({ ...prev, wallet: { ...prev.wallet, [field]: url.publicUrl } })); } 
      else if (table === "studio_collections" && index !== null) { updateArr("collections", index, field, url.publicUrl); } 
      else if (table === "studio_academy" && index !== null) { updateArr("academy", index, field, url.publicUrl); } 
      else if (index !== null) { if (table === "kapsters") updateArr("kapsters", index, field, url.publicUrl); if (table === "products_store") updateArr("products", index, field, url.publicUrl); }
    } catch (err) { alert("[GAGAL] UPLOAD GAMBAR DITOLAK: " + err.message); console.error(err); } finally { setLoading(false); }
  };

  const handleManualProofUpload = async (e) => {
    const file = e.target.files?.[0]; if (!file) return; setManualUploading(true);
    try {
      const safeSlug = params.slug.toLowerCase().replace(/[^a-z0-9-]/g, ""); const cleanFileName = file.name.replace(/\s+/g, "_").replace(/[^a-zA-Z0-9_.]/g, "");
      const path = `${safeSlug}/proofs/${Date.now()}_${cleanFileName}`; const { error: uploadError } = await supabase.storage.from("portofolio").upload(path, file);
      if (uploadError) throw uploadError; const { data: url } = supabase.storage.from("portofolio").getPublicUrl(path); setManualForm({ ...manualForm, proof_url: url.publicUrl });
    } catch (err) { alert("GAGAL UPLOAD BUKTI TRANSFER"); } finally { setManualUploading(false); }
  };

  const handleDeleteBooking = async (id) => {
    const passInput = prompt("OTORITAS DIBUTUHKAN\nMasukkan Sandi Founder atau Reprint untuk menghapus Data Finance:");
    const st = data.settings; if (passInput === st?.founder_password || passInput === st?.reprint_password) { if (window.confirm("Yakin hapus permanen data ini dari Finance? Transaksi tidak dapat dikembalikan.")) { await supabase.from("industrial_reservations").delete().eq("id", id); loadAll(); alert("[SUKSES] Transaksi berhasil dihapus (Void)."); } } else { alert("[GAGAL] AKSES DITOLAK! Sandi salah."); }
  };

  const handleDeleteAllFinance = async () => {
    const passInput = prompt("OTORITAS TERTINGGI DIBUTUHKAN\nMasukkan Sandi Founder untuk MENGHAPUS SEMUA DATA FINANCE secara permanen:");
    const st = data.settings; if (passInput === st?.founder_password) { const confirm2 = prompt("PERINGATAN! Ketik 'HAPUS SEMUA' (Tanpa Tanda Kutip) untuk konfirmasi akhir penghapusan:"); if (confirm2 === "HAPUS SEMUA") { setIsProcessing(true); try { await supabase.from("industrial_reservations").delete().eq("business_slug", params.slug); alert("[SUKSES] Seluruh data Finance (Histori Booking) berhasil di-reset bersih."); loadAll(); } catch (e) { alert("Gagal menghapus: " + e.message); } finally { setIsProcessing(false); } } else { alert("Aksi dibatalkan karena konfirmasi salah."); } } else { alert("[GAGAL] AKSES DITOLAK! Sandi salah."); }
  };

  const submitManualBooking = async () => {
    if (!manualForm.name || !manualForm.date || !manualForm.time || !manualForm.kapster_id || !manualForm.service_name) { return alert("Lengkapi semua data manual!"); }
    setIsProcessing(true);
    const now = new Date(); const invoiceId = `INV${now.getFullYear().toString().slice(-2)}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2,"0")}-${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}`;
    const payload = { business_slug: params.slug, customer_name: `${manualForm.name} [MANUAL WA]`, customer_whatsapp: manualForm.wa || invoiceId, service_name: manualForm.service_name, kapster_id: manualForm.kapster_id, booking_date: manualForm.date, booking_time: manualForm.time + ":00", payment_method: "TUNAI/TRANSFER MANUAL", total_price: manualForm.price, proof_url: manualForm.proof_url };
    try { await supabase.from("industrial_reservations").insert([payload]); alert("[SUKSES] Booking Manual Berhasil Disimpan!"); setShowManualModal(false); setManualForm({ name: "", wa: "", date: "", time: "", kapster_id: "", service_name: "", price: 0, proof_url: null }); loadAll(); } catch (e) { alert("Gagal Input Manual: " + e.message); } finally { setIsProcessing(false); }
  };

  const submitNewMember = async () => {
    if (!memberForm.name || !memberForm.phone) return alert("Nama dan Nomor Handphone Wajib Diisi!");
    setIsProcessing(true); const now = new Date(); const uniqueCode = Math.floor(1000 + Math.random() * 9000); const memberIdGen = `MBR-${String(now.getMonth() + 1).padStart(2,"0")}${String(now.getFullYear()).slice(-2)}-${uniqueCode}`;
    const expDate = new Date(); expDate.setFullYear(expDate.getFullYear() + 1);
    const payload = { business_slug: params.slug, member_id: memberIdGen, name: memberForm.name.toUpperCase(), phone: memberForm.phone, balance: 0, stars: 0, expiry_date: expDate.toISOString().split("T")[0] };
    try { await supabase.from("studio_members").insert([payload]); alert(`[SUKSES] Member Baru Berhasil Dibuat!\nID: ${memberIdGen}`); setShowMemberModal(false); setMemberForm({ name: "", phone: "" }); loadAll(); } catch (e) { alert("Gagal Buat Member: " + e.message); } finally { setIsProcessing(false); }
  };

  const executeTopUp = async () => {
    if (!topUpModal || !topUpAmount || isNaN(Number(topUpAmount)) || Number(topUpAmount) <= 0) return alert("Nominal Top-Up Tidak Valid!");
    setIsProcessing(true); const newBalance = topUpModal.balance + Number(topUpAmount); const extDate = new Date(); extDate.setFullYear(extDate.getFullYear() + 1);
    try { await supabase.from("studio_members").update({ balance: newBalance, expiry_date: extDate.toISOString().split("T")[0] }).eq("id", topUpModal.id); alert(`[SUKSES] TOP UP BERHASIL!\nSaldo Saat Ini: Rp ${newBalance.toLocaleString()}`); setTopUpModal(null); setTopUpAmount(""); loadAll(); } catch (e) { alert("Top Up Gagal: " + e.message); } finally { setIsProcessing(false); }
  };

  const deleteMember = async (id) => {
    const p = prompt("Ketik kata 'HAPUS' untuk mengkonfirmasi penghapusan member:"); if (p === "HAPUS") { await supabase.from("studio_members").delete().eq("id", id); alert("[SUKSES] Member Berhasil Dihapus."); loadAll(); }
  };

  const formatCreatedAt = (dateString) => { if (!dateString) return "-"; const d = new Date(dateString); return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }); };
  const formatWA = (num) => { if (!num) return ""; let clean = num.replace(/\D/g, ""); return clean.startsWith("0") ? "62" + clean.substring(1) : clean; };

  const handleTabClick = (clickedTab) => { const tabName = clickedTab.toLowerCase(); if (lockedMenus.includes(tabName)) { setPinModalForMenu(tabName); } else { setTab(tabName); } };
  const verifyMenuPin = () => { if (inputMenuPin === unlockPin) { if(pinModalForMenu) setTab(pinModalForMenu); setPinModalForMenu(null); setInputMenuPin(""); } else { alert("PIN SALAH! Akses ditolak."); setInputMenuPin(""); } };

  // ==============================================================================
  // ⚡ CRM DATABASE CALCULATIONS (NEW PAGE FOR UNIQUE CUSTOMER SYNC)
  // ==============================================================================
  const { filteredFinances, totalKotor, totalKomisi, totalModalProduk, kapsterStats, omsetBersih, crmDatabase } = useMemo(() => {
    let tKotor = 0; let tKomisi = 0; let tModal = 0; let stats = {};
    let crmDict = {};

    const activeMbrsPhones = data.members.map(m => pureFormatWA(m.phone));
    
    data.kapsters.forEach((k) => (stats[k.id] = { name: k.name, salary: 0, trxCount: 0 }));

    const finFilter = data.finances.filter((f) => {
      if (!f.booking_date) return false; const bookingDate = new Date(f.booking_date);
      if (filterStartDate && filterEndDate) { const start = new Date(filterStartDate); const end = new Date(filterEndDate); return bookingDate >= start && bookingDate <= end; }
      return true;
    });

    data.finances.forEach((f) => {
        const cleanP = pureFormatWA(f.customer_whatsapp);
        if(!cleanP || cleanP.includes("INV")) return;

        if (!crmDict[cleanP]) {
            crmDict[cleanP] = { 
               name: (f.customer_name||'').replace('[POS]','').replace('[MANUAL WA]','').replace('[MBR]','').trim(), 
               isVIP: activeMbrsPhones.includes(cleanP) || (f.customer_name||'').includes('[MBR]'),
               visits: 0, 
               spend: 0, 
               lastVisit: f.booking_date 
            };
        }
        crmDict[cleanP].visits += 1;
        crmDict[cleanP].spend += (f.total_price || 0);
        if (f.booking_date > crmDict[cleanP].lastVisit) crmDict[cleanP].lastVisit = f.booking_date;
    });

    finFilter.forEach((f) => {
      const price = f.total_price || 0; tKotor += price;
      if (f.kapster_id) {
        const kap = data.kapsters.find((k) => k.id === f.kapster_id); let nominalKomisi = 0;
        if (kap?.service_commissions && kap.service_commissions[f.service_name]) { nominalKomisi = parseInt(kap.service_commissions[f.service_name]); } 
        else { const rate = kap?.commission_rate || 50; nominalKomisi = (price * rate) / 100; }
        tKomisi += nominalKomisi;
        if (stats[f.kapster_id]) { stats[f.kapster_id].salary += nominalKomisi; stats[f.kapster_id].trxCount += 1; }
      } else {
        const prodName = (f.service_name || "").replace("[PRODUK] ", "").replace("[ACADEMY] ", "");
        const productInfo = data.products.find((p) => p.name === prodName);
        if (productInfo && productInfo.base_price) { tModal += productInfo.base_price; }
      }
    });

    let finalCrm = Object.keys(crmDict).map(k => ({phone: k, ...crmDict[k]}));
    finalCrm.sort((a,b) => b.spend - a.spend);

    return { filteredFinances: finFilter, totalKotor: tKotor, totalKomisi: tKomisi, totalModalProduk: tModal, kapsterStats: stats, omsetBersih: tKotor - tKomisi - tModal, crmDatabase: finalCrm };
  }, [data.finances, filterStartDate, filterEndDate, data.kapsters, data.products, data.members]);

  const exportRapiCSV = () => {
    let csv = "TGL EKSEKUSI,TGL TRANSAKSI TERJADI,NAMA CUSTOMER,JENIS TRX / ITEM,NAMA KAPSTER,METODE BAYAR,TOTAL BAYAR (KOTOR),KOMISI KAPSTER (-),MODAL PRODUK (-),PROFIT BERSIH STUDIO\n";
    filteredFinances.forEach((f) => {
      const kap = data.kapsters.find((k) => k.id === f.kapster_id); const isProduct = !f.kapster_id; const total = f.total_price || 0; let komisiRp = 0; let hppModal = 0;
      if (isProduct) { const prodName = (f.service_name || "").replace("[PRODUK] ", "").replace("[ACADEMY] ", ""); const productInfo = data.products.find((p) => p.name === prodName); hppModal = productInfo?.base_price || 0; } else { if (kap?.service_commissions && kap.service_commissions[f.service_name]) { komisiRp = parseInt(kap.service_commissions[f.service_name]); } else { const komisiRate = kap?.commission_rate || 50; komisiRp = (total * komisiRate) / 100; } }
      const profitStudio = total - komisiRp - hppModal;
      csv += `${sanitizeCSV(f.booking_date + ' ' + f.booking_time)},${sanitizeCSV(formatCreatedAt(f.created_at))},${sanitizeCSV(f.customer_name)},${sanitizeCSV(f.service_name)},${isProduct ? '"STORE/ACADEMY"' : sanitizeCSV(kap?.name)},${sanitizeCSV(f.payment_method)},${total},${komisiRp},${hppModal},${profitStudio}\n`;
    });
    csv += `\n,,,TOTAL OMSET KOTOR:,,,,,${totalKotor}\n,,,TOTAL KOMISI KAPSTER:,,,,,${totalKomisi}\n,,,TOTAL MODAL PRODUK:,,,,,${totalModalProduk}\n,,,PROFIT BERSIH STUDIO:,,,,,${omsetBersih}\n`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" }); const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = `LAPORAN_FINANCE_${params.slug.toUpperCase()}.csv`; link.click();
  };

  const exportCrmCSV = () => {
    let csv = "WHATSAPP / IDENTITAS KONSUMEN,NAMA (PERKIRAAN),STATUS (MEMBER / REGULAR),TOTAL FREKUENSI BERKUNJUNG,TOTAL AKUMULASI DIBELANJAKAN (RP),TERAKHIR BERKUNJUNG\n";
    crmDatabase.forEach(c => {
        csv += `${sanitizeCSV(c.phone)},${sanitizeCSV(c.name)},"${c.isVIP ? 'MEMBER VIP' : 'REGULAR'}",${c.visits},${c.spend},${sanitizeCSV(c.lastVisit)}\n`;
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" }); const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = `CRM_DATABASE_CUSTOMERS_${params.slug.toUpperCase()}.csv`; link.click();
  };

  const renderAdminUniversalCalendar = () => {
    if (!adminCalTarget) return null;
    return (
      <div className="modal-overlay" onClick={() => setAdminCalTarget(null)} style={{ zIndex: 99999 }}>
        <div className="lux-card" style={{ width: "100%", maxWidth: "400px", background: data.prefs?.bg_color || "#050505", border: `1px solid ${pColor}`, padding: "30px" }} onClick={(e) => e.stopPropagation()}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "20px" }}><h2 style={{ color: pColor, margin: 0, fontSize: "16px", fontWeight: "900" }}>PILIH TANGGAL</h2><X style={{ cursor: "pointer", color: tColor }} onClick={() => setAdminCalTarget(null)} /></div>
          <div style={{ background: cBg, padding: "15px", borderRadius: "20px", border: "1px solid rgba(255,255,255,0.1)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px" }}><button onClick={(e) => { e.preventDefault(); if (calMonth === 0) { setCalMonth(11); setCalYear(calYear - 1); } else { setCalMonth(calMonth - 1); } }} style={{ background: "none", border: "none", color: tColor, fontSize: "18px", cursor: "pointer" }}>{"<"}</button><b style={{ fontSize: "14px", color: tColor }}>{["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"][calMonth]} {calYear}</b><button onClick={(e) => { e.preventDefault(); if (calMonth === 11) { setCalMonth(0); setCalYear(calYear + 1); } else { setCalMonth(calMonth + 1); } }} style={{ background: "none", border: "none", color: tColor, fontSize: "18px", cursor: "pointer" }}>{">"}</button></div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "5px" }}>{["M", "S", "S", "R", "K", "J", "S"].map((d) => (<div key={d} style={{ textAlign: "center", fontSize: "10px", color: stColor, marginBottom: "5px" }}>{d}</div>))} {[...Array(new Date(calYear, calMonth, 1).getDay())].map((_, idx) => <div key={`b-${idx}`} />)} {[...Array(new Date(calYear, calMonth + 1, 0).getDate())].map((_, day) => {
                const d = day + 1; const fullDateStr = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                let isSelected = false; if (adminCalTarget === "manualBook" && manualForm.date === fullDateStr) isSelected = true; if (adminCalTarget === "financeStart" && filterStartDate === fullDateStr) isSelected = true; if (adminCalTarget === "financeEnd" && filterEndDate === fullDateStr) isSelected = true; if (adminCalTarget === "specialDay" && data.prefs?.temp_special_date === fullDateStr) isSelected = true;
                return (
                  <button key={d} onClick={(e) => { e.preventDefault(); if (adminCalTarget === "manualBook") setManualForm({ ...manualForm, date: fullDateStr, time: "" }); if (adminCalTarget === "financeStart") setFilterStartDate(fullDateStr); if (adminCalTarget === "financeEnd") setFilterEndDate(fullDateStr); if (adminCalTarget === "specialDay") setData({ ...data, prefs: { ...data.prefs, temp_special_date: fullDateStr } }); setAdminCalTarget(null); }} style={{ background: isSelected ? pColor : cBg, color: isSelected ? "black" : tColor, border: isSelected ? `2px solid ${tColor}` : "1px solid rgba(255,255,255,0.05)", borderRadius: "10px", padding: "10px 0", fontSize: "12px", fontWeight: "bold", cursor: "pointer", }}>
                    {d}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const pColor = data.prefs?.primary_color || "#FFD700"; const cBg = data.prefs?.card_bg_color || "#111111"; const tColor = data.prefs?.text_color || "#ffffff"; const stColor = data.prefs?.subtext_color || "#888888"; const pHeight = data.prefs?.portfolio_height || "550px"; const bFont = data.prefs?.base_font_size || "14px";

  if (platformStatus === "SUSPENDED" || platformStatus === "MAINTENANCE") {
    return (
      <div style={{ background: "#050505", height: "100dvh", width: "100vw", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "20px", textAlign: "center" }}>
        {platformLottie ? ( <iframe src={platformLottie.replace(".json", "")} style={{ width: "300px", height: "300px", border: "none", marginBottom: "20px", pointerEvents: "none" }}></iframe> ) : ( <AlertTriangle size={80} color="#ff4444" style={{ marginBottom: "20px" }} /> )}
        <h1 style={{ color: "#ff4444", textTransform: "uppercase", letterSpacing: "2px", marginBottom: "10px" }}>SYSTEM {platformStatus}</h1>
        <div style={{ background: "#111", padding: "20px", borderRadius: "15px", border: "1px solid #333", maxWidth: "400px" }}><p style={{ color: "white", fontSize: "14px", lineHeight: "1.6", margin: 0, whiteSpace: "pre-line" }}>{platformMsg}</p></div>
      </div>
    );
  }

  if (isLocked) {
    return (
      <div style={{ background: "#050505", height: "100dvh", width: "100vw", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", boxSizing: "border-box", margin: 0, padding: "20px" }}>
        <div style={{ background: "#111", padding: "40px", borderRadius: "40px", width: "100%", maxWidth: "400px", textAlign: "center", border: "1px solid #333", boxShadow: `0 20px 50px rgba(0,0,0,0.8)` }}>
          <Lock size={50} color={pColor} style={{ margin: "0 auto 20px" }} />
          <h2 style={{ color: pColor, margin: "0 0 10px", fontSize: "24px", fontStyle: "italic", textTransform: "uppercase" }}>ADMIN ACCESS</h2>
          <p style={{ color: "#888", fontSize: "12px", marginBottom: "20px" }}>Secure Management Hub</p>
          <input type="password" placeholder="Password / PIN Admin" value={inputPassword} onChange={(e) => setInputPassword(e.target.value)} style={{ width: "100%", padding: "15px", borderRadius: "15px", border: "1px solid #333", background: "#000", color: "white", marginBottom: "20px", textAlign: "center", outline: "none", boxSizing: "border-box" }} />
          <button onClick={handleLogin} style={{ width: "100%", padding: "15px", background: pColor, color: "black", border: "none", borderRadius: "15px", fontWeight: "bold", cursor: "pointer", boxSizing: "border-box" }}>BUKA DASHBOARD</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: data.prefs?.bg_color || "#050505", color: tColor, minHeight: "100vh", padding: "20px", paddingBottom: "100px", fontFamily: "sans-serif", fontSize: bFont }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <h1 className="gold" style={{ fontSize: "20px", margin: 0, color: pColor }}>ADMIN HUB V3</h1>
        <button onClick={handleGlobalSave} disabled={loading} style={{ background: pColor, color: "black", padding: "12px 25px", borderRadius: "15px", border: "none", fontWeight: "900", display: "flex", gap: "8px", alignItems: "center", cursor: loading ? "not-allowed" : "pointer", textTransform: "uppercase" }}>
          {loading ? <Loader2 className="animate-spin" size={18} color="black" /> : <Save size={18} color="black" />} SAVE CONFIG
        </button>
      </header>

      {/* PERLUASAN TABS (PENAMBAHAN "DATA CRM") */}
      <div style={{ display: "flex", gap: "10px", overflowX: "auto", marginBottom: "25px", paddingBottom: "5px" }} className="no-scrollbar">
        {["settings", "finance", "data crm", "membership", "personnel", "academy", "collections", "service", "product", "wallet"].map((t) => {
          const tabName = t.toLowerCase();
          const isMenuLocked = lockedMenus.includes(tabName);
          return (
            <button key={t} onClick={() => handleTabClick(tabName)} style={{ background: tab === tabName ? pColor : isMenuLocked ? "#330000" : cBg, color: tab === tabName ? "black" : isMenuLocked ? "#ff4444" : tColor, padding: "12px 20px", borderRadius: "25px", border: tab === tabName ? "none" : isMenuLocked ? "1px solid #ff4444" : `1px solid rgba(255,255,255,0.1)`, fontWeight: "900", fontSize: "11px", whiteSpace: "nowrap", transition: "0.3s", display: "flex", alignItems: "center", gap: "5px", cursor: "pointer", }}>
              {t.toUpperCase()} {isMenuLocked && <Lock size={12} />}
            </button>
          );
        })}
      </div>

      <div className="lux-card" style={{ background: cBg, borderColor: "rgba(255,255,255,0.05)" }}>
        {/* ======================= TAB: SETTINGS (DENGAN GEOLOC GPS ABSENSI) ======================= */}
        {tab === "settings" && (
          <div style={{ paddingBottom: "100px" }}>

            <h3 className="gold" style={{ fontSize: "12px", marginBottom: "15px", color: pColor }}><MapPin size={14} style={{ verticalAlign: "middle" }} /> 📍 LOKASI STORE ABSENSI GPS KAPSTER</h3>
            <div style={{ background: "rgba(0,0,0,0.5)", padding: "15px", borderRadius: "15px", marginBottom: "30px", border: "1px solid rgba(0, 255, 136, 0.4)" }}>
               <p style={{ fontSize: "10px", color: stColor, marginBottom: "15px" }}>Wajib ditentukan agar kapster dapat Check-in melalui Web GPS absensinya masing-masing dengan radius meter (jarak pantau absen ke titik store).</p>
               
               <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                  <input className="input-lux" type="text" style={{ margin: 0, flex:1 }} placeholder="Kordinat Garis Lintang (Latitude)" value={data.prefs?.store_lat || ""} onChange={(e) => setData({ ...data, prefs: { ...data.prefs, store_lat: e.target.value } })} />
                  <input className="input-lux" type="text" style={{ margin: 0, flex:1 }} placeholder="Kordinat Garis Bujur (Longitude)" value={data.prefs?.store_long || ""} onChange={(e) => setData({ ...data, prefs: { ...data.prefs, store_long: e.target.value } })} />
               </div>
               
               <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', borderBottom:'1px dashed #333', paddingBottom:'10px', marginBottom:'10px'}}>
                  <span style={{ fontSize: '10px', color: tColor, fontWeight: 'bold' }}>Jarak Radius Max. Kapster Absen (Meter) :</span>
                  <input className="input-lux" type="number" style={{ width: '100px', margin: 0, padding:'10px', textAlign:'center', background:'#000' }} value={data.prefs?.store_radius_meter || "50"} onChange={(e) => setData({ ...data, prefs: { ...data.prefs, store_radius_meter: e.target.value } })} />
               </div>

               <button onClick={getLocationAuto} disabled={loadingGps} style={{ width: "100%", padding: "12px", background: loadingGps ? "#555" : "#00ff88", color: "black", border: "none", borderRadius: "10px", fontWeight: "900", cursor: loadingGps ? "wait" : "pointer" }}>
                  {loadingGps ? "SEDANG MENCARI SATELIT GPS ANDA..." : "📌 TETAPKAN KE KOORDINAT ANDA SAAT INI SEKARANG (OTOMATIS)"}
               </button>
               <p style={{fontSize:'8px', color:'#00ff88', marginTop:'8px', textAlign:'center', fontStyle:'italic'}}>*Tombol ini akan mengambil otomatis titik keberadaan lokasi Store (Anda harus memijat ini sedang ada di lokasi Barbershop Anda).</p>
            </div>

            <h3 className="gold" style={{ fontSize: "12px", marginBottom: "15px", color: pColor }}><Lock size={14} style={{ verticalAlign: "middle" }} /> SECURITY (PIN ADMIN & KASIR)</h3>
            <div style={{ background: "rgba(0,0,0,0.5)", padding: "15px", borderRadius: "15px", marginBottom: "30px", border: "1px solid #ff4444" }}>
              <p style={{ fontSize: "10px", color: stColor, marginBottom: "10px" }}>Gunakan Angka (PIN) agar kasir iPad bisa login.</p>
              <input className="input-lux" type="text" style={{ margin: 0 }} placeholder="PIN Admin (Contoh: 1234)" value={data.settings?.admin_password || ""} onChange={(e) => setData({ ...data, settings: { ...data.settings, admin_password: e.target.value } })} />
            </div>

            <h3 className="gold" style={{ fontSize: "12px", marginBottom: "15px", color: pColor }}><Mail size={14} style={{ verticalAlign: "middle" }} /> SISTEM OTOMASI EMAIL (SMTP)</h3>
            <div style={{ background: "rgba(0,0,0,0.5)", padding: "15px", borderRadius: "15px", marginBottom: "30px", border: "1px solid #00ff88" }}>
              <input className="input-lux" style={{ margin: "5px 0 10px", background: "#000" }} placeholder="Email Pengirim (Contoh: studio@gmail.com)" value={data.settings?.smtp_email || ""} onChange={(e) => setData({ ...data, settings: { ...data.settings, smtp_email: e.target.value } })} />
              <input className="input-lux" type="password" style={{ margin: "0 0 10px", background: "#000" }} placeholder="16-Digit App Password Google Pengirim" value={data.settings?.smtp_password || ""} onChange={(e) => setData({ ...data, settings: { ...data.settings, smtp_password: e.target.value } })} />
              <div style={{ borderTop: "1px dashed #00ff88", marginTop: "10px", paddingTop: "15px" }}>
                <p style={{ fontSize: "10px", color: "#00ff88", marginBottom: "10px", fontWeight: "bold" }}>EMAIL TUJUAN NOTIFIKASI (ADMIN/OWNER)</p>
                <input className="input-lux" style={{ margin: 0, background: "#000" }} placeholder="Email Penerima Notif (Admin/Owner)" value={data.settings?.email_notif || ""} onChange={(e) => setData({ ...data, settings: { ...data.settings, email_notif: e.target.value } })} />
              </div>
            </div>

            <h3 className="gold" style={{ fontSize: "12px", marginBottom: "15px", color: pColor }}><FileText size={14} style={{ verticalAlign: "middle" }} /> PESAN FOOTER STRUK KASIR</h3>
            <div style={{ background: "rgba(0,0,0,0.5)", padding: "15px", borderRadius: "15px", marginBottom: "30px", border: `1px solid ${cBg}` }}>
              <textarea className="input-lux" style={{ margin: 0, height: "100px", fontSize: "12px", resize: "vertical", color: "white" }} placeholder="Pesan ucapan terima kasih pada struk thermal..." value={data.settings?.receipt_notes || ""} onChange={(e) => setData({ ...data, settings: { ...data.settings, receipt_notes: e.target.value } })} />
            </div>

            <h3 className="gold" style={{ fontSize: "12px", marginBottom: "15px", color: pColor }}><Calendar size={14} style={{ verticalAlign: "middle" }} /> OVERRIDE WAKTU (EVENT KHUSUS / JUMAT)</h3>
            <div style={{ background: "rgba(0,0,0,0.5)", padding: "15px", borderRadius: "15px", marginBottom: "30px", border: `1px solid ${pColor}` }}>
              <p style={{ fontSize: "10px", color: stColor, marginBottom: "15px" }}>Jika ada event khusus, atau hari libur di tanggal tertentu, atur di sini agar mengalahkan jam buka default.</p>
              <div style={{ display: "flex", gap: "10px", marginBottom: "15px", alignItems: "center" }}>
                <div onClick={() => setAdminCalTarget("specialDay")} className="input-lux" style={{ margin: 0, cursor: "pointer", fontSize: "12px", padding: "12px", flex: 1 }}>{data.prefs?.temp_special_date || "Pilih Tanggal Event"}</div>
                <input type="time" className="input-lux time-fix" style={{ margin: 0, flex: 1 }} value={data.prefs?.temp_special_open || "10:00"} onChange={(e) => setData({ ...data, prefs: { ...data.prefs, temp_special_open: e.target.value } })} />
                <span style={{ color: tColor }}>-</span>
                <input type="time" className="input-lux time-fix" style={{ margin: 0, flex: 1 }} value={data.prefs?.temp_special_close || "22:00"} onChange={(e) => setData({ ...data, prefs: { ...data.prefs, temp_special_close: e.target.value } })} />
                <button onClick={() => { if (!data.prefs?.temp_special_date) return alert("Pilih Tanggal Dahulu!"); const newSpecial = [ ...(data.prefs.special_days || []), { date: data.prefs.temp_special_date, open_time: data.prefs.temp_special_open || "10:00", close_time: data.prefs.temp_special_close || "22:00", id: Date.now(), }, ]; setData({ ...data, prefs: { ...data.prefs, special_days: newSpecial, temp_special_date: "", temp_special_open: "", temp_special_close: "" } }); }} style={{ background: pColor, color: "black", border: "none", padding: "15px", borderRadius: "10px", fontWeight: "bold", cursor: "pointer" }}>+</button>
              </div>
              {!(data.prefs?.special_days || []).length ? (
                <p style={{ color: stColor, fontSize: "10px" }}>Belum ada waktu khusus.</p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {data.prefs.special_days?.map((sd) => (
                    <div key={sd.id} style={{ display: "flex", justifyContent: "space-between", background: "#000", padding: "10px 15px", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.1)" }}>
                      <span style={{ color: "white", fontWeight: "bold", fontSize: "12px" }}>{sd.date}</span>
                      <span style={{ color: "#00ff88", fontSize: "12px" }}>{sd.open_time} - {sd.close_time}</span>
                      <button onClick={() => { const newSd = data.prefs.special_days?.filter((x) => x.id !== sd.id); setData({ ...data, prefs: { ...data.prefs, special_days: newSd } }); }} style={{ background: "red", color: "white", border: "none", padding: "5px", borderRadius: "50%", cursor: "pointer" }}><X size={12} /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <h3 className="gold" style={{ fontSize: "12px", marginBottom: "15px", color: pColor }}><Menu size={14} style={{ verticalAlign: "middle" }} /> CABANG STUDIO (MULTIBRANCH)</h3>
            <div style={{ background: "rgba(0,0,0,0.5)", padding: "15px", borderRadius: "15px", marginBottom: "30px", border: `1px solid ${cBg}` }}>
              {data.settings?.branches?.map((b, bIdx) => (
                <div key={bIdx} style={{ display: "flex", gap: "5px", marginBottom: "10px" }}>
                  <input className="input-lux" style={{ margin: 0, flex: 1, fontSize: "10px" }} placeholder="Nama Cabang" value={b.name} onChange={(e) => { const newB = [...(data.settings.branches || [])]; newB[bIdx].name = e.target.value; setData({ ...data, settings: { ...data.settings, branches: newB } }); }} />
                  <input className="input-lux" style={{ margin: 0, flex: 1, fontSize: "10px" }} placeholder="URL (book-now.app/xxx)" value={b.url} onChange={(e) => { const newB = [...(data.settings.branches || [])]; newB[bIdx].url = e.target.value; setData({ ...data, settings: { ...data.settings, branches: newB } }); }} />
                  <button onClick={() => { const newB = [...(data.settings.branches || [])]; newB.splice(bIdx, 1); setData({ ...data, settings: { ...data.settings, branches: newB } }); }} style={{ background: "red", color: "white", border: "none", borderRadius: "10px", padding: "10px" }}><Trash2 size={14} /></button>
                </div>
              ))}
              <button onClick={() => { const newB = [...(data.settings?.branches || []), { name: "", url: "" }]; setData({ ...data, settings: { ...data.settings, branches: newB } }); }} className="btn-gold-min" style={{ fontSize: "10px", background: pColor, color: "black" }}>+ Tambah Link Cabang</button>
            </div>

            <h3 className="gold" style={{ fontSize: "12px", marginBottom: "15px", color: pColor }}>STUDIO IDENTITY & ALAMAT LENGKAP</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
              <input className="input-lux" style={{ margin: 0 }} placeholder="Nama Studio" value={data.settings?.studio_name || ""} onChange={(e) => setData({ ...data, settings: { ...data.settings, studio_name: e.target.value } })} />
              <input className="input-lux" style={{ margin: 0 }} placeholder="Alamat & Titik Maps Lengkap" value={data.settings?.address_detail || ""} onChange={(e) => setData({ ...data, settings: { ...data.settings, address_detail: e.target.value } })} />
              <textarea className="input-lux" style={{ margin: 0, height: "80px", fontSize: "12px", resize: "vertical", color: "white" }} placeholder="Deskripsi Studio / Slogan Footer Website..." value={data.settings?.footer_desc || ""} onChange={(e) => setData({ ...data, settings: { ...data.settings, footer_desc: e.target.value } })} />
              <div style={{ display: "flex", gap: "10px" }}>
                <input className="input-lux" style={{ margin: 0, flex: 1 }} placeholder="IG Username" value={data.settings?.ig_username || ""} onChange={(e) => setData({ ...data, settings: { ...data.settings, ig_username: e.target.value } })} />
                <input className="input-lux" style={{ margin: 0, flex: 1 }} placeholder="TikTok Username" value={data.settings?.tiktok_username || ""} onChange={(e) => setData({ ...data, settings: { ...data.settings, tiktok_username: e.target.value } })} />
              </div>
              <input className="input-lux" style={{ margin: 0 }} placeholder="WhatsApp Notif (628...)" value={data.settings?.whatsapp_notif || ""} onChange={(e) => setData({ ...data, settings: { ...data.settings, whatsapp_notif: e.target.value } })} />
            </div>
          </div>
        )}

        {/* ======================= TAB: CRM DATABASE (PAGE BARU MURNI UNTUK DAFTAR PELANGGAN / MEMBERS) ======================= */}
        {tab === "data crm" && (
           <div style={{ paddingBottom: "100px" }}>
             <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                <div>
                   <h2 className="gold" style={{ margin: "0 0 5px", color: pColor }}><Users size={20} style={{ verticalAlign: "middle" }} /> REKAP PELANGGAN CRM</h2>
                   <p style={{ color: stColor, fontSize: '10px', margin: 0 }}>*Menyatukan History Kunjungan, Total Uang yg Dikeluarkan, dan Info Kepesertaan/Non Kepesertaan secara Instan.</p>
                </div>
                <button onClick={exportCrmCSV} className="btn-gold-min" style={{ width: "auto", padding: "12px 20px", background: pColor, color: "black", display:'flex', alignItems:'center', gap:'8px' }}>
                   <Download size={14}/> EKSPOR CSV KE BANK / EXCEL
                </button>
             </div>
             
             {/* QUICK METRICS KITA BACA BERAPA BANYAK CLIENT YANG HADIR UNIK! */}
             <div style={{display:'flex', gap:'15px', marginBottom:'25px'}}>
                 <div style={{flex:1, background: 'rgba(0,0,0,0.5)', padding: '20px', borderRadius: '15px', border: `1px solid ${cBg}` }}>
                     <h3 style={{margin:0, color: tColor, fontSize:'32px', fontWeight:'900'}}>{crmDatabase.length}</h3>
                     <span style={{fontSize:'10px', color: stColor}}>Total Profil Tersimpan </span>
                 </div>
                 <div style={{flex:1, background: '#002200', padding: '20px', borderRadius: '15px', border: `1px solid #00ff88` }}>
                     <h3 style={{margin:0, color: '#00ff88', fontSize:'32px', fontWeight:'900'}}>{crmDatabase.filter(c => c.isVIP).length}</h3>
                     <span style={{fontSize:'10px', color: stColor}}>Total Memegang Card VIP </span>
                 </div>
             </div>

             <div style={{ overflowX: "auto", background: "rgba(0,0,0,0.5)", borderRadius: "20px", border: `1px solid rgba(255,255,255,0.05)` }} className="no-scrollbar">
              <table style={{ width: "100%", minWidth: "850px", textAlign: "left", borderCollapse: "collapse", fontSize: "12px" }}>
                <thead style={{ background: "rgba(0,0,0,0.8)", borderBottom: `2px solid ${pColor}` }}>
                  <tr>
                    <th style={{ padding: "20px", color: pColor, whiteSpace: "nowrap" }}>NAMA CUSTOMER (ID)</th>
                    <th style={{ padding: "20px", color: pColor, whiteSpace: "nowrap" }}>WHATSAPP KUSTOMER</th>
                    <th style={{ padding: "20px", color: pColor, whiteSpace: "nowrap" }}>KELAS MEMBER</th>
                    <th style={{ padding: "20px", color: pColor, whiteSpace: "nowrap", textAlign:'center' }}>TERAKHIR VISIT</th>
                    <th style={{ padding: "20px", color: pColor, whiteSpace: "nowrap", textAlign:'right' }}>TRX COUNT</th>
                    <th style={{ padding: "20px", color: pColor, whiteSpace: "nowrap", textAlign:'right' }}>GRAND TOTAL OMSET (SPEND)</th>
                  </tr>
                </thead>
                <tbody>
                  {crmDatabase.length === 0 ? (
                      <tr><td colSpan={6} style={{padding: '40px', textAlign: 'center', color: '#555'}}>Tidak ada riwayat pembukuan kustomer sama sekali.</td></tr>
                  ) : (
                    crmDatabase.map((crm, i) => (
                       <tr key={i} style={{ borderBottom: `1px solid rgba(255,255,255,0.05)` }}>
                          <td style={{ padding: "20px" }}><b style={{ fontSize:'14px', textTransform:'uppercase' }}>{crm.name || 'ANONYMOUS KASIR'}</b></td>
                          <td style={{ padding: "20px", color: '#00ff88', fontWeight:'bold' }}><a href={`https://wa.me/${pureFormatWA(crm.phone)}`} target="_blank" rel="noreferrer" style={{color:'#00ff88', textDecoration:'none'}}>{crm.phone}</a></td>
                          <td style={{ padding: "20px" }}>{crm.isVIP ? <span style={{background:'#FFD700', color:'black', padding:'5px 10px', borderRadius:'20px', fontWeight:'900', fontSize:'10px'}}>VIP STAR</span> : <span style={{background:'#222', color:'white', padding:'5px 10px', borderRadius:'20px', fontSize:'10px'}}>REGULAR</span>}</td>
                          <td style={{ padding: "20px", color: stColor, textAlign:'center' }}>{crm.lastVisit}</td>
                          <td style={{ padding: "20px", color: 'white', textAlign:'right' }}><b style={{background:'#333', padding:'4px 8px', borderRadius:'8px'}}>{crm.visits}X VISIT</b></td>
                          <td style={{ padding: "20px", color: pColor, fontWeight: '900', fontSize:'18px', textAlign:'right' }}>Rp {crm.spend.toLocaleString()}</td>
                       </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

           </div>
        )}

        {/* ======================= TAB: FINANCE (LAPORAN REGULAR EXCLUDE TAB DATA CRM) ======================= */}
        {tab === "finance" && (
          <div style={{ paddingBottom: "100px" }}>
            <div style={{ display: "flex", gap: "10px", marginBottom: "15px", background: "rgba(0,0,0,0.5)", padding: "20px", borderRadius: "20px", border: `1px solid rgba(255,255,255,0.05)` }}>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: "10px", color: pColor, margin: "0 0 5px", fontWeight: "bold" }}>Dari Tanggal</p>
                <input type="date" className="input-lux" style={{ margin:0, cursor:'pointer', fontSize:'12px', padding:'12px', color:'white', background:'transparent', outline:'none', border:`1px solid ${pColor}` }} value={filterStartDate} onChange={e => setFilterStartDate(e.target.value)} />
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: "10px", color: pColor, margin: "0 0 5px", fontWeight: "bold" }}>Sampai Tanggal</p>
                <input type="date" className="input-lux" style={{ margin:0, cursor:'pointer', fontSize:'12px', padding:'12px', color:'white', background:'transparent', outline:'none', border:`1px solid ${pColor}` }} value={filterEndDate} onChange={e => setFilterEndDate(e.target.value)} />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "15px", marginBottom: "30px" }}>
              <div style={{ background: "rgba(0,0,0,0.5)", padding: "25px", borderRadius: "20px", border: `1px solid rgba(255,255,255,0.05)` }}>
                <p style={{ fontSize: "12px", color: stColor, margin: "0 0 5px", fontWeight: "bold" }}>TOTAL OMSET KOTOR</p>
                <h3 style={{ margin: 0, color: tColor, fontSize: "28px", fontWeight: "900" }}>Rp {totalKotor.toLocaleString()}</h3>
              </div>
              <div style={{ background: "#330000", padding: "20px", borderRadius: "15px", border: "1px solid #ff4444" }}>
                <p style={{ fontSize: "10px", color: "#ff8888", margin: "0 0 5px", fontWeight: "bold" }}>TOTAL KOMISI KAPSTER</p>
                <h3 style={{ margin: 0, color: "#ff4444", fontSize: "20px" }}>Rp {totalKomisi.toLocaleString()}</h3>
              </div>
              <div style={{ background: "#331100", padding: "20px", borderRadius: "15px", border: "1px dashed #ff4444" }}>
                <p style={{ fontSize: "10px", color: "#ff8888", margin: "0 0 5px", fontWeight: "bold" }}>MODAL PRODUK (HPP)</p>
                <h3 style={{ margin: 0, color: "#ff4444", fontSize: "20px" }}>Rp {totalModalProduk.toLocaleString()}</h3>
              </div>
              <div style={{ background: "#002200", padding: "25px", borderRadius: "20px", border: "1px solid #00ff88" }}>
                <p style={{ fontSize: "12px", color: "#00ff88", margin: "0 0 5px", fontWeight: "bold" }}>PROFIT BERSIH STUDIO</p>
                <h3 style={{ margin: 0, color: "#00ff88", fontSize: "28px", fontWeight: "900" }}>Rp {omsetBersih.toLocaleString()}</h3>
              </div>
            </div>

            <div style={{ background: "rgba(0,0,0,0.5)", padding: "25px", borderRadius: "20px", border: `1px solid rgba(255,255,255,0.05)`, marginBottom: "30px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", borderBottom: `1px dashed rgba(255,255,255,0.1)`, paddingBottom: "15px", marginBottom: "15px" }}>
                <BarChart color={pColor} size={20} />
                <p style={{ fontSize: "14px", color: pColor, fontWeight: "900", margin: 0, textTransform: "uppercase" }}>DETAIL ANALITIK & KOMISI KAPSTER</p>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "15px" }}>
                {Object.keys(kapsterStats).map((kId) => (
                  <div key={kId} style={{ background: "#000", padding: "20px", borderRadius: "15px", border: `1px solid rgba(255,255,255,0.05)` }}>
                    <span style={{ color: stColor, fontSize: "12px", display: "block", marginBottom: "10px", textTransform: "uppercase", fontWeight: "bold" }}>{kapsterStats[kId].name}</span>
                    <h4 style={{ color: "#00ff88", margin: "0 0 5px 0", fontSize: "18px", fontWeight: "900" }}>Rp {kapsterStats[kId].salary.toLocaleString()}</h4>
                    <span style={{ background: "#222", color: "white", fontSize: "10px", padding: "3px 8px", borderRadius: "10px", fontWeight: "bold" }}>{kapsterStats[kId].trxCount} Transaksi Selesai</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: "flex", gap: "10px", marginBottom: "10px" }}>
              <button onClick={exportRapiCSV} className="btn-gold-min" style={{ flex: 1, background: pColor, color: "black", display: "flex", gap: "10px", justifyContent: "center", alignItems: "center", padding: "15px", fontSize: "12px" }}>
                <Download size={18} /> EXPORT LAPORAN
              </button>
              <button onClick={() => setShowManualModal(true)} className="btn-gold-min" style={{ flex: 1, background: "#00ff88", border: "none", color: "black", display: "flex", gap: "10px", justifyContent: "center", alignItems: "center", padding: "15px", fontSize: "12px" }}>
                <PlusCircle size={18} /> INPUT TRANSAKSI (HARI INI / MANUAL)
              </button>
            </div>

            <div style={{ marginBottom: "25px" }}>
              <button onClick={handleDeleteAllFinance} disabled={isProcessing} className="btn-gold-min" style={{ width: "100%", background: "#330000", color: "#ff4444", border: "1px solid #ff4444", display: "flex", gap: "10px", justifyContent: "center", alignItems: "center", padding: "15px", fontSize: "12px" }}>
                {isProcessing ? <Loader2 className="animate-spin" size={18} /> : <AlertTriangle size={18} />} HAPUS SEMUA DATA FINANCE (RESET PERIODE PEMBUKUAN AWAL BULAN / TAHUN DEPAN, WAJIB EKSPOR SISA SEBELUM INI.)
              </button>
            </div>

            <div style={{ overflowX: "auto", background: "rgba(0,0,0,0.5)", borderRadius: "20px", border: `1px solid rgba(255,255,255,0.05)` }} className="no-scrollbar">
              <table style={{ width: "100%", minWidth: "850px", textAlign: "left", borderCollapse: "collapse", fontSize: "12px" }}>
                <thead style={{ background: "rgba(0,0,0,0.8)", borderBottom: `2px solid ${pColor}` }}>
                  <tr>
                    <th style={{ padding: "20px", color: pColor, whiteSpace: "nowrap" }}>TGL TERCATAT</th>
                    <th style={{ padding: "20px", color: pColor, whiteSpace: "nowrap" }}>CUSTOMER INFO</th>
                    <th style={{ padding: "20px", color: pColor, whiteSpace: "nowrap" }}>KAPSTER / ITEM</th>
                    <th style={{ padding: "20px", color: pColor, whiteSpace: "nowrap" }}>OMSET (Rp)</th>
                    <th style={{ padding: "20px", color: pColor, whiteSpace: "nowrap" }}>AKSI</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredFinances.map((f) => {
                    const kapster = data.kapsters.find((k) => k.id === f.kapster_id);
                    const isProduct = !f.kapster_id;
                    let sourceLabel = <span style={{ background: "#0044cc", color: "white", padding: "3px 8px", borderRadius: "10px", fontSize: "9px", fontWeight: "bold", whiteSpace: "nowrap" }}>WEB ONLINE</span>;
                    if ((f.customer_name || "").includes("[POS]")) sourceLabel = <span style={{ background: pColor, color: "black", padding: "3px 8px", borderRadius: "10px", fontSize: "9px", fontWeight: "bold", whiteSpace: "nowrap" }}>KASIR POS</span>;
                    if ((f.customer_name || "").includes("[MANUAL")) sourceLabel = <span style={{ background: "#00ff88", color: "black", padding: "3px 8px", borderRadius: "10px", fontSize: "9px", fontWeight: "bold", whiteSpace: "nowrap" }}>MANUAL WA</span>;
                    const isMember = (f.customer_name || "").includes("[MBR]");

                    return (
                      <tr key={f.id} style={{ borderBottom: `1px solid rgba(255,255,255,0.05)` }}>
                        <td style={{ padding: "20px", whiteSpace: "nowrap" }}>
                          <b style={{ color: "#00ff88", fontSize: "14px" }}>{formatCreatedAt(f.created_at)}</b><br />
                          <span style={{ color: stColor, fontSize: "10px" }}>Jadwal: {f.booking_date} {(f.booking_time || "").substring(0, 5)}</span>
                        </td>
                        <td style={{ padding: "20px", minWidth: "200px" }}>
                          <b style={{ fontSize: "14px", color: tColor }}>{(f.customer_name || "").replace("[POS]", "").replace("[MANUAL WA]", "").replace("[MBR]", "")}</b> <br />
                          <div style={{ display: "flex", gap: "5px", marginTop: "5px", marginBottom: "5px", flexWrap: "wrap" }}>
                            {sourceLabel} {isMember && <span style={{ background: "#b8860b", color: "white", padding: "3px 8px", borderRadius: "10px", fontSize: "9px", fontWeight: "bold", whiteSpace: "nowrap" }}>MEMBER VIP</span>}
                          </div>
                          <a href={`https://wa.me/${formatWA(f.customer_whatsapp)}`} target="_blank" rel="noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: "5px", background: "#25D366", color: "white", padding: "4px 10px", borderRadius: "10px", textDecoration: "none", fontSize: "10px", marginBottom: "5px", whiteSpace: "nowrap" }}>
                            <MessageCircle size={12} /> {f.customer_whatsapp}
                          </a><br />
                          <span style={{ color: stColor, fontSize: "9px", fontWeight: "bold" }}>Metode: {f.payment_method}</span>
                        </td>
                        <td style={{ padding: "20px", minWidth: "200px" }}>
                          {isProduct ? (
                            <span style={{ color: "#00ff88", fontWeight: "bold" }}>{(f.service_name || "").includes("ACADEMY") ? "[ACADEMY]" : "[PRODUK STORE]"}</span>
                          ) : (
                            <b style={{ color: tColor, fontSize: "14px", textTransform: "uppercase", whiteSpace: "nowrap" }}>{kapster?.name || "-"}</b>
                          )} <br />
                          <span style={{ color: isProduct ? stColor : "#00ff88", fontSize: "12px" }}>{f.service_name}</span>
                        </td>
                        <td style={{ padding: "20px", color: tColor, fontWeight: "900", fontSize: "16px", whiteSpace: "nowrap" }}>
                          {(f.total_price || 0).toLocaleString()}
                        </td>
                        <td style={{ padding: "20px" }}>
                          <div style={{ display: "flex", flexDirection: "column", gap: "8px", minWidth: "100px" }}>
                            {f.proof_url && (
                              <button onClick={() => setProofModal(f.proof_url)} style={{ background: "#0044cc", color: "white", border: "none", padding: "10px", borderRadius: "10px", cursor: "pointer", fontWeight: "bold", fontSize: "10px", whiteSpace: "nowrap" }}>LIHAT BUKTI</button>
                            )}
                            <button onClick={() => handleDeleteBooking(f.id)} style={{ background: "#330000", color: "#ff4444", border: "1px solid #ff4444", padding: "10px", borderRadius: "10px", cursor: "pointer", fontWeight: "bold", fontSize: "10px", whiteSpace: "nowrap" }}>BATAL (VOID)</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ======================= TAB: MEMBERSHIP ======================= */}
        {tab === "membership" && (
          <div style={{ paddingBottom: "100px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <h2 className="gold" style={{ margin: 0, color: pColor }}>
                <Star size={24} style={{ verticalAlign: "middle", marginRight: "10px" }} /> VIP MEMBERSHIP LOYALTY
              </h2>
              <button onClick={() => setShowMemberModal(true)} className="btn-gold-min" style={{ width: "auto", padding: "15px 30px", background: pColor, color: "black" }}>+ BUAT KARTU MEMBER</button>
            </div>
            <p style={{ fontSize: "12px", color: stColor, marginBottom: "20px" }}>Member yang didaftarkan di sini akan tersinkronisasi otomatis ke semua cabang studio Anda!</p>

            <div style={{ background: "rgba(0,0,0,0.5)", padding: "20px", borderRadius: "20px", border: `1px solid ${pColor}`, marginBottom: "30px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px" }}>
                <h3 style={{ margin: 0, color: pColor, fontSize: "14px" }}><Gift size={18} style={{ verticalAlign: "middle" }} /> KATALOG REWARD (TUKAR POIN)</h3>
                <button onClick={() => { const newRewards = [...(data.settings.reward_catalog || []), { id: Date.now(), name: "", points: 0 }]; setData({ ...data, settings: { ...data.settings, reward_catalog: newRewards } }); }} style={{ background: "#222", color: "white", border: "1px solid #444", padding: "5px 10px", borderRadius: "8px", fontSize: "10px", cursor: "pointer" }}>
                  + Tambah Reward
                </button>
              </div>
              {!(data.settings.reward_catalog || []).length ? (
                <p style={{ color: stColor, fontSize: "12px" }}>Belum ada reward. Tambahkan agar member bisa menukar poin bintangnya.</p>
              ) : (
                <div style={{ display: "grid", gap: "10px" }}>
                  {(data.settings.reward_catalog || []).map((r, i) => (
                    <div key={r.id} style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                      <input className="input-lux" style={{ margin: 0, flex: 2, fontSize: "12px", padding: "10px" }} placeholder="Nama Hadiah (Contoh: Free Haircut)" value={r.name} onChange={(e) => { const rw = [...(data.settings.reward_catalog || [])]; rw[i].name = e.target.value; setData({ ...data, settings: { ...data.settings, reward_catalog: rw } }); }} />
                      <div style={{ display: "flex", alignItems: "center", background: "#000", border: "1px solid #333", borderRadius: "10px", padding: "0 10px" }}>
                        <Star size={12} color={pColor} />
                        <input type="number" style={{ background: "transparent", border: "none", color: "white", width: "60px", padding: "10px", outline: "none", textAlign: "center", fontWeight: "bold" }} placeholder="Poin" value={r.points} onChange={(e) => { const rw = [...(data.settings.reward_catalog || [])]; rw[i].points = parseInt(e.target.value); setData({ ...data, settings: { ...data.settings, reward_catalog: rw } }); }} />
                      </div>
                      <button onClick={() => { const rw = [...(data.settings.reward_catalog || [])]; rw.splice(i, 1); setData({ ...data, settings: { ...data.settings, reward_catalog: rw } }); }} style={{ background: "red", color: "white", border: "none", padding: "10px", borderRadius: "10px", cursor: "pointer" }}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {data.members.length === 0 ? (
              <div style={{ background: "rgba(0,0,0,0.5)", padding: "50px", textAlign: "center", borderRadius: "20px", border: "1px dashed rgba(255,255,255,0.1)" }}>
                <Star size={50} color={stColor} style={{ marginBottom: "20px" }} />
                <p style={{ color: stColor, fontSize: "14px" }}>Belum ada Member VIP di Studio Anda.<br />Klik tombol Buat Kartu Member di atas.</p>
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "20px" }}>
                {data.members.map((m) => {
                  const isExpired = new Date(m.expiry_date) < new Date();
                  return (
                    <div key={m.id} style={{ background: `linear-gradient(135deg, ${cBg}, #000)`, borderRadius: "25px", padding: "25px", position: "relative", overflow: "hidden", border: `1px solid ${isExpired ? "#ff4444" : "rgba(255,255,255,0.1)"}`, boxShadow: "0 10px 30px rgba(0,0,0,0.5)" }}>
                      <Star size={150} color="rgba(255,215,0,0.05)" style={{ position: "absolute", right: -20, bottom: -20, zIndex: 0 }} />
                      <div style={{ position: "relative", zIndex: 1 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "15px" }}>
                          <div>
                            <h3 style={{ margin: "0 0 5px", fontSize: "18px", fontWeight: "900", color: pColor, textTransform: "uppercase" }}>{m.name}</h3>
                            <span style={{ fontSize: "12px", color: tColor, fontFamily: "monospace", letterSpacing: "1px", background: "#000", padding: "3px 8px", borderRadius: "8px" }}>{m.member_id}</span>
                          </div>
                          <button onClick={() => deleteMember(m.id)} style={{ background: "transparent", color: "red", border: "none", cursor: "pointer" }}><Trash2 size={18} /></button>
                        </div>
                        <p style={{ margin: "0 0 15px", color: stColor, fontSize: "12px" }}><MessageCircle size={12} /> {m.phone}</p>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "20px" }}>
                          <div style={{ background: "rgba(0,0,0,0.5)", padding: "15px", borderRadius: "15px", border: "1px solid rgba(255,255,255,0.05)" }}>
                            <p style={{ margin: "0 0 5px", fontSize: "10px", color: stColor }}><Wallet size={12} /> SALDO (Rp)</p>
                            <h4 style={{ margin: 0, fontSize: "16px", color: "#00ff88", fontWeight: "bold" }}>{(m.balance || 0).toLocaleString()}</h4>
                          </div>
                          <div style={{ background: "rgba(0,0,0,0.5)", padding: "15px", borderRadius: "15px", border: "1px solid rgba(255,255,255,0.05)" }}>
                            <p style={{ margin: "0 0 5px", fontSize: "10px", color: stColor }}><Star size={12} /> POIN BINTANG</p>
                            <h4 style={{ margin: 0, fontSize: "16px", color: pColor, fontWeight: "bold" }}>{m.stars || 0} ★</h4>
                          </div>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span style={{ fontSize: "10px", color: isExpired ? "#ff4444" : stColor, fontWeight: "bold" }}>{isExpired ? "EXPIRED: " : "Valid Thru: "} {m.expiry_date}</span>
                          <div style={{ display: "flex", gap: "10px" }}>
                            <button onClick={() => setCardModal(m)} style={{ background: "#222", color: "white", border: "none", padding: "10px 15px", borderRadius: "10px", fontSize: "10px", fontWeight: "bold", cursor: "pointer" }}><QrCode size={14} style={{ verticalAlign: "middle" }} /></button>
                            <button onClick={() => setTopUpModal(m)} style={{ background: "#00ff88", color: "black", border: "none", padding: "10px 15px", borderRadius: "10px", fontSize: "10px", fontWeight: "bold", cursor: "pointer" }}>TOP UP</button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ======================= TAB: PERSONNEL ======================= */}
        {tab === "personnel" && (
          <div style={{ paddingBottom: "100px" }}>
            <button className="btn-gold-min" style={{ marginBottom: "20px", background: pColor, color: "black" }} onClick={async () => { await supabase.from("kapsters").insert([{ name: "New Kapster", business_slug: params.slug }]); loadAll(); }}>
              + ADD NEW KAPSTER
            </button>
            {data.kapsters.map((k, i) => (
              <div key={k.id} style={{ background: "rgba(0,0,0,0.5)", padding: "30px", borderRadius: "30px", marginBottom: "25px", border: `1px solid rgba(255,255,255,0.05)` }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "20px" }}>
                  <input className="input-lux" style={{ fontSize: "20px", fontWeight: "900", border: "none", padding: 0, background: "transparent", textTransform: "uppercase", color: pColor }} value={k.name} onChange={(e) => updateArr("kapsters", i, "name", e.target.value)} placeholder="Nama Kapster" />
                  <div style={{ display: "flex", gap: "10px" }}>
                    <button onClick={() => updateArr("kapsters", i, "is_available", !k.is_available)} style={{ background: k.is_available ? "#00ff88" : "#330000", color: k.is_available ? "black" : "#ff4444", border: "none", padding: "8px 15px", borderRadius: "10px", fontSize: "12px", fontWeight: "bold", cursor: "pointer" }}>
                      {k.is_available ? "AVAILABLE" : "OFF DAY"}
                    </button>
                    <Trash2 color="red" size={24} style={{ cursor: "pointer" }} onClick={() => { if (confirm("Hapus Kapster Ini?")) { supabase.from("kapsters").delete().eq("id", k.id).then(() => loadAll()); } }} />
                  </div>
                </div>

                <div style={{ display: "flex", gap: "20px", marginBottom: "20px" }}>
                  <div className="media-circle" style={{ width: 90, height: 90, background: "#222", borderRadius: "50%", position: "relative", overflow: "hidden", flexShrink: 0, border: `2px solid ${pColor}` }}>
                    <img src={k.profile_pic || "https://via.placeholder.com/150"} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    <label className="upload-icon" style={{ position: "absolute", bottom: 0, right: 0, left: 0, background: "rgba(0,0,0,0.6)", padding: "5px", cursor: "pointer", textAlign: "center" }}>
                      <Camera size={16} color="white" />
                      <input type="file" hidden onChange={(e) => uploadFile(e, k.id, "kapsters", "profile_pic", i)} />
                    </label>
                  </div>
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "10px" }}>
                    <input className="input-lux" style={{ padding: "12px", fontSize: "12px", margin: 0 }} placeholder="IG Username" value={k.ig_username || ""} onChange={(e) => updateArr("kapsters", i, "ig_username", e.target.value)} />
                    <input className="input-lux" style={{ padding: "12px", fontSize: "12px", margin: 0 }} placeholder="TikTok Username" value={k.tiktok_username || ""} onChange={(e) => updateArr("kapsters", i, "tiktok_username", e.target.value)} />
                  </div>
                </div>

                <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
                  <input className="input-lux" style={{ padding: "12px", fontSize: "12px", margin: 0, flex: 1 }} placeholder="WA Staff (628...)" value={k.whatsapp_staff || ""} onChange={(e) => updateArr("kapsters", i, "whatsapp_staff", e.target.value)} />
                  <input className="input-lux" style={{ padding: "12px", fontSize: "12px", margin: 0, flex: 1 }} placeholder="Email Kapster (CC Notif)" value={k.email_staff || ""} onChange={(e) => updateArr("kapsters", i, "email_staff", e.target.value)} />
                </div>

                <div style={{ background: "rgba(0,0,0,0.5)", padding: "20px", borderRadius: "20px", border: "1px solid rgba(255,255,255,0.05)", marginBottom: "20px" }}>
                  <p style={{ fontSize: "12px", color: pColor, fontWeight: "bold", marginBottom: "15px" }}>MEDIA PORTOFOLIO (ZERO-EGRESS URL)</p>
                  <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
                    <input className="input-lux" style={{ margin: 0, padding: "12px", fontSize: "12px", flex: 1 }} placeholder="Paste URL (Instagram / TikTok / YouTube / Image Link)" value={portfolioUrlInput[k.id] || ""} onChange={(e) => setPortfolioUrlInput({ ...portfolioUrlInput, [k.id]: e.target.value })} />
                    <button onClick={() => { const url = portfolioUrlInput[k.id]; if (!url) return; const currentMedia = k.portfolio_media || []; updateArr("kapsters", i, "portfolio_media", [...currentMedia, url]); setPortfolioUrlInput({ ...portfolioUrlInput, [k.id]: "" }); }} style={{ background: pColor, color: "black", border: "none", padding: "0 20px", borderRadius: "10px", fontWeight: "bold", cursor: "pointer", whiteSpace: "nowrap", fontSize: "12px" }}>
                      + TAMBAH
                    </button>
                  </div>
                  <div style={{ display: "flex", gap: "10px", overflowX: "auto" }} className="no-scrollbar">
                    {(k.portfolio_media || []).map((m, idx) => (
                      <div key={idx} style={{ position: "relative", width: "100px", height: "100px", borderRadius: "10px", overflow: "hidden", flexShrink: 0, border: "1px solid rgba(255,255,255,0.1)", background: "#000", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "10px", textAlign: "center" }}>
                        {m.includes("instagram.com") ? <Camera size={24} color="#E1306C" style={{ marginBottom: "5px" }} /> : m.includes("tiktok.com") ? <PlayCircle size={24} color="#00f2fe" style={{ marginBottom: "5px" }} /> : m.includes("youtube.com") || m.includes("youtu.be") ? <PlayCircle size={24} color="#FF0000" style={{ marginBottom: "5px" }} /> : <Link size={24} color={pColor} style={{ marginBottom: "5px" }} />}
                        <a href={m} target="_blank" rel="noreferrer" style={{ fontSize: "9px", color: "#00ff88", textDecoration: "none", wordBreak: "break-all", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>Buka URL</a>
                        <button onClick={() => { const newMedia = [...k.portfolio_media]; newMedia.splice(idx, 1); updateArr("kapsters", i, "portfolio_media", newMedia); }} style={{ position: "absolute", top: 5, right: 5, background: "red", color: "white", border: "none", borderRadius: "50%", padding: "3px", cursor: "pointer" }}><X size={12} /></button>
                      </div>
                    ))}
                    {(k.portfolio_media || []).length === 0 && <p style={{ fontSize: "10px", color: stColor, margin: "0 auto", padding: "10px" }}>Belum ada portofolio eksternal.</p>}
                  </div>
                </div>

                <div style={{ background: "rgba(0,0,0,0.5)", padding: "20px", borderRadius: "20px", border: "1px solid rgba(255,255,255,0.05)" }}>
                  <p style={{ fontSize: "12px", color: pColor, fontWeight: "bold", marginBottom: "15px" }}>PENGATURAN KOMISI KAPSTER</p>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px", paddingBottom: "15px", borderBottom: "1px dashed rgba(255,255,255,0.1)" }}>
                    <span style={{ fontSize: "12px", color: stColor, fontWeight: "bold" }}>Default Komisi Global (%)</span>
                    <input className="input-lux" style={{ padding: "10px", margin: 0, width: "100px", textAlign: "center" }} type="number" value={k.commission_rate || 0} onChange={(e) => updateArr("kapsters", i, "commission_rate", parseInt(e.target.value))} />
                  </div>
                  {data.services.map((s) => (
                    <div key={s.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                      <span style={{ fontSize: "12px", fontWeight: "bold" }}>{s.name}</span>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <span style={{ fontSize: "10px", color: stColor }}>Rp</span>
                        <input className="input-lux" type="number" placeholder="Nominal Custom" style={{ width: "150px", padding: "10px", margin: 0, fontSize: "12px", background: "#000" }} value={(k.service_commissions || {})[s.name] || ""} onChange={(e) => updateNestedArr("kapsters", i, "service_commissions", s.name, e.target.value)} />
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{ background: "rgba(0,0,0,0.5)", padding: "20px", borderRadius: "20px", marginTop: "20px", border: "1px solid #ff4444" }}>
                  <p style={{ fontSize: "12px", color: "#ff4444", fontWeight: "bold", margin: "0 0 15px 0" }}><Clock size={14} /> JAM ISTIRAHAT HARIAN (BREAK)</p>
                  <div style={{ display: "flex", gap: "15px" }}>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: "10px", color: stColor }}>Mulai Break</label>
                      <input type="time" className="input-lux time-fix" style={{ margin: 0, padding: "12px", fontSize: "14px" }} value={k.break_start || ""} onChange={(e) => updateArr("kapsters", i, "break_start", e.target.value)} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: "10px", color: stColor }}>Selesai Break</label>
                      <input type="time" className="input-lux time-fix" style={{ margin: 0, padding: "12px", fontSize: "14px" }} value={k.break_end || ""} onChange={(e) => updateArr("kapsters", i, "break_end", e.target.value)} />
                    </div>
                  </div>
                  <button onClick={() => { updateArr("kapsters", i, "break_start", ""); updateArr("kapsters", i, "break_end", ""); }} style={{ background: "transparent", border: `1px dashed ${stColor}`, color: stColor, width: "100%", padding: "10px", borderRadius: "10px", marginTop: "15px", fontSize: "12px", cursor: "pointer", fontWeight: "bold" }}>HAPUS JAM ISTIRAHAT</button>
                </div>

                <div style={{ background: "rgba(0,0,0,0.5)", padding: "20px", borderRadius: "20px", marginTop: "20px", border: "1px solid rgba(255,255,255,0.05)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                    <p style={{ fontSize: "12px", color: pColor, fontWeight: "bold", margin: 0 }}><Calendar size={14} /> KALENDER LIBUR (OFF DAY)</p>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px" }}>
                    <button onClick={() => { if (calMonth === 0) { setCalMonth(11); setCalYear(calYear - 1); } else { setCalMonth(calMonth - 1); } }} style={{ background: "none", border: "none", color: tColor, fontSize: "18px", cursor: "pointer" }}>{"<"}</button>
                    <b style={{ fontSize: "14px", color: tColor }}>{["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"][calMonth]} {calYear}</b>
                    <button onClick={() => { if (calMonth === 11) { setCalMonth(0); setCalYear(calYear + 1); } else { setCalMonth(calMonth + 1); } }} style={{ background: "none", border: "none", color: tColor, fontSize: "18px", cursor: "pointer" }}>{">"}</button>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "8px" }}>
                    {["M", "S", "S", "R", "K", "J", "S"].map((d) => <div key={d} style={{ textAlign: "center", fontSize: "12px", color: stColor, fontWeight: "bold", marginBottom: "5px" }}>{d}</div>)}
                    {[...Array(new Date(calYear, calMonth, 1).getDay())].map((_, idx) => <div key={`b-${idx}`} />)}
                    {[...Array(new Date(calYear, calMonth + 1, 0).getDate())].map((_, day) => {
                      const d = day + 1; const fullDateStr = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`; const isOff = (k.off_days || []).includes(fullDateStr);
                      return (
                        <button key={d} onClick={() => { const current = k.off_days || []; updateArr("kapsters", i, "off_days", isOff ? current.filter((x) => x !== fullDateStr) : [...current, fullDateStr]); }} style={{ background: isOff ? "red" : "rgba(0,0,0,0.8)", color: tColor, border: isOff ? "none" : "1px solid rgba(255,255,255,0.05)", borderRadius: "8px", padding: "10px 0", fontSize: "12px", fontWeight: "bold", cursor: "pointer" }}>
                          {d}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ======================= TAB: SERVICE ======================= */}
        {tab === "service" && (
          <div style={{ paddingBottom: "100px" }}>
            <button className="btn-gold-min" style={{ marginBottom: "20px", background: pColor, color: "black" }} onClick={async () => { await supabase.from("studio_services").insert([{ name: "New Service", price: 0, business_slug: params.slug }]); loadAll(); }}>
              + ADD SERVICE
            </button>
            {data.services.map((s, i) => (
              <div key={s.id} className="lux-card" style={{ background: "rgba(0,0,0,0.5)", padding: "30px", borderColor: "rgba(255,255,255,0.05)" }}>
                <div style={{ display: "flex", gap: "15px", marginBottom: "20px", alignItems: "center" }}>
                  <input className="input-lux" style={{ flex: 2, margin: 0, fontSize: "16px" }} placeholder="Nama Jasa" value={s.name} onChange={(e) => updateArr("services", i, "name", e.target.value)} />
                  <input className="input-lux" style={{ flex: 1, margin: 0, fontSize: "16px" }} type="number" placeholder="Harga" value={s.price} onChange={(e) => updateArr("services", i, "price", parseInt(e.target.value))} />
                  <Trash2 color="red" size={24} style={{ cursor: "pointer" }} onClick={() => { if (confirm("Hapus Service?")) { supabase.from("studio_services").delete().eq("id", s.id).then(() => loadAll()); } }} />
                </div>
                <div style={{ background: "rgba(0,0,0,0.8)", padding: "15px", borderRadius: "15px", marginBottom: "20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "12px", color: stColor, fontWeight: "bold" }}><Clock size={14} style={{ verticalAlign: "middle", marginRight: "5px" }} /> Estimasi Waktu (Menit)</span>
                  <input className="input-lux" style={{ margin: 0, width: "100px", padding: "10px", textAlign: "center", fontSize: "14px" }} type="number" placeholder="45" value={s.duration_minutes || 45} onChange={(e) => updateArr("services", i, "duration_minutes", parseInt(e.target.value))} />
                </div>
                <div style={{ background: "rgba(0,0,0,0.5)", padding: "20px", borderRadius: "20px", border: "1px solid rgba(255,255,255,0.05)" }}>
                  <p style={{ fontSize: "12px", color: pColor, marginBottom: "15px", fontWeight: "bold" }}>HARGA KHUSUS & DISABLE KAPSTER:</p>
                  {data.kapsters.map((k) => {
                    const isDisabled = (s.disabled_kapsters || []).includes(k.id);
                    return (
                      <div key={k.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px", borderBottom: "1px solid rgba(255,255,255,0.05)", paddingBottom: "10px", opacity: isDisabled ? 0.4 : 1 }}>
                        <span style={{ fontSize: "14px", fontWeight: "bold", flex: 1 }}>{k.name}</span>
                        <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
                          <span style={{ fontSize: "12px", color: stColor }}>Rp</span>
                          <input className="input-lux" type="number" disabled={isDisabled} style={{ width: "120px", padding: "10px", margin: 0, fontSize: "14px", background: "#000" }} value={(s.kapster_prices || {})[k.id] !== undefined ? s.kapster_prices[k.id] : s.price} onChange={(e) => updateNestedArr("services", i, "kapster_prices", k.id, parseInt(e.target.value))} />
                          <button onClick={() => { const currentDisabled = s.disabled_kapsters || []; updateArr("services", i, "disabled_kapsters", isDisabled ? currentDisabled.filter((id) => id !== k.id) : [...currentDisabled, k.id]); }} style={{ background: isDisabled ? "red" : "#222", color: "white", border: "none", padding: "10px", borderRadius: "10px", cursor: "pointer" }} title="Matikan Service Ini untuk Kapster Ini"><Ban size={16} /></button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ======================= TAB: PRODUCT ======================= */}
        {tab === "product" && (
          <div style={{ paddingBottom: "100px" }}>
            <button className="btn-gold-min" style={{ marginBottom: "20px", background: pColor, color: "black" }} onClick={async () => { await supabase.from("products_store").insert([{ name: "New Product", price: 0, discount_pct: 0, base_price: 0, business_slug: params.slug }]); loadAll(); }}>
              + ADD PRODUCT
            </button>
            {data.products.map((p, i) => (
              <div key={p.id} className="lux-card" style={{ background: "rgba(0,0,0,0.5)", borderColor: "rgba(255,255,255,0.05)" }}>
                <div style={{ display: "flex", gap: "20px", alignItems: "center" }}>
                  <div style={{ width: 100, height: 100, background: "rgba(0,0,0,0.8)", borderRadius: "20px", position: "relative", overflow: "hidden", border: "2px dashed rgba(255,255,255,0.1)" }}>
                    {p.image_url ? <img src={p.image_url} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <Camera size={24} color={stColor} style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)" }} />}
                    <label style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.4)", cursor: "pointer" }}><input type="file" hidden onChange={(e) => uploadFile(e, p.id, "products_store", "image_url", i)} /></label>
                  </div>
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "15px" }}>
                    <input className="input-lux" style={{ margin: 0, fontSize: "16px" }} placeholder="Nama Produk" value={p.name} onChange={(e) => updateArr("products", i, "name", e.target.value)} />
                    <div style={{ display: "flex", gap: "15px" }}>
                      <div style={{ flex: 1 }}>
                        <label style={{ fontSize: "10px", color: stColor }}>Harga Jual</label>
                        <input className="input-lux" style={{ margin: 0 }} type="number" placeholder="Harga Jual" value={p.price === 0 ? '' : p.price} onChange={(e) => updateArr("products", i, "price", e.target.value === '' ? 0 : parseInt(e.target.value))} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <label style={{ fontSize: "10px", color: stColor }}>Diskon (%)</label>
                        <input className="input-lux" style={{ margin: 0 }} type="number" placeholder="Diskon (%)" value={p.discount_pct === 0 ? '' : p.discount_pct} onChange={(e) => updateArr("products", i, "discount_pct", e.target.value === '' ? 0 : parseInt(e.target.value))} />
                      </div>
                    </div>
                  </div>
                  <Trash2 color="red" size={24} style={{ cursor: "pointer" }} onClick={() => { if (confirm("Hapus Produk?")) { supabase.from("products_store").delete().eq("id", p.id).then(() => loadAll()); } }} />
                </div>
                <div style={{ background: "#330000", border: "1px dashed #ff4444", padding: "15px", borderRadius: "15px", marginTop: "20px" }}>
                  <p style={{ margin: "0 0 10px", fontSize: "12px", color: "#ff8888", fontWeight: "bold" }}>*HARGA MODAL (HPP) - Sangat Penting Untuk Akurasi Profit</p>
                  <input className="input-lux" style={{ margin: 0, background: "#000", borderColor: "#ff4444" }} type="number" placeholder="Harga Modal Asli" value={p.base_price === 0 ? '' : p.base_price} onChange={(e) => updateArr("products", i, "base_price", e.target.value === '' ? 0 : parseInt(e.target.value))} />
                </div>
                <textarea className="input-lux" style={{ marginTop: "20px", height: "80px", fontSize: "14px" }} placeholder="Deskripsi produk..." value={p.description || ""} onChange={(e) => updateArr("products", i, "description", e.target.value)} />
              </div>
            ))}
          </div>
        )}

        {/* ======================= TAB: ACADEMY ======================= */}
        {tab === "academy" && (
          <div style={{ paddingBottom: "100px" }}>
            <button className="btn-gold-min" style={{ marginBottom: "20px", background: pColor, color: "black" }} onClick={async () => { await supabase.from("studio_academy").insert([{ course_name: "New Course", price: 0, business_slug: params.slug }]); loadAll(); }}>
              + ADD COURSE
            </button>
            {data.academy.map((a, i) => (
              <div key={a.id} className="lux-card" style={{ background: "rgba(0,0,0,0.5)", padding: "20px", borderColor: "rgba(255,255,255,0.05)" }}>
                <div style={{ display: "flex", gap: "15px", alignItems: "center", marginBottom: "15px" }}>
                  <div style={{ width: 80, height: 100, background: "rgba(0,0,0,0.8)", borderRadius: "10px", position: "relative", overflow: "hidden", border: "1px dashed rgba(255,255,255,0.1)" }}>
                    {a.image_url ? <img src={a.image_url} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <GraduationCap size={20} color={stColor} style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)" }} />}
                    <label style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.4)", cursor: "pointer" }}><input type="file" hidden onChange={(e) => uploadFile(e, a.id, "studio_academy", "image_url", i)} /></label>
                  </div>
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "10px" }}>
                    <input className="input-lux" style={{ margin: 0 }} placeholder="Nama Kelas" value={a.course_name} onChange={(e) => updateArr("academy", i, "course_name", e.target.value)} />
                    <input className="input-lux" style={{ margin: 0 }} placeholder="Mentor / Coach" value={a.instructor_name || ""} onChange={(e) => updateArr("academy", i, "instructor_name", e.target.value)} />
                    <input className="input-lux" style={{ margin: 0 }} type="number" placeholder="Harga Kursus" value={a.price === 0 ? '' : a.price} onChange={(e) => updateArr("academy", i, "price", e.target.value === '' ? 0 : parseInt(e.target.value))} />
                  </div>
                  <Trash2 color="red" style={{ cursor: "pointer" }} onClick={() => { if (confirm("Hapus Kelas?")) { supabase.from("studio_academy").delete().eq("id", a.id).then(() => loadAll()); } }} />
                </div>
                <div style={{ background: "rgba(0,0,0,0.5)", padding: "15px", borderRadius: "15px", border: "1px solid rgba(255,255,255,0.05)", marginBottom: "15px" }}>
                  <div style={{ display: "flex", gap: "10px", marginBottom: "10px" }}>
                    <div style={{ flex: 1 }}><p style={{ fontSize: "9px", color: pColor, margin: "0 0 5px" }}>Batch Name</p><input className="input-lux" style={{ margin: 0, fontSize: "11px" }} placeholder="Ex: Batch 1" value={a.batch_name || ""} onChange={(e) => updateArr("academy", i, "batch_name", e.target.value)} /></div>
                  </div>
                  <div style={{ display: "flex", gap: "10px" }}>
                    <div style={{ flex: 1 }}><p style={{ fontSize: "9px", color: pColor, margin: "0 0 5px" }}>Start Date</p><input type="date" className="input-lux" style={{ margin: 0, fontSize: "11px" }} value={a.start_date || ""} onChange={(e) => updateArr("academy", i, "start_date", e.target.value)} /></div>
                    <div style={{ flex: 1 }}><p style={{ fontSize: "9px", color: pColor, margin: "0 0 5px" }}>End Date</p><input type="date" className="input-lux" style={{ margin: 0, fontSize: "11px" }} value={a.end_date || ""} onChange={(e) => updateArr("academy", i, "end_date", e.target.value)} /></div>
                  </div>
                </div>
                <textarea className="input-lux" style={{ margin: 0, height: "80px" }} placeholder="Benefit / Description Kelas..." value={a.description || ""} onChange={(e) => updateArr("academy", i, "description", e.target.value)} />
              </div>
            ))}
          </div>
        )}

        {/* ======================= TAB: COLLECTIONS ======================= */}
        {tab === "collections" && (
          <div style={{ paddingBottom: "100px" }}>
            <button className="btn-gold-min" style={{ marginBottom: "20px", background: pColor, color: "black" }} onClick={async () => { await supabase.from("studio_collections").insert([{ title: "New Style", category: "Haircut", business_slug: params.slug }]); loadAll(); }}>
              + ADD COLLECTION
            </button>
            {data.collections.map((c, i) => (
              <div key={c.id} className="lux-card" style={{ background: "rgba(0,0,0,0.5)", padding: "20px", borderColor: "rgba(255,255,255,0.05)" }}>
                <div style={{ display: "flex", gap: "15px", alignItems: "center" }}>
                  <div style={{ width: 80, height: 100, background: "rgba(0,0,0,0.8)", borderRadius: "10px", position: "relative", overflow: "hidden", border: "1px dashed rgba(255,255,255,0.1)" }}>
                    {c.image_url ? <img src={c.image_url} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <ImageIcon size={20} color={stColor} style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)" }} />}
                    <label style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.4)", cursor: "pointer" }}><input type="file" hidden onChange={(e) => uploadFile(e, c.id, "studio_collections", "image_url", i)} /></label>
                  </div>
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "10px" }}>
                    <input className="input-lux" style={{ margin: 0 }} placeholder="Nama Model (Ex: Mullet)" value={c.title} onChange={(e) => updateArr("collections", i, "title", e.target.value)} />
                    <input className="input-lux" style={{ margin: 0 }} placeholder="Kategori (Ex: Coloring)" value={c.category} onChange={(e) => updateArr("collections", i, "category", e.target.value)} />
                    <div style={{ display: "flex", gap: "5px" }}>
                      <select className="input-lux" style={{ margin: 0, flex: 1, fontSize: "10px", color: pColor }} value={c.kapster_id || ""} onChange={(e) => updateArr("collections", i, "kapster_id", e.target.value)}>
                        <option value="">Pilih Kapster Kreator</option>
                        {data.kapsters.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
                      </select>
                      <select className="input-lux" style={{ margin: 0, flex: 1, fontSize: "10px", color: "#00ff88" }} value={c.linked_service || ""} onChange={(e) => updateArr("collections", i, "linked_service", e.target.value)}>
                        <option value="">Link ke Service Apa?</option>
                        {data.services.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
                      </select>
                    </div>
                  </div>
                  <Trash2 color="red" style={{ cursor: "pointer" }} onClick={() => { if (confirm("Hapus Koleksi?")) { supabase.from("studio_collections").delete().eq("id", c.id).then(() => loadAll()); } }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ======================= TAB: WALLET ======================= */}
        {tab === "wallet" && (
          <div className="lux-card" style={{ borderColor: "rgba(255,255,255,0.05)" }}>
            <h3 className="gold" style={{ fontSize: "12px", marginBottom: "15px", color: pColor }}>SISTEM PEMBAYARAN AKTIF</h3>
            <div style={{ background: "rgba(0,0,0,0.5)", padding: "20px", borderRadius: "20px", marginBottom: "25px", display: "flex", flexDirection: "column", gap: "15px", border: "1px solid rgba(255,255,255,0.05)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "14px", fontWeight: "bold" }}>[CASH] Bayar Tunai</span>
                <button onClick={() => setData({ ...data, wallet: { ...data.wallet, is_cash_active: !data.wallet?.is_cash_active } })} style={{ background: "none", border: "none", cursor: "pointer" }}>{data.wallet?.is_cash_active ? <ToggleRight size={36} color="#00ff88" /> : <ToggleLeft size={36} color={stColor} />}</button>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "14px", fontWeight: "bold" }}>[QR] Transfer QRIS</span>
                <button onClick={() => setData({ ...data, wallet: { ...data.wallet, is_qr_active: !data.wallet?.is_qr_active } })} style={{ background: "none", border: "none", cursor: "pointer" }}>{data.wallet?.is_qr_active ? <ToggleRight size={36} color="#00ff88" /> : <ToggleLeft size={36} color={stColor} />}</button>
              </div>
            </div>
            <h3 className="gold" style={{ fontSize: "12px", marginBottom: "15px", color: pColor }}>QRIS & BANK SETUP</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
              <input className="input-lux" style={{ margin: 0 }} placeholder="Nama Bank" value={data.wallet?.bank_name || ""} onChange={(e) => setData({ ...data, wallet: { ...data.wallet, bank_name: e.target.value } })} />
              <input className="input-lux" style={{ margin: 0 }} placeholder="Nomor Rekening" value={data.wallet?.account_number || ""} onChange={(e) => setData({ ...data, wallet: { ...data.wallet, account_number: e.target.value } })} />
              <input className="input-lux" style={{ margin: 0 }} placeholder="Atas Nama" value={data.wallet?.account_name || ""} onChange={(e) => setData({ ...data, wallet: { ...data.wallet, account_name: e.target.value } })} />
            </div>
            <div style={{ marginTop: "25px", background: "rgba(0,0,0,0.5)", padding: "25px", borderRadius: "20px", textAlign: "center", border: "1px dashed rgba(255,255,255,0.1)" }}>
              <p style={{ fontSize: "10px", color: pColor, marginBottom: "15px" }}>GAMBAR QRIS PEMBAYARAN</p>
              {data.wallet?.qr_url ? (
                <div style={{ position: "relative", display: "inline-block" }}>
                  <img src={data.wallet.qr_url} style={{ width: "100%", maxWidth: "250px", borderRadius: "20px", marginBottom: "15px" }} />
                  <button onClick={() => setData({ ...data, wallet: { ...data.wallet, qr_url: "" } })} style={{ position: "absolute", top: -10, right: -10, background: "red", color: "white", border: "none", borderRadius: "50%", padding: "8px", cursor: "pointer" }}><X size={14} /></button>
                </div>
              ) : (
                <label className="btn-gold" style={{ background: "rgba(0,0,0,0.8)", color: "white", padding: "15px", cursor: "pointer", display: "inline-block", border: "1px solid rgba(255,255,255,0.1)" }}>
                  <UploadCloud size={18} style={{ verticalAlign: "middle", marginRight: "8px" }} /> PILIH FOTO QRIS
                  <input type="file" hidden onChange={(e) => uploadFile(e, null, "studio_wallets", "qr_url")} />
                </label>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ================================== M O D A L S ===================================== */}

      {showManualModal && (
        <div className="modal-overlay" onClick={() => setShowManualModal(false)}>
          <div className="lux-card" style={{ width: "100%", maxWidth: "400px", maxHeight: "90vh", overflowY: "auto", background: cBg, padding: "30px", border: `1px solid ${pColor}` }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "20px" }}>
              <h2 className="gold" style={{ margin: 0, color: pColor }}><PlusCircle size={20} style={{ verticalAlign: "middle" }} /> MANUAL BOOKING</h2>
              <X style={{ cursor: "pointer", color: tColor }} onClick={() => setShowManualModal(false)} />
            </div>
            <input className="input-lux" placeholder="Nama Customer" value={manualForm.name} onChange={(e) => setManualForm({ ...manualForm, name: e.target.value })} />
            <input className="input-lux" placeholder="Nomor WA (Awali 08...)" value={manualForm.wa} onChange={(e) => setManualForm({ ...manualForm, wa: e.target.value })} />
            <select className="input-lux" style={{ color: pColor }} value={manualForm.kapster_id} onChange={(e) => setManualForm({ ...manualForm, kapster_id: e.target.value, time: "", service_name: "", price: 0 })}>
              <option value="">-- Pilih Kapster --</option>
              {data.kapsters.filter((k) => k.is_available).map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
            </select>
            <div style={{ background: "rgba(0,0,0,0.5)", padding: "15px", borderRadius: "15px", marginBottom: "15px", border: "1px solid rgba(255,255,255,0.05)" }}>
              <div onClick={() => setAdminCalTarget("manualBook")} className="input-lux" style={{ margin: 0, cursor: "pointer", fontSize: "14px", textAlign: "center", color: manualForm.date ? pColor : stColor }}>{manualForm.date || "Klik Pilih Tanggal"}</div>
              {manualForm.date && manualForm.kapster_id && (
                <div style={{ marginTop: "15px" }}>
                  {availableTimes.length === 0 ? <p style={{ color: "red", fontSize: "12px", fontWeight: "bold" }}>Jadwal Penuh</p> : (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px" }}>
                      {availableTimes.map((t) => <button key={t} onClick={() => setManualForm({ ...manualForm, time: t })} style={{ background: manualForm.time === t ? "#00ff88" : "rgba(0,0,0,0.8)", color: manualForm.time === t ? "black" : tColor, border: "1px solid rgba(255,255,255,0.1)", padding: "10px", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" }}>{t}</button>)}
                    </div>
                  )}
                </div>
              )}
            </div>
            <select className="input-lux" style={{ color: "#00ff88" }} value={manualForm.service_name} onChange={(e) => { const svc = data.services.find((s) => s.name === e.target.value); let finalPrice = svc ? svc.kapster_prices?.[manualForm.kapster_id] ?? svc.price : 0; setManualForm({ ...manualForm, service_name: e.target.value, price: finalPrice }); }}>
              <option value="">-- Pilih Service --</option>
              {data.services.filter((s) => !(s.disabled_kapsters || []).includes(manualForm.kapster_id)).map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
            </select>
            <div style={{ background: "rgba(0,0,0,0.5)", padding: "15px", borderRadius: "15px", marginTop: "15px", border: "1px dashed rgba(255,255,255,0.1)", textAlign: "center" }}>
              <p style={{ fontSize: "10px", color: stColor, margin: "0 0 10px" }}>Upload Bukti Transfer (Opsional)</p>
              {manualForm.proof_url ? (
                <div style={{ position: "relative", display: "inline-block" }}>
                  <img src={manualForm.proof_url} style={{ width: "100px", borderRadius: "10px" }} />
                  <button onClick={() => setManualForm({ ...manualForm, proof_url: null })} style={{ position: "absolute", top: -5, right: -5, background: "red", color: "white", border: "none", borderRadius: "50%", padding: "5px", cursor: "pointer" }}><X size={12} /></button>
                </div>
              ) : (
                <label style={{ background: "#222", color: "white", padding: "10px 20px", borderRadius: "10px", cursor: "pointer", display: "inline-block", fontSize: "12px", fontWeight: "bold" }}>
                  {manualUploading ? <Loader2 className="animate-spin" /> : "+ UPLOAD BUKTI"}
                  <input type="file" hidden accept="image/*" onChange={handleManualProofUpload} disabled={manualUploading} />
                </label>
              )}
            </div>
            <button onClick={submitManualBooking} disabled={isProcessing || !manualForm.time} style={{ width: "100%", background: manualForm.time ? "#00ff88" : "rgba(0,0,0,0.8)", color: manualForm.time ? "black" : stColor, fontWeight: "bold", padding: "15px", borderRadius: "15px", border: "none", marginTop: "20px", cursor: manualForm.time ? "pointer" : "not-allowed" }}>SIMPAN & KUNCI JADWAL</button>
          </div>
        </div>
      )}

      {showMemberModal && (
        <div className="modal-overlay" onClick={() => setShowMemberModal(false)}>
          <div className="lux-card" style={{ width: "100%", maxWidth: "400px", background: cBg, padding: "30px", border: `1px solid ${pColor}` }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "20px" }}>
              <h2 className="gold" style={{ margin: 0, color: pColor }}><Star size={20} style={{ verticalAlign: "middle" }} /> DAFTAR MEMBER</h2>
              <X style={{ cursor: "pointer", color: tColor }} onClick={() => setShowMemberModal(false)} />
            </div>
            <input className="input-lux" placeholder="Nama Lengkap" value={memberForm.name} onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })} />
            <input className="input-lux" type="number" placeholder="Nomor WA (08...)" value={memberForm.phone} onChange={(e) => setMemberForm({ ...memberForm, phone: e.target.value })} />
            <button onClick={submitNewMember} disabled={isProcessing || !memberForm.name || !memberForm.phone} style={{ width: "100%", background: memberForm.name && memberForm.phone ? pColor : "rgba(0,0,0,0.8)", color: memberForm.name && memberForm.phone ? "black" : stColor, fontWeight: "bold", padding: "15px", borderRadius: "15px", border: "none", marginTop: "15px", cursor: memberForm.name && memberForm.phone ? "pointer" : "not-allowed" }}>DAFTARKAN MEMBER</button>
          </div>
        </div>
      )}

      {topUpModal && (
        <div className="modal-overlay" onClick={() => setTopUpModal(null)}>
          <div className="lux-card" style={{ width: "100%", maxWidth: "400px", background: cBg, padding: "30px", border: "1px solid #00ff88" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "20px" }}>
              <h2 style={{ margin: 0, color: "#00ff88", fontWeight: "900", fontSize: "18px" }}><Wallet size={20} style={{ verticalAlign: "middle" }} /> TOP UP SALDO</h2>
              <X style={{ cursor: "pointer", color: tColor }} onClick={() => { setTopUpModal(null); setTopUpAmount(""); }} />
            </div>
            <div style={{ background: "rgba(0,0,0,0.5)", padding: "15px", borderRadius: "15px", marginBottom: "20px", border: "1px solid rgba(255,255,255,0.05)" }}>
              <p style={{ margin: "0 0 5px", fontSize: "12px", color: stColor }}>Nama: <b style={{ color: tColor }}>{topUpModal.name}</b></p>
              <p style={{ margin: 0, fontSize: "12px", color: stColor }}>Saldo: <b style={{ color: "#00ff88" }}>Rp {topUpModal.balance.toLocaleString()}</b></p>
            </div>
            <input className="input-lux" type="number" placeholder="Nominal Uang (Rp)" value={topUpAmount} onChange={(e) => setTopUpAmount(e.target.value)} style={{ fontSize: "20px", fontWeight: "bold", color: "#00ff88", textAlign: "center" }} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginTop: "15px" }}>
              {[50000, 100000, 200000, 500000].map((amt) => (
                <button key={amt} onClick={() => setTopUpAmount(amt)} style={{ background: "rgba(0,0,0,0.8)", color: tColor, border: "1px solid rgba(255,255,255,0.1)", padding: "10px", borderRadius: "10px", fontWeight: "bold", cursor: "pointer" }}>Rp {amt / 1000}k</button>
              ))}
            </div>
            <button onClick={executeTopUp} disabled={isProcessing || !topUpAmount} style={{ width: "100%", background: topUpAmount ? "#00ff88" : "rgba(0,0,0,0.8)", color: topUpAmount ? "black" : stColor, fontWeight: "bold", padding: "15px", borderRadius: "15px", border: "none", marginTop: "20px", cursor: topUpAmount ? "pointer" : "not-allowed" }}>TAMBAH SALDO</button>
          </div>
        </div>
      )}

      {cardModal && (
        <div className="modal-overlay" onClick={() => setCardModal(null)}>
          <div style={{ width: "100%", maxWidth: "350px", background: `linear-gradient(135deg, ${cBg}, #000)`, padding: "30px", borderRadius: "25px", position: "relative", overflow: "hidden", border: `1px solid ${pColor}`, boxShadow: `0 20px 50px rgba(255,215,0,0.2)` }} onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setCardModal(null)} style={{ position: "absolute", top: 15, right: 15, background: "transparent", border: "none", color: tColor, cursor: "pointer", zIndex: 10 }}><X size={24} /></button>
            {data.prefs?.studio_logo_url && <img src={data.prefs.studio_logo_url} style={{ height: "40px", marginBottom: "20px" }} />}
            <h3 style={{ margin: "0 0 5px", fontSize: "24px", fontWeight: "900", color: pColor, textTransform: "uppercase" }}>{cardModal.name}</h3>
            <p style={{ margin: "0 0 30px", color: stColor, fontSize: "12px", letterSpacing: "1px" }}>{data.settings?.studio_name} VIP MEMBER</p>
            <div style={{ background: "white", padding: "20px", borderRadius: "15px", textAlign: "center", marginBottom: "30px" }}>
              <QrCode size={120} color="black" style={{ margin: "0 auto 10px" }} />
              <p style={{ margin: 0, color: "black", fontSize: "14px", fontWeight: "900", letterSpacing: "2px" }}>{cardModal.member_id}</p>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px dashed rgba(255,255,255,0.1)", paddingTop: "20px" }}>
              <div><p style={{ margin: "0 0 5px", fontSize: "10px", color: stColor }}>SALDO</p><p style={{ margin: 0, fontSize: "14px", color: "#00ff88", fontWeight: "bold" }}>Rp {cardModal.balance.toLocaleString()}</p></div>
              <div style={{ textAlign: "right" }}><p style={{ margin: "0 0 5px", fontSize: "10px", color: stColor }}>STARS</p><p style={{ margin: 0, fontSize: "14px", color: pColor, fontWeight: "bold" }}>{cardModal.stars} STARS</p></div>
            </div>
          </div>
        </div>
      )}

      {pinModalForMenu && (
        <div className="modal-overlay" onClick={() => { setPinModalForMenu(null); setInputMenuPin(""); }}>
          <div className="lux-card" style={{ width: "100%", maxWidth: "350px", background: "#050505", border: "1px solid #ff4444", textAlign: "center" }} onClick={(e) => e.stopPropagation()}>
            <Lock size={50} color="#ff4444" style={{ margin: "0 auto 15px" }} />
            <h3 style={{ color: "#ff4444", marginTop: 0, textTransform: "uppercase", letterSpacing: "2px" }}>RESTRICTED AREA</h3>
            <p style={{ color: "#888", fontSize: "12px", marginBottom: "20px" }}>Menu '{pinModalForMenu.toUpperCase()}' telah dikunci oleh Otoritas Pusat. Masukkan PIN untuk membuka.</p>
            <input type="password" value={inputMenuPin} onChange={(e) => setInputMenuPin(e.target.value)} placeholder="Enter PIN" style={{ width: "100%", padding: "15px", background: "#111", color: "white", border: "1px solid #333", borderRadius: "10px", textAlign: "center", fontSize: "18px", letterSpacing: "5px", outline: "none", marginBottom: "20px", fontWeight: "bold" }} />
            <button onClick={verifyMenuPin} style={{ width: "100%", padding: "15px", background: "#ff4444", color: "white", fontWeight: "900", border: "none", borderRadius: "10px", cursor: "pointer", letterSpacing: "1px" }}>UNLOCK MENU</button>
          </div>
        </div>
      )}

      {proofModal && (
        <div className="modal-overlay" onClick={() => setProofModal(null)}>
          <div style={{ position: "relative", maxWidth: "90vw", maxHeight: "90vh" }} onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setProofModal(null)} style={{ position: "absolute", top: -40, right: 0, background: "none", border: "none", color: "white", cursor: "pointer" }}><X size={30} /></button>
            <img src={proofModal} style={{ maxWidth: "100%", maxHeight: "80vh", borderRadius: "15px" }} />
          </div>
        </div>
      )}

      <button onClick={() => setShowConfig(true)} style={{ position: "fixed", bottom: 30, right: 30, background: pColor, padding: "20px", borderRadius: "50%", border: "none", boxShadow: "0 10px 40px rgba(0,0,0,0.8)", zIndex: 50, cursor: "pointer" }}>
        <Menu color="black" size={28} />
      </button>

      {showConfig && (
        <div className="modal-overlay" onClick={() => setShowConfig(false)}>
          <div className="lux-card" style={{ width: "100%", maxWidth: "420px", maxHeight: "90vh", overflowY: "auto", background: data.prefs?.bg_color || "#0a0a0a", border: `1px solid ${cBg}` }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "30px" }}>
              <h2 className="gold" style={{ margin: 0, color: pColor }}>UI CUSTOMIZER</h2>
              <X onClick={() => setShowConfig(false)} style={{ cursor: "pointer", color: tColor }} />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "25px" }}>
              <div style={{ background: "rgba(0,0,0,0.5)", padding: "20px", borderRadius: "15px", border: "1px solid rgba(255,255,255,0.05)" }}>
                <p style={{ fontSize: "12px", color: pColor, marginBottom: "15px", fontWeight: "bold" }}>TEMA TAMPILAN (WARNA & UKURAN)</p>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                  <label style={{ fontSize: "10px", color: stColor }}>Warna Utama (Aksen/Tombol)</label>
                  <input type="color" className="color-picker-fix" value={pColor} onChange={(e) => setData({ ...data, prefs: { ...data.prefs, primary_color: e.target.value } })} />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                  <label style={{ fontSize: "10px", color: stColor }}>Warna Latar Card (Kotak)</label>
                  <input type="color" className="color-picker-fix" value={cBg} onChange={(e) => setData({ ...data, prefs: { ...data.prefs, card_bg_color: e.target.value } })} />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                  <label style={{ fontSize: "10px", color: stColor }}>Warna Teks Utama</label>
                  <input type="color" className="color-picker-fix" value={tColor} onChange={(e) => setData({ ...data, prefs: { ...data.prefs, text_color: e.target.value } })} />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                  <label style={{ fontSize: "10px", color: stColor }}>Warna Sub-teks (Pudar)</label>
                  <input type="color" className="color-picker-fix" value={stColor} onChange={(e) => setData({ ...data, prefs: { ...data.prefs, subtext_color: e.target.value } })} />
                </div>
                <label style={{ fontSize: "10px", color: stColor, display: "block", marginBottom: "5px" }}>Ukuran Box Portofolio Video (Contoh: 550px)</label>
                <input className="input-lux" style={{ margin: 0, marginBottom: "15px" }} value={pHeight} onChange={(e) => setData({ ...data, prefs: { ...data.prefs, portfolio_height: e.target.value } })} />
                <label style={{ fontSize: "10px", color: stColor, display: "block", marginBottom: "5px" }}>Ukuran Font Dasar (Contoh: 14px)</label>
                <input className="input-lux" style={{ margin: 0 }} value={bFont} onChange={(e) => setData({ ...data, prefs: { ...data.prefs, base_font_size: e.target.value } })} />
              </div>

              <div style={{ background: "rgba(0,0,0,0.5)", padding: "15px", borderRadius: "15px", border: "1px solid rgba(255,255,255,0.05)" }}>
                <p style={{ fontSize: "10px", color: pColor, marginBottom: "10px", fontWeight: "bold" }}><Clock size={12} style={{ verticalAlign: "middle" }} /> SETTING WAKTU OPRASIONAL</p>
                <label style={{ fontSize: "9px", color: stColor, marginBottom: "5px", display: "block" }}>Aturan Waktu Booking Customer</label>
                <select className="input-lux" style={{ margin: 0, marginBottom: "10px", fontSize: "11px", color: "#00ff88" }} value={data.prefs?.allow_today_booking ? "TRUE" : "FALSE"} onChange={(e) => setData({ ...data, prefs: { ...data.prefs, allow_today_booking: e.target.value === "TRUE" } })}>
                  <option value="FALSE">Sistem Standard (Wajib Pesan H-1)</option>
                  <option value="TRUE">Mode Dadakan (Bebas Booking Hari Ini / Hari H)</option>
                </select>
                <div style={{ display: "flex", gap: "10px", marginBottom: "10px" }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: "9px", color: stColor }}>Jam Buka</label>
                    <input type="time" className="input-lux time-fix" style={{ margin: 0 }} value={data.prefs?.open_time || "10:00"} onChange={(e) => setData({ ...data, prefs: { ...data.prefs, open_time: e.target.value } })} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: "9px", color: stColor }}>Jam Tutup</label>
                    <input type="time" className="input-lux time-fix" style={{ margin: 0 }} value={data.prefs?.close_time || "22:00"} onChange={(e) => setData({ ...data, prefs: { ...data.prefs, close_time: e.target.value } })} />
                  </div>
                </div>
                <label style={{ fontSize: "9px", color: stColor }}>Interval Jeda Booking (Menit)</label>
                <input className="input-lux" type="number" style={{ margin: 0, marginBottom: "10px" }} value={data.prefs?.booking_interval || 45} onChange={(e) => setData({ ...data, prefs: { ...data.prefs, booking_interval: parseInt(e.target.value) } })} />
                <div style={{ borderTop: "1px dashed rgba(255,255,255,0.1)", paddingTop: "10px", marginTop: "10px" }}>
                  <p style={{ fontSize: "10px", color: "#ff4444", marginBottom: "5px", fontWeight: "bold" }}>GLOBAL BREAK STUDIO</p>
                  <div style={{ display: "flex", gap: "10px" }}>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: "9px", color: stColor }}>Mulai</label>
                      <input type="time" className="input-lux time-fix" style={{ margin: 0 }} value={data.prefs?.global_break_start || ""} onChange={(e) => setData({ ...data, prefs: { ...data.prefs, global_break_start: e.target.value } })} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: "9px", color: stColor }}>Selesai</label>
                      <input type="time" className="input-lux time-fix" style={{ margin: 0 }} value={data.prefs?.global_break_end || ""} onChange={(e) => setData({ ...data, prefs: { ...data.prefs, global_break_end: e.target.value } })} />
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ background: "rgba(0,0,0,0.5)", padding: "20px", borderRadius: "15px", border: `1px dashed ${pColor}`, marginTop: "15px", marginBottom: "15px" }}>
                <p style={{ fontSize: "12px", color: pColor, marginBottom: "15px", fontWeight: "900", textTransform: "uppercase" }}>🎬 Cinematic Splash Screen (Teks)</p>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px" }}>
                  <span style={{ fontSize: "10px", color: "white", fontWeight: "bold" }}>Gunakan Teks Animasi? (Bukan Gambar)</span>
                  <button onClick={() => setData({ ...data, prefs: { ...data.prefs, use_text_splash: !data.prefs?.use_text_splash } })} style={{ background: "none", border: "none", cursor: "pointer" }}>{data.prefs?.use_text_splash ? <ToggleRight size={36} color="#00ff88" /> : <ToggleLeft size={36} color={stColor} />}</button>
                </div>
                {data.prefs?.use_text_splash && (
                  <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    <div><label style={{ fontSize: "9px", color: stColor }}>Teks Utama (Tak Terbatas!)</label><input className="input-lux" style={{ margin: 0, fontSize: "14px", textTransform: "uppercase" }} placeholder="Contoh: TEDUH JUANDA" value={data.prefs?.splash_text_logo || ""} onChange={(e) => setData({ ...data, prefs: { ...data.prefs, splash_text_logo: e.target.value.toUpperCase() } })} /></div>
                    <div><label style={{ fontSize: "9px", color: stColor }}>Sub Teks (Opsional)</label><input className="input-lux" style={{ margin: 0, fontSize: "12px", letterSpacing: "2px" }} placeholder="Contoh: HAIR STUDIO" value={data.prefs?.splash_sub_text || ""} onChange={(e) => setData({ ...data, prefs: { ...data.prefs, splash_sub_text: e.target.value.toUpperCase() } })} /></div>
                    <p style={{ fontSize: "9px", color: "#00ff88", fontStyle: "italic", margin: 0 }}>*Sistem otomatis menganimasi huruf per huruf.</p>
                  </div>
                )}
              </div>

              <div>
                <label style={{ fontSize: "10px", color: pColor, display: "block", marginBottom: "10px" }}><Camera size={12} style={{ verticalAlign: "middle" }} /> FOTO PROFIL WEBSITE</label>
                <div style={{ display: "flex", gap: "15px", alignItems: "center" }}>
                  {data.prefs?.animated_profile_url && <img src={data.prefs.animated_profile_url} style={{ height: 50, width: 50, borderRadius: "50%", border: `2px solid ${pColor}`, objectFit: "cover" }} />}
                  <label className="input-lux" style={{ margin: 0, flex: 1, textAlign: "center", cursor: "pointer", padding: "12px" }}><UploadCloud size={16} style={{ verticalAlign: "middle", marginRight: "8px" }} /> UPLOAD<input type="file" hidden accept="image/*" onChange={(e) => uploadFile(e, null, "prefs", "animated_profile_url")} /></label>
                </div>
              </div>

              <div>
                <label style={{ fontSize: "10px", color: pColor, display: "block", marginBottom: "10px" }}>LOGO STUDIO (TENGAH LAYAR & STRUK KASIR)</label>
                <div style={{ display: "flex", gap: "15px", alignItems: "center" }}>
                  {data.prefs?.studio_logo_url && <img src={data.prefs.studio_logo_url} style={{ height: 50, width: 50, borderRadius: "10px", border: `1px solid ${cBg}` }} />}
                  <label className="input-lux" style={{ margin: 0, flex: 1, textAlign: "center", cursor: "pointer", padding: "12px" }}><Camera size={16} style={{ verticalAlign: "middle", marginRight: "8px" }} /> UPLOAD LOGO<input type="file" hidden accept="image/*" onChange={(e) => uploadFile(e, null, "prefs", "studio_logo_url")} /></label>
                </div>
              </div>

              <div>
                <label style={{ fontSize: "10px", color: pColor, display: "block", marginBottom: "10px" }}>UKURAN LOGO (Contoh: 150px)</label>
                <input className="input-lux" style={{ margin: 0 }} value={data.prefs?.logo_size || "150px"} onChange={(e) => setData({ ...data, prefs: { ...data.prefs, logo_size: e.target.value } })} />
              </div>

              <div>
                <label style={{ fontSize: "10px", color: pColor, display: "block", marginBottom: "10px" }}>WARNA BACKGROUND LAYAR (HEX)</label>
                <div style={{ display: "flex", gap: "15px", alignItems: "center" }}>
                  <input type="color" className="color-picker-fix" value={data.prefs?.bg_color || "#050505"} onChange={(e) => setData({ ...data, prefs: { ...data.prefs, bg_color: e.target.value } })} />
                  <input className="input-lux" style={{ margin: 0, flex: 1 }} value={data.prefs?.bg_color || "#050505"} onChange={(e) => setData({ ...data, prefs: { ...data.prefs, bg_color: e.target.value } })} />
                </div>
              </div>

              <div>
                <label style={{ fontSize: "10px", color: pColor, display: "block", marginBottom: "10px" }}>GAMBAR LATAR WEBSITE / KASIR</label>
                <div style={{ display: "flex", gap: "15px", alignItems: "center" }}>
                  {data.prefs?.bg_image_url && <img src={data.prefs.bg_image_url} style={{ height: 50, width: 50, borderRadius: 10, objectFit: "cover" }} />}
                  <label className="input-lux" style={{ margin: 0, flex: 1, textAlign: "center", cursor: "pointer", padding: "12px" }}><UploadCloud size={16} style={{ verticalAlign: "middle", marginRight: "8px" }} /> GAMBAR<input type="file" hidden accept="image/*" onChange={(e) => uploadFile(e, null, "prefs", "bg_image_url")} /></label>
                </div>
              </div>

              <div>
                <label style={{ fontSize: "10px", color: pColor, display: "block", marginBottom: "10px" }}>SOUND MUSIC (.mp3)</label>
                <div style={{ display: "flex", gap: "15px", alignItems: "center" }}>
                  {data.prefs?.bg_sound_url && <audio src={data.prefs.bg_sound_url} controls style={{ width: "150px", height: 35 }} />}
                  <label className="input-lux" style={{ margin: 0, flex: 1, textAlign: "center", cursor: "pointer", padding: "12px" }}><Music size={16} style={{ verticalAlign: "middle", marginRight: "8px" }} /> UPLOAD<input type="file" hidden accept="audio/*" onChange={(e) => uploadFile(e, null, "prefs", "bg_sound_url")} /></label>
                </div>
              </div>

              <button className="btn-gold" style={{ marginTop: "10px", background: pColor, color: "black" }} onClick={() => setShowConfig(false)}>TUTUP MODAL</button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .time-fix { min-height: 50px !important; padding-top: 10px !important; padding-bottom: 10px !important; box-sizing: border-box !important; -webkit-appearance: none; }
        .color-picker-fix { -webkit-appearance: none; border: none; width: 35px !important; height: 35px !important; border-radius: 8px !important; cursor: pointer; padding: 0; background: transparent; }
        .color-picker-fix::-webkit-color-swatch-wrapper { padding: 0; }
        .color-picker-fix::-webkit-color-swatch { border: none; border-radius: 8px; }

        .lux-card { background: ${data.prefs?.bg_color || '#0a0a0a'}; border-radius: 40px; padding: 25px; border: 1px solid ${cBg}; margin-bottom: 20px; box-shadow: 0 10px 30px rgba(0,0,0,0.5); }
        .input-lux { background: rgba(0,0,0,0.5); border: 1px solid ${cBg}; border-radius: 15px; padding: 15px; color: white; width: 100%; margin-bottom: 10px; outline: none; box-sizing: border-box; font-weight: bold; transition: 0.3s; }
        .input-lux:focus { border-color: ${pColor}; background: rgba(0,0,0,0.8); }
        .btn-gold { background: ${pColor}; color: black; border-radius: 60px; padding: 18px; font-weight: 900; border: none; width: 100%; cursor: pointer; transition: 0.3s;}
        .btn-gold-min { background: ${pColor}; color: black; border-radius: 20px; padding: 12px 15px; font-weight: bold; border: none; cursor: pointer; display: block; width: 100%; text-align: center; }
        .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.95); z-index: 1000; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(10px); padding: 20px; }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .gold { color: ${pColor}; font-weight: 900; font-style: italic; text-transform: uppercase; }
      `}</style>
    </div>
  );
}