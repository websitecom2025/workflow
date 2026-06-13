"use client";
import React, { useState, useEffect } from "react";
import { 
  ArrowRight, Shield, Globe, Bot, CreditCard, TrendingUp, Users, MessageSquare, 
  CheckCircle2, AlertCircle, Clock, Zap, Hexagon, FileText, Database, 
  Smartphone, Mail 
} from "lucide-react";
import Link from "next/link";

export default function EnterpriseLandingPage() {
  const pColor = "#FFD700"; 
  const cColor = "#00f2fe"; 
  
  useEffect(() => {
    let rafId;
    const handleScroll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        document.documentElement.style.setProperty('--scroll-y', window.scrollY);
      });
    };
    const handleMouseMove = (e) => {
      document.documentElement.style.setProperty('--mouse-x', e.clientX + 'px');
      document.documentElement.style.setProperty('--mouse-y', e.clientY + 'px');
    };
    
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

  // ✅ PWA STANDALONE REDIRECT ENGINE
  // Jika app dibuka dari homescreen (standalone mode) DAN ada slug kasir tersimpan,
  // redirect otomatis ke halaman kasir yang benar.
  // Ini menyelesaikan masalah iOS dimana Add to Home Screen dari root URL (/) tetap
  // membuka homepage — karena iOS TIDAK bisa diarahkan via manifest start_url.
  // SAFE: Hanya berjalan di standalone mode, tidak mengganggu visitor web biasa.
  useEffect(() => {
    try {
      const isStandalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        window.navigator.standalone === true;

      if (isStandalone) {
        const savedSlug = localStorage.getItem('flowra_cashier_pwa_slug');
        if (savedSlug && savedSlug.trim() !== '') {
          // Redirect ke cashier page — replace agar tidak bisa back ke homepage
          window.location.replace(`/${savedSlug.trim()}/cashier`);
        }
      }
    } catch (_) {
      // Abaikan jika localStorage tidak tersedia — tidak merusak apapun
    }
  }, []);

  const handleWhatsAppClick = (planName) => {
    const phoneNumber = "6283877805399";
    let message = "";
    if (planName === "UMUM") {
      message = "Halo Tim Flowra, saya tertarik dengan layanan yang ditawarkan. Boleh minta informasi lebih lanjut untuk konsultasi bisnis saya?";
    } else if (planName === "SUPER PLATINUM") {
      message = "Halo Tim Flowra, saya tertarik untuk berdiskusi mengenai kebutuhan Custom System / Enterprise untuk paket *SUPER PLATINUM*. Bisa bantu jadwalkan sesi konsultasi?";
    } else {
      message = `Halo Tim Flowra, saya tertarik untuk menggunakan sistem Flowra paket *${planName}*. Boleh minta informasi lebih lanjut mengenai detail dan cara aktivasinya?`;
    }
    const encodedMessage = encodeURIComponent(message);
    window.open(`https://wa.me/${phoneNumber}?text=${encodedMessage}`, "_blank");
  };

  const FlowraLogoSVG = ({ className, style }) => (
    <svg viewBox="0 0 100 100" className={className} style={{...style, willChange: "transform"}}>
      <defs>
        <linearGradient id="flowraGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#00f2fe" />
          <stop offset="50%" stopColor="#4facfe" />
          <stop offset="100%" stopColor="#005bea" />
        </linearGradient>
      </defs>
      <path d="M 28 40 C 35 20, 60 15, 95 20 C 75 35, 45 40, 25 50 Z" fill="url(#flowraGrad)" />
      <path d="M 25 53 C 35 40, 60 35, 90 35 C 75 48, 50 53, 22 62 Z" fill="url(#flowraGrad)" />
      <path d="M 20 63 C 30 52, 45 48, 60 45 C 50 60, 35 65, 15 70 Z" fill="url(#flowraGrad)" />
    </svg>
  );

  return (
    <div style={{ background: "#020202", minHeight: "100vh", color: "white", fontFamily: "'Inter', sans-serif", overflowX: "hidden", position: "relative" }}>
      
      <style dangerouslySetInnerHTML={{__html: `
        /* CORE RESPONSIVE VARIABLES */
        :root {
          --pad-section: 150px 20px;
          --font-hero: 84px;
          --font-title: 50px;
          --font-desc: 22px;
          --card-pad: 40px;
        }

        /* MOBILE RESPONSIVE OVERRIDES */
        @media (max-width: 768px) {
          :root {
            --pad-section: 80px 20px;
            --font-hero: 42px;
            --font-title: 32px;
            --font-desc: 16px;
            --card-pad: 25px;
          }
          .mobile-col { flex-direction: column !important; }
          .mobile-text-center { text-align: center !important; }
          .mobile-arrow-rotate { transform: rotate(90deg); margin: 20px 0; }
          .mobile-scale-down { transform: scale(0.65); margin-top: -80px; margin-bottom: -80px; }
          .mobile-no-scale { transform: scale(1) !important; }
          .mobile-nav-text { display: none; }
          .mobile-btn { padding: 15px 30px !important; font-size: 14px !important; width: 100%; text-align: center; justify-content: center; }
        }

        html { scroll-behavior: smooth; }
        body { margin: 0; padding: 0; background: #020202; }
        
        ::-webkit-scrollbar { width: 8px; }
        ::-webkit-scrollbar-track { background: #020202; }
        ::-webkit-scrollbar-thumb { background: #333; border-radius: 10px; }
        ::-webkit-scrollbar-thumb:hover { background: ${pColor}; }

        @keyframes float-complex {
          0% { transform: translate3d(0, 0, 0) rotate(0deg) scale(1); }
          33% { transform: translate3d(0, -25px, 0) rotate(8deg) scale(1.05); }
          66% { transform: translate3d(0, 15px, 0) rotate(-5deg) scale(0.95); }
          100% { transform: translate3d(0, 0, 0) rotate(0deg) scale(1); }
        }
        @keyframes stellar-dust {
          0% { opacity: 0; transform: translate3d(0, 0, 0) scale(0.5); }
          50% { opacity: 1; transform: translate3d(0, -80px, 0) scale(1.5); box-shadow: 0 0 10px ${cColor}; }
          100% { opacity: 0; transform: translate3d(0, -160px, 0) scale(0.5); }
        }
        @keyframes text-shimmer {
          0% { background-position: -200% center; }
          100% { background-position: 200% center; }
        }
        @keyframes pulse-glow {
          0% { box-shadow: 0 0 0 0 rgba(255,215,0, 0.4); }
          70% { box-shadow: 0 0 25px 15px rgba(255,215,0, 0); }
          100% { box-shadow: 0 0 0 0 rgba(255,215,0, 0); }
        }

        .animate-float-complex { animation: float-complex 20s cubic-bezier(0.4, 0, 0.2, 1) infinite; }
        .animate-pulse-glow { animation: pulse-glow 2.5s infinite; }
        
        .dust-particle {
          position: absolute;
          background: ${cColor};
          border-radius: 50%;
          filter: blur(1px);
          animation: stellar-dust infinite linear;
          will-change: transform, opacity;
        }

        .glass-card-3d {
          background: rgba(15, 15, 18, 0.4);
          backdrop-filter: blur(20px) saturate(150%);
          -webkit-backdrop-filter: blur(20px) saturate(150%);
          border-top: 1px solid rgba(255, 255, 255, 0.1);
          border-left: 1px solid rgba(255, 255, 255, 0.05);
          border-right: 1px solid rgba(0, 0, 0, 0.5);
          border-bottom: 1px solid rgba(0, 0, 0, 0.8);
          transition: transform 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275), box-shadow 0.5s ease, background 0.5s ease;
          position: relative;
          z-index: 10;
          overflow: hidden;
        }
        .glass-card-3d::before {
          content: ''; position: absolute; top: 0; left: -100%; width: 50%; height: 100%;
          background: linear-gradient(to right, rgba(255,255,255,0) 0%, rgba(255,255,255,0.05) 50%, rgba(255,255,255,0) 100%);
          transform: skewX(-25deg); transition: 0.5s; z-index: 1; pointer-events: none;
        }
        .glass-card-3d:hover::before { left: 200%; }
        .glass-card-3d:hover {
          transform: perspective(1000px) rotateX(2deg) rotateY(-2deg) translateY(-10px) scale(1.02);
          box-shadow: -10px 20px 40px rgba(0, 0, 0, 0.8), 0 0 20px rgba(0, 242, 254, 0.15), inset 0 0 0 1px rgba(255, 215, 0, 0.3);
          background: rgba(20, 20, 25, 0.6);
        }

        .text-gradient-gold {
          background: linear-gradient(135deg, #FFF 0%, ${pColor} 50%, #FFF 100%);
          background-size: 200% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          animation: text-shimmer 5s linear infinite;
        }
        .text-gradient-cyan {
          background: linear-gradient(135deg, #FFF 0%, ${cColor} 50%, #FFF 100%);
          background-size: 200% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          animation: text-shimmer 5s linear infinite reverse;
        }

        .btn-premium {
          background: linear-gradient(135deg, #FFD700, #FDB931);
          color: black;
          transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
          position: relative;
          z-index: 10;
          border: none;
          cursor: pointer;
        }
        .btn-premium:hover {
          transform: scale(1.05) translateY(-3px);
          box-shadow: 0 15px 25px rgba(255,215,0,0.4), 0 0 10px rgba(255,255,255,0.5) inset;
        }

        .social-3d-box {
          transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
          cursor: pointer;
          background: transparent;
          border: none;
          padding: 0;
          font-family: inherit;
        }
        .social-3d-box:hover {
          transform: translateY(-10px) scale(1.1);
        }
        .social-3d-box:hover .icon-circle {
          background: ${pColor} !important;
          box-shadow: 0 0 30px rgba(255,215,0,0.6);
        }
        .social-3d-box:hover svg {
          stroke: black !important;
        }

        /* UTILITY CLASSES UNTUK TYPOGRAPHY & PADDING RESPONSIF */
        .section-pad { padding: var(--pad-section); }
        .h-hero { font-size: var(--font-hero); line-height: 1.1; font-weight: 900; margin-bottom: 30px; letter-spacing: -1px; text-shadow: 0 20px 40px rgba(0,0,0,0.8); }
        .h-title { font-size: var(--font-title); font-weight: 900; margin-bottom: 20px; text-shadow: 0 10px 30px rgba(0,0,0,0.8); }
        .p-desc { font-size: var(--font-desc); color: #aaa; max-width: 800px; margin: 0 auto 60px; lineHeight: 1.7; text-shadow: 0 5px 15px rgba(0,0,0,0.8); }
        .card-inner { padding: var(--card-pad); }
      `}} />

      {/* SENTER MOUSE */}
      <div style={{
        position: 'fixed', top: 'var(--mouse-y, 0px)', left: 'var(--mouse-x, 0px)', width: '800px', height: '800px',
        transform: 'translate(-50%, -50%)', pointerEvents: 'none', zIndex: 1,
        background: `radial-gradient(circle, rgba(0, 242, 254, 0.08) 0%, rgba(255, 215, 0, 0.03) 30%, transparent 70%)`,
        willChange: 'transform'
      }} />

      {/* BACKGROUND PARALLAX DEWA */}
      <div style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", zIndex: 0, pointerEvents: "none", overflow: "hidden" }}>
        <FlowraLogoSVG style={{ position: "absolute", top: "-15%", left: "-10%", width: "900px", height: "900px", opacity: 0.15, filter: "blur(90px)", transform: `translate3d(0, calc(var(--scroll-y, 0) * 0.15 * 1px), 0) rotate(calc(var(--scroll-y, 0) * 0.03 * 1deg))` }} />
        <FlowraLogoSVG style={{ position: "absolute", bottom: "-25%", right: "-15%", width: "1200px", height: "1200px", opacity: 0.1, filter: "blur(120px)", transform: `translate3d(0, calc(var(--scroll-y, 0) * -0.08 * 1px), 0) rotate(calc(var(--scroll-y, 0) * -0.02 * 1deg))` }} />
        
        <div className="mobile-nav-text">
          <FlowraLogoSVG className="animate-float-complex" style={{ position: "absolute", top: "20%", right: "8%", width: "180px", height: "180px", opacity: 0.35, filter: "drop-shadow(0 0 20px rgba(0,242,254,0.5))", transform: `translate3d(0, calc(var(--scroll-y, 0) * 0.5 * 1px), 0)` }} />
          <FlowraLogoSVG className="animate-float-complex" style={{ position: "absolute", top: "60%", left: "3%", width: "300px", height: "300px", opacity: 0.2, animationDelay: "-5s", transform: `translate3d(0, calc(var(--scroll-y, 0) * 0.3 * 1px), 0) rotate(-15deg)` }} />
        </div>

        {[...Array(20)].map((_, i) => (
          <div key={i} className="dust-particle" style={{
            left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%`,
            width: `${Math.random() * 5 + 1}px`, height: `${Math.random() * 5 + 1}px`,
            animationDelay: `${Math.random() * 5}s`, animationDuration: `${Math.random() * 10 + 15}s`
          }} />
        ))}
      </div>

      <div style={{ position: "relative", zIndex: 10 }}>

        {/* NAVBAR */}
        <header style={{ padding: "15px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 0, background: "rgba(2,2,2,0.7)", backdropFilter: "blur(25px)", borderBottom: "1px solid rgba(255,255,255,0.05)", zIndex: 100 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <FlowraLogoSVG style={{ width: "32px", height: "32px" }} />
            <h1 style={{ margin: 0, fontSize: "22px", color: "white", fontWeight: "900", letterSpacing: "1px" }}>
              FLOWRA <span className="mobile-nav-text" style={{fontSize:'10px', color:pColor, fontStyle:'normal', letterSpacing:"4px", verticalAlign:"middle", marginLeft:"5px"}}>ENTERPRISE</span>
            </h1>
          </div>
          <Link href="#pricing" className="btn-premium" style={{ textDecoration: "none", padding: "10px 20px", borderRadius: "50px", fontWeight: "900", display: "flex", alignItems: "center", gap: "8px", fontSize:"12px" }}>
            MULAI <ArrowRight size={16} className="mobile-nav-text" />
          </Link>
        </header>

        {/* 1. HERO SECTION */}
        <main className="section-pad" style={{ maxWidth: "1200px", margin: "0 auto", textAlign: "center", position: "relative" }}>
          <div style={{ display: "inline-block", padding: "8px 20px", background: "rgba(0, 242, 254, 0.05)", border: `1px solid rgba(0, 242, 254, 0.3)`, borderRadius: "50px", color: cColor, fontSize: "11px", fontWeight: "900", letterSpacing: "2px", marginBottom: "30px", backdropFilter: "blur(10px)", boxShadow: `0 0 20px rgba(0,242,254,0.1)` }}>
            SISTEM BISNIS TERINTEGRASI AI
          </div>
          <h2 className="h-hero">
            Bangun <span className="text-gradient-gold">Sistem Bisnis</span><br /> 
            Anda Sekarang.
          </h2>
          <p className="p-desc">
            Bangun fondasi yang kokoh dengan Sistem Digital yang Rapi, Otomatis, dan Siap Berkembang untuk pertumbuhan yang <span style={{color:"white", fontWeight:"bold"}}>scalable.</span>
          </p>
          <Link href="#pricing" className="btn-premium mobile-btn" style={{ display: 'inline-flex', fontSize: "16px", fontWeight: "900", padding: "20px 50px", borderRadius: "50px", textDecoration: "none", textTransform: "uppercase", letterSpacing: "2px" }}>
            Transformasi Sekarang
          </Link>
        </main>

        {/* 2. PAIN POINTS / MASALAH */}
        <div className="section-pad">
          <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
            <h2 className="h-title" style={{ textAlign: "center", marginBottom: "60px" }}>Apakah Operasional Bisnis Anda<br/><span style={{color:"#ff4444", textShadow: "0 0 30px rgba(255,68,68,0.5)"}}>Masih Tertinggal?</span></h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "25px" }}>
              {[
                { icon: <FileText size={40} color="#ff4444" />, text: "Operasional manual yang tidak rapi dan melelahkan?" },
                { icon: <AlertCircle size={40} color="#ff4444" />, text: "Laporan keuangan tidak terkontrol dan rawan kesalahan?" },
                { icon: <TrendingUp size={40} color="#ff4444" />, text: "Kinerja karyawan sulit dipantau secara objektif?" },
                { icon: <Database size={40} color="#ff4444" />, text: "Data customer tidak terorganisir dengan baik?" },
                { icon: <Clock size={40} color="#ff4444" />, text: "Respon layanan pelanggan lambat dan tidak efisien?" }
              ].map((item, i) => (
                <div key={i} className="glass-card-3d card-inner" style={{ borderRadius: "25px", textAlign: "center" }}>
                  <div style={{ background:"rgba(255,68,68,0.05)", width:"80px", height:"80px", borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 20px", border: "1px solid rgba(255,68,68,0.2)", boxShadow: "inset 0 0 20px rgba(255,68,68,0.1)" }}>
                    {item.icon}
                  </div>
                  <p style={{ color: "#ccc", fontSize: "15px", lineHeight: "1.6", margin:0 }}>{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 3. FOUNDATION */}
        <div className="section-pad">
          <div style={{ maxWidth: "1000px", margin: "0 auto", textAlign: "center" }}>
            <h2 className="h-title" style={{ marginBottom: "40px" }}>Flowra: Bukan Sekadar Software,<br/>Melainkan <span style={{color: pColor}}>Fondasi Kokoh.</span></h2>
            <div className="glass-card-3d card-inner" style={{ borderRadius: "30px", position: "relative" }}>
               <p style={{ fontSize: "clamp(20px, 4vw, 32px)", fontStyle: "italic", lineHeight: "1.6", margin: 0, fontWeight: "300", position:"relative", zIndex:2 }}>
                 &quot;Antarmuka modern berbasis <span style={{color: pColor, fontWeight:"bold"}}>glassmorphism</span> yang memudahkan kontrol seluruh aspek bisnis dalam <span style={{borderBottom:`2px solid #00f2fe`, paddingBottom:"5px"}}>satu genggaman dashboard utama.</span>&quot;
               </p>
            </div>
          </div>
        </div>

        {/* 4. SOLUSI MENYELURUH */}
        <div className="section-pad">
          <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
            <h2 className="h-title" style={{ textAlign: "center", marginBottom: "80px" }}>Solusi Menyeluruh <span className="text-gradient-cyan">Setiap Tantangan</span></h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "30px" }}>
              {[
                { bad: "Transaksi Lambat", icon: <Smartphone size={32}/>, title: "POS Terintegrasi", desc: "Transaksi kasir cepat dengan berbagai metode pembayaran digital." },
                { bad: "Laporan Berantakan", icon: <TrendingUp size={32}/>, title: "Finance Otomatis", desc: "Laporan laba rugi dan arus kas dihasilkan secara real-time." },
                { bad: "Kinerja Buruk", icon: <Users size={32}/>, title: "SDM & Payroll", desc: "Manajemen absensi, shift, dan perhitungan gaji otomatis." },
                { bad: "Data Hilang", icon: <Database size={32}/>, title: "CRM & Loyalty", desc: "Database pelanggan lengkap dengan sistem member dan top-up." },
                { bad: "Respon Lambat", icon: <Bot size={32}/>, title: "AI Customer Service", desc: "Otomasi chat WhatsApp yang responsif dan cerdas layaknya manusia." },
              ].map((item, i) => (
                <div key={i} className="mobile-col" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "20px" }}>
                  <div className="glass-card-3d card-inner" style={{ flex: "1", width:"100%", borderRight: "1px solid rgba(255,68,68,0.4)", borderRadius: "20px", color: "#ff8888", fontWeight: "900", fontSize: "18px", textAlign: "center" }}>
                    {item.bad}
                  </div>
                  <div className="mobile-arrow-rotate" style={{ display: "flex", justifyContent: "center" }}>
                     <svg width="40" height="24" viewBox="0 0 60 24" fill="none">
                        <path d="M0 12H50M50 12L40 2M50 12L40 22" stroke={cColor} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{filter:"drop-shadow(0 0 5px #00f2fe)"}} />
                     </svg>
                  </div>
                  <div className="glass-card-3d card-inner mobile-col mobile-text-center" style={{ flex: "3", width:"100%", borderRadius: "20px", display: "flex", alignItems: "center", gap: "20px", borderLeft: `4px solid ${pColor}` }}>
                    <div style={{ background: "linear-gradient(135deg, rgba(255,215,0,0.15), rgba(0,242,254,0.05))", padding: "15px", borderRadius: "15px", color: pColor, boxShadow: `0 0 20px rgba(255,215,0,0.1) inset` }}>
                      {item.icon}
                    </div>
                    <div>
                      <h4 style={{ margin: "0 0 8px", fontSize: "20px", fontWeight: "900", color: "white" }}>{item.title}</h4>
                      <p style={{ margin: 0, color: "#aaa", fontSize: "15px", lineHeight: "1.6" }}>{item.desc}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 5. SATU GENGGAMAN DASHBOARD UTAMA */}
        <div className="section-pad" style={{ overflow: "hidden" }}>
          <div style={{ maxWidth: "1200px", margin: "0 auto", textAlign: "center" }}>
            <h2 className="h-title">Satu Genggaman <span className="text-gradient-gold">Dashboard Utama</span></h2>
            <p className="p-desc" style={{ marginBottom: "60px" }}>
              Sistem bisnis yang benar-benar terintegrasi. Data dari transaksi POS, absensi, hingga interaksi AI saling terhubung secara real-time.
            </p>
            <div className="mobile-scale-down" style={{ position: "relative", minHeight: "450px", display: "flex", justifyContent: "center", alignItems: "center" }}>
               <div className="glass-card-3d animate-pulse-glow" style={{ width: "200px", height: "200px", borderRadius: "50%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", zIndex: 10, border: `2px solid ${pColor}` }}>
                 <Globe size={50} color={pColor} style={{ marginBottom: "10px" }} />
                 <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "900" }}>Flowra Core</h3>
               </div>
               <div className="glass-card-3d animate-float-complex" style={{ position: "absolute", left: "10%", top: "10%", padding: "15px 25px", borderRadius: "50px", display: "flex", alignItems: "center", gap: "10px" }}><CreditCard size={20} color={cColor} /> <span style={{fontWeight: "900", fontSize:"16px"}}>POS</span></div>
               <div className="glass-card-3d animate-float-complex" style={{ position: "absolute", right: "10%", top: "20%", padding: "15px 25px", borderRadius: "50px", display: "flex", alignItems: "center", gap: "10px", animationDelay:"-2s" }}><Users size={20} color={pColor} /> <span style={{fontWeight: "900", fontSize:"16px"}}>SDM</span></div>
               <div className="glass-card-3d animate-float-complex" style={{ position: "absolute", left: "15%", bottom: "10%", padding: "15px 25px", borderRadius: "50px", display: "flex", alignItems: "center", gap: "10px", animationDelay:"-4s" }}><TrendingUp size={20} color={pColor} /> <span style={{fontWeight: "900", fontSize:"16px"}}>Finance</span></div>
               <div className="glass-card-3d animate-float-complex" style={{ position: "absolute", right: "20%", bottom: "5%", padding: "15px 25px", borderRadius: "50px", display: "flex", alignItems: "center", gap: "10px", animationDelay:"-6s" }}><Bot size={20} color={cColor} /> <span style={{fontWeight: "900", fontSize:"16px"}}>AI Service</span></div>
               <svg width="100%" height="100%" style={{ position: "absolute", top: 0, left: 0, zIndex: 0, pointerEvents: "none" }}>
                 <circle cx="50%" cy="50%" r="220" fill="none" stroke="rgba(0,242,254,0.2)" strokeWidth="1" strokeDasharray="5,5" />
                 <circle cx="50%" cy="50%" r="150" fill="none" stroke="rgba(255,215,0,0.2)" strokeWidth="1" />
               </svg>
            </div>
          </div>
        </div>

        {/* 6. AI CUSTOMER SERVICE LOOP */}
        <div className="section-pad">
          <div style={{ maxWidth: "1200px", margin: "0 auto", textAlign:"center" }}>
             <h2 className="h-title" style={{ marginBottom: "60px" }}>AI Customer Service:<br/><span className="text-gradient-cyan">Bekerja 24/7 Tanpa Lelah</span></h2>
             <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "25px" }}>
                {[
                  { icon: <MessageSquare size={35} color={cColor}/>, title: "1. Pesan Masuk", desc: "Customer mengirim pesan via WhatsApp." },
                  { icon: <Bot size={35} color={pColor}/>, title: "2. Respon Instan", desc: "Otomasi AI membalas secara cerdas." },
                  { icon: <Database size={35} color={cColor}/>, title: "3. Data Terekam", desc: "Database pelanggan diperbarui real-time." },
                  { icon: <TrendingUp size={35} color={pColor}/>, title: "4. Loyalty Tumbuh", desc: "Respon cepat menciptakan retensi tinggi." }
                ].map((item, i) => (
                  <div key={i} className="glass-card-3d card-inner" style={{ borderRadius: "20px", borderTop: `4px solid ${i % 2 === 0 ? cColor : pColor}` }}>
                    <div style={{ marginBottom: "20px" }}>{item.icon}</div>
                    <h4 style={{ fontSize:"18px", marginBottom:"10px", fontWeight:"900" }}>{item.title}</h4>
                    <p style={{ color:"#aaa", fontSize:"14px", lineHeight:"1.6", margin:0 }}>{item.desc}</p>
                  </div>
                ))}
             </div>
          </div>
        </div>

        {/* 7. BAGAIMANA FLOWRA MENGUBAH BISNIS ANDA */}
        <div className="section-pad">
          <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
            <h2 className="h-title" style={{ textAlign: "center", marginBottom: "60px" }}>Bagaimana Flowra <span className="text-gradient-gold">Mengubah Bisnis Anda</span></h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "25px" }}>
              {[
                { num: "01", title: "Konsultasi Kebutuhan", desc: "Kami menganalisis tantangan bisnis Anda." },
                { num: "02", title: "Setup & Custom", desc: "Konfigurasi sistem disesuaikan alur kerja Anda." },
                { num: "03", title: "Training Tim", desc: "Edukasi intensif bagi tim operasional." },
                { num: "04", title: "Otomasi & Scale", desc: "Sistem berjalan otomatis, siap ekspansi." }
              ].map((step, i) => (
                <div key={i} className="glass-card-3d card-inner" style={{ borderRadius: "25px", position: "relative" }}>
                  <div style={{ fontSize: "80px", fontWeight: "900", color: "rgba(255,255,255,0.03)", position: "absolute", top: "-5px", right: "15px", zIndex: 0 }}>
                    {step.num}
                  </div>
                  <div style={{ position: "relative", zIndex: 1 }}>
                    <h3 style={{ fontSize: "32px", color: pColor, fontWeight: "900", marginBottom: "10px" }}>{step.num}</h3>
                    <h4 style={{ fontSize: "18px", fontWeight: "900", marginBottom: "10px", color:"white" }}>{step.title}</h4>
                    <p style={{ color: "#aaa", fontSize: "14px", lineHeight: "1.6", margin:0 }}>{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 8. PRICING / LEVEL SISTEM ANDA */}
        <div id="pricing" className="section-pad">
          <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
            <div style={{ textAlign: "center", marginBottom: "80px" }}>
              <h2 className="h-title">Pilih <span className="text-gradient-gold">Level Sistem</span> Anda</h2>
              <p className="p-desc">Solusi yang dirancang khusus untuk setiap tahap pertumbuhan bisnis Anda.</p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "30px" }}>
              
              {/* SILVER */}
              <div className="glass-card-3d card-inner" style={{ borderRadius: "30px", display: "flex", flexDirection: "column" }}>
                <div style={{ background: "rgba(255,255,255,0.03)", width: "60px", height: "60px", borderRadius: "15px", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "20px", border: "1px solid rgba(255,255,255,0.1)" }}>
                  <Shield size={30} color={cColor} />
                </div>
                <h3 style={{ fontSize: "28px", margin: "0 0 10px", fontWeight:"900" }}>SILVER</h3>
                <div style={{ display: "inline-block", background: "rgba(255,255,255,0.1)", padding: "6px 15px", borderRadius: "20px", fontSize: "11px", fontWeight: "900", letterSpacing: "1px", marginBottom: "30px", color: "white", width:"fit-content" }}>BASIC SYSTEM</div>
                <ul style={{ listStyle: "none", padding: 0, margin: "0 0 40px", flex: 1 }}>
                  {['POS System Digital', 'Absensi Karyawan', 'Inventory Dasar', 'Laporan Harian', 'Data Customer Dasar'].map((item, i) => (
                    <li key={i} style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "15px", fontSize: "14px", color: "#ccc" }}><CheckCircle2 size={18} color={cColor} /> {item}</li>
                  ))}
                </ul>
                <button onClick={() => handleWhatsAppClick('SILVER')} className="btn-premium" style={{ width: "100%", padding: "18px", borderRadius: "15px", fontWeight: "900", fontSize:"14px" }}>PILIH SILVER</button>
              </div>

              {/* GOLD */}
              <div className="glass-card-3d card-inner" style={{ borderRadius: "30px", display: "flex", flexDirection: "column" }}>
                <div style={{ background: "rgba(255,255,255,0.03)", width: "60px", height: "60px", borderRadius: "15px", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "20px", border: "1px solid rgba(255,255,255,0.1)" }}>
                  <TrendingUp size={30} color={cColor} />
                </div>
                <h3 style={{ fontSize: "28px", margin: "0 0 10px", fontWeight:"900" }}>GOLD</h3>
                <div style={{ display: "inline-block", background: "rgba(255,255,255,0.1)", padding: "6px 15px", borderRadius: "20px", fontSize: "11px", fontWeight: "900", letterSpacing: "1px", marginBottom: "30px", color: "white", width:"fit-content" }}>GROWTH SYSTEM</div>
                <ul style={{ listStyle: "none", padding: 0, margin: "0 0 40px", flex: 1 }}>
                  <li style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "15px", fontSize: "14px", color: "white", fontWeight:"bold" }}><CheckCircle2 size={18} color={cColor} /> Semua fitur Silver +</li>
                  {['Payroll & Gaji Otomatis', 'Sistem Komisi Karyawan', 'CRM Lanjutan', 'Analisis Penjualan', 'Multi-user Access'].map((item, i) => (
                    <li key={i} style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "15px", fontSize: "14px", color: "#ccc" }}><CheckCircle2 size={18} color={cColor} /> {item}</li>
                  ))}
                </ul>
                <button onClick={() => handleWhatsAppClick('GOLD')} className="btn-premium" style={{ width: "100%", padding: "18px", borderRadius: "15px", fontWeight: "900", fontSize:"14px" }}>PILIH GOLD</button>
              </div>

              {/* PLATINUM (MOST POPULAR) */}
              <div className="mobile-no-scale" style={{ position: "relative", zIndex: 20, transform: "scale(1.05)", display: "flex", flexDirection: "column" }}>
                <div style={{ position: "absolute", top: "-15px", right: "20px", background: pColor, color: "black", padding: "6px 15px", borderRadius: "20px", fontSize: "11px", fontWeight: "900", letterSpacing: "1px", boxShadow: "0 5px 15px rgba(255,215,0,0.4)", zIndex: 30 }}>MOST POPULAR</div>
                <div className="glass-card-3d card-inner" style={{ background: "rgba(30, 25, 0, 0.4)", borderRadius: "30px", border: `2px solid ${pColor}`, display: "flex", flexDirection: "column", position: "relative", flex: 1, boxShadow: `0 20px 40px rgba(0,0,0,0.8), 0 0 30px rgba(255,215,0,0.15)` }}>
                  <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: "100%", height: "100%", background: `radial-gradient(circle, rgba(255,215,0,0.15) 0%, transparent 70%)`, pointerEvents: "none", zIndex: 0 }}></div>
                  <div style={{ background: "rgba(255,215,0,0.15)", width: "60px", height: "60px", borderRadius: "15px", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "20px", border: `1px solid ${pColor}`, position:"relative", zIndex:2 }}>
                    <Zap size={30} color={pColor} />
                  </div>
                  <h3 style={{ fontSize: "32px", margin: "0 0 10px", color: pColor, fontWeight:"900", position:"relative", zIndex:2 }}>PLATINUM</h3>
                  <div style={{ display: "inline-block", background: "rgba(255,215,0,0.2)", padding: "6px 15px", borderRadius: "20px", fontSize: "11px", fontWeight: "900", letterSpacing: "1px", marginBottom: "30px", color: pColor, width:"fit-content", position:"relative", zIndex:2 }}>SCALE SYSTEM</div>
                  <ul style={{ listStyle: "none", padding: 0, margin: "0 0 40px", flex: 1, position:"relative", zIndex:2 }}>
                    <li style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "15px", fontSize: "14px", color: "white", fontWeight:"bold" }}><CheckCircle2 size={18} color={pColor} /> Semua fitur Gold +</li>
                    {['AI Customer Service', 'Feedback & Rating System', 'Dashboard Real-time', 'Loyalty & Member System', 'Top-up Saldo Member'].map((item, i) => (
                      <li key={i} style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "15px", fontSize: "14px", color: "white" }}><CheckCircle2 size={18} color={pColor} /> {item}</li>
                    ))}
                  </ul>
                  <button onClick={() => handleWhatsAppClick('PLATINUM')} className="btn-premium" style={{ width: "100%", padding: "20px", borderRadius: "15px", fontWeight: "900", fontSize:"16px" }}>PILIH PLATINUM</button>
                </div>
              </div>

              {/* SUPER PLATINUM */}
              <div className="glass-card-3d card-inner" style={{ borderRadius: "30px", display: "flex", flexDirection: "column" }}>
                <div style={{ background: "rgba(255,255,255,0.03)", width: "60px", height: "60px", borderRadius: "15px", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "20px", border: "1px solid rgba(255,255,255,0.1)" }}>
                  <Hexagon size={30} color={cColor} />
                </div>
                <h3 style={{ fontSize: "28px", margin: "0 0 10px", fontWeight:"900" }}>SUPER PLATINUM</h3>
                <div style={{ display: "inline-block", background: "rgba(255,255,255,0.1)", padding: "6px 15px", borderRadius: "20px", fontSize: "11px", fontWeight: "900", letterSpacing: "1px", marginBottom: "30px", color: "white", width:"fit-content" }}>ENTERPRISE SYSTEM</div>
                <ul style={{ listStyle: "none", padding: 0, margin: "0 0 40px", flex: 1 }}>
                  <li style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "15px", fontSize: "14px", color: "white", fontWeight:"bold" }}><CheckCircle2 size={18} color={cColor} /> Semua fitur Platinum +</li>
                  {['Integrasi Penuh POS+Finance+CRM', 'AI Automation Lanjutan', 'Custom System Dev', 'Multi-branch Control', 'FREE Tablet & Printer'].map((item, i) => (
                    <li key={i} style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "15px", fontSize: "14px", color: "#ccc" }}><CheckCircle2 size={18} color={cColor} /> {item}</li>
                  ))}
                </ul>
                <button onClick={() => handleWhatsAppClick('SUPER PLATINUM')} className="btn-premium" style={{ width: "100%", padding: "18px", borderRadius: "15px", fontWeight: "900", fontSize:"14px" }}>HUBUNGI SALES</button>
              </div>

            </div>
          </div>
        </div>

        {/* 9. CLOSING & CONTACT SECTION */}
        <div className="section-pad">
          <div style={{ maxWidth: "1200px", margin: "0 auto", textAlign: "center" }}>
            
            <div className="glass-card-3d card-inner" style={{ borderRadius: "40px", marginBottom: "80px", borderTop: `2px solid ${cColor}`, borderBottom: `2px solid ${pColor}` }}>
               <h2 className="h-title" style={{ marginBottom: "20px" }}>
                 Transformasi Digital <span className="text-gradient-gold">Bukan Lagi Pilihan,</span> Melainkan Keharusan.
               </h2>
               <p style={{ color: "#ccc", fontSize: "clamp(16px, 3vw, 20px)", lineHeight:"1.7", maxWidth:"800px", margin:"0 auto" }}>
                 Bangun fondasi bisnis yang rapi, terotomatisasi, dan siap untuk berekspansi di era modern. Flowra adalah partner teknologi Anda.
               </p>
            </div>

            <h3 style={{ fontSize: "clamp(24px, 5vw, 36px)", fontWeight: "900", margin: "0 0 40px", color: "white" }}>
              Mulai Bersama Flowra Sekarang
            </h3>

            <div className="glass-card-3d card-inner" style={{ display: "flex", justifyContent: "space-around", alignItems: "center", flexWrap: "wrap", gap: "30px", borderRadius: "30px" }}>
              
              <button onClick={() => handleWhatsAppClick('UMUM')} className="social-3d-box" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "15px", flex: "1", minWidth: "150px" }}>
                <div className="icon-circle" style={{ background:"rgba(255,255,255,0.05)", padding:"20px", borderRadius:"50%", border: `1px solid rgba(255,215,0,0.3)` }}>
                  <MessageSquare size={30} color={pColor} />
                </div>
                <div style={{ color: "white", fontSize: "14px", textAlign: "center", fontWeight: "900" }}>
                  083877805399 <br/> 082268525200
                </div>
              </button>

              <a href="https://instagram.com/flowragroupofficial" target="_blank" rel="noopener noreferrer" className="social-3d-box" style={{ textDecoration:"none", display: "flex", flexDirection: "column", alignItems: "center", gap: "15px", flex: "1", minWidth: "150px" }}>
                <div className="icon-circle" style={{ background:"rgba(255,255,255,0.05)", padding:"20px", borderRadius:"50%", border: `1px solid rgba(255,215,0,0.3)` }}>
                   {/* Instagram Manual SVG */}
                   <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke={pColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                     <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                     <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                     <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                   </svg>
                </div>
                <div style={{ color: "white", fontSize: "14px", textAlign: "center", fontWeight: "900" }}>
                  @flowragroupofficial
                </div>
              </a>

              <a href="mailto:flowragroupofficial@gmail.com" className="social-3d-box" style={{ textDecoration:"none", display: "flex", flexDirection: "column", alignItems: "center", gap: "15px", flex: "1", minWidth: "150px" }}>
                <div className="icon-circle" style={{ background:"rgba(255,255,255,0.05)", padding:"20px", borderRadius:"50%", border: `1px solid rgba(255,215,0,0.3)` }}>
                  <Mail size={30} color={pColor} />
                </div>
                <div style={{ color: "white", fontSize: "14px", textAlign: "center", fontWeight: "900", overflowWrap: "anywhere" }}>
                  flowragroupofficial<br/>@gmail.com
                </div>
              </a>

              <a href="https://tiktok.com/@flowraofficial" target="_blank" rel="noopener noreferrer" className="social-3d-box" style={{ textDecoration:"none", display: "flex", flexDirection: "column", alignItems: "center", gap: "15px", flex: "1", minWidth: "150px" }}>
                <div className="icon-circle" style={{ background:"rgba(255,255,255,0.05)", padding:"20px", borderRadius:"50%", border: `1px solid rgba(255,215,0,0.3)`, display: "flex" }}>
                   {/* TikTok Manual SVG */}
                   <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke={pColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                     <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5"></path>
                   </svg>
                </div>
                <div style={{ color: "white", fontSize: "14px", textAlign: "center", fontWeight: "900" }}>
                  @flowraofficial
                </div>
              </a>

            </div>
          </div>
        </div>

        {/* FOOTER */}
        <footer style={{ background: "rgba(0,0,0,0.9)", backdropFilter:"blur(30px)", padding: "40px 20px", textAlign: "center", borderTop: "1px solid rgba(255,215,0,0.2)", position:"relative", zIndex:20 }}>
           <h2 style={{ margin: "0 0 10px", color: "white", fontSize: "18px", fontWeight: "900", letterSpacing: "2px" }}>
              PT FLOWRA TEKNOLOGI INDONESIA
           </h2>
           <p style={{ margin: "0 0 20px", color: pColor, fontSize: "14px", fontWeight: "900", letterSpacing:"1px" }}>
              (FLOWRA OFFICIAL)
           </p>
           <p style={{ color: "#666", fontSize: "12px", maxWidth: "500px", margin: "0 auto", lineHeight: "1.6" }}>
             Sistem Bisnis Terintegrasi dengan AI untuk pertumbuhan yang scalable. <br/> 
             © {new Date().getFullYear()} Corporate Systems Architecture. All Rights Reserved.
           </p>
        </footer>

      </div>
    </div>
  );
}