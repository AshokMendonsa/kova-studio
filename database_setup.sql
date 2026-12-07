-- =============================================================================
-- KOVA E-COMMERCE PLATFORM — CONSOLIDATED DATABASE SETUP (database_setup.sql)
-- =============================================================================
-- Target: Supabase PostgreSQL 15+
-- Manual Execution: Paste into Supabase SQL Editor and run once.
-- Includes:
--   1. Extensions & Custom Types / Constraints
--   2. Normalized Tables & Foreign Keys (Brands, Categories/Subcategories, Dealers,
--      Products, Variants, Images, Orders, Order Items, Coupons, Banners, Settings, Logs)
--   3. Performance Indexes
--   4. Functions & Triggers (updated_at, auth user sync, RBAC helpers)
--   5. Row Level Security (RLS) Policies
--   6. Supabase Storage Bucket & Policies (product-images)
--   7. Initial Store Settings & Seed Records (5 Categories + 110 Products + Coupons)
--   8. Post-Setup Verification Queries
-- =============================================================================

-- -----------------------------------------------------------------------------
-- SECTION 1: EXTENSIONS
-- -----------------------------------------------------------------------------
create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- SECTION 2: NORMALIZED TABLES & RELATIONSHIPS
-- -----------------------------------------------------------------------------

-- 2.1 User Profiles & RBAC Permissions
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text not null default '',
  phone text default '',
  role text not null default 'customer' check (role in ('customer', 'staff', 'admin')),
  permissions jsonb not null default '{
    "can_manage_orders": false,
    "can_manage_shipments": false,
    "can_manage_inventory": false,
    "can_view_customers": false,
    "can_handle_support": false,
    "can_manage_coupons": false,
    "can_view_reports": false
  }'::jsonb,
  staff_title text default '',
  department text default '',
  is_active boolean not null default true,
  addresses jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Idempotent Phase 3 column migrations for existing databases
alter table public.profiles add column if not exists staff_title text default '';
alter table public.profiles add column if not exists department text default '';
alter table public.profiles add column if not exists is_active boolean not null default true;

-- 2.2 Brands
create table if not exists public.brands (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  origin text default 'India',
  website text default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.3 Categories & Subcategories (self-referencing parent_id)
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  parent_id uuid references public.categories(id) on delete set null,
  description text default '',
  image_url text default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.4 Dealers / Suppliers
create table if not exists public.dealers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_person text not null default '',
  email text not null default '',
  phone text default '',
  gstin text default '',
  city text default '',
  state text default '',
  category_focus text default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.5 Products
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  sku text unique not null,
  name text not null,
  subtitle text default '',
  description text default '',
  category_slug text not null references public.categories(slug) on update cascade,
  brand_id uuid references public.brands(id) on delete set null,
  dealer_id uuid references public.dealers(id) on delete set null,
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

-- 2.6 Normalized Product Variants & Gallery Images (optional relational lookup)
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  name text not null,
  hex text not null default '#111111',
  sku_suffix text not null default 'STD',
  price_delta numeric(10, 2) not null default 0,
  stock_override int,
  created_at timestamptz not null default now()
);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  image_url text not null,
  alt_text text default '',
  sort_order int not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2.7 Orders & Immutable Order Items (preserves historical invoice & tax accuracy)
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
  courier_name text default '',
  tracking_number text default '',
  dispatch_status text not null default 'unfulfilled'
    check (dispatch_status in ('unfulfilled', 'packed', 'in_transit', 'out_for_delivery', 'delivered', 'returned')),
  shipped_at timestamptz,
  delivered_at timestamptz,
  delivery_notes text default '',
  payment_method text not null default 'razorpay'
    check (payment_method in ('razorpay', 'stripe', 'upi', 'card', 'netbanking', 'wallet', 'emi', 'cod')),
  payment_status text not null default 'paid'
    check (payment_status in ('pending', 'paid', 'failed', 'refunded')),
  payment_reference text default '',
  payment_channel text default '',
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

-- 2.8 Promotional Coupons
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

-- 2.9 Homepage Banners & Editorial Content
create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  slot text not null check (slot in ('hero', 'announcement', 'promo')),
  eyebrow text default '',
  title text not null,
  subtitle text default '',
  cta_label text default '',
  cta_link text default '/shop',
  image_url text default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.10 Store Settings (Singleton Configuration Row id = 1)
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

-- 2.11 Notifications & Audit Activity Logs
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_name text not null default 'System',
  actor_role text not null default 'admin',
  action text not null,
  entity text not null,
  message text not null,
  unread boolean not null default true,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- SECTION 3: PERFORMANCE INDEXES
-- -----------------------------------------------------------------------------
create index if not exists idx_products_category_slug on public.products(category_slug);
create index if not exists idx_products_brand_id on public.products(brand_id);
create index if not exists idx_products_dealer_id on public.products(dealer_id);
create index if not exists idx_products_stock on public.products(stock);
create index if not exists idx_orders_user_id on public.orders(user_id);
create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_orders_created_at on public.orders(created_at desc);
create index if not exists idx_order_items_order_id on public.order_items(order_id);
create index if not exists idx_activity_logs_created_at on public.activity_logs(created_at desc);

-- Idempotent Phase 3 order delivery column additions
alter table public.orders add column if not exists courier_name text default '';
alter table public.orders add column if not exists tracking_number text default '';
alter table public.orders add column if not exists dispatch_status text not null default 'unfulfilled';
alter table public.orders add column if not exists shipped_at timestamptz;
alter table public.orders add column if not exists delivered_at timestamptz;
alter table public.orders add column if not exists delivery_notes text default '';

-- 2.12 Staff Assigned Tasks (Admin assigns -> Staff updates status)
create table if not exists public.staff_tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text default '',
  assigned_to uuid references public.profiles(id) on delete cascade,
  assigned_by uuid references public.profiles(id) on delete set null,
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done')),
  related_entity text default 'general',
  related_ref text default '',
  due_date timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.13 Customer Support Tickets
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_number text unique not null,
  order_id uuid references public.orders(id) on delete set null,
  customer_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  subject text not null,
  message text not null,
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved', 'closed')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  assigned_to uuid references public.profiles(id) on delete set null,
  staff_notes text default '',
  resolution_reply text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_staff_tasks_assigned_to on public.staff_tasks(assigned_to);
create index if not exists idx_staff_tasks_status on public.staff_tasks(status);
create index if not exists idx_support_tickets_status on public.support_tickets(status);
create index if not exists idx_support_tickets_customer on public.support_tickets(customer_id);
create index if not exists idx_activity_logs_actor_id on public.activity_logs(actor_id);

-- -----------------------------------------------------------------------------
-- SECTION 4: FUNCTIONS & TRIGGERS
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
create trigger trg_profiles_updated_at before update on public.profiles
for each row execute function public.handle_updated_at();

drop trigger if exists trg_brands_updated_at on public.brands;
create trigger trg_brands_updated_at before update on public.brands
for each row execute function public.handle_updated_at();

drop trigger if exists trg_categories_updated_at on public.categories;
create trigger trg_categories_updated_at before update on public.categories
for each row execute function public.handle_updated_at();

drop trigger if exists trg_dealers_updated_at on public.dealers;
create trigger trg_dealers_updated_at before update on public.dealers
for each row execute function public.handle_updated_at();

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at before update on public.products
for each row execute function public.handle_updated_at();

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at before update on public.orders
for each row execute function public.handle_updated_at();

drop trigger if exists trg_banners_updated_at on public.banners;
create trigger trg_banners_updated_at before update on public.banners
for each row execute function public.handle_updated_at();

drop trigger if exists trg_store_settings_updated_at on public.store_settings;
create trigger trg_store_settings_updated_at before update on public.store_settings
for each row execute function public.handle_updated_at();

drop trigger if exists trg_staff_tasks_updated_at on public.staff_tasks;
create trigger trg_staff_tasks_updated_at before update on public.staff_tasks
for each row execute function public.handle_updated_at();

drop trigger if exists trg_support_tickets_updated_at on public.support_tickets;
create trigger trg_support_tickets_updated_at before update on public.support_tickets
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

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and coalesce(is_active, true) = true
  );
$$;

create or replace function public.is_active_staff()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role in ('staff', 'admin')
      and coalesce(is_active, true) = true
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
      and coalesce(is_active, true) = true
      and (
        role = 'admin'
        or (role = 'staff' and coalesce((permissions->>perm)::boolean, false) = true)
      )
  );
$$;

-- -----------------------------------------------------------------------------
-- SECTION 5: ROLE GRANTS & ROW LEVEL SECURITY (RLS) POLICIES
-- -----------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select on public.categories, public.brands, public.products, public.product_variants, public.product_images, public.banners, public.coupons, public.store_settings to anon, authenticated;
grant insert on public.orders, public.order_items to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

alter table public.profiles enable row level security;
alter table public.brands enable row level security;
alter table public.categories enable row level security;
alter table public.dealers enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_images enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.coupons enable row level security;
alter table public.banners enable row level security;
alter table public.store_settings enable row level security;
alter table public.activity_logs enable row level security;
alter table public.staff_tasks enable row level security;
alter table public.support_tickets enable row level security;

-- PROFILES
drop policy if exists "Users view own profile" on public.profiles;
create policy "Users view own profile" on public.profiles for select using (auth.uid() = id);
drop policy if exists "Users update own non-privileged profile fields" on public.profiles;
create policy "Users update own non-privileged profile fields" on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select role from public.profiles where id = auth.uid())
    and permissions = (select permissions from public.profiles where id = auth.uid())
  );
drop policy if exists "Staff view customer profiles" on public.profiles;
create policy "Staff view customer profiles" on public.profiles for select
  using (public.is_staff_with('can_view_customers') and role = 'customer');
drop policy if exists "Admin full access profiles" on public.profiles;
create policy "Admin full access profiles" on public.profiles for all
  using (public.is_admin()) with check (public.is_admin());

