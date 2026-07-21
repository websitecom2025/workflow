"use client";
import React, { useState, useEffect, useMemo, useCallback } from "react";
// Pastikan path supabase Anda sudah sesuai dengan struktur project Anda
import { supabase } from "../../../lib/supabase"; 
import { getTerms, formatCurrency, isFeatureActive } from "../../../utils/terminology";
import { compressImage, compressProofImage } from "../../../utils/imageUtils";
import FnbDiscountManager from "./FnbDiscountManager";
import AdminHotelPage from "../admin-hotel/page";
import AdminGadgetPage from "../admin-gadget/page";
import AdminVapePage from "../admin-vape/page";
import AdminSurfingPage from "../admin-surfing/page";
import AdminDistributorPage from "../admin-distributor/page";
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
  Globe,
  MapPin,
  CreditCard,
  PackageSearch
} from "lucide-react";

const GLOBAL_LANGUAGES = [
  { code: 'id', name: 'Bahasa Indonesia' }, { code: 'en', name: 'English (US/UK)' },
  { code: 'zh-CN', name: 'Mandarin (Simplified)' }, { code: 'ja', name: 'Japanese (日本語)' },
  { code: 'ko', name: 'Korean (한국어)' }, { code: 'ar', name: 'Arabic (العربية)' },
  { code: 'es', name: 'Spanish (Español)' }, { code: 'fr', name: 'French (Français)' },
  { code: 'de', name: 'German (Deutsch)' }, { code: 'ru', name: 'Russian (Русский)' },
  { code: 'th', name: 'Thai (ไทย)' }, { code: 'vi', name: 'Vietnamese (Tiếng Việt)' }
];

// ✅ PHASE 7: ROLE OPTIONS PER INDUSTRY — Nama jabatan menyesuaikan jenis bisnis secara otomatis
const ROLE_OPTIONS: Record<string, string[]> = {
  barbershop: ['Kapster', 'Stylist', 'Cashier', 'Admin', 'Manager'],
  fnb:        ['Barista', 'Waiter', 'Chef', 'Cashier', 'Supervisor', 'Manager', 'Kitchen Staff'],
  retail:     ['Kasir', 'SPG / SPB', 'Stock Keeper', 'Supervisor', 'Admin', 'Manager'],
  clinic:     ['Dokter', 'Terapis', 'Perawat', 'Esthetician', 'Receptionist', 'Admin', 'Manager'],
  gym:        ['Personal Trainer', 'Instruktur Kelas', 'Receptionist', 'Admin', 'Manager'],
  mechanic:   ['Mekanik', 'Teknisi', 'Kepala Bengkel', 'Kasir', 'Admin', 'Manager'],
  consulting: ['Konsultan Senior', 'Konsultan Junior', 'Asisten', 'Admin', 'Manager'],
  rental:     ['Admin', 'Supir', 'Teknisi', 'Kasir', 'Supervisor', 'Manager'],
  cleaning:   ['Teknisi Cuci', 'Penerima Barang', 'Kasir', 'Admin', 'Manager'],
  hotel:      ['Receptionist', 'Housekeeper', 'Chef / Kitchen Staff', 'F&B Server', 'Bellboy', 'Manager'],
  gadget:     ['Teknisi', 'Sales / SPG', 'Stock Keeper', 'Cashier', 'Store Manager'],
  vape:       ['Vaporista', 'Store Assistant', 'Cashier', 'Manager'],
  surfing:    ['Surf Coach', 'Surf Guide', 'Store Keeper', 'Cashier', 'Admin', 'Manager'],
  distributor:['Sales Lapangan', 'Driver / Delivery Staff', 'Warehouse Keeper', 'Supervisor', 'Admin', 'Manager'],
};

const AVAILABLE_MENUS = [
  "settings", "finance", "payroll", "crm", "membership", "personnel", "academy", "collections", "service", "product", "gudang", "audit", "wallet",
  "hr_attendance", "hr_payroll", "inv_stock", "inv_audit", "pref_ui", "pos_checkout", "pos_member", "fin_entry_ops", "fin_delete_ops", "fin_export", "admin_branch"
];

// ==============================================================================
// 🛡️ TYPE DEFINITIONS (STRICT ENTERPRISE LEVEL)
// ==============================================================================
interface SpecialDay {
  id: string | number;
  date: string;
  open_time: string;
  close_time: string;
}

interface Kapster {
  id: string;
  name: string;
  is_available?: boolean;
  profile_pic?: string;
  ig_username?: string;
  tiktok_username?: string;
  whatsapp_staff?: string;
  email_staff?: string;
  portfolio_media: string[];
  commission_rate?: number;
  service_commissions: Record<string, string | number>;
  break_start?: string | null;
  break_end?: string | null;
  off_days: string[];
  kasbon_balance?: number;
}

interface Service {
  id: string;
  name: string;
  price: number;
  duration_minutes?: number;
  disabled_kapsters: string[];
  kapster_prices: Record<string, number>;
}

interface Product {
  id: string;
  name: string;
  price: number;
  discount_pct?: number;
  base_price?: number;
  image_url?: string;
  description?: string;
  has_variants?: boolean;
  variants_data?: any[];
  uom?: string;
  stock_qty?: number;
  low_stock_threshold?: number;
  last_opname_at?: string | null;
}

interface RawMaterial {
  id: string;
  name: string;
  uom: string;
  stock_qty: number;
  base_cost: number;
  low_stock_threshold?: number;
  last_opname_at?: string | null;
}

interface ProductRecipe {
  id: string;
  product_id: string;
  material_id: string;
  usage_qty: number;
}

interface InventoryAuditLog {
  id: string;
  created_at: string;
  item_type: 'PRODUCT' | 'VARIANT' | 'RAW_MATERIAL';
  item_id: string;
  variant_sku?: string;
  item_name: string;
  previous_stock: number;
  new_stock: number;
  adjustment_qty: number;
  reason_code: 'RESTOCK' | 'EXPIRED' | 'DAMAGED' | 'LOST' | 'STAFF_USE' | 'SALES_POS' | 'ADJUSTMENT' | 'TRANSFER_IN' | 'TRANSFER_OUT' | 'PROMO';
  notes?: string;
  reported_by?: string;
}

interface Collection {
  id: string;
  title: string;
  category: string;
  image_url?: string;
  kapster_id?: string;
  linked_service?: string;
}

interface Academy {
  id: string;
  course_name: string;
  instructor_name?: string;
  price: number;
  image_url?: string;
  batch_name?: string;
  start_date?: string;
  end_date?: string;
  description?: string;
}

interface Member {
  id: string;
  member_id: string;
  name: string;
  phone: string;
  balance: number;
  stars: number;
  expiry_date: string;
}

interface FinanceRecord {
  id: string;
  created_at: string;
  booking_date: string;
  booking_time: string;
  customer_name: string;
  customer_whatsapp: string;
  service_name: string;
  kapster_id?: string;
  payment_method: string;
  total_price: number;
  proof_url?: string;
  original_price?: number;
  discount_pct?: number;
  discount_type?: string;
  discount_note?: string;
  business_slug?: string;
  notes?: string;
  [key: string]: any;
}

interface ProductAddon {
  id: string;
  business_slug: string;
  name: string;
  category: string;
  price: number;
  stock_qty: number;
  is_stock_tracked: boolean;
  is_active: boolean;
}

interface Settings {
  id?: string;
  studio_name?: string;
  address_detail?: string;
  footer_desc?: string;
  admin_password?: string;
  founder_password?: string;
  reprint_password?: string;
  branches?: any[];
  smtp_email?: string;
  smtp_password?: string;
  email_notif?: string;
  whatsapp_notif?: string;
  ig_username?: string;
  tiktok_username?: string;
  receipt_notes?: string;
  maps_url?: string;
  yt_url?: string;
  reward_catalog?: any[];
  language_pref?: string; // ✅ FIX: Field bahasa permanen
  special_days?: any[]; // ✅ FIX: TypeScript error ts(2339)
  fonnte_token?: string;
  wa_admin_notif?: string;
  midtrans_server_key?: string; // ✅ MIDTRANS Phase 3
  midtrans_client_key?: string; // ✅ MIDTRANS Phase 3
  midtrans_is_production?: boolean; // ✅ MIDTRANS Phase 3
  business_type?: string; // ✅ PHASE 4: Global Industry
  currency_code?: string; // ✅ PHASE 4: Global Industry
  table_count?: number; // ✅ FIX: Jumlah meja untuk FnB self-order QR
  tagline?: string;
  sub_tagline?: string;
}


interface WalletData {
  bank_name?: string;
  account_number?: string;
  account_name?: string;
  qr_url?: string;
  is_cash_active?: boolean;
  is_qr_active?: boolean;
}

interface Prefs {
  open_time?: string | null;
  close_time?: string | null;
  global_break_start?: string | null;
  global_break_end?: string | null;
  bg_color?: string;
  text_color?: string;
  primary_color?: string;
  card_bg_color?: string;
  subtext_color?: string;
  portfolio_height?: string;
  base_font_size?: string;
  special_days?: SpecialDay[];
  use_text_splash?: boolean;
  splash_text_logo?: string;
  splash_sub_text?: string;
  booking_interval?: number;
  allow_today_booking?: boolean;
  studio_logo_url?: string;
  animated_profile_url?: string;
  logo_size?: string;
  bg_image_url?: string;
  bg_sound_url?: string;
  temp_special_date?: string;
  temp_special_open?: string;
  temp_special_close?: string;
  [key: string]: any; 
}

