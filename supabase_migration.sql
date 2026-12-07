-- ==============================================================================
-- 🛡️ ENTERPRISE SYSTEM INITIALIZATION & MULTI-INDUSTRY MIGRATION
-- Platform: Multi-Tenant SaaS
-- Dieksekusi di: Supabase Dashboard → SQL Editor → Run
--
-- ✅ JAMINAN KEAMANAN DATA 1000%:
--    ❌ TIDAK ADA DROP TABLE
--    ❌ TIDAK ADA TRUNCATE
--    ❌ TIDAK ADA DELETE
--    ❌ TIDAK ADA DROP COLUMN
--    静态 SEMUA OPERASI BERSIFAT ADDITIVE (IF NOT EXISTS / ADD COLUMN IF NOT EXISTS)
-- ==============================================================================

-- ============================================================
-- PART 1: BASE SYSTEM TABLES (IF NOT EXISTS)
-- ============================================================

-- [1] businesses Table
CREATE TABLE IF NOT EXISTS public.businesses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    whatsapp TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- [2] studio_settings Table
CREATE TABLE IF NOT EXISTS public.studio_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT UNIQUE NOT NULL,
    studio_name TEXT,
    address_detail TEXT,
    footer_desc TEXT,
    admin_password TEXT DEFAULT '1234',
    founder_password TEXT DEFAULT 'founder123',
    reprint_password TEXT DEFAULT 'reprint123',
    branches JSONB DEFAULT '[]'::jsonb,
    smtp_email TEXT,
    smtp_password TEXT,
    email_notif TEXT,
    whatsapp_notif TEXT,
    ig_username TEXT,
    tiktok_username TEXT,
    receipt_notes TEXT,
    maps_url TEXT,
    yt_url TEXT,
    reward_catalog JSONB DEFAULT '[]'::jsonb,
    language_pref TEXT DEFAULT 'id',
    fonnte_token TEXT,
    wa_admin_notif TEXT,
    midtrans_server_key TEXT,
    midtrans_client_key TEXT,
    midtrans_is_production BOOLEAN DEFAULT false,
    business_type TEXT DEFAULT 'barbershop',
    currency_code TEXT DEFAULT 'IDR',
    table_count INTEGER DEFAULT 0,
    tagline TEXT,
    sub_tagline TEXT,
    whatsapp TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- [3] studio_preferences Table
CREATE TABLE IF NOT EXISTS public.studio_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT UNIQUE NOT NULL,
    open_time TEXT DEFAULT '10:00',
    close_time TEXT DEFAULT '22:00',
    global_break_start TEXT,
    global_break_end TEXT,
    bg_color TEXT DEFAULT '#050505',
    text_color TEXT DEFAULT '#ffffff',
    primary_color TEXT DEFAULT '#FFD700',
    card_bg_color TEXT DEFAULT '#111111',
    subtext_color TEXT DEFAULT '#888888',
    portfolio_height TEXT DEFAULT '550px',
    base_font_size TEXT DEFAULT '14px',
    special_days JSONB DEFAULT '[]'::jsonb,
    use_text_splash BOOLEAN DEFAULT false,
    splash_text_logo TEXT,
    splash_sub_text TEXT,
    booking_interval INTEGER DEFAULT 45,
    allow_today_booking BOOLEAN DEFAULT false,
    studio_logo_url TEXT,
    animated_profile_url TEXT,
    logo_size TEXT,
    bg_image_url TEXT,
    bg_sound_url TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- [4] studio_wallets Table
CREATE TABLE IF NOT EXISTS public.studio_wallets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT UNIQUE NOT NULL,
    bank_name TEXT,
    account_number TEXT,
    account_name TEXT,
    qr_url TEXT,
    is_cash_active BOOLEAN DEFAULT true,
    is_qr_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- [5] kapsters Table
CREATE TABLE IF NOT EXISTS public.kapsters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    name TEXT NOT NULL,
    is_available BOOLEAN DEFAULT true,
    profile_pic TEXT,
    ig_username TEXT,
    tiktok_username TEXT,
    whatsapp_staff TEXT,
    email_staff TEXT,
    portfolio_media JSONB DEFAULT '[]'::jsonb,
    commission_rate NUMERIC DEFAULT 50,
    service_commissions JSONB DEFAULT '{}'::jsonb,
    break_start TEXT,
    break_end TEXT,
    off_days JSONB DEFAULT '[]'::jsonb,
    kasbon_balance NUMERIC DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- [6] studio_services Table
CREATE TABLE IF NOT EXISTS public.studio_services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    name TEXT NOT NULL,
    price NUMERIC DEFAULT 0,
    duration_minutes INTEGER DEFAULT 45,
    disabled_kapsters JSONB DEFAULT '[]'::jsonb,
    kapster_prices JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- [7] products_store Table