-- BRANDS, CATEGORIES, DEALERS, BANNERS
drop policy if exists "Public read brands" on public.brands;
create policy "Public read brands" on public.brands for select using (true);
drop policy if exists "Admin manage brands" on public.brands;
create policy "Admin manage brands" on public.brands for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read categories" on public.categories;
create policy "Public read categories" on public.categories for select using (true);
drop policy if exists "Admin manage categories" on public.categories;
create policy "Admin manage categories" on public.categories for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage dealers" on public.dealers;
create policy "Admin manage dealers" on public.dealers for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read active banners" on public.banners;
create policy "Public read active banners" on public.banners for select using (is_active = true);
drop policy if exists "Admin manage banners" on public.banners;
create policy "Admin manage banners" on public.banners for all using (public.is_admin()) with check (public.is_admin());

-- PRODUCTS, VARIANTS & IMAGES
drop policy if exists "Public read products" on public.products;
create policy "Public read products" on public.products for select using (true);
drop policy if exists "Admin manage products" on public.products;
create policy "Admin manage products" on public.products for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Staff inventory insert products" on public.products;
create policy "Staff inventory insert products" on public.products for insert with check (public.is_staff_with('can_manage_inventory'));
drop policy if exists "Staff inventory update products" on public.products;
create policy "Staff inventory update products" on public.products for update using (public.is_staff_with('can_manage_inventory')) with check (public.is_staff_with('can_manage_inventory'));

drop policy if exists "Public read product variants" on public.product_variants;
create policy "Public read product variants" on public.product_variants for select using (true);
drop policy if exists "Staff manage product variants" on public.product_variants;
create policy "Staff manage product variants" on public.product_variants for insert with check (public.is_staff_with('can_manage_inventory'));
drop policy if exists "Staff update product variants" on public.product_variants;
create policy "Staff update product variants" on public.product_variants for update using (public.is_staff_with('can_manage_inventory')) with check (public.is_staff_with('can_manage_inventory'));
drop policy if exists "Admin manage product variants" on public.product_variants;
create policy "Admin manage product variants" on public.product_variants for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read product images" on public.product_images;
create policy "Public read product images" on public.product_images for select using (true);
drop policy if exists "Staff insert product images" on public.product_images;
create policy "Staff insert product images" on public.product_images for insert with check (public.is_staff_with('can_manage_inventory'));
drop policy if exists "Staff update product images" on public.product_images;
create policy "Staff update product images" on public.product_images for update using (public.is_staff_with('can_manage_inventory')) with check (public.is_staff_with('can_manage_inventory'));
drop policy if exists "Admin manage product images" on public.product_images;
create policy "Admin manage product images" on public.product_images for all using (public.is_admin()) with check (public.is_admin());

-- ORDERS & ORDER ITEMS
drop policy if exists "Customers view own orders" on public.orders;
create policy "Customers view own orders" on public.orders for select using (auth.uid() = user_id);
drop policy if exists "Customers create own orders" on public.orders;
create policy "Customers create own orders" on public.orders for insert with check (auth.uid() = user_id or user_id is null);
drop policy if exists "Staff read orders" on public.orders;
create policy "Staff read orders" on public.orders for select using (public.is_staff_with('can_manage_orders') or public.is_staff_with('can_manage_shipments'));
drop policy if exists "Staff update orders" on public.orders;
create policy "Staff update orders" on public.orders for update using (public.is_staff_with('can_manage_orders') or public.is_staff_with('can_manage_shipments')) with check (public.is_staff_with('can_manage_orders') or public.is_staff_with('can_manage_shipments'));
drop policy if exists "Admin manage orders" on public.orders;
create policy "Admin manage orders" on public.orders for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Customers view own order items" on public.order_items;
create policy "Customers view own order items" on public.order_items for select
  using (exists (select 1 from public.orders where orders.id = order_items.order_id and orders.user_id = auth.uid()));
drop policy if exists "Customers insert order items" on public.order_items;
create policy "Customers insert order items" on public.order_items for insert
  with check (exists (select 1 from public.orders where orders.id = order_items.order_id and (orders.user_id = auth.uid() or orders.user_id is null)));
drop policy if exists "Staff view order items" on public.order_items;
create policy "Staff view order items" on public.order_items for select using (public.is_staff_with('can_manage_orders'));
drop policy if exists "Admin manage order items" on public.order_items;
create policy "Admin manage order items" on public.order_items for all using (public.is_admin()) with check (public.is_admin());

-- COUPONS, STORE SETTINGS, ACTIVITY LOGS
drop policy if exists "Public read active coupons" on public.coupons;
create policy "Public read active coupons" on public.coupons for select using (is_active = true);
drop policy if exists "Staff manage coupons" on public.coupons;
create policy "Staff manage coupons" on public.coupons for all using (public.is_staff_with('can_manage_coupons')) with check (public.is_staff_with('can_manage_coupons'));
drop policy if exists "Admin manage coupons" on public.coupons;
create policy "Admin manage coupons" on public.coupons for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read store settings" on public.store_settings;
create policy "Public read store settings" on public.store_settings for select using (true);
drop policy if exists "Admin update store settings" on public.store_settings;
create policy "Admin update store settings" on public.store_settings for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage activity logs" on public.activity_logs;
create policy "Admin manage activity logs" on public.activity_logs for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Staff insert own activity logs" on public.activity_logs;
create policy "Staff insert own activity logs" on public.activity_logs for insert
  with check (public.is_active_staff() and actor_id = auth.uid());
drop policy if exists "Staff view own activity logs" on public.activity_logs;
create policy "Staff view own activity logs" on public.activity_logs for select
  using (public.is_active_staff() and actor_id = auth.uid());

-- STAFF TASKS & SUPPORT TICKETS
drop policy if exists "Admin manage staff tasks" on public.staff_tasks;
create policy "Admin manage staff tasks" on public.staff_tasks for all
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Staff view own assigned tasks" on public.staff_tasks;
create policy "Staff view own assigned tasks" on public.staff_tasks for select
  using (public.is_active_staff() and assigned_to = auth.uid());
drop policy if exists "Staff update own assigned tasks" on public.staff_tasks;
create policy "Staff update own assigned tasks" on public.staff_tasks for update
  using (public.is_active_staff() and assigned_to = auth.uid())
  with check (public.is_active_staff() and assigned_to = auth.uid());

drop policy if exists "Customers view own support tickets" on public.support_tickets;
create policy "Customers view own support tickets" on public.support_tickets for select
  using (auth.uid() = customer_id);
drop policy if exists "Customers create own support tickets" on public.support_tickets;
create policy "Customers create own support tickets" on public.support_tickets for insert
  with check (auth.uid() = customer_id or customer_id is null);
drop policy if exists "Staff read support tickets" on public.support_tickets;
create policy "Staff read support tickets" on public.support_tickets for select
  using (public.is_staff_with('can_handle_support') or public.is_staff_with('can_view_customers'));
drop policy if exists "Staff update support tickets" on public.support_tickets;
create policy "Staff update support tickets" on public.support_tickets for update
  using (public.is_staff_with('can_handle_support') or public.is_staff_with('can_view_customers'))
  with check (public.is_staff_with('can_handle_support') or public.is_staff_with('can_view_customers'));
drop policy if exists "Admin manage support tickets" on public.support_tickets;
create policy "Admin manage support tickets" on public.support_tickets for all
  using (public.is_admin()) with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- SECTION 6: SUPABASE STORAGE BUCKET & POLICIES
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "Public read product-images" on storage.objects;
drop policy if exists "Admin and Staff list product-images" on storage.objects;
create policy "Admin and Staff list product-images"
  on storage.objects for select
  using (
    bucket_id = 'product-images'
    and (public.is_admin() or public.is_staff_with('can_manage_inventory'))
  );

drop policy if exists "Admin and Inventory Staff upload product-images" on storage.objects;
create policy "Admin and Inventory Staff upload product-images"
  on storage.objects for insert
  with check (
    bucket_id = 'product-images'
    and (public.is_admin() or public.is_staff_with('can_manage_inventory'))
  );

drop policy if exists "Admin delete product-images" on storage.objects;
create policy "Admin delete product-images"
  on storage.objects for delete
  using (bucket_id = 'product-images' and public.is_admin());

-- -----------------------------------------------------------------------------
-- SECTION 7: INITIAL CONFIGURATION & SEED DATA
-- -----------------------------------------------------------------------------
insert into public.store_settings (id) values (1) on conflict (id) do nothing;

insert into public.brands (name, slug, origin, website) values
  ('KOVA Studio', 'kova-studio', 'Bengaluru, India', 'https://kova.studio'),
  ('KOVA Atelier', 'kova-atelier', 'Kyoto / Bengaluru', 'https://kova.studio/atelier'),
  ('KOVA Acoustics', 'kova-acoustics', 'Berlin / Bengaluru', 'https://kova.studio/audio')
on conflict (slug) do nothing;

insert into public.dealers (name, contact_person, email, phone, gstin, city, state, category_focus)
select * from (values
  ('Apex Precision CNC Pvt Ltd', 'Vikram Deshmukh', 'supply@apexcnc.in', '+91 80 2845 7710', '29AAACA9182K1Z3', 'Bengaluru', 'Karnataka', 'tech'),
  ('Nordic Felt & Timber Craft', 'Meera Krishnan', 'orders@nordiccraft.in', '+91 44 2491 3302', '33AABCN4412P1Z8', 'Chennai', 'Tamil Nadu', 'workspace'),
  ('Vanguard Technical Textiles', 'Kabir Malhotra', 'b2b@vanguardcarry.in', '+91 22 4092 1190', '27AAACV7719M1Z2', 'Mumbai', 'Maharashtra', 'carry')
) as v(name, contact_person, email, phone, gstin, city, state, category_focus)
where not exists (select 1 from public.dealers d where d.gstin = v.gstin);

