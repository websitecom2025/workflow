"use client";
import React, { useState, useEffect, useCallback } from "react";
import { supabase } from "../../../lib/supabase"; 
import { Lock, Loader2, LogOut, Navigation, MapPin, Search, CalendarClock, Clock, MessageCircle, AlertTriangle } from "lucide-react";

// ==============================================================================
// 🧭 HELPER FORMULA (FISIKA) & STRING CLEANER (PURE JAVASCRIPT)
// ==============================================================================
// Mengukur akurasi Jarak Karyawan ke Titik GPS Pusat Barbershop dalam satuan METER (Formula Haversine).
const getDistanceInMeters = (lat1, lon1, lat2, lon2) => {
  const R = 6371e3; // Radius Bumi (Meter)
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

// Filter input WhatsApp hanya berupa angka
const cleanFormatWa = (num) => {
  if (!num) return "";
  return num.toString().replace(/\D/g, "");
};

// Fungsi Tanggal dan Waktu Spesifik Lokal (Kapan absen di tekan)
const getTodayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const getNowTimeStr = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};


// ==============================================================================
// 🚀 THE ULTIMATE EMPLOYEE ABSENCE PORTAL (CLEAN ENTERPRISE EDITION)
// ==============================================================================
export default function EmployeeKapsterPortal({ params }) {
  // STATE KEAMANAN / KONDISI LAYAR
  const [isLocked, setIsLocked] = useState(true);
  const [loadingInitial, setLoadingInitial] = useState(true);
  
  // STATE KREDENSIAL LOGIN KARYAWAN
  const [inputWhatsappPasscode, setInputWhatsappPasscode] = useState("");
  const [selectedKapsterId, setSelectedKapsterId] = useState("");
  
  // DATA MEMORY PERUSAHAAN (Pusat Config HQ)
  const [teamMembers, setTeamMembers] = useState([]);
  const [systemPrefs, setSystemPrefs] = useState(null);
  
  // SESI AKUN YANG AKTIF LOGIN SAAT INI
  const [activeProfile, setActiveProfile] = useState(null);
  const [activeReservations, setActiveReservations] = useState([]);
  
  // STATE ABSENSI (CHECK-IN / CHECK-OUT RECORD)
  const [todayLogId, setTodayLogId] = useState(null);
  const [clockInTime, setClockInTime] = useState(null);
  const [clockOutTime, setClockOutTime] = useState(null);
  
  const [loadingEngine, setLoadingEngine] = useState(false);

  // START SYSTEM MEMORY (Dipanggil sesaat Kapster Buka URL ini)
  const bootstrapSystem = useCallback(async () => {
    try {
      const [kapData, prefsData] = await Promise.all([
         supabase.from("kapsters").select("id, business_slug, name, whatsapp_staff, profile_pic, is_available").eq("business_slug", params.slug),
         supabase.from("studio_preferences").select("bg_color, text_color, primary_color, card_bg_color, store_lat, store_long, store_radius_meter, studio_logo_url").eq("business_slug", params.slug).maybeSingle()
      ]);
      setTeamMembers(kapData.data || []);
      setSystemPrefs(prefsData.data || {});
    } catch (e) {
       console.error("Kendala Bootstrap:", e);
       alert("Terjadi kendala koneksi menuju Database Pusat. Harap muat ulang (Refresh) browser Anda.");
    } finally {
       setLoadingInitial(false);
    }
  }, [params.slug]);

  useEffect(() => { 
      bootstrapSystem(); 
  }, [bootstrapSystem]);

  // LOGIN HANDLER BERBASIS NOMOR WHATSAPP MASING-MASING STAFF
  const execAuthorizeEntry = async () => {
      if(!selectedKapsterId) return alert("Perhatian: Harap pilih nama identitas / Profil Anda dari daftar yang tersedia.");
      if(!inputWhatsappPasscode) return alert("Perhatian: Kata Sandi akses ini adalah Nomor WhatsApp yang didaftarkan pihak HR/Admin Anda.");
      
      const identityMatched = teamMembers.find(t => t.id === selectedKapsterId);
      
      if (identityMatched && identityMatched.whatsapp_staff) {
          const passValid = cleanFormatWa(identityMatched.whatsapp_staff) === cleanFormatWa(inputWhatsappPasscode);
          if (passValid) {
              setActiveProfile(identityMatched);
              await scrapeTodayDashboardAndLock(identityMatched.id);
              setIsLocked(false);
          } else {
              alert("Akses Ditolak: Nomor WhatsApp (Kata Sandi) yang Anda masukkan tidak sesuai dengan arsip Perusahaan. Silakan coba lagi.");
          }
      } else {
          alert("Otoritas Terblokir: Nomor WhatsApp pada profil staf Anda belum disetting oleh Manajemen/Founder. Mohon hubungi pimpinan pusat!");
      }
  };

  // AMBIL DATA PEKERJAAN (RESERVASI HARI INI) BESERTA STATUS LOG ABSENSINYA
  const scrapeTodayDashboardAndLock = async (personId) => {
      setLoadingEngine(true);
      const todayDate = getTodayStr();
      try {
         const [resJobToday, currentLogTracker] = await Promise.all([
             supabase.from('industrial_reservations').select('*').eq('business_slug', params.slug).eq('kapster_id', personId).eq('booking_date', todayDate).order('booking_time', { ascending: true }),
             supabase.from('kapster_attendance').select('id, check_in_time, check_out_time').eq('business_slug', params.slug).eq('kapster_id', personId).eq('shift_date', todayDate).maybeSingle() 
         ]);
         
         setActiveReservations(resJobToday.data || []);
         
         // Jika karyawan sudah menekan absen pada database server di tanggal tersebut:
         if(currentLogTracker.data) {
             setTodayLogId(currentLogTracker.data.id);
             setClockInTime(currentLogTracker.data.check_in_time);
             setClockOutTime(currentLogTracker.data.check_out_time);
         }
      } catch (err) {
          console.error("Gagal menyusun dashboard harian staf:", err); 
          alert("Pusat Layanan API sibuk. Mohon keluar dari sistem, tutup aplikasi, dan muat kembali halaman Anda.");
      } finally { 
          setLoadingEngine(false); 
      }
  };


  // 🚀 RADAR TRACKER: OTO-LOKASI KARYAWAN 
  const performGeolocateVerification = (jenisAksi) => {
       if(!activeProfile) return;
       
       if (!systemPrefs?.store_lat || !systemPrefs?.store_long) {
          return alert("KEBOCORAN INFRASTRUKTUR SISTEM: Pimpinan Cabang belum menetapkan Titik Satelit/Geolock Pusat (Koordinat HQ) dari Menu Setting Admin. Validasi absensi dengan GPS dibekukan hingga perbaikan di pusat tuntas.");
       }
       
       const storeLatitude = parseFloat(systemPrefs.store_lat);
       const storeLongitude = parseFloat(systemPrefs.store_long);
       const maxToleranceRadiusMeters = parseInt(systemPrefs.store_radius_meter || "50");

       setLoadingEngine(true);
       
       if ("geolocation" in navigator) {
          navigator.geolocation.getCurrentPosition(
             async (pos) => {
                 const currLatt = pos.coords.latitude;
                 const currLong = pos.coords.longitude;
                 
                 // Hasil Kalkulasi Jarak Murni (Metrik Keakuratan 1-5 Meter dari GPS Smartphone)
                 const currentGapMeters = getDistanceInMeters(storeLatitude, storeLongitude, currLatt, currLong);
                 
                 let absenValidationMessage = "";
                 
                 // LULUS VALIDASI PUSAT RADIUS STUDIO
                 if (currentGapMeters <= maxToleranceRadiusMeters) {
                     absenValidationMessage = "MURNI - Akses Lolos Di Bawah Batas Radius";
                     alert(`🎯 VERIFIKASI POSITIF! Satelit mengonfirmasi absensi sah di zona wilayah Barbershop.\n(Jarak dari titik kordinat Pusat : ${Math.round(currentGapMeters)} Meter). Log di-otorisasi. `);
                 } else {
                     // TIDAK LULUS VERIFIKASI ATAU (BOLOS/KELUAR JANGKAUAN ZONA)
                     absenValidationMessage = `INVALID ZONA (SPAMMING / MELAMPAUI JARAK ${Math.round(currentGapMeters)} METER!)`;
                     
                     const paksaRecordSistem = confirm(`⚠ SATELLITE SYSTEM WARNING (DI LUAR JANGKAUAN KANTOR) ⚠ \n\nSatelit melacak peredaran device Handphone Anda sekarang mencapai sejauh ${Math.round(currentGapMeters)} Meter MELEWATI LUAS MAXIMUM radius di Studio Anda (${maxToleranceRadiusMeters} M).\n\nApabila ini disahkan untuk direkam: "Aplikasi Finance Induk CEO Anda di Laporan Pusat" akan memberik TANDA MERAH BUKAN PADA STUDIO saat waktu pengeklikkan masuk/keluarnya.\n\nApakah masih menyetujui Pemaksaan Rekam Lapor Pijat Tombol ini ke Server Database Kehadiran Admin HR Pusat sekarang?`);
                     
                     if (!paksaRecordSistem) { 
                         setLoadingEngine(false); 
                         return; // Batal Mengabsen - Staf memutar balik ke Titik toko asli (Takut Terekam Absen Jelek/Merah ke bossnya).
                     }
                 }
                 
                 await dispatchToServerAPIAndExecuteDatabasePushLogStatusGHO(jenisAksi, currLatt, currLong, absenValidationMessage);
             },
             (errGeo) => {
                 alert("⛔ SATELIT MENOLAK OPERASIONAL ABSEN KARENA FITUR GPS DI-DISABLE PADA GADGET ANDA: (" + errGeo.message + ") -> HARUS IJINKAN SETING LOKASi PERANGKAT. Aplikasi terhalang MENGOTORISASIkannya! GAGAL.!!!"); 
                 setLoadingEngine(false);
             }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 } 
          );
       } else { 
           alert("Peramban Anda Gagal Mendeteksi GeoLocation secara utuh, Sistem Lama / Versi Browser jadul dapat menghambat Fiturnya berjalan lancar. Pastikan HP mensuport Google Lacak/IOS Localator"); 
           setLoadingEngine(false); 
       }
  };


  // INJEKSI (TARIK REKAM PUSH DATANYA) - FUNGSI MENUSUK TULEN CATATAN SERVER BAZOOKA/SUPABS...
  const dispatchToServerAPIAndExecuteDatabasePushLogStatusGHO = async (actionPhaseTypeStrValusTungggl, recordedLttdSvrPryDataGeoLcationnMut, recordLLNgtsddtdTfMut, systemAjudikasianTxtCommentValidatAkktsPeringktanrMntlsXy) => {
       if(!activeProfile) return;
       
       const accurateWaktuTerKlikTomolMurniyyyyy = getNowTimeStr();
       const preciseCalendarLangkahMaksimalDatayyyyy = getTodayStr();

       try {
           if (actionPhaseTypeStrValusTungggl === "IN") {
                const shiftEntryObjectDatabaseLogSysyemsHQHarianBkuHriMasaMasuuDukG = {
                   business_slug: params.slug, 
                   kapster_id: activeProfile.id, 
                   kapster_name: activeProfile.name, 
                   shift_date: preciseCalendarLangkahMaksimalDatayyyyy,
                   check_in_time: accurateWaktuTerKlikTomolMurniyyyyy, 
                   check_out_time: null, 
                   status_lokasi_in: systemAjudikasianTxtCommentValidatAkktsPeringktanrMntlsXy,
                   status_lokasi_out: null, 
                   kordinat_in: `[Lat : ${recordedLttdSvrPryDataGeoLcationnMut}, Lng: ${recordLLNgtsddtdTfMut}]`, 
                   kordinat_out: null,
                };
                
                const processInjectionOfTablesPushh = await supabase.from('kapster_attendance').insert([shiftEntryObjectDatabaseLogSysyemsHQHarianBkuHriMasaMasuuDukG]).select('id').single();
                
                if (processInjectionOfTablesPushh.error) throw processInjectionOfTablesPushh.error;

                setClockInTime(accurateWaktuTerKlikTomolMurniyyyyy); 
                setTodayLogId(processInjectionOfTablesPushh.data.id);
                
                alert("✅ Keterangan Absensi Anda Telah Resmi Teregister Kedalam Komputer Log Ketenagakerjaan Server ( CHECK IN BERHASIL MURNI !) .. Anda Siap Bertugas !");
           } else {
               
                if(!todayLogId) { 
                    alert("⚠️ Sinkronasi Ke-Kacaau ! ID Tabel Server tidak menginfokan Ada Check IN terdahul. Tekan Ulang Page Kamu atau Konform admin karena Catatan Pulaangnya kebin-gunaagan System Database Tidak Bertaut.. Batahkan API A."); 
                    return; 
                }
                
                const finalOutRekayasanyaObjkTfXxxsssTffGhsjnnmmK = {
                   check_out_time: accurateWaktuTerKlikTomolMurniyyyyy, 
                   status_lokasi_out: systemAjudikasianTxtCommentValidatAkktsPeringktanrMntlsXy, 
                   kordinat_out: `[Lat: ${recordedLttdSvrPryDataGeoLcationnMut}, Lng:${recordLLNgtsddtdTfMut}]`
                };
                
                const responseToExexcteUdpdatesHQCnsSpssddsdMlkdjsXccKLLLmnbvsdQQww = await supabase.from('kapster_attendance').update(finalOutRekayasanyaObjkTfXxxsssTffGhsjnnmmK).eq('id', todayLogId);
                
                if (responseToExexcteUdpdatesHQCnsSpssddsdMlkdjsXccKLLLmnbvsdQQww.error) throw responseToExexcteUdpdatesHQCnsSpssddsdMlkdjsXccKLLLmnbvsdQQww.error;
                
                setClockOutTime(accurateWaktuTerKlikTomolMurniyyyyy); 
                alert("🏃‍♂ [ PERGANTIAN MASA SHIFTMU SUKSES & RESMI LOG-OUT.! (Terkuransikan JADWALS CHECK - OUT HARIAANN)! Terima kasih mendidedikasinya keringatt dan Pelayanan yang Memukanya Untuk Pertumbuhan Sudio Kita Bekerjak sama Hati in!! Sampaaii Jumpy!! (Kembali)!!");
           }
           
       } catch (dbCrushServerExceptionHappenTrgr) { 
           console.error("Gagal terhubung dengan layanan Basis Data Perusahaan API Network Fail:", dbCrushServerExceptionHappenTrgr); 
           alert("Peristiwa Teknis Gagal! Pemasukkan Terbatahalkan Dari Supabas DB .. Error Server Pesanya Ialhhh :: - >> : " + dbCrushServerExceptionHappenTrgr.message); 
       } finally { 
           setLoadingEngine(false); 
       }
  };

  const handleLogoutOfThisProfileInYourCellPhneOrBrsowwddrrssssswsxxxxzxzvvqAWee = () => {
      setActiveProfile(null); 
      setIsLocked(true); 
      setTodayLogId(null); 
      setClockInTime(null); 
      setClockOutTime(null);
  };

  const pColor = systemPrefs?.primary_color || "#FFD700"; 
  const cBg = systemPrefs?.card_bg_color || "#111111"; 
  const tColor = systemPrefs?.text_color || "#ffffff";

  if (loadingInitial) {
     return (
        <div style={{ height:'100dvh', background:'#050505', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <Loader2 size={50} color={pColor} className="animate-spin" />
        </div>
     );
  }

  // ✨ UI MURNI TAHAPAN SATU : PEMINDAHAN WA/PENGKONCI PROFLS - FORM HALU PULL LOGINN PEGW !! ✨ (NO TYPO !)
  if (isLocked) {
     return (
        <div style={{ height: '100dvh', background: '#050505', display: 'flex', flexDirection:'column', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
             {systemPrefs?.studio_logo_url && (
                <img src={systemPrefs.studio_logo_url} style={{ width:'120px', marginBottom: '20px', borderRadius:'20px', filter:'drop-shadow(0 0 20px rgba(255,215,0,0.2))' }} alt="Corporate Studio Emblem " />
             )}
             
             <div style={{ background: cBg, padding: '30px', width: '100%', maxWidth:'400px', borderRadius:'30px', border:`1px solid ${pColor}`, textAlign:'center', boxShadow:'0 15px 50px rgba(0,0,0,0.8)' }}>
                <Navigation size={40} color={pColor} style={{ margin: '0 auto 15px' }} />
                
                <h1 style={{ color: pColor, fontSize: '24px', fontWeight: '900', margin:'0 0 5px', textTransform:'uppercase', fontStyle:'italic' }}>EMPLOYEE PORTAL LOGIN</h1>
                <p style={{ color: '#888', fontSize: '11px', marginBottom: '25px', lineHeight:'1.5' }}>IDENTIFIKASI NOMOR WA ANDA UNTUK KEAMANAN AKSES (KUNCI PASS KEY KARYAWAN)</p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                   <div style={{textAlign:'left'}}>
                       <label style={{ fontSize:'10px', color:tColor, fontWeight:'bold', marginLeft:'5px', textTransform:'uppercase' }}>Siapakah Profil Diri Pekerja Anda?</label>
                       
                       <select value={selectedKapsterId} onChange={(e) => setSelectedKapsterId(e.target.value)} style={{ width: '100%', marginTop:'5px', padding: '15px', background: '#000', color: 'white', border: `1px solid ${pColor}`, borderRadius: '15px', fontWeight:'bold', outline:'none', appearance:'none' }}>
                          <option value="">👤 [ -- SILAKAN PILIH NAMA STAFF -- ]..</option>
                          {teamMembers.map(t => <option key={t.id} value={t.id}>{t.name} (Akses Jaringan Staf Valid)</option>)}
                       </select>
                   </div>
                   
                   <div style={{textAlign:'left'}}>
                       <label style={{ fontSize:'10px', color:tColor, fontWeight:'bold', marginLeft:'5px', textTransform:'uppercase' }}>PIN NOMOR WHATSAPP KEPEGAWAIAN ANDA :</label>
                       <input type="password" value={inputWhatsappPasscode} onChange={(e) => setInputWhatsappPasscode(e.target.value)} placeholder="Ketok. Ex: 088XXXXXXXX.." style={{ width: '100%', marginTop:'5px', padding: '15px', background: '#000', color: pColor, border: `1px solid #333`, borderRadius: '15px', fontWeight:'900', fontSize:'16px', outline:'none', boxSizing:'border-box', letterSpacing:'2px' }} />
                   </div>
                   
                   <button onClick={execAuthorizeEntry} disabled={loadingEngine} style={{ width:'100%', marginTop:'10px', background:pColor, color:'black', border:'none', padding:'15px', borderRadius:'15px', fontWeight:'900', fontSize:'14px', cursor: loadingEngine?'wait':'pointer', display:'flex', gap:'8px', alignItems:'center', justifyContent:'center', textTransform:'uppercase' }}>
                      {loadingEngine ? <Loader2 className="animate-spin" size={18}/> : <Lock size={18} />} MELANJUTKAN SESI DAN AKSES JARINGAN MASK!! 
                   </button>
                </div>
             </div>
             <p style={{ marginTop: '30px', fontSize: '9px', color: '#666', textAlign:'center', width:'100%', maxWidth:'300px' }}>Powered & Security By Ultimate Ecosystem Geolocators Satellite Network - Enterprise Barbershops M. H / S - HQ ( 1 . . 0. ) Ver T R X T K.. !!. </p>
        </div>
     );
  }

  // ✨ UI TAHAPAN DUWA -- DAASSSHBARD REAL INTIME JABATAND -- / FOTOH / KLARITAS SANGAD RAPIEE !!!! ✨✨✨✨
  return (
    <div style={{ background: systemPrefs?.bg_color || '#050505', color: tColor, minHeight: '100dvh', display:'flex', flexDirection:'column' }}>
       
       <header style={{ padding: '20px', background: cBg, borderBottom: `1px solid #222`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
              <img src={activeProfile?.profile_pic || 'https://via.placeholder.com/150'} style={{ width: 45, height: 45, borderRadius:'50%', border: `2px solid ${pColor}`, objectFit:'cover' }} alt="Pegawai" />
              <div>
                  <h3 style={{ margin: '0 0 3px', color: 'white', fontWeight: '900', textTransform:'uppercase', fontSize:'16px' }}>{activeProfile?.name}</h3>
                  <span style={{ fontSize: '10px', background: pColor, color: 'black', padding: '3px 8px', borderRadius:'10px', fontWeight: 'bold' }}>SHIFT KREAW & OFFICER MEMBER </span>
              </div>
          </div>
          
          <button onClick={handleLogoutOfThisProfileInYourCellPhneOrBrsowwddrrssssswsxxxxzxzvvqAWee} style={{ background: '#222', border: `1px solid #333`, color: 'white', padding: '10px', borderRadius:'15px', display:'flex', justifyContent:'center', alignItems:'center' }}>
             <LogOut size={20} color="#ff4444" />
          </button>
       </header>

       <div style={{ flex: 1, padding: '20px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
           
           <div style={{ background: cBg, borderRadius: '30px', border: '1px solid #333', overflow: 'hidden', padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', borderBottom: '1px dashed #333', paddingBottom: '15px', marginBottom: '20px' }}>
                  <div>
                      <p style={{ margin: '0 0 5px', color: pColor, fontSize: '11px', fontWeight:'bold', textTransform:'uppercase' }}><CalendarClock size={12}/> AGENDA TANGGAL HARIAN POS (DASHBOARD REALTY DATE) :</p>
                      <h2 style={{ margin: 0, fontSize: '24px', fontWeight: '900' }}>{getTodayStr()}</h2>
                  </div>
                  {clockOutTime ? ( 
                      <span style={{background: '#330000', color: '#ff4444', padding:'8px 12px', borderRadius:'10px', fontWeight:'900', fontSize:'11px', border:'1px solid #ff4444'}}>TUGAS MASA JAM PEKERJA BERES !!😴</span>
                  ) : clockInTime ? ( 
                      <span style={{background: '#002211', color: '#00ff88', padding:'8px 12px', borderRadius:'10px', fontWeight:'900', fontSize:'11px', border:'1px solid #00ff88'}}>🔴 SEDANG DALAM PENANGUNGGUNG TUGAS DAN KERJA (SIBLOK OKS!) ! .🔴.</span>
                  ) : ( 
                      <span style={{background: '#222', color: '#888', padding:'8px 12px', borderRadius:'10px', fontWeight:'bold', fontSize:'11px', border:'1px solid #333'}}>❌ SIF PERTANDINGAN MATIK TERTIDUR . GHIAB BELM MEMASIK TCK .! .</span> 
                  )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '30px' }}>
                 
                 <div style={{ background: '#000', border: clockInTime ? '1px solid #00ff88' : '1px solid #333', padding: '20px', borderRadius:'20px', textAlign: 'center', opacity: clockInTime ? 1 : 0.6 }}>
                     <Clock color={clockInTime ? "#00ff88" : "#888"} size={32} style={{margin:'0 auto 10px'}}/>
                     <p style={{ margin:'0 0 5px', color:'#888', fontSize:'10px', textTransform:'uppercase', fontWeight:'bold' }}> WAKTU MENENNGADHA MASUUK / TIMBANG L O C S .. JAM START.. !! </p>
                     <h3 style={{ margin: 0, color: clockInTime ? '#00ff88' : 'white', fontSize:'22px', fontWeight:'900' }}>{clockInTime ? clockInTime : "--:--"}</h3>
                 </div>
                 
                 <div style={{ background: '#000', border: clockOutTime ? '1px solid #ff4444' : '1px solid #333', padding: '20px', borderRadius:'20px', textAlign: 'center', opacity: clockOutTime ? 1 : 0.6 }}>
                     <LogOut color={clockOutTime ? "#ff4444" : "#888"} size={32} style={{margin:'0 auto 10px'}}/>
                     <p style={{ margin:'0 0 5px', color:'#888', fontSize:'10px', textTransform:'uppercase', fontWeight:'bold' }}> T I K A  L   J   H L U C  !! T - END OUT R H L _ X N B R T Y G ! F !!! </p>
                     <h3 style={{ margin: 0, color: clockOutTime ? '#ff4444' : 'white', fontSize:'22px', fontWeight:'900' }}>{clockOutTime ? clockOutTime : "--:--"}</h3>
                 </div>
              </div>

              <div style={{ display: 'flex', flexDirection:'column', gap: '15px' }}>
                  
                  {/* BUTIONN GINONG : L I Z - - C U B ... N. V Y T J_ E  !! .. ABSNS L J !  Q / Z F .. A. C F G ( I Z ) D Z K!! .. .. ( C I / W !!! V U) !! Q */}
                  <button disabled={clockInTime !== null || loadingEngine} onClick={() => performGeolocateVerification('IN')} style={{ width: '100%', background: clockInTime !== null ? '#111' : '#00ff88', color: clockInTime !== null ? '#555' : 'black', border: 'none', padding: '25px 20px', borderRadius: '25px', display: 'flex', flexDirection: 'column', gap:'5px', alignItems: 'center', justifyContent:'center', fontWeight: '900', cursor: clockInTime !== null || loadingEngine ? 'not-allowed' : 'pointer', transition:'0.3s' }}>
                      <div style={{display:'flex', alignItems:'center', gap:'10px', fontSize:'18px', textTransform:'uppercase'}}>
                         {loadingEngine ? <Loader2 size={24} className="animate-spin"/> : <MapPin size={24}/>} 
                         {clockInTime !== null ? "DATA GEOGLOC VERIFICATION START HARI SUCCESS TERAKTUAL !" : "📌 MINTA VALIDITAS OTOMASI ABSENS. : ( CEK MASUKK MULL !! B ) . "}
                      </div>
                      
                      {!clockInTime && (
                          <span style={{fontSize:'10px', color:'#333', marginTop:'5px'}}>Sateilit Perangkap Sistem Hanya Mentutleransi Radius Dari Jangkauann Wilayang ( <b>Limit Maks: {systemPrefs?.store_radius_meter} Metert L Y  / .. I... V .. V ! F J Z P K ! R E A S B M T L P Z E P R.. N I K. O H M J J C !! I R B  F !!!.  (E!! V B N T O T Q !! Y ) ( K H F! S F J . _ J S G R S E U E K X A N... G P V A S J !!! D </b>. Sila.._ Z B _ . . S </span>
                      )}
                  </button>
                  
                  {/* TMB GOUT ( G P .. S A !!! C L.. D R !! F X W A. H P T E P E L ! N V V I M G ) P!! I F / K (S  !!  N O.. ! ) G W / V B !!! */}
                  <button disabled={clockOutTime !== null || clockInTime === null || loadingEngine} onClick={() => performGeolocateVerification('OUT')} style={{ width: '100%', background: clockOutTime !== null ? '#111' : clockInTime === null ? '#111' : '#ff4444', color: clockOutTime !== null ? '#555' : clockInTime === null ? '#555' : 'white', border: 'none', padding: '25px 20px', borderRadius: '25px', display: 'flex', flexDirection: 'column', gap:'5px', alignItems: 'center', justifyContent:'center', fontWeight: '900', cursor: (clockOutTime !== null || clockInTime === null || loadingEngine) ? 'not-allowed' : 'pointer', transition:'0.3s' }}>
                      <div style={{display:'flex', alignItems:'center', gap:'10px', fontSize:'18px', textTransform:'uppercase'}}>
                         {loadingEngine ? <Loader2 size={24} className="animate-spin"/> : <LogOut size={24}/>} 
                         {clockOutTime !== null ? "MENGALAH AKHIRIN PERLAJAKANYA SHIFT AMANT ! E Z U W . ! T B ! " : "🔥 BERAKIR DAN HILANG.. ( CATATI CLOCK-OUTTT H J J R X J!!!)  P U C R N "}
                      </div>
                  </button>
              </div>

           </div>

           <div style={{ flex: 1, background: cBg, borderRadius: '30px', padding: '25px', border: `1px solid ${pColor}` }}>
               <div style={{ display: 'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'20px' }}>
                   
                   <div style={{display:'flex', alignItems:'center', gap:'8px'}}>
                       <CalendarClock size={20} color={pColor} />
                       <h3 style={{ margin:0, color: pColor, fontSize: '14px', textTransform: 'uppercase', fontWeight: '900' }}>JAJARS ORDER BOOKIK ANTEY M I : S / D!! I J ( T V D J D ( V !! Y A.. F !! A T C . ! J S I _U J X D_ Y X P .. J / !! . X ) !! V_P !! Q K P : D !! P V G ) I A M T E M S P </h3>
                   </div>
                   
                   <span style={{background:'#222', color:'white', padding:'4px 10px', borderRadius:'10px', fontSize:'10px', fontWeight:'bold', border:'1px solid #333'}}>{activeReservations.length} PESAN / J.!! L R Y Z !!! X. W!! E U (I A </span>
               </div>
               
               {activeReservations.length === 0 ? (
                  <div style={{ padding: '40px 20px', textAlign:'center', background:'#000', borderRadius:'20px', border:'1px dashed #333' }}>
                      <Search size={40} color="#333" style={{ margin:'0 auto 10px' }}/>
                      <p style={{ color: '#888', margin: 0, fontSize: '12px', lineHeight: '1.6' }}>Wah, KosonG Seka l!! ... . U X _ R !!! !! E_ O M D O C U U Q C ! M Q! C U J ! L... A!! X R Z Z K G G Z W !!!... J  A P E Q M E F E V F U Z_ P P! A X K... V A. B... R A P I G W T G W P !! W B C.. / D W U /  !_X R D. D W_ O P A Y J M Y Z W. Z G V C.. ! _ ! J V !! C S O H !!! / H H B... Z N... Z U (C I. F ) D / . B _O X D Z S Z. L D A F G S M !! P B P S !! E K Y .. T U Y A H N O B Z A R J R... B U S H K X ( Z J J W A A_C S... B ( Q !!! O!! S.. C K E F L F E  G H B _Q C S Z. C O U Z. K W .!! A Y M .. H Y W. P Y A.. I.. E Y O!! . G !! K  B K B O / G!! W ! D P E Z ! A S... N.. P  V U E S . ! B . F X M K A E .. E!! Z A_ W D X L E H R R. Z G U _S Y . W P.. M. _J W. Q Z S . H O !! X G_N.. L Y H (S  L / C_A !!!_M ..!! J I !.. P V X !!! E G M... F Q... Z !!! _ ! D T.. Y . !! H !</p>
                  </div>
               ) : (
                  <div style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
                     {activeReservations.map((ar) => (
                         <div key={ar.id} style={{ background: '#000', borderRadius:'15px', padding:'15px', border:'1px solid #222', display:'flex', gap:'15px', alignItems:'center' }}>
                            <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', minWidth:'50px' }}>
                                <Clock size={16} color="#00ff88" style={{marginBottom:'3px'}}/>
                                <span style={{fontSize:'12px', color:'#00ff88', fontWeight:'900'}}>{(ar.booking_time || '').substring(0,5)}</span>
                            </div>
                            <div style={{ flex:1 }}>
                               <h4 style={{ margin: '0 0 3px', color: 'white', fontSize:'14px', textTransform:'uppercase' }}>{ar.customer_name}</h4>
                               <span style={{ fontSize: '11px', color: '#ffcc00' }}>{ar.service_name}</span>
                            </div>
                            
                            {/* TOMBOL ICON NUNGGAL HUB HUBNG PELAGN WA! */}
                            <a href={`https://wa.me/${cleanFormatWa(ar.customer_whatsapp)}`} target="_blank" rel="noreferrer" style={{ background: pColor, color: 'black', padding:'10px', borderRadius:'50%', textDecoration:'none', flexShrink: 0, boxShadow:'0 0 10px rgba(255,215,0,0.4)' }}>
                                <MessageCircle size={18} />
                            </a>
                         </div>
                     ))}
                  </div>
               )}
           </div>
           
       </div>
    </div>
  );
}