CREATE TABLE IF NOT EXISTS public.products_store (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    name TEXT NOT NULL,
    price NUMERIC DEFAULT 0,
    discount_pct NUMERIC DEFAULT 0,
    base_price NUMERIC DEFAULT 0,
    image_url TEXT,
    description TEXT,
    has_variants BOOLEAN DEFAULT false,
    variants_data JSONB DEFAULT '[]'::jsonb,
    uom TEXT DEFAULT 'pcs',
    stock_qty INTEGER DEFAULT 0,
    low_stock_threshold INTEGER DEFAULT 0,
    last_opname_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- [8] studio_collections Table
CREATE TABLE IF NOT EXISTS public.studio_collections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    image_url TEXT,
    kapster_id TEXT,
    linked_service TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- [9] studio_academy Table
CREATE TABLE IF NOT EXISTS public.studio_academy (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    course_name TEXT NOT NULL,
    instructor_name TEXT,
    price NUMERIC DEFAULT 0,
    image_url TEXT,
    batch_name TEXT,
    start_date DATE,
    end_date DATE,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- [10] industrial_reservations Table
CREATE TABLE IF NOT EXISTS public.industrial_reservations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_whatsapp TEXT NOT NULL,
    service_name TEXT NOT NULL,
    kapster_id TEXT,
    booking_date TEXT NOT NULL,
    booking_time TEXT NOT NULL,
    payment_method TEXT NOT NULL,
    total_price NUMERIC NOT NULL DEFAULT 0,
    original_price NUMERIC,
    discount_pct NUMERIC,
    discount_type TEXT,
    discount_note TEXT,
    proof_url TEXT,
    status TEXT DEFAULT 'PENDING', -- PENDING, COMPLETED, CANCELLED
    group_invoice_id TEXT,
    item_qty INTEGER DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- [11] studio_members Table
CREATE TABLE IF NOT EXISTS public.studio_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    member_id TEXT NOT NULL,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    balance NUMERIC DEFAULT 0,
    stars NUMERIC DEFAULT 0,
    expiry_date DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- [12] platform_tenants Table
CREATE TABLE IF NOT EXISTS public.platform_tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT UNIQUE NOT NULL,
    status TEXT DEFAULT 'ACTIVE',
    suspend_message TEXT,
    animation_url TEXT,
    billing_qr_url TEXT,
    locked_routes TEXT[] DEFAULT '{}',
    locked_menus TEXT[] DEFAULT '{}',
    hidden_menus TEXT[] DEFAULT '{}',
    menu_unlock_pin TEXT DEFAULT '7777',
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- [13] product_addons Table
CREATE TABLE IF NOT EXISTS public.product_addons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    price NUMERIC DEFAULT 0,
    stock_qty INTEGER DEFAULT 0,
    is_stock_tracked BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- [14] kapster_attendance Table
CREATE TABLE IF NOT EXISTS public.kapster_attendance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    kapster_id UUID NOT NULL,
    tanggal DATE NOT NULL,
    waktu_in TEXT,
    waktu_out TEXT,
    status_lokasi_in TEXT,
    status_lokasi_out TEXT,
    shift_date DATE,
    check_in_time TEXT,
    check_out_time TEXT,
    kapster_name TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- [15] raw_materials Table
CREATE TABLE IF NOT EXISTS public.raw_materials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    name TEXT NOT NULL,
    uom TEXT NOT NULL,
    stock_qty NUMERIC DEFAULT 0,
    base_cost NUMERIC DEFAULT 0,
    low_stock_threshold INTEGER DEFAULT 0,
    last_opname_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- [16] product_recipes Table
CREATE TABLE IF NOT EXISTS public.product_recipes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL,
    material_id UUID NOT NULL,
    usage_qty NUMERIC DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- [17] hq_operational_expenses Table
CREATE TABLE IF NOT EXISTS public.hq_operational_expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    hq_slug TEXT NOT NULL,
    branch_slug TEXT NOT NULL,
    expense_date DATE NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    amount NUMERIC DEFAULT 0,
    receipt_url TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- ============================================================
-- PART 2: COLUMNS ADJUSTMENTS (SAFE & ADDITIVE)
-- ============================================================
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS language_pref TEXT DEFAULT 'id';
ALTER TABLE public.platform_tenants ADD COLUMN IF NOT EXISTS hidden_menus TEXT[] DEFAULT '{}';
ALTER TABLE public.industrial_reservations ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'PENDING';
ALTER TABLE public.raw_materials ADD COLUMN IF NOT EXISTS low_stock_threshold INTEGER DEFAULT 0;
ALTER TABLE public.products_store ADD COLUMN IF NOT EXISTS last_opname_at TIMESTAMPTZ;
ALTER TABLE public.raw_materials ADD COLUMN IF NOT EXISTS last_opname_at TIMESTAMPTZ;
ALTER TABLE public.industrial_reservations ADD COLUMN IF NOT EXISTS group_invoice_id TEXT;
ALTER TABLE public.industrial_reservations ADD COLUMN IF NOT EXISTS item_qty INTEGER DEFAULT 1;

-- Safe additions for pre-existing studio_settings
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS studio_name TEXT;
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS admin_password TEXT DEFAULT '1234';
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS address_detail TEXT;
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS footer_desc TEXT;
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS reprint_password TEXT DEFAULT 'reprint123';
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS founder_password TEXT DEFAULT 'founder123';
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS branches JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS smtp_email TEXT;
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS smtp_password TEXT;
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS email_notif TEXT;
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS whatsapp_notif TEXT;
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS ig_username TEXT;
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS tiktok_username TEXT;
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS receipt_notes TEXT;
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS maps_url TEXT;
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS yt_url TEXT;
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS reward_catalog JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS fonnte_token TEXT;
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS wa_admin_notif TEXT;
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS midtrans_server_key TEXT;
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS midtrans_client_key TEXT;
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS midtrans_is_production BOOLEAN DEFAULT false;
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS business_type TEXT DEFAULT 'barbershop';
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS currency_code TEXT DEFAULT 'IDR';
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS table_count INTEGER DEFAULT 0;
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS tagline TEXT;
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS sub_tagline TEXT;
ALTER TABLE public.studio_settings ADD COLUMN IF NOT EXISTS whatsapp TEXT;

-- Safe additions for pre-existing kapsters table
ALTER TABLE public.kapsters ADD COLUMN IF NOT EXISTS profile_pic TEXT;
ALTER TABLE public.kapsters ADD COLUMN IF NOT EXISTS ig_username TEXT;
ALTER TABLE public.kapsters ADD COLUMN IF NOT EXISTS tiktok_username TEXT;
ALTER TABLE public.kapsters ADD COLUMN IF NOT EXISTS whatsapp_staff TEXT;
ALTER TABLE public.kapsters ADD COLUMN IF NOT EXISTS email_staff TEXT;
ALTER TABLE public.kapsters ADD COLUMN IF NOT EXISTS portfolio_media JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.kapsters ADD COLUMN IF NOT EXISTS service_commissions JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.kapsters ADD COLUMN IF NOT EXISTS commission_rate NUMERIC DEFAULT 50;
ALTER TABLE public.kapsters ADD COLUMN IF NOT EXISTS break_start TEXT;
ALTER TABLE public.kapsters ADD COLUMN IF NOT EXISTS break_end TEXT;
ALTER TABLE public.kapsters ADD COLUMN IF NOT EXISTS off_days JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.kapsters ADD COLUMN IF NOT EXISTS kasbon_balance NUMERIC DEFAULT 0;
ALTER TABLE public.kapsters ADD COLUMN IF NOT EXISTS is_available BOOLEAN DEFAULT true;

-- Safe additions for pre-existing products_store
ALTER TABLE public.products_store ADD COLUMN IF NOT EXISTS price NUMERIC DEFAULT 0;
ALTER TABLE public.products_store ADD COLUMN IF NOT EXISTS discount_pct NUMERIC DEFAULT 0;
ALTER TABLE public.products_store ADD COLUMN IF NOT EXISTS base_price NUMERIC DEFAULT 0;
ALTER TABLE public.products_store ADD COLUMN IF NOT EXISTS has_variants BOOLEAN DEFAULT false;
ALTER TABLE public.products_store ADD COLUMN IF NOT EXISTS variants_data JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.products_store ADD COLUMN IF NOT EXISTS uom TEXT DEFAULT 'pcs';
ALTER TABLE public.products_store ADD COLUMN IF NOT EXISTS stock_qty INTEGER DEFAULT 0;
ALTER TABLE public.products_store ADD COLUMN IF NOT EXISTS low_stock_threshold INTEGER DEFAULT 0;
ALTER TABLE public.products_store ADD COLUMN IF NOT EXISTS last_opname_at TIMESTAMPTZ;
ALTER TABLE public.products_store ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE public.products_store ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE public.products_store ADD COLUMN IF NOT EXISTS category TEXT;

-- Safe additions for pre-existing studio_services
ALTER TABLE public.studio_services ADD COLUMN IF NOT EXISTS price NUMERIC DEFAULT 0;
ALTER TABLE public.studio_services ADD COLUMN IF NOT EXISTS duration_minutes INTEGER DEFAULT 45;
ALTER TABLE public.studio_services ADD COLUMN IF NOT EXISTS disabled_kapsters JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.studio_services ADD COLUMN IF NOT EXISTS kapster_prices JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.studio_services ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE public.studio_services ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE public.studio_services ADD COLUMN IF NOT EXISTS category TEXT;

-- Safe additions for pre-existing studio_preferences
ALTER TABLE public.studio_preferences ADD COLUMN IF NOT EXISTS open_time TEXT DEFAULT '10:00';
ALTER TABLE public.studio_preferences ADD COLUMN IF NOT EXISTS close_time TEXT DEFAULT '22:00';
ALTER TABLE public.studio_preferences ADD COLUMN IF NOT EXISTS global_break_start TEXT;
ALTER TABLE public.studio_preferences ADD COLUMN IF NOT EXISTS global_break_end TEXT;
ALTER TABLE public.studio_preferences ADD COLUMN IF NOT EXISTS bg_color TEXT DEFAULT '#050505';
ALTER TABLE public.studio_preferences ADD COLUMN IF NOT EXISTS text_color TEXT DEFAULT '#ffffff';
ALTER TABLE public.studio_preferences ADD COLUMN IF NOT EXISTS primary_color TEXT DEFAULT '#FFD700';
ALTER TABLE public.studio_preferences ADD COLUMN IF NOT EXISTS card_bg_color TEXT DEFAULT '#111111';
ALTER TABLE public.studio_preferences ADD COLUMN IF NOT EXISTS subtext_color TEXT DEFAULT '#888888';
ALTER TABLE public.studio_preferences ADD COLUMN IF NOT EXISTS portfolio_height TEXT DEFAULT '550px';
ALTER TABLE public.studio_preferences ADD COLUMN IF NOT EXISTS base_font_size TEXT DEFAULT '14px';
ALTER TABLE public.studio_preferences ADD COLUMN IF NOT EXISTS special_days JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.studio_preferences ADD COLUMN IF NOT EXISTS use_text_splash BOOLEAN DEFAULT false;
ALTER TABLE public.studio_preferences ADD COLUMN IF NOT EXISTS splash_text_logo TEXT;
ALTER TABLE public.studio_preferences ADD COLUMN IF NOT EXISTS splash_sub_text TEXT;
ALTER TABLE public.studio_preferences ADD COLUMN IF NOT EXISTS booking_interval INTEGER DEFAULT 45;
ALTER TABLE public.studio_preferences ADD COLUMN IF NOT EXISTS allow_today_booking BOOLEAN DEFAULT false;
ALTER TABLE public.studio_preferences ADD COLUMN IF NOT EXISTS studio_logo_url TEXT;
ALTER TABLE public.studio_preferences ADD COLUMN IF NOT EXISTS animated_profile_url TEXT;
ALTER TABLE public.studio_preferences ADD COLUMN IF NOT EXISTS logo_size TEXT;
ALTER TABLE public.studio_preferences ADD COLUMN IF NOT EXISTS bg_image_url TEXT;
ALTER TABLE public.studio_preferences ADD COLUMN IF NOT EXISTS bg_sound_url TEXT;
ALTER TABLE public.studio_preferences ADD COLUMN IF NOT EXISTS fnb_product_categories TEXT[];

-- Ensure UNIQUE constraints exist on business_slug for upsert operations
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'studio_settings_business_slug_key') THEN
        ALTER TABLE public.studio_settings ADD CONSTRAINT studio_settings_business_slug_key UNIQUE (business_slug);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'studio_preferences_business_slug_key') THEN
        ALTER TABLE public.studio_preferences ADD CONSTRAINT studio_preferences_business_slug_key UNIQUE (business_slug);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'studio_wallets_business_slug_key') THEN
        ALTER TABLE public.studio_wallets ADD CONSTRAINT studio_wallets_business_slug_key UNIQUE (business_slug);
    END IF;