insert into public.banners (slot, eyebrow, title, subtitle, cta_label, cta_link, image_url, is_active)
select * from (values
  ('hero', 'Collection 04 · Objects for Deep Focus', 'Precision tools for the modern ritual.', 'Machined aluminum power, acoustic Merino wool, and weatherproof everyday carry.', 'Explore Catalog', '/shop', 'https://images.unsplash.com/photo-1593062096033-9a26b09da705?auto=format&fit=crop&w=1400&q=85', true),
  ('announcement', 'Studio Dispatch', 'Complimentary insured shipping above ₹4,999 · Use code KOVA10 for 10% off', 'GST tax invoice included with every dispatch.', 'Shop All', '/shop', '', true)
) as v(slot, eyebrow, title, subtitle, cta_label, cta_link, image_url, is_active)
where not exists (select 1 from public.banners b where b.slot = v.slot);

insert into public.coupons (code, type, value, min_order_amount, max_discount, is_active, expires_at) values ('KOVA10', 'percentage', 10, 2000, 1500, true, '2027-12-31T23:59:59Z') on conflict (code) do nothing;
insert into public.coupons (code, type, value, min_order_amount, max_discount, is_active, expires_at) values ('STUDIO500', 'flat', 500, 4500, 500, true, '2027-12-31T23:59:59Z') on conflict (code) do nothing;

