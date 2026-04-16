"use client";
import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
// SUNTIKAN AMAN: Menambahkan AlertTriangle untuk UI Suspend
import { ShoppingCart, X, Loader2, Music2, PlayCircle, MapPin, ArrowUpRight, Menu, CheckCircle, MessageCircle, Search, Globe, Scissors, AlertTriangle } from 'lucide-react';

const GLOBAL_LANGUAGES = [
  { code: 'id', name: 'Bahasa Indonesia' }, { code: 'en', name: 'English (US/UK)' },
  { code: 'zh-CN', name: 'Mandarin (Simplified)' }, { code: 'ja', name: 'Japanese (日本語)' },
  { code: 'ko', name: 'Korean (한국어)' }, { code: 'ar', name: 'Arabic (العربية)' },
  { code: 'es', name: 'Spanish (Español)' }, { code: 'fr', name: 'French (Français)' },
  { code: 'de', name: 'German (Deutsch)' }, { code: 'ru', name: 'Russian (Русский)' },
  { code: 'th', name: 'Thai (ไทย)' }, { code: 'vi', name: 'Vietnamese (Tiếng Việt)' }
];

export default function UltimateCustomerFix({ params }) {
  const [data, setData] = useState({ services: [], kapsters: [], products: [], collections: [], academy: [], settings: {}, wallet: {}, prefs: {} });

  const [showBooking, setShowBooking] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [showAcademyBooking, setShowAcademyBooking] = useState(false);
  const [showHamburgerMenu, setShowHamburgerMenu] = useState(false);

  const [showLangModal, setShowLangModal] = useState(false);
  const [searchLang, setSearchLang] = useState('');
  const [activeLang, setActiveLang] = useState('id');

  const [selected, setSelected] = useState(null);
  const [selectedProd, setSelectedProd] = useState(null);
  const [selectedCourse, setSelectedCourse] = useState(null);

  const [form, setForm] = useState({ name: '', wa: '', ig: '', time: '', date: '', method: '' });

  const [kapsterActiveBookings, setKapsterActiveBookings] = useState([]);
  const [bookedBlocks, setBookedBlocks] = useState([]);
  const [dynamicSlots, setDynamicSlots] = useState([]);

  const [proofUrl, setProofUrl] = useState(null);
  const [uploadingProof, setUploadingProof] = useState(false);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [isSplashLoading, setIsSplashLoading] = useState(true);
  const [successOrder, setSuccessOrder] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');

  const [calMonth, setCalMonth] = useState(new Date().getMonth());
  const [calYear, setCalYear] = useState(new Date().getFullYear());

  // ==========================================================
  // 🚀 STATE PENERIMA SINYAL SUPER ADMIN (KENDALI MUTLAK)
  // ==========================================================
  const [platformStatus, setPlatformStatus] = useState('ACTIVE');
  const [platformMsg, setPlatformMsg] = useState('');
  const [platformLottie, setPlatformLottie] = useState('');
  const [platformQr, setPlatformQr] = useState('');

  const safeArray = (val) => { if (!val) return []; if (typeof val === 'string') { try { return JSON.parse(val); } catch(e) { return []; } } return Array.isArray(val) ? val : []; };
  const safeObj = (val) => { if (!val) return {}; if (typeof val === 'string') { try { return JSON.parse(val); } catch(e) { return {}; } } return typeof val === 'object' ? val : {}; };
  const getTodayDateString = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  // ==============================================================================
  // HELPER 10000% AMAN MUTLAK: DETEKSI EVENT KHUSUS/OVERRIDE PER TANGGAL
  // ==============================================================================
  const getActiveSchedule = (dateStr) => {
    let openT = data.prefs?.open_time || '10:00';
    let closeT = data.prefs?.close_time || '22:00';

    const sources = [
       data.prefs?.special_days, 
       data.prefs?.special_events, data.prefs?.time_overrides, data.prefs?.override_hours, data.prefs?.overrides, data.prefs?.override_waktu,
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
    const addGoogleTranslate = () => {
      if (!document.getElementById('google-translate-script')) {
        const script = document.createElement('script');
        script.id = 'google-translate-script';
        script.src = '//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
        script.async = true;
        document.body.appendChild(script);
        window.googleTranslateElementInit = () => { new window.google.translate.TranslateElement({ pageLanguage: 'id', autoDisplay: false }, 'google_translate_element'); };
      }
    };
    addGoogleTranslate();
  }, []);

  const handleLanguageChange = (langCode) => {
    const selectField = document.querySelector('.goog-te-combo');
    if (selectField) { selectField.value = langCode; selectField.dispatchEvent(new Event('change')); setActiveLang(langCode); setShowLangModal(false); }
  };

  useEffect(() => {
    let isMounted = true;
    const fetchAllData = async () => {
      try {
        // ==============================================================================
        // 🚀 CHIP PENERIMA SUPER ADMIN (THE KILL SWITCH & ROUTE LOCK)
        // Diletakkan tepat di sini sesuai instruksi agar aman 1000%
        // ==============================================================================
        const { data: tenantRules } = await supabase.from('platform_tenants').select('*').eq('business_slug', params.slug).maybeSingle();
        if (tenantRules) {
           const lockedRoutes = typeof tenantRules.locked_routes === 'string' ? JSON.parse(tenantRules.locked_routes) : (tenantRules.locked_routes || []);
           
           // Jika status Suspend Total ATAU rute 'customer' spesifik dikunci Super Admin
           if (tenantRules.status === 'SUSPENDED' || tenantRules.status === 'MAINTENANCE' || lockedRoutes.includes('customer')) {
               setPlatformStatus(tenantRules.status);
               setPlatformMsg(tenantRules.suspend_message);
               setPlatformLottie(tenantRules.animation_url);
               setPlatformQr(tenantRules.billing_qr_url);
               setIsSplashLoading(false); // Matikan loading screen agar pesan error terlihat
               return; // STOP MUTLAK! Jangan render sisa data di bawahnya.
           }
        }

        const { data: k } = await supabase.from('kapsters').select('*').eq('business_slug', params.slug).order('created_at', { ascending: false });
        const { data: s } = await supabase.from('studio_services').select('*').eq('business_slug', params.slug).order('created_at', { ascending: false });
        const { data: p } = await supabase.from('products_store').select('*').eq('business_slug', params.slug).order('created_at', { ascending: false });
        const { data: col } = await supabase.from('studio_collections').select('*').eq('business_slug', params.slug).order('created_at', { ascending: false });
        const { data: aca } = await supabase.from('studio_academy').select('*').eq('business_slug', params.slug).order('created_at', { ascending: false });
        const { data: st } = await supabase.from('studio_settings').select('*').eq('business_slug', params.slug).maybeSingle();
        const { data: wl } = await supabase.from('studio_wallets').select('*').eq('business_slug', params.slug).maybeSingle();
        const { data: pr } = await supabase.from('studio_preferences').select('*').eq('business_slug', params.slug).maybeSingle();

        if (!isMounted) return;

        let prFallback = pr || {};
        let specialDaysClean = safeArray(prFallback.special_days);
        if (specialDaysClean.length === 0) {
           const alt1 = safeArray(prFallback.special_events);
           const alt2 = safeArray(prFallback.override_waktu);
           const alt3 = safeArray(prFallback.overrides);
           specialDaysClean = alt1.length > 0 ? alt1 : (alt2.length > 0 ? alt2 : alt3);
        }
        specialDaysClean = specialDaysClean.map(sd => ({
            id: sd.id || Date.now() + Math.random(),
            date: sd.date || sd.tanggal,
            open_time: (sd.open_time || sd.start_time || sd.jam_buka || sd.open || '10:00').replace('.', ':'),
            close_time: (sd.close_time || sd.end_time || sd.jam_tutup || sd.close || '22:00').replace('.', ':')
        }));

        setData({ 
          kapsters: (k || []).map(kap => ({ ...kap, portfolio_media: safeArray(kap.portfolio_media), off_days: safeArray(kap.off_days) })), 
          services: (s || []).map(svc => ({ ...svc, kapster_prices: safeObj(svc.kapster_prices), disabled_kapsters: safeArray(svc.disabled_kapsters) })), 
          products: p || [], collections: col || [], academy: aca || [], 
          settings: { ...st, branches: safeArray(st?.branches) } || {}, 
          wallet: wl || { bank_name: '', account_number: '', account_name: '', is_cash_active: true, is_qr_active: true }, 
          prefs: { ...prFallback, special_days: specialDaysClean }
        });

        // TIMING YANG PAS UNTUK MENYELESAIKAN ANIMASI SINEMATIK
        setTimeout(() => setIsSplashLoading(false), 3200);
      } catch (error) { setIsSplashLoading(false); }
    };
    fetchAllData();
    return () => { isMounted = false; };
  }, [params.slug]);

  // ==============================================================================
  // ENGINE WAKTU 1000% SEMPURNA: SINKRONISASI TANGGAL & HAPUS JAM SEBELUM BUKA
  // ==============================================================================
  useEffect(() => {
    const targetDate = form.date || getTodayDateString();
    const interval = parseInt(data.prefs?.booking_interval, 10) || 45;
    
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

  useEffect(() => {
    if(!form.date) return;

    const interval = parseInt(data.prefs?.booking_interval, 10) || 45;
    
    const { openT } = getActiveSchedule(form.date);
    const openParts = openT.split(':');
    let startMins = parseInt(openParts[0], 10) * 60 + parseInt(openParts[1] || 0, 10);

    const todayBooks = kapsterActiveBookings.filter(x => x.booking_date === form.date);

    const blocks = todayBooks.map(r => {
       const tStr = r.booking_time.substring(0,5);
       const [h, m] = tStr.split(':').map(Number);
       let bStart = (h * 60) + m;

       if (bStart < startMins && bStart <= 6 * 60) {
           bStart += 1440;
       }

       const bookedSvc = data.services.find(s => s.name === r.service_name);
       const duration = parseInt(bookedSvc?.duration_minutes, 10) || interval;
       return { start: bStart, end: bStart + duration };
    });
    setBookedBlocks(blocks);

  }, [form.date, kapsterActiveBookings, data.services, data.prefs, data.settings]);

  const formatWA = (num) => { if (!num) return ''; let clean = num.replace(/\D/g, ''); return clean.startsWith('0') ? '62' + clean.substring(1) : clean; };
  const getSocialUrl = (input, platform) => { if(!input) return ''; if(input.includes('http')) return input; return `https://${platform}.com/${input.replace('@', '')}`; };
  const handleOpenMaps = () => { const mapUrl = data.settings.address_detail; if (!mapUrl) return alert("Peta belum diset admin."); if (mapUrl.includes('http')) { window.open(mapUrl, '_blank'); } else { window.open(`https://maps.google.com/?q=${encodeURIComponent(mapUrl)}`, '_blank'); } };

  const handleProofUpload = async (e) => {
    const file = e.target.files[0]; if (!file) return; setUploadingProof(true);
    try {
      const cleanFileName = file.name.replace(/\s+/g, '_');
      const path = `proofs/${Date.now()}_${cleanFileName}`;
      await supabase.storage.from('portofolio').upload(path, file);
      const { data: url } = supabase.storage.from('portofolio').getPublicUrl(path);
      setProofUrl(url.publicUrl);
    } catch(err) { alert("Gagal upload gambar."); } finally { setUploadingProof(false); }
  };

  const executeOrder = async (orderType) => {
    if(!form.name || !form.wa) return alert("NAMA DAN WHATSAPP WAJIB DIISI!");
    if(!form.date && orderType !== 'academy') return alert("PILIH TANGGAL!");
    if(!form.time && orderType !== 'academy') return alert("PILIH WAKTU!");
    if(!form.method) return alert("PILIH METODE PEMBAYARAN!");
    if(form.method === 'QR ONLINE' && !proofUrl) return alert("HARAP UPLOAD BUKTI TRANSFER!");

    setIsProcessing(true); let waMsg = ""; let emailSubject = ""; let insertPayload = {}; let finalPrice = 0;

    const now = new Date();
    const invoiceId = `INV${now.getFullYear().toString().slice(-2)}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}-${String(now.getHours()).padStart(2,'0')}${String(now.getMinutes()).padStart(2,'0')}`;

    if (orderType === 'product') {
       finalPrice = selectedProd.price - ((selectedProd.price * (selectedProd.discount_pct || 0)) / 100);
       waMsg = `Halo Tim ${data.settings.studio_name} ✨\n\nSaya ingin mengonfirmasi pesanan produk eksklusif.\n\n📄 *No. Invoice:* ${invoiceId}\n👤 *Atas Nama:* ${form.name}\n🛍️ *Item:* ${selectedProd.name}\n💰 *Total Tagihan:* Rp ${finalPrice.toLocaleString()}\n📅 *Jadwal Pengambilan:* ${form.date} pukul ${form.time}\n💳 *Metode:* ${form.method}\n\n🔗 *Bukti Pembayaran:* ${proofUrl ? `\n${proofUrl}` : 'Bayar di lokasi'}\n\nTerima kasih!`;
       emailSubject = `[ORDER PRODUK] ${form.name} - ${invoiceId}`;
       insertPayload = { business_slug: params.slug, customer_name: form.name, customer_whatsapp: form.wa, service_name: `[PRODUK] ${selectedProd.name}`, booking_date: form.date, booking_time: form.time + ':00', payment_method: form.method, proof_url: proofUrl, total_price: finalPrice };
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

      const adminWa = formatWA(data.settings?.whatsapp_notif);
      setSuccessOrder({ msg: waMsg, adminWa }); 
      setShowBooking(false); 
      setSelectedProd(null); 
      setShowAcademyBooking(false); 
      setProofUrl(null);
    } catch (err) { alert("❌ GAGAL MEMBUAT BOOKING: " + err.message); } finally { setIsProcessing(false); }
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

    return <img src={url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="portfolio" />;
  };

  // ==============================================================================
  // 🚀 THE KILL SWITCH SCREEN (TAMPIL JIKA PARTNER DI-SUSPEND DARI SUPER ADMIN)
  // ==============================================================================
  if (platformStatus === 'SUSPENDED' || platformStatus === 'MAINTENANCE') {
      return (
         <div style={{ background: '#050505', height: '100dvh', width: '100vw', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '20px', textAlign: 'center', zIndex: 9999999, position: 'fixed', inset: 0 }}>
            {platformLottie ? (
               platformLottie.includes('.json') ? (
                  <iframe src={platformLottie.replace('.json', '')} style={{ width: '250px', height: '250px', border: 'none', marginBottom: '20px', pointerEvents: 'none' }}></iframe>
               ) : (
                  <img src={platformLottie} style={{ width: '150px', marginBottom: '20px', borderRadius: '15px' }} alt="Status" />
               )
            ) : (
               <AlertTriangle size={80} color="#ff4444" style={{ marginBottom: '20px' }} />
            )}
            
            <h1 style={{ color: '#ff4444', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '10px', fontSize: '24px', fontWeight: '900' }}>SYSTEM {platformStatus}</h1>
            
            <div style={{ background: '#111', padding: '20px', borderRadius: '15px', border: '1px solid #333', maxWidth: '400px', width: '100%', marginBottom: platformQr ? '20px' : '0' }}>
               <p style={{ color: 'white', fontSize: '14px', lineHeight: '1.6', margin: 0, whiteSpace: 'pre-line' }}>{platformMsg || 'Akses ditangguhkan. Harap hubungi pihak studio.'}</p>
            </div>

            {platformQr && (
               <div style={{ background: '#111', padding: '15px', borderRadius: '15px', border: '1px dashed #ff4444', maxWidth: '400px', width: '100%' }}>
                  <p style={{ color: '#ff8888', fontSize: '10px', fontWeight: 'bold', margin: '0 0 10px' }}>SCAN QR UNTUK BILLING / KONFIRMASI</p>
                  <img src={platformQr} style={{ width: '150px', borderRadius: '10px' }} alt="QR Billing" />
               </div>
            )}
         </div>
      );
  }

  return (
    <>
      <style>{`
        #google_translate_element { display: none !important; } 
        .goog-te-banner-frame { display: none !important; } 
        .goog-tooltip { display: none !important; } 
        body { top: 0px !important; min-height: 100vh; margin: 0; } 
        
        .lux-card { background: #0a0a0a; border-radius: 40px; border: 1px solid #111; max-width: 500px; margin: 0 auto; box-shadow: 0 20px 40px rgba(0,0,0,0.8); } 
        .input-lux { background: #000; border: 1px solid #1a1a1a; border-radius: 15px; padding: 15px; color: inherit; width: 100%; margin-bottom: 10px; outline: none; box-sizing: border-box; font-weight: bold; transition: 0.3s;} 
        .input-lux:focus { border-color: #FFD700; background: #050505;} 
        .btn-gold { background: #FFD700; color: black; border-radius: 60px; padding: 18px; font-weight: 900; border: none; width: 100%; cursor: pointer; transition: 0.3s; text-align: center; } 
        .btn-gold:active { transform: scale(0.98); } 
        .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.95); z-index: 10000; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(10px); padding: 20px; } 
        .no-scrollbar::-webkit-scrollbar { display: none; } 
        .gold { color: #FFD700; font-weight: 900; font-style: italic; text-transform: uppercase; }
        .pulse-logo { animation: pulse 2s infinite; object-fit: contain; }  
        @keyframes pulse { 0% { transform: scale(0.9); } 50% { transform: scale(1.1); filter: drop-shadow(0 0 20px #FFD700); } 100% { transform: scale(0.9); } }

        /* ========================================================= */
        /* 🚀 NEW CINEMATIC SPLASH SCREEN CSS (1000% VIDEO MATCH)    */
        /* ========================================================= */
        
        .splash-master-container {
            position: fixed; inset: 0; z-index: 999999;
            display: flex; flex-direction: column; justify-content: center; align-items: center;
            animation: slideUpExit 0.8s cubic-bezier(0.76, 0, 0.24, 1) forwards 2.8s;
        }
        @keyframes slideUpExit {
            0% { transform: translateY(0); opacity: 1; }
            100% { transform: translateY(-100vh); opacity: 0; visibility: hidden; }
        }

        .letter-anim {
            display: inline-block; opacity: 0; transform: translateY(20px);
            animation: popLetter 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
        }
        @keyframes popLetter {
            100% { opacity: 1; transform: translateY(0); }
        }

        .sub-text-anim {
            opacity: 0; letter-spacing: 5px;
            animation: fadeSubText 1s ease forwards 1.2s;
        }
        @keyframes fadeSubText {
            100% { opacity: 1; letter-spacing: 2px; }
        }

        .splash-logo-wipe {
            opacity: 0;
            animation: clipWipeReveal 1.2s cubic-bezier(0.25, 1, 0.5, 1) forwards 0.2s;
        }
        @keyframes clipWipeReveal {
            0% { clip-path: inset(0 100% 0 0); opacity: 0; transform: scale(0.95); filter: blur(5px); }
            50% { opacity: 1; filter: blur(0px); }
            100% { clip-path: inset(0 0 0 0); opacity: 1; transform: scale(1); filter: blur(0px); }
        }

        .splash-progress-track {
            width: 200px; height: 2px; background: rgba(128, 128, 128, 0.2);
            margin: 30px auto 0; overflow: hidden; opacity: 0; border-radius: 4px;
            animation: fadeInBar 0.5s forwards 1.5s;
        }
        .splash-progress-fill {
            height: 100%; width: 0%; border-radius: 4px;
            animation: loadBarFill 1.2s cubic-bezier(0.65, 0, 0.35, 1) forwards 1.6s;
        }
        @keyframes loadBarFill { 100% { width: 100%; } }
        @keyframes fadeInBar { to { opacity: 1; } }
      `}</style>
      
      <div id="google_translate_element" style={{display: 'none'}}></div>
      {data.prefs?.bg_image_url && ( <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundImage: `url('${data.prefs.bg_image_url}')`, backgroundSize: 'cover', backgroundPosition: 'center center', backgroundRepeat: 'no-repeat', zIndex: -1 }}></div> )}
      
      {/* ========================================================================= */}
      {/* 🎬 NEW CINEMATIC SPLASH SCREEN (TEXT LETTER-BY-LETTER OR LOGO)            */}
      {/* ========================================================================= */}
      {isSplashLoading && ( 
        <div className="splash-master-container" style={{ backgroundColor: data.prefs?.bg_color || '#050505' }}> 
           <div style={{ textAlign: 'center' }}>
               
               {data.prefs?.use_text_splash && data.prefs?.splash_text_logo ? (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                     <h1 style={{ 
                        margin: 0, fontSize: '48px', fontWeight: '900', color: data.prefs?.primary_color || '#FFD700',
                        textTransform: 'uppercase', display: 'flex', gap: '2px'
                     }}>
                        {data.prefs.splash_text_logo.split('').map((char, idx) => (
                           <span key={idx} className="letter-anim" style={{ animationDelay: `${0.1 * idx}s` }}>
                              {char === ' ' ? '\u00A0' : char}
                           </span>
                        ))}
                     </h1>
                     {data.prefs?.splash_sub_text && (
                        <p className="sub-text-anim" style={{ margin: '10px 0 0', fontSize: '12px', color: '#888', textTransform: 'uppercase' }}>
                           {data.prefs.splash_sub_text}
                        </p>
                     )}
                  </div>
               ) : (
                  data.prefs?.studio_logo_url && (
                     <img src={data.prefs.studio_logo_url} className="splash-logo-wipe" style={{ width: data.prefs.logo_size || '150px', objectFit: 'contain' }} alt="Studio Logo" />
                  )
               )}

               <div className="splash-progress-track">
                  <div className="splash-progress-fill" style={{ background: data.prefs?.primary_color || '#FFD700' }}></div>
               </div>
               
           </div>
        </div> 
      )}

      <div style={{ backgroundColor: data.prefs?.bg_image_url ? 'rgba(0,0,0,0.3)' : (data.prefs?.bg_color || '#050505'), color: data.prefs?.text_color || '#ffffff', minHeight: '100vh', fontFamily: 'sans-serif', paddingBottom: '0' }}>
        {data.prefs?.bg_sound_url && <audio id="bgMusic" src={data.prefs.bg_sound_url} loop />}

        <header style={{ padding: '15px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, zIndex: 50, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(15px)', borderBottom: '1px solid rgba(255,215,0,0.2)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
             {data.prefs?.animated_profile_url && <img src={data.prefs.animated_profile_url} style={{width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #FFD700'}} className="pulse-logo" alt="Profile" />}
             <div>
                <h1 style={{ fontWeight: '900', fontStyle: 'italic', fontSize: '18px', margin: 0, textTransform:'uppercase', cursor:'pointer' }} onClick={handleOpenMaps}>{data.settings?.studio_name || 'STUDIO'}</h1>
                <div onClick={() => setShowLangModal(true)} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: '#111', border: '1px solid #333', padding: '3px 8px', borderRadius: '10px', marginTop: '3px', cursor: 'pointer' }}>
                   <Globe size={10} color="#FFD700" /><span style={{ fontSize: '10px', color: '#FFD700', fontWeight: 'bold' }}>{GLOBAL_LANGUAGES.find(l => l.code === activeLang)?.name || 'Language'} ▼</span>
                </div>
             </div>
          </div>
          <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
             {data.prefs?.bg_sound_url && ( <button onClick={() => { const audio = document.getElementById('bgMusic'); if(audio.paused) { audio.play(); setAudioPlaying(true); } else { audio.pause(); setAudioPlaying(false); } }} style={{ background: 'none', border: 'none', color: '#FFD700', cursor: 'pointer' }}> {audioPlaying ? <Music2 size={20}/> : <PlayCircle size={20}/>} </button> )}
             <div style={{ position: 'relative', cursor: 'pointer' }} onClick={() => setShowCart(true)}>
                <ShoppingCart size={24} color="#FFD700" />
                {data.products.length > 0 && <span style={{ position: 'absolute', top: -5, right: -5, background: 'red', color: 'white', borderRadius: '50%', width: '15px', height: '15px', fontSize: '9px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>{data.products.length}</span>}
             </div>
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

        <div style={{ padding: '30px 20px', textAlign: 'center', marginTop: '10px' }}>
           <h2 style={{ color: '#FFD700', margin: 0, textTransform: 'uppercase', fontWeight: '900' }}>FIND YOUR STYLE</h2>
           <p style={{ margin: '5px 0 30px', color: '#888' }}>And join the culture.</p>
        </div>

        <div>
          {data.kapsters.map(k => (
            <div key={k.id} style={{ marginBottom: '60px' }}>
               <div style={{ padding: '0 25px', display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '20px' }}>
                  <a href={getSocialUrl(k.ig_username, 'instagram')} target="_blank" rel="noreferrer"><img src={k.profile_pic} style={{ width: 65, height: 65, borderRadius: '50%', border: '2px solid #333', objectFit:'cover' }} alt="kapster" /></a>
                  <div style={{flex:1}}>
                     <a href={getSocialUrl(k.tiktok_username || k.ig_username, 'tiktok')} target="_blank" rel="noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}><h2 style={{ margin: 0, fontSize: '24px', fontWeight: '900', fontStyle: 'italic', textTransform: 'uppercase' }}>{k.name}</h2></a>
                     <span style={{ background: k.is_available ? '#00ff88' : 'red', color: 'black', fontSize: '10px', padding: '3px 10px', borderRadius: '15px', fontWeight: 'bold' }}>{k.is_available ? 'AVAILABLE' : 'OFF DAY'}</span>
                  </div>
               </div>

               <div style={{ display: 'flex', overflowX: 'auto', gap: '15px', padding: '0 20px', scrollSnapType: 'x mandatory' }} className="no-scrollbar">
                {(k.portfolio_media || []).length > 0 ? (k.portfolio_media).map((m, idx) => (
                  <div key={idx} style={{ height: data.prefs?.video_height || '550px', flex: '0 0 85%', borderRadius: '30px', overflow: 'hidden', scrollSnapAlign: 'center', border: '1px solid #1a1a1a', background: '#111', boxShadow: '0 10px 20px rgba(0,0,0,0.5)' }}>
                     {renderExternalMedia(m)}
                  </div>
                )) : <div style={{ height: '300px', flex: '0 0 85%', borderRadius: '30px', background: '#111', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#444' }}>NO MEDIA</div>}
               </div>

               {data.services.length > 0 && (
                 <div style={{ padding: '25px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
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
                        <button key={s.id} onClick={() => handleSelectService(k, {...s, price: finalPrice})} disabled={!k.is_available} style={{ background: 'rgba(10,10,10,0.8)', border: '1px solid #222', color: 'inherit', padding: '20px', borderRadius: '30px', textAlign: 'center', cursor: k.is_available ? 'pointer' : 'not-allowed', opacity: k.is_available ? 1 : 0.4, backdropFilter: 'blur(10px)' }}>
                           <b style={{ fontSize: '11px', display: 'block', marginBottom: '8px', opacity: 0.8 }}>{s.name.toUpperCase()}</b>
                           <span style={{ color: '#FFD700', fontWeight: '900', fontSize: '14px' }}>Rp {finalPrice.toLocaleString()}</span>
                        </button>
                      );
                    })}
                 </div>
               )}
            </div>
          ))}
        </div>

        {data.products.length > 0 && (
          <div style={{ padding: '40px 20px', background: 'linear-gradient(to top, rgba(10,10,10,1), transparent)' }}>
             <h2 style={{ fontSize: '28px', margin: '0 0 5px', fontWeight: '900', color: '#FFD700', textTransform:'uppercase', textAlign:'center' }}>STUDIO STORE</h2>
             <p style={{ textAlign: 'center', color: '#888', fontSize: '12px', marginBottom: '30px' }}>Grab our exclusive products</p>
             <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '15px' }}>
                {data.products.map(p => {
                  const finalP = p.price - ((p.price * (p.discount_pct || 0)) / 100);
                  return (
                    <div key={p.id} style={{ background: '#111', borderRadius: '20px', overflow: 'hidden', border: '1px solid #333', position: 'relative', display: 'flex', flexDirection: 'column' }}>
                       {p.discount_pct > 0 && <span style={{ position: 'absolute', top: 10, left: 10, background: 'red', color: 'white', padding: '3px 8px', borderRadius: '10px', fontSize: '10px', fontWeight: 'bold', zIndex: 10 }}>-{p.discount_pct}%</span>}
                       <img src={p.image_url || 'https://via.placeholder.com/300'} style={{ width: '100%', height: '150px', objectFit: 'cover' }} alt={p.name} />
                       <div style={{ padding: '15px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                          <div>
                             <h3 style={{ margin: '0 0 5px', fontSize: '14px', fontWeight: '900', color: 'white' }}>{p.name}</h3>
                             {p.description && <p style={{ margin: '0 0 8px', fontSize: '10px', color: '#888', lineHeight: '1.4' }}>{p.description}</p>}
                          </div>
                          <div>
                             {p.discount_pct > 0 && <span style={{ textDecoration: 'line-through', color: '#555', fontSize: '10px', display: 'block' }}>Rp {p.price.toLocaleString()}</span>}
                             <span style={{ color: '#00ff88', fontSize: '16px', fontWeight: 'bold', display: 'block', marginBottom: '15px' }}>Rp {finalP.toLocaleString()}</span>
                             <button onClick={() => { setSelectedProd(p); setForm({ name: '', wa: '', time: '', date: '', method: '' }); setShowCart(false); }} style={{ width: '100%', background: '#FFD700', color: 'black', border: 'none', padding: '10px', borderRadius: '15px', fontWeight: 'bold', cursor: 'pointer', fontSize: '12px' }}>BUY NOW</button>
                          </div>
                       </div>
                    </div>
                  )
                })}
             </div>
          </div>
        )}

        {data.academy.length > 0 && (
           <div style={{ padding: '40px 20px', background: '#0a0a0a', borderTop: '1px solid #222', borderBottom: '1px solid #222' }}>
              <div style={{ textAlign: 'center', marginBottom: '30px' }}>
                 <h2 style={{ fontSize: '28px', margin: 0, fontWeight: '900', color: 'white', textTransform:'uppercase' }}>BECOME NEXT-GEN<br/><span style={{color: '#FFD700'}}>HAIR ARTIST</span></h2>
                 <p style={{ color: '#888', fontSize: '12px', marginTop: '10px' }}>Join {data.settings?.studio_name} Academy</p>
              </div>
              <div style={{ display: 'flex', gap: '20px', overflowX: 'auto', paddingBottom: '20px', scrollSnapType: 'x mandatory' }} className="no-scrollbar">
                 {data.academy.map(a => (
                    <div key={a.id} style={{ minWidth: '85%', background: '#111', borderRadius: '25px', overflow: 'hidden', scrollSnapAlign: 'center', border: '1px solid #333' }}>
                       <img src={a.image_url || 'https://via.placeholder.com/400x200'} style={{ width: '100%', height: '200px', objectFit: 'cover' }} alt="Course" />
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
           {data.prefs?.studio_logo_url && <img src={data.prefs.studio_logo_url} style={{ width: '100px', marginBottom: '20px' }} alt="Footer Logo" />}
           <h2 style={{ color: 'white', fontSize: '32px', margin: '0 0 10px', textTransform: 'uppercase', fontWeight: '900', letterSpacing: '2px' }}>{data.settings?.studio_name}</h2>
           
           {data.settings?.footer_desc && <p style={{ color: '#888', fontSize: '12px', fontStyle: 'italic', marginBottom: '40px', whiteSpace: 'pre-line' }}>{data.settings.footer_desc}</p>}
           
           {data.settings?.address_detail && ( <div style={{ marginBottom: '40px', color: '#ccc', fontSize: '12px', lineHeight: '1.6', maxWidth: '300px', margin: '0 auto 40px' }}>{data.settings.address_detail}</div> )}
           
           <div style={{ display: 'flex', justifyContent: 'center', gap: '30px', marginBottom: '50px', borderBottom: '1px solid #222', paddingBottom: '30px' }}>
              {data.settings?.ig_username && <a href={getSocialUrl(data.settings.ig_username, 'instagram')} target="_blank" style={{ color: 'white', textDecoration: 'none', fontSize: '14px', fontWeight: 'bold' }}>Instagram</a>}
              {data.settings?.tiktok_username && <a href={getSocialUrl(data.settings.tiktok_username, 'tiktok')} target="_blank" style={{ color: 'white', textDecoration: 'none', fontSize: '14px', fontWeight: 'bold' }}>Tiktok</a>}
           </div>
           
           <button onClick={handleOpenMaps} style={{ background: 'transparent', border: '1px solid #FFD700', color: '#FFD700', padding: '15px 30px', borderRadius: '30px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '10px' }}><MapPin size={16}/> Open in Maps ↗</button> 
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
                           <img src={p.image_url || 'https://via.placeholder.com/100'} style={{ width: '80px', height: '80px', borderRadius: '15px', objectFit: 'cover' }} alt={p.name} />
                           <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                              <h3 style={{ margin: '0 0 3px', fontSize: '14px', fontWeight: 'bold' }}>{p.name}</h3>
                              {p.description && <p style={{ margin: '0 0 5px', fontSize: '10px', color: '#888', lineHeight: '1.2' }}>{p.description}</p>}
                              {p.discount_pct > 0 && <span style={{ textDecoration: 'line-through', color: '#555', fontSize: '10px', display: 'block', marginBottom: '2px' }}>Rp {p.price.toLocaleString()}</span>}
                              <span style={{ color: '#00ff88', fontSize: '14px', fontWeight: 'bold', marginBottom: '10px', display: 'block' }}>Rp {finalP.toLocaleString()}</span>
                              <button onClick={() => { setSelectedProd(p); setForm({ name: '', wa: '', time: '', date: '', method: '' }); setShowCart(false); }} style={{ background: '#FFD700', color: 'black', border: 'none', padding: '8px', borderRadius: '10px', fontSize: '10px', fontWeight: 'bold', cursor: 'pointer' }}>BELI SEKARANG</button>
                           </div>
                        </div>
                      )
                    })}
                 </div>
               )}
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

               <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  {filteredCollections.map(c => {
                     const kap = data.kapsters.find(k => k.id === c.kapster_id);
                     return (
                       <div key={c.id} style={{ position: 'relative', borderRadius: '15px', overflow: 'hidden', height: '180px', background: '#111', border: '1px solid #222' }}>
                          <img src={c.image_url || 'https://via.placeholder.com/200'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt={c.title} />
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

        {/* CUSTOM CALENDAR MODAL DENGAN INTEGRASI OVERRIDE MUTLAK */}
        {showBooking && (
          <div className="modal-overlay">
            <div className="lux-card" style={{ width: '100%', borderRadius: '50px', padding: '30px', maxHeight: '90vh', overflowY: 'auto', background: '#050505', color: '#fff' }}>
               <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}><h2 className="gold" style={{ margin: 0 }}>RESERVE SESSION</h2><X style={{ cursor: 'pointer' }} onClick={() => setShowBooking(false)}/></div>
               <div style={{ background: '#000', padding: '15px', borderRadius: '20px', marginBottom: '20px', border: '1px solid #222' }}><b className="gold">{selected?.k?.name} • {selected?.s?.name}</b></div>
               <input className="input-lux" placeholder="NAMA LENGKAP" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
               <input className="input-lux" placeholder="WHATSAPP (08...)" value={form.wa} onChange={e => setForm({...form, wa: e.target.value})} />
               
               <p style={{ fontSize: '10px', color: '#FFD700', marginTop: '10px', fontWeight: 'bold' }}>PILIH TANGGAL (MINIMAL H-1):</p>
               <div style={{ background: '#111', padding: '15px', borderRadius: '20px', marginBottom: '20px', border: '1px solid #333' }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: '15px' }}>
                     <button onClick={() => { if(calMonth === 0) { setCalMonth(11); setCalYear(calYear - 1); } else { setCalMonth(calMonth - 1); } }} style={{background:'none', border:'none', color:'white', fontSize:'18px', cursor:'pointer'}}>{"<"}</button>
                     <b style={{fontSize:'14px'}}>{['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'][calMonth]} {calYear}</b>
                     <button onClick={() => { if(calMonth === 11) { setCalMonth(0); setCalYear(calYear + 1); } else { setCalMonth(calMonth + 1); } }} style={{background:'none', border:'none', color:'white', fontSize:'18px', cursor:'pointer'}}>{">"}</button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '5px' }}>
                     {['M','S','S','R','K','J','S'].map(d => <div key={d} style={{textAlign:'center', fontSize:'10px', color:'#888', marginBottom:'5px'}}>{d}</div>)}
                     {[...Array(new Date(calYear, calMonth, 1).getDay())].map((_, idx) => <div key={`b-${idx}`}/>)}
                     {[...Array(new Date(calYear, calMonth + 1, 0).getDate())].map((_, day) => {
                       const d = day + 1; 
                       const fullDateStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                       
                       const todayDate = new Date(); todayDate.setHours(0,0,0,0);
                       const cellDate = new Date(calYear, calMonth, d);
                       const isPastDate = cellDate <= todayDate; 

                       const isOff = (selected?.k?.off_days || []).includes(fullDateStr);
                       const isSelected = form.date === fullDateStr;

                       return (
                         <button key={d} disabled={isOff || isPastDate} onClick={() => setForm({...form, date: fullDateStr, time: ''})} 
                            style={{ 
                              background: isSelected ? '#FFD700' : isOff ? '#330000' : isPastDate ? '#111' : '#222', 
                              color: isSelected ? 'black' : isOff ? 'red' : isPastDate ? '#444' : 'white', 
                              border: isSelected ? '2px solid white' : 'none', 
                              borderRadius: '10px', padding: '10px 0', fontSize: '12px', fontWeight: 'bold', 
                              cursor: (isOff || isPastDate) ? 'not-allowed' : 'pointer' 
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
                   <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '20px' }}>
                      {dynamicSlots.map(t => {
                         const [slotH, slotM] = t.split(':').map(Number);
                         let slotStartMins = (slotH * 60) + slotM;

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
                         
                         const isDisabled = isBooked || isBreak;
                         const isSelected = form.time === t;

                         return (
                           <button key={t} disabled={isDisabled} onClick={() => setForm({...form, time: t})} 
                              style={{ background: isSelected ? '#FFD700' : isBreak ? '#330000' : isBooked ? '#ff1a1a' : '#111', color: isSelected ? 'black' : isBreak ? '#ff4444' : isBooked ? 'white' : 'white', border: isBreak ? '1px solid #ff4444' : isBooked ? '1px solid #ff1a1a' : '1px solid #222', padding: '10px', borderRadius: '15px', fontSize: '12px', fontWeight: 'bold', cursor: isDisabled ? 'not-allowed' : 'pointer', opacity: isDisabled ? 0.7 : 1 }}>
                              {isBreak ? 'BREAK' : isBooked ? 'BOOKED' : t}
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
                          <img src={data.wallet.qr_url} style={{ width: '200px', borderRadius: '20px', margin: '10px 0' }} />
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
               <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}><h2 className="gold" style={{ margin: 0 }}>CHECKOUT STORE</h2><X style={{ cursor: 'pointer' }} onClick={() => setSelectedProd(null)}/></div>
               <div style={{ background: '#000', padding: '15px', borderRadius: '20px', marginBottom: '20px', border: '1px solid #222' }}><b className="gold">{selectedProd.name}</b></div>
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
                    <div style={{background: '#111', padding: '10px', borderRadius: '15px', margin: '10px 0'}}><h2 style={{color:'#00ff88', margin:'5px 0', fontSize:'24px'}}>Rp {(selectedProd.price - ((selectedProd.price * (selectedProd.discount_pct || 0)) / 100)).toLocaleString()}</h2></div>
                    
                    {data.wallet?.qr_url && (
                       <>
                          <img src={data.wallet.qr_url} style={{ width: '200px', borderRadius: '20px', margin: '10px 0' }} />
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
                          <img src={data.wallet.qr_url} style={{ width: '200px', borderRadius: '20px', margin: '10px 0' }} />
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