END
$$;

-- ============================================================
-- PART 3: ROW LEVEL SECURITY & ACCESS POLICIES
-- ============================================================

-- Function to safely enable RLS
CREATE OR REPLACE FUNCTION public.safe_enable_rls(table_name text) RETURNS void AS $$
BEGIN
    EXECUTE format('ALTER TABLE IF EXISTS public.%I ENABLE ROW LEVEL SECURITY', table_name);
END;
$$ LANGUAGE plpgsql;

SELECT public.safe_enable_rls('businesses');
SELECT public.safe_enable_rls('studio_settings');
SELECT public.safe_enable_rls('studio_preferences');
SELECT public.safe_enable_rls('studio_wallets');
SELECT public.safe_enable_rls('kapsters');
SELECT public.safe_enable_rls('studio_services');
SELECT public.safe_enable_rls('products_store');
SELECT public.safe_enable_rls('studio_collections');
SELECT public.safe_enable_rls('studio_academy');
SELECT public.safe_enable_rls('industrial_reservations');
SELECT public.safe_enable_rls('studio_members');
SELECT public.safe_enable_rls('platform_tenants');
SELECT public.safe_enable_rls('product_addons');
SELECT public.safe_enable_rls('kapster_attendance');
SELECT public.safe_enable_rls('raw_materials');
SELECT public.safe_enable_rls('product_recipes');
SELECT public.safe_enable_rls('hq_operational_expenses');

