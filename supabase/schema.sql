-- =============================================================================
-- KOVA E-COMMERCE PLATFORM — SUPABASE POSTGRESQL SCHEMA & RLS POLICIES
-- =============================================================================
-- Run this script in the Supabase SQL Editor to provision all tables,
-- triggers, helper functions, and Row Level Security (RLS) policies.

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. PROFILES (Customers, Staff, Admins with granular JSONB permissions)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text not null default '',
  phone text default '',
  role text not null default 'customer' check (role in ('customer', 'staff', 'admin')),
  permissions jsonb not null default '{
    "can_manage_orders": false,
    "can_manage_inventory": false,
    "can_view_customers": false,
    "can_manage_coupons": false
  }'::jsonb,
  addresses jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 2. CATEGORIES
-- -----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  description text default '',
  image_url text default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 3. PRODUCTS
-- -----------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  sku text unique not null,
  name text not null,
  subtitle text default '',
  description text default '',
  category_slug text not null references public.categories(slug) on update cascade,
  price_inr numeric(10, 2) not null check (price_inr >= 0),
  compare_at_price_inr numeric(10, 2),
  hsn_code text not null default '8504',
  gst_rate numeric(5, 2) not null default 18.00 check (gst_rate >= 0 and gst_rate <= 28),
  stock int not null default 0 check (stock >= 0),
  is_featured boolean not null default false,
  is_bestseller boolean not null default false,
  images jsonb not null default '[]'::jsonb,
  variants jsonb not null default '[]'::jsonb,
  specs jsonb not null default '[]'::jsonb,
  materials text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 4. ORDERS & ORDER ITEMS
-- -----------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null,
  invoice_number text unique not null,
  user_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text default '',
  shipping_address jsonb not null,
  status text not null default 'Pending'
    check (status in ('Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled')),
  payment_method text not null default 'razorpay'
    check (payment_method in ('razorpay', 'stripe', 'upi', 'card', 'netbanking', 'wallet', 'emi', 'cod')),
  payment_status text not null default 'paid'
    check (payment_status in ('pending', 'paid', 'failed', 'refunded')),
  payment_reference text default '',
  coupon_code text,
  discount_amount numeric(10, 2) not null default 0,
  subtotal numeric(10, 2) not null,
  tax_type text not null default 'CGST_SGST' check (tax_type in ('CGST_SGST', 'IGST')),
  cgst_amount numeric(10, 2) not null default 0,
  sgst_amount numeric(10, 2) not null default 0,
  igst_amount numeric(10, 2) not null default 0,
  shipping_fee numeric(10, 2) not null default 0,
  total_amount numeric(10, 2) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  sku text not null,
  variant_name text default '',
  hsn_code text not null default '8504',
  gst_rate numeric(5, 2) not null default 18.00,
  quantity int not null check (quantity > 0),
  unit_price numeric(10, 2) not null,
  tax_amount numeric(10, 2) not null default 0,
  line_total numeric(10, 2) not null
);

-- -----------------------------------------------------------------------------
-- 5. COUPONS
-- -----------------------------------------------------------------------------
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  type text not null check (type in ('percentage', 'flat')),
  value numeric(10, 2) not null check (value > 0),
  min_order_amount numeric(10, 2) not null default 0,
  max_discount numeric(10, 2),
  is_active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 6. STORE SETTINGS (Singleton Configuration Row id = 1)
-- -----------------------------------------------------------------------------
create table if not exists public.store_settings (
  id int primary key default 1 check (id = 1),
  store_name text not null default 'KOVA Studio',
  legal_name text not null default 'KOVA Essentials Private Limited',
  gstin text not null default '29AABCK4829L1Z5',
  store_state text not null default 'Karnataka',
  support_email text not null default 'care@kova.studio',
  support_phone text not null default '+91 80 4120 8890',
  default_gst_rate numeric(5, 2) not null default 18.00,
  tax_mode text not null default 'auto' check (tax_mode in ('auto', 'cgst_sgst', 'igst')),
  free_shipping_threshold numeric(10, 2) not null default 4999.00,
  standard_shipping_rate numeric(10, 2) not null default 199.00,
  express_shipping_rate numeric(10, 2) not null default 399.00,
  zone_rates jsonb not null default '{
    "Metro": 149,
    "Rest of India": 199,
    "North East & Islands": 299
  }'::jsonb,
  enable_razorpay boolean not null default true,
  enable_stripe boolean not null default true,
  enable_cod boolean not null default true,
  razorpay_key_id text default '',
  stripe_publishable_key text default '',
  updated_at timestamptz not null default now()
);

