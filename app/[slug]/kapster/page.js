"use client";
import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { supabase } from "../../../lib/supabase"; 
import { 
  Lock, Loader2, LogOut, Navigation, Search, CalendarClock, 
  Clock, MessageCircle, AlertTriangle, Wallet, 
  ChevronRight, RefreshCw, Zap, ShieldCheck,
  TrendingUp, Star, Award, Smartphone, Globe, Signal,
  CheckCircle, ArrowRightCircle, ListChecks, FileText,
  Home, Calendar, ClipboardList, Send, MapPin, Map,
  History, UserX, UserCheck, User, Plus, Trash2, ExternalLink
} from "lucide-react";

// ==============================================================================
// 🧭 1. ADVANCED GEOLOCATION ENGINE (MILITARY PRECISION)
// ==============================================================================
const getDistanceInMeters = (lat1, lon1, lat2, lon2) => {
  if (!lat1 || !lon1 || !lat2 || !lon2) return 999999;
  const R = 6371e3; // Earth Radius in Meters
  const p1 = (lat1 * Math.PI) / 180;
  const p2 = (lat2 * Math.PI) / 180;
  const deltaP = p2 - p1;
  const deltaLon = lon2 - lon1;
  const deltaLambda = (deltaLon * Math.PI) / 180;
  const a = Math.sin(deltaP / 2) * Math.sin(deltaP / 2) +
            Math.cos(p1) * Math.cos(p2) *
            Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; 
};

// ==============================================================================
// 🛠️ 2. ENTERPRISE STRING & DATE FORMATTERS
// ==============================================================================
const cleanFormatWa = (num) => {
  if (!num) return "";
  let clean = num.toString().replace(/\D/g, "");
  if (clean.startsWith("0")) clean = "62" + clean.substring(1);
  return clean;
};

const getTodayStr = () => {
  return new Date().toLocaleDateString('en-CA'); 
};

const getFullDateTimeStr = () => {
  return new Date().toLocaleString('id-ID', { 
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' 
  });
};

const getNowTimeStr = () => {
  return new Date().toLocaleTimeString('id-ID', { 
    hour: '2-digit', minute: '2-digit', hour12: false 
  }).replace('.', ':');
};

// ==============================================================================
// 📱 3. RESPONSIVE HOOK (DEVICE DETECTION)
// ==============================================================================
const useDeviceDetect = () => {
  const [device, setDevice] = useState('desktop');
  
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 480) setDevice('mobile');
      else if (window.innerWidth < 768) setDevice('tablet');
      else setDevice('desktop');
    };
    handleResize(); // Initial check
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  return device;
};