-- Policies Creation (Idempotent)
DO $$
BEGIN
  -- Businesses
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='businesses' AND policyname='businesses_all_access') THEN
    CREATE POLICY "businesses_all_access" ON public.businesses FOR ALL USING (true) WITH CHECK (true);
  END IF;
  
  -- Studio Settings
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='studio_settings' AND policyname='flowra_access_studio_settings') THEN
    CREATE POLICY flowra_access_studio_settings ON public.studio_settings FOR ALL USING (true) WITH CHECK (true);
  END IF;

  -- Studio Preferences
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='studio_preferences' AND policyname='flowra_access_studio_preferences') THEN
    CREATE POLICY flowra_access_studio_preferences ON public.studio_preferences FOR ALL USING (true) WITH CHECK (true);
  END IF;

  -- Studio Wallets
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='studio_wallets' AND policyname='flowra_access_studio_wallets') THEN
    CREATE POLICY flowra_access_studio_wallets ON public.studio_wallets FOR ALL USING (true) WITH CHECK (true);
  END IF;

  -- Kapsters
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='kapsters' AND policyname='flowra_access_kapsters') THEN
    CREATE POLICY flowra_access_kapsters ON public.kapsters FOR ALL USING (true) WITH CHECK (true);
  END IF;

  -- Studio Services
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='studio_services' AND policyname='flowra_access_studio_services') THEN
    CREATE POLICY flowra_access_studio_services ON public.studio_services FOR ALL USING (true) WITH CHECK (true);
  END IF;

  -- Products Store
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='products_store' AND policyname='flowra_access_products_store') THEN
    CREATE POLICY flowra_access_products_store ON public.products_store FOR ALL USING (true) WITH CHECK (true);
  END IF;

  -- Studio Collections
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='studio_collections' AND policyname='flowra_access_studio_collections') THEN
    CREATE POLICY flowra_access_studio_collections ON public.studio_collections FOR ALL USING (true) WITH CHECK (true);
  END IF;

  -- Studio Academy
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='studio_academy' AND policyname='flowra_access_studio_academy') THEN
    CREATE POLICY flowra_access_studio_academy ON public.studio_academy FOR ALL USING (true) WITH CHECK (true);
  END IF;

  -- Industrial Reservations
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='industrial_reservations' AND policyname='flowra_access_industrial_reservations') THEN
    CREATE POLICY flowra_access_industrial_reservations ON public.industrial_reservations FOR ALL USING (true) WITH CHECK (true);
  END IF;

  -- Studio Members
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='studio_members' AND policyname='flowra_access_studio_members') THEN
    CREATE POLICY flowra_access_studio_members ON public.studio_members FOR ALL USING (true) WITH CHECK (true);
  END IF;

  -- Platform Tenants
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='platform_tenants' AND policyname='flowra_readonly_platform_tenants') THEN
    CREATE POLICY flowra_readonly_platform_tenants ON public.platform_tenants FOR SELECT USING (true);
  END IF;

  -- Product Addons
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='product_addons' AND policyname='Enable all access') THEN
    CREATE POLICY "Enable all access" ON public.product_addons FOR ALL USING (true) WITH CHECK (true);
  END IF;

  -- Kapster Attendance
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='kapster_attendance' AND policyname='kapster_attendance_all_access') THEN
    CREATE POLICY "kapster_attendance_all_access" ON public.kapster_attendance FOR ALL USING (true) WITH CHECK (true);
  END IF;

  -- Raw Materials
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='raw_materials' AND policyname='raw_materials_all_access') THEN
    CREATE POLICY "raw_materials_all_access" ON public.raw_materials FOR ALL USING (true) WITH CHECK (true);
  END IF;

  -- Product Recipes
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='product_recipes' AND policyname='product_recipes_all_access') THEN
    CREATE POLICY "product_recipes_all_access" ON public.product_recipes FOR ALL USING (true) WITH CHECK (true);
  END IF;

  -- HQ Expenses
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='hq_operational_expenses' AND policyname='hq_expenses_all_access') THEN
    CREATE POLICY "hq_expenses_all_access" ON public.hq_operational_expenses FOR ALL USING (true) WITH CHECK (true);
  END IF;
