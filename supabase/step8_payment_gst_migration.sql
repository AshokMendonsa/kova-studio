-- =============================================================================
-- KOVA E-COMMERCE — STEP 8 MIGRATION: PAYMENTS, RAZORPAY, GST & INVOICES
-- =============================================================================
-- Idempotent additive migration for existing Supabase PostgreSQL databases.
-- Does NOT rebuild existing tables or erase existing orders/products/profiles.
-- Run this script in Supabase SQL Editor.

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. EXPAND store_settings WITH BUSINESS ADDRESS, TAX MODES, INVOICE & PINCODE RULES
-- -----------------------------------------------------------------------------
alter table public.store_settings
  add column if not exists business_address text not null default '42 Indiranagar 100 Feet Road, Bengaluru 560038',
  add column if not exists invoice_prefix text not null default 'INV/KV/26-27/',
  add column if not exists next_invoice_seq int not null default 1003,
  add column if not exists tax_inclusive boolean not null default true,
  add column if not exists charge_gst_on_shipping boolean not null default false,
  add column if not exists shipping_gst_rate numeric(5, 2) not null default 18.00,
  add column if not exists pincode_rules jsonb not null default '{
    "enabled": false,
    "blocked_prefixes": [],
    "serviceable_prefixes": []
  }'::jsonb,
  add column if not exists currency_code text not null default 'INR',
  add column if not exists currency_symbol text not null default '₹',
  add column if not exists send_order_confirmation_email boolean not null default true,
  add column if not exists send_payment_receipt_email boolean not null default true;

-- -----------------------------------------------------------------------------
-- 2. EXPAND orders WITH RAZORPAY ORDER ID, CURRENCY, IMMUTABLE SELLER SNAPSHOT & REFUNDS
-- -----------------------------------------------------------------------------
alter table public.orders
  add column if not exists razorpay_order_id text default '',
  add column if not exists currency text not null default 'INR',
  add column if not exists seller_snapshot jsonb not null default '{}'::jsonb,
  add column if not exists tax_inclusive boolean not null default true,
  add column if not exists shipping_gst_amount numeric(10, 2) not null default 0,
  add column if not exists refunded_amount numeric(10, 2) not null default 0,
  add column if not exists stock_deducted boolean not null default false,
  add column if not exists paid_at timestamptz,
  add column if not exists confirmed_at timestamptz;

create index if not exists idx_orders_razorpay_order_id on public.orders(razorpay_order_id) where razorpay_order_id <> '';
create index if not exists idx_orders_payment_reference on public.orders(payment_reference) where payment_reference <> '';

-- -----------------------------------------------------------------------------
-- 3. CONFIGURABLE GST SLAB RATES (0%, 5%, 12%, 18%, 28%)
-- -----------------------------------------------------------------------------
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

-- -----------------------------------------------------------------------------
-- 4. PAYMENTS & TRANSACTIONS LEDGER
-- -----------------------------------------------------------------------------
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

create index if not exists idx_payments_order_id on public.payments(order_id);
create index if not exists idx_payments_order_number on public.payments(order_number);
create index if not exists idx_payments_user_id on public.payments(user_id);
create index if not exists idx_payments_gateway_order on public.payments(gateway_order_id) where gateway_order_id <> '';
create unique index if not exists idx_payments_unique_gateway_payment_id
  on public.payments(gateway, gateway_payment_id)
  where gateway_payment_id <> '';

-- -----------------------------------------------------------------------------
-- 5. PAYMENT ATTEMPTS & STATUS AUDIT TRAIL
-- -----------------------------------------------------------------------------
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

create index if not exists idx_payment_attempts_order_number on public.payment_attempts(order_number);
create index if not exists idx_payment_attempts_gateway_order on public.payment_attempts(gateway_order_id) where gateway_order_id <> '';

-- -----------------------------------------------------------------------------
-- 6. REFUNDS LEDGER
-- -----------------------------------------------------------------------------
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

create index if not exists idx_refunds_order_id on public.refunds(order_id);
create index if not exists idx_refunds_order_number on public.refunds(order_number);
create unique index if not exists idx_refunds_unique_gateway_refund_id
  on public.refunds(gateway, gateway_refund_id)
  where gateway_refund_id <> '';

-- -----------------------------------------------------------------------------
-- 7. IMMUTABLE INVOICE RECORDS
-- -----------------------------------------------------------------------------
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

create index if not exists idx_invoices_order_number on public.invoices(order_number);
create index if not exists idx_invoices_user_id on public.invoices(user_id);

-- -----------------------------------------------------------------------------
-- 8. WEBHOOK EVENT LOGS & IDEMPOTENCY
-- -----------------------------------------------------------------------------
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

create index if not exists idx_webhook_events_order_number on public.webhook_events(order_number) where order_number <> '';

-- -----------------------------------------------------------------------------
-- 9. UPDATED_AT TRIGGERS FOR NEW TABLES
-- -----------------------------------------------------------------------------
drop trigger if exists trg_payments_updated_at on public.payments;
create trigger trg_payments_updated_at
  before update on public.payments
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_refunds_updated_at on public.refunds;
create trigger trg_refunds_updated_at
  before update on public.refunds
  for each row execute function public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 10. ROW LEVEL SECURITY POLICIES FOR NEW TABLES
