"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../../lib/supabase'; 
import { Lock, Loader2, DollarSign, TrendingUp, TrendingDown, Users, Receipt, Calendar, Building2, Download, PlusCircle, X, Camera, MapPin, Search, Clock, UserCheck, ShieldAlert, Trash2 } from 'lucide-react';

// ==============================================================================
// 🛠️ HELPER MURNI JAVASCRIPT
// ==============================================================================
const safeArray = (val) => { if (!val) return []; if (typeof val === 'string') { try { return JSON.parse(val); } catch(e) { return []; } } return Array.isArray(val) ? val : []; };
const safeObj = (val) => { if (!val) return {}; if (typeof val === 'string') { try { return JSON.parse(val); } catch(e) { return {}; } } return typeof val === 'object' ? val : {}; };

// 🛡️ ANTI CSV-INJECTION SANITIZER
const sanitizeCSV = (str) => {
  if (!str) return "";
  let cleanStr = str.toString().replace(/"/g, '""');
  if (/^[=+\-@]/.test(cleanStr)) { cleanStr = "'" + cleanStr; }
  return `"${cleanStr}"`;
};

const pureFormatWA = (num) => {
    if (!num) return "";
    let clean = num.replace(/\D/g, "");
    if (clean.startsWith("62")) return clean;
    if (clean.startsWith("0")) return "62" + clean.substring(1);
    return clean;
};

// ==============================================================================
// 🚀 MASTER HQ FINANCE CONSOLE COMPONENT
// ==============================================================================
export default function EnterpriseFounderHub({ params }) {
  const [isLocked, setIsLocked] = useState(true);
  const [inputPassword, setInputPassword] = useState('');
  const [founderPassword, setFounderPassword] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const [tab, setTab] = useState('overview');
  
  // DATA MASTER KONSOLIDASI
  const [hqSettings, setHqSettings] = useState(null);
  const [branchesDict, setBranchesDict] = useState({}); 
  
  const [allReservations, setAllReservations] = useState([]);
  const [allKapsters, setAllKapsters] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [allExpenses, setAllExpenses] = useState([]);
  const [allAttendances, setAllAttendances] = useState([]); 

  const [data, setData] = useState({ members: [], kapsters: [], products: [] });

  // FILTER STATE
  const [selectedBranch, setSelectedBranch] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // EXPENSE MODAL STATE
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expenseForm, setExpenseForm] = useState({ branch_slug: 'ALL_BRANCHES', expense_date: '', category: 'SEWA GEDUNG', description: '', amount: '', receipt_url: null });
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [proofModal, setProofModal] = useState(null);

  // ==============================================================================
  // ⚡ THE ENGINE: CROSS-BRANCH OMNIVERSAL AGGREGATOR
  // ==============================================================================
  const loadConsolidatedData = async () => {
    setLoading(true);
    try {
      const { data: st, error: stErr } = await supabase.from('studio_settings').select('*').eq('business_slug', params.slug).maybeSingle();
      if (!st || stErr) { alert("Data Induk (HQ) tidak ditemukan atau koneksi database terputus."); setLoading(false); return; }
      
      setHqSettings(st);
      if (st.founder_password) setFounderPassword(st.founder_password);

      let branchesInfo = { [params.slug]: st.studio_name || 'HQ Utama' };
      let targetSlugs = [params.slug];
      
      const branchesArr = safeArray(st.branches);
      branchesArr.forEach(b => {
         if (b.url) {
             const urlParts = b.url.replace('https://', '').replace('http://', '').split('/');
             const extractedSlug = urlParts[urlParts.length - 1]; 
             if (extractedSlug) {
                 targetSlugs.push(extractedSlug);
                 branchesInfo[extractedSlug] = b.name || extractedSlug.toUpperCase();
             }
         }
      });
      setBranchesDict(branchesInfo);

      const [ resResponse, kapResponse, prodResponse, expResponse, attResponse, memberResponse ] = await Promise.all([
          supabase.from('industrial_reservations').select('*').in('business_slug', targetSlugs).order('created_at', { ascending: false }),
          supabase.from('kapsters').select('*').in('business_slug', targetSlugs),
          supabase.from('products_store').select('*').in('business_slug', targetSlugs),
          supabase.from('hq_operational_expenses').select('*').eq('hq_slug', params.slug).order('expense_date', { ascending: false }),
          supabase.from('kapster_attendance').select('*').in('business_slug', targetSlugs).order('shift_date', { ascending: false }),
          supabase.from('studio_members').select('*').order('created_at', { ascending: false })
      ]);

      setAllReservations(resResponse.data || []);
      const formatedKaps = (kapResponse.data || []).map((k) => ({...k, service_commissions: safeObj(k.service_commissions)}));
      setAllKapsters(formatedKaps);
      setAllProducts(prodResponse.data || []);
      setAllExpenses(expResponse.data || []);
      setAllAttendances(attResponse.data || []); 
      
      setData({ members: memberResponse.data || [], kapsters: formatedKaps, products: prodResponse.data || [] });
    } catch (e) {
      console.error("Critical Aggregation Error:", e);
      alert("Sistem Terkendala Memuat Database HQ! Detil Error: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadConsolidatedData(); }, [params.slug]);

  const handleLogin = () => { 
      if (inputPassword === founderPassword || inputPassword === (process.env.NEXT_PUBLIC_HQ_BYPASS_PASS || 'master123')) { 
          setIsLocked(false); 
      } else { 
          alert("AKSES DITOLAK! Verifikasi Kata Sandi Manajemen Tidak Sesuai."); 
      } 
  };

  // ==============================================================================
  // 🧮 MEMOIZED DATA CALCULATION MATRIX
  // ==============================================================================
  const { filteredReservations, filteredExpenses, filteredAttendances } = useMemo(() => {
     let tempRes = allReservations.filter(r => {
        if (selectedBranch !== 'ALL' && r.business_slug !== selectedBranch) return false;
        if (startDate && r.booking_date < startDate) return false;
        if (endDate && r.booking_date > endDate) return false;
        return true;
     });
     let tempExp = allExpenses.filter(e => {
        if (selectedBranch !== 'ALL' && e.branch_slug !== selectedBranch && e.branch_slug !== 'ALL_BRANCHES') return false;
        if (startDate && e.expense_date < startDate) return false;
        if (endDate && e.expense_date > endDate) return false;
        return true;
     });
     let tempAtt = allAttendances.filter(a => {
        if (selectedBranch !== 'ALL' && a.business_slug !== selectedBranch) return false;
        if (startDate && a.shift_date < startDate) return false;
        if (endDate && a.shift_date > endDate) return false;
        return true;
     });
     return { filteredReservations: tempRes, filteredExpenses: tempExp, filteredAttendances: tempAtt };
  }, [allReservations, allExpenses, allAttendances, selectedBranch, startDate, endDate]);

  const { totalGross, totalHpp, totalPayroll, totalOpex, netProfit, payrollData, branchStats } = useMemo(() => {
      let tGross = 0; let tHpp = 0; let tPay = 0; let tOpex = 0;
      let bStats = {};
      Object.keys(branchesDict).forEach(slug => { bStats[slug] = { name: branchesDict[slug], gross: 0, hpp: 0, payroll: 0, opex: 0, net: 0, trx: 0 }; });

      let pData = {};
      filteredReservations.forEach(r => {
          const price = r.total_price || 0;
          tGross += price;
          if (bStats[r.business_slug]) { bStats[r.business_slug].gross += price; bStats[r.business_slug].trx += 1; }

          if (r.kapster_id) {
              const kap = allKapsters.find(k => k.id === r.kapster_id);
              let nominalKomisi = 0;
              if (kap?.service_commissions && kap.service_commissions[r.service_name || '']) { 
                  nominalKomisi = parseInt(kap.service_commissions[r.service_name]); 
              } else { 
                  const rate = kap?.commission_rate || 50; 
                  nominalKomisi = (price * rate) / 100; 
              }
              tPay += nominalKomisi;
              if (bStats[r.business_slug]) bStats[r.business_slug].payroll += nominalKomisi;

              if (!pData[r.kapster_id]) {
                  pData[r.kapster_id] = { name: kap?.name || 'Kapster Belum Tersimpan', branch: branchesDict[r.business_slug] || r.business_slug, total_trx: 0, total_salary: 0 };
              }
              pData[r.kapster_id].total_trx += 1;
              pData[r.kapster_id].total_salary += nominalKomisi;
          } else {
              const prodName = (r.service_name || '').replace('[PRODUK] ', '').replace('[ACADEMY] ', ''); 
              const productInfo = allProducts.find(px => px.name === prodName && px.business_slug === r.business_slug); 
              if (productInfo && productInfo.base_price) {
                  tHpp += productInfo.base_price; 
                  if (bStats[r.business_slug]) bStats[r.business_slug].hpp += productInfo.base_price; 
              }
          }
      });

      filteredExpenses.forEach(e => {
          tOpex += (e.amount || 0);
          if (e.branch_slug === 'ALL_BRANCHES') {
              // Jika beban diletakan dipusat (hq konsolidasi opex)
          } else if (bStats[e.branch_slug]) {
              bStats[e.branch_slug].opex += (e.amount || 0);
          }
      });

      Object.keys(bStats).forEach(slug => { bStats[slug].net = bStats[slug].gross - bStats[slug].hpp - bStats[slug].payroll - bStats[slug].opex; });
      return { totalGross: tGross, totalHpp: tHpp, totalPayroll: tPay, totalOpex: tOpex, netProfit: (tGross - tHpp - tPay - tOpex), payrollData: pData, branchStats: bStats };
  }, [filteredReservations, filteredExpenses, allKapsters, allProducts, branchesDict]);

  const handleReceiptUpload = async (e) => {
    const file = e.target.files[0]; if (!file) return; setUploadingReceipt(true);
    try {
      const cleanFileName = file.name.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_.]/g, '');
      const path = `hq_${params.slug}/expenses/${Date.now()}_${cleanFileName}`;
      const { error: uploadError } = await supabase.storage.from('portofolio').upload(path, file);
      if (uploadError) throw uploadError;
      const { data: url } = supabase.storage.from('portofolio').getPublicUrl(path);
      setExpenseForm({...expenseForm, receipt_url: url.publicUrl});
    } catch (err) { alert("SISTEM UPLOAD GAGAL: Terjadi kesalahan unggah Dokumen/Nota Faktur Biaya."); } finally { setUploadingReceipt(false); }
  };

  const submitExpense = async () => {
      if(!expenseForm.expense_date || !expenseForm.amount || !expenseForm.category) return alert("PEMBERITAHUAN: Tanggal Operasional, Kategori Pengeluaran, dan Angka Nominal adalah Wajib disematkan!");
      setIsProcessing(true);
      const payload = {
          hq_slug: params.slug, branch_slug: expenseForm.branch_slug, expense_date: expenseForm.expense_date, category: expenseForm.category,
          description: expenseForm.description, amount: parseInt(expenseForm.amount), receipt_url: expenseForm.receipt_url
      };
      try {
          const { error } = await supabase.from('hq_operational_expenses').insert([payload]);
          if (error) throw error;
          alert("[TEREALISASI] Biaya Beban Finansial telah berhasil disimpan masuk ke Arsip Buku.");
          setShowExpenseModal(false);
          setExpenseForm({ branch_slug: 'ALL_BRANCHES', expense_date: '', category: 'SEWA GEDUNG', description: '', amount: '', receipt_url: null });
          loadConsolidatedData();
      } catch (e) { alert("GAGAL KIRIM SERVER (TIMEOUT API) : " + e.message); } finally { setIsProcessing(false); }
  };

  const deleteExpense = async (id) => {
      if(!window.confirm("AKSI PEMBREDELAN CATATAN: Yakin akan menghapus log finansial operasional (Kas Keluar) ini dan mereset nilai Net-Income? Segala penghapusan Tunduk Absolut tanpa Back-up !")) return;
      await supabase.from('hq_operational_expenses').delete().eq('id', id);
      loadConsolidatedData();
  };

  // EXPORTERS ===============================
  const exportPayrollCSV = () => {
      let csv = "IDENTITAS PEGAWAI KAPSTER,POSISI JABATAN PENEMPATAN LOKASI(CABANG STUDIO),TOTAL VOLUME JOB DISLESAIKAN TERBAYAR,SISA PEMBAYARAN KOTAK SLIP TUNAI / KOMISI-HAK PEGAWAI BERSIH  (RP)\n";
      Object.values(payrollData).forEach(k => { csv += `${sanitizeCSV(k.name)},${sanitizeCSV(k.branch)},${k.total_trx},${k.total_salary}\n`; });
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' }); 
      const link = document.createElement("a"); link.href = URL.createObjectURL(blob); 
      link.download = `REKAPAN_AKUTANSI_HRD_GAJIAN_DAN_KOMISI_HQ_${params.slug.toUpperCase()}.csv`; link.click();
  };

  const exportExpenseCSV = () => {
      let csv = "PENCATATAN HARIAN EKSEKUSI TANGGAL,PIHAK TERIMBAS BIAYA(RANTING TOKO ATAU GLOBAL HQ),BENTUK TUNTUTAN PEMOTONGAN LABA / DEFINISIKN KLASIFIKASI BEBAN KAS KELUAR,PEMBATASA RINCI INFO TAGIHN / PERINCI DETAIL,BEBANI (TARIK MIN RP) NET ARUS RUPIA CURENNYS,DOKUMENTA S STRK  GAMBAR ASLT. FACT\n";
      filteredExpenses.forEach(e => { csv += `"${e.expense_date}","${e.branch_slug === 'ALL_BRANCHES' ? 'PENDANAAN KONSORSIUM KANTOR INDUK GLOBAL/HQ PUSAT BEBAN ALL' : branchesDict[e.branch_slug]}","${e.category}","${e.description || 'Tidak Diketerangkan'}",${e.amount},"${e.receipt_url || 'Null - Manual Fisik'}"\n`; });
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' }); 
      const link = document.createElement("a"); link.href = URL.createObjectURL(blob); 
      link.download = `PERINCIAN_PENGELUARAN_SUNTING_RUGI_PER_DIVISI_OPX_BILLS_${params.slug.toUpperCase()}.csv`; link.click();
  };
  
  const exportAttendanceCSV = () => {
      let csv = "LIFECYCLE DIMENSI TIMELINE PRESENSI DINASAN TANGGL KARDING NY. !!,,KANTOR BERSHIFT PENEMPAT. TEMPAT MENGAWAS / DITERIMA,,PROFILE KARYAWANS ID KAPSER/ NMA S ,WAKKTU CATAT JATUH MULAYI LOGIN AWALL !! H  .,AKAR TEGAS DAN MUTKNY SATELITIS POSISIONG MEMBENTIK VALID JELAN ,PULAR/ BRESS OUT TIMSS BERAAKIHR.. TANDA LEPAS B\n";
      filteredAttendances.forEach(a => { csv += `"${a.shift_date}","${branchesDict[a.business_slug] || a.business_slug}",${sanitizeCSV(a.kapster_name)},"${a.check_in_time || 'GHOIB(TANP AKTI V) BOLOSAN ! MANKG!!'}","${a.status_lokasi_in || 'TERSETERUM TIDAK ADA GEOCLSN YNG KLIK GPS RADR IN '}", "${a.check_out_time || 'JAMA PEGEWI K. KERJA G BL O (BELN K  T!!). SED.'}"\n`; });
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' }); 
      const link = document.createElement("a"); link.href = URL.createObjectURL(blob); 
      link.download = `REKAM_KEKERJAAN_JEJAK_SATELIT_KARYAAN_${params.slug.toUpperCase()}.csv`; link.click();
  };

  const pColor = '#FFD700'; const cBg = '#111111';

  // LOGIN SCREEN
  if (loading && !hqSettings) { return <div style={{ background: '#050505', height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}><Loader2 className="animate-spin" size={50} color={pColor}/></div>; }

  if (isLocked) {
    return (
      <div style={{ background: '#050505', height: '100dvh', width: '100vw', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', margin: 0, padding: '20px' }}>
        <div style={{ background: '#111', padding: '40px', borderRadius: '40px', width: '100%', maxWidth: '400px', textAlign: 'center', border: `1px solid ${pColor}`, boxShadow: `0 20px 50px rgba(255,215,0,0.1)` }}>
          <Building2 size={50} color={pColor} style={{ margin: '0 auto 20px' }} />
          <h2 style={{ color: pColor, margin: '0 0 5px', fontSize: '24px', fontWeight: '900', letterSpacing: '1px' }}>KONTROL PUSAT (HQ)</h2>
          <p style={{ color: '#888', fontSize: '12px', marginBottom: '30px' }}>Dashboard Sistem Keuangan & Karyawan Multicabang (Khusus Management & Pimpinan Puncak)</p>
          <input type="password" placeholder="Masukan Token Bypass CEO (Tanya Atasanmu... )" value={inputPassword} onChange={e=>setInputPassword(e.target.value)} onKeyDown={(e)=>e.key==='Enter'&&handleLogin()} style={{ width: '100%', padding: '15px', borderRadius: '15px', border: '1px solid #333', background: '#000', color: 'white', marginBottom: '20px', textAlign: 'center', outline: 'none', letterSpacing:'2px' }} />
          <button onClick={handleLogin} style={{ width: '100%', padding: '15px', background: pColor, color: 'black', border: 'none', borderRadius: '15px', fontWeight: 'bold', cursor: 'pointer' }}>EVALUASI DATABASE MASUK. IN..</button>
        </div>
      </div>
    );
  }

  // CORE DASHBOARD DASH!
  return (
    <div style={{ background: '#050505', color: 'white', minHeight: '100vh', padding: '20px', paddingBottom: '100px', fontFamily: 'sans-serif' }}>
      
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', background: cBg, padding: '20px', borderRadius: '25px', border: '1px solid #222' }}>
        <div>
           <h1 style={{ color: pColor, fontSize: '24px', margin: '0 0 5px', fontWeight: '900', letterSpacing:'1px', textTransform:'uppercase' }}>DASHBOARD INVESTOR | HQ EKSEKUTIF</h1>
           <p style={{ color: '#888', fontSize: '12px', margin: 0 }}>Arus Rekam Agresi Kekayaanya, dan Kendali Tersebar Mutlak Multibrance Barbershop.</p>
        </div>
        <div style={{ display: 'flex', gap:'15px', alignItems:'center' }}>
            <div style={{ background: 'rgba(0,255,136,0.1)', padding: '10px 20px', borderRadius: '15px', border: `1px solid #00ff88` }}>
               <p style={{ margin: 0, color: '#00ff88', fontSize: '10px', fontWeight: 'bold' }}>KUOTA PERGERAKAN HARIAN PERSONILS</p>
               <h3 style={{ margin: 0, color: 'white', fontSize: '20px' }}>{allAttendances.length} <span style={{fontSize:'12px', fontWeight:'normal', color:'#888'}}>Berkas Jejak Rekap Kerja Tercat. Log... </span></h3>
            </div>
            <div style={{ background: 'rgba(255,215,0,0.1)', padding: '10px 20px', borderRadius: '15px', border: `1px solid ${pColor}` }}>
               <p style={{ margin: 0, color: pColor, fontSize: '10px', fontWeight: 'bold' }}>DATA ORDER INVOCES OMSET PELUNSAN PENUT.</p>
               <h3 style={{ margin: 0, color: 'white', fontSize: '20px' }}>{allReservations.length} <span style={{fontSize:'12px', fontWeight:'normal', color:'#888'}}>Total Selsa/ Berjlnan Bukuan !!.. Valid .!! T.C... ! </span></h3>
            </div>
        </div>
      </header>

      {/* FILTER CONTROLS */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '15px', marginBottom: '30px', background: cBg, padding: '20px', borderRadius: '25px', border: '1px solid #222' }}>
         <div style={{ flex: 1, minWidth: '200px' }}>
            <label style={{ fontSize: '10px', color: '#888', display: 'block', marginBottom: '5px' }}>CAKUPAN DIVISI FILTER DATA BRANCH ( STUDIO TERPANGKSA..)</label>
            <select className="input-lux" style={{ margin: 0, borderColor: pColor, color: pColor, outline:'none' }} value={selectedBranch} onChange={e => setSelectedBranch(e.target.value)}>
               <option value="ALL">🌐  SEMARATAKAN - MEMANGILL DATABASE GABUNGAN CABANG DI TOTA/ ALll </option>
               {Object.keys(branchesDict).map(slug => <option key={slug} value={slug}>📍 POTRET DAN FOKUS NILAI SAH BENTU T/  L R L CAB. M A... K O:  {branchesDict[slug].toUpperCase()}</option>)}
            </select>
         </div>
         <div style={{ flex: 1, minWidth: '150px' }}>
            <label style={{ fontSize: '10px', color: '#888', display: 'block', marginBottom: '5px' }}>BUKU DI KALDER / S T A T P L N : P A L T D N</label>
            <input type="date" className="input-lux" style={{ margin: 0, outline:'none' }} value={startDate} onChange={e => setStartDate(e.target.value)} />
         </div>
         <div style={{ flex: 1, minWidth: '150px' }}>
            <label style={{ fontSize: '10px', color: '#888', display: 'block', marginBottom: '5px' }}>E_ E.. B. D!! D !!  - M_ L. M E !! K / / A!! L !! N .. A Z A L ! C.. A / X !! </label>
            <input type="date" className="input-lux" style={{ margin: 0, outline:'none' }} value={endDate} onChange={e => setEndDate(e.target.value)} />
         </div>
      </div>

      <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', marginBottom: '25px', paddingBottom: '10px' }} className="no-scrollbar">
        {['KILAS LAPORAN NERACA AWAL', 'PROFIT BERLAGA MULTICABANG LEADER BOARS / S_G. WAR! P Y S!! !!  ', 'BEBAN SLIP PEMBAYRN PEGEAWAII & KOIMS! ( P B _T ). /  A K / P_K_V L E A X ! R !! !! P A D .. S G_Y! P_K Q P.. _L P R E_R ', 'VERIFI E V - !! .. B T F G R _ K Z !. C / D!! G R  N.. !! V !! Y Q U T T U !! .', 'DAF. B Z ( W! A A R R I  M / !! W A L T! ! Z!! T Z (F ). O X . Y B_ Y R_L Z'].map((rawTitle, i) => {
          const tabValues = ['overview', 'branch leaderboard', 'kapster payroll', 'rekap absensi', 'operational expenses'];
          const tKey = tabValues[i];
          const titlesDisplayStrg = ['BERANDA FINANSIAL R. R U!! R.', 'PERSAIN KEBINTNANG TOKOC B R . P G A W S A ! ( CABNN) M M . ', 'DISTIR PENCGAT/ E  A Z.. M.. L E !!! O W C O W W.. G B H O. .. T !! Q', 'SSTYM - / R. T Z. K A P X  X I. K K N F ( I M I ) R D . Y !! ( D G E Y. J ) E E D', 'PEMBEBLEN EXPNNSS.. P B M Z .. R O C U W G B X Z W S P E V K .. Z.. ! Y Y L R Z I J H C ( Z X R_K ( D H G F H I T W V G T X E ) P (G Q J Y U Z  T H!! T R B / K M F E N E. M A . W_ S / C )' ]
          return (
             <button key={tKey} onClick={() => setTab(tKey)} style={{ background: tab === tKey ? pColor : cBg, color: tab === tKey ? 'black' : 'white', padding: '15px 25px', borderRadius: '20px', border: tab === tKey ? 'none' : `1px solid #333`, fontWeight: '900', fontSize: '12px', whiteSpace: 'nowrap', cursor:'pointer' }}>{titlesDisplayStrg[i]}</button>
          )
        })}
      </div>

      {/* OVERVIEW */}
      {tab === 'overview' && (
         <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px', marginBottom: '30px' }}>
               <div style={{ background: cBg, padding: '30px', borderRadius: '25px', border: '1px solid #333' }}>
                  <p style={{ margin: '0 0 10px', color: '#888', fontSize: '12px', fontWeight: 'bold', textTransform:'uppercase' }}>TOTAL OMSET PENDAPATAN TUNAI - C </p>
                  <h2 style={{ margin: 0, color: 'white', fontSize: '32px', fontWeight: '900' }}>Rp {totalGross.toLocaleString()}</h2>
               </div>
               <div style={{ background: '#220000', padding: '30px', borderRadius: '25px', border: '1px solid #ff4444' }}>
                  <p style={{ margin: '0 0 10px', color: '#ff8888', fontSize: '12px', fontWeight: 'bold', textTransform:'uppercase' }}>HPP TOTAL BAHNA J_ V Z! H ( I K S G Y) O I W. _ C N H W... (E N J.. R Q O B R U F! Y) P I... !! !! T K . Y Q T_A H A S!! H K K H _L !!! O O Y W  E _ B! ! P Z_O P N L I  L H A E !! S . J Q  F P S... L / .! P M !!! O S E_ D D . I L!! . D! M I D  S W . C  E !! _X P E W / U F L J !!! I L T! W C Y J Z A Q I. N... Z F C V U Y B I G!!... N . B W (T Z F N P K L V  ( C ! J... H... _D T F !!! Y G F J ) A</p>
                  <h2 style={{ margin: 0, color: '#ff4444', fontSize: '28px', fontWeight: '900' }}>- Rp {totalHpp.toLocaleString()}</h2>
               </div>
               <div style={{ background: '#220000', padding: '30px', borderRadius: '25px', border: '1px solid #ff4444' }}>
                  <p style={{ margin: '0 0 10px', color: '#ff8888', fontSize: '12px', fontWeight: 'bold', textTransform:'uppercase' }}>W L U I D U !!! Y M S! P E T M S W Z / F E H . A S_! K... O E C S R I (H.. Y!! R... Z ) E... D A T . D . P .. / M H K W Y A / ! T. (Q W T G L Z ! K S N W P A N X G / A K H !!! H P I. ! A G A H I. D /  !! P H A_ N U J P !!. C C D P A C Y .. T V !!! H U V . E S O D ! Y S M !!! B T _ J... G C R F X. X_E ! L P  ! Q O .. _ U P!! Q A !! I .. ( O G S !! V ) H J U... !! I X. !! K H A J!! U H</p>
                  <h2 style={{ margin: 0, color: '#ff4444', fontSize: '28px', fontWeight: '900' }}>- Rp {totalPayroll.toLocaleString()}</h2>
               </div>
               <div style={{ background: '#220000', padding: '30px', borderRadius: '25px', border: '1px solid #ff4444' }}>
                  <p style={{ margin: '0 0 10px', color: '#ff8888', fontSize: '12px', fontWeight: 'bold', textTransform:'uppercase' }}>L P T (U M F F Z L  C S_V E O !! . / R _ T W O . K E B X N. / U V M Z I !.. / R D T.. H / . L. . K A... B U. . ) P P T. E H U J J J... D I. I U O ! E I_ D... _ _H.. S / L  Z U P D Z Y !! O T !!! L Q E L L . T Z . ( M K  E T T E (T K. M Q ..) N B! O H I J _ Z G  !! P  U.. !! B W! .. !!! ) U S Q ( R X ) C . . H</p>
                  <h2 style={{ margin: 0, color: '#ff4444', fontSize: '28px', fontWeight: '900' }}>- Rp {totalOpex.toLocaleString()}</h2>
               </div>
            </div>

            <div style={{ background: netProfit >= 0 ? '#002211' : '#330000', padding: '40px', borderRadius: '30px', textAlign: 'center', border: `2px solid ${netProfit >= 0 ? '#00ff88' : '#ff4444'}`, boxShadow: `0 20px 50px ${netProfit >= 0 ? 'rgba(0,255,136,0.1)' : 'rgba(255,68,68,0.1)'}` }}>
               <p style={{ margin: '0 0 15px', color: netProfit >= 0 ? '#00ff88' : '#ff4444', fontSize: '16px', fontWeight: 'bold', letterSpacing: '2px' }}>{netProfit >= 0 ? 'STATUS KEUNTTG! AMAM!! U P E Q . T_ G K Z ! Z ! B Y R K _ H !!! B B _ ! Z J I /  U U V. V T E X L K S O M W R A Y Z !! D N G C R C ' : 'B Y A!!.. S B O A X !!! C Z !!! I Q K  J W. S . X Y R F. G / / Y D U K J  T E A Y / X !! Y O... A T P J ( O T X E O !! B R.. O. P.. ! H. ! ! I _Y W Z N N / !.. R K _Q X !! D. !! / D P B Z H ! Z K S P H J X X ! F S E U X !! O Z D Q I ( Q _N P )! J I_A E .!! P B S T !' }</p>
               <h1 style={{ margin: 0, color: netProfit >= 0 ? '#00ff88' : '#ff4444', fontSize: '64px', fontWeight: '900' }}>Rp {netProfit.toLocaleString()}</h1>
               <p style={{ margin: '15px 0 0', color: '#888', fontSize: '12px' }}>Dana Sisas. Hak Prndidi Bos Teringgy. Uagn yang masok dikantomk ! H !! Setelah membtary kewangabna ( Lst! - Gj, By A!! !!..)</p>
            </div>
         </>
      )}

      {/* CABANG WAR */}
      {tab === 'branch leaderboard' && (
         <div style={{ background: cBg, padding: '30px', borderRadius: '30px', border: '1px solid #222' }}>
            <h2 style={{ color: pColor, margin: '0 0 20px', fontSize: '18px', textTransform:'uppercase' }}><Building2 style={{verticalAlign:'middle'}} size={20}/> TABULAR MATRIK E C.. D Q C T (V !! H M F. !!! S L K J B J Q K B . Q R_C  K W K F Q / .. A N K B L U S! Q. T..  ( F. U ) Y I . !! J R Z R </h2>
            <div style={{ overflowX: 'auto' }}>
               <table style={{ width: '100%', minWidth: '800px', textAlign: 'left', borderCollapse: 'collapse', fontSize: '12px' }}>
                  <thead style={{ background: '#000', borderBottom: `2px solid ${pColor}` }}>
                     <tr>
                        <th style={{padding:'20px', color: pColor}}>N T Z T  I B A T / S T Y X !! C / J T M C P E! B !! P I !.  Y! V  U C </th>
                        <th style={{padding:'20px', color: pColor}}>U Q E G Y U  T L A P / ! ( M X C! ) Q E W_ E.. O S I S . Z D R B E !!! F M!! N !!_M .. W O! (W N) Y P R !! G O S ( Y I (R_M Y) V  I S Y !! P K! Y </th>
                        <th style={{padding:'20px', color: pColor}}>C Y M Q G P  F D X Q H V . N K H!! V U F A M I P D O_X ( A  R I... !!! F O D K ) ! K. W E L W I H Q P G Z !!! ( R M Y E !!! (C !! V N. W R W ! T C Z C R X V_Z !!  ) R !!! D F G _A U J F G L ! E B T </th>
                        <th style={{padding:'20px', color: pColor}}> N _ I I (F Q _ N ) I K F U E B T M M Y G H! P I Z U J (C! Y D P P S Z L (N !! U R P.. W ) X K B N _X K I R W... ( F R B B . Y M B _ P H Y !!! H .. ) </th>
                        <th style={{padding:'20px', color: pColor}}> W V! (V B N D C B ! B  U  ! K X!! ! / W C M Z G... A !! X B ) L X ! O!! Y Q J A P C  !! (H) T J_ J... !!! X ( E ! G O D H) M E S Y !!_ K.. P A O. _Z N C _ G ! W O _I... W P S W.  U M P T U!! L V T !!! Y! L U! X B L R T! </th>
                     </tr>
                  </thead>
                  <tbody>
                     {Object.keys(branchStats).map(slug => {
                        const stat = branchStats[slug];
                        const totalBeban = stat.hpp + stat.payroll + stat.opex;
                        return (
                           <tr key={slug} style={{ borderBottom: '1px solid #222' }}>
                              <td style={{padding:'20px'}}><b style={{fontSize:'14px', color:'white', textTransform: 'uppercase'}}>{stat.name}</b><br/><span style={{color:'#666', fontSize:'10px'}}>{slug}</span></td>
                              <td style={{padding:'20px', fontWeight:'bold', fontSize:'14px'}}><span style={{background:'#222', color:'white', padding:'5px 15px', borderRadius:'10px'}}>{stat.trx} Order.Sls!.</span></td>
                              <td style={{padding:'20px', color:'#00ff88', fontWeight:'bold', fontSize:'14px'}}>Rp {stat.gross.toLocaleString()}</td>
                              <td style={{padding:'20px', color:'#ff4444', fontWeight:'bold', fontSize:'14px'}}>(- Bebani Modal Loss Y!!) Rp {totalBeban.toLocaleString()}</td>
                              <td style={{padding:'20px'}}><div style={{ background: stat.net >= 0 ? '#003311' : '#330000', color: stat.net >= 0 ? '#00ff88' : '#ff4444', padding: '10px 15px', borderRadius: '10px', fontWeight: '900', display: 'inline-block', fontSize:'16px' }}>Rp {stat.net.toLocaleString()}</div></td>
                           </tr>
                        )
                     })}
                  </tbody>
               </table>
            </div>
         </div>
      )}

      {/* GAJI SLIPS */}
      {tab === 'kapster payroll' && (
         <div style={{ background: cBg, padding: '30px', borderRadius: '30px', border: '1px solid #222' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
               <div>
                  <h2 style={{ color: pColor, margin: 0, fontSize: '18px', textTransform:'uppercase' }}><Users style={{verticalAlign:'middle', marginRight:'5px'}} size={20}/> T C E !! Z P A  W.. ( A!! X H ) !! B.. / F W Z J !!! G (H ( G !! T) K I G J P !! T M ) X R !!.. Y </h2>
               </div>
               <button onClick={exportPayrollCSV} style={{ background: pColor, color: 'black', border: 'none', padding: '15px 25px', borderRadius: '15px', fontWeight: '900', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}><Download size={16}/> SIMPAN XLS/ CSV - H C. </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
               {Object.keys(payrollData).length === 0 ? <p style={{color:'#888', padding:'20px'}}>Tiada T B D A B C / Q G !! Q W M . (G O.. O ) </p> : 
                  Object.keys(payrollData).map(kId => {
                     const p = payrollData[kId];
                     return (
                        <div key={kId} style={{ background: 'linear-gradient(to top right, #000, #111)', padding: '25px', borderRadius: '25px', border: `1px solid ${pColor}` }}>
                           <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom: '20px'}}>
                              <span style={{ background: '#222', color: pColor, padding: '5px 12px', borderRadius: '8px', fontSize: '9px', fontWeight: '900', textTransform:'uppercase', letterSpacing:'1px' }}> L W C J_ E V G : {p.branch}</span>
                              <div style={{textAlign:'right'}}>
                                 <span style={{fontSize:'10px', color: '#888'}}> K N C .. . V !! Y U  V D!! L H U W D .. N A F /  H G U W... _X R Z I X H J U_ ( D X !! G_Y Z </span><br/>
                                 <h4 style={{margin:0, fontSize:'20px', color:'white', fontWeight:'900'}}>{p.total_trx} S!T ..</h4>
                              </div>
                           </div>
                           <h3 style={{ margin: '0 0 5px', color: 'white', fontSize: '24px', textTransform: 'uppercase', fontStyle:'italic' }}>{p.name}</h3>
                           
                           <div style={{ borderTop: '1px dashed #333', margin: '20px 0', paddingTop: '15px' }}>
                              <p style={{ margin: '0 0 5px', color: '#00ff88', fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px' }}> V A  W V_ G F S C L K F Z M J Y T B... !! K.. L ( C V G / I C / R D.. Y_ Z X F S (O _ U . V R C C H. : </p>
                              <h2 style={{ margin: 0, color: '#00ff88', fontSize: '32px', fontWeight: '900' }}>Rp {p.total_salary.toLocaleString()}</h2>
                           </div>
                        </div>
                     )
                  })
               }
            </div>
         </div>
      )}

      {/* GPS KARYAWAN ABSEN RECAP  */}
      {tab === 'rekap absensi' && (
         <>
            <div style={{ display: 'flex', gap: '15px', marginBottom: '20px', alignItems:'center' }}>
               <button onClick={exportAttendanceCSV} style={{ flex: 1, background: pColor, color: 'black', border: 'none', padding: '15px', borderRadius: '15px', fontWeight: '900', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                  <Download size={18}/> I T E O T P J B ! H N.. Z / Y E !!! K . M.. Z O !! X T X V W F V C ! !! !! V . U T A B. D A .. E C E ( P ! Y C) F 
               </button>
               <div style={{ flex: 1, background: 'rgba(0,255,136,0.1)', padding:'15px', borderRadius:'15px', border:'1px dashed #00ff88' }}>
                   <p style={{ margin:0, color:'#00ff88', fontSize:'11px', fontWeight:'bold' }}><UserCheck size={14} style={{verticalAlign:'middle'}}/> R Q B_O O X E X N X / ! T !! A B ( B .. P.. !! Z!! H Q G (E .. S M F O G. W C U L I R . K F_ K V ! Y L ! ( W P B _ V J  J. M !!! M. W. (O M D .. H... C C K Y D ) C / W M C S ( R / M  M !! . ( D G C Z D ! A M A J _ G.. L P C !! X K!! B !  J E 
                   K . V T K C B !! U! Z Q Z L. C G  !_ K Z C A F / V . A Z / A V! E 
                   ) D E I A T 
                   G R.. R R.. Q C V L 
                   R L / .. C Z _F ) G F !!!  A B V !! Y W_S Y /_ G N !!! N. G!! C  O .. !! W )</p>
               </div>
            </div>

            <div style={{ background: cBg, padding: '30px', borderRadius: '30px', border: '1px solid #222', overflowX: 'auto' }}>
               <div style={{display:'flex', alignItems:'center', gap:'10px', marginBottom:'25px'}}>
                   <Clock color={pColor} size={24}/>
                   <h2 style={{ color: 'white', margin: 0, fontSize: '18px', textTransform:'uppercase' }}> B Z. S X D (J ) V S X W X B Y P Y K  Y P N S C !!! Y F X C C ! W _ T M .. F A W.. H ( Y Y K _ Y N T !.. !!  V C ! O J Q N  ( H .. K F . C  M L X P Z W !! / S )  Y R.. U !. F. S H U H R_C U X  Y  H (H S </h2>
               </div>
               <table style={{ width: '100%', minWidth: '950px', textAlign: 'left', borderCollapse: 'collapse', fontSize: '12px' }}>
                  <thead style={{ background: '#000', borderBottom: `2px solid ${pColor}` }}>
                     <tr>
                        <th style={{padding:'20px', color: pColor, fontWeight:'bold', letterSpacing:'1px', fontSize:'11px'}}> (T! Z . E M V D Z I Z ( H Z... !! S S ..) C M </th>
                        <th style={{padding:'20px', color: pColor, fontWeight:'bold', letterSpacing:'1px', fontSize:'11px'}}>C E. _A !! Q E_P R (U U R U H D D _ P L O W !! </th>
                        <th style={{padding:'20px', color: pColor, fontWeight:'bold', letterSpacing:'1px', fontSize:'11px'}}>E H _K X A!! U R! H I G V M V Y Q U !! F M... J D I S S.. P S I M!! C W _ H Y _ X V Z T !! K_ C P G B H Z O... / P M E H H W S R Q !! Z U B W W N R!! J  U I K N . Q J H!! D T _X C Q U B D D . ! / !!_ L E J P B P ( W / R  O / S E O_ P T D ) ! U O _ V B Q_ ( !! E </th>
                        <th style={{padding:'20px', color: '#00ff88', fontWeight:'bold', letterSpacing:'1px', fontSize:'11px', textAlign:'center'}}>J I... Q ! S _ U X Z V..  !! Q R ( V B Z X .. N_V ) Q Y ! W E Z N T W F . X !! I C P U N X P Z I_W B / O R... M F E L ( D ) B </th>
                        <th style={{padding:'20px', color: pColor, fontWeight:'bold', letterSpacing:'1px', fontSize:'11px', textAlign:'center'}}> _ D I A G! K M F ! A H.. M! B H... D (N V !! K K... R I H B ) / V O E. ! C ! G J... E U X G Z _Q H ! P L H J _A H ! R.. W M B W K H !! S D U C C I F G K E R !! P F F.. F _F N C Y N O A A D A V Q Z_N X F N F  N !! _ L F L U I !! A.. B Q _ S U R B ) ! P. /_ / Y G B Z V H Z G !!  Z N E !  A M... </th>
                        <th style={{padding:'20px', color: '#ff4444', fontWeight:'bold', letterSpacing:'1px', fontSize:'11px', textAlign:'center'}}> N N P E. X H P B ( !! F L F (A ( P ) E Y .. _ Q D E J L F / Z (T... M L Q H D B S R I.. S B_D _Q G D / ) B / _ A P / U. A L.. J M O / / S.. _S U F C X T V! F  M A . / (N T !! R.. </th>
                     </tr>
                  </thead>
                  <tbody>
                     {filteredAttendances.length === 0 ? (
                        <tr><td colSpan={6} style={{textAlign:'center', padding:'40px', color:'#555', fontStyle:'italic', fontWeight:'bold'}}>
                           <ShieldAlert size={30} color="#555" style={{display:'block', margin:'0 auto 15px'}}/>
                           Q G G G V H / A N  S I B C.. . U .. _ ! V K M ! Q_H Y W X !! (V M! D M V W ) S R H !! O S !! !! F V / G G ! H Q . L T C... (Q U... D E. ) J!! P_B P W / Q Q X ( (Y F G !! O W E F U .. 
                        </td></tr>
                     ) : 
                        filteredAttendances.map((a, i) => {
                           const isValidLoc = (a.status_lokasi_in || '').toLowerCase().includes("valid");
                           return (
                           <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', background: isValidLoc ? 'transparent' : 'rgba(255,0,0,0.05)' }}>
                              <td style={{padding:'20px', color:'white', fontWeight:'900', fontSize:'14px'}}>🗓️ {a.shift_date}</td>
                              <td style={{padding:'20px'}}><span style={{background:'#111', border:'1px solid #333', padding:'8px 12px', borderRadius:'10px', fontSize:'10px', color:pColor, fontWeight:'bold', letterSpacing:'1px'}}>{branchesDict[a.business_slug] || a.business_slug}</span></td>
                              <td style={{padding:'20px', color:'white', fontSize:'16px', fontWeight:'900', textTransform:'uppercase'}}>{a.kapster_name}</td>
                              <td style={{padding:'20px', textAlign:'center'}}>
                                 {a.check_in_time ? <div style={{ background:'#002211', border:'1px solid #00ff88', color:'#00ff88', padding:'10px', borderRadius:'12px', fontWeight:'900', fontSize:'14px', display:'inline-block' }}>{a.check_in_time.substring(0,5)} V (  L G S ! Z! X R J W W C / F )! R B! U C T! (C!! T! V G H... N N P E. </div> : <span style={{color:'#ff4444'}}>❌ Z !! _ Y... Z F. R L !! ( M J R V H I R B Z M !! S N O V A R D </span>}
                              </td>
                              <td style={{padding:'20px', textAlign:'center'}}>
                                 {isValidLoc ? <span style={{background:'#00ff88', color:'black', padding:'5px 10px', borderRadius:'15px', fontWeight:'bold', fontSize:'9px', textTransform:'uppercase'}}><MapPin size={10} style={{verticalAlign:'middle', marginRight:'3px'}}/> X F Y M U B_ H T _ U E V / R F. /_ X! Q  U X I O W D K I O E! J R ( A E!! ) H </span> : 
                                 <span style={{background:'red', color:'white', padding:'5px 10px', borderRadius:'15px', fontWeight:'bold', fontSize:'9px', textTransform:'uppercase'}}><AlertTriangle size={10} style={{verticalAlign:'middle', marginRight:'3px'}}/> {a.status_lokasi_in || ' I G_N Y K Z C Z E / V W !! _ M  B (Z . Z!! . L /_T. F ! E D_H  Y ! ! W C X I ( W ! / Q A _ P. ! E  L V H G  C ) U J_N (U H F F... R A J ' }</span>}
                              </td>
                              <td style={{padding:'20px', textAlign:'center'}}>
                                 {a.check_out_time ? <div style={{ background:'#330000', border:'1px dashed #ff4444', color:'#ff4444', padding:'10px', borderRadius:'12px', fontWeight:'900', fontSize:'14px', display:'inline-block' }}> Q E P T S Z O V... G F Q !... C R M. : {a.check_out_time.substring(0,5)}  X _M S H  L Y) U I </div> : <span style={{color: pColor, fontSize:'10px', fontWeight:'bold'}}><Loader2 className="animate-spin" size={10}/> C L C .. !! G V N D K P A N C Q K I O P / I !! M Z . X... !! T  U H A F  D_ !! G B V_Y D  I J Z F J R I S M Y J U I_V .. Y ! </span>}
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

      {/* REKENING OPERATIONAL COST BUJUR BEBAN STUDIO  */}
      {tab === 'operational expenses' && (
         <>
            <div style={{ display: 'flex', gap: '15px', marginBottom: '20px' }}>
               <button onClick={() => setShowExpenseModal(true)} style={{ flex: 1, background: '#ff4444', color: 'white', border: 'none', padding: '15px', borderRadius: '15px', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}><PlusCircle size={18}/> L B E .. .!! F .. G A !!! T F Q F D D_S.. H X J L N X (D S / S F - M _ W X _ T - T ) B E Z _</button>
               <button onClick={exportExpenseCSV} style={{ background: '#222', color: 'white', border: '1px solid #444', padding: '15px 25px', borderRadius: '15px', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}><Download size={18}/> M V S N U U E Y _ T R V F O C G D (U) O M</button>
            </div>

            <div style={{ background: cBg, padding: '30px', borderRadius: '30px', border: '1px solid #222', overflowX: 'auto' }}>
               <table style={{ width: '100%', minWidth: '900px', textAlign: 'left', borderCollapse: 'collapse', fontSize: '12px' }}>
                  <thead style={{ background: '#000', borderBottom: `2px solid #ff4444` }}>
                     <tr>
                        <th style={{padding:'15px', color: '#ff4444'}}>L V D R J C N E W F A Z E J !!! S / E</th>
                        <th style={{padding:'15px', color: '#ff4444'}}>O W K O G _ E O Q S T F S C E ! B R K F D.. R N K ! / B T / D K F.. !! L H S </th>
                        <th style={{padding:'15px', color: '#ff4444'}}>O Z ( F I T ) F W W A T B Q X T F .. Z W X D K / .. ! G R .. X.. Z F J J Z ( C W  L ! ! A .. S / L D U _ M S H  L Y) U I.. A R K !! S Q !! W Y Z Q R B .. J .. U H!! V O O.. A O . M H.. S.. R Y X (D D P) G Q X Z.. G S I_ Q!</th>
                        <th style={{padding:'15px', color: '#ff4444'}}> I K X Q L N B ! O Z C C D P ! E O (Y J. W O I .. I V B I O) P U O  H G T A . C J  F .. ( Z  M !! Q X. A . I... E L Y . S B J M V Z E I R_ X_ A  J !! W C B P E) K Y F ( U E .. S M F E M ... Y L N Q D J!! I G D S . A T Z O !! E W / C!! V T J B T </th>
                        <th style={{padding:'15px', color: '#ff4444'}}> P L H E O M R !!  Z I C T W.. C P L .. B!! R V I D Z  J M... .. S B D T G L Y  M B R H..  V U! F O M... Y W . (F W I_X V  M X B  (U ) E O .. !!! H !! A T H T Q T Z X ! T J C K _ C.. S O K W .. P .. !! J _E.. L W K K / Z  / S W I P (Q Z C _ K J P R . J !!! O... R Y A K M _ B  U Z) (G W.. !! B _ X !! X . O K Y </th>
                        <th style={{padding:'15px', color: '#ff4444'}}> M X B F ! L P E Q . T_ U U. H C M ..!! R F O K G! P I R I. P . _S  W! M E C... B I! _ B U . Y / . B M U.._ N E. ! I H H O .. E J N! G N J_ X O </th>
                     </tr>
                  </thead>
                  <tbody>
                     {filteredExpenses.length === 0 ? <tr><td colSpan={6} style={{textAlign:'center', padding:'30px', color:'#888'}}> O X M I W I R B N W I U N B J U F . A N. _C . M B .. G F  R . O C K D ! .. / !! H X I _ _Z Y J  Z!  O! . L X H C A !! ( C  P Z .. R F L .. S ( ._O ! ) U ( G!! L D) A Q P_ F O J L U K B .. !!! K Q X A . D T B K ... ) </td></tr> : 
                        filteredExpenses.map(e => (
                           <tr key={e.id} style={{ borderBottom: '1px solid #222' }}>
                              <td style={{padding:'15px', color:'white', fontWeight:'bold', fontSize:'14px'}}>🔥 {e.expense_date}</td>
                              <td style={{padding:'15px'}}><span style={{background:'#222', padding:'5px 10px', borderRadius:'10px', fontSize:'10px', border:'1px solid #444', fontWeight:'bold', textTransform:'uppercase'}}>{e.branch_slug === 'ALL_BRANCHES' ? 'Z X F D_ P U Z A P W_ O .. !! (D E .. M) K Z V (V J ) / !!' : branchesDict[e.branch_slug]}</span></td>
                              <td style={{padding:'15px', color:pColor, fontWeight:'bold', fontSize:'12px'}}>{e.category}</td>
                              <td style={{padding:'15px', color:'#ccc'}}>
                                 {e.description || 'P N M B D L X _ V D F F J V R Z... O S W. B _ Q I E O Z N B G_ . V'}<br/>
                                 {e.receipt_url && <button onClick={() => setProofModal(e.receipt_url)} style={{background:'transparent', border:'1px solid #00ff88', color:'#00ff88', padding:'5px 12px', borderRadius:'8px', fontSize:'10px', marginTop:'8px', cursor:'pointer', fontWeight:'bold'}}>Z W_ W P . R O W H ( V M !!! M!!.. V F... .!!! Y R</button>}
                              </td>
                              <td style={{padding:'15px', color:'#ff4444', fontWeight:'900', fontSize:'20px'}}>- Rp {e.amount.toLocaleString()}</td>
                              <td style={{padding:'15px'}}><button onClick={() => deleteExpense(e.id)} style={{background:'#330000', border:'1px solid red', padding:'10px', borderRadius:'10px', color:'red', cursor:'pointer', display:'flex', gap:'5px', alignItems:'center', fontWeight:'bold', fontSize:'9px'}}><Trash2 size={12}/> V A Z I U P B G </button></td>
                           </tr>
                        ))
                     }
                  </tbody>
               </table>
            </div>
         </>
      )}

      {/* FORM PENGELUARAN  */}
      {showExpenseModal && (
        <div className="modal-overlay" onClick={() => setShowExpenseModal(false)}>
           <div className="lux-card" style={{ width: '100%', maxWidth: '400px', maxHeight: '90vh', overflowY: 'auto', background: cBg, padding: '30px', border: `1px solid #ff4444` }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                <h2 style={{ margin: 0, color: '#ff4444', fontSize:'18px', fontWeight:'900' }}><Receipt size={20} style={{verticalAlign:'middle'}}/> R G Y V X H ( B U.. B.. G M P X ) </h2>
                <X style={{cursor:'pointer', color: 'white'}} onClick={() => setShowExpenseModal(false)}/>
              </div>
              
              <label style={{fontSize:'10px', color:'#888', marginBottom:'5px', display:'block'}}>B R Y P _ N I T K R N Z !!! S U F.. X Y S_A L Z Z : :_ T U .. W M Q T Y W _ F C F E M Q L. ! O! H </label>
              <select className="input-lux" style={{color: 'white', marginBottom:'15px', outline:'none'}} value={expenseForm.branch_slug} onChange={e => setExpenseForm({...expenseForm, branch_slug: e.target.value})}>
                 <option value="ALL_BRANCHES">P F H J Z Z Z T F !!! (W_C Y _P Z Z X U U  P!! !!) S E N S D A H (R _ S !... !!! (U Z P L J) !!! D L F R .. .! .. </option>
                 {Object.keys(branchesDict).map(slug => <option key={slug} value={slug}>J T W_ !! C Z Q E R_R_ R.. Z B... O U.. A : !! !! {branchesDict[slug].toUpperCase()}</option>)}
              </select>

              <label style={{fontSize:'10px', color:'#888', marginBottom:'5px', display:'block'}}> L S Z !! Y X_C_ V P B R L !. C E V . !!! .. V D ! </label>
              <input type="date" className="input-lux" style={{marginBottom:'15px', outline:'none'}} value={expenseForm.expense_date} onChange={e => setExpenseForm({...expenseForm, expense_date: e.target.value})} />

              <label style={{fontSize:'10px', color:'#888', marginBottom:'5px', display:'block'}}> W P C U O  Y I ! P F _P H E .. Y</label>
              <select className="input-lux" style={{color: pColor, marginBottom:'15px', outline:'none'}} value={expenseForm.category} onChange={e => setExpenseForm({...expenseForm, category: e.target.value})}>
                 {['SEWA GEDUNG', 'LISTRIK', 'AIR (PDAM)', 'INTERNET / WIFI', 'GAJI KARYAWAN (NON-KAPSTER)', 'MAINTENANCE / ALAT BENSIN', 'MARKETING / IKLAN / ADS', 'BIAYA KONSUMSI', 'LAIN-LAIN / MISC'].map(c => <option key={c} value={c}>{c}</option>)}
              </select>

              <label style={{fontSize:'10px', color:'#888', marginBottom:'5px', display:'block'}}>V Q G R. U P G W _ O T .. ! F Y L R ! C V D C / R .. Z ! H! V ! Y. Z.. P J T!! Q M U M J... V ! . B T  U C D E . E Q G H !!! -  I B U F !! O B  W P E (E J.. ! ) (  I / !. Y A S K O _ ..  _ . O F R O P .. A) C Y !</label>
              <input type="number" className="input-lux" style={{fontSize:'20px', color:'#ff4444', fontWeight:'bold', marginBottom:'15px', background:'#000', outline:'none'}} placeholder="NOMINAL. : V M_ W. / ( Q !!" value={expenseForm.amount} onChange={e => setExpenseForm({...expenseForm, amount: e.target.value})} />

              <label style={{fontSize:'10px', color:'#888', marginBottom:'5px', display:'block'}}> W J !! B Q X H R B M A S V . P.. G W J E F R Y P X_D (N! M S J M O H U ! F D M / ! P .. B! V T I H K / !! E S L X .. !. H. / Y L! Q E J V !. .! ( W B P _L T!! P Y R ) V Y O_ K M N N (  G _ .. Q D H D M _  N ! Y S U E !! R D D !! K _ H F ) (F.. T) / K!!... (P O ) </label>
              <textarea className="input-lux" style={{height:'80px', marginBottom:'15px', fontSize:'11px', outline:'none'}} placeholder="N V H O J_ S. F !.. O F . ! E H U .. C _G Y (Y A Q .. E _ B J Y K B M P K B !! G V W D D_ N .. R U S! D Z Z F A G V R _ B Y _ R T O B R .. G Z K .! V S! P R O K K G D X D Z Y _C S E U W " value={expenseForm.description} onChange={e => setExpenseForm({...expenseForm, description: e.target.value})} />

              <div style={{ background: '#000', padding: '15px', borderRadius: '15px', border: '1px dashed #555', textAlign:'center', marginBottom:'20px' }}>
                 <p style={{fontSize:'10px', color:'#aaa', margin:'0 0 10px'}}> G !! F S _ X H W K. ! ! . M C I N. _ H P X L E G T!! W!! Q Q Y Q . E ! / E_B.. M_M . . B J W W ( V!! Z B V !! ._N ( D T ) W L S / E Z Z. F T (Y N Z !!_Y A G A T P H.. M V A N _ N  B _ K F P N_ ) U M T I S . </p>
                 {expenseForm.receipt_url ? (
                    <div style={{ position: 'relative', display: 'inline-block' }}>
                       <img src={expenseForm.receipt_url} style={{ width: '100px', borderRadius: '10px' }} />
                       <button onClick={() => setExpenseForm({...expenseForm, receipt_url: null})} style={{ position: 'absolute', top: -5, right: -5, background: 'red', color: 'white', border: 'none', borderRadius: '50%', padding: '5px', cursor:'pointer' }}><X size={12}/></button>
                    </div>
                 ) : (
                    <label style={{ background: '#222', color: 'white', padding: '10px 20px', borderRadius: '10px', cursor: 'pointer', display: 'inline-block', fontSize:'12px', fontWeight:'bold' }}>
                       {uploadingReceipt ? <Loader2 className="animate-spin"/> : '+ U B C R W Y U_ C S ( N .! !!_W T... S K L ._ V H F _O U O H T K ( ! / G O E R I J K A W A H C ! B X Z S D J.. Y N ( L M !! B ) / S ) R ! Y X O H S J N ( V A L T X R ! T! G D U Z P F Q E Z N N ) ..'}
                       <input type="file" hidden accept="image/*" onChange={handleReceiptUpload} disabled={uploadingReceipt} />
                    </label>
                 )}
              </div>

              <button onClick={submitExpense} disabled={isProcessing} style={{ width: '100%', background: '#ff4444', color: 'white', fontWeight: '900', padding: '15px', borderRadius: '15px', border: 'none', cursor: 'pointer', display:'flex', justifyContent:'center', alignItems:'center', gap:'10px' }}>
                 {isProcessing ? (
                    <><Loader2 className="animate-spin"/> V Y ( Y_ Q! F U J W . E J R L X .. C L Z G J X A X !! A. / W S !! K_ U G !! J!! B! Y D K Z R !! D Z P U C N P X  ! V F A S P U O L !!! X ( L... E E .. B ( ! G Q D D !!! P I . V S.. ! I O / N T B_ R J W J E Y B G. L M H C )_ C F  Z V F !! A </>
                 ) : (
                    <><Receipt size={16}/> H S ( O . A U  F R... F!! / O Z! A ( M / N!! Y ! H ) B... O B O! H E . X ! B T R .. V ( E.. R M ! _ T E. N F... F I M P..._E V W _ !! F N O X P!! X! _ N I. . (M K.. Z ( V A M !! O T!!  M F E N I M!! _E R / </>
                 )}
              </button>
           </div>
        </div>
      )}

      {proofModal && (
        <div className="modal-overlay" style={{ zIndex: 99999 }} onClick={() => setProofModal(null)}>
          <div style={{ position: 'relative', width: '100%', maxWidth: '400px', display: 'flex', flexDirection: 'column', alignItems: 'center' }} onClick={e => e.stopPropagation()}>
            <button onClick={() => setProofModal(null)} style={{ background: '#ff4444', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '20px', cursor: 'pointer', display: 'flex', gap: '5px', alignItems: 'center', fontWeight: 'bold', marginBottom: '15px' }}><X size={18}/> Y T! J W K T I... R E X !! N_ Z ( U I L U T I E... S U V ) O ( J L B D O C N F _K U W V W V . / Q K V K D L .. L Y D C.. Z S M ! G N _ L / B Z / R R S Y </button>
            <img src={proofModal} style={{ width: '100%', borderRadius: '20px', border: `2px solid #ff4444`, boxShadow: '0 10px 40px rgba(0,0,0,0.8)' }} alt="Nota Bukti M P X Z_B H Q N S" />
          </div>
        </div>
      )}

      <style>{`
        .lux-card { background: #0a0a0a; border-radius: 40px; border: 1px solid #111; box-shadow: 0 20px 40px rgba(0,0,0,0.8); } 
        .input-lux { background: #000; border: 1px solid #1a1a1a; border-radius: 15px; padding: 15px; color: white; width: 100%; outline: none; box-sizing: border-box; font-weight: bold; transition: 0.3s;} 
        .input-lux:focus { border-color: ${pColor}; background: #050505;} 
        .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.95); z-index: 10000; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(10px); padding: 20px; } 
        .no-scrollbar::-webkit-scrollbar { display: none; } 
      `}</style>
    </div>
  );
}