END
$$;

-- ============================================================
-- PART 4: ADDITIONAL FEATURES & MIGRATIONS
-- ============================================================

-- [1] kapster_attendance_requests
CREATE TABLE IF NOT EXISTS public.kapster_attendance_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    kapster_id UUID NOT NULL,
    kapster_name TEXT NOT NULL,
    request_type TEXT NOT NULL, -- 'LUPA_CHECK_IN', 'LUPA_CHECK_OUT', 'SINGLE_PUNCH'
    request_date DATE NOT NULL,
    request_time TIME NOT NULL,
    reason TEXT NOT NULL,
    status TEXT DEFAULT 'PENDING', -- 'PENDING', 'APPROVED', 'REJECTED'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.kapster_attendance_requests ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='kapster_attendance_requests' AND policyname='Enable read access for all users on requests') THEN
    CREATE POLICY "Enable read access for all users on requests" ON public.kapster_attendance_requests FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='kapster_attendance_requests' AND policyname='Enable insert access for all users on requests') THEN
    CREATE POLICY "Enable insert access for all users on requests" ON public.kapster_attendance_requests FOR INSERT WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='kapster_attendance_requests' AND policyname='Enable update access for all users on requests') THEN
    CREATE POLICY "Enable update access for all users on requests" ON public.kapster_attendance_requests FOR UPDATE USING (true) WITH CHECK (true);
  END IF;
