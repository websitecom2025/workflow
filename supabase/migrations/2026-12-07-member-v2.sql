-- ============================================================
-- Member v2: identitas, OTP, sesi, saldo/poin ledger, top up
-- Target : Supabase project ftjlhopqkctyfhjmtcmp
-- Sifat  : idempoten, satu transaksi (rollback bila ada yang gagal)
-- Jalankan di Supabase SQL Editor, atau `supabase db push`
-- ============================================================

begin;

create extension if not exists pgcrypto;

-- ------------------------------------------------------------
-- (1) Identitas member
-- ------------------------------------------------------------
alter table public.studio_members
  add column if not exists email text,
  add column if not exists status text default 'ACTIVE',
  add column if not exists last_login_at timestamptz,
  add column if not exists updated_at timestamptz default now();

-- Gagal cepat dengan pesan yang bisa ditindaklanjuti bila data lama duplikat.
-- Dedupe manual: pindahkan saldo/poin ke baris terbaru, hapus baris lama.
do $$
declare
  v_dup_phone int;
  v_dup_email int;
  v_dup_mid int;
begin
  select count(*) into v_dup_phone from (
    select business_slug, phone
    from public.studio_members
    group by 1, 2
    having count(*) > 1
  ) d;

  select count(*) into v_dup_email from (
    select business_slug, lower(email)
    from public.studio_members
    where email is not null and btrim(email) <> ''
    group by 1, 2
    having count(*) > 1
  ) d;

  select count(*) into v_dup_mid from (
    select business_slug, member_id
    from public.studio_members
    group by 1, 2
    having count(*) > 1
  ) d;

  if v_dup_phone > 0 then
    raise exception 'DUPLICATE_MEMBER_PHONE: % pasangan (business_slug, phone) duplikat. Dedupe dulu sebelum migrasi.', v_dup_phone;
  end if;
  if v_dup_email > 0 then
    raise exception 'DUPLICATE_MEMBER_EMAIL: % pasangan (business_slug, email) duplikat. Dedupe dulu sebelum migrasi.', v_dup_email;
  end if;
  if v_dup_mid > 0 then
    raise exception 'DUPLICATE_MEMBER_ID: % pasangan (business_slug, member_id) duplikat. Dedupe dulu sebelum migrasi.', v_dup_mid;
  end if;
end $$;

create unique index if not exists uq_members_slug_phone
  on public.studio_members (business_slug, phone);

create unique index if not exists uq_members_slug_email
  on public.studio_members (business_slug, lower(email))
  where email is not null and btrim(email) <> '';

create unique index if not exists uq_members_slug_member_id
  on public.studio_members (business_slug, member_id);