insert into public.categories (name, slug, description, image_url, sort_order) values ('Workspace', 'workspace', 'Precision desk architecture, aluminum stands, and tactile surfaces.', 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=80', 1) on conflict (slug) do nothing;
insert into public.categories (name, slug, description, image_url, sort_order) values ('Tech', 'tech', 'High-density GaN power, machined cables, and modular hubs.', 'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=1200&q=80', 2) on conflict (slug) do nothing;
insert into public.categories (name, slug, description, image_url, sort_order) values ('Carry', 'carry', 'Weatherproof ballistic nylon packs, sleeves, and daily organizers.', 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1200&q=80', 3) on conflict (slug) do nothing;
insert into public.categories (name, slug, description, image_url, sort_order) values ('Audio', 'audio', 'Neutral reference acoustics tuned for focus and travel.', 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1200&q=80', 4) on conflict (slug) do nothing;
insert into public.categories (name, slug, description, image_url, sort_order) values ('Lighting', 'lighting', 'Architectural task lamps with high-CRI warm-dim optics.', 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1200&q=80', 5) on conflict (slug) do nothing;

insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('kova-monolith-gan-100w', 'KV-TCH-100', 'Monolith GaN 100W Charger', '4-Port Anodized Aluminum Desktop Power Station', 'Machined from a single billet of bead-blasted aluminum, the Monolith GaN 100W delivers silent, thermally balanced fast charging across three USB-C PD 3.1 ports and one USB-A port. Engineered to replace bulky plastic bricks on minimalist desks.', 'tech', 5499, 6499, '8504', 18, 28, true, true, '["https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Matte Obsidian","hex":"#111111","sku_suffix":"OBS"},{"name":"Raw Silver","hex":"#C8C8C2","sku_suffix":"SLV"}]'::jsonb, '[{"label":"Total Output","value":"100W GaN III Dynamic Allocation"},{"label":"Ports","value":"3× USB-C (PD 3.1 / PPS), 1× USB-A"},{"label":"Input","value":"100–240V ~ 50/60Hz (BIS Certified)"},{"label":"Dimensions","value":"82 × 54 × 29 mm · 215 g"}]'::jsonb, '6061-T6 Bead-Blasted Aluminum, Flame-Retardant Polycarbonate Core') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('kova-atelier-desk-mat', 'KV-WRK-201', 'Atelier Merino Felt Desk Mat', 'Acoustic Wool & Vegetable-Tanned Leather Edge', 'Hand-cut from 4mm German Merino wool felt with a recessed vegetable-tanned saddle leather pen channel. Dampens mechanical keyboard acoustics while establishing a warm visual boundary across your workspace.', 'workspace', 3499, 3999, '5602', 12, 42, true, true, '["https://images.unsplash.com/photo-1593062096033-9a26b09da705?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1499951360447-b19be8fe80f5?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal Heather","hex":"#2F2F2D","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Dimensions","value":"900 × 400 × 4 mm"},{"label":"Backing","value":"Micro-Dot Natural Rubber Anti-Slip"},{"label":"Care","value":"Spot clean with cold water; lint roll"}]'::jsonb, '100% Merino Wool Felt (OEKO-TEX), Full-Grain Vegetable-Tanned Leather') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('kova-axis-monitor-riser', 'KV-WRK-204', 'Axis Dual-Tier Monitor Shelf', 'Solid Smoked Oak & Powder-Coated Steel', 'Elevates displays 110mm to natural eye level while creating tucked architectural storage underneath for keyboards, audio interfaces, and notebooks. Micro-cork feet protect delicate desk finishes.', 'workspace', 8999, null, '9403', 18, 11, true, true, '["https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Smoked Oak / Black","hex":"#4A3B32","sku_suffix":"OAK"},{"name":"Natural Ash / Chalk","hex":"#D6C8B4","sku_suffix":"ASH"}]'::jsonb, '[{"label":"Dimensions","value":"1120 × 230 × 110 mm"},{"label":"Load Capacity","value":"Up to 35 kg static load"},{"label":"Under-Shelf Bay","value":"Hidden aluminum tray for 14\" laptop"}]'::jsonb, 'FSC-Certified Solid European Oak, 3mm Cold-Rolled Steel, Natural Cork') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('kova-transit-sling-6l', 'KV-CRY-301', 'Transit Modular Sling 6L', '1680D Ballistic Cordura® & Fidlock® V-Buckle', 'Designed for frictionless city movement. Features a suspended micro-fleece tablet sleeve (up to 11"), weather-sealed YKK AquaGuard zippers, and a magnetic Fidlock quick-release strap.', 'carry', 6299, 6999, '4202', 18, 19, true, true, '["https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1547949003-9792a18a2601?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Obsidian Black","hex":"#111111","sku_suffix":"BLK"},{"name":"Deep Sage","hex":"#2D4A3E","sku_suffix":"SGE"}]'::jsonb, '[{"label":"Volume","value":"6 Liters · 320 × 180 × 110 mm"},{"label":"Weight","value":"480 g empty"},{"label":"Hardware","value":"Fidlock® V-Buckle & YKK® AquaGuard"}]'::jsonb, '1680D Recycled Ballistic Nylon, Ripstop Rip-Liner, Anodized Aluminum Hardware') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('kova-reference-anc-headphones', 'KV-AUD-401', 'Reference Studio ANC Headphones', '40mm Beryllium Drivers · 48h Battery', 'Tuned for zero listener fatigue during deep work. Combines hybrid adaptive noise cancellation with lambskin memory-foam cushions and physical machined knurled dials—zero touch-panel misfires.', 'audio', 18999, 21999, '8518', 18, 7, true, false, '["https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#2A2A2A","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Drivers","value":"40mm Custom Beryllium-Coated Dynamic"},{"label":"Codecs","value":"LDAC, aptX Adaptive, AAC, USB-C Lossless"},{"label":"Battery","value":"48 hrs ANC On · 10 min charge = 5 hrs"}]'::jsonb, 'Spring Steel Headband, CNC Aluminum Cups, Perforated Lambskin') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('kova-halo-architectural-lamp', 'KV-LGT-501', 'Halo Cantilever Desk Lamp', 'CRI 97+ Asymmetric Optics · Stepless Rotary Dimmer', 'Precision-balanced cantilever arm casts a wide, glare-free beam exclusively onto your desk surface—eliminating monitor reflections. Weighted cast-iron base includes a solid brass rotary dimmer.', 'lighting', 11499, null, '9405', 18, 14, true, false, '["https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Anodized Black","hex":"#141414","sku_suffix":"BLK"},{"name":"Chalk White","hex":"#EFECE6","sku_suffix":"CHK"}]'::jsonb, '[{"label":"Color Rendering","value":"Ra > 97 Full-Spectrum LED"},{"label":"Color Temp","value":"2700K Warm – 5000K Daylight Stepless"},{"label":"Luminance","value":"950 lm Asymmetric Cut-off"}]'::jsonb, 'Extruded Aluminum Arm, Powder-Coated Cast Iron Base, Optical PMMA Diffuser') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('kova-nomad-laptop-sleeve', 'KV-CRY-305', 'Nomad Magnetic Laptop Folio 14"', 'Waxed Canvas & Recycled Microsuede Interior', 'Zipper-free magnetic closure eliminates accidental aluminum scratches when sliding your laptop in or out. Ultra-slim 6mm profile slips cleanly into backpacks or stands alone as a minimalist document folio.', 'carry', 2999, 3499, '4202', 18, 34, false, false, '["https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Slate Grey","hex":"#52524E","sku_suffix":"SLT"},{"name":"Forest Olive","hex":"#2D4A3E","sku_suffix":"OLV"}]'::jsonb, '[{"label":"Compatibility","value":"14\" MacBook Pro / 13–14\" Ultrabooks"},{"label":"Closure","value":"Concealed Neodymium Magnetic Strip"},{"label":"Padding","value":"3mm High-Density EVA Impact Foam"}]'::jsonb, 'Dry-Waxed Organic Cotton Canvas, Recycled Microsuede Lining') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('kova-tactile-thunderbolt-dock', 'KV-TCH-108', 'Tactile 11-in-1 Thunderbolt 4 Dock', '40Gbps Bandwidth · Dual 4K60Hz · 96W Host Charging', 'Single-cable studio connectivity housed in a finned passive-cooling aluminum chassis. No noisy internal fans—engineered to sit silently beside high-precision audio monitors.', 'tech', 14999, 16999, '8471', 18, 4, false, false, '["https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Space Charcoal","hex":"#1F1F1F","sku_suffix":"SPC"}]'::jsonb, '[{"label":"Downstream","value":"3× TB4, 3× USB-A 10Gbps, SD 4.0 UHS-II"},{"label":"Network","value":"2.5GbE RJ45 Ethernet + 3.5mm Combo Audio"},{"label":"Power Delivery","value":"96W Upstream Host Charge"}]'::jsonb, 'CNC Finned Aluminum Enclosure, Braided 0.8m TB4 Cable Included') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('kova-precision-titanium-pen', 'KV-WRK-209', 'Machined Grade-5 Titanium Pen', 'Bolt-Action Mechanism · Schmidt P900 Refill', 'Turned to ±0.02mm tolerances from Grade-5 Ti-6Al-4V titanium with a satisfying single-fluid J-slot bolt action. Zero springs exposed, balanced slightly forward for effortless longhand notes.', 'workspace', 4299, null, '9608', 12, 23, false, false, '["https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Stonewashed Ti","hex":"#8F8E89","sku_suffix":"TIT"},{"name":"DLC Matte Black","hex":"#111111","sku_suffix":"DLC"}]'::jsonb, '[{"label":"Length / Diameter","value":"136 mm × 10.2 mm"},{"label":"Weight","value":"31 g"},{"label":"Refill","value":"Parker-style G2 / Schmidt EasyFlow 9000"}]'::jsonb, 'Grade-5 Ti-6Al-4V Titanium, Phosphor Bronze Bolt Carrier') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('kova-solstice-field-bottle', 'KV-CRY-312', 'Solstice Vacuum Vessel 650ml', '18/8 Medical-Grade Steel · Matte Ceramic Coating', 'Double-wall copper-lined vacuum insulation maintains cold hydration for 24 hours or pour-over coffee for 12 hours without metallic aftertaste. Fits standard backpack side sleeves and automotive cup holders.', 'carry', 2199, 2499, '9617', 18, 56, false, false, '["https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1570831739435-6601aa3fa4fb?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Chalk Matte","hex":"#EDEAE4","sku_suffix":"CHK"},{"name":"Obsidian","hex":"#111111","sku_suffix":"OBS"},{"name":"Sage","hex":"#2D4A3E","sku_suffix":"SGE"}]'::jsonb, '[{"label":"Capacity","value":"650 ml / 22 oz"},{"label":"Thermal Rating","value":"24h Cold · 12h Hot"},{"label":"Weight","value":"310 g"}]'::jsonb, '18/8 Food-Grade Stainless Steel, BPA-Free Silicone Gasket, Powder Finish') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('monolith-vertical-laptop-dock-11', 'KV-WRK-601', 'Monolith Vertical Laptop Dock', 'Weighted CNC Aluminum Upright Stand', 'Monolith Vertical Laptop Dock (Weighted CNC Aluminum Upright Stand) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 3999, 4599, '9403', 18, 5, true, true, '["https://images.unsplash.com/photo-1593062096033-9a26b09da705?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-601"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('kanso-oak-wrist-rest-12', 'KV-WRK-602', 'Kanso Oak Wrist Rest', 'Ergonomic 65% / 75% Mechanical Keyboard Support', 'Kanso Oak Wrist Rest (Ergonomic 65% / 75% Mechanical Keyboard Support) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 2499, null, '9403', 18, 56, true, false, '["https://images.unsplash.com/photo-1499951360447-b19be8fe80f5?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-602"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('linear-magnetic-cable-bar-13', 'KV-WRK-603', 'Linear Magnetic Cable Bar', 'Self-Adhesive Steel Desk Channel + 4 Anchors', 'Linear Magnetic Cable Bar (Self-Adhesive Steel Desk Channel + 4 Anchors) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 1799, null, '9403', 18, 21, false, false, '["https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-603"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('atelier-valet-catchall-tray-14', 'KV-WRK-604', 'Atelier Valet Catchall Tray', 'Milled Aluminum & Microsuede Lined Organizer', 'Atelier Valet Catchall Tray (Milled Aluminum & Microsuede Lined Organizer) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 2899, 3334, '9403', 18, 31, false, false, '["https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-604"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('axis-single-monitor-arm-15', 'KV-WRK-605', 'Axis Single Monitor Arm', 'Gas-Spring Articulated VESA Mount', 'Axis Single Monitor Arm (Gas-Spring Articulated VESA Mount) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 9499, null, '9403', 18, 41, false, false, '["https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1593062096033-9a26b09da705?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-605"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('nordic-acoustic-desk-divider-16', 'KV-WRK-606', 'Nordic Acoustic Desk Divider', '12mm Compressed PET Felt Privacy Screen', 'Nordic Acoustic Desk Divider (12mm Compressed PET Felt Privacy Screen) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 4499, null, '9403', 18, 51, false, false, '["https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1499951360447-b19be8fe80f5?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-606"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('studio-headphone-arc-stand-17', 'KV-WRK-607', 'Studio Headphone Arc Stand', 'Bent Anodized Aluminum & Silicone Cradle', 'Studio Headphone Arc Stand (Bent Anodized Aluminum & Silicone Cradle) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 3299, 3794, '9403', 18, 16, false, false, '["https://images.unsplash.com/photo-1593062096033-9a26b09da705?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-607"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('grid-architectural-desk-pad-18', 'KV-WRK-608', 'Grid Architectural Desk Pad', 'Full-Grain Matte Leather 800×400mm Blotter', 'Grid Architectural Desk Pad (Full-Grain Matte Leather 800×400mm Blotter) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 4999, null, '9403', 18, 26, false, false, '["https://images.unsplash.com/photo-1499951360447-b19be8fe80f5?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-608"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('tactile-rotary-macro-pad-19', 'KV-WRK-609', 'Tactile Rotary Macro Pad', 'QMK/VIA Programmable CNC Aluminum Knob Deck', 'Tactile Rotary Macro Pad (QMK/VIA Programmable CNC Aluminum Knob Deck) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 5999, null, '9403', 18, 36, false, false, '["https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-609"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('horizon-brass-scale-ruler-20', 'KV-WRK-610', 'Horizon Brass Scale Ruler', 'Solid Unlacquered 300mm Metric Drafting Scale', 'Horizon Brass Scale Ruler (Solid Unlacquered 300mm Metric Drafting Scale) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 1599, 1839, '9403', 18, 5, false, false, '["https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-610"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('modular-pen-tool-cup-21', 'KV-WRK-611', 'Modular Pen & Tool Cup', 'Stackable Concrete & Cork Desk Vessel', 'Modular Pen & Tool Cup (Stackable Concrete & Cork Desk Vessel) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 1499, null, '9403', 18, 56, false, false, '["https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1593062096033-9a26b09da705?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-611"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('vesper-laptop-riser-pro-22', 'KV-WRK-612', 'Vesper Laptop Riser Pro', 'Collapsible 15° Angled Cooling Elevation Frame', 'Vesper Laptop Riser Pro (Collapsible 15° Angled Cooling Elevation Frame) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 3699, null, '9403', 18, 21, false, false, '["https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1499951360447-b19be8fe80f5?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-612"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('index-business-card-block-23', 'KV-WRK-613', 'Index Business Card Block', 'Weighted Machined Steel Display Plinth', 'Index Business Card Block (Weighted Machined Steel Display Plinth) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 1299, 1494, '9403', 18, 31, false, false, '["https://images.unsplash.com/photo-1593062096033-9a26b09da705?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-613"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('folio-a5-hardcover-grid-book-24', 'KV-WRK-614', 'Folio A5 Hardcover Grid Book', '120gsm Munken Cream Thread-Bound Journal', 'Folio A5 Hardcover Grid Book (120gsm Munken Cream Thread-Bound Journal) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 1199, null, '9403', 18, 41, false, false, '["https://images.unsplash.com/photo-1499951360447-b19be8fe80f5?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-614"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('orbit-under-desk-cable-tray-25', 'KV-WRK-615', 'Orbit Under-Desk Cable Tray', 'Powder-Coated Steel Concealed Power Spine', 'Orbit Under-Desk Cable Tray (Powder-Coated Steel Concealed Power Spine) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 2699, null, '9403', 18, 51, false, false, '["https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-615"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('slate-stone-coaster-set-4x-26', 'KV-WRK-616', 'Slate Stone Coaster Set (4x)', 'Honed Natural Basalt with Cork Backing', 'Slate Stone Coaster Set (4x) (Honed Natural Basalt with Cork Backing) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 999, 1149, '9403', 18, 16, false, false, '["https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-616"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('frame-magnetic-memo-rail-27', 'KV-WRK-617', 'Frame Magnetic Memo Rail', 'Brushed Steel Wall & Partition Strip', 'Frame Magnetic Memo Rail (Brushed Steel Wall & Partition Strip) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 2199, null, '9403', 18, 26, false, false, '["https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1593062096033-9a26b09da705?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-617"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('studio-paper-document-tray-28', 'KV-WRK-618', 'Studio Paper & Document Tray', 'Smoked Ash & Matte Steel Stackable Tier', 'Studio Paper & Document Tray (Smoked Ash & Matte Steel Stackable Tier) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 3899, null, '9403', 18, 36, false, false, '["https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1499951360447-b19be8fe80f5?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-618"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('precision-switch-keycap-kit-29', 'KV-WRK-619', 'Precision Switch & Keycap Kit', 'Titanium Puller + Anodized Lubricant Tray', 'Precision Switch & Keycap Kit (Titanium Puller + Anodized Lubricant Tray) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 1899, 2184, '9403', 18, 5, false, false, '["https://images.unsplash.com/photo-1593062096033-9a26b09da705?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-619"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('drafting-mechanical-pencil-0-5-30', 'KV-WRK-620', 'Drafting Mechanical Pencil 0.5', 'Knurled Brass Grip & Zero-Play Chuck', 'Drafting Mechanical Pencil 0.5 (Knurled Brass Grip & Zero-Play Chuck) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 2299, null, '9403', 18, 56, false, false, '["https://images.unsplash.com/photo-1499951360447-b19be8fe80f5?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-620"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('flux-gan-65w-travel-block-31', 'KV-TCH-601', 'Flux GaN 65W Travel Block', 'Foldable Dual USB-C PD 3.0 Pocket Charger', 'Flux GaN 65W Travel Block (Foldable Dual USB-C PD 3.0 Pocket Charger) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 3299, 3794, '8504', 18, 5, true, true, '["https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-601"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('titan-gan-140w-studio-brick-32', 'KV-TCH-602', 'Titan GaN 140W Studio Brick', 'PD 3.1 EPR Fast Power for 16" Workstations', 'Titan GaN 140W Studio Brick (PD 3.1 EPR Fast Power for 16" Workstations) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 7499, null, '8504', 18, 16, true, false, '["https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-602"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('kevlar-240w-usb-c-cable-2m-33', 'KV-TCH-603', 'Kevlar 240W USB-C Cable (2m)', 'E-Marker Chip · Anodized Aluminum Collars', 'Kevlar 240W USB-C Cable (2m) (E-Marker Chip · Anodized Aluminum Collars) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 1499, null, '8504', 18, 26, false, false, '["https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-603"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('halo-qi2-magsafe-stand-34', 'KV-TCH-604', 'Halo Qi2 MagSafe Stand', '15W Cryo-Cooled Weighted Desk Dock', 'Halo Qi2 MagSafe Stand (15W Cryo-Cooled Weighted Desk Dock) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 4999, 5749, '8504', 18, 36, false, false, '["https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-604"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('vault-m-2-nvme-enclosure-35', 'KV-TCH-605', 'Vault M.2 NVMe Enclosure', '10Gbps Tool-Free Finned Aluminum SSD Case', 'Vault M.2 NVMe Enclosure (10Gbps Tool-Free Finned Aluminum SSD Case) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 3499, null, '8504', 18, 46, false, false, '["https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-605"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('pulse-7-in-1-usb-c-hub-mini-36', 'KV-TCH-606', 'Pulse 7-in-1 USB-C Hub Mini', '4K60 HDMI · 100W Pass-Through · SD UHS-II', 'Pulse 7-in-1 USB-C Hub Mini (4K60 HDMI · 100W Pass-Through · SD UHS-II) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 3999, null, '8504', 18, 56, false, false, '["https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-606"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('nomad-universal-gan-adapter-37', 'KV-TCH-607', 'Nomad Universal GaN Adapter', '150+ Country Slide-Lock with 3× USB-C', 'Nomad Universal GaN Adapter (150+ Country Slide-Lock with 3× USB-C) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 4299, 4944, '8504', 18, 21, false, false, '["https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-607"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('apex-3-in-1-foldable-pad-38', 'KV-TCH-608', 'Apex 3-in-1 Foldable Pad', 'Travel Qi2 Charger for Phone, Watch & Buds', 'Apex 3-in-1 Foldable Pad (Travel Qi2 Charger for Phone, Watch & Buds) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 5999, null, '8504', 18, 31, false, false, '["https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-608"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('vector-right-angle-usb4-cable-39', 'KV-TCH-609', 'Vector Right-Angle USB4 Cable', '40Gbps 8K60 Display + 240W Short Link (0.5m)', 'Vector Right-Angle USB4 Cable (40Gbps 8K60 Display + 240W Short Link (0.5m)) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 1899, null, '8504', 18, 41, false, false, '["https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-609"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('grid-6-outlet-surge-strip-40', 'KV-TCH-610', 'Grid 6-Outlet Surge Strip', 'Matte Polycarbonate Desk Power Bar + USB-C', 'Grid 6-Outlet Surge Strip (Matte Polycarbonate Desk Power Bar + USB-C) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 4599, 5289, '8504', 18, 5, false, false, '["https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-610"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('aperture-cnc-webcam-cover-41', 'KV-TCH-611', 'Aperture CNC Webcam Cover', '0.6mm Ultra-Thin Machined Titanium Slider', 'Aperture CNC Webcam Cover (0.6mm Ultra-Thin Machined Titanium Slider) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 899, null, '8504', 18, 16, false, false, '["https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-611"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('core-20-000mah-pd-power-bank-42', 'KV-TCH-612', 'Core 20,000mAh PD Power Bank', '100W Bi-Directional Airline-Safe Cell', 'Core 20,000mAh PD Power Bank (100W Bi-Directional Airline-Safe Cell) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 6999, null, '8504', 18, 26, false, false, '["https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-612"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('studio-magsafe-car-mount-43', 'KV-TCH-613', 'Studio MagSafe Car Mount', 'CNC Aluminum Vent & Dash Magnetic Lock', 'Studio MagSafe Car Mount (CNC Aluminum Vent & Dash Magnetic Lock) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 2499, 2874, '8504', 18, 36, false, false, '["https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-613"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('link-2-5gbe-usb-c-ethernet-44', 'KV-TCH-614', 'Link 2.5GbE USB-C Ethernet', 'Passive Cooled Aluminum Network Adapter', 'Link 2.5GbE USB-C Ethernet (Passive Cooled Aluminum Network Adapter) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 2199, null, '8504', 18, 46, false, false, '["https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-614"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('clarity-oled-usb-power-meter-45', 'KV-TCH-615', 'Clarity OLED USB Power Meter', 'Real-Time Wattage & Voltage Diagnostics', 'Clarity OLED USB Power Meter (Real-Time Wattage & Voltage Diagnostics) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 1999, null, '8504', 18, 56, false, false, '["https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-615"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('braid-displayport-1-4-cable-46', 'KV-TCH-616', 'Braid DisplayPort 1.4 Cable', '8K60 / 4K144Hz Shielded Studio Lead (2m)', 'Braid DisplayPort 1.4 Cable (8K60 / 4K144Hz Shielded Studio Lead (2m)) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 1699, 1954, '8504', 18, 21, false, false, '["https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-616"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('pod-magsafe-desk-puck-47', 'KV-TCH-617', 'Pod MagSafe Desk Puck', 'Weighted Silicone & Steel Wireless Pad', 'Pod MagSafe Desk Puck (Weighted Silicone & Steel Wireless Pad) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 2799, null, '8504', 18, 31, false, false, '["https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-617"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('deck-aluminum-tablet-stand-48', 'KV-TCH-618', 'Deck Aluminum Tablet Stand', 'Dual-Hinge 360° Drafting & Reference Arm', 'Deck Aluminum Tablet Stand (Dual-Hinge 360° Drafting & Reference Arm) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 4199, null, '8504', 18, 41, false, false, '["https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-618"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('micro-reader-sd-cfexpress-49', 'KV-TCH-619', 'Micro-Reader SD + CFexpress', 'UHS-II Dual-Slot High-Speed Offload Dock', 'Micro-Reader SD + CFexpress (UHS-II Dual-Slot High-Speed Offload Dock) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 3799, 4369, '8504', 18, 5, false, false, '["https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-619"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('anchor-magnetic-cable-clips-3x-50', 'KV-TCH-620', 'Anchor Magnetic Cable Clips (3x)', 'Weighted Machined Steel Cord Keepers', 'Anchor Magnetic Cable Clips (3x) (Weighted Machined Steel Cord Keepers) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 1199, null, '8504', 18, 16, false, false, '["https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-620"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('commuter-18l-everyday-pack-51', 'KV-CRY-601', 'Commuter 18L Everyday Pack', 'Suspended 16" Laptop Bay & Clamshell Open', 'Commuter 18L Everyday Pack (Suspended 16" Laptop Bay & Clamshell Open) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 12999, 14949, '4202', 18, 5, true, true, '["https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-601"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('tech-dopp-cable-folio-52', 'KV-CRY-602', 'Tech Dopp & Cable Folio', 'Accordion Ripstop Pockets with Elastic Loops', 'Tech Dopp & Cable Folio (Accordion Ripstop Pockets with Elastic Loops) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 2999, null, '4202', 18, 21, true, false, '["https://images.unsplash.com/photo-1547949003-9792a18a2601?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-602"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('cipher-rfid-aluminum-wallet-53', 'KV-CRY-603', 'Cipher RFID Aluminum Wallet', 'CNC Machined 8-Card Ejector + Cash Strap', 'Cipher RFID Aluminum Wallet (CNC Machined 8-Card Ejector + Cash Strap) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 2799, null, '4202', 18, 31, false, false, '["https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1570831739435-6601aa3fa4fb?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-603"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('transit-crossbody-pouch-2-5l-54', 'KV-CRY-604', 'Transit Crossbody Pouch 2.5L', 'Ultra-Light X-Pac VX21 Pocket Relocator', 'Transit Crossbody Pouch 2.5L (Ultra-Light X-Pac VX21 Pocket Relocator) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 3899, 4484, '4202', 18, 41, false, false, '["https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-604"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('nomad-magnetic-folio-16-55', 'KV-CRY-605', 'Nomad Magnetic Folio 16"', 'Waxed Organic Canvas & Microsuede Sleeve', 'Nomad Magnetic Folio 16" (Waxed Organic Canvas & Microsuede Sleeve) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 3499, null, '4202', 18, 51, false, false, '["https://images.unsplash.com/photo-1570831739435-6601aa3fa4fb?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-605"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('atelier-passport-boarding-case-56', 'KV-CRY-606', 'Atelier Passport & Boarding Case', 'Vegetable-Tanned Leather & Micro-Pen Slot', 'Atelier Passport & Boarding Case (Vegetable-Tanned Leather & Micro-Pen Slot) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 3199, null, '4202', 18, 16, false, false, '["https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1547949003-9792a18a2601?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-606"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('pivot-titanium-key-organizer-57', 'KV-CRY-607', 'Pivot Titanium Key Organizer', 'Silent Grade-5 Stack for 2–8 Keys', 'Pivot Titanium Key Organizer (Silent Grade-5 Stack for 2–8 Keys) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 2299, 2644, '4202', 18, 26, false, false, '["https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-607"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('studio-modular-tote-14l-58', 'KV-CRY-608', 'Studio Modular Tote 14L', 'Stand-Up Ballistic Base with Padded Tech Sleeve', 'Studio Modular Tote 14L (Stand-Up Ballistic Base with Padded Tech Sleeve) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 6999, null, '4202', 18, 36, false, false, '["https://images.unsplash.com/photo-1547949003-9792a18a2601?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-608"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('compression-packing-cubes-3x-59', 'KV-CRY-609', 'Compression Packing Cubes (3x)', 'Ultralight 70D Ripstop Nylon Travel Set', 'Compression Packing Cubes (3x) (Ultralight 70D Ripstop Nylon Travel Set) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 2699, null, '4202', 18, 46, false, false, '["https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1570831739435-6601aa3fa4fb?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-609"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('wash-minimalist-dopp-kit-60', 'KV-CRY-610', 'Wash Minimalist Dopp Kit', 'Waterproof TPU Liner & Wide Lay-Flat Zip', 'Wash Minimalist Dopp Kit (Waterproof TPU Liner & Wide Lay-Flat Zip) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 3299, 3794, '4202', 18, 5, false, false, '["https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-610"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('field-tool-roll-organizer-61', 'KV-CRY-611', 'Field Tool & Roll Organizer', 'Waxed Canvas 6-Slot Everyday Utility Roll', 'Field Tool & Roll Organizer (Waxed Canvas 6-Slot Everyday Utility Roll) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 2499, null, '4202', 18, 21, false, false, '["https://images.unsplash.com/photo-1570831739435-6601aa3fa4fb?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-611"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('weekender-32l-cabin-duffel-62', 'KV-CRY-612', 'Weekender 32L Cabin Duffel', 'Overhead-Compliant Carry-On with Shoe Bay', 'Weekender 32L Cabin Duffel (Overhead-Compliant Carry-On with Shoe Bay) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 14999, null, '4202', 18, 31, false, false, '["https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1547949003-9792a18a2601?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-612"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('carabiner-grade-5-titanium-clip-63', 'KV-CRY-613', 'Carabiner Grade-5 Titanium Clip', 'Wire-Gate CNC Everyday Key Anchor', 'Carabiner Grade-5 Titanium Clip (Wire-Gate CNC Everyday Key Anchor) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 1499, 1724, '4202', 18, 41, false, false, '["https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-613"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('beacon-airtag-armor-case-64', 'KV-CRY-614', 'Beacon AirTag Armor Case', 'Machined Aluminum & Paracord Loop', 'Beacon AirTag Armor Case (Machined Aluminum & Paracord Loop) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 1299, null, '4202', 18, 51, false, false, '["https://images.unsplash.com/photo-1547949003-9792a18a2601?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-614"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('canopy-compact-storm-umbrella-65', 'KV-CRY-615', 'Canopy Compact Storm Umbrella', 'Carbon-Fiber Ribs & Teflon Pongee Canopy', 'Canopy Compact Storm Umbrella (Carbon-Fiber Ribs & Teflon Pongee Canopy) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 2899, null, '4202', 18, 16, false, false, '["https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1570831739435-6601aa3fa4fb?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-615"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('utility-crossbody-strap-66', 'KV-CRY-616', 'Utility Crossbody Strap', 'Quick-Adjust Nylon Webbing + Fidlock Snap', 'Utility Crossbody Strap (Quick-Adjust Nylon Webbing + Fidlock Snap) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 1999, 2299, '4202', 18, 26, false, false, '["https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-616"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('lens-camera-cube-insert-67', 'KV-CRY-617', 'Lens & Camera Cube Insert', 'Padded Divider Pod for Mirror-Less Kits', 'Lens & Camera Cube Insert (Padded Divider Pod for Mirror-Less Kits) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 3599, null, '4202', 18, 36, false, false, '["https://images.unsplash.com/photo-1570831739435-6601aa3fa4fb?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-617"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('hydro-vessel-950ml-matte-68', 'KV-CRY-618', 'Hydro Vessel 950ml Matte', 'Double-Wall Vacuum Insulated Field Bottle', 'Hydro Vessel 950ml Matte (Double-Wall Vacuum Insulated Field Bottle) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 2599, null, '4202', 18, 46, false, false, '["https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1547949003-9792a18a2601?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-618"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('courier-messenger-brief-12l-69', 'KV-CRY-619', 'Courier Messenger Brief 12L', 'Convertible Briefcase & Shoulder Carry', 'Courier Messenger Brief 12L (Convertible Briefcase & Shoulder Carry) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 9999, 11499, '4202', 18, 5, false, false, '["https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-619"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('slim-card-sleeve-vegetable-tan-70', 'KV-CRY-620', 'Slim Card Sleeve Vegetable Tan', '3-Slot Hand-Burnished Edge Pocket Wallet', 'Slim Card Sleeve Vegetable Tan (3-Slot Hand-Burnished Edge Pocket Wallet) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 1899, null, '4202', 18, 21, false, false, '["https://images.unsplash.com/photo-1547949003-9792a18a2601?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-620"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('monolith-nearfield-monitors-pair-71', 'KV-AUD-601', 'Monolith Nearfield Monitors (Pair)', '4" Kevlar Woofer · Class-D Bi-Amped', 'Monolith Nearfield Monitors (Pair) (4" Kevlar Woofer · Class-D Bi-Amped) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 24999, 28749, '8518', 18, 5, true, true, '["https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-601"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('air-true-wireless-reference-buds-72', 'KV-AUD-602', 'Air True Wireless Reference Buds', 'Hybrid ANC · Multipoint · Qi2 Case', 'Air True Wireless Reference Buds (Hybrid ANC · Multipoint · Qi2 Case) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 11999, null, '8518', 18, 26, true, false, '["https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-602"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('dac-01-desktop-usb-c-amp-73', 'KV-AUD-603', 'Dac-01 Desktop USB-C Amp', 'ESS Sabre 32-Bit DAC with Knurled Gain Dial', 'Dac-01 Desktop USB-C Amp (ESS Sabre 32-Bit DAC with Knurled Gain Dial) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 8499, null, '8518', 18, 36, false, false, '["https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-603"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('planar-studio-iem-monitors-74', 'KV-AUD-604', 'Planar Studio IEM Monitors', '14.2mm Planar Magnetic · Detachable MMCX', 'Planar Studio IEM Monitors (14.2mm Planar Magnetic · Detachable MMCX) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 9999, 11499, '8518', 18, 46, false, false, '["https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1558089687-f282ffcbc126?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-604"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('broadcast-cardioid-usb-mic-75', 'KV-AUD-605', 'Broadcast Cardioid USB Mic', 'Zero-Latency Monitoring & Built-In Pop Filter', 'Broadcast Cardioid USB Mic (Zero-Latency Monitoring & Built-In Pop Filter) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 7999, null, '8518', 18, 56, false, false, '["https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-605"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('low-profile-desk-mic-boom-arm-76', 'KV-AUD-606', 'Low-Profile Desk Mic Boom Arm', 'Hidden Internal Cable Routing & Clamp', 'Low-Profile Desk Mic Boom Arm (Hidden Internal Cable Routing & Clamp) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 4999, null, '8518', 18, 21, false, false, '["https://images.unsplash.com/photo-1558089687-f282ffcbc126?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-606"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('pulse-portable-bluetooth-cube-77', 'KV-AUD-607', 'Pulse Portable Bluetooth Cube', 'Anodized Grille · 18h Playtime · IP67', 'Pulse Portable Bluetooth Cube (Anodized Grille · 18h Playtime · IP67) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 6499, 7474, '8518', 18, 31, false, false, '["https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-607"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('isolation-speaker-wedge-pads-78', 'KV-AUD-608', 'Isolation Speaker Wedge Pads', 'High-Density 50kg/m³ Acoustic Decouplers', 'Isolation Speaker Wedge Pads (High-Density 50kg/m³ Acoustic Decouplers) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 1699, null, '8518', 18, 41, false, false, '["https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-608"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('balanced-4-4mm-braided-lead-79', 'KV-AUD-609', 'Balanced 4.4mm Braided Lead', '8-Core Silver-Plated OFC Headphone Cable', 'Balanced 4.4mm Braided Lead (8-Core Silver-Plated OFC Headphone Cable) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 2999, null, '8518', 18, 51, false, false, '["https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-609"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('pocket-usb-c-hi-res-dongle-80', 'KV-AUD-610', 'Pocket USB-C Hi-Res Dongle', '32-bit/384kHz CX31993 Inline DAC Adapter', 'Pocket USB-C Hi-Res Dongle (32-bit/384kHz CX31993 Inline DAC Adapter) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 1799, 2069, '8518', 18, 5, false, false, '["https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1558089687-f282ffcbc126?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-610"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('acoustic-hexagon-wall-tiles-6x-81', 'KV-AUD-611', 'Acoustic Hexagon Wall Tiles (6x)', 'Beveled Sound-Absorbing Charcoal Felt', 'Acoustic Hexagon Wall Tiles (6x) (Beveled Sound-Absorbing Charcoal Felt) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 3499, null, '8518', 18, 26, false, false, '["https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-611"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('vault-hard-shell-audio-case-82', 'KV-AUD-612', 'Vault Hard-Shell Audio Case', 'Compression-Molded EVA for Over-Ear Cans', 'Vault Hard-Shell Audio Case (Compression-Molded EVA for Over-Ear Cans) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 1999, null, '8518', 18, 36, false, false, '["https://images.unsplash.com/photo-1558089687-f282ffcbc126?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-612"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('knurled-desktop-volume-hub-83', 'KV-AUD-613', 'Knurled Desktop Volume Hub', 'USB-HID Lossless Hardware Rotary Controller', 'Knurled Desktop Volume Hub (USB-HID Lossless Hardware Rotary Controller) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 2799, 3219, '8518', 18, 46, false, false, '["https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-613"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('studio-open-back-mixing-cans-84', 'KV-AUD-614', 'Studio Open-Back Mixing Cans', '50mm Neodymium Planar Reference Fit', 'Studio Open-Back Mixing Cans (50mm Neodymium Planar Reference Fit) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 16999, null, '8518', 18, 56, false, false, '["https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-614"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('tactile-ear-tip-memory-pack-85', 'KV-AUD-615', 'Tactile Ear-Tip Memory Pack', '3 Pairs Slow-Rebound Acoustic Foam Tips', 'Tactile Ear-Tip Memory Pack (3 Pairs Slow-Rebound Acoustic Foam Tips) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 999, null, '8518', 18, 21, false, false, '["https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-615"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('xlr-studio-interface-2-2-86', 'KV-AUD-616', 'XLR Studio Interface 2×2', 'Ultra-Low-Noise Preamps & 48V Phantom', 'XLR Studio Interface 2×2 (Ultra-Low-Noise Preamps & 48V Phantom) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 12499, 14374, '8518', 18, 31, false, false, '["https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1558089687-f282ffcbc126?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-616"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('braided-aux-3-5mm-studio-lead-87', 'KV-AUD-617', 'Braided Aux 3.5mm Studio Lead', 'Gold-Plated TRS Connectors (1.5m)', 'Braided Aux 3.5mm Studio Lead (Gold-Plated TRS Connectors (1.5m)) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 1199, null, '8518', 18, 41, false, false, '["https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-617"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('condenser-shock-mount-spider-88', 'KV-AUD-618', 'Condenser Shock Mount Spider', 'Machined Metal Anti-Vibration Cradle', 'Condenser Shock Mount Spider (Machined Metal Anti-Vibration Cradle) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 2199, null, '8518', 18, 51, false, false, '["https://images.unsplash.com/photo-1558089687-f282ffcbc126?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-618"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('optical-toslink-reference-cable-89', 'KV-AUD-619', 'Optical TOSLINK Reference Cable', '2m Jacketed Fiber Digital Audio Link', 'Optical TOSLINK Reference Cable (2m Jacketed Fiber Digital Audio Link) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 1399, 1609, '8518', 18, 5, false, false, '["https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-619"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('acoustic-timber-diffuser-panel-90', 'KV-AUD-620', 'Acoustic Timber Diffuser Panel', 'Solid Ash Wood Slats on Recycled Felt Backing', 'Acoustic Timber Diffuser Panel (Solid Ash Wood Slats on Recycled Felt Backing) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 5999, null, '8518', 18, 26, false, false, '["https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-620"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('beam-asymmetric-monitor-bar-91', 'KV-LGT-601', 'Beam Asymmetric Monitor Bar', 'Zero-Glare Screen Light + Wireless Puck Dial', 'Beam Asymmetric Monitor Bar (Zero-Glare Screen Light + Wireless Puck Dial) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 5499, 6324, '9405', 18, 5, true, true, '["https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1540932239986-30128078f3c5?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-601"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('cylinder-cordless-table-lamp-92', 'KV-LGT-602', 'Cylinder Cordless Table Lamp', 'Touch Dimming · 40h USB-C Rechargeable Cell', 'Cylinder Cordless Table Lamp (Touch Dimming · 40h USB-C Rechargeable Cell) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 4299, null, '9405', 18, 31, true, false, '["https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1565814329452-e1efa11c5b89?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-602"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('arc-architectural-floor-lamp-93', 'KV-LGT-603', 'Arc Architectural Floor Lamp', '165cm Minimalist Column with Warm-Dim LED', 'Arc Architectural Floor Lamp (165cm Minimalist Column with Warm-Dim LED) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 17999, null, '9405', 18, 41, false, false, '["https://images.unsplash.com/photo-1540932239986-30128078f3c5?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-603"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('beacon-brass-bedside-lantern-94', 'KV-LGT-604', 'Beacon Brass Bedside Lantern', '2200K–3000K Candle-Warm Portable Glow', 'Beacon Brass Bedside Lantern (2200K–3000K Candle-Warm Portable Glow) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 6299, 7244, '9405', 18, 51, false, false, '["https://images.unsplash.com/photo-1565814329452-e1efa11c5b89?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-604"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('linear-magnetic-under-shelf-bar-95', 'KV-LGT-605', 'Linear Magnetic Under-Shelf Bar', 'Motion-Sensed CRI 95+ Aluminum Strip (60cm)', 'Linear Magnetic Under-Shelf Bar (Motion-Sensed CRI 95+ Aluminum Strip (60cm)) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 2699, null, '9405', 18, 16, false, false, '["https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-605"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('studio-clamp-drafting-lamp-96', 'KV-LGT-606', 'Studio Clamp Drafting Lamp', '3-Axis Counterbalanced Desk Clamp Optics', 'Studio Clamp Drafting Lamp (3-Axis Counterbalanced Desk Clamp Optics) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 7999, null, '9405', 18, 26, false, false, '["https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-606"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('orb-opal-frosted-glass-sphere-97', 'KV-LGT-607', 'Orb Opal Frosted Glass Sphere', 'Hand-Blown Matte Diffuser on Stone Base', 'Orb Opal Frosted Glass Sphere (Hand-Blown Matte Diffuser on Stone Base) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 5299, 6094, '9405', 18, 36, false, false, '["https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1540932239986-30128078f3c5?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-607"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('sconce-minimalist-wall-washer-98', 'KV-LGT-608', 'Sconce Minimalist Wall Washer', 'Up/Down Indirect Architectural Aluminum Fixture', 'Sconce Minimalist Wall Washer (Up/Down Indirect Architectural Aluminum Fixture) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 6999, null, '9405', 18, 46, false, false, '["https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1565814329452-e1efa11c5b89?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-608"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('folio-clip-on-book-light-99', 'KV-LGT-609', 'Folio Clip-On Book Light', 'Amber Blue-Light-Free 1800K Night Reader', 'Folio Clip-On Book Light (Amber Blue-Light-Free 1800K Night Reader) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 1599, null, '9405', 18, 56, false, false, '["https://images.unsplash.com/photo-1540932239986-30128078f3c5?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-609"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('pendant-linear-studio-bar-100', 'KV-LGT-610', 'Pendant Linear Studio Bar', '120cm Suspended Aluminum Task Luminaire', 'Pendant Linear Studio Bar (120cm Suspended Aluminum Task Luminaire) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 14999, 17249, '9405', 18, 5, false, false, '["https://images.unsplash.com/photo-1565814329452-e1efa11c5b89?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-610"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('monolith-bedside-cube-glow-101', 'KV-LGT-611', 'Monolith Bedside Cube Glow', 'Smoked Walnut & Warm Acrylic Ambient Light', 'Monolith Bedside Cube Glow (Smoked Walnut & Warm Acrylic Ambient Light) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 3499, null, '9405', 18, 31, false, false, '["https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-611"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('spot-accent-desk-projector-102', 'KV-LGT-612', 'Spot Accent Desk Projector', 'Precision 24° Optical Glass Lens Task Light', 'Spot Accent Desk Projector (Precision 24° Optical Glass Lens Task Light) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 4799, null, '9405', 18, 41, false, false, '["https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-612"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('halo-ring-creator-key-light-103', 'KV-LGT-613', 'Halo Ring Creator Key Light', 'CRI 98+ Bi-Color Softbox with Desk Stand', 'Halo Ring Creator Key Light (CRI 98+ Bi-Color Softbox with Desk Stand) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 6499, 7474, '9405', 18, 51, false, false, '["https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1540932239986-30128078f3c5?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-613"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('dusk-sunset-ambient-projector-104', 'KV-LGT-614', 'Dusk Sunset Ambient Projector', '2700K–1900K Optical Horizon Gradient Lamp', 'Dusk Sunset Ambient Projector (2700K–1900K Optical Horizon Gradient Lamp) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 2999, null, '9405', 18, 16, false, false, '["https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1565814329452-e1efa11c5b89?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-614"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('smart-cri-98-e27-filament-bulb-105', 'KV-LGT-615', 'Smart CRI-98 E27 Filament Bulb', 'Flicker-Free Warm-Dim Studio Replacement', 'Smart CRI-98 E27 Filament Bulb (Flicker-Free Warm-Dim Studio Replacement) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 1199, null, '9405', 18, 26, false, false, '["https://images.unsplash.com/photo-1540932239986-30128078f3c5?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-615"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('puck-under-cabinet-light-set-3x-106', 'KV-LGT-616', 'Puck Under-Cabinet Light Set (3x)', 'Magnetic USB-C Rechargeable Warm Strips', 'Puck Under-Cabinet Light Set (3x) (Magnetic USB-C Rechargeable Warm Strips) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 2399, 2759, '9405', 18, 36, false, false, '["https://images.unsplash.com/photo-1565814329452-e1efa11c5b89?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-616"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('nomad-leather-handle-lantern-107', 'KV-LGT-617', 'Nomad Leather-Handle Lantern', 'IP54 Outdoor & Patio Cordless Ambient Light', 'Nomad Leather-Handle Lantern (IP54 Outdoor & Patio Cordless Ambient Light) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 4999, null, '9405', 18, 46, false, false, '["https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-617"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('ceramic-matte-dome-table-lamp-108', 'KV-LGT-618', 'Ceramic Matte Dome Table Lamp', 'Slip-Cast Stoneware Shade · Linen Cord', 'Ceramic Matte Dome Table Lamp (Slip-Cast Stoneware Shade · Linen Cord) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 7499, null, '9405', 18, 56, false, false, '["https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-618"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('task-slim-aluminum-spotlight-109', 'KV-LGT-619', 'Task Slim Aluminum Spotlight', 'Magnetic Rail Mount Focused Reading Beam', 'Task Slim Aluminum Spotlight (Magnetic Rail Mount Focused Reading Beam) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 3899, 4484, '9405', 18, 5, false, false, '["https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1540932239986-30128078f3c5?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#3A3A38","sku_suffix":"GRP"},{"name":"Sandstone","hex":"#D8D2C7","sku_suffix":"SND"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-619"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base') on conflict (slug) do nothing;
insert into public.products (slug, sku, name, subtitle, description, category_slug, price_inr, compare_at_price_inr, hsn_code, gst_rate, stock, is_featured, is_bestseller, images, variants, specs, materials) values ('rotary-brass-inline-dimmer-110', 'KV-LGT-620', 'Rotary Brass Inline Dimmer', 'Heavy Knurled Solid Brass Cord Controller', 'Rotary Brass Inline Dimmer (Heavy Knurled Solid Brass Cord Controller) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 1899, null, '9405', 18, 31, false, false, '["https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1565814329452-e1efa11c5b89?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal","hex":"#2A2A2A","sku_suffix":"CHR"},{"name":"Warm Stone","hex":"#B8B3A8","sku_suffix":"STN"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-620"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base') on conflict (slug) do nothing;

-- -----------------------------------------------------------------------------
-- SECTION 7B: STEP 8 PAYMENTS, RAZORPAY, GST, INVOICES & WEBHOOKS (Idempotent)
-- -----------------------------------------------------------------------------
alter table public.store_settings
  add column if not exists business_address text not null default '42 Indiranagar 100 Feet Road, Bengaluru 560038',
  add column if not exists invoice_prefix text not null default 'INV/KV/26-27/',
  add column if not exists next_invoice_seq int not null default 1003,
  add column if not exists tax_inclusive boolean not null default true,
  add column if not exists charge_gst_on_shipping boolean not null default false,
  add column if not exists shipping_gst_rate numeric(5, 2) not null default 18.00,
  add column if not exists pincode_rules jsonb not null default '{"enabled": false, "blocked_prefixes": [], "serviceable_prefixes": []}'::jsonb,
  add column if not exists currency_code text not null default 'INR',
  add column if not exists currency_symbol text not null default '₹',
  add column if not exists send_order_confirmation_email boolean not null default true,
  add column if not exists send_payment_receipt_email boolean not null default true;

alter table public.orders
  add column if not exists razorpay_order_id text default '',
  add column if not exists currency text not null default 'INR',
  add column if not exists seller_snapshot jsonb not null default '{}'::jsonb,
  add column if not exists tax_inclusive boolean not null default true,
  add column if not exists shipping_gst_amount numeric(10, 2) not null default 0,
  add column if not exists refunded_amount numeric(10, 2) not null default 0,
  add column if not exists paid_at timestamptz,
  add column if not exists confirmed_at timestamptz;

create table if not exists public.gst_rates (
  id uuid primary key default gen_random_uuid(),
  rate numeric(5, 2) unique not null check (rate >= 0 and rate <= 28),
  label text not null,
  description text default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.gst_rates (rate, label, description, is_active) values
  (0, '0% Exempt', 'Zero-rated / GST exempt goods', true),
  (5, '5% GST', 'Essential & entry architectural goods', true),
  (12, '12% GST', 'Standard wool, felt & writing instruments', true),
  (18, '18% GST', 'Electronics, furniture, lighting & carry', true),
  (28, '28% GST', 'Luxury & high-tier specialty goods', true)
on conflict (rate) do nothing;

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete cascade,
  order_number text not null,
  user_id uuid references public.profiles(id) on delete set null,
  gateway text not null default 'razorpay' check (gateway in ('razorpay', 'stripe', 'cod', 'manual')),
  gateway_order_id text default '',
  gateway_payment_id text default '',
  method text default '',
  amount numeric(10, 2) not null check (amount >= 0),
  currency text not null default 'INR',
  status text not null default 'created'
    check (status in ('created', 'pending', 'authorized', 'paid', 'failed', 'cancelled', 'refunded', 'partially_refunded')),
  verified_server_side boolean not null default false,
  signature_verified boolean not null default false,
  failure_reason text default '',
  raw_response jsonb not null default '{}'::jsonb,
  captured_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_payments_unique_gateway_payment_id
  on public.payments(gateway, gateway_payment_id)
  where gateway_payment_id <> '';

create table if not exists public.payment_attempts (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete cascade,
  order_number text not null,
  user_id uuid references public.profiles(id) on delete set null,
  gateway text not null default 'razorpay',
  gateway_order_id text default '',
  gateway_payment_id text default '',
  status text not null default 'initiated',
  error_code text default '',
  error_description text default '',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.refunds (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid references public.payments(id) on delete set null,
  order_id uuid references public.orders(id) on delete cascade,
  order_number text not null,
  user_id uuid references public.profiles(id) on delete set null,
  gateway text not null default 'razorpay',
  gateway_refund_id text default '',
  gateway_payment_id text default '',
  amount numeric(10, 2) not null check (amount > 0),
  currency text not null default 'INR',
  reason text default '',
  status text not null default 'pending' check (status in ('pending', 'processed', 'failed')),
  processed_by uuid references public.profiles(id) on delete set null,
  raw_response jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_refunds_unique_gateway_refund_id
  on public.refunds(gateway, gateway_refund_id)
  where gateway_refund_id <> '';

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text unique not null,
  order_id uuid unique not null references public.orders(id) on delete cascade,
  order_number text not null,
  user_id uuid references public.profiles(id) on delete set null,
  seller_snapshot jsonb not null default '{}'::jsonb,
  buyer_snapshot jsonb not null default '{}'::jsonb,
  items_snapshot jsonb not null default '[]'::jsonb,
  tax_summary jsonb not null default '{}'::jsonb,
  subtotal numeric(10, 2) not null,
  discount_amount numeric(10, 2) not null default 0,
  taxable_value numeric(10, 2) not null default 0,
  cgst_amount numeric(10, 2) not null default 0,
  sgst_amount numeric(10, 2) not null default 0,
  igst_amount numeric(10, 2) not null default 0,
  shipping_fee numeric(10, 2) not null default 0,
  shipping_gst_amount numeric(10, 2) not null default 0,
  total_amount numeric(10, 2) not null,
  currency text not null default 'INR',
  status text not null default 'issued' check (status in ('issued', 'cancelled', 'refunded')),
  issued_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('razorpay', 'stripe')),
  event_id text not null,
  event_type text not null,
  gateway_order_id text default '',
  gateway_payment_id text default '',
  order_number text default '',
  signature_verified boolean not null default false,
  processing_status text not null default 'received'
    check (processing_status in ('received', 'processed', 'ignored_duplicate', 'failed')),
  error_message text default '',
  payload jsonb not null default '{}'::jsonb,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (provider, event_id)
);

alter table public.gst_rates enable row level security;
alter table public.payments enable row level security;
alter table public.payment_attempts enable row level security;
alter table public.refunds enable row level security;
alter table public.invoices enable row level security;
alter table public.webhook_events enable row level security;

drop policy if exists "Public read active gst rates" on public.gst_rates;
create policy "Public read active gst rates" on public.gst_rates for select using (is_active = true);
drop policy if exists "Admin manage gst rates" on public.gst_rates;
create policy "Admin manage gst rates" on public.gst_rates for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Customers view own payments" on public.payments;
create policy "Customers view own payments" on public.payments for select
  using (auth.uid() = user_id or exists (select 1 from public.orders o where o.id = payments.order_id and o.user_id = auth.uid()));
drop policy if exists "Staff view payments" on public.payments;
create policy "Staff view payments" on public.payments for select using (public.is_staff_with('can_manage_orders') or public.is_staff_with('can_view_reports'));
drop policy if exists "Admin full access payments" on public.payments;
create policy "Admin full access payments" on public.payments for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Customers view own payment attempts" on public.payment_attempts;
create policy "Customers view own payment attempts" on public.payment_attempts for select using (auth.uid() = user_id);
drop policy if exists "Admin full access payment attempts" on public.payment_attempts;
create policy "Admin full access payment attempts" on public.payment_attempts for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Customers view own refunds" on public.refunds;
create policy "Customers view own refunds" on public.refunds for select
  using (auth.uid() = user_id or exists (select 1 from public.orders o where o.id = refunds.order_id and o.user_id = auth.uid()));
drop policy if exists "Staff view refunds" on public.refunds;
create policy "Staff view refunds" on public.refunds for select using (public.is_staff_with('can_manage_orders') or public.is_staff_with('can_view_reports'));
drop policy if exists "Admin full access refunds" on public.refunds;
create policy "Admin full access refunds" on public.refunds for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Customers view own invoices" on public.invoices;
create policy "Customers view own invoices" on public.invoices for select
  using (auth.uid() = user_id or exists (select 1 from public.orders o where o.id = invoices.order_id and o.user_id = auth.uid()));
drop policy if exists "Staff view invoices" on public.invoices;
create policy "Staff view invoices" on public.invoices for select using (public.is_staff_with('can_manage_orders') or public.is_staff_with('can_view_reports'));
drop policy if exists "Admin full access invoices" on public.invoices;
create policy "Admin full access invoices" on public.invoices for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin read webhook events" on public.webhook_events;
create policy "Admin read webhook events" on public.webhook_events for select using (public.is_admin());

alter table public.orders add column if not exists stock_deducted boolean not null default false;
create sequence if not exists public.kova_order_seq start with 1004;

create or replace function public.next_kova_order_identifiers()
returns table (seq_num bigint, order_number text, invoice_number text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_seq bigint;
  v_prefix text := 'INV/KV/26-27/';
begin
  v_seq := nextval('public.kova_order_seq');
  select coalesce(nullif(invoice_prefix, ''), 'INV/KV/26-27/') into v_prefix from public.store_settings where id = 1;
  update public.store_settings set next_invoice_seq = v_seq + 1 where id = 1;
  return query select v_seq, 'KOVA-' || extract(year from now())::int::text || '-' || v_seq::text, v_prefix || lpad(v_seq::text, 4, '0');
end;
$$;

grant execute on function public.next_kova_order_identifiers() to anon, authenticated, service_role;

create or replace function public.deduct_order_stock_once(p_order_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_claimed uuid;
begin
  update public.orders set stock_deducted = true where id = p_order_id and coalesce(stock_deducted, false) = false returning id into v_claimed;
  if v_claimed is null then return false; end if;
  update public.products p set stock = greatest(0, p.stock - item_totals.qty)
    from (select oi.product_id, sum(oi.quantity)::int as qty from public.order_items oi where oi.order_id = p_order_id and oi.product_id is not null group by oi.product_id) item_totals
   where p.id = item_totals.product_id;
  return true;
end;
$$;

grant execute on function public.deduct_order_stock_once(uuid) to service_role;

-- -----------------------------------------------------------------------------
-- SECTION 8: VERIFICATION QUERIES (Run after execution to confirm setup)
-- -----------------------------------------------------------------------------
select 'categories' as table_name, count(*) as row_count from public.categories
union all
select 'products', count(*) from public.products
union all
select 'brands', count(*) from public.brands
union all
select 'dealers', count(*) from public.dealers
union all
select 'coupons', count(*) from public.coupons
union all
select 'banners', count(*) from public.banners
union all
select 'store_settings', count(*) from public.store_settings
union all
select 'gst_rates', count(*) from public.gst_rates
union all
select 'payments', count(*) from public.payments
union all
select 'refunds', count(*) from public.refunds
union all
select 'invoices', count(*) from public.invoices
union all
select 'webhook_events', count(*) from public.webhook_events;