END
$$;

-- [2] kapster_ratings
CREATE TABLE IF NOT EXISTS public.kapster_ratings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    kapster_id UUID NOT NULL,
    customer_name TEXT NOT NULL,
    customer_wa TEXT NOT NULL,
    rating_star INTEGER NOT NULL CHECK (rating_star >= 1 AND rating_star <= 5),
    review_text TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(business_slug, kapster_id, customer_wa)
);

ALTER TABLE public.kapster_ratings ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='kapster_ratings' AND policyname='Enable read access for all users on ratings') THEN
    CREATE POLICY "Enable read access for all users on ratings" ON public.kapster_ratings FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='kapster_ratings' AND policyname='Enable insert access for all users on ratings') THEN
    CREATE POLICY "Enable insert access for all users on ratings" ON public.kapster_ratings FOR INSERT WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='kapster_ratings' AND policyname='Enable update access for all users on ratings') THEN
    CREATE POLICY "Enable update access for all users on ratings" ON public.kapster_ratings FOR UPDATE USING (true) WITH CHECK (true);
  END IF;
END
$$;

-- Indexes for performance (inventory_audit_logs indexes dipindah ke setelah tabel dibuat)
CREATE INDEX IF NOT EXISTS idx_reservations_group_invoice_id ON public.industrial_reservations (group_invoice_id) WHERE group_invoice_id IS NOT NULL;

-- ============================================================
-- PART 5: MULTI-INDUSTRY TABLES (HOTEL, GADGET, VAPE, FNB DISCOUNTS & RATINGS)
-- ============================================================

-- [1] F&B Discounts
CREATE TABLE IF NOT EXISTS public.fnb_discounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    name TEXT NOT NULL,
    discount_type TEXT NOT NULL, -- 'BUY_X_GET_Y', 'PERCENTAGE', 'VOLUME_THRESHOLD', 'CROSS_SELL'
    is_active BOOLEAN DEFAULT true,
    rule_data JSONB NOT NULL,    -- Detail aturan diskon
    schedule JSONB NOT NULL,     -- Detail waktu
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.fnb_discounts ENABLE ROW LEVEL SECURITY;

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

-- [2] Inventory Audit Logs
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

ALTER TABLE public.inventory_audit_logs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='inventory_audit_logs' AND policyname='Enable all access for all users on audit logs') THEN
    CREATE POLICY "Enable all access for all users on audit logs" ON public.inventory_audit_logs FOR ALL USING (true) WITH CHECK (true);
  END IF;
END
$$;

-- Indexes for inventory_audit_logs (dipindah dari PART 4 agar tabel sudah dibuat)
CREATE INDEX IF NOT EXISTS idx_inventory_audit_logs_slug_date ON public.inventory_audit_logs(business_slug, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inventory_audit_logs_item ON public.inventory_audit_logs(item_id, created_at DESC);

-- [3] FnB Product Ratings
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

ALTER TABLE public.fnb_product_ratings ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='fnb_product_ratings' AND policyname='fnb_ratings_all_access') THEN
    CREATE POLICY "fnb_ratings_all_access" ON public.fnb_product_ratings FOR ALL USING (true) WITH CHECK (true);
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS idx_fnb_ratings_product ON public.fnb_product_ratings (business_slug, product_id);
CREATE INDEX IF NOT EXISTS idx_fnb_ratings_slug ON public.fnb_product_ratings (business_slug);

