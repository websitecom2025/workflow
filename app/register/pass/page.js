"use client";
import { CheckCircle, ShieldAlert, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState, useEffect } from "react";

export default function RegisterPassSuccess() {
  const [slugInfo, setSlugInfo] = useState('');

  // Menangkap URL asalkan dari halaman daftar (Mock Data)
  useEffect(() => {
     // Pada arsitektur sesungguhnya, state dari '/register' akan dipass lewat URL (query / LocalStorage)
     // Untuk UI display, kita mock as 'success' agar visual tidak pecah.
     const localSlug = typeof window !== 'undefined' ? localStorage.getItem('last_reg_slug') : 'your-studio';
     setSlugInfo(localSlug);
  }, []);

  const pColor = "#FFD700";

  return (
    <div style={{ background: "#050505", minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "white", fontFamily: "sans-serif", padding: "20px", textAlign: "center" }}>
      
      <div style={{ background: "#111", padding: "50px 30px", borderRadius: "30px", border: `1px solid ${pColor}`, maxWidth: "500px", width: "100%", boxShadow: `0 20px 60px rgba(255,215,0,0.1)` }}>
         <CheckCircle size={80} color="#00ff88" style={{ margin: "0 auto 20px" }} />
         
         <h1 style={{ color: pColor, fontSize: "28px", margin: "0 0 10px", fontWeight: "900", textTransform: "uppercase" }}>DATABASE DEPLOYED!</h1>
         <p style={{ color: "#aaa", fontSize: "14px", lineHeight: "1.6", marginBottom: "30px" }}>
            Selamat, Website dan Ekosistem Bisnis Digital Studio Anda telah berhasil diaktivasi 100%. Server Cloud kami sudah terhubung ke Branch Anda.
         </p>

         <div style={{ background: "#000", padding: "25px", borderRadius: "20px", border: "1px dashed #333", marginBottom: "30px" }}>
            <ShieldAlert size={24} color="#ff4444" style={{ marginBottom: "15px" }} />
            <h3 style={{ margin: "0 0 10px", color: "white", fontSize: "14px" }}>INFORMASI OTORITAS KEAMANAN ANDA</h3>
            <div style={{ textAlign: "left", background: "#111", padding: "15px", borderRadius: "10px", borderLeft: "4px solid #ff4444" }}>
               <p style={{ margin: "0 0 8px", fontSize: "12px", color: "#888" }}>Pin KASIR / STAFF:</p>
               <h2 style={{ margin: "0 0 15px", fontSize: "24px", color: "#00ff88", letterSpacing: "3px" }}>1234</h2>
               
               <p style={{ margin: "0 0 8px", fontSize: "12px", color: "#888" }}>Password FOUNDER (FULL AKSES):</p>
               <h2 style={{ margin: "0 0 15px", fontSize: "20px", color: pColor, letterSpacing: "1px" }}>founder123</h2>

               <p style={{ margin: "0 0 8px", fontSize: "12px", color: "#888" }}>Sandi Super Admin Bypass Menu (Diberikan Pusat):</p>
               <h2 style={{ margin: 0, fontSize: "16px", color: "#ff4444", letterSpacing: "1px" }}>7777</h2>
            </div>
            <p style={{ margin: "15px 0 0", color: "#ff8888", fontSize: "10px", fontStyle: "italic" }}>
              *HARAP AMANKAN SANDI INI. Sandi ini dapat Anda ubah nanti di dalam panel Admin (Hub Customizer).
            </p>
         </div>

         <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <Link href={`/${slugInfo}/admin`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: pColor, color: "black", textDecoration: "none", padding: "20px", borderRadius: "15px", fontWeight: "900", fontSize: "16px", textTransform:'uppercase' }}>
               LOGIN PANEL KASIR <ArrowRight size={20} />
            </Link>
            
            <Link href={`/${slugInfo}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: "#222", color: "white", textDecoration: "none", padding: "20px", borderRadius: "15px", fontWeight: "bold", fontSize: "14px" }}>
               Lihat Tampilan Website Customer <ArrowRight size={18} color={pColor} />
            </Link>
         </div>

      </div>

    </div>
  );
}