-- ------------------------------------------------------------
-- (2) OTP
-- ------------------------------------------------------------
create table if not exists public.member_otps (
  id uuid primary key default gen_random_uuid(),
  business_slug text not null,
  phone text not null,
  email text,
  name text,
  purpose text not null check (purpose in ('REGISTER', 'LOGIN')),
  code_hash text not null,
  attempts int not null default 0,
  ip text,
  user_agent text,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

-- Nama calon member disimpan di baris OTP: aplikasi hanya mengirim kode pada
-- langkah verifikasi, jadi nama tidak boleh hilang di antara dua permintaan.
alter table public.member_otps add column if not exists name text;

create index if not exists ix_member_otps_lookup
  on public.member_otps (business_slug, phone, purpose, created_at desc);

create index if not exists ix_member_otps_ip
  on public.member_otps (ip, created_at desc);

-- ------------------------------------------------------------
-- (3) Sesi (token bisa dicabut)
-- ------------------------------------------------------------
create table if not exists public.member_sessions (
  id uuid primary key default gen_random_uuid(),
  business_slug text not null,
  member_uuid uuid not null references public.studio_members(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  last_seen_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists ix_member_sessions_member
  on public.member_sessions (business_slug, member_uuid, created_at desc);

-- ------------------------------------------------------------
-- (4) Top up
-- ------------------------------------------------------------
create table if not exists public.member_topups (
  id uuid primary key default gen_random_uuid(),
  business_slug text not null,
  member_uuid uuid not null references public.studio_members(id) on delete cascade,
  amount numeric not null check (amount > 0),
  method text not null check (method in ('MANUAL_TRANSFER', 'MIDTRANS')),
  status text not null default 'PENDING'
    check (status in ('PENDING', 'PAID', 'REJECTED', 'EXPIRED')),
  proof_url text,
  midtrans_order_id text unique,
  paid_at timestamptz,
  verified_by text,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists ix_member_topups_pending
  on public.member_topups (business_slug, status, created_at desc);

create index if not exists ix_member_topups_member
  on public.member_topups (business_slug, member_uuid, created_at desc);

-- Satu topup PENDING per member (mencegah tagihan ganda).
create unique index if not exists uq_member_topups_one_pending
  on public.member_topups (business_slug, member_uuid)
  where status = 'PENDING';

-- ------------------------------------------------------------
-- (5) Ledger: sumber kebenaran mutasi saldo & poin
-- ------------------------------------------------------------
create table if not exists public.member_ledger (
  id uuid primary key default gen_random_uuid(),
  business_slug text not null,
  member_uuid uuid not null references public.studio_members(id) on delete cascade,
  currency text not null check (currency in ('BALANCE', 'STARS')),
  delta numeric not null,
  kind text not null,
  ref_id text not null,
  balance_after numeric not null,
  note text,
  created_at timestamptz not null default now(),
  unique (business_slug, currency, kind, ref_id)
);

create index if not exists ix_member_ledger_member
  on public.member_ledger (business_slug, member_uuid, created_at desc);

-- ------------------------------------------------------------
-- (6) Klaim reward
-- ------------------------------------------------------------
create table if not exists public.member_reward_claims (
  id uuid primary key default gen_random_uuid(),
  business_slug text not null,
  member_uuid uuid not null references public.studio_members(id) on delete cascade,
  reward_id text,
  reward_name text not null,
  stars_spent numeric not null,
  claim_code text not null unique,
  status text not null default 'ISSUED'
    check (status in ('ISSUED', 'REDEEMED', 'VOID')),
  created_at timestamptz not null default now(),
  redeemed_at timestamptz
);

create index if not exists ix_member_reward_claims_member
  on public.member_reward_claims (business_slug, member_uuid, created_at desc);

-- ------------------------------------------------------------
-- (7) Pesanan: tautkan ke member
-- ------------------------------------------------------------
alter table public.industrial_reservations
  add column if not exists member_id text,
  add column if not exists stars_earned numeric default 0,
  add column if not exists discount_total numeric default 0,
  add column if not exists balance_used numeric default 0,
  add column if not exists promo_snapshot jsonb;

create index if not exists ix_reservations_member
  on public.industrial_reservations (business_slug, member_id);

-- ------------------------------------------------------------
-- (8) RLS: tabel baru tertutup untuk anon/authenticated.
--     Tidak ada policy => hanya service_role (BYPASSRLS) yang bisa.
-- ------------------------------------------------------------
alter table public.member_otps enable row level security;
alter table public.member_sessions enable row level security;
alter table public.member_topups enable row level security;
alter table public.member_ledger enable row level security;
alter table public.member_reward_claims enable row level security;

-- ------------------------------------------------------------
-- (9) Mutasi atomik + idempoten
-- ------------------------------------------------------------

-- Saldo: tolak negatif, kunci baris, tulis ledger sekali per (kind, ref_id).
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

-- Poin: sama, dengan currency STARS.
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

-- Bayar pesanan: debit saldo + poin floor(total/10000) dalam satu transaksi.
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

-- Kredit top up: hanya dari transisi ke PAID, idempoten.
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

-- Registrasi: ambil yang ada (update nama/email) atau buat baru dengan ID unik.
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

-- ------------------------------------------------------------
-- (10) Hak akses: hanya service_role yang boleh memanggil RPC mutasi.
--      Default Postgres memberi EXECUTE ke PUBLIC, jadi cabut dari PUBLIC.
-- ------------------------------------------------------------
revoke all on function public.member_balance_apply(text, text, numeric, text, text, text) from public;
revoke all on function public.member_stars_apply(text, text, numeric, text, text, text) from public;
revoke all on function public.member_pay_order(text, text, numeric, text) from public;
revoke all on function public.member_topup_credit(uuid) from public;
revoke all on function public.member_register(text, text, text, text) from public;

grant execute on function public.member_balance_apply(text, text, numeric, text, text, text) to service_role;
grant execute on function public.member_stars_apply(text, text, numeric, text, text, text) to service_role;
grant execute on function public.member_pay_order(text, text, numeric, text) to service_role;
grant execute on function public.member_topup_credit(uuid) to service_role;
grant execute on function public.member_register(text, text, text, text) to service_role;

-- ------------------------------------------------------------
-- (11) Hak akses tabel untuk service_role.
--      RLS dilewati oleh service_role, tetapi GRANT tabel tetap wajib.
--      Tanpa blok ini PostgREST menjawab 42501 "permission denied for
--      table ..." untuk setiap query member.
-- ------------------------------------------------------------
grant usage on schema public to service_role;

grant select, insert, update, delete on
  public.studio_members,
  public.studio_settings,
  public.products_store,
  public.product_addons,
  public.fnb_discounts,
  public.studio_wallets,
  public.member_otps,
  public.member_sessions,
  public.member_topups,
  public.member_ledger,
  public.member_reward_claims
to service_role;

grant select, insert on public.industrial_reservations to service_role;

commit;