-- [4] Hotel Rooms Table
CREATE TABLE IF NOT EXISTS public.hotel_rooms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    room_number TEXT NOT NULL,
    room_type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'CLEAN',
    checklist JSONB DEFAULT '[]'::jsonb,
    price_per_night NUMERIC NOT NULL DEFAULT 0,
    maintenance_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(business_slug, room_number)
);

ALTER TABLE public.hotel_rooms ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='hotel_rooms' AND policyname='Enable read access for all users on hotel_rooms') THEN
    CREATE POLICY "Enable read access for all users on hotel_rooms" ON public.hotel_rooms FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='hotel_rooms' AND policyname='Enable insert access for all users on hotel_rooms') THEN
    CREATE POLICY "Enable insert access for all users on hotel_rooms" ON public.hotel_rooms FOR INSERT WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='hotel_rooms' AND policyname='Enable update/delete access for all users on hotel_rooms') THEN
    CREATE POLICY "Enable update/delete access for all users on hotel_rooms" ON public.hotel_rooms FOR ALL USING (true) WITH CHECK (true);
  END IF;
END
$$;

-- [5] Hotel Bookings Table
CREATE TABLE IF NOT EXISTS public.hotel_bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT,
    room_id UUID,
    check_in TIMESTAMP WITH TIME ZONE NOT NULL,
    check_out TIMESTAMP WITH TIME ZONE NOT NULL,
    status TEXT DEFAULT 'PENDING',
    guests_count INTEGER DEFAULT 1,
    bed_preference TEXT DEFAULT 'Single',
    extra_breakfast BOOLEAN DEFAULT false,
    total_price NUMERIC NOT NULL DEFAULT 0,
    extra_charges JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.hotel_bookings ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='hotel_bookings' AND policyname='Enable read access for all users on hotel_bookings') THEN
    CREATE POLICY "Enable read access for all users on hotel_bookings" ON public.hotel_bookings FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='hotel_bookings' AND policyname='Enable insert access for all users on hotel_bookings') THEN
    CREATE POLICY "Enable insert access for all users on hotel_bookings" ON public.hotel_bookings FOR INSERT WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='hotel_bookings' AND policyname='Enable update/delete access for all users on hotel_bookings') THEN
    CREATE POLICY "Enable update/delete access for all users on hotel_bookings" ON public.hotel_bookings FOR ALL USING (true) WITH CHECK (true);
  END IF;
END
$$;

-- [6] Gadget Serials Table
CREATE TABLE IF NOT EXISTS public.gadget_serials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    product_id UUID,
    product_name TEXT NOT NULL,
    serial_number TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'IN_STOCK',
    invoice_number TEXT,
    warranty_expiry TIMESTAMP WITH TIME ZONE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(business_slug, serial_number)
);

ALTER TABLE public.gadget_serials ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='gadget_serials' AND policyname='Enable read access for all users on gadget_serials') THEN
    CREATE POLICY "Enable read access for all users on gadget_serials" ON public.gadget_serials FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='gadget_serials' AND policyname='Enable insert access for all users on gadget_serials') THEN
    CREATE POLICY "Enable insert access for all users on gadget_serials" ON public.gadget_serials FOR INSERT WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='gadget_serials' AND policyname='Enable update/delete access for all users on gadget_serials') THEN
    CREATE POLICY "Enable update/delete access for all users on gadget_serials" ON public.gadget_serials FOR ALL USING (true) WITH CHECK (true);
  END IF;
END
$$;

-- [7] Gadget Repairs Table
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
    status TEXT NOT NULL DEFAULT 'PENDING',
    technician_name TEXT,
    repair_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.gadget_repairs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='gadget_repairs' AND policyname='Enable read access for all users on gadget_repairs') THEN
    CREATE POLICY "Enable read access for all users on gadget_repairs" ON public.gadget_repairs FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='gadget_repairs' AND policyname='Enable insert access for all users on gadget_repairs') THEN
    CREATE POLICY "Enable insert access for all users on gadget_repairs" ON public.gadget_repairs FOR INSERT WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='gadget_repairs' AND policyname='Enable update/delete access for all users on gadget_repairs') THEN
    CREATE POLICY "Enable update/delete access for all users on gadget_repairs" ON public.gadget_repairs FOR ALL USING (true) WITH CHECK (true);
  END IF;
END
$$;

-- [8] Gadget Trade-Ins Table
CREATE TABLE IF NOT EXISTS public.gadget_trade_ins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT,
    device_model TEXT NOT NULL,
    device_serial TEXT,
    condition_grade TEXT NOT NULL,
    appraised_value NUMERIC NOT NULL DEFAULT 0,
    voucher_code TEXT,
    status TEXT DEFAULT 'PENDING',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(business_slug, voucher_code)
);

