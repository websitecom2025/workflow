-- ==============================================================================
-- 🛡️ ENTERPRISE DATABASE MIGRATION — TOKO GADGET (HANDPHONE & LAPTOP)
-- Platform: Multi-Tenant SaaS
-- ✅ 100% AMAN & ADDITIVE: Hanya CREATE TABLE IF NOT EXISTS & POLICY IF NOT EXISTS
-- ==============================================================================

-- [1] gadget_serials Table
CREATE TABLE IF NOT EXISTS public.gadget_serials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    product_id UUID, -- References products_store(id) if needed
    product_name TEXT NOT NULL, -- Cache name for redundancy
    serial_number TEXT NOT NULL, -- IMEI or SN
    status TEXT NOT NULL DEFAULT 'IN_STOCK', -- IN_STOCK, SOLD, RESERVED, DEFECTIVE
    invoice_number TEXT,
    warranty_expiry TIMESTAMP WITH TIME ZONE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(business_slug, serial_number)
);

-- RLS & Policies for gadget_serials
ALTER TABLE public.gadget_serials ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='gadget_serials' AND policyname='Enable read access for all users on gadget_serials') THEN
    EXECUTE 'CREATE POLICY "Enable read access for all users on gadget_serials" ON public.gadget_serials FOR SELECT USING (true)';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='gadget_serials' AND policyname='Enable insert access for all users on gadget_serials') THEN
    EXECUTE 'CREATE POLICY "Enable insert access for all users on gadget_serials" ON public.gadget_serials FOR INSERT WITH CHECK (true)';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='gadget_serials' AND policyname='Enable update/delete access for all users on gadget_serials') THEN
    EXECUTE 'CREATE POLICY "Enable update/delete access for all users on gadget_serials" ON public.gadget_serials FOR ALL USING (true) WITH CHECK (true)';
  END IF;
  RAISE NOTICE '✅ gadget_serials: RLS and policies configured';
END
$$;

-- [2] gadget_repairs Table
CREATE TABLE IF NOT EXISTS public.gadget_repairs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    device_name TEXT NOT NULL,
    device_serial TEXT,
    issue_description TEXT NOT NULL,
    estimated_cost NUMERIC DEFAULT 0,
    actual_cost NUMERIC DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'PENDING', -- PENDING, DIAGNOSING, REPAIRING, QC, READY, COMPLETED, CANCELLED
    technician_name TEXT,
    repair_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- RLS & Policies for gadget_repairs
ALTER TABLE public.gadget_repairs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='gadget_repairs' AND policyname='Enable read access for all users on gadget_repairs') THEN
    EXECUTE 'CREATE POLICY "Enable read access for all users on gadget_repairs" ON public.gadget_repairs FOR SELECT USING (true)';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='gadget_repairs' AND policyname='Enable insert access for all users on gadget_repairs') THEN
    EXECUTE 'CREATE POLICY "Enable insert access for all users on gadget_repairs" ON public.gadget_repairs FOR INSERT WITH CHECK (true)';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='gadget_repairs' AND policyname='Enable update/delete access for all users on gadget_repairs') THEN
    EXECUTE 'CREATE POLICY "Enable update/delete access for all users on gadget_repairs" ON public.gadget_repairs FOR ALL USING (true) WITH CHECK (true)';
  END IF;
  RAISE NOTICE '✅ gadget_repairs: RLS and policies configured';
END
$$;

-- [3] gadget_trade_ins Table
CREATE TABLE IF NOT EXISTS public.gadget_trade_ins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT,
    device_model TEXT NOT NULL,
    device_serial TEXT,
    condition_grade TEXT NOT NULL, -- Grade A, B, C, D
    appraised_value NUMERIC NOT NULL DEFAULT 0,
    voucher_code TEXT,
    status TEXT DEFAULT 'PENDING', -- PENDING, COMPLETED, CANCELLED
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(business_slug, voucher_code)
);

-- RLS & Policies for gadget_trade_ins
ALTER TABLE public.gadget_trade_ins ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='gadget_trade_ins' AND policyname='Enable read access for all users on gadget_trade_ins') THEN
    EXECUTE 'CREATE POLICY "Enable read access for all users on gadget_trade_ins" ON public.gadget_trade_ins FOR SELECT USING (true)';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='gadget_trade_ins' AND policyname='Enable insert access for all users on gadget_trade_ins') THEN
    EXECUTE 'CREATE POLICY "Enable insert access for all users on gadget_trade_ins" ON public.gadget_trade_ins FOR INSERT WITH CHECK (true)';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='gadget_trade_ins' AND policyname='Enable update/delete access for all users on gadget_trade_ins') THEN
    EXECUTE 'CREATE POLICY "Enable update/delete access for all users on gadget_trade_ins" ON public.gadget_trade_ins FOR ALL USING (true) WITH CHECK (true)';
  END IF;
  RAISE NOTICE '✅ gadget_trade_ins: RLS and policies configured';
END
$$;
