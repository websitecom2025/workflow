-- ==============================================================================
-- 🛡️ ENTERPRISE DATABASE MIGRATION — HOTEL GLOBAL (HOSPITALITY)
-- Platform: Multi-Tenant SaaS
-- ✅ 100% AMAN & ADDITIVE: Hanya CREATE TABLE IF NOT EXISTS & POLICY IF NOT EXISTS
-- ==============================================================================

-- [1] hotel_rooms Table
CREATE TABLE IF NOT EXISTS public.hotel_rooms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    room_number TEXT NOT NULL,
    room_type TEXT NOT NULL, -- Standard, Deluxe, Suite, etc.
    status TEXT NOT NULL DEFAULT 'CLEAN', -- DIRTY, CLEANING, INSPECTING, CLEAN, MAINTENANCE
    checklist JSONB DEFAULT '[]'::jsonb, -- checklist items for SOP check
    price_per_night NUMERIC NOT NULL DEFAULT 0,
    maintenance_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(business_slug, room_number)
);

-- RLS & Policies for hotel_rooms
ALTER TABLE public.hotel_rooms ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='hotel_rooms' AND policyname='Enable read access for all users on hotel_rooms') THEN
    EXECUTE 'CREATE POLICY "Enable read access for all users on hotel_rooms" ON public.hotel_rooms FOR SELECT USING (true)';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='hotel_rooms' AND policyname='Enable insert access for all users on hotel_rooms') THEN
    EXECUTE 'CREATE POLICY "Enable insert access for all users on hotel_rooms" ON public.hotel_rooms FOR INSERT WITH CHECK (true)';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='hotel_rooms' AND policyname='Enable update/delete access for all users on hotel_rooms') THEN
    EXECUTE 'CREATE POLICY "Enable update/delete access for all users on hotel_rooms" ON public.hotel_rooms FOR ALL USING (true) WITH CHECK (true)';
  END IF;
  RAISE NOTICE '✅ hotel_rooms: RLS and policies configured';
END
$$;

-- [2] hotel_bookings Table
CREATE TABLE IF NOT EXISTS public.hotel_bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_slug TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT,
    room_id UUID,
    check_in TIMESTAMP WITH TIME ZONE NOT NULL,
    check_out TIMESTAMP WITH TIME ZONE NOT NULL,
    status TEXT DEFAULT 'PENDING', -- PENDING, CHECKED_IN, CHECKED_OUT, CANCELLED
    guests_count INTEGER DEFAULT 1,
    bed_preference TEXT DEFAULT 'Single', -- Single, Double, Twin
    extra_breakfast BOOLEAN DEFAULT false,
    total_price NUMERIC NOT NULL DEFAULT 0,
    extra_charges JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- RLS & Policies for hotel_bookings
ALTER TABLE public.hotel_bookings ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='hotel_bookings' AND policyname='Enable read access for all users on hotel_bookings') THEN
    EXECUTE 'CREATE POLICY "Enable read access for all users on hotel_bookings" ON public.hotel_bookings FOR SELECT USING (true)';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='hotel_bookings' AND policyname='Enable insert access for all users on hotel_bookings') THEN
    EXECUTE 'CREATE POLICY "Enable insert access for all users on hotel_bookings" ON public.hotel_bookings FOR INSERT WITH CHECK (true)';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='hotel_bookings' AND policyname='Enable update/delete access for all users on hotel_bookings') THEN
    EXECUTE 'CREATE POLICY "Enable update/delete access for all users on hotel_bookings" ON public.hotel_bookings FOR ALL USING (true) WITH CHECK (true)';
  END IF;
  RAISE NOTICE '✅ hotel_bookings: RLS and policies configured';
END
$$;
