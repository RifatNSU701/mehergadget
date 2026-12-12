-- MeherGadget Phase 5 Idempotent Supabase Schema & Storage Setup
-- Safe to paste and re-run in the Supabase SQL Editor.

create extension if not exists pgcrypto;

-- ============================================================================
-- 1. STORE SETTINGS (Singleton)
-- ============================================================================
create table if not exists public.store_settings (
  id text primary key default 'default',
  store_name text not null default 'MeherGadget',
  tagline_en text not null default 'Authentic Tech & Mobile Store',
  tagline_bn text not null default 'বিশ্বস্ত প্রযুক্তি ও স্মার্টফোন স্টোর',
  hotline text not null default '01700-000000',
  whatsapp_number text not null default '8801700000000',
  email text not null default 'support@mehergadget.com.bd',
  showroom_address_en text not null default 'House 14, Road 6, Dhanmondi, Dhaka 1205',
  showroom_address_bn text not null default 'বাড়ি ১৪, রোড ৬, ধানমন্ডি, ঢাকা ১২০৫',
  delivery_inside_dhaka integer not null default 70,
  delivery_outside_dhaka integer not null default 130,
  bkash_number text not null default '01700-000001',
  bkash_type text not null default 'Merchant / Payment',
  nagad_number text not null default '01700-000002',
  nagad_type text not null default 'Personal / Send Money',
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 2. HERO BANNERS
-- ============================================================================
create table if not exists public.hero_banners (
  id text primary key,
  slot text not null check (slot in ('hero_slide', 'promo_top', 'promo_bottom')),
  title_en text not null,
  title_bn text not null,
  subtitle_en text not null default '',
  subtitle_bn text not null default '',
  badge_en text not null default '',
  badge_bn text not null default '',
  price_label_en text not null default '',
  price_label_bn text not null default '',
  cta_label_en text not null default 'Shop Now',
  cta_label_bn text not null default 'এখনই কিনুন',
  cta_href text not null default '/shop',
  image_url text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true
);

-- ============================================================================
-- 3. CATEGORIES & BRANDS
-- ============================================================================
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_en text not null,
  name_bn text not null,
  subtitle_en text not null default '',
  subtitle_bn text not null default '',
  icon_name text not null default 'Smartphone',
  image_url text not null default '',
  sort_order integer not null default 0,
  is_active boolean not null default true
);

create table if not exists public.brands (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  logo_url text not null default '',
  tagline_en text not null default '',
  tagline_bn text not null default '',
  sort_order integer not null default 0,
  is_active boolean not null default true
);

-- ============================================================================
-- 4. PRODUCTS, IMAGES, VARIANTS, SPECS
-- ============================================================================
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_en text not null,
  name_bn text not null,
  short_desc_en text not null default '',
  short_desc_bn text not null default '',
  description_en text not null default '',
  description_bn text not null default '',
  brand_slug text not null,
  category_slug text not null,
  condition text not null default 'brand_new' check (condition in ('brand_new', 'pre_owned')),
  warranty_type text not null default 'official' check (warranty_type in ('official', 'unofficial')),
  warranty_label_en text not null default '',
  warranty_label_bn text not null default '',
  base_price integer not null default 0,
  regular_price integer not null default 0,
  is_featured boolean not null default false,
  is_flash_deal boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_category on public.products (category_slug);
create index if not exists idx_products_brand on public.products (brand_slug);
create index if not exists idx_products_active on public.products (is_active);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  alt text not null default '',
  is_primary boolean not null default false,
  sort_order integer not null default 0
);

create index if not exists idx_product_images_product on public.product_images (product_id);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  sku text not null unique,
  color_name text not null default '',
  color_name_bn text not null default '',
  color_hex text not null default '#1C1917',
  ram text not null default '',
  storage text not null default '',
  region text not null default 'Global',
  price integer not null default 0,
  regular_price integer not null default 0,
  stock_qty integer not null default 0,
  is_active boolean not null default true
);

create index if not exists idx_product_variants_product on public.product_variants (product_id);

create table if not exists public.product_specs (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  spec_group text not null default 'General',
  label_en text not null,
  label_bn text not null default '',
  value_en text not null,
  value_bn text not null default '',
  sort_order integer not null default 0
);

create index if not exists idx_product_specs_product on public.product_specs (product_id);

