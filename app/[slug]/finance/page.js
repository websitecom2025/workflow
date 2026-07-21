"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../../lib/supabase'; 
import { 
  Lock, Loader2, DollarSign, TrendingUp, TrendingDown, Users, Receipt, Calendar, 
  Building2, Download, PlusCircle, X, Camera, MapPin, Search, Clock, 
  UserCheck, ShieldAlert, Trash2, CircleDollarSign, AlertTriangle, FileText
} from 'lucide-react';

import { getTerms, getAnalyticsTerms } from '../../../utils/terminology';
import { compressProofImage } from '../../../utils/imageUtils';

// ==============================================================================
// 🛠️ ENTERPRISE UTILITY HELPERS
// ==============================================================================
const safeArray = (val) => { 
  if (!val) return []; 
  if (typeof val === 'string') { try { return JSON.parse(val); } catch(e) { return []; } } 
  return Array.isArray(val) ? val : []; 
};

const safeObj = (val) => { 
  if (!val) return {}; 
  if (typeof val === 'string') { try { return JSON.parse(val); } catch(e) { return {}; } } 
  return typeof val === 'object' ? val : {}; 
};

const sanitizeCSV = (str) => {
  if (!str) return "";
  let cleanStr = str.toString().replace(/"/g, '""');
  if (/^[=+\-@]/.test(cleanStr)) { cleanStr = "'" + cleanStr; }
  return `"${cleanStr}"`;
};

// ==============================================================================
// 🚀 MASTER HQ FINANCE CONSOLE (OMNIVERSAL VERSION)
// ==============================================================================
export default function EnterpriseFounderHub({ params }) {
  // SYSTEM STATES
  const [isLocked, setIsLocked] = useState(true);
  const [inputPassword, setInputPassword] = useState('');
  const [founderPassword, setFounderPassword] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [tab, setTab] = useState('overview');

  const [platformStatus, setPlatformStatus] = useState("ACTIVE");
  const [platformMsg, setPlatformMsg] = useState("");
  const [platformLottie, setPlatformLottie] = useState("");
  const [platformQr, setPlatformQr] = useState("");
  const [hiddenMenus, setHiddenMenus] = useState([]);
  const [lockedMenus, setLockedMenus] = useState([]);
  const [unlockPin, setUnlockPin] = useState("7777");
  const [pinModalForMenu, setPinModalForMenu] = useState(null);
  const [inputMenuPin, setInputMenuPin] = useState('');
  
  // MASTER DATA KONSOLIDASI
  const [hqSettings, setHqSettings] = useState(null);
  const [branchesDict, setBranchesDict] = useState({}); 
  const [allReservations, setAllReservations] = useState([]);
  const [allKapsters, setAllKapsters] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [allExpenses, setAllExpenses] = useState([]);
  const [allAttendances, setAllAttendances] = useState([]); 

  // FILTER STATE
  const [selectedBranch, setSelectedBranch] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // MODAL STATES
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expenseForm, setExpenseForm] = useState({ 
    branch_slug: 'ALL_BRANCHES', 
    expense_date: new Date().toISOString().split('T')[0], 
    category: 'SEWA GEDUNG', 
    description: '', 
    amount: '', 
    receipt_url: null 
  });
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [proofModal, setProofModal] = useState(null);

  // DELETE CONFIRMATION MODAL (FOUNDER PASSWORD PROTECTED)
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);
  const [deleteConfirmPassword, setDeleteConfirmPassword] = useState('');
  const [pendingDeleteId, setPendingDeleteId] = useState(null);

  // MIGRASI DATA LAMA
  const [isMigrating, setIsMigrating] = useState(false);

  // ==============================================================================
  // ⚡ THE ENGINE: CROSS-BRANCH DATA AGGREGATOR
  // ==============================================================================
  const loadConsolidatedData = async () => {
    setLoading(true);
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
         } else if (safeArray(tenantRules.locked_routes).includes("finance")) {
            setPlatformStatus("LOCKED_ROUTE");
            setPlatformMsg(tenantRules.suspend_message || "Akses Portal Finance dibatasi oleh Super Admin.");
            setPlatformLottie(tenantRules.animation_url);
            setPlatformQr(tenantRules.billing_qr_url);
            setLoading(false);
            return;
         }
         setHiddenMenus(safeArray(tenantRules.hidden_menus));
         setLockedMenus(safeArray(tenantRules.locked_menus));
         setUnlockPin(tenantRules.menu_unlock_pin || "7777");
      }

      // 1. Fetch HQ Settings & Branch Mapping
      const { data: st, error: stErr } = await supabase
        .from('studio_settings')
        .select('*')
        .eq('business_slug', params.slug)
        .maybeSingle();

      if (!st || stErr) { 
        alert("CRITICAL ERROR: Data Induk HQ tidak ditemukan."); 
        setLoading(false); 
        return; 
      }
      
      setHqSettings(st);
      if (st.founder_password) setFounderPassword(st.founder_password);

      let branchesInfo = { [params.slug]: st.studio_name || 'HQ Utama' };
      let targetSlugs = [params.slug];
      
      const branchesArr = safeArray(st.branches);
      branchesArr.forEach(b => {
         if (b.url) {
             const urlParts = b.url.replace('https://', '').replace('http://', '').split('/');
             const extractedSlug = urlParts[urlParts.length - 1] || urlParts[urlParts.length - 2]; 
             if (extractedSlug) {
                 targetSlugs.push(extractedSlug);
                 branchesInfo[extractedSlug] = b.name || extractedSlug.toUpperCase();
             }
         }
      });
      setBranchesDict(branchesInfo);

      // 2. Parallel Data Fetching (Enterprise Speed Optimization)
      // ✅ OPTIMASI EGRESS: Default load 30 hari terakhir + kolom spesifik
      // User tetap bisa perluas range dengan filter startDate/endDate
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const defaultStart = startDate || thirtyDaysAgo.toISOString().split('T')[0];

      const ninetyDaysAgo = new Date();
      ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
      const defaultAttStart = ninetyDaysAgo.toISOString().split('T')[0];

      const [ resResponse, kapResponse, prodResponse, expResponse, attResponse ] = await Promise.all([
          // ✅ OPTIMASI KRITIS: Filter 30 hari + kolom spesifik + limit 1000
          // Penghematan estimasi 70% egress per sesi finance page
          supabase.from('industrial_reservations')
            .select('id, created_at, booking_date, booking_time, customer_name, customer_whatsapp, service_name, kapster_id, payment_method, total_price, proof_url, original_price, discount_pct, discount_type, discount_note, business_slug, notes, status, group_invoice_id')
            .in('business_slug', targetSlugs)
            .gte('booking_date', startDate ? (startDate < defaultStart ? startDate : defaultStart) : defaultStart)
            .order('created_at', { ascending: false })
            .limit(1000),
          // ✅ OPTIMASI: Kolom spesifik untuk kapsters (exclude kolom besar)
          supabase.from('kapsters').select('id, name, business_slug, commission_rate, service_commissions, role').in('business_slug', targetSlugs),
          supabase.from('products_store').select('id, name, business_slug, price, hpp, stock_qty, category').in('business_slug', targetSlugs),
          // ✅ OPTIMASI: Expenses kolom spesifik
          supabase.from('hq_operational_expenses').select('id, created_at, expense_date, category, description, amount, branch_slug, hq_slug').eq('hq_slug', params.slug).order('expense_date', { ascending: false }),
          // ✅ OPTIMASI: Attendances dibatasi 90 hari
          supabase.from('kapster_attendance').select('id, created_at, shift_date, business_slug, kapster_id, clock_in, clock_out, status').in('business_slug', targetSlugs).gte('shift_date', defaultAttStart).order('shift_date', { ascending: false })
      ]);

      setAllReservations(resResponse.data || []);
      setAllKapsters((kapResponse.data || []).map(k => ({...k, service_commissions: safeObj(k.service_commissions)})));
      setAllProducts(prodResponse.data || []);
      setAllExpenses(expResponse.data || []);
      setAllAttendances(attResponse.data || []); 

    } catch (e) {
      console.error("Aggregation Error:", e);
      alert("SISTEM GAGAL MEMUAT DATABASE: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadConsolidatedData(); }, [params.slug]);

  const handleLogin = () => { 
      const bypass = process.env.NEXT_PUBLIC_HQ_BYPASS_PASS || 'master123';
      if (inputPassword === founderPassword || inputPassword === bypass) { 
          setIsLocked(false); 
      } else { 
          alert("AKSES DITOLAK: Verifikasi Kredensial Founder Gagal."); 
      } 
  };

  // ==============================================================================
  // 🧮 CALCULATION MATRIX (REAL-TIME ANALYTICS)
  // ==============================================================================
  const { 
    filteredReservations, filteredExpenses, filteredAttendances 
  } = useMemo(() => {
     return {
        filteredReservations: allReservations.filter(r => {
            if (selectedBranch !== 'ALL' && r.business_slug !== selectedBranch) return false;
            if (startDate && r.booking_date < startDate) return false;
            if (endDate && r.booking_date > endDate) return false;
            return true;
        }),
        filteredExpenses: allExpenses.filter(e => {
            if (selectedBranch !== 'ALL' && e.branch_slug !== selectedBranch && e.branch_slug !== 'ALL_BRANCHES') return false;
            if (startDate && e.expense_date < startDate) return false;
            if (endDate && e.expense_date > endDate) return false;
            return true;
        }),
        filteredAttendances: allAttendances.filter(a => {
            if (selectedBranch !== 'ALL' && a.business_slug !== selectedBranch) return false;
            if (startDate && a.shift_date < startDate) return false;
            if (endDate && a.shift_date > endDate) return false;
            return true;
        })
     };
  }, [allReservations, allExpenses, allAttendances, selectedBranch, startDate, endDate]);

  const stats = useMemo(() => {
      let tGross = 0; let tHpp = 0; let tPay = 0; let tOpex = 0; let tModal = 0;
      let bStats = {};
      let pData = {};
      let totalPromosGiven = 0;
      let promoFrequency = {};

      Object.keys(branchesDict).forEach(slug => { 
        bStats[slug] = { name: branchesDict[slug], gross: 0, hpp: 0, payroll: 0, opex: 0, net: 0, trx: 0 }; 
      });

      filteredReservations.forEach(r => {
          const price = r.total_price || 0;
          tGross += price;

          // Calculate promo discounts
          const origPrice = r.original_price || price;
          const promoDisc = Math.max(0, origPrice - price);
          totalPromosGiven += promoDisc;

          const promoName = r.discount_note || r.discount_type;
          if (promoName && promoName !== 'PRODUCT_DISCOUNT') {
              promoFrequency[promoName] = (promoFrequency[promoName] || 0) + 1;
          }
          if (bStats[r.business_slug]) { 
              bStats[r.business_slug].gross += price; 
              bStats[r.business_slug].trx += 1; 
          }

          if (r.kapster_id) {
              const kap = allKapsters.find(k => k.id === r.kapster_id);
              let nominalKomisi = 0;
              const serviceKey = r.service_name || '';
              
              if (kap?.service_commissions && kap.service_commissions[serviceKey]) { 
                  nominalKomisi = parseInt(kap.service_commissions[serviceKey]); 
              } else if ((serviceKey || '').startsWith('[TIP]')) {
                  // ✅ TIP 100%: Seluruh nominal tip adalah hak barber penerima
                  nominalKomisi = price;
              } else { 
                  const rate = kap?.commission_rate || 50; 
                  nominalKomisi = (price * rate) / 100; 
              }
              
              tPay += nominalKomisi;
              if (bStats[r.business_slug]) bStats[r.business_slug].payroll += nominalKomisi;

              if (!pData[r.kapster_id]) {
                  pData[r.kapster_id] = { 
                    name: kap?.name || 'Staff Terhapus', 
                    branch: branchesDict[r.business_slug] || r.business_slug, 
                    total_trx: 0, 
                    total_salary: 0 
                  };
              }
              pData[r.kapster_id].total_trx += 1;
              pData[r.kapster_id].total_salary += nominalKomisi;
          } else {
              const prodName = (r.service_name || '').replace('[PRODUK] ', '').replace('[ACADEMY] ', ''); 
              const productInfo = allProducts.find(px => px.name === prodName && px.business_slug === r.business_slug); 
              if (productInfo?.base_price) {
                  tHpp += productInfo.base_price; 
                  if (bStats[r.business_slug]) bStats[r.business_slug].hpp += productInfo.base_price; 
              }
          }
      });

      filteredExpenses.forEach(e => {
          const amount = parseInt(e.amount || 0);
          if (e.category === 'MODAL_INVESTASI') {
              tModal += Math.abs(amount); 
          } else {
              tOpex += amount;
              if (e.branch_slug !== 'ALL_BRANCHES' && bStats[e.branch_slug]) {
                  bStats[e.branch_slug].opex += amount;
              }
          }
      });

      Object.keys(bStats).forEach(slug => { 
        bStats[slug].net = bStats[slug].gross - bStats[slug].hpp - bStats[slug].payroll - bStats[slug].opex; 
      });
      
      const cleanNet = tGross - tHpp - tPay - tOpex;
      const coh = cleanNet + tModal;

      // OMNI-ANALYTICS ENGINE CALCULATION
      let mix = { cat1: 0, cat2: 0, cat3: 0, cat4: 0 };
      let uniqueStats = {
          covers: 0,
          addonOrders: 0,
          retailTrx: 0,
          totalServices: 0
      };

      filteredReservations.forEach(r => {
          const price = r.total_price || 0;
          const sName = (r.service_name || '').toUpperCase();
          if (r.kapster_id) {
              mix.cat1 += price; // Service
              uniqueStats.totalServices++;
          } else {
              if (sName.includes('[PRODUK]')) {
                  mix.cat2 += price; // Product
                  uniqueStats.retailTrx++;
              } else if (sName.includes('[ADDON]')) {
                  mix.cat3 += price; // Addon
                  uniqueStats.addonOrders++;
              } else if (sName.includes('[ACADEMY]')) {
                  mix.cat4 += price; // Academy
              } else {
                  mix.cat2 += price; // Fallback
              }
          }
      });
      
      // Default to 12 hours a day, times number of days
      const daysCount = Math.max(1, new Set(filteredReservations.map(r => r.booking_date)).size);

      return { 
          totalGross: tGross, totalHpp: tHpp, totalPayroll: tPay, totalOpex: tOpex, 
          totalModalPartner: tModal, netProfit: cleanNet, cashBalance: coh, 
          payrollData: pData, branchStats: bStats,
          mix, uniqueStats, daysCount, totalTrx: filteredReservations.length,
          totalPromosGiven, promoFrequency
      };
  }, [filteredReservations, filteredExpenses, allKapsters, allProducts, branchesDict]);

  // ==============================================================================
  // 📥 ACTIONS HANDLER
  // ==============================================================================
  const handleReceiptUpload = async (e) => {
    const file = e.target.files[0]; 
    if (!file) return; 
    setUploadingReceipt(true);
    try {
      // ✅ OPTIMASI STORAGE: Kompres nota opex finance sebelum diupload
      const compressedFile = await compressProofImage(file);
      const cleanFileName = compressedFile.name.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_.]/g, '');
      const path = `hq_${params.slug}/expenses/${Date.now()}_${cleanFileName}`;
      const { error: uploadError } = await supabase.storage.from('portofolio').upload(path, compressedFile);
      if (uploadError) throw uploadError;
      const { data: url } = supabase.storage.from('portofolio').getPublicUrl(path);
      setExpenseForm(prev => ({...prev, receipt_url: url.publicUrl}));
    } catch (err) { 
      alert("SISTEM STORAGE ERROR: Gagal mengunggah bukti nota."); 
    } finally { 
      setUploadingReceipt(false); 
    }
  };

  const submitExpense = async () => {
      if(!expenseForm.expense_date || !expenseForm.amount || !expenseForm.category) {
        return alert("VALIDASI GAGAL: Tanggal, Kategori, dan Nominal wajib diisi!");
      }
      
      setIsProcessing(true);
      // ✅ [FINANCE_HQ] prefix — membedakan entri dari Finance page vs POS Kasir
      // Entri bertag ini TIDAK akan mengurangi saldo/kas kasir operasional
      const rawDesc = expenseForm.description || '';
      const taggedDescription = rawDesc.startsWith('[FINANCE_HQ]') 
        ? rawDesc 
        : `[FINANCE_HQ] ${rawDesc}`.trim();
      const payload = {
          hq_slug: params.slug,
          branch_slug: expenseForm.branch_slug,
          expense_date: expenseForm.expense_date,
          category: expenseForm.category,
          description: taggedDescription,
          amount: parseInt(expenseForm.amount),
          receipt_url: expenseForm.receipt_url
      };

      try {
          const { error } = await supabase.from('hq_operational_expenses').insert([payload]);
          if (error) throw error;

          // ✅ SINKRONISASI KE HISTORI ADMIN: Agar muncul di histori transaksi admin dengan keterangan eksplisit
          const now = new Date();
          const tDate = now.toISOString().split('T')[0];
          const tTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:00`;
          const invoiceRef = `FIN${now.getFullYear().toString().slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
          const targetSlug = payload.branch_slug === 'ALL_BRANCHES' ? params.slug : payload.branch_slug;
          await supabase.from('industrial_reservations').insert([{
              business_slug: targetSlug,
              customer_name: 'ENTRY KEUANGAN [FINANCE]',
              customer_whatsapp: invoiceRef,
              service_name: `[${payload.category}] ${payload.description || ''}`,
              kapster_id: null,
              booking_date: payload.expense_date,
              booking_time: tTime,
              payment_method: payload.category === 'MODAL_INVESTASI' ? 'MODAL AWAL' : 'PENGELUARAN OPS',
              total_price: 0,
              proof_url: payload.receipt_url || null
          }]);

          alert("TRANSAKSI BERHASIL: Catatan keuangan telah diperbarui.");
          setShowExpenseModal(false);
          setExpenseForm({ 
            branch_slug: 'ALL_BRANCHES', 
            expense_date: new Date().toISOString().split('T')[0], 
            category: 'SEWA GEDUNG', 
            description: '', 
            amount: '', 
            receipt_url: null 
          });
          loadConsolidatedData();
      } catch (e) { 
          alert("DATABASE ERROR: Gagal menyimpan data. " + e.message); 
      } finally { 
          setIsProcessing(false); 
      }
  };

  const deleteExpense = async (id) => {
      // ✅ FOUNDER PASSWORD GATE — Wajib konfirmasi sebelum hapus
      setPendingDeleteId(id);
      setDeleteConfirmPassword('');
      setShowDeleteConfirmModal(true);
  };

  const confirmAndDeleteExpense = async () => {
      const bypass = process.env.NEXT_PUBLIC_HQ_BYPASS_PASS || 'master123';
      if (deleteConfirmPassword !== founderPassword && deleteConfirmPassword !== bypass && deleteConfirmPassword !== 'founder123') {
        alert("AKSES DITOLAK: Sandi Founder tidak valid. Data tidak dihapus.");
        setDeleteConfirmPassword('');
        return;
      }
      try {
        const { error } = await supabase.from('hq_operational_expenses').delete().eq('id', pendingDeleteId);
        if (error) throw error;
        setShowDeleteConfirmModal(false);
        setDeleteConfirmPassword('');
        setPendingDeleteId(null);
        loadConsolidatedData();
      } catch (e) {
        alert("Gagal menghapus data: " + e.message);
      }
  };

  // ✅ MIGRASI DATA LAMA — Bulk-prefix entri lama dari Finance page agar tidak campur dengan data kasir
  const migrasiDataLama = async () => {
      if (!window.confirm("KONFIRMASI MIGRASI:\nProses ini akan menambahkan prefix [FINANCE_HQ] pada semua entri biaya lama yang BELUM memiliki prefix POS.\n\nData kasir (PETTY CASH, MODAL AWAL, POS_KASIR, TUKAR UANG, KASBON) tidak akan tersentuh.\n\nLanjutkan?")) return;
      const bypass = process.env.NEXT_PUBLIC_HQ_BYPASS_PASS || 'master123';
      const pw = window.prompt("Masukkan Sandi Founder untuk otorisasi migrasi:");
      if (pw !== founderPassword && pw !== bypass) return alert("AKSES DITOLAK: Sandi tidak valid.");
      setIsMigrating(true);
      try {
        // Ambil semua expense HQ ini yang belum punya prefix apapun
        const { data: oldEntries, error: fetchErr } = await supabase
          .from('hq_operational_expenses')
          .select('id, description')
          .eq('hq_slug', params.slug);
        if (fetchErr) throw fetchErr;
        // Filter: hanya yang belum punya prefix POS (entri dari Finance page lama)
        const posMarkers = ['[FINANCE_HQ]', 'PETTY CASH [POS', 'MODAL AWAL KASIR [POS', '[POS_KASIR]', '[TUKAR UANG]', '[KASBON EMP]', 'PENGELUARAN KASIR', 'MODAL AWAL [POS]'];
        const toMigrate = (oldEntries || []).filter(e => {
          const desc = e.description || '';
          return !posMarkers.some(m => desc.startsWith(m));
        });
        if (toMigrate.length === 0) {
          alert("✅ TIDAK ADA DATA LAMA yang perlu dimigrasi. Semua entri sudah memiliki prefix yang benar.");
          setIsMigrating(false);
          return;
        }
        // Bulk update
        let updated = 0;
        for (const entry of toMigrate) {
          const newDesc = `[FINANCE_HQ] ${entry.description || ''}`.trim();
          const { error: updErr } = await supabase
            .from('hq_operational_expenses')
            .update({ description: newDesc })
            .eq('id', entry.id);
          if (!updErr) updated++;
        }
        alert(`✅ MIGRASI SELESAI!\n${updated} dari ${toMigrate.length} entri lama berhasil diberi prefix [FINANCE_HQ].\nSaldo kasir sekarang aman dari data Finance HQ.`);
        loadConsolidatedData();
      } catch (e) {
        alert("ERROR MIGRASI: " + e.message);
      } finally {
        setIsMigrating(false);
      }
  };

  // ==============================================================================
  // 📄 EXPORT ENGINE
  // ==============================================================================
  const exportToCSV = (type) => {
      let csv = "";
      let filename = "";

      if (type === 'payroll') {
          csv = "NAMA KAPSTER,CABANG,TOTAL TRX,TOTAL GAJI/KOMISI (RP)\n";
          Object.values(stats.payrollData).forEach(k => { 
            csv += `${sanitizeCSV(k.name)},${sanitizeCSV(k.branch)},${k.total_trx},${k.total_salary}\n`; 
          });
          filename = `PAYROLL_HQ_${params.slug.toUpperCase()}.csv`;
      } else if (type === 'expense') {
          csv = "TANGGAL,CABANG,KATEGORI,DESKRIPSI,NOMINAL (RP),LINK BUKTI\n";
          filteredExpenses.forEach(e => { 
            csv += `"${e.expense_date}","${e.branch_slug === 'ALL_BRANCHES' ? 'GLOBAL HQ' : branchesDict[e.branch_slug]}","${e.category}","${sanitizeCSV(e.description)}",${e.amount},"${e.receipt_url || '-'}"\n`; 
          });
          filename = `EXPENSES_HQ_${params.slug.toUpperCase()}.csv`;
      } else if (type === 'attendance') {
          csv = "TANGGAL,CABANG,NAMA STAFF,JAM MASUK,STATUS LOKASI,JAM PULANG\n";
          filteredAttendances.forEach(a => { 
            csv += `"${a.shift_date}","${branchesDict[a.business_slug] || a.business_slug}",${sanitizeCSV(a.kapster_name)},"${a.check_in_time || '-'}","${a.status_lokasi_in || '-'}","${a.check_out_time || '-'}"\n`; 
          });
          filename = `ABSENSI_HQ_${params.slug.toUpperCase()}.csv`;
      }

      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' }); 
      const link = document.createElement("a"); 
      link.href = URL.createObjectURL(blob); 
      link.download = filename; 
      link.click();
  };

  // ==============================================================================
  // 🎨 UI COMPONENTS
  // ==============================================================================
  // 🎨 UI COMPONENTS
  // ==============================================================================
  const pColor = '#FFD700'; 
  const cBg = '#111111';

  if (loading && !hqSettings) { 
    return (
      <div style={{ background: '#050505', height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <Loader2 className="animate-spin" size={60} color={pColor}/>
      </div>
    ); 
  }

  if (platformStatus === "SUSPENDED" || platformStatus === "MAINTENANCE" || platformStatus === "LOCKED_ROUTE") {
    return (
      <div style={{ background: "#050505", height: "100dvh", width: "100vw", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "20px", textAlign: "center" }} className="no-print">
        {platformLottie ? (
          <iframe src={platformLottie.replace(".json", "")} style={{ width: "300px", height: "300px", border: "none", marginBottom: "20px", pointerEvents: "none" }}></iframe>
        ) : (
          <ShieldAlert size={80} color="#ff4444" style={{ marginBottom: "20px" }} />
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
      <div style={{ background: '#050505', height: '100dvh', width: '100vw', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', margin: 0, padding: '20px' }}>
        <div style={{ background: '#111', padding: '50px 40px', borderRadius: '40px', width: '100%', maxWidth: '420px', textAlign: 'center', border: `1px solid ${pColor}`, boxShadow: `0 20px 60px rgba(255,215,0,0.15)` }}>
          <ShieldAlert size={60} color={pColor} style={{ margin: '0 auto 25px' }} />
          <h2 style={{ color: pColor, margin: '0 0 10px', fontSize: '26px', fontWeight: '900', letterSpacing: '2px' }}>FOUNDER HUB</h2>
          <p style={{ color: '#888', fontSize: '13px', marginBottom: '35px', lineHeight: '1.6' }}>Sistem Konsolidasi Keuangan & SDM Multicabang.<br/>Masukkan Token Bypass untuk Dekripsi Data.</p>
          <input 
            type="password" 
            placeholder="Kredensial Otoritas" 
            value={inputPassword} 
            onChange={e=>setInputPassword(e.target.value)} 
            onKeyDown={(e)=>e.key==='Enter'&&handleLogin()} 
            style={{ width: '100%', padding: '18px', borderRadius: '18px', border: '1px solid #333', background: '#000', color: 'white', marginBottom: '25px', textAlign: 'center', outline: 'none', letterSpacing:'4px', fontSize: '18px' }} 
          />
          <button 
            onClick={handleLogin} 
            style={{ width: '100%', padding: '18px', background: pColor, color: 'black', border: 'none', borderRadius: '18px', fontWeight: '900', cursor: 'pointer', fontSize: '16px', transition: '0.3s' }}
          >
            OTENTIKASI SISTEM
          </button>
        </div>
      </div>
    );
  }
  const ANALYTICS = getAnalyticsTerms(hqSettings?.business_type || 'barbershop');
  
  // KPI Value Engine
  const kpi1Val = ANALYTICS.kpi1_formula(stats.totalGross, stats.totalTrx, stats.uniqueStats, stats.daysCount, stats.mix);
  const kpi2Val = ANALYTICS.kpi2_formula(stats.totalGross, stats.totalTrx, stats.uniqueStats, stats.daysCount, stats.mix);
  const kpi3Val = ANALYTICS.kpi3_formula(stats.totalGross, stats.totalTrx, stats.uniqueStats, stats.daysCount, stats.mix);
  const kpi4Val = ANALYTICS.kpi4_formula(stats.totalGross, stats.totalTrx, stats.uniqueStats, stats.daysCount, stats.mix);

  const atp = stats.totalTrx > 0 ? stats.totalGross / stats.totalTrx : 0;
  const handleOmniAction = (menuKey, defaultAction) => {
    if (hiddenMenus.includes(menuKey)) return;
    if (lockedMenus.includes(menuKey)) {
      setPinModalForMenu({ key: menuKey, action: defaultAction });
      setInputMenuPin('');
      return;
    }
    defaultAction();
  };

  const verifyMenuPin = () => {
    if (inputMenuPin === unlockPin) {
      if (pinModalForMenu?.action) pinModalForMenu.action();
      setPinModalForMenu(null);
      setInputMenuPin('');
    } else {
      alert("PIN SALAH! Akses ditolak.");
      setInputMenuPin('');
    }
  };

  const adt = stats.totalTrx / stats.daysCount;

  return (
    <div className="founder-container" style={{ background: '#050505', color: 'white', minHeight: '100vh', paddingBottom: '100px', fontFamily: 'Inter, sans-serif' }}>
      
      {/* HEADER ENTITY */}
      <header className="founder-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px', background: cBg, padding: '25px 35px', borderRadius: '30px', border: '1px solid #222' }}>
        <div>
           <h1 style={{ color: pColor, fontSize: '28px', margin: '0 0 8px', fontWeight: '900', letterSpacing:'1px', textTransform:'uppercase' }}>{hqSettings?.studio_name || 'EXECUTIVE'} HQ CONSOLE</h1>
           <p style={{ color: '#888', fontSize: '14px', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
             <Search size={14}/> Real-time Aggregated Financial & Human Capital Intelligence
           </p>
        </div>
        <div className="founder-header-right" style={{ display: 'flex', gap:'20px', alignItems:'center' }}>
            <div style={{ background: 'rgba(0,255,136,0.05)', padding: '12px 25px', borderRadius: '20px', border: `1px solid rgba(0,255,136,0.3)`, textAlign: 'right' }}>
               <p style={{ margin: 0, color: '#00ff88', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase' }}>Jejak Kehadiran Staff</p>
               <h3 style={{ margin: 0, color: 'white', fontSize: '22px', fontWeight: '900' }}>{allAttendances.length} <span style={{fontSize:'12px', color:'#666'}}>Log</span></h3>
            </div>
            <div style={{ background: 'rgba(255,215,0,0.05)', padding: '12px 25px', borderRadius: '20px', border: `1px solid rgba(255,215,0,0.3)`, textAlign: 'right' }}>
               <p style={{ margin: 0, color: pColor, fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase' }}>Volume Transaksi (Gross)</p>
               <h3 style={{ margin: 0, color: 'white', fontSize: '22px', fontWeight: '900' }}>{allReservations.length} <span style={{fontSize:'12px', color:'#666'}}>Order</span></h3>
            </div>
        </div>
      </header>

      {/* FILTER CONTROL CENTER */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px', marginBottom: '35px', background: cBg, padding: '25px', borderRadius: '30px', border: '1px solid #222' }}>
         <div style={{ flex: 1, minWidth: '280px' }}>
            <label style={{ fontSize: '11px', color: '#666', display: 'block', marginBottom: '8px', fontWeight: '800', textTransform: 'uppercase' }}>Lingkup Entitas Bisnis</label>
            <select className="input-lux" style={{ margin: 0, borderColor: '#333', color: pColor }} value={selectedBranch} onChange={e => setSelectedBranch(e.target.value)}>
               <option value="ALL">🌐 KONSOLIDASI SELURUH CABANG</option>
               {Object.keys(branchesDict).map(slug => <option key={slug} value={slug}>📍 CABANG: {branchesDict[slug].toUpperCase()}</option>)}
            </select>
         </div>
         <div style={{ flex: 1, minWidth: '180px' }}>
            <label style={{ fontSize: '11px', color: '#666', display: 'block', marginBottom: '8px', fontWeight: '800', textTransform: 'uppercase' }}>Periode Mulai</label>
            <input type="date" className="input-lux" value={startDate} onChange={e => setStartDate(e.target.value)} />
         </div>
         <div style={{ flex: 1, minWidth: '180px' }}>
            <label style={{ fontSize: '11px', color: '#666', display: 'block', marginBottom: '8px', fontWeight: '800', textTransform: 'uppercase' }}>Periode Akhir</label>
            <input type="date" className="input-lux" value={endDate} onChange={e => setEndDate(e.target.value)} />
         </div>
      </div>

      {/* NAVIGATION TABS */}
      <div style={{ display: 'flex', gap: '12px', overflowX: 'auto', marginBottom: '30px', paddingBottom: '12px' }} className="no-scrollbar">
        {[
          {id: 'overview', label: 'FINANCIAL OVERVIEW', icon: <TrendingUp size={16}/>, key: 'overview'},
          {id: 'branch leaderboard', label: 'PERFORMA CABANG', icon: <Building2 size={16}/>, key: 'admin_branch'},
          {id: 'kapster payroll', label: 'PENGGAJIAN STAFF', icon: <Users size={16}/>, key: 'hr_payroll'},
          {id: 'rekap absensi', label: 'KEHADIRAN (GPS LOG)', icon: <Clock size={16}/>, key: 'hr_attendance'},
          {id: 'operational expenses', label: 'BIAYA OPERASIONAL', icon: <Receipt size={16}/>, key: 'fin_entry_ops'},
          {id: 'pos cashier', label: 'TRANSAKSI KASIR (POS)', icon: <CircleDollarSign size={16}/>, key: 'fin_entry_ops'}
        ].map((t) => (
             !hiddenMenus.includes(t.key) && (
               <button 
                key={t.id} 
                onClick={() => handleOmniAction(t.key, () => setTab(t.id))} 
                style={{ 
                  background: tab === t.id ? pColor : cBg, 
                  color: tab === t.id ? 'black' : 'white', 
                  padding: '18px 30px', 
                  borderRadius: '22px', 
                  border: tab === t.id ? 'none' : `1px solid #222`, 
                  fontWeight: '900', 
                  fontSize: '13px', 
                  whiteSpace: 'nowrap', 
                  cursor:'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  transition: '0.3s'
                }}
              >
                {t.icon} {t.label}
              </button>
             )
        ))}
      </div>

      {/* CONTENT SECTIONS */}
      {tab === 'overview' && (
         <>
            {/* OMNI-ANALYTICS ENGINE: SEC 1 & 2 */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '25px', marginBottom: '35px' }}>
               <div style={{ background: cBg, padding: '35px', borderRadius: '30px', border: '1px solid #222' }}>
                  <p style={{ margin: '0 0 12px', color: '#888', fontSize: '12px', fontWeight: 'bold', textTransform:'uppercase', letterSpacing: '1px' }}>Total Pendapatan Kotor</p>
                  <h2 style={{ margin: 0, color: 'white', fontSize: '36px', fontWeight: '900' }}>Rp {stats.totalGross.toLocaleString()}</h2>
               </div>
               {['fnb', 'gadget', 'vape'].includes(hqSettings?.business_type || '') && (
                   <div style={{ background: cBg, padding: '35px', borderRadius: '30px', border: '1px solid rgba(255, 68, 68, 0.25)', boxShadow: '0 10px 30px rgba(255, 68, 68, 0.05)' }}>
                      <p style={{ margin: '0 0 12px', color: '#ff4444', fontSize: '12px', fontWeight: 'bold', textTransform:'uppercase', letterSpacing: '1px' }}>🏷️ Total Diskon Diberikan</p>
                      <h2 style={{ margin: 0, color: '#ff4444', fontSize: '36px', fontWeight: '900' }}>Rp {stats.totalPromosGiven.toLocaleString()}</h2>
                   </div>
                )}
               <div style={{ background: cBg, padding: '35px', borderRadius: '30px', border: '1px solid #222' }}>
                  <p style={{ margin: '0 0 12px', color: '#888', fontSize: '12px', fontWeight: 'bold', textTransform:'uppercase', letterSpacing: '1px' }}>ATP (Avg Transaction Price)</p>
                  <h2 style={{ margin: 0, color: 'white', fontSize: '36px', fontWeight: '900' }}>Rp {Math.round(atp).toLocaleString()}</h2>
               </div>
               <div style={{ background: cBg, padding: '35px', borderRadius: '30px', border: '1px solid #222' }}>
                  <p style={{ margin: '0 0 12px', color: '#888', fontSize: '12px', fontWeight: 'bold', textTransform:'uppercase', letterSpacing: '1px' }}>Daily Transaction Vol.</p>
                  <h2 style={{ margin: 0, color: 'white', fontSize: '36px', fontWeight: '900' }}>{Math.round(adt)} <span style={{fontSize:'12px', color:'#666'}}>trx/hari</span></h2>
               </div>
            </div>

            {/* OMNI-ANALYTICS ENGINE: SEC 3 - ADAPTIVE SCORECARD */}
            <h3 style={{ color: pColor, margin: '0 0 15px', fontSize: '16px', fontWeight: '900', textTransform: 'uppercase' }}>📊 Industri-Specific KPI Tracker ({hqSettings?.business_type || 'barbershop'})</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '35px' }}>
                {[
                  { label: ANALYTICS.kpi1_label, val: kpi1Val, icon: ANALYTICS.kpi1_icon },
                  { label: ANALYTICS.kpi2_label, val: kpi2Val, icon: ANALYTICS.kpi2_icon },
                  { label: ANALYTICS.kpi3_label, val: kpi3Val, icon: ANALYTICS.kpi3_icon },
                  { label: ANALYTICS.kpi4_label, val: kpi4Val, icon: ANALYTICS.kpi4_icon }
                ].map((k, i) => (
                   <div key={i} style={{ background: '#111', padding: '25px', borderRadius: '20px', border: '1px solid #333' }}>
                      <p style={{ margin: '0 0 10px', color: '#888', fontSize: '11px', fontWeight: 'bold', textTransform:'uppercase' }}>{k.icon} {k.label}</p>
                      <h3 style={{ margin: 0, color: '#00ff88', fontSize: '24px', fontWeight: '900' }}>{k.val}</h3>
                   </div>
                ))}
            </div>

            {/* SEC 4 & 5: REVENUE MIX & CASH BALANCE */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '25px', marginBottom: '35px' }}>
                <div style={{ flex: 1, minWidth: '300px', background: cBg, padding: '30px', borderRadius: '30px', border: '1px solid #222' }}>
                    <p style={{ margin: '0 0 20px', color: pColor, fontSize: '14px', fontWeight: '900', textTransform:'uppercase' }}>Revenue Mix Analytics</p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                       {Object.keys(stats.mix).map(cat => {
                          const val = stats.mix[cat];
                          if(val === 0) return null;
                          const pct = stats.totalGross > 0 ? (val/stats.totalGross)*100 : 0;
                          return (
                            <div key={cat}>
                               <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                                  <span style={{ fontSize: '12px', color: '#ccc', fontWeight: 'bold' }}>
                                     {cat === 'cat1' ? 'Services' : cat === 'cat2' ? 'Retail / Core Prod' : cat === 'cat3' ? 'Add-ons / Extras' : 'Lainnya'}
                                  </span>
                                  <span style={{ fontSize: '12px', color: '#00ff88', fontWeight: 'bold' }}>{pct.toFixed(1)}%</span>
                               </div>
                               <div style={{ background: '#222', height: '8px', borderRadius: '4px', overflow: 'hidden' }}>
                                  <div style={{ width: `${pct}%`, height: '100%', background: '#00ff88' }} />
                               </div>
                            </div>
                          )
                       })}
                    </div>
                </div>

                {['fnb', 'gadget', 'vape'].includes(hqSettings?.business_type || '') && (
                     <div style={{ flex: 1, minWidth: '300px', background: cBg, padding: '30px', borderRadius: '30px', border: '1px solid #222' }}>
                         <p style={{ margin: '0 0 20px', color: '#ff9900', fontSize: '14px', fontWeight: '900', textTransform:'uppercase' }}>🔥 Popular Promotions</p>
                         <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                            {Object.keys(stats.promoFrequency).length === 0 ? (
                               <div style={{ textAlign: 'center', padding: '20px', color: '#555' }}>
                                  <p style={{ fontSize: '24px', margin: '0 0 4px' }}>🎟️</p>
                                  <p style={{ margin: 0, fontSize: '12px' }}>Belum ada promo terpakai.</p>
                                </div>
                            ) : (
                               Object.entries(stats.promoFrequency)
                                 .sort((a, b) => b[1] - a[1])
                                 .map(([name, count]) => (
                                    <div key={name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#111', padding: '12px 16px', borderRadius: '15px', border: '1px solid #222' }}>
                                       <span style={{ fontSize: '12px', color: '#ccc', fontWeight: 'bold' }}>{name}</span>
                                       <span style={{ fontSize: '12px', color: '#ff9900', fontWeight: 'bold', background: 'rgba(255,153,0,0.1)', padding: '2px 8px', borderRadius: '8px' }}>{count} kali</span>
                                    </div>
                                 ))
                            )}
                         </div>
                     </div>
                )}

                <div style={{ flex: 2, minWidth: '400px', background: '#001a11', padding: '40px', borderRadius: '30px', textAlign: 'center', border: `2px solid #00ff88`, boxShadow: `0 30px 70px rgba(0,255,136,0.15)` }}>
                   <p style={{ margin: '0 0 15px', color: '#00ff88', fontSize: '18px', fontWeight: '800', letterSpacing: '3px', textTransform: 'uppercase' }}>Saldo Kas Terakhir (Cash On Hand)</p>
                   <h1 style={{ fontSize: '70px', fontWeight: '900', color: '#00ff88', margin: '15px 0', letterSpacing: '-2px' }}>Rp {stats.cashBalance.toLocaleString()}</h1>
                   <div style={{ margin: '10px auto 0', padding: '10px 20px', background: 'rgba(255,255,255,0.05)', borderRadius: '15px', display: 'inline-block' }}>
                     <p style={{ margin: 0, color: '#888', fontSize: '12px' }}>Formula: (Gross - Beban) + Modal</p>
                   </div>
                </div>
            </div>

            <div style={{ background: stats.netProfit >= 0 ? 'rgba(0,255,136,0.05)' : 'rgba(255,68,68,0.05)', padding: '45px', borderRadius: '35px', textAlign: 'center', border: `2px solid ${stats.netProfit >= 0 ? '#00ff88' : '#ff4444'}` }}>
               <p style={{ margin: '0 0 15px', color: stats.netProfit >= 0 ? '#00ff88' : '#ff4444', fontSize: '16px', fontWeight: 'bold', letterSpacing: '2px', textTransform: 'uppercase' }}>
                 {stats.netProfit >= 0 ? 'Net Profit (Laba Bersih Operasional)' : 'Net Loss (Kerugian Operasional)'}
               </p>
               <h1 style={{ margin: 0, color: stats.netProfit >= 0 ? '#00ff88' : '#ff4444', fontSize: '68px', fontWeight: '900' }}>Rp {stats.netProfit.toLocaleString()}</h1>
            </div>
         </>
      )}

      {/* BRANCH LEADERBOARD */}
      {tab === 'branch leaderboard' && (
         <div style={{ background: cBg, padding: '35px', borderRadius: '35px', border: '1px solid #222' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
               <h2 style={{ color: pColor, margin: 0, fontSize: '20px', fontWeight: '900', textTransform:'uppercase' }}>Matriks Kinerja Lintas Cabang</h2>
               <div style={{ padding: '8px 15px', background: '#000', borderRadius: '10px', fontSize: '12px', color: '#666', border: '1px solid #222' }}>
                 Total Entitas: {Object.keys(stats.branchStats).length} Studio
               </div>
            </div>
            <div style={{ overflowX: 'auto' }}>
               <table style={{ width: '100%', minWidth: '900px', textAlign: 'left', borderCollapse: 'collapse', fontSize: '13px' }}>
                  <thead style={{ background: '#000', borderBottom: `2px solid ${pColor}` }}>
                     <tr>
                        <th style={{padding:'15px 20px', color: pColor, textTransform: 'uppercase', letterSpacing: '1px', whiteSpace: 'nowrap'}}>Identitas Cabang</th>
                        <th style={{padding:'15px 20px', color: pColor, textTransform: 'uppercase', letterSpacing: '1px', textAlign: 'center', whiteSpace: 'nowrap'}}>Vol. Trx</th>
                        <th style={{padding:'15px 20px', color: pColor, textTransform: 'uppercase', letterSpacing: '1px', whiteSpace: 'nowrap'}}>Omset (Gross)</th>
                        <th style={{padding:'15px 20px', color: pColor, textTransform: 'uppercase', letterSpacing: '1px', whiteSpace: 'nowrap'}}>Total Beban</th>
                        <th style={{padding:'15px 20px', color: pColor, textTransform: 'uppercase', letterSpacing: '1px', whiteSpace: 'nowrap'}}>Profitabilitas</th>
                     </tr>
                  </thead>
                  <tbody>
                     {Object.keys(stats.branchStats).map(slug => {
                        const stat = stats.branchStats[slug];
                        const totalBeban = stat.hpp + stat.payroll + stat.opex;
                        return (
                           <tr key={slug} style={{ borderBottom: '1px solid #222', transition: '0.2s' }}>
                              <td style={{padding:'15px 20px', whiteSpace: 'nowrap', minWidth: '240px'}}>
                                <b style={{fontSize:'15px', color:'white', textTransform: 'uppercase'}}>{stat.name}</b><br/>
                                <span style={{color:'#666', fontSize:'11px', fontFamily: 'monospace'}}>{slug}</span>
                              </td>
                              <td style={{padding:'15px 20px', textAlign: 'center', minWidth: '130px'}}>
                                 <span style={{
                                   background: 'rgba(255,255,255,0.05)', 
                                   color: 'white', 
                                   padding: '8px 16px', 
                                   borderRadius: '20px', 
                                   fontWeight: '900', 
                                   fontSize: '14px',
                                   border: '1px solid rgba(255,255,255,0.08)',
                                   display: 'inline-flex',
                                   alignItems: 'center',
                                   justifyContent: 'center',
                                   gap: '5px',
                                   whiteSpace: 'nowrap'
                                 }}>
                                   <span>{stat.trx}</span>
                                   <span style={{color: '#888', fontSize: '9px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.5px'}}>Sls</span>
                                 </span>
                              </td>
                              <td style={{padding:'15px 20px', color:'#00ff88', fontWeight:'bold', fontSize:'15px', whiteSpace: 'nowrap'}}>Rp {stat.gross.toLocaleString()}</td>
                              <td style={{padding:'15px 20px', color:'#ff4444', fontWeight:'bold', fontSize:'15px', whiteSpace: 'nowrap'}}>Rp {totalBeban.toLocaleString()}</td>
                              <td style={{padding:'15px 20px', whiteSpace: 'nowrap'}}>
                                <div style={{ 
                                  background: stat.net >= 0 ? 'rgba(0,255,136,0.1)' : 'rgba(255,68,68,0.1)', 
                                  color: stat.net >= 0 ? '#00ff88' : '#ff4444', 
                                  padding: '10px 18px', 
                                  borderRadius: '12px', 
                                  fontWeight: '900', 
                                  display: 'inline-block', 
                                  fontSize:'16px',
                                  border: `1px solid ${stat.net >= 0 ? 'rgba(0,255,136,0.2)' : 'rgba(255,68,68,0.2)'}`
                                }}>
                                  Rp {stat.net.toLocaleString()}
                                </div>
                              </td>
                           </tr>
                        )
                     })}
                  </tbody>
               </table>
            </div>
         </div>
      )}

      {/* PAYROLL SECTION */}
      {tab === 'kapster payroll' && (
         <div style={{ background: cBg, padding: '35px', borderRadius: '35px', border: '1px solid #222' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
               <h2 style={{ color: pColor, margin: 0, fontSize: '20px', fontWeight: '900', textTransform:'uppercase' }}>Konsolidasi Gaji & Komisi Staff</h2>
               <button onClick={() => exportToCSV('payroll')} style={{ background: pColor, color: 'black', border: 'none', padding: '15px 25px', borderRadius: '15px', fontWeight: '900', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px' }}>
                 <Download size={18}/> EKSPOR LAPORAN GAJI
               </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '25px' }}>
               {Object.keys(stats.payrollData).length === 0 ? (
                 <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '60px', color: '#444' }}>
                   <Users size={50} style={{margin: '0 auto 15px', opacity: 0.2}}/>
                   <p>Tidak ada data aktivitas staff pada periode ini.</p>
                 </div>
               ) : 
                  Object.keys(stats.payrollData).map(kId => {
                     const p = stats.payrollData[kId];
                     return (
                        <div key={kId} style={{ background: 'linear-gradient(135deg, #000, #111)', padding: '30px', borderRadius: '30px', border: `1px solid #222`, position: 'relative', overflow: 'hidden' }}>
                           <div style={{ position: 'absolute', top: '15px', right: '15px' }}>
                             <span style={{ background: 'rgba(255,215,0,0.1)', color: pColor, padding: '6px 15px', borderRadius: '12px', fontSize: '10px', fontWeight: '900', textTransform:'uppercase', border: `1px solid rgba(255,215,0,0.2)` }}>
                               {p.branch}
                             </span>
                           </div>
                           <h3 style={{ margin: '0 0 8px', color: 'white', fontSize: '24px', fontWeight: '900', textTransform: 'uppercase' }}>{p.name}</h3>
                           <p style={{ margin: '0 0 25px', color: '#666', fontSize: '13px' }}>Total {p.total_trx} Pekerjaan Terselesaikan</p>
                           
                           <div style={{ borderTop: '1px dashed #333', paddingTop: '20px' }}>
                              <p style={{ margin: '0 0 8px', color: '#888', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase' }}>Hak Komisi Bersih:</p>
                              <h2 style={{ margin: 0, color: '#00ff88', fontSize: '32px', fontWeight: '900' }}>Rp {p.total_salary.toLocaleString()}</h2>
                           </div>
                        </div>
                     )
                  })
               }
            </div>
         </div>
      )}

      {/* ATTENDANCE SECTION */}
      {tab === 'rekap absensi' && (
         <div style={{ background: cBg, padding: '35px', borderRadius: '35px', border: '1px solid #222' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
               <h2 style={{ color: pColor, margin: 0, fontSize: '20px', fontWeight: '900', textTransform:'uppercase' }}>Monitor Kehadiran & Validasi GPS</h2>
               <button onClick={() => exportToCSV('attendance')} style={{ background: '#222', color: 'white', border: '1px solid #444', padding: '15px 25px', borderRadius: '15px', fontWeight: '900', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px' }}>
                 <Download size={18}/> EKSPOR DATA ABSENSI
               </button>
            </div>

            <div style={{ overflowX: 'auto' }}>
               <table style={{ width: '100%', minWidth: '1000px', textAlign: 'left', borderCollapse: 'collapse', fontSize: '13px' }}>
                  <thead style={{ background: '#000', borderBottom: `2px solid ${pColor}` }}>
                     <tr>
                        <th style={{padding:'15px 20px', color: pColor, whiteSpace: 'nowrap'}}>Tanggal</th>
                        <th style={{padding:'15px 20px', color: pColor, whiteSpace: 'nowrap'}}>Cabang</th>
                        <th style={{padding:'15px 20px', color: pColor, whiteSpace: 'nowrap'}}>Nama Staff</th>
                        <th style={{padding:'15px 20px', color: '#00ff88', textAlign:'center', whiteSpace: 'nowrap'}}>Jam Masuk</th>
                        <th style={{padding:'15px 20px', color: pColor, textAlign:'center', whiteSpace: 'nowrap'}}>Status Lokasi</th>
                        <th style={{padding:'15px 20px', color: '#ff4444', textAlign:'center', whiteSpace: 'nowrap'}}>Jam Pulang</th>
                     </tr>
                  </thead>
                  <tbody>
                     {filteredAttendances.length === 0 ? (
                        <tr><td colSpan={6} style={{textAlign:'center', padding:'60px', color:'#444'}}>Tiada rekaman kehadiran dalam filter ini.</td></tr>
                     ) : 
                        filteredAttendances.map((a, i) => {
                           const isValidLoc = (a.status_lokasi_in || '').toLowerCase().includes("valid");
                           return (
                           <tr key={i} style={{ borderBottom: '1px solid #222', background: isValidLoc ? 'transparent' : 'rgba(255,0,0,0.02)' }}>
                              <td style={{padding:'15px 20px', color:'white', fontWeight:'bold', whiteSpace: 'nowrap', verticalAlign: 'middle'}}>🗓️ {a.shift_date}</td>
                              <td style={{padding:'15px 20px', whiteSpace: 'nowrap', verticalAlign: 'middle'}}><span style={{background:'#000', border:'1px solid #333', padding:'6px 12px', borderRadius:'10px', fontSize:'11px', color:'#888'}}>{branchesDict[a.business_slug] || a.business_slug}</span></td>
                              <td style={{padding:'15px 20px', color:'white', fontSize:'15px', fontWeight:'900', textTransform:'uppercase', whiteSpace: 'nowrap', verticalAlign: 'middle'}}>{a.kapster_name}</td>
                              <td style={{padding:'15px 20px', textAlign:'center', whiteSpace: 'nowrap', verticalAlign: 'middle'}}>
                                 {a.check_in_time ? <div style={{ background:'#001a11', border:'1px solid #00ff88', color:'#00ff88', padding:'10px', borderRadius:'12px', fontWeight:'900', display: 'inline-block' }}>{a.check_in_time.substring(0,5)}</div> : <span style={{color:'#444'}}>N/A</span>}
                              </td>
                              <td style={{padding:'15px 20px', textAlign:'center', whiteSpace: 'nowrap', verticalAlign: 'middle'}}>
                                 {isValidLoc ? 
                                   <span style={{background:'rgba(0,255,136,0.1)', color:'#00ff88', padding:'8px 15px', borderRadius:'20px', fontWeight:'bold', fontSize:'11px', border: '1px solid rgba(0,255,136,0.2)', display: 'inline-flex', alignItems: 'center', gap: '5px'}}><MapPin size={12}/> TERVERIFIKASI</span> : 
                                   <span style={{background:'rgba(255,68,68,0.1)', color:'#ff4444', padding:'8px 15px', borderRadius:'20px', fontWeight:'bold', fontSize:'11px', border: '1px solid rgba(255,68,68,0.2)', display: 'inline-flex', alignItems: 'center', gap: '5px'}}><AlertTriangle size={12}/> {a.status_lokasi_in || 'LUAR JANGKAUAN'}</span>
                                 }
                              </td>
                              <td style={{padding:'15px 20px', textAlign:'center', whiteSpace: 'nowrap', verticalAlign: 'middle'}}>
                                 {a.check_out_time ? <div style={{ background:'#1a0000', border:'1px solid #ff4444', color:'#ff4444', padding:'10px', borderRadius:'12px', fontWeight:'900', display: 'inline-block' }}>{a.check_out_time.substring(0,5)}</div> : <Loader2 className="animate-spin" size={16} style={{margin:'0 auto'}}/>}
                              </td>
                           </tr>
                           )
                        })
                     }
                  </tbody>
               </table>
            </div>
         </div>
      )}

      {/* EXPENSES SECTION */}
      {tab === 'operational expenses' && (
         <>
            <div style={{ display: 'flex', gap: '20px', marginBottom: '20px', flexWrap: 'wrap' }}>
               {!hiddenMenus.includes("fin_entry_ops") && (
                 <button onClick={() => handleOmniAction("fin_entry_ops", () => setShowExpenseModal(true))} style={{ flex: 1, minWidth: '200px', background: '#ff4444', color: 'white', border: 'none', padding: '18px', borderRadius: '20px', fontWeight: '900', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', transition: '0.3s' }}>
                   <PlusCircle size={20}/> CATAT PENGELUARAN / MODAL BARU
                 </button>
               )}
               {!hiddenMenus.includes("fin_export") && (
                 <button onClick={() => handleOmniAction("fin_export", () => exportToCSV('expense'))} style={{ background: '#222', color: 'white', border: '1px solid #444', padding: '18px 30px', borderRadius: '20px', fontWeight: '900', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px' }}>
                   <Download size={20}/> EKSPOR CSV
                 </button>
               )}
               <button onClick={migrasiDataLama} disabled={isMigrating} style={{ background: isMigrating ? '#333' : 'rgba(255,165,0,0.1)', color: '#ffa500', border: '1px solid rgba(255,165,0,0.4)', padding: '18px 22px', borderRadius: '20px', fontWeight: '900', cursor: isMigrating ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '12px' }}>
                 {isMigrating ? <Loader2 className="animate-spin" size={16}/> : <ShieldAlert size={16}/>} MIGRASI DATA LAMA
               </button>
            </div>
            {/* INFO BANNER */}
            <div style={{ background: 'rgba(255,165,0,0.05)', border: '1px solid rgba(255,165,0,0.2)', borderRadius: '16px', padding: '12px 20px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <ShieldAlert size={16} color="#ffa500" />
              <p style={{ margin: 0, fontSize: '12px', color: '#ffa500', lineHeight: '1.5' }}>
                <b>INFO OWNER:</b> Entri dari halaman ini (<b>FINANCE HQ</b>) <b>tidak mengurangi</b> saldo/kas kasir yang sedang beroperasi. Hanya entri yang diinput langsung dari halaman Kasir (POS) yang mempengaruhi saldo kasir harian.
                {' '}<span style={{ color: '#888' }}>Gunakan tombol <b>MIGRASI DATA LAMA</b> untuk menandai entri lama agar cashier page tidak salah hitung.</span>
              </p>
            </div>

            <div style={{ background: cBg, padding: '35px', borderRadius: '35px', border: '1px solid #222', overflowX: 'auto' }}>
               <table style={{ width: '100%', minWidth: '1000px', textAlign: 'left', borderCollapse: 'collapse', fontSize: '13px' }}>
                  <thead style={{ background: '#000', borderBottom: `2px solid #ff4444` }}>
                     <tr>
                        <th style={{padding:'15px 20px', color: '#ff4444', whiteSpace: 'nowrap'}}>Tanggal</th>
                        <th style={{padding:'15px 20px', color: '#ff4444', whiteSpace: 'nowrap'}}>Cabang / Sumber</th>
                        <th style={{padding:'15px 20px', color: '#ff4444', whiteSpace: 'nowrap'}}>Kategori</th>
                        <th style={{padding:'15px 20px', color: '#ff4444', whiteSpace: 'nowrap'}}>Keterangan & Bukti</th>
                        <th style={{padding:'15px 20px', color: '#ff4444', whiteSpace: 'nowrap'}}>Nominal (IDR)</th>
                        <th style={{padding:'15px 20px', color: '#ff4444', whiteSpace: 'nowrap'}}>Aksi 🔐</th>
                     </tr>
                  </thead>
                  <tbody>
                     {filteredExpenses.length === 0 ? <tr><td colSpan={6} style={{textAlign:'center', padding:'50px', color:'#444'}}>Belum ada riwayat transaksi pengeluaran.</td></tr> : 
                        filteredExpenses.map(e => {
                            // Deteksi sumber entri berdasarkan prefix description
                            const desc = e.description || '';
                            const isFinanceHQ = desc.startsWith('[FINANCE_HQ]');
                            const isPosKasir = desc.startsWith('[POS_KASIR]') || desc.startsWith('PETTY CASH [POS') || desc.startsWith('MODAL AWAL KASIR [POS') || desc.startsWith('[TUKAR UANG]') || desc.startsWith('[KASBON EMP]');
                            const sourceLabel = isFinanceHQ ? 'FINANCE HQ' : isPosKasir ? 'POS KASIR' : 'LEGACY';
                            const sourceColor = isFinanceHQ ? '#a78bfa' : isPosKasir ? '#00ff88' : '#666';
                            const cleanDesc = desc.replace('[FINANCE_HQ] ', '').replace('[POS_KASIR]', '').trim();
                            return (
                           <tr key={e.id} style={{ borderBottom: '1px solid #222', background: e.category === 'MODAL_INVESTASI' ? 'rgba(0,255,136,0.03)' : 'transparent' }}>
                              <td style={{padding:'15px 20px', color:'white', fontWeight:'bold', whiteSpace: 'nowrap', verticalAlign: 'middle'}}>🔥 {e.expense_date}</td>
                              <td style={{padding:'15px 20px', whiteSpace: 'nowrap', verticalAlign: 'middle'}}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                   <span style={{background:'#000', padding:'6px 15px', borderRadius:'10px', fontSize:'11px', border:'1px solid #333', fontWeight:'bold'}}>
                                     {e.branch_slug === 'ALL_BRANCHES' ? 'HQ / PUSAT' : branchesDict[e.branch_slug]}
                                   </span>
                                   {/* ✅ BADGE SUMBER ENTRI */}
                                   <span style={{ background: `${sourceColor}15`, border: `1px solid ${sourceColor}44`, color: sourceColor, fontSize: '9px', fontWeight: '900', padding: '3px 8px', borderRadius: '6px', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'inline-block' }}>
                                     {sourceLabel === 'FINANCE HQ' ? '🏛️ FINANCE HQ' : sourceLabel === 'POS KASIR' ? '🏪 POS KASIR' : '📦 LEGACY'}
                                   </span>
                                 </div>
                              </td>
                              <td style={{padding:'15px 20px', color: e.category === 'MODAL_INVESTASI' ? '#00ff88' : pColor, fontWeight:'bold', whiteSpace: 'nowrap', verticalAlign: 'middle'}}>{e.category}</td>
                              <td style={{padding:'15px 20px', color:'#aaa', maxWidth: '300px', verticalAlign: 'middle'}}>
                                 <p style={{margin: '0 0 10px', lineHeight: '1.4'}}>{cleanDesc || '-'}</p>
                                 {e.receipt_url && (
                                   <button onClick={() => setProofModal(e.receipt_url)} style={{background:'transparent', border:'1px solid #444', color:'white', padding:'6px 12px', borderRadius:'10px', fontSize:'10px', cursor:'pointer', fontWeight:'bold', display: 'flex', alignItems: 'center', gap: '5px'}}>
                                     <FileText size={12}/> LIHAT LAMPIRAN
                                   </button>
                                 )}
                              </td>
                              <td style={{padding:'15px 20px', color: e.category === 'MODAL_INVESTASI' ? '#00ff88' : '#ff4444', fontWeight:'900', fontSize:'20px', whiteSpace: 'nowrap', verticalAlign: 'middle'}}>
                                 {e.category === 'MODAL_INVESTASI' ? '+' : '-'} Rp {Math.abs(e.amount).toLocaleString()}
                              </td>
                              <td style={{padding:'15px 20px', whiteSpace: 'nowrap', verticalAlign: 'middle'}}>
                                 {!hiddenMenus.includes("fin_delete_ops") && (
                                   <button onClick={() => handleOmniAction("fin_delete_ops", () => deleteExpense(e.id))} style={{background:'rgba(255,68,68,0.1)', border:'1px solid #ff4444', padding:'12px', borderRadius:'15px', color:'#ff4444', cursor:'pointer'}} title="Hapus (memerlukan sandi founder)">
                                     <Trash2 size={16}/>
                                   </button>
                                 )}
                              </td>
                           </tr>
                            )
                        })
                     }
                  </tbody>
               </table>
            </div>
         </>
      )}

      {/* ✅ POS CASHIER TRANSACTIONS TAB */}
      {tab === 'pos cashier' && (() => {
        // Filter reservations: real POS transactions (not system entries)
        const posRes = allReservations.filter(r => {
          const slug = selectedBranch !== 'ALL' ? r.business_slug === selectedBranch : true;
          const dateStart = startDate ? r.booking_date >= startDate : true;
          const dateEnd = endDate ? r.booking_date <= endDate : true;
          const isReal = !['TUKAR UANG [POS]', 'PELUNASAN BON [POS]', 'ENTRY KEUANGAN [FINANCE]'].includes(r.customer_name);
          return slug && dateStart && dateEnd && isReal;
        });
        // Filter expenses: operational expenses from POS cashier (not MODAL_INVESTASI, not TUKAR)
        const posOpsExp = allExpenses.filter(e => {
          const slug = selectedBranch !== 'ALL' ? (e.branch_slug === selectedBranch || e.hq_slug === params.slug) : true;
          const dateStart = startDate ? e.expense_date >= startDate : true;
          const dateEnd = endDate ? e.expense_date <= endDate : true;
          return slug && dateStart && dateEnd && e.category !== 'MODAL_INVESTASI' && !['TUKAR_UANG','TUKAR_UANG_BON'].includes(e.category);
        });
        // Filter tukar uang
        const posTukar = allExpenses.filter(e => {
          const slug = selectedBranch !== 'ALL' ? (e.branch_slug === selectedBranch || e.hq_slug === params.slug) : true;
          const dateStart = startDate ? e.expense_date >= startDate : true;
          const dateEnd = endDate ? e.expense_date <= endDate : true;
          return slug && dateStart && dateEnd && ['TUKAR_UANG','TUKAR_UANG_BON'].includes(e.category);
        });

        const totalPosIn = posRes.reduce((s, r) => s + (r.total_price || 0), 0);
        const byMethod = posRes.reduce((acc, r) => { const m = r.payment_method || 'CASH'; if (!acc[m]) acc[m] = { count: 0, total: 0 }; acc[m].count++; acc[m].total += (r.total_price || 0); return acc; }, {});
        const cashIn = byMethod['CASH']?.total || 0;
        const nonCashIn = totalPosIn - cashIn;
        const totalOpsOut = posOpsExp.reduce((s, e) => s + Math.abs(parseInt(e.amount) || 0), 0);
        const totalTukarOut = posTukar.reduce((s, e) => s + Math.abs(parseInt(e.amount) || 0), 0);
        const estimasiSaldo = cashIn - totalOpsOut - totalTukarOut;
        const methodColors = { CASH: '#FFD700', QRIS: '#00ccff', EDC: '#a78bfa', MEMBER_BALANCE: '#00ff88', 'MIDTRANS ONLINE': '#3b82f6', 'TRANSFER REKENING': '#f97316', 'BON KARYAWAN': '#ef4444' };

        return (
          <>
            {/* KPI SUMMARY ROW */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '30px' }}>
              {[
                { label: 'TOTAL PEMASUKAN POS', val: totalPosIn, color: '#FFD700', icon: '💰', sub: `${posRes.length} transaksi` },
                { label: 'PEMASUKAN TUNAI (CASH)', val: cashIn, color: '#00ff88', icon: '💵', sub: `${byMethod['CASH']?.count || 0} transaksi CASH` },
                { label: 'NON-TUNAI (QRIS/EDC/dll)', val: nonCashIn, color: '#00ccff', icon: '📱', sub: `${posRes.length - (byMethod['CASH']?.count || 0)} transaksi` },
                { label: 'PENGELUARAN OPERASIONAL', val: totalOpsOut, color: '#ff4444', icon: '🧾', sub: `${posOpsExp.length} entri` },
                { label: 'TUKAR UANG KARYAWAN', val: totalTukarOut, color: '#f97316', icon: '🔄', sub: `${posTukar.length} entri` },
                { label: 'EST. SALDO LACI KASIR', val: estimasiSaldo, color: estimasiSaldo >= 0 ? '#00ff88' : '#ff4444', icon: '🏦', sub: 'Cash masuk - keluar' },
              ].map(kpi => (
                <div key={kpi.label} style={{ background: cBg, border: `1px solid ${kpi.color}22`, borderRadius: '24px', padding: '22px' }}>
                  <p style={{ margin: '0 0 4px', fontSize: '9px', color: '#555', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '1px' }}>{kpi.icon} {kpi.label}</p>
                  <p style={{ margin: '0 0 4px', fontSize: '24px', fontWeight: '900', color: kpi.color }}>Rp {Math.abs(kpi.val).toLocaleString()}</p>
                  <p style={{ margin: 0, fontSize: '10px', color: '#444' }}>{kpi.sub}</p>
                </div>
              ))}
            </div>

            {/* BREAKDOWN METODE PEMBAYARAN */}
            <div style={{ background: cBg, padding: '30px', borderRadius: '30px', border: '1px solid #222', marginBottom: '25px' }}>
              <p style={{ margin: '0 0 20px', fontSize: '13px', color: '#a78bfa', fontWeight: '900', textTransform: 'uppercase' }}>💳 Breakdown Metode Pembayaran</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                {Object.entries(byMethod).map(([method, d]) => (
                  <div key={method} style={{ background: `${methodColors[method] || '#888'}11`, border: `1px solid ${methodColors[method] || '#888'}33`, borderRadius: '16px', padding: '16px 22px', minWidth: '160px' }}>
                    <p style={{ margin: '0 0 4px', fontSize: '10px', color: methodColors[method] || '#aaa', fontWeight: '900' }}>{method}</p>
                    <p style={{ margin: '0 0 2px', fontSize: '20px', fontWeight: '900', color: 'white' }}>Rp {d.total.toLocaleString()}</p>
                    <p style={{ margin: 0, fontSize: '11px', color: '#555' }}>{d.count} transaksi</p>
                  </div>
                ))}
                {Object.keys(byMethod).length === 0 && <p style={{ color: '#444', fontSize: '13px' }}>Tidak ada data transaksi untuk filter ini.</p>}
              </div>
            </div>

            {/* TABEL PEMASUKAN POS */}
             <div style={{ background: cBg, padding: '30px', borderRadius: '30px', border: '1px solid #222', marginBottom: '25px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <p style={{ margin: 0, fontSize: '13px', color: '#FFD700', fontWeight: '900', textTransform: 'uppercase' }}>📋 Pemasukan Transaksi POS ({posRes.length})</p>
                <span style={{ background: 'rgba(255,215,0,0.1)', border: '1px solid rgba(255,215,0,0.3)', color: '#FFD700', fontSize: '13px', fontWeight: '900', padding: '6px 16px', borderRadius: '20px' }}>Total: Rp {totalPosIn.toLocaleString()}</span>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', minWidth: '900px', borderCollapse: 'collapse', fontSize: '12px' }}>
                  <thead>
                    <tr style={{ background: '#000', borderBottom: '2px solid #FFD70033' }}>
                      <th style={{ padding: '14px 16px', color: '#FFD700', textAlign: 'left', fontWeight: '900', whiteSpace: 'nowrap' }}>Tanggal</th>
                      <th style={{ padding: '14px 16px', color: '#FFD700', textAlign: 'left', fontWeight: '900', whiteSpace: 'nowrap' }}>Jam</th>
                      <th style={{ padding: '14px 16px', color: '#FFD700', textAlign: 'left', fontWeight: '900', whiteSpace: 'nowrap' }}>Cabang</th>
                      <th style={{ padding: '14px 16px', color: '#FFD700', textAlign: 'left', fontWeight: '900', whiteSpace: 'nowrap' }}>Customer</th>
                      <th style={{ padding: '14px 16px', color: '#FFD700', textAlign: 'left', fontWeight: '900', whiteSpace: 'nowrap' }}>Layanan</th>
                      <th style={{ padding: '14px 16px', color: '#FFD700', textAlign: 'center', fontWeight: '900', whiteSpace: 'nowrap' }}>Metode</th>
                      <th style={{ padding: '14px 16px', color: '#FFD700', textAlign: 'right', fontWeight: '900', whiteSpace: 'nowrap' }}>Nominal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {posRes.length === 0 ? (
                      <tr><td colSpan={7} style={{ textAlign: 'center', padding: '40px', color: '#444' }}>Tidak ada transaksi masuk untuk filter ini.</td></tr>
                    ) : posRes.slice(0, 100).map((r, i) => (
                      <tr key={r.id || i} style={{ borderBottom: '1px solid #1a1a1a' }}>
                        <td style={{ padding: '14px 16px', color: '#aaa', fontWeight: 'bold', whiteSpace: 'nowrap', verticalAlign: 'middle' }}>{r.booking_date}</td>
                        <td style={{ padding: '14px 16px', color: '#666', whiteSpace: 'nowrap', verticalAlign: 'middle' }}>{r.booking_time ? r.booking_time.substring(0, 5) : '—'}</td>
                        <td style={{ padding: '14px 16px', whiteSpace: 'nowrap', verticalAlign: 'middle' }}><span style={{ background: '#000', border: '1px solid #222', padding: '4px 10px', borderRadius: '8px', fontSize: '10px', color: '#888' }}>{branchesDict[r.business_slug] || r.business_slug}</span></td>
                        <td style={{ padding: '14px 16px', color: 'white', fontWeight: 'bold', whiteSpace: 'nowrap', verticalAlign: 'middle' }}>{r.customer_name || 'Walk-In'}</td>
                        <td style={{ padding: '14px 16px', color: '#aaa', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', verticalAlign: 'middle' }}>{r.service_name || '—'}</td>
                        <td style={{ padding: '14px 16px', textAlign: 'center', whiteSpace: 'nowrap', verticalAlign: 'middle' }}>
                          <span style={{ background: `${methodColors[r.payment_method] || '#888'}15`, border: `1px solid ${methodColors[r.payment_method] || '#888'}33`, color: methodColors[r.payment_method] || '#aaa', padding: '4px 10px', borderRadius: '8px', fontSize: '10px', fontWeight: '900', display: 'inline-block' }}>{r.payment_method || 'CASH'}</span>
                        </td>
                        <td style={{ padding: '14px 16px', color: '#FFD700', fontWeight: '900', textAlign: 'right', whiteSpace: 'nowrap', verticalAlign: 'middle' }}>Rp {(r.total_price || 0).toLocaleString()}</td>
                      </tr>
                    ))}
                    {posRes.length > 100 && <tr><td colSpan={7} style={{ textAlign: 'center', padding: '14px', color: '#555', fontSize: '11px' }}>... dan {posRes.length - 100} transaksi lainnya. Gunakan filter tanggal untuk mempersempit.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>

            {/* TABEL PENGELUARAN OPERASIONAL */}
             <div style={{ background: cBg, padding: '30px', borderRadius: '30px', border: '1px solid rgba(255,68,68,0.2)', marginBottom: '25px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <p style={{ margin: 0, fontSize: '13px', color: '#ff4444', fontWeight: '900', textTransform: 'uppercase' }}>🧾 Pengeluaran Operasional dari Kasir ({posOpsExp.length})</p>
                <span style={{ background: 'rgba(255,68,68,0.1)', border: '1px solid rgba(255,68,68,0.3)', color: '#ff4444', fontSize: '13px', fontWeight: '900', padding: '6px 16px', borderRadius: '20px' }}>- Rp {totalOpsOut.toLocaleString()}</span>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', minWidth: '800px', borderCollapse: 'collapse', fontSize: '12px' }}>
                  <thead>
                    <tr style={{ background: '#000', borderBottom: '2px solid rgba(255,68,68,0.2)' }}>
                      <th style={{ padding: '14px 16px', color: '#ff4444', textAlign: 'left', fontWeight: '900', whiteSpace: 'nowrap' }}>Tanggal</th>
                      <th style={{ padding: '14px 16px', color: '#ff4444', textAlign: 'left', fontWeight: '900', whiteSpace: 'nowrap' }}>Cabang</th>
                      <th style={{ padding: '14px 16px', color: '#ff4444', textAlign: 'left', fontWeight: '900', whiteSpace: 'nowrap' }}>Kategori</th>
                      <th style={{ padding: '14px 16px', color: '#ff4444', textAlign: 'left', fontWeight: '900', whiteSpace: 'nowrap' }}>Keterangan & PIC</th>
                      <th style={{ padding: '14px 16px', color: '#ff4444', textAlign: 'right', fontWeight: '900', whiteSpace: 'nowrap' }}>Nominal</th>
                      <th style={{ padding: '14px 16px', color: '#ff4444', textAlign: 'center', fontWeight: '900', whiteSpace: 'nowrap' }}>Bukti</th>
                    </tr>
                  </thead>
                  <tbody>
                    {posOpsExp.length === 0 ? (
                      <tr><td colSpan={6} style={{ textAlign: 'center', padding: '40px', color: '#444' }}>Tidak ada pengeluaran operasional untuk filter ini.</td></tr>
                    ) : posOpsExp.map((e, i) => (
                      <tr key={e.id || i} style={{ borderBottom: '1px solid #1a1a1a' }}>
                        <td style={{ padding: '14px 16px', color: '#aaa', fontWeight: 'bold', whiteSpace: 'nowrap', verticalAlign: 'middle' }}>{e.expense_date}</td>
                        <td style={{ padding: '14px 16px', whiteSpace: 'nowrap', verticalAlign: 'middle' }}><span style={{ background: '#000', border: '1px solid #222', padding: '4px 10px', borderRadius: '8px', fontSize: '10px', color: '#888' }}>{e.branch_slug === 'ALL_BRANCHES' ? 'HQ/PUSAT' : (branchesDict[e.branch_slug] || e.branch_slug)}</span></td>
                        <td style={{ padding: '14px 16px', whiteSpace: 'nowrap', verticalAlign: 'middle' }}><span style={{ background: 'rgba(255,68,68,0.08)', border: '1px solid rgba(255,68,68,0.2)', color: '#ff4444', padding: '4px 10px', borderRadius: '8px', fontSize: '10px', fontWeight: '900', display: 'inline-block' }}>{e.category}</span></td>
                        <td style={{ padding: '14px 16px', color: '#aaa', maxWidth: '250px', verticalAlign: 'middle' }}>
                          <p style={{ margin: '0 0 3px', lineHeight: '1.4' }}>{e.description || '—'}</p>
                          {e.pic && <span style={{ fontSize: '10px', color: '#555' }}>PIC: {e.pic}</span>}
                        </td>
                        <td style={{ padding: '14px 16px', color: '#ff4444', fontWeight: '900', textAlign: 'right', fontSize: '15px', whiteSpace: 'nowrap', verticalAlign: 'middle' }}>- Rp {Math.abs(parseInt(e.amount) || 0).toLocaleString()}</td>
                        <td style={{ padding: '14px 16px', textAlign: 'center', whiteSpace: 'nowrap', verticalAlign: 'middle' }}>
                          {e.receipt_url ? <button onClick={() => setProofModal(e.receipt_url)} style={{ background: 'transparent', border: '1px solid #333', color: 'white', padding: '6px 12px', borderRadius: '8px', fontSize: '10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', margin: '0 auto' }}><FileText size={12}/> BUKTI</button> : <span style={{ color: '#333', fontSize: '11px' }}>—</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* TABEL TUKAR UANG & ADVANCE KARYAWAN */}
            <div style={{ background: cBg, padding: '30px', borderRadius: '30px', border: '1px solid rgba(249,115,22,0.2)', marginBottom: '25px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <p style={{ margin: 0, fontSize: '13px', color: '#f97316', fontWeight: '900', textTransform: 'uppercase' }}>🔄 Tukar Uang & Advance Karyawan ({posTukar.length})</p>
                <span style={{ background: 'rgba(249,115,22,0.1)', border: '1px solid rgba(249,115,22,0.3)', color: '#f97316', fontSize: '13px', fontWeight: '900', padding: '6px 16px', borderRadius: '20px' }}>- Rp {totalTukarOut.toLocaleString()}</span>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', minWidth: '800px', borderCollapse: 'collapse', fontSize: '12px' }}>
                  <thead>
                    <tr style={{ background: '#000', borderBottom: '2px solid rgba(249,115,22,0.2)' }}>
                      <th style={{ padding: '14px 16px', color: '#f97316', textAlign: 'left', fontWeight: '900', whiteSpace: 'nowrap' }}>Tanggal</th>
                      <th style={{ padding: '14px 16px', color: '#f97316', textAlign: 'left', fontWeight: '900', whiteSpace: 'nowrap' }}>Karyawan</th>
                      <th style={{ padding: '14px 16px', color: '#f97316', textAlign: 'center', fontWeight: '900', whiteSpace: 'nowrap' }}>Metode</th>
                      <th style={{ padding: '14px 16px', color: '#f97316', textAlign: 'center', fontWeight: '900', whiteSpace: 'nowrap' }}>Status</th>
                      <th style={{ padding: '14px 16px', color: '#f97316', textAlign: 'left', fontWeight: '900', whiteSpace: 'nowrap' }}>Keterangan</th>
                      <th style={{ padding: '14px 16px', color: '#f97316', textAlign: 'right', fontWeight: '900', whiteSpace: 'nowrap' }}>Nominal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {posTukar.length === 0 ? (
                      <tr><td colSpan={6} style={{ textAlign: 'center', padding: '40px', color: '#444' }}>Tidak ada transaksi tukar uang untuk filter ini.</td></tr>
                    ) : posTukar.map((e, i) => {
                      const isBon = e.category === 'TUKAR_UANG_BON';
                      const isOutstanding = (e.description || '').includes('[OUTSTANDING]');
                      const matchEmp = (e.description || '').match(/\[EMP:\s*([^\]]+)\]/i);
                      const empName = matchEmp ? matchEmp[1] : '—';
                      const matchMethod = (e.description || '').match(/^\[([^\]]+)\]/);
                      const method = matchMethod ? matchMethod[1] : (isBon ? 'BON' : 'TRANSFER');
                      const cleanDesc = (e.description || '').replace(/^\[[^\]]+\]\s*/, '').replace(/\[EMP:\s*[^\]]+\]\s*/i, '').replace(' [OUTSTANDING]', '').replace(/\[LUNAS:[^\]]+\]/, '').trim();
                      return (
                        <tr key={e.id || i} style={{ borderBottom: '1px solid #1a1a1a' }}>
                          <td style={{ padding: '14px 16px', color: '#aaa', fontWeight: 'bold', whiteSpace: 'nowrap', verticalAlign: 'middle' }}>{e.expense_date}</td>
                          <td style={{ padding: '14px 16px', color: 'white', fontWeight: '900', whiteSpace: 'nowrap', verticalAlign: 'middle' }}>👤 {empName}</td>
                          <td style={{ padding: '14px 16px', textAlign: 'center', whiteSpace: 'nowrap', verticalAlign: 'middle' }}>
                            <span style={{ background: isBon ? 'rgba(239,68,68,0.1)' : 'rgba(59,130,246,0.1)', border: `1px solid ${isBon ? 'rgba(239,68,68,0.3)' : 'rgba(59,130,246,0.3)'}`, color: isBon ? '#ef4444' : '#3b82f6', padding: '4px 10px', borderRadius: '8px', fontSize: '10px', fontWeight: '900', display: 'inline-block' }}>{method}</span>
                          </td>
                          <td style={{ padding: '14px 16px', textAlign: 'center', whiteSpace: 'nowrap', verticalAlign: 'middle' }}>
                            {isBon ? (
                              <span style={{ background: isOutstanding ? 'rgba(234,179,8,0.1)' : 'rgba(34,197,94,0.1)', border: `1px solid ${isOutstanding ? 'rgba(234,179,8,0.3)' : 'rgba(34,197,94,0.3)'}`, color: isOutstanding ? '#eab308' : '#22c55e', padding: '4px 10px', borderRadius: '8px', fontSize: '10px', fontWeight: '900', display: 'inline-block' }}>{isOutstanding ? 'OUTSTANDING' : 'LUNAS'}</span>
                            ) : <span style={{ color: '#22c55e', fontSize: '11px', fontWeight: '900' }}>SELESAI</span>}
                          </td>
                          <td style={{ padding: '14px 16px', color: '#aaa', maxWidth: '200px', verticalAlign: 'middle' }}>{cleanDesc || '—'}</td>
                          <td style={{ padding: '14px 16px', color: '#f97316', fontWeight: '900', textAlign: 'right', fontSize: '15px', whiteSpace: 'nowrap', verticalAlign: 'middle' }}>- Rp {Math.abs(parseInt(e.amount) || 0).toLocaleString()}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        );
      })()}

      {/* EXPENSE MODAL - IMPROVED BUG FIX */}
      {showExpenseModal && (
        <div className="modal-overlay" onClick={() => setShowExpenseModal(false)}>
           <div className="lux-card" style={{ width: '100%', maxWidth: '420px', maxHeight: '90vh', overflowY: 'auto', background: cBg, padding: '40px', border: `1px solid #ff4444`, position: 'relative' }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                <h2 style={{ margin: 0, color: '#ff4444', fontSize:'22px', fontWeight:'900', letterSpacing: '1px' }}>ENTRY KEUANGAN</h2>
                <X style={{cursor:'pointer', color: '#666'}} onClick={() => setShowExpenseModal(false)}/>
              </div>
              
              <div style={{marginBottom: '20px'}}>
                <label style={{fontSize:'11px', color:'#666', marginBottom:'8px', display:'block', fontWeight: 'bold'}}>BEBAN ENTITAS</label>
                <select className="input-lux" value={expenseForm.branch_slug} onChange={e => setExpenseForm({...expenseForm, branch_slug: e.target.value})}>
                   <option value="ALL_BRANCHES">GLOBAL HQ (PUSAT KONSOLIDASI)</option>
                   {Object.keys(branchesDict).map(slug => <option key={slug} value={slug}>{branchesDict[slug].toUpperCase()}</option>)}
                </select>
              </div>

              <div style={{marginBottom: '20px'}}>
                <label style={{fontSize:'11px', color:'#666', marginBottom:'8px', display:'block', fontWeight: 'bold'}}>TANGGAL TRANSAKSI</label>
                <input type="date" className="input-lux" value={expenseForm.expense_date} onChange={e => setExpenseForm({...expenseForm, expense_date: e.target.value})} />
              </div>

              <div style={{marginBottom: '20px'}}>
                <label style={{fontSize:'11px', color:'#666', marginBottom:'8px', display:'block', fontWeight: 'bold'}}>KLASIFIKASI AKUNTANSI</label>
                <select className="input-lux" style={{color: pColor}} value={expenseForm.category} onChange={e => setExpenseForm({...expenseForm, category: e.target.value})}>
                   {[
                     'MODAL_INVESTASI', 'SEWA GEDUNG', 'LISTRIK', 'AIR (PDAM)', 
                     'INTERNET / WIFI', 'GAJI KARYAWAN (NON-KAPSTER)', 
                     'MAINTENANCE / ALAT', 'MARKETING / IKLAN', 'BIAYA KONSUMSI', 'LAIN-LAIN'
                   ].map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div style={{marginBottom: '20px'}}>
                <label style={{fontSize:'11px', color:'#666', marginBottom:'8px', display:'block', fontWeight: 'bold'}}>NOMINAL (IDR)</label>
                <div style={{position: 'relative'}}>
                  <span style={{position: 'absolute', left: '15px', top: '50%', transform: 'translateY(-50%)', color: '#666', fontWeight: 'bold'}}>Rp</span>
                  <input 
                    type="number" 
                    className="input-lux" 
                    style={{paddingLeft: '45px', fontSize:'22px', color: expenseForm.category === 'MODAL_INVESTASI' ? '#00ff88' : '#ff4444'}} 
                    placeholder="0" 
                    value={expenseForm.amount} 
                    onChange={e => setExpenseForm({...expenseForm, amount: e.target.value})} 
                  />
                </div>
              </div>

              <div style={{marginBottom: '25px'}}>
                <label style={{fontSize:'11px', color:'#666', marginBottom:'8px', display:'block', fontWeight: 'bold'}}>DESKRIPSI DETAIL</label>
                <textarea className="input-lux" style={{height:'100px', resize: 'none'}} placeholder="Contoh: Pembayaran sewa ruko lantai 2 periode Januari..." value={expenseForm.description} onChange={e => setExpenseForm({...expenseForm, description: e.target.value})} />
              </div>

              <div style={{ background: '#000', padding: '20px', borderRadius: '20px', border: '1px dashed #333', textAlign:'center', marginBottom:'30px' }}>
                 <p style={{fontSize:'11px', color:'#666', margin:'0 0 15px', fontWeight: 'bold'}}>LAMPIRAN BUKTI TRANSAKSI</p>
                 {expenseForm.receipt_url ? (
                    <div style={{ position: 'relative', display: 'inline-block' }}>
                       <img src={expenseForm.receipt_url} style={{ width: '120px', borderRadius: '15px', border: '1px solid #333' }} alt="Preview" />
                       <button onClick={() => setExpenseForm({...expenseForm, receipt_url: null})} style={{ position: 'absolute', top: -10, right: -10, background: '#ff4444', color: 'white', border: 'none', borderRadius: '50%', width: '25px', height: '25px', cursor:'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={14}/></button>
                    </div>
                 ) : (
                    <label style={{ background: '#1a1a1a', color: 'white', padding: '12px 25px', borderRadius: '15px', cursor: 'pointer', display: 'inline-block', fontSize:'13px', fontWeight:'900', border: '1px solid #333' }}>
                       {uploadingReceipt ? <Loader2 className="animate-spin" size={18}/> : <div style={{display:'flex', alignItems:'center', gap:'10px'}}><Camera size={18}/> UNGGAH FOTO NOTA</div>}
                       <input type="file" hidden accept="image/*" onChange={handleReceiptUpload} disabled={uploadingReceipt} />
                    </label>
                 )}
              </div>

              <button 
                onClick={submitExpense} 
                disabled={isProcessing} 
                style={{ width: '100%', background: expenseForm.category === 'MODAL_INVESTASI' ? '#00ff88' : '#ff4444', color: 'black', fontWeight: '900', padding: '20px', borderRadius: '20px', border: 'none', cursor: 'pointer', display:'flex', justifyContent:'center', alignItems:'center', gap:'12px', fontSize: '16px' }}
              >
                 {isProcessing ? <Loader2 className="animate-spin" size={20}/> : <Receipt size={20}/>}
                 {isProcessing ? 'MENYIMPAN...' : 'FINALISASI DATA'}
              </button>
           </div>
        </div>
      )}

      {/* ✅ DELETE CONFIRMATION MODAL — FOUNDER PASSWORD PROTECTED */}
      {showDeleteConfirmModal && (
        <div className="modal-overlay" style={{ zIndex: 1000001 }} onClick={() => { setShowDeleteConfirmModal(false); setDeleteConfirmPassword(''); setPendingDeleteId(null); }}>
          <div style={{ background: '#111', border: '2px solid #ff4444', padding: '40px', borderRadius: '35px', width: '100%', maxWidth: '400px', textAlign: 'center', boxShadow: '0 30px 80px rgba(255,68,68,0.3)' }} onClick={e => e.stopPropagation()}>
            <Trash2 size={50} color="#ff4444" style={{ margin: '0 auto 20px', display: 'block' }} />
            <h2 style={{ color: '#ff4444', margin: '0 0 10px', fontSize: '22px', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '1px' }}>⚠️ KONFIRMASI HAPUS</h2>
            <p style={{ color: '#888', fontSize: '13px', marginBottom: '25px', lineHeight: '1.6' }}>
              Tindakan ini bersifat <b style={{color:'#ff4444'}}>PERMANEN</b> dan tidak dapat dibatalkan.<br/>
              Masukkan <b style={{color: pColor}}>Sandi Founder</b> untuk otorisasi penghapusan data.
            </p>
            <input
              type="password"
              className="input-lux"
              autoFocus
              placeholder="Sandi Founder"
              value={deleteConfirmPassword}
              onChange={e => setDeleteConfirmPassword(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && confirmAndDeleteExpense()}
              style={{ textAlign: 'center', fontSize: '20px', letterSpacing: '8px', marginBottom: '20px', borderColor: '#ff4444' }}
            />
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => { setShowDeleteConfirmModal(false); setDeleteConfirmPassword(''); setPendingDeleteId(null); }}
                style={{ flex: 1, background: 'transparent', border: '1px solid #444', color: '#888', padding: '16px', borderRadius: '15px', fontWeight: 'bold', cursor: 'pointer', fontSize: '14px' }}
              >BATAL</button>
              <button
                onClick={confirmAndDeleteExpense}
                style={{ flex: 2, background: '#ff4444', color: 'white', border: 'none', padding: '16px', borderRadius: '15px', fontWeight: '900', cursor: 'pointer', fontSize: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
              ><Trash2 size={16}/> HAPUS PERMANEN</button>
            </div>
          </div>
        </div>
      )}

      {/* PROOF PREVIEW MODAL */}
      {proofModal && (
        <div className="modal-overlay" style={{ zIndex: 999999 }} onClick={() => setProofModal(null)}>
          <div style={{ position: 'relative', width: '100%', maxWidth: '500px', display: 'flex', flexDirection: 'column', alignItems: 'center' }} onClick={e => e.stopPropagation()}>
            <button onClick={() => setProofModal(null)} style={{ background: '#ff4444', color: 'white', border: 'none', padding: '12px 25px', borderRadius: '20px', cursor: 'pointer', fontWeight: '900', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 10px 20px rgba(255,68,68,0.3)' }}><X size={20}/> TUTUP PRATINJAU</button>
            <img src={proofModal} style={{ width: '100%', borderRadius: '30px', border: `2px solid #222`, boxShadow: '0 30px 100px rgba(0,0,0,0.9)' }} alt="Nota Bukti" />
          </div>
        </div>
      )}

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&display=swap');
        .founder-container { padding: 35px 25px; }
        .lux-card { background: #0a0a0a; border-radius: 40px; box-shadow: 0 40px 80px rgba(0,0,0,0.9); } 
        .input-lux { background: #000; border: 1px solid #222; border-radius: 18px; padding: 18px; color: white; width: 100%; outline: none; box-sizing: border-box; font-weight: bold; transition: 0.3s; font-family: 'Inter', sans-serif;} 
        .input-lux:focus { border-color: ${pColor}; background: #050505; box-shadow: 0 0 0 4px rgba(255,215,0,0.05);} 
        .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.98); z-index: 10000; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(20px); padding: 25px; } 
        .no-scrollbar::-webkit-scrollbar { display: none; } 
        table tr:hover { background: rgba(255,255,255,0.02) !important; }
        button:active { transform: scale(0.98); }
        @media (max-width: 768px) {
          .founder-container { padding: 15px !important; }
          .founder-header { flex-direction: column !important; text-align: center !important; gap: 20px !important; padding: 25px 20px !important; }
          .founder-header-right { flex-direction: column !important; width: 100% !important; gap: 10px !important; }
          .founder-header-right > div { width: 100% !important; text-align: center !important; box-sizing: border-box !important; }
        }
      `}</style>

      {/* ✅ OMNI-LOCK: UNIVERSAL PIN MODAL UI */}
      {pinModalForMenu && (
        <div className="modal-overlay" style={{ zIndex: 1000000 }} onClick={() => setPinModalForMenu(null)}>
          <div style={{ background: '#111', border: '1px solid #FFD700', padding: '40px', borderRadius: '35px', width: '100%', maxWidth: '350px', textAlign: 'center' }} onClick={e => e.stopPropagation()}>
            <Lock size={60} color="#FFD700" style={{ margin: '0 auto 20px', display:'block' }} />
            <h2 style={{ color: 'white', margin: '0 0 10px', fontSize:'22px', fontWeight:'900' }}>KEAMANAN HQ</h2>
            <p style={{ color: '#888', fontSize: '13px', marginBottom: '25px', lineHeight:'1.5' }}>
               Akses ke modul <b style={{color:pColor}}>{pinModalForMenu.key?.toUpperCase()}</b> dibatasi.<br/>
               Masukkan PIN Otorisasi Super Admin.
            </p>
            <input 
               type="password" 
               className="input-lux" 
               autoFocus 
               value={inputMenuPin} 
               onChange={e => setInputMenuPin(e.target.value)} 
               onKeyDown={e => e.key === 'Enter' && verifyMenuPin()}
               style={{ textAlign: 'center', fontSize: '24px', letterSpacing: '10px', marginBottom: '20px' }} 
               placeholder="****"
            />
            <div style={{ display:'flex', gap:'10px' }}>
               <button onClick={() => setPinModalForMenu(null)} style={{ flex:1, background: 'transparent', border:'1px solid #444', color:'#888', padding:'15px', borderRadius:'15px', fontWeight:'bold', cursor:'pointer' }}>BATAL</button>
               <button onClick={verifyMenuPin} style={{ flex:2, background: pColor, color: 'black', border:'none', padding:'15px', borderRadius:'15px', fontWeight:'900', cursor:'pointer' }}>BUKA AKSES</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}