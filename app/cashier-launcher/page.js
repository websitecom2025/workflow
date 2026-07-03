"use client";
// ✅ CASHIER LAUNCHER PAGE
// URL: /cashier-launcher
// Purpose: Halaman khusus yang bertindak sebagai "jembatan" PWA.
//          Ketika user Add to Home Screen dari halaman INI,
//          icon di homescreen akan selalu buka /cashier-launcher
//          yang kemudian redirect ke /{slug}/cashier secara otomatis.
//
// Keunggulan vs pendekatan sebelumnya:
//   - URL-nya FIXED (/cashier-launcher) — user tidak perlu tahu slug
//   - Selalu redirect ke slug yang tersimpan di localStorage
//   - Jika slug belum ada, tampilkan form input slug yang sederhana
//   - Manifest.json start_url diupdate ke /cashier-launcher

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

export default function CashierLauncher() {
  const router = useRouter();
  const [status, setStatus] = useState("loading"); // loading | redirecting | input
  const [slugInput, setSlugInput] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    // ✅ PWA ROTATION UNLOCK: Bebaskan orientasi layar agar landscape bisa digunakan
    // Penting untuk kasir yang menggunakan tablet dalam mode landscape
    try {
      if (screen?.orientation?.unlock) {
        screen.orientation.unlock();
      }
    } catch (_) { /* Abaikan jika API tidak tersedia (tidak semua browser mendukung) */ }

    const initRedirect = async () => {
      try {
        const savedPath = localStorage.getItem("flowra_cashier_pwa_path");
        if (savedPath && savedPath.trim() !== "") {
          setStatus("redirecting");
          window.location.replace(savedPath.trim());
          return;
        }

        const savedSlug = localStorage.getItem("flowra_cashier_pwa_slug");
        if (savedSlug && savedSlug.trim() !== "") {
          setStatus("redirecting");
          const cleanSlug = savedSlug.trim().toLowerCase();

          const { data } = await supabase
            .from("studio_settings")
            .select("business_type")
            .eq("business_slug", cleanSlug)
            .maybeSingle();

          let targetPath = `/${cleanSlug}/cashier`;
          if (data?.business_type === "fnb") {
            targetPath = `/${cleanSlug}/cashier-fnb`;
          } else if (data?.business_type === "hotel") {
            targetPath = `/${cleanSlug}/cashier-hotel`;
          } else if (data?.business_type === "gadget") {
            targetPath = `/${cleanSlug}/cashier-gadget`;
          } else if (data?.business_type === "vape") {
            targetPath = `/${cleanSlug}/cashier-vape`;
          } else if (data?.business_type === "surfing") {
            targetPath = `/${cleanSlug}/cashier-surfing`;
          }

          localStorage.setItem("flowra_cashier_pwa_path", targetPath);
          window.location.replace(targetPath);
        } else {
          // Slug belum tersimpan — tampilkan form input
          setStatus("input");
        }
      } catch (_) {
        // localStorage atau network tidak tersedia — tampilkan form input
        setStatus("input");
      }
    };

    initRedirect();
  }, []);

  const handleGoToCashier = async () => {
    const slug = slugInput.trim().toLowerCase();
    if (!slug) {
      setError("Masukkan ID Studio (slug) terlebih dahulu.");
      return;
    }
    setStatus("redirecting");
    try {
      localStorage.setItem("flowra_cashier_pwa_slug", slug);

      const { data } = await supabase
        .from("studio_settings")
        .select("business_type")
        .eq("business_slug", slug)
        .maybeSingle();

      let targetPath = `/${slug}/cashier`;
      if (data?.business_type === "fnb") {
        targetPath = `/${slug}/cashier-fnb`;
      } else if (data?.business_type === "hotel") {
        targetPath = `/${slug}/cashier-hotel`;
      } else if (data?.business_type === "gadget") {
        targetPath = `/${slug}/cashier-gadget`;
      } else if (data?.business_type === "vape") {
        targetPath = `/${slug}/cashier-vape`;
      } else if (data?.business_type === "surfing") {
        targetPath = `/${slug}/cashier-surfing`;
      }

      localStorage.setItem("flowra_cashier_pwa_path", targetPath);
      window.location.replace(targetPath);
    } catch (err) {
      // Fallback jika offline/gagal
      window.location.replace(`/${slug}/cashier`);
    }
  };

  // ── UI: Loading / Redirecting ────────────────────────────────────────────
  if (status === "loading" || status === "redirecting") {
    return (
      <div
        style={{
          minHeight: "100dvh",
          background: "#050505",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 20,
          fontFamily: "'Inter', sans-serif",
          color: "white",
        }}
      >
        {/* Spinning logo */}
        <div
          style={{
            width: 80,
            height: 80,
            borderRadius: 20,
            border: "3px solid rgba(255,215,0,0.15)",
            borderTop: "3px solid #FFD700",
            animation: "spin 0.9s linear infinite",
          }}
        />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        <div style={{ textAlign: "center" }}>
          <div
            style={{ fontSize: 16, fontWeight: 700, color: "#FFD700", marginBottom: 6 }}
          >
            Membuka Kasir...
          </div>
          <div style={{ fontSize: 12, color: "#555" }}>
            Mohon tunggu sebentar
          </div>
        </div>
      </div>
    );
  }

  // ── UI: Input Slug (jika belum pernah setup) ─────────────────────────────
  return (
    <div
      style={{
        minHeight: "100dvh",
        background: "#050505",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "30px 20px",
        fontFamily: "'Inter', sans-serif",
        color: "white",
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 360,
          background: "rgba(15,15,15,0.98)",
          border: "1px solid rgba(255,215,0,0.25)",
          borderRadius: 24,
          padding: "32px 28px",
          boxShadow: "0 20px 60px rgba(0,0,0,0.7)",
        }}
      >
        {/* Icon */}
        <div
          style={{
            width: 64,
            height: 64,
            background: "rgba(255,215,0,0.1)",
            borderRadius: 16,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 28,
            marginBottom: 20,
            border: "1px solid rgba(255,215,0,0.3)",
          }}
        >
          🏪
        </div>

        <h1
          style={{
            margin: "0 0 8px",
            fontSize: 20,
            fontWeight: 800,
            color: "#FFD700",
            letterSpacing: -0.3,
          }}
        >
          Flowra Kasir
        </h1>
        <p style={{ margin: "0 0 24px", fontSize: 13, color: "#666", lineHeight: 1.5 }}>
          Masukkan <strong style={{ color: "#aaa" }}>ID Studio</strong> Anda untuk
          melanjutkan ke halaman kasir.
        </p>

        {/* Input */}
        <div style={{ marginBottom: 16 }}>
          <label
            style={{
              display: "block",
              fontSize: 11,
              fontWeight: 700,
              color: "#555",
              letterSpacing: 1,
              textTransform: "uppercase",
              marginBottom: 8,
            }}
          >
            ID Studio (Slug)
          </label>
          <input
            type="text"
            value={slugInput}
            onChange={(e) => {
              setSlugInput(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
              setError("");
            }}
            onKeyDown={(e) => e.key === "Enter" && handleGoToCashier()}
            placeholder="contoh: marinazahraputri"
            autoComplete="off"
            autoCapitalize="none"
            style={{
              width: "100%",
              background: "#0a0a0a",
              border: `1px solid ${error ? "rgba(255,68,68,0.6)" : "rgba(255,255,255,0.08)"}`,
              borderRadius: 12,
              padding: "14px 16px",
              color: "white",
              fontSize: 15,
              outline: "none",
              fontFamily: "monospace",
              letterSpacing: 0.5,
              boxSizing: "border-box",
              transition: "border-color 0.2s",
            }}
            onFocus={(e) =>
              (e.target.style.borderColor = "rgba(255,215,0,0.5)")
            }
            onBlur={(e) =>
              (e.target.style.borderColor = error
                ? "rgba(255,68,68,0.6)"
                : "rgba(255,255,255,0.08)")
            }
          />
          {error && (
            <div style={{ marginTop: 6, fontSize: 11, color: "#ff6b6b" }}>
              {error}
            </div>
          )}
        </div>

        {/* Button */}
        <button
          onClick={handleGoToCashier}
          style={{
            width: "100%",
            background: "linear-gradient(135deg, #FFD700, #FFA500)",
            color: "#000",
            border: "none",
            borderRadius: 12,
            padding: "15px",
            fontWeight: 800,
            fontSize: 15,
            cursor: "pointer",
            letterSpacing: 0.3,
            boxShadow: "0 4px 20px rgba(255,215,0,0.3)",
          }}
        >
          Buka Kasir →
        </button>

        <p style={{ margin: "20px 0 0", fontSize: 11, color: "#333", textAlign: "center", lineHeight: 1.6 }}>
          ID Studio dapat dilihat di URL halaman kasir Anda.{" "}
          <br />Contoh: flowraofficial.vercel.app/
          <strong style={{ color: "#555" }}>marinazahraputri</strong>/cashier
        </p>
      </div>
    </div>
  );
}
