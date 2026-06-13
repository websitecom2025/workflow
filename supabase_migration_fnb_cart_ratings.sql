-- ==============================================================================
-- 🛒 FnB CART & RATING MIGRATION
-- Platform: Multi-Tenant SaaS (Flowra Official)
-- Dieksekusi di: Supabase Dashboard → SQL Editor → Run
--
-- ✅ JAMINAN KEAMANAN DATA 1000%:
--    ❌ TIDAK ADA DROP TABLE
--    ❌ TIDAK ADA TRUNCATE
--    ❌ TIDAK ADA DELETE
--    ❌ TIDAK ADA DROP COLUMN
--    ✅ SEMUA OPERASI BERSIFAT ADDITIVE (IF NOT EXISTS)
-- ==============================================================================

-- ==============================================================================
-- 📦 BAGIAN 1: Multi-Item Cart Support di industrial_reservations
-- group_invoice_id: mengelompokkan semua item dalam 1 sesi checkout
-- item_qty: jumlah item yang dipesan customer (default 1)
-- ==============================================================================

ALTER TABLE public.industrial_reservations
  ADD COLUMN IF NOT EXISTS group_invoice_id TEXT;

ALTER TABLE public.industrial_reservations
  ADD COLUMN IF NOT EXISTS item_qty INTEGER DEFAULT 1;

-- Index untuk query grouping lebih cepat
CREATE INDEX IF NOT EXISTS idx_reservations_group_invoice_id
  ON public.industrial_reservations (group_invoice_id)
  WHERE group_invoice_id IS NOT NULL;

-- ==============================================================================
-- ⭐ BAGIAN 2: FnB Product Ratings Table
-- customer bisa rating produk tanpa login,
-- tapi 1 nomor HP hanya bisa 1 rating per produk per bisnis
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.fnb_product_ratings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    product_id UUID NOT NULL,
    product_name TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    stars INTEGER NOT NULL CHECK (stars >= 1 AND stars <= 5),
    comment TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,

    -- 🛡️ ANTI-SPAM: 1 rating per produk per nomor HP per bisnis
    UNIQUE(business_slug, product_id, customer_phone)
);

-- Aktifkan RLS
ALTER TABLE public.fnb_product_ratings ENABLE ROW LEVEL SECURITY;

-- Buat policy idempotent
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename='fnb_product_ratings'
    AND policyname='fnb_ratings_all_access'
  ) THEN
    CREATE POLICY "fnb_ratings_all_access" ON public.fnb_product_ratings
      FOR ALL USING (true) WITH CHECK (true);
  END IF;
END
$$;

-- Index untuk query rating per produk lebih cepat
CREATE INDEX IF NOT EXISTS idx_fnb_ratings_product
  ON public.fnb_product_ratings (business_slug, product_id);

CREATE INDEX IF NOT EXISTS idx_fnb_ratings_slug
  ON public.fnb_product_ratings (business_slug);

-- ==============================================================================
-- ✅ SELESAI — Jalankan di Supabase SQL Editor
-- ==============================================================================
