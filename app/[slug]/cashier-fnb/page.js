"use client";
import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { supabase } from '../../../lib/supabase';
import { notifyNewOrder, unlockAudio } from '../../../lib/cashier-notify.mjs';
import { supabaseLoyalty } from '../../../lib/supabase-loyalty';
import { Lock, Search, Trash2, Printer, CheckCircle, X, Loader2, Clock, Banknote, LogOut, ShieldCheck, CreditCard, Star, Wallet, QrCode, Box as BoxIcon, ArrowLeft, PlusCircle, Calendar, Gift, BellRing, UserPlus, Menu, Receipt, WifiOff, Wifi, Scissors, ChefHat, Coffee, UtensilsCrossed } from 'lucide-react';
import { useOfflineSync, cacheCashierData, readCachedData, enqueueOfflineTx } from '../../../hooks/useOfflineSync';
import { getTerms, formatCurrency, isFeatureActive } from "../../../utils/terminology";
import { compressProofImage } from "../../../utils/imageUtils";

const getLocalDateStr = (d = new Date()) => {
   return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export default function FnBEnterprisePOS({ params }) {
   // ✅ STEP 6: Offline Sync Logic
   const syncOfflineQueue = async (queue) => {
      try {
         const payloads = queue.map(tx => {
            const { _offline, _queuedAt, ...realTx } = tx;
            return realTx;
         });
         await supabase.from('industrial_reservations').insert(payloads);
         alert(`✅ KONEKSI KEMBALI\nBerhasil sinkronisasi ${queue.length} transaksi offline ke database.`);
      } catch (err) {
         console.error('Offline sync error', err);
         alert('Gagal sinkronisasi transaksi offline. Sistem akan mencoba lagi nanti.');
         throw err;
      }
   };
   const { isOnline, queueLength } = useOfflineSync(syncOfflineQueue);

   const [authStage, setAuthStage] = useState('login');
   const [pinInput, setPinInput] = useState('');
   const [actualPassword, setActualPassword] = useState('1234');

   useEffect(() => {
      if (sessionStorage.getItem('fnbCashierAuth_' + params.slug)) {
         setAuthStage('shift');
      }
   }, [params.slug]);
   const scanInputRef = useRef(null);

   const [loading, setLoading] = useState(true);
   const [isProcessing, setIsProcessing] = useState(false);
   const [data, setData] = useState({ kapsters: [], services: [], products: [], academy: [], settings: {}, wallet: {}, prefs: {}, members: [], addons: [] });

   const [platformStatus, setPlatformStatus] = useState("ACTIVE");
   const [platformMsg, setPlatformMsg] = useState("");
   const [platformLottie, setPlatformLottie] = useState("");
   const [platformQr, setPlatformQr] = useState("");
   const [hiddenMenus, setHiddenMenus] = useState([]);
   const [lockedMenus, setLockedMenus] = useState([]);
   const [unlockPin, setUnlockPin] = useState("7777");
   const [pinModalForMenu, setPinModalForMenu] = useState(null);
   const [inputMenuPin, setInputMenuPin] = useState('');

   // ✅ ENGINE TERMINOLOGI & CURRENCY
   const TERMS = getTerms(data.settings?.business_type || 'barbershop');
   const cfmt = useCallback((amount) => formatCurrency(amount, data.settings?.currency_code || 'IDR'), [data.settings?.currency_code]);
   const [activeTab, setActiveTab] = useState('products');
   const [activeFnbCategory, setActiveFnbCategory] = useState(null); // null = semua kategori FnB
   const [orderType, setOrderType] = useState('DINE_IN');
   const [tableNum, setTableNum] = useState('');
   const [globalOrderNote, setGlobalOrderNote] = useState('');
   const [addonNotes, setAddonNotes] = useState('');
   const [searchQuery, setSearchQuery] = useState('');

   const [memberSearch, setMemberSearch] = useState('');
   const [activeMember, setActiveMember] = useState(null);

   const [cart, setCart] = useState([]);
   const [paymentModal, setPaymentModal] = useState(false);
   const [form, setForm] = useState({ name: '', wa: '', paymentMethod: 'CASH', cashReceived: '', selectedBank: '' });

   const [kapsterModal, setKapsterModal] = useState(null);
   const [variantModal, setVariantModal] = useState(null);
   const [addonModal, setAddonModal] = useState(null);
   const [selectedAddons, setSelectedAddons] = useState([]);
   const [receiptData, setReceiptData] = useState(null);
   const [currentTime, setCurrentTime] = useState(new Date());

   const [showHistory, setShowHistory] = useState(false);
   const [historyDate, setHistoryDate] = useState(getLocalDateStr());
   const [transactions, setTransactions] = useState([]);
   const [liveNotification, setLiveNotification] = useState(null);
   const [showAuthModal, setShowAuthModal] = useState(false);
   const [inputReprintPass, setInputReprintPass] = useState('');
   const [selectedTx, setSelectedTx] = useState(null)

   const [showTopUpModal, setShowTopUpModal] = useState(false);
   const [topUpForm, setTopUpForm] = useState({ amount: '', method: 'CASH', bank: '' });

   const [showRedeemModal, setShowRedeemModal] = useState(false);

   // ============================================================
   // CHANGE DUE / KONFIRMASI TRANSAKSI STATE
   // ============================================================
   const [changeDueData, setChangeDueData] = useState(null);

   // ============================================================
   // MODAL AWAL / UANG TIL STATES
   // ============================================================
   const [showModalAwalMenu, setShowModalAwalMenu] = useState(false);
   const [modalAwalForm, setModalAwalForm] = useState({ amount: '', description: '', pic: '' });
   const [modalAwalHistory, setModalAwalHistory] = useState([]);
   const [isSubmittingModal, setIsSubmittingModal] = useState(false);

   // ============================================================
   // REGISTER NEW MEMBER & SCANNER STATES
   // ============================================================
   const [showRegisterMemberModal, setShowRegisterMemberModal] = useState(false);
   const [registerMemberForm, setRegisterMemberForm] = useState({ name: '', phone: '' });
   const [isRegisteringMember, setIsRegisteringMember] = useState(false);
   const [isBarcodeScanMode, setIsBarcodeScanMode] = useState(false);
   const [showCameraScanner, setShowCameraScanner] = useState(false);

   useEffect(() => {
      let scanner = null;
      if (showCameraScanner) {
         const { Html5QrcodeScanner } = require('html5-qrcode');
         scanner = new Html5QrcodeScanner("qr-reader", { fps: 10, qrbox: { width: 250, height: 250 } }, false);
         scanner.render((decodedText) => {
            scanner.clear();
            setShowCameraScanner(false);
            setMemberSearch(decodedText);
            searchMember(decodedText);
         }, (err) => { /* ignore */ });
      }
      return () => {
         if (scanner) {
            try { scanner.clear(); } catch (e) { }
         }
      };
   }, [showCameraScanner]);
   // PETTY CASH / PENGELUARAN STATES
   // ============================================================
   const [showPettyCashMenu, setShowPettyCashMenu] = useState(false);
   const [pettyCashForm, setPettyCashForm] = useState({ category: 'BIAYA KONSUMSI', amount: '', description: '' });
   const [pettyCashHistory, setPettyCashHistory] = useState([]);
   const [isSubmittingPettyCash, setIsSubmittingPettyCash] = useState(false);

   // ============================================================
   // TUKAR UANG / CASH ADVANCE / BON STATES
   // ============================================================
   const [showTukarUangModal, setShowTukarUangModal] = useState(false);
   const [tukarUangForm, setTukarUangForm] = useState({ employeeId: '', employeeName: '', amount: '', method: 'TRANSFER', category: 'TUKAR_UANG', description: '', proofUrl: '' });
   const [tukarUangHistory, setTukarUangHistory] = useState([]);
   const [isSubmittingTukar, setIsSubmittingTukar] = useState(false);
   const [uploadingTukarProof, setUploadingTukarProof] = useState(false);

   // ============================================================
   // ENTRY KEUANGAN LENGKAP (UPGRADE — IDENTIK DENGAN FINANCE PAGE)
   // ============================================================
   const _todayStr = typeof window !== 'undefined' ? getLocalDateStr() : '';
   const [cashierExpenseForm, setCashierExpenseForm] = useState({
      branch_slug: '',
      expense_date: _todayStr,
      category: 'BIAYA KONSUMSI',
      amount: '',
      description: '',
      pic: '', // ✅ ADDED MANDATORY PIC
      receipt_url: null
   });
   const [uploadingCashierReceipt, setUploadingCashierReceipt] = useState(false);
   const [cashierExpenseHistory, setCashierExpenseHistory] = useState([]);

   // ============================================================
   // NEW ENTERPRISE STATES (QUEUE, UI CUSTOMIZATION, DISCOUNT)
   // ============================================================
   const [showQueueModal, setShowQueueModal] = useState(false);
   const [showSettingsMenu, setShowSettingsMenu] = useState(false);
   const [uiPrefs, setUiPrefs] = useState({ hideAddButton: false, hideDiscount: false, customBg: '#050505', bgImageUrl: '', bgOpacity: 0.85 });
   const [isSavingUiPrefs, setIsSavingUiPrefs] = useState(false);
   const [uploadingBgImage, setUploadingBgImage] = useState(false);
   const [showProductPhotoModal, setShowProductPhotoModal] = useState(false);
   const [uploadingProductPhoto, setUploadingProductPhoto] = useState(null);
   const [customDiscount, setCustomDiscount] = useState(0);
   // ✅ V4: Per-item discount system { [cartId]: { pct: 0, type: 'KAPSTER'|'STUDIO', note: '' } }
   const [itemDiscounts, setItemDiscounts] = useState({});
   const [fnbDiscounts, setFnbDiscounts] = useState([]);
   const [disabledPromos, setDisabledPromos] = useState({}); // { [ruleId]: true }
   const [showPromoModal, setShowPromoModal] = useState(false);
   const [openDiscountRow, setOpenDiscountRow] = useState(null); // cartId yang sedang dibuka panel discountnya
   const [openCustomizeRow, setOpenCustomizeRow] = useState(null); // tracking active customization panel
   const [quickNotes, setQuickNotes] = useState(() => {
      if (typeof window !== 'undefined') {
         const saved = localStorage.getItem('fnb_quick_notes');
         if (saved) {
            try { return JSON.parse(saved); } catch (e) { }
         }
      }
      return ['Lt ice', 'less sweet', 'no sugar', 'no wip', 'liquid', 'ekstra hot', 'kids'];
   });
   const [expandedGroup, setExpandedGroup] = useState(null); // tracking expanded group di history modal
   const historyDateRef = useRef(historyDate);
   const notificationSoundRef = useRef(null);

   useEffect(() => {
      historyDateRef.current = historyDate;
   }, [historyDate]);

   useEffect(() => {
      if (typeof window !== 'undefined') {
         notificationSoundRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
         notificationSoundRef.current.preload = 'auto';
      }
   }, []);
   const [waQueue, setWaQueue] = useState([]);
   // ============================================================
   // MINI ADMIN & FINANCE STATES
   // ============================================================
   const [showFinanceModal, setShowFinanceModal] = useState(false);
   const [showAddServiceModal, setShowAddServiceModal] = useState(false);
   const [showAddProductModal, setShowAddProductModal] = useState(false);
   const [showCashierOpnameModal, setShowCashierOpnameModal] = useState(false);
   const [isSavingCatalog, setIsSavingCatalog] = useState(false);
   const [addServiceForm, setAddServiceForm] = useState({ name: '', price: '', duration_minutes: '45', kapster_prices: {} });
   const [addProductForm, setAddProductForm] = useState({ name: '', price: '', hpp: '', stock_qty: '0', category: 'PRODUK', description: '', imageBase64: '' });
   const [opnameTarget, setOpnameTarget] = useState(null);
   const [opnameForm, setOpnameForm] = useState({ adjustmentQty: '', reasonCode: 'RESTOCK', notes: '' });
   const [uploadingProductBase64, setUploadingProductBase64] = useState(false);
   // Finance live summary state
   const [financeSummary, setFinanceSummary] = useState(null);
   const [isLoadingFinance, setIsLoadingFinance] = useState(false);
   const [showStudioSettingModal, setShowStudioSettingModal] = useState(false);
   const [showBranchModal, setShowBranchModal] = useState(false);
   // Opname cashier state
   const [showCashierOpnameListModal, setShowCashierOpnameListModal] = useState(false);
   const [isSavingCashierOpname, setIsSavingCashierOpname] = useState(false);
   // Shift date filter state for analytics/history
   const [shiftDateFilter, setShiftDateFilter] = useState(getLocalDateStr());

   // ============================================================
   // ✅ PWA SMART INSTALL BANNER STATES
   // Purpose: Deteksi iOS vs Android, tampilkan banner rekomendasi
   //          install webapp kasir ke homescreen dengan start_url yang tepat
   // ============================================================
   const [showInstallBanner, setShowInstallBanner] = useState(false);
   const [isIOSDevice, setIsIOSDevice] = useState(false);
   const [isInStandaloneMode, setIsInStandaloneMode] = useState(false);
   const deferredInstallPrompt = useRef(null);

   const BANK_LIST = ["BCA", "MANDIRI", "BNI", "BRI", "CIMB NIAGA", "PERMATA", "BSI", "LAINNYA"];
   const STAR_THRESHOLD = 10000;

   const safeArray = (val) => { if (!val) return []; if (typeof val === 'string') { try { return JSON.parse(val); } catch (e) { return []; } } return Array.isArray(val) ? val : []; };
   const safeObj = (val) => { if (!val) return {}; if (typeof val === 'string') { try { return JSON.parse(val); } catch (e) { return {}; } } return typeof val === 'object' ? val : {}; };

   // ✅ OPTIMASI: Update waktu setiap 30 detik (tidak perlu per detik di kasir, menghemat siklus CPU/re-render)
   useEffect(() => { const timer = setInterval(() => setCurrentTime(new Date()), 30000); return () => clearInterval(timer); }, []);

   useEffect(() => {
      if (authStage === 'shift' || authStage === 'pos') {
         const activeStaff = sessionStorage.getItem('fnbCashierActiveStaffName_' + params.slug);
         if (activeStaff) {
            setModalAwalForm(prev => ({ ...prev, pic: prev.pic || activeStaff }));
            setCashierExpenseForm(prev => ({ ...prev, pic: prev.pic || activeStaff }));
         }
      }
   }, [authStage, params.slug]);

   const loadAll = async (silent = false) => {
      if (!silent) setLoading(true);
      try {
         const { data: tenantRules } = await supabase.from('platform_tenants').select('*').eq('business_slug', params.slug).maybeSingle();
         if (tenantRules) {
            if (tenantRules.status === "SUSPENDED" || tenantRules.status === "MAINTENANCE") {
               setPlatformStatus(tenantRules.status);
               setPlatformMsg(tenantRules.suspend_message);
               setPlatformLottie(tenantRules.animation_url);
               setPlatformQr(tenantRules.billing_qr_url);
               setLoading(false);
               return;
            } else if (safeArray(tenantRules.locked_routes).includes("cashier")) {
               setPlatformStatus("LOCKED_ROUTE");
               setPlatformMsg(tenantRules.suspend_message || "Akses Kasir dibatasi oleh Super Admin.");
               setPlatformLottie(tenantRules.animation_url);
               setPlatformQr(tenantRules.billing_qr_url);
               setLoading(false);
               return;
            }
            setLockedMenus(safeArray(tenantRules.locked_menus));
            setHiddenMenus(safeArray(tenantRules.hidden_menus));
            setUnlockPin(tenantRules.menu_unlock_pin || "7777");
         }

         // ⚡ PARALLEL FETCH: 9 query berjalan bersamaan setelah tenant check
         const [
            { data: st },
            { data: k },
            { data: s },
            { data: p },
            { data: aca },
            { data: wl },
            { data: pr },
            { data: mbrs },
            { data: addonsData },
            { data: fnbDiscountsData }
         ] = await Promise.all([
            supabase.from('studio_settings').select('*').eq('business_slug', params.slug).maybeSingle(),
            supabase.from('kapsters').select('*').eq('business_slug', params.slug).order('created_at', { ascending: false }),
            supabase.from('studio_services').select('*').eq('business_slug', params.slug).order('created_at', { ascending: false }),
            supabase.from('products_store').select('*').eq('business_slug', params.slug).order('created_at', { ascending: false }),
            supabase.from('studio_academy').select('*').eq('business_slug', params.slug).order('created_at', { ascending: false }),
            supabase.from('studio_wallets').select('*').eq('business_slug', params.slug).maybeSingle(),
            supabase.from('studio_preferences').select('*').eq('business_slug', params.slug).maybeSingle(),
            supabase.from('studio_members').select('*').eq('business_slug', params.slug),
            supabase.from('product_addons').select('*').eq('business_slug', params.slug),
            supabase.from('fnb_discounts').select('*').eq('business_slug', params.slug).eq('is_active', true)
         ]);
         if (st?.admin_password) setActualPassword(st.admin_password);

         const freshData = {
            kapsters: (k || []).map(kap => ({ ...kap, off_days: safeArray(kap.off_days), service_commissions: safeObj(kap.service_commissions) })),
            services: (s || []).map(svc => ({ ...svc, kapster_prices: safeObj(svc.kapster_prices), disabled_kapsters: safeArray(svc.disabled_kapsters) })),
            products: p || [], academy: aca || [], members: mbrs || [], addons: addonsData || [],
            settings: {
               id: st?.id, studio_name: st?.studio_name || 'ENTERPRISE POS', receipt_notes: st?.receipt_notes || '', reprint_password: st?.reprint_password || '123',
               reward_catalog: safeArray(st?.reward_catalog),
               branches: safeArray(st?.branches),
               midtrans_client_key: st?.midtrans_client_key || null,
               midtrans_is_production: st?.midtrans_is_production || false,
               // ✅ PHASE 7 FIX: Muat business_type & currency_code agar TERMS & cfmt berfungsi per industri
               business_type: st?.business_type || 'barbershop',
               currency_code: st?.currency_code || 'IDR',
            },
            wallet: wl || { bank_name: '', account_number: '', account_name: '', is_cash_active: true, is_qr_active: true }, prefs: pr || { bg_color: '#050505', text_color: '#ffffff' }
         };
         setData(freshData);
         setFnbDiscounts(fnbDiscountsData || []);
         // ✅ UI PREFS SYNC FROM DB — Baca cashier customization yang tersimpan di studio_preferences
         if (pr) {
            setUiPrefs({
               hideAddButton: pr.cashier_hide_add || false,
               hideDiscount: pr.cashier_hide_discount || false,
               customBg: pr.cashier_bg_color || '#050505',
               bgImageUrl: pr.cashier_bg_url || '',
               bgOpacity: pr.cashier_bg_opacity != null ? pr.cashier_bg_opacity : 0.85,
            });
         }
         cacheCashierData(params.slug, freshData);
         fetchTransactions(shiftDateFilter);
      } catch (e) {
         console.warn('[CASHIER] Online load gagal, coba cache offline...', e);
         const cached = readCachedData(params.slug);
         if (cached) {
            setData(cached);
            console.log('[CASHIER] Data dari cache offline berhasil dimuat.');
         }
      } finally { setLoading(false); }
   };

   // ✅ OMNI-LOCK & HIDE ENGINE: UNIVERSAL GATEKEEPER
   const handleOmniAction = (menuKey, defaultAction) => {
      if (hiddenMenus.includes(menuKey)) return;
      if (lockedMenus.includes(menuKey)) {
         setPinModalForMenu({ key: menuKey, action: defaultAction });
         setInputMenuPin('');
         return;
      }
      defaultAction();
   };


   const markQueueDone = async (groupOrTx) => {
      try {
         const ids = groupOrTx.items ? groupOrTx.items.map(it => it.id) : [groupOrTx.id];
         const { error } = await supabase.from('industrial_reservations')
            .update({ status: 'COMPLETED' })
            .in('id', ids);

         if (error) throw new Error(error.message);

         // --- Stars earned on completion (idempotent via stars_earned column) ---
         try {
            const { data: updatedOrders } = await supabase
               .from('industrial_reservations')
               .select('id, member_id, total_price, stars_earned')
               .in('id', ids);
            if (updatedOrders) {
               for (const order of updatedOrders) {
                  if (order.member_id && !order.stars_earned) {
                     const earned = Math.floor((Number(order.total_price) || 0) / 10000);
                     if (earned > 0) {
                        await supabase.rpc('member_stars_apply', {
                           p_slug: params.slug,
                           p_member_id: order.member_id,
                           p_delta: earned,
                           p_kind: 'ORDER_EARN',
                           p_ref: `order:${order.id}`,
                        }).catch(() => {}); // gagal poin tidak membatalkan penyelesaian
                        await supabase
                           .from('industrial_reservations')
                           .update({ stars_earned: earned })
                           .eq('id', order.id)
                           .catch(() => {});
                     }
                  }
               }
            }
         } catch (e) {
            // log diam-diam; kegagalan poin tidak gagalkan transaksi
         }
         // --- End stars earned ---

         alert('✅ Pesanan ditandai selesai!');

         const mainTx = groupOrTx.items ? groupOrTx.items[0] : groupOrTx;

         // WA AUTOMATION
         if (data.settings?.fonnte_token && mainTx.customer_whatsapp && mainTx.customer_whatsapp.length > 8) {
            const cleanCustName = (mainTx.customer_name || 'Customer').replace('[POS]', '').replace('[MANUAL WA]', '').replace('[MBR]', '').trim();
            const waMessage = `Halo ${cleanCustName}, pesanan Anda sudah siap! Silakan diambil. Terima kasih.`;

            await fetch('/api/wa-notify', {
               method: 'POST',
               headers: { 'Content-Type': 'application/json' },
               body: JSON.stringify({
                  token: data.settings.fonnte_token,
                  target: mainTx.customer_whatsapp,
                  message: waMessage
               })
            }).catch(console.error);
         }

         fetchTransactions(historyDate);
      } catch (err) {
         alert('❌ Gagal update antrian: ' + err.message);
      }
   };

   const fetchTransactions = async (dateStr) => {
      const { data: tx } = await supabase.from('industrial_reservations').select('*').eq('business_slug', params.slug).eq('booking_date', dateStr).order('created_at', { ascending: false });
      setTransactions(tx || []);
   };

   // ✅ STEP 7: INJECT MIDTRANS SNAP SCRIPT
   useEffect(() => {
      if (!data.settings?.midtrans_client_key) return;
      const scriptId = 'midtrans-snap-script';
      if (document.getElementById(scriptId)) return;

      const script = document.createElement('script');
      script.id = scriptId;
      script.src = data.settings.midtrans_is_production
         ? 'https://app.midtrans.com/snap/snap.js'
         : 'https://app.sandbox.midtrans.com/snap/snap.js';
      script.setAttribute('data-client-key', data.settings.midtrans_client_key);
      document.body.appendChild(script);

      return () => {
         const existingScript = document.getElementById(scriptId);
         if (existingScript) document.body.removeChild(existingScript);
      };
   }, [data.settings?.midtrans_client_key, data.settings?.midtrans_is_production]);

   useEffect(() => {
      fetchTransactions(historyDate);
      fetchModalAwalToday();
      fetchCashierExpenseHistory();
      fetchTukarUangHistory();
   }, [historyDate]);

   // ============================================================
   // FETCH HISTORY MODAL AWAL HARI INI
   // ============================================================
   const fetchModalAwalToday = async () => {
      const { data: modalData } = await supabase
         .from('hq_operational_expenses')
         .select('*')
         .eq('hq_slug', params.slug)
         .eq('category', 'MODAL_INVESTASI')
         .eq('expense_date', historyDate)
         .order('created_at', { ascending: false });
      setModalAwalHistory(modalData || []);
   };

   // ============================================================
   // SUBMIT MODAL AWAL — SINKRON KE FINANCE & ADMIN
   // ============================================================
   const submitModalAwal = async () => {
      if (!modalAwalForm.amount || parseInt(modalAwalForm.amount) <= 0) {
         return alert('❌ Masukkan nominal modal awal yang valid!');
      }
      if (!modalAwalForm.pic) {
         return alert('❌ Masukkan ID Employee / No HP (PIC) yang bertanggung jawab!');
      }
      setIsSubmittingModal(true);
      const now = new Date();
      const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:00`;
      const invoiceId = `MDL${now.getFullYear().toString().slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
      const nominal = parseInt(modalAwalForm.amount);
      const keterangan = `[PIC: ${modalAwalForm.pic}] ${modalAwalForm.description || 'Modal awal operasional kasir'}`;

      try {
         // 1. INSERT KE hq_operational_expenses → sinkron ke Finance page
         //    Kategori MODAL_INVESTASI → TIDAK dihitung sebagai profit operasional
         const { error: expErr } = await supabase.from('hq_operational_expenses').insert([{
            hq_slug: params.slug,
            branch_slug: params.slug,
            expense_date: historyDate,
            category: 'MODAL_INVESTASI',
            description: `MODAL AWAL KASIR [POS-01]: ${keterangan}. Ref: ${invoiceId}`,
            amount: nominal,
            receipt_url: null
         }]);
         if (expErr) throw expErr;

         // 2. INSERT KE industrial_reservations → sinkron ke Admin Finance History
         //    total_price: 0 → TIDAK masuk ke gross revenue / profit
         const { error: resErr } = await supabase.from('industrial_reservations').insert([{
            business_slug: params.slug,
            customer_name: 'MODAL AWAL [POS]',
            customer_whatsapp: invoiceId,
            service_name: `[MODAL AWAL] ${keterangan} - Rp ${nominal.toLocaleString()}`,
            kapster_id: null,
            booking_date: historyDate,
            booking_time: timeStr,
            payment_method: 'MODAL AWAL TIL',
            total_price: 0,
            proof_url: null
         }]);
         if (resErr) throw resErr;

         alert(`✅ MODAL AWAL BERHASIL DICATAT!\nNominal: Rp ${nominal.toLocaleString()}\nPIC: ${modalAwalForm.pic}\nData telah tersinkronisasi ke Finance & Admin.`);
         const activeStaff = sessionStorage.getItem('fnbCashierActiveStaffName_' + params.slug);
         setModalAwalForm({ amount: '', description: '', pic: activeStaff || '' });
         fetchModalAwalToday();
      } catch (e) {
         alert('❌ Gagal menyimpan modal awal: ' + e.message);
      } finally {
         setIsSubmittingModal(false);
      }
   };

   // ============================================================
   // PETTY CASH (PENGELUARAN OPERASIONAL KASIR)
   // ============================================================
   const fetchPettyCashToday = async () => {
      const { data: expData } = await supabase
         .from('hq_operational_expenses')
         .select('*')
         .eq('branch_slug', params.slug)
         .neq('category', 'MODAL_INVESTASI')
         .eq('expense_date', historyDate)
         .order('created_at', { ascending: false });
      setPettyCashHistory(expData || []);
   };

   const submitPettyCash = async () => {
      if (!pettyCashForm.amount || parseInt(pettyCashForm.amount) <= 0) {
         return alert('❌ Masukkan nominal pengeluaran yang valid!');
      }
      setIsSubmittingPettyCash(true);
      const now = new Date();
      const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:00`;
      const invoiceId = `EXP${now.getFullYear().toString().slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
      const nominal = parseInt(pettyCashForm.amount);
      const keterangan = pettyCashForm.description || 'Pengeluaran kasir';

      try {
         const { error: expErr } = await supabase.from('hq_operational_expenses').insert([{
            hq_slug: params.slug,
            branch_slug: params.slug,
            expense_date: historyDate,
            category: pettyCashForm.category,
            description: `PETTY CASH [POS-01]: ${keterangan}. Ref: ${invoiceId}`,
            amount: nominal,
            receipt_url: null
         }]);
         if (expErr) throw expErr;

         const { error: resErr } = await supabase.from('industrial_reservations').insert([{
            business_slug: params.slug,
            customer_name: 'PENGELUARAN KASIR',
            customer_whatsapp: invoiceId,
            service_name: `[PETTY CASH - ${pettyCashForm.category}] ${keterangan} - Rp ${nominal.toLocaleString()}`,
            kapster_id: null,
            booking_date: historyDate,
            booking_time: timeStr,
            payment_method: 'UANG KASIR TIL',
            total_price: 0,
            proof_url: null
         }]);
         if (resErr) throw resErr;

         alert(`✅ PENGELUARAN BERHASIL DICATAT!\nNominal: Rp ${nominal.toLocaleString()}\nData telah tersinkronisasi ke Finance & Admin.`);
         setPettyCashForm({ category: 'BIAYA KONSUMSI', amount: '', description: '' });
         fetchPettyCashToday();
      } catch (e) {
         alert('❌ Gagal mencatat pengeluaran: ' + e.message);
      } finally {
         setIsSubmittingPettyCash(false);
      }
   };


   // ============================================================
   // ENTRY KEUANGAN LENGKAP — IDENTIK DENGAN FINANCE PAGE
   // ============================================================
   const fetchCashierExpenseHistory = async () => {
      const { data: expData } = await supabase
         .from('hq_operational_expenses')
         .select('*')
         .eq('hq_slug', params.slug)
         .eq('branch_slug', params.slug)
         .eq('expense_date', historyDate)
         .order('created_at', { ascending: false });
      setCashierExpenseHistory(expData || []);
   };

   const handleCashierReceiptUpload = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setUploadingCashierReceipt(true);
      try {
         // ✅ OPTIMASI STORAGE: Kompres kuitansi sebelum upload
         const compressedFile = await compressProofImage(file);
         const cleanName = compressedFile.name.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_.]/g, '');
         const path = `${params.slug}/expenses/${Date.now()}_${cleanName}`;
         const { error: upErr } = await supabase.storage.from('portofolio').upload(path, compressedFile);
         if (upErr) throw upErr;
         const { data: urlData } = supabase.storage.from('portofolio').getPublicUrl(path);
         setCashierExpenseForm(prev => ({ ...prev, receipt_url: urlData.publicUrl }));
      } catch (err) {
         alert('❌ Gagal upload nota: ' + err.message);
      } finally {
         setUploadingCashierReceipt(false);
      }
   };

   const submitCashierExpense = async () => {
      if (!cashierExpenseForm.expense_date || !cashierExpenseForm.amount || !cashierExpenseForm.category) {
         return alert('❌ VALIDASI GAGAL: Tanggal, Kategori, dan Nominal wajib diisi!');
      }
      if (!cashierExpenseForm.pic) {
         return alert('❌ VALIDASI GAGAL: Masukkan ID Employee / No HP (PIC) yang bertanggung jawab!');
      }
      setIsSubmittingPettyCash(true);
      const payload = {
         hq_slug: params.slug,
         branch_slug: cashierExpenseForm.branch_slug || params.slug,
         expense_date: cashierExpenseForm.expense_date,
         category: cashierExpenseForm.category,
         description: `[PIC: ${cashierExpenseForm.pic}] ${cashierExpenseForm.description || ''}`,
         amount: parseInt(cashierExpenseForm.amount),
         receipt_url: cashierExpenseForm.receipt_url || null
      };
      try {
         const { error } = await supabase.from('hq_operational_expenses').insert([payload]);
         if (error) throw error;
         alert(`✅ ENTRY KEUANGAN BERHASIL!\nKategori: ${payload.category}\nNominal: Rp ${payload.amount.toLocaleString()}\nPIC: ${cashierExpenseForm.pic}\nData tersinkronisasi ke Finance & Admin.`);
         const now = new Date();
         const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
         const activeStaff = sessionStorage.getItem('fnbCashierActiveStaffName_' + params.slug);
         setCashierExpenseForm({ branch_slug: params.slug, expense_date: today, category: 'BIAYA KONSUMSI', amount: '', description: '', pic: activeStaff || '', receipt_url: null });
         fetchCashierExpenseHistory();
      } catch (err) {
         alert('❌ DATABASE ERROR: ' + err.message);
      } finally {
         setIsSubmittingPettyCash(false);
      }
   };

   // ============================================================
   // TUKAR UANG / CASH ADVANCE FUNCTIONS
   // ============================================================
   const fetchTukarUangHistory = async () => {
      try {
         const { data: fetchRes, error } = await supabase
            .from('hq_operational_expenses')
            .select('*')
            .eq('hq_slug', params.slug)
            .eq('branch_slug', params.slug)
            .in('category', ['TUKAR_UANG', 'TUKAR_UANG_BON'])
            .order('created_at', { ascending: false })
            .limit(30);
         if (error) throw error;
         setTukarUangHistory(fetchRes || []);
      } catch (err) {
         console.error('Error fetching exchange history:', err);
      }
   };

   const submitTukarUang = async () => {
      if (!tukarUangForm.employeeName && !tukarUangForm.employeeId) {
         return alert('❌ VALIDASI GAGAL: Pilih atau isi nama Karyawan!');
      }
      if (!tukarUangForm.amount || parseInt(tukarUangForm.amount) <= 0) {
         return alert('❌ VALIDASI GAGAL: Nominal wajib diisi dengan benar!');
      }

      setIsSubmittingTukar(true);
      const now = new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const tTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:00`;
      const invoiceId = `TKR${now.getFullYear().toString().slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;

      const empName = tukarUangForm.employeeId === 'CUSTOM' ? tukarUangForm.employeeName : (data.kapsters.find(k => k.id === tukarUangForm.employeeId)?.name || tukarUangForm.employeeName);
      const nominal = parseInt(tukarUangForm.amount);
      const isBon = tukarUangForm.category === 'TUKAR_UANG_BON';

      let keterangan = '';
      if (isBon) {
         keterangan = `[KASBON EMP] Karyawan: ${empName}. Ref: ${invoiceId} [OUTSTANDING]`;
      } else {
         keterangan = `[TUKAR UANG] Karyawan: ${empName}. Method: ${tukarUangForm.method}. Ref: ${invoiceId}`;
      }

      try {
         const { error: expErr } = await supabase.from('hq_operational_expenses').insert([{
            hq_slug: params.slug,
            branch_slug: params.slug,
            expense_date: today,
            category: tukarUangForm.category,
            description: keterangan,
            amount: nominal,
            receipt_url: tukarUangForm.proofUrl || null
         }]);
         if (expErr) throw expErr;

         const { error: resErr } = await supabase.from('industrial_reservations').insert([{
            business_slug: params.slug,
            customer_name: isBon ? 'KASBON KARYAWAN' : 'TUKAR UANG KASIR',
            customer_whatsapp: invoiceId,
            service_name: isBon ? `[KASBON - ${empName}] Rp ${nominal.toLocaleString()}` : `[TUKAR UANG - ${empName}] Rp ${nominal.toLocaleString()}`,
            kapster_id: tukarUangForm.employeeId === 'CUSTOM' ? null : tukarUangForm.employeeId,
            booking_date: today,
            booking_time: tTime,
            payment_method: isBon ? 'KASBON KASIR' : 'TUKAR UANG KASIR',
            total_price: 0,
            proof_url: tukarUangForm.proofUrl || null
         }]);
         if (resErr) throw resErr;

         alert(`✅ TRANSAKSI ${isBon ? 'BON' : 'TUKAR UANG'} BERHASIL DICATAT!\nKaryawan: ${empName}\nNominal: Rp ${nominal.toLocaleString()}${tukarUangForm.proofUrl ? '\n📎 Bukti transfer tersimpan.' : ''}`);
         setTukarUangForm({ employeeId: '', employeeName: '', amount: '', method: 'TRANSFER', category: 'TUKAR_UANG', description: '', proofUrl: '' });
         setShowTukarUangModal(false);
         fetchTukarUangHistory();
         fetchCashierExpenseHistory();
      } catch (err) {
         alert('❌ GAGAL MENCATAT TRANSAKSI: ' + err.message);
      } finally {
         setIsSubmittingTukar(false);
      }
   };

   // ============================================================
   // UPLOAD BUKTI TRANSFER — TUKAR UANG
   // ============================================================
   const handleTukarProofUpload = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setUploadingTukarProof(true);
      try {
         const compressedFile = await compressProofImage(file);
         const cleanName = compressedFile.name.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_.]/g, '');
         const path = `${params.slug}/tukar-uang/${Date.now()}_${cleanName}`;
         const { error: upErr } = await supabase.storage.from('portofolio').upload(path, compressedFile);
         if (upErr) throw upErr;
         const { data: urlData } = supabase.storage.from('portofolio').getPublicUrl(path);
         setTukarUangForm(prev => ({ ...prev, proofUrl: urlData.publicUrl }));
      } catch (err) {
         alert('❌ Gagal upload bukti: ' + err.message);
      } finally {
         setUploadingTukarProof(false);
      }
   };

   const handlePelunasanBon = async (expenseItem) => {
      if (!window.confirm(`Konfirmasi pelunasan BON untuk ${expenseItem.description}?`)) return;
      try {
         const now = new Date();
         const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
         const tTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:00`;
         const newDesc = expenseItem.description.replace(' [OUTSTANDING]', '') + ` [LUNAS ${today}]`;

         const { error: updateErr } = await supabase
            .from('hq_operational_expenses')
            .update({ description: newDesc, category: 'TUKAR_UANG' })
            .eq('id', expenseItem.id);
         if (updateErr) throw updateErr;

         const invoiceRef = `LNS${now.getFullYear().toString().slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
         await supabase.from('industrial_reservations').insert([{
            business_slug: params.slug,
            customer_name: `PELUNASAN BON [POS]`,
            customer_whatsapp: invoiceRef,
            service_name: `[PELUNASAN BON] ${expenseItem.description.replace(' [OUTSTANDING]', '')}`,
            kapster_id: null,
            booking_date: today,
            booking_time: tTime,
            payment_method: 'PELUNASAN BON KASIR',
            total_price: 0,
            proof_url: null
         }]);

         alert('✅ BON BERHASIL DILUNASI!');
         fetchTukarUangHistory();
         fetchCashierExpenseHistory();
      } catch (err) {
         alert('❌ GAGAL PROSES PELUNASAN: ' + err.message);
      }
   };

   // ============================================================
   // SUBMIT REGISTER NEW MEMBER
   // ============================================================
   const submitRegisterMember = async () => {
      if (!registerMemberForm.name || !registerMemberForm.phone) return alert("❌ Nama dan Nomor Handphone Wajib Diisi!");

      setIsRegisteringMember(true);

      const now = new Date();
      const uniqueCode = Math.floor(1000 + Math.random() * 9000);
      const memberIdGen = `MBR-${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getFullYear()).slice(-2)}-${uniqueCode}`;

      const expDate = new Date();
      expDate.setFullYear(expDate.getFullYear() + 1);

      const payload = {
         business_slug: params.slug,
         member_id: memberIdGen,
         name: registerMemberForm.name.toUpperCase(),
         phone: registerMemberForm.phone,
         balance: 0,
         stars: 0,
         expiry_date: expDate.toISOString().split("T")[0],
      };

      try {
         await supabase.from("studio_members").insert([payload]);
         alert(`✅ Member Baru Berhasil Dibuat!\nID: ${memberIdGen}`);
         setShowRegisterMemberModal(false);
         setRegisterMemberForm({ name: "", phone: "" });

         // Auto active member
         setActiveMember(payload);
         setMemberSearch('');
         setIsBarcodeScanMode(false);
         loadAll(true);
      } catch (e) {
         alert("❌ Gagal Buat Member: " + e.message);
      } finally {
         setIsRegisteringMember(false);
      }
   };

   useEffect(() => {
      loadAll();
      unlockAudio(); // unlock audio pada gestur pertama (pointerdown/keydown)

      // ✅ PWA SLUG STORAGE: Simpan slug ke localStorage
      try {
         localStorage.setItem('flowra_cashier_pwa_slug', params.slug);
         localStorage.setItem('flowra_cashier_pwa_path', `/${params.slug}/cashier-fnb`);
      } catch (_) { /* abaikan jika localStorage tidak tersedia */ }

      let channel;
      let fallbackInterval;

      const initRealtimeSubscription = () => {
         // ✅ OPTIMASI EGRESS: Channel per-tenant dengan filter server-side
         // Ini memastikan Supabase hanya mengirim event milik tenant ini saja,
         // bukan seluruh INSERT dari semua tenant di platform (penghematan egress 60-70%)
         channel = supabase.channel(`rt_cashier_fnb_${params.slug}`)
            .on('postgres_changes', {
               event: 'INSERT',
               schema: 'public',
               table: 'industrial_reservations',
               filter: `business_slug=eq.${params.slug}`  // ✅ Server-side filter — hemat egress
            }, payload => {
               // Double-check client-side sebagai safety net
               if (!payload.new || payload.new.business_slug !== params.slug) return;
               const newOrder = payload.new;
               if (!(newOrder.customer_name || '').includes('[POS]')) {
                  notifyNewOrder(newOrder);
                  setTimeout(() => setLiveNotification(null), 10000);
                  fetchTransactions(historyDateRef.current || getLocalDateStr());
               }
            });

         channel.subscribe((status) => {
            console.log(`[Supabase Realtime] Status: ${status}`);
            if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
               console.warn('[Supabase Realtime] Connection lost. Re-subscribing in 2s...');
               setTimeout(() => {
                  if (channel) supabase.removeChannel(channel);
                  initRealtimeSubscription();
               }, 2000);
            }
         });
      };

      initRealtimeSubscription();

      // ✅ OPTIMASI EGRESS: Fallback polling dinaikkan 30s → 120s
      // Realtime adalah mekanisme utama. Fallback hanya safety net jika realtime putus.
      // Pengurangan 75% polling egress dibanding sebelumnya.
      fallbackInterval = setInterval(() => {
         fetchTransactions(historyDateRef.current || getLocalDateStr());
      }, 120000);

      return () => {
         if (channel) supabase.removeChannel(channel);
         if (fallbackInterval) clearInterval(fallbackInterval);
      };
   }, [params.slug]);

   useEffect(() => { if (receiptData) { setTimeout(() => { window.print(); }, 800); } }, [receiptData]);

   // ============================================================
   // ✅ PWA ENGINE 1: DYNAMIC MANIFEST INJECTION
   // Inject <link rel="manifest"> yang menunjuk ke API dinamis
   // sehingga iOS membaca start_url = /{slug}/cashier, bukan /
   // Safe: hanya memodifikasi tag di <head>, tidak menyentuh data
   // ============================================================
   useEffect(() => {
      if (typeof window === 'undefined') return;
      const cashierManifestUrl = `/api/manifest/cashier-fnb/${params.slug}`;
      let injectedLink = null;

      // Cari manifest link yang sudah ada (dari layout.tsx global)
      const existingManifest = document.querySelector('link[rel="manifest"]');
      if (existingManifest) {
         // Simpan URL lama untuk restore saat keluar halaman
         const originalHref = existingManifest.getAttribute('href');
         existingManifest.setAttribute('href', cashierManifestUrl);

         // Update apple-mobile-web-app-title agar sesuai studio
         const appleTitleMeta = document.querySelector('meta[name="apple-mobile-web-app-title"]');
         const originalAppleTitle = appleTitleMeta?.getAttribute('content');
         if (appleTitleMeta && data.settings?.studio_name) {
            appleTitleMeta.setAttribute('content', `${data.settings.studio_name} Kasir`);
         }

         // Cleanup: kembalikan manifest global saat user navigasi keluar
         return () => {
            if (existingManifest) existingManifest.setAttribute('href', originalHref || '/manifest.json');
            if (appleTitleMeta && originalAppleTitle) appleTitleMeta.setAttribute('content', originalAppleTitle);
         };
      } else {
         // Jika tidak ada manifest link, buat baru dan inject
         injectedLink = document.createElement('link');
         injectedLink.rel = 'manifest';
         injectedLink.setAttribute('href', cashierManifestUrl);
         document.head.appendChild(injectedLink);

         return () => {
            if (injectedLink && document.head.contains(injectedLink)) {
               document.head.removeChild(injectedLink);
            }
         };
      }
   }, [params.slug, data.settings?.studio_name]);

   // ============================================================
   // ✅ PWA ENGINE 2: INSTALL PROMPT DETECTION
   // Deteksi platform (iOS vs Android), deteksi standalone mode,
   // tangkap beforeinstallprompt untuk Android/Chrome
   // Safe: pure event listener, tidak menyentuh data apapun
   // ============================================================
   useEffect(() => {
      if (typeof window === 'undefined') return;

      // Deteksi iOS (iPhone/iPad/iPod)
      const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
      setIsIOSDevice(isIOS);

      // Deteksi jika SUDAH berjalan sebagai standalone PWA (sudah diinstall)
      const standalone =
         window.matchMedia('(display-mode: standalone)').matches ||
         window.navigator.standalone === true;
      setIsInStandaloneMode(standalone);

      // Jika sudah standalone → tidak perlu tampilkan banner install
      if (standalone) return;

      // Tampilkan banner setelah 4 detik (beri waktu user pakai dulu)
      // Cek sessionStorage agar banner tidak muncul berulang di sesi yang sama
      const bannerTimer = setTimeout(() => {
         const dismissed = sessionStorage.getItem(`pwa_cashier_dismissed_${params.slug}`);
         if (!dismissed) {
            setShowInstallBanner(true);
         }
      }, 4000);

      // Android/Chrome: Tangkap beforeinstallprompt event
      const handleBeforeInstall = (e) => {
         e.preventDefault();
         deferredInstallPrompt.current = e;
         // Tampilkan banner segera saat event tersedia
         const dismissed = sessionStorage.getItem(`pwa_cashier_dismissed_${params.slug}`);
         if (!dismissed) setShowInstallBanner(true);
      };
      window.addEventListener('beforeinstallprompt', handleBeforeInstall);

      // Jika user berhasil install via banner → sembunyikan banner
      const handleAppInstalled = () => {
         setShowInstallBanner(false);
         setIsInStandaloneMode(true);
         deferredInstallPrompt.current = null;
      };
      window.addEventListener('appinstalled', handleAppInstalled);

      return () => {
         clearTimeout(bannerTimer);
         window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
         window.removeEventListener('appinstalled', handleAppInstalled);
      };
   }, [params.slug]);

   // Handler dismiss banner — simpan ke sessionStorage agar tidak muncul lagi di sesi ini
   const handleDismissInstallBanner = () => {
      setShowInstallBanner(false);
      sessionStorage.setItem(`pwa_cashier_dismissed_${params.slug}`, '1');
   };

   // Handler install untuk Android/Chrome — trigger native browser install prompt
   const handleTriggerInstallPrompt = async () => {
      if (!deferredInstallPrompt.current) return;
      try {
         deferredInstallPrompt.current.prompt();
         const { outcome } = await deferredInstallPrompt.current.userChoice;
         if (outcome === 'accepted') {
            setShowInstallBanner(false);
            deferredInstallPrompt.current = null;
         }
      } catch (_err) {
         // Abaikan error jika prompt gagal — tidak merusak apapun
      }
   };

   const handlePinPress = (num) => { if (pinInput.length < 16) setPinInput(prev => prev + num); };
   const handlePinDelete = () => { setPinInput(prev => prev.slice(0, -1)); };
   const handleLoginSubmit = () => {
      if (pinInput === actualPassword) {
         setAuthStage('shift');
         sessionStorage.setItem('fnbCashierAuth_' + params.slug, 'true');
         sessionStorage.removeItem('fnbCashierActiveStaffName_' + params.slug);
         setPinInput('');
         return;
      }
      if (data.kapsters && data.kapsters.length > 0) {
         const matchingStaff = data.kapsters.find(k => k.whatsapp_staff && k.whatsapp_staff.trim() === pinInput.trim());
         if (matchingStaff) {
            setAuthStage('shift');
            sessionStorage.setItem('fnbCashierAuth_' + params.slug, 'true');
            sessionStorage.setItem('fnbCashierActiveStaffName_' + params.slug, matchingStaff.name);
            setPinInput('');
            return;
         }
      }
      alert("❌ PIN atau WA Staff SALAH!");
      setPinInput('');
   };

   const searchMember = (overrideVal) => {
      const query = overrideVal || memberSearch;
      if (!query) return;
      const found = data.members.find(m => (m.phone || '').includes(query) || (m.member_id || '').toLowerCase().includes(query.toLowerCase()));
      if (found) {
         setActiveMember(found); setForm({ ...form, name: found.name || 'Member', wa: found.phone || '' }); setMemberSearch(''); setIsBarcodeScanMode(false);
         if (found.expiry_date && new Date(found.expiry_date) < new Date()) { alert("⚠️ MEMBER CARD INI SUDAH EXPIRED! Bintang akan hangus jika tidak diperpanjang."); }
      } else { alert("Member tidak ditemukan di sistem!"); }
   };

   const addToCartService = (service, kapster) => {
      let finalPrice = service.price || 0;
      if (service.kapster_prices && service.kapster_prices[kapster.id] !== undefined) { finalPrice = service.kapster_prices[kapster.id]; }
      const cartItem = { cartId: `svc_${Date.now()}_${Math.random()}`, id: service.id, type: 'service', name: service.name || 'Unnamed Service', price: finalPrice, qty: 1, kapster_id: kapster.id, kapster_name: kapster.name || 'Unnamed Kapster' };
      setCart([...cart, cartItem]); setKapsterModal(null);
   };

   const addToCartVariant = (product, variant) => {
      let finalPrice = product.price || 0;
      if (product.discount_pct > 0) finalPrice = finalPrice - ((finalPrice * product.discount_pct) / 100);
      finalPrice += (variant.price_modifier || 0);

      const cartId = `variant_${product.id}_${variant.sku}_${Date.now()}_${Math.random()}`;
      const inCart = cart.filter(c => c.variant_sku === variant.sku).reduce((sum, c) => sum + c.qty, 0);

      if (variant.stock === 0) return alert(`🚫 STOK HABIS!\nVarian "${variant.name}" sudah tidak tersedia.`);
      if (inCart >= variant.stock) return alert(`⚠️ STOK TIDAK CUKUP!\nVarian "${variant.name}" hanya tersisa ${variant.stock} unit.`);

      setCart([...cart, {
         cartId,
         id: product.id,
         type: 'product',
         name: `${product.name} - ${variant.name}`,
         price: finalPrice,
         basePrice: finalPrice,
         qty: 1,
         kapster_id: null,
         variant_sku: variant.sku,
         addons: [],
         notes: ''
      }]);
      setVariantModal(null);
   };

   const confirmAddonAndCart = () => {
      let finalPrice = addonModal.price || 0;
      if ((addonModal.discount_pct || 0) > 0) {
         finalPrice = addonModal.price - ((addonModal.price * addonModal.discount_pct) / 100);
      }
      const addonPriceTotal = selectedAddons.reduce((sum, ad) => sum + ad.price, 0);
      finalPrice += addonPriceTotal;

      const cartId = `product_${addonModal.id}_${selectedAddons.map(a => a.id).join('-')}_${addonNotes ? encodeURIComponent(addonNotes) : ''}`;
      const existingIndex = cart.findIndex(c => c.cartId === cartId);

      if (existingIndex >= 0) {
         const newCart = [...cart];
         newCart[existingIndex].qty += 1;
         setCart(newCart);
      } else {
         setCart([...cart, {
            cartId,
            id: addonModal.id,
            type: 'product',
            name: addonModal.name,
            price: finalPrice,
            qty: 1,
            kapster_id: null,
            addons: selectedAddons,
            notes: addonNotes
         }]);
      }
      setAddonModal(null);
      setSelectedAddons([]);
      setAddonNotes('');
   };

   const addToCartItem = (item, type) => {
      // ✅ STEP 4: STOCK VALIDATION
      if (type === 'product') {
         if (item.has_variants) {
            setVariantModal(item);
            return;
         }
         const stockQty = item.stock_qty;
         if (stockQty !== undefined && stockQty !== null) {
            const inCart = cart.filter(c => c.id === item.id && c.type === 'product').reduce((sum, c) => sum + c.qty, 0);
            if (stockQty === 0) {
               return alert(`🚫 STOK HABIS!\n"${item.name}" sudah tidak tersedia.\nMinta admin untuk update stok.`);
            }
            if (inCart >= stockQty) {
               return alert(`⚠️ STOK TIDAK CUKUP!\n"${item.name}" hanya tersisa ${stockQty} unit.`);
            }
            if (stockQty <= (item.low_stock_threshold || 5) && inCart === 0) {
               const proceed = window.confirm(`⚠️ STOK KRITIS!\n"${item.name}" hanya tersisa ${stockQty} unit lagi.\nLanjutkan?`);
               if (!proceed) return;
            }
         }
         let finalPrice = item.price || 0;
         let basePrice = item.price || 0;
         if ((item.discount_pct || 0) > 0) {
            finalPrice = item.price - ((item.price * item.discount_pct) / 100);
            basePrice = finalPrice;
         }
         const cartId = `product_${item.id}_${Date.now()}_${Math.random()}`;
         setCart([...cart, {
            cartId,
            id: item.id,
            type: 'product',
            name: item.name || 'Unnamed Product',
            price: finalPrice,
            basePrice: basePrice,
            qty: 1,
            kapster_id: null,
            addons: [],
            notes: ''
         }]);
         return;
      }
      let finalPrice = item.price || 0;
      let itemName = type === 'product' ? (item.name || 'Unnamed Product') : (item.course_name || 'Unnamed Course');
      if (type === 'product' && (item.discount_pct || 0) > 0) { finalPrice = item.price - ((item.price * item.discount_pct) / 100); }
      const cartId = `${type}_${item.id}`;
      const existingIndex = cart.findIndex(c => c.cartId === cartId);
      if (existingIndex >= 0) { const newCart = [...cart]; newCart[existingIndex].qty += 1; setCart(newCart); }
      else { setCart([...cart, { cartId, id: item.id, type, name: itemName, price: finalPrice, qty: 1, kapster_id: null }]); }
   };

   const updateQty = (cartId, delta) => {
      setCart(cart.map(c => {
         if (c.cartId !== cartId) return c;
         const newQty = c.qty + delta;
         if (newQty <= 0) return c; // prevent going below 1
         // Stock cap: only enforce when increasing qty for products with stock_qty
         if (delta > 0 && c.type === 'product') {
            const product = data.products.find(p => p.id === c.id);
            const stockQty = product?.stock_qty;
            if (stockQty !== undefined && stockQty !== null && newQty > stockQty) {
               alert(`⚠️ STOK TIDAK CUKUP!\n"${c.name}" hanya tersisa ${stockQty} unit.\nTidak bisa menambah lebih dari stok yang ada.`);
               return c;
            }
         }
         return { ...c, qty: newQty };
      }));
   };
   const removeCartItem = (cartId) => { setCart(cart.filter(c => c.cartId !== cartId)); };
   const clearCart = () => { if (window.confirm("Delete All Items?")) { setCart([]); setDisabledPromos({}); } };

   const toggleAddonInCartItem = (cartId, addon) => {
      setCart(prevCart => prevCart.map(c => {
         if (c.cartId !== cartId) return c;
         const currentAddons = c.addons || [];
         const isSelected = currentAddons.some(a => a.id === addon.id);
         let newAddons;
         if (isSelected) {
            newAddons = currentAddons.filter(a => a.id !== addon.id);
         } else {
            newAddons = [...currentAddons, addon];
         }
         const addonsPriceTotal = newAddons.reduce((sum, ad) => sum + ad.price, 0);
         const basePrice = c.basePrice || c.price;
         const newPrice = basePrice + addonsPriceTotal;
         return {
            ...c,
            addons: newAddons,
            price: newPrice,
            basePrice: basePrice
         };
      }));
   };

   const toggleNoteInCartItem = (cartId, option) => {
      setCart(prevCart => prevCart.map(c => {
         if (c.cartId !== cartId) return c;
         let currentNotes = c.notes || '';
         let noteParts = currentNotes.split(',').map(p => p.trim()).filter(Boolean);
         if (noteParts.includes(option)) {
            noteParts = noteParts.filter(p => p !== option);
         } else {
            noteParts.push(option);
         }
         return { ...c, notes: noteParts.join(', ') };
      }));
   };

   const updateNoteInCartItem = (cartId, value) => {
      setCart(prevCart => prevCart.map(c => {
         if (c.cartId !== cartId) return c;
         return { ...c, notes: value };
      }));
   };

   const addQuickNote = () => {
      const newOpt = window.prompt("Masukkan pilihan keterangan cepat baru (contoh: Extra Shot, Warm):");
      if (newOpt && newOpt.trim()) {
         const trimmed = newOpt.trim();
         if (!quickNotes.includes(trimmed)) {
            const updated = [...quickNotes, trimmed];
            setQuickNotes(updated);
            localStorage.setItem('fnb_quick_notes', JSON.stringify(updated));
         }
      }
   };

    const autoPromos = useMemo(() => {
       if (data.settings?.business_type !== 'fnb') return { itemDiscounts: {}, globalDiscount: 0, logs: [] };

       const calculatedItemDiscounts = {};
       let calculatedGlobalDiscount = 0;
       const appliedPromoLogs = [];

       const now = new Date();
       const currentDay = now.getDay();
       const currentTimeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
       const todayDateStr = getLocalDateStr(now);

       const activeRules = (Array.isArray(fnbDiscounts) ? fnbDiscounts : []).filter(rule => {
          if (!rule || !rule.is_active) return false;
          if (disabledPromos[rule.id]) return false;
          
          const schedule = rule.schedule || {};
          if (schedule.type === 'DATE_RANGE') {
             if (schedule.start_date && todayDateStr < schedule.start_date) return false;
             if (schedule.end_date && todayDateStr > schedule.end_date) return false;
          }
          
          if (schedule.start_time && schedule.end_time) {
             if (currentTimeStr < schedule.start_time || currentTimeStr > schedule.end_time) return false;
          }
          
          if (schedule.days && Array.isArray(schedule.days) && !schedule.days.includes(currentDay)) return false;
          
          return true;
       });

       let cartItemsCopy = (cart || []).map(item => ({ ...item })).sort((a, b) => (a.price || 0) - (b.price || 0));

       activeRules.forEach(rule => {
          const rd = rule.rule_data || {};
          if (rule.discount_type === 'BUY_X_GET_Y') {
             const buy_product_ids = rd.buy_product_ids || [];
             const buy_qty = rd.buy_qty ?? 2;
             const get_product_ids = rd.get_product_ids || [];
             const get_qty = rd.get_qty ?? 1;
             const get_discount_pct = rd.get_discount_pct ?? 100;
             const isOverlap = Array.isArray(buy_product_ids) && Array.isArray(get_product_ids) && buy_product_ids.some(id => get_product_ids.includes(id));
             
             if (isOverlap) {
                const groupItems = cartItemsCopy.filter(item => item.type === 'product' && buy_product_ids.includes(item.id));
                const totalQty = groupItems.reduce((sum, item) => sum + (item.qty || 1), 0);
                const cycle = buy_qty + get_qty;
                const freeCount = Math.floor(totalQty / cycle) * get_qty;
                
                if (freeCount > 0) {
                   let discountedCount = 0;
                   for (let item of groupItems) {
                      if (discountedCount >= freeCount) break;
                      const discountQtyForThisItem = Math.min(item.qty || 1, freeCount - discountedCount);
                      if (discountQtyForThisItem > 0) {
                         calculatedItemDiscounts[item.cartId] = {
                            pct: get_discount_pct,
                            type: 'FNB_PROMO',
                            note: rule.name,
                            qty: discountQtyForThisItem
                         };
                         discountedCount += discountQtyForThisItem;
                      }
                   }
                   appliedPromoLogs.push({ name: rule.name, desc: `Gratis ${freeCount}x item` });
                }
             } else {
                const buyItems = cartItemsCopy.filter(item => item.type === 'product' && buy_product_ids.includes(item.id));
                const getItems = cartItemsCopy.filter(item => item.type === 'product' && get_product_ids.includes(item.id));
                
                const totalBuyQty = buyItems.reduce((sum, item) => sum + (item.qty || 1), 0);
                const timesApplied = Math.floor(totalBuyQty / buy_qty);
                const freeCountAllowed = timesApplied * get_qty;
                const totalGetQty = getItems.reduce((sum, item) => sum + (item.qty || 1), 0);
                const finalDiscountQty = Math.min(freeCountAllowed, totalGetQty);
                
                if (finalDiscountQty > 0) {
                   let discountedCount = 0;
                   for (let item of getItems) {
                      if (discountedCount >= finalDiscountQty) break;
                      const discountQtyForThisItem = Math.min(item.qty || 1, finalDiscountQty - discountedCount);
                      if (discountQtyForThisItem > 0) {
                         calculatedItemDiscounts[item.cartId] = {
                            pct: get_discount_pct,
                            type: 'FNB_PROMO',
                            note: rule.name,
                            qty: discountQtyForThisItem
                         };
                         discountedCount += discountQtyForThisItem;
                      }
                   }
                   appliedPromoLogs.push({ name: rule.name, desc: `Diskon ${get_discount_pct}% untuk ${finalDiscountQty}x bonus` });
                }
             }
          } else if (rule.discount_type === 'PERCENTAGE') {
             const product_ids = rd.product_ids || [];
             const discount_pct = rd.discount_pct ?? 10;
             let matchCount = 0;
             cartItemsCopy.forEach(item => {
                if (item.type === 'product' && Array.isArray(product_ids) && product_ids.includes(item.id)) {
                   calculatedItemDiscounts[item.cartId] = {
                      pct: discount_pct,
                      type: 'FNB_PROMO',
                      note: rule.name,
                      qty: item.qty || 1
                   };
                   matchCount += (item.qty || 1);
                }
             });
             if (matchCount > 0) {
                appliedPromoLogs.push({ name: rule.name, desc: `Diskon ${discount_pct}% pada ${matchCount} item` });
             }
          } else if (rule.discount_type === 'CROSS_SELL') {
             const trigger_product_ids = rd.trigger_product_ids || [];
             const target_product_ids = rd.target_product_ids || [];
             const target_discount_pct = rd.target_discount_pct ?? 50;
             const triggerItems = cartItemsCopy.filter(item => item.type === 'product' && Array.isArray(trigger_product_ids) && trigger_product_ids.includes(item.id));
             const targetItems = cartItemsCopy.filter(item => item.type === 'product' && Array.isArray(target_product_ids) && target_product_ids.includes(item.id));
             
             const totalTriggerQty = triggerItems.reduce((sum, item) => sum + (item.qty || 1), 0);
             const totalTargetQty = targetItems.reduce((sum, item) => sum + (item.qty || 1), 0);
             const discountedCountAllowed = Math.min(totalTriggerQty, totalTargetQty);
             
             if (discountedCountAllowed > 0) {
                let discountedCount = 0;
                for (let item of targetItems) {
                   if (discountedCount >= discountedCountAllowed) break;
                   const discountQtyForThisItem = Math.min(item.qty || 1, discountedCountAllowed - discountedCount);
                   if (discountQtyForThisItem > 0) {
                      calculatedItemDiscounts[item.cartId] = {
                         pct: target_discount_pct,
                         type: 'FNB_PROMO',
                         note: rule.name,
                         qty: discountQtyForThisItem
                      };
                      discountedCount += discountQtyForThisItem;
                   }
                }
                appliedPromoLogs.push({ name: rule.name, desc: `Diskon ${target_discount_pct}% untuk ${discountedCountAllowed}x cross-sell` });
             }
          } else if (rule.discount_type === 'VOLUME_THRESHOLD') {
             const min_amount = rd.min_amount ?? 100000;
             const discount_pct = rd.discount_pct ?? 10;
             const originalSubtotal = (cart || []).reduce((sum, item) => sum + ((item.price || 0) * (item.qty || 1)), 0);
             if (originalSubtotal >= min_amount) {
                const discountValue = Math.round(originalSubtotal * (discount_pct / 100));
                calculatedGlobalDiscount = Math.max(calculatedGlobalDiscount, discountValue);
                appliedPromoLogs.push({ name: rule.name, desc: `Potongan ${discount_pct}% (${cfmt(discountValue)})` });
             }
          }
       });

       return { itemDiscounts: calculatedItemDiscounts, globalDiscount: calculatedGlobalDiscount, logs: appliedPromoLogs };
    }, [cart, fnbDiscounts, data.settings?.business_type, cfmt]);

    const subTotalOriginal = (cart || []).reduce((sum, item) => sum + ((item?.price || 0) * (item?.qty || 1)), 0);
    const totalItemDiscount = (cart || []).reduce((sum, item) => {
       if (!item) return sum;
       const customDisc = itemDiscounts?.[item.cartId];
       const autoDisc = autoPromos?.itemDiscounts?.[item.cartId];
       
       let pct = 0;
       let qtyToDisc = item.qty || 1;
       
       if (customDisc) {
          pct = customDisc.pct || 0;
       } else if (autoDisc) {
          pct = autoDisc.pct || 0;
          qtyToDisc = autoDisc.qty ?? item.qty;
       }
       
       return sum + (((item.price || 0) * (pct / 100)) * (qtyToDisc || 1));
    }, 0);
    const subTotal = Math.max(0, subTotalOriginal - totalItemDiscount);
    const tipAmt = (form.tipKapsterId && parseInt(form.tipAmount) > 0) ? parseInt(form.tipAmount) : 0;
    const globalDiscountAmt = (parseInt(customDiscount) || 0) + (autoPromos?.globalDiscount || 0);
    const totalBelanja = Math.max(0, subTotal - globalDiscountAmt) + tipAmt;
   const kembalian = form.paymentMethod === 'CASH' && form.cashReceived ? (parseInt(form.cashReceived) - totalBelanja) : 0;
   const quickCashOptions = [totalBelanja, 50000, 100000, 200000].filter(val => val >= totalBelanja);
   const uniqueQuickCash = [...new Set(quickCashOptions)].sort((a, b) => a - b);

   const processTransaction = async () => {
      if (cart.length === 0) return alert("Keranjang Kosong!");
      if (!form.name || form.name.trim() === '') return alert("⚠️ NAMA CUSTOMER WAJIB DIISI!\nData ini diperlukan untuk sinkronisasi CRM Admin.");
      if (orderType === 'DINE_IN' && (!tableNum || tableNum.trim() === '')) {
         return alert("⚠️ NOMOR MEJA WAJIB DIISI UNTUK DINE IN!");
      }
      if (form.paymentMethod === 'CASH' && (!form.cashReceived || parseInt(form.cashReceived) < totalBelanja)) return alert("Uang tunai kurang!");
      if (form.paymentMethod === 'MEMBER_BALANCE') {
         if (!activeMember) return alert("Pilih member terlebih dahulu!");
         if ((activeMember.balance || 0) < totalBelanja) return alert("Saldo Member Tidak Mencukupi! Harap Top Up terlebih dahulu.");
      }

      setIsProcessing(true);
      const now = new Date();
      const invoiceId = `POS${now.getFullYear().toString().slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
      const tDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const tTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:00`;

      let payloads = [];
      let methodLabel = form.paymentMethod === 'EDC' ? `EDC ${form.selectedBank}` : form.paymentMethod;
      if (form.paymentMethod === 'MEMBER_BALANCE') methodLabel = 'SALDO MEMBER';

      const safeCustName = form.name || orderType || 'Walk In';
      const custNameFormat = `${safeCustName} [POS]${activeMember ? ` [MBR]` : ''}`;

      // Calculate items after item discount
      const totalOfAllItemsAfterItemDisc = cart.reduce((sum, it) => {
         const customDisc = itemDiscounts[it.cartId];
         const autoDisc = autoPromos.itemDiscounts[it.cartId];
         let pct = 0;
         let qtyToDisc = it.qty;
         if (customDisc) {
            pct = customDisc.pct || 0;
         } else if (autoDisc) {
            pct = autoDisc.pct || 0;
            qtyToDisc = autoDisc.qty ?? it.qty;
         }
         const priceAfterDisc = it.price * (1 - pct / 100);
         const normalPrice = it.price;
         const finalPriceSum = (priceAfterDisc * qtyToDisc) + (normalPrice * (it.qty - qtyToDisc));
         return sum + finalPriceSum;
      }, 0);

      // Distribute global discount (customDiscount + auto volume discount) proportionally
      const globalDiscountAmt = (parseInt(customDiscount) || 0) + autoPromos.globalDiscount;
      let remainingGlobalDiscount = globalDiscountAmt;
      let itemsAdded = 0;
      const totalItemsCount = cart.reduce((sum, it) => sum + it.qty, 0);

      const receiptCartItems = [];

      for (let item of cart) {
         const customDisc = itemDiscounts[item.cartId];
         const autoDisc = autoPromos.itemDiscounts[item.cartId];
         
         let averagePct = 0;
         let totalFinalPriceSum = 0;
         
         let customPct = customDisc ? (customDisc.pct || 0) : 0;
         let autoPct = autoDisc ? (autoDisc.pct || 0) : 0;
         let autoQty = autoDisc ? (autoDisc.qty ?? item.qty) : 0;
         
         if (customDisc) {
            averagePct = customPct;
            totalFinalPriceSum = (item.price * (1 - customPct / 100)) * item.qty;
         } else if (autoDisc) {
            totalFinalPriceSum = (item.price * (1 - autoPct / 100)) * autoQty + item.price * (item.qty - autoQty);
            averagePct = item.price > 0 ? Math.round((1 - (totalFinalPriceSum / (item.price * item.qty))) * 100) : 0;
         } else {
            totalFinalPriceSum = item.price * item.qty;
         }

         receiptCartItems.push({
            ...item,
            finalPrice: totalFinalPriceSum / item.qty,
            discountPct: averagePct,
            discountType: customDisc ? (customDisc.type || null) : (autoDisc ? (autoDisc.type || null) : null),
            discountNote: customDisc ? (customDisc.note || null) : (autoDisc ? (autoDisc.note || null) : null)
         });

         for (let i = 0; i < item.qty; i++) {
            itemsAdded++;
            let sName = item.name || 'Item';
            if (item.type === 'product') {
               const addonNames = (item.addons || []).map(a => a.name).join(', ');
               const addonStr = addonNames ? ` + ${addonNames}` : '';

               let typeStr = 'Take Away';
               if (orderType === 'DINE_IN') typeStr = `Dine In Meja ${tableNum || ''}`;
               else if (orderType === 'GOFOOD') typeStr = 'GoFood';
               else if (orderType === 'GRABFOOD') typeStr = 'GrabFood';
               else if (orderType === 'SHOPEEFOOD') typeStr = 'ShopeeFood';

               const itemNotesStr = item.notes?.trim() ? ` [Catatan: ${item.notes.trim()}]` : '';
               const orderNotesStr = globalOrderNote?.trim() ? ` [Order Note: ${globalOrderNote.trim()}]` : '';

               sName = `[FNB] ${item.name}${addonStr} (${typeStr})${itemNotesStr}${orderNotesStr}`;
            } else if (item.type === 'academy') {
               sName = `[ACADEMY] ${sName}`;
            }

            let itemPct = 0;
            let itemDiscType = null;
            let itemDiscNote = null;
            
            if (customDisc) {
               itemPct = customDisc.pct || 0;
               itemDiscType = customDisc.type || null;
               itemDiscNote = customDisc.note || null;
            } else if (autoDisc) {
               if (i < autoQty) {
                  itemPct = autoPct;
                  itemDiscType = autoDisc.type || null;
                  itemDiscNote = autoDisc.note || null;
               }
            }

            const unitPriceAfterItemDisc = item.price * (1 - itemPct / 100);

            let allocatedGlobalDisc = 0;
            if (totalOfAllItemsAfterItemDisc > 0) {
               if (itemsAdded === totalItemsCount) {
                  allocatedGlobalDisc = remainingGlobalDiscount;
               } else {
                  allocatedGlobalDisc = Math.round((unitPriceAfterItemDisc / totalOfAllItemsAfterItemDisc) * globalDiscountAmt);
                  remainingGlobalDiscount -= allocatedGlobalDisc;
               }
            }

            const dbPrice = Math.max(0, unitPriceAfterItemDisc - allocatedGlobalDisc);

            payloads.push({
               business_slug: params.slug,
               customer_name: custNameFormat,
               customer_whatsapp: form.wa || invoiceId,
               service_name: sName,
               kapster_id: item.kapster_id || null,
               booking_date: tDate,
               booking_time: tTime,
               payment_method: methodLabel,
               total_price: dbPrice,
               proof_url: null,
               original_price: item.price,
               discount_pct: itemPct,
               discount_type: itemDiscType,
               discount_note: itemDiscNote
            });
         }
      }

      // Append tip if applicable
      if (form.tipKapsterId && parseInt(form.tipAmount) > 0) {
         const tipKapster = data.kapsters.find(k => k.id === form.tipKapsterId);
         const tipName = `[TIP] ${(tipKapster?.name || 'KAPSTER').toUpperCase()}`;
         const tipMethodLabel = form.tipMethod || 'QRIS (TIP)';

         payloads.push({
            business_slug: params.slug,
            customer_name: custNameFormat,
            customer_whatsapp: form.wa || invoiceId,
            service_name: tipName,
            kapster_id: form.tipKapsterId,
            booking_date: tDate,
            booking_time: tTime,
            payment_method: tipMethodLabel,
            total_price: parseInt(form.tipAmount),
            proof_url: null,
            original_price: parseInt(form.tipAmount),
            discount_pct: 0,
            discount_type: null,
            discount_note: null
         });

         receiptCartItems.push({
            cartId: `tip_${Date.now()}`,
            name: `TIP: ${(tipKapster?.name || 'KAPSTER').toUpperCase()}`,
            price: parseInt(form.tipAmount),
            qty: 1,
            kapster_id: form.tipKapsterId,
            kapster_name: tipKapster?.name || ''
         });
      }

      let earnedStars = 0; let newBalance = activeMember?.balance || 0;

      try {
         // ✅ STEP 6: OFFLINE MODE — queue jika tidak ada koneksi
         if (!navigator.onLine) {
            payloads.forEach(p => enqueueOfflineTx(p));
            setReceiptData({
               isReprint: false, invoiceId, date: now.toLocaleString('id-ID'), customer: form.name || 'Walk-In', orderType, queueNo: transactions.length + 1,
               items: receiptCartItems, total: totalBelanja, method: methodLabel, cash: form.cashReceived || 0,
               change: kembalian, notes: '[OFFLINE] Transaksi akan sync otomatis saat internet kembali. ' + (data.settings?.receipt_notes || ''),
               member: null, customDiscount: globalDiscountAmt, subTotal: subTotal
            });
            setChangeDueData({ grandTotal: totalBelanja - tipAmt, discount: globalDiscountAmt, totalDue: totalBelanja, payment: form.paymentMethod === 'CASH' ? parseInt(form.cashReceived || 0) : totalBelanja, change: form.paymentMethod === 'CASH' ? kembalian : 0, method: methodLabel, customer: form.name || 'Walk-In', invoiceId });
            setCart([]); setForm({ name: '', wa: '', paymentMethod: 'CASH', cashReceived: '', selectedBank: BANK_LIST[0], tipKapsterId: '', tipAmount: '', tipMethod: 'QRIS (TIP)' });
            setItemDiscounts({}); setCustomDiscount(0); setDisabledPromos({});
            setTableNum(''); setGlobalOrderNote(''); setOrderType('DINE_IN');
            setPaymentModal(false); setIsProcessing(false);
            return;
         }
         if (form.paymentMethod === 'MIDTRANS ONLINE' && data.settings?.midtrans_client_key) {
            // Trigger API to get Token
            const reqPayload = {
               order_id: invoiceId,
               gross_amount: totalBelanja,
               customer_details: { name: custNameFormat.replace(' [POS]', ''), phone: form.wa || invoiceId },
               is_production: data.settings.midtrans_is_production
            };
            const res = await fetch('/api/midtrans-token', {
               method: 'POST',
               headers: { 'Content-Type': 'application/json' },
               body: JSON.stringify(reqPayload)
            });
            const snapData = await res.json();

            if (snapData.token) {
               window.snap.pay(snapData.token, {
                  onSuccess: async function (result) {
                     await supabase.from('industrial_reservations').insert(payloads);
                     // Proceed success UI
                     setReceiptData({
                        isReprint: false, invoiceId, date: now.toLocaleString('id-ID'), customer: custNameFormat.replace(' [POS]', ''), orderType, queueNo: transactions.length + 1,
                        items: receiptCartItems, total: totalBelanja, method: 'MIDTRANS ONLINE', cash: totalBelanja,
                        change: 0, notes: data.settings?.receipt_notes || '',
                        member: null, customDiscount: globalDiscountAmt, subTotal: subTotal
                     });
                     setChangeDueData({ grandTotal: totalBelanja - tipAmt, discount: globalDiscountAmt, totalDue: totalBelanja, payment: totalBelanja, change: 0, method: 'MIDTRANS ONLINE', customer: custNameFormat.replace(' [POS]', ''), invoiceId });
                     setCart([]); setForm({ name: '', wa: '', paymentMethod: 'CASH', cashReceived: '', selectedBank: BANK_LIST[0], tipKapsterId: '', tipAmount: '', tipMethod: 'QRIS (TIP)' });
                     setItemDiscounts({}); setCustomDiscount(0); setDisabledPromos({});
                     setTableNum(''); setGlobalOrderNote(''); setOrderType('DINE_IN');
                     setPaymentModal(false); setIsProcessing(false); setActiveMember(null); loadAll(true);
                  },
                  onPending: function (result) {
                     alert("Menunggu pembayaran...");
                  },
                  onError: function (result) {
                     alert("Pembayaran Gagal: " + result.status_message);
                  },
                  onClose: function () {
                     alert("Anda menutup popup sebelum pembayaran selesai.");
                  }
               });
            } else {
               alert("Midtrans Token Error: " + (snapData.error || 'Unknown Error'));
            }
            return;
         }

         await supabase.from('industrial_reservations').insert(payloads);

if (activeMember) {
             earnedStars = Math.floor((totalBelanja - tipAmt) / STAR_THRESHOLD);
              // ✅ FIX MIGRASI: Update points ke DB loyalty, bukan DB transaksi utama
              // Alasan: Points harus tetap tersimpan walau history transaksi dihapus
              if (activeMember) {
                 await supabaseLoyalty.updateMemberLoyalty(
                    params.slug,
                    activeMember.phone || activeMember.wa || '',
                    { stars: (activeMember.stars || 0) + earnedStars }
                 );
              }
              // Balance tetap diupdate ke DB transaksi utama (untuk fitur balance kasir)
              if (activeMember && form.paymentMethod === 'MEMBER_BALANCE') {
                 await supabase.from('studio_members').update({ balance: newBalance }).eq('id', activeMember.id);
              }
          }

         setReceiptData({
            isReprint: false, invoiceId, date: now.toLocaleString('id-ID'), customer: custNameFormat.replace(' [POS]', ''), orderType, queueNo: transactions.length + 1,
            items: receiptCartItems, total: totalBelanja, method: methodLabel, cash: form.cashReceived || 0,
            change: kembalian, notes: data.settings?.receipt_notes || '',
            member: activeMember ? { id: activeMember.member_id, earnedStars, currentStars: (activeMember.stars || 0) + earnedStars, currentBalance: newBalance } : null,
            customDiscount: globalDiscountAmt, subTotal: subTotal
         });

         // ✅ TRIGGER CHANGE DUE MODAL PROFESIONAL
         setChangeDueData({
            grandTotal: totalBelanja - tipAmt,
            discount: globalDiscountAmt,
            totalDue: totalBelanja,
            payment: form.paymentMethod === 'CASH' ? parseInt(form.cashReceived || 0) : totalBelanja,
            change: form.paymentMethod === 'CASH' ? kembalian : 0,
            method: methodLabel,
            customer: custNameFormat.replace(' [POS]', ''),
            invoiceId
         });

         setCart([]); setForm({ name: '', wa: '', paymentMethod: 'CASH', cashReceived: '', selectedBank: BANK_LIST[0], tipKapsterId: '', tipAmount: '', tipMethod: 'QRIS (TIP)' });
         setItemDiscounts({}); setCustomDiscount(0);
         setTableNum(''); setGlobalOrderNote(''); setOrderType('DINE_IN');
         setPaymentModal(false); setActiveMember(null); loadAll(true);
      } catch (e) { alert("Transaction Failed: " + e.message); } finally { setIsProcessing(false); }
   };

   const processTopUp = async () => {
      if (!topUpForm.amount || topUpForm.amount <= 0) return alert("Masukkan nominal top up yang benar!");
      setIsProcessing(true);
      const amount = parseInt(topUpForm.amount);

      const now = new Date();
      const tDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const tTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:00`;
      const invoiceId = `TPUP${now.getFullYear().toString().slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;

      let methodLabel = topUpForm.method === 'EDC' ? `EDC ${topUpForm.bank}` : topUpForm.method;
      const extDate = new Date(); extDate.setFullYear(extDate.getFullYear() + 1);

      try {
         const newBalance = (activeMember.balance || 0) + amount;
         await supabase.from('studio_members').update({ balance: newBalance, expiry_date: extDate.toISOString().split('T')[0] }).eq('id', activeMember.id);

         await supabase.from('industrial_reservations').insert([{ business_slug: params.slug, customer_name: `${activeMember.name || 'Member'} [POS] [MBR]`, customer_whatsapp: activeMember.phone || invoiceId, service_name: `[TOP UP SALDO] ${activeMember.member_id}`, kapster_id: null, booking_date: tDate, booking_time: tTime, payment_method: methodLabel, total_price: amount, proof_url: null }]);

         setReceiptData({
            isReprint: false, invoiceId, date: now.toLocaleString('id-ID'), customer: activeMember.name, orderType: 'TOP UP BALANCE', queueNo: '-',
            items: [{ name: 'TOP UP SALDO MEMBER', qty: 1, price: amount }], total: amount, method: methodLabel, cash: amount, change: 0, notes: 'Terima kasih telah melakukan Top Up.',
            member: { id: activeMember.member_id, earnedStars: 0, currentStars: activeMember.stars || 0, currentBalance: newBalance }
         });

         setShowTopUpModal(false); setTopUpForm({ amount: '', method: 'CASH', bank: '' }); loadAll(true);
      } catch (e) { alert("Top Up Gagal: " + e.message); } finally { setIsProcessing(false); }
   };

   const handleRedeemReward = async (reward) => {
      if ((activeMember.stars || 0) < reward.points) return alert("Poin tidak cukup!");
      setIsProcessing(true);

      const now = new Date();
      const tDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const tTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:00`;
      const invoiceId = `RDM${now.getFullYear().toString().slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;

      try {
         const newStars = (activeMember.stars || 0) - reward.points;
         await supabase.from('studio_members').update({ stars: newStars }).eq('id', activeMember.id);

         await supabase.from('industrial_reservations').insert([{ business_slug: params.slug, customer_name: `${activeMember.name || 'Member'} [POS] [MBR]`, customer_whatsapp: activeMember.phone || invoiceId, service_name: `[REDEEM] ${reward.name}`, kapster_id: null, booking_date: tDate, booking_time: tTime, payment_method: 'TUKAR POIN BINTANG', total_price: 0, proof_url: null }]);

         setReceiptData({
            isReprint: false, invoiceId, date: now.toLocaleString('id-ID'), customer: activeMember.name, orderType: 'REDEEM REWARD', queueNo: '-',
            items: [{ name: reward.name, qty: 1, price: 0 }], total: 0, method: 'TUKAR POIN BINTANG', cash: 0, change: 0, notes: `Anda telah menukarkan ${reward.points} Poin.`,
            member: { id: activeMember.member_id, earnedStars: 0, currentStars: newStars, currentBalance: activeMember.balance || 0 }
         });

         setShowRedeemModal(false); loadAll(true);
      } catch (e) { alert("Redeem Gagal: " + e.message); } finally { setIsProcessing(false); }
   };

   const parseOrderDetail = (svcName = '') => {
      const inner = svcName.replace(/^\[FNB\]\s*/, '').replace(/^\[PRODUK\]\s*/, '');
      const notesMatch = inner.match(/\[Catatan:\s*(.+?)\]/);
      const orderNoteMatch = inner.match(/\[Order Note:\s*(.+?)\]/);
      const notes = notesMatch ? notesMatch[1].trim() : '';
      const orderNote = orderNoteMatch ? orderNoteMatch[1].trim() : '';
      const clean = inner.replace(/\[Catatan:[^\]]*\]/g, '').replace(/\[Order Note:[^\]]*\]/g, '').trim();
      const parenMatch = clean.match(/\(([^)]+)\)$/);
      const orderType = parenMatch ? parenMatch[1] : '';
      const withoutParen = parenMatch ? clean.slice(0, parenMatch.index).trim() : clean;
      const plusIdx = withoutParen.indexOf(' + ');
      const mainItem = plusIdx > -1 ? withoutParen.slice(0, plusIdx).trim() : withoutParen;
      const addonsStr = plusIdx > -1 ? withoutParen.slice(plusIdx + 3) : '';
      return { mainItem, addonsStr, orderType, notes, orderNote };
   };

   const handleReprintAuth = () => {
      if (inputReprintPass === (data.settings?.reprint_password || '123')) {
         setShowAuthModal(false); setInputReprintPass(''); setShowHistory(false); // Fix Bug Reprint Tertutup

         // Reconstruct printed items from the group's transaction lines
         const printedItemsMap = {};
         selectedTx.items.forEach(it => {
            const kapsterObj = data.kapsters.find(k => k.id === it.kapster_id);

            // Parse service name for add-ons
            const { mainItem, addonsStr, notes: itemNotes } = parseOrderDetail(it.service_name || '');
            const addonNames = addonsStr ? addonsStr.split(',').map(a => a.trim()).filter(Boolean) : [];
            const parsedAddons = addonNames.map(name => {
               const matched = (data.addons || []).find(a => a.name?.toLowerCase() === name.toLowerCase());
               return {
                  name,
                  price: matched ? matched.price : 0
               };
            });
            const addonsPriceTotal = parsedAddons.reduce((sum, a) => sum + (a.price || 0), 0);

            const key = `${it.service_name}_${it.kapster_id}_${it.discount_pct}`;
            if (!printedItemsMap[key]) {
               printedItemsMap[key] = {
                  name: mainItem || it.service_name,
                  kapster_name: kapsterObj?.name || '',
                  qty: 0,
                  price: it.original_price || it.total_price || 0,
                  basePrice: it.original_price ? (it.original_price - addonsPriceTotal) : (it.total_price - addonsPriceTotal),
                  finalPrice: it.total_price || 0,
                  discountPct: it.discount_pct || 0,
                  discountType: it.discount_type || null,
                  discountNote: it.discount_note || null,
                  addons: parsedAddons,
                  notes: itemNotes
               };
            }
            printedItemsMap[key].qty++;
         });

         let sumAfterItemDisc = 0;
         const printedItems = Object.values(printedItemsMap).map(pi => {
            const priceAfterItemDisc = pi.price * (1 - pi.discountPct / 100);
            sumAfterItemDisc += priceAfterItemDisc * pi.qty;
            return {
               ...pi,
               finalPrice: priceAfterItemDisc
            };
         });

         const customGlobalDiscount = Math.max(0, sumAfterItemDisc - selectedTx.total_price);

         setReceiptData({
            isReprint: true,
            queueNo: 'REPRINT',
            invoiceId: selectedTx.group_invoice_id || selectedTx.customer_whatsapp || 'REPRINT',
            date: `${selectedTx.booking_date} ${(selectedTx.booking_time || '').substring(0, 5)}`,
            customer: (selectedTx.customer_name || '').replace('[POS]', '').replace('[MANUAL WA]', '').replace('[MBR]', ''),
            orderType: 'REPRINT HISTORY',
            method: selectedTx.payment_method || '-',
            items: printedItems,
            total: selectedTx.total_price || 0,
            cash: selectedTx.total_price || 0,
            change: 0,
            notes: 'Reprinted Document',
            member: null,
            customDiscount: customGlobalDiscount,
            subTotal: sumAfterItemDisc
         });
      } else { alert("❌ SANDI REPRINT SALAH!"); }
   };

   const groupTransactions = (txs) => {
      const groups = {};
      txs.forEach(tx => {
         const cleanCustName = (tx.customer_name || 'Customer').replace('[POS]', '').replace('[MANUAL WA]', '').replace('[MBR]', '').trim();
         // Group by group_invoice_id if it exists, fallback to customer_name + booking_date + booking_time
         const key = tx.group_invoice_id ? tx.group_invoice_id : (cleanCustName + "_" + tx.booking_date + "_" + tx.booking_time);
         if (!groups[key]) {
            groups[key] = {
               key,
               customer_name: tx.customer_name,
               customer_whatsapp: tx.customer_whatsapp,
               booking_date: tx.booking_date,
               booking_time: tx.booking_time,
               payment_method: tx.payment_method,
               group_invoice_id: tx.group_invoice_id || null,
               total_price: 0,
               items: []
            };
         }
         groups[key].items.push(tx);
         groups[key].total_price += tx.total_price || 0;
      });
      return Object.values(groups);
   };

   const filteredServices = data.services.filter(s => (s.name || '').toLowerCase().includes((searchQuery || '').toLowerCase()));
   const filteredProducts = data.products.filter(p => {
      const matchSearch = (p.name || '').toLowerCase().includes((searchQuery || '').toLowerCase());
      // For FnB: filter by active category if one is selected
      const matchCat = !activeFnbCategory || (p.category || '') === activeFnbCategory;
      return matchSearch && matchCat;
   });
   const filteredAcademy = data.academy.filter(a => (a.course_name || '').toLowerCase().includes((searchQuery || '').toLowerCase()));

   if (platformStatus === "SUSPENDED" || platformStatus === "MAINTENANCE" || platformStatus === "LOCKED_ROUTE") {
      return (
         <div style={{ background: "#050505", height: "100dvh", width: "100vw", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "20px", textAlign: "center" }} className="no-print">
            {platformLottie ? (
               <iframe src={platformLottie.replace(".json", "")} style={{ width: "300px", height: "300px", border: "none", marginBottom: "20px", pointerEvents: "none" }}></iframe>
            ) : (
               <ShieldCheck size={80} color="#ff4444" style={{ marginBottom: "20px" }} />
            )}
            <h1 style={{ color: "#ff4444", textTransform: "uppercase", letterSpacing: "2px", marginBottom: "10px" }}>SYSTEM {platformStatus}</h1>
            <div style={{ background: "#111", padding: "20px", borderRadius: "15px", border: "1px solid #333", maxWidth: "400px", width: "100%", boxSizing: "border-box" }}>
               <p style={{ color: "white", fontSize: "14px", lineHeight: "1.6", margin: 0, whiteSpace: "pre-line" }}>{platformMsg}</p>
               {platformQr && (
                  <div style={{ marginTop: "20px", borderTop: "1px dashed #333", paddingTop: "20px" }}>
                     <p style={{ fontSize: "12px", color: "#00ff88", fontWeight: "bold", marginBottom: "10px" }}>SCAN UNTUK PEMBAYARAN:</p>
                     <img src={platformQr} style={{ width: "100%", maxWidth: "250px", borderRadius: "10px", border: "2px solid #00ff88" }} />
                  </div>
               )}
            </div>
         </div>
      );
   }

   if (authStage === 'login') {
      return (
         <div style={{ background: '#0a0a0a', minHeight: '100vh', display: 'flex', color: 'white' }} className="no-print responsive-login-container">
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', background: `linear-gradient(rgba(0,0,0,0.8), rgba(0,0,0,0.9)), url(${data.prefs?.bg_image_url || ''}) center/cover` }}>
               <div style={{ background: 'rgba(255,255,255,0.05)', padding: '50px', borderRadius: '40px', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.1)', textAlign: 'center' }}>
                  {data.prefs?.studio_logo_url ? <img src={data.prefs.studio_logo_url} style={{ height: '100px', marginBottom: '20px' }} /> : <ShieldCheck size={80} color="#00ff88" style={{ margin: '0 auto 20px' }} />}
                  <h1 style={{ margin: '0 0 10px', fontSize: '28px', fontWeight: '900', letterSpacing: '2px', color: '#00ff88', textTransform: 'uppercase' }}>{(data.settings?.studio_name || 'STUDIO')} POS</h1>
                  <p style={{ margin: 0, color: '#aaa', fontSize: '14px' }}>Secure Cashier Terminal</p>
               </div>
            </div>
            <div className="responsive-login-form" style={{ width: '100%', maxWidth: '450px', background: '#111', padding: '50px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
               <h2 style={{ textAlign: 'center', marginBottom: '10px', fontSize: '18px' }}>Enter PIN or WA Staff to Sign In</h2>
               <div style={{ background: '#000', padding: '20px', borderRadius: '15px', border: '1px solid #333', textAlign: 'center', fontSize: '24px', letterSpacing: pinInput.startsWith('6') || pinInput.startsWith('0') ? '3px' : '10px', marginBottom: '30px', height: '70px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {pinInput ? (
                     pinInput.startsWith('6') || pinInput.startsWith('0') ? pinInput : '•'.repeat(pinInput.length)
                  ) : (
                     <span style={{ color: '#444', letterSpacing: 'normal', fontSize: '14px' }}>Please enter PIN or WA Staff</span>
                  )}
               </div>
               <div className="responsive-pin-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '15px' }}>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (<button key={num} onClick={() => handlePinPress(num)} style={{ background: '#222', color: 'white', border: 'none', padding: '25px 0', fontSize: '24px', fontWeight: 'bold', borderRadius: '10px', cursor: 'pointer' }}>{num}</button>))}
                  <button style={{ background: 'transparent', border: 'none' }}></button>
                  <button onClick={() => handlePinPress(0)} style={{ background: '#222', color: 'white', border: 'none', padding: '25px 0', fontSize: '24px', fontWeight: 'bold', borderRadius: '10px', cursor: 'pointer' }}>0</button>
                  <button onClick={handlePinDelete} style={{ background: '#330000', color: '#ff4444', border: 'none', padding: '25px 0', fontSize: '20px', fontWeight: 'bold', borderRadius: '10px', cursor: 'pointer' }}>⌫</button>
               </div>
               <button onClick={handleLoginSubmit} style={{ width: '100%', padding: '20px', background: '#00ff88', color: 'black', border: 'none', borderRadius: '10px', marginTop: '30px', fontWeight: '900', fontSize: '16px', cursor: 'pointer' }}>SIGN IN</button>
            </div>
         </div>
      );
   }

   return (
      <>
         {/* ✅ SHIFT ORDER TYPE SCREEN — inside main tree so wallpaper & modals work */}
         {authStage === 'shift' && (
            <div style={{ position: 'fixed', inset: 0, zIndex: 800, display: 'flex', flexDirection: 'column', color: 'white', overflowY: 'auto', overflowX: 'hidden', boxSizing: 'border-box' }} className="no-print">
               {uiPrefs.bgImageUrl && <div style={{ position: 'absolute', inset: 0, backgroundImage: `url('${uiPrefs.bgImageUrl}')`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat', opacity: 1 - (uiPrefs.bgOpacity ?? 0.85), zIndex: 0 }} />}
               {uiPrefs.bgImageUrl && <div style={{ position: 'absolute', inset: 0, background: uiPrefs.customBg, opacity: uiPrefs.bgOpacity ?? 0.85, zIndex: 0 }} />}
               {!uiPrefs.bgImageUrl && <div style={{ position: 'absolute', inset: 0, background: uiPrefs.customBg, zIndex: 0 }} />}
               <header className="responsive-header" style={{ position: 'relative', zIndex: 1, width: '100%', boxSizing: 'border-box', padding: '20px 30px', background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(20px)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                     {data.prefs?.studio_logo_url ? <img src={data.prefs.studio_logo_url} style={{ height: '45px', borderRadius: '50%', border: '2px solid #00ff88' }} alt="Logo" /> : <div style={{ width: '45px', height: '45px', background: '#00ff88', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '900', fontSize: '18px', color: '#000' }}>P</div>}
                     <div>
                        <h2 style={{ margin: 0, fontSize: '22px', fontWeight: '900', fontFamily: 'monospace', color: '#00ff88' }}>{currentTime.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</h2>
                        <p style={{ margin: 0, color: 'rgba(255,255,255,0.5)', fontSize: '11px' }}>{currentTime.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} | POS-01</p>
                     </div>
                  </div>
                  <div className="responsive-header-actions" style={{ display: 'flex', gap: '10px', alignItems: 'center', minWidth: 0 }}>
                     {/* 📅 FILTER TANGGAL */}
                     <div style={{ background: 'rgba(255,255,255,0.05)', padding: '5px 15px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '11px', color: '#888', fontWeight: 'bold', textTransform: 'uppercase' }}>Tgl Analitik:</span>
                        <input type="date" value={historyDate} onChange={(e) => setHistoryDate(e.target.value)} style={{ background: 'transparent', border: 'none', color: '#00ff88', outline: 'none', fontSize: '14px', fontWeight: '900', cursor: 'pointer', letterSpacing: '1px' }} />
                     </div>
                     {!hiddenMenus.includes("pos_modal_awal") && (
                        <button onClick={() => handleOmniAction("pos_modal_awal", () => { setShowModalAwalMenu(true); fetchModalAwalToday(); fetchCashierExpenseHistory(); })} style={{ background: 'rgba(0,255,136,0.1)', color: '#00ff88', border: '1px solid rgba(0,255,136,0.4)', padding: '12px 18px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px' }}><Banknote size={16} /> 💰 MODAL AWAL</button>
                     )}
                     <button
                        onClick={() => handleOmniAction("pos_modal_awal", () => { setShowTukarUangModal(true); fetchTukarUangHistory(); })}
                        style={{ background: 'rgba(255,68,0,0.1)', color: '#ff4400', border: '1px solid rgba(255,68,0,0.4)', padding: '12px 18px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px' }}
                     >
                        🔄 TUKAR UANG / BON
                     </button>
                     {!hiddenMenus.includes("pos_history") && (
                        <button onClick={() => handleOmniAction("pos_history", () => setShowHistory(true))} style={{ background: 'rgba(255,215,0,0.1)', color: '#00ff88', border: '1px solid rgba(255,215,0,0.3)', padding: '12px 18px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px' }}><BoxIcon size={16} /> 📦 HISTORY</button>
                     )}
                     {!hiddenMenus.includes("fin_entry_ops") && (
                        <button onClick={() => handleOmniAction("fin_entry_ops", () => setShowFinanceModal(true))} style={{ background: 'rgba(99,102,241,0.15)', color: '#a78bfa', border: '1px solid rgba(167,139,250,0.3)', padding: '12px 18px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px' }}>📊 FINANCE</button>
                     )}
                     {!hiddenMenus.includes("inv_stock") && (
                        <button onClick={() => handleOmniAction("inv_stock", () => setShowStudioSettingModal(true))} style={{ background: 'rgba(255,165,0,0.1)', color: '#ffa500', border: '1px solid rgba(255,165,0,0.3)', padding: '12px 18px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px' }}>⚙️ STUDIO SETTING</button>
                     )}
                     {(() => {
                        const safeBranches = safeArray(data.settings?.branches);
                        // Fungsi cerdas: selalu navigasi ke /{slug}/cashier apapun format URL yang diinput admin
                        const navigateToBranch = (b) => {
                           const rawUrl = (b.url || b.link || '').trim();
                           if (!rawUrl) return;
                           // Coba ekstrak slug dari berbagai format URL:
                           // 1. Hanya slug: "oneskyhairstudio" → /oneskyhairstudio/cashier
                           // 2. domain/slug: "flowraofficial.vercel.app/oneskyhairstudio" → /oneskyhairstudio/cashier
                           // 3. https://domain/slug: "https://flowraofficial.vercel.app/oneskyhairstudio" → /oneskyhairstudio/cashier
                           // 4. Sudah ada /cashier: "oneskyhairstudio/cashier" → /oneskyhairstudio/cashier
                           let slug = rawUrl;
                           try {
                              // Normalisasi: tambahkan https:// jika belum ada agar bisa diparsing
                              const normalized = rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`;
                              const urlObj = new URL(normalized);
                              // Ambil path, hapus leading slash, split, ambil segment terakhir yang bukan 'cashier'
                              const pathParts = urlObj.pathname.replace(/^\//, '').split('/').filter(Boolean);
                              slug = pathParts.find(p => p !== 'cashier') || pathParts[pathParts.length - 1] || rawUrl;
                           } catch (e) {
                              // Jika URL tidak valid, gunakan rawUrl sebagai slug langsung
                              slug = rawUrl.replace(/\/cashier$/, '').replace(/^\//, '');
                           }
                           window.location.href = `/${slug}/cashier`;
                        };
                        return (
                           !hiddenMenus.includes("admin_branch") && safeBranches.length > 0 && (
                              <button onClick={() => {
                                 if (safeBranches.length === 1) {
                                    navigateToBranch(safeBranches[0]);
                                 } else {
                                    handleOmniAction("admin_branch", () => setShowBranchModal(true));
                                 }
                              }} style={{ background: 'rgba(0,204,255,0.1)', color: '#00ccff', border: '1px solid rgba(0,204,255,0.3)', padding: '12px 18px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px' }}>🏢 CABANG</button>
                           )
                        );
                     })()}
                     <button onClick={() => handleOmniAction("pos_end_shift", () => { setAuthStage('login'); sessionStorage.removeItem('fnbCashierAuth_' + params.slug); })} style={{ background: 'rgba(255,68,68,0.1)', color: '#ff4444', border: '1px solid rgba(255,68,68,0.3)', padding: '12px 16px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px' }}><LogOut size={16} /> End Shift</button>
                     {!hiddenMenus.includes("fin_entry_ops") && (
                        <button onClick={() => handleOmniAction("fin_entry_ops", () => { setShowPettyCashMenu(true); fetchCashierExpenseHistory(); })} style={{ background: 'rgba(255,255,255,0.05)', color: '#fff', border: '1px solid rgba(255,255,255,0.1)', padding: '12px 14px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}><Menu size={20} /></button>
                     )}
                  </div>
               </header>
               <div style={{ position: 'relative', zIndex: 1, flex: 1, width: '100%', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '40px 20px' }}>
                  {sessionStorage.getItem('fnbCashierActiveStaffName_' + params.slug) && (
                     <div style={{ marginBottom: '20px', color: '#00ff88', fontWeight: 'bold', fontSize: '18px', textTransform: 'uppercase', letterSpacing: '1px', textShadow: '0 0 15px rgba(0,255,136,0.3)', textAlign: 'center' }}>
                        Welcome, {sessionStorage.getItem('fnbCashierActiveStaffName_' + params.slug)} di {data.settings?.studio_name || 'STUDIO'}
                     </div>
                  )}
                  <div style={{ marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                     <div style={{ width: '8px', height: '8px', background: '#00ff88', borderRadius: '50%', boxShadow: '0 0 10px #00ff88' }} />
                     <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)', fontWeight: '900', letterSpacing: '3px', textTransform: 'uppercase' }}>Select Session Type</span>
                  </div>
                  <h1 style={{ marginBottom: '30px', fontSize: '32px', fontWeight: '900', color: '#00ff88', letterSpacing: '-1px', textShadow: '0 0 40px rgba(0,255,136,0.3)' }}>ORDER TYPE</h1>
                  <div className="responsive-order-type-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '16px', width: '100%', maxWidth: '900px' }}>
                     {[
                        { label: 'DINE IN', icon: '🍽️', bg: 'rgba(0,255,136,0.08)', border: 'rgba(0,255,136,0.4)', color: '#00ff88', orderKey: 'DINE_IN', clearMember: false },
                        { label: 'TAKEAWAY', icon: '🥡', bg: 'rgba(255,255,255,0.05)', border: 'rgba(255,255,255,0.15)', color: 'white', orderKey: 'TAKE_AWAY', clearMember: false },
                        { label: 'GOFOOD', icon: '🛵', bg: 'linear-gradient(135deg, rgba(0,168,45,0.2), rgba(0,100,30,0.2))', border: 'rgba(0,168,45,0.5)', color: '#00c837', orderKey: 'GOFOOD', clearMember: true },
                        { label: 'GRABFOOD', icon: '🟢', bg: 'linear-gradient(135deg, rgba(0,177,79,0.2), rgba(0,120,50,0.2))', border: 'rgba(0,177,79,0.5)', color: '#00b14f', orderKey: 'GRABFOOD', clearMember: true },
                        { label: 'SHOPEEFOOD', icon: '🧡', bg: 'linear-gradient(135deg, rgba(238,77,45,0.2), rgba(180,40,20,0.2))', border: 'rgba(238,77,45,0.5)', color: '#ee4d2d', orderKey: 'SHOPEEFOOD', clearMember: true },
                        { label: 'NON MEMBER', icon: '💳', bg: 'rgba(255,255,255,0.05)', border: 'rgba(255,255,255,0.1)', color: 'white', orderKey: 'NON_MEMBER', clearMember: true },
                        { label: 'MEMBERSHIP', icon: '⭐', bg: 'linear-gradient(135deg, rgba(255,215,0,0.15), rgba(184,134,11,0.15))', border: 'rgba(255,215,0,0.4)', color: '#ffd700', orderKey: 'MEMBERSHIP', clearMember: false },
                     ].map(btn => (
                        <button key={btn.label} onClick={() => handleOmniAction("pos_checkout", () => { setOrderType(btn.orderKey); setAuthStage('pos'); if (btn.clearMember) setActiveMember(null); })} style={{ background: btn.bg, border: `1px solid ${btn.border}`, padding: '32px 16px', borderRadius: '20px', color: btn.color, fontSize: '15px', fontWeight: '900', cursor: 'pointer', transition: 'transform 0.15s, box-shadow 0.15s', backdropFilter: 'blur(10px)', textAlign: 'center', boxShadow: '0 4px 20px rgba(0,0,0,0.3)' }}
                           onMouseOver={e => e.currentTarget.style.transform = 'scale(1.04)'}
                           onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}
                        >
                           <div style={{ fontSize: '32px', marginBottom: '10px' }}>{btn.icon}</div>
                           {btn.label}
                        </button>
                     ))}
                  </div>
               </div>
            </div>
         )}

         {showFinanceModal && (() => {
            const todayTx = transactions || [];

            const calculateCommission = (t, kap) => {
               if (!kap) return 0;
               const commObj = typeof kap.service_commissions === 'string' ? JSON.parse(kap.service_commissions || '{}') : (kap.service_commissions || {});
               const discType = t.discount_type;
               const discPct = t.discount_pct || 0;
               const basePrice = discType === 'KAPSTER' ? (t.total_price || 0) : (t.original_price || t.total_price || 0);

               if ((t.service_name || '').startsWith('[TIP]')) {
                  return 0;
               }

               if (commObj[t.service_name]) {
                  const flatComm = parseInt(commObj[t.service_name]) || 0;
                  if (discType === 'KAPSTER') {
                     return flatComm * (1 - discPct / 100);
                  }
                  return flatComm;
               }
               const pct = kap.commission_rate || 50;
               return (basePrice * pct) / 100;
            };

            const totalOmset = todayTx.reduce((s, t) => s + (t.total_price || 0), 0);

            const totalKomisi = todayTx.reduce((s, t) => {
               const kap = data.kapsters.find(k => k.id === t.kapster_id);
               return s + calculateCommission(t, kap);
            }, 0);

            const totalHPP = todayTx.reduce((s, t) => {
               const prod = data.products.find(p => p.name === t.service_name);
               return s + (prod?.hpp_cost || t.hpp_cost || 0);
            }, 0);

            const netProfit = totalOmset - totalKomisi - totalHPP;
            const sumModal = modalAwalHistory.filter(h => h.category === 'MODAL_INVESTASI' && h.expense_date === historyDate).reduce((sum, item) => sum + Math.abs(parseInt(item.amount) || 0), 0);
            const sumCashIn = transactions.filter(t => t.payment_method === 'CASH').reduce((sum, item) => sum + Math.abs(parseInt(item.total_price) || 0), 0);
            const sumExpense = cashierExpenseHistory.filter(e => e.category !== 'MODAL_INVESTASI' && e.category !== 'TUKAR_UANG' && e.category !== 'TUKAR_UANG_BON' && e.expense_date === historyDate).reduce((sum, item) => sum + Math.abs(parseInt(item.amount) || 0), 0);
            const sumTukarCashKeluar = cashierExpenseHistory
               .filter(e => (e.category === 'TUKAR_UANG' || e.category === 'TUKAR_UANG_BON') && e.expense_date === historyDate)
               .reduce((sum, e) => sum + Math.abs(parseInt(e.amount) || 0), 0);
            const currentSaldo = sumModal + sumCashIn - sumExpense - sumTukarCashKeluar;
            const byMethod = todayTx.reduce((acc, t) => { const m = t.payment_method || 'CASH'; acc[m] = (acc[m] || 0) + (t.total_price || 0); return acc; }, {});

            // All QRIS-type inflows (QRIS, QRIS (TIP), transfer tukar uang)
            const isQrisLike = (pm) => (pm === 'QRIS' || pm === 'QRIS (TIP)' || pm === 'TRANSFER' || pm === 'GoPay' || pm === 'OVO' || pm === 'DANA');
            const sumTukarTransfer = cashierExpenseHistory
               .filter(e => e.category === 'TUKAR_UANG' && e.expense_date === historyDate)
               .reduce((s, e) => s + Math.abs(parseInt(e.amount) || 0), 0);

            const byMethodAugmented = { ...byMethod };
            if (sumTukarTransfer > 0) {
               byMethodAugmented['QRIS'] = (byMethodAugmented['QRIS'] || 0) + sumTukarTransfer;
            }

            const outstandingBon = tukarUangHistory.filter(item => item.category === 'TUKAR_UANG_BON' && item.description.includes('[OUTSTANDING]'));
            const totalOutstandingBon = outstandingBon.reduce((s, b) => s + (parseInt(b.amount) || 0), 0);
            const settledBonToday = tukarUangHistory.filter(item => item.description.includes('[LUNAS ' + historyDate + ']'));
            const totalSettledBonToday = settledBonToday.reduce((s, b) => s + (parseInt(b.amount) || 0), 0);

            // ✅ FIX: QRIS (TIP) is payment_method 'QRIS (TIP)', not 'QRIS'
            const qrisTopUp = todayTx.filter(t => (t.payment_method || '') === 'QRIS' && (t.service_name || '').startsWith('[TOP UP SALDO]')).reduce((s, t) => s + (t.total_price || 0), 0);
            // Tips via QRIS are saved as 'QRIS (TIP)'
            const qrisTip = todayTx.filter(t => {
               const pm = t.payment_method || '';
               return (pm === 'QRIS' || pm === 'QRIS (TIP)') && (t.service_name || '').startsWith('[TIP]');
            }).reduce((s, t) => s + (t.total_price || 0), 0);
            const qrisTukarUang = sumTukarTransfer;
            // QRIS POS = all QRIS-like except top-up and tip
            const qrisPos = todayTx.filter(t => {
               const pm = t.payment_method || '';
               const sn = t.service_name || '';
               return (pm === 'QRIS' || pm === 'QRIS (TIP)') && !sn.startsWith('[TOP UP SALDO]') && !sn.startsWith('[TIP]');
            }).reduce((s, t) => s + (t.total_price || 0), 0);
            // Grand QRIS total: all QRIS + QRIS (TIP) transactions + tukar uang transfer
            const totalQrisAll = todayTx.filter(t => {
               const pm = t.payment_method || '';
               return pm === 'QRIS' || pm === 'QRIS (TIP)';
            }).reduce((s, t) => s + (t.total_price || 0), 0) + qrisTukarUang;

            // EDC: group by bank, also keep individual tx for detail
            const edcBanks = todayTx.filter(t => (t.payment_method || '').startsWith('EDC')).reduce((acc, t) => {
               const bank = t.payment_method.replace(/^EDC\s*/, '').trim() || 'LAINNYA';
               acc[bank] = (acc[bank] || 0) + (t.total_price || 0);
               return acc;
            }, {});
            const edcTxByBank = todayTx.filter(t => (t.payment_method || '').startsWith('EDC')).reduce((acc, t) => {
               const bank = t.payment_method.replace(/^EDC\s*/, '').trim() || 'LAINNYA';
               if (!acc[bank]) acc[bank] = [];
               acc[bank].push(t);
               return acc;
            }, {});

            // Operational expenses (excluding modal, tukar uang)
            const opExpenses = cashierExpenseHistory.filter(e => e.expense_date === historyDate && e.category !== 'MODAL_INVESTASI' && e.category !== 'TUKAR_UANG' && e.category !== 'TUKAR_UANG_BON');
            const modalEntries = modalAwalHistory.filter(h => h.expense_date === historyDate);
            // Grand total for the day (all money received)
            const grandTotalHari = totalOmset;

            const methodColors = {
               'CASH': '#00ff88',
               'QRIS': '#00ccff',
               'EDC': '#a78bfa',
               'SALDO MEMBER': '#00ff88',
               'MIDTRANS ONLINE': '#3b82f6',
               'QRIS (TIP)': '#00ffff',
               'CASH DIRECT (TIP)': '#ffaa00',
               'GOFOOD': '#E52B24',
               'GRABFOOD': '#00B14F',
               'SHOPEEFOOD': '#EE4D2D',
               'GOPAY': '#00A3E0',
               'OVO': '#4C2A86',
               'DANA': '#108EE9',
               'LINKAJA': '#E52629'
            };
            const methodIcons = {
               'CASH': '💵',
               'QRIS': '📱',
               'EDC': '💳',
               'SALDO MEMBER': '⭐',
               'MIDTRANS ONLINE': '⚡',
               'QRIS (TIP)': '💸',
               'CASH DIRECT (TIP)': '💸',
               'GOFOOD': '🛵',
               'GRABFOOD': '🛵',
               'SHOPEEFOOD': '🛵',
               'GOPAY': '📱',
               'OVO': '📱',
               'DANA': '📱',
               'LINKAJA': '📱'
            };

            const byKapster = todayTx.reduce((acc, t) => {
               const kap = data.kapsters.find(k => k.id === t.kapster_id);
               const name = kap?.name || t.kapster_name || null;
               // Only group by real kapster name, skip anonymous/unassigned
               if (!name) return acc;
               if (!acc[name]) acc[name] = { omset: 0, komisi: 0, count: 0, kapId: kap?.id };
               acc[name].omset += t.total_price || 0;
               acc[name].count++;
               acc[name].komisi += calculateCommission(t, kap);
               return acc;
            }, {});
            return (
               <div className="modal-overlay" onClick={() => setShowFinanceModal(false)} style={{ zIndex: 300 }}>
                  <div style={{ background: "#0a0a0a", border: "1px solid rgba(167,139,250,0.4)", borderRadius: "25px", width: "100%", maxWidth: "800px", maxHeight: "90vh", overflowY: "auto" }} onClick={e => e.stopPropagation()} className="no-scrollbar">
                     <div style={{ padding: "20px 25px", borderBottom: "1px solid #1a1a1a", position: "sticky", top: 0, background: "#0a0a0a", zIndex: 1, borderRadius: "25px 25px 0 0" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "14px" }}>
                           <div>
                              <h3 style={{ color: "#a78bfa", margin: "0 0 3px", fontSize: "18px", fontWeight: "900" }}>📊 ANALITIK KASIR</h3>
                              <p style={{ margin: 0, fontSize: "11px", color: "#555" }}>Filter berdasarkan tanggal — data sesuai pilihan kasir</p>
                           </div>
                           <X onClick={() => setShowFinanceModal(false)} style={{ cursor: "pointer", color: "#555" }} size={22} />
                        </div>
                        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                           <input
                              type="date"
                              value={historyDate}
                              onChange={e => { setHistoryDate(e.target.value); fetchTransactions(e.target.value); }}
                              style={{ background: "#1a0d2e", border: "1px solid #a78bfa", borderRadius: "10px", padding: "8px 14px", color: "#a78bfa", outline: "none", fontWeight: "900", fontSize: "14px", cursor: "pointer", letterSpacing: "1px" }}
                           />
                           {[
                              { label: "Hari Ini", val: () => getLocalDateStr() },
                              { label: "Kemarin", val: () => { const d = new Date(); d.setDate(d.getDate() - 1); return getLocalDateStr(d); } },
                              { label: "Minggu Ini", val: () => { const d = new Date(); d.setDate(d.getDate() - d.getDay()); return getLocalDateStr(d); } },
                              { label: "Awal Bulan", val: () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`; } },
                           ].map(btn => (
                              <button key={btn.label} onClick={() => { const v = btn.val(); setHistoryDate(v); fetchTransactions(v); }} style={{ background: historyDate === btn.val() ? "#a78bfa" : "rgba(167,139,250,0.1)", color: historyDate === btn.val() ? "black" : "#a78bfa", border: "1px solid rgba(167,139,250,0.3)", borderRadius: "8px", padding: "7px 12px", fontSize: "11px", fontWeight: "900", cursor: "pointer", whiteSpace: "nowrap" }}>{btn.label}</button>
                           ))}
                        </div>
                     </div>
                     <div style={{ padding: "25px 30px" }}>
                        <div style={{ background: "#111", border: "1px solid #333", borderRadius: "20px", padding: "20px", marginBottom: "25px" }}>
                           <p style={{ margin: "0 0 15px", color: "#888", fontSize: "11px", fontWeight: "bold", letterSpacing: "1px" }}>DASHBOARD CASHFLOW FISIK</p>
                           <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px", marginBottom: "15px" }}>
                              <div style={{ background: "rgba(0,255,136,0.05)", border: "1px solid rgba(0,255,136,0.2)", padding: "15px", borderRadius: "15px" }}>
                                 <p style={{ margin: "0 0 5px", fontSize: "10px", color: "#00ff88", fontWeight: "bold" }}>(+) TOTAL MODAL AWAL</p>
                                 <p style={{ margin: 0, fontSize: "16px", fontWeight: "900", color: "white" }}>Rp {sumModal.toLocaleString()}</p>
                              </div>
                              <div style={{ background: "rgba(0,204,255,0.05)", border: "1px solid rgba(0,204,255,0.2)", padding: "15px", borderRadius: "15px" }}>
                                 <p style={{ margin: "0 0 5px", fontSize: "10px", color: "#00ccff", fontWeight: "bold" }}>(+) PEMASUKAN TUNAI</p>
                                 <p style={{ margin: 0, fontSize: "16px", fontWeight: "900", color: "white" }}>Rp {sumCashIn.toLocaleString()}</p>
                              </div>
                              <div style={{ background: "rgba(255,68,68,0.05)", border: "1px solid rgba(255,68,68,0.2)", padding: "15px", borderRadius: "15px", gridColumn: "span 2" }}>
                                 <p style={{ margin: "0 0 5px", fontSize: "10px", color: "#ff4444", fontWeight: "bold" }}>(-) PENGELUARAN KASIR</p>
                                 <p style={{ margin: 0, fontSize: "16px", fontWeight: "900", color: "white" }}>Rp {sumExpense.toLocaleString()}</p>
                              </div>
                           </div>
                           <div style={{ background: "linear-gradient(135deg, rgba(0,255,136,0.15), rgba(0,204,255,0.15))", border: "1px solid rgba(0,255,136,0.4)", padding: "20px", borderRadius: "15px", textAlign: "center" }}>
                              <p style={{ margin: "0 0 5px", fontSize: "12px", color: "#00ff88", fontWeight: "900", letterSpacing: "1px" }}>💰 SISA SALDO KASIR (FISIK)</p>
                              <p style={{ margin: 0, fontSize: "32px", fontWeight: "900", color: "white" }}>Rp {currentSaldo.toLocaleString()}</p>
                           </div>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "25px" }}>
                           {[
                              { label: "TOTAL OMSET KOTOR", val: totalOmset, color: "#00ff88", icon: "💰" },
                              { label: "TOTAL KOMISI KAPSTER", val: totalKomisi, color: "#f97316", icon: "✂️" },
                              { label: "MODAL PRODUK (HPP)", val: totalHPP, color: "#ef4444", icon: "📦" },
                              { label: "PROFIT BERSIH STUDIO", val: netProfit, color: "#00ff88", icon: "📈" },
                           ].map(kpi => (
                              <div key={kpi.label} style={{ background: "#111", border: `1px solid ${kpi.color}33`, padding: "18px", borderRadius: "18px" }}>
                                 <p style={{ margin: "0 0 8px", fontSize: "9px", color: "#555", fontWeight: "900", textTransform: "uppercase", letterSpacing: "1px" }}>{kpi.icon} {kpi.label}</p>
                                 <p style={{ margin: 0, fontSize: "22px", fontWeight: "900", color: kpi.color }}>Rp {kpi.val.toLocaleString()}</p>
                              </div>
                           ))}
                        </div>
                        <p style={{ margin: "0 0 5px", fontSize: "10px", color: "#555", fontWeight: "900", textTransform: "uppercase" }}>📊 Total: {todayTx.length} Transaksi Selesai</p>

                        {/* 🔄 TUKAR UANG & BON KARYAWAN — Cash Laci Keluar */}
                        {(() => {
                           const tukarRows = cashierExpenseHistory.filter(e =>
                              (e.category === 'TUKAR_UANG' || e.category === 'TUKAR_UANG_BON') && e.expense_date === historyDate
                           );
                           if (tukarRows.length === 0) return null;
                           const totalTukarKeluar = tukarRows.reduce((s, e) => s + Math.abs(parseInt(e.amount) || 0), 0);
                           return (
                              <div style={{ background: "#111", borderRadius: "18px", padding: "18px", marginBottom: "20px", border: "1px solid rgba(255,140,0,0.25)" }}>
                                 <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                                    <p style={{ margin: 0, fontSize: "11px", color: "#f97316", fontWeight: "900", textTransform: "uppercase" }}>🔄 TUKAR UANG & BON KARYAWAN</p>
                                    <span style={{ background: "rgba(255,68,68,0.15)", color: "#ff4444", fontSize: "11px", fontWeight: "900", padding: "3px 10px", borderRadius: "8px" }}>
                                       Cash Laci Keluar: -Rp {totalTukarKeluar.toLocaleString()}
                                    </span>
                                 </div>
                                 <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                                    {tukarRows.map((item, idx) => {
                                       const isBon = item.category === 'TUKAR_UANG_BON';
                                       const isOutstanding = (item.description || '').includes('[OUTSTANDING]');
                                       // Extract employee name from description
                                       const empMatch = (item.description || '').match(/Karyawan:\s*([^.]+)\./);
                                       const empName = empMatch ? empMatch[1].trim() : 'Karyawan';
                                       const methodMatch = (item.description || '').match(/Method:\s*([^.]+)\./);
                                       const method = methodMatch ? methodMatch[1].trim() : '';
                                       return (
                                          <div key={idx} style={{ background: isBon ? "#1a0505" : "#05100a", border: "1px solid " + (isOutstanding ? "rgba(255,68,68,0.4)" : isBon ? "rgba(255,68,68,0.2)" : "rgba(0,255,136,0.2)"), padding: "10px 14px", borderRadius: "12px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                             <div>
                                                <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
                                                   <span style={{ fontSize: "9px", fontWeight: "900", padding: "2px 7px", borderRadius: "5px", background: isBon ? "rgba(239,68,68,0.2)" : "rgba(0,255,136,0.2)", color: isBon ? "#ef4444" : "#00ff88" }}>
                                                      {isBon ? "KASBON" : "TUKAR UANG"}
                                                   </span>
                                                   {isOutstanding && <span style={{ fontSize: "9px", fontWeight: "900", padding: "2px 7px", borderRadius: "5px", background: "rgba(255,165,0,0.2)", color: "#ffa500" }}>OUTSTANDING</span>}
                                                </div>
                                                <span style={{ color: "white", fontWeight: "bold", fontSize: "13px", display: "block" }}>{empName}</span>
                                                <span style={{ color: "#555", fontSize: "10px" }}>
                                                   {item.expense_date} {method ? " · " + method : ""} · Ambil cash dari laci kasir
                                                </span>
                                             </div>
                                             <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "5px" }}>
                                                <span style={{ color: "#ff4444", fontWeight: "900", fontSize: "14px" }}>-Rp {Math.abs(parseInt(item.amount) || 0).toLocaleString()}</span>
                                                {item.receipt_url && (
                                                   <a href={item.receipt_url} target="_blank" rel="noreferrer">
                                                      <img src={item.receipt_url} alt="Bukti" style={{ width: "35px", height: "35px", objectFit: "cover", borderRadius: "6px", border: "1px solid #00ff88" }} />
                                                   </a>
                                                )}
                                             </div>
                                          </div>
                                       );
                                    })}
                                 </div>
                              </div>
                           );
                        })()}

                        {/* 💳 Rincian Metode Pembayaran - DETAILED & COMPLEX */}
                        <div style={{ background: "#111", borderRadius: "18px", padding: "18px", marginBottom: "20px", border: "1px solid #1a1a1a" }}>
                           <p style={{ margin: "0 0 14px", fontSize: "11px", color: "#a78bfa", fontWeight: "900", textTransform: "uppercase" }}>💳 Rincian Metode Pembayaran</p>

                           <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px", marginBottom: "15px" }}>
                              {/* QRIS Card with detailed breakdown inside */}
                              <div style={{ background: "#070f14", border: "1px solid rgba(0,204,255,0.2)", padding: "15px", borderRadius: "15px" }}>
                                 <p style={{ margin: "0 0 8px", fontSize: "11px", color: "#00ccff", fontWeight: "900", display: "flex", alignItems: "center", gap: "5px" }}>📱 QRIS / TRANSFER (Rp {totalQrisAll.toLocaleString()})</p>
                                 <div style={{ display: "flex", flexDirection: "column", gap: "5px", fontSize: "11px", paddingLeft: "5px", borderLeft: "2px solid rgba(0,204,255,0.3)" }}>
                                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                                       <span style={{ color: "#888" }}>Layanan POS:</span>
                                       <span style={{ color: "white", fontWeight: "bold" }}>Rp {qrisPos.toLocaleString()}</span>
                                    </div>
                                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                                       <span style={{ color: "#888" }}>Top Up Saldo:</span>
                                       <span style={{ color: "white", fontWeight: "bold" }}>Rp {qrisTopUp.toLocaleString()}</span>
                                    </div>
                                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                                       <span style={{ color: "#888" }}>Tip Kapster (QRIS):</span>
                                       <span style={{ color: "white", fontWeight: "bold" }}>Rp {qrisTip.toLocaleString()}</span>
                                    </div>
                                    {qrisTukarUang > 0 && (
                                       <div style={{ display: "flex", justifyContent: "space-between" }}>
                                          <span style={{ color: "#a78bfa" }}>Tukar Uang (Transfer):</span>
                                          <span style={{ color: "white", fontWeight: "bold" }}>Rp {qrisTukarUang.toLocaleString()}</span>
                                       </div>
                                    )}
                                 </div>
                              </div>

                              {/* EDC Card with detailed bank breakdown + individual KWT per transaction */}
                              <div style={{ background: "#120f17", border: "1px solid rgba(167,139,250,0.2)", padding: "15px", borderRadius: "15px" }}>
                                 <p style={{ margin: "0 0 10px", fontSize: "11px", color: "#a78bfa", fontWeight: "900" }}>💳 ALL EDC (Rp {Object.values(edcBanks).reduce((s, v) => s + v, 0).toLocaleString()})</p>
                                 {Object.entries(edcBanks).length === 0 ? (
                                    <span style={{ color: "#555", fontStyle: "italic", fontSize: "11px" }}>Tidak ada transaksi EDC</span>
                                 ) : (
                                    Object.entries(edcBanks).map(([bank, bankTotal]) => (
                                       <div key={bank} style={{ marginBottom: "10px" }}>
                                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px", fontSize: "11px" }}>
                                             <span style={{ color: "#a78bfa", fontWeight: "900" }}>💳 EDC {bank}</span>
                                             <span style={{ color: "#a78bfa", fontWeight: "900" }}>Rp {bankTotal.toLocaleString()}</span>
                                          </div>
                                          {(edcTxByBank[bank] || []).map((etx, eidx) => (
                                             <div key={eidx} style={{ display: "flex", justifyContent: "space-between", paddingLeft: "8px", borderLeft: "2px solid rgba(167,139,250,0.25)", fontSize: "10px", color: "#888", marginBottom: "2px" }}>
                                                <span>{(etx.booking_time || '').substring(0, 5)} · {(etx.customer_name || 'Walk-In').replace('[POS]', '').replace('[MBR]', '').trim()} · KWT #{(etx.group_invoice_id || etx.customer_whatsapp || etx.id || '-').toString().substring(0, 12)}</span>
                                                <span style={{ color: "white", fontWeight: "bold" }}>Rp {(etx.total_price || 0).toLocaleString()}</span>
                                             </div>
                                          ))}
                                       </div>
                                    ))
                                 )}
                              </div>
                           </div>

                           {/* Other payment methods listing */}
                           <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                              {Object.entries(byMethod).map(([method, amt]) => {
                                 if (method === "QRIS" || method === "QRIS (TIP)" || method.startsWith("EDC")) return null; // Handled separately
                                 return (
                                    <div key={method} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #1a1a1a", fontSize: "12px" }}>
                                       <span style={{ color: "white", fontWeight: "bold", display: "flex", alignItems: "center", gap: "5px" }}>
                                          <span style={{ color: methodColors[method] || "#888" }}>{methodIcons[method] || "💰"}</span>
                                          {method}
                                       </span>
                                       <span style={{ color: methodColors[method] || "#00ff88", fontWeight: "900" }}>Rp {amt.toLocaleString()}</span>
                                    </div>
                                 );
                              })}
                           </div>
                        </div>

                        {/* 🔄 Detail Kasbon & Tukar Uang - DETAILED & COMPLEX */}
                        <div style={{ background: "#111", borderRadius: "18px", padding: "18px", marginBottom: "20px", border: "1px solid #1a1a1a" }}>
                           <p style={{ margin: "0 0 14px", fontSize: "11px", color: "#ff4400", fontWeight: "900", textTransform: "uppercase" }}>🔄 Detail Kasbon & Tukar Uang Karyawan</p>

                           <div style={{ marginBottom: "15px" }}>
                              <p style={{ margin: "0 0 8px", fontSize: "11px", color: "#ff4444", fontWeight: "bold" }}>⚠️ Kasbon Belum Dibayarkan (Outstanding: Rp {totalOutstandingBon.toLocaleString()})</p>
                              {outstandingBon.length === 0 ? (
                                 <p style={{ color: "#444", fontSize: "11px", margin: "4px 0 0 0" }}>Tidak ada kasbon outstanding aktif saat ini.</p>
                              ) : (
                                 <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                                    {outstandingBon.map((b, idx) => (
                                       <div key={idx} style={{ background: "#1a0505", border: "1px solid rgba(255,68,68,0.2)", padding: "10px", borderRadius: "10px", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "11px" }}>
                                          <div>
                                             <span style={{ color: "white", fontWeight: "bold", display: "block" }}>{b.description.replace(" [OUTSTANDING]", "")}</span>
                                             <span style={{ color: "#666" }}>Tanggal Pinjam: {b.expense_date}</span>
                                          </div>
                                          <span style={{ color: "#ff4444", fontWeight: "bold" }}>Rp {parseInt(b.amount).toLocaleString()}</span>
                                       </div>
                                    ))}
                                 </div>
                              )}
                           </div>

                           <div>
                              <p style={{ margin: "0 0 8px", fontSize: "11px", color: "#00ff88", fontWeight: "bold" }}>✅ Kasbon Dilunasi Hari Ini (Total Lunas: Rp {totalSettledBonToday.toLocaleString()})</p>
                              {settledBonToday.length === 0 ? (
                                 <p style={{ color: "#444", fontSize: "11px", margin: "4px 0 0 0" }}>Tidak ada pelunasan kasbon pada tanggal ini.</p>
                              ) : (
                                 <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                                    {settledBonToday.map((b, idx) => (
                                       <div key={idx} style={{ background: "#051a0e", border: "1px solid rgba(0,255,136,0.2)", padding: "10px", borderRadius: "10px", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "11px" }}>
                                          <div>
                                             <span style={{ color: "white", fontWeight: "bold", display: "block" }}>{b.description}</span>
                                             <span style={{ color: "#666" }}>Tanggal Awal: {b.expense_date}</span>
                                          </div>
                                          <span style={{ color: "#00ff88", fontWeight: "bold" }}>Rp {parseInt(b.amount).toLocaleString()}</span>
                                       </div>
                                    ))}
                                 </div>
                              )}
                           </div>
                        </div>

                        {/* ✂️ Detail Analitik & Komisi Kapster & Transaction Logs - DETAILED & COMPLEX */}
                        <div style={{ background: "#111", borderRadius: "18px", padding: "18px", border: "1px solid #1a1a1a" }}>
                           <p style={{ margin: "0 0 14px", fontSize: "11px", color: "#00ff88", fontWeight: "900", textTransform: "uppercase" }}>✂️ Detail Analitik & Komisi Kapster</p>
                           {Object.entries(byKapster).length === 0 ? (
                              <p style={{ color: "#333", fontSize: "12px", textAlign: "center", padding: "10px 0" }}>Belum ada data kapster.</p>
                           ) : (
                              Object.entries(byKapster).map(([name, d]) => (
                                 <div key={name} style={{ display: "flex", flexDirection: "column", padding: "12px 0", borderBottom: "1px solid #1a1a1a" }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                       <div>
                                          <span style={{ fontSize: "13px", color: "white", fontWeight: "900", display: "block" }}>{name}</span>
                                          <span style={{ fontSize: "10px", color: "#555" }}>Rp {d.komisi.toLocaleString()} komisi • {d.count} Transaksi Selesai</span>
                                       </div>
                                       <span style={{ fontSize: "14px", color: "#00ff88", fontWeight: "900" }}>Rp {d.omset.toLocaleString()}</span>
                                    </div>
                                    {(() => {
                                       const kapsterId = data.kapsters.find(k => k.name === name || k.name?.toUpperCase() === name?.toUpperCase())?.id;
                                       if (!kapsterId) return null;
                                       const tipEntries = todayTx.filter(t =>
                                          t.kapster_id === kapsterId &&
                                          (t.service_name || "").startsWith("[TIP]")
                                       );
                                       const tipCash = tipEntries.filter(t => (t.payment_method || "").includes("CASH DIRECT")).reduce((s, t) => s + (t.total_price || 0), 0);
                                       const tipTransfer = tipEntries.filter(t => !(t.payment_method || "").includes("CASH DIRECT")).reduce((s, t) => s + (t.total_price || 0), 0);
                                       if (tipCash === 0 && tipTransfer === 0) return null;
                                       return (
                                          <div style={{ display: "flex", gap: "8px", marginTop: "6px", fontSize: "11px" }}>
                                             {tipCash > 0 && (
                                                <span style={{ background: "rgba(0,255,136,0.1)", border: "1px solid rgba(0,255,136,0.3)", color: "#00ff88", padding: "2px 8px", borderRadius: "12px", fontWeight: "bold" }}>
                                                   💵 Tip Cash: Rp {tipCash.toLocaleString()}
                                                </span>
                                             )}
                                             {tipTransfer > 0 && (
                                                <span style={{ background: "rgba(0,204,255,0.1)", border: "1px solid rgba(0,204,255,0.3)", color: "#00ccff", padding: "2px 8px", borderRadius: "12px", fontWeight: "bold" }}>
                                                   📱 Tip Transfer/QRIS: Rp {tipTransfer.toLocaleString()}
                                                </span>
                                             )}
                                          </div>
                                       );
                                    })()}
                                 </div>
                              ))
                           )}
                        </div>

                        {/* 📝 Detail Transaksi Rinci Table */}
                        <div style={{ background: "#111", borderRadius: "18px", padding: "18px", border: "1px solid #1a1a1a", marginTop: "20px" }}>
                           <p style={{ margin: "0 0 14px", fontSize: "11px", color: "#ffc107", fontWeight: "900", textTransform: "uppercase" }}>📝 Daftar Transaksi Rinci ({todayTx.length})</p>
                           {todayTx.length === 0 ? (
                              <p style={{ color: "#333", fontSize: "12px", textAlign: "center", padding: "10px 0" }}>Tidak ada transaksi rincian.</p>
                           ) : (
                              <div style={{ overflowX: "auto" }} className="no-scrollbar">
                                 <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", color: "#ccc", minWidth: "700px" }}>
                                    <thead>
                                       <tr style={{ borderBottom: "1px solid #222", color: "#888", textAlign: "left" }}>
                                          <th style={{ padding: "8px 5px", fontWeight: "bold" }}>Waktu</th>
                                          <th style={{ padding: "8px 5px", fontWeight: "bold" }}>Pelanggan</th>
                                          <th style={{ padding: "8px 5px", fontWeight: "bold" }}>Kapster</th>
                                          <th style={{ padding: "8px 5px", fontWeight: "bold" }}>Item Transaksi</th>
                                          <th style={{ padding: "8px 5px", fontWeight: "bold" }}>Metode</th>
                                          <th style={{ padding: "8px 5px", fontWeight: "bold", textAlign: "right" }}>Harga</th>
                                          <th style={{ padding: "8px 5px", fontWeight: "bold", textAlign: "right" }}>Komisi</th>
                                       </tr>
                                    </thead>
                                    <tbody>
                                       {todayTx.map((t, idx) => {
                                          const kap = data.kapsters.find(k => k.id === t.kapster_id);
                                          const kapName = kap?.name || t.kapster_name || "Tanpa Kapster";
                                          const comm = calculateCommission(t, kap);
                                          let typeBadge = null;
                                          if (t.service_name.includes("[PRODUK]")) {
                                             typeBadge = <span style={{ color: "#00ff88", fontSize: "9px", background: "rgba(0,255,136,0.1)", padding: "1px 4px", borderRadius: "4px", marginRight: "4px" }}>PROD</span>;
                                          } else if (t.service_name.includes("[ACADEMY]")) {
                                             typeBadge = <span style={{ color: "#a78bfa", fontSize: "9px", background: "rgba(167,139,250,0.1)", padding: "1px 4px", borderRadius: "4px", marginRight: "4px" }}>ACAD</span>;
                                          } else if (t.service_name.includes("[TIP]")) {
                                             typeBadge = <span style={{ color: "#ffaa00", fontSize: "9px", background: "rgba(255,170,0,0.1)", padding: "1px 4px", borderRadius: "4px", marginRight: "4px" }}>TIP</span>;
                                          } else if (t.service_name.includes("[TOP UP]")) {
                                             typeBadge = <span style={{ color: "#00ccff", fontSize: "9px", background: "rgba(0,204,255,0.1)", padding: "1px 4px", borderRadius: "4px", marginRight: "4px" }}>TOPUP</span>;
                                          } else {
                                             typeBadge = <span style={{ color: "#ff4400", fontSize: "9px", background: "rgba(255,68,0,0.1)", padding: "1px 4px", borderRadius: "4px", marginRight: "4px" }}>SERV</span>;
                                          }

                                          return (
                                             <tr key={idx} style={{ borderBottom: "1px solid #111", height: "36px" }}>
                                                <td style={{ padding: "6px 5px", fontFamily: "monospace" }}>{(t.booking_time || "").substring(0, 5)}</td>
                                                <td style={{ padding: "6px 5px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100px" }} title={t.customer_name}>
                                                   {(t.customer_name || "Walk-In").replace("[POS]", "").replace("[MANUAL WA]", "").replace("[MBR]", "").trim()}
                                                   {(t.customer_name || "").includes("[MBR]") && <span style={{ color: "#00ff88", marginLeft: "4px" }} title="Member">⭐</span>}
                                                </td>
                                                <td style={{ padding: "6px 5px" }}>{kapName}</td>
                                                <td style={{ padding: "6px 5px" }}>
                                                   {typeBadge}
                                                   {t.service_name.replace("[PRODUK] ", "").replace("[ACADEMY] ", "").replace("[TOP UP SALDO] ", "")}
                                                </td>
                                                <td style={{ padding: "6px 5px", fontSize: "10px" }}>
                                                   <span style={{ color: methodColors[t.payment_method || "CASH"] || "#888", fontWeight: "bold" }}>
                                                      {t.payment_method || "CASH"}
                                                   </span>
                                                </td>
                                                <td style={{ padding: "6px 5px", textAlign: "right", fontWeight: "bold", color: "white" }}>Rp {(t.total_price || 0).toLocaleString()}</td>
                                                <td style={{ padding: "6px 5px", textAlign: "right", color: "#00ff88" }}>{comm > 0 ? `Rp ${comm.toLocaleString()}` : "-"}</td>
                                             </tr>
                                          );
                                       })}
                                    </tbody>
                                    <tfoot>
                                       <tr style={{ borderTop: "2px solid #333", background: "#0d0d0d" }}>
                                          <td colSpan={5} style={{ padding: "10px 5px", fontWeight: "900", color: "#00ff88", fontSize: "12px", textTransform: "uppercase", letterSpacing: "1px" }}>🏆 Grand Total Transaksi ({historyDate})</td>
                                          <td style={{ padding: "10px 5px", textAlign: "right", fontWeight: "900", color: "#00ff88", fontSize: "14px" }}>Rp {grandTotalHari.toLocaleString()}</td>
                                          <td style={{ padding: "10px 5px", textAlign: "right", fontWeight: "900", color: "#00ff88", fontSize: "12px" }}>Rp {totalKomisi.toLocaleString()}</td>
                                       </tr>
                                    </tfoot>
                                 </table>
                              </div>
                           )}
                        </div>


                        {/* 💰 Riwayat Modal & Pengeluaran Operasional */}

                        <div style={{ background: "#111", borderRadius: "18px", padding: "18px", border: "1px solid #1a1a1a", marginTop: "20px" }}>

                           <p style={{ margin: "0 0 14px", fontSize: "11px", color: "#f97316", fontWeight: "900", textTransform: "uppercase" }}>💰 Riwayat Modal & Pengeluaran Operasional ({historyDate})</p>

                           {modalEntries.length > 0 && (

                              <div style={{ marginBottom: "15px" }}>

                                 <p style={{ margin: "0 0 8px", fontSize: "11px", color: "#00ff88", fontWeight: "bold" }}>✅ Modal Awal Dimasukkan (Total: Rp {sumModal.toLocaleString()})</p>

                                 {modalEntries.map((m, idx) => (

                                    <div key={idx} style={{ background: "#051a0e", border: "1px solid rgba(0,255,136,0.15)", padding: "9px 12px", borderRadius: "10px", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "11px", marginBottom: "5px" }}>

                                       <div>

                                          <span style={{ color: "white", fontWeight: "bold", display: "block" }}>{m.description || 'Modal Awal'}</span>

                                          <span style={{ color: "#555", fontSize: "10px" }}>📅 {m.expense_date} · Ref: {(m.description || '').match(/Ref:\s*(\S+)/)?.[1] || m.id}</span>

                                       </div>

                                       <span style={{ color: "#00ff88", fontWeight: "900" }}>+Rp {Math.abs(parseInt(m.amount) || 0).toLocaleString()}</span>

                                    </div>

                                 ))}

                              </div>

                           )}

                           {opExpenses.length > 0 ? (

                              <div>

                                 <p style={{ margin: "0 0 8px", fontSize: "11px", color: "#ff4444", fontWeight: "bold" }}>⬇️ Pengeluaran Operasional (Total: -Rp {sumExpense.toLocaleString()})</p>

                                 {opExpenses.map((e, idx) => (

                                    <div key={idx} style={{ background: "#1a0505", border: "1px solid rgba(255,68,68,0.15)", padding: "9px 12px", borderRadius: "10px", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "11px", marginBottom: "5px" }}>

                                       <div>

                                          <span style={{ color: "white", fontWeight: "bold", display: "block" }}>{e.description || e.category}</span>

                                          <span style={{ color: "#555", fontSize: "10px" }}>🏷️ {e.category} · {e.expense_date}</span>

                                       </div>

                                       <span style={{ color: "#ff4444", fontWeight: "900" }}>-Rp {Math.abs(parseInt(e.amount) || 0).toLocaleString()}</span>

                                    </div>

                                 ))}

                              </div>

                           ) : (

                              modalEntries.length === 0 && <p style={{ color: "#333", fontSize: "11px", margin: 0 }}>Tidak ada data modal atau pengeluaran pada tanggal ini.</p>

                           )}

                        </div>



                     </div>
                  </div>
               </div>
            );
         })()}

         {showCameraScanner && (
            <div className="modal-overlay" onClick={() => setShowCameraScanner(false)}>
               <div style={{ background: '#0a0a0a', border: '1px solid #00ccff', padding: '30px', borderRadius: '25px', width: '100%', maxWidth: '400px', position: 'relative' }} onClick={e => e.stopPropagation()}>
                  <button onClick={() => setShowCameraScanner(false)} style={{ position: 'absolute', top: 15, right: 15, background: 'transparent', border: 'none', color: 'white', cursor: 'pointer' }}><X size={24} /></button>
                  <h2 style={{ color: '#00ccff', marginTop: 0, textAlign: 'center', fontWeight: '900' }}>📷 SCAN QR MEMBER</h2>
                  <p style={{ textAlign: 'center', color: '#888', fontSize: '12px', marginBottom: '20px' }}>Arahkan kamera ke QR Code Kartu VIP Member.</p>

                  <div id="qr-reader" style={{ width: '100%', borderRadius: '15px', overflow: 'hidden' }}></div>
               </div>
            </div>
         )}


         {/* ✅ UPGRADE: CUSTOMIZATION SETTINGS MODAL — PERSIST TO DB */}
         {showSettingsMenu && (
            <div className="modal-overlay" onClick={() => setShowSettingsMenu(false)}>
               <div style={{ background: '#111', border: '1px solid #00ff88', padding: '30px', borderRadius: '25px', width: '100%', maxWidth: '480px', maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px' }}>
                     <h3 style={{ color: '#00ff88', margin: 0, fontSize: '18px', fontWeight: '900', letterSpacing: '1px' }}>⚙️ KUSTOMISASI KASIR</h3>
                     <X onClick={() => setShowSettingsMenu(false)} style={{ cursor: 'pointer', color: '#666' }} size={22} />
                  </div>

                  {/* SECTION 1: WARNA & WALLPAPER BACKGROUND */}
                  <div style={{ background: '#000', padding: '20px', borderRadius: '15px', marginBottom: '20px', border: '1px solid #222' }}>
                     <p style={{ margin: '0 0 15px', color: '#00ff88', fontSize: '12px', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '1px' }}>🎨 Latar Belakang UI</p>

                     <label style={{ display: 'block', marginBottom: '8px', fontSize: '11px', color: '#888', fontWeight: 'bold' }}>WARNA BACKGROUND</label>
                     <div style={{ display: 'flex', gap: '10px', marginBottom: '15px', alignItems: 'center' }}>
                        <input type="color" value={uiPrefs.customBg} onChange={e => setUiPrefs({ ...uiPrefs, customBg: e.target.value })} style={{ width: '60px', height: '45px', border: 'none', borderRadius: '10px', cursor: 'pointer', background: 'none' }} />
                        <input type="text" value={uiPrefs.customBg} onChange={e => setUiPrefs({ ...uiPrefs, customBg: e.target.value })} placeholder="#050505" style={{ flex: 1, background: '#111', border: '1px solid #333', borderRadius: '10px', padding: '12px', color: 'white', outline: 'none', fontFamily: 'monospace', fontSize: '14px' }} />
                     </div>

                     <label style={{ display: 'block', marginBottom: '8px', fontSize: '11px', color: '#888', fontWeight: 'bold' }}>WALLPAPER / FOTO LATAR (OPSIONAL)</label>
                     {uiPrefs.bgImageUrl ? (
                        <div style={{ position: 'relative', marginBottom: '15px' }}>
                           <img src={uiPrefs.bgImageUrl} style={{ width: '100%', height: '120px', objectFit: 'cover', borderRadius: '10px', border: '1px solid #333' }} alt="Wallpaper Preview" />
                           <button onClick={() => setUiPrefs({ ...uiPrefs, bgImageUrl: '' })} style={{ position: 'absolute', top: 8, right: 8, background: 'rgba(255,68,68,0.9)', color: 'white', border: 'none', borderRadius: '50%', width: '30px', height: '30px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>×</button>
                           <p style={{ margin: '8px 0 0', fontSize: '10px', color: '#666', textAlign: 'center' }}>Klik × untuk hapus wallpaper</p>
                        </div>
                     ) : (
                        <label style={{ display: 'block', border: '2px dashed #333', borderRadius: '12px', padding: '20px', textAlign: 'center', cursor: 'pointer', marginBottom: '15px', background: 'rgba(255,215,0,0.03)', transition: '0.2s' }}>
                           {uploadingBgImage ? <Loader2 className="animate-spin" size={24} color="#00ff88" style={{ margin: '0 auto 8px' }} /> : <span style={{ fontSize: '28px', display: 'block', marginBottom: '8px' }}>🖼️</span>}
                           <span style={{ color: '#888', fontSize: '12px', fontWeight: 'bold' }}>{uploadingBgImage ? 'Mengunggah...' : 'Klik untuk upload foto/wallpaper'}</span>
                           <span style={{ color: '#555', fontSize: '10px', display: 'block', marginTop: '4px' }}>JPG, PNG, WEBP • Maks 5MB</span>
                           <input type="file" accept="image/*" hidden disabled={uploadingBgImage} onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              if (file.size > 5 * 1024 * 1024) return alert('❌ File terlalu besar! Maksimal 5MB.');
                              setUploadingBgImage(true);
                              try {
                                 // ✅ BASE64 APPROACH — 100% bypass Supabase Storage RLS
                                 const reader = new FileReader();
                                 reader.onloadend = () => {
                                    setUiPrefs(prev => ({ ...prev, bgImageUrl: reader.result }));
                                    setUploadingBgImage(false);
                                 };
                                 reader.onerror = () => { alert('❌ Gagal membaca file gambar.'); setUploadingBgImage(false); };
                                 reader.readAsDataURL(file);
                              } catch (err) {
                                 alert('❌ Gagal load wallpaper: ' + err.message);
                                 setUploadingBgImage(false);
                              }
                           }} />
                        </label>
                     )}

                     {uiPrefs.bgImageUrl && (
                        <div style={{ marginBottom: '5px' }}>
                           <label style={{ display: 'block', marginBottom: '6px', fontSize: '11px', color: '#888', fontWeight: 'bold' }}>TRANSPARANSI OVERLAY GELAP: {Math.round((1 - (uiPrefs.bgOpacity ?? 0.85)) * 100)}%</label>
                           <input type="range" min="0" max="1" step="0.05" value={uiPrefs.bgOpacity ?? 0.85}
                              onChange={e => setUiPrefs({ ...uiPrefs, bgOpacity: parseFloat(e.target.value) })}
                              style={{ width: '100%', accentColor: '#00ff88' }} />
                           <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', color: '#555', marginTop: '2px' }}><span>Gelap</span><span>Terang</span></div>
                        </div>
                     )}
                  </div>

                  {/* SECTION 2: TAMPILAN TOMBOL */}
                  <div style={{ background: '#000', padding: '20px', borderRadius: '15px', marginBottom: '20px', border: '1px solid #222' }}>
                     <p style={{ margin: '0 0 15px', color: '#00ff88', fontSize: '12px', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '1px' }}>🎛️ Visibilitas Tombol</p>
                     <label style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '15px', cursor: 'pointer', padding: '12px', background: '#111', borderRadius: '10px', border: '1px solid #222' }}>
                        <input type="checkbox" checked={uiPrefs.hideAddButton} onChange={e => setUiPrefs({ ...uiPrefs, hideAddButton: e.target.checked })} style={{ width: '18px', height: '18px', accentColor: '#00ff88' }} />
                        <div>
                           <div style={{ fontWeight: 'bold', fontSize: '13px' }}>Sembunyikan "Tambah Item Lain"</div>
                           <div style={{ fontSize: '11px', color: '#666' }}>Cocok untuk kasir dengan menu terbatas</div>
                        </div>
                     </label>
                     <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer', padding: '12px', background: '#111', borderRadius: '10px', border: '1px solid #222' }}>
                        <input type="checkbox" checked={uiPrefs.hideDiscount} onChange={e => setUiPrefs({ ...uiPrefs, hideDiscount: e.target.checked })} style={{ width: '18px', height: '18px', accentColor: '#00ff88' }} />
                        <div>
                           <div style={{ fontWeight: 'bold', fontSize: '13px' }}>Sembunyikan Input Diskon Kustom</div>
                           <div style={{ fontSize: '11px', color: '#666' }}>Mencegah kasir memberi diskon sembarangan</div>
                        </div>
                     </label>
                  </div>

                  {/* SECTION 3: MANAJEMEN FOTO PRODUK */}
                  <div style={{ background: '#000', padding: '20px', borderRadius: '15px', marginBottom: '25px', border: '1px solid #222' }}>
                     <p style={{ margin: '0 0 15px', color: '#00ff88', fontSize: '12px', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '1px' }}>📸 Foto Produk</p>
                     <button onClick={() => { setShowSettingsMenu(false); setShowProductPhotoModal(true); }} style={{ width: '100%', padding: '15px', background: 'linear-gradient(135deg, #1a0a00, #2a1500)', color: '#00ff88', border: '1px solid rgba(255,215,0,0.3)', borderRadius: '12px', fontWeight: '900', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', fontSize: '14px' }}>
                        <span>📷</span> KELOLA FOTO PRODUK
                     </button>
                     <p style={{ margin: '8px 0 0', fontSize: '10px', color: '#555', textAlign: 'center' }}>Upload foto untuk produk yang belum memiliki gambar</p>
                  </div>

                  {/* SAVE BUTTON — PERSIST TO DB */}
                  <button
                     disabled={isSavingUiPrefs}
                     onClick={async () => {
                        setIsSavingUiPrefs(true);
                        try {
                           const upsertPayload = {
                              business_slug: params.slug,
                              cashier_bg_color: uiPrefs.customBg,
                              cashier_bg_url: uiPrefs.bgImageUrl || null,
                              cashier_bg_opacity: uiPrefs.bgOpacity ?? 0.85,
                              cashier_hide_add: uiPrefs.hideAddButton,
                              cashier_hide_discount: uiPrefs.hideDiscount,
                           };
                           // Check if preferences row exists, upsert based on business_slug
                           const { data: existingPr } = await supabase.from('studio_preferences').select('id').eq('business_slug', params.slug).maybeSingle();
                           if (existingPr) {
                              await supabase.from('studio_preferences').update(upsertPayload).eq('business_slug', params.slug);
                           } else {
                              await supabase.from('studio_preferences').insert([upsertPayload]);
                           }
                           setShowSettingsMenu(false);
                        } catch (err) {
                           alert('❌ Gagal menyimpan kustomisasi: ' + err.message);
                        } finally {
                           setIsSavingUiPrefs(false);
                        }
                     }}
                     style={{ width: '100%', padding: '18px', background: isSavingUiPrefs ? '#444' : 'linear-gradient(135deg, #00ff88, #b8860b)', color: 'black', border: 'none', borderRadius: '15px', fontWeight: '900', cursor: isSavingUiPrefs ? 'not-allowed' : 'pointer', fontSize: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', transition: '0.2s' }}
                  >
                     {isSavingUiPrefs ? <><Loader2 className="animate-spin" size={18} /> MENYIMPAN...</> : <>💾 SIMPAN & TERAPKAN</>}
                  </button>
               </div>
            </div>
         )}

         {/* QUEUE MODAL */}
         {showQueueModal && (
            <div className="modal-overlay" onClick={() => setShowQueueModal(false)}>
               <div style={{ background: '#111', border: '1px solid #00ff88', padding: '30px', borderRadius: '25px', width: '100%', maxWidth: '600px', maxHeight: '80vh', display: 'flex', flexDirection: 'column' }} onClick={e => e.stopPropagation()}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                     <h3 style={{ color: '#00ff88', margin: 0, fontWeight: '900', letterSpacing: '0.5px' }}>📋 ANTRIAN DAPUR / KDS (PENDING)</h3>
                     <X onClick={() => setShowQueueModal(false)} style={{ cursor: 'pointer', color: 'white' }} />
                  </div>
                  <div style={{ overflowY: 'auto', flex: 1 }} className="no-scrollbar">
                     {(() => {
                        const pendingTxs = transactions.filter(t => t.status !== 'COMPLETED');
                        const groupedPending = groupTransactions(pendingTxs);

                        if (groupedPending.length === 0) {
                           return <p style={{ textAlign: 'center', color: '#888', padding: '40px 0' }}>Tidak ada antrian aktif saat ini.</p>;
                        }

                        return groupedPending.map(group => {
                           const earliestTx = group.items.reduce((earliest, it) => {
                              if (!earliest || !earliest.created_at) return it;
                              if (!it.created_at) return earliest;
                              return new Date(it.created_at) < new Date(earliest.created_at) ? it : earliest;
                           }, null);

                           let elapsedTimeStr = '00:00';
                           let elapsedColor = '#00ff88';
                           let shouldBlink = false;

                           if (earliestTx && earliestTx.created_at) {
                              const start = new Date(earliestTx.created_at);
                              const diffMs = new Date() - start;
                              if (diffMs > 0) {
                                 const totalSecs = Math.floor(diffMs / 1000);
                                 const mins = Math.floor(totalSecs / 60);
                                 const secs = totalSecs % 60;
                                 elapsedTimeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

                                 if (mins >= 15) {
                                    elapsedColor = '#ff4444';
                                    shouldBlink = true;
                                 } else if (mins >= 10) {
                                    elapsedColor = '#ffaa00';
                                 }
                              }
                           }

                           const cleanCustName = (group.customer_name || 'Customer').replace('[POS]', '').replace('[MANUAL WA]', '').replace('[MBR]', '').trim();

                           return (
                              <div key={group.key} style={{ background: '#1a1a1a', border: '1px solid #333', padding: '20px', borderRadius: '15px', marginBottom: '15px' }}>
                                 <style>{`
                                    @keyframes blinkKds {
                                       0%, 100% { opacity: 1; }
                                       50% { opacity: 0.4; }
                                    }
                                 `}</style>
                                 <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #2d2d2d', paddingBottom: '12px', marginBottom: '12px' }}>
                                    <div>
                                       <strong style={{ color: 'white', fontSize: '16px', display: 'block', fontWeight: '800' }}>{cleanCustName}</strong>
                                       <span style={{ fontSize: '11px', color: '#888' }}>
                                          Inv: {group.group_invoice_id || group.customer_whatsapp} • {group.booking_time.substring(0, 5)}
                                       </span>
                                    </div>
                                    <div style={{
                                       display: 'flex',
                                       alignItems: 'center',
                                       gap: '6px',
                                       background: 'rgba(0,0,0,0.4)',
                                       padding: '6px 12px',
                                       borderRadius: '12px',
                                       border: `1px solid ${elapsedColor}`,
                                       animation: shouldBlink ? 'blinkKds 1s infinite' : 'none'
                                    }}>
                                       <Clock size={14} color={elapsedColor} />
                                       <span style={{ fontFamily: 'monospace', fontWeight: 'bold', fontSize: '13px', color: elapsedColor }}>
                                          {elapsedTimeStr}
                                       </span>
                                    </div>
                                 </div>

                                 <div style={{ marginBottom: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                    {group.items.map((it, idx) => {
                                       const { mainItem, addonsStr, notes } = parseOrderDetail(it.service_name || '');
                                       return (
                                          <div key={idx} style={{ paddingLeft: '4px' }}>
                                             <div style={{ fontSize: '13px', color: '#eee', fontWeight: 'bold' }}>
                                                - {mainItem}
                                             </div>
                                             {addonsStr && (
                                                <div style={{ fontSize: '11px', color: '#888', paddingLeft: '12px', marginTop: '2px' }}>
                                                   + {addonsStr}
                                                </div>
                                             )}
                                             {notes && (
                                                <div style={{ fontSize: '11px', color: '#ffaa00', fontStyle: 'italic', paddingLeft: '12px', marginTop: '2px' }}>
                                                   📝 Catatan: {notes}
                                                </div>
                                             )}
                                          </div>
                                       );
                                    })}
                                 </div>

                                 <button
                                    onClick={() => markQueueDone(group)}
                                    style={{
                                       width: '100%',
                                       background: '#00ff88',
                                       color: 'black',
                                       border: 'none',
                                       padding: '12px',
                                       borderRadius: '8px',
                                       fontWeight: '900',
                                       fontSize: '13px',
                                       cursor: 'pointer',
                                       display: 'flex',
                                       alignItems: 'center',
                                       justifyContent: 'center',
                                       gap: '6px',
                                       transition: 'background 0.2s'
                                    }}
                                 >
                                    <CheckCircle size={15} /> SELESAIKAN PESANAN
                                 </button>
                              </div>
                           );
                        });
                     })()}
                  </div>
               </div>
            </div>
         )}

         {/* ✅ PRODUCT PHOTO MANAGER MODAL */}
         {showProductPhotoModal && (
            <div className="modal-overlay" onClick={() => setShowProductPhotoModal(false)}>
               <div style={{ background: '#111', border: '1px solid #00ff88', padding: '30px', borderRadius: '25px', width: '100%', maxWidth: '560px', maxHeight: '75vh', display: 'flex', flexDirection: 'column' }} onClick={e => e.stopPropagation()}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                     <h3 style={{ color: '#00ff88', margin: 0, fontSize: '18px', fontWeight: '900' }}>📷 KELOLA FOTO PRODUK</h3>
                     <X onClick={() => setShowProductPhotoModal(false)} style={{ cursor: 'pointer', color: '#666' }} size={22} />
                  </div>
                  <p style={{ margin: '0 0 20px', fontSize: '12px', color: '#888' }}>Klik ikon kamera pada produk untuk mengganti atau menambahkan foto. Foto akan langsung tampil di halaman customer.</p>
                  <div style={{ overflowY: 'auto', flex: 1, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '12px' }}>
                     {data.products.length === 0 ? (
                        <p style={{ color: '#444', textAlign: 'center', gridColumn: '1/-1', padding: '40px 0' }}>Tidak ada produk untuk dikelola.</p>
                     ) : data.products.map(prod => (
                        <div key={prod.id} style={{ background: '#000', borderRadius: '12px', border: '1px solid #222', overflow: 'hidden', position: 'relative' }}>
                           {prod.image_url ? (
                              <img src={prod.image_url} style={{ width: '100%', height: '100px', objectFit: 'cover' }} alt={prod.name} />
                           ) : (
                              <div style={{ width: '100%', height: '100px', background: '#1a1a1a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '32px' }}>📦</div>
                           )}
                           <label style={{ position: 'absolute', top: 6, right: 6, background: 'rgba(0,0,0,0.85)', borderRadius: '8px', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', border: '1px solid #00ff88' }}>
                              {uploadingProductPhoto === prod.id ? <Loader2 className="animate-spin" size={14} color="#00ff88" /> : <span style={{ fontSize: '14px' }}>📷</span>}
                              <input type="file" accept="image/*" hidden disabled={uploadingProductPhoto !== null} onChange={async (e) => {
                                 const file = e.target.files?.[0];
                                 if (!file) return;
                                 if (file.size > 5 * 1024 * 1024) return alert('❌ File terlalu besar! Maks 5MB.');
                                 setUploadingProductPhoto(prod.id);
                                 const reader = new FileReader();
                                 reader.onloadend = () => {
                                    const img = new Image();
                                    img.onload = async () => {
                                       const canvas = document.createElement('canvas');
                                       const MAX_WIDTH = 500;
                                       let width = img.width;
                                       let height = img.height;
                                       if (width > MAX_WIDTH) {
                                          height = Math.round((height * MAX_WIDTH) / width);
                                          width = MAX_WIDTH;
                                       }
                                       canvas.width = width;
                                       canvas.height = height;
                                       const ctx = canvas.getContext('2d');
                                       ctx.drawImage(img, 0, 0, width, height);
                                       const compressedBase64 = canvas.toDataURL('image/jpeg', 0.8);

                                       try {
                                          const { error: updateErr } = await supabase.from('products_store').update({ image_url: compressedBase64 }).eq('id', prod.id);
                                          if (updateErr) throw updateErr;
                                          await loadAll();
                                       } catch (err) {
                                          alert('❌ Gagal simpan foto: ' + err.message);
                                       } finally { setUploadingProductPhoto(null); }
                                    };
                                    img.src = reader.result;
                                 };
                                 reader.onerror = () => { alert('❌ Gagal membaca file.'); setUploadingProductPhoto(null); };
                                 reader.readAsDataURL(file);
                              }} />
                           </label>
                           <div style={{ padding: '8px' }}>
                              <p style={{ margin: 0, fontSize: '11px', fontWeight: 'bold', color: 'white', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{prod.name}</p>
                              <p style={{ margin: '2px 0 0', fontSize: '10px', color: prod.image_url ? '#00ff88' : '#ff6644' }}>{prod.image_url ? '✅ Ada foto' : '⚠️ Belum ada foto'}</p>
                           </div>
                        </div>
                     ))}
                  </div>

               </div>
            </div>
         )}



         {/* ✅ ADD SERVICE MODAL (MINI ADMIN) */}
         {showAddServiceModal && (
            <div className="modal-overlay" onClick={() => setShowAddServiceModal(false)}>
               <div style={{ background: '#111', border: '1px solid rgba(255,215,0,0.3)', padding: '30px', borderRadius: '25px', width: '100%', maxWidth: '480px', maxHeight: '88vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px' }}>
                     <h3 style={{ color: '#00ff88', margin: 0, fontSize: '18px', fontWeight: '900' }}>✂️ TAMBAH LAYANAN BARU</h3>
                     <X onClick={() => setShowAddServiceModal(false)} style={{ cursor: 'pointer', color: '#555' }} size={22} />
                  </div>
                  {[{ label: 'Nama Layanan *', key: 'name', placeholder: 'Contoh: Haircut + Cuci' }, { label: 'Harga (Rp) *', key: 'price', placeholder: '75000', type: 'number' }, { label: 'Durasi (Menit)', key: 'duration_minutes', placeholder: '45', type: 'number' }, { label: 'Deskripsi', key: 'description', placeholder: 'Deskripsi singkat layanan...' }].map(field => (
                     <div key={field.key} style={{ marginBottom: '15px' }}>
                        <label style={{ display: 'block', fontSize: '11px', color: '#888', fontWeight: '900', marginBottom: '6px', textTransform: 'uppercase' }}>{field.label}</label>
                        <input type={field.type || 'text'} value={addServiceForm[field.key] || ''} onChange={e => setAddServiceForm({ ...addServiceForm, [field.key]: e.target.value })} placeholder={field.placeholder} style={{ width: '100%', background: '#000', border: '1px solid #333', borderRadius: '10px', padding: '12px', color: 'white', outline: 'none', fontSize: '14px', boxSizing: 'border-box' }} />
                     </div>
                  ))}

                  <div style={{ marginBottom: '20px', background: '#000', padding: '15px', borderRadius: '12px', border: '1px solid #222' }}>
                     <label style={{ display: 'block', fontSize: '11px', color: '#00ff88', fontWeight: '900', marginBottom: '10px', textTransform: 'uppercase' }}>Harga Spesial per Kapster (Opsional)</label>
                     <p style={{ fontSize: '10px', color: '#666', marginBottom: '15px' }}>Kosongkan jika menggunakan harga default di atas.</p>
                     {data.kapsters.map(k => (
                        <div key={k.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                           <span style={{ fontSize: '12px', color: 'white', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>✂️ {k.name}</span>
                           <div style={{ position: 'relative', width: '140px' }}>
                              <span style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#888', fontSize: '11px', fontWeight: 'bold' }}>Rp</span>
                              <input type="number" placeholder="Default" value={addServiceForm.kapster_prices?.[k.id] || ''} onChange={e => {
                                 const newVal = e.target.value ? parseInt(e.target.value) : undefined;
                                 setAddServiceForm(prev => ({ ...prev, kapster_prices: { ...(prev.kapster_prices || {}), [k.id]: newVal } }));
                              }} style={{ width: '100%', background: '#111', border: '1px solid #333', borderRadius: '8px', padding: '10px 10px 10px 30px', color: '#00ff88', outline: 'none', fontSize: '13px', fontWeight: 'bold', boxSizing: 'border-box' }} />
                           </div>
                        </div>
                     ))}
                  </div>

                  <button disabled={isSavingCatalog} onClick={async () => {
                     if (!addServiceForm.name || !addServiceForm.price) return alert('Nama dan Harga wajib diisi!');
                     setIsSavingCatalog(true);
                     try {
                        const { error } = await supabase.from('studio_services').insert([{
                           business_slug: params.slug,
                           name: addServiceForm.name.trim(),
                           price: parseInt(addServiceForm.price),
                           duration_minutes: parseInt(addServiceForm.duration_minutes) || 45,
                           kapster_prices: addServiceForm.kapster_prices
                        }]);
                        if (error) throw error;
                        await loadAll();
                        setShowAddServiceModal(false);
                        setAddServiceForm({ name: '', price: '', duration_minutes: '45', kapster_prices: {} });
                        alert('✅ Layanan berhasil ditambahkan!');
                     } catch (err) { alert('❌ Gagal: ' + err.message); } finally { setIsSavingCatalog(false); }
                  }} style={{ width: '100%', padding: '16px', background: isSavingCatalog ? '#333' : 'linear-gradient(135deg, #00ff88, #b8860b)', color: 'black', border: 'none', borderRadius: '12px', fontWeight: '900', fontSize: '14px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                     {isSavingCatalog ? <><Loader2 className="animate-spin" size={18} /> MENYIMPAN...</> : <>✅ SIMPAN LAYANAN</>}
                  </button>
               </div>
            </div>
         )}

         {/* ✅ ADD PRODUCT MODAL (MINI ADMIN) */}
         {showAddProductModal && (
            <div className="modal-overlay" onClick={() => setShowAddProductModal(false)}>
               <div style={{ background: '#111', border: '1px solid rgba(255,215,0,0.3)', padding: '30px', borderRadius: '25px', width: '100%', maxWidth: '480px', maxHeight: '88vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px' }}>
                     <h3 style={{ color: '#00ff88', margin: 0, fontSize: '18px', fontWeight: '900' }}>📦 TAMBAH PRODUK BARU</h3>
                     <X onClick={() => setShowAddProductModal(false)} style={{ cursor: 'pointer', color: '#555' }} size={22} />
                  </div>
                  {[{ label: 'Nama Produk *', key: 'name', placeholder: 'Contoh: Pomade Clay' }, { label: 'Harga Jual (Rp) *', key: 'price', placeholder: '50000', type: 'number' }, { label: 'HPP / Modal (Rp)', key: 'hpp', placeholder: '25000', type: 'number' }, { label: 'Stok Awal', key: 'stock_qty', placeholder: '10', type: 'number' }, { label: 'Deskripsi', key: 'description', placeholder: 'Keterangan produk...' }].map(field => (
                     <div key={field.key} style={{ marginBottom: '15px' }}>
                        <label style={{ display: 'block', fontSize: '11px', color: '#888', fontWeight: '900', marginBottom: '6px', textTransform: 'uppercase' }}>{field.label}</label>
                        <input type={field.type || 'text'} value={addProductForm[field.key]} onChange={e => setAddProductForm({ ...addProductForm, [field.key]: e.target.value })} placeholder={field.placeholder} style={{ width: '100%', background: '#000', border: '1px solid #333', borderRadius: '10px', padding: '12px', color: 'white', outline: 'none', fontSize: '14px', boxSizing: 'border-box' }} />
                     </div>
                  ))}
                  <div style={{ marginBottom: '20px' }}>
                     <label style={{ display: 'block', fontSize: '11px', color: '#888', fontWeight: '900', marginBottom: '8px', textTransform: 'uppercase' }}>Foto Produk (Opsional)</label>
                     <label style={{ display: 'block', border: '2px dashed #333', borderRadius: '12px', padding: '15px', textAlign: 'center', cursor: 'pointer', background: addProductForm.imageBase64 ? 'none' : 'rgba(255,215,0,0.03)' }}>
                        {addProductForm.imageBase64 ? <img src={addProductForm.imageBase64} style={{ width: '100%', maxHeight: '150px', objectFit: 'cover', borderRadius: '8px' }} alt="Preview" /> : <><span style={{ fontSize: '28px', display: 'block', marginBottom: '6px' }}>📷</span><span style={{ color: '#666', fontSize: '12px' }}>Klik untuk pilih foto produk</span></>}
                        <input type="file" accept="image/*" hidden onChange={e => { const f = e.target.files?.[0]; if (!f) return; const r = new FileReader(); r.onloadend = () => setAddProductForm(p => ({ ...p, imageBase64: r.result })); r.readAsDataURL(f); }} />
                     </label>
                  </div>
                  <button disabled={isSavingCatalog} onClick={async () => {
                     if (!addProductForm.name || !addProductForm.price) return alert('Nama dan Harga wajib diisi!');
                     setIsSavingCatalog(true);
                     try {
                        const { error } = await supabase.from('products_store').insert([{ business_slug: params.slug, name: addProductForm.name.trim(), price: parseInt(addProductForm.price), hpp_cost: parseInt(addProductForm.hpp) || 0, stock_qty: parseInt(addProductForm.stock_qty) || 0, description: addProductForm.description, image_url: addProductForm.imageBase64 || null }]);
                        if (error) throw error;
                        await loadAll();
                        setShowAddProductModal(false);
                        setAddProductForm({ name: '', price: '', hpp: '', stock_qty: '0', category: 'PRODUK', description: '', imageBase64: '' });
                        alert('✅ Produk berhasil ditambahkan!');
                     } catch (err) { alert('❌ Gagal: ' + err.message); } finally { setIsSavingCatalog(false); }
                  }} style={{ width: '100%', padding: '16px', background: isSavingCatalog ? '#333' : 'linear-gradient(135deg, #00ff88, #b8860b)', color: 'black', border: 'none', borderRadius: '12px', fontWeight: '900', fontSize: '14px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                     {isSavingCatalog ? <><Loader2 className="animate-spin" size={18} /> MENYIMPAN...</> : <>✅ SIMPAN PRODUK</>}
                  </button>
               </div>
            </div>
         )}

         <style>{`
        body { background: ${uiPrefs.bgImageUrl ? uiPrefs.customBg : uiPrefs.customBg}; color: white; font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 0; overflow: hidden; }
        ${uiPrefs.bgImageUrl ? `body::before { content: ''; position: fixed; inset: 0; background: url('${uiPrefs.bgImageUrl}') center/cover no-repeat; opacity: ${1 - (uiPrefs.bgOpacity ?? 0.85)}; z-index: -1; pointer-events: none; } body::after { content: ''; position: fixed; inset: 0; background: ${uiPrefs.customBg}; opacity: ${uiPrefs.bgOpacity ?? 0.85}; z-index: -1; pointer-events: none; }` : ''}
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .modal-overlay { position: fixed !important; inset: 0 !important; background: rgba(0,0,0,0.82) !important; display: flex !important; align-items: center !important; justify-content: center !important; z-index: 9999 !important; padding: 20px !important; backdrop-filter: blur(6px) !important; animation: fadeModalIn 0.15s ease-out; }
        @keyframes fadeModalIn { from { opacity: 0; } to { opacity: 1; } }
        .modal-overlay > div { animation: scaleModalIn 0.18s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
        @keyframes scaleModalIn { from { transform: scale(0.92); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        .pos-btn-grid { background: #111; border: 1px solid #222; border-radius: 12px; padding: 15px; cursor: pointer; display: flex; flexDirection: column; justifyContent: center; alignItems: center; text-align: center; height: 110px; transition: 0.1s; }
        .pos-btn-grid:active { transform: scale(0.95); opacity: 0.8; }
        .cat-btn { background: #222; color: #aaa; border: none; padding: 15px 20px; font-size: 14px; font-weight: bold; cursor: pointer; white-space: nowrap; border-right: 1px solid #111; text-transform: uppercase; }
        .cat-btn.active { background: #00ff88; color: #000; }
        .action-btn { flex: 1; padding: 20px; font-size: 14px; font-weight: 900; border: none; color: white; cursor: pointer; display: flex; justify-content: center; alignItems: center; gap: 8px; text-transform: uppercase; }
        .input-pos { background: #000; border: 1px solid #333; border-radius: 8px; padding: 15px; color: white; width: 100%; outline: none; box-sizing: border-box; font-size: 14px; font-weight: bold; }
        .input-pos:focus { border-color: #00ff88; }
        @keyframes slideDown { from { top: -50px; opacity: 0; } to { top: 20px; opacity: 1; } }
        
        @media print {
           .no-print { display: none !important; }
           body { background: white !important; color: black !important; margin: 0 !important; padding: 0 !important; width: 100% !important; }
           .print-only { display: block !important; width: 58mm !important; font-family: 'Courier New', Courier, monospace !important; font-size: 11px !important; color: black !important; margin: 0 auto !important; padding: 0 !important; }
           .print-logo { width: 40mm !important; max-width: 150px !important; margin: 0 auto 5px !important; display: block !important; filter: grayscale(100%) contrast(150%) !important; }
           .print-header { text-align: center; margin-bottom: 8px; }
           .print-divider { border-top: 1px dashed black; margin: 8px 0; }
           .print-item { display: flex; justify-content: space-between; margin-bottom: 4px; }
        }
      `}</style>

         {/* ✅ MULTI-BRANCH QUICK SWITCH MODAL */}
         {showBranchModal && (
            <div className="modal-overlay" onClick={() => setShowBranchModal(false)}>
               <div style={{ background: '#0a0a0a', border: '1px solid rgba(0,255,136,0.3)', borderRadius: '25px', width: '100%', maxWidth: '460px' }} onClick={e => e.stopPropagation()}>
                  <div style={{ padding: '22px 28px', borderBottom: '1px solid #1a1a1a', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                     <div>
                        <h3 style={{ color: '#00ff88', margin: 0, fontSize: '18px', fontWeight: '900' }}>🏢 JARINGAN CABANG</h3>
                        <p style={{ margin: '3px 0 0', fontSize: '11px', color: '#555' }}>Multi-Branch Quick Switch</p>
                     </div>
                     <X onClick={() => setShowBranchModal(false)} style={{ cursor: 'pointer', color: '#555' }} size={22} />
                  </div>
                  <div style={{ padding: '20px 28px' }}>
                     <div style={{ background: '#111', border: '1px solid #00ff8833', borderRadius: '15px', padding: '15px', marginBottom: '15px' }}>
                        <p style={{ margin: '0 0 4px', fontSize: '10px', color: '#00ff88', fontWeight: '900', textTransform: 'uppercase' }}>📍 Cabang Aktif Sekarang</p>
                        <p style={{ margin: 0, fontSize: '16px', fontWeight: '900', color: 'white' }}>{data.settings?.studio_name || params.slug.toUpperCase()}</p>
                     </div>
                     {safeArray(data.settings?.branches).length === 0 ? (
                        <p style={{ color: '#444', fontSize: '13px', textAlign: 'center', padding: '20px 0' }}>Tidak ada cabang lain yang terdaftar. (Tambah di Admin {'>'} Settings)</p>
                     ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                           <p style={{ margin: '0 0 8px', fontSize: '10px', color: '#555', fontWeight: '900', textTransform: 'uppercase' }}>Pilih Cabang Lain:</p>
                           {safeArray(data.settings?.branches).map((b, idx) => {
                              const navigateBranchModal = () => {
                                 const rawUrl = (b.url || b.link || '').trim();
                                 if (!rawUrl) return;
                                 let slug = rawUrl;
                                 try {
                                    const normalized = rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`;
                                    const urlObj = new URL(normalized);
                                    const pathParts = urlObj.pathname.replace(/^\//, '').split('/').filter(Boolean);
                                    slug = pathParts.find(p => p !== 'cashier') || pathParts[pathParts.length - 1] || rawUrl;
                                 } catch (e) {
                                    slug = rawUrl.replace(/\/cashier$/, '').replace(/^\//, '');
                                 }
                                 window.location.href = `/${slug}/cashier`;
                              };
                              return (
                                 <button key={idx} onClick={navigateBranchModal} style={{ background: '#111', border: '1px solid #1a1a1a', borderRadius: '15px', padding: '16px 20px', color: 'white', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', transition: '0.2s', textAlign: 'left' }}>
                                    <div>
                                       <span style={{ fontSize: '14px', fontWeight: '900', display: 'block' }}>{b.name || b.studio_name}</span>
                                       <span style={{ fontSize: '10px', color: '#555', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block', maxWidth: '300px' }}>{b.url || b.link}</span>
                                    </div>
                                    <span style={{ color: '#00ff88', fontSize: '18px' }}>→</span>
                                 </button>
                              );
                           })}
                        </div>
                     )}
                  </div>
               </div>
            </div>
         )}

         {/* ✅ STUDIO SETTING (MINI ADMIN PANEL) */}
         {showStudioSettingModal && (
            <div className="modal-overlay" onClick={() => setShowStudioSettingModal(false)}>
               <div style={{ background: '#0a0a0a', border: '1px solid rgba(255,165,0,0.3)', borderRadius: '25px', width: '100%', maxWidth: '420px' }} onClick={e => e.stopPropagation()}>
                  <div style={{ padding: '22px 28px', borderBottom: '1px solid #1a1a1a', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                     <div>
                        <h3 style={{ color: '#ffa500', margin: 0, fontSize: '18px', fontWeight: '900' }}>⚙️ STUDIO SETTING</h3>
                        <p style={{ margin: '3px 0 0', fontSize: '11px', color: '#555' }}>Pengaturan Operasional Kasir</p>
                     </div>
                     <X onClick={() => setShowStudioSettingModal(false)} style={{ cursor: 'pointer', color: '#555' }} size={22} />
                  </div>
                  <div style={{ padding: '25px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
                     <button onClick={() => { setShowStudioSettingModal(false); setShowCashierOpnameListModal(true); }} style={{ background: '#111', border: '1px solid #ffa50033', padding: '20px', borderRadius: '15px', display: 'flex', alignItems: 'center', gap: '15px', cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s' }}>
                        <div style={{ background: 'rgba(255,165,0,0.1)', padding: '12px', borderRadius: '12px', color: '#ffa500' }}>
                           <BoxIcon size={24} />
                        </div>
                        <div>
                           <span style={{ display: 'block', fontSize: '15px', fontWeight: '900', color: 'white', marginBottom: '4px' }}>📦 OPNAME STOK (PRODUK)</span>
                           <span style={{ display: 'block', fontSize: '11px', color: '#777' }}>Penyesuaian stok produk & riwayat audit barang masuk/keluar.</span>
                        </div>
                     </button>

                     <button onClick={() => { setShowStudioSettingModal(false); setShowAddServiceModal(true); }} style={{ background: '#111', border: '1px solid rgba(255,215,0,0.3)', padding: '20px', borderRadius: '15px', display: 'flex', alignItems: 'center', gap: '15px', cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s' }}>
                        <div style={{ background: 'rgba(255,215,0,0.1)', padding: '12px', borderRadius: '12px', color: '#00ff88' }}>
                           <Scissors size={24} />
                        </div>
                        <div>
                           <span style={{ display: 'block', fontSize: '15px', fontWeight: '900', color: 'white', marginBottom: '4px' }}>✂️ MANAGE SERVICES</span>
                           <span style={{ display: 'block', fontSize: '11px', color: '#777' }}>Tambah layanan baru, edit durasi & harga khusus per kapster.</span>
                        </div>
                     </button>
                  </div>
               </div>
            </div>
         )}

         {/* ✅ OPNAME STOK KASIR MODAL */}
         {showCashierOpnameListModal && (
            <div className="modal-overlay" onClick={() => { setShowCashierOpnameListModal(false); setOpnameTarget(null); }}>
               <div style={{ background: '#0a0a0a', border: '1px solid rgba(255,165,0,0.35)', borderRadius: '25px', width: '100%', maxWidth: '520px', maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
                  <div style={{ padding: '22px 28px', borderBottom: '1px solid #1a1a1a', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, background: '#0a0a0a', borderRadius: '25px 25px 0 0', zIndex: 1 }}>
                     <div>
                        <h3 style={{ color: '#ffa500', margin: 0, fontSize: '18px', fontWeight: '900' }}>📦 OPNAME STOK</h3>
                        <p style={{ margin: '3px 0 0', fontSize: '11px', color: '#555' }}>Penyesuaian stok langsung dari kasir</p>
                     </div>
                     <X onClick={() => { setShowCashierOpnameListModal(false); setOpnameTarget(null); }} style={{ cursor: 'pointer', color: '#555' }} size={22} />
                  </div>
                  <div style={{ padding: '20px 28px' }}>
                     {!opnameTarget ? (
                        <>
                           <p style={{ margin: '0 0 12px', fontSize: '11px', color: '#555', fontWeight: '900', textTransform: 'uppercase' }}>Pilih Produk untuk Disesuaikan:</p>
                           <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                              {data.products.map(p => (
                                 <button key={p.id} onClick={() => { setOpnameTarget(p); setOpnameForm({ adjustmentQty: '', reasonCode: 'RESTOCK', notes: '' }); }} style={{ background: '#111', border: '1px solid #222', borderRadius: '12px', padding: '14px 18px', color: 'white', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', textAlign: 'left' }}>
                                    <div>
                                       <span style={{ fontSize: '13px', fontWeight: '900', display: 'block' }}>{p.name}</span>
                                       <span style={{ fontSize: '10px', color: '#555' }}>Stok: {p.stock_qty ?? '-'} unit</span>
                                    </div>
                                    <span style={{ color: '#ffa500', fontSize: '16px' }}>→</span>
                                 </button>
                              ))}
                              {data.products.length === 0 && <p style={{ color: '#444', textAlign: 'center', padding: '20px 0', fontSize: '12px' }}>Belum ada produk.</p>}
                           </div>
                        </>
                     ) : (
                        <>
                           <button onClick={() => setOpnameTarget(null)} style={{ background: 'none', border: 'none', color: '#ffa500', cursor: 'pointer', marginBottom: '15px', padding: 0, fontSize: '12px', fontWeight: '900', display: 'flex', alignItems: 'center', gap: '6px' }}>← Kembali ke Daftar Produk</button>
                           <div style={{ background: '#111', border: '1px solid #ffa50033', borderRadius: '15px', padding: '16px', marginBottom: '18px' }}>
                              <p style={{ margin: '0 0 4px', fontSize: '10px', color: '#555', textTransform: 'uppercase', fontWeight: '900' }}>Penyesuaian stok untuk: {opnameTarget.name}</p>
                              <p style={{ margin: 0, fontSize: '24px', fontWeight: '900', color: '#ffa500' }}>{opnameTarget.stock_qty ?? 0} <span style={{ fontSize: '12px', color: '#555' }}>unit saat ini</span></p>
                           </div>
                           <div style={{ marginBottom: '14px' }}>
                              <label style={{ display: 'block', fontSize: '10px', color: '#555', fontWeight: '900', marginBottom: '8px', textTransform: 'uppercase' }}>Alasan / Kategori *</label>
                              <select value={opnameForm.reasonCode} onChange={e => setOpnameForm({ ...opnameForm, reasonCode: e.target.value })} style={{ width: '100%', background: '#000', border: '1px solid #333', borderRadius: '10px', padding: '12px', color: 'white', outline: 'none', fontSize: '13px', fontWeight: 'bold' }}>
                                 <option value="RESTOCK">📥 Restock (Barang Masuk)</option>
                                 <option value="DAMAGED">🔴 Barang Rusak / Expired</option>
                                 <option value="LOST">⚠️ Kehilangan / Selisih</option>
                                 <option value="ADJUSTMENT">🔧 Koreksi Manual</option>
                              </select>
                              <p style={{ margin: '5px 0 0', fontSize: '10px', color: opnameForm.reasonCode === 'RESTOCK' ? '#00ff88' : opnameForm.reasonCode === 'ADJUSTMENT' ? '#ffa500' : '#ff4444', fontWeight: '900' }}>
                                 {opnameForm.reasonCode === 'RESTOCK' 
                                    ? '➕ Stok akan DITAMBAH' 
                                    : opnameForm.reasonCode === 'ADJUSTMENT' 
                                       ? '🔧 Stok fisik riil akan disesuaikan' 
                                       : '➖ Stok akan DIKURANGI'}
                              </p>
                           </div>
                           <div style={{ marginBottom: '14px' }}>
                              <label style={{ display: 'block', fontSize: '10px', color: '#555', fontWeight: '900', marginBottom: '8px', textTransform: 'uppercase' }}>
                                 {opnameForm.reasonCode === 'ADJUSTMENT' ? 'Stok Akhir Riil (Hasil Perhitungan Fisik) *' : 'Jumlah Penyesuaian (Qty) *'}
                              </label>
                              <input type="number" value={opnameForm.adjustmentQty} onChange={e => setOpnameForm({ ...opnameForm, adjustmentQty: e.target.value })} placeholder={opnameForm.reasonCode === 'ADJUSTMENT' ? "Masukkan jumlah stok fisik riil saat ini" : "Berapa banyak?"} style={{ width: '100%', background: '#000', border: '1px solid #333', borderRadius: '10px', padding: '12px', color: 'white', outline: 'none', fontSize: '16px', fontWeight: '900', boxSizing: 'border-box' }} />
                           </div>
                           <div style={{ marginBottom: '18px' }}>
                              <label style={{ display: 'block', fontSize: '10px', color: '#555', fontWeight: '900', marginBottom: '8px', textTransform: 'uppercase' }}>Catatan Detail *</label>
                              <textarea rows={2} value={opnameForm.notes} onChange={e => setOpnameForm({ ...opnameForm, notes: e.target.value })} placeholder="Contoh: Restock dari supplier tanggal hari ini..." style={{ width: '100%', background: '#000', border: '1px solid #333', borderRadius: '10px', padding: '12px', color: 'white', outline: 'none', fontSize: '13px', resize: 'none', boxSizing: 'border-box' }} />
                           </div>
                           <button disabled={isSavingCashierOpname} onClick={async () => {
                              const qty = parseInt(opnameForm.adjustmentQty);
                              if (isNaN(qty)) return alert('Masukkan jumlah qty yang valid!');
                              if (opnameForm.reasonCode === 'ADJUSTMENT') {
                                 if (qty < 0) return alert('Stok fisik tidak bisa kurang dari 0!');
                              } else {
                                 if (qty <= 0) return alert('Masukkan jumlah qty yang valid (lebih dari 0)!');
                              }
                              if (!opnameForm.notes.trim()) return alert('Catatan detail wajib diisi untuk audit!');
                              
                              const currentStock = opnameTarget.stock_qty || 0;
                              let finalQty = 0;
                              let newStock = 0;
                              
                              if (opnameForm.reasonCode === 'RESTOCK') {
                                 finalQty = Math.abs(qty);
                                 newStock = currentStock + finalQty;
                              } else if (opnameForm.reasonCode === 'ADJUSTMENT') {
                                 newStock = qty;
                                 finalQty = newStock - currentStock;
                              } else {
                                 // DAMAGED or LOST
                                 finalQty = -Math.abs(qty);
                                 newStock = currentStock + finalQty;
                              }
                              
                              if (newStock < 0) return alert(`[DITOLAK] Stok tidak bisa negatif! Stok saat ini: ${currentStock}`);
                              setIsSavingCashierOpname(true);
                              try {
                                 const nowIso = new Date().toISOString();
                                 // ✅ BUG FIX: Simpan referensi sebelum di-null agar alert tidak error
                                 const _opnameName = opnameTarget.name;
                                 const _opnameId = opnameTarget.id;
                                 await supabase.from('products_store').update({ stock_qty: newStock, last_opname_at: nowIso }).eq('id', _opnameId);
                                 await supabase.from('inventory_audit_logs').insert([{ business_slug: params.slug, item_type: 'PRODUCT', item_id: _opnameId, item_name: _opnameName, previous_stock: currentStock, new_stock: newStock, adjustment_qty: finalQty, reason_code: opnameForm.reasonCode, notes: opnameForm.notes, reported_by: 'CASHIER' }]);
                                 await loadAll();
                                 setOpnameTarget(null);
                                 setShowCashierOpnameListModal(false);
                                 alert(`✅ Opname berhasil!\n${_opnameName}: ${currentStock} → ${newStock} (${finalQty > 0 ? '+' : ''}${finalQty})`);
                              } catch (err) { alert('❌ Gagal opname: ' + err.message); } finally { setIsSavingCashierOpname(false); }
                           }} style={{ width: '100%', padding: '16px', background: isSavingCashierOpname ? '#333' : 'linear-gradient(135deg, #ffa500, #ff6600)', color: 'black', border: 'none', borderRadius: '12px', fontWeight: '900', fontSize: '14px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                              {isSavingCashierOpname ? <><Loader2 className="animate-spin" size={18} /> MENYIMPAN...</> : <>💾 SIMPAN OPNAME & CATAT LOG</>}
                           </button>
                        </>
                     )}
                  </div>
               </div>
            </div>
         )}

         {liveNotification && (
            <div className="no-print" style={{ position: 'fixed', top: 20, left: '50%', transform: 'translateX(-50%)', background: '#00ff88', color: 'black', padding: '15px 30px', borderRadius: '30px', zIndex: 9999, fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '10px', boxShadow: '0 10px 30px rgba(0,255,136,0.3)', animation: 'slideDown 0.5s ease' }}>
               <BellRing size={20} /> {liveNotification}
            </div>
         )}

         {/* STRUK CETAK THERMAL */}
         <div className="print-only" style={{ display: 'none' }}>
            {receiptData && (
               <>
                  <div className="print-header">
                     {data.prefs?.studio_logo_url && <img src={data.prefs.studio_logo_url} className="print-logo" />}
                     <h2 style={{ margin: '5px 0 2px', fontSize: '14px', fontWeight: '900', textTransform: 'uppercase' }}>{(data.settings?.studio_name || 'STUDIO')}</h2>
                     {data.settings?.address_detail && <p style={{ margin: '0 0 2px', fontSize: '10px' }}>{data.settings.address_detail}</p>}
                     <div className="print-divider"></div>
                     {receiptData.isReprint && <p style={{ margin: '2px 0', textAlign: 'center', fontWeight: 'bold', border: '1px solid black', padding: '2px' }}>* REPRINT COPY *</p>}
                     <p style={{ margin: '2px 0', fontSize: '10px', textAlign: 'left', fontWeight: 'bold' }}>ANTREAN / TRX KE: {receiptData.queueNo}</p>
                     <p style={{ margin: '2px 0', fontSize: '10px', textAlign: 'left' }}>Order: {receiptData.orderType}</p>
                     <p style={{ margin: '2px 0', fontSize: '10px', textAlign: 'left' }}>Inv  : {receiptData.invoiceId}</p>
                     <p style={{ margin: '2px 0', fontSize: '10px', textAlign: 'left' }}>Date : {receiptData.date}</p>
                     <p style={{ margin: '2px 0', fontSize: '10px', textAlign: 'left' }}>Cust : {receiptData.customer}</p>
                  </div>

                  <div className="print-divider"></div>

                  <div style={{ marginBottom: '5px' }}>
                     {receiptData.items.map((item, idx) => {
                        const priceToUse = item.finalPrice !== undefined ? item.finalPrice : item.price;
                        const hasDiscount = item.discountPct > 0;
                        return (
                           <div key={idx} style={{ marginBottom: '6px' }}>
                              <div style={{ fontWeight: 'bold' }}>{item.name.toUpperCase()}</div>
                              {item.kapster_name && <div style={{ fontSize: '10px' }}>[Kap: {item.kapster_name.toUpperCase()}]</div>}
                              {hasDiscount && (
                                 <div style={{ fontSize: '10px', color: '#555', fontStyle: 'italic' }}>
                                    Disc -{item.discountPct}% ({item.discountType || 'STUDIO'})
                                    {item.discountNote ? ` - ${item.discountNote}` : ''}
                                 </div>
                              )}
                              {/* ✅ BASE PRICE if there are addons */}
                              {(item.addons || []).length > 0 && (
                                 <div style={{ display: 'flex', justifyContent: 'space-between', paddingLeft: '8px', color: '#555', fontSize: '10px' }}>
                                    <span>  Harga Menu:</span>
                                    <span>Rp {((item.basePrice || item.price || 0) * (item.qty || 1)).toLocaleString('id-ID')}</span>
                                 </div>
                              )}
                              {/* ✅ ADD-ONS per item */}
                              {(item.addons || []).map((addon, ai) => (
                                 <div key={ai} style={{ display: 'flex', justifyContent: 'space-between', paddingLeft: '8px', color: '#555', fontSize: '10px' }}>
                                    <span>  + {addon.name}</span>
                                    <span>Rp {((addon.price || 0) * (item.qty || 1)).toLocaleString('id-ID')}</span>
                                 </div>
                              ))}
                              {(item.addons || []).length > 0 && (
                                 <div style={{ display: 'flex', justifyContent: 'space-between', paddingLeft: '8px', fontStyle: 'italic', fontSize: '9px', color: '#555' }}>
                                    <span>  Subtotal item:</span>
                                    <span>Rp {((item.finalPrice || item.price || 0) * (item.qty || 1)).toLocaleString('id-ID')}</span>
                                 </div>
                              )}
                              {item.notes && <div style={{ paddingLeft: '8px', color: '#555', fontStyle: 'italic', fontSize: '10px' }}>  Catatan: {item.notes}</div>}
                              <div className="print-item">
                                 <span>
                                    {item.qty} x {priceToUse.toLocaleString()}
                                    {hasDiscount && (
                                       <span style={{ fontSize: '9px', textDecoration: 'line-through', color: '#666', marginLeft: '5px' }}>
                                          {item.price.toLocaleString()}
                                       </span>
                                    )}
                                 </span>
                                 <span>{(item.qty * priceToUse).toLocaleString()}</span>
                              </div>
                           </div>
                        );
                     })}
                  </div>

                  <div className="print-divider"></div>

                  {receiptData.customDiscount > 0 && (
                     <>
                        <div className="print-item">
                           <span>SUBTOTAL:</span>
                           <span>Rp {(receiptData.subTotal || 0).toLocaleString()}</span>
                        </div>
                        <div className="print-item">
                           <span>DISCOUNT GLOBAL:</span>
                           <span>-Rp {receiptData.customDiscount.toLocaleString()}</span>
                        </div>
                        <div className="print-divider"></div>
                     </>
                  )}

                  <div className="print-item" style={{ fontWeight: 'bold', fontSize: '12px' }}><span>TOTAL DUE:</span><span>Rp {(receiptData.total || 0).toLocaleString()}</span></div>
                  <div className="print-item"><span>PAID BY:</span><span>{receiptData.method}</span></div>

                  {receiptData.method === 'CASH' && (
                     <>
                        <div className="print-item"><span>CASH:</span><span>Rp {parseInt(receiptData.cash || 0).toLocaleString()}</span></div>
                        <div className="print-item"><span>CHANGE:</span><span>Rp {(receiptData.change || 0).toLocaleString()}</span></div>
                     </>
                  )}

                  {receiptData.method === 'SALDO MEMBER' && (
                     <>
                        <div className="print-item"><span>SALDO AWAL:</span><span>Rp {((receiptData.memberBalanceBefore !== null && receiptData.memberBalanceBefore !== undefined) ? receiptData.memberBalanceBefore : ((receiptData.member?.currentBalance || 0) + receiptData.total)).toLocaleString()}</span></div>
                        <div className="print-item"><span>DEBET SALDO:</span><span>-Rp {(receiptData.total || 0).toLocaleString()}</span></div>
                        <div className="print-item"><span>SISA SALDO:</span><span>Rp {((receiptData.memberBalanceAfter !== null && receiptData.memberBalanceAfter !== undefined) ? receiptData.memberBalanceAfter : (receiptData.member?.currentBalance || 0)).toLocaleString()}</span></div>
                     </>
                  )}

                  {receiptData.method !== 'CASH' && receiptData.method !== 'SALDO MEMBER' && (
                     <>
                        <div className="print-item"><span>AMOUNT PAID:</span><span>Rp {(receiptData.cash || receiptData.total || 0).toLocaleString()}</span></div>
                        <div className="print-item"><span>CHANGE:</span><span>Rp {(receiptData.change || 0).toLocaleString()}</span></div>
                     </>
                  )}

                  {receiptData.member && (
                     <>
                        <div className="print-divider"></div>
                        <div style={{ textAlign: 'center', fontSize: '10px', fontWeight: 'bold' }}>STUDIO REWARDS</div>
                        <p style={{ margin: '2px 0', fontSize: '10px', textAlign: 'left' }}>Member ID: {receiptData.member.id}</p>
                        <p style={{ margin: '2px 0', fontSize: '10px', textAlign: 'left' }}>Earned Stars: +{receiptData.member.earnedStars}</p>
                        <p style={{ margin: '2px 0', fontSize: '10px', textAlign: 'left' }}>Current Stars: {receiptData.member.currentStars}</p>
                        <p style={{ margin: '2px 0', fontSize: '10px', textAlign: 'left' }}>Current Balance: Rp {(receiptData.member.currentBalance || 0).toLocaleString()}</p>
                     </>
                  )}

                  <div className="print-divider"></div>

                  <div style={{ textAlign: 'center', marginTop: '15px', fontSize: '10px' }}>
                     {receiptData.notes && <p style={{ margin: '0 0 8px', whiteSpace: 'pre-line' }}>{receiptData.notes}</p>}
                     <p style={{ margin: '0' }}>Thank You For Coming!</p>
                     <p style={{ margin: '8px 0 0', fontStyle: 'italic', fontSize: '9px' }}>System Enterprise pos &copy;  by Flowraofficial</p>
                  </div>
               </>
            )}
         </div>

         <div className="no-print pos-main-wrapper" style={{ display: authStage === 'pos' ? 'flex' : 'none', flexDirection: 'column', height: '100vh', width: '100vw' }}>

            {/* TOP STATUS BAR */}
            <div className="pos-topbar" style={{ background: '#0a0a0a', padding: '10px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #222' }}>
               <div className="pos-topbar-left" style={{ fontSize: '12px', color: '#888', display: 'flex', alignItems: 'center' }}>
                  <button onClick={() => { setAuthStage('shift'); setCart([]); setActiveMember(null); }} style={{ background: 'transparent', border: '1px solid #555', color: 'white', padding: '5px 15px', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer', marginRight: '15px', display: 'flex', alignItems: 'center', gap: '5px' }}><ArrowLeft size={14} /> GANTI TIPE ORDER</button>
                  <b style={{ color: 'white' }}>{sessionStorage.getItem('fnbCashierActiveStaffName_' + params.slug) || 'Admin'}</b> | {currentTime.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })} - {currentTime.toLocaleTimeString('en-US', { hour12: true })}
               </div>
               <div className="pos-topbar-right" style={{ fontSize: '12px', color: '#888', display: 'flex', alignItems: 'center', gap: '15px' }}>
                  {/* ✅ STEP 6: OFFLINE STATUS BANNER */}
                  {!isOnline ? (
                     <span style={{ background: '#ff4444', color: 'white', padding: '4px 10px', borderRadius: '10px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <WifiOff size={14} /> OFFLINE MODE ({queueLength} Antrean)
                     </span>
                  ) : (
                     queueLength > 0 && <span style={{ color: '#ffaa00', display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 'bold' }}><Loader2 className="animate-spin" size={14} /> Syncing {queueLength}...</span>
                  )}
                  {isOnline && queueLength === 0 && (
                     <span style={{ color: '#00ff88', display: 'flex', alignItems: 'center', gap: '5px' }}><Wifi size={14} /> ONLINE</span>
                  )}

                  <span style={{ background: '#00ff88', color: 'black', padding: '2px 8px', borderRadius: '10px', fontWeight: 'bold' }}>{orderType}</span>
                  <button onClick={() => setShowQueueModal(true)} style={{ background: '#00ff88', color: 'black', border: 'none', padding: '5px 10px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}>📋 ANTRIAN</button>
                  <button onClick={() => setShowSettingsMenu(true)} style={{ background: 'transparent', color: 'white', border: '1px solid #555', padding: '5px 10px', borderRadius: '8px', cursor: 'pointer' }}><Menu size={16} /></button>
                  TERMINAL POS-01

               </div>
            </div>

            <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

               {/* KOLOM KIRI: CART / MEMBER AREA */}
               <div className="pos-col-left" style={{ width: '400px', background: '#f5f5f5', display: 'flex', flexDirection: 'column', borderRight: '1px solid #ccc' }}>

                  <div style={{ background: '#e0e0e0', padding: '15px', borderBottom: '1px solid #ccc' }}>
                     {activeMember ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                           {/* SBUX PHYSICAL CARD DESIGN */}
                           <div style={{ background: 'linear-gradient(135deg, #006241, #1e3932)', borderRadius: '15px', padding: '15px', color: 'white', position: 'relative', overflow: 'hidden', boxShadow: '0 8px 20px rgba(0,98,65,0.4)', border: '1px solid #00ff88' }}>
                              <Star size={100} color="rgba(255,255,255,0.05)" style={{ position: 'absolute', top: -20, right: -20 }} />

                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
                                 <div>
                                    <div style={{ fontSize: '10px', color: '#a2c4b8', fontWeight: 'bold', letterSpacing: '1px' }}>Saldo</div>
                                    <div style={{ fontSize: '20px', fontWeight: '900', color: '#00ff88' }}>Rp {(activeMember.balance || 0).toLocaleString()}</div>
                                 </div>
                                 <div style={{ background: 'rgba(0,0,0,0.3)', padding: '5px 10px', borderRadius: '15px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                    <Star size={12} color="#00ff88" />
                                    <span style={{ fontSize: '12px', fontWeight: 'bold', color: 'white' }}>{(activeMember.stars || 0)}</span>
                                 </div>
                              </div>

                              <div style={{ marginTop: '10px' }}>
                                 <div style={{ fontSize: '14px', fontFamily: 'monospace', letterSpacing: '2px', color: '#d4e9e2', marginBottom: '5px' }}>{activeMember.member_id}</div>
                                 <div style={{ fontSize: '14px', fontWeight: 'bold', textTransform: 'uppercase' }}>{activeMember.name || 'MEMBER'}</div>
                              </div>
                           </div>

                           {/* ACTION BUTTONS GRID */}
                           <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                              <button onClick={() => handleOmniAction("pos_member", () => setShowTopUpModal(true))} style={{ background: '#00ff88', color: 'black', border: 'none', padding: '12px', borderRadius: '8px', fontWeight: 'bold', fontSize: '11px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px', boxShadow: '0 4px 10px rgba(0,255,136,0.2)' }}><PlusCircle size={14} /> Activation / Top Up</button>
                              <button
                                 onClick={() => {
                                    setActiveMember(null);
                                    setMemberSearch('');
                                    setIsBarcodeScanMode(false);
                                    setForm(prev => ({ ...prev, name: '', wa: '' }));
                                    setTimeout(() => scanInputRef.current?.focus(), 100);
                                 }}
                                 style={{ background: '#cc0000', color: 'white', border: 'none', padding: '12px', borderRadius: '8px', fontWeight: 'bold', fontSize: '11px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px', boxShadow: '0 4px 10px rgba(204,0,0,0.2)' }}
                              >
                                 <X size={14} /> Clear Card
                              </button>
                           </div>

                           {/* LOW BALANCE WARNING */}
                           {(activeMember.balance || 0) < totalBelanja && (
                              <div style={{ background: 'rgba(255,0,0,0.05)', border: '1px dashed #ff4444', padding: '10px', borderRadius: '8px', color: '#cc0000', fontSize: '10px', textAlign: 'center', lineHeight: '1.4' }}>
                                 Saldo member <b>tidak mencukupi</b> untuk membayar total tagihan saat ini. Silahkan <b>Top Up</b>.
                              </div>
                           )}

                           {/* INLINE REDEEM REWARD CATALOG */}
                           <div style={{ marginTop: '10px', background: '#f9f9f9', borderRadius: '10px', border: '1px solid #ddd', overflow: 'hidden' }}>
                              <div style={{ background: '#333', padding: '10px', textAlign: 'center', color: 'white', fontSize: '11px', fontWeight: 'bold', letterSpacing: '1px' }}>REDEEM REWARD</div>
                              <div style={{ maxHeight: '200px', overflowY: 'auto', padding: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }} className="no-scrollbar">
                                 {!(data.settings?.reward_catalog || []).length ? (
                                    <p style={{ textAlign: 'center', color: '#888', fontSize: '10px', margin: '10px 0' }}>Tidak ada reward tersedia.</p>
                                 ) : (
                                    data.settings.reward_catalog.map(r => {
                                       const canRedeem = (activeMember.stars || 0) >= r.points;
                                       return (
                                          <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'white', padding: '10px', borderRadius: '8px', border: canRedeem ? '1px solid #00ff88' : '1px solid #eee', opacity: canRedeem ? 1 : 0.6, boxShadow: '0 2px 5px rgba(0,0,0,0.05)' }}>
                                             <div>
                                                <div style={{ fontSize: '11px', fontWeight: 'bold', color: '#333', marginBottom: '3px' }}>{r.name}</div>
                                                <div style={{ fontSize: '9px', color: '#888', display: 'flex', alignItems: 'center', gap: '3px' }}><Star size={8} color="#00ff88" /> {r.points} Poin Bintang</div>
                                             </div>
                                             <button disabled={!canRedeem || isProcessing} onClick={() => handleRedeemReward(r)} style={{ background: canRedeem ? '#00ff88' : '#eee', color: canRedeem ? 'black' : '#aaa', border: 'none', padding: '6px 12px', borderRadius: '6px', fontWeight: 'bold', fontSize: '9px', cursor: canRedeem ? 'pointer' : 'not-allowed' }}>Redeem</button>
                                          </div>
                                       )
                                    })
                                 )}
                              </div>
                           </div>
                        </div>
                     ) : (
                        <div>
                           {/* VISUAL INDICATOR BARCODE SCAN MODE */}
                           <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: isBarcodeScanMode ? '#00ff88' : '#888', boxShadow: isBarcodeScanMode ? '0 0 8px #00ff88' : 'none', flexShrink: 0, transition: '0.3s' }} />
                              <span style={{ fontSize: '9px', color: isBarcodeScanMode ? '#00ff88' : '#888', fontWeight: 'bold', letterSpacing: '0.5px', textTransform: 'uppercase', transition: '0.3s' }}>
                                 {isBarcodeScanMode ? 'Mode Scan Barcode Aktif' : 'Scan Barcode / Ketik ID Member'}
                              </span>
                           </div>
                           {/* INPUT + AUTO BARCODE DETECT */}
                           <div style={{ display: 'flex', gap: '5px', marginBottom: '8px' }}>
                              <input
                                 ref={scanInputRef}
                                 type="text"
                                 placeholder={isBarcodeScanMode ? 'Dekatkan scanner ke barcode...' : 'Scan Member ID / Nomor HP...'}
                                 value={memberSearch}
                                 onChange={e => {
                                    const val = e.target.value;
                                    setMemberSearch(val);
                                    if (val.length >= 12 && val.startsWith('MBR-')) {
                                       setIsBarcodeScanMode(true);
                                       searchMember(val);
                                    } else {
                                       setIsBarcodeScanMode(false);
                                    }
                                 }}
                                 onKeyDown={e => e.key === 'Enter' && searchMember()}
                                 style={{ flex: 1, padding: '12px 15px', border: `1px solid ${isBarcodeScanMode ? '#00ff88' : '#ccc'}`, borderRadius: '8px', outline: 'none', fontSize: '12px', background: isBarcodeScanMode ? 'rgba(0,255,136,0.05)' : 'white', transition: '0.3s', color: '#000' }}
                              />
                              <button onClick={() => searchMember()} style={{ background: '#222', color: 'white', border: 'none', padding: '0 15px', borderRadius: '8px', cursor: 'pointer' }}><Search size={16} /></button>
                           </div>

                           <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '5px', marginBottom: '8px' }}>
                              <button
                                 onClick={() => scanInputRef.current?.focus()}
                                 style={{ background: '#00ff88', color: 'black', border: 'none', padding: '10px', borderRadius: '8px', fontWeight: 'bold', fontSize: '10px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}
                              >
                                 <QrCode size={12} /> FOKUS FISIK
                              </button>

                              <button
                                 onClick={() => setShowCameraScanner(true)}
                                 style={{ background: '#00ccff', color: 'black', border: 'none', padding: '10px', borderRadius: '8px', fontWeight: 'bold', fontSize: '10px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}
                              >
                                 📷 VIA KAMERA
                              </button>

                              {!hiddenMenus.includes("pos_member") && (
                                 <button
                                    onClick={() => handleOmniAction("pos_member", () => setShowRegisterMemberModal(true))}
                                    style={{ background: 'linear-gradient(135deg, #111, #222)', color: '#00ff88', border: '1px solid rgba(255,215,0,0.5)', padding: '10px', borderRadius: '8px', fontWeight: '900', fontSize: '10px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}
                                 >
                                    <UserPlus size={12} /> MEMBER BARU
                                 </button>
                              )}
                           </div>
                        </div>
                     )}
                  </div>

                  <div style={{ flex: 1, overflowY: 'auto', padding: '15px' }} className="no-scrollbar">
                     <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #ccc', paddingBottom: '5px', marginBottom: '15px', fontSize: '12px', fontWeight: 'bold', color: '#555' }}>
                        <span>Menu / Item List ({cart.length})</span>
                        <button onClick={clearCart} style={{ background: 'red', color: 'white', border: 'none', padding: '3px 10px', borderRadius: '5px', fontSize: '10px', cursor: 'pointer' }}>Clear All</button>
                     </div>

                     {cart.map((item) => {
                        const disc = itemDiscounts[item.cartId];
                        const hasDiscount = disc?.pct > 0;
                        const discountedPrice = item.price * (1 - (disc?.pct || 0) / 100);
                        return (
                           <div key={item.cartId} style={{ display: 'flex', flexDirection: 'column', marginBottom: '15px', borderBottom: '1px dashed #ddd', paddingBottom: '15px' }}>
                              <div style={{ display: 'flex', width: '100%' }}>
                                 <div style={{ width: '35px', fontWeight: '900', color: '#000', fontSize: '16px' }}>{item.qty}</div>
                                 <div style={{ flex: 1 }}>
                                    <div
                                       onClick={() => {
                                          if (item.type === 'product') {
                                             setOpenCustomizeRow(openCustomizeRow === item.cartId ? null : item.cartId);
                                          }
                                       }}
                                       style={{
                                          cursor: item.type === 'product' ? 'pointer' : 'default',
                                          padding: '4px',
                                          borderRadius: '6px',
                                          transition: 'background 0.2s',
                                          userSelect: 'none'
                                       }}
                                       onMouseEnter={(e) => {
                                          if (item.type === 'product') {
                                             e.currentTarget.style.background = '#f5f5f5';
                                          }
                                       }}
                                       onMouseLeave={(e) => {
                                          e.currentTarget.style.background = 'transparent';
                                       }}
                                    >
                                       <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#000', lineHeight: '1.2', display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
                                          {(item.name || 'Item').toUpperCase()}
                                          {hasDiscount && (
                                             <span style={{ background: disc.type === 'PROMO' ? '#d32f2f' : '#1a5276', color: 'white', fontSize: '9px', padding: '2px 6px', borderRadius: '4px', fontWeight: 'bold', marginLeft: '6px' }}>
                                                -{disc.pct}% ({disc.type})
                                             </span>
                                          )}
                                       </div>
                                       {item.kapster_name && <div style={{ fontSize: '11px', color: '#666', marginTop: '4px' }}>{(item.kapster_name || '').toUpperCase()}</div>}
                                       {(item.addons || []).map((addon, ai) => (
                                          <div
                                             key={addon.id || ai}
                                             onClick={(e) => e.stopPropagation()}
                                             style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                                color: '#555',
                                                fontSize: '11px',
                                                marginTop: '4px',
                                                paddingLeft: '8px',
                                                background: '#eaeaea',
                                                borderRadius: '4px',
                                                padding: '2px 6px',
                                                maxWidth: 'fit-content',
                                                boxSizing: 'border-box'
                                             }}
                                          >
                                             <span>+ {addon.name} (+Rp {addon.price.toLocaleString()})</span>
                                             <span
                                                onClick={(e) => {
                                                   e.stopPropagation();
                                                   toggleAddonInCartItem(item.cartId, addon);
                                                }}
                                                style={{
                                                   color: '#ff4444',
                                                   fontWeight: 'bold',
                                                   cursor: 'pointer',
                                                   padding: '0 4px',
                                                   marginLeft: '8px',
                                                   fontSize: '12px',
                                                   display: 'inline-flex',
                                                   alignItems: 'center',
                                                   justifyContent: 'center'
                                                }}
                                                title="Hapus Add-on"
                                             >
                                                ✕
                                             </span>
                                          </div>
                                       ))}
                                       {item.notes ? (
                                          <div style={{ color: '#b86200', fontSize: '11px', fontStyle: 'italic', marginTop: '2px', paddingLeft: '8px' }}>
                                             📝 Catatan: {item.notes}
                                          </div>
                                       ) : (
                                          item.type === 'product' && (
                                             <div style={{ color: '#999', fontSize: '11px', fontStyle: 'italic', marginTop: '2px', paddingLeft: '8px' }}>
                                                (Klik untuk tambah keterangan/add-on)
                                             </div>
                                          )
                                       )}
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '8px' }}>
                                       {item.type !== 'service' && (
                                          <div style={{ display: 'flex', border: '1px solid #aaa', borderRadius: '6px', overflow: 'hidden' }}>
                                             <button onClick={() => updateQty(item.cartId, -1)} style={{ background: '#fff', border: 'none', padding: '4px 12px', borderRight: '1px solid #aaa', cursor: 'pointer', fontWeight: 'bold' }}>-</button>
                                             <button onClick={() => updateQty(item.cartId, 1)} style={{ background: '#fff', border: 'none', padding: '4px 12px', cursor: 'pointer', fontWeight: 'bold' }}>+</button>
                                          </div>
                                       )}
                                       <button onClick={() => removeCartItem(item.cartId)} style={{ background: 'transparent', border: 'none', color: 'red', fontSize: '12px', cursor: 'pointer', fontWeight: 'bold' }}>Remove</button>
                                       <button onClick={() => setOpenDiscountRow(openDiscountRow === item.cartId ? null : item.cartId)} style={{ background: 'transparent', border: 'none', color: '#006241', fontSize: '12px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '3px' }}>🏷️ Diskon</button>
                                    </div>
                                 </div>
                                 <div style={{ textAlign: 'right', fontWeight: '900', color: '#000', fontSize: '14px' }}>
                                    {hasDiscount ? (
                                       <>
                                          <div style={{ textDecoration: 'line-through', color: '#888', fontSize: '11px', fontWeight: 'normal' }}>
                                             {(item.qty * item.price).toLocaleString()}
                                          </div>
                                          <div style={{ color: '#d32f2f' }}>
                                             {(item.qty * discountedPrice).toLocaleString()}
                                          </div>
                                       </>
                                    ) : (
                                       (item.qty * (item.price || 0)).toLocaleString()
                                    )}
                                 </div>
                              </div>

                              {/* MINI-PANEL KUSTOMISASI DETAIL ITEM (ADD-ONS & CATATAN) */}
                              {openCustomizeRow === item.cartId && item.type === 'product' && (
                                 <div style={{ background: '#fff', border: '1px solid #ccc', borderRadius: '8px', padding: '12px', marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '12px', boxShadow: '0 2px 5px rgba(0,0,0,0.1)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #eee', paddingBottom: '6px' }}>
                                       <span style={{ fontSize: '11px', fontWeight: 'bold', color: '#333' }}>⚙️ KUSTOMISASI MENU</span>
                                       <button
                                          onClick={() => setOpenCustomizeRow(null)}
                                          style={{ background: '#006241', color: 'white', border: 'none', borderRadius: '4px', padding: '2px 8px', fontSize: '10px', cursor: 'pointer', fontWeight: 'bold' }}
                                       >
                                          Selesai
                                       </button>
                                    </div>

                                    {/* Pilih Add-on */}
                                    {data.addons && data.addons.length > 0 && (
                                       <div>
                                          <label style={{ fontSize: '10px', fontWeight: 'bold', color: '#666', display: 'block', marginBottom: '6px' }}>PILIH ADD-ON:</label>
                                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                                             {data.addons.map(add => {
                                                const isSelected = (item.addons || []).some(a => a.id === add.id);
                                                return (
                                                   <button
                                                      key={add.id}
                                                      onClick={() => toggleAddonInCartItem(item.cartId, add)}
                                                      style={{
                                                         background: isSelected ? '#e6f4ea' : '#f8f9fa',
                                                         border: isSelected ? '1px solid #137333' : '1px solid #ccc',
                                                         color: isSelected ? '#137333' : '#333',
                                                         padding: '6px 10px',
                                                         borderRadius: '6px',
                                                         fontSize: '11px',
                                                         fontWeight: isSelected ? 'bold' : 'normal',
                                                         cursor: 'pointer',
                                                         display: 'flex',
                                                         alignItems: 'center',
                                                         gap: '4px',
                                                         transition: 'all 0.1s'
                                                      }}
                                                   >
                                                      {isSelected && <span style={{ color: '#137333', fontWeight: 'bold' }}>✓</span>}
                                                      <span>{add.name} (+{add.price.toLocaleString()})</span>
                                                   </button>
                                                );
                                             })}
                                          </div>
                                       </div>
                                    )}

                                    {/* Keterangan / Catatan */}
                                    <div>
                                       <label style={{ fontSize: '10px', fontWeight: 'bold', color: '#666', display: 'block', marginBottom: '6px' }}>✍️ KETERANGAN / CATATAN:</label>
                                       <input
                                          type="text"
                                          placeholder="Ketik keterangan custom di sini..."
                                          value={item.notes || ''}
                                          onChange={(e) => updateNoteInCartItem(item.cartId, e.target.value)}
                                          style={{
                                             width: '100%',
                                             padding: '8px 12px',
                                             border: '1px solid #ccc',
                                             borderRadius: '6px',
                                             fontSize: '12px',
                                             boxSizing: 'border-box',
                                             color: '#000',
                                             marginBottom: '8px'
                                          }}
                                       />

                                       {/* Quick Notes */}
                                       <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                                          {quickNotes.map((noteOption) => {
                                             const isActive = (item.notes || '').split(',').map(n => n.trim()).includes(noteOption);
                                             return (
                                                <button
                                                   key={noteOption}
                                                   onClick={() => toggleNoteInCartItem(item.cartId, noteOption)}
                                                   style={{
                                                      background: isActive ? '#fef7e0' : '#f1f3f4',
                                                      border: isActive ? '1px solid #b06000' : '1px solid transparent',
                                                      color: isActive ? '#b06000' : '#5f6368',
                                                      padding: '4px 8px',
                                                      borderRadius: '12px',
                                                      fontSize: '10px',
                                                      fontWeight: isActive ? 'bold' : 'normal',
                                                      cursor: 'pointer'
                                                   }}
                                                >
                                                   {noteOption}
                                                </button>
                                             );
                                          })}

                                          <button
                                             onClick={addQuickNote}
                                             style={{
                                                background: '#e8f0fe',
                                                border: 'none',
                                                color: '#1a73e8',
                                                padding: '4px 8px',
                                                borderRadius: '12px',
                                                fontSize: '10px',
                                                fontWeight: 'bold',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '2px'
                                             }}
                                             title="Tambah Pilihan Cepat"
                                          >
                                             <span>+</span> Custom
                                          </button>
                                       </div>
                                    </div>
                                 </div>
                              )}

                              {/* MINI-PANEL DISKON PER ITEM — FnB Version */}
                              {openDiscountRow === item.cartId && (
                                 <div style={{ background: '#fff', border: '1px solid #ccc', borderRadius: '8px', padding: '10px', marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px', boxShadow: '0 2px 5px rgba(0,0,0,0.1)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                       <span style={{ fontSize: '11px', fontWeight: 'bold', color: '#333' }}>🏷️ PENGATURAN DISKON</span>
                                       {hasDiscount && (
                                          <button
                                             onClick={() => {
                                                const newDisc = { ...itemDiscounts };
                                                delete newDisc[item.cartId];
                                                setItemDiscounts(newDisc);
                                                setOpenDiscountRow(null);
                                             }}
                                             style={{ background: '#d32f2f', color: 'white', border: 'none', borderRadius: '4px', padding: '2px 6px', fontSize: '10px', cursor: 'pointer', fontWeight: 'bold' }}
                                          >
                                             Hapus Diskon
                                          </button>
                                       )}
                                    </div>

                                    <div style={{ display: 'flex', gap: '5px' }}>
                                       <div style={{ flex: 1 }}>
                                          <label style={{ fontSize: '9px', fontWeight: 'bold', color: '#666', display: 'block', marginBottom: '2px' }}>PERSEN (%)</label>
                                          <input
                                             type="number"
                                             min="0"
                                             max="100"
                                             placeholder="0"
                                             value={itemDiscounts[item.cartId]?.pct ?? ''}
                                             onChange={(e) => {
                                                const val = Math.min(100, Math.max(0, parseInt(e.target.value) || 0));
                                                setItemDiscounts({
                                                   ...itemDiscounts,
                                                   [item.cartId]: {
                                                      ...(itemDiscounts[item.cartId] || { type: 'PROMO', note: '' }),
                                                      pct: val
                                                   }
                                                });
                                             }}
                                             style={{ width: '100%', padding: '6px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '12px', boxSizing: 'border-box', color: '#000' }}
                                          />
                                       </div>
                                       <div style={{ flex: 1.5 }}>
                                          <label style={{ fontSize: '9px', fontWeight: 'bold', color: '#666', display: 'block', marginBottom: '2px' }}>KATEGORI DISKON</label>
                                          <select
                                             value={itemDiscounts[item.cartId]?.type || 'PROMO'}
                                             onChange={(e) => {
                                                setItemDiscounts({
                                                   ...itemDiscounts,
                                                   [item.cartId]: {
                                                      ...(itemDiscounts[item.cartId] || { pct: 0, note: '' }),
                                                      type: e.target.value
                                                   }
                                                });
                                             }}
                                             style={{ width: '100%', padding: '6px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '12px', boxSizing: 'border-box', background: 'white', color: '#000' }}
                                          >
                                             <option value="PROMO">PROMO (Diskon Promosi)</option>
                                             <option value="MANAJEMEN">MANAJEMEN (Keputusan Manajer)</option>
                                             <option value="MEMBER">MEMBER (Diskon Member)</option>
                                             <option value="VOUCHER">VOUCHER (Kode Voucher)</option>
                                          </select>
                                       </div>
                                    </div>

                                    <div>
                                       <label style={{ fontSize: '9px', fontWeight: 'bold', color: '#666', display: 'block', marginBottom: '2px' }}>CATATAN / NOTE</label>
                                       <input
                                          type="text"
                                          placeholder="Misal: Diskon Ultah, Promo Weekend, Kode: SAVE10"
                                          value={itemDiscounts[item.cartId]?.note || ''}
                                          onChange={(e) => {
                                             setItemDiscounts({
                                                ...itemDiscounts,
                                                [item.cartId]: {
                                                   ...(itemDiscounts[item.cartId] || { pct: 0, type: 'PROMO' }),
                                                   note: e.target.value
                                                }
                                             });
                                          }}
                                          style={{ width: '100%', padding: '6px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '12px', boxSizing: 'border-box', color: '#000' }}
                                       />
                                    </div>

                                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '5px', marginTop: '5px' }}>
                                       <button
                                          onClick={() => setOpenDiscountRow(null)}
                                          style={{ background: '#333', color: 'white', border: 'none', borderRadius: '4px', padding: '5px 10px', fontSize: '11px', cursor: 'pointer', fontWeight: 'bold' }}
                                       >
                                          Simpan / Tutup
                                       </button>
                                    </div>
                                 </div>
                              )}
                           </div>
                        );
                     })}
                  </div>

                  <div style={{ background: '#e0e0e0', padding: '20px', color: '#000', borderTop: '2px solid #ccc' }}>
                     {totalItemDiscount > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '5px', color: '#666' }}>
                           <span>Original Subtotal</span>
                           <span>Rp {subTotalOriginal.toLocaleString()}</span>
                        </div>
                     )}
                     {totalItemDiscount > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '5px', color: '#d32f2f', fontWeight: 'bold' }}>
                           <span>Total Diskon Item</span>
                           <span>-Rp {totalItemDiscount.toLocaleString()}</span>
                        </div>
                     )}
                     {parseInt(customDiscount) > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '5px', color: '#d32f2f', fontWeight: 'bold' }}>
                           <span>Diskon Global (Manual)</span>
                           <span>-Rp {parseInt(customDiscount).toLocaleString()}</span>
                        </div>
                     )}
                     {data.settings?.business_type === 'fnb' && autoPromos.globalDiscount > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '5px', color: '#d32f2f', fontWeight: 'bold' }}>
                           <span>Promo Volume (Otomatis)</span>
                           <span>-Rp {autoPromos.globalDiscount.toLocaleString()}</span>
                        </div>
                     )}
                     <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: '5px', fontWeight: 'bold', color: '#555' }}>
                        <span>Subtotal Akhir</span>
                        <span>Rp {Math.max(0, subTotal - globalDiscountAmt).toLocaleString()}</span>
                     </div>
                     {tipAmt > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '5px', color: '#006241', fontWeight: 'bold' }}>
                           <span>Tips Karyawan</span>
                           <span>+Rp {tipAmt.toLocaleString()}</span>
                        </div>
                     )}
                     <div style={{ borderTop: '2px dashed #888', margin: '10px 0' }}></div>
                     <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '24px', fontWeight: '900' }}><span>TOTAL DUE</span><span>Rp {totalBelanja.toLocaleString()}</span></div>
                  </div>
               </div>

               {/* KOLOM KANAN: MENU SELECTION GRID */}
               <div className="pos-col-right" style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#1a1a1a' }}>
                  {/* Header Title */}
                  <div style={{ padding: '18px 20px', background: '#000', borderBottom: '1px solid #222', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                     <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                        <h2 style={{ margin: 0, color: '#00ff88', fontSize: '16px', fontWeight: '900', letterSpacing: '0.5px' }}>🍽️ MENU MAKANAN & MINUMAN</h2>
                        {data.settings?.business_type === 'fnb' && (
                           <button
                              onClick={() => setShowPromoModal(true)}
                              style={{
                                 background: 'rgba(0,255,136,0.1)',
                                 color: '#00ff88',
                                 border: '1px solid rgba(0,255,136,0.4)',
                                 padding: '6px 12px',
                                 borderRadius: '8px',
                                 fontSize: '11px',
                                 fontWeight: 'bold',
                                 cursor: 'pointer',
                                 display: 'flex',
                                 alignItems: 'center',
                                 gap: '4px',
                                 transition: '0.3s'
                              }}
                           >
                              🏷️ Promo / Diskon
                              {autoPromos.logs.length > 0 && (
                                 <span style={{ background: '#ff4444', color: 'white', borderRadius: '50%', width: '15px', height: '15px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '8px' }}>
                                    {autoPromos.logs.length}
                                 </span>
                              )}
                           </button>
                        )}
                     </div>
                     <span style={{ fontSize: '11px', color: '#888', fontWeight: 'bold' }}>{filteredProducts.length} ITEM TERSEDIA</span>
                  </div>

                  {/* 🍽️ FnB Category Sub-Filter Bar — hanya tampil saat activeTab=products & business_type=fnb */}
                  {activeTab === 'products' && data.settings?.business_type === 'fnb' && (() => {
                     const fnbCats = Array.isArray(data.prefs?.fnb_product_categories) ? data.prefs.fnb_product_categories : [];
                     if (fnbCats.length === 0) return null;
                     return (
                        <div style={{ display: 'flex', overflowX: 'auto', gap: '6px', padding: '8px 12px', background: '#050a05', borderBottom: '1px solid #0a2a0a' }} className="no-scrollbar">
                           <button
                              onClick={() => setActiveFnbCategory(null)}
                              style={{ whiteSpace: 'nowrap', padding: '6px 14px', borderRadius: '20px', border: '1px solid ' + (activeFnbCategory === null ? '#00ff88' : '#222'), background: activeFnbCategory === null ? 'rgba(0,255,136,0.15)' : 'transparent', color: activeFnbCategory === null ? '#00ff88' : '#666', fontWeight: 'bold', cursor: 'pointer', fontSize: '11px' }}
                           >
                              🍽️ Semua
                           </button>
                           {fnbCats.map(cat => (
                              <button
                                 key={cat}
                                 onClick={() => setActiveFnbCategory(cat === activeFnbCategory ? null : cat)}
                                 style={{ whiteSpace: 'nowrap', padding: '6px 14px', borderRadius: '20px', border: '1px solid ' + (activeFnbCategory === cat ? '#00ff88' : '#222'), background: activeFnbCategory === cat ? 'rgba(0,255,136,0.15)' : 'transparent', color: activeFnbCategory === cat ? '#00ff88' : '#666', fontWeight: 'bold', cursor: 'pointer', fontSize: '11px' }}
                              >
                                 {cat}
                              </button>
                           ))}
                        </div>
                     );
                  })()}

                  <div style={{ flex: 1, padding: '20px', overflowY: 'auto' }} className="no-scrollbar">
                     {loading ? (<div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}><Loader2 className="animate-spin" size={40} color="#00ff88" /></div>) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '15px' }}>
                           {activeTab === 'services' && filteredServices.map(s => (
                              <div key={s.id} onClick={() => {
                                 if (!isFeatureActive('appointment', data.settings?.business_type)) {
                                    addToCartService(s, { id: 'SYSTEM', name: 'Kasir / Sistem' });
                                 } else {
                                    setKapsterModal(s);
                                 }
                              }} className="pos-btn-grid" style={{ background: '#111', border: '1px solid #444' }}>
                                 <span style={{ fontSize: '14px', fontWeight: 'bold', color: 'white', marginBottom: '10px', lineHeight: '1.2' }}>{(s.name || 'Unnamed Service').toUpperCase()}</span>
                                 <span style={{ fontSize: '12px', color: '#00ff88', fontWeight: 'bold' }}>{(s.price || 0).toLocaleString()}</span>
                              </div>
                           ))}
                           {activeTab === 'products' && filteredProducts.map(p => {
                              const finalP = (p.price || 0) - (((p.price || 0) * (p.discount_pct || 0)) / 100);
                              const stockQty = p.stock_qty;
                              const isOutOfStock = stockQty !== undefined && stockQty !== null && stockQty === 0;
                              const isLowStock = stockQty !== undefined && stockQty !== null && stockQty > 0 && stockQty <= 5;
                              const inCart = cart.filter(c => c.id === p.id && c.type === 'product').reduce((sum, c) => sum + c.qty, 0);
                              const isFullyInCart = stockQty !== undefined && stockQty !== null && inCart >= stockQty;
                              return (
                                 <div
                                    key={p.id}
                                    onClick={() => !isOutOfStock && addToCartItem(p, 'product')}
                                    className="pos-btn-grid"
                                    style={{
                                       background: isOutOfStock ? '#1a0a0a' : '#00704A',
                                       border: isOutOfStock ? '1px solid #550000' : isLowStock ? '1px solid #ffaa00' : 'none',
                                       opacity: isOutOfStock ? 0.55 : 1,
                                       cursor: isOutOfStock ? 'not-allowed' : 'pointer',
                                       position: 'relative',
                                       padding: 0,
                                       overflow: 'hidden',
                                       display: 'flex',
                                       flexDirection: 'column',
                                       height: '130px'
                                    }}
                                 >
                                    {/* Product Image */}
                                    {p.image_url ? (
                                       <div style={{ width: '100%', height: '65px', overflow: 'hidden', flexShrink: 0 }}>
                                          <img src={p.image_url} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                       </div>
                                    ) : (
                                       <div style={{ width: '100%', height: '65px', background: 'rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '26px', flexShrink: 0 }}>🍽️</div>
                                    )}
                                    {/* Text area */}
                                    <div style={{ flex: 1, padding: '6px 8px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                                       <span style={{ fontSize: '11px', fontWeight: 'bold', color: 'white', lineHeight: '1.2' }}>{(p.name || 'Unnamed').toUpperCase()}</span>
                                       <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                          <span style={{ fontSize: '11px', color: isOutOfStock ? '#ff6666' : 'white', fontWeight: 'bold' }}>{isOutOfStock ? 'HABIS' : finalP.toLocaleString()}</span>
                                          {stockQty !== undefined && stockQty !== null && (
                                             <span style={{ fontSize: '9px', background: isOutOfStock ? '#550000' : isLowStock ? '#7a5000' : 'rgba(0,0,0,0.35)', color: isOutOfStock ? '#ff4444' : isLowStock ? '#ffaa00' : '#aaffcc', padding: '1px 5px', borderRadius: '4px', fontWeight: 'bold' }}>
                                                {isOutOfStock ? '0' : stockQty} stk
                                             </span>
                                          )}
                                       </div>
                                    </div>
                                    {/* Badges */}
                                    {p.discount_pct > 0 && <span style={{ background: '#d32f2f', color: 'white', fontSize: '9px', padding: '2px 5px', borderRadius: '3px', position: 'absolute', top: 5, left: 5, fontWeight: 'bold' }}>-{p.discount_pct}%</span>}
                                    {isFullyInCart && !isOutOfStock && <span style={{ background: '#00704A', color: 'white', fontSize: '9px', padding: '2px 5px', borderRadius: '3px', position: 'absolute', top: 5, right: 5, fontWeight: 'bold', border: '1px solid #00ff88' }}>✓ CART</span>}
                                 </div>
                              )
                           })}
                           {activeTab === 'academy' && filteredAcademy.map(a => (
                              <div key={a.id} onClick={() => addToCartItem(a, 'academy')} className="pos-btn-grid" style={{ background: '#b85e00', border: 'none' }}>
                                 <span style={{ fontSize: '14px', fontWeight: 'bold', color: 'white', marginBottom: '10px', lineHeight: '1.2' }}>{(a.course_name || 'Unnamed Course').toUpperCase()}</span>
                                 <span style={{ fontSize: '12px', color: 'white', fontWeight: 'bold' }}>{(a.price || 0).toLocaleString()}</span>
                              </div>
                           ))}
                        </div>
                     )}
                  </div>

                  <div style={{ display: 'flex', background: '#000', padding: '15px', gap: '15px', borderTop: '1px solid #333' }}>
                     <div style={{ flex: 1, position: 'relative' }}>
                        <Search size={20} color="#aaa" style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)' }} />
                        <input type="text" placeholder="Search Menu/Item..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} style={{ width: '100%', padding: '20px 20px 20px 50px', background: '#222', border: '1px solid #333', color: 'white', borderRadius: '12px', outline: 'none', fontSize: '14px', boxSizing: 'border-box' }} />
                     </div>
                     <button onClick={() => setPaymentModal(true)} disabled={cart.length === 0} className="action-btn" style={{ background: cart.length > 0 ? '#00ff88' : '#333', color: cart.length > 0 ? 'black' : '#888', borderRadius: '12px', padding: '0 40px' }}><Banknote size={24} /> PAYMENT</button>
                  </div>
               </div>
            </div>

         </div> {/* END POS MAIN WRAPPER */}

         {/* MODAL: PROMO & DISKON (FNB ONLY) */}
         {showPromoModal && data.settings?.business_type === 'fnb' && (
            <div
               style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}
               onClick={() => setShowPromoModal(false)}
            >
               <div
                  style={{ margin: 'auto', background: '#0a0a0a', borderRadius: '20px', width: '100%', maxWidth: '700px', border: '1px solid rgba(0,255,136,0.3)', overflow: 'hidden', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}
                  onClick={e => e.stopPropagation()}
               >
                  {/* Header */}
                  <div style={{ background: 'linear-gradient(135deg, #001a0d, #003320)', padding: '20px 25px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(0,255,136,0.2)' }}>
                     <div>
                        <h2 style={{ margin: 0, color: '#00ff88', fontSize: '18px', fontWeight: '900', letterSpacing: '1px' }}>🏷️ PROMO & DISKON AKTIF</h2>
                        <p style={{ margin: '4px 0 0', color: '#888', fontSize: '12px' }}>Semua promo yang sedang berjalan hari ini</p>
                     </div>
                     <button
                        onClick={() => setShowPromoModal(false)}
                        style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid #444', color: 'white', width: '36px', height: '36px', borderRadius: '50%', cursor: 'pointer', fontSize: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                     >✕</button>
                  </div>

                  <div style={{ overflowY: 'auto', flex: 1 }} className="no-scrollbar">

                     {/* Applied promo logs summary */}
                     {autoPromos.logs.length > 0 && (
                        <div style={{ padding: '16px 20px', background: 'rgba(0,255,136,0.07)', borderBottom: '1px solid rgba(0,255,136,0.15)' }}>
                           <p style={{ margin: '0 0 10px', fontSize: '11px', fontWeight: 'bold', color: '#00ff88', textTransform: 'uppercase', letterSpacing: '1px' }}>✅ Promo Berlaku di Keranjang Ini</p>
                           {autoPromos.logs.map((log, i) => (
                              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px', background: 'rgba(0,255,136,0.1)', padding: '8px 12px', borderRadius: '8px', border: '1px solid rgba(0,255,136,0.2)' }}>
                                 <span style={{ fontSize: '16px' }}>🎉</span>
                                 <div>
                                    <p style={{ margin: 0, fontSize: '13px', fontWeight: 'bold', color: 'white' }}>{log.name}</p>
                                    <p style={{ margin: 0, fontSize: '11px', color: '#00ff88' }}>{log.desc}</p>
                                 </div>
                              </div>
                           ))}
                        </div>
                     )}

                     {/* All active discount rules */}
                     <div style={{ padding: '16px 20px' }}>
                        <p style={{ margin: '0 0 12px', fontSize: '11px', fontWeight: 'bold', color: '#888', textTransform: 'uppercase', letterSpacing: '1px' }}>Semua Aturan Promo Aktif Hari Ini</p>
                        {fnbDiscounts.length === 0 ? (
                           <div style={{ textAlign: 'center', padding: '30px', color: '#555' }}>
                              <p style={{ fontSize: '32px', margin: '0 0 8px' }}>📭</p>
                              <p style={{ margin: 0, fontSize: '13px' }}>Belum ada promo yang dikonfigurasi.</p>
                              <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#444' }}>Buat promo di halaman Admin → F&B DISCOUNT GROUP</p>
                           </div>
                        ) : (
                           fnbDiscounts.map(rule => {
                              const typeColors = { BUY_X_GET_Y: '#ff9900', PERCENTAGE: '#00aaff', VOLUME_THRESHOLD: '#cc44ff', CROSS_SELL: '#ff4488' };
                              const typeLabels = { BUY_X_GET_Y: 'BUY X GET Y', PERCENTAGE: 'DISKON %', VOLUME_THRESHOLD: 'VOLUME', CROSS_SELL: 'CROSS-SELL' };
                              const color = typeColors[rule.discount_type] || '#888';
                              const isApplied = autoPromos.logs.some(l => l.name === rule.name);
                              const rd = rule.rule_data || {};

                              let ruleDesc = '';
                              if (rule.discount_type === 'BUY_X_GET_Y') ruleDesc = `Beli ${rd.buy_qty || 2} item, gratis ${rd.get_qty || 1} item (diskon ${rd.get_discount_pct || 100}%)`;
                              else if (rule.discount_type === 'PERCENTAGE') ruleDesc = `Diskon ${rd.discount_pct || 0}% untuk produk terpilih`;
                              else if (rule.discount_type === 'VOLUME_THRESHOLD') ruleDesc = `Belanja min. Rp ${(rd.min_amount || 0).toLocaleString()} → diskon ${rd.discount_pct || 0}%`;
                              else if (rule.discount_type === 'CROSS_SELL') ruleDesc = `Beli produk A, dapatkan diskon ${rd.target_discount_pct || 0}% untuk produk B`;

                              const isDisabled = !!disabledPromos[rule.id];

                              return (
                                 <div
                                    key={rule.id}
                                    style={{
                                       background: isDisabled ? '#111' : (isApplied ? 'rgba(0,255,136,0.07)' : '#1a1a1a'),
                                       border: `1px solid ${isDisabled ? '#222' : (isApplied ? 'rgba(0,255,136,0.3)' : '#333')}`,
                                       borderRadius: '12px',
                                       padding: '14px 16px',
                                       marginBottom: '10px',
                                       display: 'flex',
                                       gap: '12px',
                                       alignItems: 'center',
                                       opacity: isDisabled ? 0.5 : 1
                                    }}
                                 >
                                    <div style={{ background: `${color}22`, border: `1px solid ${color}55`, borderRadius: '8px', padding: '6px 10px', flexShrink: 0 }}>
                                       <span style={{ fontSize: '10px', fontWeight: 'bold', color }}>{typeLabels[rule.discount_type] || rule.discount_type}</span>
                                    </div>
                                    <div style={{ flex: 1 }}>
                                       <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                                          <p style={{ margin: 0, fontSize: '14px', fontWeight: 'bold', color: 'white' }}>{rule.name}</p>
                                          {!isDisabled && isApplied && <span style={{ background: 'rgba(0,255,136,0.2)', color: '#00ff88', fontSize: '9px', padding: '2px 6px', borderRadius: '4px', fontWeight: 'bold' }}>BERLAKU</span>}
                                          {isDisabled && <span style={{ background: 'rgba(255,68,68,0.2)', color: '#ff4444', fontSize: '9px', padding: '2px 6px', borderRadius: '4px', fontWeight: 'bold' }}>OVERRIDDEN (OFF)</span>}
                                          {!rule.is_active && <span style={{ background: 'rgba(255,68,68,0.2)', color: '#ff4444', fontSize: '9px', padding: '2px 6px', borderRadius: '4px', fontWeight: 'bold' }}>NON-AKTIF</span>}
                                       </div>
                                       <p style={{ margin: 0, fontSize: '12px', color: '#aaa' }}>{ruleDesc}</p>
                                       {rule.schedule?.start_time && rule.schedule?.end_time && (
                                          <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#666' }}>⏰ {rule.schedule.start_time} – {rule.schedule.end_time}</p>
                                       )}
                                       {rule.schedule?.start_date && (
                                          <p style={{ margin: '2px 0 0', fontSize: '11px', color: '#666' }}>📅 {rule.schedule.start_date} s/d {rule.schedule.end_date || '∞'}</p>
                                       )}
                                    </div>
                                    <button
                                       type="button"
                                       onClick={() => {
                                          setDisabledPromos(prev => ({
                                             ...prev,
                                             [rule.id]: !prev[rule.id]
                                          }));
                                       }}
                                       style={{
                                          background: isDisabled ? '#333' : '#111',
                                          color: isDisabled ? '#aaa' : '#00ff88',
                                          border: `1px solid ${isDisabled ? '#444' : '#00ff88'}`,
                                          borderRadius: '8px',
                                          padding: '8px 12px',
                                          fontSize: '11px',
                                          fontWeight: '900',
                                          cursor: 'pointer',
                                          transition: 'all 0.2s',
                                       }}
                                    >
                                       {isDisabled ? 'ENABLE' : 'DISABLE'}
                                    </button>
                                 </div>
                              );
                           })
                        )}
                     </div>

                     {/* Cart promo summary breakdown */}
                     {(autoPromos.globalDiscount > 0 || Object.keys(autoPromos.itemDiscounts).length > 0) && (
                        <div style={{ padding: '16px 20px', borderTop: '1px solid #222' }}>
                           <p style={{ margin: '0 0 12px', fontSize: '11px', fontWeight: 'bold', color: '#888', textTransform: 'uppercase', letterSpacing: '1px' }}>Ringkasan Diskon Keranjang</p>
                           {Object.entries(autoPromos.itemDiscounts).map(([cartId, disc]) => {
                              const item = cart.find(c => c.cartId === cartId);
                              if (!item) return null;
                              const discAmt = Math.round(item.price * (disc.pct / 100)) * disc.qty;
                              return (
                                 <div key={cartId} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#ccc', marginBottom: '6px' }}>
                                    <span>🎁 {item.name} ×{disc.qty} ({disc.pct}%) — {disc.note}</span>
                                    <span style={{ color: '#ff6666', fontWeight: 'bold' }}>-Rp {discAmt.toLocaleString()}</span>
                                 </div>
                              );
                           })}
                           {autoPromos.globalDiscount > 0 && (
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#ccc', marginBottom: '6px' }}>
                                 <span>💰 Diskon Volume Otomatis</span>
                                 <span style={{ color: '#ff6666', fontWeight: 'bold' }}>-Rp {autoPromos.globalDiscount.toLocaleString()}</span>
                              </div>
                           )}
                        </div>
                     )}
                  </div>

                  <div style={{ padding: '15px 20px', background: '#050505', borderTop: '1px solid #222' }}>
                     <button
                        onClick={() => setShowPromoModal(false)}
                        style={{ width: '100%', padding: '12px', background: 'rgba(0,255,136,0.1)', color: '#00ff88', border: '1px solid rgba(0,255,136,0.3)', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer', fontSize: '14px' }}
                     >TUTUP</button>
                  </div>
               </div>
            </div>
         )}

         {/* MODAL: SELECT KAPSTER */}
         {kapsterModal && (
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 100, display: 'flex', alignItems: 'center', justifyItems: 'center', padding: '20px' }} onClick={() => setKapsterModal(null)}>
               <div style={{ margin: 'auto', background: '#111', borderRadius: '20px', width: '100%', maxWidth: '600px', border: '1px solid #333', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
                  <div style={{ background: '#222', padding: '25px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #333' }}>
                     <h2 style={{ margin: 0, color: '#00ff88', fontSize: '20px', fontWeight: '900' }}>Pilih {TERMS.STAFF_TITLE.split(' / ')[0]}: {kapsterModal.name || 'Unnamed'}</h2>
                     <X onClick={() => setKapsterModal(null)} color="white" style={{ cursor: 'pointer' }} size={28} />
                  </div>
                  <div style={{ padding: '25px', display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '15px', maxHeight: '50vh', overflowY: 'auto' }} className="no-scrollbar">
                     {data.kapsters.filter(k => !k.service_commissions?.__is_hidden).map(k => {
                        const isDisabled = ((kapsterModal.disabled_kapsters) || []).includes(k.id);
                        const isOff = !k.is_available;
                        const finalPrice = kapsterModal.kapster_prices && kapsterModal.kapster_prices[k.id] !== undefined ? kapsterModal.kapster_prices[k.id] : (kapsterModal.price || 0);

                        if (isDisabled || isOff) {
                           return (
                              <div key={k.id} style={{ background: '#0a0a0a', padding: '20px', borderRadius: '15px', opacity: 0.5, border: '1px solid #222' }}>
                                 <b style={{ color: 'white', fontSize: '16px', display: 'block' }}>{k.name || 'Unnamed'}</b>
                                 <span style={{ fontSize: '11px', color: '#ff4444' }}>{isDisabled ? 'NOT AVAILABLE' : 'OFF DAY'}</span>
                              </div>
                           );
                        }
                        return (
                           <button key={k.id} onClick={() => addToCartService(kapsterModal, k)} style={{ background: '#1a1a1a', border: '1px solid #444', padding: '25px', borderRadius: '15px', cursor: 'pointer', textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <b style={{ color: 'white', fontSize: '16px' }}>{k.name || 'Unnamed'}</b>
                              <span style={{ color: '#00ff88', fontWeight: '900', fontSize: '16px' }}>{finalPrice.toLocaleString()}</span>
                           </button>
                        );
                     })}
                  </div>
                  <div style={{ padding: '20px', background: '#0a0a0a', borderTop: '1px solid #222' }}>
                     <button onClick={() => setKapsterModal(null)} style={{ width: '100%', padding: '15px', background: '#333', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer' }}>KEMBALI / BATAL</button>
                  </div>
               </div>
            </div>
         )}

         {/* MODAL: VARIANT SELECTION (RETAIL/CLOTHING) */}
         {variantModal && (
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 150, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
               <div style={{ background: '#111', borderRadius: '25px', width: '100%', maxWidth: '600px', border: '1px solid #444', overflow: 'hidden', display: 'flex', flexDirection: 'column', maxHeight: '80vh' }}>
                  <div style={{ padding: '20px', background: '#0a0a0a', borderBottom: '1px solid #222', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                     <h2 style={{ margin: 0, color: 'white', fontSize: '18px', fontWeight: '900' }}>Pilih Varian: {variantModal.name}</h2>
                     <X onClick={() => setVariantModal(null)} color="white" style={{ cursor: 'pointer' }} size={28} />
                  </div>
                  <div style={{ padding: '20px', overflowY: 'auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '15px' }} className="no-scrollbar">
                     {safeArray(variantModal.variants_data).map((v, idx) => {
                        const vPrice = (variantModal.price - (variantModal.price * (variantModal.discount_pct || 0) / 100)) + (v.price_modifier || 0);
                        const outOfStock = v.stock === 0;
                        return (
                           <button
                              key={idx}
                              onClick={() => !outOfStock && addToCartVariant(variantModal, v)}
                              style={{
                                 background: outOfStock ? '#330000' : '#003366',
                                 padding: '20px',
                                 borderRadius: '15px',
                                 border: outOfStock ? '1px solid #ff0000' : '1px solid #0055ff',
                                 color: 'white',
                                 display: 'flex',
                                 flexDirection: 'column',
                                 alignItems: 'center',
                                 gap: '10px',
                                 cursor: outOfStock ? 'not-allowed' : 'pointer',
                                 opacity: outOfStock ? 0.5 : 1
                              }}
                           >
                              <span style={{ fontSize: '16px', fontWeight: 'bold' }}>{v.name}</span>
                              <span style={{ fontSize: '10px', color: '#aaa' }}>{v.sku}</span>
                              <div style={{ background: 'rgba(0,0,0,0.5)', padding: '5px 10px', borderRadius: '10px', display: 'flex', gap: '10px' }}>
                                 <span style={{ color: outOfStock ? '#ff4444' : '#00ff88', fontWeight: '900' }}>Stok: {v.stock}</span>
                                 <span style={{ color: '#fff', fontWeight: '900' }}>{vPrice.toLocaleString()}</span>
                              </div>
                           </button>
                        );
                     })}
                  </div>
                  <div style={{ padding: '20px', background: '#0a0a0a', borderTop: '1px solid #222' }}>
                     <button onClick={() => setVariantModal(null)} style={{ width: '100%', padding: '15px', background: '#333', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer' }}>KEMBALI / BATAL</button>
                  </div>
               </div>
            </div>
         )}

         {/* MODAL: ADD-ON */}
         {addonModal && (
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.9)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
               <div style={{ background: '#111', borderRadius: '25px', width: '100%', maxWidth: '500px', display: 'flex', flexDirection: 'column', maxHeight: '90vh', overflow: 'hidden', border: `1px solid ${data.prefs?.primary_color || '#00ff88'}` }}>
                  <div style={{ padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #222' }}>
                     <div>
                        <h3 style={{ margin: 0, color: 'white' }}>PILIH ADD-ON</h3>
                        <p style={{ margin: 0, color: '#aaa', fontSize: '12px' }}>{addonModal.name}</p>
                     </div>
                     <X onClick={() => { setAddonModal(null); setSelectedAddons([]); }} color="white" style={{ cursor: 'pointer' }} size={28} />
                  </div>
                  <div style={{ padding: '20px', overflowY: 'auto', flex: 1, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '15px' }}>
                     {data.addons.map(add => {
                        const isSelected = selectedAddons.find(a => a.id === add.id);
                        return (
                           <button
                              key={add.id}
                              onClick={() => {
                                 if (isSelected) {
                                    setSelectedAddons(selectedAddons.filter(a => a.id !== add.id));
                                 } else {
                                    setSelectedAddons([...selectedAddons, add]);
                                 }
                              }}
                              style={{
                                 background: isSelected ? '#003366' : '#222',
                                 padding: '15px',
                                 borderRadius: '10px',
                                 border: isSelected ? '1px solid #0055ff' : '1px solid transparent',
                                 color: 'white',
                                 display: 'flex',
                                 flexDirection: 'column',
                                 alignItems: 'center',
                                 gap: '5px',
                                 cursor: 'pointer'
                              }}
                           >
                              <span style={{ fontSize: '12px', fontWeight: 'bold', textAlign: 'center' }}>{add.name}</span>
                              <span style={{ fontSize: '10px', color: '#00ff88' }}>+{add.price.toLocaleString()}</span>
                           </button>
                        );
                     })}
                  </div>
                  <div style={{ padding: '0 20px 20px 20px', background: '#111' }}>
                     <label style={{ display: 'block', fontSize: '11px', color: '#888', marginBottom: '8px', fontWeight: 'bold' }}>✍️ CATATAN BARISTA / ITEM (OPSIONAL)</label>
                     <input
                        type="text"
                        placeholder="Contoh: Es sedikit, Less sugar, Hangat..."
                        value={addonNotes}
                        onChange={e => setAddonNotes(e.target.value)}
                        style={{
                           width: '100%',
                           padding: '12px',
                           background: '#000',
                           border: '1px solid #333',
                           color: '#00ff88',
                           borderRadius: '8px',
                           outline: 'none',
                           fontSize: '13px',
                           boxSizing: 'border-box'
                        }}
                     />
                  </div>
                  <div style={{ padding: '20px', background: '#0a0a0a', borderTop: '1px solid #222' }}>
                     <button onClick={confirmAddonAndCart} style={{ width: '100%', padding: '15px', background: data.prefs?.primary_color || '#00ff88', color: 'black', border: 'none', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer' }}>LANJUT KE KERANJANG</button>
                     <button onClick={() => confirmAddonAndCart()} style={{ width: '100%', padding: '15px', background: 'transparent', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer', marginTop: '10px' }}>LEWATI (TANPA ADD-ON)</button>
                  </div>
               </div>
            </div>
         )}

         {/* MODAL: TOP UP SALDO KHUSUS KASIR */}
         {showTopUpModal && activeMember && (
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.9)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
               <div style={{ background: '#111', borderRadius: '25px', width: '100%', maxWidth: '500px', padding: '30px', border: '1px solid #00ff88' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                     <h2 style={{ margin: 0, color: 'white', fontSize: '20px', fontWeight: '900' }}>TOP UP SALDO MEMBER</h2>
                     <X size={24} style={{ cursor: 'pointer' }} onClick={() => setShowTopUpModal(false)} />
                  </div>

                  <div style={{ background: '#0a0a0a', padding: '15px', borderRadius: '10px', marginBottom: '20px', border: '1px dashed #333' }}>
                     <p style={{ margin: '0 0 5px', color: '#aaa', fontSize: '12px' }}>ID: {activeMember.member_id}</p>
                     <p style={{ margin: 0, color: '#00ff88', fontSize: '16px', fontWeight: 'bold' }}>Sisa Saldo: Rp {(activeMember.balance || 0).toLocaleString()}</p>
                  </div>

                  <label style={{ fontSize: '12px', color: '#888', marginBottom: '10px', display: 'block', fontWeight: 'bold' }}>NOMINAL TOP UP (Rp)</label>
                  <input type="number" value={topUpForm.amount} onChange={e => setTopUpForm({ ...topUpForm, amount: e.target.value })} style={{ width: '100%', padding: '20px', background: '#000', border: '1px solid #333', color: '#00ff88', borderRadius: '12px', outline: 'none', fontSize: '24px', fontWeight: 'bold', textAlign: 'center', boxSizing: 'border-box', marginBottom: '20px' }} />

                  <label style={{ fontSize: '12px', color: '#888', marginBottom: '10px', display: 'block', fontWeight: 'bold' }}>METODE PEMBAYARAN</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '20px' }}>
                     <button onClick={() => setTopUpForm({ ...topUpForm, method: 'CASH' })} style={{ padding: '15px', background: topUpForm.method === 'CASH' ? '#00ff88' : '#222', color: topUpForm.method === 'CASH' ? 'black' : 'white', border: 'none', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer' }}>CASH</button>
                     <button onClick={() => setTopUpForm({ ...topUpForm, method: 'QRIS' })} style={{ padding: '15px', background: topUpForm.method === 'QRIS' ? '#00ff88' : '#222', color: topUpForm.method === 'QRIS' ? 'black' : 'white', border: 'none', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer' }}>QRIS</button>
                     <button onClick={() => setTopUpForm({ ...topUpForm, method: 'EDC' })} style={{ padding: '15px', background: topUpForm.method === 'EDC' ? '#00ff88' : '#222', color: topUpForm.method === 'EDC' ? 'black' : 'white', border: 'none', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer', gridColumn: 'span 2' }}>DEBIT / CREDIT CARD</button>
                  </div>

                  {topUpForm.method === 'EDC' && (
                     <select className="input-pos" value={topUpForm.bank} onChange={e => setTopUpForm({ ...topUpForm, bank: e.target.value })} style={{ background: '#000', fontSize: '14px', marginBottom: '20px' }}>
                        <option value="">-- Pilih Bank EDC --</option>
                        {BANK_LIST.map(b => <option key={b} value={b}>{b}</option>)}
                     </select>
                  )}

                  <div style={{ display: 'flex', gap: '10px' }}>
                     <button onClick={() => setShowTopUpModal(false)} style={{ flex: 1, padding: '20px', background: '#333', color: 'white', border: 'none', borderRadius: '12px', fontWeight: 'bold', cursor: 'pointer' }}>BATAL</button>
                     <button disabled={isProcessing || !topUpForm.amount} onClick={processTopUp} style={{ flex: 1, padding: '20px', background: '#00ff88', color: 'black', border: 'none', borderRadius: '12px', fontWeight: '900', cursor: 'pointer' }}>{isProcessing ? 'PROSES...' : 'PROSES TOP UP'}</button>
                  </div>
               </div>
            </div>
         )}

         {/* MODAL: REDEEM REWARD SYSTEM */}
         {showRedeemModal && activeMember && (
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.9)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
               <div style={{ background: '#111', borderRadius: '25px', width: '100%', maxWidth: '600px', padding: '30px', border: '1px solid #00ff88', maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                     <h2 style={{ margin: 0, color: '#00ff88', fontSize: '20px', fontWeight: '900' }}><Gift size={20} style={{ verticalAlign: 'middle' }} /> KATALOG TUKAR POIN</h2>
                     <X size={24} style={{ cursor: 'pointer' }} onClick={() => setShowRedeemModal(false)} />
                  </div>

                  <div style={{ background: '#000', padding: '15px', borderRadius: '10px', marginBottom: '20px', textAlign: 'center', border: '1px dashed #555' }}>
                     <p style={{ margin: '0 0 5px', color: '#aaa', fontSize: '12px' }}>Poin Bintang Milik <b style={{ color: 'white' }}>{activeMember.name}</b>:</p>
                     <h2 style={{ margin: 0, color: '#00ff88', fontSize: '32px', fontWeight: '900' }}>{activeMember.stars || 0} ★</h2>
                  </div>

                  <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' }} className="no-scrollbar">
                     {!(data.settings?.reward_catalog || []).length ? <p style={{ textAlign: 'center', color: '#888' }}>Katalog Reward Belum Diisi Oleh Admin.</p> : (
                        data.settings.reward_catalog.map(r => {
                           const canRedeem = (activeMember.stars || 0) >= r.points;
                           return (
                              <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#1a1a1a', padding: '20px', borderRadius: '15px', border: canRedeem ? '1px solid #00ff88' : '1px solid #333', opacity: canRedeem ? 1 : 0.5 }}>
                                 <div>
                                    <h3 style={{ margin: '0 0 5px', color: 'white', fontSize: '16px' }}>{r.name}</h3>
                                    <span style={{ background: '#000', color: '#00ff88', padding: '3px 8px', borderRadius: '8px', fontSize: '12px', fontWeight: 'bold' }}>{r.points} Stars</span>
                                 </div>
                                 <button disabled={!canRedeem || isProcessing} onClick={() => handleRedeemReward(r)} style={{ background: canRedeem ? '#00ff88' : '#333', color: canRedeem ? 'black' : '#888', border: 'none', padding: '10px 20px', borderRadius: '10px', fontWeight: 'bold', cursor: canRedeem ? 'pointer' : 'not-allowed' }}>REDEEM</button>
                              </div>
                           )
                        })
                     )}
                  </div>

                  <button onClick={() => setShowRedeemModal(false)} style={{ width: '100%', padding: '20px', background: '#333', color: 'white', border: 'none', borderRadius: '12px', fontWeight: 'bold', cursor: 'pointer', marginTop: '20px' }}>KEMBALI / BATAL</button>
               </div>
            </div>
         )}

         {/* MODAL PAYMENT & CHECKOUT */}
         {paymentModal && (
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.95)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '10px' }}>
               <div style={{ background: '#111', borderRadius: '20px', width: '100%', maxWidth: '960px', display: 'flex', overflow: 'hidden', border: '1px solid #333', height: '96vh', maxHeight: '96vh' }}>

                  {/* Kiri: Payment Methods */}
                  <div style={{ width: '50%', padding: '30px', background: '#0a0a0a', borderRight: '1px solid #222', overflowY: 'auto' }} className="no-scrollbar">
                     <h2 style={{ margin: '0 0 20px', color: 'white', fontSize: '24px', fontWeight: '900' }}>PAYMENT METHOD</h2>

                     <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '15px', marginBottom: '30px' }}>
                        <button onClick={() => setForm({ ...form, paymentMethod: 'CASH', selectedBank: '' })} style={{ padding: '20px', background: form.paymentMethod === 'CASH' ? '#00ff88' : '#222', color: form.paymentMethod === 'CASH' ? 'black' : 'white', border: 'none', borderRadius: '12px', fontWeight: '900', fontSize: '16px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '15px' }}><Banknote size={24} /> CASH MONEY</button>

                        {activeMember && (
                           <button onClick={() => setForm({ ...form, paymentMethod: 'MEMBER_BALANCE', selectedBank: '' })} style={{ padding: '20px', background: form.paymentMethod === 'MEMBER_BALANCE' ? '#00ff88' : '#003311', border: '1px solid #00ff88', color: form.paymentMethod === 'MEMBER_BALANCE' ? 'black' : '#00ff88', borderRadius: '12px', fontWeight: '900', fontSize: '16px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '15px' }}><Wallet size={24} /> PAY VIA SALDO MEMBER (Rp {(activeMember.balance || 0).toLocaleString()})</button>
                        )}

                        {(data.wallet?.is_qr_active || true) && (
                           <>
                              <button onClick={() => setForm({ ...form, paymentMethod: 'QRIS', selectedBank: '' })} style={{ padding: '20px', background: form.paymentMethod === 'QRIS' ? '#00ff88' : '#222', color: form.paymentMethod === 'QRIS' ? 'black' : 'white', border: 'none', borderRadius: '12px', fontWeight: '900', fontSize: '16px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '15px' }}><QrCode size={24} /> MANUAL QRIS (Cek Mutasi)</button>

                              {/* ✅ PHASE 3: MIDTRANS ONLINE PAYMENT */}
                              {data.settings?.midtrans_client_key && (
                                 <button onClick={() => setForm({ ...form, paymentMethod: 'MIDTRANS ONLINE', selectedBank: '' })} style={{ padding: '20px', background: form.paymentMethod === 'MIDTRANS ONLINE' ? '#00ccff' : '#001a33', border: '1px solid #00ccff', color: form.paymentMethod === 'MIDTRANS ONLINE' ? 'black' : '#00ccff', borderRadius: '12px', fontWeight: '900', fontSize: '16px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '15px' }}>
                                    <ShieldCheck size={24} /> MIDTRANS (AUTO-QRIS / E-WALLET)
                                 </button>
                              )}
                           </>
                        )}

                        <button onClick={() => setForm({ ...form, paymentMethod: 'EDC', selectedBank: BANK_LIST[0] })} style={{ padding: '20px', background: form.paymentMethod === 'EDC' ? '#00ff88' : '#222', color: form.paymentMethod === 'EDC' ? 'black' : 'white', border: 'none', borderRadius: '12px', fontWeight: '900', fontSize: '16px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '15px' }}><CreditCard size={24} /> DEBIT / CREDIT CARD</button>

                        {/* 📲 E-WALLET */}
                        <div style={{ marginTop: '10px' }}>
                           <label style={{ color: '#888', fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>📲 E-WALLET</label>
                           <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                              {[
                                 { key: 'GOPAY', label: 'GoPay', color: '#00A3E0' },
                                 { key: 'OVO', label: 'OVO', color: '#4C2A86' },
                                 { key: 'DANA', label: 'DANA', color: '#108EE9' },
                                 { key: 'LINKAJA', label: 'LinkAja', color: '#E52629' },
                              ].map(m => (
                                 <button
                                    key={m.key}
                                    type="button"
                                    onClick={() => setForm({ ...form, paymentMethod: m.key, selectedBank: '' })}
                                    style={{
                                       padding: '14px 8px',
                                       background: form.paymentMethod === m.key ? m.color : '#222',
                                       border: form.paymentMethod === m.key ? `1px solid ${m.color}` : '1px solid #333',
                                       color: 'white',
                                       borderRadius: '10px',
                                       fontWeight: '900',
                                       fontSize: '12px',
                                       cursor: 'pointer',
                                       fontFamily: 'inherit',
                                       transition: '0.15s ease'
                                    }}
                                 >
                                    {m.label}
                                 </button>
                              ))}
                           </div>
                        </div>

                        {/* 🛵 DELIVERY PLATFORMS */}
                        <div style={{ marginTop: '15px' }}>
                           <label style={{ color: '#888', fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>🛵 DELIVERY PLATFORMS</label>
                           <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                              {[
                                 { key: 'GOFOOD', label: 'GoFood', color: '#00A82D' },
                                 { key: 'GRABFOOD', label: 'GrabFood', color: '#00B14F' },
                                 { key: 'SHOPEEFOOD', label: 'ShopeeFood', color: '#EE4D2D' },
                              ].map(m => (
                                 <button
                                    key={m.key}
                                    type="button"
                                    onClick={() => {
                                       setForm({ ...form, paymentMethod: m.key, selectedBank: '' });
                                       setOrderType(m.key);
                                    }}
                                    style={{
                                       padding: '14px 8px',
                                       background: form.paymentMethod === m.key ? m.color : '#222',
                                       border: form.paymentMethod === m.key ? `1px solid ${m.color}` : '1px solid #333',
                                       color: 'white',
                                       borderRadius: '10px',
                                       fontWeight: '900',
                                       fontSize: '11px',
                                       cursor: 'pointer',
                                       fontFamily: 'inherit',
                                       transition: '0.15s ease'
                                    }}
                                 >
                                    {m.label}
                                 </button>
                              ))}
                           </div>
                        </div>
                     </div>

                     {form.paymentMethod === 'EDC' && (
                        <div style={{ background: '#111', padding: '20px', borderRadius: '15px', border: '1px solid #333' }}>
                           <label style={{ fontSize: '12px', color: '#888', marginBottom: '10px', display: 'block', fontWeight: 'bold' }}>SELECT BANK / PROVIDER</label>
                           <select className="input-pos" value={form.selectedBank} onChange={e => setForm({ ...form, selectedBank: e.target.value })} style={{ background: '#000', fontSize: '16px' }}>
                              {BANK_LIST.map(b => <option key={b} value={b}>{b}</option>)}
                           </select>
                        </div>
                     )}

                     <button onClick={() => setPaymentModal(false)} style={{ width: '100%', padding: '20px', background: '#333', color: 'white', border: 'none', borderRadius: '12px', fontWeight: 'bold', cursor: 'pointer', marginTop: '30px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px' }}><ArrowLeft size={18} /> KEMBALI KE KERANJANG</button>
                  </div>

                  {/* Kanan: Kalkulator / QRIS — FIXED: button selalu terlihat */}
                  <div style={{ flex: 1, background: '#111', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

                     {/* ====== SCROLLABLE CONTENT — konten bisa scroll, tombol tidak ====== */}
                     <div style={{ flex: 1, overflowY: 'auto', padding: '20px 25px 10px 25px' }} className="no-scrollbar">

                        <div style={{ background: '#0a0a0a', border: '1px solid #222', borderRadius: '12px', padding: '15px', marginBottom: '12px' }}>
                           <p style={{ margin: '0 0 8px', color: '#888', fontSize: '11px', fontWeight: 'bold' }}>👤 IDENTITAS CUSTOMER (CRM)</p>
                           <div style={{ display: 'grid', gap: '8px' }}>
                              <input type="text" placeholder="* Nama Customer (Wajib)" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} style={{ width: '100%', padding: '12px', background: '#000', border: form.name ? '1px solid #00ff88' : '1px solid #ff4444', color: 'white', borderRadius: '8px', outline: 'none', boxSizing: 'border-box' }} />
                              <input type="number" placeholder="Nomor WhatsApp (Opsional)" value={form.wa} onChange={e => setForm({ ...form, wa: e.target.value })} style={{ width: '100%', padding: '12px', background: '#000', border: '1px solid #333', color: 'white', borderRadius: '8px', outline: 'none', boxSizing: 'border-box' }} />
                           </div>
                        </div>

                        {/* ORDER TYPE & NOTES */}
                        <div style={{ background: '#0a0a0a', border: '1px solid #222', borderRadius: '12px', padding: '15px', marginBottom: '12px' }}>
                           <p style={{ margin: '0 0 8px', color: '#888', fontSize: '11px', fontWeight: 'bold' }}>🍽️ ORDER TYPE & NOTES</p>
                           <div style={{ display: 'flex', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
                              {[
                                 { key: 'DINE_IN', label: '🍽️ Dine In' },
                                 { key: 'TAKE_AWAY', label: '🥡 Take Away' },
                                 { key: 'GOFOOD', label: '🛵 GoFood' },
                                 { key: 'GRABFOOD', label: '🛵 GrabFood' },
                                 { key: 'SHOPEEFOOD', label: '🛵 ShopeeFood' },
                              ].map(t => (
                                 <button
                                    key={t.key}
                                    type="button"
                                    onClick={() => {
                                       setOrderType(t.key);
                                       if (t.key !== 'DINE_IN') setTableNum('');
                                    }}
                                    style={{
                                       flex: '1 1 auto',
                                       padding: '10px 8px',
                                       background: orderType === t.key ? '#00ff88' : '#222',
                                       color: orderType === t.key ? 'black' : 'white',
                                       border: 'none',
                                       borderRadius: '6px',
                                       fontWeight: 'bold',
                                       fontSize: '11px',
                                       cursor: 'pointer',
                                       transition: '0.15s ease'
                                    }}
                                 >
                                    {t.label}
                                 </button>
                              ))}
                           </div>

                           {orderType === 'DINE_IN' && (
                              <div style={{ marginBottom: '10px' }}>
                                 <label style={{ display: 'block', fontSize: '10px', color: '#888', marginBottom: '4px', fontWeight: 'bold' }}>NOMOR MEJA</label>
                                 <input
                                    type="text"
                                    placeholder="Contoh: 05, 12, VIP-1"
                                    value={tableNum}
                                    onChange={e => setTableNum(e.target.value)}
                                    style={{ width: '100%', padding: '12px', background: '#000', border: tableNum ? '1px solid #00ff88' : '1px solid #333', color: 'white', borderRadius: '8px', outline: 'none', boxSizing: 'border-box' }}
                                 />
                              </div>
                           )}

                           <div>
                              <label style={{ display: 'block', fontSize: '10px', color: '#888', marginBottom: '4px', fontWeight: 'bold' }}>CATATAN PESANAN (GLOBAL)</label>
                              <textarea
                                 placeholder="Contoh: Sendok dipisah, saus banyakin..."
                                 value={globalOrderNote}
                                 onChange={e => setGlobalOrderNote(e.target.value)}
                                 rows={2}
                                 style={{ width: '100%', padding: '12px', background: '#000', border: '1px solid #333', color: 'white', borderRadius: '8px', outline: 'none', boxSizing: 'border-box', resize: 'vertical', fontFamily: 'inherit', fontSize: '13px' }}
                              />
                           </div>
                        </div>

                        {/* APPLIED ITEM DISCOUNTS BREAKDOWN SUMMARY */}
                        {totalItemDiscount > 0 && (
                           <div style={{ background: '#0a0a0a', border: '1px solid #222', borderRadius: '12px', padding: '15px', marginBottom: '12px' }}>
                              <p style={{ margin: '0 0 8px', color: '#ff4444', fontSize: '11px', fontWeight: 'bold' }}>🏷️ RINGKASAN DISKON ITEM</p>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                 {cart.map(item => {
                                    const disc = itemDiscounts[item.cartId];
                                    const pct = disc?.pct || 0;
                                    if (pct === 0) return null;
                                    const amtSaved = (item.price * (pct / 100)) * item.qty;
                                    return (
                                       <div key={item.cartId} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                                          <span style={{ color: '#ccc' }}>
                                             {item.name.toUpperCase() + " (x" + item.qty + ")"}
                                          </span>
                                          <span style={{ color: '#ff4444', fontWeight: 'bold' }}>
                                             {"-" + pct + "% (" + disc.type + ") -Rp " + amtSaved.toLocaleString()}
                                          </span>
                                       </div>
                                    );
                                 })}
                                 <div style={{ borderTop: '1px dashed #333', marginTop: '5px', paddingTop: '5px', display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 'bold' }}>
                                    <span style={{ color: '#888' }}>TOTAL DISKON ITEM</span>
                                    <span style={{ color: '#ff4444' }}>-Rp {totalItemDiscount.toLocaleString()}</span>
                                 </div>
                              </div>
                           </div>
                        )}

                        {/* GLOBAL DISCOUNT INPUT BOX */}
                        {!uiPrefs.hideDiscount && (
                           <div style={{ background: '#0a0a0a', border: '1px solid #222', borderRadius: '12px', padding: '15px', marginBottom: '12px' }}>
                              <p style={{ margin: '0 0 8px', color: '#00ff88', fontSize: '11px', fontWeight: 'bold' }}>🎟️ DISKON GLOBAL (CUSTOM)</p>
                              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                                 <span style={{ color: '#888', fontSize: '14px' }}>Rp</span>
                                 <input
                                    type="number"
                                    placeholder="Ketik nominal diskon global..."
                                    value={customDiscount || ''}
                                    onChange={e => setCustomDiscount(Math.max(0, parseInt(e.target.value) || 0))}
                                    style={{ flex: 1, padding: '12px', background: '#000', border: '1px solid #333', color: 'white', borderRadius: '8px', outline: 'none' }}
                                 />
                              </div>
                           </div>
                        )}

                        {/* STAFF TIP INPUT FIELDS */}
                        <div style={{ background: '#0a0a0a', border: '1px solid #222', borderRadius: '12px', padding: '15px', marginBottom: '12px' }}>
                           <p style={{ margin: '0 0 8px', color: '#00ff88', fontSize: '11px', fontWeight: 'bold' }}>💸 STAFF TIP (APRESIASI)</p>

                           <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                              <div>
                                 <label style={{ display: 'block', fontSize: '10px', color: '#888', marginBottom: '4px', fontWeight: 'bold' }}>PILIH KAPSTER</label>
                                 <select
                                    value={form.tipKapsterId || ''}
                                    onChange={e => setForm({ ...form, tipKapsterId: e.target.value })}
                                    style={{ width: '100%', padding: '10px', background: '#000', border: '1px solid #333', color: 'white', borderRadius: '8px', outline: 'none' }}
                                 >
                                    <option value="">-- Tanpa Tip / Pilih Kapster --</option>
                                    {data.kapsters.filter(k => !k.service_commissions?.__is_hidden).map(k => (
                                       <option key={k.id} value={k.id}>{k.name.toUpperCase()}</option>
                                    ))}
                                 </select>
                              </div>

                              {form.tipKapsterId && (
                                 <>
                                    <div>
                                       <label style={{ display: 'block', fontSize: '10px', color: '#888', marginBottom: '4px', fontWeight: 'bold' }}>NOMINAL TIP (Rp)</label>
                                       <input
                                          type="number"
                                          placeholder="Ketik nominal tip..."
                                          value={form.tipAmount || ''}
                                          onChange={e => setForm({ ...form, tipAmount: e.target.value })}
                                          style={{ width: '100%', padding: '10px', background: '#000', border: '1px solid #333', color: '#00ff88', borderRadius: '8px', outline: 'none', fontWeight: 'bold' }}
                                       />
                                    </div>

                                    <div>
                                       <label style={{ display: 'block', fontSize: '10px', color: '#888', marginBottom: '4px', fontWeight: 'bold' }}>METODE TIP</label>
                                       <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                                          <button
                                             type="button"
                                             onClick={() => setForm({ ...form, tipMethod: 'QRIS (TIP)' })}
                                             style={{
                                                padding: '10px',
                                                background: form.tipMethod === 'QRIS (TIP)' ? '#00ccff' : '#222',
                                                color: form.tipMethod === 'QRIS (TIP)' ? 'black' : 'white',
                                                border: 'none',
                                                borderRadius: '6px',
                                                fontWeight: 'bold',
                                                fontSize: '12px',
                                                cursor: 'pointer'
                                             }}
                                          >
                                             📱 QRIS (TIP)
                                          </button>
                                          <button
                                             type="button"
                                             onClick={() => setForm({ ...form, tipMethod: 'CASH DIRECT' })}
                                             style={{
                                                padding: '10px',
                                                background: form.tipMethod === 'CASH DIRECT' ? '#ffaa00' : '#222',
                                                color: form.tipMethod === 'CASH DIRECT' ? 'black' : 'white',
                                                border: 'none',
                                                borderRadius: '6px',
                                                fontWeight: 'bold',
                                                fontSize: '12px',
                                                cursor: 'pointer'
                                             }}
                                          >
                                             💵 CASH DIRECT
                                          </button>
                                       </div>
                                    </div>
                                 </>
                              )}
                           </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', borderBottom: '2px dashed #333', paddingBottom: '15px' }}>
                           <span style={{ color: '#888', fontSize: '16px', fontWeight: 'bold' }}>Total Due</span>
                           <span style={{ color: '#00ff88', fontSize: '34px', fontWeight: '900' }}>Rp {totalBelanja.toLocaleString()}</span>
                        </div>

                        {form.paymentMethod === 'CASH' && (
                           <div>
                              <label style={{ fontSize: '12px', color: '#888', marginBottom: '10px', display: 'block', fontWeight: 'bold' }}>QUICK CASH (Nominal Uang)</label>
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px', marginBottom: '15px' }}>
                                 {uniqueQuickCash.map((amt, i) => (
                                    <button key={i} onClick={() => setForm({ ...form, cashReceived: amt })} style={{ background: form.cashReceived == amt ? '#00ff88' : '#222', color: form.cashReceived == amt ? 'black' : 'white', padding: '14px', border: 'none', borderRadius: '8px', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer' }}>
                                       {amt === totalBelanja ? 'UANG PAS' : `Rp ${amt.toLocaleString()}`}
                                    </button>
                                 ))}
                              </div>
                              <input type="number" placeholder="Atau ketik manual..." value={form.cashReceived} onChange={e => setForm({ ...form, cashReceived: e.target.value })} style={{ width: '100%', padding: '18px', background: '#000', border: '1px solid #333', color: '#00ff88', borderRadius: '12px', outline: 'none', fontSize: '22px', fontWeight: 'bold', textAlign: 'center', boxSizing: 'border-box' }} />
                              {form.cashReceived && (
                                 <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '15px', padding: '18px', background: kembalian >= 0 ? '#003311' : '#330000', borderRadius: '12px', border: `1px solid ${kembalian >= 0 ? '#00ff88' : '#ff4444'}` }}>
                                    <span style={{ color: kembalian >= 0 ? '#00ff88' : '#ff4444', fontSize: '16px', fontWeight: 'bold' }}>{kembalian >= 0 ? 'CHANGE (KEMBALI)' : 'SHORTAGE (KURANG)'}</span>
                                    <span style={{ color: kembalian >= 0 ? '#00ff88' : '#ff4444', fontSize: '28px', fontWeight: '900' }}>{Math.abs(kembalian).toLocaleString()}</span>
                                 </div>
                              )}
                           </div>
                        )}

                        {form.paymentMethod === 'QRIS' && data.wallet && (
                           <div style={{ textAlign: 'center', background: '#000', borderRadius: '15px', padding: '20px', border: '1px solid #333' }}>
                              <p style={{ color: '#00ff88', fontWeight: 'bold', margin: '0 0 15px 0' }}>SILAKAN SCAN / TRANSFER MANUAL</p>
                              {data.wallet.qr_url && <img src={data.wallet.qr_url} style={{ width: '160px', borderRadius: '15px', marginBottom: '15px' }} />}
                              <div style={{ background: '#111', padding: '15px', borderRadius: '10px', border: '1px dashed #555', textAlign: 'left' }}>
                                 <p style={{ margin: '0 0 5px', color: '#aaa', fontSize: '10px' }}>BANK TUJUAN (MANUAL TRANSFER):</p>
                                 <h4 style={{ margin: 0, color: 'white', fontSize: '16px' }}>{data.wallet.bank_name || '-'} <span style={{ color: '#00ff88' }}>{data.wallet.account_number || '-'}</span></h4>
                                 <p style={{ margin: '5px 0 0', color: '#00ff88', fontSize: '12px', fontWeight: 'bold' }}>a/n {data.wallet.account_name || '-'}</p>
                              </div>
                           </div>
                        )}

                        {activeMember && (
                           <div style={{ background: '#002200', border: '1px solid #00ff88', padding: '15px', borderRadius: '12px', marginTop: '15px' }}>
                              <p style={{ margin: '0 0 5px', color: '#00ff88', fontSize: '12px', fontWeight: 'bold' }}>🌟 MEMBER REWARDS</p>
                              <p style={{ margin: 0, color: 'white', fontSize: '13px' }}>Akan mendapatkan <b>+{Math.floor(totalBelanja / STAR_THRESHOLD)} Stars</b> setelah pembayaran.</p>
                           </div>
                        )}

                     </div>{/* END SCROLLABLE */}

                     {/* ====== PAY BUTTON — PINNED PERMANEN DI BAWAH, TIDAK BISA HILANG ====== */}
                     <div style={{ padding: '14px 20px 18px 20px', flexShrink: 0, borderTop: '1px solid #222', background: '#0d0d0d' }}>
                        <button
                           disabled={isProcessing}
                           onClick={processTransaction}
                           style={{ width: '100%', padding: '20px', background: isProcessing ? '#555' : '#00ff88', color: 'black', border: 'none', borderRadius: '12px', fontWeight: '900', fontSize: '18px', cursor: isProcessing ? 'not-allowed' : 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px', boxShadow: isProcessing ? 'none' : '0 5px 20px rgba(0,255,136,0.35)', transition: 'background 0.2s' }}
                        >
                           {isProcessing ? <Loader2 className="animate-spin" size={24} /> : <Printer size={24} />}
                           PAY &amp; PRINT RECEIPT
                        </button>
                     </div>

                  </div>

               </div>
            </div>
         )}

         {/* ============================================================ */}
         {/* CHANGE DUE MODAL — ENTERPRISE TRANSACTION CONFIRMATION       */}
         {/* ============================================================ */}
         {changeDueData && (
            <div className="no-print" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.92)', zIndex: 350, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
               <div style={{ background: '#1c1c1c', borderRadius: '20px', width: '100%', maxWidth: '460px', overflow: 'hidden', border: '1px solid #2a2a2a', boxShadow: '0 40px 100px rgba(0,0,0,0.9)' }}>

                  {/* Header */}
                  <div style={{ background: '#222', padding: '18px 28px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #2a2a2a' }}>
                     <h2 style={{ margin: 0, color: 'white', fontSize: '17px', fontWeight: '900', letterSpacing: '0.5px' }}>Change Due</h2>
                     <span style={{ fontSize: '11px', color: '#444', fontFamily: 'monospace' }}>{changeDueData.invoiceId}</span>
                  </div>

                  {/* Checkmark */}
                  <div style={{ textAlign: 'center', padding: '30px 28px 15px' }}>
                     <div style={{ width: '80px', height: '80px', background: 'radial-gradient(circle at center, #00dd55 0%, #009933 100%)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 15px', boxShadow: '0 0 35px rgba(0,220,85,0.5)' }}>
                        <CheckCircle size={46} color="white" strokeWidth={2.5} />
                     </div>
                     <p style={{ margin: '0 0 4px', color: '#00ff88', fontWeight: '900', fontSize: '13px', letterSpacing: '1.5px', textTransform: 'uppercase' }}>Transaksi Berhasil</p>
                     <p style={{ margin: 0, color: '#444', fontSize: '11px' }}>{changeDueData.customer} &bull; {changeDueData.method}</p>
                  </div>

                  {/* Summary Rows */}
                  <div style={{ padding: '5px 28px 10px' }}>
                     {[
                        { label: 'Grand Total', value: `Rp${(changeDueData.grandTotal || 0).toLocaleString()}`, color: '#ccc' },
                        { label: 'Discount', value: `Rp${(changeDueData.discount || 0).toLocaleString()}`, color: changeDueData.discount > 0 ? '#ff5555' : '#444' },
                     ].map((row, i) => (
                        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #252525' }}>
                           <span style={{ color: '#888', fontSize: '14px' }}>{row.label}</span>
                           <span style={{ color: row.color, fontSize: '14px', fontWeight: 'bold' }}>{row.value}</span>
                        </div>
                     ))}
                     <div style={{ height: '1px', background: '#333', margin: '4px 0' }} />
                     <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #252525' }}>
                        <span style={{ color: '#888', fontSize: '14px' }}>Total Due</span>
                        <span style={{ color: 'white', fontSize: '15px', fontWeight: '900' }}>Rp{(changeDueData.totalDue || 0).toLocaleString()}</span>
                     </div>
                     <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #252525' }}>
                        <span style={{ color: '#888', fontSize: '14px' }}>Payment</span>
                        <span style={{ color: '#ccc', fontSize: '14px', fontWeight: 'bold' }}>Rp{(changeDueData.payment || 0).toLocaleString()}</span>
                     </div>
                     {/* CHANGE DUE — baris paling menonjol */}
                     <div style={{ display: 'flex', justifyContent: 'space-between', padding: '14px 0 6px' }}>
                        <span style={{ color: '#00ff88', fontSize: '18px', fontWeight: '900' }}>Change Due</span>
                        <span style={{ color: '#00ff88', fontSize: '22px', fontWeight: '900' }}>Rp{(changeDueData.change || 0).toLocaleString()}</span>
                     </div>
                  </div>

                  {/* Action Buttons */}
                  <div style={{ padding: '15px 28px 28px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                     <button
                        onClick={() => {
                           setChangeDueData(null);
                           requestAnimationFrame(() => {
                              requestAnimationFrame(() => { window.print(); });
                           });
                        }}
                        style={{ width: '100%', padding: '17px', background: '#00cc55', color: 'white', border: 'none', borderRadius: '10px', fontWeight: '900', fontSize: '17px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', boxShadow: '0 4px 20px rgba(0,204,85,0.4)', letterSpacing: '0.5px' }}
                     >
                        <Printer size={20} /> OK &mdash; CETAK STRUK
                     </button>
                     <button
                        onClick={() => { setChangeDueData(null); setReceiptData(null); }}
                        style={{ width: '100%', padding: '13px', background: 'transparent', color: '#555', border: '1px solid #2a2a2a', borderRadius: '10px', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer', letterSpacing: '0.3px' }}
                     >
                        SKIP CETAK — NEW TRANSACTION
                     </button>
                  </div>

               </div>
            </div>
         )}

         {/* MODAL HISTORY KASIR HARI INI DENGAN REPRINT FIX & DATE PICKER */}
         {showHistory && (
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.95)', zIndex: 2000, padding: '30px', display: 'flex', flexDirection: 'column' }}>
               <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                     <h2 style={{ color: '#00ff88', margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}><BoxIcon size={24} /> TRANSAKSI: </h2>
                     <input type="date" value={historyDate} onChange={e => setHistoryDate(e.target.value)} style={{ background: '#111', color: 'white', border: '1px solid #00ff88', padding: '10px', borderRadius: '10px', outline: 'none', fontWeight: 'bold', cursor: 'pointer' }} />
                  </div>
                  <X size={30} style={{ cursor: 'pointer' }} onClick={() => setShowHistory(false)} />
               </div>
               <div style={{ display: 'flex', gap: '15px', background: '#111', padding: '15px', borderRadius: '10px', color: '#888', fontSize: '12px', fontWeight: 'bold', marginBottom: '10px' }}>
                  <span style={{ flex: 1 }}>WAKTU</span><span style={{ flex: 2 }}>CUSTOMER</span><span style={{ flex: 2 }}>KAPSTER / ITEM</span><span style={{ flex: 1 }}>TOTAL</span><span style={{ width: '150px', textAlign: 'center' }}>AKSI (REPRINT)</span>
               </div>
               <div style={{ flex: 1, overflowY: 'auto' }} className="no-scrollbar">
                  {transactions.length === 0 && <p style={{ textAlign: 'center', color: '#555', marginTop: '50px' }}>Belum ada transaksi di tanggal ini.</p>}
                  {groupTransactions(transactions).map(group => {
                     let sourceLabel = <span style={{ background: '#0044cc', color: 'white', padding: '2px 5px', borderRadius: '5px', fontSize: '9px', fontWeight: 'bold' }}>WEB ONLINE</span>;
                     if ((group.customer_name || '').includes('[POS]')) sourceLabel = <span style={{ background: '#00ff88', color: 'black', padding: '2px 5px', borderRadius: '5px', fontSize: '9px', fontWeight: 'bold' }}>KASIR POS</span>;
                     if ((group.customer_name || '').includes('[MANUAL')) sourceLabel = <span style={{ background: '#00ff88', color: 'black', padding: '2px 5px', borderRadius: '5px', fontSize: '9px', fontWeight: 'bold' }}>MANUAL WA</span>;

                     const isExpanded = expandedGroup === group.key;

                     return (
                        <div key={group.key} style={{ display: 'flex', flexDirection: 'column', marginBottom: '10px' }}>
                           <div
                              onClick={() => setExpandedGroup(isExpanded ? null : group.key)}
                              style={{ display: 'flex', gap: '15px', background: '#0a0a0a', border: '1px solid #222', padding: '15px', borderRadius: '10px', alignItems: 'center', cursor: 'pointer', transition: '0.2s' }}
                           >
                              <span style={{ flex: 1, color: '#00ff88', fontWeight: 'bold' }}>{(group.booking_time || '').substring(0, 5)}</span>
                              <span style={{ flex: 2, fontSize: '12px' }}>
                                 <b style={{ color: 'white' }}>{(group.customer_name || 'Customer').replace('[POS]', '').replace('[MANUAL WA]', '').replace('[MBR]', '').trim()}</b> {sourceLabel}
                                 {group.member_id && (
                                    <span style={{ marginLeft: '8px', padding: '2px 6px', background: '#C8A24B', color: 'black', borderRadius: '4px', fontSize: '10px', fontWeight: 'bold' }}>
                                       {group.member_id}
                                    </span>
                                 )}
                                 <br />
                                 <small style={{ color: '#555' }}>{group.payment_method || '-'}</small>
                                 {group.discount_total && group.discount_total > 0 && (
                                    <small style={{ color: '#00ff88', marginLeft: '8px', fontWeight: 'bold' }}>
                                       Diskon: Rp {group.discount_total.toLocaleString()}
                                    </small>
                                 )}
                              </span>
                              <span style={{ flex: 2, fontSize: '11px', color: '#888', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                 {group.items.map(it => it.service_name).join(', ')}
                              </span>
                              <span style={{ flex: 1, fontWeight: 'bold', color: '#00ff88' }}>Rp {(group.total_price || 0).toLocaleString()}</span>
                              <div style={{ width: '150px', display: 'flex', gap: '10px', alignItems: 'center' }} onClick={e => e.stopPropagation()}>
                                 <button
                                    onClick={() => { setSelectedTx(group); setShowAuthModal(true); }}
                                    style={{ flex: 1, background: '#00ff88', color: 'black', border: 'none', padding: '10px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}
                                 >
                                    <Printer size={14} /> Reprint
                                 </button>
                                 <button
                                    onClick={() => setExpandedGroup(isExpanded ? null : group.key)}
                                    style={{ background: 'transparent', border: 'none', color: '#888', cursor: 'pointer', padding: '5px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px' }}
                                 >
                                    {isExpanded ? '▲' : '▼'}
                                 </button>
                              </div>
                           </div>

                           {isExpanded && (
                              <div style={{ background: '#111', border: '1px solid #222', borderTop: 'none', borderRadius: '0 0 10px 10px', padding: '15px', marginLeft: '10px', marginRight: '10px', boxShadow: 'inset 0 4px 10px rgba(0,0,0,0.5)' }}>
                                 <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: '10px', borderBottom: '1px solid #222', paddingBottom: '6px', marginBottom: '8px', fontSize: '11px', fontWeight: 'bold', color: '#666' }}>
                                    <span>NAMA ITEM</span>
                                    <span>KAPSTER</span>
                                    <span style={{ textAlign: 'right' }}>DISKON</span>
                                    <span style={{ textAlign: 'right' }}>HARGA AKHIR</span>
                                 </div>
                                 {group.items.map((it, idx) => {
                                    const kapster = data.kapsters.find(k => k.id === it.kapster_id);
                                    const hasDiscount = it.discount_pct > 0;
                                    return (
                                       <div key={idx} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: '10px', padding: '6px 0', borderBottom: idx < group.items.length - 1 ? '1px dashed #222' : 'none', fontSize: '12px', alignItems: 'center' }}>
                                          <span style={{ color: 'white', fontWeight: 'bold' }}>{it.service_name}</span>
                                          <span style={{ color: '#aaa' }}>{kapster?.name || '-'}</span>
                                          <span style={{ textAlign: 'right', color: it.discount_type === 'KAPSTER' ? '#ff4444' : '#00ff88', fontWeight: 'bold' }}>
                                             {hasDiscount ? it.discount_pct + '%' : '-'}
                                          </span>
                                          <span style={{ textAlign: 'right', color: '#00ff88', fontWeight: 'bold' }}>
                                             Rp {(it.total_price || 0).toLocaleString()}
                                          </span>
                                       </div>
                                    );
                                 })}
                              </div>
                           )}
                        </div>
                     )
                  })}
               </div>
            </div>
         )}

         {/* ============================================================ */}
         {/* MODAL: INPUT MODAL AWAL / UANG TIL OPERASIONAL */}
         {/* ============================================================ */}
         {showModalAwalMenu && (
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.97)', zIndex: 2500, display: 'flex', flexDirection: 'column', padding: '30px', overflowY: 'auto' }} onClick={() => setShowModalAwalMenu(false)}>
               <div style={{ margin: 'auto', width: '100%', maxWidth: '640px' }} onClick={e => e.stopPropagation()}>

                  {/* HEADER MODAL */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px' }}>
                     <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                        <div style={{ background: '#003311', border: '2px solid #00ff88', borderRadius: '15px', padding: '12px' }}>
                           <Banknote size={28} color="#00ff88" />
                        </div>
                        <div>
                           <h2 style={{ margin: 0, color: '#00ff88', fontSize: '22px', fontWeight: '900', letterSpacing: '1px' }}>MODAL AWAL / UANG TIL</h2>
                           <p style={{ margin: 0, color: '#555', fontSize: '12px' }}>Input uang operasional awal shift — tidak dihitung sebagai profit</p>
                        </div>
                     </div>
                     <X size={28} color="#888" style={{ cursor: 'pointer' }} onClick={() => setShowModalAwalMenu(false)} />
                  </div>

                  {/* DASHBOARD CASHFLOW */}
                  {(() => {
                     const sumModal = modalAwalHistory.filter(h => h.category === 'MODAL_INVESTASI').reduce((sum, item) => sum + Math.abs(parseInt(item.amount) || 0), 0);
                     const sumCashIn = transactions.filter(t => t.payment_method === 'CASH').reduce((sum, item) => sum + Math.abs(parseInt(item.total_price) || 0), 0);
                     const sumExpense = cashierExpenseHistory.filter(e => e.category !== 'MODAL_INVESTASI').reduce((sum, item) => sum + Math.abs(parseInt(item.amount) || 0), 0);
                     const currentSaldo = sumModal + sumCashIn - sumExpense;
                     return (
                        <div style={{ background: '#111', border: '1px solid #333', borderRadius: '20px', padding: '20px', marginBottom: '20px' }}>
                           <p style={{ margin: '0 0 15px', color: '#888', fontSize: '11px', fontWeight: 'bold', letterSpacing: '1px' }}>DASHBOARD CASHFLOW (HARI INI)</p>
                           <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                              <div style={{ background: 'rgba(0,255,136,0.05)', border: '1px solid rgba(0,255,136,0.2)', padding: '15px', borderRadius: '15px' }}>
                                 <p style={{ margin: '0 0 5px', fontSize: '10px', color: '#00ff88', fontWeight: 'bold' }}>(+) TOTAL MODAL AWAL</p>
                                 <p style={{ margin: 0, fontSize: '16px', fontWeight: '900', color: 'white' }}>Rp {sumModal.toLocaleString()}</p>
                              </div>
                              <div style={{ background: 'rgba(0,204,255,0.05)', border: '1px solid rgba(0,204,255,0.2)', padding: '15px', borderRadius: '15px' }}>
                                 <p style={{ margin: '0 0 5px', fontSize: '10px', color: '#00ccff', fontWeight: 'bold' }}>(+) PEMASUKAN TUNAI (CASH)</p>
                                 <p style={{ margin: 0, fontSize: '16px', fontWeight: '900', color: 'white' }}>Rp {sumCashIn.toLocaleString()}</p>
                              </div>
                              <div style={{ background: 'rgba(255,68,68,0.05)', border: '1px solid rgba(255,68,68,0.2)', padding: '15px', borderRadius: '15px', gridColumn: 'span 2' }}>
                                 <p style={{ margin: '0 0 5px', fontSize: '10px', color: '#ff4444', fontWeight: 'bold' }}>(-) PENGELUARAN KASIR / PETTY CASH</p>
                                 <p style={{ margin: 0, fontSize: '16px', fontWeight: '900', color: 'white' }}>Rp {sumExpense.toLocaleString()}</p>
                              </div>
                           </div>
                           <div style={{ background: 'linear-gradient(135deg, rgba(0,255,136,0.15), rgba(0,204,255,0.15))', border: '1px solid rgba(0,255,136,0.4)', padding: '20px', borderRadius: '15px', textAlign: 'center' }}>
                              <p style={{ margin: '0 0 5px', fontSize: '12px', color: '#00ff88', fontWeight: '900', letterSpacing: '1px' }}>💰 SISA SALDO KASIR (UANG FISIK)</p>
                              <p style={{ margin: 0, fontSize: '32px', fontWeight: '900', color: 'white' }}>Rp {currentSaldo.toLocaleString()}</p>
                           </div>
                        </div>
                     );
                  })()}

                  {/* FORM INPUT */}
                  <div style={{ background: '#0a0a0a', border: '1px solid #00ff88', borderRadius: '20px', padding: '30px', marginBottom: '20px' }}>
                     <div style={{ marginBottom: '20px' }}>
                        <label style={{ fontSize: '11px', color: '#888', fontWeight: 'bold', display: 'block', marginBottom: '10px', letterSpacing: '1px' }}>NOMINAL MODAL AWAL (Rp)</label>
                        <div style={{ position: 'relative' }}>
                           <span style={{ position: 'absolute', left: '18px', top: '50%', transform: 'translateY(-50%)', color: '#00ff88', fontWeight: '900', fontSize: '20px' }}>Rp</span>
                           <input
                              type="number"
                              value={modalAwalForm.amount}
                              onChange={e => setModalAwalForm({ ...modalAwalForm, amount: e.target.value })}
                              placeholder="0"
                              style={{ width: '100%', padding: '20px 20px 20px 60px', background: '#000', border: '2px solid #00ff88', color: '#00ff88', borderRadius: '12px', outline: 'none', fontSize: '28px', fontWeight: '900', textAlign: 'right', boxSizing: 'border-box' }}
                           />
                        </div>
                     </div>

                     {/* QUICK AMOUNT BUTTONS */}
                     <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '20px' }}>
                        {[100000, 200000, 300000, 500000].map(amt => (
                           <button key={amt} onClick={() => setModalAwalForm({ ...modalAwalForm, amount: amt })} style={{ background: modalAwalForm.amount == amt ? '#00ff88' : '#111', color: modalAwalForm.amount == amt ? 'black' : '#00ff88', border: '1px solid #00ff88', padding: '12px', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer', fontSize: '12px' }}>
                              {(amt / 1000)}rb
                           </button>
                        ))}
                     </div>

                     <div style={{ marginBottom: '25px' }}>
                        <label style={{ fontSize: '11px', color: '#888', fontWeight: 'bold', display: 'block', marginBottom: '10px', letterSpacing: '1px' }}>ID EMPLOYEE / NO HP PIC (WAJIB)</label>
                        <input
                           type="text"
                           value={modalAwalForm.pic}
                           onChange={e => setModalAwalForm({ ...modalAwalForm, pic: e.target.value })}
                           placeholder="* Masukkan ID Employee / No HP..."
                           style={{ width: '100%', padding: '15px 18px', background: '#000', border: '1px solid #444', color: 'white', borderRadius: '12px', outline: 'none', fontSize: '14px', boxSizing: 'border-box', marginBottom: '15px' }}
                        />
                        <label style={{ fontSize: '11px', color: '#888', fontWeight: 'bold', display: 'block', marginBottom: '10px', letterSpacing: '1px' }}>KETERANGAN (OPSIONAL)</label>
                        <input
                           type="text"
                           value={modalAwalForm.description}
                           onChange={e => setModalAwalForm({ ...modalAwalForm, description: e.target.value })}
                           placeholder="Contoh: Modal awal shift pagi, uang kas kecil..."
                           style={{ width: '100%', padding: '15px 18px', background: '#000', border: '1px solid #333', color: 'white', borderRadius: '12px', outline: 'none', fontSize: '14px', boxSizing: 'border-box' }}
                        />
                     </div>

                     {/* INFO BOX */}
                     <div style={{ background: '#001a0a', border: '1px dashed #00ff88', borderRadius: '10px', padding: '15px', marginBottom: '25px' }}>
                        <p style={{ margin: '0 0 5px', color: '#00ff88', fontSize: '11px', fontWeight: 'bold' }}>📌 INFORMASI PENTING</p>
                        <p style={{ margin: 0, color: '#888', fontSize: '11px', lineHeight: '1.6' }}>
                           Modal awal akan dicatat sebagai <b style={{ color: '#00ff88' }}>MODAL_INVESTASI</b> di Finance & Admin.<br />
                           ✅ Tersinkronisasi ke Finance → Biaya Operasional &amp; Financial Overview<br />
                           ✅ Tersinkronisasi ke Admin → History Finance (sebagai log)<br />
                           ⛔ <b style={{ color: 'white' }}>TIDAK dihitung</b> sebagai revenue / profit operasional studio
                        </p>
                     </div>

                     <div style={{ display: 'flex', gap: '12px' }}>
                        <button onClick={() => setShowModalAwalMenu(false)} style={{ flex: 1, padding: '18px', background: 'transparent', color: '#888', border: '1px solid #333', borderRadius: '12px', fontWeight: 'bold', cursor: 'pointer', fontSize: '14px' }}>BATAL</button>
                        <button
                           onClick={submitModalAwal}
                           disabled={isSubmittingModal || !modalAwalForm.amount || parseInt(modalAwalForm.amount) <= 0}
                           style={{ flex: 2, padding: '18px', background: isSubmittingModal ? '#333' : '#00ff88', color: isSubmittingModal ? '#888' : 'black', border: 'none', borderRadius: '12px', fontWeight: '900', cursor: isSubmittingModal ? 'not-allowed' : 'pointer', fontSize: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}
                        >
                           {isSubmittingModal ? <><Loader2 className="animate-spin" size={20} /> MENYIMPAN...</> : <><CheckCircle size={20} /> CATAT MODAL AWAL</>}
                        </button>
                     </div>
                  </div>

                  {/* ✅ RINGKASAN SALDO KASIR TIL — Dari Modal Awal vs Total Pengeluaran Entry Keuangan */}
                  <div style={{ background: 'linear-gradient(135deg, #001a0a, #002211)', border: '1px solid #00ff8844', borderRadius: '20px', padding: '20px', marginBottom: '20px' }}>
                     <p style={{ margin: '0 0 12px', fontSize: '11px', color: '#00ff88', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '1px' }}>💵 POSISI SALDO KASIR TIL — {historyDate ? new Date(historyDate + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Hari Ini'}</p>
                     <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                        <div style={{ background: 'rgba(0,255,136,0.1)', borderRadius: '12px', padding: '14px', textAlign: 'center', border: '1px solid #00ff8844' }}>
                           <p style={{ margin: '0 0 5px', fontSize: '10px', color: '#00ff88', fontWeight: '900' }}>💰 MODAL MASUK</p>
                           <p style={{ margin: 0, fontSize: '18px', fontWeight: '900', color: '#00ff88' }}>Rp {modalAwalHistory.reduce((s, i) => s + Math.abs(parseInt(i.amount || 0)), 0).toLocaleString()}</p>
                           <p style={{ margin: '3px 0 0', fontSize: '9px', color: '#555' }}>{modalAwalHistory.length} Catatan</p>
                        </div>
                        <div style={{ background: 'rgba(255,68,68,0.1)', borderRadius: '12px', padding: '14px', textAlign: 'center', border: '1px solid #ff444444' }}>
                           <p style={{ margin: '0 0 5px', fontSize: '10px', color: '#ff4444', fontWeight: '900' }}>📤 TOTAL PENGELUARAN</p>
                           <p style={{ margin: 0, fontSize: '18px', fontWeight: '900', color: '#ff4444' }}>Rp {cashierExpenseHistory.filter(e => e.category !== 'MODAL_INVESTASI').reduce((s, i) => s + Math.abs(parseInt(i.amount || 0)), 0).toLocaleString()}</p>
                           <p style={{ margin: '3px 0 0', fontSize: '9px', color: '#555' }}>{cashierExpenseHistory.filter(e => e.category !== 'MODAL_INVESTASI').length} Pos</p>
                        </div>
                        <div style={{ background: 'rgba(255,215,0,0.1)', borderRadius: '12px', padding: '14px', textAlign: 'center', border: '1px solid #00ff8844' }}>
                           <p style={{ margin: '0 0 5px', fontSize: '10px', color: '#00ff88', fontWeight: '900' }}>💎 SALDO TERSISA</p>
                           <p style={{ margin: 0, fontSize: '18px', fontWeight: '900', color: '#00ff88' }}>Rp {Math.max(0, modalAwalHistory.reduce((s, i) => s + Math.abs(parseInt(i.amount || 0)), 0) - cashierExpenseHistory.filter(e => e.category !== 'MODAL_INVESTASI').reduce((s, i) => s + Math.abs(parseInt(i.amount || 0)), 0)).toLocaleString()}</p>
                           <p style={{ margin: '3px 0 0', fontSize: '9px', color: '#555' }}>Modal - Pengeluaran</p>
                        </div>
                     </div>
                  </div>

                  {/* TABEL HISTORY MODAL AWAL HARI INI */}
                  <div style={{ background: '#0a0a0a', border: '1px solid #222', borderRadius: '20px', padding: '25px' }}>
                     <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                        <h3 style={{ margin: 0, color: '#00ff88', fontSize: '14px', fontWeight: '900', letterSpacing: '1px' }}>📋 REKAP MODAL AWAL — {historyDate ? new Date(historyDate + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Hari Ini'}</h3>
                        <span style={{ background: '#111', color: '#888', padding: '4px 12px', borderRadius: '8px', fontSize: '11px', fontWeight: 'bold' }}>{historyDate}</span>
                     </div>

                     {modalAwalHistory.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '30px', color: '#555' }}>
                           <Banknote size={40} style={{ margin: '0 auto 10px', opacity: 0.3 }} />
                           <p style={{ margin: 0, fontSize: '13px' }}>Belum ada modal awal yang dicatat hari ini</p>
                        </div>
                     ) : (
                        <>
                           {/* TABLE HEADER */}
                           <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr 120px', gap: '10px', padding: '10px 15px', background: '#111', borderRadius: '8px', marginBottom: '8px', fontSize: '10px', color: '#888', fontWeight: 'bold', letterSpacing: '1px' }}>
                              <span>WAKTU</span>
                              <span>KETERANGAN</span>
                              <span style={{ textAlign: 'right' }}>NOMINAL</span>
                           </div>
                           {/* TABLE ROWS */}
                           {modalAwalHistory.map((item, idx) => (
                              <div key={item.id || idx} style={{ display: 'grid', gridTemplateColumns: '1fr 2fr 120px', gap: '10px', padding: '12px 15px', background: '#050505', border: '1px solid #1a1a1a', borderRadius: '10px', marginBottom: '8px', alignItems: 'center' }}>
                                 <span style={{ color: '#00ff88', fontSize: '12px', fontWeight: 'bold' }}>
                                    {item.created_at ? new Date(item.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-'}
                                 </span>
                                 <span style={{ color: '#aaa', fontSize: '12px', lineHeight: '1.4' }}>
                                    {(item.description || '-').replace(/\. Ref: MDL.*/, '')}
                                 </span>
                                 <span style={{ color: '#00ff88', fontSize: '14px', fontWeight: '900', textAlign: 'right' }}>
                                    Rp {Math.abs(parseInt(item.amount || 0)).toLocaleString()}
                                 </span>
                              </div>
                           ))}
                           {/* TOTAL ROW */}
                           <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr 120px', gap: '10px', padding: '15px', background: '#001a0a', border: '1px solid #00ff88', borderRadius: '10px', marginTop: '5px' }}>
                              <span style={{ color: '#00ff88', fontWeight: '900', fontSize: '13px', gridColumn: 'span 2' }}>TOTAL MODAL AWAL HARI INI</span>
                              <span style={{ color: '#00ff88', fontSize: '18px', fontWeight: '900', textAlign: 'right' }}>
                                 Rp {modalAwalHistory.reduce((sum, item) => sum + Math.abs(parseInt(item.amount || 0)), 0).toLocaleString()}
                              </span>
                           </div>
                        </>
                     )}
                  </div>

               </div>
            </div>
         )}

         {/* ============================================================ */}
         {/* MODAL: TUKAR UANG / CASH ADVANCE KARYAWAN */}
         {/* ============================================================ */}
         {showTukarUangModal && (
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.97)', zIndex: 2500, display: 'flex', flexDirection: 'column', padding: '30px', overflowY: 'auto' }} onClick={() => setShowTukarUangModal(false)}>
               <div style={{ background: '#0a0a0a', border: '1px solid #ff4400', padding: '30px', borderRadius: '25px', width: '100%', maxWidth: '650px', margin: 'auto', display: 'flex', flexDirection: 'column' }} onClick={e => e.stopPropagation()}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                     <h3 style={{ color: '#ff4400', margin: 0, fontSize: '20px', fontWeight: '900' }}>🔄 TUKAR UANG / BON KARYAWAN</h3>
                     <X size={28} color="#888" style={{ cursor: 'pointer' }} onClick={() => setShowTukarUangModal(false)} />
                  </div>

                  <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                     <button
                        type="button"
                        onClick={() => setTukarUangForm({ ...tukarUangForm, category: 'TUKAR_UANG' })}
                        style={{ flex: 1, padding: '15px', borderRadius: '12px', border: '1px solid ' + (tukarUangForm.category === 'TUKAR_UANG' ? '#ff4400' : '#333'), background: tukarUangForm.category === 'TUKAR_UANG' ? 'rgba(255,68,0,0.15)' : 'transparent', color: tukarUangForm.category === 'TUKAR_UANG' ? '#ff4400' : '#888', fontWeight: 'bold', cursor: 'pointer', fontSize: '14px' }}
                     >
                        🔄 Tukar Uang / Kas Kecil
                     </button>
                     <button
                        type="button"
                        onClick={() => setTukarUangForm({ ...tukarUangForm, category: 'TUKAR_UANG_BON' })}
                        style={{ flex: 1, padding: '15px', borderRadius: '12px', border: '1px solid ' + (tukarUangForm.category === 'TUKAR_UANG_BON' ? '#ff4400' : '#333'), background: tukarUangForm.category === 'TUKAR_UANG_BON' ? 'rgba(255,68,0,0.15)' : 'transparent', color: tukarUangForm.category === 'TUKAR_UANG_BON' ? '#ff4400' : '#888', fontWeight: 'bold', cursor: 'pointer', fontSize: '14px' }}
                     >
                        💸 Kasbon / Bon Karyawan
                     </button>
                  </div>

                  <div style={{ background: '#111', padding: '20px', borderRadius: '15px', border: '1px solid #222', marginBottom: '20px' }}>
                     {/* 1. Pilih Karyawan */}
                     <label style={{ display: 'block', fontSize: '11px', color: '#aaa', fontWeight: 'bold', marginBottom: '8px' }}>PILIH KARYAWAN</label>
                     <select
                        value={tukarUangForm.employeeId}
                        onChange={e => {
                           const val = e.target.value;
                           if (val === 'CUSTOM') {
                              setTukarUangForm({ ...tukarUangForm, employeeId: 'CUSTOM', employeeName: '' });
                           } else {
                              const kap = data.kapsters.find(k => k.id === val);
                              setTukarUangForm({ ...tukarUangForm, employeeId: val, employeeName: kap ? kap.name : '' });
                           }
                        }}
                        style={{ width: '100%', padding: '12px', background: '#000', border: '1px solid #333', color: 'white', borderRadius: '10px', marginBottom: '15px', outline: 'none', fontSize: '14px' }}
                     >
                        <option value="">-- Pilih Karyawan --</option>
                        {data.kapsters.map(k => (
                           <option key={k.id} value={k.id}>{k.name}</option>
                        ))}
                        <option value="CUSTOM">Nama Kustom / Lainnya</option>
                     </select>

                     {tukarUangForm.employeeId === 'CUSTOM' && (
                        <div style={{ marginBottom: '15px' }}>
                           <label style={{ display: 'block', fontSize: '11px', color: '#aaa', fontWeight: 'bold', marginBottom: '8px' }}>NAMA KARYAWAN KUSTOM</label>
                           <input
                              type="text"
                              value={tukarUangForm.employeeName}
                              onChange={e => setTukarUangForm({ ...tukarUangForm, employeeName: e.target.value })}
                              placeholder="Input nama karyawan..."
                              style={{ width: '100%', padding: '12px', background: '#000', border: '1px solid #333', color: 'white', borderRadius: '10px', outline: 'none', fontSize: '14px' }}
                           />
                        </div>
                     )}

                     {/* 2. Metode (hanya untuk Tukar Uang) */}
                     {tukarUangForm.category === 'TUKAR_UANG' && (
                        <>
                           <label style={{ display: 'block', fontSize: '11px', color: '#aaa', fontWeight: 'bold', marginBottom: '8px' }}>METODE TRANSAKSI</label>
                           <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
                              <button
                                 type="button"
                                 onClick={() => setTukarUangForm({ ...tukarUangForm, method: 'TRANSFER' })}
                                 style={{ flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #ff4400', background: tukarUangForm.method === 'TRANSFER' ? 'rgba(255,68,0,0.2)' : 'transparent', color: tukarUangForm.method === 'TRANSFER' ? '#ff4400' : '#888', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px' }}
                              >
                                 📲 TRANSFER MASUK (Gigi Cash)
                              </button>
                              <button
                                 type="button"
                                 onClick={() => setTukarUangForm({ ...tukarUangForm, method: 'CASH' })}
                                 style={{ flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #ff4400', background: tukarUangForm.method === 'CASH' ? 'rgba(255,68,0,0.2)' : 'transparent', color: tukarUangForm.method === 'CASH' ? '#ff4400' : '#888', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px' }}
                              >
                                 💵 CASH MASUK (Gigi Transfer)
                              </button>
                           </div>
                        </>
                     )}

                     {/* 3. Nominal */}
                     <div style={{ marginBottom: '15px' }}>
                        <label style={{ display: 'block', fontSize: '11px', color: '#aaa', fontWeight: 'bold', marginBottom: '8px' }}>NOMINAL TRANSAKSI (Rp)</label>
                        <input
                           type="number"
                           value={tukarUangForm.amount}
                           onChange={e => setTukarUangForm({ ...tukarUangForm, amount: e.target.value })}
                           placeholder="Contoh: 50000"
                           style={{ width: '100%', padding: '12px', background: '#000', border: '1px solid #333', color: '#ff4400', borderRadius: '10px', outline: 'none', fontSize: '16px', fontWeight: 'bold' }}
                        />
                     </div>

                     {/* 4. Keterangan */}
                     <div style={{ marginBottom: '10px' }}>
                        <label style={{ display: 'block', fontSize: '11px', color: '#aaa', fontWeight: 'bold', marginBottom: '8px' }}>KETERANGAN / DESKRIPSI (Opsional)</label>
                        <textarea
                           value={tukarUangForm.description}
                           onChange={e => setTukarUangForm({ ...tukarUangForm, description: e.target.value })}
                           placeholder="Deskripsi transaksi..."
                           style={{ width: '100%', height: '60px', padding: '12px', background: '#000', border: '1px solid #333', color: 'white', borderRadius: '10px', outline: 'none', fontSize: '14px', resize: 'none' }}
                        />
                     </div>
                  </div>

                  {/* 5. Upload Bukti Transfer — hanya untuk TUKAR_UANG */}
                  {tukarUangForm.category === 'TUKAR_UANG' && (
                     <div style={{ marginBottom: '15px' }}>
                        <label style={{ display: 'block', fontSize: '11px', color: '#aaa', fontWeight: 'bold', marginBottom: '8px' }}>📎 BUKTI TRANSFER KARYAWAN (Opsional)</label>
                        {tukarUangForm.proofUrl ? (
                           <div style={{ position: 'relative', display: 'inline-block' }}>
                              <img src={tukarUangForm.proofUrl} alt="Bukti Transfer" style={{ width: '100%', maxHeight: '120px', objectFit: 'cover', borderRadius: '10px', border: '2px solid #00ff88' }} />
                              <button onClick={() => setTukarUangForm({ ...tukarUangForm, proofUrl: '' })} style={{ position: 'absolute', top: 5, right: 5, background: 'rgba(255,68,68,0.9)', color: 'white', border: 'none', borderRadius: '50%', width: '26px', height: '26px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' }}>×</button>
                              <p style={{ color: '#00ff88', fontSize: '10px', margin: '5px 0 0', textAlign: 'center' }}>✅ Bukti tersimpan</p>
                           </div>
                        ) : (
                           <label style={{ display: 'flex', alignItems: 'center', gap: '10px', border: '2px dashed #333', borderRadius: '10px', padding: '12px 16px', cursor: uploadingTukarProof ? 'not-allowed' : 'pointer', background: 'rgba(255,68,0,0.05)' }}>
                              {uploadingTukarProof ? <span style={{ color: '#888', fontSize: '12px' }}>⏳ Mengunggah...</span> : <><span style={{ fontSize: '20px' }}>📸</span><span style={{ color: '#888', fontSize: '12px' }}>Klik untuk upload screenshot bukti transfer</span></>}
                              <input type="file" accept="image/*" hidden disabled={uploadingTukarProof} onChange={handleTukarProofUpload} />
                           </label>
                        )}
                     </div>
                  )}

                  <button
                     onClick={submitTukarUang}
                     disabled={isSubmittingTukar}
                     style={{ width: '100%', padding: '18px', background: '#ff4400', color: 'white', border: 'none', borderRadius: '15px', fontWeight: '900', cursor: isSubmittingTukar ? 'not-allowed' : 'pointer', fontSize: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', marginBottom: '25px' }}
                  >
                     {isSubmittingTukar ? 'MENYIMPAN...' : '💾 SIMPAN TRANSAKSI'}
                  </button>

                  {/* HISTORY TUKAR UANG & BON */}
                  <div style={{ borderTop: '1px solid #222', paddingTop: '20px' }}>
                     <h4 style={{ color: 'white', margin: '0 0 15px', fontSize: '14px', fontWeight: 'bold' }}>📋 RIWAYAT HARI INI & BON AKTIF</h4>
                     <div style={{ maxHeight: '250px', overflowY: 'auto' }}>
                        {tukarUangHistory.length === 0 ? (
                           <p style={{ color: '#555', textAlign: 'center', fontSize: '12px' }}>Belum ada riwayat tukar uang / bon.</p>
                        ) : (
                           tukarUangHistory.map(item => {
                              const isItemBon = item.category === 'TUKAR_UANG_BON';
                              const isOutstanding = item.description.includes('[OUTSTANDING]');
                              return (
                                 <div key={item.id} style={{ background: '#111', padding: '12px 15px', borderRadius: '10px', marginBottom: '8px', border: '1px solid ' + (isOutstanding ? '#ff4400' : '#222'), display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                       <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                          <span style={{ fontSize: '11px', padding: '2px 6px', borderRadius: '4px', background: isItemBon ? 'rgba(239,68,68,0.15)' : 'rgba(99,102,241,0.15)', color: isItemBon ? '#ef4444' : '#a78bfa', fontWeight: 'bold' }}>
                                             {isItemBon ? 'BON / KASBON' : 'TUKAR UANG'}
                                          </span>
                                          <span style={{ color: '#aaa', fontSize: '11px' }}>{item.expense_date}</span>
                                       </div>
                                       <p style={{ margin: '5px 0 0', color: 'white', fontSize: '13px' }}>{item.description}</p>
                                    </div>
                                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
                                       <span style={{ color: 'white', fontWeight: 'bold', fontSize: '14px' }}>Rp {item.amount.toLocaleString()}</span>
                                       {item.receipt_url && (
                                          <a href={item.receipt_url} target="_blank" rel="noreferrer" title="Lihat Bukti Transfer">
                                             <img src={item.receipt_url} alt="Bukti" style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #00ff88', display: 'block' }} />
                                          </a>
                                       )}
                                       {isOutstanding && (
                                          <button
                                             onClick={() => handlePelunasanBon(item)}
                                             style={{ background: '#00ff88', color: 'black', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}
                                          >
                                             ✅ LUNASI BON
                                          </button>
                                       )}
                                    </div>
                                 </div>
                              );
                           })
                        )}
                     </div>
                  </div>
               </div>
            </div>
         )}

         {/* MODAL REPRINT AUTH */}
         {showAuthModal && (
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.9)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={() => setShowAuthModal(false)}>
               <div style={{ background: '#111', padding: '30px', borderRadius: '20px', border: '1px solid #00ff88', textAlign: 'center', width: '300px' }} onClick={e => e.stopPropagation()}>
                  <Lock size={40} color="#00ff88" style={{ margin: '0 auto 10px' }} />
                  <h3 style={{ color: 'white', margin: '0 0 15px' }}>OTORISASI REPRINT</h3>
                  <input type="password" value={inputReprintPass} onChange={e => setInputReprintPass(e.target.value)} style={{ width: '100%', padding: '15px', background: '#000', border: '1px solid #333', color: 'white', borderRadius: '10px', marginBottom: '15px', textAlign: 'center' }} />
                  <button onClick={handleReprintAuth} style={{ width: '100%', background: '#00ff88', color: 'black', fontWeight: 'bold', padding: '15px', border: 'none', borderRadius: '10px', marginBottom: '10px' }}>BUKA & CETAK STRUK</button>
                  <button onClick={() => setShowAuthModal(false)} style={{ width: '100%', background: 'transparent', color: '#888', fontWeight: 'bold', padding: '15px', border: '1px solid #444', borderRadius: '10px' }}>BATAL</button>
               </div>
            </div>
         )}

         {/* ============================================================ */}
         {/* MODAL: DAFTAR MEMBER BARU (CASHIER) */}
         {/* ============================================================ */}
         {showRegisterMemberModal && (
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.95)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }} onClick={() => setShowRegisterMemberModal(false)}>
               <div style={{ background: '#111', border: '1px solid #00ff88', padding: '30px', borderRadius: '25px', width: '100%', maxWidth: '400px', boxShadow: '0 20px 50px rgba(0,0,0,0.8)' }} onClick={e => e.stopPropagation()}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px' }}>
                     <h2 style={{ margin: 0, color: '#00ff88', fontSize: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <UserPlus size={24} /> DAFTAR MEMBER
                     </h2>
                     <X size={24} color="#888" style={{ cursor: 'pointer' }} onClick={() => setShowRegisterMemberModal(false)} />
                  </div>

                  <div style={{ marginBottom: '20px' }}>
                     <label style={{ fontSize: '11px', color: '#888', fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>NAMA LENGKAP</label>
                     <input
                        type="text"
                        placeholder="Nama Member"
                        value={registerMemberForm.name}
                        onChange={(e) => setRegisterMemberForm({ ...registerMemberForm, name: e.target.value })}
                        style={{ width: '100%', padding: '15px', background: '#000', border: '1px solid #333', color: 'white', borderRadius: '12px', outline: 'none', boxSizing: 'border-box' }}
                     />
                  </div>

                  <div style={{ marginBottom: '30px' }}>
                     <label style={{ fontSize: '11px', color: '#888', fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>NOMOR WHATSAPP</label>
                     <input
                        type="number"
                        placeholder="08..."
                        value={registerMemberForm.phone}
                        onChange={(e) => setRegisterMemberForm({ ...registerMemberForm, phone: e.target.value })}
                        style={{ width: '100%', padding: '15px', background: '#000', border: '1px solid #333', color: 'white', borderRadius: '12px', outline: 'none', boxSizing: 'border-box' }}
                     />
                  </div>

                  <div style={{ background: '#001a0a', border: '1px dashed #00ff88', borderRadius: '10px', padding: '15px', marginBottom: '25px' }}>
                     <p style={{ margin: '0 0 5px', color: '#00ff88', fontSize: '11px', fontWeight: 'bold' }}>📌 INFO</p>
                     <p style={{ margin: 0, color: '#888', fontSize: '11px', lineHeight: '1.6' }}>
                        Member yang didaftarkan akan otomatis sinkron ke Admin dan aktif di sesi kasir ini.
                     </p>
                  </div>

                  <button
                     onClick={submitRegisterMember}
                     disabled={isRegisteringMember || !registerMemberForm.name || !registerMemberForm.phone}
                     style={{ width: '100%', background: (registerMemberForm.name && registerMemberForm.phone) ? '#00ff88' : '#333', color: (registerMemberForm.name && registerMemberForm.phone) ? 'black' : '#888', fontWeight: '900', padding: '18px', borderRadius: '15px', border: 'none', cursor: (registerMemberForm.name && registerMemberForm.phone) ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}
                  >
                     {isRegisteringMember ? <><Loader2 className="animate-spin" size={20} /> MENYIMPAN...</> : "DAFTARKAN MEMBER"}
                  </button>
               </div>
            </div>
         )}

         {/* ============================================================ */}
         {/* MODAL: ENTRY KEUANGAN OPERASIONAL (UPGRADED PETTY CASH) */}
         {/* ============================================================ */}
         {showPettyCashMenu && (
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.95)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }} onClick={() => setShowPettyCashMenu(false)}>
               <div style={{ background: '#111', borderRadius: '25px', width: '100%', maxWidth: '550px', border: '1px solid #ff4444', overflow: 'hidden', boxShadow: '0 20px 50px rgba(0,0,0,0.8)', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }} onClick={e => e.stopPropagation()}>
                  <div style={{ background: '#1a0000', padding: '25px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #330000' }}>
                     <h2 style={{ margin: 0, color: '#ff4444', fontSize: '18px', fontWeight: '900', display: 'flex', alignItems: 'center', gap: '10px' }}><Receipt size={22} /> ENTRY KEUANGAN OPERASIONAL</h2>
                     <X onClick={() => setShowPettyCashMenu(false)} color="#ff4444" style={{ cursor: 'pointer' }} size={24} />
                  </div>
                  <div style={{ padding: '25px', display: 'flex', flexDirection: 'column', gap: '20px', overflowY: 'auto' }} className="no-scrollbar">

                     <div style={{ background: '#0a0a0a', padding: '20px', borderRadius: '15px', border: '1px dashed #333' }}>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                           <div>
                              <label style={{ fontSize: '11px', color: '#888', fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>TANGGAL TRANSAKSI</label>
                              <input type="date" value={cashierExpenseForm.expense_date} onChange={e => setCashierExpenseForm({ ...cashierExpenseForm, expense_date: e.target.value })} style={{ width: '100%', padding: '15px', background: '#000', border: '1px solid #333', color: 'white', borderRadius: '12px', outline: 'none', boxSizing: 'border-box' }} />
                           </div>
                           <div>
                              <label style={{ fontSize: '11px', color: '#888', fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>KLASIFIKASI AKUNTANSI</label>
                              <select value={cashierExpenseForm.category} onChange={e => setCashierExpenseForm({ ...cashierExpenseForm, category: e.target.value })} style={{ width: '100%', padding: '15px', background: '#000', border: '1px solid #333', color: '#00ff88', borderRadius: '12px', outline: 'none' }}>
                                 {['BIAYA KONSUMSI', 'MAINTENANCE / ALAT', 'LISTRIK', 'AIR (PDAM)', 'INTERNET / WIFI', 'SEWA GEDUNG', 'MARKETING / IKLAN', 'LAIN-LAIN'].map(c => <option key={c} value={c}>{c}</option>)}
                              </select>
                           </div>
                        </div>

                        <label style={{ fontSize: '11px', color: '#888', fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>NOMINAL (IDR)</label>
                        <input type="number" value={cashierExpenseForm.amount} onChange={e => setCashierExpenseForm({ ...cashierExpenseForm, amount: e.target.value })} placeholder="Contoh: 50000" style={{ width: '100%', padding: '15px', background: '#000', border: '1px solid #333', color: '#ff4444', fontSize: '18px', fontWeight: 'bold', borderRadius: '12px', outline: 'none', boxSizing: 'border-box', marginBottom: '15px' }} />

                        <label style={{ fontSize: '11px', color: '#888', fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>ID EMPLOYEE / NO HP PIC (WAJIB)</label>
                        <input type="text" value={cashierExpenseForm.pic} onChange={e => setCashierExpenseForm({ ...cashierExpenseForm, pic: e.target.value })} placeholder="* Masukkan ID Employee / No HP..." style={{ width: '100%', padding: '15px', background: '#000', border: '1px solid #444', color: 'white', borderRadius: '12px', outline: 'none', marginBottom: '15px', boxSizing: 'border-box' }} />

                        <label style={{ fontSize: '11px', color: '#888', fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>DESKRIPSI DETAIL (OPSIONAL)</label>
                        <input type="text" value={cashierExpenseForm.description} onChange={e => setCashierExpenseForm({ ...cashierExpenseForm, description: e.target.value })} placeholder="Contoh: Beli tisu toilet dan sabun cuci tangan" style={{ width: '100%', padding: '15px', background: '#000', border: '1px solid #333', color: 'white', borderRadius: '12px', outline: 'none', marginBottom: '15px', boxSizing: 'border-box' }} />

                        <div style={{ background: '#000', padding: '15px', borderRadius: '12px', border: '1px dashed #333', textAlign: 'center', marginBottom: '20px' }}>
                           <p style={{ fontSize: '10px', color: '#888', margin: '0 0 10px', fontWeight: 'bold' }}>LAMPIRAN BUKTI TRANSAKSI</p>
                           {cashierExpenseForm.receipt_url ? (
                              <div style={{ position: 'relative', display: 'inline-block' }}>
                                 <img src={cashierExpenseForm.receipt_url} style={{ width: '80px', borderRadius: '8px', border: '1px solid #333' }} alt="Preview" />
                                 <button onClick={() => setCashierExpenseForm({ ...cashierExpenseForm, receipt_url: null })} style={{ position: 'absolute', top: -5, right: -5, background: '#ff4444', color: 'white', border: 'none', borderRadius: '50%', width: '20px', height: '20px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={12} /></button>
                              </div>
                           ) : (
                              <label style={{ background: '#111', color: 'white', padding: '10px 20px', borderRadius: '10px', cursor: 'pointer', display: 'inline-block', fontSize: '12px', fontWeight: 'bold', border: '1px solid #222' }}>
                                 {uploadingCashierReceipt ? <Loader2 className="animate-spin" size={16} /> : <span>📷 UNGGAH FOTO NOTA</span>}
                                 <input type="file" hidden accept="image/*" onChange={handleCashierReceiptUpload} disabled={uploadingCashierReceipt} />
                              </label>
                           )}
                        </div>

                        <button onClick={submitCashierExpense} disabled={isSubmittingPettyCash || !cashierExpenseForm.amount} style={{ width: '100%', padding: '18px', background: (cashierExpenseForm.amount) ? '#ff4444' : '#333', color: (cashierExpenseForm.amount) ? 'white' : '#888', border: 'none', borderRadius: '12px', fontWeight: '900', cursor: (cashierExpenseForm.amount) ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                           {isSubmittingPettyCash ? <Loader2 className="animate-spin" size={20} /> : <Receipt size={20} />}
                           {isSubmittingPettyCash ? 'MENYIMPAN...' : 'FINALISASI DATA'}
                        </button>
                     </div>

                     <div style={{ background: '#0a0a0a', padding: '20px', borderRadius: '15px', border: '1px solid #222' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                           <h3 style={{ margin: 0, fontSize: '12px', color: '#888', fontWeight: 'bold', letterSpacing: '1px' }}>RIWAYAT TERBARU</h3>
                           <span style={{ fontSize: '10px', background: '#222', padding: '3px 8px', borderRadius: '5px', color: '#aaa' }}>{cashierExpenseHistory.length} TRX</span>
                        </div>

                        {cashierExpenseHistory.length === 0 ? <p style={{ color: '#444', fontSize: '12px', textAlign: 'center', margin: '20px 0' }}>Belum ada pengeluaran dicatat pada tanggal ini.</p> :
                           cashierExpenseHistory.map(exp => (
                              <div key={exp.id} style={{ display: 'grid', gridTemplateColumns: '80px 1fr 120px', gap: '10px', alignItems: 'center', padding: '12px 15px', background: '#050505', border: '1px solid #1a1a1a', borderRadius: '10px', marginBottom: '8px' }}>
                                 <span style={{ color: '#ff4444', fontSize: '12px', fontWeight: 'bold' }}>
                                    {exp.created_at ? new Date(exp.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-'}
                                 </span>
                                 <div>
                                    <div style={{ fontSize: '12px', color: 'white', fontWeight: 'bold', marginBottom: '2px', textTransform: 'uppercase' }}>{exp.category}</div>
                                    <div style={{ fontSize: '10px', color: '#888', lineHeight: '1.4' }}>{exp.description}</div>
                                 </div>
                                 <span style={{ color: '#ff4444', fontSize: '14px', fontWeight: '900', textAlign: 'right' }}>
                                    - Rp {(exp.amount || 0).toLocaleString()}
                                 </span>
                              </div>
                           ))
                        }
                     </div>

                  </div>
               </div>
            </div>
         )}

         {/* OMNI-LOCK PIN MODAL */}
         {pinModalForMenu && (
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.95)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
               <div style={{ background: '#111', padding: '30px', borderRadius: '20px', border: '1px solid #ff4444', textAlign: 'center', width: '300px' }}>
                  <Lock size={40} color="#ff4444" style={{ margin: '0 auto 10px' }} />
                  <h3 style={{ color: 'white', margin: '0 0 15px' }}>OTORISASI AKSES</h3>
                  <p style={{ color: '#aaa', fontSize: '12px', marginBottom: '20px' }}>Fitur ini dikunci oleh Super Admin.</p>
                  <input type="password" value={inputMenuPin} onChange={e => setInputMenuPin(e.target.value)} style={{ width: '100%', padding: '15px', background: '#000', border: '1px solid #333', color: 'white', borderRadius: '10px', marginBottom: '15px', textAlign: 'center', letterSpacing: '2px' }} placeholder="PIN CEO" />
                  <button onClick={() => { if (inputMenuPin === unlockPin) { pinModalForMenu.action(); setPinModalForMenu(null); } else { alert("PIN SALAH"); } }} style={{ width: '100%', background: '#ff4444', color: 'white', fontWeight: 'bold', padding: '15px', border: 'none', borderRadius: '10px', marginBottom: '10px' }}>BUKA AKSES</button>
                  <button onClick={() => setPinModalForMenu(null)} style={{ width: '100%', background: 'transparent', color: '#888', fontWeight: 'bold', padding: '15px', border: '1px solid #444', borderRadius: '10px' }}>BATAL</button>
               </div>
            </div>
         )}



         {/* 1000% SECURE MOBILE RESPONSIVENESS INJECTION */}
         <style>{`
            /* GLOBAL RESPONSIVE SCROLL FIXES */
            .responsive-header-actions {
               overflow-x: auto !important;
               scrollbar-width: none; /* Firefox */
               -ms-overflow-style: none;  /* IE and Edge */
            }
            .responsive-header-actions::-webkit-scrollbar {
               display: none; /* Chrome, Safari, Opera */
            }
            .responsive-header-actions > * {
               flex-shrink: 0 !important;
               white-space: nowrap !important;
            }

            /* FIX FOR ANDROID WEBVIEW SQUISHED LAYOUT */
            @media (max-width: 768px) {
               .responsive-login-container {
                  flex-direction: column !important;
                  min-height: auto !important;
                  height: 100dvh !important;
                  overflow-y: auto !important;
               }
               .responsive-login-form {
                  width: 100% !important;
                  max-width: 100% !important;
                  padding: 40px 25px !important;
                  min-height: unset !important;
                  flex: none !important;
               }
               .responsive-login-form h2 {
                  font-size: 16px !important;
               }
               .responsive-login-form button {
                  padding: 20px 0 !important;
               }
               
               /* --- HEADER RESPONSIVE --- */
               .responsive-header {
                  flex-direction: column !important;
                  align-items: flex-start !important;
                  padding: 15px 20px !important;
                  gap: 15px !important;
               }
               .responsive-header-actions {
                  width: 100% !important;
                  padding-bottom: 10px !important;
                  justify-content: flex-start !important;
               }

               /* --- PIN GRID RESPONSIVE --- */
               .responsive-pin-grid {
                  gap: 10px !important;
               }
               .responsive-pin-grid button {
                  padding: 15px 0 !important;
                  font-size: 20px !important;
               }
               
               /* --- ORDER TYPE GRID RESPONSIVE --- */
               .responsive-order-type-grid {
                  grid-template-columns: 1fr !important;
                  gap: 12px !important;
               }
               .responsive-order-type-grid button {
                  padding: 20px 15px !important;
                  font-size: 14px !important;
               }
               .responsive-order-type-grid button div {
                  font-size: 24px !important;
                  margin-bottom: 8px !important;
               }

               /* ============================================ */
               /* === POS MAIN LAYOUT — MOBILE FULL REFLOW === */
               /* ============================================ */
               .pos-main-wrapper {
                  height: 100dvh !important;
                  overflow: hidden !important;
               }

               /* Top status bar menjadi 2 baris */
               .pos-topbar {
                  flex-direction: column !important;
                  align-items: flex-start !important;
                  padding: 8px 12px !important;
                  gap: 6px !important;
               }
               .pos-topbar-left {
                  font-size: 11px !important;
                  gap: 8px !important;
               }
               .pos-topbar-left button {
                  padding: 4px 10px !important;
                  font-size: 10px !important;
               }
               .pos-topbar-right {
                  width: 100% !important;
                  overflow-x: auto !important;
                  gap: 8px !important;
                  font-size: 11px !important;
                  flex-wrap: nowrap !important;
                  padding-bottom: 4px !important;
               }

               /* Layout 2-kolom POS → Single column TABS */
               .pos-col-left {
                  display: none !important;
               }
               .pos-col-right {
                  flex: 1 !important;
                  width: 100% !important;
                  overflow: hidden !important;
               }

               /* Product grid lebih kecil di mobile */
               .pos-btn-grid {
                  height: 80px !important;
                  padding: 8px !important;
                  font-size: 11px !important;
               }
            }

            /* ============================================ */
            /* === PWA INSTALL BANNER ANIMATIONS          ===*/
            /* ============================================ */
            @keyframes pwa-slide-up {
               from { opacity: 0; transform: translateY(30px); }
               to   { opacity: 1; transform: translateY(0); }
            }
            @keyframes pwa-pulse-share {
               0%, 100% { opacity: 1; transform: scale(1); }
               50%       { opacity: 0.7; transform: scale(1.15); }
            }
            .pwa-install-banner {
               animation: pwa-slide-up 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) both;
            }
            .pwa-share-icon {
               animation: pwa-pulse-share 2s ease-in-out infinite;
            }
            @media print {
               .pwa-install-banner { display: none !important; }
            }
         `}</style>

         {/* ✅ PWA SMART INSTALL BANNER
             Muncul jika:
             - Belum standalone (belum diinstall sebagai app)
             - Belum pernah dismiss di sesi ini
             - Setelah 4 detik halaman dimuat
             iOS → Tampilkan instruksi manual Share → Add to Home Screen
             Android/Chrome → Tombol native install prompt 1-ketuk
         */}
         {showInstallBanner && !isInStandaloneMode && (
            <div
               className="pwa-install-banner no-print"
               style={{
                  position: 'fixed',
                  bottom: 20,
                  left: 12,
                  right: 12,
                  zIndex: 99999,
                  background: 'rgba(8, 8, 8, 0.97)',
                  backdropFilter: 'blur(24px)',
                  WebkitBackdropFilter: 'blur(24px)',
                  border: '1px solid rgba(255, 215, 0, 0.35)',
                  borderRadius: 20,
                  padding: '16px 18px',
                  boxShadow: '0 12px 48px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,215,0,0.08)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  maxWidth: 480,
                  margin: '0 auto',
                  boxSizing: 'border-box',
               }}
            >
               {/* ── Header Row ───────────────────────────────────────────── */}
               <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <img
                     src="/icons/icon-192.png"
                     width={46}
                     height={46}
                     alt="App Icon"
                     style={{
                        borderRadius: 12,
                        border: '2px solid rgba(255,215,0,0.55)',
                        flexShrink: 0,
                        objectFit: 'cover',
                     }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                     <div style={{
                        fontWeight: 800,
                        color: '#00ff88',
                        fontSize: 14,
                        letterSpacing: 0.3,
                        lineHeight: 1.3,
                     }}>
                        📱 Pasang App Kasir di Homescreen
                     </div>
                     <div style={{ color: '#999', fontSize: 11.5, marginTop: 2, lineHeight: 1.4 }}>
                        Akses langsung tanpa browser — buka otomatis ke halaman kasir
                     </div>
                  </div>
                  {/* Tombol dismiss X */}
                  <button
                     onClick={handleDismissInstallBanner}
                     title="Tutup"
                     style={{
                        background: 'rgba(255,255,255,0.06)',
                        border: '1px solid rgba(255,255,255,0.12)',
                        borderRadius: '50%',
                        width: 30,
                        height: 30,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        color: '#666',
                        fontSize: 16,
                        flexShrink: 0,
                        lineHeight: 1,
                     }}
                  >×</button>
               </div>

               {/* ── iOS: Instruksi Manual Step-by-Step ───────────────────── */}
               {isIOSDevice ? (
                  <div style={{
                     background: 'rgba(255,215,0,0.06)',
                     border: '1px solid rgba(255,215,0,0.2)',
                     borderRadius: 14,
                     padding: '12px 14px',
                  }}>
                     <div style={{
                        color: '#00ff88',
                        fontSize: 12,
                        fontWeight: 700,
                        marginBottom: 10,
                        letterSpacing: 0.5,
                        textTransform: 'uppercase',
                     }}>
                        Cara Pasang di iPhone / iPad:
                     </div>
                     {/* Step 1 */}
                     <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                        <div style={{
                           width: 24, height: 24, background: 'rgba(255,215,0,0.15)',
                           borderRadius: 8, display: 'flex', alignItems: 'center',
                           justifyContent: 'center', fontSize: 12, fontWeight: 800,
                           color: '#00ff88', flexShrink: 0,
                        }}>1</div>
                        <div style={{ color: '#ccc', fontSize: 12, lineHeight: 1.4 }}>
                           Tap tombol{' '}
                           <span className="pwa-share-icon" style={{
                              display: 'inline-flex', alignItems: 'center',
                              background: 'rgba(0,122,255,0.2)',
                              border: '1px solid rgba(0,122,255,0.5)',
                              borderRadius: 6, padding: '1px 7px',
                              fontSize: 14, color: '#4da6ff', fontWeight: 600,
                              verticalAlign: 'middle',
                           }}>⎙</span>{' '}
                           <strong style={{ color: '#fff' }}>Share</strong> di Safari
                        </div>
                     </div>
                     {/* Step 2 */}
                     <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                        <div style={{
                           width: 24, height: 24, background: 'rgba(255,215,0,0.15)',
                           borderRadius: 8, display: 'flex', alignItems: 'center',
                           justifyContent: 'center', fontSize: 12, fontWeight: 800,
                           color: '#00ff88', flexShrink: 0,
                        }}>2</div>
                        <div style={{ color: '#ccc', fontSize: 12, lineHeight: 1.4 }}>
                           Pilih{' '}
                           <strong style={{ color: '#00ff88' }}>&quot;Add to Home Screen&quot;</strong>
                        </div>
                     </div>
                     {/* Step 3 */}
                     <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                           width: 24, height: 24, background: 'rgba(0,255,136,0.15)',
                           borderRadius: 8, display: 'flex', alignItems: 'center',
                           justifyContent: 'center', fontSize: 12, fontWeight: 800,
                           color: '#00ff88', flexShrink: 0,
                        }}>3</div>
                        <div style={{ color: '#ccc', fontSize: 12, lineHeight: 1.4 }}>
                           Tap{' '}
                           <strong style={{ color: '#00ff88' }}>&quot;Add&quot;</strong>{' '}
                           — App kasir siap di homescreen! 🎉
                        </div>
                     </div>
                     {/* Catatan penting iOS */}
                     <div style={{
                        marginTop: 10,
                        padding: '8px 10px',
                        background: 'rgba(255,255,255,0.04)',
                        borderRadius: 8,
                        color: '#666',
                        fontSize: 10.5,
                        lineHeight: 1.5,
                     }}>
                        ⚠️ Pastikan buka halaman ini di <strong style={{ color: '#aaa' }}>Safari</strong> (bukan Chrome/Firefox) untuk fitur Add to Home Screen iOS.
                     </div>
                  </div>
               ) : (
                  /* ── Android/Chrome: Tombol Native Install ─────────────── */
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                     <button
                        onClick={handleTriggerInstallPrompt}
                        style={{
                           background: 'linear-gradient(135deg, #00ff88 0%, #FFA500 100%)',
                           color: '#000',
                           border: 'none',
                           borderRadius: 12,
                           padding: '13px 20px',
                           fontWeight: 800,
                           fontSize: 14,
                           cursor: 'pointer',
                           width: '100%',
                           letterSpacing: 0.3,
                           boxShadow: '0 4px 20px rgba(255,215,0,0.35)',
                           transition: 'opacity 0.15s',
                        }}
                        onMouseDown={e => e.currentTarget.style.opacity = '0.85'}
                        onMouseUp={e => e.currentTarget.style.opacity = '1'}
                     >
                        ⚡ Pasang Sekarang — 1 Ketuk
                     </button>
                     <button
                        onClick={handleDismissInstallBanner}
                        style={{
                           background: 'transparent',
                           border: 'none',
                           color: '#555',
                           fontSize: 12,
                           cursor: 'pointer',
                           padding: '4px',
                           textDecoration: 'underline',
                        }}
                     >
                        Nanti saja
                     </button>
                  </div>
               )}
            </div>
         )}

      </>
   );
}
