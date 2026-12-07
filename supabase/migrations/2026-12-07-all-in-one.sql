-- ============================================================================
-- FLOWRA / WORKFLOW — MIGRATION ALL-IN-ONE (idempotent)
-- Digenerate dari skema live project Supabase ftjlhopqkctyfhjmtcmp
-- + seluruh file SQL di repo, digabung jadi satu file yang aman dijalankan
-- berulang kali (IF NOT EXISTS / CREATE OR REPLACE / guard DO block).
--
-- Isi: 48 tabel, 11 foreign key, 17 index, 5 fungsi,
--      RLS + policy permisif, GRANT lengkap untuk anon/authenticated/service_role.
-- Cara pakai: Supabase Dashboard -> SQL Editor -> tempel seluruh file -> Run.
-- ============================================================================

create extension if not exists pgcrypto;
create extension if not exists "uuid-ossp";
grant usage on schema public to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 1. TABEL
-- ---------------------------------------------------------------------------
create table if not exists public."attendance" (
  "id" uuid not null default gen_random_uuid(),
  "staff_id" uuid not null,
  "latitude" double precision not null,
  "longitude" double precision not null,
  "accuracy_m" integer not null,
  "distance_m" double precision not null default 0,
  "verdict" text not null default 'tolak',
  "check_in_type" text not null default 'check_in',
  "check_in_at" timestamptz,
  "check_out_at" timestamptz,
  "branch_id" uuid,
  "created_at" timestamptz not null default now(),
  primary key ("id")
);
create table if not exists public."businesses" (
  "id" uuid not null default gen_random_uuid(),
  "name" text not null,
  "slug" text not null,
  "whatsapp" text,
  "created_at" timestamptz not null default now(),
  primary key ("id")
);
create table if not exists public."fabrics" (
  "id" uuid not null default gen_random_uuid(),
  "name" text not null,
  "type" text not null,
  "width" numeric not null,
  "cost_price" numeric not null,
  "selling_price" numeric not null,
  "stock_m" numeric default 0,
  "created_at" timestamptz default now(),
  "photo_url" text,
  "description" text,
  primary key ("id")
);
create table if not exists public."fnb_discounts" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "name" text not null,
  "discount_type" text not null,
  "is_active" boolean default true,
  "rule_data" jsonb not null,
  "schedule" jsonb not null,
  "created_at" timestamptz not null default timezone('utc'::text, now()),
  primary key ("id")
);
create table if not exists public."fnb_product_ratings" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "product_id" uuid not null,
  "product_name" text not null,
  "customer_name" text not null,
  "customer_phone" text not null,
  "stars" integer not null,
  "comment" text,
  "created_at" timestamptz not null default now(),
  primary key ("id")
);
create table if not exists public."gadget_repairs" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "customer_name" text not null,
  "customer_phone" text not null,
  "device_name" text not null,
  "device_serial" text,
  "issue_description" text not null,
  "estimated_cost" numeric default 0,
  "actual_cost" numeric default 0,
  "status" text not null default 'PENDING',
  "technician_name" text,
  "repair_notes" text,
  "created_at" timestamptz not null default timezone('utc'::text, now()),
  primary key ("id")
);
create table if not exists public."gadget_serials" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "product_id" uuid,
  "product_name" text not null,
  "serial_number" text not null,
  "status" text not null default 'IN_STOCK',
  "invoice_number" text,
  "warranty_expiry" timestamptz,
  "notes" text,
  "created_at" timestamptz not null default timezone('utc'::text, now()),
  primary key ("id")
);
create table if not exists public."gadget_trade_ins" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "customer_name" text not null,
  "customer_phone" text,
  "device_model" text not null,
  "device_serial" text,
  "condition_grade" text not null,
  "appraised_value" numeric not null default 0,
  "voucher_code" text,
  "status" text default 'PENDING',
  "created_at" timestamptz not null default timezone('utc'::text, now()),
  primary key ("id")
);
create table if not exists public."hotel_bookings" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "customer_name" text not null,
  "customer_phone" text,
  "room_id" uuid,
  "check_in" timestamptz not null,
  "check_out" timestamptz not null,
  "status" text default 'PENDING',
  "guests_count" integer default 1,
  "bed_preference" text default 'Single',
  "extra_breakfast" boolean default false,
  "total_price" numeric not null default 0,
  "extra_charges" jsonb,
  "created_at" timestamptz not null default timezone('utc'::text, now()),
  primary key ("id")
);
create table if not exists public."hotel_rooms" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "room_number" text not null,
  "room_type" text not null,
  "status" text not null default 'CLEAN',
  "checklist" jsonb,
  "price_per_night" numeric not null default 0,
  "maintenance_notes" text,
  "created_at" timestamptz not null default timezone('utc'::text, now()),
  primary key ("id")
);
create table if not exists public."hq_operational_expenses" (
  "id" uuid not null default gen_random_uuid(),
  "hq_slug" text not null,
  "branch_slug" text not null,
  "expense_date" date not null,
  "category" text not null,
  "description" text,
  "amount" numeric default 0,
  "receipt_url" text,
  "created_at" timestamptz not null default now(),
  primary key ("id")
);
create table if not exists public."industrial_reservations" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "customer_name" text not null,
  "customer_whatsapp" text not null,
  "service_name" text not null,
  "kapster_id" text,
  "booking_date" text not null,
  "booking_time" text not null,
  "payment_method" text not null,
  "total_price" numeric not null default 0,
  "original_price" numeric,
  "discount_pct" numeric,
  "discount_type" text,
  "discount_note" text,
  "proof_url" text,
  "status" text default 'PENDING',
  "group_invoice_id" text,
  "item_qty" integer default 1,
  "created_at" timestamptz not null default now(),
  "member_id" text,
  "stars_earned" numeric default 0,
  "discount_total" numeric default 0,
  "balance_used" numeric default 0,
  "promo_snapshot" jsonb,
  primary key ("id")
);
create table if not exists public."inventory_audit_logs" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "item_type" text not null,
  "item_id" uuid,
  "item_name" text not null,
  "previous_stock" integer not null,
  "new_stock" integer not null,
  "adjustment_qty" integer not null,
  "reason_code" text not null,
  "notes" text,
  "reported_by" text not null default 'SYSTEM',
  "created_at" timestamptz not null default timezone('utc'::text, now()),
  primary key ("id")
);
create table if not exists public."kapster_attendance" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "kapster_id" uuid not null,
  "tanggal" date not null,
  "waktu_in" text,
  "waktu_out" text,
  "status_lokasi_in" text,
  "status_lokasi_out" text,
  "shift_date" date,
  "check_in_time" text,
  "check_out_time" text,
  "kapster_name" text,
  "created_at" timestamptz not null default now(),
  primary key ("id")
);
create table if not exists public."kapster_attendance_requests" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "kapster_id" uuid not null,
  "kapster_name" text not null,
  "request_type" text not null,
  "request_date" date not null,
  "request_time" time not null,
  "reason" text not null,
  "status" text default 'PENDING',
  "created_at" timestamptz not null default timezone('utc'::text, now()),
  primary key ("id")
);
create table if not exists public."kapster_ratings" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "kapster_id" uuid not null,
  "customer_name" text not null,
  "customer_wa" text not null,
  "rating_star" integer not null,
  "review_text" text,
  "created_at" timestamptz not null default timezone('utc'::text, now()),
  primary key ("id")
);
create table if not exists public."kapsters" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "name" text not null,
  "is_available" boolean default true,
  "profile_pic" text,
  "ig_username" text,
  "tiktok_username" text,
  "whatsapp_staff" text,
  "email_staff" text,
  "portfolio_media" jsonb,
  "commission_rate" numeric default 50,
  "service_commissions" jsonb,
  "break_start" text,
  "break_end" text,
  "off_days" jsonb,
  "kasbon_balance" numeric default 0,
  "created_at" timestamptz not null default now(),
  primary key ("id")
);
create table if not exists public."leads" (
  "id" uuid not null default gen_random_uuid(),
  "customer_name" text,
  "customer_phone" text,
  "calculation_summary" jsonb,
  "status" text default 'new',
  "created_at" timestamptz default now(),
  primary key ("id")
);
create table if not exists public."member_ledger" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "member_uuid" uuid not null,
  "currency" text not null,
  "delta" numeric not null,
  "kind" text not null,
  "ref_id" text not null,
  "balance_after" numeric not null,
  "note" text,
  "created_at" timestamptz not null default now(),
  primary key ("id")
);
create table if not exists public."member_otps" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "phone" text not null,
  "email" text,
  "name" text,
  "purpose" text not null,
  "code_hash" text not null,
  "attempts" integer not null default 0,
  "ip" text,
  "user_agent" text,
  "expires_at" timestamptz not null,
  "consumed_at" timestamptz,
  "created_at" timestamptz not null default now(),
  primary key ("id")
);
create table if not exists public."member_reward_claims" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "member_uuid" uuid not null,
  "reward_id" text,
  "reward_name" text not null,
  "stars_spent" numeric not null,
  "claim_code" text not null,
  "status" text not null default 'ISSUED',
  "created_at" timestamptz not null default now(),
  "redeemed_at" timestamptz,
  primary key ("id")
);
create table if not exists public."member_sessions" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "member_uuid" uuid not null,
  "token_hash" text not null,
  "expires_at" timestamptz not null,
  "revoked_at" timestamptz,
  "last_seen_at" timestamptz,
  "created_at" timestamptz not null default now(),
  primary key ("id")
);
create table if not exists public."member_topups" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "member_uuid" uuid not null,
  "amount" numeric not null,
  "method" text not null,
  "status" text not null default 'PENDING',
  "proof_url" text,
  "midtrans_order_id" text,
  "paid_at" timestamptz,
  "verified_by" text,
  "notes" text,
  "created_at" timestamptz not null default now(),
  primary key ("id")
);
create table if not exists public."monthly_payroll_summary" (
  "run_date" text,
  "total_staff" bigint,
  "total_base_salary" numeric,
  "total_attendance_bonus" numeric,
  "total_loyalty_bonus" numeric,
  "total_service_commission" numeric,
  "total_earnings" numeric,
  "total_deductions" numeric,
  "total_net_salary" numeric,
  "confirmed_runs" bigint,
  "paid_runs" bigint
);
create table if not exists public."payroll_item_summary" (
  "payroll_run_id" uuid,
  "category" text,
  "total_amount" numeric,
  "item_count" bigint
);
create table if not exists public."payroll_items" (
  "id" uuid not null default gen_random_uuid(),
  "payroll_run_id" uuid not null,
  "staff_id" uuid not null,
  "description" text not null,
  "amount" numeric not null,
  "category" text not null,
  "calculation_method" text,
  "rate_percentage" numeric,
  "base_amount" numeric,
  "created_at" timestamptz not null default now(),
  primary key ("id")
);
create table if not exists public."payroll_runs" (
  "id" uuid not null default gen_random_uuid(),
  "staff_id" uuid not null,
  "run_date" text not null,
  "base_salary" numeric not null default 0,
  "attendance_bonus" numeric not null default 0,
  "loyalty_bonus" numeric not null default 0,
  "service_commission" numeric not null default 0,
  "total_earnings" numeric not null default 0,
  "bpjs_deduction" numeric not null default 0,
  "tax_deduction" numeric not null default 0,
  "other_deductions" numeric not null default 0,
  "total_deductions" numeric not null default 0,
  "net_salary" numeric not null default 0,
  "status" text not null default 'draft',
  "calculated_at" timestamptz not null default now(),
  "confirmed_at" timestamptz,
  "paid_at" timestamptz,
  primary key ("id")
);
create table if not exists public."platform_tenants" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "status" text default 'ACTIVE',
  "suspend_message" text,
  "animation_url" text,
  "billing_qr_url" text,
  "locked_routes" text[],
  "locked_menus" text[],
  "hidden_menus" text[],
  "menu_unlock_pin" text default 7777,
  "created_at" timestamptz not null default now(),
  primary key ("id")
);
create table if not exists public."product_addons" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "name" text not null,
  "category" text not null,
  "price" numeric default 0,
  "stock_qty" integer default 0,
  "is_stock_tracked" boolean default false,
  "is_active" boolean default true,
  "created_at" timestamptz not null default now(),
  primary key ("id")
);
create table if not exists public."product_recipes" (
  "id" uuid not null default gen_random_uuid(),
  "product_id" uuid not null,
  "material_id" uuid not null,
  "usage_qty" numeric default 1,
  "created_at" timestamptz not null default now(),
  primary key ("id")
);
create table if not exists public."products_store" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "name" text not null,
  "price" numeric default 0,
  "discount_pct" numeric default 0,
  "base_price" numeric default 0,
  "image_url" text,
  "description" text,
  "has_variants" boolean default false,
  "variants_data" jsonb,
  "uom" text default 'pcs',
  "stock_qty" integer default 0,
  "low_stock_threshold" integer default 0,
  "last_opname_at" timestamptz,
  "created_at" timestamptz not null default now(),
  "category" text,
  primary key ("id")
);
create table if not exists public."raw_materials" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "name" text not null,
  "uom" text not null,
  "stock_qty" numeric default 0,
  "base_cost" numeric default 0,
  "low_stock_threshold" integer default 0,
  "last_opname_at" timestamptz,
  "created_at" timestamptz not null default now(),
  primary key ("id")
);
create table if not exists public."site_gallery" (
  "id" uuid not null default gen_random_uuid(),
  "media_type" text not null default 'image',
  "url" text not null,
  "poster_url" text,
  "alt" text not null,
  "caption" text not null,
  "link_url" text,
  "style" text not null default 'kenburns',
  "aspect" text not null default 'portrait',
  "duration_seconds" integer not null default 18,
  "intensity" integer not null default 40,
  "sort_order" integer not null default 0,
  "is_pinned" boolean not null default false,
  "is_active" boolean not null default true,
  "created_at" timestamptz not null default now(),
  "updated_at" timestamptz not null default now(),
  primary key ("id")
);
create table if not exists public."site_media" (
  "id" uuid not null default gen_random_uuid(),
  "key" text not null,
  "media_type" text not null default 'image',
  "url" text not null,
  "poster_url" text,
  "alt" text,
  "animation" text not null default 'kenburns',
  "duration_seconds" integer not null default 24,
  "intensity" integer not null default 50,
  "is_active" boolean not null default true,
  "updated_at" timestamptz not null default now(),
  primary key ("id")
);
create table if not exists public."site_settings" (
  "key" text not null,
  "value" jsonb not null,
  "updated_at" timestamptz not null default now(),
  primary key ("key")
);
create table if not exists public."social_urls" (
  "id" uuid not null default gen_random_uuid(),
  "platform" text not null,
  "url" text not null,
  "label" text not null,
  "active" boolean not null default true,
  "created_at" timestamptz not null default now(),
  primary key ("id")
);
create table if not exists public."staff" (
  "id" uuid not null default gen_random_uuid(),
  "name" text not null,
  "role_title" text not null default 'Barber',
  "bio" text not null,
  "specialization" text not null default 'general',
  "branch_id" text not null default 'simpang-kinol',
  "photo_url" text not null,
  "specialties" text[] not null,
  "sort_order" integer not null default 0,
  "is_public" boolean not null default true,
  "is_featured" boolean not null default false,
  "is_active" boolean not null default true,
  "is_available" boolean not null default true,
  "created_at" timestamptz not null default now(),
  "updated_at" timestamptz not null default now(),
  primary key ("id")
);
create table if not exists public."staff_daily_attendance" (
  "staff_id" uuid,
  "attendance_date" date,
  "total_checkins" bigint,
  "accurate_checkins" bigint,
  "warning_checkins" bigint,
  "rejected_checkins" bigint,
  "first_check_in" timestamptz,
  "last_check_out" timestamptz
);
create table if not exists public."studio_academy" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "course_name" text not null,
  "instructor_name" text,
  "price" numeric default 0,
  "image_url" text,
  "batch_name" text,
  "start_date" date,
  "end_date" date,
  "description" text,
  "created_at" timestamptz not null default now(),
  primary key ("id")
);
create table if not exists public."studio_collections" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "title" text not null,
  "category" text not null,
  "image_url" text,
  "kapster_id" text,
  "linked_service" text,
  "created_at" timestamptz not null default now(),
  primary key ("id")
);
create table if not exists public."studio_members" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "member_id" text not null,
  "name" text not null,
  "phone" text not null,
  "balance" numeric default 0,
  "stars" numeric default 0,
  "expiry_date" date not null,
  "created_at" timestamptz not null default now(),
  "address" text,
  "region" text,
  "payment_terms_days" integer default 14,
  "email" text,
  "status" text default 'ACTIVE',
  "last_login_at" timestamptz,
  "updated_at" timestamptz default now(),
  primary key ("id")
);
create table if not exists public."studio_preferences" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "open_time" text default '10:00',
  "close_time" text default '22:00',
  "global_break_start" text,
  "global_break_end" text,
  "bg_color" text default '#050505',
  "text_color" text default '#ffffff',
  "primary_color" text default '#FFD700',
  "card_bg_color" text default '#111111',
  "subtext_color" text default '#888888',
  "portfolio_height" text default '550px',
  "base_font_size" text default '14px',
  "special_days" jsonb,
  "use_text_splash" boolean default false,
  "splash_text_logo" text,
  "splash_sub_text" text,
  "booking_interval" integer default 45,
  "allow_today_booking" boolean default false,
  "studio_logo_url" text,
  "animated_profile_url" text,
  "logo_size" text,
  "bg_image_url" text,
  "bg_sound_url" text,
  "created_at" timestamptz not null default now(),
  "fnb_product_categories" text[],
  primary key ("id")
);
create table if not exists public."studio_services" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "name" text not null,
  "price" numeric default 0,
  "duration_minutes" integer default 45,
  "disabled_kapsters" jsonb,
  "kapster_prices" jsonb,
  "created_at" timestamptz not null default now(),
  "description" text,
  "image_url" text,
  "category" text,
  primary key ("id")
);
create table if not exists public."studio_settings" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "studio_name" text,
  "address_detail" text,
  "footer_desc" text,
  "admin_password" text default 1234,
  "founder_password" text default 'founder123',
  "reprint_password" text default 'reprint123',
  "branches" jsonb,
  "smtp_email" text,
  "smtp_password" text,
  "email_notif" text,
  "whatsapp_notif" text,
  "ig_username" text,
  "tiktok_username" text,
  "receipt_notes" text,
  "maps_url" text,
  "yt_url" text,
  "reward_catalog" jsonb,
  "language_pref" text default 'id',
  "fonnte_token" text,
  "wa_admin_notif" text,
  "midtrans_server_key" text,
  "midtrans_client_key" text,
  "midtrans_is_production" boolean default false,
  "business_type" text default 'barbershop',
  "currency_code" text default 'IDR',
  "table_count" integer default 0,
  "tagline" text,
  "sub_tagline" text,
  "whatsapp" text,
  "created_at" timestamptz not null default now(),
  primary key ("id")
);
create table if not exists public."studio_wallets" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "bank_name" text,
  "account_number" text,
  "account_name" text,
  "qr_url" text,
  "is_cash_active" boolean default true,
  "is_qr_active" boolean default true,
  "created_at" timestamptz not null default now(),
  primary key ("id")
);
create table if not exists public."system_config" (
  "id" uuid not null default gen_random_uuid(),
  "wa_number" text not null,
  "created_at" timestamptz not null default now(),
  "updated_at" timestamptz not null default now(),
  primary key ("id")
);
create table if not exists public."vape_liquid_preferences" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "customer_name" text not null,
  "customer_phone" text not null,
  "nicotine_strength" text,
  "sweetness_pref" integer default 3,
  "cooling_pref" integer default 3,
  "throat_hit_pref" integer default 3,
  "preferred_flavor_profiles" text[],
  "notes" text,
  "created_at" timestamptz not null default timezone('utc'::text, now()),
  primary key ("id")
);
create table if not exists public."vape_services_logs" (
  "id" uuid not null default gen_random_uuid(),
  "business_slug" text not null,
  "customer_name" text not null,
  "vaporista_name" text not null,
  "service_type" text not null,
  "wire_type" text,
  "cotton_type" text,
  "service_price" numeric not null default 0,
  "commission_amount" numeric not null default 0,
  "status" text not null default 'PENDING',
  "created_at" timestamptz not null default timezone('utc'::text, now()),
  primary key ("id")
);