-- ============================================================================
-- 5. CUSTOMERS, ORDERS, ORDER ITEMS
-- ============================================================================
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  full_name text not null,
  phone text not null unique,
  email text not null default '',
  default_address text not null default '',
  total_orders integer not null default 0,
  total_spent integer not null default 0,
  is_blocked boolean not null default false,
  block_reason text not null default '',
  admin_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid references auth.users(id) on delete set null,
  customer_id uuid references public.customers(id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  delivery_zone text not null check (delivery_zone in ('dhaka', 'nationwide')),
  delivery_address text not null,
  delivery_note text not null default '',
  payment_method text not null check (payment_method in ('cod', 'bkash', 'nagad', 'card_emi')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'pending_verification', 'verified', 'paid', 'rejected')),
  mobile_wallet text not null default '',
  sender_number text not null default '',
  transaction_id text not null default '',
  subtotal integer not null default 0,
  delivery_fee integer not null default 0,
  coupon_code text,
  discount_amount integer not null default 0,
  advance_paid integer not null default 0,
  total_amount integer not null default 0,
  due_amount integer not null default 0,
  order_status text not null default 'pending' check (order_status in ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
  stock_restored boolean not null default false,
  admin_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Idempotent upgrades for existing deployments
alter table public.customers add column if not exists auth_user_id uuid unique references auth.users(id) on delete set null;
alter table public.orders add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.orders add column if not exists stock_restored boolean not null default false;
alter table public.orders add column if not exists coupon_code text;
alter table public.orders add column if not exists discount_amount integer not null default 0;
alter table public.orders drop constraint if exists orders_payment_status_check;
alter table public.orders add constraint orders_payment_status_check
  check (payment_status in ('unpaid', 'pending_verification', 'verified', 'paid', 'rejected'));

create index if not exists idx_orders_user_id on public.orders (user_id);
create index if not exists idx_customers_auth_user_id on public.customers (auth_user_id);

-- ============================================================================
-- 5b. CUSTOMER CARTS (Cross-Device Sync)
-- ============================================================================
create table if not exists public.customer_carts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  items jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 5c. PROMO / COUPON CODES
-- ============================================================================
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  discount_type text not null check (discount_type in ('fixed', 'percent')),
  discount_value integer not null check (discount_value > 0),
  min_order_amount integer not null default 0,
  max_discount_amount integer,
  usage_limit integer,
  used_count integer not null default 0,
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 5d. CUSTOMER WISHLISTS
-- ============================================================================
create table if not exists public.customer_wishlists (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

-- ============================================================================
-- 5e. VERIFIED PRODUCT REVIEWS
-- ============================================================================
create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  rating integer not null check (rating between 1 and 5),
  comment text not null,
  is_verified_purchase boolean not null default false,
  is_approved boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_reviews_product on public.product_reviews (product_id, is_approved, created_at desc);
create index if not exists idx_product_reviews_user_product on public.product_reviews (user_id, product_id);

create index if not exists idx_orders_number_phone on public.orders (order_number, customer_phone);
create index if not exists idx_orders_status on public.orders (order_status);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id text not null,
  variant_id text not null default '',
  product_name_en text not null,
  product_name_bn text not null default '',
  variant_label text not null default '',
  sku text not null default '',
  image_url text not null default '',
  unit_price integer not null default 0,
  quantity integer not null default 1,
  line_total integer not null default 0
);

create index if not exists idx_order_items_order on public.order_items (order_id);

-- ============================================================================
-- 6. ADMIN USERS
-- ============================================================================
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null default 'admin',
  created_at timestamptz not null default now()
);

-- Helper function to avoid recursive RLS lookups on admin_users
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
  );
$$;

-- ============================================================================
-- 7. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
alter table public.store_settings enable row level security;
alter table public.hero_banners enable row level security;
alter table public.categories enable row level security;
alter table public.brands enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_specs enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.customer_carts enable row level security;
alter table public.coupons enable row level security;
alter table public.customer_wishlists enable row level security;
alter table public.product_reviews enable row level security;
alter table public.admin_users enable row level security;

-- Public catalog read policies
drop policy if exists "Public read store_settings" on public.store_settings;
create policy "Public read store_settings" on public.store_settings
  for select using (true);

drop policy if exists "Public read active hero_banners" on public.hero_banners;
create policy "Public read active hero_banners" on public.hero_banners
  for select using (is_active = true);

drop policy if exists "Public read active categories" on public.categories;
create policy "Public read active categories" on public.categories
  for select using (is_active = true);

drop policy if exists "Public read active brands" on public.brands;
create policy "Public read active brands" on public.brands
  for select using (is_active = true);

drop policy if exists "Public read active products" on public.products;
create policy "Public read active products" on public.products
  for select using (is_active = true);

drop policy if exists "Public read product_images" on public.product_images;
create policy "Public read product_images" on public.product_images
  for select using (
    exists (
      select 1 from public.products p
      where p.id = product_id and p.is_active = true
    )
  );

drop policy if exists "Public read active product_variants" on public.product_variants;
create policy "Public read active product_variants" on public.product_variants
  for select using (
    is_active = true and exists (
      select 1 from public.products p
      where p.id = product_id and p.is_active = true
    )
  );

drop policy if exists "Public read product_specs" on public.product_specs;
create policy "Public read product_specs" on public.product_specs
  for select using (
    exists (
      select 1 from public.products p
      where p.id = product_id and p.is_active = true
    )
  );