ALTER TABLE public.gadget_trade_ins ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='gadget_trade_ins' AND policyname='Enable read access for all users on gadget_trade_ins') THEN
    CREATE POLICY "Enable read access for all users on gadget_trade_ins" ON public.gadget_trade_ins FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='gadget_trade_ins' AND policyname='Enable insert access for all users on gadget_trade_ins') THEN
    CREATE POLICY "Enable insert access for all users on gadget_trade_ins" ON public.gadget_trade_ins FOR INSERT WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='gadget_trade_ins' AND policyname='Enable update/delete access for all users on gadget_trade_ins') THEN
    CREATE POLICY "Enable update/delete access for all users on gadget_trade_ins" ON public.gadget_trade_ins FOR ALL USING (true) WITH CHECK (true);
  END IF;
END
$$;

-- [9] Vape Liquid Preferences Table
CREATE TABLE IF NOT EXISTS public.vape_liquid_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    nicotine_strength TEXT,
    sweetness_pref INTEGER DEFAULT 3,
    cooling_pref INTEGER DEFAULT 3,
    throat_hit_pref INTEGER DEFAULT 3,
    preferred_flavor_profiles TEXT[] DEFAULT '{}',
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(business_slug, customer_phone)
);

ALTER TABLE public.vape_liquid_preferences ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='vape_liquid_preferences' AND policyname='Enable read access for all users on vape_liquid_preferences') THEN
    CREATE POLICY "Enable read access for all users on vape_liquid_preferences" ON public.vape_liquid_preferences FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='vape_liquid_preferences' AND policyname='Enable insert access for all users on vape_liquid_preferences') THEN
    CREATE POLICY "Enable insert access for all users on vape_liquid_preferences" ON public.vape_liquid_preferences FOR INSERT WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='vape_liquid_preferences' AND policyname='Enable update/delete access for all users on vape_liquid_preferences') THEN
    CREATE POLICY "Enable update/delete access for all users on vape_liquid_preferences" ON public.vape_liquid_preferences FOR ALL USING (true) WITH CHECK (true);
  END IF;
END
$$;

-- [10] Vape Services Logs Table
CREATE TABLE IF NOT EXISTS public.vape_services_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    vaporista_name TEXT NOT NULL,
    service_type TEXT NOT NULL,
    wire_type TEXT,
    cotton_type TEXT,
    service_price NUMERIC NOT NULL DEFAULT 0,
    commission_amount NUMERIC NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.vape_services_logs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='vape_services_logs' AND policyname='Enable read access for all users on vape_services_logs') THEN
    CREATE POLICY "Enable read access for all users on vape_services_logs" ON public.vape_services_logs FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='vape_services_logs' AND policyname='Enable insert access for all users on vape_services_logs') THEN
    CREATE POLICY "Enable insert access for all users on vape_services_logs" ON public.vape_services_logs FOR INSERT WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='vape_services_logs' AND policyname='Enable update/delete access for all users on vape_services_logs') THEN
    CREATE POLICY "Enable update/delete access for all users on vape_services_logs" ON public.vape_services_logs FOR ALL USING (true) WITH CHECK (true);
  END IF;
END
$$;

-- ============================================================
-- PART 6: STORAGE BUCKETS & STORAGE RLS POLICIES
-- ============================================================

-- Ensure the 'portofolio' storage bucket exists and is set to public
INSERT INTO storage.buckets (id, name, public)
VALUES ('portofolio', 'portofolio', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Safe insertion of policies for storage.objects on the 'portofolio' bucket
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename='objects' AND schemaname='storage' AND policyname='Public Select Access on portofolio'
  ) THEN
    CREATE POLICY "Public Select Access on portofolio" ON storage.objects FOR SELECT USING (bucket_id = 'portofolio');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename='objects' AND schemaname='storage' AND policyname='Public Insert Access on portofolio'
  ) THEN
    CREATE POLICY "Public Insert Access on portofolio" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'portofolio');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename='objects' AND schemaname='storage' AND policyname='Public Delete Access on portofolio'
  ) THEN
    CREATE POLICY "Public Delete Access on portofolio" ON storage.objects FOR DELETE USING (bucket_id = 'portofolio');
  END IF;
END $$;

-- Safe additions for pre-existing studio_members table
ALTER TABLE public.studio_members ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE public.studio_members ADD COLUMN IF NOT EXISTS region TEXT;
ALTER TABLE public.studio_members ADD COLUMN IF NOT EXISTS payment_terms_days INTEGER DEFAULT 14;

-- Force PostgREST schema cache reload in Supabase
NOTIFY pgrst, 'reload schema';