// ==============================================================================
// 🛠️ HELPER FUNCTIONS (SECURITY & PARSING)
// ==============================================================================
const safeArray = (val: any): any[] => {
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

const safeObj = (val: any): Record<string, any> => {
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
const sanitizeCSV = (str: string | undefined | null): string => {
  if (!str) return "";
  let cleanStr = str.toString().replace(/"/g, '""');
  // Mencegah ekseskusi formula di Excel (CWE-1236)
  if (/^[=+\-@]/.test(cleanStr)) {
    cleanStr = "'" + cleanStr;
  }
  return `"${cleanStr}"`;
};

// ==============================================================================
// 🚀 MAIN COMPONENT
// ==============================================================================
export default function EnterpriseAdminHub({ params }: { params: { slug: string } }) {
  const [isLocked, setIsLocked] = useState<boolean>(true);
  const [inputPassword, setInputPassword] = useState<string>("");
  const [actualPassword, setActualPassword] = useState<string>("1234");

  const [platformStatus, setPlatformStatus] = useState<string>("ACTIVE");
  const [platformMsg, setPlatformMsg] = useState<string>("");
  const [platformLottie, setPlatformLottie] = useState<string>("");
  const [platformQr, setPlatformQr] = useState<string>("");
  const [lockedMenus, setLockedMenus] = useState<string[]>([]);
  const [hiddenMenus, setHiddenMenus] = useState<string[]>([]);
  const [unlockPin, setUnlockPin] = useState<string>("7777");
  const [pinModalForMenu, setPinModalForMenu] = useState<any>(null);
  const [inputMenuPin, setInputMenuPin] = useState<string>("");

  const [tab, setTab] = useState<string>("finance");
  const [loading, setLoading] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [showConfig, setShowConfig] = useState<boolean>(false);

  const [filterStartDate, setFilterStartDate] = useState<string>("");
  const [filterEndDate, setFilterEndDate] = useState<string>("");
  const [proofModal, setProofModal] = useState<string | null>(null);

  // ============================================================
  // MULTI-LANGUAGE STATES
  // ============================================================
  const [showLangModal, setShowLangModal] = useState<boolean>(false);
  const [activeLang, setActiveLang] = useState<string>("id");

  // ============================================================
  // CRM STATES
  // ============================================================
  const [crmSearch, setCrmSearch] = useState<string>("");
  const [crmSort, setCrmSort] = useState<string>("visits"); // visits | spending | latest
  const [expandedCrm, setExpandedCrm] = useState<string | null>(null);

  const [adminCalTarget, setAdminCalTarget] = useState<string | null>(null);
  const [calMonth, setCalMonth] = useState<number>(new Date().getMonth());
  const [calYear, setCalYear] = useState<number>(new Date().getFullYear());

  const [showManualModal, setShowManualModal] = useState<boolean>(false);
  const [manualForm, setManualForm] = useState({
    name: "",
    wa: "",
    date: "",
    time: "",
    kapster_id: "",
    service_name: "",
    price: 0,
    proof_url: null as string | null,
  });
  const [manualUploading, setManualUploading] = useState<boolean>(false);
  const [availableTimes, setAvailableTimes] = useState<string[]>([]);

  const [showMemberModal, setShowMemberModal] = useState<boolean>(false);
  const [memberForm, setMemberForm] = useState({ name: "", phone: "" });
  const [topUpModal, setTopUpModal] = useState<Member | null>(null);
  const [topUpAmount, setTopUpAmount] = useState<string | number>("");
  const [cardModal, setCardModal] = useState<Member | null>(null);

  const [portfolioUrlInput, setPortfolioUrlInput] = useState<Record<string, string>>({});

  // INVENTORY AUDIT STATES
  const [opnameModal, setOpnameModal] = useState<any>(null);
  const [opnameForm, setOpnameForm] = useState({
    adjustmentQty: "",
    reasonCode: "RESTOCK",
    notes: ""
  });
  const [auditFilter, setAuditFilter] = useState({ itemType: 'ALL', reasonCode: 'ALL', dateFrom: '', dateTo: '', searchText: '' });
  const [stockTakeMode, setStockTakeMode] = useState(false);
  const [stockTakeData, setStockTakeData] = useState<Record<string, number>>({});


  // ✅ FnB CATEGORY MANAGER STATE — hanya digunakan saat business_type === 'fnb'
  const [fnbCategoryInput, setFnbCategoryInput] = useState('');
  const [isSavingFnbCats, setIsSavingFnbCats] = useState(false);

  // ✅ BACKUP & RESTORE STATE
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  
  // SINGLE SOURCE OF TRUTH STATE
  const [data, setData] = useState<{
    kapsters: Kapster[];
    services: Service[];
    products: Product[];
    collections: Collection[];
    academy: Academy[];
    members: Member[];
    settings: Settings;
    wallet: WalletData;
    prefs: Prefs;
    finances: FinanceRecord[];
    attendanceRequests: any[];
    rawMaterials: RawMaterial[];
    recipes: ProductRecipe[];
    auditLogs: InventoryAuditLog[];
    addons: ProductAddon[];
  }>({
    kapsters: [],
    services: [],
    products: [],
    collections: [],
    academy: [],
    members: [],
    settings: {},
    wallet: {},
    prefs: {},
    finances: [],
    attendanceRequests: [],
    rawMaterials: [],
    recipes: [],
    auditLogs: [],
    addons: [],
  });

  // Engine Terminologi Global
  const TERMS = getTerms(data.settings?.business_type || 'barbershop');
  const cfmt = useCallback((amount: number) => formatCurrency(amount, data.settings?.currency_code || 'IDR'), [data.settings?.currency_code]);

  // ==============================================================================
  // 🚀 THE OMNI-TIME ENGINE HELPER (BUG FIX VERIFIED)
  // ==============================================================================
  const getActiveSchedule = useCallback((dateStr: string) => {
    let openT = data.prefs?.open_time || "10:00";
    let closeT = data.prefs?.close_time || "22:00";

    const sources = [
      data.prefs?.special_days,
      data.prefs?.special_events,
      data.prefs?.time_overrides,
      data.settings?.special_days,
    ];

    for (let val of sources) {
      let arr = safeArray(val);
      if (arr && arr.length > 0) {
        const found = arr.find((x: any) => x.date === dateStr || x.tanggal === dateStr);
        if (found) {
          if (found.open_time || found.start_time || found.jam_buka || found.open) {
            openT = (found.open_time || found.start_time || found.jam_buka || found.open).replace(".", ":");
          }
          if (found.close_time || found.end_time || found.jam_tutup || found.close) {
            closeT = (found.close_time || found.end_time || found.jam_tutup || found.close).replace(".", ":");
          }
          break;
        }
      }
    }
    return { openT, closeT };
  }, [data.prefs, data.settings]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const { data: tenantRules } = await supabase
        .from("platform_tenants")
        .select("*")
        .eq("business_slug", params.slug)
        .maybeSingle();

      if (tenantRules) {
        if (tenantRules.status === "SUSPENDED" || tenantRules.status === "MAINTENANCE") {
          setPlatformStatus(tenantRules.status);
          setPlatformMsg(tenantRules.suspend_message);
          setPlatformLottie(tenantRules.animation_url);
          setPlatformQr(tenantRules.billing_qr_url);
          setLoading(false);
          return;
        } else if (safeArray(tenantRules.locked_routes).includes("admin")) {
          setPlatformStatus("LOCKED_ROUTE");
          setPlatformMsg(tenantRules.suspend_message || "Layanan ini sedang dibatasi oleh Super Admin.");
          setPlatformLottie(tenantRules.animation_url);
          setPlatformQr(tenantRules.billing_qr_url);
          setLoading(false);
          return;
        }
        setLockedMenus(safeArray(tenantRules.locked_menus));
        setHiddenMenus(safeArray(tenantRules.hidden_menus));
        setUnlockPin(tenantRules.menu_unlock_pin || "7777");
      }

      // ✅ OPTIMASI EGRESS: Default load 30 hari terakhir untuk finance data
      // User tetap bisa filter ke range lebih lama via filterStartDate / filterEndDate
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const defaultFinanceStart = filterStartDate || thirtyDaysAgo.toISOString().split('T')[0];

      const ninetyDaysAgo = new Date();
      ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
      const defaultAuditStart = ninetyDaysAgo.toISOString().split('T')[0];

      // Pararel Fetching untuk Performa Maksimal
      const [
        { data: st },
        { data: k },
        { data: s },
        { data: p },
        { data: col },
        { data: aca },
        { data: wl },
        { data: pr },
        { data: fin },
        { data: mbr },
        { data: attReq },
        { data: rawMat },
        { data: recData },
        { data: auditData },
        { data: addonsData }
      ] = await Promise.all([
        supabase.from("studio_settings").select("*").eq("business_slug", params.slug).maybeSingle(),
        // ✅ OPTIMASI: Kolom spesifik kapsters (portfolio_media besar, di-load saat dibutuhkan)
        supabase.from("kapsters").select("id, created_at, name, is_available, profile_pic, ig_username, tiktok_username, whatsapp_staff, email_staff, commission_rate, service_commissions, break_start, break_end, off_days, kasbon_balance, business_slug, role").eq("business_slug", params.slug).order("created_at", { ascending: false }),
        supabase.from("studio_services").select("*").eq("business_slug", params.slug).order("created_at", { ascending: false }),
        supabase.from("products_store").select("*").eq("business_slug", params.slug).order("created_at", { ascending: false }),
        supabase.from("studio_collections").select("*").eq("business_slug", params.slug).order("created_at", { ascending: false }).limit(200),
        supabase.from("studio_academy").select("*").eq("business_slug", params.slug).order("created_at", { ascending: false }).limit(200),
        supabase.from("studio_wallets").select("*").eq("business_slug", params.slug).maybeSingle(),
        supabase.from("studio_preferences").select("*").eq("business_slug", params.slug).maybeSingle(),
        // ✅ OPTIMASI KRITIS: Batasi ke 30 hari terakhir + kolom spesifik (bukan SELECT *)
        // Penghematan estimasi 60-80% egress per sesi admin
        supabase.from("industrial_reservations")
          .select("id, created_at, booking_date, booking_time, customer_name, customer_whatsapp, service_name, kapster_id, payment_method, total_price, proof_url, original_price, discount_pct, discount_type, discount_note, business_slug, notes, status, group_invoice_id")
          .eq("business_slug", params.slug)
          .gte("booking_date", filterStartDate ? (filterStartDate < defaultFinanceStart ? filterStartDate : defaultFinanceStart) : defaultFinanceStart)
          .order("created_at", { ascending: false })
          .limit(500),
        supabase.from("studio_members").select("*").eq("business_slug", params.slug).order("created_at", { ascending: false }),
        supabase.from("kapster_attendance_requests").select("*").eq("business_slug", params.slug).eq("status", "PENDING").order("created_at", { ascending: false }),
        supabase.from("raw_materials").select("*").eq("business_slug", params.slug).order("created_at", { ascending: false }),
        supabase.from("product_recipes").select("*, raw_materials(name, uom, base_cost)"),
        // ✅ OPTIMASI: Audit logs dibatasi 90 hari + limit 300
        supabase.from("inventory_audit_logs").select("*").eq("business_slug", params.slug).gte("created_at", defaultAuditStart).order("created_at", { ascending: false }).limit(300),
        supabase.from("product_addons").select("*").eq("business_slug", params.slug).order("created_at", { ascending: false })
      ]);

      if (st?.admin_password) setActualPassword(st.admin_password);
      if (st?.language_pref) setActiveLang(st.language_pref);

      let prFallback = pr || {};
      let specialDaysClean = safeArray(prFallback.special_days);
      
      if (specialDaysClean.length === 0) {
        const alt1 = safeArray(prFallback.special_events);
        const alt2 = safeArray(prFallback.override_waktu);
        specialDaysClean = alt1.length > 0 ? alt1 : alt2;
      }
      
      specialDaysClean = specialDaysClean.map((sd: any) => ({
        id: sd.id || Date.now() + Math.random(),
        date: sd.date || sd.tanggal,
        open_time: (sd.open_time || sd.start_time || sd.jam_buka || sd.open || "10:00").replace(".", ":"),
        close_time: (sd.close_time || sd.end_time || sd.jam_tutup || sd.close || "22:00").replace(".", ":"),
      }));
      const sortByNewest = (arr: any[]) => arr ? arr.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()) : [];

      setData({
        kapsters: sortByNewest((k || []).map((kap: any) => ({
          ...kap,
          portfolio_media: safeArray(kap.portfolio_media),
          off_days: safeArray(kap.off_days),
          service_commissions: safeObj(kap.service_commissions),
        }))),
        services: sortByNewest((s || []).map((svc: any) => ({
          ...svc,
          kapster_prices: safeObj(svc.kapster_prices),
          disabled_kapsters: safeArray(svc.disabled_kapsters),
        }))),
        products: sortByNewest((p || []).map((prod: any) => ({
          ...prod,
          variants_data: safeArray(prod.variants_data),
        }))),
        collections: sortByNewest(col || []),
        academy: sortByNewest(aca || []),
        finances: fin || [],
        members: sortByNewest(mbr || []),
        attendanceRequests: attReq || [],
        rawMaterials: sortByNewest(rawMat || []),
        recipes: recData || [],
        auditLogs: auditData || [],
        addons: sortByNewest(addonsData || []),
        settings: {
          id: st?.id,
          studio_name: st?.studio_name || "",
          address_detail: st?.address_detail || "",
          footer_desc: st?.footer_desc || "",
          admin_password: st?.admin_password || "1234",
          founder_password: st?.founder_password || "founder123",
          reprint_password: st?.reprint_password || "reprint123",
          branches: safeArray(st?.branches),
          smtp_email: st?.smtp_email || "",
          smtp_password: st?.smtp_password || "",
          email_notif: st?.email_notif || "",
          whatsapp_notif: st?.whatsapp_notif || "",
          ig_username: st?.ig_username || "",
          tiktok_username: st?.tiktok_username || "",
          receipt_notes: st?.receipt_notes || "",
          maps_url: st?.maps_url || "",
          yt_url: st?.yt_url || "",
          reward_catalog: safeArray(st?.reward_catalog),
          language_pref: st?.language_pref || 'id',
          // ✅ PHASE 4 FIX: Muat Business Type & Currency dari DB (mencegah CRITICAL ERROR saat Save)
          business_type: st?.business_type || 'barbershop',
          currency_code: st?.currency_code || 'IDR',
          // ✅ PHASE 3 FIX: Muat semua field settings yang sebelumnya tidak di-load dari DB
          fonnte_token: st?.fonnte_token || '',
          wa_admin_notif: st?.wa_admin_notif || '',
          midtrans_server_key: st?.midtrans_server_key || '',
          midtrans_client_key: st?.midtrans_client_key || '',
          midtrans_is_production: st?.midtrans_is_production || false,
          tagline: st?.tagline || "",
          sub_tagline: st?.sub_tagline || "",
        },
        wallet: wl || {
          bank_name: "",
          account_number: "",
          account_name: "",
          qr_url: "",
          is_cash_active: true,
          is_qr_active: true,
        },
        prefs: {
          ...prFallback,
          booking_interval: prFallback.booking_interval || 45,
          open_time: prFallback.open_time || "10:00",
          close_time: prFallback.close_time || "22:00",
          global_break_start: prFallback.global_break_start || "",
          global_break_end: prFallback.global_break_end || "",
          bg_color: prFallback.bg_color || "#050505",
          text_color: prFallback.text_color || "#ffffff",
          primary_color: prFallback.primary_color || "#FFD700",
          card_bg_color: prFallback.card_bg_color || "#111111",
          subtext_color: prFallback.subtext_color || "#888888",
          portfolio_height: prFallback.portfolio_height || "550px",
          base_font_size: prFallback.base_font_size || "14px",
          special_days: specialDaysClean,
          use_text_splash: prFallback.use_text_splash || false,
          splash_text_logo: prFallback.splash_text_logo || "",
          splash_sub_text: prFallback.splash_sub_text || "",
          allow_today_booking: prFallback.allow_today_booking || false
        },
      });
    } catch (e) {
      console.error("Load Error:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    const bt = data.settings?.business_type || 'barbershop';
    const allowedTabs = ["settings", "finance", "payroll", "crm", "membership", "personnel", "academy", "collections", "service", "product", "gudang", "audit", "wallet"];
    if (bt === 'fnb') {
      allowedTabs.push("fnb_discount");
    } else if (['hotel', 'gadget', 'vape', 'surfing', 'distributor'].includes(bt)) {
      allowedTabs.push(`${bt}_dashboard`, "fnb_discount");
    }
    
    if (!allowedTabs.includes(tab)) {
      if (['hotel', 'gadget', 'vape', 'surfing', 'distributor'].includes(bt)) {
        setTab(`${bt}_dashboard`);
      } else {
        setTab('settings');
      }
    }
  }, [data.settings?.business_type, tab]);

  useEffect(() => {
    const initGT = () => {
      // ✅ CREATE PERSISTENT DIV OUTSIDE REACT: This prevents unmounting on navigation!
      let gtDiv = document.getElementById('google_translate_element');
      if (!gtDiv) {
        gtDiv = document.createElement('div');
        gtDiv.id = 'google_translate_element';
        gtDiv.style.display = 'none';
        document.body.appendChild(gtDiv);
        
        if ((window as any).google?.translate?.TranslateElement) {
          try {
            new (window as any).google.translate.TranslateElement(
              { pageLanguage: 'id', autoDisplay: false },
              'google_translate_element'
            );
          } catch (e) {}
        }
      }
    };

    if (!document.getElementById('google-translate-script')) {
      const script = document.createElement('script');
      script.id = 'google-translate-script';
      script.src = '//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
      script.async = true;
      (window as any).googleTranslateElementInit = initGT;
      document.body.appendChild(script);
    } else {
      // ✅ ENTERPRISE FIX: Script sudah ada (navigasi antar halaman),
      // maka render ulang widget ke div yang baru
      setTimeout(initGT, 300);
    }
  }, []);

  // ✅ AUTO-RESTORE: Terapkan bahasa tersimpan setelah widget Google Translate siap
  // Dijalankan saat activeLang berubah (dipicu loadAll saat data dari DB dimuat)
  useEffect(() => {
    if (!activeLang || activeLang === 'id') return;
    const tryRestoreLang = (retriesLeft: number) => {
      const selectField = document.querySelector('.goog-te-combo') as HTMLSelectElement;
      if (selectField) {
        selectField.value = activeLang;
        selectField.dispatchEvent(new Event('change'));
      } else if (retriesLeft > 0) {
        setTimeout(() => tryRestoreLang(retriesLeft - 1), 500);
      }
    };
    // Delay 1.5 detik untuk memastikan Google Translate widget sudah siap
    const timer = setTimeout(() => tryRestoreLang(20), 1500);
    return () => clearTimeout(timer);
  }, [activeLang]);

  const handleLanguageChange = (langCode: string) => {
    // ✅ ENTERPRISE RETRY ENGINE: Google Translate widget mungkin belum termuat
    const tryApplyLang = (retriesLeft: number) => {
      const selectField = document.querySelector('.goog-te-combo') as HTMLSelectElement;
      if (selectField) {
        selectField.value = langCode;
        selectField.dispatchEvent(new Event('change'));
        setActiveLang(langCode);
        setShowLangModal(false);
        // ✅ Sync React state agar SAVE CONFIG tidak menimpa pilihan bahasa
        setData(prev => ({ ...prev, settings: { ...prev.settings, language_pref: langCode } }));
        // ✅ Simpan ke database secara instan — dual save (instan + via SAVE CONFIG)
        if (data.settings?.id) {
          supabase.from('studio_settings')
            .update({ language_pref: langCode })
            .eq('id', data.settings.id)
            .then(({ error }) => {
              if (error) console.error('[LANG SAVE ERROR]', error.message);
            });
        }
      } else if (retriesLeft > 0) {
        setTimeout(() => tryApplyLang(retriesLeft - 1), 300);
      }
    };
    tryApplyLang(15);
  };


  // OMNI-TIME SCHEDULER: Check Availability
  useEffect(() => {
    const checkAvailability = async () => {
      if (!manualForm.date || !manualForm.kapster_id) {
        setAvailableTimes([]);
        return;
      }

      const interval = Number(data.prefs?.booking_interval) || 45;
      const { openT, closeT } = getActiveSchedule(manualForm.date);
      
      const openParts = openT.split(":");
      const closeParts = closeT.split(":");
      
      let startMins = parseInt(openParts[0], 10) * 60 + parseInt(openParts[1] || "0", 10);
      let endMins = parseInt(closeParts[0], 10) * 60 + parseInt(closeParts[1] || "0", 10);
      
      // LOGIKA OMNI-TIME: Tutup Lewat Tengah Malam
      if (endMins <= startMins) endMins += 1440;

      const { data: books } = await supabase
        .from("industrial_reservations")
        .select("booking_time, service_name")
        .eq("business_slug", params.slug)
        .eq("kapster_id", manualForm.kapster_id)
        .eq("booking_date", manualForm.date);

      const bookedBlocks = (books || []).map((b) => {
        const tStr = b.booking_time.substring(0, 5);
        const [h, m] = tStr.split(":").map(Number);
        let bStart = h * 60 + m;

        if (bStart < startMins) bStart += 1440;

        const bookedSvc = data.services.find((s) => s.name === b.service_name);
        const duration = Number(bookedSvc?.duration_minutes) || interval;
        
        return { start: bStart, end: bStart + duration };
      });

      let slots: string[] = [];
      let currentMin = startMins;

      const kap = data.kapsters.find((k) => k.id === manualForm.kapster_id);
      let kBreakStart = -1, kBreakEnd = -1;
      
      if (kap?.break_start && kap?.break_end) {
        kBreakStart = parseInt(kap.break_start.split(":")[0], 10) * 60 + parseInt(kap.break_start.split(":")[1], 10);
        kBreakEnd = parseInt(kap.break_end.split(":")[0], 10) * 60 + parseInt(kap.break_end.split(":")[1], 10);
        
        if (kBreakStart < startMins) kBreakStart += 1440;
        if (kBreakEnd < startMins) kBreakEnd += 1440;
        if (kBreakEnd <= kBreakStart) kBreakEnd += 1440; 
      }

      let gBreakStart = -1, gBreakEnd = -1;
      
      if (data.prefs?.global_break_start && data.prefs?.global_break_end) {
        gBreakStart = parseInt(data.prefs.global_break_start.split(":")[0], 10) * 60 + parseInt(data.prefs.global_break_start.split(":")[1], 10);
        gBreakEnd = parseInt(data.prefs.global_break_end.split(":")[0], 10) * 60 + parseInt(data.prefs.global_break_end.split(":")[1], 10);
        
        if (gBreakStart < startMins) gBreakStart += 1440;
        if (gBreakEnd < startMins) gBreakEnd += 1440;
        if (gBreakEnd <= gBreakStart) gBreakEnd += 1440; 
      }

      while (currentMin + interval <= endMins) {
        const slotEndMins = currentMin + interval;
        
        const h = Math.floor(currentMin / 60) % 24;
        const m = currentMin % 60;
        const timeString = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;

        let isBreak = false;
        
        if (kBreakStart !== -1 && Math.max(currentMin, kBreakStart) < Math.min(slotEndMins, kBreakEnd)) {
            isBreak = true;
        }
        
        if (gBreakStart !== -1 && Math.max(currentMin, gBreakStart) < Math.min(slotEndMins, gBreakEnd)) {
            isBreak = true;
        }

        let isBooked = false;
        for (let block of bookedBlocks) {
          if (Math.max(currentMin, block.start) < Math.min(slotEndMins, block.end)) {
            isBooked = true;
            break;
          }
        }

        if (!isBreak && !isBooked) {
          slots.push(timeString);
        }
        currentMin += interval;
      }
      
      setAvailableTimes(slots);
    };

    checkAvailability();
  }, [manualForm.date, manualForm.kapster_id, data, getActiveSchedule, params.slug]);

  const handleLogin = () => {
    // ⚠️ PERINGATAN KEAMANAN: Membandingkan password di frontend sangat rentan. 
    // Disarankan keras migrasi menggunakan `supabase.auth.signInWithPassword()` di masa depan.
    if (inputPassword === actualPassword) {
      setIsLocked(false);
    } else {
      alert("[GAGAL] KATA SANDI SALAH!");
    }
  };

  const updateArr = <K extends keyof typeof data>(arr: K, index: number, field: string, val: any) => {
    setData((prev) => {
      const newArr = [...(prev[arr] as any[])];
      newArr[index] = { ...newArr[index], [field]: val };
      return { ...prev, [arr]: newArr };
    });
  };

  const updateNestedArr = <K extends keyof typeof data>(arr: K, index: number, nestedField: string, nestedKey: string, val: any) => {
    setData((prev) => {
      const newArr = [...(prev[arr] as any[])];
      const nestedObj = { ...(newArr[index][nestedField] || {}) };
      nestedObj[nestedKey] = val;
      newArr[index] = { ...newArr[index], [nestedField]: nestedObj };
      return { ...prev, [arr]: newArr };
    });
  };

  const saveConfigData = async (table: string, payload: any) => {
    const { id, created_at, ...cleanPayload } = payload;
    const { error } = await supabase
      .from(table)
      .upsert({ business_slug: params.slug, ...cleanPayload }, { onConflict: "business_slug" });
      
    if (error) throw new Error(`Gagal menyimpan konfigurasi ${table}: ${error.message}`);
  };

  const handleGlobalSave = async () => {
    if (!window.confirm("Simpan Semua Perubahan Pengaturan & Item?")) return;
    
    setLoading(true);
    
    try {
      const cleanPrefs = { ...data.prefs };
      delete cleanPrefs.temp_special_date;
      delete cleanPrefs.temp_special_open;
      delete cleanPrefs.temp_special_close;

      if (cleanPrefs.open_time === "") cleanPrefs.open_time = null;
      if (cleanPrefs.close_time === "") cleanPrefs.close_time = null;
      if (cleanPrefs.global_break_start === "") cleanPrefs.global_break_start = null;
      if (cleanPrefs.global_break_end === "") cleanPrefs.global_break_end = null;

      await saveConfigData("studio_settings", data.settings);
      await saveConfigData("studio_wallets", data.wallet);
      await saveConfigData("studio_preferences", cleanPrefs);

      for (let k of data.kapsters) {
        if (k.id) {
          const { id, ...cleanK } = k as any;
          delete cleanK.created_at;
          delete cleanK.business_slug;
          if (cleanK.break_start === "") cleanK.break_start = null;
          if (cleanK.break_end === "") cleanK.break_end = null;
          
          await supabase.from("kapsters").update(cleanK).eq("id", k.id);
        }
      }

      for (let s of data.services) {
        if (s.id) {
            const { id, ...cleanS } = s as any;
            delete cleanS.created_at;
            delete cleanS.business_slug;
            await supabase.from("studio_services").update(cleanS).eq("id", s.id);
        }
      }
      
      for (let p of data.products) {
        if (p.id) {
            const { id, ...cleanP } = p as any;
            delete cleanP.created_at;
            delete cleanP.business_slug;
            await supabase.from("products_store").update(cleanP).eq("id", p.id);
        }
      }
      
      for (let c of data.collections) {
        if (c.id) {
            const { id, ...cleanC } = c as any;
            delete cleanC.created_at;
            delete cleanC.business_slug;
            await supabase.from("studio_collections").update(cleanC).eq("id", c.id);
        }
      }
      
      for (let a of data.academy) {
        if (a.id) {
            const { id, ...cleanA } = a as any;
            delete cleanA.created_at;
            delete cleanA.business_slug;
            await supabase.from("studio_academy").update(cleanA).eq("id", a.id);
        }
      }

      alert("[SUKSES] DATA TERSIMPAN AMAN! SISTEM BERJALAN SEMPURNA.");
      loadAll();
      setActualPassword(data.settings.admin_password || "1234");
    } catch (e: any) {
      alert("[CRITICAL ERROR] " + e.message);
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // ==============================================================================
  // 💾 BACKUP ENGINE — Download seluruh data bisnis ke file .json
  // ==============================================================================
  const handleBackupDatabase = async () => {
    setIsBackingUp(true);
    try {
      const slug = params.slug;
      alert('⏳ Memulai proses backup... Harap tunggu, semua data sedang dikumpulkan.');

      // Query semua tabel data bisnis secara paralel
      const [
        biz, st, pr, wl, kap, svc, prod, col, aca,
        members, addons, rawMat, recipes, expenses, attendance, reservations
      ] = await Promise.all([
        supabase.from('businesses').select('*').eq('slug', slug),
        supabase.from('studio_settings').select('*').eq('business_slug', slug).maybeSingle(),
        supabase.from('studio_preferences').select('*').eq('business_slug', slug).maybeSingle(),
        supabase.from('studio_wallets').select('*').eq('business_slug', slug).maybeSingle(),
        supabase.from('kapsters').select('*').eq('business_slug', slug),
        supabase.from('studio_services').select('*').eq('business_slug', slug),
        supabase.from('products_store').select('*').eq('business_slug', slug),
        supabase.from('studio_collections').select('*').eq('business_slug', slug),
        supabase.from('studio_academy').select('*').eq('business_slug', slug),
        supabase.from('studio_members').select('*').eq('business_slug', slug),
        supabase.from('product_addons').select('*').eq('business_slug', slug),
        supabase.from('raw_materials').select('*').eq('business_slug', slug),
        supabase.from('product_recipes').select('*'),
        supabase.from('hq_operational_expenses').select('*').eq('hq_slug', slug),
        supabase.from('kapster_attendance').select('*').eq('business_slug', slug),
        supabase.from('industrial_reservations').select('*').eq('business_slug', slug).order('created_at', { ascending: true })
      ]);

      // Ambil product IDs untuk filter recipes
      const productIds = new Set((prod.data || []).map((p: any) => p.id));
      const filteredRecipes = (recipes.data || []).filter((r: any) => productIds.has(r.product_id));

      const backupPayload = {
        version: "2.0",
        platform: "Flowra Multi-Industry",
        backupDate: new Date().toISOString(),
        originalSlug: slug,
        studioName: st.data?.studio_name || slug,
        data: {
          businesses:            biz.data || [],
          studio_settings:       st.data ? [st.data] : [],
          studio_preferences:    pr.data ? [pr.data] : [],
          studio_wallets:        wl.data ? [wl.data] : [],
          kapsters:              kap.data || [],
          studio_services:       svc.data || [],
          products_store:        prod.data || [],
          studio_collections:    col.data || [],
          studio_academy:        aca.data || [],
          studio_members:        members.data || [],
          product_addons:        addons.data || [],
          raw_materials:         rawMat.data || [],
          product_recipes:       filteredRecipes,
          hq_operational_expenses: expenses.data || [],
          kapster_attendance:    attendance.data || [],
          industrial_reservations: reservations.data || [],
        }
      };

      const jsonStr = JSON.stringify(backupPayload, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateTag = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `flowra_backup_${slug}_${dateTag}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      const totalRecords = Object.values(backupPayload.data).reduce((acc: number, arr: any) => acc + (arr?.length || 0), 0);
      alert(`✅ BACKUP BERHASIL!\n\nFile: flowra_backup_${slug}_${dateTag}.json\nTotal catatan terbackup: ${totalRecords}\n\nSimpan file ini di tempat yang aman. File ini dapat digunakan untuk restore data atau migrasi ke bisnis baru.`);
    } catch (e: any) {
      alert('❌ BACKUP GAGAL: ' + e.message);
      console.error('[Backup Error]', e);
    } finally {
      setIsBackingUp(false);
    }
  };

  // ==============================================================================
  // 📤 RESTORE ENGINE — Pulihkan data dari file .json backup ke slug ini
  // ==============================================================================
  const handleRestoreDatabase = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input agar bisa upload file sama lagi jika perlu
    e.target.value = '';

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const raw = evt.target?.result as string;
        const backup = JSON.parse(raw);

        // Validasi format file
        if (!backup.version || !backup.data || !backup.originalSlug) {
          return alert('❌ FORMAT FILE TIDAK VALID.\nPastikan file yang dipilih adalah file backup Flowra (.json) yang valid.');
        }

        const slug = params.slug;
        const studioName = backup.studioName || backup.originalSlug;
        const totalRecords = Object.values(backup.data).reduce((acc: number, arr: any) => acc + (arr?.length || 0), 0);

        const confirmed = window.confirm(
          `⚠️ KONFIRMASI RESTORE DATABASE\n\n` +
          `File Backup: "${studioName}" (${backup.backupDate?.slice(0, 10) || 'tidak diketahui'})\n` +
          `Slug Sumber: ${backup.originalSlug}\n` +
          `Slug Tujuan: ${slug}\n` +
          `Total Data: ${totalRecords} catatan\n\n` +
          `PERHATIAN: Proses ini akan MENGHAPUS dan MENIMPA seluruh data bisnis "${slug}" dengan data dari file backup.\n\n` +
          `Apakah Anda yakin ingin melanjutkan?`
        );
        if (!confirmed) return;

        const passConfirm = prompt('🔐 Masukkan Sandi Founder untuk otorisasi RESTORE:');
        if (passConfirm !== data.settings?.founder_password && passConfirm !== (process.env.NEXT_PUBLIC_HQ_BYPASS_PASS || 'master123')) {
          return alert('❌ AKSES DITOLAK: Sandi Founder salah. Restore dibatalkan.');
        }

        setIsRestoring(true);
        alert('⏳ Memulai proses restore... Harap jangan tutup halaman ini.');

        // Helper: ganti semua referensi slug di objek
        const reslug = (obj: any): any => {
          if (!obj) return obj;
          const str = JSON.stringify(obj)
            .replace(new RegExp(`"${backup.originalSlug}"`, 'g'), `"${slug}"`);
          return JSON.parse(str);
        };

        const d = backup.data;

        // Step 1: Hapus data lama (urutan penting untuk foreign key)
        await supabase.from('industrial_reservations').delete().eq('business_slug', slug);
        await supabase.from('kapster_attendance').delete().eq('business_slug', slug);
        await supabase.from('studio_members').delete().eq('business_slug', slug);
        await supabase.from('product_addons').delete().eq('business_slug', slug);
        await supabase.from('studio_academy').delete().eq('business_slug', slug);
        await supabase.from('studio_collections').delete().eq('business_slug', slug);
        await supabase.from('hq_operational_expenses').delete().eq('hq_slug', slug);

        // Product recipes: ambil product ids dulu
        const { data: existingProds } = await supabase.from('products_store').select('id').eq('business_slug', slug);
        if (existingProds && existingProds.length > 0) {
          const existingProdIds = existingProds.map((p: any) => p.id);
          await supabase.from('product_recipes').delete().in('product_id', existingProdIds);
        }
        await supabase.from('products_store').delete().eq('business_slug', slug);
        await supabase.from('studio_services').delete().eq('business_slug', slug);
        await supabase.from('raw_materials').delete().eq('business_slug', slug);
        await supabase.from('kapsters').delete().eq('business_slug', slug);
        await supabase.from('studio_wallets').delete().eq('business_slug', slug);
        await supabase.from('studio_preferences').delete().eq('business_slug', slug);
        await supabase.from('studio_settings').delete().eq('business_slug', slug);

        // Step 2: Insert data baru dengan slug yang benar
        const clean = (arr: any[]) => reslug(arr).map((row: any) => {
          const { id: _id, created_at: _ca, ...rest } = row;
          return rest;
        });

        const cleanSingle = (obj: any) => {
          if (!obj) return null;
          const { id: _id, created_at: _ca, ...rest } = reslug(obj);
          return rest;
        };

        // Settings & Prefs (upsert via insert, slug sudah di-replace)
        if (d.studio_settings?.[0]) {
          await supabase.from('studio_settings').insert(cleanSingle(d.studio_settings[0]));
        }
        if (d.studio_preferences?.[0]) {
          await supabase.from('studio_preferences').insert(cleanSingle(d.studio_preferences[0]));
        }
        if (d.studio_wallets?.[0]) {
          await supabase.from('studio_wallets').insert(cleanSingle(d.studio_wallets[0]));
        }

        // Array tables — batch insert (chunks 50 untuk menghindari payload limit)
        const batchInsert = async (table: string, rows: any[]) => {
          if (!rows || rows.length === 0) return;
          const chunkSize = 50;
          for (let i = 0; i < rows.length; i += chunkSize) {
            const chunk = rows.slice(i, i + chunkSize);
            const { error } = await supabase.from(table).insert(chunk);
            if (error) console.warn(`[Restore Warning] ${table}:`, error.message);
          }
        };

        await batchInsert('kapsters', clean(d.kapsters || []));
        await batchInsert('studio_services', clean(d.studio_services || []));
        await batchInsert('products_store', clean(d.products_store || []));
        await batchInsert('studio_collections', clean(d.studio_collections || []));
        await batchInsert('studio_academy', clean(d.studio_academy || []));
        await batchInsert('studio_members', clean(d.studio_members || []));
        await batchInsert('product_addons', clean(d.product_addons || []));
        await batchInsert('raw_materials', clean(d.raw_materials || []));
        await batchInsert('hq_operational_expenses', clean(d.hq_operational_expenses || []));
        await batchInsert('kapster_attendance', clean(d.kapster_attendance || []));
        await batchInsert('industrial_reservations', clean(d.industrial_reservations || []));

        // Product recipes — perlu pemetaan product_id baru (insert tanpa ID lama)
        if (d.product_recipes && d.product_recipes.length > 0) {
          await batchInsert('product_recipes', clean(d.product_recipes));
        }

        alert(`✅ RESTORE BERHASIL!\n\nSeluruh data dari backup "${studioName}" telah dipulihkan ke bisnis "${slug}".\n\nHalaman akan dimuat ulang...`);
        loadAll();
      } catch (e: any) {
        alert('❌ RESTORE GAGAL: ' + e.message);
        console.error('[Restore Error]', e);
      } finally {
        setIsRestoring(false);
      }
    };
    reader.readAsText(file);
  };

  const uploadFile = async (e: React.ChangeEvent<HTMLInputElement>, id: string | null, table: string, field: string, index: number | null = null) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setLoading(true);
    
    try {
      // ✅ OPTIMASI STORAGE: Kompres gambar umum sebelum diupload
      const compressedFile = await compressImage(file, 1000, 1000, 0.75);
      const safeSlug = params.slug.toLowerCase().replace(/[^a-z0-9-]/g, "");
      const cleanFileName = compressedFile.name.replace(/\s+/g, "_").replace(/[^a-zA-Z0-9_.]/g, "");
      // Mengamankan path upload dengan UUID berbasis timestamp
      const path = `${safeSlug}/${Date.now()}_${Math.random().toString(36).substring(7)}_${cleanFileName}`;

      const { error: uploadError } = await supabase.storage.from("portofolio").upload(path, compressedFile);
      if (uploadError) throw uploadError;

      const { data: url } = supabase.storage.from("portofolio").getPublicUrl(path);
      const publicUrl = url.publicUrl;

      if (field === "portfolio_media" && index !== null) {
        // Portfolio media: append ke array bestehend
        updateArr("kapsters", index, "portfolio_media", [...(data.kapsters[index].portfolio_media || []), publicUrl]);
        // Langsung persist ke DB jika ada id
        if (id) {
          const currentPortfolio = [...(data.kapsters[index].portfolio_media || []), publicUrl];
          await supabase.from("kapsters").update({ portfolio_media: currentPortfolio }).eq("id", id);
        }
      } else if (table === "prefs") {
        // ✅ FIX: Langsung persist ke DB agar tidak hilang saat halaman di-refresh
        setData((prev) => ({ ...prev, prefs: { ...prev.prefs, [field]: publicUrl } }));
        const { error: dbErr } = await supabase
          .from("studio_preferences")
          .upsert({ business_slug: params.slug, [field]: publicUrl }, { onConflict: "business_slug" });
        if (dbErr) {
          alert(`[PERINGATAN] Gambar terupload ke storage, namun GAGAL tersimpan ke database: ${dbErr.message}\nTekan SIMPAN SEMUA untuk mencoba lagi.`);
        }
      } else if (table === "studio_wallets") {
        // ✅ FIX: Langsung persist ke DB agar tidak hilang saat halaman di-refresh
        setData((prev) => ({ ...prev, wallet: { ...prev.wallet, [field]: publicUrl } }));
        const { error: dbErr } = await supabase
          .from("studio_wallets")
          .upsert({ business_slug: params.slug, [field]: publicUrl }, { onConflict: "business_slug" });
        if (dbErr) {
          alert(`[PERINGATAN] QR terupload ke storage, namun GAGAL tersimpan ke database: ${dbErr.message}\nTekan SIMPAN SEMUA untuk mencoba lagi.`);
        }
      } else if (table === "studio_collections" && index !== null) {
        // ✅ FIX: Update state + langsung persist ke DB via id
        updateArr("collections", index, field, publicUrl);
        if (id) {
          const { error: dbErr } = await supabase.from("studio_collections").update({ [field]: publicUrl }).eq("id", id);
          if (dbErr) alert(`[PERINGATAN] Gambar koleksi terupload namun gagal disimpan: ${dbErr.message}`);
        }
      } else if (table === "studio_academy" && index !== null) {
        // ✅ FIX: Update state + langsung persist ke DB via id
        updateArr("academy", index, field, publicUrl);
        if (id) {
          const { error: dbErr } = await supabase.from("studio_academy").update({ [field]: publicUrl }).eq("id", id);
          if (dbErr) alert(`[PERINGATAN] Gambar akademi terupload namun gagal disimpan: ${dbErr.message}`);
        }
      } else if (index !== null) {
        if (table === "kapsters") {
          // ✅ FIX: Update state + LANGSUNG simpan profile_pic ke DB — bukan menunggu SIMPAN SEMUA
          updateArr("kapsters", index, field, publicUrl);
          if (id) {
            const { error: dbErr } = await supabase.from("kapsters").update({ [field]: publicUrl }).eq("id", id);
            if (dbErr) {
              alert(`[PERINGATAN] Foto kapster terupload ke storage, namun GAGAL tersimpan ke database: ${dbErr.message}\nTekan SIMPAN SEMUA untuk mencoba lagi.`);
            }
          }
        }
        if (table === "products_store") {
          // ✅ FIX: Update state + LANGSUNG simpan image_url ke DB — bukan menunggu SIMPAN SEMUA
          updateArr("products", index, field, publicUrl);
          if (id) {
            const { error: dbErr } = await supabase.from("products_store").update({ [field]: publicUrl }).eq("id", id);
            if (dbErr) {
              alert(`[PERINGATAN] Foto produk terupload ke storage, namun GAGAL tersimpan ke database: ${dbErr.message}\nTekan SIMPAN SEMUA untuk mencoba lagi.`);
            }
          }
        }
      }
    } catch (err: any) {
      alert("[GAGAL] UPLOAD GAMBAR DITOLAK: " + err.message);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // ✅ HAPUS GAMBAR/FILE: Langsung clear dari state + DB secara instan
  const deleteFile = async (table: string, field: string, id: string | null, stateSection: string, index: number | null = null) => {
    if (!confirm(`Hapus ${field.replace(/_/g, ' ')} ini dari database?`)) return;
    setLoading(true);
    try {
      if (table === 'studio_preferences') {
        setData((prev) => ({ ...prev, prefs: { ...prev.prefs, [field]: null } }));
        await supabase.from('studio_preferences').upsert({ business_slug: params.slug, [field]: null }, { onConflict: 'business_slug' });
      } else if (table === 'studio_wallets') {
        setData((prev) => ({ ...prev, wallet: { ...prev.wallet, [field]: null } }));
        await supabase.from('studio_wallets').upsert({ business_slug: params.slug, [field]: null }, { onConflict: 'business_slug' });
      } else if (id) {
        if (table === 'kapsters' && index !== null) updateArr('kapsters', index, field, null);
        if (table === 'products_store' && index !== null) updateArr('products', index, field, null);
        if (table === 'studio_academy' && index !== null) updateArr('academy', index, field, null);
        if (table === 'studio_collections' && index !== null) updateArr('collections', index, field, null);
        const { error } = await supabase.from(table).update({ [field]: null }).eq('id', id);
        if (error) throw error;
      }
    } catch (err: any) {
      alert('[GAGAL] Hapus file: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleManualProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setManualUploading(true);
    try {
      // ✅ OPTIMASI STORAGE: Kompres struk bukti pembayaran manual sebelum upload
      const compressedFile = await compressProofImage(file);
      const safeSlug = params.slug.toLowerCase().replace(/[^a-z0-9-]/g, "");
      const cleanFileName = compressedFile.name.replace(/\s+/g, "_").replace(/[^a-zA-Z0-9_.]/g, "");
      const path = `${safeSlug}/proofs/${Date.now()}_${cleanFileName}`;

      const { error: uploadError } = await supabase.storage.from("portofolio").upload(path, compressedFile);
      if (uploadError) throw uploadError;

      const { data: url } = supabase.storage.from("portofolio").getPublicUrl(path);
      setManualForm({ ...manualForm, proof_url: url.publicUrl });
    } catch (err) {
      alert("GAGAL UPLOAD BUKTI TRANSFER");
    } finally {
      setManualUploading(false);
    }
  };

  const handleDeleteBooking = async (id: string) => {
    const passInput = prompt(
      "OTORITAS DIBUTUHKAN\nMasukkan Sandi Founder atau Reprint untuk menghapus Data Finance:"
    );
    const st = data.settings;
    if (passInput === st?.founder_password || passInput === st?.reprint_password) {
      if (window.confirm("Yakin hapus permanen data ini dari Finance? Transaksi tidak dapat dikembalikan.")) {
        // ⚠️ RLS Database WAJIB diaktifkan agar hacker tidak bisa bypass UI ini
        await supabase.from("industrial_reservations").delete().eq("id", id);
        loadAll();
        alert("[SUKSES] Transaksi berhasil dihapus (Void).");
      }
    } else {
      alert("[GAGAL] AKSES DITOLAK! Sandi salah.");
    }
  };

  const handleDeleteAllFinance = async () => {
    const passInput = prompt(
      "OTORITAS TERTINGGI DIBUTUHKAN\nMasukkan Sandi Founder untuk MENGHAPUS SEMUA DATA FINANCE secara permanen:"
    );
    const st = data.settings;
    if (passInput === st?.founder_password) {
      const confirm2 = prompt("PERINGATAN! Ketik 'HAPUS SEMUA' (Tanpa Tanda Kutip) untuk konfirmasi akhir penghapusan:");
      if (confirm2 === "HAPUS SEMUA") {
        setIsProcessing(true);
        try {
          await supabase.from("industrial_reservations").delete().eq("business_slug", params.slug);
          alert("[SUKSES] Seluruh data Finance (Histori Booking) berhasil di-reset bersih.");
          loadAll();
        } catch (e: any) {
          alert("Gagal menghapus: " + e.message);
        } finally {
          setIsProcessing(false);
        }
      } else {
        alert("Aksi dibatalkan karena konfirmasi salah.");
      }
    } else {
      alert("[GAGAL] AKSES DITOLAK! Sandi salah.");
    }
  };

  const submitManualBooking = async () => {
    if (!manualForm.name || !manualForm.date || !manualForm.time || !manualForm.kapster_id || !manualForm.service_name) {
      return alert("Lengkapi semua data manual!");
    }
    
    setIsProcessing(true);

    const now = new Date();
    const invoiceId = `INV${now.getFullYear().toString().slice(-2)}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2,"0")}-${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}`;

    const payload = {
      business_slug: params.slug,
      customer_name: `${manualForm.name} [MANUAL WA]`,
      customer_whatsapp: manualForm.wa || invoiceId,
      service_name: manualForm.service_name,
      kapster_id: manualForm.kapster_id,
      booking_date: manualForm.date,
      booking_time: manualForm.time + ":00",
      payment_method: "TUNAI/TRANSFER MANUAL",
      total_price: manualForm.price,
      proof_url: manualForm.proof_url,
    };

    try {
      await supabase.from("industrial_reservations").insert([payload]);
      
      alert("[SUKSES] Booking Manual Berhasil Disimpan!");
      setShowManualModal(false);
      
      setManualForm({
        name: "",
        wa: "",
        date: "",
        time: "",
        kapster_id: "",
        service_name: "",
        price: 0,
        proof_url: null,
      });
      loadAll();
      
    } catch (e: any) {
      alert("Gagal Input Manual: " + e.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const submitNewMember = async () => {
    if (!memberForm.name || !memberForm.phone) return alert("Nama dan Nomor Handphone Wajib Diisi!");
    
    setIsProcessing(true);
    
    const now = new Date();
    const uniqueCode = Math.floor(1000 + Math.random() * 9000);
    const memberIdGen = `MBR-${String(now.getMonth() + 1).padStart(2,"0")}${String(now.getFullYear()).slice(-2)}-${uniqueCode}`;

    const expDate = new Date();
    expDate.setFullYear(expDate.getFullYear() + 1);

    const payload = {
      business_slug: params.slug,
      member_id: memberIdGen,
      name: memberForm.name.toUpperCase(),
      phone: memberForm.phone,
      balance: 0,
      stars: 0,
      expiry_date: expDate.toISOString().split("T")[0],
    };

    try {
      await supabase.from("studio_members").insert([payload]);
      alert(`[SUKSES] Member Baru Berhasil Dibuat!\nID: ${memberIdGen}`);
      setShowMemberModal(false);
      setMemberForm({ name: "", phone: "" });
      loadAll();
    } catch (e: any) {
      alert("Gagal Buat Member: " + e.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const executeTopUp = async () => {
    if (!topUpModal || !topUpAmount || isNaN(Number(topUpAmount)) || Number(topUpAmount) <= 0) return alert("Nominal Top-Up Tidak Valid!");
    
    setIsProcessing(true);
    const newBalance = topUpModal.balance + Number(topUpAmount);
    
    const extDate = new Date();
    extDate.setFullYear(extDate.getFullYear() + 1);

    const now = new Date();
    const tDate = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
    const tTime = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}:00`;

    try {
      // 1. Update saldo & perpanjang expiry member
      const { error: updateErr } = await supabase
        .from("studio_members")
        .update({
          balance: newBalance,
          expiry_date: extDate.toISOString().split("T")[0],
        })
        .eq("id", topUpModal.id);
      if (updateErr) throw updateErr;

      // 2. Catat ke industrial_reservations agar sinkron dengan Finance & CRM
      const { error: insertErr } = await supabase.from("industrial_reservations").insert([{
        business_slug: params.slug,
        customer_name: `${topUpModal.name || 'Member'} [MBR]`,
        customer_whatsapp: topUpModal.phone || topUpModal.member_id,
        service_name: `[TOP UP SALDO] ${topUpModal.member_id} (+Rp ${Number(topUpAmount).toLocaleString()})`,
        kapster_id: null,
        booking_date: tDate,
        booking_time: tTime,
        payment_method: 'TOP UP SALDO ADMIN',
        total_price: Number(topUpAmount),
        proof_url: null
      }]);
      if (insertErr) throw insertErr;
        
      alert(`[SUKSES] TOP UP BERHASIL!\nSaldo Saat Ini: Rp ${newBalance.toLocaleString()}`);
      
      setTopUpModal(null);
      setTopUpAmount("");
      loadAll();
    } catch (e: any) {
      alert("Top Up Gagal: " + e.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const deleteMember = async (id: string) => {
    const p = prompt("Ketik kata 'HAPUS' untuk mengkonfirmasi penghapusan member (Saldo & Bintang akan hangus permanen):");
    if (p === "HAPUS") {
      await supabase.from("studio_members").delete().eq("id", id);
      alert("[SUKSES] Member Berhasil Dihapus.");
      loadAll();
    }
  };

  const formatCreatedAt = (dateString: string) => {
    if (!dateString) return "-";
    const d = new Date(dateString);
    return d.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatWA = (num: string) => {
    if (!num) return "";
    let clean = num.replace(/\D/g, "");
    return clean.startsWith("0") ? "62" + clean.substring(1) : clean;
  };

  const handleOmniAction = (menuKey: string, defaultAction: () => void) => {
    if (hiddenMenus.includes(menuKey)) return;
    if (lockedMenus.includes(menuKey)) {
      setPinModalForMenu({ key: menuKey, action: defaultAction });
      setInputMenuPin("");
      return;
    }
    defaultAction();
  };

  const handleTabClick = (clickedTab: string) => {
    handleOmniAction(clickedTab.toLowerCase(), () => setTab(clickedTab.toLowerCase()));
  };

  const verifyMenuPin = () => {
    if (inputMenuPin === unlockPin) {
      if (pinModalForMenu?.action) pinModalForMenu.action();
      setPinModalForMenu(null);
      setInputMenuPin("");
    } else {
      alert("PIN SALAH! Akses ditolak.");
      setInputMenuPin("");
    }
  };

  // ==============================================================================
  // ⚡ MEMOIZED CALCULATIONS (OPTIMASI PERFORMA TINGKAT TINGGI)
  // ==============================================================================
  // ==============================================================================
  // 📊 EXPORT ENGINE: EXCEL & PDF (STEP 1 — ZERO IMPACT ON EXISTING)
  // ==============================================================================
  const handleExportExcel = async () => {
    const XLSX = await import('xlsx');
    const studioName = data.settings?.studio_name || params.slug;
    const dateLabel = filterStartDate && filterEndDate ? `${filterStartDate}_sd_${filterEndDate}` : 'semua_data';
    
    const rows = filteredFinances.map((f, i) => {
      const kap = data.kapsters.find(k => k.id === f.kapster_id);
      const cleanName = (f.customer_name || '').replace(/\[.*?\]/g, '').trim();
      let komisi = 0;
      if (f.kapster_id && kap) {
        const discType = f.discount_type;
        const discPct = f.discount_pct || 0;
        const basePriceForComm = discType === 'KAPSTER' ? (f.total_price || 0) : (f.original_price || f.total_price || 0);
        // ✅ TIP 100%: Transaksi [TIP] 100% milik barber penerima
        if ((f.service_name || '').startsWith('[TIP]')) {
          komisi = f.total_price || 0;
        } else if (kap.service_commissions?.[f.service_name]) {
          const flatComm = parseInt(kap.service_commissions[f.service_name] as string) || 0;
          if (discType === 'KAPSTER') {
            komisi = flatComm * (1 - discPct / 100);
          } else {
            komisi = flatComm;
          }
        } else {
          const rate = kap.commission_rate || 50;
          komisi = (basePriceForComm * rate) / 100;
        }
      }
      return {
        'No': i + 1,
        'Tgl Tercatat': formatCreatedAt(f.created_at),
        'Tgl Booking': `${f.booking_date || ''} ${(f.booking_time || '').substring(0, 5)}`,
        'Nama Customer': cleanName,
        'WhatsApp': f.customer_whatsapp || '-',
        'Kapster': kap?.name || 'Produk/Academy',
        'Layanan / Item': f.service_name || '-',
        'Metode Bayar': f.payment_method || '-',
        'Omset (Rp)': f.total_price || 0,
        'Komisi Kapster (Rp)': komisi,
        'Profit Bersih (Rp)': (f.total_price || 0) - komisi,
      };
    });

    // Tambah baris total
    rows.push({ 'No': '' as any, 'Tgl Tercatat': '', 'Tgl Booking': '', 'Nama Customer': '─────────────────', 'WhatsApp': '', 'Kapster': '', 'Layanan / Item': '', 'Metode Bayar': 'TOTAL:', 'Omset (Rp)': totalKotor, 'Komisi Kapster (Rp)': totalKomisi, 'Profit Bersih (Rp)': omsetBersih });

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Laporan Keuangan');
    XLSX.writeFile(wb, `Laporan_${studioName}_${dateLabel}.xlsx`);
  };

  const handleExportPDF = async () => {
    const { default: jsPDF } = await import('jspdf');
    const studioName = data.settings?.studio_name || params.slug;
    const dateLabel = filterStartDate && filterEndDate ? `${filterStartDate} s/d ${filterEndDate}` : 'Semua Data';
    
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    
    // Header
    doc.setFillColor(0, 0, 0);
    doc.rect(0, 0, 297, 30, 'F');
    doc.setFontSize(18);
    doc.setTextColor(255, 215, 0);
    doc.setFont('helvetica', 'bold');
    doc.text(`LAPORAN KEUANGAN — ${studioName.toUpperCase()}`, 15, 12);
    doc.setFontSize(10);
    doc.setTextColor(180, 180, 180);
    doc.text(`Periode: ${dateLabel}`, 15, 20);
    doc.text(`Dicetak: ${new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`, 15, 26);

    // Summary Box
    let y = 38;
    doc.setFontSize(9);
    doc.setTextColor(0, 255, 136);
    doc.setFont('helvetica', 'bold');
    doc.text(`OMSET KOTOR: Rp ${totalKotor.toLocaleString('id-ID')}`, 15, y);
    doc.setTextColor(255, 68, 68);
    doc.text(`KOMISI KAPSTER: Rp ${totalKomisi.toLocaleString('id-ID')}`, 85, y);
    doc.setTextColor(0, 200, 255);
    doc.text(`PROFIT BERSIH: Rp ${omsetBersih.toLocaleString('id-ID')}`, 165, y);
    y += 10;

    // Table Header
    doc.setFillColor(20, 20, 20);
    doc.rect(10, y - 5, 277, 8, 'F');
    doc.setTextColor(255, 215, 0);
    doc.setFontSize(8);
    const headers = ['No', 'Tanggal', 'Customer', 'WA', 'Kapster', 'Layanan', 'Metode', 'Omset (Rp)'];
    const colX = [12, 22, 50, 100, 135, 163, 210, 245];
    headers.forEach((h, i) => doc.text(h, colX[i], y));
    y += 8;

    // Table Rows
    filteredFinances.forEach((f, i) => {
      if (y > 185) { doc.addPage(); y = 20; }
      const kap = data.kapsters.find(k => k.id === f.kapster_id);
      const cleanName = (f.customer_name || '').replace(/\[.*?\]/g, '').trim().substring(0, 18);
      const row = [
        String(i + 1),
        `${f.booking_date || ''} ${(f.booking_time || '').substring(0, 5)}`,
        cleanName,
        (f.customer_whatsapp || '-').substring(0, 15),
        (kap?.name || 'Produk').substring(0, 14),
        (f.service_name || '-').substring(0, 22),
        (f.payment_method || '-').substring(0, 12),
        `${(f.total_price || 0).toLocaleString('id-ID')}`,
      ];
      doc.setTextColor(i % 2 === 0 ? 220 : 180, i % 2 === 0 ? 220 : 180, i % 2 === 0 ? 220 : 180);
      if (i % 2 === 0) { doc.setFillColor(25, 25, 25); doc.rect(10, y - 4, 277, 6, 'F'); }
      doc.setFontSize(7.5);
      row.forEach((cell, ci) => doc.text(String(cell), colX[ci], y));
      y += 7;
    });

    // Footer
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text('Dokumen ini digenerate otomatis oleh sistem Enterprise Studio Platform.', 15, 200);

    doc.save(`Laporan_${studioName}_${dateLabel.replace(/\s/g,'_')}.pdf`);
  };

  // ✅ STEP 7: EXPORT PAYSLIP
  const handleExportPayslipPDF = async (kapsterId: string) => {
    const { default: jsPDF } = await import('jspdf');
    const kapster = data.kapsters.find(k => k.id === kapsterId);
    if (!kapster) return;
    const stats = kapsterStats[kapsterId];
    if (!stats) return;

    const studioName = data.settings?.studio_name || params.slug;
    const dateLabel = filterStartDate && filterEndDate ? `${filterStartDate} s/d ${filterEndDate}` : 'Semua Data';
    
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a5' });
    doc.setFillColor(5, 5, 5);
    doc.rect(0, 0, 148, 210, 'F');
    
    doc.setTextColor(255, 215, 0);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(studioName.toUpperCase(), 10, 20);
    
    doc.setTextColor(200, 200, 200);
    doc.setFontSize(10);
    doc.text('SLIP GAJI KAPSTER (PAYROLL STATEMENT)', 10, 28);
    
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text(`Periode: ${dateLabel}`, 10, 34);
    doc.text(`Tanggal Cetak: ${new Date().toLocaleString('id-ID')}`, 10, 39);

    doc.setDrawColor(50, 50, 50);
    doc.line(10, 43, 138, 43);

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.text(`Nama Kapster : ${kapster.name}`, 10, 52);
    doc.text(`Total Transaksi : ${stats.trxCount} layanan`, 10, 58);
    doc.text(`Rate Komisi  : ${kapster.commission_rate || 50}%`, 10, 64);

    doc.line(10, 70, 138, 70);

    const grossSalary = stats.salary;
    const kasbon = kapster.kasbon_balance || 0;
    const netSalary = grossSalary - kasbon;

    doc.setFontSize(10);
    doc.text('PENDAPATAN:', 10, 80);
    doc.setFontSize(12);
    doc.setTextColor(0, 255, 136); // Green
    doc.text(`Total Komisi (Kotor) : Rp ${grossSalary.toLocaleString('id-ID')}`, 10, 87);

    if (kasbon > 0) {
      doc.setFontSize(10);
      doc.setTextColor(200, 200, 200);
      doc.text('POTONGAN:', 10, 97);
      doc.setFontSize(12);
      doc.setTextColor(255, 68, 68); // Red
      doc.text(`Kasbon / Cicilan     : - Rp ${kasbon.toLocaleString('id-ID')}`, 10, 104);
    }

    doc.setDrawColor(255, 215, 0);
    doc.line(10, 112, 138, 112);

    doc.setFontSize(14);
    doc.setTextColor(255, 215, 0);
    doc.setFont('helvetica', 'bold');
    doc.text(`TOTAL TAKE HOME PAY : Rp ${netSalary.toLocaleString('id-ID')}`, 10, 122);

    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.setFont('helvetica', 'normal');
    doc.text('Dokumen ini sah dan diterbitkan otomatis oleh sistem Enterprise Studio.', 10, 190);

    doc.save(`Payslip_${kapster.name.replace(/\s/g,'_')}_${dateLabel.replace(/\s/g,'_')}.pdf`);
  };

  const filteredFinances = useMemo(() => {
    return data.finances.filter((f) => {
      if (!f.booking_date) return false;
      const bookingDate = new Date(f.booking_date);
      if (filterStartDate && filterEndDate) {
        const start = new Date(filterStartDate);
        const end = new Date(filterEndDate);
        return bookingDate >= start && bookingDate <= end;
      }
      return true;
    });
  }, [data.finances, filterStartDate, filterEndDate]);

  const { totalKotor, totalKomisi, totalModalProduk, kapsterStats, omsetBersih } = useMemo(() => {
    let tKotor = 0;
    let tKomisi = 0;
    let tModal = 0;
    let stats: Record<string, { name: string; salary: number; trxCount: number }> = {};
    
    data.kapsters.forEach((k) => (stats[k.id] = { name: k.name, salary: 0, trxCount: 0 }));

    filteredFinances.forEach((f) => {
      const price = f.total_price || 0;
      tKotor += price;
      if (f.kapster_id) {
        const kap = data.kapsters.find((k) => k.id === f.kapster_id);
        let nominalKomisi = 0;
        const discType = f.discount_type;
        const discPct = f.discount_pct || 0;
        const basePriceForComm = discType === 'KAPSTER' ? (f.total_price || 0) : (f.original_price || f.total_price || 0);
        // ✅ TIP 100%: Transaksi [TIP] 100% milik barber penerima
        if ((f.service_name || '').startsWith('[TIP]')) {
          nominalKomisi = price;
        } else if (kap?.service_commissions && kap.service_commissions[f.service_name]) {
          const flatComm = parseInt(kap.service_commissions[f.service_name] as string) || 0;
          if (discType === 'KAPSTER') {
            nominalKomisi = flatComm * (1 - discPct / 100);
          } else {
            nominalKomisi = flatComm;
          }
        } else {
          const rate = kap?.commission_rate || 50;
          nominalKomisi = (basePriceForComm * rate) / 100;
        }
        tKomisi += nominalKomisi;
        if (stats[f.kapster_id]) {
          stats[f.kapster_id].salary += nominalKomisi;
          stats[f.kapster_id].trxCount += 1;
        }
      } else {
        const prodName = (f.service_name || "").replace("[PRODUK] ", "").replace("[ACADEMY] ", "");
        const productInfo = data.products.find((p) => p.name === prodName);
        if (productInfo && productInfo.base_price) {
            tModal += productInfo.base_price;
        }
      }
    });

    return { totalKotor: tKotor, totalKomisi: tKomisi, totalModalProduk: tModal, kapsterStats: stats, omsetBersih: tKotor - tKomisi - tModal };
  }, [filteredFinances, data.kapsters, data.products]);

  // ✅ INVENTORY OVERHAUL: Critical stock badge counter
  const criticalStockCount = useMemo(() => {
    const prodCritical = data.products.filter(p =>
      !p.has_variants && p.stock_qty !== undefined && p.stock_qty !== null &&
      (p.stock_qty ?? 999) <= (p.low_stock_threshold || 5)
    ).length;
    const rawCritical = data.rawMaterials.filter(rm =>
      (rm.low_stock_threshold || 0) > 0 && rm.stock_qty <= (rm.low_stock_threshold || 0)
    ).length;
    return prodCritical + rawCritical;
  }, [data.products, data.rawMaterials]);

  // ✅ INVENTORY OVERHAUL: Filtered audit logs
  const filteredAuditLogs = useMemo(() => {
    return data.auditLogs.filter(log => {
      if (auditFilter.itemType !== 'ALL' && log.item_type !== auditFilter.itemType) return false;
      if (auditFilter.reasonCode !== 'ALL' && log.reason_code !== auditFilter.reasonCode) return false;
      if (auditFilter.dateFrom && log.created_at.substring(0, 10) < auditFilter.dateFrom) return false;
      if (auditFilter.dateTo && log.created_at.substring(0, 10) > auditFilter.dateTo) return false;
      if (auditFilter.searchText) {
        const q = auditFilter.searchText.toLowerCase();
        if (!log.item_name.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [data.auditLogs, auditFilter]);


  // ==============================================================================
  // ⚡ CRM ANALYTICS ENGINE
  // ==============================================================================
  const crmData = useMemo(() => {
    let customerMap: Record<string, any> = {};

    data.finances.forEach(f => {
      if (!f.customer_name) return;
      // Normalisasi nama (hapus tag POS, MANUAL WA, MBR, dsb untuk grouping akurat)
      let rawName = f.customer_name.replace(/\[.*?\]/g, '').trim().toUpperCase();
      // Skip jika ini bukan transaksi customer riil
      if (!rawName || rawName === 'MODAL AWAL' || f.payment_method === 'MODAL AWAL TIL' || f.payment_method === 'TOP UP MEMBER') return;

      // MUTLAK: Gunakan WhatsApp sebagai Identifier Unik jika tersedia agar nama pasaran (misal: "BUDI") tidak tergabung.
      let cleanWa = f.customer_whatsapp ? f.customer_whatsapp.replace(/\D/g, '') : '';
      let uniqueKey = cleanWa ? `WA_${cleanWa}` : `NAME_${rawName}`;

      if (!customerMap[uniqueKey]) {
        customerMap[uniqueKey] = {
          name: rawName,
          whatsapp: f.customer_whatsapp || '',
          isMember: f.customer_name.includes('[MBR]'),
          total_visits: 0,
          total_spending: 0,
          history: [],
          kapsterCount: {} as Record<string, number>,
          serviceCount: {} as Record<string, number>,
        };
      }

      customerMap[uniqueKey].total_visits += 1;
      customerMap[uniqueKey].total_spending += (f.total_price || 0);
      customerMap[uniqueKey].history.push(f);

      if (f.kapster_id) {
        customerMap[uniqueKey].kapsterCount[f.kapster_id] = (customerMap[uniqueKey].kapsterCount[f.kapster_id] || 0) + 1;
      }
      if (f.service_name) {
        customerMap[uniqueKey].serviceCount[f.service_name] = (customerMap[uniqueKey].serviceCount[f.service_name] || 0) + 1;
      }
    });

    let result = Object.values(customerMap).map(c => {
      // Find favorite kapster
      let favKapId = Object.keys(c.kapsterCount).reduce((a, b) => c.kapsterCount[a] > c.kapsterCount[b] ? a : b, '');
      let favKapster = data.kapsters.find(k => k.id === favKapId)?.name || '-';
      
      // Find favorite service
      let favService = Object.keys(c.serviceCount).reduce((a, b) => c.serviceCount[a] > c.serviceCount[b] ? a : b, '') || '-';
      
      // Sort history latest first
      c.history.sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      
      return {
        ...c,
        favorite_kapster: favKapster,
        favorite_service: favService,
        last_visit: c.history.length > 0 ? c.history[0].booking_date : '-'
      };
    });

    if (crmSearch) {
      const q = crmSearch.toLowerCase();
      result = result.filter(c => c.name.toLowerCase().includes(q) || c.whatsapp.includes(q));
    }

    if (crmSort === 'visits') result.sort((a, b) => b.total_visits - a.total_visits);
    else if (crmSort === 'spending') result.sort((a, b) => b.total_spending - a.total_spending);
    else if (crmSort === 'latest') result.sort((a, b) => new Date(b.last_visit).getTime() - new Date(a.last_visit).getTime());

    return result;
  }, [data.finances, data.kapsters, crmSearch, crmSort]);


  const handleApproveRequest = async (req: any) => {
    if (!confirm("Approve pengajuan ini dan sinkronkan ke absensi?")) return;
    setIsProcessing(true);
    try {
      if (req.request_type === "IN" || req.request_type === "SINGLE_PUNCH") {
        // Cek apakah sudah ada check-in di tanggal ini
        const { data: existing } = await supabase.from("kapster_attendance").select("*").eq("kapster_id", req.kapster_id).eq("tanggal", req.shift_date).maybeSingle();
        
        if (existing) {
          await supabase.from("kapster_attendance").update({ waktu_in: req.actual_time, status_lokasi_in: "APPROVED_BY_ADMIN" }).eq("id", existing.id);
        } else {
          await supabase.from("kapster_attendance").insert([{
            kapster_id: req.kapster_id,
            business_slug: params.slug,
            tanggal: req.shift_date,
            waktu_in: req.actual_time,
            waktu_out: req.request_type === "SINGLE_PUNCH" ? req.actual_time : null,
            status_lokasi_in: "APPROVED_BY_ADMIN",
            status_lokasi_out: req.request_type === "SINGLE_PUNCH" ? "APPROVED_BY_ADMIN" : null
          }]);
        }
      } else if (req.request_type === "OUT") {
        const { data: att } = await supabase.from("kapster_attendance")
          .select("*")
          .eq("kapster_id", req.kapster_id)
          .eq("tanggal", req.shift_date)
          .maybeSingle();
        
        if (att) {
          await supabase.from("kapster_attendance").update({
            waktu_out: req.actual_time,
            status_lokasi_out: "APPROVED_BY_ADMIN"
          }).eq("id", att.id);
        } else {
           alert("Peringatan: Data Check-In tidak ditemukan. Membuat log baru hanya dengan Check-Out.");
           await supabase.from("kapster_attendance").insert([{
            kapster_id: req.kapster_id,
            business_slug: params.slug,
            tanggal: req.shift_date,
            waktu_in: "00:00",
            waktu_out: req.actual_time,
            status_lokasi_in: "MISSING",
            status_lokasi_out: "APPROVED_BY_ADMIN"
          }]);
        }
      } else if (req.request_type === "OFF_DAY") {
        const targetKapster = data.kapsters.find(k => k.id === req.kapster_id);
        if (targetKapster) {
          const currentOffDays = safeArray(targetKapster.off_days);
          if (!currentOffDays.includes(req.shift_date)) {
            const newOffDays = [...currentOffDays, req.shift_date];
            await supabase.from("kapsters").update({ off_days: newOffDays }).eq("id", targetKapster.id);
            // State local akan diupdate setelah await di bawah
            setData(prev => {
              const updatedKapsters = prev.kapsters.map(k => k.id === targetKapster.id ? { ...k, off_days: newOffDays } : k);
              return { ...prev, kapsters: updatedKapsters };
            });
          }
        }
      }

      await supabase.from("kapster_attendance_requests").update({ status: "APPROVED" }).eq("id", req.id);
      
      const newData = data.attendanceRequests.filter((r) => r.id !== req.id);
      setData({ ...data, attendanceRequests: newData });
      alert("Pengajuan berhasil di-Approve & disinkronisasi!");
    } catch (e: any) {
      alert("Gagal Approve: " + e.message);
    }
    setIsProcessing(false);
  };

  const handleRejectRequest = async (id: string) => {
    if (!confirm("Tolak pengajuan ini?")) return;
    setIsProcessing(true);
    try {
      await supabase.from("kapster_attendance_requests").update({ status: "REJECTED" }).eq("id", id);
      const newData = data.attendanceRequests.filter((r) => r.id !== id);
      setData({ ...data, attendanceRequests: newData });
    } catch (e: any) {
      alert("Gagal Reject: " + e.message);
    }
    setIsProcessing(false);
    setIsProcessing(false);
  };

  const handleOpnameSubmit = async () => {
    if (!opnameModal) return;
    
    // Parse quantity
    let qty = parseInt(opnameForm.adjustmentQty);
    if (isNaN(qty) || qty <= 0) return alert("Masukkan jumlah qty yang valid (angka positif)");

    // RESTOCK & TRANSFER_IN = plus, semua lainnya = minus
    const plusCodes = ['RESTOCK', 'TRANSFER_IN'];
    if (!plusCodes.includes(opnameForm.reasonCode)) {
      qty = -Math.abs(qty);
    } else {
      qty = Math.abs(qty);
    }

    setIsProcessing(true);
    try {
      let currentStock = 0;
      let newStock = 0;
      const nowIso = new Date().toISOString();
      
      if (opnameModal.type === 'RAW_MATERIAL') {
        const item = data.rawMaterials.find(r => r.id === opnameModal.id);
        if (!item) throw new Error("Bahan baku tidak ditemukan");
        currentStock = item.stock_qty || 0;
        newStock = currentStock + qty;
        // ✅ VALIDASI: stok tidak boleh negatif
        if (newStock < 0) return (setIsProcessing(false), alert(`[DITOLAK] Stok tidak bisa negatif!\nStok saat ini: ${currentStock}, dikurangi: ${Math.abs(qty)}\nMaksimal pengurangan: ${currentStock}`));
        
        await supabase.from("raw_materials").update({ stock_qty: newStock, last_opname_at: nowIso }).eq("id", opnameModal.id);
        
        const nArr = [...data.rawMaterials];
        const idx = nArr.findIndex(x => x.id === opnameModal.id);
        if (idx >= 0) { nArr[idx].stock_qty = newStock; nArr[idx].last_opname_at = nowIso; setData({ ...data, rawMaterials: nArr }); }
      } 
      else if (opnameModal.type === 'PRODUCT') {
        const item = data.products.find(p => p.id === opnameModal.id);
        if (!item) throw new Error("Produk tidak ditemukan");
        currentStock = item.stock_qty || 0;
        newStock = currentStock + qty;
        // ✅ VALIDASI: stok tidak boleh negatif
        if (newStock < 0) return (setIsProcessing(false), alert(`[DITOLAK] Stok tidak bisa negatif!\nStok saat ini: ${currentStock}, dikurangi: ${Math.abs(qty)}\nMaksimal pengurangan: ${currentStock}`));
        
        await supabase.from("products_store").update({ stock_qty: newStock, last_opname_at: nowIso }).eq("id", opnameModal.id);
        
        const nArr = [...data.products];
        const idx = nArr.findIndex(x => x.id === opnameModal.id);
        if (idx >= 0) { nArr[idx].stock_qty = newStock; nArr[idx].last_opname_at = nowIso; setData({ ...data, products: nArr }); }
      }
      else if (opnameModal.type === 'VARIANT') {
        const item = data.products.find(p => p.id === opnameModal.product_id);
        if (!item) throw new Error("Produk varian tidak ditemukan");
        
        const variants = [...(item.variants_data || [])];
        const vIdx = variants.findIndex((v: any) => v.sku === opnameModal.sku);
        if (vIdx === -1) throw new Error("SKU Varian tidak ditemukan");
        
        currentStock = variants[vIdx].stock || 0;
        newStock = currentStock + qty;
        // ✅ VALIDASI: stok varian tidak boleh negatif
        if (newStock < 0) return (setIsProcessing(false), alert(`[DITOLAK] Stok varian tidak bisa negatif!\nStok saat ini: ${currentStock}`));
        
        variants[vIdx].stock = newStock;
        await supabase.from("products_store").update({ variants_data: variants, last_opname_at: nowIso }).eq("id", item.id);
        
        const nArr = [...data.products];
        const pIdx = nArr.findIndex(x => x.id === item.id);
        if (pIdx >= 0) { nArr[pIdx].variants_data = variants; setData({ ...data, products: nArr }); }
      }

      // 2. CREATE AUDIT LOG
      const auditPayload = {
        business_slug: params.slug,
        item_type: opnameModal.type,
        item_id: opnameModal.type === 'VARIANT' ? opnameModal.product_id : opnameModal.id,
        variant_sku: opnameModal.type === 'VARIANT' ? opnameModal.sku : null,
        item_name: opnameModal.name,
        previous_stock: currentStock,
        new_stock: newStock,
        adjustment_qty: qty,
        reason_code: opnameForm.reasonCode,
        notes: opnameForm.notes,
        reported_by: "ADMIN"
      };

      const { data: auditData, error: auditErr } = await supabase.from("inventory_audit_logs").insert([auditPayload]).select();
      if (auditErr) throw auditErr;

      if (auditData && auditData.length > 0) {
         setData(prev => ({ ...prev, auditLogs: [auditData[0], ...prev.auditLogs] }));
      }

      setOpnameModal(null);
      setOpnameForm({ adjustmentQty: "", reasonCode: "RESTOCK", notes: "" });
      alert(`[SUKSES] Opname stok berhasil!\nStok ${opnameModal.name}: ${currentStock} → ${newStock} (${qty > 0 ? '+' : ''}${qty})`);
    } catch (e: any) {
      alert("Gagal memproses opname: " + e.message);
    }
    setIsProcessing(false);
  };


  const exportRapiCSV = () => {
    // PROTEKSI CSV INJECTION DITERAPKAN DI SINI
    let csv = "TGL EKSEKUSI,TGL TRANSAKSI TERJADI,NAMA CUSTOMER,JENIS TRX / ITEM,NAMA KAPSTER,METODE BAYAR,TOTAL BAYAR (KOTOR),KOMISI KAPSTER (-),MODAL PRODUK (-),PROFIT BERSIH STUDIO\n";
    filteredFinances.forEach((f) => {
      const kap = data.kapsters.find((k) => k.id === f.kapster_id);
      const isProduct = !f.kapster_id;
      const total = f.total_price || 0;
      let komisiRp = 0;
      let hppModal = 0;
      
      if (isProduct) {
        const prodName = (f.service_name || "").replace("[PRODUK] ", "").replace("[ACADEMY] ", "");
        const productInfo = data.products.find((p) => p.name === prodName);
        hppModal = productInfo?.base_price || 0;
      } else {
        const discType = f.discount_type;
        const discPct = f.discount_pct || 0;
        const basePriceForComm = discType === 'KAPSTER' ? (f.total_price || 0) : (f.original_price || f.total_price || 0);
        // ✅ TIP 100%: Transaksi [TIP] 100% milik barber penerima
        if ((f.service_name || '').startsWith('[TIP]')) {
          komisiRp = total;
        } else if (kap?.service_commissions && kap.service_commissions[f.service_name]) {
          const flatComm = parseInt(kap.service_commissions[f.service_name] as string) || 0;
          if (discType === 'KAPSTER') {
            komisiRp = flatComm * (1 - discPct / 100);
          } else {
            komisiRp = flatComm;
          }
        } else {
          const komisiRate = kap?.commission_rate || 50;
          komisiRp = (basePriceForComm * komisiRate) / 100;
        }
      }
      const profitStudio = total - komisiRp - hppModal;
      
      csv += `${sanitizeCSV(f.booking_date + ' ' + f.booking_time)},${sanitizeCSV(formatCreatedAt(f.created_at))},${sanitizeCSV(f.customer_name)},${sanitizeCSV(f.service_name)},${isProduct ? '"STORE/ACADEMY"' : sanitizeCSV(kap?.name)},${sanitizeCSV(f.payment_method)},${total},${komisiRp},${hppModal},${profitStudio}\n`;
    });
    csv += `\n,,,TOTAL OMSET KOTOR:,,,,,${totalKotor}\n,,,TOTAL KOMISI KAPSTER:,,,,,${totalKomisi}\n,,,TOTAL MODAL PRODUK:,,,,,${totalModalProduk}\n,,,PROFIT BERSIH STUDIO:,,,,,${omsetBersih}\n`;
    
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `LAPORAN_FINANCE_${params.slug.toUpperCase()}.csv`;
    link.click();
  };

  const renderAdminUniversalCalendar = () => {
    if (!adminCalTarget) return null;
    return (
      <div className="modal-overlay" onClick={() => setAdminCalTarget(null)} style={{ zIndex: 99999 }}>
        <div
          className="lux-card"
          style={{ width: "100%", maxWidth: "400px", background: data.prefs?.bg_color || "#050505", border: `1px solid ${pColor}`, padding: "30px" }}
          onClick={(e) => e.stopPropagation()}
        >
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "20px" }}>
            <h2 style={{ color: pColor, margin: 0, fontSize: "16px", fontWeight: "900" }}>PILIH TANGGAL</h2>
            <X style={{ cursor: "pointer", color: tColor }} onClick={() => setAdminCalTarget(null)} />
          </div>

          <div style={{ background: cBg, padding: "15px", borderRadius: "20px", border: "1px solid rgba(255,255,255,0.1)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px" }}>
              <button onClick={(e) => { e.preventDefault(); if (calMonth === 0) { setCalMonth(11); setCalYear(calYear - 1); } else { setCalMonth(calMonth - 1); } }} style={{ background: "none", border: "none", color: tColor, fontSize: "18px", cursor: "pointer" }}>{"<"}</button>
              <b style={{ fontSize: "14px", color: tColor }}>{["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"][calMonth]} {calYear}</b>
              <button onClick={(e) => { e.preventDefault(); if (calMonth === 11) { setCalMonth(0); setCalYear(calYear + 1); } else { setCalMonth(calMonth + 1); } }} style={{ background: "none", border: "none", color: tColor, fontSize: "18px", cursor: "pointer" }}>{">"}</button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "5px" }}>
              {["M", "S", "S", "R", "K", "J", "S"].map((d) => (
                <div key={d} style={{ textAlign: "center", fontSize: "10px", color: stColor, marginBottom: "5px" }}>{d}</div>
              ))}
              {[...Array(new Date(calYear, calMonth, 1).getDay())].map((_, idx) => <div key={`b-${idx}`} />)}
              {[...Array(new Date(calYear, calMonth + 1, 0).getDate())].map((_, day) => {
                const d = day + 1;
                const fullDateStr = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

                let isSelected = false;
                if (adminCalTarget === "manualBook" && manualForm.date === fullDateStr) isSelected = true;
                if (adminCalTarget === "financeStart" && filterStartDate === fullDateStr) isSelected = true;
                if (adminCalTarget === "financeEnd" && filterEndDate === fullDateStr) isSelected = true;
                if (adminCalTarget === "specialDay" && data.prefs?.temp_special_date === fullDateStr) isSelected = true;

                return (
                  <button
                    key={d}
                    onClick={(e) => {
                      e.preventDefault();
                      if (adminCalTarget === "manualBook") setManualForm({ ...manualForm, date: fullDateStr, time: "" });
                      if (adminCalTarget === "financeStart") setFilterStartDate(fullDateStr);
                      if (adminCalTarget === "financeEnd") setFilterEndDate(fullDateStr);
                      if (adminCalTarget === "specialDay") setData({ ...data, prefs: { ...data.prefs, temp_special_date: fullDateStr } });
                      setAdminCalTarget(null);
                    }}
                    style={{
                      background: isSelected ? pColor : cBg,
                      color: isSelected ? "black" : tColor,
                      border: isSelected ? `2px solid ${tColor}` : "1px solid rgba(255,255,255,0.05)",
                      borderRadius: "10px",
                      padding: "10px 0",
                      fontSize: "12px",
                      fontWeight: "bold",
                      cursor: "pointer",
                    }}
                  >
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

  const pColor = data.prefs?.primary_color || "#FFD700";
  const cBg = data.prefs?.card_bg_color || "#111111";
  const tColor = data.prefs?.text_color || "#ffffff";
  const stColor = data.prefs?.subtext_color || "#888888";
  const pHeight = data.prefs?.portfolio_height || "550px";
  const bFont = data.prefs?.base_font_size || "14px";

  if (platformStatus === "SUSPENDED" || platformStatus === "MAINTENANCE" || platformStatus === "LOCKED_ROUTE") {
    return (
      <div style={{ background: "#050505", height: "100dvh", width: "100vw", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "20px", textAlign: "center" }}>
        {platformLottie ? (
          <iframe src={platformLottie.replace(".json", "")} style={{ width: "300px", height: "300px", border: "none", marginBottom: "20px", pointerEvents: "none" }}></iframe>
        ) : (
          <AlertTriangle size={80} color="#ff4444" style={{ marginBottom: "20px" }} />
        )}
        <h1 style={{ color: "#ff4444", textTransform: "uppercase", letterSpacing: "2px", marginBottom: "10px" }}>SYSTEM {platformStatus}</h1>
        <div style={{ background: "#111", padding: "20px", borderRadius: "15px", border: "1px solid #333", maxWidth: "400px", width: "100%", boxSizing: "border-box" }}>
          <p style={{ color: "white", fontSize: "14px", lineHeight: "1.6", margin: 0, whiteSpace: "pre-line" }}>{platformMsg}</p>
          {platformQr && (
            <div style={{ marginTop: "20px", borderTop: "1px dashed #333", paddingTop: "20px" }}>
              <p style={{ fontSize: "12px", color: "#FFD700", fontWeight: "bold", marginBottom: "10px" }}>SCAN UNTUK PEMBAYARAN:</p>
              <img src={platformQr} style={{ width: "100%", maxWidth: "250px", borderRadius: "10px", border: "2px solid #FFD700" }} />
            </div>
          )}
        </div>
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
          <input
            type="password"
            placeholder="Password / PIN Admin"
            value={inputPassword}
            onChange={(e) => setInputPassword(e.target.value)}
            style={{ width: "100%", padding: "15px", borderRadius: "15px", border: "1px solid #333", background: "#000", color: "white", marginBottom: "20px", textAlign: "center", outline: "none", boxSizing: "border-box" }}
          />
          <button onClick={handleLogin} style={{ width: "100%", padding: "15px", background: pColor, color: "black", border: "none", borderRadius: "15px", fontWeight: "bold", cursor: "pointer", boxSizing: "border-box" }}>
            BUKA DASHBOARD
          </button>
        </div>
      </div>
    );
  }
  // Removed early returns to support integrated Settings / UI Customizer sync.
  // Custom pages are rendered conditionally inside the main return block.

  return (
    <div style={{ background: data.prefs?.bg_color || "#050505", color: tColor, minHeight: "100vh", padding: "20px", paddingBottom: "100px", fontFamily: "sans-serif", fontSize: bFont }}>
      {renderAdminUniversalCalendar()}
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <h1 className="gold" style={{ fontSize: "20px", margin: 0, color: pColor }}>ADMIN HUB V3</h1>
        
        <div style={{ display: 'flex', gap: '10px' }}>
          {!hiddenMenus.includes("cust_language") && (
            <button
              onClick={() => handleOmniAction("cust_language", () => setShowLangModal(true))}
              style={{ background: cBg, color: tColor, padding: "12px 20px", borderRadius: "15px", border: "1px solid rgba(255,255,255,0.1)", fontWeight: "900", display: "flex", gap: "8px", alignItems: "center", cursor: "pointer", textTransform: "uppercase", fontSize: "12px" }}
            >
              <Globe size={16} color={pColor} /> {activeLang.toUpperCase()}
            </button>
          )}
          
          {!hiddenMenus.includes("admin_save") && (
            <button
              onClick={() => handleOmniAction("admin_save", handleGlobalSave)}
              disabled={loading}
              style={{ background: pColor, color: "black", padding: "12px 25px", borderRadius: "15px", border: "none", fontWeight: "900", display: "flex", gap: "8px", alignItems: "center", cursor: loading ? "not-allowed" : "pointer", textTransform: "uppercase" }}
            >
              {loading ? <Loader2 className="animate-spin" size={18} color="black" /> : <Save size={18} color="black" />}
              SAVE CONFIG
            </button>
          )}
        </div>
      </header>

      {/* MODAL BAHASA */}
      {showLangModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center" }} onClick={() => setShowLangModal(false)}>
           <div style={{ background: cBg, padding: "30px", borderRadius: "25px", width: "90%", maxWidth: "400px", border: `1px solid ${pColor}` }} onClick={e => e.stopPropagation()}>
              <h2 style={{ color: pColor, margin: "0 0 20px", fontSize: "16px", fontWeight: "900", display: "flex", alignItems: "center", gap: "10px" }}>
                <Globe size={20} /> PILIH BAHASA
              </h2>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", maxHeight: "60vh", overflowY: "auto" }} className="no-scrollbar">
                {GLOBAL_LANGUAGES.map(lang => (
                  <button key={lang.code} onClick={() => handleLanguageChange(lang.code)} style={{ background: activeLang === lang.code ? pColor : "#111", color: activeLang === lang.code ? "black" : "white", border: "1px solid rgba(255,255,255,0.1)", padding: "15px 10px", borderRadius: "15px", fontWeight: "bold", fontSize: "11px", cursor: "pointer" }}>
                     {lang.name}
                  </button>
                ))}
              </div>
              <button onClick={() => setShowLangModal(false)} style={{ width: "100%", padding: "15px", marginTop: "20px", background: "transparent", color: "#888", border: "1px solid #333", borderRadius: "15px", fontWeight: "bold", cursor: "pointer" }}>BATAL</button>
           </div>
        </div>
      )}

      <div style={{ display: "flex", gap: "10px", overflowX: "auto", marginBottom: "25px", paddingBottom: "5px" }} className="no-scrollbar">
        {(() => {
          const bt = data.settings?.business_type || 'barbershop';
          let tabsList = ["settings", "finance", "payroll", "crm", "membership", "personnel", "academy", "collections", "service", "product", "gudang", "audit", "wallet"];
          if (bt === 'fnb') {
            tabsList.push("fnb_discount");
          } else if (['hotel', 'gadget', 'vape', 'surfing', 'distributor'].includes(bt)) {
            tabsList.unshift(`${bt}_dashboard`, "fnb_discount");
          }
          return tabsList.map((tabKey) => {
            const tabName = tabKey.toLowerCase();
            if (hiddenMenus.includes(tabName)) return null; // ✅ OMNI-HIDE ENGINE
            // ✅ PHASE 7 FIX: Gudang tampil untuk semua bisnis yang memiliki stok fisik (kecuali consulting-only)
            if (tabName === 'gudang' && ['consulting'].includes(data.settings?.business_type || '')) return null;
          const isMenuLocked = lockedMenus.includes(tabName);
          return (
            <button
              key={tabKey}
              onClick={() => handleTabClick(tabName)}
              style={{
                background: tab === tabName ? pColor : isMenuLocked ? "#330000" : cBg,
                color: tab === tabName ? "black" : isMenuLocked ? "#ff4444" : tColor,
                padding: "12px 20px",
                borderRadius: "25px",
                border: tab === tabName ? "none" : isMenuLocked ? "1px solid #ff4444" : `1px solid rgba(255,255,255,0.1)`,
                fontWeight: "900",
                fontSize: "11px",
                whiteSpace: "nowrap",
                transition: "0.3s",
                display: "flex",
                alignItems: "center",
                gap: "5px",
                cursor: "pointer",
              }}
            >
               {(() => {
                  if (tabName === 'fnb_discount') {
                    const bt = data.settings?.business_type || 'barbershop';
                    if (bt === 'fnb') return 'F&B DISCOUNT GROUP';
                    if (bt === 'hotel') return '🏨 HOTEL PROMO GROUP';
                    if (bt === 'gadget') return '📱 GADGET DISCOUNT GROUP';
                    if (bt === 'vape') return '💨 VAPE BUNDLE PROMOTIONS';
                    return 'DISCOUNTS & PROMOTIONS';
                  }
                  if (tabName === 'hotel_dashboard') return '🏨 HOTEL DASHBOARD';
                  if (tabName === 'gadget_dashboard') return '📱 GADGET DASHBOARD';
                  if (tabName === 'vape_dashboard') return '💨 VAPE LOUNGE DASHBOARD';
                  if (tabName === 'surfing_dashboard') return '🏄 SURFING DASHBOARD';
                  if (tabName === 'distributor_dashboard') return '🚚 DISTRIBUTOR DASHBOARD';
                  if (tabName === 'payroll') return `PAYROLL ${TERMS.STAFF_TITLE.split(' / ')[0].toUpperCase()}`;
                  if (tabName === 'personnel') return `MANAGE ${TERMS.STAFF_TITLE.toUpperCase()}`;
                  if (tabName === 'service') return TERMS.SERVICE_TITLE.toUpperCase();
                  if (tabName === 'product') return TERMS.PRODUCT_TITLE.toUpperCase() + ' STORE';
                  if (tabName === 'gudang') {
                    const bt = data.settings?.business_type || 'barbershop';
                    if (bt === 'fnb') return 'GUDANG & RESEP';
                    if (bt === 'clinic') return 'STOK OBAT & BAHAN';
                    if (bt === 'mechanic') return 'STOK SPAREPART';
                    if (bt === 'retail' || bt === 'distributor') return 'STOK GUDANG';
                    if (bt === 'surfing') return 'GUDANG PAPAN & PERALATAN';
                    return 'GUDANG & STOK';
                  }
                  if (tabName === 'audit') return (
                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      AUDIT STOK
                      {criticalStockCount > 0 && (
                        <span style={{ background: '#ff4444', color: 'white', borderRadius: '50%', width: '18px', height: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px', fontWeight: '900', flexShrink: 0 }}>
                          {criticalStockCount > 9 ? '9+' : criticalStockCount}
                        </span>
                      )}
                    </span>
                  );
                  if (tabName === 'finance') return 'FINANCE & REPORT';
                  if (tabName === 'crm') return 'CRM & MEMBERS';
                  if (tabName === 'collections') return 'LOOKBOOK';
                  if (tabName === 'academy') return 'ACADEMY & CLASS';
                  if (tabName === 'settings') return 'STUDIO SETTINGS';
                  return tabName.toUpperCase();
               })()} {isMenuLocked && <Lock size={12} />}
            </button>
          );
        });
      })()}
      </div>

      {['hotel_dashboard', 'gadget_dashboard', 'vape_dashboard', 'surfing_dashboard', 'distributor_dashboard'].includes(tab) ? (
        <div style={{ marginTop: "15px" }}>
          {tab === "hotel_dashboard" && <AdminHotelPage params={params} settings={data.settings} />}
          {tab === "gadget_dashboard" && <AdminGadgetPage params={params} settings={data.settings} />}
          {tab === "vape_dashboard" && <AdminVapePage params={params} settings={data.settings} />}
          {tab === "surfing_dashboard" && <AdminSurfingPage params={params} settings={data.settings} />}
          {tab === "distributor_dashboard" && <AdminDistributorPage params={params} settings={data.settings} />}
        </div>
      ) : (
        <div className="lux-card" style={{ background: cBg, borderColor: "rgba(255,255,255,0.05)" }}>
        {/* ======================= TAB: SETTINGS ======================= */}
        {tab === "settings" && (
          <div style={{ paddingBottom: "100px" }}>
            <h3 className="gold" style={{ fontSize: "12px", marginBottom: "15px", color: pColor }}>
              <Lock size={14} style={{ verticalAlign: "middle" }} /> SECURITY (PIN ADMIN & KASIR)
            </h3>
            <div style={{ background: "rgba(0,0,0,0.5)", padding: "15px", borderRadius: "15px", marginBottom: "30px", border: "1px solid #ff4444" }}>
              <p style={{ fontSize: "10px", color: stColor, marginBottom: "10px" }}>Gunakan Angka (PIN) agar kasir iPad bisa login.</p>
              <input
                className="input-lux"
                type="text"
                style={{ margin: 0 }}
                placeholder="PIN Admin (Contoh: 1234)"
                value={data.settings?.admin_password || ""}
                onChange={(e) => setData({ ...data, settings: { ...data.settings, admin_password: e.target.value } })}
              />
            </div>

            <h3 className="gold" style={{ fontSize: "12px", marginBottom: "15px", color: pColor }}>
              <Mail size={14} style={{ verticalAlign: "middle" }} /> SISTEM OTOMASI EMAIL (SMTP)
            </h3>
            <div style={{ background: "rgba(0,0,0,0.5)", padding: "15px", borderRadius: "15px", marginBottom: "30px", border: "1px solid #00ff88" }}>
              <input
                className="input-lux"
                style={{ margin: "5px 0 10px", background: "#000" }}
                placeholder="Email Pengirim (Contoh: studio@gmail.com)"
                value={data.settings?.smtp_email || ""}
                onChange={(e) => setData({ ...data, settings: { ...data.settings, smtp_email: e.target.value } })}
              />
              <input
                className="input-lux"
                type="password"
                style={{ margin: "0 0 10px", background: "#000" }}
                placeholder="16-Digit App Password Google Pengirim"
                value={data.settings?.smtp_password || ""}
                onChange={(e) => setData({ ...data, settings: { ...data.settings, smtp_password: e.target.value } })}
              />
              <div style={{ borderTop: "1px dashed #00ff88", marginTop: "10px", paddingTop: "15px" }}>
                <p style={{ fontSize: "10px", color: "#00ff88", marginBottom: "10px", fontWeight: "bold" }}>EMAIL TUJUAN NOTIFIKASI (ADMIN/OWNER)</p>
                <input
                  className="input-lux"
                  style={{ margin: 0, background: "#000" }}
                  placeholder="Email Penerima Notif (Admin/Owner)"
                  value={data.settings?.email_notif || ""}
                  onChange={(e) => setData({ ...data, settings: { ...data.settings, email_notif: e.target.value } })}
                />
              </div>
            </div>

            {/* ✅ STEP 2: WA NOTIFICATION ENGINE — FONNTE */}
            <h3 className="gold" style={{ fontSize: "12px", marginBottom: "15px", color: '#25D366' }}>
              💬 SISTEM NOTIFIKASI WHATSAPP (FONNTE API)
            </h3>
            <div style={{ background: "rgba(0,0,0,0.5)", padding: "15px", borderRadius: "15px", marginBottom: "30px", border: "1px solid #25D366" }}>
              <p style={{ fontSize: "10px", color: "#aaa", marginBottom: "10px", lineHeight: "1.5" }}>
                Aktifkan notifikasi WA otomatis untuk konfirmasi booking & struk digital. Daftarkan akun di <b style={{color:'#25D366'}}>fonnte.com</b> dan masukkan TOKEN API di bawah.
              </p>
              <input
                className="input-lux"
                style={{ margin: "5px 0 10px", background: "#000", borderColor: '#25D366' }}
                placeholder="Token Fonnte API (dari fonnte.com)"
                value={data.settings?.fonnte_token || ""}
                onChange={(e) => setData({ ...data, settings: { ...data.settings, fonnte_token: e.target.value } })}
              />
              <div style={{ borderTop: "1px dashed #25D366", marginTop: "10px", paddingTop: "15px" }}>
                <p style={{ fontSize: "10px", color: "#25D366", marginBottom: "10px", fontWeight: "bold" }}>NO. WA ADMIN/OWNER (Penerima Notif Booking Baru)</p>
                <input
                  className="input-lux"
                  style={{ margin: 0, background: "#000" }}
                  placeholder="Contoh: 6281234567890"
                  value={data.settings?.wa_admin_notif || ""}
                  onChange={(e) => setData({ ...data, settings: { ...data.settings, wa_admin_notif: e.target.value } })}
                />
              </div>
              {data.settings?.fonnte_token && (
                <p style={{ fontSize: "9px", color: "#25D366", marginTop: "10px", fontWeight: "bold" }}>
                  ✅ TOKEN AKTIF — Notifikasi WA akan dikirim saat booking masuk & transaksi selesai di kasir.
                </p>
              )}
            </div>

            <h3 className="gold" style={{ fontSize: "12px", marginBottom: "15px", color: pColor }}>
              <FileText size={14} style={{ verticalAlign: "middle" }} /> PESAN FOOTER STRUK KASIR
            </h3>
            <div style={{ background: "rgba(0,0,0,0.5)", padding: "15px", borderRadius: "15px", marginBottom: "30px", border: `1px solid ${cBg}` }}>
              <textarea
                className="input-lux"
                style={{ margin: 0, height: "100px", fontSize: "12px", resize: "vertical", color: "white" }}
                placeholder="Pesan ucapan terima kasih pada struk thermal..."
                value={data.settings?.receipt_notes || ""}
                onChange={(e) => setData({ ...data, settings: { ...data.settings, receipt_notes: e.target.value } })}
              />
            </div>

            <h3 className="gold" style={{ fontSize: "12px", marginBottom: "15px", color: pColor }}>
              <Calendar size={14} style={{ verticalAlign: "middle" }} /> OVERRIDE WAKTU (EVENT KHUSUS / JUMAT)
            </h3>
            <div style={{ background: "rgba(0,0,0,0.5)", padding: "15px", borderRadius: "15px", marginBottom: "30px", border: `1px solid ${pColor}` }}>
              <p style={{ fontSize: "10px", color: stColor, marginBottom: "15px" }}>Jika ada event khusus, atau hari libur di tanggal tertentu, atur di sini agar mengalahkan jam buka default.</p>
              <div style={{ display: "flex", gap: "10px", marginBottom: "15px", alignItems: "center" }}>
                <div onClick={() => setAdminCalTarget("specialDay")} className="input-lux" style={{ margin: 0, cursor: "pointer", fontSize: "12px", padding: "12px", flex: 1 }}>
                  {data.prefs?.temp_special_date || "Pilih Tanggal Event"}
                </div>
                <input
                  type="time"
                  className="input-lux time-fix"
                  style={{ margin: 0, flex: 1 }}
                  value={data.prefs?.temp_special_open || "10:00"}
                  onChange={(e) => setData({ ...data, prefs: { ...data.prefs, temp_special_open: e.target.value } })}
                />
                <span style={{ color: tColor }}>-</span>
                <input
                  type="time"
                  className="input-lux time-fix"
                  style={{ margin: 0, flex: 1 }}
                  value={data.prefs?.temp_special_close || "22:00"}
                  onChange={(e) => setData({ ...data, prefs: { ...data.prefs, temp_special_close: e.target.value } })}
                />
                <button
                  onClick={() => {
                    if (!data.prefs?.temp_special_date) return alert("Pilih Tanggal Dahulu!");
                    const newSpecial = [
                      ...(data.prefs.special_days || []),
                      {
                        date: data.prefs.temp_special_date,
                        open_time: data.prefs.temp_special_open || "10:00",
                        close_time: data.prefs.temp_special_close || "22:00",
                        id: Date.now(),
                      },
                    ];
                    setData({ ...data, prefs: { ...data.prefs, special_days: newSpecial, temp_special_date: "", temp_special_open: "", temp_special_close: "" } });
                  }}
                  style={{ background: pColor, color: "black", border: "none", padding: "15px", borderRadius: "10px", fontWeight: "bold", cursor: "pointer" }}
                >
                  +
                </button>
              </div>

              {!(data.prefs?.special_days || []).length ? (
                <p style={{ color: stColor, fontSize: "10px" }}>Belum ada waktu khusus.</p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {data.prefs.special_days?.map((sd) => (
                    <div key={sd.id} style={{ display: "flex", justifyContent: "space-between", background: "#000", padding: "10px 15px", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.1)" }}>
                      <span style={{ color: "white", fontWeight: "bold", fontSize: "12px" }}>{sd.date}</span>
                      <span style={{ color: "#00ff88", fontSize: "12px" }}>{sd.open_time} - {sd.close_time}</span>
                      <button
                        onClick={() => {
                          const newSd = data.prefs.special_days?.filter((x) => x.id !== sd.id);
                          setData({ ...data, prefs: { ...data.prefs, special_days: newSd } });
                        }}
                        style={{ background: "red", color: "white", border: "none", padding: "5px", borderRadius: "50%", cursor: "pointer" }}
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <h3 className="gold" style={{ fontSize: "12px", marginBottom: "15px", color: pColor }}>
              <CreditCard size={14} style={{ verticalAlign: "middle" }} /> MIDTRANS PAYMENT GATEWAY
            </h3>
            <div style={{ background: "rgba(0,0,0,0.5)", padding: "15px", borderRadius: "15px", marginBottom: "30px", border: `1px solid ${cBg}` }}>
              <p style={{ fontSize: "11px", color: stColor, marginBottom: "15px" }}>
                Masukkan kunci API Midtrans Anda untuk mengaktifkan Auto-QRIS dan E-Wallet di Kasir. 
                Jika dikosongkan, fitur pembayaran online tidak akan muncul di layar kasir Anda.
              </p>
              <input 
                className="input-lux" 
                placeholder="Midtrans Client Key (Frontend)" 
                value={data.settings?.midtrans_client_key || ""} 
                onChange={(e) => setData({ ...data, settings: { ...data.settings, midtrans_client_key: e.target.value } })} 
              />
              <input 
                className="input-lux" 
                type="password" 
                placeholder="Midtrans Server Key (Secret - Backend)" 
                value={data.settings?.midtrans_server_key || ""} 
                onChange={(e) => setData({ ...data, settings: { ...data.settings, midtrans_server_key: e.target.value } })} 
              />
              <select 
                className="input-lux" 
                value={data.settings?.midtrans_is_production ? "TRUE" : "FALSE"} 
                onChange={(e) => setData({ ...data, settings: { ...data.settings, midtrans_is_production: e.target.value === "TRUE" } })}
              >
                <option value="FALSE">MODE SANDBOX (UJI COBA)</option>
                <option value="TRUE">MODE PRODUCTION (LIVE TRANSAKSI ASLI)</option>
              </select>
            </div>


            <h3 className="gold" style={{ fontSize: "12px", marginBottom: "15px", color: pColor }}>
              <Menu size={14} style={{ verticalAlign: "middle" }} /> CABANG STUDIO (MULTIBRANCH)
            </h3>
            <div style={{ background: "rgba(0,0,0,0.5)", padding: "15px", borderRadius: "15px", marginBottom: "30px", border: `1px solid ${cBg}` }}>
              {data.settings?.branches?.map((b, bIdx) => (
                <div key={bIdx} style={{ display: "flex", gap: "5px", marginBottom: "10px" }}>
                  <input
                    className="input-lux"
                    style={{ margin: 0, flex: 1, fontSize: "10px" }}
                    placeholder="Nama Cabang"
                    value={b.name}
                    onChange={(e) => {
                      const newB = [...(data.settings.branches || [])];
                      newB[bIdx].name = e.target.value;
                      setData({ ...data, settings: { ...data.settings, branches: newB } });
                    }}
                  />
                  <input
                    className="input-lux"
                    style={{ margin: 0, flex: 1, fontSize: "10px" }}
                    placeholder="URL (book-now.app/xxx)"
                    value={b.url}
                    onChange={(e) => {
                      const newB = [...(data.settings.branches || [])];
                      newB[bIdx].url = e.target.value;
                      setData({ ...data, settings: { ...data.settings, branches: newB } });
                    }}
                  />
                  <button
                    onClick={() => {
                      const newB = [...(data.settings.branches || [])];
                      newB.splice(bIdx, 1);
                      setData({ ...data, settings: { ...data.settings, branches: newB } });
                    }}
                    style={{ background: "red", color: "white", border: "none", borderRadius: "10px", padding: "10px" }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              <button
                onClick={() => {
                  const newB = [...(data.settings?.branches || []), { name: "", url: "" }];
                  setData({ ...data, settings: { ...data.settings, branches: newB } });
                }}
                className="btn-gold-min"
                style={{ fontSize: "10px", background: pColor, color: "black" }}
              >
                + Tambah Link Cabang
              </button>
            </div>

            <h3 className="gold" style={{ fontSize: "12px", marginBottom: "15px", color: pColor }}>STUDIO IDENTITY & ALAMAT LENGKAP</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "15px", marginBottom: "30px" }}>
              <div style={{ padding: "10px", borderBottom: `1px solid ${cBg}` }}>
                <p style={{ margin: "0 0 5px", fontSize: "11px", color: stColor }}>Nama Studio / Usaha</p>
                <input className="input-lux" style={{ margin: 0, fontSize: "16px", fontWeight: "bold" }} value={data.settings?.studio_name || ""} onChange={(e) => setData({ ...data, settings: { ...data.settings, studio_name: e.target.value } })} />
              </div>
              
              {/* ✅ PHASE 4: GLOBAL INDUSTRY SETTINGS */}
              <div style={{ display: "flex", gap: "15px", padding: "10px", borderBottom: `1px solid ${cBg}` }}>
                <div style={{ flex: 1 }}>
                  <p style={{ margin: "0 0 5px", fontSize: "11px", color: stColor }}>Tipe Industri / Bisnis</p>
                  <select 
                    className="input-lux" 
                    value={data.settings?.business_type || "barbershop"} 
                    onChange={(e) => {
                      const newType = e.target.value;
                      const oldType = data.settings?.business_type || 'barbershop';
                      if (newType === oldType) return;
                      const confirmed = window.confirm(
                        `⚠️ GANTI JENIS BISNIS ke "${newType.toUpperCase()}"?\n\n` +
                        `✅ Data Kapster, Produk, Layanan, Finance TIDAK akan terhapus.\n` +
                        `🔄 Label menu & dropdown jabatan akan menyesuaikan otomatis.\n` +
                        `💾 Wajib tekan SAVE CONFIG untuk menyimpan permanen.`
                      );
                      if (!confirmed) return;
                      setData({ ...data, settings: { ...data.settings, business_type: newType } });
                    }}
                  >
                    <option value="barbershop">Barbershop / Hair Salon</option>
                    <option value="clinic">Beauty & Health Clinic</option>
                    <option value="mechanic">Auto Repair / Workshop</option>
                    <option value="consulting">Professional Consulting</option>
                    <option value="gym">Fitness & Gym</option>
                    <option value="retail">Retail / Minimarket / Thrift</option>
                    <option value="fnb">Coffee Shop / F&B</option>
                    <option value="rental">Rental Business (Car/Studio)</option>
                    <option value="cleaning">Laundry / Shoe Cleaning</option>
                    <option value="hotel">Hotel Global / Hospitality</option>
                    <option value="gadget">Gadget Store (HP & Laptop)</option>
                    <option value="vape">Vape Shop & Liquid Lounge</option>
                    <option value="surfing">Surfing Lesson & Board Rental</option>
                    <option value="distributor">FMCG Distributor & Food Supplier</option>
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ margin: "0 0 5px", fontSize: "11px", color: stColor }}>Mata Uang Global</p>
                  <select 
                    className="input-lux" 
                    value={data.settings?.currency_code || "IDR"} 
                    onChange={(e) => setData({ ...data, settings: { ...data.settings, currency_code: e.target.value } })}
                  >
                    <option value="IDR">IDR (Rupiah - Rp)</option>
                    <option value="USD">USD (Dollar - $)</option>
                    <option value="EUR">EUR (Euro - €)</option>
                    <option value="MYR">MYR (Ringgit - RM)</option>
                    <option value="SGD">SGD (Dollar - S$)</option>
                  </select>
                </div>
              </div>
              <input className="input-lux" style={{ margin: 0 }} placeholder="Alamat & Titik Maps Lengkap" value={data.settings?.address_detail || ""} onChange={(e) => setData({ ...data, settings: { ...data.settings, address_detail: e.target.value } })} />
              <div>
                <p style={{ margin: "0 0 6px", fontSize: "11px", color: stColor, fontWeight: "bold" }}>🧾 PESAN FOOTER STRUK KASIR (Receipt Notes)</p>
                <textarea className="input-lux" style={{ margin: 0, height: "70px", fontSize: "12px", resize: "vertical", color: "white" }} placeholder="Contoh: Terima kasih telah berkunjung! Sampai jumpa kembali 😊" value={data.settings?.receipt_notes || ""} onChange={(e) => setData({ ...data, settings: { ...data.settings, receipt_notes: e.target.value } })} />
              </div>
              <textarea className="input-lux" style={{ margin: 0, height: "80px", fontSize: "12px", resize: "vertical", color: "white" }} placeholder="Deskripsi Studio / Slogan Footer Website..." value={data.settings?.footer_desc || ""} onChange={(e) => setData({ ...data, settings: { ...data.settings, footer_desc: e.target.value } })} />
              <div style={{ display: "flex", gap: "10px" }}>
                <input className="input-lux" style={{ margin: 0, flex: 1 }} placeholder="IG Username" value={data.settings?.ig_username || ""} onChange={(e) => setData({ ...data, settings: { ...data.settings, ig_username: e.target.value } })} />
                <input className="input-lux" style={{ margin: 0, flex: 1 }} placeholder="TikTok Username" value={data.settings?.tiktok_username || ""} onChange={(e) => setData({ ...data, settings: { ...data.settings, tiktok_username: e.target.value } })} />
              </div>
              <input className="input-lux" style={{ margin: 0 }} placeholder="WhatsApp Notif (628...)" value={data.settings?.whatsapp_notif || ""} onChange={(e) => setData({ ...data, settings: { ...data.settings, whatsapp_notif: e.target.value } })} />
            </div>

            <h3 className="gold" style={{ fontSize: "12px", marginBottom: "15px", color: pColor }}>
              <MapPin size={14} style={{ verticalAlign: "middle" }} /> GEOLOCATION & ABSENSI ENGINE
            </h3>
            <div style={{ background: "rgba(0,0,0,0.5)", padding: "15px", borderRadius: "15px", marginBottom: "30px", border: `1px solid ${pColor}` }}>
              <p style={{ fontSize: "10px", color: stColor, marginBottom: "15px", lineHeight: "1.5" }}>Titik koordinat ini akan digunakan sebagai patokan pusat validasi Check-In/Out (GPS) Kapster, dan sebagai link navigasi Customer.</p>
              
              <div style={{ display: "flex", gap: "10px", marginBottom: "15px" }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: "10px", color: pColor, fontWeight: "bold" }}>Latitude (Garis Lintang)</label>
                  <input className="input-lux" style={{ margin: "5px 0 0" }} placeholder="-6.200000" value={data.prefs?.store_lat || ""} onChange={(e) => setData({ ...data, prefs: { ...data.prefs, store_lat: e.target.value } })} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: "10px", color: pColor, fontWeight: "bold" }}>Longitude (Garis Bujur)</label>
                  <input className="input-lux" style={{ margin: "5px 0 0" }} placeholder="106.816666" value={data.prefs?.store_long || ""} onChange={(e) => setData({ ...data, prefs: { ...data.prefs, store_long: e.target.value } })} />
                </div>
              </div>
              
              <div style={{ marginBottom: "20px" }}>
                <label style={{ fontSize: "10px", color: pColor, fontWeight: "bold" }}>Radius Toleransi Absensi (Meter)</label>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "5px" }}>
                  <input type="number" className="input-lux" style={{ margin: 0, width: "150px" }} placeholder="Contoh: 50" value={data.prefs?.store_radius_meter || ""} onChange={(e) => setData({ ...data, prefs: { ...data.prefs, store_radius_meter: parseInt(e.target.value) || 0 } })} />
                  <span style={{ fontSize: "12px", color: stColor }}>Meter dari titik koordinat.</span>
                </div>
              </div>

              <button 
                onClick={() => {
                  if ("geolocation" in navigator) {
                    navigator.geolocation.getCurrentPosition(
                      (pos) => {
                        setData({ 
                          ...data, 
                          prefs: { 
                            ...data.prefs, 
                            store_lat: pos.coords.latitude.toString(), 
                            store_long: pos.coords.longitude.toString() 
                          } 
                        });
                        alert("Berhasil mendapatkan lokasi saat ini!");
                      },
                      (err) => alert("Gagal mendapatkan lokasi. Pastikan GPS aktif dan browser diizinkan."),
                      { enableHighAccuracy: true }
                    );
                  } else {
                    alert("Browser tidak mendukung GPS.");
                  }
                }}
                className="btn-gold-min" 
                style={{ background: "#00ff88", color: "black", width: "100%", padding: "12px", fontSize: "12px", display: "flex", gap: "10px", justifyContent: "center", alignItems: "center" }}
              >
                <MapPin size={16} /> AMBIL LOKASI SAYA SAAT INI (AUTO)
              </button>
            </div>
          </div>
        )}

        {/* ======================= TAB: DISCOUNT & PROMOTIONS ======================= */}
        {tab === "fnb_discount" && ['fnb', 'hotel', 'gadget', 'vape'].includes(data.settings?.business_type || '') && (
          <FnbDiscountManager
            params={params}
            products={data.products}
            pColor={pColor}
            cBg={cBg}
            tColor={tColor}
            stColor={stColor}
            cfmt={cfmt}
            businessType={data.settings?.business_type}
          />
        )}

        {/* ======================= TAB: FINANCE ======================= */}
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

            {/* ✅ EXPORT ENGINE BUTTONS — STEP 1 IMPLEMENTATION */}
            {!hiddenMenus.includes("fin_export") && (
              <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                <button
                  onClick={() => handleOmniAction("fin_export", handleExportExcel)}
                  style={{ flex: 1, padding: '14px', background: '#003300', color: '#00ff88', border: '2px solid #00ff88', borderRadius: '15px', cursor: 'pointer', fontWeight: '900', fontSize: '12px', letterSpacing: '1px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', transition: '0.2s' }}
                  onMouseEnter={e => (e.currentTarget.style.background = '#00ff88', e.currentTarget.style.color = 'black')}
                  onMouseLeave={e => (e.currentTarget.style.background = '#003300', e.currentTarget.style.color = '#00ff88')}
                >
                  📊 EXPORT EXCEL
                </button>
                <button
                  onClick={() => handleOmniAction("fin_export", handleExportPDF)}
                  style={{ flex: 1, padding: '14px', background: '#000033', color: '#4488ff', border: '2px solid #4488ff', borderRadius: '15px', cursor: 'pointer', fontWeight: '900', fontSize: '12px', letterSpacing: '1px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', transition: '0.2s' }}
                  onMouseEnter={e => (e.currentTarget.style.background = '#4488ff', e.currentTarget.style.color = 'black')}
                  onMouseLeave={e => (e.currentTarget.style.background = '#000033', e.currentTarget.style.color = '#4488ff')}
                >
                  📄 EXPORT PDF
                </button>
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "15px", marginBottom: "30px" }}>
              <div style={{ background: "rgba(0,0,0,0.5)", padding: "25px", borderRadius: "20px", border: `1px solid rgba(255,255,255,0.05)` }}>
                <p style={{ fontSize: "12px", color: stColor, margin: "0 0 5px", fontWeight: "bold" }}>TOTAL OMSET KOTOR</p>
                <h3 style={{ margin: 0, color: tColor, fontSize: "28px", fontWeight: "900" }}>Rp {totalKotor.toLocaleString()}</h3>
              </div>
              <div style={{ background: "#330000", padding: "20px", borderRadius: "15px", border: "1px solid #ff4444" }}>
                <p style={{ fontSize: "10px", color: "#ff8888", margin: "0 0 5px", fontWeight: "bold" }}>TOTAL KOMISI {TERMS.STAFF_TITLE.split(' / ')[0].toUpperCase()}</p>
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
                <p style={{ fontSize: "14px", color: pColor, fontWeight: "900", margin: 0, textTransform: "uppercase" }}>DETAIL ANALITIK &amp; KOMISI {TERMS.STAFF_TITLE.split(' / ')[0].toUpperCase()}</p>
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
              {!hiddenMenus.includes("fin_export") && (
                <button onClick={() => handleOmniAction("fin_export", exportRapiCSV)} className="btn-gold-min" style={{ flex: 1, background: pColor, color: "black", display: "flex", gap: "10px", justifyContent: "center", alignItems: "center", padding: "15px", fontSize: "12px" }}>
                  <Download size={18} /> EXPORT CSV
                </button>
              )}
              {!hiddenMenus.includes("fin_entry_ops") && (
                <button onClick={() => handleOmniAction("fin_entry_ops", () => setShowManualModal(true))} className="btn-gold-min" style={{ flex: 1, background: "#00ff88", border: "none", color: "black", display: "flex", gap: "10px", justifyContent: "center", alignItems: "center", padding: "15px", fontSize: "12px" }}>
                  <PlusCircle size={18} /> INPUT MANUAL
                </button>
              )}
            </div>

            {!hiddenMenus.includes("fin_delete_ops") && (
              <div style={{ marginBottom: "25px" }}>
                <button onClick={() => handleOmniAction("fin_delete_ops", handleDeleteAllFinance)} disabled={isProcessing} className="btn-gold-min" style={{ width: "100%", background: "#330000", color: "#ff4444", border: "1px solid #ff4444", display: "flex", gap: "10px", justifyContent: "center", alignItems: "center", padding: "15px", fontSize: "12px" }}>
                  {isProcessing ? <Loader2 className="animate-spin" size={18} /> : <AlertTriangle size={18} />} HAPUS SEMUA DATA FINANCE (RESET)
                </button>
              </div>
            )}

            <div style={{ overflowX: "auto", background: "rgba(0,0,0,0.5)", borderRadius: "20px", border: `1px solid rgba(255,255,255,0.05)` }} className="no-scrollbar">
              <table style={{ width: "100%", minWidth: "850px", textAlign: "left", borderCollapse: "collapse", fontSize: "12px" }}>
                <thead style={{ background: "rgba(0,0,0,0.8)", borderBottom: `2px solid ${pColor}` }}>
                  <tr>
                    <th style={{ padding: "20px", color: pColor, whiteSpace: "nowrap" }}>TGL TERCATAT</th>
                    <th style={{ padding: "20px", color: pColor, whiteSpace: "nowrap" }}>CUSTOMER INFO</th>
                    <th style={{ padding: "20px", color: pColor, whiteSpace: "nowrap" }}>{TERMS.STAFF_TITLE.split(' / ')[0].toUpperCase()} / ITEM</th>
                    <th style={{ padding: "20px", color: pColor, whiteSpace: "nowrap" }}>OMSET ({data.settings?.currency_code || 'IDR'})</th>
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
                          {(f.discount_pct ?? 0) > 0 && (
                            <span style={{ 
                              marginLeft: '6px', 
                              background: f.discount_type === 'KAPSTER' ? '#ff4444' : '#0066cc', 
                              color: 'white', 
                              fontSize: '9px', 
                              padding: '2px 6px', 
                              borderRadius: '4px', 
                              fontWeight: 'bold',
                              display: 'inline-block',
                              marginTop: '4px'
                            }}>
                              🏷️ -{f.discount_pct}% ({f.discount_type || 'STUDIO'})
                            </span>
                          )}
                        </td>
                        <td style={{ padding: "20px", color: tColor, fontWeight: "900", fontSize: "16px", whiteSpace: "nowrap" }}>
                          {(f.total_price || 0).toLocaleString()}
                        </td>
                        <td style={{ padding: "20px" }}>
                          <div style={{ display: "flex", flexDirection: "column", gap: "8px", minWidth: "100px" }}>
                            {f.proof_url && (
                              <button onClick={() => setProofModal(f.proof_url!)} style={{ background: "#0044cc", color: "white", border: "none", padding: "10px", borderRadius: "10px", cursor: "pointer", fontWeight: "bold", fontSize: "10px", whiteSpace: "nowrap" }}>LIHAT BUKTI</button>
                            )}
                            <button onClick={() => handleOmniAction("fin_delete_ops", () => handleDeleteBooking(f.id))} style={{ background: "#330000", color: "#ff4444", border: "1px solid #ff4444", padding: "10px", borderRadius: "10px", cursor: "pointer", fontWeight: "bold", fontSize: "10px", whiteSpace: "nowrap" }}>BATAL (VOID)</button>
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

        {/* ======================= TAB: PAYROLL ======================= */}
        {tab === "payroll" && (
          <div className="fade-in">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <div>
                <h1 style={{ color: pColor, margin: 0, fontSize: "24px", fontWeight: "900", display: "flex", alignItems: "center", gap: "10px" }}>
                  <Wallet size={28} /> PAYROLL & SLIP GAJI
                </h1>
                <p style={{ color: stColor, margin: "5px 0 0", fontSize: "12px" }}>Otomatisasi perhitungan gaji dan manajemen kasbon kapster.</p>
              </div>
            </div>

            {/* FILTER TANGGAL PAYROLL (MENGGUNAKAN STATE FINANCE) */}
            <div style={{ background: cBg, padding: "20px", borderRadius: "15px", marginBottom: "20px", border: "1px solid rgba(255,255,255,0.05)", display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" }}>
              <div style={{ flex: 1, minWidth: "200px" }}>
                <label style={{ fontSize: "11px", color: stColor, fontWeight: "bold", display: "block", marginBottom: "5px" }}>START DATE (PERIODE)</label>
                <div style={{ display: "flex", gap: "10px" }}>
                  <input type="date" value={filterStartDate} onChange={(e) => setFilterStartDate(e.target.value)} className="input-lux" style={{ margin: 0, flex: 1 }} />
                  <button onClick={() => setAdminCalTarget("financeStart")} style={{ background: "#222", border: "1px solid #444", borderRadius: "10px", padding: "0 15px", color: pColor, cursor: "pointer" }}><Calendar size={18} /></button>
                </div>
              </div>
              <div style={{ flex: 1, minWidth: "200px" }}>
                <label style={{ fontSize: "11px", color: stColor, fontWeight: "bold", display: "block", marginBottom: "5px" }}>END DATE (PERIODE)</label>
                <div style={{ display: "flex", gap: "10px" }}>
                  <input type="date" value={filterEndDate} onChange={(e) => setFilterEndDate(e.target.value)} className="input-lux" style={{ margin: 0, flex: 1 }} />
                  <button onClick={() => setAdminCalTarget("financeEnd")} style={{ background: "#222", border: "1px solid #444", borderRadius: "10px", padding: "0 15px", color: pColor, cursor: "pointer" }}><Calendar size={18} /></button>
                </div>
              </div>
              {!hiddenMenus.includes("fin_reset_period") && (
                <button 
                  onClick={() => handleOmniAction("fin_reset_period", () => { setFilterStartDate(""); setFilterEndDate(""); })} 
                  style={{ background: "#330000", color: "#ff4444", border: "1px solid #ff4444", padding: "14px 25px", borderRadius: "10px", fontWeight: "bold", cursor: "pointer" }}
                >
                  RESET PERIODE
                </button>
              )}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "20px" }}>
              {data.kapsters.map((k, i) => {
                const stats = kapsterStats[k.id];
                if (!stats) return null;
                const grossSalary = stats.salary || 0;
                const kasbon = k.kasbon_balance || 0;
                const netSalary = grossSalary - kasbon;

                return (
                  <div key={k.id} style={{ background: cBg, borderRadius: "20px", border: `1px solid rgba(255,255,255,0.05)`, overflow: "hidden" }}>
                    <div style={{ padding: "20px", borderBottom: "1px solid #222" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <h3 style={{ margin: 0, color: "white", fontSize: "16px", fontWeight: "900" }}>{k.name}</h3>
                        <span style={{ background: "rgba(255,215,0,0.1)", color: pColor, padding: "4px 10px", borderRadius: "10px", fontSize: "10px", fontWeight: "bold" }}>
                          {k.commission_rate || 50}% RATE
                        </span>
                      </div>
                      <p style={{ color: stColor, margin: "5px 0 0", fontSize: "11px" }}>{stats.trxCount} Transaksi Layanan pada periode ini.</p>
                    </div>

                    <div style={{ padding: "20px", background: "#0a0a0a" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
                        <span style={{ color: stColor, fontSize: "12px" }}>Total Komisi Kotor:</span>
                        <span style={{ color: "#00ff88", fontWeight: "bold", fontSize: "14px" }}>Rp {grossSalary.toLocaleString('id-ID')}</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px" }}>
                        <span style={{ color: stColor, fontSize: "12px" }}>Potongan / Kasbon:</span>
                        <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                          <span style={{ color: "#ff4444", fontWeight: "bold", fontSize: "14px" }}>- Rp</span>
                          <input 
                            type="number" 
                            className="input-lux"
                            style={{ margin: 0, width: "100px", padding: "5px 10px", fontSize: "14px", color: "#ff4444", textAlign: "right" }}
                            value={k.kasbon_balance === 0 ? '' : (k.kasbon_balance || '')}
                            placeholder="0"
                            onChange={(e) => updateArr('kapsters', i, 'kasbon_balance', e.target.value === '' ? 0 : parseInt(e.target.value))}
                          />
                        </div>
                      </div>

                      <div style={{ height: "1px", background: "#222", margin: "15px 0" }}></div>

                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ color: "white", fontSize: "13px", fontWeight: "bold" }}>TAKE HOME PAY:</span>
                        <span style={{ color: pColor, fontWeight: "900", fontSize: "18px" }}>Rp {netSalary.toLocaleString('id-ID')}</span>
                      </div>
                    </div>

                    {!hiddenMenus.includes("hr_payroll") && (
                      <div style={{ padding: "15px", borderTop: "1px solid #222", background: cBg }}>
                        <button 
                          onClick={() => handleOmniAction("hr_payroll", () => handleExportPayslipPDF(k.id))}
                          style={{ width: "100%", background: "transparent", color: pColor, border: `1px solid ${pColor}`, padding: "12px", borderRadius: "10px", fontWeight: "bold", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}
                        >
                          <FileText size={16} /> CETAK SLIP GAJI (PDF)
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ======================= TAB: INVENTORY AUDIT (OPNAME) ======================= */}
        {tab === "audit" && (
          <div className="fade-in" style={{ paddingBottom: "100px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <div>
                <h1 style={{ color: pColor, margin: 0, fontSize: "24px", fontWeight: "900", display: "flex", alignItems: "center", gap: "10px" }}>
                  <PackageSearch size={28} /> GLOBAL AUDIT STOK (TUTUP BUKU)
                </h1>
                <p style={{ color: stColor, margin: "5px 0 0", fontSize: "12px" }}>Catatan permanen riwayat perubahan stok di luar transaksi kasir.</p>
              </div>
            </div>

            <div style={{ background: cBg, borderRadius: "15px", border: "1px solid #333", overflow: "hidden" }}>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "900px" }}>
                  <thead>
                    <tr style={{ background: "#050505", borderBottom: `2px solid ${pColor}` }}>
                      <th style={{ padding: "15px", textAlign: "left", color: stColor, fontSize: "10px", width: "12%" }}>WAKTU</th>
                      <th style={{ padding: "15px", textAlign: "left", color: stColor, fontSize: "10px", width: "15%" }}>TIPE & SKU</th>
                      <th style={{ padding: "15px", textAlign: "left", color: stColor, fontSize: "10px", width: "20%" }}>NAMA BARANG</th>
                      <th style={{ padding: "15px", textAlign: "center", color: stColor, fontSize: "10px", width: "15%" }}>PERUBAHAN (QTY)</th>
                      <th style={{ padding: "15px", textAlign: "left", color: stColor, fontSize: "10px", width: "15%" }}>ALASAN</th>
                      <th style={{ padding: "15px", textAlign: "left", color: stColor, fontSize: "10px" }}>CATATAN DETAIL</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.auditLogs.map((log, idx) => (
                      <tr key={log.id} style={{ borderBottom: "1px solid #222", background: idx % 2 === 0 ? "transparent" : "rgba(255,255,255,0.02)" }}>
                        <td style={{ padding: "15px", color: tColor, fontSize: "12px" }}>
                          {new Date(log.created_at).toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                        </td>
                        <td style={{ padding: "15px", color: tColor, fontSize: "12px" }}>
                          <span style={{ background: '#222', padding: '3px 8px', borderRadius: '5px', fontSize: '9px', fontWeight: 'bold' }}>{log.item_type}</span>
                          {log.variant_sku && <div style={{ marginTop: '5px', color: '#ff8800', fontSize: '10px' }}>{log.variant_sku}</div>}
                        </td>
                        <td style={{ padding: "15px", color: tColor, fontSize: "12px", fontWeight: "bold" }}>{log.item_name}</td>
                        <td style={{ padding: "15px", textAlign: "center" }}>
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5px' }}>
                            <span style={{ fontSize: "14px", fontWeight: "bold", color: log.adjustment_qty > 0 ? "#00ff88" : "#ff4444" }}>
                              {log.adjustment_qty > 0 ? '+' : ''}{log.adjustment_qty}
                            </span>
                            <span style={{ fontSize: "10px", color: stColor }}>Sisa: {log.new_stock}</span>
                          </div>
                        </td>
                        <td style={{ padding: "15px" }}>
                          {log.reason_code === 'RESTOCK' && <span style={{ color: '#00ff88', fontSize: '12px', fontWeight: 'bold' }}>📥 Restock</span>}
                          {log.reason_code === 'EXPIRED' && <span style={{ color: '#ffaa00', fontSize: '12px', fontWeight: 'bold' }}>🗑️ Kedaluwarsa</span>}
                          {log.reason_code === 'DAMAGED' && <span style={{ color: '#ff4444', fontSize: '12px', fontWeight: 'bold' }}>💥 Rusak/Tumpah</span>}
                          {log.reason_code === 'LOST' && <span style={{ color: '#ff0000', fontSize: '12px', fontWeight: 'bold' }}>❓ Hilang/Selisih</span>}
                          {log.reason_code === 'STAFF_USE' && <span style={{ color: '#8888ff', fontSize: '12px', fontWeight: 'bold' }}>👥 Internal Use</span>}
                          {log.reason_code === 'SALES_POS' && <span style={{ color: '#ffffff', fontSize: '12px', fontWeight: 'bold' }}>🛒 Kasir (Sales)</span>}
                        </td>
                        <td style={{ padding: "15px", color: stColor, fontSize: "12px", fontStyle: log.notes ? "normal" : "italic" }}>
                          {log.notes || "-"}
                        </td>
                      </tr>
                    ))}
                    {data.auditLogs.length === 0 && (
                      <tr>
                        <td colSpan={6} style={{ padding: "30px", textAlign: "center", color: stColor }}>
                          Belum ada catatan log audit (opname).
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}


        {/* ======================= TAB: CRM ANALYTICS ======================= */}
        {tab === "crm" && (
          <div style={{ paddingBottom: "100px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <h2 className="gold" style={{ margin: 0, color: pColor }}>
                <BarChart size={24} style={{ verticalAlign: "middle", marginRight: "10px" }} /> CUSTOMER ANALYTICS (CRM)
              </h2>
            </div>
            
            {/* STATS */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "15px", marginBottom: "25px" }}>
              <div style={{ background: "rgba(0,0,0,0.5)", padding: "20px", borderRadius: "15px", border: `1px solid rgba(255,255,255,0.05)` }}>
                <p style={{ margin: "0 0 5px", fontSize: "10px", color: stColor }}>TOTAL CUSTOMER UNIK</p>
                <h3 style={{ margin: 0, fontSize: "24px", color: tColor }}>{crmData.length}</h3>
              </div>
              <div style={{ background: "rgba(0,0,0,0.5)", padding: "20px", borderRadius: "15px", border: `1px solid rgba(255,255,255,0.05)` }}>
                <p style={{ margin: "0 0 5px", fontSize: "10px", color: stColor }}>MEMBER AKTIF</p>
                <h3 style={{ margin: 0, fontSize: "24px", color: pColor }}>{data.members.length}</h3>
              </div>
              <div style={{ background: "rgba(0,0,0,0.5)", padding: "20px", borderRadius: "15px", border: `1px solid rgba(255,255,255,0.05)` }}>
                <p style={{ margin: "0 0 5px", fontSize: "10px", color: stColor }}>RATA-RATA VISIT / CUSTOMER</p>
                <h3 style={{ margin: 0, fontSize: "24px", color: "#00ff88" }}>
                  {crmData.length ? (crmData.reduce((acc, c) => acc + c.total_visits, 0) / crmData.length).toFixed(1) : 0}x
                </h3>
              </div>
            </div>

            {/* SEARCH & SORT */}
            <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
              <div style={{ flex: 2, position: "relative" }}>
                <input 
                  type="text" 
                  placeholder="Cari nama atau nomor WA..." 
                  value={crmSearch} 
                  onChange={e => setCrmSearch(e.target.value)} 
                  className="input-lux" 
                  style={{ margin: 0, width: "100%" }} 
                />
              </div>
              <select 
                value={crmSort} 
                onChange={e => setCrmSort(e.target.value)} 
                className="input-lux" 
                style={{ flex: 1, margin: 0, cursor: "pointer", color: pColor }}
              >
                <option value="visits">Paling Sering Datang</option>
                <option value="spending">Paling Banyak Belanja</option>
                <option value="latest">Kunjungan Terbaru</option>
              </select>
            </div>

            {/* CUSTOMER LIST */}
            {crmData.length === 0 ? (
              <div style={{ textAlign: "center", padding: "40px", color: stColor }}>Tidak ada data customer ditemukan.</div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
                {crmData.map((c, idx) => (
                  <div key={idx} style={{ background: "rgba(0,0,0,0.5)", border: `1px solid ${c.isMember ? pColor : "rgba(255,255,255,0.05)"}`, borderRadius: "20px", padding: "20px", position: "relative", overflow: "hidden" }}>
                    {c.isMember && <Star size={100} color="rgba(255,215,0,0.05)" style={{ position: "absolute", right: -10, top: -10 }} />}
                    
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "15px" }}>
                      <div>
                        <h3 style={{ margin: "0 0 5px", color: c.isMember ? pColor : tColor, fontSize: "18px", fontWeight: "900", display: "flex", alignItems: "center", gap: "8px" }}>
                          {c.name} {c.isMember && <span style={{ background: pColor, color: "black", padding: "2px 8px", borderRadius: "8px", fontSize: "9px", fontWeight: "bold", verticalAlign: "middle" }}>VIP MEMBER</span>}
                        </h3>
                        <a href={`https://wa.me/${formatWA(c.whatsapp)}`} target="_blank" rel="noreferrer" style={{ color: "#00ff88", textDecoration: "none", fontSize: "12px", display: "inline-flex", alignItems: "center", gap: "5px" }}>
                          <MessageCircle size={12}/> {c.whatsapp || "No WA"}
                        </a>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <p style={{ margin: "0 0 5px", fontSize: "10px", color: stColor }}>TOTAL BELANJA</p>
                        <h4 style={{ margin: 0, color: "#00ff88", fontSize: "18px", fontWeight: "900" }}>Rp {c.total_spending.toLocaleString()}</h4>
                      </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "10px", marginBottom: "15px" }}>
                      <div style={{ background: "#111", padding: "10px", borderRadius: "10px" }}>
                        <p style={{ margin: "0 0 5px", fontSize: "9px", color: stColor }}>KUNJUNGAN</p>
                        <p style={{ margin: 0, fontSize: "14px", color: tColor, fontWeight: "bold" }}>{c.total_visits}x</p>
                      </div>
                      <div style={{ background: "#111", padding: "10px", borderRadius: "10px" }}>
                        <p style={{ margin: "0 0 5px", fontSize: "9px", color: stColor }}>{TERMS.STAFF_TITLE.split(' / ')[0].toUpperCase()} FAVORIT</p>
                        <p style={{ margin: 0, fontSize: "12px", color: tColor, fontWeight: "bold", textTransform: "uppercase" }}>{c.favorite_kapster}</p>
                      </div>
                      <div style={{ background: "#111", padding: "10px", borderRadius: "10px" }}>
                        <p style={{ margin: "0 0 5px", fontSize: "9px", color: stColor }}>SERVICE FAVORIT</p>
                        <p style={{ margin: 0, fontSize: "12px", color: tColor, fontWeight: "bold", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{c.favorite_service}</p>
                      </div>
                      <div style={{ background: "#111", padding: "10px", borderRadius: "10px" }}>
                        <p style={{ margin: "0 0 5px", fontSize: "9px", color: stColor }}>TERAKHIR DATANG</p>
                        <p style={{ margin: 0, fontSize: "12px", color: tColor, fontWeight: "bold" }}>{c.last_visit}</p>
                      </div>
                    </div>

                    <button 
                      onClick={() => setExpandedCrm(expandedCrm === c.name ? null : c.name)} 
                      style={{ background: "transparent", color: pColor, border: "none", fontSize: "11px", fontWeight: "bold", cursor: "pointer", display: "flex", alignItems: "center", gap: "5px", padding: 0 }}
                    >
                      {expandedCrm === c.name ? "TUTUP HISTORY" : "LIHAT HISTORY LENGKAP"}
                    </button>

                    {expandedCrm === c.name && (
                      <div style={{ marginTop: "15px", paddingTop: "15px", borderTop: "1px dashed rgba(255,255,255,0.1)" }}>
                        <table style={{ width: "100%", fontSize: "11px", textAlign: "left", borderCollapse: "collapse" }}>
                          <thead>
                            <tr style={{ color: stColor }}>
                              <th style={{ paddingBottom: "10px" }}>Tanggal</th>
                              <th style={{ paddingBottom: "10px" }}>Service</th>
                              <th style={{ paddingBottom: "10px" }}>Kapster</th>
                              <th style={{ paddingBottom: "10px", textAlign: "right" }}>Total (Rp)</th>
                            </tr>
                          </thead>
                          <tbody>
                            {c.history.map((h: any) => (
                              <tr key={h.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                                <td style={{ padding: "8px 0", color: tColor }}>{h.booking_date}</td>
                                <td style={{ padding: "8px 0", color: "#00ff88" }}>{h.service_name}</td>
                                <td style={{ padding: "8px 0", color: tColor }}>{data.kapsters.find(k => k.id === h.kapster_id)?.name || "-"}</td>
                                <td style={{ padding: "8px 0", color: pColor, textAlign: "right", fontWeight: "bold" }}>{h.total_price.toLocaleString()}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                  </div>
                ))}
              </div>
            )}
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
                <button
                  onClick={() => {
                    const newRewards = [...(data.settings.reward_catalog || []), { id: Date.now(), name: "", points: 0 }];
                    setData({ ...data, settings: { ...data.settings, reward_catalog: newRewards } });
                  }}
                  style={{ background: "#222", color: "white", border: "1px solid #444", padding: "5px 10px", borderRadius: "8px", fontSize: "10px", cursor: "pointer" }}
                >
                  + Tambah Reward
                </button>
              </div>
              {!(data.settings.reward_catalog || []).length ? (
                <p style={{ color: stColor, fontSize: "12px" }}>Belum ada reward. Tambahkan agar member bisa menukar poin bintangnya.</p>
              ) : (
                <div style={{ display: "grid", gap: "10px" }}>
                  {(data.settings.reward_catalog || []).map((r, i) => (
                    <div key={r.id} style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                      <input
                        className="input-lux"
                        style={{ margin: 0, flex: 2, fontSize: "12px", padding: "10px" }}
                        placeholder="Nama Hadiah (Contoh: Free Haircut)"
                        value={r.name}
                        onChange={(e) => {
                          const rw = [...(data.settings.reward_catalog || [])];
                          rw[i].name = e.target.value;
                          setData({ ...data, settings: { ...data.settings, reward_catalog: rw } });
                        }}
                      />
                      <div style={{ display: "flex", alignItems: "center", background: "#000", border: "1px solid #333", borderRadius: "10px", padding: "0 10px" }}>
                        <Star size={12} color={pColor} />
                        <input
                          type="number"
                          style={{ background: "transparent", border: "none", color: "white", width: "60px", padding: "10px", outline: "none", textAlign: "center", fontWeight: "bold" }}
                          placeholder="Poin"
                          value={r.points}
                          onChange={(e) => {
                            const rw = [...(data.settings.reward_catalog || [])];
                            rw[i].points = parseInt(e.target.value);
                            setData({ ...data, settings: { ...data.settings, reward_catalog: rw } });
                          }}
                        />
                      </div>
                      <button
                        onClick={() => {
                          const rw = [...(data.settings.reward_catalog || [])];
                          rw.splice(i, 1);
                          setData({ ...data, settings: { ...data.settings, reward_catalog: rw } });
                        }}
                        style={{ background: "red", color: "white", border: "none", padding: "10px", borderRadius: "10px", cursor: "pointer" }}
                      >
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
            
            {/* HR INBOX / ATTENDANCE APPROVALS */}
            {data.attendanceRequests && data.attendanceRequests.length > 0 && (
              <div style={{ background: "#330000", padding: "20px", borderRadius: "20px", marginBottom: "30px", border: "1px solid #ff4444" }}>
                <h3 style={{ margin: "0 0 15px", color: "#ff4444", fontSize: "14px", display: "flex", alignItems: "center", gap: "10px", fontWeight: "900" }}>
                  <AlertTriangle size={18} /> PENDING ATTENDANCE REQUESTS ({data.attendanceRequests.length})
                </h3>
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {data.attendanceRequests.map((req: any) => {
                    const kapName = data.kapsters.find(k => k.id === req.kapster_id)?.name || "Unknown";
                    return (
                      <div key={req.id} style={{ background: "#000", padding: "15px", borderRadius: "15px", border: "1px solid rgba(255,68,68,0.3)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "10px" }}>
                          <div>
                            <span style={{ fontSize: "16px", fontWeight: "900", color: pColor, textTransform: "uppercase" }}>{kapName}</span>
                            <span style={{ marginLeft: "10px", background: req.request_type === "IN" ? "#00ff88" : req.request_type === "OUT" ? "#ff4444" : "#FFD700", color: "black", padding: "2px 8px", borderRadius: "10px", fontSize: "9px", fontWeight: "bold" }}>
                              {req.request_type}
                            </span>
                          </div>
                          <span style={{ fontSize: "10px", color: stColor }}>{formatCreatedAt(req.created_at)}</span>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "10px" }}>
                          <div style={{ background: "#111", padding: "10px", borderRadius: "10px" }}>
                            <p style={{ margin: "0 0 3px", fontSize: "9px", color: stColor }}>TANGGAL SHIFT</p>
                            <p style={{ margin: 0, fontSize: "12px", color: tColor, fontWeight: "bold" }}>{req.shift_date}</p>
                          </div>
                          <div style={{ background: "#111", padding: "10px", borderRadius: "10px" }}>
                            <p style={{ margin: "0 0 3px", fontSize: "9px", color: stColor }}>WAKTU SEHARUSNYA</p>
                            <p style={{ margin: 0, fontSize: "14px", color: "#00ff88", fontWeight: "bold" }}>{req.actual_time}</p>
                          </div>
                        </div>
                        <div style={{ background: "rgba(255,255,255,0.05)", padding: "15px", borderRadius: "10px", marginBottom: "15px", borderLeft: "3px solid #FFD700" }}>
                          <p style={{ margin: 0, fontSize: "12px", color: tColor, fontStyle: "italic" }}>"{req.reason}"</p>
                        </div>
                        <div style={{ display: "flex", gap: "10px" }}>
                          <button onClick={() => handleApproveRequest(req)} disabled={isProcessing} style={{ flex: 1, background: "#00ff88", color: "black", border: "none", padding: "12px", borderRadius: "10px", fontSize: "12px", fontWeight: "bold", cursor: "pointer", display: "flex", justifyContent: "center", alignItems: "center", gap: "8px" }}>
                            {isProcessing ? <Loader2 size={16} className="animate-spin" /> : <><PlusCircle size={16}/> APPROVE & SINKRON</>}
                          </button>
                          <button onClick={() => handleRejectRequest(req.id)} disabled={isProcessing} style={{ background: "transparent", color: "#ff4444", border: "1px solid #ff4444", padding: "12px 20px", borderRadius: "10px", fontSize: "12px", fontWeight: "bold", cursor: "pointer", display: "flex", justifyContent: "center", alignItems: "center", gap: "8px" }}>
                            {isProcessing ? <Loader2 size={16} className="animate-spin" /> : <><X size={16}/> TOLAK</>}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <button className="btn-gold-min" style={{ marginBottom: "20px", background: pColor, color: "black" }} onClick={async () => {
              const bt = data.settings?.business_type || 'barbershop';
              const defaultRole = ROLE_OPTIONS[bt]?.[0] ?? 'Staff';
              const { error } = await supabase.from("kapsters").insert([{
                name: "New Personnel",
                business_slug: params.slug,
                portfolio_media: [],
                off_days: [],
                service_commissions: { __role: defaultRole }
              }]);
              if (error) {
                alert("[CRITICAL ERROR] Gagal menambahkan personel: " + error.message);
              } else {
                loadAll();
              }
            }}>
              + ADD NEW PERSONNEL
            </button>
            {data.kapsters.map((k, i) => (
              <div key={k.id} style={{ background: "rgba(0,0,0,0.5)", padding: "30px", borderRadius: "30px", marginBottom: "25px", border: `1px solid rgba(255,255,255,0.05)` }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "20px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "15px", flexWrap: "wrap" }}>
                    <input className="input-lux" style={{ fontSize: "20px", fontWeight: "900", border: "none", padding: 0, background: "transparent", textTransform: "uppercase", color: pColor }} value={k.name} onChange={(e) => updateArr("kapsters", i, "name", e.target.value)} placeholder="Nama Personel" />
                    <select 
                      className="input-lux" 
                      style={{ fontSize: "12px", background: "#222", color: pColor, border: `1px solid ${pColor}`, padding: "5px 10px", borderRadius: "10px", width: "150px", margin: 0, cursor: "pointer", fontWeight: "bold" }} 
                      value={k.service_commissions?.__role || (ROLE_OPTIONS[data.settings?.business_type || 'barbershop']?.[0] ?? 'Staff')} 
                      onChange={(e) => updateNestedArr("kapsters", i, "service_commissions", "__role", e.target.value)}
                    >
                      {(ROLE_OPTIONS[data.settings?.business_type || 'barbershop'] || ROLE_OPTIONS['barbershop']).map((roleLabel) => (
                        <option key={roleLabel} value={roleLabel}>{roleLabel}</option>
                      ))}
                    </select>
                  </div>
                  <div style={{ display: "flex", gap: "10px" }}>
                    <button onClick={() => updateNestedArr("kapsters", i, "service_commissions", "__is_hidden", !k.service_commissions?.__is_hidden)} style={{ background: k.service_commissions?.__is_hidden ? "#333" : "#FFD700", color: k.service_commissions?.__is_hidden ? "#888" : "black", border: "none", padding: "8px 15px", borderRadius: "10px", fontSize: "12px", fontWeight: "bold", cursor: "pointer" }}>
                      {k.service_commissions?.__is_hidden ? "HIDDEN (WEB)" : "SHOW (WEB)"}
                    </button>
                    <button onClick={() => updateArr("kapsters", i, "is_available", !k.is_available)} style={{ background: k.is_available ? "#00ff88" : "#330000", color: k.is_available ? "black" : "#ff4444", border: "none", padding: "8px 15px", borderRadius: "10px", fontSize: "12px", fontWeight: "bold", cursor: "pointer" }}>
                      {k.is_available ? "AVAILABLE" : "OFF DAY"}
                    </button>
                    <Trash2 color="red" size={24} style={{ cursor: "pointer" }} onClick={() => { if (confirm("Hapus Kapster Ini?")) { supabase.from("kapsters").delete().eq("id", k.id).then(() => loadAll()); } }} />
                  </div>
                </div>

                <div style={{ display: "flex", gap: "20px", marginBottom: "20px" }}>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "6px" }}>
                    <div className="media-circle" style={{ width: 90, height: 90, background: "#222", borderRadius: "50%", position: "relative", overflow: "hidden", flexShrink: 0, border: `2px solid ${pColor}` }}>
                      <img src={k.profile_pic || "https://via.placeholder.com/150"} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      <label className="upload-icon" style={{ position: "absolute", bottom: 0, right: 0, left: 0, background: "rgba(0,0,0,0.6)", padding: "5px", cursor: "pointer", textAlign: "center" }}>
                        <Camera size={16} color="white" />
                        <input type="file" hidden onChange={(e) => uploadFile(e, k.id, "kapsters", "profile_pic", i)} />
                      </label>
                    </div>
                    {k.profile_pic && (
                      <button onClick={() => deleteFile('kapsters', 'profile_pic', k.id, 'kapsters', i)} style={{ background: 'transparent', border: 'none', color: '#ff4444', cursor: 'pointer', fontSize: '10px', display: 'flex', alignItems: 'center', gap: '3px', padding: 0 }}><Trash2 size={12}/> Hapus</button>
                    )}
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
                    <button
                      onClick={() => {
                        const url = portfolioUrlInput[k.id];
                        if (!url) return;
                        const currentMedia = k.portfolio_media || [];
                        updateArr("kapsters", i, "portfolio_media", [...currentMedia, url]);
                        setPortfolioUrlInput({ ...portfolioUrlInput, [k.id]: "" });
                      }}
                      style={{ background: pColor, color: "black", border: "none", padding: "0 20px", borderRadius: "10px", fontWeight: "bold", cursor: "pointer", whiteSpace: "nowrap", fontSize: "12px" }}
                    >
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
                      const d = day + 1;
                      const fullDateStr = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                      const isOff = (k.off_days || []).includes(fullDateStr);
                      return (
                        <button
                          key={d}
                          onClick={() => { const current = k.off_days || []; updateArr("kapsters", i, "off_days", isOff ? current.filter((x) => x !== fullDateStr) : [...current, fullDateStr]); }}
                          style={{ background: isOff ? "red" : "rgba(0,0,0,0.8)", color: tColor, border: isOff ? "none" : "1px solid rgba(255,255,255,0.05)", borderRadius: "8px", padding: "10px 0", fontSize: "12px", fontWeight: "bold", cursor: "pointer" }}
                        >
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
            <button className="btn-gold-min" style={{ marginBottom: "20px", background: pColor, color: "black" }} onClick={async () => {
              const { error } = await supabase.from("studio_services").insert([{
                name: "New Service",
                price: 0,
                business_slug: params.slug,
                disabled_kapsters: [],
                kapster_prices: {}
              }]);
              if (error) {
                alert("[CRITICAL ERROR] Gagal menambahkan layanan: " + error.message);
              } else {
                loadAll();
              }
            }}>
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
            {/* ✅ FnB CATEGORY MANAGER — Kelola kategori menu FnB, hanya tampil saat business_type === 'fnb' */}
            {data.settings?.business_type === 'fnb' && (() => {
              const fnbCats: string[] = Array.isArray((data.prefs as any)?.fnb_product_categories)
                ? (data.prefs as any).fnb_product_categories
                : ['Espresso Base', 'Blended Base', 'Tea', 'Food', 'Snack', 'Merchandise'];
              return (
                <div style={{ marginBottom: '30px', background: 'linear-gradient(135deg, #0a1a00, #001a0a)', padding: '20px', borderRadius: '20px', border: '1px solid rgba(0,255,136,0.3)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                    <h3 style={{ margin: 0, color: '#00ff88', fontSize: '15px', fontWeight: '900', letterSpacing: '1px' }}>🏷️ KELOLA KATEGORI MENU FnB</h3>
                    <span style={{ fontSize: '10px', color: '#666', fontStyle: 'italic' }}>Kategori ini tampil sebagai filter di Kasir</span>
                  </div>
                  {/* Tampilkan kategori yang sudah ada */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '15px' }}>
                    {fnbCats.map((cat: string) => (
                      <div key={cat} style={{ display: 'flex', alignItems: 'center', gap: '5px', background: 'rgba(0,255,136,0.1)', border: '1px solid rgba(0,255,136,0.4)', padding: '6px 12px', borderRadius: '20px' }}>
                        <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#00ff88' }}>{cat}</span>
                        <button
                          onClick={async () => {
                            if (!confirm(`Hapus kategori "${cat}"?`)) return;
                            const newCats = fnbCats.filter((c: string) => c !== cat);
                            const { error } = await supabase.from('studio_preferences').update({ fnb_product_categories: newCats }).eq('business_slug', params.slug);
                            if (error) alert('[ERROR] Gagal hapus kategori: ' + error.message);
                            else { setData({ ...data, prefs: { ...data.prefs, fnb_product_categories: newCats } as any }); alert(`✅ Kategori "${cat}" berhasil dihapus.`); }
                          }}
                          style={{ background: 'none', border: 'none', color: '#ff4444', cursor: 'pointer', padding: '0', lineHeight: 1, fontSize: '14px', fontWeight: '900' }}
                        >×</button>
                      </div>
                    ))}
                    {fnbCats.length === 0 && <p style={{ color: '#555', fontSize: '11px', margin: 0 }}>Belum ada kategori. Tambahkan di bawah.</p>}
                  </div>
                  {/* Input tambah kategori baru */}
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <input
                      className="input-lux"
                      style={{ margin: 0, flex: 1, fontSize: '13px' }}
                      placeholder="Nama kategori baru (mis: Espresso Base, Matcha, Food)"
                      value={fnbCategoryInput}
                      onChange={(e) => setFnbCategoryInput(e.target.value)}
                      onKeyDown={async (e) => {
                        if (e.key === 'Enter' && fnbCategoryInput.trim()) {
                          const trimmed = fnbCategoryInput.trim();
                          if (fnbCats.includes(trimmed)) return alert('Kategori sudah ada!');
                          const newCats = [...fnbCats, trimmed];
                          setIsSavingFnbCats(true);
                          const { error } = await supabase.from('studio_preferences').update({ fnb_product_categories: newCats }).eq('business_slug', params.slug);
                          setIsSavingFnbCats(false);
                          if (error) alert('[ERROR] Gagal simpan: ' + error.message);
                          else { setData({ ...data, prefs: { ...data.prefs, fnb_product_categories: newCats } as any }); setFnbCategoryInput(''); }
                        }
                      }}
                    />
                    <button
                      disabled={isSavingFnbCats || !fnbCategoryInput.trim()}
                      onClick={async () => {
                        const trimmed = fnbCategoryInput.trim();
                        if (!trimmed) return;
                        if (fnbCats.includes(trimmed)) return alert('Kategori sudah ada!');
                        const newCats = [...fnbCats, trimmed];
                        setIsSavingFnbCats(true);
                        const { error } = await supabase.from('studio_preferences').update({ fnb_product_categories: newCats }).eq('business_slug', params.slug);
                        setIsSavingFnbCats(false);
                        if (error) alert('[ERROR] Gagal simpan: ' + error.message);
                        else { setData({ ...data, prefs: { ...data.prefs, fnb_product_categories: newCats } as any }); setFnbCategoryInput(''); alert(`✅ Kategori "${trimmed}" berhasil ditambahkan!`); }
                      }}
                      style={{ padding: '10px 20px', background: isSavingFnbCats ? '#333' : '#00ff88', color: 'black', border: 'none', borderRadius: '12px', fontWeight: '900', cursor: 'pointer', fontSize: '12px', whiteSpace: 'nowrap' }}
                    >
                      {isSavingFnbCats ? '...' : '+ TAMBAH'}
                    </button>
                  </div>
                  <p style={{ margin: '8px 0 0', fontSize: '10px', color: '#555' }}>💡 Tekan Enter atau klik TAMBAH. Kategori ini langsung aktif di filter kasir FnB.</p>
                </div>
              );
            })()}

            {data.settings?.business_type === 'fnb' && (
              <div style={{ marginBottom: '40px', background: '#111', padding: '20px', borderRadius: '15px', border: '1px solid #333' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                   <h3 style={{ margin: 0, color: '#00ff88', fontSize: '16px' }}>➕ KELOLA ADD-ON (EXTRAS)</h3>
                   <button onClick={async () => { await supabase.from('product_addons').insert([{ business_slug: params.slug, name: 'New Addon', price: 0, category: 'OTHER' }]); loadAll(); }} style={{ background: '#00ff88', color: 'black', border: 'none', padding: '8px 15px', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer', fontSize: '11px' }}>+ TAMBAH ADD-ON</button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '15px' }}>
                   {data.addons.map((add, i) => (
                      <div key={add.id} style={{ background: '#000', border: '1px solid #222', padding: '15px', borderRadius: '10px' }}>
                         <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                           <input className="input-lux" style={{ margin: 0, flex: 2, fontSize: '14px', fontWeight: 'bold' }} placeholder="Nama (Misal: Oat Milk)" value={add.name} onChange={(e) => { const n = [...data.addons]; n[i].name = e.target.value; setData({...data, addons: n}); supabase.from('product_addons').update({name: e.target.value}).eq('id', add.id).then(); }} />
                           <select className="input-lux" style={{ margin: 0, flex: 1, padding: '0 5px' }} value={add.category} onChange={(e) => { const n = [...data.addons]; n[i].category = e.target.value; setData({...data, addons: n}); supabase.from('product_addons').update({category: e.target.value}).eq('id', add.id).then(); }}>
                             <option value="ESPRESSO">Espresso</option>
                             <option value="MILK">Milk</option>
                             <option value="SYRUP">Syrup</option>
                             <option value="TOPPING">Topping</option>
                             <option value="SPICE">Spice</option>
                             <option value="OTHER">Lainnya</option>
                           </select>
                         </div>
                         <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                           <input className="input-lux" style={{ margin: 0, flex: 1 }} type="number" placeholder="+ Harga (Rp)" value={add.price === 0 ? '' : add.price} onChange={(e) => { const v=e.target.value===''?0:parseInt(e.target.value); const n = [...data.addons]; n[i].price = v; setData({...data, addons: n}); supabase.from('product_addons').update({price: v}).eq('id', add.id).then(); }} />
                           <button onClick={() => { if(confirm('Hapus add-on ini?')){ supabase.from('product_addons').delete().eq('id', add.id).then(()=>loadAll()); } }} style={{ background: 'transparent', border: 'none', color: '#ff4444', cursor: 'pointer' }}><Trash2 size={18}/></button>
                         </div>
                      </div>
                   ))}
                </div>
              </div>
            )}
            
            <button className="btn-gold-min" style={{ marginBottom: "20px", background: pColor, color: "black" }} onClick={async () => {
              const { error } = await supabase.from("products_store").insert([{
                name: "New Product",
                price: 0,
                discount_pct: 0,
                base_price: 0,
                stock_qty: 0,
                business_slug: params.slug
              }]);
              if (error) {
                alert("[CRITICAL ERROR] Gagal menambahkan produk: " + error.message);
              } else {
                loadAll();
              }
            }}>
              + ADD PRODUCT
            </button>
            {data.products.map((p, i) => (
              <div key={p.id} className="lux-card" style={{ background: "rgba(0,0,0,0.5)", borderColor: "rgba(255,255,255,0.05)" }}>
                <div style={{ display: "flex", gap: "20px", alignItems: "center" }}>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "6px" }}>
                    <div style={{ width: 100, height: 100, background: "rgba(0,0,0,0.8)", borderRadius: "20px", position: "relative", overflow: "hidden", border: "2px dashed rgba(255,255,255,0.1)" }}>
                      {p.image_url ? <img src={p.image_url} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <Camera size={24} color={stColor} style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)" }} />}
                      <label style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.4)", cursor: "pointer" }}><input type="file" hidden onChange={(e) => uploadFile(e, p.id, "products_store", "image_url", i)} /></label>
                    </div>
                    {p.image_url && (
                      <button onClick={() => deleteFile('products_store', 'image_url', p.id, 'products', i)} style={{ background: 'transparent', border: 'none', color: '#ff4444', cursor: 'pointer', fontSize: '10px', display: 'flex', alignItems: 'center', gap: '3px', padding: 0 }}><Trash2 size={12}/> Hapus</button>
                    )}
                  </div>
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "15px" }}>
                    <input className="input-lux" style={{ margin: 0, fontSize: "16px" }} placeholder="Nama Produk" value={p.name} onChange={(e) => updateArr("products", i, "name", e.target.value)} />
                    {/* ✅ FnB CATEGORY DROPDOWN — hanya tampil saat business_type === 'fnb' */}
                    {data.settings?.business_type === 'fnb' && (() => {
                      const fnbCats: string[] = Array.isArray((data.prefs as any)?.fnb_product_categories)
                        ? (data.prefs as any).fnb_product_categories
                        : ['Espresso Base', 'Blended Base', 'Tea', 'Food', 'Snack', 'Merchandise'];
                      return (
                        <div>
                          <label style={{ fontSize: '10px', color: '#00ff88', fontWeight: 'bold' }}>🏷️ Kategori Menu (FnB)</label>
                          <select
                            className="input-lux"
                            style={{ margin: '4px 0 0', width: '100%' }}
                            value={(p as any).category || ''}
                            onChange={async (e) => {
                              const newCat = e.target.value;
                              updateArr('products', i, 'category', newCat);
                              await supabase.from('products_store').update({ category: newCat || null }).eq('id', p.id);
                            }}
                          >
                            <option value="">-- Pilih Kategori --</option>
                            {fnbCats.map((cat: string) => (
                              <option key={cat} value={cat}>{cat}</option>
                            ))}
                          </select>
                        </div>
                      );
                    })()}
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
                {/* ✅ FnB HPP AUTO-CALCULATE dari BOM — hanya tampil jika ada resep & business_type fnb/clinic */}
                {['fnb', 'clinic'].includes(data.settings?.business_type || '') && (() => {
                  const recipes = data.recipes.filter((r: any) => r.product_id === p.id);
                  if (recipes.length === 0) return null;
                  let hppAuto = 0;
                  const detail: { name: string; qty: number; uom: string; cost: number; subtotal: number; size: number; baseUnit: string }[] = [];
                  recipes.forEach((rec: any) => {
                    const mat = data.rawMaterials.find((m: any) => m.id === rec.material_id);
                    if (mat && (rec.usage_qty || 0) > 0 && (mat.base_cost || 0) > 0) {
                      // Parse package size and base unit from uom (e.g. "1000gram" -> size: 1000, baseUnit: "gram")
                      const uomStr = (mat.uom || "").trim();
                      const match = uomStr.match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
                      let size = 1;
                      let baseUnit = uomStr || "pcs";
                      if (match) {
                        size = parseFloat(match[1]) || 1;
                        baseUnit = match[2] || "pcs";
                      }
                      
                      const subtotal = (rec.usage_qty || 0) * (mat.base_cost / size);
                      hppAuto += subtotal;
                      detail.push({ 
                        name: mat.name || '?', 
                        qty: rec.usage_qty, 
                        uom: mat.uom || 'pcs', 
                        cost: mat.base_cost, 
                        subtotal,
                        size,
                        baseUnit
                      });
                    }
                  });
                  const missingCost = recipes.length - detail.length;
                  const roundedHpp = Math.round(hppAuto);
                  return (
                    <div style={{ background: 'linear-gradient(135deg, #1a0800, #0d0500)', border: '1px solid #ff8800', padding: '15px', borderRadius: '15px', marginTop: '15px' }}>
                      <p style={{ margin: '0 0 12px', fontSize: '12px', color: '#ffaa00', fontWeight: '900', letterSpacing: '0.5px' }}>🧮 HPP AUTO-KALKULASI DARI RESEP BOM</p>
                      {/* Detail per bahan */}
                      <div style={{ marginBottom: '12px', borderRadius: '8px', overflow: 'hidden', border: '1px solid rgba(255,136,0,0.2)' }}>
                        {detail.map((d, idx) => (
                          <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: idx % 2 === 0 ? 'rgba(255,136,0,0.05)' : 'transparent', fontSize: '11px' }}>
                            <span style={{ color: '#ccc', flex: 2 }}>{d.name}</span>
                            <span style={{ color: '#aaa', flex: 2, textAlign: 'center' }}>
                              {d.qty} {d.size > 1 ? `${d.baseUnit} (dari ${d.uom})` : d.uom} × Rp {d.cost.toLocaleString('id-ID')}
                            </span>
                            <span style={{ color: '#ffaa00', fontWeight: 'bold', flex: 1, textAlign: 'right' }}>
                              Rp {Math.round(d.subtotal).toLocaleString('id-ID')}
                            </span>
                          </div>
                        ))}
                      </div>
                      {/* Total HPP + Margin */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,136,0,0.1)', padding: '12px', borderRadius: '10px', gap: '10px' }}>
                        <div>
                          <div style={{ fontSize: '10px', color: '#888', marginBottom: '2px' }}>ESTIMASI HPP TOTAL ({detail.length} bahan)</div>
                          <div style={{ fontSize: '22px', fontWeight: '900', color: '#ff8800' }}>Rp {roundedHpp.toLocaleString('id-ID')}</div>
                          {p.price > 0 && (
                            <div style={{ fontSize: '10px', color: roundedHpp < p.price ? '#00ff88' : '#ff4444', marginTop: '2px' }}>
                              Margin: {(((p.price - roundedHpp) / p.price) * 100).toFixed(1)}% | Profit: Rp {(p.price - roundedHpp).toLocaleString('id-ID')}
                            </div>
                          )}
                        </div>
                        <button
                          onClick={async () => {
                            if (!confirm(`Simpan HPP = Rp ${roundedHpp.toLocaleString('id-ID')} untuk produk "${p.name}"?\nField HPP manual di atas akan diperbarui.`)) return;
                            updateArr('products', i, 'base_price', roundedHpp);
                            const { error } = await supabase.from('products_store').update({ base_price: roundedHpp }).eq('id', p.id);
                            if (error) alert('[ERROR] Gagal simpan HPP: ' + error.message);
                            else alert(`✅ HPP "${p.name}" berhasil diset Rp ${roundedHpp.toLocaleString('id-ID')}`);
                          }}
                          style={{ background: '#ff8800', color: 'black', border: 'none', padding: '10px 14px', borderRadius: '10px', fontWeight: '900', cursor: 'pointer', fontSize: '11px', whiteSpace: 'nowrap', flexShrink: 0 }}
                        >
                          📋 Pakai sebagai HPP
                        </button>
                      </div>
                      {missingCost > 0 && (
                        <p style={{ fontSize: '10px', color: '#ff6644', margin: '8px 0 0' }}>
                          ⚠️ {missingCost} bahan belum memiliki Harga Modal (base_cost) di Tab Gudang. Atur agar kalkulasi HPP akurat 100%.
                        </p>
                      )}
                    </div>
                  );
                })()}
                {/* ✅ STEP 4: STOCK ALERT ENGINE */}
                <div style={{ background: '#001122', border: '2px solid #0088ff', padding: '15px', borderRadius: '15px', marginTop: '15px' }}>
                  <p style={{ margin: '0 0 10px', fontSize: '12px', color: '#4488ff', fontWeight: 'bold' }}>📦 MANAJEMEN STOK (STOCK ALERT)</p>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: '10px', color: '#aaa' }}>Stok Saat Ini (Qty)</label>
                      <input
                        className="input-lux"
                        style={{ margin: '5px 0 0', background: '#000', borderColor: '#0088ff' }}
                        type="number"
                        min={0}
                        placeholder="0"
                        value={(p as any).stock_qty === 0 ? '' : (p as any).stock_qty || ''}
                        onChange={(e) => {
                          const val = e.target.value === '' ? 0 : parseInt(e.target.value);
                          if (val < 0) return; // ✅ VALIDASI: tidak boleh negatif
                          updateArr('products', i, 'stock_qty', val);
                        }}
                      />
                    </div>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: '10px', color: '#aaa' }}>Min. Stok Alert (Qty)</label>
                      <input
                        className="input-lux"
                        style={{ margin: '5px 0 0', background: '#000', borderColor: '#ffaa00' }}
                        type="number"
                        min={1}
                        placeholder="5"
                        value={(p as any).low_stock_threshold === 0 ? '' : (p as any).low_stock_threshold || ''}
                        onChange={(e) => updateArr('products', i, 'low_stock_threshold', e.target.value === '' ? 5 : parseInt(e.target.value))}
                      />
                    </div>
                  </div>
                  {/* Stock Badge */}
                  {((p as any).stock_qty !== undefined) && (
                    <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      {(p as any).stock_qty === 0 ? (
                        <span style={{ background: '#ff0000', color: 'white', padding: '4px 12px', borderRadius: '20px', fontSize: '10px', fontWeight: 'bold' }}>🚫 STOK HABIS — Produk otomatis nonaktif di kasir</span>
                      ) : (p as any).stock_qty <= ((p as any).low_stock_threshold || 5) ? (
                        <span style={{ background: '#ff8800', color: 'white', padding: '4px 12px', borderRadius: '20px', fontSize: '10px', fontWeight: 'bold' }}>⚠️ STOK KRITIS: {(p as any).stock_qty} tersisa</span>
                      ) : (
                        <span style={{ background: '#003300', color: '#00ff88', padding: '4px 12px', borderRadius: '20px', fontSize: '10px', fontWeight: 'bold' }}>✅ STOK AMAN: {(p as any).stock_qty} unit</span>
                      )}
                      {(p as any).last_opname_at && <span style={{ fontSize: '9px', color: '#666' }}>Terakhir opname: {formatCreatedAt((p as any).last_opname_at)}</span>}
                    </div>
                  )}
                  {/* ✅ INSTANT SAVE STOK — tidak perlu SAVE CONFIG global */}
                  <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                    {!p.has_variants && (
                      <button
                        onClick={async () => {
                          const { error } = await supabase.from('products_store').update({ stock_qty: (p as any).stock_qty ?? 0, low_stock_threshold: (p as any).low_stock_threshold ?? 5 }).eq('id', p.id);
                          if (error) alert('[ERROR] Gagal simpan stok: ' + error.message);
                          else alert(`[SUKSES] Stok "${p.name}" berhasil disimpan: ${(p as any).stock_qty ?? 0} unit`);
                        }}
                        style={{ flex: 1, padding: '8px 12px', background: '#001133', color: '#4488ff', border: '1px solid #0088ff', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold', fontSize: '10px' }}
                      >
                        💾 SAVE STOK SAJA
                      </button>
                    )}
                    {!p.has_variants && (
                      <button onClick={() => setOpnameModal({ id: p.id, type: 'PRODUCT', name: p.name })} style={{ flex: 1, padding: '8px 12px', background: '#00ff88', color: 'black', border: 'none', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold', fontSize: '10px' }}>OPNAME / AUDIT STOK</button>
                    )}
                  </div>
                </div>

                
                {/* ✅ STEP 5: VARIANT ENGINE (Retail/Clothing) */}
                <div style={{ background: '#111', border: '1px solid #333', padding: '15px', borderRadius: '15px', marginTop: '15px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                    <input type="checkbox" checked={p.has_variants || false} onChange={(e) => updateArr('products', i, 'has_variants', e.target.checked)} style={{ transform: 'scale(1.5)' }} />
                    <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#fff' }}>Produk ini memiliki Varian (Ukuran/Warna)?</span>
                  </label>
                  
                  {p.has_variants && (
                    <div style={{ marginTop: '15px' }}>
                      <p style={{ margin: '0 0 10px', fontSize: '10px', color: '#ffaa00' }}>*Jika memiliki varian, stok utama di atas akan diabaikan. Gunakan stok varian.</p>
                      {(p.variants_data || []).map((v, vIdx) => (
                        <div key={vIdx} style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '10px', background: '#000', padding: '10px', borderRadius: '10px', border: '1px solid #222' }}>
                          <input className="input-lux" style={{ margin: 0, flex: 2 }} placeholder="SKU Varian (Misal: TS-BLK-M)" value={v.sku || ''} onChange={(e) => { const n = [...(p.variants_data||[])]; n[vIdx].sku = e.target.value; updateArr('products', i, 'variants_data', n); }} />
                          <input className="input-lux" style={{ margin: 0, flex: 2 }} placeholder="Nama (Misal: Hitam - M)" value={v.name || ''} onChange={(e) => { const n = [...(p.variants_data||[])]; n[vIdx].name = e.target.value; updateArr('products', i, 'variants_data', n); }} />
                          <input className="input-lux" style={{ margin: 0, flex: 1 }} type="number" placeholder="Stok" value={v.stock === 0 ? '' : v.stock} onChange={(e) => { const n = [...(p.variants_data||[])]; n[vIdx].stock = e.target.value === '' ? 0 : parseInt(e.target.value); updateArr('products', i, 'variants_data', n); }} />
                          <input className="input-lux" style={{ margin: 0, flex: 1 }} type="number" placeholder="+ Harga" value={v.price_modifier === 0 ? '' : v.price_modifier} onChange={(e) => { const n = [...(p.variants_data||[])]; n[vIdx].price_modifier = e.target.value === '' ? 0 : parseInt(e.target.value); updateArr('products', i, 'variants_data', n); }} />
                          <button onClick={() => setOpnameModal({ id: vIdx, type: 'VARIANT', name: `${p.name} - ${v.name}`, sku: v.sku, product_id: p.id })} style={{ padding: '10px', background: '#00ff88', color: 'black', border: 'none', borderRadius: '5px', cursor: 'pointer', fontSize: '10px', fontWeight: 'bold' }}>OPNAME</button>
                          <Trash2 color="red" size={16} style={{ cursor: "pointer" }} onClick={() => { const n = [...(p.variants_data||[])]; n.splice(vIdx, 1); updateArr('products', i, 'variants_data', n); }} />
                        </div>
                      ))}
                      <button onClick={() => { const n = [...(p.variants_data||[]), { sku: '', name: '', stock: 0, price_modifier: 0 }]; updateArr('products', i, 'variants_data', n); }} className="btn-gold-min" style={{ fontSize: '10px', padding: '8px 15px', background: '#222', color: '#fff', border: '1px dashed #555' }}>+ Tambah Varian</button>
                    </div>
                  )}
                </div>

                {/* ✅ STEP 5: RECIPE ENGINE (F&B / Clinic) */}
                {['fnb', 'clinic'].includes(data.settings?.business_type || '') && (
                  <div style={{ background: '#221100', border: '1px solid #ff8800', padding: '15px', borderRadius: '15px', marginTop: '15px' }}>
                    <p style={{ margin: '0 0 10px', fontSize: '12px', color: '#ffaa00', fontWeight: 'bold' }}>☕ RESEP & KOMPOSISI BAHAN (BOM)</p>
                    <p style={{ margin: '0 0 15px', fontSize: '10px', color: '#aaa' }}>Atur bahan baku yang akan otomatis dikurangi saat produk ini terjual di Kasir.</p>
                    
                    {data.recipes.filter(r => r.product_id === p.id).map((rec, rIdx) => {
                      const materialName = data.rawMaterials.find(m => m.id === rec.material_id)?.name || 'Unknown';
                      const materialUom = data.rawMaterials.find(m => m.id === rec.material_id)?.uom || '';
                      return (
                        <div key={rIdx} style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '10px', background: '#000', padding: '10px', borderRadius: '10px', border: '1px solid #442200' }}>
                          <span style={{ flex: 2, fontSize: '12px', color: '#fff' }}>{materialName}</span>
                          <span style={{ fontSize: '12px', color: '#888' }}>Pakai:</span>
                          <input className="input-lux" style={{ margin: 0, flex: 1 }} type="number" placeholder="Qty" value={rec.usage_qty || ''} onChange={(e) => { const v=e.target.value===''?0:parseFloat(e.target.value); const n=[...data.recipes]; const fIdx = n.findIndex(x=>x.id===rec.id); if(fIdx>-1){ n[fIdx].usage_qty=v; setData({...data, recipes: n}); } }} onBlur={async (e) => { const v=e.target.value===''?0:parseFloat(e.target.value); await supabase.from('product_recipes').update({usage_qty: v}).eq('id', rec.id); loadAll(); }} />
                          <span style={{ fontSize: '12px', color: '#fff' }}>{materialUom}</span>
                          <Trash2 color="red" size={16} style={{ cursor: "pointer", marginLeft: '10px' }} onClick={async () => { if(confirm('Hapus bahan ini dari resep?')){ await supabase.from('product_recipes').delete().eq('id', rec.id); loadAll(); } }} />
                        </div>
                      )
                    })}

                    <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                      <select className="input-lux" style={{ margin: 0, flex: 2 }} id={`material-select-${p.id}`}>
                        <option value="">-- Pilih Bahan Baku --</option>
                        {data.rawMaterials.map(rm => <option key={rm.id} value={rm.id}>{rm.name} ({rm.uom})</option>)}
                      </select>
                      <button onClick={async () => {
                        const sel = document.getElementById(`material-select-${p.id}`) as HTMLSelectElement;
                        if(sel && sel.value) {
                          await supabase.from('product_recipes').insert([{ product_id: p.id, material_id: sel.value, usage_qty: 1 }]);
                          loadAll();
                        }
                      }} className="btn-gold-min" style={{ margin: 0, flex: 1, padding: '10px', background: '#ffaa00', color: '#000' }}>+ Tambah ke Resep</button>
                    </div>
                  </div>
                )}

                <textarea className="input-lux" style={{ marginTop: '20px', height: '80px', fontSize: '14px' }} placeholder="Deskripsi produk..." value={p.description || ''} onChange={(e) => updateArr('products', i, 'description', e.target.value)} />
              </div>
            ))}
          </div>
        )}

        {/* ======================= TAB: GUDANG (Raw Materials) ======================= */}
        {tab === "gudang" && (
          <div style={{ paddingBottom: "100px" }}>
            <h3 className="gold" style={{ fontSize: "16px", marginBottom: "5px", color: pColor }}>
              📦 {data.settings?.business_type === 'fnb' ? 'GUDANG BAHAN BAKU (RAW MATERIAL)' :
                  data.settings?.business_type === 'clinic' ? 'STOK OBAT & BAHAN MEDIS' :
                  data.settings?.business_type === 'mechanic' ? 'STOK SPAREPART & OLI' :
                  data.settings?.business_type === 'retail' ? 'STOK GUDANG & BUFFER' :
                  data.settings?.business_type === 'cleaning' ? 'STOK BAHAN CUCI & KIMIA' :
                  'GUDANG BAHAN BAKU'}
            </h3>
            <p style={{ fontSize: "11px", color: stColor, marginBottom: "20px" }}>
              {data.settings?.business_type === 'fnb' ? 'Kelola stok bahan mentah (Kopi, Susu, Gula, dll) untuk perhitungan resep (HPP) otomatis.' :
               data.settings?.business_type === 'clinic' ? 'Kelola stok obat, serum, dan bahan treatment untuk perhitungan HPP layanan.' :
               data.settings?.business_type === 'mechanic' ? 'Kelola stok sparepart, oli, dan bahan servis per jenis kendaraan.' :
               data.settings?.business_type === 'retail' ? 'Kelola buffer stok barang mentah dan bahan kemasan gudang.' :
               'Kelola stok bahan mentah untuk perhitungan Harga Pokok Produksi (HPP).'}
            </p>
            <button 
              className="btn-gold-min" 
              style={{ marginBottom: "20px", background: pColor, color: "black", width: "100%", padding: "15px", fontSize: "14px", fontWeight: "bold" }} 
              onClick={async () => { 
                const { error } = await supabase.from("raw_materials").insert([{ 
                  name: "Bahan Baru", 
                  uom: "gram", 
                  stock_qty: 0, 
                  base_cost: 0, 
                  business_slug: params.slug 
                }]); 
                if (error) {
                  alert(`[ERROR] Gagal menambah bahan: ${error.message}`);
                  console.error('raw_materials insert error:', error);
                } else {
                  loadAll(); 
                }
              }}
            >
              + TAMBAH BAHAN BAKU
            </button>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '15px' }}>
              {data.rawMaterials.map((rm, i) => (
                <div key={rm.id} style={{ background: '#111', padding: '15px', borderRadius: '15px', border: '1px solid #333' }}>
                  <input className="input-lux" style={{ margin: 0, marginBottom: '10px', fontSize: '14px', fontWeight: 'bold' }} placeholder="Nama Bahan (Misal: Susu UHT)" value={rm.name || ''} onChange={(e) => { const n = [...data.rawMaterials]; n[i].name = e.target.value; setData({...data, rawMaterials: n}); supabase.from('raw_materials').update({name: e.target.value}).eq('id', rm.id).then(); }} />
                  <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: '10px', color: '#888' }}>Satuan (UoM)</label>
                      <input className="input-lux" style={{ margin: 0 }} placeholder="gram / ml / pcs" value={rm.uom || ''} onChange={(e) => { const n = [...data.rawMaterials]; n[i].uom = e.target.value; setData({...data, rawMaterials: n}); supabase.from('raw_materials').update({uom: e.target.value}).eq('id', rm.id).then(); }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: '10px', color: '#888' }}>Total Stok</label>
                      <input className="input-lux" style={{ margin: 0 }} type="number" min={0} placeholder="Stok" value={rm.stock_qty === 0 ? '' : rm.stock_qty} onChange={(e) => { const v = e.target.value===''?0:parseInt(e.target.value); if(v < 0) return; const n = [...data.rawMaterials]; n[i].stock_qty = v; setData({...data, rawMaterials: n}); supabase.from('raw_materials').update({stock_qty: v}).eq('id', rm.id).then(); }} />
                    </div>
                  </div>
                  <div>
                    <label style={{ fontSize: '10px', color: '#888' }}>Harga Modal per Satuan (HPP)</label>
                    <input className="input-lux" style={{ margin: 0, borderColor: '#ff4444' }} type="number" placeholder="Rp per Satuan" value={rm.base_cost === 0 ? '' : rm.base_cost} onChange={(e) => { const v = e.target.value===''?0:parseInt(e.target.value); const n = [...data.rawMaterials]; n[i].base_cost = v; setData({...data, rawMaterials: n}); supabase.from('raw_materials').update({base_cost: v}).eq('id', rm.id).then(); }} />
                  </div>
                  {/* ✅ LOW STOCK THRESHOLD untuk Bahan Baku */}
                  <div>
                    <label style={{ fontSize: '10px', color: '#ffaa00' }}>Min. Alert Stok (Qty)</label>
                    <input className="input-lux" style={{ margin: 0, borderColor: '#ffaa00' }} type="number" min={0} placeholder="0 = tidak aktif" value={rm.low_stock_threshold === 0 ? '' : rm.low_stock_threshold || ''} onChange={(e) => { const v = e.target.value===''?0:parseInt(e.target.value); const n = [...data.rawMaterials]; n[i].low_stock_threshold = v; setData({...data, rawMaterials: n}); supabase.from('raw_materials').update({low_stock_threshold: v}).eq('id', rm.id).then(); }} />
                  </div>
                  {/* Badge Status Stok */}
                  <div style={{ marginTop: '8px' }}>
                    {rm.stock_qty === 0 ? (
                      <span style={{ background: '#ff4444', color: 'white', padding: '4px 10px', borderRadius: '20px', fontSize: '10px', fontWeight: 'bold' }}>🚫 STOK HABIS</span>
                    ) : (rm.low_stock_threshold || 0) > 0 && rm.stock_qty <= (rm.low_stock_threshold || 0) ? (
                      <span style={{ background: '#ff8800', color: 'white', padding: '4px 10px', borderRadius: '20px', fontSize: '10px', fontWeight: 'bold' }}>⚠️ KRITIS: {rm.stock_qty} {rm.uom} tersisa</span>
                    ) : (
                      <span style={{ background: '#003300', color: '#00ff88', padding: '4px 10px', borderRadius: '20px', fontSize: '10px', fontWeight: 'bold' }}>✅ AMAN: {rm.stock_qty} {rm.uom}</span>
                    )}
                    {rm.last_opname_at && <span style={{ marginLeft: '8px', fontSize: '9px', color: '#666' }}>Opname: {formatCreatedAt(rm.last_opname_at)}</span>}
                  </div>
                  <button onClick={() => setOpnameModal({ id: rm.id, type: 'RAW_MATERIAL', name: rm.name })} style={{ width: '100%', padding: '10px', marginTop: '10px', background: '#00ff88', color: 'black', border: 'none', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold' }}>OPNAME / AUDIT STOK</button>
                  <button onClick={() => { if(confirm('Hapus bahan ini?')) { supabase.from('raw_materials').delete().eq('id', rm.id).then(()=>loadAll()); } }} style={{ width: '100%', padding: '10px', marginTop: '10px', background: 'transparent', color: '#ff4444', border: '1px solid #ff4444', borderRadius: '10px', cursor: 'pointer' }}>HAPUS BAHAN</button>
                </div>

              ))}
            </div>

            {data.settings?.business_type === 'fnb' && (
              <>
                <div style={{ marginTop: '30px', background: '#001a11', border: '1px solid #00ff88', padding: '20px', borderRadius: '15px' }}>
                  <h3 style={{ color: '#00ff88', margin: '0 0 15px', fontSize: '14px', textTransform: 'uppercase' }}>📊 KAPASITAS PRODUKSI ESTIMASI</h3>
                  <p style={{ color: '#888', fontSize: '11px', margin: '0 0 15px' }}>Berdasarkan resep yang diatur, stok saat ini cukup untuk:</p>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '10px' }}>
                    {data.products.filter(p => data.recipes.some(r => r.product_id === p.id)).map(p => {
                      let minCapacity = Infinity;
                      let bottleneck = 'Tidak ada';
                      data.recipes.filter(r => r.product_id === p.id).forEach(rec => {
                         const mat = data.rawMaterials.find(m => m.id === rec.material_id);
                         if (mat && rec.usage_qty > 0) {
                            const cap = Math.floor((mat.stock_qty || 0) / rec.usage_qty);
                            if (cap < minCapacity) { minCapacity = cap; bottleneck = mat.name; }
                         }
                      });
                      if (minCapacity === Infinity) minCapacity = 0;
                      return (
                        <div key={p.id} style={{ background: '#000', padding: '15px', borderRadius: '10px', border: '1px solid #003311' }}>
                          <p style={{ margin: '0 0 5px', color: '#fff', fontWeight: 'bold' }}>☕ {p.name} <span style={{ float: 'right', color: '#00ff88' }}>{minCapacity} porsi</span></p>
                          <p style={{ margin: 0, color: minCapacity < 10 ? '#ff4444' : '#666', fontSize: '10px' }}>⚠️ Bottleneck: {bottleneck}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div style={{ marginTop: '30px', background: '#111', border: '1px solid #333', padding: '20px', borderRadius: '15px' }}>
                  <h3 style={{ color: pColor, margin: '0 0 15px', fontSize: '14px', textTransform: 'uppercase' }}>🪑 KELOLA MEJA & QR CODE (SELF-ORDER)</h3>
                  <div style={{ display: 'flex', gap: '15px', alignItems: 'center', marginBottom: '20px' }}>
                     <div style={{ flex: 1 }}>
                       <label style={{ fontSize: '11px', color: '#888' }}>Jumlah Meja Tersedia</label>
                       <div style={{ display: 'flex', gap: '10px' }}>
                         <input className="input-lux" type="number" value={data.settings?.table_count ?? 10} onChange={(e) => setData({...data, settings: {...data.settings, table_count: parseInt(e.target.value) || 0}})} onBlur={async (e) => { const v = parseInt(e.target.value); await supabase.from('studio_settings').update({table_count: v}).eq('business_slug', params.slug); loadAll(); }} style={{ margin: 0, width: '100px' }} />
                         <span style={{ color: '#666', fontSize: '12px', alignSelf: 'center' }}>Meja</span>
                       </div>
                     </div>
                     <button onClick={() => window.print()} style={{ background: pColor, color: 'black', border: 'none', padding: '10px 20px', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer' }}>🖨️ CETAK SEMUA QR</button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '15px' }}>
                     {Array.from({length: data.settings?.table_count || 10}).map((_, i) => {
                        const tableNum = i + 1;
                        const qrUrl = typeof window !== 'undefined' ? `${window.location.origin}/${params.slug}?table=${tableNum}` : '';
                        const qrImgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(qrUrl)}`;
                        return (
                          <div key={tableNum} style={{ background: '#000', border: '1px solid #222', borderRadius: '10px', padding: '15px', textAlign: 'center' }}>
                             <h4 style={{ margin: '0 0 10px', color: 'white' }}>MEJA {tableNum}</h4>
                             {qrUrl && <img src={qrImgUrl} alt={`QR Meja ${tableNum}`} style={{ width: '100%', height: 'auto', borderRadius: '5px', marginBottom: '10px' }} />}
                             {qrUrl && <a href={qrImgUrl} download={`QR_Meja_${tableNum}.png`} target="_blank" style={{ display: 'block', background: '#222', color: 'white', textDecoration: 'none', padding: '5px', borderRadius: '5px', fontSize: '10px' }}>DOWNLOAD PNG</a>}
                          </div>
                        )
                     })}
                  </div>
                </div>
              </>
            )}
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
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "6px" }}>
                    <div style={{ width: 80, height: 100, background: "rgba(0,0,0,0.8)", borderRadius: "10px", position: "relative", overflow: "hidden", border: "1px dashed rgba(255,255,255,0.1)" }}>
                      {a.image_url ? <img src={a.image_url} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <GraduationCap size={20} color={stColor} style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)" }} />}
                      <label style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.4)", cursor: "pointer" }}><input type="file" hidden onChange={(e) => uploadFile(e, a.id, "studio_academy", "image_url", i)} /></label>
                    </div>
                    {a.image_url && (
                      <button onClick={() => deleteFile('studio_academy', 'image_url', a.id, 'academy', i)} style={{ background: 'transparent', border: 'none', color: '#ff4444', cursor: 'pointer', fontSize: '10px', display: 'flex', alignItems: 'center', gap: '3px', padding: 0 }}><Trash2 size={12}/> Hapus</button>
                    )}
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
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "6px" }}>
                    <div style={{ width: 80, height: 100, background: "rgba(0,0,0,0.8)", borderRadius: "10px", position: "relative", overflow: "hidden", border: "1px dashed rgba(255,255,255,0.1)" }}>
                      {c.image_url ? <img src={c.image_url} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <ImageIcon size={20} color={stColor} style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)" }} />}
                      <label style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.4)", cursor: "pointer" }}><input type="file" hidden onChange={(e) => uploadFile(e, c.id, "studio_collections", "image_url", i)} /></label>
                    </div>
                    {c.image_url && (
                      <button onClick={() => deleteFile('studio_collections', 'image_url', c.id, 'collections', i)} style={{ background: 'transparent', border: 'none', color: '#ff4444', cursor: 'pointer', fontSize: '10px', display: 'flex', alignItems: 'center', gap: '3px', padding: 0 }}><Trash2 size={12}/> Hapus</button>
                    )}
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
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
                  <div style={{ position: "relative", display: "inline-block" }}>
                    <img src={data.wallet.qr_url} style={{ width: "100%", maxWidth: "250px", borderRadius: "20px" }} />
                  </div>
                  <div style={{ display: "flex", gap: "10px" }}>
                    <label className="btn-gold" style={{ background: "rgba(0,0,0,0.8)", color: "white", padding: "10px 20px", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "6px", border: "1px solid rgba(255,255,255,0.1)", fontSize: "12px" }}>
                      <UploadCloud size={14}/> GANTI QR
                      <input type="file" hidden onChange={(e) => uploadFile(e, null, "studio_wallets", "qr_url")} />
                    </label>
                    <button onClick={() => deleteFile('studio_wallets', 'qr_url', null, 'wallet')} style={{ background: "#330000", color: "#ff4444", border: "1px solid #ff4444", padding: "10px 20px", borderRadius: "30px", cursor: "pointer", fontWeight: "bold", fontSize: "12px", display: "inline-flex", alignItems: "center", gap: "6px" }}><Trash2 size={14}/> HAPUS QR</button>
                  </div>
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

        {/* ======================= TAB: AUDIT STOK ======================= */}
        {tab === "audit" && (
          <div style={{ paddingBottom: "100px" }}>

            {/* SECTION 1: INVENTORY ALERT DASHBOARD */}
            <div style={{ marginBottom: "30px" }}>
              <h3 className="gold" style={{ fontSize: "14px", marginBottom: "15px", color: pColor, display: "flex", alignItems: "center", gap: "8px" }}>
                <AlertTriangle size={16} /> INVENTORY ALERT CENTER
              </h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "10px", marginBottom: "20px" }}>
                {[
                  { label: "🚫 STOK HABIS", count: data.products.filter(p => !p.has_variants && (p.stock_qty ?? -1) === 0).length, bg: "#330000", border: "#ff4444", color: "#ff4444" },
                  { label: "⚠️ KRITIS", count: data.products.filter(p => !p.has_variants && (p.stock_qty ?? 0) > 0 && (p.stock_qty ?? 999) <= (p.low_stock_threshold || 5)).length + data.rawMaterials.filter(rm => (rm.low_stock_threshold || 0) > 0 && rm.stock_qty > 0 && rm.stock_qty <= (rm.low_stock_threshold || 0)).length, bg: "#332200", border: "#ff8800", color: "#ff8800" },
                  { label: "✅ AMAN", count: data.products.filter(p => !p.has_variants && (p.stock_qty ?? 0) > (p.low_stock_threshold || 5)).length + data.rawMaterials.filter(rm => rm.stock_qty > (rm.low_stock_threshold || 0)).length, bg: "#002200", border: "#00ff88", color: "#00ff88" }
                ].map(item => (
                  <div key={item.label} style={{ background: item.bg, border: `1px solid ${item.border}`, padding: "15px", borderRadius: "15px", textAlign: "center" }}>
                    <p style={{ margin: "0 0 5px", fontSize: "10px", color: item.color, fontWeight: "bold" }}>{item.label}</p>
                    <h3 style={{ margin: 0, fontSize: "28px", color: item.color, fontWeight: "900" }}>{item.count}</h3>
                  </div>
                ))}
              </div>
              {(() => {
                const alerts = [
                  ...data.products.filter(p => !p.has_variants && p.stock_qty !== undefined && (p.stock_qty ?? 999) <= (p.low_stock_threshold || 5)).map(p => ({ name: p.name, stock: p.stock_qty ?? 0, threshold: p.low_stock_threshold || 5, type: 'PRODUK', uom: 'unit' })),
                  ...data.rawMaterials.filter(rm => (rm.low_stock_threshold || 0) > 0 && rm.stock_qty <= (rm.low_stock_threshold || 0)).map(rm => ({ name: rm.name, stock: rm.stock_qty, threshold: rm.low_stock_threshold || 0, type: 'BAHAN BAKU', uom: rm.uom }))
                ];
                if (alerts.length === 0) return (
                  <div style={{ background: "#001a00", border: "1px dashed #00ff88", padding: "20px", borderRadius: "15px", textAlign: "center" }}>
                    <p style={{ color: "#00ff88", margin: 0, fontSize: "13px", fontWeight: "bold" }}>✅ Semua stok dalam kondisi AMAN. Tidak ada item yang perlu perhatian saat ini.</p>
                  </div>
                );
                return (
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {alerts.map((item, idx) => (
                      <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: item.stock === 0 ? "#330000" : "#332200", border: `1px solid ${item.stock === 0 ? "#ff4444" : "#ff8800"}`, padding: "12px 18px", borderRadius: "12px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <span style={{ fontSize: "13px", fontWeight: "bold", color: "white" }}>{item.name}</span>
                          <span style={{ background: "#333", color: "#aaa", padding: "2px 8px", borderRadius: "8px", fontSize: "9px", fontWeight: "bold" }}>{item.type}</span>
                        </div>
                        {item.stock === 0
                          ? <span style={{ background: "#ff4444", color: "white", padding: "4px 14px", borderRadius: "20px", fontSize: "11px", fontWeight: "bold" }}>🚫 HABIS</span>
                          : <span style={{ background: "#ff8800", color: "white", padding: "4px 14px", borderRadius: "20px", fontSize: "11px", fontWeight: "bold" }}>⚠️ {item.stock} {item.uom} tersisa</span>
                        }
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>

            {/* SECTION 2: STOCK TAKE MODE */}
            <div style={{ marginBottom: "30px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px" }}>
                <h3 className="gold" style={{ fontSize: "14px", margin: 0, color: pColor, display: "flex", alignItems: "center", gap: "8px" }}>
                  <PackageSearch size={16} /> STOCK TAKE MODE (OPNAME MASSAL)
                </h3>
                <button
                  onClick={() => { setStockTakeMode(!stockTakeMode); setStockTakeData({}); }}
                  style={{ background: stockTakeMode ? "#440000" : pColor, color: stockTakeMode ? "#ff4444" : "black", border: stockTakeMode ? "1px solid #ff4444" : "none", padding: "10px 20px", borderRadius: "15px", fontWeight: "bold", cursor: "pointer", fontSize: "12px" }}
                >
                  {stockTakeMode ? "❌ BATAL" : "🔄 MULAI STOCK TAKE"}
                </button>
              </div>
              {stockTakeMode && (
                <div style={{ background: "#001122", border: "2px solid #0088ff", padding: "20px", borderRadius: "20px" }}>
                  <p style={{ margin: "0 0 15px", color: "#4488ff", fontSize: "12px", fontWeight: "bold" }}>
                    ⚠️ MODE STOCK TAKE AKTIF — Masukkan stok fisik aktual per item. Sistem otomatis menghitung selisih &amp; membuat log audit.
                  </p>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "10px", marginBottom: "20px" }}>
                    {[
                      ...data.products.filter(p => !p.has_variants && p.stock_qty !== undefined).map(p => ({ id: p.id, name: p.name, systemStock: p.stock_qty ?? 0, type: 'PRODUCT' as const, uom: 'unit' })),
                      ...data.rawMaterials.map(rm => ({ id: rm.id, name: rm.name, systemStock: rm.stock_qty, type: 'RAW_MATERIAL' as const, uom: rm.uom }))
                    ].map(item => {
                      const physicalStock = stockTakeData[item.id];
                      const diff = physicalStock !== undefined ? physicalStock - item.systemStock : null;
                      const diffColor = diff === null ? "#555" : diff === 0 ? "#00ff88" : diff > 0 ? "#4488ff" : "#ff4444";
                      return (
                        <div key={item.id} style={{ background: "#000", border: `1px solid ${diff !== null && diff !== 0 ? diffColor : "#333"}`, padding: "12px", borderRadius: "12px" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                            <span style={{ fontSize: "12px", fontWeight: "bold", color: "white" }}>{item.name}</span>
                            <span style={{ fontSize: "9px", color: "#888", background: "#222", padding: "2px 6px", borderRadius: "6px" }}>{item.type === 'PRODUCT' ? 'PRODUK' : 'BAHAN'}</span>
                          </div>
                          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                            <div style={{ flex: 1, textAlign: "center" }}>
                              <p style={{ margin: 0, fontSize: "9px", color: "#888" }}>SISTEM</p>
                              <p style={{ margin: 0, fontSize: "18px", color: "#aaa", fontWeight: "bold" }}>{item.systemStock}</p>
                            </div>
                            <div style={{ flex: 1 }}>
                              <p style={{ margin: 0, fontSize: "9px", color: "#4488ff", textAlign: "center", marginBottom: "4px" }}>FISIK</p>
                              <input type="number" min={0} className="input-lux" style={{ margin: 0, textAlign: "center", borderColor: "#0088ff", padding: "8px" }}
                                placeholder={String(item.systemStock)}
                                value={stockTakeData[item.id] !== undefined ? stockTakeData[item.id] : ""}
                                onChange={(e) => {
                                  if (e.target.value === "") { setStockTakeData(prev => { const n = { ...prev }; delete n[item.id]; return n; }); return; }
                                  const val = parseInt(e.target.value);
                                  if (isNaN(val) || val < 0) return;
                                  setStockTakeData(prev => ({ ...prev, [item.id]: val }));
                                }}
                              />
                            </div>
                            <div style={{ flex: 1, textAlign: "center" }}>
                              <p style={{ margin: 0, fontSize: "9px", color: "#888" }}>SELISIH</p>
                              <p style={{ margin: 0, fontSize: "18px", fontWeight: "bold", color: diffColor }}>{diff === null ? "-" : diff > 0 ? `+${diff}` : diff}</p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {Object.keys(stockTakeData).length > 0 && (
                    <button
                      disabled={isProcessing}
                      onClick={async () => {
                        const changedItems = Object.keys(stockTakeData).filter(id => {
                          const p = data.products.find(x => x.id === id);
                          const r = data.rawMaterials.find(x => x.id === id);
                          const sys = p ? (p.stock_qty ?? 0) : r ? r.stock_qty : 0;
                          return stockTakeData[id] !== sys;
                        });
                        if (changedItems.length === 0) return alert("Tidak ada perubahan stok yang terdeteksi.");
                        if (!confirm(`Submit Stock Take?\n${changedItems.length} item akan diupdate dan log audit akan dibuat otomatis.`)) return;
                        setIsProcessing(true);
                        try {
                          const nowIso = new Date().toISOString();
                          for (const itemId of changedItems) {
                            const physicalQty = stockTakeData[itemId];
                            const product = data.products.find(p => p.id === itemId);
                            const rawMat = data.rawMaterials.find(r => r.id === itemId);
                            if (product) {
                              const currentStock = product.stock_qty ?? 0;
                              const diff = physicalQty - currentStock;
                              await supabase.from("products_store").update({ stock_qty: physicalQty, last_opname_at: nowIso }).eq("id", itemId);
                              await supabase.from("inventory_audit_logs").insert([{ business_slug: params.slug, item_type: 'PRODUCT', item_id: itemId, item_name: product.name, previous_stock: currentStock, new_stock: physicalQty, adjustment_qty: diff, reason_code: 'ADJUSTMENT', notes: `[STOCK TAKE] Koreksi stok fisik vs sistem. Selisih: ${diff > 0 ? '+' : ''}${diff}`, reported_by: 'ADMIN' }]);
                            } else if (rawMat) {
                              const currentStock = rawMat.stock_qty;
                              const diff = physicalQty - currentStock;
                              await supabase.from("raw_materials").update({ stock_qty: physicalQty, last_opname_at: nowIso }).eq("id", itemId);
                              await supabase.from("inventory_audit_logs").insert([{ business_slug: params.slug, item_type: 'RAW_MATERIAL', item_id: itemId, item_name: rawMat.name, previous_stock: currentStock, new_stock: physicalQty, adjustment_qty: diff, reason_code: 'ADJUSTMENT', notes: `[STOCK TAKE] Koreksi stok fisik vs sistem. Selisih: ${diff > 0 ? '+' : ''}${diff}`, reported_by: 'ADMIN' }]);
                            }
                          }
                          alert(`[SUKSES] Stock Take selesai!\n${changedItems.length} item diperbarui & log audit dibuat.`);
                          setStockTakeMode(false);
                          setStockTakeData({});
                          loadAll();
                        } catch (e: any) {
                          alert("[ERROR] Gagal Stock Take: " + e.message);
                        } finally { setIsProcessing(false); }
                      }}
                      style={{ width: "100%", background: "#00ff88", color: "black", border: "none", padding: "15px", borderRadius: "15px", fontWeight: "bold", cursor: "pointer", fontSize: "14px", display: "flex", justifyContent: "center", alignItems: "center", gap: "10px" }}
                    >
                      {isProcessing ? <><Loader2 size={18} className="animate-spin" /> Memproses...</> : <><PackageSearch size={18} /> 💾 SUBMIT STOCK TAKE ({Object.keys(stockTakeData).length} item diubah)</>}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* SECTION 3: AUDIT LOG TABLE */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px" }}>
                <h3 className="gold" style={{ fontSize: "14px", margin: 0, color: pColor, display: "flex", alignItems: "center", gap: "8px" }}>
                  <FileText size={16} /> HISTORI LOG AUDIT ({filteredAuditLogs.length} catatan)
                </h3>
                <button
                  onClick={() => {
                    let csv = "TGL AUDIT,NAMA ITEM,TIPE,ALASAN,STOK SEBELUM,STOK SESUDAH,SELISIH,CATATAN,DILAPORKAN OLEH\n";
                    filteredAuditLogs.forEach(log => {
                      csv += `${sanitizeCSV(formatCreatedAt(log.created_at))},${sanitizeCSV(log.item_name)},${sanitizeCSV(log.item_type)},${sanitizeCSV(log.reason_code)},${log.previous_stock},${log.new_stock},${log.adjustment_qty > 0 ? '+' : ''}${log.adjustment_qty},${sanitizeCSV(log.notes)},${sanitizeCSV(log.reported_by)}\n`;
                    });
                    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                    const link = document.createElement("a");
                    link.href = URL.createObjectURL(blob);
                    link.download = `AUDIT_LOG_${params.slug.toUpperCase()}_${new Date().toISOString().substring(0, 10)}.csv`;
                    link.click();
                  }}
                  style={{ background: "#003300", color: "#00ff88", border: "1px solid #00ff88", padding: "10px 20px", borderRadius: "12px", fontWeight: "bold", cursor: "pointer", fontSize: "11px" }}
                >
                  📤 EXPORT CSV
                </button>
              </div>

              {/* Filter Controls */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "8px", marginBottom: "20px", background: "rgba(0,0,0,0.5)", padding: "15px", borderRadius: "15px", border: "1px solid rgba(255,255,255,0.05)" }}>
                <select className="input-lux" style={{ margin: 0, fontSize: "11px" }} value={auditFilter.itemType} onChange={e => setAuditFilter(prev => ({ ...prev, itemType: e.target.value }))}>
                  <option value="ALL">🗂️ Semua Tipe</option>
                  <option value="PRODUCT">📦 Produk</option>
                  <option value="RAW_MATERIAL">🧪 Bahan Baku</option>
                  <option value="VARIANT">🏷️ Varian</option>
                </select>
                <select className="input-lux" style={{ margin: 0, fontSize: "11px" }} value={auditFilter.reasonCode} onChange={e => setAuditFilter(prev => ({ ...prev, reasonCode: e.target.value }))}>
                  <option value="ALL">📋 Semua Alasan</option>
                  <option value="RESTOCK">📥 Restock</option>
                  <option value="EXPIRED">🗑️ Kadaluarsa</option>
                  <option value="DAMAGED">💥 Rusak</option>
                  <option value="LOST">❓ Hilang</option>
                  <option value="STAFF_USE">👥 Internal</option>
                  <option value="ADJUSTMENT">🔧 Koreksi</option>
                  <option value="TRANSFER_IN">➡️ Transfer Masuk</option>
                  <option value="TRANSFER_OUT">⬅️ Transfer Keluar</option>
                  <option value="PROMO">🎁 Promo/Sampel</option>
                  <option value="SALES_POS">🛒 Terjual POS</option>
                </select>
                <input type="date" className="input-lux" style={{ margin: 0, fontSize: "11px" }} value={auditFilter.dateFrom} onChange={e => setAuditFilter(prev => ({ ...prev, dateFrom: e.target.value }))} />
                <input type="date" className="input-lux" style={{ margin: 0, fontSize: "11px" }} value={auditFilter.dateTo} onChange={e => setAuditFilter(prev => ({ ...prev, dateTo: e.target.value }))} />
                <input className="input-lux" style={{ margin: 0, fontSize: "11px" }} placeholder="🔍 Cari nama item..." value={auditFilter.searchText} onChange={e => setAuditFilter(prev => ({ ...prev, searchText: e.target.value }))} />
                <button onClick={() => setAuditFilter({ itemType: 'ALL', reasonCode: 'ALL', dateFrom: '', dateTo: '', searchText: '' })} style={{ background: "transparent", color: "#888", border: "1px dashed #444", borderRadius: "12px", padding: "10px", cursor: "pointer", fontSize: "11px", fontWeight: "bold" }}>🔄 Reset</button>
              </div>

              {filteredAuditLogs.length === 0 ? (
                <div style={{ background: "rgba(0,0,0,0.5)", padding: "40px", textAlign: "center", borderRadius: "20px", border: "1px dashed rgba(255,255,255,0.1)" }}>
                  <PackageSearch size={40} color={stColor} style={{ marginBottom: "15px" }} />
                  <p style={{ color: stColor, fontSize: "13px" }}>Belum ada log audit yang sesuai filter. Log akan muncul setelah opname dilakukan.</p>
                </div>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", fontSize: "11px", textAlign: "left", borderCollapse: "collapse", minWidth: "750px" }}>
                    <thead>
                      <tr style={{ background: "rgba(0,0,0,0.8)" }}>
                        {["TANGGAL", "ITEM", "TIPE", "ALASAN", "SEBELUM", "SESUDAH", "Δ QTY", "CATATAN", "AKSI"].map(h => (
                           <th key={h} style={{ padding: "10px 8px", color: pColor, fontWeight: "900", fontSize: "10px", whiteSpace: "nowrap", borderBottom: `1px solid rgba(255,255,255,0.1)`, textAlign: h === "AKSI" ? "center" : "left" }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredAuditLogs.map((log, idx) => {
                        const isPos = log.adjustment_qty > 0;
                        const reasonEmoji: Record<string, string> = { RESTOCK: "📥", EXPIRED: "🗑️", DAMAGED: "💥", LOST: "❓", STAFF_USE: "👥", ADJUSTMENT: "🔧", TRANSFER_IN: "➡️", TRANSFER_OUT: "⬅️", PROMO: "🎁", SALES_POS: "🛒" };
                        return (
                          <tr key={log.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.05)", background: idx % 2 === 0 ? "rgba(0,0,0,0.3)" : "transparent" }}>
                            <td style={{ padding: "10px 8px", color: stColor, whiteSpace: "nowrap" }}>{formatCreatedAt(log.created_at)}</td>
                            <td style={{ padding: "10px 8px", color: tColor, fontWeight: "bold", maxWidth: "150px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{log.item_name}{log.variant_sku && <span style={{ color: stColor, fontSize: "9px", display: "block" }}>SKU: {log.variant_sku}</span>}</td>
                            <td style={{ padding: "10px 8px" }}><span style={{ background: log.item_type === 'PRODUCT' ? "#001133" : log.item_type === 'RAW_MATERIAL' ? "#110033" : "#003311", color: log.item_type === 'PRODUCT' ? "#4488ff" : log.item_type === 'RAW_MATERIAL' ? "#aa88ff" : "#00ff88", padding: "2px 8px", borderRadius: "8px", fontSize: "9px", fontWeight: "bold" }}>{log.item_type}</span></td>
                            <td style={{ padding: "10px 8px", whiteSpace: "nowrap" }}><span style={{ fontSize: "12px" }}>{reasonEmoji[log.reason_code] || "📝"}</span> <span style={{ color: stColor, fontSize: "10px" }}>{log.reason_code}</span></td>
                            <td style={{ padding: "10px 8px", color: stColor, textAlign: "right" }}>{log.previous_stock}</td>
                            <td style={{ padding: "10px 8px", color: tColor, fontWeight: "bold", textAlign: "right" }}>{log.new_stock}</td>
                            <td style={{ padding: "10px 8px", textAlign: "right", fontWeight: "bold", color: isPos ? "#00ff88" : "#ff4444" }}>{isPos ? "+" : ""}{log.adjustment_qty}</td>
                            <td style={{ padding: "10px 8px", color: stColor, fontSize: "10px", maxWidth: "180px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={log.notes}>{log.notes || "-"}</td>
                            <td style={{ padding: "10px 8px", textAlign: "center" }}>
                              <button 
                                onClick={async () => {
                                  if (!confirm(`Apakah Anda yakin ingin menghapus catatan log audit untuk "${log.item_name}" secara permanen?\nTindakan ini tidak dapat dibatalkan.`)) return;
                                  setIsProcessing(true);
                                  try {
                                    const { error } = await supabase
                                      .from('inventory_audit_logs')
                                      .delete()
                                      .eq('id', log.id);
                                    if (error) {
                                      alert('[ERROR] Gagal menghapus log audit: ' + error.message);
                                    } else {
                                      alert('✅ Catatan log audit berhasil dihapus.');
                                      loadAll();
                                    }
                                  } catch (err: any) {
                                    alert('[ERROR] Terjadi kesalahan: ' + err.message);
                                  } finally {
                                    setIsProcessing(false);
                                  }
                                }}
                                disabled={isProcessing}
                                style={{
                                  background: 'transparent',
                                  border: 'none',
                                  cursor: 'pointer',
                                  padding: '4px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  opacity: isProcessing ? 0.5 : 1
                                }}
                                title="Hapus Log Audit"
                              >
                                <Trash2 size={14} color="#ff4444" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        </div>
      )}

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

      {/* MODAL: INVENTORY AUDIT / OPNAME STOK */}
      {opnameModal && (
        <div className="modal-overlay" onClick={() => !isProcessing && setOpnameModal(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.9)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="lux-card" style={{ width: "100%", maxWidth: "450px", background: cBg, padding: "25px", borderRadius: '25px', border: `1px solid ${pColor}` }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "15px", alignItems: 'center' }}>
              <h2 className="gold" style={{ margin: 0, color: pColor, fontSize: '18px' }}>📦 OPNAME STOK (AUDIT)</h2>
              <X style={{ cursor: "pointer", color: tColor }} onClick={() => !isProcessing && setOpnameModal(null)} />
            </div>
            
            <p style={{ margin: '0 0 15px', color: stColor, fontSize: '12px' }}>
              Penyesuaian stok untuk: <strong style={{ color: pColor }}>{opnameModal.name}</strong><br/>
              Tipe: <span style={{ color: '#4488ff' }}>{opnameModal.type}</span> {opnameModal.sku ? `(SKU: ${opnameModal.sku})` : ''}
            </p>

            {/* Stok saat ini */}
            {(() => {
              const currentStk = opnameModal.type === 'RAW_MATERIAL'
                ? data.rawMaterials.find(r => r.id === opnameModal.id)?.stock_qty ?? 0
                : opnameModal.type === 'PRODUCT'
                ? data.products.find(p => p.id === opnameModal.id)?.stock_qty ?? 0
                : null;
              if (currentStk !== null) return (
                <div style={{ background: '#001122', border: '1px solid #0088ff', padding: '10px 15px', borderRadius: '10px', marginBottom: '15px', display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '12px', color: '#888' }}>Stok Saat Ini:</span>
                  <strong style={{ fontSize: '16px', color: currentStk === 0 ? '#ff4444' : currentStk <= 5 ? '#ff8800' : '#00ff88' }}>{currentStk} unit</strong>
                </div>
              );
              return null;
            })()}

            <div style={{ marginBottom: '15px' }}>
              <label style={{ fontSize: '12px', color: '#888' }}>Alasan / Kategori Penyesuaian *</label>
              <select className="input-lux" style={{ margin: '5px 0' }} value={opnameForm.reasonCode} onChange={(e) => setOpnameForm({ ...opnameForm, reasonCode: e.target.value })}>
                <optgroup label="➕ TAMBAH STOK">
                  <option value="RESTOCK">📥 Restock (Barang Masuk)</option>
                  <option value="TRANSFER_IN">➡️ Transfer Masuk (dari Cabang Lain)</option>
                </optgroup>
                <optgroup label="➖ KURANGI STOK">
                  <option value="EXPIRED">🗑️ Kedaluwarsa / Basi (Minus)</option>
                  <option value="DAMAGED">💥 Rusak / Tumpah (Minus)</option>
                  <option value="LOST">❓ Hilang / Selisih Stok (Minus)</option>
                  <option value="STAFF_USE">👥 Konsumsi Internal (Minus)</option>
                  <option value="TRANSFER_OUT">⬅️ Transfer Keluar (ke Cabang Lain)</option>
                  <option value="PROMO">🎁 Sampel / Produk Promosi Gratis</option>
                </optgroup>
                <optgroup label="🔧 KOREKSI">
                  <option value="ADJUSTMENT">🔧 Koreksi Sistem (Bisa + atau -)</option>
                </optgroup>
              </select>
              <p style={{ margin: '3px 0 0', fontSize: '10px', color: opnameForm.reasonCode === 'RESTOCK' || opnameForm.reasonCode === 'TRANSFER_IN' ? '#00ff88' : opnameForm.reasonCode === 'ADJUSTMENT' ? '#ffaa00' : '#ff8888', fontWeight: 'bold' }}>
                {opnameForm.reasonCode === 'RESTOCK' || opnameForm.reasonCode === 'TRANSFER_IN' ? '➕ Stok akan DITAMBAH' : opnameForm.reasonCode === 'ADJUSTMENT' ? '⚠️ Masukkan angka positif (akan ditambah) atau negatif via catatan' : '➖ Stok akan DIKURANGI'}
              </p>
            </div>

            <div style={{ marginBottom: '15px' }}>
              <label style={{ fontSize: '12px', color: '#888' }}>Jumlah Penyesuaian (Qty) *</label>
              <input type="number" className="input-lux" style={{ margin: '5px 0', borderColor: opnameForm.reasonCode === 'RESTOCK' ? '#00ff88' : '#ff4444' }} placeholder={`Berapa banyak yang ${opnameForm.reasonCode === 'RESTOCK' ? 'ditambah' : 'dikurangi'}?`} value={opnameForm.adjustmentQty} onChange={(e) => setOpnameForm({ ...opnameForm, adjustmentQty: e.target.value })} />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ fontSize: '12px', color: '#888' }}>Catatan Detail (Wajib untuk Audit) *</label>
              <textarea className="input-lux" style={{ margin: '5px 0', height: '80px', fontSize: '14px' }} placeholder="Contoh: Susu tumpah tersenggol barista saat shift pagi..." value={opnameForm.notes} onChange={(e) => setOpnameForm({ ...opnameForm, notes: e.target.value })} />
            </div>

            <button onClick={handleOpnameSubmit} disabled={isProcessing || !opnameForm.adjustmentQty || !opnameForm.notes} style={{ width: "100%", background: opnameForm.adjustmentQty && opnameForm.notes ? pColor : "rgba(0,0,0,0.5)", color: "black", fontWeight: "bold", padding: "15px", borderRadius: "15px", border: "none", cursor: opnameForm.adjustmentQty && opnameForm.notes ? "pointer" : "not-allowed" }}>
              {isProcessing ? "Menyimpan Audit..." : "SIMPAN OPNAME & CATAT LOG"}
            </button>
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
              <img src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${cardModal.member_id}`} alt="QR Code" style={{ width: "150px", height: "150px", margin: "0 auto 10px", display: "block" }} />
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
            <p style={{ color: "#888", fontSize: "12px", marginBottom: "20px" }}>Menu '<span style={{ color: '#ff4444', fontWeight: '900' }}>{(pinModalForMenu?.key || '').toUpperCase()}</span>' telah dikunci oleh Otoritas Pusat. Masukkan PIN untuk membuka akses.</p>
            <input autoFocus type="password" value={inputMenuPin} onChange={(e) => setInputMenuPin(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && verifyMenuPin()} placeholder="Masukkan PIN" style={{ width: "100%", padding: "15px", background: "#111", color: "white", border: "1px solid #333", borderRadius: "10px", textAlign: "center", fontSize: "18px", letterSpacing: "5px", outline: "none", marginBottom: "20px", fontWeight: "bold", boxSizing: "border-box" }} />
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

              {data.settings?.business_type === 'fnb' && (
                <div style={{ background: "rgba(0,0,0,0.5)", padding: "20px", borderRadius: "15px", border: "1px solid rgba(255,255,255,0.05)" }}>
                  <p style={{ fontSize: "12px", color: pColor, marginBottom: "15px", fontWeight: "bold" }}>✍️ TEKS HERO / TAGLINE UTAMA (FnB)</p>
                  
                  <div style={{ marginBottom: "15px" }}>
                    <label style={{ fontSize: "10px", color: stColor, display: "block", marginBottom: "5px" }}>Tagline Utama (Kosongkan jika ingin dihilangkan)</label>
                    <input 
                      className="input-lux" 
                      style={{ margin: 0 }} 
                      value={data.settings?.tagline || ""} 
                      onChange={(e) => setData({ ...data, settings: { ...data.settings, tagline: e.target.value } })} 
                      placeholder="Contoh: FRESH COFFEE & MATCHA" 
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "10px", color: stColor, display: "block", marginBottom: "5px" }}>Sub-Tagline</label>
                    <input 
                      className="input-lux" 
                      style={{ margin: 0 }} 
                      value={data.settings?.sub_tagline || ""} 
                      onChange={(e) => setData({ ...data, settings: { ...data.settings, sub_tagline: e.target.value } })} 
                      placeholder="Contoh: Freshly brewed every day for you." 
                    />
                  </div>
                </div>
              )}

              <div style={{ background: "rgba(0,0,0,0.5)", padding: "15px", borderRadius: "15px", border: "1px solid rgba(255,255,255,0.05)" }}>
                <p style={{ fontSize: "10px", color: pColor, marginBottom: "10px", fontWeight: "bold" }}><Clock size={12} style={{ verticalAlign: "middle" }} /> SETTING WAKTU OPRASIONAL</p>
                <label style={{ fontSize: "9px", color: stColor, marginBottom: "5px", display: "block" }}>Aturan Waktu Booking Customer</label>
                <select className="input-lux" style={{ margin: 0, marginBottom: "10px", fontSize: "11px", color: "#00ff88" }} value={data.prefs?.allow_today_booking ? "TRUE" : "FALSE"} onChange={(e) => setData({ ...data, prefs: { ...data.prefs, allow_today_booking: e.target.value === "TRUE" } })}>
                  <option value="FALSE">Sistem Standard (Wajib Pesan H-1)</option>
                  <option value="TRUE">Mode Dadakan (Bebas Booking Hari Ini / Hari H)</option>
                </select>

                {/* ================================================================ */}
                {/* 🕐 DROPDOWN 24 JAM — Anti Bingung AM/PM (Cocok untuk shift subuh) */}
                {/* ================================================================ */}
                {(() => {
                  const buildTime = (h: number, m: number) =>
                    `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`;
                  const parseH = (t: string | null | undefined) => parseInt(((t ?? "00:00") || "00:00").split(":")[0], 10);
                  const parseM = (t: string | null | undefined) => parseInt(((t ?? "00:00") || "00:00").split(":")[1] || "0", 10);

                  const HourSel = ({ val, onChange }: { val: number; onChange: (v: number) => void }) => (
                    <select className="input-lux" style={{ margin: 0, flex: 1, textAlign: "center", fontSize: "16px", fontWeight: "bold", color: "#FFD700" }} value={val} onChange={e => onChange(parseInt(e.target.value))}>
                      {Array.from({ length: 24 }, (_, i) => (
                        <option key={i} value={i}>
                          {String(i).padStart(2,"0")} ({i === 0 ? "12 AM/Tgh-Mlm" : i < 12 ? `${i} AM/Pagi` : i === 12 ? "12 PM/Siang" : `${i-12} PM/Sore-Mlm`})
                        </option>
                      ))}
                    </select>
                  );
                  const MinSel = ({ val, onChange }: { val: number; onChange: (v: number) => void }) => (
                    <select className="input-lux" style={{ margin: 0, width: "80px", textAlign: "center", fontSize: "16px", fontWeight: "bold", color: "#FFD700" }} value={val} onChange={e => onChange(parseInt(e.target.value))}>
                      {[0,15,30,45].map(m => <option key={m} value={m}>{String(m).padStart(2,"0")}</option>)}
                    </select>
                  );

                  return (
                    <>
                      <p style={{ fontSize: "9px", color: "#00ff88", marginBottom: "8px", fontStyle: "italic" }}>
                        💡 Pilih JAM pakai dropdown 24-jam. Tidak ada AM/PM — 00:00 = Tengah Malam, 02:00 = Jam 2 Subuh, 14:00 = Jam 2 Siang.
                      </p>
                      <div style={{ display: "flex", gap: "10px", marginBottom: "10px" }}>
                        <div style={{ flex: 1 }}>
                          <label style={{ fontSize: "9px", color: stColor, display: "block", marginBottom: "4px" }}>🟢 JAM BUKA</label>
                          <div style={{ display: "flex", gap: "5px", alignItems: "center" }}>
                            <HourSel val={parseH(data.prefs?.open_time)} onChange={h => setData({ ...data, prefs: { ...data.prefs, open_time: buildTime(h, parseM(data.prefs?.open_time)) } })} />
                            <span style={{ color: "#FFD700", fontWeight: "bold", fontSize: "18px" }}>:</span>
                            <MinSel val={parseM(data.prefs?.open_time)} onChange={m => setData({ ...data, prefs: { ...data.prefs, open_time: buildTime(parseH(data.prefs?.open_time), m) } })} />
                          </div>
                          <p style={{ fontSize: "9px", color: "#888", margin: "4px 0 0" }}>Nilai tersimpan: <b style={{ color: "#fff" }}>{data.prefs?.open_time || "10:00"}</b></p>
                        </div>
                        <div style={{ flex: 1 }}>
                          <label style={{ fontSize: "9px", color: stColor, display: "block", marginBottom: "4px" }}>🔴 JAM TUTUP</label>
                          <div style={{ display: "flex", gap: "5px", alignItems: "center" }}>
                            <HourSel val={parseH(data.prefs?.close_time)} onChange={h => setData({ ...data, prefs: { ...data.prefs, close_time: buildTime(h, parseM(data.prefs?.close_time)) } })} />
                            <span style={{ color: "#FFD700", fontWeight: "bold", fontSize: "18px" }}>:</span>
                            <MinSel val={parseM(data.prefs?.close_time)} onChange={m => setData({ ...data, prefs: { ...data.prefs, close_time: buildTime(parseH(data.prefs?.close_time), m) } })} />
                          </div>
                          <p style={{ fontSize: "9px", color: "#888", margin: "4px 0 0" }}>Nilai tersimpan: <b style={{ color: "#fff" }}>{data.prefs?.close_time || "22:00"}</b></p>
                        </div>
                      </div>
                      <p style={{ fontSize: "9px", color: "#666", marginBottom: "10px", lineHeight: "1.5" }}>
                        ⚡ Contoh: Buka <b style={{color:"#fff"}}>10:00</b> (10 pagi), Tutup <b style={{color:"#fff"}}>02:00</b> (jam 2 subuh) → Sistem otomatis menghitung shift melewati tengah malam.
                      </p>

                      <label style={{ fontSize: "9px", color: stColor }}>Interval Jeda Booking (Menit)</label>
                      <input className="input-lux" type="number" style={{ margin: 0, marginBottom: "10px" }} value={data.prefs?.booking_interval || 45} onChange={(e) => setData({ ...data, prefs: { ...data.prefs, booking_interval: parseInt(e.target.value) } })} />

                      <div style={{ borderTop: "1px dashed rgba(255,255,255,0.1)", paddingTop: "10px", marginTop: "10px" }}>
                        <p style={{ fontSize: "10px", color: "#ff4444", marginBottom: "8px", fontWeight: "bold" }}>GLOBAL BREAK STUDIO</p>
                        <p style={{ fontSize: "9px", color: "#888", marginBottom: "8px" }}>Jam istirahat studio. Semua kapster tidak bisa dipesan pada jam ini.</p>
                        <div style={{ display: "flex", gap: "10px" }}>
                          <div style={{ flex: 1 }}>
                            <label style={{ fontSize: "9px", color: stColor, display: "block", marginBottom: "4px" }}>⏸️ MULAI BREAK</label>
                            <div style={{ display: "flex", gap: "5px", alignItems: "center" }}>
                              <HourSel val={parseH(data.prefs?.global_break_start || "12:00")} onChange={h => setData({ ...data, prefs: { ...data.prefs, global_break_start: buildTime(h, parseM(data.prefs?.global_break_start || "12:00")) } })} />
                              <span style={{ color: "#ff4444", fontWeight: "bold", fontSize: "18px" }}>:</span>
                              <MinSel val={parseM(data.prefs?.global_break_start || "12:00")} onChange={m => setData({ ...data, prefs: { ...data.prefs, global_break_start: buildTime(parseH(data.prefs?.global_break_start || "12:00"), m) } })} />
                            </div>
                            <p style={{ fontSize: "9px", color: "#888", margin: "4px 0 0" }}>Tersimpan: <b style={{ color: "#fff" }}>{data.prefs?.global_break_start || "-"}</b></p>
                          </div>
                          <div style={{ flex: 1 }}>
                            <label style={{ fontSize: "9px", color: stColor, display: "block", marginBottom: "4px" }}>▶️ SELESAI BREAK</label>
                            <div style={{ display: "flex", gap: "5px", alignItems: "center" }}>
                              <HourSel val={parseH(data.prefs?.global_break_end || "13:00")} onChange={h => setData({ ...data, prefs: { ...data.prefs, global_break_end: buildTime(h, parseM(data.prefs?.global_break_end || "13:00")) } })} />
                              <span style={{ color: "#ff4444", fontWeight: "bold", fontSize: "18px" }}>:</span>
                              <MinSel val={parseM(data.prefs?.global_break_end || "13:00")} onChange={m => setData({ ...data, prefs: { ...data.prefs, global_break_end: buildTime(parseH(data.prefs?.global_break_end || "13:00"), m) } })} />
                            </div>
                            <p style={{ fontSize: "9px", color: "#888", margin: "4px 0 0" }}>Tersimpan: <b style={{ color: "#fff" }}>{data.prefs?.global_break_end || "-"}</b></p>
                          </div>
                        </div>
                      </div>
                    </>
                  );
                })()}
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
                <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                  {data.prefs?.animated_profile_url && <img src={data.prefs.animated_profile_url} style={{ height: 50, width: 50, borderRadius: "50%", border: `2px solid ${pColor}`, objectFit: "cover" }} />}
                  <label className="input-lux" style={{ margin: 0, flex: 1, textAlign: "center", cursor: "pointer", padding: "12px", minWidth: 120 }}><UploadCloud size={16} style={{ verticalAlign: "middle", marginRight: "8px" }} /> UPLOAD<input type="file" hidden accept="image/*" onChange={(e) => uploadFile(e, null, "prefs", "animated_profile_url")} /></label>
                  {data.prefs?.animated_profile_url && <button onClick={() => deleteFile('studio_preferences', 'animated_profile_url', null, 'prefs')} style={{ background: "#330000", color: "#ff4444", border: "1px solid #ff4444", padding: "10px 14px", borderRadius: "12px", cursor: "pointer", fontWeight: "bold", fontSize: "11px", display: "flex", alignItems: "center", gap: "5px", whiteSpace: "nowrap" }}><Trash2 size={13}/> HAPUS</button>}
                </div>
              </div>

              <div>
                <label style={{ fontSize: "10px", color: pColor, display: "block", marginBottom: "10px" }}>LOGO STUDIO (TENGAH LAYAR & STRUK KASIR)</label>
                <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                  {data.prefs?.studio_logo_url && <img src={data.prefs.studio_logo_url} style={{ height: 50, width: 50, borderRadius: "10px", border: `1px solid ${cBg}` }} />}
                  <label className="input-lux" style={{ margin: 0, flex: 1, textAlign: "center", cursor: "pointer", padding: "12px", minWidth: 120 }}><Camera size={16} style={{ verticalAlign: "middle", marginRight: "8px" }} /> UPLOAD LOGO<input type="file" hidden accept="image/*" onChange={(e) => uploadFile(e, null, "prefs", "studio_logo_url")} /></label>
                  {data.prefs?.studio_logo_url && <button onClick={() => deleteFile('studio_preferences', 'studio_logo_url', null, 'prefs')} style={{ background: "#330000", color: "#ff4444", border: "1px solid #ff4444", padding: "10px 14px", borderRadius: "12px", cursor: "pointer", fontWeight: "bold", fontSize: "11px", display: "flex", alignItems: "center", gap: "5px", whiteSpace: "nowrap" }}><Trash2 size={13}/> HAPUS</button>}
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
                <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                  {data.prefs?.bg_image_url && <img src={data.prefs.bg_image_url} style={{ height: 50, width: 50, borderRadius: 10, objectFit: "cover" }} />}
                  <label className="input-lux" style={{ margin: 0, flex: 1, textAlign: "center", cursor: "pointer", padding: "12px", minWidth: 120 }}><UploadCloud size={16} style={{ verticalAlign: "middle", marginRight: "8px" }} /> GAMBAR<input type="file" hidden accept="image/*" onChange={(e) => uploadFile(e, null, "prefs", "bg_image_url")} /></label>
                  {data.prefs?.bg_image_url && <button onClick={() => deleteFile('studio_preferences', 'bg_image_url', null, 'prefs')} style={{ background: "#330000", color: "#ff4444", border: "1px solid #ff4444", padding: "10px 14px", borderRadius: "12px", cursor: "pointer", fontWeight: "bold", fontSize: "11px", display: "flex", alignItems: "center", gap: "5px", whiteSpace: "nowrap" }}><Trash2 size={13}/> HAPUS</button>}
                </div>
              </div>

              <div>
                <label style={{ fontSize: "10px", color: pColor, display: "block", marginBottom: "10px" }}>SOUND MUSIC (.mp3)</label>
                <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                  {data.prefs?.bg_sound_url && <audio src={data.prefs.bg_sound_url} controls style={{ width: "150px", height: 35 }} />}
                  <label className="input-lux" style={{ margin: 0, flex: 1, textAlign: "center", cursor: "pointer", padding: "12px", minWidth: 120 }}><Music size={16} style={{ verticalAlign: "middle", marginRight: "8px" }} /> UPLOAD<input type="file" hidden accept="audio/*" onChange={(e) => uploadFile(e, null, "prefs", "bg_sound_url")} /></label>
                  {data.prefs?.bg_sound_url && <button onClick={() => deleteFile('studio_preferences', 'bg_sound_url', null, 'prefs')} style={{ background: "#330000", color: "#ff4444", border: "1px solid #ff4444", padding: "10px 14px", borderRadius: "12px", cursor: "pointer", fontWeight: "bold", fontSize: "11px", display: "flex", alignItems: "center", gap: "5px", whiteSpace: "nowrap" }}><Trash2 size={13}/> HAPUS</button>}
                </div>
              </div>

              {!hiddenMenus.includes("admin_save") && (
                <button
                  className="btn-gold"
                  disabled={loading}
                  style={{ marginTop: "10px", background: "#00ff88", color: "black" }}
                  onClick={async () => {
                    await handleGlobalSave();
                    setShowConfig(false);
                  }}
                >
                  {loading ? <Loader2 className="animate-spin" size={18} color="black" /> : <Save size={18} color="black" />}
                  SIMPAN PERUBAHAN (SAVE CONFIG)
                </button>
              )}

              {/* ================================================================ */}
              {/* 💾 BACKUP & RESTORE DATA BISNIS                                  */}
              {/* ================================================================ */}
              <div style={{ background: "linear-gradient(135deg, rgba(0,0,0,0.8), rgba(20,10,0,0.9))", padding: "20px", borderRadius: "20px", border: "1px solid rgba(255,215,0,0.3)", marginTop: "10px" }}>
                <p style={{ fontSize: "12px", color: pColor, marginBottom: "6px", fontWeight: "900", letterSpacing: "1px", textTransform: "uppercase" }}>
                  💾 BACKUP &amp; RESTORE DATA BISNIS
                </p>
                <p style={{ fontSize: "10px", color: "#888", marginBottom: "15px", lineHeight: "1.6" }}>
                  Cadangkan seluruh data bisnis ini (transaksi, produk, kapster, member, dll.) ke file <b style={{ color: "#FFD700" }}>.json</b>. File backup dapat digunakan untuk restore data di bisnis ini, atau migrasi ke bisnis baru.
                </p>

                {/* TOMBOL BACKUP */}
                <button
                  onClick={handleBackupDatabase}
                  disabled={isBackingUp || isRestoring}
                  style={{
                    width: "100%", padding: "15px", borderRadius: "15px", border: "none",
                    background: isBackingUp ? "rgba(0,0,0,0.5)" : "linear-gradient(135deg, #FFD700, #FFA500)",
                    color: "black", fontWeight: "900", fontSize: "13px", cursor: isBackingUp ? "not-allowed" : "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center", gap: "10px", marginBottom: "10px",
                    boxShadow: isBackingUp ? "none" : "0 5px 20px rgba(255,215,0,0.3)",
                    transition: "all 0.3s"
                  }}
                >
                  {isBackingUp ? <Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> : <Download size={16} />}
                  {isBackingUp ? "SEDANG BACKUP..." : "📥 DOWNLOAD BACKUP DATA"}
                </button>

                {/* TOMBOL RESTORE */}
                <label
                  style={{
                    width: "100%", padding: "15px", borderRadius: "15px",
                    border: `2px solid ${isRestoring ? "rgba(255,68,68,0.3)" : "rgba(255,68,68,0.6)"}`,
                    background: isRestoring ? "rgba(0,0,0,0.5)" : "rgba(255,30,30,0.1)",
                    color: isRestoring ? "#888" : "#ff6666", fontWeight: "900", fontSize: "13px",
                    cursor: isRestoring ? "not-allowed" : "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center", gap: "10px",
                    transition: "all 0.3s", boxSizing: "border-box"
                  }}
                >
                  {isRestoring ? <Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> : <span style={{ fontSize: "16px" }}>📤</span>}
                  {isRestoring ? "SEDANG RESTORE..." : "RESTORE DARI FILE BACKUP"}
                  {!isRestoring && <input type="file" hidden accept=".json,application/json" onChange={handleRestoreDatabase} />}
                </label>

                <p style={{ fontSize: "9px", color: "#555", marginTop: "10px", lineHeight: "1.5", textAlign: "center" }}>
                  ⚠️ RESTORE akan menimpa data yang ada. Selalu backup terlebih dahulu sebelum restore.
                </p>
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