-- Authenticated admin full access policies across all 12 tables
drop policy if exists "Admin all store_settings" on public.store_settings;
create policy "Admin all store_settings" on public.store_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin all hero_banners" on public.hero_banners;
create policy "Admin all hero_banners" on public.hero_banners
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin all categories" on public.categories;
create policy "Admin all categories" on public.categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin all brands" on public.brands;
create policy "Admin all brands" on public.brands
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin all products" on public.products;
create policy "Admin all products" on public.products
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin all product_images" on public.product_images;
create policy "Admin all product_images" on public.product_images
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin all product_variants" on public.product_variants;
create policy "Admin all product_variants" on public.product_variants
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin all product_specs" on public.product_specs;
create policy "Admin all product_specs" on public.product_specs
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin all customers" on public.customers;
create policy "Admin all customers" on public.customers
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin all orders" on public.orders;
create policy "Admin all orders" on public.orders
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin all order_items" on public.order_items;
create policy "Admin all order_items" on public.order_items
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Self read admin_users" on public.admin_users;
create policy "Self read admin_users" on public.admin_users
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Admin manage admin_users" on public.admin_users;
create policy "Admin manage admin_users" on public.admin_users
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Customer self-service RLS policies
drop policy if exists "Customer read own profile" on public.customers;
create policy "Customer read own profile" on public.customers
  for select to authenticated using (auth.uid() = auth_user_id);

drop policy if exists "Customer update own safe profile" on public.customers;
create policy "Customer update own safe profile" on public.customers
  for update to authenticated
  using (auth.uid() = auth_user_id)
  with check (auth.uid() = auth_user_id);

drop policy if exists "Customer read own orders" on public.orders;
create policy "Customer read own orders" on public.orders
  for select to authenticated
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.customers c
      where c.id = customer_id and c.auth_user_id = auth.uid()
    )
  );

drop policy if exists "Customer read own order_items" on public.order_items;
create policy "Customer read own order_items" on public.order_items
  for select to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (
        o.user_id = auth.uid()
        or exists (
          select 1 from public.customers c
          where c.id = o.customer_id and c.auth_user_id = auth.uid()
        )
      )
    )
  );

drop policy if exists "Customer manage own cart" on public.customer_carts;
create policy "Customer manage own cart" on public.customer_carts
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Admin all customer_carts" on public.customer_carts;
create policy "Admin all customer_carts" on public.customer_carts
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Coupons: admin-only (validation goes through server API)
drop policy if exists "Admin all coupons" on public.coupons;
create policy "Admin all coupons" on public.coupons
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Customer wishlists: user owns their rows; admin full access
drop policy if exists "Customer read own wishlist" on public.customer_wishlists;
create policy "Customer read own wishlist" on public.customer_wishlists
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Customer insert own wishlist" on public.customer_wishlists;
create policy "Customer insert own wishlist" on public.customer_wishlists
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Customer delete own wishlist" on public.customer_wishlists;
create policy "Customer delete own wishlist" on public.customer_wishlists
  for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "Admin all customer_wishlists" on public.customer_wishlists;
create policy "Admin all customer_wishlists" on public.customer_wishlists
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Product reviews: public sees approved only; admin full access
drop policy if exists "Public read approved product_reviews" on public.product_reviews;
create policy "Public read approved product_reviews" on public.product_reviews
  for select using (is_approved = true);

drop policy if exists "Admin all product_reviews" on public.product_reviews;
create policy "Admin all product_reviews" on public.product_reviews
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ============================================================================
-- 8. STORAGE BUCKET: product-images
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "Public read product-images" on storage.objects;
create policy "Public read product-images" on storage.objects
  for select using (bucket_id = 'product-images');

drop policy if exists "Admin insert product-images" on storage.objects;
create policy "Admin insert product-images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "Admin update product-images" on storage.objects;
create policy "Admin update product-images" on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "Admin delete product-images" on storage.objects;
create policy "Admin delete product-images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-images' and public.is_admin());

-- ============================================================================
-- 9. SCHEMA & TABLE GRANTS (Prevents permission error 42501)
-- ============================================================================
grant usage on schema public to anon, authenticated, service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;

-- Public storefront catalog & approved review read access
grant select on
  public.store_settings,
  public.hero_banners,
  public.categories,
  public.brands,
  public.products,
  public.product_images,
  public.product_variants,
  public.product_specs,
  public.product_reviews
to anon, authenticated;

-- Authenticated user self-service & admin grants (restricted by RLS)
grant select on public.admin_users, public.orders, public.order_items to authenticated;
grant select on public.customers to authenticated;
revoke update on public.customers from authenticated;
grant update (full_name, phone, email, default_address, updated_at) on public.customers to authenticated;
grant select, insert, update, delete on public.customer_carts to authenticated;
grant select, insert, delete on public.customer_wishlists to authenticated;
grant select, insert, update, delete on public.coupons, public.product_reviews to authenticated;
