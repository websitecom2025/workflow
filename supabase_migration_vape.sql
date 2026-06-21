-- ==============================================================================
-- 🛡️ ENTERPRISE DATABASE MIGRATION — TOKO VAPE (VAPE SHOP & LIQUID LOUNGE)
-- Platform: Multi-Tenant SaaS
-- ✅ 100% AMAN & ADDITIVE: Hanya CREATE TABLE IF NOT EXISTS & POLICY IF NOT EXISTS
-- ==============================================================================

-- [1] vape_liquid_preferences Table
CREATE TABLE IF NOT EXISTS public.vape_liquid_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    nicotine_strength TEXT, -- Freebase (3mg, 6mg) or Saltnic (30mg, 50mg)
    sweetness_pref INTEGER DEFAULT 3, -- 1-5
    cooling_pref INTEGER DEFAULT 3, -- 1-5
    throat_hit_pref INTEGER DEFAULT 3, -- 1-5
    preferred_flavor_profiles TEXT[] DEFAULT '{}', -- Sweet, Creamy, Menthol, Fruity
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(business_slug, customer_phone)
);

-- RLS & Policies for vape_liquid_preferences
ALTER TABLE public.vape_liquid_preferences ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='vape_liquid_preferences' AND policyname='Enable read access for all users on vape_liquid_preferences') THEN
    EXECUTE 'CREATE POLICY "Enable read access for all users on vape_liquid_preferences" ON public.vape_liquid_preferences FOR SELECT USING (true)';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='vape_liquid_preferences' AND policyname='Enable insert access for all users on vape_liquid_preferences') THEN
    EXECUTE 'CREATE POLICY "Enable insert access for all users on vape_liquid_preferences" ON public.vape_liquid_preferences FOR INSERT WITH CHECK (true)';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='vape_liquid_preferences' AND policyname='Enable update/delete access for all users on vape_liquid_preferences') THEN
    EXECUTE 'CREATE POLICY "Enable update/delete access for all users on vape_liquid_preferences" ON public.vape_liquid_preferences FOR ALL USING (true) WITH CHECK (true)';
  END IF;
  RAISE NOTICE '✅ vape_liquid_preferences: RLS and policies configured';
END
$$;

-- [2] vape_services_logs Table
CREATE TABLE IF NOT EXISTS public.vape_services_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    vaporista_name TEXT NOT NULL,
    service_type TEXT NOT NULL, -- Recoil, Rewick, Cleaning, Full Service
    wire_type TEXT,
    cotton_type TEXT,
    service_price NUMERIC NOT NULL DEFAULT 0,
    commission_amount NUMERIC NOT NULL DEFAULT 0, -- 40% of service price
    status TEXT NOT NULL DEFAULT 'PENDING', -- PENDING, IN_PROGRESS, QC, COMPLETED, CANCELLED
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- RLS & Policies for vape_services_logs
ALTER TABLE public.vape_services_logs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='vape_services_logs' AND policyname='Enable read access for all users on vape_services_logs') THEN
    EXECUTE 'CREATE POLICY "Enable read access for all users on vape_services_logs" ON public.vape_services_logs FOR SELECT USING (true)';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='vape_services_logs' AND policyname='Enable insert access for all users on vape_services_logs') THEN
    EXECUTE 'CREATE POLICY "Enable insert access for all users on vape_services_logs" ON public.vape_services_logs FOR INSERT WITH CHECK (true)';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='vape_services_logs' AND policyname='Enable update/delete access for all users on vape_services_logs') THEN
    EXECUTE 'CREATE POLICY "Enable update/delete access for all users on vape_services_logs" ON public.vape_services_logs FOR ALL USING (true) WITH CHECK (true)';
  END IF;
  RAISE NOTICE '✅ vape_services_logs: RLS and policies configured';
END
$$;