-- ---------------------------------------------------------------------------
-- 2. FOREIGN KEY (aman dijalankan berulang)
-- ---------------------------------------------------------------------------
do $$
declare r record;
begin
  for r in select * from (values
    ('attendance','staff_id','staff','id','fk_attendance_staff_id'),
    ('attendance','branch_id','staff','id','fk_attendance_branch_id'),
    ('member_ledger','member_uuid','studio_members','id','fk_member_ledger_member_uuid'),
    ('member_reward_claims','member_uuid','studio_members','id','fk_member_reward_claims_member_uuid'),
    ('member_sessions','member_uuid','studio_members','id','fk_member_sessions_member_uuid'),
    ('member_topups','member_uuid','studio_members','id','fk_member_topups_member_uuid'),
    ('payroll_item_summary','payroll_run_id','payroll_runs','id','fk_payroll_item_summary_payroll_run_id'),
    ('payroll_items','payroll_run_id','payroll_runs','id','fk_payroll_items_payroll_run_id'),
    ('payroll_items','staff_id','staff','id','fk_payroll_items_staff_id'),
    ('payroll_runs','staff_id','staff','id','fk_payroll_runs_staff_id'),
    ('staff_daily_attendance','staff_id','staff','id','fk_staff_daily_attendance_staff_id')
  ) as v(tbl, col, ftbl, fcol, cname)
  loop
    if not exists (select 1 from pg_constraint where conname = r.cname) then
      begin
        execute format('alter table public.%I add constraint %I foreign key (%I) references public.%I(%I)',
                       r.tbl, r.cname, r.col, r.ftbl, r.fcol);
      exception when others then
        raise notice 'FK dilewati %: %', r.cname, sqlerrm;
      end;
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 3. INDEX
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_reservations_group_invoice_id ON public.industrial_reservations (group_invoice_id) WHERE group_invoice_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_inventory_audit_logs_slug_date ON public.inventory_audit_logs(business_slug, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inventory_audit_logs_item ON public.inventory_audit_logs(item_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_fnb_ratings_product ON public.fnb_product_ratings (business_slug, product_id);
CREATE INDEX IF NOT EXISTS idx_fnb_ratings_slug ON public.fnb_product_ratings (business_slug);
create unique index if not exists uq_members_slug_phone on public.studio_members (business_slug, phone);
create unique index if not exists uq_members_slug_email on public.studio_members (business_slug, lower(email)) where email is not null and btrim(email) <> '';
create unique index if not exists uq_members_slug_member_id on public.studio_members (business_slug, member_id);
create index if not exists ix_member_otps_lookup on public.member_otps (business_slug, phone, purpose, created_at desc);
create index if not exists ix_member_otps_ip on public.member_otps (ip, created_at desc);
create index if not exists ix_member_sessions_member on public.member_sessions (business_slug, member_uuid, created_at desc);
create index if not exists ix_member_topups_pending on public.member_topups (business_slug, status, created_at desc);
create index if not exists ix_member_topups_member on public.member_topups (business_slug, member_uuid, created_at desc);
create unique index if not exists uq_member_topups_one_pending on public.member_topups (business_slug, member_uuid) where status = 'PENDING';
create index if not exists ix_member_ledger_member on public.member_ledger (business_slug, member_uuid, created_at desc);
create index if not exists ix_member_reward_claims_member on public.member_reward_claims (business_slug, member_uuid, created_at desc);
create index if not exists ix_reservations_member on public.industrial_reservations (business_slug, member_id);

-- ---------------------------------------------------------------------------
-- 4. KOLOM TAMBAHAN (dari file migrasi fitur)
-- ---------------------------------------------------------------------------
ALTER TABLE public.industrial_reservations ADD COLUMN IF NOT EXISTS group_invoice_id TEXT;
ALTER TABLE public.industrial_reservations ADD COLUMN IF NOT EXISTS item_qty INTEGER DEFAULT 1;
ALTER TABLE public.industrial_reservations ADD COLUMN IF NOT EXISTS group_invoice_id TEXT;
ALTER TABLE public.industrial_reservations ADD COLUMN IF NOT EXISTS item_qty INTEGER DEFAULT 1;

-- ---------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY + POLICY PERMISIF
-- ---------------------------------------------------------------------------
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
    if not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = t.tablename) then
      execute format('create policy %I on public.%I for all using (true) with check (true)',
                     'flowra_all_' || t.tablename, t.tablename);
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 6. FUNGSI / RPC MEMBER
-- ---------------------------------------------------------------------------
create or replace function public.member_balance_apply(
  p_slug text,
  p_member_id text,
  p_delta numeric,
  p_kind text,
  p_ref text,
  p_note text default null
) returns numeric
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uuid uuid;
  v_balance numeric;
  v_exists boolean;
begin
  select id into v_uuid
    from public.studio_members
    where business_slug = p_slug and member_id = p_member_id
    for update;

  if v_uuid is null then
    raise exception 'MEMBER_NOT_FOUND';
  end if;

  select exists(
    select 1 from public.member_ledger
    where business_slug = p_slug
      and currency = 'BALANCE'
      and kind = p_kind
      and ref_id = p_ref
  ) into v_exists;

  if v_exists then
    select balance into v_balance from public.studio_members where id = v_uuid;
    return coalesce(v_balance, 0);
  end if;

  update public.studio_members
    set balance = coalesce(balance, 0) + p_delta,
        updated_at = now()
    where id = v_uuid
      and (p_delta >= 0 or coalesce(balance, 0) + p_delta >= 0)
    returning balance into v_balance;

  if v_balance is null then
    raise exception 'INSUFFICIENT_BALANCE';
  end if;

  insert into public.member_ledger
    (business_slug, member_uuid, currency, delta, kind, ref_id, balance_after, note)
  values
    (p_slug, v_uuid, 'BALANCE', p_delta, p_kind, p_ref, v_balance, p_note);

  return v_balance;
end;
$$;
create or replace function public.member_stars_apply(
  p_slug text,
  p_member_id text,
  p_delta numeric,
  p_kind text,
  p_ref text,
  p_note text default null
) returns numeric
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uuid uuid;
  v_stars numeric;
  v_exists boolean;
begin
  select id into v_uuid
    from public.studio_members
    where business_slug = p_slug and member_id = p_member_id
    for update;

  if v_uuid is null then
    raise exception 'MEMBER_NOT_FOUND';
  end if;

  select exists(
    select 1 from public.member_ledger
    where business_slug = p_slug
      and currency = 'STARS'
      and kind = p_kind
      and ref_id = p_ref
  ) into v_exists;

  if v_exists then
    select stars into v_stars from public.studio_members where id = v_uuid;
    return coalesce(v_stars, 0);
  end if;

  update public.studio_members
    set stars = coalesce(stars, 0) + p_delta,
        updated_at = now()
    where id = v_uuid
      and (p_delta >= 0 or coalesce(stars, 0) + p_delta >= 0)
    returning stars into v_stars;

  if v_stars is null then
    raise exception 'INSUFFICIENT_STARS';
  end if;

  insert into public.member_ledger
    (business_slug, member_uuid, currency, delta, kind, ref_id, balance_after, note)
  values
    (p_slug, v_uuid, 'STARS', p_delta, p_kind, p_ref, v_stars, p_note);

  return v_stars;
end;
$$;
create or replace function public.member_pay_order(
  p_slug text,
  p_member_id text,
  p_amount numeric,
  p_ref text
) returns table (balance numeric, stars numeric)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance numeric;
  v_stars numeric;
  v_earned numeric;
begin
  v_balance := public.member_balance_apply(
    p_slug, p_member_id, -abs(p_amount), 'ORDER_PAYMENT', p_ref, 'Bayar pesanan'
  );

  v_earned := floor(abs(p_amount) / 10000);

  if v_earned > 0 then
    v_stars := public.member_stars_apply(
      p_slug, p_member_id, v_earned, 'ORDER_EARN', p_ref, 'Poin transaksi'
    );
  else
    select s.stars into v_stars
      from public.studio_members s
      where s.business_slug = p_slug and s.member_id = p_member_id;
  end if;

  return query select v_balance, coalesce(v_stars, 0);
end;
$$;
create or replace function public.member_topup_credit(p_topup_id uuid)
returns numeric
language plpgsql
security definer
set search_path = public
as $$
declare
  t public.member_topups;
  v_mid text;
  v_balance numeric;
begin
  select * into t from public.member_topups where id = p_topup_id for update;

  if t.id is null then
    raise exception 'TOPUP_NOT_FOUND';
  end if;

  if t.status = 'PAID' then
    select balance into v_balance from public.studio_members where id = t.member_uuid;
    return coalesce(v_balance, 0);
  end if;

  update public.member_topups
    set status = 'PAID', paid_at = now()
    where id = t.id;

  select member_id into v_mid from public.studio_members where id = t.member_uuid;

  return public.member_balance_apply(
    t.business_slug, v_mid, t.amount, 'TOPUP', t.id::text, 'Top up disetujui'
  );
end;
$$;
create or replace function public.member_register(
  p_slug text,
  p_name text,
  p_phone text,
  p_email text
) returns public.studio_members
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.studio_members;
  v_code text;
  v_try int := 0;
begin
  if nullif(btrim(p_email), '') is not null then
    if exists (
      select 1 from public.studio_members
      where business_slug = p_slug
        and lower(email) = lower(btrim(p_email))
        and phone <> p_phone
    ) then
      raise exception 'EMAIL_ALREADY_USED';
    end if;
  end if;

  select * into v_row
    from public.studio_members
    where business_slug = p_slug and phone = p_phone
    limit 1;

  if v_row.id is not null then
    update public.studio_members
      set name = coalesce(nullif(btrim(p_name), ''), name),
          email = coalesce(nullif(btrim(p_email), ''), email),
          last_login_at = now(),
          updated_at = now()
      where id = v_row.id
      returning * into v_row;
    return v_row;
  end if;

  loop
    v_try := v_try + 1;
    v_code := 'MBR-' || to_char(now(), 'MMYY') || '-'
              || lpad((floor(random() * 9000) + 1000)::int::text, 4, '0');
    begin
      insert into public.studio_members
        (business_slug, member_id, name, phone, email, balance, stars, expiry_date, last_login_at)
      values
        (p_slug, v_code, upper(btrim(p_name)), p_phone, nullif(btrim(p_email), ''), 0, 0,
         (now() + interval '1 year')::date, now())
      returning * into v_row;
      return v_row;
    exception when unique_violation then
      -- Bisa jadi member_id tabrakan (retry) atau balapan registrasi nomor sama.
      select * into v_row
        from public.studio_members
        where business_slug = p_slug and phone = p_phone
        limit 1;
      if v_row.id is not null then
        return v_row;
      end if;
      if v_try >= 5 then
        raise;
      end if;
    end;
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- 7. HAK AKSES (memperbaiki error 42501 permission denied for table ...)
-- ---------------------------------------------------------------------------
grant select, insert, update, delete on all tables in schema public to anon, authenticated, service_role;
grant select, usage on all sequences in schema public to anon, authenticated, service_role;
grant execute on all functions in schema public to anon, authenticated, service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to anon, authenticated, service_role;
alter default privileges in schema public grant select, usage on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 8. VERIFIKASI
-- ---------------------------------------------------------------------------
select 'tabel' as objek, count(*) as jumlah from pg_tables where schemaname = 'public'
union all select 'policy', count(*) from pg_policies where schemaname = 'public'
union all select 'fungsi', count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'
union all select 'index', count(*) from pg_indexes where schemaname = 'public';
