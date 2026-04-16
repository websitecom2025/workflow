"use client";
import { ArrowRight, BarChart, Shield, Calendar, Globe, Building2, Terminal } from "lucide-react";
import Link from "next/link";

export default function PlatformLandingPage() {
  const pColor = "#FFD700";

  return (
    <div style={{ background: "#050505", minHeight: "100vh", color: "white", fontFamily: "sans-serif" }}>
      {/* Nvbar */}
      <header style={{ padding: "25px 40px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid rgba(255,215,0,0.2)" }}>
        <h1 style={{ margin: 0, fontSize: "24px", color: pColor, fontWeight: "900", letterSpacing: "3px", fontStyle: "italic" }}>
          BOOK-NOOW <span style={{fontSize:'12px', color:'#fff', fontStyle:'normal'}}>ENTERPRISE</span>
        </h1>
        <div style={{ display: "flex", gap: "20px" }}>
          <Link href="/super-admin" style={{ color: "#aaa", textDecoration: "none", fontSize: "14px", display: "flex", alignItems: "center", fontWeight: "bold" }}>
            <Terminal size={14} style={{ marginRight: '5px' }}/> SYSTEM
          </Link>
          <Link href="/register" style={{ background: pColor, color: "black", textDecoration: "none", padding: "10px 25px", borderRadius: "20px", fontWeight: "bold", display: "flex", alignItems: "center" }}>
            JOIN PLATFORM <ArrowRight size={16} style={{ marginLeft: "10px" }} />
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main style={{ maxWidth: "1200px", margin: "0 auto", padding: "100px 20px", textAlign: "center" }}>
        <h2 style={{ fontSize: "56px", fontWeight: "900", margin: "0 0 20px", lineHeight: "1.1" }}>
          Transform Your <span style={{ color: pColor }}>Studio Business</span> <br /> 
          Into A Digital Empire.
        </h2>
        <p style={{ color: "#888", fontSize: "18px", maxWidth: "600px", margin: "0 auto 50px", lineHeight: "1.6" }}>
          Book-Noow adalah ekosistem manajemen Reservasi, Konsolidasi Finansial Cabang, 
          & Penagihan level korporasi yang dibangun khusus untuk Founder Hair Studio & Barbershop Modern.
        </p>

        <Link href="/register" style={{ display: 'inline-block', background: "white", color: "black", fontSize: "18px", fontWeight: "900", padding: "20px 40px", borderRadius: "50px", textDecoration: "none", textTransform: "uppercase", letterSpacing: "1px", boxShadow: `0 20px 50px rgba(255,255,255,0.2)` }}>
          Start Your Digital Legacy
        </Link>
      </main>

      {/* Features Value Proposition */}
      <div style={{ background: "#0a0a0a", padding: "100px 20px", borderTop: "1px solid #222" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "30px" }}>
           
           <div style={{ background: "#111", padding: "40px", borderRadius: "30px", border: `1px solid rgba(255,215,0,0.2)` }}>
              <Globe size={40} color={pColor} style={{ marginBottom: "20px" }} />
              <h3 style={{ fontSize: "20px", fontWeight: "bold", margin: "0 0 10px", color: "white" }}>White-Label Platform</h3>
              <p style={{ color: "#888", fontSize: "14px", lineHeight: "1.6" }}>
                 Studio Anda akan memiliki Domain URL & sistem UI mandiri layaknya memiliki aplikasi jutaan dolar Anda sendiri.
              </p>
           </div>

           <div style={{ background: "#111", padding: "40px", borderRadius: "30px", border: `1px solid rgba(255,215,0,0.2)` }}>
              <BarChart size={40} color={pColor} style={{ marginBottom: "20px" }} />
              <h3 style={{ fontSize: "20px", fontWeight: "bold", margin: "0 0 10px", color: "white" }}>HQ Consolidation Engine</h3>
              <p style={{ color: "#888", fontSize: "14px", lineHeight: "1.6" }}>
                 Laporan laba rugi, gaji kapster per kepala, & omset dari puluhan cabang dikonsolidasikan seketika untuk para C-Level (Owner).
              </p>
           </div>

           <div style={{ background: "#111", padding: "40px", borderRadius: "30px", border: `1px solid rgba(255,215,0,0.2)` }}>
              <Shield size={40} color={pColor} style={{ marginBottom: "20px" }} />
              <h3 style={{ fontSize: "20px", fontWeight: "bold", margin: "0 0 10px", color: "white" }}>The Ultimate Kill Switch</h3>
              <p style={{ color: "#888", fontSize: "14px", lineHeight: "1.6" }}>
                 Batas keamanan otoritas ganda. Atur fitur mana yang boleh disentuh staf, kapan saja, di mana saja dari Ruang Kendali Dewa Anda.
              </p>
           </div>

        </div>
      </div>

      {/* Footer Info / PT Portfolio */}
      <footer style={{ background: "#000", padding: "50px 20px", textAlign: "center", borderTop: "1px solid #333" }}>
         <p style={{ margin: "0 0 10px", color: pColor, fontSize: "16px", fontWeight: "900", fontStyle:'italic' }}>PT PLATFORM BERSAMA (BOOK-NOOW ENTERPRISE)</p>
         <p style={{ color: "#666", fontSize: "12px", maxWidth: "400px", margin: "0 auto" }}>
           Engineered with Precision for Barbershop Franchise Scale. <br/> 
           © {new Date().getFullYear()} Corporate Systems Architecture. All Rights Reserved.
         </p>
      </footer>

    </div>
  );
}