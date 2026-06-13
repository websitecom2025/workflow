-- ==============================================================================
-- 🛡️ F&B DISCOUNT & PROMOTION DATABASE MIGRATION
-- Platform: Multi-Tenant SaaS
-- Dieksekusi di: Supabase Dashboard → SQL Editor → Run
--
-- ✅ JAMINAN KEAMANAN DATA 1000%:
--    ❌ TIDAK ADA DROP TABLE
--    ❌ TIDAK ADA TRUNCATE
--    ❌ TIDAK ADA DELETE
--    ❌ TIDAK ADA DROP COLUMN
--    ✅ SEMUA OPERASI BERSIFAT ADDITIVE
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.fnb_discounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    name TEXT NOT NULL,
    discount_type TEXT NOT NULL, -- 'BUY_X_GET_Y', 'PERCENTAGE', 'VOLUME_THRESHOLD', 'CROSS_SELL'
    is_active BOOLEAN DEFAULT true,
    rule_data JSONB NOT NULL,    -- Detail aturan diskon (buy_qty, get_qty, buy_product_ids, get_product_ids, discount_pct, dll)
    schedule JSONB NOT NULL,     -- Detail waktu (start_date, end_date, start_time, end_time, days)
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Aktifkan Row Level Security (RLS)
ALTER TABLE public.fnb_discounts ENABLE ROW LEVEL SECURITY;

-- Buat Access Policies untuk fnb_discounts
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='fnb_discounts' AND policyname='Enable read access for all users') THEN
    CREATE POLICY "Enable read access for all users" ON public.fnb_discounts FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='fnb_discounts' AND policyname='Enable insert access for all users') THEN
    CREATE POLICY "Enable insert access for all users" ON public.fnb_discounts FOR INSERT WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='fnb_discounts' AND policyname='Enable update access for all users') THEN
    CREATE POLICY "Enable update access for all users" ON public.fnb_discounts FOR UPDATE USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='fnb_discounts' AND policyname='Enable delete access for all users') THEN
    CREATE POLICY "Enable delete access for all users" ON public.fnb_discounts FOR DELETE USING (true);
  END IF;
END
$$;

-- ==============================================================================
-- 📦 INVENTORY AUDIT LOGS DATABASE TABLE & POLICIES
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.inventory_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    item_type TEXT NOT NULL,      -- 'PRODUCT', 'RAW_MATERIAL'
    item_id UUID,
    item_name TEXT NOT NULL,
    previous_stock INTEGER NOT NULL,
    new_stock INTEGER NOT NULL,
    adjustment_qty INTEGER NOT NULL,
    reason_code TEXT NOT NULL,     -- 'RESTOCK', 'DAMAGED', 'LOST', 'ADJUSTMENT'
    notes TEXT,
    reported_by TEXT NOT NULL DEFAULT 'SYSTEM',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Aktifkan Row Level Security (RLS)
ALTER TABLE public.inventory_audit_logs ENABLE ROW LEVEL SECURITY;

-- Buat Access Policies untuk inventory_audit_logs
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='inventory_audit_logs' AND policyname='Enable all access for all users on audit logs') THEN
    CREATE POLICY "Enable all access for all users on audit logs" ON public.inventory_audit_logs FOR ALL USING (true) WITH CHECK (true);
  END IF;
END
$$;

-- ==============================================================================
-- 🛒 CART & RATING MIGRATION APPENDED
-- ==============================================================================

-- 1. group_invoice_id: grouping multi-item cart per 1 transaksi
ALTER TABLE public.industrial_reservations
  ADD COLUMN IF NOT EXISTS group_invoice_id TEXT;

ALTER TABLE public.industrial_reservations
  ADD COLUMN IF NOT EXISTS item_qty INTEGER DEFAULT 1;

-- Index untuk query grouping lebih cepat
CREATE INDEX IF NOT EXISTS idx_reservations_group_invoice_id
  ON public.industrial_reservations (group_invoice_id)
  WHERE group_invoice_id IS NOT NULL;

-- 2. Rating tabel produk FnB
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

