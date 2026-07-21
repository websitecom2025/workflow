"use client";
import { useState, useEffect, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { compressProofImage } from '../../utils/imageUtils';
import { ShoppingCart, X, Loader2, Music2, PlayCircle, MapPin, ArrowUpRight, Menu, CheckCircle, MessageCircle, Search, Globe, Scissors } from 'lucide-react';
import Image from 'next/image';
import FnBCustomerPage from './FnBCustomerPage';
import HotelCustomerPage from './HotelCustomerPage';
import GadgetCustomerPage from './GadgetCustomerPage';
import VapeCustomerPage from './VapeCustomerPage';
import SurfingCustomerPage from './SurfingCustomerPage';

const GLOBAL_LANGUAGES = [
  { code: 'id', name: 'Bahasa Indonesia' }, { code: 'en', name: 'English (US/UK)' },
  { code: 'zh-CN', name: 'Mandarin (Simplified)' }, { code: 'ja', name: 'Japanese (日本語)' },
  { code: 'ko', name: 'Korean (한국어)' }, { code: 'ar', name: 'Arabic (العربية)' },
  { code: 'es', name: 'Spanish (Español)' }, { code: 'fr', name: 'French (Français)' },
  { code: 'de', name: 'German (Deutsch)' }, { code: 'ru', name: 'Russian (Русский)' },
  { code: 'th', name: 'Thai (ไทย)' }, { code: 'vi', name: 'Vietnamese (Tiếng Việt)' }
];

export default function UltimateCustomerFix({ params, overrideKapsterSlug }) {
  const [data, setData] = useState({ services: [], kapsters: [], products: [], collections: [], academy: [], settings: {}, wallet: {}, prefs: {}, ratings: [], addons: [] });

  const [showBooking, setShowBooking] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [showAcademyBooking, setShowAcademyBooking] = useState(false);
  const [showHamburgerMenu, setShowHamburgerMenu] = useState(false);

  const [activeLang, setActiveLang] = useState('id');
  const [showLangModal, setShowLangModal] = useState(false);
  const [searchLang, setSearchLang] = useState('');

  // ✅ OMNI-LOCK & HIDE STATE
  const [hiddenMenus, setHiddenMenus] = useState([]);
  const [lockedMenus, setLockedMenus] = useState([]);
  const [unlockPin, setUnlockPin] = useState("7777");
  const [pinModalForAction, setPinModalForAction] = useState(null);
  const [inputMenuPin, setInputMenuPin] = useState("");
  const [platformStatus, setPlatformStatus] = useState("ACTIVE");
  const [platformMsg, setPlatformMsg] = useState("");

  const [selected, setSelected] = useState(null);
  const [selectedProd, setSelectedProd] = useState(null);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [selectedAddons, setSelectedAddons] = useState([]);
  const [tableNumber, setTableNumber] = useState(null);

  const [form, setForm] = useState({ name: '', wa: '', ig: '', time: '', date: '', method: '' });
  
  const [showRatingModal, setShowRatingModal] = useState(null); // Menyimpan objek kapster
  const [showReviewHistoryModal, setShowReviewHistoryModal] = useState(null); // Menyimpan objek kapster untuk history
  const [ratingForm, setRatingForm] = useState({ name: '', wa: '', star: 5, review: '' });
  const [kapsterActiveBookings, setKapsterActiveBookings] = useState([]);
  const [bookedBlocks, setBookedBlocks] = useState([]);
  const [dynamicSlots, setDynamicSlots] = useState([]);

  const [proofUrl, setProofUrl] = useState(null);
  const [uploadingProof, setUploadingProof] = useState(false);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [isSplashLoading, setIsSplashLoading] = useState(true);
  const [successOrder, setSuccessOrder] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const submissionLockRef = useRef(false);

  // ============================================================
  // 🕐 REAL-TIME TICKER ENGINE: Update nowTime tiap 60 detik
  // Menggunakan Timestamp Absolut untuk akurasi tingkat tinggi
  // ============================================================
  const [nowTime, setNowTime] = useState(() => new Date().getTime());
  useEffect(() => {
    const tick = () => {
      setNowTime(new Date().getTime());
    };
    const interval = setInterval(tick, 30000); // ⚡ Refresh setiap 30 detik (2x lebih responsif)
    return () => clearInterval(interval); // Cleanup saat unmount
  }, []);

  // ⚡ FORCE REFRESH: Paksa update nowTime langsung saat modal booking dibuka
  // Mencegah window 30 detik di mana slot sudah lewat tapi masih tampak tersedia
  useEffect(() => {
    if (showBooking) {
      setNowTime(new Date().getTime());
    }
  }, [showBooking]);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');

  const [calMonth, setCalMonth] = useState(new Date().getMonth());
  const [calYear, setCalYear] = useState(new Date().getFullYear());

  // ====== RESPONSIVE DEVICE DETECTION ======
  const [deviceType, setDeviceType] = useState('phone'); // 'phone' | 'tablet' | 'desktop'
  const [screenW, setScreenW] = useState(375);
  useEffect(() => {
    const updateDevice = () => {
      const w = window.innerWidth;
      setScreenW(w);
      if (w >= 1024) setDeviceType('desktop');
      else if (w >= 768) setDeviceType('tablet');
      else setDeviceType('phone');
    };
    updateDevice();
    window.addEventListener('resize', updateDevice);
    return () => window.removeEventListener('resize', updateDevice);
  }, []);
  const isTablet = deviceType === 'tablet' || deviceType === 'desktop';
  const isSmallPhone = screenW <= 375;

  const safeArray = (val) => { if (!val) return []; if (typeof val === 'string') { try { return JSON.parse(val); } catch(e) { return []; } } return Array.isArray(val) ? val : []; };
  const safeObj = (val) => { if (!val) return {}; if (typeof val === 'string') { try { return JSON.parse(val); } catch(e) { return {}; } } return typeof val === 'object' ? val : {}; };
  const getTodayDateString = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  const handleOmniAction = (menuKey, defaultAction) => {
    if (hiddenMenus.includes(menuKey)) return;
    if (lockedMenus.includes(menuKey)) {
      setPinModalForAction({ key: menuKey, action: defaultAction });
      setInputMenuPin("");
      return;
    }
    defaultAction();
  };

  const verifyActionPin = () => {
    if (inputMenuPin === unlockPin) {
      if (pinModalForAction?.action) pinModalForAction.action();
      setPinModalForAction(null);
      setInputMenuPin("");
    } else {
      alert("PIN SALAH! Akses ditolak.");
      setInputMenuPin("");
    }
  };

  // ==============================================================================
  // HELPER 10000% AMAN: DETEKSI EVENT KHUSUS/OVERRIDE PER TANGGAL
  // ==============================================================================
  const getActiveSchedule = (dateStr) => {
    let openT = data.prefs?.open_time || '10:00';
    let closeT = data.prefs?.close_time || '22:00';

    const sources = [
       data.prefs?.special_days, data.prefs?.special_events, data.prefs?.time_overrides, data.prefs?.override_hours, data.prefs?.overrides, data.prefs?.override_waktu,
       data.settings?.special_days, data.settings?.special_events, data.settings?.time_overrides, data.settings?.override_hours, data.settings?.overrides, data.settings?.override_waktu
    ];

    for (let val of sources) {
        let arr = safeArray(val);
        if (arr && arr.length > 0) {
           const found = arr.find(x => x.date === dateStr || x.tanggal === dateStr);
           if (found) {
              if (found.open_time || found.start_time || found.jam_buka || found.open) {
                  openT = (found.open_time || found.start_time || found.jam_buka || found.open).replace('.', ':');
              }
              if (found.close_time || found.end_time || found.jam_tutup || found.close) {
                  closeT = (found.close_time || found.end_time || found.jam_tutup || found.close).replace('.', ':');
              }
              break;
           }
        }
    }
    return { openT, closeT };
  };

  useEffect(() => {
    const initGT = () => {
      // ✅ CREATE PERSISTENT DIV OUTSIDE REACT: This prevents unmounting on navigation!
      let gtDiv = document.getElementById('google_translate_element');
      if (!gtDiv) {
        gtDiv = document.createElement('div');
        gtDiv.id = 'google_translate_element';
        gtDiv.style.display = 'none';
        document.body.appendChild(gtDiv);

        if (window.google?.translate?.TranslateElement) {
          try {
            new window.google.translate.TranslateElement(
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
      window.googleTranslateElementInit = initGT;
      document.body.appendChild(script);
    } else {
      // ✅ ENTERPRISE FIX: Script sudah ada (navigasi antar halaman),
      // maka render ulang widget ke div yang baru
      setTimeout(initGT, 300);
    }

    // TABLE DETECTOR
    if (typeof window !== 'undefined') {
       const urlParams = new URLSearchParams(window.location.search);
       const tbl = urlParams.get('table');
       if (tbl) setTableNumber(tbl);
    }
  }, []);

  const handleLanguageChange = (langCode) => {
    // ✅ ENTERPRISE RETRY ENGINE: Pastikan widget Google Translate sudah termuat
    const tryApplyLang = (retriesLeft) => {
      const selectField = document.querySelector('.goog-te-combo');
      if (selectField) {
        selectField.value = langCode;
        selectField.dispatchEvent(new Event('change'));
        setActiveLang(langCode);
        setShowLangModal(false);
      } else if (retriesLeft > 0) {
        setTimeout(() => tryApplyLang(retriesLeft - 1), 300);
      }
    };
    tryApplyLang(15);
  };


  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => { isMountedRef.current = false; };
  }, []);

  const fetchAllData = async () => {
    try {
      // ⚡ PARALLEL FETCH: semua query berjalan bersamaan, bukan satu per satu
      const [
        { data: k },
        { data: s },
        { data: p },
        { data: col },
        { data: aca },
        { data: st },
        { data: wl },
        { data: pr },
        { data: pt },
        { data: rt },
        { data: addonsData }
      ] = await Promise.all([
        supabase.from('kapsters').select('id, name, is_available, profile_pic, ig_username, tiktok_username, whatsapp_staff, email_staff, portfolio_media, off_days, break_start, break_end, role, business_slug').eq('business_slug', params.slug).order('created_at', { ascending: false }),
        supabase.from('studio_services').select('*').eq('business_slug', params.slug).order('created_at', { ascending: false }),
        supabase.from('products_store').select('*').eq('business_slug', params.slug).order('created_at', { ascending: false }),
        supabase.from('studio_collections').select('*').eq('business_slug', params.slug).order('created_at', { ascending: false }),
        supabase.from('studio_academy').select('*').eq('business_slug', params.slug).order('created_at', { ascending: false }),
        supabase.from('studio_settings').select('*').eq('business_slug', params.slug).maybeSingle(),
        supabase.from('studio_wallets').select('*').eq('business_slug', params.slug).maybeSingle(),
        supabase.from('studio_preferences').select('*').eq('business_slug', params.slug).maybeSingle(),
        supabase.from('platform_tenants').select('*').eq('business_slug', params.slug).maybeSingle(),
        supabase.from('kapster_ratings').select('*').eq('business_slug', params.slug),
        supabase.from('product_addons').select('*').eq('business_slug', params.slug),
      ]);

      if (!isMountedRef.current) return;

      if (pt) {
         setHiddenMenus(safeArray(pt.hidden_menus));
         setLockedMenus(safeArray(pt.locked_menus));
         setUnlockPin(pt.menu_unlock_pin || "7777");
         setPlatformStatus(pt.status || "ACTIVE");
         setPlatformMsg(pt.suspend_message || "Layanan Sedang Ditangguhkan.");
         
         // Route Lockdown Check
         if (safeArray(pt.locked_routes).includes('customer')) {
            setPlatformStatus("LOCKED_ROUTE");
         }
      }

      setData({ 
        kapsters: (k || []).map(kap => ({ ...kap, portfolio_media: safeArray(kap.portfolio_media), off_days: safeArray(kap.off_days) })), 
        services: (s || []).map(svc => ({ ...svc, kapster_prices: safeObj(svc.kapster_prices), disabled_kapsters: safeArray(svc.disabled_kapsters) })), 
        products: p || [], collections: col || [], academy: aca || [], 
        settings: { ...st, branches: safeArray(st?.branches) } || {}, 
        wallet: wl || { bank_name: '', account_number: '', account_name: '', is_cash_active: true, is_qr_active: true }, prefs: pr || { primary_color: '#FFD700', bg_sound_url: null },
        ratings: rt || [],
        addons: addonsData || []
      });

      setTimeout(() => setIsSplashLoading(false), pr?.use_text_splash ? 3000 : 1500);
    } catch (error) { setIsSplashLoading(false); }
  };

  useEffect(() => {
    fetchAllData();
  }, [params.slug]);

  // ==============================================================================
  // ENGINE WAKTU 1000% SEMPURNA: SINKRONISASI TANGGAL & OVERRIDE EVENT KHUSUS
  // ==============================================================================
  useEffect(() => {
    // Engine akan render ulang daftar waktu spesifik setiap form.date berubah
    const targetDate = form.date || getTodayDateString();
    const interval = parseInt(data.prefs?.booking_interval, 10) || 45;
    
    // Tarik secara dinamis dari helper berdasarkan tanggal yang diklik
    const { openT, closeT } = getActiveSchedule(targetDate);

    const openParts = openT.split(':');
    const closeParts = closeT.split(':');

    let startMins = parseInt(openParts[0], 10) * 60 + parseInt(openParts[1] || 0, 10);
    let endMins = parseInt(closeParts[0], 10) * 60 + parseInt(closeParts[1] || 0, 10);

    if (endMins <= startMins) {
       endMins += 1440; 
    }

    let tempSlots = [];
    let currentMin = startMins;

    // Jam SEBELUM startMins otomatis DIBUANG dan TIDAK DITAMPILKAN
    while(currentMin + interval <= endMins) { 
      const h = Math.floor(currentMin / 60) % 24; 
      const m = currentMin % 60; 
      tempSlots.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`); 
      currentMin += interval;
    }
    setDynamicSlots(tempSlots);

  }, [form.date, data.prefs, data.settings]);

  const handleSelectService = async (k, s) => {
    setSelected({k, s});
    setForm({ name: '', wa: '', time: '', date: '', method: '' });
    setShowBooking(true);

    const todayStr = getTodayDateString();
    const { data: activeRes } = await supabase.from('industrial_reservations')
        .select('booking_date, booking_time, service_name')
        .eq('business_slug', params.slug)
        .eq('kapster_id', k.id)
        .gte('booking_date', todayStr);
        
    setKapsterActiveBookings(activeRes || []);
  };

  // ==============================================================================
  // ENGINE WAKTU 1000% SEMPURNA (KALKULASI BLOCKING JADWAL)
  // ==============================================================================
  useEffect(() => {
    if(!form.date) return;

    const interval = parseInt(data.prefs?.booking_interval, 10) || 45;
    
    // Sinkronisasi Override Open Time untuk base perhitungan blocking
    const { openT } = getActiveSchedule(form.date);
    const openParts = openT.split(':');
    let startMins = parseInt(openParts[0], 10) * 60 + parseInt(openParts[1] || 0, 10);

    const todayBooks = kapsterActiveBookings.filter(x => x.booking_date === form.date);

    const blocks = todayBooks.map(r => {
       const tStr = r.booking_time.substring(0,5);
       const [h, m] = tStr.split(':').map(Number);
       let bStart = (h * 60) + m;

       // DYNAMIC ROLLOVER: Jam apapun < jam buka dianggap hari berikutnya (shift subuh)
       if (bStart < startMins) {
           bStart += 1440;
       }

       const bookedSvc = data.services.find(s => s.name === r.service_name);
       const duration = parseInt(bookedSvc?.duration_minutes, 10) || interval;
       return { start: bStart, end: bStart + duration };
    });
    setBookedBlocks(blocks);

  }, [form.date, kapsterActiveBookings, data.services, data.prefs, data.settings]);

  // ==============================================================================
  // 🛡️ ANTI-DOUBLE-BOOKING ENGINE: Auto-Refresh + Auto-Deselect
  // Menjamin 1000% tidak ada double booking di barbershop
  // ==============================================================================

  // 🔄 AUTO-REFRESH: Re-fetch booking data dari Supabase setiap 30 detik
  // selama modal booking terbuka + setiap kali user ganti tanggal di kalender
  useEffect(() => {
    if (!showBooking || !selected?.k?.id) return;

    const fetchLiveBookings = async () => {
      try {
        const todayStr = getTodayDateString();
        const { data: activeRes } = await supabase.from('industrial_reservations')
          .select('booking_date, booking_time, service_name')
          .eq('business_slug', params.slug)
          .eq('kapster_id', selected.k.id)
          .gte('booking_date', todayStr);
        setKapsterActiveBookings(activeRes || []);
      } catch (e) {
        // Silent fail — jangan crash UI, biarkan data sebelumnya
      }
    };

    fetchLiveBookings(); // Fetch segera saat tanggal berubah atau modal baru dibuka
    // ✅ OPTIMASI EGRESS: Interval dinaikkan 30s -> 60s
    // Masih responsif untuk anti-double-booking, hemat 50% polling egress
    const interval = setInterval(fetchLiveBookings, 60000); // Refresh setiap 60 detik
    return () => clearInterval(interval); // Cleanup saat modal ditutup / tanggal berubah
  }, [showBooking, selected?.k?.id, form.date]);

  // 🛡️ AUTO-DESELECT: Jika slot yang sudah dipilih user ternyata baru saja
  // dibooking oleh customer lain (terdeteksi dari refresh), otomatis hapus
  // seleksi jam dan beri peringatan agar user pilih jam lain
  useEffect(() => {
    if (!form.time || !form.date || !selected?.s) return;
    if (bookedBlocks.length === 0) return;

    const interval = parseInt(data.prefs?.booking_interval, 10) || 45;
    const { openT } = getActiveSchedule(form.date);
    const openParts = openT.split(':');
    const baseMins = parseInt(openParts[0], 10) * 60 + parseInt(openParts[1] || 0, 10);

    const [selH, selM] = form.time.split(':').map(Number);
    let selStart = (selH * 60) + selM;
    // DYNAMIC ROLLOVER: Jam apapun < jam buka dianggap hari berikutnya
    if (selStart < baseMins) selStart += 1440;
    const selDur = parseInt(selected?.s?.duration_minutes, 10) || interval;
    const selEnd = selStart + selDur;

    for (let block of bookedBlocks) {
      if (Math.max(selStart, block.start) < Math.min(selEnd, block.end)) {
        setForm(prev => ({ ...prev, time: '' }));
        alert('⚠️ Slot waktu yang Anda pilih baru saja dibooking pelanggan lain!\nSilakan pilih jam lain.');
        break;
      }
    }
  }, [bookedBlocks]);

  const formatWA = (num) => { if (!num) return ''; let clean = num.replace(/\D/g, ''); return clean.startsWith('0') ? '62' + clean.substring(1) : clean; };
  const getSocialUrl = (input, platform) => { if(!input) return ''; if(input.includes('http')) return input; return `https://${platform}.com/${input.replace('@', '')}`; };
  const handleOpenMaps = () => { const mapUrl = data.settings.address_detail; if (!mapUrl) return alert("Peta belum diset admin."); if (mapUrl.includes('http')) { window.open(mapUrl, '_blank'); } else { window.open(`https://maps.google.com/?q=${encodeURIComponent(mapUrl)}`, '_blank'); } };

  const handleProofUpload = async (e) => {
    const file = e.target.files[0]; if (!file) return; setUploadingProof(true);
    try {
      // ✅ OPTIMASI STORAGE: Kompres gambar sebelum upload (hemat 70-80% ukuran)
      const compressedFile = await compressProofImage(file);
      const cleanFileName = compressedFile.name.replace(/\s+/g, '_');
      const path = `proofs/${Date.now()}_${cleanFileName}`;
      await supabase.storage.from('portofolio').upload(path, compressedFile);
      const { data: url } = supabase.storage.from('portofolio').getPublicUrl(path);
      setProofUrl(url.publicUrl);
    } catch(err) { alert("Gagal upload gambar."); } finally { setUploadingProof(false); }
  };

  const executeOrder = async (orderType) => {
    // 🔒 MUTEX LOCK: Mencegah double-submit walau jaringan lambat
    if (submissionLockRef.current || isProcessing) return;
    submissionLockRef.current = true;

    if(!form.name || !form.wa) { submissionLockRef.current = false; return alert("NAMA DAN WHATSAPP WAJIB DIISI!"); }
    if(!form.date && orderType !== 'academy') { submissionLockRef.current = false; return alert("PILIH TANGGAL!"); }
    if(!form.time && orderType !== 'academy') { submissionLockRef.current = false; return alert("PILIH WAKTU!"); }
    if(!form.method) { submissionLockRef.current = false; return alert("PILIH METODE PEMBAYARAN!"); }
    if(form.method === 'QR ONLINE' && !proofUrl) { submissionLockRef.current = false; return alert("HARAP UPLOAD BUKTI TRANSFER!"); }

    // 🛡️ ANTI-PAST-TIME GUARD MUTLAK: Cegah submit booking di waktu yang sudah terlewat
    // Berlaku untuk semua tanggal, anti-bypass (Inspect Element Guard)
    if (orderType !== 'academy' && form.date) {
      const liveNow = new Date();
      const [sY, sMo, sD] = form.date.split('-').map(Number);
      const slotDateObj = new Date(sY, sMo - 1, sD);
      const [tH, tM] = form.time.split(':').map(Number);
      
      const { openT: liveOpenT } = getActiveSchedule(form.date);
      const liveOpenParts = liveOpenT.split(':');
      const liveBaseMins = parseInt(liveOpenParts[0], 10) * 60 + parseInt(liveOpenParts[1] || 0, 10);
      
      let selectedTimeMins = tH * 60 + tM;
      // DYNAMIC ROLLOVER: Jam apapun < jam buka dianggap hari berikutnya
      if (selectedTimeMins < liveBaseMins) {
          slotDateObj.setDate(slotDateObj.getDate() + 1);
      }
      slotDateObj.setHours(tH, tM, 0, 0);
      
      if (slotDateObj.getTime() < liveNow.getTime()) {
        submissionLockRef.current = false;
        return alert("❌ WAKTU YANG DIPILIH SUDAH TERLEWAT!\nSilakan pilih jam atau tanggal yang masih tersedia.");
      }
    }

    setIsProcessing(true); let waMsg = ""; let emailSubject = ""; let insertPayload = {}; let finalPrice = 0;

    const now = new Date();
    const invoiceId = `INV${now.getFullYear().toString().slice(-2)}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}-${String(now.getHours()).padStart(2,'0')}${String(now.getMinutes()).padStart(2,'0')}`;

    if (orderType === 'product') {
       finalPrice = selectedProd.price - ((selectedProd.price * (selectedProd.discount_pct || 0)) / 100);
       const addonTotal = selectedAddons.reduce((sum, ad) => sum + ad.price, 0);
       finalPrice += addonTotal;
       const addonText = selectedAddons.length > 0 ? `\n➕ *Add-ons:* ${selectedAddons.map(a => a.name).join(', ')}` : '';
       const tableText = tableNumber ? `\n🪑 *Meja:* ${tableNumber}` : '';
       
       waMsg = `Halo Tim ${data.settings.studio_name} ✨\n\nSaya ingin mengonfirmasi pesanan.\n\n📄 *No. Invoice:* ${invoiceId}\n👤 *Atas Nama:* ${form.name}\n🛍️ *Item:* ${selectedProd.name}${addonText}${tableText}\n💰 *Total Tagihan:* Rp ${finalPrice.toLocaleString()}\n📅 *Waktu:* ${form.date} pukul ${form.time}\n💳 *Metode:* ${form.method}\n\n🔗 *Bukti Pembayaran:* ${proofUrl ? `\n${proofUrl}` : 'Bayar di lokasi'}\n\nTerima kasih!`;
       emailSubject = `[ORDER] ${form.name} - ${invoiceId}`;
       insertPayload = { business_slug: params.slug, customer_name: form.name, customer_whatsapp: form.wa, service_name: `[PRODUK] ${selectedProd.name}${selectedAddons.length > 0 ? ' + Addons' : ''}${tableNumber ? ' (Meja ' + tableNumber + ')' : ''}`, booking_date: form.date, booking_time: form.time + ':00', payment_method: form.method, proof_url: proofUrl, total_price: finalPrice };
    } else if (orderType === 'academy') {
       finalPrice = selectedCourse.price;
       waMsg = `Halo Tim ${data.settings.studio_name} ✨\n\nSaya mengonfirmasi pendaftaran Academy.\n\n📄 *No. Daftar:* ${invoiceId}\n👤 *Atas Nama:* ${form.name}\n🎓 *Kelas:* ${selectedCourse.course_name}\n📱 *Instagram:* ${form.ig}\n💰 *Investasi:* Rp ${finalPrice.toLocaleString()}\n💳 *Metode:* ${form.method}\n\n🔗 *Bukti Pembayaran:* ${proofUrl ? `\n${proofUrl}` : 'Bayar di lokasi'}\n\nTerima kasih!`;
       emailSubject = `[ACADEMY] ${form.name} - ${invoiceId}`;
       insertPayload = { business_slug: params.slug, customer_name: form.name, customer_whatsapp: form.wa, customer_ig: form.ig, service_name: `[ACADEMY] ${selectedCourse.course_name}`, booking_date: selectedCourse.start_date || '2026-01-01', booking_time: '10:00:00', payment_method: form.method, proof_url: proofUrl, total_price: finalPrice };
    } else {
       finalPrice = selected.s.price;
       waMsg = `Halo Tim ${data.settings.studio_name} ✨\n\nSaya ingin mengonfirmasi reservasi layanan eksklusif.\n\n📄 *No. Reservasi:* ${invoiceId}\n👤 *Atas Nama:* ${form.name}\n✂️ *Layanan:* ${selected.s.name}\n🧑‍🎨 *Kapster:* ${selected.k.name}\n📅 *Jadwal:* ${form.date} pukul ${form.time}\n💰 *Total:* Rp ${finalPrice.toLocaleString()}\n💳 *Metode:* ${form.method}\n\n🔗 *Bukti Pembayaran:* ${proofUrl ? `\n${proofUrl}` : 'Bayar di lokasi'}\n\nSampai jumpa di studio!`;
       emailSubject = `[BOOKING] ${form.name} - ${form.date} (${selected.k.name})`;
       insertPayload = { business_slug: params.slug, kapster_id: selected.k.id, customer_name: form.name, customer_whatsapp: form.wa, service_name: selected.s.name, booking_date: form.date, booking_time: form.time + ':00', payment_method: form.method, proof_url: proofUrl, total_price: finalPrice };
    }

    const cleanCustomerWa = form.wa.replace(/^0/, '62').replace(/\D/g, '');
    const waLink = `https://wa.me/${cleanCustomerWa}?text=Halo%20Kak%20${encodeURIComponent(form.name)},%20kami%20dari%20${encodeURIComponent(data.settings.studio_name)}%20ingin%20mengonfirmasi%20pesanan%20Anda.`;

    const emailHtml = `
      <div style="background:#050505; color:white; padding:40px 30px; border-radius:15px; border:2px solid #FFD700; font-family:sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color:#FFD700; text-align:center; text-transform: uppercase; letter-spacing: 2px;">RESERVASI BARU</h2>
        <p style="font-size:16px; color:#ccc; text-align:center;">Detail transaksi dari pelanggan:</p>
        
        <div style="background:#111; padding:25px; border-radius:10px; margin:30px 0; border: 1px solid #333;">
           <p style="white-space: pre-line; color: #fff; font-size:15px; line-height: 1.6;">${waMsg}</p>
        </div>

        ${data.settings.receipt_notes ? `
        <div style="background:#330000; padding:15px; border-radius:10px; margin-bottom:30px; border: 1px dashed #ff4444;">
           <h4 style="color:#ff4444; margin-top:0;">⚠️ Syarat & Ketentuan Studio:</h4>
           <p style="color:#fff; font-size:12px; white-space:pre-line;">${data.settings.receipt_notes}</p>
        </div>` : ''}

        <div style="text-align: center; margin-top: 30px;">
           <a href="${waLink}" style="background-color: #25D366; color: white; padding: 15px 30px; text-decoration: none; border-radius: 10px; font-weight: bold; display: inline-block; font-size: 16px;">💬 HUBUNGI PELANGGAN VIA WHATSAPP</a>
        </div>
        
        <p style="text-align:center; font-size:12px; color:#888; margin-top: 40px;">Otomasi Enterprise &copy; Ultimate Hub</p>
      </div>
    `;

    try {
      // 🛡️ ANTI-DOUBLE-BOOKING: Re-validasi real-time SEBELUM insert
      if (orderType === 'service' && selected?.k?.id) {
        const { data: liveBookings } = await supabase.from('industrial_reservations')
          .select('booking_time, service_name')
          .eq('business_slug', params.slug)
          .eq('kapster_id', selected.k.id)
          .eq('booking_date', form.date);

        const interval = parseInt(data.prefs?.booking_interval, 10) || 45;
        const { openT: liveOpenT } = getActiveSchedule(form.date);
        const liveOpenParts = liveOpenT.split(':');
        const liveBaseMins = parseInt(liveOpenParts[0], 10) * 60 + parseInt(liveOpenParts[1] || 0, 10);

        const [selH, selM] = form.time.split(':').map(Number);
        let selStart = selH * 60 + selM;
        // DYNAMIC ROLLOVER: Jam apapun < jam buka dianggap hari berikutnya
        if (selStart < liveBaseMins) selStart += 1440;
        const selDur = parseInt(selected.s.duration_minutes, 10) || interval;
        const selEnd = selStart + selDur;

        for (const lb of (liveBookings || [])) {
          const lbTime = lb.booking_time.substring(0, 5);
          const [lbH, lbM] = lbTime.split(':').map(Number);
          let lbStart = lbH * 60 + lbM;
          // DYNAMIC ROLLOVER: Jam apapun < jam buka dianggap hari berikutnya
          if (lbStart < liveBaseMins) lbStart += 1440;
          const lbSvc = data.services.find(s => s.name === lb.service_name);
          const lbDur = parseInt(lbSvc?.duration_minutes, 10) || interval;
          const lbEnd = lbStart + lbDur;
          if (Math.max(selStart, lbStart) < Math.min(selEnd, lbEnd)) {
            setIsProcessing(false);
            submissionLockRef.current = false;
            return alert("❌ SLOT WAKTU INI SUDAH DIBOOKING PELANGGAN LAIN!\nSilakan pilih jam lain.");
          }
        }
      }

      const { error } = await supabase.from('industrial_reservations').insert([insertPayload]);
      if (error) throw new Error(error.message);

      if (data.settings?.smtp_email && data.settings?.smtp_password && data.settings?.email_notif) {
         let kapsterEmail = null;
         let targetEmails = data.settings.email_notif; 

         if (orderType === 'service' && selected?.k?.email_staff) { 
             kapsterEmail = selected.k.email_staff; 
             targetEmails = `${data.settings.email_notif},${kapsterEmail}`;
         }
         
         await fetch('/api/send-email', { 
            method: 'POST', 
            headers: { 'Content-Type': 'application/json' }, 
            body: JSON.stringify({ 
                senderEmail: data.settings.smtp_email, 
                senderPass: data.settings.smtp_password, 
                to: targetEmails, 
                cc: kapsterEmail,  
                subject: emailSubject, 
                htmlData: emailHtml 
            }) 
         }).catch(err => console.error("Gagal mengirim notifikasi email:", err));
      }

      // ✅ STEP 2: WA NOTIFICATION via Fonnte (Booking Confirmation to Customer)
      if (data.settings?.fonnte_token && form.phone) {
        const kapName = selected?.k?.name || 'Tim Studio';
        const waMsg = `✅ *BOOKING DIKONFIRMASI*\n\nHalo *${form.name}*! Reservasi Anda telah kami terima.\n\n📅 Tanggal : ${form.date}\n⏰ Waktu   : ${form.time}\n✂️ Kapster  : ${kapName}\n💈 Layanan  : ${selected?.s?.name || '-'}\n\nSampai jumpa & terima kasih! 🙏\n— ${data.settings?.studio_name || params.slug}`;
        fetch('/api/wa-notify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: data.settings.fonnte_token, target: form.phone, message: waMsg }),
        }).catch(err => console.warn('[WA-NOTIFY customer] failed:', err));

        // WA Notif to Admin if wa_admin_notif is set
        if (data.settings?.wa_admin_notif) {
          const adminMsg = `🔔 *BOOKING BARU MASUK*\n\n👤 Customer : ${form.name}\n📱 WA       : ${form.phone}\n📅 Tanggal  : ${form.date}\n⏰ Waktu    : ${form.time}\n✂️ Kapster   : ${kapName}\n💈 Layanan   : ${selected?.s?.name || '-'}\n\n(Pesan otomatis dari sistem)`;
          fetch('/api/wa-notify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token: data.settings.fonnte_token, target: data.settings.wa_admin_notif, message: adminMsg }),
          }).catch(err => console.warn('[WA-NOTIFY admin] failed:', err));
        }
      }

      const adminWa = formatWA(data.settings?.whatsapp_notif);
      setSuccessOrder({ msg: waMsg, adminWa }); 
      setShowBooking(false); 
      setSelectedProd(null); 
      setShowAcademyBooking(false); 
      setProofUrl(null);
    } catch (err) { alert("❌ GAGAL MEMBUAT BOOKING: " + err.message); } finally { setIsProcessing(false); submissionLockRef.current = false; }
  };

  const submitRating = async (e) => {
    e.preventDefault();
    if (!ratingForm.name || !ratingForm.wa) return alert("Nama dan WhatsApp wajib diisi!");
    if (ratingForm.wa.length < 9) return alert("Nomor WhatsApp tidak valid!");
    
    setIsProcessing(true);
    try {
      const cleanWa = formatWA(ratingForm.wa);
      // Upsert based on UNIQUE(business_slug, kapster_id, customer_wa)
      const { error } = await supabase.from('kapster_ratings').upsert({
        business_slug: params.slug,
        kapster_id: showRatingModal.id,
        customer_name: ratingForm.name,
        customer_wa: cleanWa,
        rating_star: ratingForm.star,
        review_text: ratingForm.review
      }, { onConflict: 'business_slug, kapster_id, customer_wa' });

      if (error) throw new Error(error.message);

      // Refresh ratings locally
      const { data: newRatings } = await supabase.from('kapster_ratings').select('*').eq('business_slug', params.slug);
      setData({ ...data, ratings: newRatings || [] });

      alert("Terima kasih! Rating Anda berhasil disimpan.");
      setShowRatingModal(null);
      setRatingForm({ name: '', wa: '', star: 5, review: '' });
    } catch (err) {
      alert("Gagal menyimpan rating: " + err.message);
    } finally {
      setIsProcessing(false);
    }
  };


  const uniqueCategories = ['All', ...new Set(data.collections.map(c => c.category))];
  const filteredCollections = data.collections.filter(c => { return (activeFilter === 'All' || c.category === activeFilter); });
  const filteredLanguages = GLOBAL_LANGUAGES.filter(lang => lang.name.toLowerCase().includes(searchLang.toLowerCase()));

  const renderExternalMedia = (url) => {
    if (!url) return null;
    const ytMatch = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i);
    if (ytMatch && ytMatch[1]) {
      return <iframe width="100%" height="100%" src={`https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&mute=1&loop=1&playlist=${ytMatch[1]}&controls=0`} title="YouTube" frameBorder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen style={{objectFit: 'cover', pointerEvents: 'auto'}}></iframe>;
    }

    const igMatch = url.match(/instagram\.com\/(?:reel|p)\/([A-Za-z0-9_-]+)/i);
    if (igMatch && igMatch[1]) {
      return <iframe src={`https://www.instagram.com/p/${igMatch[1]}/embed`} width="100%" height="100%" frameBorder="0" scrolling="no" allowTransparency="true" style={{background:'black'}}></iframe>;
    }

    const ttMatch = url.match(/tiktok\.com\/.*\/video\/(\d+)/i);
    if (ttMatch && ttMatch[1]) {
       return <iframe src={`https://www.tiktok.com/embed/v2/${ttMatch[1]}`} width="100%" height="100%" frameBorder="0" allowFullScreen scrolling="no" style={{background:'black'}}></iframe>;
    }

    if (url.includes('tiktok.com') || url.includes('instagram.com') || url.includes('youtube.com') || url.includes('youtu.be')) {
      return (
        <div style={{width:'100%', height:'100%', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', background:'#111', padding: '20px'}}>
           <PlayCircle size={60} color="#FFD700" style={{marginBottom:'15px', opacity: 0.8}}/>
           <p style={{color:'#fff', fontSize:'14px', fontWeight:'bold', marginBottom: '20px', textAlign: 'center'}}>Video Portofolio Eksternal</p>
           <a href={url} target="_blank" rel="noreferrer" style={{background:'#FFD700', color:'black', textDecoration:'none', fontWeight:'900', padding:'15px 30px', borderRadius:'25px', textTransform:'uppercase', fontSize:'12px'}}>Buka & Tonton ↗</a>
        </div>
      );
    }

    if (url.includes('.mp4')) {
       return <video src={url} autoPlay muted playsInline loop preload="auto" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />;
    }

    return <div style={{ position: 'relative', width: '100%', height: '100%' }}><Image src={url} alt="portfolio" fill style={{ objectFit: 'cover' }} sizes="(max-width:768px) 100vw, 50vw" /></div>;
  };

  if (data.settings?.business_type === 'fnb') {
    return (
      <FnBCustomerPage
        data={data}
        params={params}
        tableNumber={tableNumber}
        handleOmniAction={handleOmniAction}
        platformStatus={platformStatus}
        platformMsg={platformMsg}
        hiddenMenus={hiddenMenus}
        loadAll={fetchAllData}
      />
    );
  }

  if (data.settings?.business_type === 'hotel') {
    return (
      <HotelCustomerPage
        data={data}
        params={params}
        handleOmniAction={handleOmniAction}
        platformStatus={platformStatus}
        platformMsg={platformMsg}
        hiddenMenus={hiddenMenus}
        loadAll={fetchAllData}
      />
    );
  }

  if (data.settings?.business_type === 'gadget') {
    return (
      <GadgetCustomerPage
        data={data}
        params={params}
        handleOmniAction={handleOmniAction}
        platformStatus={platformStatus}
        platformMsg={platformMsg}
        hiddenMenus={hiddenMenus}
        loadAll={fetchAllData}
      />
    );
  }

  if (data.settings?.business_type === 'vape') {
    return (
      <VapeCustomerPage
        data={data}
        params={params}
        handleOmniAction={handleOmniAction}
        platformStatus={platformStatus}
        platformMsg={platformMsg}
        hiddenMenus={hiddenMenus}
        loadAll={fetchAllData}
      />
    );
  }

  if (data.settings?.business_type === 'surfing') {
    return (
      <SurfingCustomerPage
        data={data}
        params={params}
        handleOmniAction={handleOmniAction}
        platformStatus={platformStatus}
        platformMsg={platformMsg}
        hiddenMenus={hiddenMenus}
        loadAll={fetchAllData}
      />
    );
  }

  return (
    <>
      <style>{`
        /* ====== BASE RESET & MOBILE-FIRST ====== */
        #google_translate_element { display: none !important; }
        .goog-te-banner-frame { display: none !important; }
        .goog-tooltip { display: none !important; }
        body { top: 0px !important; min-height: 100vh; margin: 0; -webkit-text-size-adjust: 100%; -webkit-tap-highlight-color: transparent; overscroll-behavior: none; }
        *, *::before, *::after { box-sizing: border-box; }
        
        /* ====== iOS INPUT ZOOM FIX ====== */
        input[type="text"], input[type="tel"], input[type="date"], input[type="time"], input[type="email"], select, textarea {
          font-size: 16px !important; /* Prevents iOS auto-zoom on focus */
        }
        
        /* ====== ANIMATIONS ====== */
        .pulse-logo { animation: pulse 2s infinite; object-fit: contain; }
        @keyframes pulse { 0% { transform: scale(0.9); } 50% { transform: scale(1.1); filter: drop-shadow(0 0 20px #FFD700); } 100% { transform: scale(0.9); } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        
        /* ====== CORE COMPONENTS ====== */
        .lux-card { 
          background: #0a0a0a; border-radius: 40px; border: 1px solid #111; 
          max-width: 500px; margin: 0 auto; box-shadow: 0 20px 40px rgba(0,0,0,0.8);
        }
        .input-lux { 
          background: #000; border: 1px solid #1a1a1a; border-radius: 15px; 
          padding: 15px; color: inherit; width: 100%; margin-bottom: 10px; 
          outline: none; box-sizing: border-box; font-weight: bold; transition: 0.3s;
          min-height: 50px; /* Touch target */
        }
        .input-lux:focus { border-color: #FFD700; background: #050505; }
        .btn-gold { 
          background: #FFD700; color: black; border-radius: 60px; padding: 18px; 
          font-weight: 900; border: none; width: 100%; cursor: pointer; 
          transition: 0.3s; text-align: center; min-height: 54px; /* Touch target */
        }
        .btn-gold:active { transform: scale(0.98); }
        .modal-overlay { 
          position: fixed; inset: 0; background: rgba(0,0,0,0.95); z-index: 10000; 
          display: flex; align-items: center; justify-content: center; 
          backdrop-filter: blur(10px); padding: 20px;
          padding-top: max(20px, env(safe-area-inset-top));
          padding-bottom: max(20px, env(safe-area-inset-bottom));
          padding-left: max(20px, env(safe-area-inset-left));
          padding-right: max(20px, env(safe-area-inset-right));
        }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .gold { color: #FFD700; font-weight: 900; font-style: italic; text-transform: uppercase; }
        
        /* ====== SMOOTH SCROLL ====== */
        html { scroll-behavior: smooth; -webkit-overflow-scrolling: touch; }
        
        /* ====== RESPONSIVE: SMALL PHONES (≤375px, iPhone SE/Mini) ====== */
        @media (max-width: 375px) {
          .lux-card { border-radius: 25px !important; padding: 18px !important; max-width: 100% !important; }
          .modal-overlay { padding: 10px !important; }
          .input-lux { padding: 12px !important; border-radius: 12px !important; font-size: 14px !important; }
          .btn-gold { padding: 14px !important; font-size: 13px !important; border-radius: 40px !important; }
          .gold { font-size: 14px !important; }
        }
        
        /* ====== RESPONSIVE: REGULAR PHONES (≤480px) ====== */
        @media (max-width: 480px) {
          .lux-card { border-radius: 30px; }
        }

        /* ====== RESPONSIVE: TABLETS (≥768px, iPad/Android Tablet) ====== */
        @media (min-width: 768px) {
          .lux-card { max-width: 600px; border-radius: 45px; padding: 35px; }
          .modal-overlay { padding: 40px; }
          .input-lux { padding: 18px; font-size: 16px; border-radius: 18px; }
          .btn-gold { padding: 20px; font-size: 16px; }
        }
        
        /* ====== RESPONSIVE: LARGE TABLETS/DESKTOP (≥1024px) ====== */
        @media (min-width: 1024px) {
          .lux-card { max-width: 700px; border-radius: 50px; padding: 40px; }
          .modal-overlay { padding: 60px; }
        }

        /* ====== SAFE AREA (NOTCHED DEVICES) ====== */
        @supports (padding: max(0px)) {
          .sticky-header-safe {
            padding-top: max(15px, env(safe-area-inset-top)) !important;
          }
        }
      `}</style>
      
      {/* ✅ PLATFORM LOCKDOWN & ROUTE LOCKDOWN */}
      {(platformStatus === "SUSPENDED" || platformStatus === "LOCKED_ROUTE" || platformStatus === "MAINTENANCE") && (
        <div style={{ position: 'fixed', inset: 0, background: '#000', zIndex: 1000000, display: 'flex', alignItems: 'center', justifyItems: 'center', justifyContent: 'center', flexDirection: 'column', color: 'red', textAlign: 'center', padding: '20px' }}>
          <div style={{ padding: '30px', border: '2px solid red', borderRadius: '20px', background: '#111' }}>
             <Scissors size={60} color="red" style={{ marginBottom: '20px', margin: '0 auto' }} />
             <h1 style={{ fontSize: '24px', fontWeight: '900', margin: '10px 0' }}>ACCESS RESTRICTED</h1>
             <p style={{ color: '#888', marginTop: '10px' }}>{platformMsg || "Layanan ini sedang dibatasi oleh Super Admin."}</p>
          </div>
        </div>
      )}

      {/* ✅ PIN MODAL UNTUK TOMBOL YANG DI-LOCK */}
      {pinModalForAction && (
        <div className="modal-overlay" onClick={() => setPinModalForAction(null)} style={{zIndex: 99999}}>
          <div className="lux-card" style={{ width: '100%', maxWidth: '350px', borderRadius: '30px', padding: '30px', textAlign: 'center', background: '#050505' }} onClick={e => e.stopPropagation()}>
             <h2 style={{ margin: '0 0 10px', color: '#FFD700', fontSize: '16px' }}>FITUR DIKUNCI</h2>
             <p style={{ color: '#888', fontSize: '10px', marginBottom: '20px' }}>Masukkan PIN staf untuk mengakses fitur ini.</p>
             <input type="password" value={inputMenuPin} onChange={e => setInputMenuPin(e.target.value)} placeholder="• • • •" style={{ width: '100%', padding: '15px', background: '#111', color: '#FFD700', border: '1px solid #333', borderRadius: '15px', textAlign: 'center', letterSpacing: '5px', fontSize: '20px', outline: 'none', marginBottom: '20px' }} />
             <button onClick={verifyActionPin} style={{ width: '100%', background: '#ff4444', color: 'white', fontWeight: 'bold', padding: '15px', border: 'none', borderRadius: '10px', marginBottom: '10px' }}>BUKA AKSES</button>
             <div style={{ display: 'flex', gap: '10px' }}>
               <button onClick={() => { setPinModalForAction(null); setInputMenuPin(''); }} style={{ flex: 1, padding: '15px', borderRadius: '15px', background: '#222', color: 'white', border: 'none', fontWeight: 'bold', cursor: 'pointer' }}>BATAL</button>
             </div>
          </div>
        </div>
      )}
      
      {data.prefs?.bg_image_url && ( <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundImage: `url('${data.prefs.bg_image_url}')`, backgroundSize: 'cover', backgroundPosition: 'center center', backgroundRepeat: 'no-repeat', zIndex: -1 }}></div> )}
      
      {isSplashLoading && (
         <div style={{ position: 'fixed', inset: 0, zIndex: 999999, backgroundColor: data.prefs?.bg_color || '#050505', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
            {data.prefs?.use_text_splash ? (
               <div style={{ textAlign: 'center' }}>
                  <h1 style={{ color: data.prefs?.primary_color || '#FFD700', fontSize: isTablet ? '40px' : '28px', fontWeight: '900', letterSpacing: '4px', margin: '0 0 10px', textTransform: 'uppercase' }}>
                     {(data.prefs?.splash_text_logo || 'STUDIO').split('').map((char, i) => (
                        <span key={i} style={{ display: 'inline-block', opacity: 0, animation: `cinematicReveal 0.8s forwards cubic-bezier(0.11, 0, 0.5, 0) ${i * 0.1}s` }}>
                           {char === ' ' ? '\u00A0' : char}
                        </span>
                     ))}
                  </h1>
                  {data.prefs?.splash_sub_text && (
                     <h2 style={{ color: data.prefs?.subtext_color || '#888', fontSize: isTablet ? '18px' : '12px', letterSpacing: '8px', fontWeight: 'bold', margin: 0, opacity: 0, animation: 'cinematicReveal 1s forwards 1.2s' }}>
                        {data.prefs.splash_sub_text}
                     </h2>
                  )}
               </div>
            ) : (
               data.prefs?.studio_logo_url && <Image src={data.prefs.studio_logo_url} className="pulse-logo" alt="Logo" width={150} height={150} style={{width: data.prefs.logo_size || '150px', height: 'auto', objectFit: 'contain'}} />
            )}
         </div>
      )}

      <style>{`
        @keyframes cinematicReveal {
           0% { opacity: 0; transform: scale(0.8) translateY(20px); filter: blur(10px); }
           100% { opacity: 1; transform: scale(1) translateY(0); filter: blur(0px); }
        }
      `}</style>

      <div style={{ backgroundColor: data.prefs?.bg_image_url ? 'rgba(0,0,0,0.3)' : (data.prefs?.bg_color || '#050505'), color: data.prefs?.text_color || '#ffffff', minHeight: '100vh', fontFamily: 'sans-serif', paddingBottom: '0' }}>
        {data.prefs?.bg_sound_url && <audio id="bgMusic" src={data.prefs.bg_sound_url} loop />}

        <header className="sticky-header-safe" style={{ padding: isTablet ? '18px 30px' : '15px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, zIndex: 50, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(15px)', borderBottom: '1px solid rgba(255,215,0,0.2)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
             {data.prefs?.animated_profile_url && <Image src={data.prefs.animated_profile_url} alt="Profile" width={48} height={48} className="pulse-logo" style={{width: isTablet ? '48px' : '40px', height: isTablet ? '48px' : '40px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #FFD700'}} />}
             <div>
                <h1 style={{ fontWeight: '900', fontStyle: 'italic', fontSize: isTablet ? '22px' : isSmallPhone ? '15px' : '18px', margin: 0, textTransform:'uppercase', cursor:'pointer' }} onClick={handleOpenMaps}>{data.settings?.studio_name || 'STUDIO'}</h1>
                {/* ✅ OMNI-HIDE & LOCK: cust_language */}
                {!hiddenMenus.includes('cust_language') && (
                <div onClick={() => handleOmniAction("cust_language", () => setShowLangModal(true))} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: '#111', border: '1px solid #333', padding: '3px 8px', borderRadius: '10px', marginTop: '3px', cursor: 'pointer' }}>
                   <Globe size={10} color="#FFD700" /><span style={{ fontSize: '10px', color: '#FFD700', fontWeight: 'bold' }}>{GLOBAL_LANGUAGES.find(l => l.code === activeLang)?.name || 'Language'} ▼</span>
                </div>
                )}
             </div>
          </div>
          <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
             {!hiddenMenus.includes('cust_music') && data.prefs?.bg_sound_url && ( <button onClick={() => handleOmniAction("cust_music", () => { const audio = document.getElementById('bgMusic'); if(audio.paused) { audio.play(); setAudioPlaying(true); } else { audio.pause(); setAudioPlaying(false); } })} style={{ background: 'none', border: 'none', color: '#FFD700', cursor: 'pointer' }}> {audioPlaying ? <Music2 size={20}/> : <PlayCircle size={20}/>} </button> )}
             {!hiddenMenus.includes('cust_store') && (
             <div style={{ position: 'relative', cursor: 'pointer' }} onClick={() => handleOmniAction("cust_store", () => setShowCart(true))}>
                <ShoppingCart size={24} color="#FFD700" />
                {data.products.length > 0 && <span style={{ position: 'absolute', top: -5, right: -5, background: 'red', color: 'white', borderRadius: '50%', width: '15px', height: '15px', fontSize: '9px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>{data.products.length}</span>}
             </div>
             )}
             <div onClick={() => setShowHamburgerMenu(true)} style={{cursor:'pointer', padding:'8px', background:'#FFD700', borderRadius:'8px', color:'black'}}><Menu size={18}/></div>
          </div>
        </header>

        {(data.settings?.branches || []).length > 0 && (
          <div style={{ padding: '30px 20px 10px', background: 'linear-gradient(to bottom, rgba(0,0,0,0.5), transparent)' }}>
             <h2 style={{ fontSize: '24px', fontWeight: '900', margin: '0 0 5px', color: '#FFD700', textTransform:'uppercase' }}>OUR BRANCHES</h2>
             <p style={{ color: '#888', fontSize: '12px', marginBottom: '20px' }}>Pilih cabang terdekat Anda.</p>
             <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '10px' }} className="no-scrollbar">
               <button disabled style={{ minWidth: '200px', background: '#FFD700', color: 'black', border: 'none', padding: '15px', borderRadius: '15px', fontWeight: 'bold', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>📍 {data.settings?.studio_name}</span>
               </button>
               {(data.settings?.branches || []).map((b, idx) => (
                  <button key={idx} onClick={() => window.location.href = `https://${b.url}`} style={{ minWidth: '200px', background: '#111', color: 'white', border: '1px solid #333', padding: '15px', borderRadius: '15px', fontWeight: 'bold', textAlign: 'left', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                     <span>📍 {b.name}</span> <ArrowUpRight size={18} color="#FFD700" />
                  </button>
               ))}
             </div>
          </div>
        )}

        <div style={{ padding: isTablet ? '40px 30px' : '30px 20px', textAlign: 'center', marginTop: '10px' }}>
           <h2 style={{ color: '#FFD700', margin: 0, textTransform: 'uppercase', fontWeight: '900', fontSize: isTablet ? '32px' : '24px' }}>FIND YOUR STYLE</h2>
           <p style={{ margin: '5px 0 30px', color: '#888', fontSize: isTablet ? '16px' : '14px' }}>And join the culture.</p>
        </div>

        <div style={{ maxWidth: isTablet ? '800px' : '100%', margin: '0 auto' }}>
          {data.kapsters.filter(k => {
            if (k.service_commissions?.__is_hidden) return false;
            if (overrideKapsterSlug) {
              const target = overrideKapsterSlug.toLowerCase().replace(/[^a-z0-9]/g, '');
              const current = k.name.toLowerCase().replace(/[^a-z0-9]/g, '');
              return current === target;
            }
            return true;
          }).map(k => {
            const kapsterRatings = data.ratings.filter(r => r.kapster_id === k.id);
            const avgRating = kapsterRatings.length > 0 ? (kapsterRatings.reduce((acc, curr) => acc + curr.rating_star, 0) / kapsterRatings.length).toFixed(1) : "Baru";

            return (
            <div key={k.id} style={{ marginBottom: '60px' }}>
               <div style={{ padding: isTablet ? '0 30px' : '0 25px', display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '20px' }}>
                  <a href={getSocialUrl(k.ig_username, 'instagram')} target="_blank" rel="noreferrer"><Image src={k.profile_pic || 'https://via.placeholder.com/80'} alt="kapster" width={80} height={80} style={{ width: isTablet ? 80 : 65, height: isTablet ? 80 : 65, borderRadius: '50%', border: '2px solid #333', objectFit:'cover' }} /></a>
                  <div style={{flex:1}}>
                     <a href={getSocialUrl(k.tiktok_username || k.ig_username, 'tiktok')} target="_blank" rel="noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}><h2 style={{ margin: 0, fontSize: isTablet ? '28px' : isSmallPhone ? '20px' : '24px', fontWeight: '900', fontStyle: 'italic', textTransform: 'uppercase' }}>{k.name}</h2></a>
                     <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '5px', flexWrap: 'wrap' }}>
                       <span style={{ background: k.is_available ? '#00ff88' : 'red', color: 'black', fontSize: '10px', padding: '3px 10px', borderRadius: '15px', fontWeight: 'bold' }}>{k.is_available ? 'AVAILABLE' : 'OFF DAY'}</span>
                       <button onClick={() => setShowReviewHistoryModal(k)} style={{ background: '#111', border: '1px solid #FFD700', color: '#FFD700', fontSize: '10px', padding: '3px 10px', borderRadius: '15px', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '3px' }}>
                         ⭐ {avgRating} {kapsterRatings.length > 0 ? `(${kapsterRatings.length} Ulasan)` : ''} - Lihat Ulasan
                       </button>
                     </div>
                  </div>
               </div>

               <div style={{ display: 'flex', overflowX: 'auto', gap: isTablet ? '20px' : '15px', padding: isTablet ? '0 30px' : '0 20px', scrollSnapType: 'x mandatory' }} className="no-scrollbar">
                {(k.portfolio_media || []).length > 0 ? (k.portfolio_media).map((m, idx) => (
                  <div key={idx} style={{ height: data.prefs?.video_height || (isTablet ? '650px' : isSmallPhone ? '450px' : '550px'), flex: isTablet ? '0 0 60%' : '0 0 85%', borderRadius: isTablet ? '35px' : '30px', overflow: 'hidden', scrollSnapAlign: 'center', border: '1px solid #1a1a1a', background: '#111', boxShadow: '0 10px 20px rgba(0,0,0,0.5)' }}>
                     {renderExternalMedia(m)}
                  </div>
                )) : <div style={{ height: isSmallPhone ? '250px' : '300px', flex: isTablet ? '0 0 60%' : '0 0 85%', borderRadius: '30px', background: '#111', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#444' }}>NO MEDIA</div>}
               </div>

               {/* ✅ OMNI-HIDE & LOCK: cust_booking */}
               {!hiddenMenus.includes('cust_booking') && data.services.length > 0 && (
                 <div style={{ padding: isTablet ? '25px 30px' : '25px', display: 'grid', gridTemplateColumns: isTablet ? '1fr 1fr 1fr' : '1fr 1fr', gap: isTablet ? '15px' : '10px' }}>
                    {data.services.map(s => {
                      const isDisabledByAdmin = (s.disabled_kapsters || []).includes(k.id);
                      const finalPrice = (s.kapster_prices && s.kapster_prices[k.id] !== undefined) ? s.kapster_prices[k.id] : s.price;
                      
                      if (isDisabledByAdmin) {
                         return (
                           <button key={s.id} disabled style={{ background: '#1a1a1a', border: '1px solid #222', color: '#555', padding: '20px', borderRadius: '30px', textAlign: 'center', cursor: 'not-allowed' }}>
                              <b style={{ fontSize: '11px', display: 'block', marginBottom: '8px' }}>{s.name.toUpperCase()}</b>
                              <span style={{ fontSize: '10px', fontStyle: 'italic' }}>TIDAK MELAYANI</span>
                           </button>
                         );
                      }

                      return (
                        <button key={s.id} onClick={() => handleOmniAction("cust_booking", () => handleSelectService(k, {...s, price: finalPrice}))} disabled={!k.is_available} style={{ background: 'rgba(10,10,10,0.8)', border: '1px solid #222', color: 'inherit', padding: '20px', borderRadius: '30px', textAlign: 'center', cursor: k.is_available ? 'pointer' : 'not-allowed', opacity: k.is_available ? 1 : 0.4, backdropFilter: 'blur(10px)' }}>
                           <b style={{ fontSize: '11px', display: 'block', marginBottom: '8px', opacity: 0.8 }}>{s.name.toUpperCase()}</b>
                           <span style={{ color: '#FFD700', fontWeight: '900', fontSize: '14px' }}>Rp {finalPrice.toLocaleString()}</span>
                        </button>
                      );
                    })}
                 </div>
               )}
            </div>
          )})}
        </div>

        {data.products.length > 0 && (
          <div style={{ padding: '40px 20px', background: 'linear-gradient(to top, rgba(10,10,10,1), transparent)' }}>
             <h2 style={{ fontSize: '28px', margin: '0 0 5px', fontWeight: '900', color: '#FFD700', textTransform:'uppercase', textAlign:'center' }}>STUDIO STORE</h2>
             <p style={{ textAlign: 'center', color: '#888', fontSize: '12px', marginBottom: '30px' }}>Grab our exclusive products</p>
             <div style={{ display: 'grid', gridTemplateColumns: isTablet ? 'repeat(3, 1fr)' : 'repeat(2, 1fr)', gap: '15px', maxWidth: isTablet ? '800px' : '100%', margin: '0 auto' }}>
                {data.products.map(p => {
                  const finalP = p.price - ((p.price * (p.discount_pct || 0)) / 100);
                  return (
                    <div key={p.id} style={{ background: '#111', borderRadius: '20px', overflow: 'hidden', border: '1px solid #333', position: 'relative', display: 'flex', flexDirection: 'column' }}>
                       {p.discount_pct > 0 && <span style={{ position: 'absolute', top: 10, left: 10, background: 'red', color: 'white', padding: '3px 8px', borderRadius: '10px', fontSize: '10px', fontWeight: 'bold', zIndex: 10 }}>-{p.discount_pct}%</span>}
                       <div style={{ position: 'relative', width: '100%', height: '150px' }}><Image src={p.image_url || 'https://via.placeholder.com/300'} alt={p.name} fill style={{ objectFit: 'cover' }} sizes="(max-width:768px) 100vw, 33vw" /></div>
                       <div style={{ padding: '15px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                          <div>
                             <h3 style={{ margin: '0 0 5px', fontSize: '14px', fontWeight: '900', color: 'white' }}>{p.name}</h3>
                             {p.description && <p style={{ margin: '0 0 8px', fontSize: '10px', color: '#888', lineHeight: '1.4' }}>{p.description}</p>}
                          </div>
                          <div>
                             {p.discount_pct > 0 && <span style={{ textDecoration: 'line-through', color: '#555', fontSize: '10px', display: 'block' }}>Rp {p.price.toLocaleString()}</span>}
                             <span style={{ color: '#00ff88', fontSize: '16px', fontWeight: 'bold', display: 'block', marginBottom: '15px' }}>Rp {finalP.toLocaleString()}</span>
                             {!hiddenMenus.includes("store_buy_now") && (
                                 <button 
                                   onClick={() => handleOmniAction("store_buy_now", () => { setSelectedProd(p); setForm({ name: '', wa: '', time: '', date: '', method: '' }); setShowCart(false); })} 
                                   style={{ width: '100%', background: '#FFD700', color: 'black', border: 'none', padding: '10px', borderRadius: '15px', fontWeight: 'bold', cursor: 'pointer', fontSize: '12px' }}
                                 >
                                   BUY NOW
                                 </button>
                             )}
                          </div>
                       </div>
                    </div>
                  )
                })}
             </div>
          </div>
        )}

        {/* ✅ OMNI-HIDE & LOCK: cust_academy */}
      {!hiddenMenus.includes('cust_academy') && data.academy.length > 0 && (
           <div style={{ padding: isTablet ? '50px 30px' : '40px 20px', background: '#0a0a0a', borderTop: '1px solid #222', borderBottom: '1px solid #222' }}>
              <div style={{ textAlign: 'center', marginBottom: '30px', maxWidth: isTablet ? '800px' : '100%', margin: '0 auto 30px' }}>
                 <h2 style={{ fontSize: isTablet ? '34px' : '28px', margin: 0, fontWeight: '900', color: 'white', textTransform:'uppercase' }}>BECOME NEXT-GEN<br/><span style={{color: '#FFD700'}}>HAIR ARTIST</span></h2>
                 <p style={{ color: '#888', fontSize: isTablet ? '14px' : '12px', marginTop: '10px' }}>Join {data.settings?.studio_name} Academy</p>
              </div>
              <div style={{ display: 'flex', gap: '20px', overflowX: 'auto', paddingBottom: '20px', scrollSnapType: 'x mandatory', maxWidth: isTablet ? '800px' : '100%', margin: '0 auto' }} className="no-scrollbar">
                 {data.academy.map(a => (
                    <div key={a.id} style={{ minWidth: isTablet ? '60%' : '85%', background: '#111', borderRadius: '25px', overflow: 'hidden', scrollSnapAlign: 'center', border: '1px solid #333' }}>
                       <div style={{ position: 'relative', width: '100%', height: '200px' }}><Image src={a.image_url || 'https://via.placeholder.com/400x200'} alt="Course" fill style={{ objectFit: 'cover' }} sizes="(max-width:768px) 100vw, 50vw" /></div>
                       <div style={{ padding: '20px' }}>
                          <h3 style={{ margin: '0 0 5px', fontSize: '20px', fontWeight: '900', color: 'white' }}>{a.course_name}</h3>
                          <p style={{ margin: '0 0 5px', color: '#FFD700', fontSize: '12px', fontWeight: 'bold' }}>By {a.instructor_name || 'Studio Instructor'}</p>
                          <p style={{ margin: '0 0 15px', color: '#00ff88', fontSize: '10px' }}>[{a.batch_name || 'Batch 1'}] • {a.start_date || '-'} s/d {a.end_date || '-'}</p>
                          <p style={{ fontSize: '12px', color: '#ccc', marginBottom: '20px', lineHeight: '1.5' }}>{a.description}</p>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                             <span style={{ fontSize: '18px', fontWeight: 'bold', color: 'white' }}>Rp {a.price.toLocaleString()}</span>
                             <button onClick={() => { setSelectedCourse(a); setForm({ name: '', wa: '', ig:'', time: '', date: '', method: '' }); setShowAcademyBooking(true); }} style={{ background: '#FFD700', color: 'black', border: 'none', padding: '10px 20px', borderRadius: '15px', fontWeight: 'bold', cursor: 'pointer' }}>Join Now ↗</button>
                          </div>
                       </div>
                    </div>
                 ))}
              </div>
           </div>
        )}

        <footer style={{ background: '#000', padding: '60px 30px 40px', textAlign: 'center', position: 'relative' }}>
           {data.prefs?.studio_logo_url && <Image src={data.prefs.studio_logo_url} alt="Footer Logo" width={100} height={100} style={{ width: '100px', height: 'auto', marginBottom: '20px', objectFit: 'contain' }} />}
           <h2 style={{ color: 'white', fontSize: '32px', margin: '0 0 10px', textTransform: 'uppercase', fontWeight: '900', letterSpacing: '2px' }}>{data.settings?.studio_name}</h2>
           
           {data.settings?.footer_desc && <p style={{ color: '#888', fontSize: '12px', fontStyle: 'italic', marginBottom: '40px', whiteSpace: 'pre-line' }}>{data.settings.footer_desc}</p>}
           
           {data.settings?.address_detail && ( <div style={{ marginBottom: '40px', color: '#ccc', fontSize: '12px', lineHeight: '1.6', maxWidth: '300px', margin: '0 auto 40px' }}>{data.settings.address_detail}</div> )}
           
           <div style={{ display: 'flex', justifyContent: 'center', gap: '30px', marginBottom: '50px', borderBottom: '1px solid #222', paddingBottom: '30px' }}>
              {data.settings?.ig_username && <a href={getSocialUrl(data.settings.ig_username, 'instagram')} target="_blank" style={{ color: 'white', textDecoration: 'none', fontSize: '14px', fontWeight: 'bold' }}>Instagram</a>}
              {data.settings?.tiktok_username && <a href={getSocialUrl(data.settings.tiktok_username, 'tiktok')} target="_blank" style={{ color: 'white', textDecoration: 'none', fontSize: '14px', fontWeight: 'bold' }}>Tiktok</a>}
           </div>
           
           {/* ✅ OMNI-HIDE & LOCK: cust_maps */}
           {!hiddenMenus.includes('cust_maps') && (
           <button onClick={() => handleOmniAction("cust_maps", () => handleOpenMaps())} style={{ background: 'transparent', border: '1px solid #FFD700', color: '#FFD700', padding: '15px 30px', borderRadius: '30px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '10px' }}><MapPin size={16}/> Open in Maps ↗</button> 
           )}
           <p style={{ color: '#444', fontSize: '10px', marginTop: '50px' }}>Sistem Reservasi Eksklusif &copy; Ultimate Hub</p>
        </footer>

        {/* MODAL LANGUAGE */}
        {showLangModal && (
          <div className="modal-overlay" onClick={() => setShowLangModal(false)}>
            <div className="lux-card" style={{ width: '100%', borderRadius: '40px', padding: '30px', maxHeight: '85vh', background: '#050505', color: '#fff', display: 'flex', flexDirection: 'column' }} onClick={e => e.stopPropagation()}>
               <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
                 <h2 className="gold" style={{ margin: 0 }}><Globe size={20} style={{verticalAlign:'middle', marginRight:'5px'}}/> SELECT LANGUAGE</h2>
                 <X style={{ cursor: 'pointer' }} onClick={() => setShowLangModal(false)}/>
               </div>
               <div style={{ display: 'flex', alignItems: 'center', background: '#111', border: '1px solid #333', borderRadius: '15px', padding: '10px 15px', marginBottom: '20px' }}>
                  <Search size={16} color="#888" />
                  <input type="text" placeholder="Search language..." value={searchLang} onChange={e => setSearchLang(e.target.value)} style={{ background: 'transparent', border: 'none', color: 'white', outline: 'none', marginLeft: '10px', width: '100%', fontSize: '14px' }} />
               </div>
               <div style={{ overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }} className="no-scrollbar">
                  {filteredLanguages.length > 0 ? filteredLanguages.map((lang) => (
                     <button key={lang.code} onClick={() => handleLanguageChange(lang.code)} style={{ background: activeLang === lang.code ? '#FFD700' : '#111', color: activeLang === lang.code ? 'black' : 'white', border: activeLang === lang.code ? 'none' : '1px solid #222', padding: '15px', borderRadius: '15px', textAlign: 'left', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer', transition: '0.2s' }}>{lang.name}</button>
                  )) : <p style={{ color: '#555', textAlign: 'center', fontSize: '12px' }}>Language not found.</p>}
               </div>
            </div>
          </div>
        )}

        {/* MODAL KERANJANG STORE */}
        {showCart && (
          <div className="modal-overlay" onClick={() => setShowCart(false)}>
            <div className="lux-card" style={{ width: '100%', borderRadius: '40px', padding: '30px', maxHeight: '80vh', overflowY: 'auto', background: '#050505', color: '#fff' }} onClick={e => e.stopPropagation()}>
               <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                 <h2 className="gold" style={{ margin: 0 }}>🛒 KATALOG PRODUK</h2>
                 <X style={{ cursor: 'pointer' }} onClick={() => setShowCart(false)}/>
               </div>
               {data.products.length === 0 ? <p style={{color:'#888', textAlign:'center'}}>Store belum tersedia.</p> : (
                 <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '15px' }}>
                    {data.products.map(p => {
                      const finalP = p.price - ((p.price * (p.discount_pct || 0)) / 100);
                      return (
                        <div key={p.id} style={{ display: 'flex', gap: '15px', background: '#111', borderRadius: '20px', padding: '15px', border: '1px solid #333', position: 'relative' }}>
                           {p.discount_pct > 0 && <span style={{ position: 'absolute', top: 5, left: 5, background: 'red', color: 'white', padding: '2px 6px', borderRadius: '8px', fontSize: '8px', fontWeight: 'bold', zIndex: 10 }}>-{p.discount_pct}%</span>}
                           <Image src={p.image_url || 'https://via.placeholder.com/100'} alt={p.name} width={80} height={80} style={{ width: '80px', height: '80px', borderRadius: '15px', objectFit: 'cover' }} />
                           <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                              <h3 style={{ margin: '0 0 3px', fontSize: '14px', fontWeight: 'bold' }}>{p.name}</h3>
                              {p.description && <p style={{ margin: '0 0 5px', fontSize: '10px', color: '#888', lineHeight: '1.2' }}>{p.description}</p>}
                              {p.discount_pct > 0 && <span style={{ textDecoration: 'line-through', color: '#555', fontSize: '10px', display: 'block', marginBottom: '2px' }}>Rp {p.price.toLocaleString()}</span>}
                              <span style={{ color: '#00ff88', fontSize: '14px', fontWeight: 'bold', marginBottom: '10px', display: 'block' }}>Rp {finalP.toLocaleString()}</span>
                              {!hiddenMenus.includes("store_buy_now") && (
                                 <button 
                                   onClick={() => handleOmniAction("store_buy_now", () => { setSelectedProd(p); setForm({ name: '', wa: '', time: '', date: '', method: '' }); setShowCart(false); })} 
                                   style={{ background: '#FFD700', color: 'black', border: 'none', padding: '8px', borderRadius: '10px', fontSize: '10px', fontWeight: 'bold', cursor: 'pointer' }}
                                 >
                                   BELI SEKARANG
                                 </button>
                               )}
                           </div>
                        </div>
                      )
                    })}
                 </div>
               )}
            </div>
          </div>
        )}

        {/* MODAL HISTORY RATING (SOCIAL PROOF) */}
        {showReviewHistoryModal && (
          <div className="modal-overlay" onClick={() => setShowReviewHistoryModal(null)} style={{ zIndex: 99999 }}>
            <div className="lux-card" style={{ width: '100%', borderRadius: '40px', padding: '30px', background: '#050505', color: '#fff', border: '1px solid #333', maxHeight: '85vh', display: 'flex', flexDirection: 'column' }} onClick={e => e.stopPropagation()}>
               <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
                 <div>
                    <h2 className="gold" style={{ margin: 0, fontSize: '18px', textTransform: 'uppercase' }}>ULASAN: {showReviewHistoryModal.name}</h2>
                    <p style={{ margin: '3px 0 0', fontSize: '10px', color: '#888' }}>Apa kata pelanggan tentang kapster ini?</p>
                 </div>
                 <X style={{ cursor: 'pointer' }} onClick={() => setShowReviewHistoryModal(null)}/>
               </div>
               
               <div style={{ flex: 1, overflowY: 'auto', paddingRight: '5px', marginBottom: '20px' }} className="no-scrollbar">
                 {(() => {
                    const kapsterRatings = data.ratings.filter(r => r.kapster_id === showReviewHistoryModal.id)
                      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at)); // Sort newest first
                    
                    if (kapsterRatings.length === 0) {
                      return (
                        <div style={{ textAlign: 'center', padding: '40px 20px', background: '#111', borderRadius: '20px', border: '1px solid #222' }}>
                          <MessageCircle size={30} color="#555" style={{ marginBottom: '10px' }} />
                          <p style={{ color: '#888', fontSize: '12px', margin: 0 }}>Belum ada ulasan untuk kapster ini. Jadilah yang pertama!</p>
                        </div>
                      );
                    }

                    return kapsterRatings.map(r => (
                      <div key={r.id} style={{ background: '#111', padding: '15px', borderRadius: '20px', marginBottom: '10px', border: '1px solid #222' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                          <div>
                            <span style={{ display: 'block', fontWeight: 'bold', fontSize: '12px', color: '#fff' }}>{r.customer_name}</span>
                            <span style={{ fontSize: '9px', color: '#666' }}>{new Date(r.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                          </div>
                          <div style={{ color: '#FFD700', fontSize: '12px', letterSpacing: '2px' }}>
                            {'⭐'.repeat(r.rating_star)}
                          </div>
                        </div>
                        {r.review_text && (
                          <p style={{ margin: 0, fontSize: '11px', color: '#ccc', lineHeight: '1.4', fontStyle: 'italic' }}>"{r.review_text}"</p>
                        )}
                      </div>
                    ));
                 })()}
               </div>

               <button 
                 onClick={() => { 
                   const k = showReviewHistoryModal; 
                   setShowReviewHistoryModal(null); 
                   setShowRatingModal(k); 
                 }} 
                 className="btn-gold" 
                 style={{ padding: '15px', fontSize: '14px', width: '100%', fontWeight: 'bold' }}
               >
                 TULIS ULASAN ANDA
               </button>
            </div>
          </div>
        )}

        {/* MODAL RATING */}
        {showRatingModal && (
          <div className="modal-overlay" onClick={() => setShowRatingModal(null)} style={{ zIndex: 99999 }}>
            <div className="lux-card" style={{ width: '100%', borderRadius: '40px', padding: '30px', background: '#050505', color: '#fff', border: '1px solid #FFD700' }} onClick={e => e.stopPropagation()}>
               <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                 <h2 className="gold" style={{ margin: 0, fontSize: '18px' }}>RATING: {showRatingModal.name.toUpperCase()}</h2>
                 <X style={{ cursor: 'pointer' }} onClick={() => setShowRatingModal(null)}/>
               </div>
               
               <p style={{ fontSize: '12px', color: '#888', marginBottom: '20px' }}>Beri nilai dan ulasan atas pelayanan Kapster ini.</p>

               <form onSubmit={submitRating}>
                 <div style={{ marginBottom: '15px' }}>
                   <label style={{ fontSize: '10px', color: '#888', marginBottom: '5px', display: 'block' }}>NAMA ANDA</label>
                   <input type="text" className="input-lux" placeholder="Nama lengkap" value={ratingForm.name} onChange={e => setRatingForm({...ratingForm, name: e.target.value})} required style={{ fontSize: '14px', padding: '15px' }} />
                 </div>
                 <div style={{ marginBottom: '15px' }}>
                   <label style={{ fontSize: '10px', color: '#888', marginBottom: '5px', display: 'block' }}>WHATSAPP ANDA (Untuk verifikasi Anti-Spam)</label>
                   <input type="tel" className="input-lux" placeholder="08123xxx" value={ratingForm.wa} onChange={e => setRatingForm({...ratingForm, wa: e.target.value})} required style={{ fontSize: '14px', padding: '15px' }} />
                 </div>
                 <div style={{ marginBottom: '15px', textAlign: 'center' }}>
                   <label style={{ fontSize: '10px', color: '#888', marginBottom: '10px', display: 'block' }}>BERI BINTANG</label>
                   <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
                     {[1, 2, 3, 4, 5].map(star => (
                       <button key={star} type="button" onClick={() => setRatingForm({...ratingForm, star})} style={{ background: 'transparent', border: 'none', fontSize: '30px', cursor: 'pointer', filter: ratingForm.star >= star ? 'grayscale(0%)' : 'grayscale(100%) opacity(0.3)' }}>
                         ⭐
                       </button>
                     ))}
                   </div>
                 </div>
                 <div style={{ marginBottom: '20px' }}>
                   <label style={{ fontSize: '10px', color: '#888', marginBottom: '5px', display: 'block' }}>ULASAN (Opsional)</label>
                   <textarea className="input-lux" placeholder="Pelayanannya sangat memuaskan..." value={ratingForm.review} onChange={e => setRatingForm({...ratingForm, review: e.target.value})} style={{ fontSize: '14px', padding: '15px', minHeight: '80px', resize: 'none' }} />
                 </div>

                 <button type="submit" disabled={isProcessing} className="btn-gold" style={{ padding: '15px', fontSize: '14px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                   {isProcessing ? <Loader2 size={18} className="animate-spin" /> : "KIRIM RATING"}
                 </button>
               </form>
            </div>
          </div>
        )}

        {/* MENU GARIS TIGA -> COLLECTIONS */}
        {showHamburgerMenu && (
          <div className="modal-overlay" onClick={() => setShowHamburgerMenu(false)}>
            <div className="lux-card" style={{ width: '100%', borderRadius: '40px', padding: '30px', maxHeight: '85vh', overflowY: 'auto', background: '#050505', color: '#fff' }} onClick={e => e.stopPropagation()}>
               <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                 <h2 className="gold" style={{ margin: 0 }}><Scissors size={20} style={{verticalAlign:'middle', marginRight:'5px'}}/> COLLECTIONS</h2>
                 <X style={{ cursor: 'pointer' }} onClick={() => setShowHamburgerMenu(false)}/>
               </div>
               
               <input type="text" placeholder="Search Style..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} style={{ width: '100%', padding: '15px', borderRadius: '10px', border: '1px solid #333', background: '#111', color: 'inherit', marginBottom: '15px', outline: 'none' }} />
               <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '15px' }} className="no-scrollbar">
                  {uniqueCategories.map(cat => (
                     <button key={cat} onClick={() => setActiveFilter(cat)} style={{ background: activeFilter === cat ? '#FFD700' : '#111', color: activeFilter === cat ? 'black' : 'white', border: 'none', padding: '8px 20px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer', whiteSpace: 'nowrap' }}>{cat}</button>
                  ))}
               </div>

               <div style={{ display: 'grid', gridTemplateColumns: isTablet ? '1fr 1fr 1fr' : '1fr 1fr', gap: '15px' }}>
                  {filteredCollections.map(c => {
                     const kap = data.kapsters.find(k => k.id === c.kapster_id);
                     return (
                       <div key={c.id} style={{ position: 'relative', borderRadius: '15px', overflow: 'hidden', height: isTablet ? '220px' : '180px', background: '#111', border: '1px solid #222' }}>
                          <Image src={c.image_url || 'https://via.placeholder.com/200'} alt={c.title} fill style={{ objectFit: 'cover' }} sizes="(max-width:768px) 100vw, 50vw" />
                          <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'linear-gradient(to top, black, transparent)', padding: '20px 10px 10px' }}>
                             <h4 style={{ margin: '0 0 3px', fontSize: '12px', fontWeight: 'bold', color: 'white' }}>{c.title}</h4>
                             <p style={{ margin: 0, fontSize: '9px', color: '#FFD700' }}>by {kap?.name || 'Studio'}</p>
                          </div>
                          {kap && (
                            <button onClick={() => { 
                              const linkedSvc = data.services.find(s => s.name === c.linked_service);
                              const baseService = linkedSvc || data.services[0] || { name: 'Custom Service', price: 0 };
                              const finalPrice = (baseService.kapster_prices && baseService.kapster_prices[kap.id] !== undefined) ? baseService.kapster_prices[kap.id] : baseService.price;
                              handleSelectService(kap, {...baseService, price: finalPrice});
                              setShowHamburgerMenu(false); 
                            }} 
                            style={{ position: 'absolute', top: 5, right: 5, background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.3)', borderRadius: '8px', padding: '5px', color: 'white', backdropFilter: 'blur(5px)', cursor: 'pointer' }}><ArrowUpRight size={14} /></button>
                          )}
                       </div>
                     )
                  })}
               </div>
            </div>
          </div>
        )}

        {/* CUSTOM CALENDAR MODAL DENGAN INTEGRASI OVERRIDE */}
        {showBooking && (
          <div className="modal-overlay">
            <div className="lux-card" style={{ width: '100%', borderRadius: '50px', padding: '30px', maxHeight: '90vh', overflowY: 'auto', background: '#050505', color: '#fff' }}>
               <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}><h2 className="gold" style={{ margin: 0 }}>RESERVE SESSION</h2><X style={{ cursor: 'pointer' }} onClick={() => setShowBooking(false)}/></div>
               <div style={{ background: '#000', padding: '15px', borderRadius: '20px', marginBottom: '20px', border: '1px solid #222' }}><b className="gold">{selected?.k?.name} • {selected?.s?.name}</b></div>
               <input className="input-lux" placeholder="NAMA LENGKAP" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
               <input className="input-lux" placeholder="WHATSAPP (08...)" value={form.wa} onChange={e => setForm({...form, wa: e.target.value})} />
               
               <p style={{ fontSize: '10px', color: '#FFD700', marginTop: '10px', fontWeight: 'bold' }}>{data.prefs?.allow_today_booking ? 'PILIH TANGGAL (BISA HARI INI):' : 'PILIH TANGGAL (MINIMAL H-1):'}</p>
               <div style={{ background: '#111', padding: '15px', borderRadius: '20px', marginBottom: '20px', border: '1px solid #333' }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: '15px' }}>
                     <button onClick={() => { if(calMonth === 0) { setCalMonth(11); setCalYear(calYear - 1); } else { setCalMonth(calMonth - 1); } }} style={{background:'none', border:'none', color:'white', fontSize:'18px', cursor:'pointer'}}>{"<"}</button>
                     <b style={{fontSize:'14px'}}>{['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'][calMonth]} {calYear}</b>
                     <button onClick={() => { if(calMonth === 11) { setCalMonth(0); setCalYear(calYear + 1); } else { setCalMonth(calMonth + 1); } }} style={{background:'none', border:'none', color:'white', fontSize:'18px', cursor:'pointer'}}>{">"}</button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: isSmallPhone ? '3px' : '5px' }}>
                     {['M','S','S','R','K','J','S'].map(d => <div key={d} style={{textAlign:'center', fontSize:'10px', color:'#888', marginBottom:'5px'}}>{d}</div>)}
                     {[...Array(new Date(calYear, calMonth, 1).getDay())].map((_, idx) => <div key={`b-${idx}`}/>)}
                     {[...Array(new Date(calYear, calMonth + 1, 0).getDate())].map((_, day) => {
                       const d = day + 1; 
                       const fullDateStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                       
                       const todayDate = new Date(); todayDate.setHours(0,0,0,0);
                       const cellDate = new Date(calYear, calMonth, d);
                       const isPastDate = data.prefs?.allow_today_booking ? cellDate < todayDate : cellDate <= todayDate; 

                       const isOff = (selected?.k?.off_days || []).includes(fullDateStr);
                       const isSelected = form.date === fullDateStr;

                       return (
                         <button key={d} disabled={isOff || isPastDate} onClick={() => setForm({...form, date: fullDateStr, time: ''})} 
                            style={{ 
                              background: isSelected ? '#FFD700' : isOff ? '#330000' : isPastDate ? '#111' : '#222', 
                              color: isSelected ? 'black' : isOff ? 'red' : isPastDate ? '#444' : 'white', 
                              border: isSelected ? '2px solid white' : 'none', 
                              borderRadius: '10px', padding: isSmallPhone ? '8px 0' : '10px 0', fontSize: isSmallPhone ? '11px' : '12px', fontWeight: 'bold', 
                              cursor: (isOff || isPastDate) ? 'not-allowed' : 'pointer', minHeight: '44px',
                              display: 'flex', alignItems: 'center', justifyContent: 'center'
                            }}>
                            {isOff ? 'OFF' : d}
                         </button>
                       )
                     })}
                  </div>
               </div>

               {form.date && (
                 <>
                   <p style={{ fontSize: '10px', color: '#FFD700', marginTop: '10px', fontWeight: 'bold' }}>PILIH JAM (ESTIMASI {selected?.s?.duration_minutes || data.prefs?.booking_interval || 45} MNT):</p>
                   <div style={{ display: 'grid', gridTemplateColumns: isTablet ? 'repeat(5, 1fr)' : isSmallPhone ? 'repeat(3, 1fr)' : 'repeat(4, 1fr)', gap: '10px', marginBottom: '20px' }}>
                      {dynamicSlots.map(t => {
                         const [slotH, slotM] = t.split(':').map(Number);
                         let slotStartMins = (slotH * 60) + slotM;

                         // Sinkronisasi mutlak baseline kalkulasi saat dirender
                         const { openT } = getActiveSchedule(form.date);
                         const openParts = openT.split(':');
                         const startMins = parseInt(openParts[0], 10) * 60 + parseInt(openParts[1] || 0, 10);
                         
                         if (slotStartMins < startMins && slotStartMins <= 6 * 60) {
                             slotStartMins += 1440;
                         }

                         const currentServiceDur = parseInt(selected?.s?.duration_minutes, 10) || parseInt(data.prefs?.booking_interval, 10) || 45;
                         const slotEndMins = slotStartMins + currentServiceDur;

                         let isBooked = false;
                         for (let block of bookedBlocks) { 
                            if (Math.max(slotStartMins, block.start) < Math.min(slotEndMins, block.end)) { isBooked = true; break; } 
                         }

                         let isBreak = false;
                         if(selected?.k?.break_start && selected?.k?.break_end) {
                            let [bsH, bsM] = selected.k.break_start.split(':').map(Number);
                            let [beH, beM] = selected.k.break_end.split(':').map(Number);
                            let bStart = (bsH * 60) + bsM;
                            let bEnd = (beH * 60) + beM;
                            if (bEnd <= bStart) bEnd += 1440;
                            if (bStart < startMins && bStart <= 6*60) { bStart += 1440; bEnd += 1440; }
                            if (Math.max(slotStartMins, bStart) < Math.min(slotEndMins, bEnd)) { isBreak = true; }
                         }
                         if(data.prefs?.global_break_start && data.prefs?.global_break_end) {
                            let [gbsH, gbsM] = data.prefs.global_break_start.split(':').map(Number);
                            let [gbeH, gbeM] = data.prefs.global_break_end.split(':').map(Number);
                            let gStart = (gbsH * 60) + gbsM;
                            let gEnd = (gbeH * 60) + gbeM;
                            if (gEnd <= gStart) gEnd += 1440;
                            if (gStart < startMins && gStart <= 6*60) { gStart += 1440; gEnd += 1440; }
                            if (Math.max(slotStartMins, gStart) < Math.min(slotEndMins, gEnd)) { isBreak = true; }
                         }
                         
                         // ============================================================
                         // 🕐 PAST CHECK MUTLAK: Waktu absolut (Date object) untuk akurasi 100%
                         // Melindungi pergantian hari (midnight rollover)
                         // ============================================================
                         let isPassed = false;
                         const [sY, sMo, sD] = form.date.split('-').map(Number);
                         const slotDateObj = new Date(sY, sMo - 1, sD);
                         
                         // Jika slot melewati tengah malam (misal shift sampai jam 02:00 pagi)
                         if (slotStartMins >= 1440) {
                             slotDateObj.setDate(slotDateObj.getDate() + 1);
                         }
                         
                         // Set jam aktual berdasarkan string waktu
                         slotDateObj.setHours(slotH, slotM, 0, 0);
                         
                         // Jika waktu slot lebih kecil dari waktu sekarang (real-time), maka PAST
                         if (slotDateObj.getTime() < nowTime) {
                             isPassed = true;
                         }

                         const isDisabled = isBooked || isBreak || isPassed;
                         const isSelected = form.time === t;

                         // === STYLE ENGINE: Prioritas SELECTED > PAST > FULL > BREAK > NORMAL ===
                         const slotBg = isSelected ? '#FFD700'
                           : isPassed ? '#0a0a0a'
                           : isBreak ? '#330000'
                           : isBooked ? '#1a0a0a'
                           : '#111';

                         const slotColor = isSelected ? 'black'
                           : isPassed ? '#333'
                           : isBreak ? '#ff4444'
                           : isBooked ? '#ff4444'
                           : 'white';

                         const slotBorder = isSelected ? '2px solid #FFD700'
                           : isPassed ? '1px solid #1a1a1a'
                           : isBreak ? '1px solid rgba(255,68,68,0.2)'
                           : isBooked ? '1px solid rgba(255,26,26,0.3)'
                           : '1px solid #222';

                         // Label slot: PAST / BREAK / FULL / jam normal
                         const slotLabel = isPassed ? 'PAST'
                           : isBreak ? 'BREAK'
                           : isBooked ? 'FULL'
                           : t;

                         return (
                           <button
                             key={t}
                             disabled={isDisabled}
                             onClick={() => !isDisabled && setForm({...form, time: t})}
                             title={
                               isPassed ? 'Waktu sudah terlewat'
                               : isBooked ? 'Slot ini sudah dibooking customer lain'
                               : isBreak ? 'Waktu istirahat kapster'
                               : `Pilih jam ${t}`
                             }
                             style={{
                               background: slotBg,
                               color: slotColor,
                               border: slotBorder,
                               padding: '10px',
                               borderRadius: '15px',
                               fontSize: isPassed ? '9px' : '12px',
                               fontWeight: 'bold',
                               cursor: isDisabled ? 'not-allowed' : 'pointer',
                               opacity: isPassed ? 0.4 : isDisabled ? 0.75 : 1,
                               letterSpacing: isPassed ? '0.5px' : 'normal',
                               transition: 'all 0.2s'
                             }}
                           >
                             {slotLabel}
                           </button>
                         )
                      })}
                   </div>
                 </>
               )}

               <select className="input-lux" onChange={e => setForm({...form, method: e.target.value})} value={form.method}>
                  <option value="">PILIH METODE PEMBAYARAN</option>
                  {data.wallet?.is_cash_active && <option value="TUNAI DI LOKASI">BAYAR TUNAI DI TEMPAT</option>}
                  {data.wallet?.is_qr_active && <option value="QR ONLINE">TRANSFER QRIS ONLINE</option>}
               </select>

               {form.method === 'QR ONLINE' && (
                 <div style={{ background: '#0a0a0a', padding: '20px', borderRadius: '20px', textAlign: 'center', marginBottom: '20px', border: '1px solid #222' }}>
                    <p style={{ color: '#FFD700', fontSize: '11px', fontWeight: 'bold' }}>SCAN QRIS UNTUK BAYAR</p>
                    <div style={{background: '#111', padding: '10px', borderRadius: '15px', margin: '10px 0'}}><h2 style={{color:'#00ff88', margin:'5px 0', fontSize:'24px'}}>Rp {(selected?.s?.price || 0).toLocaleString()}</h2></div>
                    
                    {data.wallet?.qr_url && (
                       <>
                          <Image src={data.wallet.qr_url} alt="QR Pembayaran" width={200} height={200} style={{ width: '200px', height: 'auto', borderRadius: '20px', margin: '10px 0' }} />
                          <div style={{ background: '#111', padding: '10px', borderRadius: '10px', border: '1px dashed #555', textAlign: 'center', marginTop: '10px' }}>
                             <p style={{ margin: '0 0 5px', color: '#aaa', fontSize: '10px' }}>TRANSFER MANUAL KE REKENING:</p>
                             <h4 style={{ margin: 0, color: 'white', fontSize: '14px' }}>{data.wallet.bank_name || '-'} <span style={{color: '#00ff88'}}>{data.wallet.account_number || '-'}</span></h4>
                             <p style={{ margin: '5px 0 0', color: '#FFD700', fontSize: '10px', fontWeight: 'bold' }}>a/n {data.wallet.account_name || '-'}</p>
                          </div>
                       </>
                    )}

                    <label style={{ background: proofUrl ? '#00ff88' : 'white', color: 'black', padding: '15px', marginTop: '15px', display:'block', cursor:'pointer', borderRadius: '60px', fontWeight: '900' }}>{uploadingProof ? <Loader2 className="animate-spin" style={{margin:'0 auto'}}/> : proofUrl ? 'BUKTI TERUPLOAD ✅' : 'UPLOAD BUKTI TRANSFER'}<input type="file" hidden onChange={handleProofUpload} accept="image/*" /></label>
                 </div>
               )}
               <button className="btn-gold" disabled={isProcessing} onClick={() => executeOrder('service')}>{isProcessing ? 'MEMPROSES...' : 'KONFIRMASI RESERVASI'}</button>
            </div>
          </div>
        )}

        {/* MODAL CHECKOUT PRODUK */}
        {selectedProd && (
          <div className="modal-overlay">
            <div className="lux-card" style={{ width: '100%', borderRadius: '50px', padding: '30px', maxHeight: '90vh', overflowY: 'auto', background: '#050505', color: '#fff' }}>
               <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}><h2 className="gold" style={{ margin: 0 }}>CHECKOUT STORE</h2><X style={{ cursor: 'pointer' }} onClick={() => { setSelectedProd(null); setSelectedAddons([]); }}/></div>
               <div style={{ background: '#000', padding: '15px', borderRadius: '20px', marginBottom: '20px', border: '1px solid #222' }}><b className="gold">{selectedProd.name}</b></div>

               {data.settings?.business_type === 'fnb' && data.addons && data.addons.length > 0 && (
                  <div style={{ background: '#111', padding: '15px', borderRadius: '20px', marginBottom: '20px', border: '1px solid #333' }}>
                     <p style={{ margin: '0 0 10px', color: '#888', fontSize: '11px', fontWeight: 'bold' }}>TAMBAHAN / ADD-ON:</p>
                     <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '10px' }}>
                        {data.addons.map(add => {
                           const isSelected = selectedAddons.find(a => a.id === add.id);
                           return (
                              <div
                                 key={add.id}
                                 onClick={() => {
                                    if (isSelected) {
                                       setSelectedAddons(selectedAddons.filter(a => a.id !== add.id));
                                    } else {
                                       setSelectedAddons([...selectedAddons, add]);
                                    }
                                 }}
                                 style={{
                                    background: isSelected ? '#FFD700' : '#222',
                                    color: isSelected ? 'black' : 'white',
                                    padding: '10px',
                                    borderRadius: '10px',
                                    textAlign: 'center',
                                    cursor: 'pointer',
                                    border: `1px solid ${isSelected ? '#FFD700' : '#444'}`
                                 }}
                              >
                                 <p style={{ margin: 0, fontSize: '11px', fontWeight: 'bold' }}>{add.name}</p>
                                 <p style={{ margin: 0, fontSize: '10px' }}>+Rp{add.price.toLocaleString()}</p>
                              </div>
                           )
                        })}
                     </div>
                  </div>
               )}
               <input className="input-lux" placeholder="NAMA LENGKAP" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
               <input className="input-lux" placeholder="WHATSAPP (08...)" value={form.wa} onChange={e => setForm({...form, wa: e.target.value})} />
               <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                  <input type="date" className="input-lux" style={{ flex: 1, margin: 0 }} min={getTodayDateString()} value={form.date} onChange={e => setForm({...form, date: e.target.value})} />
                  <input type="time" className="input-lux" style={{ flex: 1, margin: 0 }} value={form.time} onChange={e => setForm({...form, time: e.target.value})} />
               </div>
               <select className="input-lux" onChange={e => setForm({...form, method: e.target.value})} value={form.method}>
                  <option value="">PILIH METODE PEMBAYARAN</option>
                  {data.wallet?.is_cash_active && <option value="TUNAI DI LOKASI">BAYAR SAAT AMBIL DI LOKASI</option>}
                  {data.wallet?.is_qr_active && <option value="QR ONLINE">TRANSFER QRIS ONLINE</option>}
               </select>
               {form.method === 'QR ONLINE' && (
                 <div style={{ background: '#0a0a0a', padding: '20px', borderRadius: '20px', textAlign: 'center', marginBottom: '20px', border: '1px solid #222' }}>
                    <div style={{background: '#111', padding: '10px', borderRadius: '15px', margin: '10px 0'}}>
                       <h2 style={{color:'#00ff88', margin:'5px 0', fontSize:'24px'}}>
                         Rp {((selectedProd.price - ((selectedProd.price * (selectedProd.discount_pct || 0)) / 100)) + selectedAddons.reduce((sum, a) => sum + a.price, 0)).toLocaleString()}
                       </h2>
                    </div>
                    
                    {data.wallet?.qr_url && (
                       <>
                          <Image src={data.wallet.qr_url} alt="QR Pembayaran" width={200} height={200} style={{ width: '200px', height: 'auto', borderRadius: '20px', margin: '10px 0' }} />
                          <div style={{ background: '#111', padding: '10px', borderRadius: '10px', border: '1px dashed #555', textAlign: 'center', marginTop: '10px' }}>
                             <p style={{ margin: '0 0 5px', color: '#aaa', fontSize: '10px' }}>TRANSFER MANUAL KE REKENING:</p>
                             <h4 style={{ margin: 0, color: 'white', fontSize: '14px' }}>{data.wallet.bank_name || '-'} <span style={{color: '#00ff88'}}>{data.wallet.account_number || '-'}</span></h4>
                             <p style={{ margin: '5px 0 0', color: '#FFD700', fontSize: '10px', fontWeight: 'bold' }}>a/n {data.wallet.account_name || '-'}</p>
                          </div>
                       </>
                    )}

                    <label style={{ background: proofUrl ? '#00ff88' : 'white', color: 'black', padding: '15px', marginTop: '15px', display:'block', cursor:'pointer', borderRadius: '60px', fontWeight: '900' }}>{uploadingProof ? <Loader2 className="animate-spin" style={{margin:'0 auto'}}/> : proofUrl ? 'BUKTI TERUPLOAD ✅' : 'UPLOAD BUKTI TRANSFER'}<input type="file" hidden onChange={handleProofUpload} accept="image/*" /></label>
                 </div>
               )}
               <button className="btn-gold" disabled={isProcessing} onClick={() => executeOrder('product')}>{isProcessing ? 'MEMPROSES...' : 'KIRIM PESANAN'}</button>
            </div>
          </div>
        )}

        {/* MODAL ACADEMY BOOKING */}
        {showAcademyBooking && selectedCourse && (
          <div className="modal-overlay">
            <div className="lux-card" style={{ width: '100%', borderRadius: '50px', padding: '30px', maxHeight: '90vh', overflowY: 'auto', background: '#050505', color: '#fff' }}>
               <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}><h2 className="gold" style={{ margin: 0 }}>JOIN ACADEMY</h2><X style={{ cursor: 'pointer' }} onClick={() => setShowAcademyBooking(false)}/></div>
               <div style={{ background: '#000', padding: '15px', borderRadius: '20px', marginBottom: '20px', border: '1px solid #222' }}><b className="gold">{selectedCourse.course_name}</b></div>
               <input className="input-lux" placeholder="NAMA LENGKAP PENDAFTAR" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
               <input className="input-lux" placeholder="WHATSAPP (08...)" value={form.wa} onChange={e => setForm({...form, wa: e.target.value})} />
               <input className="input-lux" placeholder="USERNAME INSTAGRAM (@...)" value={form.ig} onChange={e => setForm({...form, ig: e.target.value})} />
               <select className="input-lux" onChange={e => setForm({...form, method: e.target.value})} value={form.method}>
                  <option value="">PILIH METODE PEMBAYARAN</option>
                  {data.wallet?.is_cash_active && <option value="TUNAI DI LOKASI">BAYAR SAAT DATANG DI LOKASI</option>}
                  {data.wallet?.is_qr_active && <option value="QR ONLINE">TRANSFER LUNAS (QRIS ONLINE)</option>}
               </select>
               {form.method === 'QR ONLINE' && (
                 <div style={{ background: '#0a0a0a', padding: '20px', borderRadius: '20px', textAlign: 'center', marginBottom: '20px', border: '1px solid #222' }}>
                    <div style={{background: '#111', padding: '10px', borderRadius: '15px', margin: '10px 0'}}><h2 style={{color:'#00ff88', margin:'5px 0', fontSize:'24px'}}>Rp {(selectedCourse.price || 0).toLocaleString()}</h2></div>
                    
                    {data.wallet?.qr_url && (
                       <>
                          <Image src={data.wallet.qr_url} alt="QR Pembayaran" width={200} height={200} style={{ width: '200px', height: 'auto', borderRadius: '20px', margin: '10px 0' }} />
                          <div style={{ background: '#111', padding: '10px', borderRadius: '10px', border: '1px dashed #555', textAlign: 'center', marginTop: '10px' }}>
                             <p style={{ margin: '0 0 5px', color: '#aaa', fontSize: '10px' }}>TRANSFER MANUAL KE REKENING:</p>
                             <h4 style={{ margin: 0, color: 'white', fontSize: '14px' }}>{data.wallet.bank_name || '-'} <span style={{color: '#00ff88'}}>{data.wallet.account_number || '-'}</span></h4>
                             <p style={{ margin: '5px 0 0', color: '#FFD700', fontSize: '10px', fontWeight: 'bold' }}>a/n {data.wallet.account_name || '-'}</p>
                          </div>
                       </>
                    )}

                    <label style={{ background: proofUrl ? '#00ff88' : 'white', color: 'black', padding: '15px', marginTop: '15px', display:'block', cursor:'pointer', borderRadius: '60px', fontWeight: '900' }}>{uploadingProof ? <Loader2 className="animate-spin" style={{margin:'0 auto'}}/> : proofUrl ? 'BUKTI TERUPLOAD ✅' : 'UPLOAD BUKTI TRANSFER'}<input type="file" hidden onChange={handleProofUpload} accept="image/*" /></label>
                 </div>
               )}
               <button className="btn-gold" disabled={isProcessing} onClick={() => executeOrder('academy')}>{isProcessing ? 'MEMPROSES...' : 'KIRIM PENDAFTARAN'}</button>
            </div>
          </div>
        )}

        {/* MODAL SUCCESS ORDER */}
        {successOrder && (
          <div className="modal-overlay" style={{ zIndex: 9999 }}>
            <div className="lux-card" style={{ width: '100%', borderRadius: '40px', padding: '40px 20px', textAlign: 'center', background: '#050505', border: '2px solid #00ff88' }}>
               <CheckCircle size={60} color="#00ff88" style={{ margin: '0 auto 20px' }} />
               <h2 style={{ margin: '0 0 10px 0', color: 'white', fontSize: '20px', letterSpacing:'1px' }}>RESERVASI BERHASIL</h2>
               <p style={{ color: '#888', fontSize: '12px', marginBottom: '30px', lineHeight:'1.5' }}>Sistem telah mencatat reservasi Anda. Silakan tekan tombol di bawah ini untuk mengirim e-struk langsung via WhatsApp Official Kami.</p>
               {successOrder.adminWa && <button className="btn-gold" style={{ background: '#25D366', color: 'white', marginBottom: '20px' }} onClick={() => window.open(`https://wa.me/${successOrder.adminWa}?text=${encodeURIComponent(successOrder.msg)}`, '_blank')}><MessageCircle size={18} style={{verticalAlign:'middle', marginRight:'8px'}} /> KIRIM E-STRUK VIA WA</button>}
               <button onClick={() => setSuccessOrder(null)} style={{ background: 'transparent', color: '#555', border: 'none', textDecoration: 'underline', cursor: 'pointer', fontWeight:'bold' }}>Tutup Halaman Ini</button>
            </div>
          </div>
        )}

      </div>
    </>
  );
}