insert into public.store_settings (id) values (1) on conflict (id) do nothing;

-- -----------------------------------------------------------------------------
-- 7. UPDATED_AT TRIGGER & NEW USER PROFILE TRIGGER
-- -----------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.handle_updated_at();

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
before update on public.products
for each row execute function public.handle_updated_at();

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
before update on public.orders
for each row execute function public.handle_updated_at();

drop trigger if exists trg_store_settings_updated_at on public.store_settings;
create trigger trg_store_settings_updated_at
before update on public.store_settings
for each row execute function public.handle_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 8. RBAC HELPER FUNCTIONS FOR RLS
-- -----------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.is_staff_with(perm text)
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and (
        role = 'admin'
        or (role = 'staff' and coalesce((permissions->>perm)::boolean, false) = true)
      )
  );
$$;

-- -----------------------------------------------------------------------------
-- 9. ENABLE ROW LEVEL SECURITY & DEFINE POLICIES
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.coupons enable row level security;
alter table public.store_settings enable row level security;

-- PROFILES
create policy "Users view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users update own non-privileged profile fields"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select role from public.profiles where id = auth.uid())
    and permissions = (select permissions from public.profiles where id = auth.uid())
  );

create policy "Staff with can_view_customers can read customer profiles"
  on public.profiles for select
  using (public.is_staff_with('can_view_customers') and role = 'customer');

create policy "Admin full access to profiles"
  on public.profiles for all
  using (public.is_admin())
  with check (public.is_admin());

-- CATEGORIES
create policy "Public read categories"
  on public.categories for select
  using (true);

create policy "Admin manage categories"
  on public.categories for all
  using (public.is_admin())
  with check (public.is_admin());

-- PRODUCTS
create policy "Public read products"
  on public.products for select
  using (true);

create policy "Admin full access products"
  on public.products for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Staff with can_manage_inventory can insert products"
  on public.products for insert
  with check (public.is_staff_with('can_manage_inventory'));

create policy "Staff with can_manage_inventory can update products"
  on public.products for update
  using (public.is_staff_with('can_manage_inventory'))
  with check (public.is_staff_with('can_manage_inventory'));

-- ORDERS
create policy "Customers view own orders"
  on public.orders for select
  using (auth.uid() = user_id);

create policy "Customers create own orders"
  on public.orders for insert
  with check (auth.uid() = user_id or user_id is null);

create policy "Staff with can_manage_orders read and update orders"
  on public.orders for select
  using (public.is_staff_with('can_manage_orders'));

create policy "Staff with can_manage_orders update orders"
  on public.orders for update
  using (public.is_staff_with('can_manage_orders'))
  with check (public.is_staff_with('can_manage_orders'));

create policy "Admin full access orders"
  on public.orders for all
  using (public.is_admin())
  with check (public.is_admin());

-- ORDER ITEMS
create policy "Customers view own order items"
  on public.order_items for select
  using (
    exists (
      select 1 from public.orders
      where orders.id = order_items.order_id
        and orders.user_id = auth.uid()
    )
  );

create policy "Customers insert order items for own orders"
  on public.order_items for insert
  with check (
    exists (
      select 1 from public.orders
      where orders.id = order_items.order_id
        and (orders.user_id = auth.uid() or orders.user_id is null)
    )
  );

create policy "Staff with can_manage_orders view order items"
  on public.order_items for select
  using (public.is_staff_with('can_manage_orders'));

create policy "Admin full access order items"
  on public.order_items for all
  using (public.is_admin())
  with check (public.is_admin());

-- COUPONS
create policy "Public read active coupons"
  on public.coupons for select
  using (is_active = true);

create policy "Staff with can_manage_coupons manage coupons"
  on public.coupons for all
  using (public.is_staff_with('can_manage_coupons'))
  with check (public.is_staff_with('can_manage_coupons'));

create policy "Admin full access coupons"
  on public.coupons for all
  using (public.is_admin())
  with check (public.is_admin());

-- STORE SETTINGS
create policy "Public read store settings"
  on public.store_settings for select
  using (true);

create policy "Admin update store settings"
  on public.store_settings for all
  using (public.is_admin())
  with check (public.is_admin());