// ==============================================================================
// 🚀 4. THE ULTIMATE EMPLOYEE OMNI-PORTAL (V7.1 - RESPONSIVE & SECURE)
// ==============================================================================
export default function EmployeeKapsterPortal({ params }) {
  const deviceType = useDeviceDetect();
  const isMobile = deviceType === 'mobile';

  // ----------------------------------------------------------------------------
  // 🛰️ A. SYSTEM & CORE STATES
  // ----------------------------------------------------------------------------
  const [isLocked, setIsLocked] = useState(true);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingEngine, setLoadingEngine] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [workDuration, setWorkDuration] = useState("00:00:00");
  const [networkStatus, setNetworkStatus] = useState("ONLINE");
  const [activeTab, setActiveTab] = useState("HOME"); // HOME, SCHEDULE, ATTENDANCE
  const [platformStatus, setPlatformStatus] = useState("ACTIVE");
  const [platformMsg, setPlatformMsg] = useState("");
  const [platformLottie, setPlatformLottie] = useState("");
  const [platformQr, setPlatformQr] = useState("");
  const [hiddenMenus, setHiddenMenus] = useState([]);
  const [lockedMenus, setLockedMenus] = useState([]);
  const [unlockPin, setUnlockPin] = useState("7777");
  const [pinModalForMenu, setPinModalForMenu] = useState(null);
  const [inputMenuPin, setInputMenuPin] = useState("");

  // ----------------------------------------------------------------------------
  // 🛡️ B. AUTHENTICATION STATES
  // ----------------------------------------------------------------------------
  const [inputWhatsappPasscode, setInputWhatsappPasscode] = useState("");
  const [selectedKapsterId, setSelectedKapsterId] = useState("");
  const [showPin, setShowPin] = useState(false);

  // ----------------------------------------------------------------------------
  // 📦 C. MASTER & SESSION DATA
  // ----------------------------------------------------------------------------
  const [teamMembers, setTeamMembers] = useState([]);
  const [systemPrefs, setSystemPrefs] = useState({
    bg_color: '#050505',
    text_color: '#ffffff',
    primary_color: '#FFD700',
    card_bg_color: '#111111',
    store_radius_meter: 50
  });
  
  const [activeProfile, setActiveProfile] = useState(null);
  const [activeReservations, setActiveReservations] = useState([]);
  const [performanceHistory, setPerformanceHistory] = useState([]);
  
  // ----------------------------------------------------------------------------
  // 🗓️ D. ATTENDANCE & SHIFT STATES
  // ----------------------------------------------------------------------------
  const [todayLogId, setTodayLogId] = useState(null);
  const [clockInTime, setClockInTime] = useState(null);
  const [clockOutTime, setClockOutTime] = useState(null);
  const [attendanceStatus, setAttendanceStatus] = useState("IDLE"); // IDLE, ON_DUTY, FINISHED
  const [attendanceHistory, setAttendanceHistory] = useState([]);
  
  // ----------------------------------------------------------------------------
  // 📝 E. ATTENDANCE REQUEST STATES
  // ----------------------------------------------------------------------------
  const [attendanceSubTab, setAttendanceSubTab] = useState("SUMMARY"); // SUMMARY, REQUEST
  const [requestForm, setRequestForm] = useState({
    type: "LUPA_CHECK_IN",
    date: getTodayStr(),
    time: getNowTimeStr(),
    reason: ""
  });
  // ----------------------------------------------------------------------------
  // 👤 F. PROFILE SELF-SERVICE STATES
  // ----------------------------------------------------------------------------
  const [profileForm, setProfileForm] = useState({ ig_username: '', tiktok_username: '', portfolio_media: [] });
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileSaveSuccess, setProfileSaveSuccess] = useState(false);
  const [newPortfolioUrl, setNewPortfolioUrl] = useState('');

  const resSubscription = useRef(null);

  // ----------------------------------------------------------------------------
  // 📡 5. SYSTEM BOOTSTRAP & PERSISTENCE
  // ----------------------------------------------------------------------------
  const bootstrapSystem = useCallback(async () => {
    try {
      setLoadingInitial(true);
      const { data: tenantRules } = await supabase.from('platform_tenants').select('*').eq('business_slug', params.slug).maybeSingle();
      if (tenantRules) {
         if (tenantRules.status === "SUSPENDED" || tenantRules.status === "MAINTENANCE") {
            setPlatformStatus(tenantRules.status);
            setPlatformMsg(tenantRules.suspend_message);
            setPlatformLottie(tenantRules.animation_url);
            setPlatformQr(tenantRules.billing_qr_url);
            setLoadingInitial(false);
            return;
         } else if (tenantRules.locked_routes && typeof tenantRules.locked_routes === 'object' && tenantRules.locked_routes.includes("kapster")) {
            setPlatformStatus("LOCKED_ROUTE");
            setPlatformMsg(tenantRules.suspend_message || "Akses Portal Kapster dibatasi oleh Super Admin.");
            setPlatformLottie(tenantRules.animation_url);
            setPlatformQr(tenantRules.billing_qr_url);
            setLoadingInitial(false);
            return;
         }
         let hm = []; let lm = [];
         try { hm = Array.isArray(tenantRules.hidden_menus) ? tenantRules.hidden_menus : JSON.parse(tenantRules.hidden_menus || "[]"); } catch(e){}
         try { lm = Array.isArray(tenantRules.locked_menus) ? tenantRules.locked_menus : JSON.parse(tenantRules.locked_menus || "[]"); } catch(e){}
         setHiddenMenus(hm);
         setLockedMenus(lm);
         setUnlockPin(tenantRules.menu_unlock_pin || "7777");
      }

      const [kapData, prefsData] = await Promise.all([
         supabase.from("kapsters").select("*").eq("business_slug", params.slug),
         supabase.from("studio_preferences").select("*").eq("business_slug", params.slug).maybeSingle()
      ]);
      
      const members = kapData.data || [];
      setTeamMembers(members);
      if (prefsData.data) setSystemPrefs(prefsData.data);

      if (typeof window !== 'undefined') {
        const savedSession = localStorage.getItem(`staff_session_${params.slug}`);
        if (savedSession) {
            const { profileId, loginTime } = JSON.parse(savedSession);
            const sessionAge = Date.now() - loginTime;
            if (sessionAge < 86400000) {
              const profile = members.find(m => m.id === profileId);
              if (profile) {
                  setActiveProfile(profile);
                  // ✅ Auto-populate profile form
                  setProfileForm({
                    ig_username: profile.ig_username || '',
                    tiktok_username: profile.tiktok_username || '',
                    portfolio_media: Array.isArray(profile.portfolio_media) ? profile.portfolio_media : (typeof profile.portfolio_media === 'string' ? JSON.parse(profile.portfolio_media || '[]') : [])
                  });
                  await syncPortalData(profile.id);
                  setIsLocked(false);
              }
            } else {
              localStorage.removeItem(`staff_session_${params.slug}`);
            }
        }
      }
    } catch (e) {
       console.error("Bootstrap Failure:", e);
    } finally {
       setLoadingInitial(false);
    }
  }, [params.slug]);

  useEffect(() => { 
    bootstrapSystem(); 
    window.addEventListener('online', () => setNetworkStatus("ONLINE"));
    window.addEventListener('offline', () => setNetworkStatus("OFFLINE"));
    
    return () => {
      if (resSubscription.current) supabase.removeChannel(resSubscription.current);
    };
  }, [bootstrapSystem]);

  // ----------------------------------------------------------------------------
  // 🕰️ 6. LIVE WORK TIMER ENGINE
  // ----------------------------------------------------------------------------
  useEffect(() => {
    let timerInterval;
    if (clockInTime && !clockOutTime) {
      timerInterval = setInterval(() => {
        try {
          const [h, m] = clockInTime.split(':');
          const startTime = new Date();
          startTime.setHours(parseInt(h), parseInt(m), 0);
          
          const now = new Date();
          const diff = Math.abs(now - startTime);
          
          const hours = Math.floor(diff / 3600000);
          const minutes = Math.floor((diff % 3600000) / 60000);
          const seconds = Math.floor((diff % 60000) / 1000);
          
          setWorkDuration(
            `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
          );
        } catch (err) { console.error("Timer Logic Error"); }
      }, 1000);
    } else {
      setWorkDuration("00:00:00");
    }
    return () => clearInterval(timerInterval);
  }, [clockInTime, clockOutTime]);

  // ----------------------------------------------------------------------------
  // 📡 7. REAL-TIME DATA SYNCHRONIZATION
  // ----------------------------------------------------------------------------
  const setupRealtime = useCallback((staffId) => {
    if (resSubscription.current) supabase.removeChannel(resSubscription.current);

    resSubscription.current = supabase
      .channel(`staff-realtime-${staffId}`)
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'industrial_reservations', 
        filter: `kapster_id=eq.${staffId}` 
      }, () => {
        syncPortalData(staffId);
        try { new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3').play(); } catch(e){}
      })
      .subscribe();
  }, [params.slug]);

  const syncPortalData = async (staffId) => {
      setIsSyncing(true);
      const today = getTodayStr();
      
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const historyDateStr = thirtyDaysAgo.toLocaleDateString('en-CA');

      try {
         const [reservations, attendance, performance, history] = await Promise.all([
             supabase.from('industrial_reservations').select('*').eq('business_slug', params.slug).eq('kapster_id', staffId).eq('booking_date', today).order('booking_time', { ascending: true }),
             supabase.from('kapster_attendance').select('*').eq('business_slug', params.slug).eq('kapster_id', staffId).eq('shift_date', today).maybeSingle(),
             supabase.from('industrial_reservations').select('total_price, service_name').eq('kapster_id', staffId).eq('booking_date', today),
             supabase.from('kapster_attendance').select('*').eq('business_slug', params.slug).eq('kapster_id', staffId).gte('shift_date', historyDateStr).order('shift_date', { ascending: false })
         ]);

         setActiveReservations(reservations.data || []);
         setPerformanceHistory(performance.data || []);
         setAttendanceHistory(history.data || []);
         setupRealtime(staffId);

         if (attendance.data) {
             setTodayLogId(attendance.data.id);
             setClockInTime(attendance.data.check_in_time);
             setClockOutTime(attendance.data.check_out_time);
             setAttendanceStatus(attendance.data.check_out_time ? "FINISHED" : "ON_DUTY");
         } else {
             setAttendanceStatus("IDLE");
         }
      } catch (err) {
          console.error("Sync Error:", err);
      } finally {
          setIsSyncing(false);
      }
  };

  // ----------------------------------------------------------------------------
  // 💰 8. GRANULAR FINANCIAL ANALYTICS
  // ----------------------------------------------------------------------------
  const financialMetrics = useMemo(() => {
    if (!activeProfile || !performanceHistory.length) return { total: 0, items: [] };
    
    let commBreakdown = [];
    const total = performanceHistory.reduce((acc, curr) => {
        const price = curr.total_price || 0;
        let commObj = {};
        try {
          commObj = typeof activeProfile.service_commissions === 'string' 
            ? JSON.parse(activeProfile.service_commissions || '{}') 
            : (activeProfile.service_commissions || {});
        } catch(e) { commObj = {}; }
        
        let commission = commObj[curr.service_name] 
          ? parseInt(commObj[curr.service_name]) 
          : (price * (activeProfile.commission_rate || 50)) / 100;
        
        commBreakdown.push({ name: curr.service_name, amount: commission });
        return acc + commission;
    }, 0);

    return { total, items: commBreakdown };
  }, [performanceHistory, activeProfile]);

  // ----------------------------------------------------------------------------
  // 📊 9. ATTENDANCE ANALYTICS (30 DAYS)
  // ----------------------------------------------------------------------------
  const attendanceStats = useMemo(() => {
    const presentDays = attendanceHistory.filter(h => h.check_in_time).length;
    const missingCheckOut = attendanceHistory.filter(h => h.check_in_time && !h.check_out_time && h.shift_date !== getTodayStr()).length;
    
    let totalMinutes = 0;
    let completedShifts = 0;
    attendanceHistory.forEach(h => {
        if(h.check_in_time && h.check_out_time) {
            const [inH, inM] = h.check_in_time.split(':');
            const [outH, outM] = h.check_out_time.split(':');
            const start = new Date(0,0,0, inH, inM, 0);
            const end = new Date(0,0,0, outH, outM, 0);
            const diffMs = end - start;
            if(diffMs > 0) {
                totalMinutes += diffMs / 60000;
                completedShifts++;
            }
        }
    });

    const avgMinutes = completedShifts > 0 ? totalMinutes / completedShifts : 0;
    const avgH = Math.floor(avgMinutes / 60);
    const avgM = Math.floor(avgMinutes % 60);
    const avgDuration = `${String(avgH).padStart(2,'0')}:${String(avgM).padStart(2,'0')}`;

    return { presentDays, missingCheckOut, avgDuration };
  }, [attendanceHistory]);

  // ----------------------------------------------------------------------------
  // 🔐 10. AUTHENTICATION LOGIC
  // ----------------------------------------------------------------------------
  const handleSecureLogin = async () => {
      if (!selectedKapsterId || !inputWhatsappPasscode) {
        return alert("IDENTITAS & PIN WAJIB DIISI!");
      }
      
      const identity = teamMembers.find(t => t.id === selectedKapsterId);
      if (identity && identity.whatsapp_staff) {
          const cleanInput = cleanFormatWa(inputWhatsappPasscode);
          const cleanDB = cleanFormatWa(identity.whatsapp_staff);
          
          if (cleanInput === cleanDB) {
              setActiveProfile(identity);
              // ✅ Populate profile form on login
              setProfileForm({
                 ig_username: identity.ig_username || '',
                 tiktok_username: identity.tiktok_username || '',
                 portfolio_media: Array.isArray(identity.portfolio_media) ? identity.portfolio_media : (typeof identity.portfolio_media === 'string' ? JSON.parse(identity.portfolio_media || '[]') : [])
              });
              if (typeof window !== 'undefined') {
                localStorage.setItem(`staff_session_${params.slug}`, JSON.stringify({ 
                  profileId: identity.id, 
                  loginTime: Date.now() 
                }));
              }
              await syncPortalData(identity.id);
              setIsLocked(false);
          } else {
              alert("PIN KEAMANAN SALAH!");
          }
      } else {
          alert("PROFIL BELUM TERVERIFIKASI ADMIN!");
      }
  };

  // ✅ HANDLE SAVE PROFILE — auto-sync to admin/page.tsx via kapsters table
  const handleSaveProfile = async () => {
     if (!activeProfile) return;
     setIsSavingProfile(true);
     try {
        const { error } = await supabase.from('kapsters').update({
           ig_username: profileForm.ig_username.trim(),
           tiktok_username: profileForm.tiktok_username.trim(),
           portfolio_media: profileForm.portfolio_media,
        }).eq('id', activeProfile.id);
        if (error) throw error;
        setActiveProfile(prev => ({ ...prev, ...profileForm }));
        setProfileSaveSuccess(true);
        setTimeout(() => setProfileSaveSuccess(false), 3000);
     } catch(err) {
        alert('Gagal menyimpan profil: ' + err.message);
     } finally {
        setIsSavingProfile(false);
     }
  };

  const handleLogout = () => {
    if (confirm("KELUAR DARI TERMINAL STAFF?")) {
      localStorage.removeItem(`staff_session_${params.slug}`);
      setActiveProfile(null);
      setIsLocked(true);
      setClockInTime(null);
      setClockOutTime(null);
      setActiveTab("HOME");
    }
  };

  // ----------------------------------------------------------------------------
  // 📌 11. GEOLOCATION & ATTENDANCE CORE
  // ----------------------------------------------------------------------------
  const executeAttendance = (type) => {
    if (!activeProfile) return;

    if (type === "OUT" && activeReservations.some(r => !r.is_completed)) {
       const confirmForced = confirm("⚠️ MASIH ADA ANTREAN AKTIF! Apakah Anda yakin ingin mengakhiri shift sebelum semua pelanggan selesai?");
       if (!confirmForced) return;
    }

    if (!systemPrefs.store_lat || !systemPrefs.store_long) {
      return alert("KONFIGURASI GPS STUDIO BELUM DISET OLEH PUSAT!");
    }

    setLoadingEngine(true);
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const { latitude, longitude, accuracy } = pos.coords;
          const storeLat = parseFloat(systemPrefs.store_lat);
          const storeLng = parseFloat(systemPrefs.store_long);
          const limit = systemPrefs.store_radius_meter || 50;
          
          const distance = getDistanceInMeters(storeLat, storeLng, latitude, longitude);
          let validationLabel = "";

          if (distance <= limit) {
            validationLabel = `VALID (Jarak: ${Math.round(distance)}m, Akurasi: ${Math.round(accuracy)}m)`;
          } else {
            const forced = confirm(`⚠️ POSISI DI LUAR RADIUS (${Math.round(distance)}m).\n\nTetap kirim laporan ke HQ dengan tanda Merah?`);
            if (!forced) { setLoadingEngine(false); return; }
            validationLabel = `OUT_OF_RANGE (Jarak: ${Math.round(distance)}m, Akurasi: ${Math.round(accuracy)}m)`;
          }

          await pushAttendanceToServer(type, latitude, longitude, validationLabel);
        },
        (err) => {
          alert("GPS ERROR: Harap aktifkan izin lokasi di Browser/HP Anda.");
          setLoadingEngine(false);
        },
        { enableHighAccuracy: true, timeout: 20000 }
      );
    } else {
      alert("Gadget Anda tidak mendukung GPS.");
      setLoadingEngine(false);
    }
  };

  const pushAttendanceToServer = async (type, lat, lng, msg) => {
    const timeNow = getNowTimeStr();
    const dateToday = getTodayStr();

    try {
      if (type === "IN") {
        const { data, error } = await supabase.from('kapster_attendance').insert([{
          business_slug: params.slug,
          kapster_id: activeProfile.id,
          kapster_name: activeProfile.name,
          shift_date: dateToday,
          check_in_time: timeNow,
          status_lokasi_in: msg,
          kordinat_in: `${lat},${lng}`,
          created_at: new Date().toISOString()
        }].map(d => {
            if(todayLogId) throw new Error("Sudah ada record hari ini.");
            return d;
        })).select('id').single();

        if (error && error.message !== "Sudah ada record hari ini.") throw error;
        
        if (data) {
          setClockInTime(timeNow);
          setTodayLogId(data.id);
          setAttendanceStatus("ON_DUTY");
          syncPortalData(activeProfile.id); 
        }
      } else {
        if (!todayLogId) throw new Error("ID Sesi Absensi tidak ditemukan.");
        const { error } = await supabase.from('kapster_attendance').update({
          check_out_time: timeNow,
          status_lokasi_out: msg,
          kordinat_out: `${lat},${lng}`
        }).eq('id', todayLogId);

        if (error) throw error;
        setClockOutTime(timeNow);
        setAttendanceStatus("FINISHED");
        syncPortalData(activeProfile.id); 
      }
      alert("LOG ABSENSI BERHASIL DISINKRONKAN!");
    } catch (e) {
      alert("DATABASE FAILURE: " + e.message);
    } finally {
      setLoadingEngine(false);
    }
  };

  // ----------------------------------------------------------------------------
  // 📝 12. SUBMIT ATTENDANCE REQUEST
  // ----------------------------------------------------------------------------
  const handleSubmitRequest = async (e) => {
      e.preventDefault();
      if(!requestForm.date || !requestForm.time || !requestForm.reason) {
          return alert("Harap lengkapi semua field formulir!");
      }
      setLoadingEngine(true);
      try {
          const { error } = await supabase.from('kapster_attendance_requests').insert([{
              business_slug: params.slug,
              kapster_id: activeProfile.id,
              kapster_name: activeProfile.name,
              request_type: requestForm.type,
              request_date: requestForm.date,
              request_time: requestForm.time,
              reason: requestForm.reason,
              status: 'PENDING'
          }]);
          if(error) throw error;
          alert("PENGAJUAN BERHASIL DIKIRIM KE ADMIN!");
          setRequestForm({ ...requestForm, reason: '', time: getNowTimeStr() });
          setAttendanceSubTab("SUMMARY");
      } catch (err) {
          alert("Gagal mengirim pengajuan: " + err.message);
      } finally {
          setLoadingEngine(false);
      }
  };

  // ----------------------------------------------------------------------------
  // 🔐 13. OMNI-LOCK & HIDE ENGINE
  // ----------------------------------------------------------------------------
  const handleOmniAction = (menuKey, defaultAction) => {
      if (hiddenMenus.includes(menuKey)) return;
      if (lockedMenus.includes(menuKey)) {
         setPinModalForMenu({ key: menuKey, action: defaultAction });
         setInputMenuPin('');
         return;
      }
      defaultAction();
  };

  // ----------------------------------------------------------------------------
  // 🎨 14. UI THEME CONFIG
  // ----------------------------------------------------------------------------
  const pColor = systemPrefs.primary_color || "#FFD700";
  const cBg = systemPrefs.card_bg_color || "#111111";
  const tColor = systemPrefs.text_color || "#ffffff";

  const globalStyles = (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&display=swap');
      * { font-family: 'Inter', sans-serif; box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
      body { margin: 0; padding: 0; background: #050505; overscroll-behavior-y: none; }
      html, body { height: 100%; width: 100%; }
      @media screen and (max-width: 768px) { input, select, textarea { font-size: 16px !important; } }
      .animate-spin { animation: spin 1s linear infinite; }
      @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      .tab-slide-in { animation: slideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      @keyframes slideIn { from { opacity: 0; transform: translateY(15px); } to { opacity: 1; transform: translateY(0); } }
      .fade-in { animation: fadeIn 0.3s ease-out forwards; }
      @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
      button:active { transform: scale(0.96) !important; transition: 0.1s; }
      select:focus, input:focus, textarea:focus { border-color: ${pColor} !important; outline: none; }
      input::placeholder, textarea::placeholder { color: #444; font-weight: normal; }
      .no-scrollbar::-webkit-scrollbar { display: none; }
    `}</style>
  );

  // ----------------------------------------------------------------------------
  // 🛡️ 14. RENDER: INITIAL LOADER
  // ----------------------------------------------------------------------------
  if (loadingInitial) {
    return (
      <>
        {globalStyles}
        <div style={{ height: '100dvh', background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ textAlign: 'center' }}>
            <Loader2 size={60} color={pColor} className="animate-spin" />
            <p style={{ color: pColor, marginTop: 20, fontSize: '10px', fontWeight: '900', letterSpacing: '4px', textTransform: 'uppercase' }}>Synchronizing Enterprise System</p>
          </div>
        </div>
      </>
    );
  }

  // ----------------------------------------------------------------------------
  // 🔐 15. RENDER: SECURE LOGIN SCREEN & LOCKDOWN
  // ----------------------------------------------------------------------------
  if (platformStatus === "SUSPENDED" || platformStatus === "MAINTENANCE" || platformStatus === "LOCKED_ROUTE") {
    return (
      <>
        {globalStyles}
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
                  <p style={{ fontSize: "12px", color: "#FFD700", fontWeight: "bold", marginBottom: "10px" }}>SCAN UNTUK PEMBAYARAN:</p>
                  <img src={platformQr} style={{ width: "100%", maxWidth: "250px", borderRadius: "10px", border: "2px solid #FFD700" }} />
               </div>
            )}
          </div>
        </div>
      </>
    );
  }

  if (isLocked) {
    return (
      <>
        {globalStyles}
        <div style={{ minHeight: '100dvh', background: '#000', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: isMobile ? '20px' : '30px' }}>
        {systemPrefs.studio_logo_url && (
          <img src={systemPrefs.studio_logo_url} style={{ width: isMobile ? '120px' : '150px', marginBottom: '40px', borderRadius: '30px', boxShadow: `0 0 50px rgba(255,215,0,0.1)` }} alt="Logo" />
        )}
        
        <div style={{ background: cBg, width: '100%', maxWidth: '450px', borderRadius: '40px', padding: isMobile ? '30px' : '50px', border: `1px solid #222`, boxShadow: '0 40px 100px rgba(0,0,0,0.8)' }}>
          <div style={{ textAlign: 'center', marginBottom: isMobile ? '30px' : '40px' }}>
            <div style={{ background: 'rgba(255,215,0,0.05)', width: '80px', height: '80px', borderRadius: '25px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', border: `1px solid ${pColor}`, transform: 'rotate(5deg)' }}>
              <Lock size={40} color={pColor} />
            </div>
            <h1 style={{ fontSize: isMobile ? '22px' : '28px', fontWeight: '900', letterSpacing: '1px', textTransform: 'uppercase', color: 'white' }}>Staff Gateway</h1>
            <p style={{ color: '#444', fontSize: '10px', fontWeight: 'bold', marginTop: '5px' }}>AUTHENTICATED POS ACCESS TERMINAL</p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? '20px' : '25px' }}>
            <div style={{ position: 'relative' }}>
              <label style={{ fontSize: '10px', color: '#555', fontWeight: '900', display: 'block', marginBottom: '8px', textTransform: 'uppercase' }}>Select Personnel</label>
              <select value={selectedKapsterId} onChange={(e) => setSelectedKapsterId(e.target.value)} style={{ width: '100%', padding: '18px', background: '#000', color: 'white', border: `1px solid #1a1a1a`, borderRadius: '18px', fontWeight: 'bold', outline: 'none', appearance: 'none', fontSize: '14px' }}>
                <option value="">[ CHOOSE YOUR PROFILE ]</option>
                {teamMembers.map(t => <option key={t.id} value={t.id}>{t.name.toUpperCase()}</option>)}
              </select>
              <div style={{ position: 'absolute', right: '15px', top: '45px', pointerEvents: 'none' }}><ChevronRight size={20} color="#333" /></div>
            </div>

            <div>
              <label style={{ fontSize: '10px', color: '#555', fontWeight: '900', display: 'block', marginBottom: '8px', textTransform: 'uppercase' }}>WhatsApp Private Key</label>
              <div style={{ position: 'relative' }}>
                <input 
                  type={showPin ? "text" : "password"} 
                  value={inputWhatsappPasscode} 
                  onChange={(e) => setInputWhatsappPasscode(e.target.value)} 
                  placeholder="••••••••••••" 
                  style={{ width: '100%', padding: '18px', background: '#000', color: pColor, border: `1px solid #1a1a1a`, borderRadius: '18px', fontWeight: '900', fontSize: '20px', textAlign: 'center', outline: 'none', letterSpacing: '4px' }} 
                />
                <button 
                  onClick={() => setShowPin(!showPin)} 
                  style={{ position: 'absolute', right: '15px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#333', cursor: 'pointer', padding: '5px' }}
                >
                  <Smartphone size={20} />
                </button>
              </div>
            </div>

            <button onClick={handleSecureLogin} disabled={loadingEngine} style={{ width: '100%', padding: '20px', background: pColor, color: 'black', border: 'none', borderRadius: '18px', fontWeight: '900', fontSize: '16px', cursor: 'pointer', display: 'flex', gap: '15px', alignItems: 'center', justifyContent: 'center', boxShadow: `0 15px 30px rgba(255,215,0,0.15)`, transition: '0.3s', marginTop: '10px' }}>
              {loadingEngine ? <Loader2 className="animate-spin" /> : <ShieldCheck size={20} />} OTENTIKASI AKSES
            </button>
          </div>
        </div>
          <p style={{ marginTop: '40px', fontSize: '9px', color: '#222', fontWeight: '900', letterSpacing: '2px', textAlign: 'center' }}>{params.slug.toUpperCase()} ENTERPRISE SECURITY SYSTEM v7.1</p>
        </div>
      </>
    );
  }

  // ----------------------------------------------------------------------------
  // 🏢 16. RENDER: MAIN LAYOUT (RESPONSIVE)
  // ----------------------------------------------------------------------------
  return (
    <>
      {globalStyles}
      <div className="portal-container" style={{ background: '#050505', color: tColor, minHeight: '100dvh', display: 'flex', flexDirection: 'column', fontFamily: 'Inter, sans-serif', paddingBottom: isMobile ? '80px' : '100px' }}>
      
      {/* STATUS BAR */}
      <div style={{ background: networkStatus === "ONLINE" ? '#001a11' : '#1a0000', padding: '8px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #111' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: 6, height: 6, borderRadius: '50%', background: networkStatus === "ONLINE" ? '#00ff88' : '#ff4444', boxShadow: networkStatus === "ONLINE" ? '0 0 10px #00ff88' : '0 0 10px #ff4444' }}></div>
          <span style={{ fontSize: '9px', fontWeight: '900', letterSpacing: '1px', color: networkStatus === "ONLINE" ? '#00ff88' : '#ff4444' }}>SYSTEM {networkStatus}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Signal size={10} color="#333" />
          <Globe size={10} color="#333" />
        </div>
      </div>

      {/* HEADER SECTION */}
      <header style={{ padding: isMobile ? '15px 20px' : '20px 25px', background: cBg, borderBottom: '1px solid #1a1a1a', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, zIndex: 100, backdropFilter: 'blur(20px)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <div style={{ position: 'relative' }}>
            <img src={activeProfile?.profile_pic || 'https://via.placeholder.com/150'} style={{ width: isMobile ? 45 : 55, height: isMobile ? 45 : 55, borderRadius: '15px', border: `2px solid ${pColor}`, objectFit: 'cover' }} alt="Avatar" />
            {attendanceStatus === "ON_DUTY" && (
              <div style={{ position: 'absolute', bottom: -4, right: -4, background: '#00ff88', padding: '3px', borderRadius: '50%', border: '3px solid #111' }}>
                <Zap size={8} color="black" fill="black" />
              </div>
            )}
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: isMobile ? '16px' : '20px', fontWeight: '900', letterSpacing: '-0.5px' }}>{activeProfile?.name}</h3>
            <span style={{ fontSize: '9px', fontWeight: 'bold', color: pColor, textTransform: 'uppercase', letterSpacing: '1px' }}>{activeTab}</span>
          </div>
        </div>
        
        <button onClick={handleLogout} style={{ background: '#1a1a1a', border: '1px solid #333', color: '#ff4444', padding: isMobile ? '10px' : '15px', borderRadius: '15px', cursor: 'pointer', transition: '0.3s' }}>
          <LogOut size={isMobile ? 18 : 22} />
        </button>
      </header>

      {/* MAIN CONTENT AREA */}
      <main style={{ flex: 1, padding: isMobile ? '15px' : '25px', display: 'flex', flexDirection: 'column', gap: isMobile ? '15px' : '25px', maxWidth: '800px', margin: '0 auto', width: '100%' }}>
        
        {/* ========================================================= */}
        {/* TAB 1: HOME (DASHBOARD) */}
        {/* ========================================================= */}
        {activeTab === 'HOME' && (
          <div className="tab-slide-in">
            {/* FINANCIAL INTELLIGENCE CARD */}
            <div style={{ marginBottom: isMobile ? '15px' : '25px' }}>
              <div style={{ background: `linear-gradient(135deg, #0a0a0a, #000)`, borderRadius: '25px', padding: isMobile ? '20px' : '30px', border: '1px solid #1a1a1a', boxShadow: '0 15px 40px rgba(0,0,0,0.4)', position: 'relative', overflow: 'hidden' }}>
                <Wallet size={100} color="rgba(0,255,136,0.03)" style={{ position: 'absolute', right: -10, bottom: -10 }} />
                <p style={{ margin: '0 0 10px', color: '#555', fontSize: '10px', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '1px' }}>Est. Komisi Hari Ini</p>
                <h2 style={{ margin: 0, color: '#00ff88', fontSize: isMobile ? '30px' : '38px', fontWeight: '900' }}>Rp {financialMetrics.total.toLocaleString()}</h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: 15 }}>
                  <TrendingUp size={14} color="#00ff88" />
                  <span style={{ fontSize: '10px', color: '#00ff88', fontWeight: 'bold' }}>Performa Harian Aktif</span>
                </div>
              </div>
            </div>

            {/* SHIFT CONTROL CENTER */}
            <div style={{ background: cBg, borderRadius: '25px', border: '1px solid #1a1a1a', padding: isMobile ? '20px' : '30px', boxShadow: '0 15px 40px rgba(0,0,0,0.4)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '25px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: pColor, marginBottom: '6px' }}>
                    <CalendarClock size={14} />
                    <span style={{ fontSize: '10px', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '1px' }}>Agenda Kerja</span>
                  </div>
                  <h2 style={{ margin: 0, fontSize: isMobile ? '16px' : '20px', fontWeight: '900' }}>{getFullDateTimeStr()}</h2>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ 
                    background: attendanceStatus === "ON_DUTY" ? 'rgba(0,255,136,0.1)' : attendanceStatus === "FINISHED" ? 'rgba(255,68,68,0.1)' : '#111', 
                    padding: '6px 12px', 
                    borderRadius: '12px', 
                    border: `1px solid ${attendanceStatus === "ON_DUTY" ? '#00ff88' : attendanceStatus === "FINISHED" ? '#ff4444' : '#222'}`
                  }}>
                    <span style={{ color: attendanceStatus === "ON_DUTY" ? '#00ff88' : attendanceStatus === "FINISHED" ? '#ff4444' : '#555', fontSize: '9px', fontWeight: '900', textTransform: 'uppercase' }}>
                      {attendanceStatus.replace('_', ' ')}
                    </span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '25px' }}>
                <div style={{ background: '#000', border: '1px solid #111', padding: '15px', borderRadius: '15px', textAlign: 'center' }}>
                  <p style={{ margin: '0 0 6px', color: '#444', fontSize: '9px', fontWeight: '900' }}>WAKTU MASUK</p>
                  <h3 style={{ margin: 0, color: clockInTime ? 'white' : '#222', fontSize: isMobile ? '20px' : '26px', fontWeight: '900', fontFamily: 'monospace' }}>{clockInTime || "--:--"}</h3>
                </div>
                <div style={{ background: '#000', border: '1px solid #111', padding: '15px', borderRadius: '15px', textAlign: 'center' }}>
                  <p style={{ margin: '0 0 6px', color: '#444', fontSize: '9px', fontWeight: '900' }}>WAKTU PULANG</p>
                  <h3 style={{ margin: 0, color: clockOutTime ? 'white' : '#222', fontSize: isMobile ? '20px' : '26px', fontWeight: '900', fontFamily: 'monospace' }}>{clockOutTime || "--:--"}</h3>
                </div>
              </div>

              {attendanceStatus === "ON_DUTY" && (
                <div style={{ textAlign: 'center', marginBottom: '25px' }}>
                  <p style={{ margin: '0 0 5px', color: '#555', fontSize: '10px', fontWeight: '900', textTransform: 'uppercase' }}>Durasi Kerja Aktif</p>
                  <h2 style={{ margin: 0, color: pColor, fontSize: isMobile ? '30px' : '40px', fontWeight: '900', fontFamily: 'monospace' }}>{workDuration}</h2>
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <button 
                  disabled={attendanceStatus !== "IDLE" || loadingEngine} 
                  onClick={() => handleOmniAction("kapster_attendance_in", () => executeAttendance('IN'))} 
                  style={{ 
                    width: '100%', 
                    background: attendanceStatus === "IDLE" ? pColor : '#0a0a0a', 
                    color: attendanceStatus === "IDLE" ? 'black' : '#222', 
                    border: 'none', 
                    padding: isMobile ? '18px' : '22px', 
                    borderRadius: '18px', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center', 
                    fontWeight: '900', 
                    fontSize: isMobile ? '14px' : '16px', 
                    cursor: 'pointer', 
                    gap: '12px',
                    transition: '0.4s',
                    boxShadow: attendanceStatus === "IDLE" ? `0 15px 30px rgba(255,215,0,0.15)` : 'none'
                  }}
                >
                  {loadingEngine ? <Loader2 className="animate-spin" size={20} /> : <MapPin size={20} />} 
                  {attendanceStatus === "IDLE" ? "MULAILAH BEKERJA (IN)" : "SHIFT TELAH DIMULAI"}
                </button>
                
                <button 
                  disabled={attendanceStatus !== "ON_DUTY" || loadingEngine} 
                  onClick={() => handleOmniAction("kapster_attendance_out", () => executeAttendance('OUT'))} 
                  style={{ 
                    width: '100%', 
                    background: attendanceStatus === "ON_DUTY" ? '#ff4444' : '#0a0a0a', 
                    color: attendanceStatus === "ON_DUTY" ? 'white' : '#222', 
                    border: 'none', 
                    padding: isMobile ? '18px' : '22px', 
                    borderRadius: '18px', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center', 
                    fontWeight: '900', 
                    fontSize: isMobile ? '14px' : '16px', 
                    cursor: 'pointer', 
                    gap: '12px',
                    transition: '0.4s'
                  }}
                >
                  {loadingEngine ? <Loader2 className="animate-spin" size={20} /> : <LogOut size={20} />} 
                  {attendanceStatus === "FINISHED" ? "SHIFT TELAH BERAKHIR" : "AKHIRI KERJA (OUT)"}
                </button>
              </div>
            </div>

            {/* SYSTEM AUDIT INFO */}
            <div style={{ background: 'rgba(255,215,0,0.02)', padding: '20px', borderRadius: '20px', border: '1px solid rgba(255,215,0,0.05)', display: 'flex', gap: '12px', alignItems: 'center', marginTop: '15px' }}>
              <ShieldCheck size={24} color={pColor} style={{ flexShrink: 0 }} />
              <p style={{ margin: 0, color: '#555', fontSize: '9px', lineHeight: '1.6', fontWeight: '900' }}>
                Lokasi diamankan oleh sistem Enterprise. Dilarang melakukan manipulasi GPS atau Fake Location.
              </p>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 2: SCHEDULE (JADWAL & BOOKING) */}
        {/* ========================================================= */}
        {activeTab === 'SCHEDULE' && (
          <div className="tab-slide-in" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: cBg, padding: '15px 20px', borderRadius: '20px', border: '1px solid #1a1a1a' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <ListChecks size={20} color={pColor} />
                <h3 style={{ margin: 0, fontSize: '14px', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Antrean Booking</h3>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {isSyncing && <RefreshCw size={14} className="animate-spin" color={pColor} />}
                <div style={{ background: '#000', padding: '6px 12px', borderRadius: '10px', border: '1px solid #111' }}>
                  <span style={{ color: '#00ff88', fontSize: '10px', fontWeight: '900' }}>{activeReservations.length} CUSTOMERS</span>
                </div>
              </div>
            </div>

            {activeReservations.length === 0 ? (
              <div style={{ padding: '60px 20px', textAlign: 'center', background: 'rgba(255,255,255,0.01)', borderRadius: '25px', border: '1px dashed #1a1a1a' }}>
                <Search size={40} color="#111" style={{ margin: '0 auto 15px' }} />
                <p style={{ color: '#333', fontSize: '12px', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '2px' }}>Belum Ada Antrean Hari Ini</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                {activeReservations.map((ar) => (
                  <div key={ar.id} style={{ background: ar.is_completed ? '#0a0a0a' : cBg, borderRadius: '25px', padding: isMobile ? '20px' : '25px', border: `1px solid ${ar.is_completed ? '#111' : '#1a1a1a'}`, position: 'relative', overflow: 'hidden' }}>
                    <div style={{ display: 'flex', gap: '15px', alignItems: 'center', marginBottom: '15px' }}>
                      <div style={{ background: ar.is_completed ? '#111' : 'rgba(255,215,0,0.05)', padding: '12px', borderRadius: '15px', textAlign: 'center', minWidth: isMobile ? '65px' : '80px', border: `1px solid ${ar.is_completed ? '#1a1a1a' : 'rgba(255,215,0,0.1)'}` }}>
                        <Clock size={14} color={ar.is_completed ? '#555' : pColor} style={{ marginBottom: '5px', margin: '0 auto' }} />
                        <span style={{ fontSize: isMobile ? '14px' : '16px', color: ar.is_completed ? '#555' : 'white', fontWeight: '900', fontFamily: 'monospace' }}>{(ar.booking_time || '').substring(0, 5)}</span>
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                          <h4 style={{ margin: 0, fontSize: isMobile ? '15px' : '18px', fontWeight: '900', textTransform: 'uppercase', color: ar.is_completed ? '#555' : 'white' }}>{ar.customer_name}</h4>
                          {ar.is_completed && <Award size={14} color="#00ff88" />}
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                          <div style={{ background: '#111', padding: '4px 8px', borderRadius: '8px', border: '1px solid #222' }}>
                            <span style={{ fontSize: '9px', color: ar.is_completed ? '#444' : '#888', fontWeight: 'bold', textTransform: 'uppercase' }}>{ar.service_name}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {!ar.is_completed && (
                      <div style={{ display: 'flex', gap: '10px' }}>
                        <a 
                          href={`https://wa.me/${cleanFormatWa(ar.customer_whatsapp)}?text=Halo%20Kak%20${ar.customer_name},%20saya%20${activeProfile?.name}%20dari%20Teguh%20Hair%20Studio.%20Jadwal%20booking%20jam%20${(ar.booking_time || '').substring(0, 5)}%20sudah%20mendekati.%20Ditunggu%20kehadirannya!`} 
                          target="_blank" 
                          rel="noreferrer" 
                          style={{ flex: 1, background: '#003314', border: '1px solid #00ff88', color: '#00ff88', padding: '12px', borderRadius: '15px', textDecoration: 'none', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', fontWeight: '900', fontSize: '11px', transition: '0.3s' }}
                        >
                          <MessageCircle size={16} /> HUBUNGI CUSTOMER
                        </a>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 3: ATTENDANCE (RIWAYAT & PENGAJUAN) */}
        {/* ========================================================= */}
        {activeTab === 'ATTENDANCE' && (
          <div className="tab-slide-in" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            
            {/* SUB-TABS (SUMMARY vs REQUEST) */}
            <div style={{ display: 'flex', background: '#000', borderRadius: '15px', padding: '5px', border: '1px solid #1a1a1a' }}>
              <button 
                onClick={() => setAttendanceSubTab("SUMMARY")}
                style={{ flex: 1, padding: '12px', borderRadius: '12px', border: 'none', background: attendanceSubTab === "SUMMARY" ? cBg : 'transparent', color: attendanceSubTab === "SUMMARY" ? 'white' : '#555', fontWeight: '900', fontSize: '10px', cursor: 'pointer', transition: '0.3s' }}
              >
                SUMMARY & HISTORY
              </button>
              <button 
                onClick={() => setAttendanceSubTab("REQUEST")}
                style={{ flex: 1, padding: '12px', borderRadius: '12px', border: 'none', background: attendanceSubTab === "REQUEST" ? cBg : 'transparent', color: attendanceSubTab === "REQUEST" ? 'white' : '#555', fontWeight: '900', fontSize: '10px', cursor: 'pointer', transition: '0.3s' }}
              >
                ATTENDANCE REQUEST
              </button>
            </div>

            {/* CONTENT: SUMMARY */}
            {attendanceSubTab === "SUMMARY" && (
              <div className="fade-in">
                {/* Stats Header */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '20px' }}>
                  <div style={{ background: cBg, padding: '15px', borderRadius: '20px', border: '1px solid #1a1a1a', textAlign: 'center' }}>
                    <p style={{ margin: '0 0 5px', color: '#555', fontSize: '9px', fontWeight: '900', textTransform: 'uppercase' }}>Present Days</p>
                    <h3 style={{ margin: 0, color: 'white', fontSize: isMobile ? '24px' : '28px', fontWeight: '900' }}>{attendanceStats.presentDays}</h3>
                  </div>
                  <div style={{ background: cBg, padding: '15px', borderRadius: '20px', border: '1px solid #1a1a1a', textAlign: 'center' }}>
                    <p style={{ margin: '0 0 5px', color: '#555', fontSize: '9px', fontWeight: '900', textTransform: 'uppercase' }}>Avg Work Time</p>
                    <h3 style={{ margin: 0, color: 'white', fontSize: isMobile ? '24px' : '28px', fontWeight: '900' }}>{attendanceStats.avgDuration}</h3>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '15px', paddingLeft: '5px' }}>
                  <History size={14} color={pColor} />
                  <h3 style={{ margin: 0, fontSize: '12px', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Log 30 Hari Terakhir</h3>
                </div>

                {attendanceHistory.length === 0 ? (
                  <p style={{ color: '#444', fontSize: '11px', textAlign: 'center', marginTop: '20px' }}>Belum ada riwayat absensi.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {attendanceHistory.map((log) => (
                      <div key={log.id} style={{ background: cBg, padding: '15px', borderRadius: '18px', border: '1px solid #1a1a1a', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <p style={{ margin: '0 0 5px', color: 'white', fontSize: '11px', fontWeight: '900' }}>{new Date(log.shift_date).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' })}</p>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <span style={{ color: '#00ff88', fontSize: '10px', fontWeight: 'bold' }}>IN: {log.check_in_time || '--:--'}</span>
                            <span style={{ color: '#ff4444', fontSize: '10px', fontWeight: 'bold' }}>OUT: {log.check_out_time || '--:--'}</span>
                          </div>
                        </div>
                        <div>
                          {log.check_in_time && log.check_out_time ? (
                            <CheckCircle size={18} color="#00ff88" />
                          ) : (
                            <AlertTriangle size={18} color="#FFD700" />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* CONTENT: REQUEST */}
            {attendanceSubTab === "REQUEST" && (
              <div className="fade-in" style={{ background: cBg, borderRadius: '20px', padding: isMobile ? '20px' : '25px', border: '1px solid #1a1a1a' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', marginBottom: '20px' }}>
                  <AlertTriangle size={18} color="#FFD700" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <p style={{ margin: 0, fontSize: '10px', color: '#888', fontWeight: 'bold', lineHeight: '1.5' }}>Gunakan form ini HANYA jika Anda lupa melakukan Check-In atau Check-Out di sistem. Admin akan memvalidasi data pengajuan ini.</p>
                </div>

                <form onSubmit={handleSubmitRequest} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  <div>
                    <label style={{ fontSize: '9px', color: '#555', fontWeight: '900', display: 'block', marginBottom: '6px', textTransform: 'uppercase' }}>Jenis Pengajuan</label>
                    <select 
                      value={requestForm.type} 
                      onChange={e => setRequestForm({...requestForm, type: e.target.value})}
                      style={{ width: '100%', padding: '15px', background: '#000', color: 'white', border: `1px solid #1a1a1a`, borderRadius: '12px', fontWeight: 'bold', outline: 'none', appearance: 'none', fontSize: '12px' }}
                    >
                      <option value="LUPA_CHECK_IN">Lupa Check-In (IN)</option>
                      <option value="LUPA_CHECK_OUT">Lupa Check-Out (OUT)</option>
                      <option value="SINGLE_PUNCH">Hanya Absen Sekali (Single Punch)</option>
                      {!hiddenMenus.includes("hr_off_day") && <option value="OFF_DAY">Pengajuan Libur (OFF-DAY)</option>}
                    </select>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '15px' }}>
                    <div>
                      <label style={{ fontSize: '9px', color: '#555', fontWeight: '900', display: 'block', marginBottom: '6px', textTransform: 'uppercase' }}>Tanggal Shift / Libur</label>
                      <input 
                        type="date" 
                        value={requestForm.date} 
                        onChange={e => setRequestForm({...requestForm, date: e.target.value})}
                        max={requestForm.type === 'OFF_DAY' ? undefined : getTodayStr()}
                        style={{ width: '100%', padding: '15px', background: '#000', color: 'white', border: `1px solid #1a1a1a`, borderRadius: '12px', fontWeight: 'bold', outline: 'none', fontSize: '12px', colorScheme: 'dark' }}
                      />
                    </div>
                    {requestForm.type !== 'OFF_DAY' && (
                      <div>
                        <label style={{ fontSize: '9px', color: '#555', fontWeight: '900', display: 'block', marginBottom: '6px', textTransform: 'uppercase' }}>Waktu Seharusnya</label>
                        <input 
                          type="time" 
                          value={requestForm.time} 
                          onChange={e => setRequestForm({...requestForm, time: e.target.value})}
                          style={{ width: '100%', padding: '15px', background: '#000', color: 'white', border: `1px solid #1a1a1a`, borderRadius: '12px', fontWeight: 'bold', outline: 'none', fontSize: '12px', colorScheme: 'dark' }}
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <label style={{ fontSize: '9px', color: '#555', fontWeight: '900', display: 'block', marginBottom: '6px', textTransform: 'uppercase' }}>Alasan / Keterangan</label>
                    <textarea 
                      value={requestForm.reason} 
                      onChange={e => setRequestForm({...requestForm, reason: e.target.value})}
                      placeholder="Contoh: Lupa bawa HP / Baterai habis saat mau pulang..."
                      rows={3}
                      style={{ width: '100%', padding: '15px', background: '#000', color: 'white', border: `1px solid #1a1a1a`, borderRadius: '12px', fontWeight: 'bold', outline: 'none', fontSize: '12px', resize: 'none' }}
                    />
                  </div>

                  <button 
                    type="submit" 
                    disabled={loadingEngine}
                    style={{ width: '100%', padding: '16px', background: pColor, color: 'black', border: 'none', borderRadius: '12px', fontWeight: '900', fontSize: '12px', cursor: 'pointer', display: 'flex', gap: '8px', alignItems: 'center', justifyContent: 'center', marginTop: '5px' }}
                  >
                    {loadingEngine ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />} 
                    KIRIM PENGAJUAN
                  </button>
                </form>
              </div>
            )}

          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 4: PROFIL SAYA (SELF-SERVICE) */}
        {/* ========================================================= */}
        {activeTab === 'PROFIL' && (
          <div className="tab-slide-in">
            <div style={{ background: cBg, borderRadius: '25px', padding: isMobile ? '20px' : '30px', border: '1px solid #1a1a1a', marginBottom: '15px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '25px' }}>
                <div style={{ position: 'relative' }}>
                  <img src={activeProfile?.profile_pic || 'https://via.placeholder.com/150'} style={{ width: 70, height: 70, borderRadius: '20px', border: `3px solid ${pColor}`, objectFit: 'cover' }} alt="Avatar" />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '20px', fontWeight: '900' }}>{activeProfile?.name}</h3>
                  <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#555', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px' }}>Kelola Profil & Portofolio</p>
                </div>
              </div>

              {profileSaveSuccess && (
                <div style={{ background: 'rgba(0,255,136,0.1)', border: '1px solid rgba(0,255,136,0.3)', borderRadius: '12px', padding: '12px 15px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <CheckCircle size={16} color="#00ff88" />
                  <span style={{ fontSize: '13px', color: '#00ff88', fontWeight: 'bold' }}>Profil berhasil disimpan & tersinkronisasi ke Admin!</span>
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                {[{ label: 'Instagram Username', key: 'ig_username', placeholder: '@namainstagram', icon: '📸' }, { label: 'TikTok Username', key: 'tiktok_username', placeholder: '@namatiktok', icon: '🎵' }, { label: 'Email Kontak', key: 'email', placeholder: 'email@example.com', type: 'email', icon: '📧' }].map(field => (
                  <div key={field.key}>
                    <label style={{ fontSize: '10px', color: '#555', fontWeight: '900', display: 'block', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '1px' }}>{field.icon} {field.label}</label>
                    <input
                      type={field.type || 'text'}
                      value={profileForm[field.key]}
                      onChange={e => setProfileForm({...profileForm, [field.key]: e.target.value})}
                      placeholder={field.placeholder}
                      style={{ width: '100%', padding: '14px', background: '#000', color: 'white', border: '1px solid #1a1a1a', borderRadius: '12px', fontWeight: 'bold', outline: 'none', fontSize: '14px', boxSizing: 'border-box' }}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* PORTFOLIO URLS */}
            <div style={{ background: cBg, borderRadius: '25px', padding: isMobile ? '20px' : '30px', border: '1px solid #1a1a1a', marginBottom: '15px' }}>
              <p style={{ margin: '0 0 15px', fontSize: '11px', color: pColor, fontWeight: '900', textTransform: 'uppercase', letterSpacing: '1px' }}>🔗 Media Portofolio (Zero-Egress URL)</p>
              <p style={{ margin: '0 0 15px', fontSize: '11px', color: '#555' }}>Paste URL (Instagram / TikTok / YouTube / Link Gambar)</p>
              <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
                <input
                  type="url"
                  value={newPortfolioUrl}
                  onChange={e => setNewPortfolioUrl(e.target.value)}
                  placeholder="https://www.instagram.com/p/..."
                  onKeyDown={e => { if (e.key === 'Enter' && newPortfolioUrl.trim()) { setProfileForm(prev => ({...prev, portfolio_media: [...prev.portfolio_media, newPortfolioUrl.trim()]})); setNewPortfolioUrl(''); } }}
                  style={{ flex: 1, padding: '13px', background: '#000', color: 'white', border: '1px solid #1a1a1a', borderRadius: '12px', fontWeight: 'bold', outline: 'none', fontSize: '13px' }}
                />
                <button onClick={() => { if (newPortfolioUrl.trim()) { setProfileForm(prev => ({...prev, portfolio_media: [...prev.portfolio_media, newPortfolioUrl.trim()]})); setNewPortfolioUrl(''); } }} style={{ background: pColor, color: 'black', border: 'none', padding: '13px 18px', borderRadius: '12px', fontWeight: '900', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
                  <Plus size={16} /> TAMBAH
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {profileForm.portfolio_media.map((url, idx) => (
                  <div key={idx} style={{ background: '#000', border: '1px solid #1a1a1a', borderRadius: '12px', padding: '12px 15px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Globe size={14} color={pColor} style={{ flexShrink: 0 }} />
                    <span style={{ flex: 1, fontSize: '12px', color: '#888', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{url}</span>
                    <a href={url} target="_blank" rel="noopener noreferrer" style={{ color: '#00ccff', flexShrink: 0 }}><ExternalLink size={14} /></a>
                    <button onClick={() => setProfileForm(prev => ({...prev, portfolio_media: prev.portfolio_media.filter((_, i) => i !== idx)}))} style={{ background: 'transparent', border: 'none', color: '#ff4444', cursor: 'pointer', flexShrink: 0, padding: '2px' }}><Trash2 size={14} /></button>
                  </div>
                ))}
                {profileForm.portfolio_media.length === 0 && <p style={{ color: '#333', fontSize: '12px', textAlign: 'center', padding: '20px 0' }}>Belum ada URL portofolio ditambahkan.</p>}
              </div>
            </div>

            <button
              disabled={isSavingProfile}
              onClick={handleSaveProfile}
              style={{ width: '100%', padding: '18px', background: isSavingProfile ? '#1a1a1a' : `linear-gradient(135deg, ${pColor}, #b8860b)`, color: 'black', border: 'none', borderRadius: '18px', fontWeight: '900', fontSize: '15px', cursor: isSavingProfile ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', transition: '0.3s', marginBottom: '30px', boxShadow: `0 10px 30px ${pColor}22` }}
            >
              {isSavingProfile ? <><Loader2 className="animate-spin" size={20} /> MENYIMPAN & SINKRONISASI...</> : <><CheckCircle size={20} /> SIMPAN PROFIL (SINKRON KE ADMIN)</>}
            </button>
          </div>
        )}

      </main>

      {/* ========================================================= */}
      {/* BOTTOM NAVIGATION (FIXED) */}
      {/* ========================================================= */}
      <nav style={{ position: 'fixed', bottom: 0, left: 0, right: 0, background: 'rgba(10,10,10,0.95)', backdropFilter: 'blur(20px)', borderTop: '1px solid #1a1a1a', padding: isMobile ? '12px 20px 20px' : '15px 25px 25px', display: 'flex', justifyContent: 'space-around', zIndex: 1000, maxWidth: '800px', margin: '0 auto' }}>
        {!hiddenMenus.includes("kapster_home") && (
          <button 
            onClick={() => handleOmniAction("kapster_home", () => setActiveTab('HOME'))}
            style={{ background: 'none', border: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', color: activeTab === 'HOME' ? pColor : '#555', cursor: 'pointer', transition: '0.3s', transform: activeTab === 'HOME' ? 'scale(1.1)' : 'scale(1)' }}
          >
            <Home size={isMobile ? 20 : 24} />
            <span style={{ fontSize: '8px', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Beranda</span>
          </button>
        )}
        
        {!hiddenMenus.includes("cust_booking") && (
          <button 
            onClick={() => handleOmniAction("cust_booking", () => setActiveTab('SCHEDULE'))}
            style={{ background: 'none', border: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', color: activeTab === 'SCHEDULE' ? pColor : '#555', cursor: 'pointer', transition: '0.3s', transform: activeTab === 'SCHEDULE' ? 'scale(1.1)' : 'scale(1)' }}
          >
            <div style={{ position: 'relative' }}>
              <Calendar size={isMobile ? 20 : 24} />
              {activeReservations.length > 0 && (
                <div style={{ position: 'absolute', top: -3, right: -5, width: 8, height: 8, background: '#ff4444', borderRadius: '50%', border: '2px solid #111' }}></div>
              )}
            </div>
            <span style={{ fontSize: '8px', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Jadwal</span>
          </button>
        )}
        
        {!hiddenMenus.includes("hr_attendance") && (
          <button 
            onClick={() => handleOmniAction("hr_attendance", () => setActiveTab('ATTENDANCE'))}
            style={{ background: 'none', border: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', color: activeTab === 'ATTENDANCE' ? pColor : '#555', cursor: 'pointer', transition: '0.3s', transform: activeTab === 'ATTENDANCE' ? 'scale(1.1)' : 'scale(1)' }}
          >
            <ClipboardList size={isMobile ? 20 : 24} />
            <span style={{ fontSize: '8px', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Absensi</span>
          </button>
        )}

        {!hiddenMenus.includes("kapster_profile") && (
          <button
            onClick={() => handleOmniAction("kapster_profile", () => setActiveTab('PROFIL'))}
            style={{ background: 'none', border: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', color: activeTab === 'PROFIL' ? pColor : '#555', cursor: 'pointer', transition: '0.3s', transform: activeTab === 'PROFIL' ? 'scale(1.1)' : 'scale(1)' }}
          >
            <User size={isMobile ? 20 : 24} />
            <span style={{ fontSize: '8px', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Profil</span>
          </button>
        )}
      </nav>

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

      </div>
    </>
  );
}