-- -----------------------------------------------------------------------------
alter table public.gst_rates enable row level security;
alter table public.payments enable row level security;
alter table public.payment_attempts enable row level security;
alter table public.refunds enable row level security;
alter table public.invoices enable row level security;
alter table public.webhook_events enable row level security;

-- GST RATES
drop policy if exists "Public read active gst rates" on public.gst_rates;
create policy "Public read active gst rates"
  on public.gst_rates for select using (is_active = true);
drop policy if exists "Admin manage gst rates" on public.gst_rates;
create policy "Admin manage gst rates"
  on public.gst_rates for all using (public.is_admin()) with check (public.is_admin());

-- PAYMENTS
drop policy if exists "Customers view own payments" on public.payments;
create policy "Customers view own payments"
  on public.payments for select using (
    auth.uid() = user_id
    or exists (
      select 1 from public.orders o
      where o.id = payments.order_id and o.user_id = auth.uid()
    )
  );
drop policy if exists "Staff view payments" on public.payments;
create policy "Staff view payments"
  on public.payments for select using (
    public.is_staff_with('can_manage_orders') or public.is_staff_with('can_view_reports')
  );
drop policy if exists "Admin full access payments" on public.payments;
create policy "Admin full access payments"
  on public.payments for all using (public.is_admin()) with check (public.is_admin());

-- PAYMENT ATTEMPTS
drop policy if exists "Customers view own payment attempts" on public.payment_attempts;
create policy "Customers view own payment attempts"
  on public.payment_attempts for select using (auth.uid() = user_id);
drop policy if exists "Admin full access payment attempts" on public.payment_attempts;
create policy "Admin full access payment attempts"
  on public.payment_attempts for all using (public.is_admin()) with check (public.is_admin());

-- REFUNDS
drop policy if exists "Customers view own refunds" on public.refunds;
create policy "Customers view own refunds"
  on public.refunds for select using (
    auth.uid() = user_id
    or exists (
      select 1 from public.orders o
      where o.id = refunds.order_id and o.user_id = auth.uid()
    )
  );
drop policy if exists "Staff view refunds" on public.refunds;
create policy "Staff view refunds"
  on public.refunds for select using (
    public.is_staff_with('can_manage_orders') or public.is_staff_with('can_view_reports')
  );
drop policy if exists "Admin full access refunds" on public.refunds;
create policy "Admin full access refunds"
  on public.refunds for all using (public.is_admin()) with check (public.is_admin());

-- INVOICES
drop policy if exists "Customers view own invoices" on public.invoices;
create policy "Customers view own invoices"
  on public.invoices for select using (
    auth.uid() = user_id
    or exists (
      select 1 from public.orders o
      where o.id = invoices.order_id and o.user_id = auth.uid()
    )
  );
drop policy if exists "Staff view invoices" on public.invoices;
create policy "Staff view invoices"
  on public.invoices for select using (
    public.is_staff_with('can_manage_orders') or public.is_staff_with('can_view_reports')
  );
drop policy if exists "Admin full access invoices" on public.invoices;
create policy "Admin full access invoices"
  on public.invoices for all using (public.is_admin()) with check (public.is_admin());

-- WEBHOOK EVENTS (Admin & backend service_role only)
drop policy if exists "Admin read webhook events" on public.webhook_events;
create policy "Admin read webhook events"
  on public.webhook_events for select using (public.is_admin());

-- -----------------------------------------------------------------------------
-- 11. ATOMIC ORDER/INVOICE SEQUENCE & IDEMPOTENT STOCK DEDUCTION RPCs
-- -----------------------------------------------------------------------------
create sequence if not exists public.kova_order_seq start with 1004;

do $$
declare
  v_seed bigint := 1004;
begin
  select greatest(coalesce(next_invoice_seq, 1004), 1004)
    into v_seed
    from public.store_settings
   where id = 1;
  if coalesce(v_seed, 1004) > 1004 then
    perform setval('public.kova_order_seq', v_seed, false);
  end if;
exception when undefined_table then
  null;
end $$;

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
  select coalesce(nullif(invoice_prefix, ''), 'INV/KV/26-27/')
    into v_prefix
    from public.store_settings
   where id = 1;

  update public.store_settings
     set next_invoice_seq = v_seq + 1
   where id = 1;

  return query select
    v_seq,
    'KOVA-' || extract(year from now())::int::text || '-' || v_seq::text,
    v_prefix || lpad(v_seq::text, 4, '0');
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
  update public.orders
     set stock_deducted = true
   where id = p_order_id
     and coalesce(stock_deducted, false) = false
  returning id into v_claimed;

  if v_claimed is null then
    return false;
  end if;

  update public.products p
     set stock = greatest(0, p.stock - item_totals.qty)
    from (
      select oi.product_id, sum(oi.quantity)::int as qty
        from public.order_items oi
       where oi.order_id = p_order_id
         and oi.product_id is not null
       group by oi.product_id
    ) item_totals
   where p.id = item_totals.product_id;

  return true;
end;
$$;

grant execute on function public.deduct_order_stock_once(uuid) to service_role;
