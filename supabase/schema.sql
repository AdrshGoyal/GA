-- ============================================================================
-- GOYAL AGENCIES - SUPABASE POSTGRESQL SCHEMA & STORAGE SETUP
-- Run this script once in your Supabase Dashboard -> SQL Editor -> New Query
-- Project ID: xxieheruzspnkooiapnj
-- ============================================================================

-- 1. Business Settings & Catalogue Export Configuration
CREATE TABLE IF NOT EXISTS public.business_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  business_name TEXT NOT NULL,
  tagline TEXT DEFAULT '',
  city TEXT DEFAULT '',
  district TEXT DEFAULT '',
  state TEXT DEFAULT '',
  address TEXT DEFAULT '',
  pincode TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  alt_phone TEXT DEFAULT '',
  whatsapp TEXT DEFAULT '',
  email TEXT DEFAULT '',
  google_maps_url TEXT DEFAULT '',
  gstin TEXT DEFAULT '',
  about_us TEXT DEFAULT '',
  service_area TEXT DEFAULT '',
  business_hours TEXT DEFAULT '',
  min_order_policy TEXT DEFAULT '',
  dispatch_info TEXT DEFAULT '',
  logo_url TEXT DEFAULT '/logo.png',
  catalogue_export_config JSONB DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Product Categories
CREATE TABLE IF NOT EXISTS public.categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  icon_name TEXT,
  sort_order INTEGER DEFAULT 1
);

-- 3. Wholesale Products Catalogue
CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  brand TEXT DEFAULT 'Wholesale',
  category_id TEXT NOT NULL,
  pack_size TEXT NOT NULL,
  price TEXT DEFAULT '',
  description TEXT DEFAULT '',
  image TEXT DEFAULT '',
  availability TEXT DEFAULT 'IN_STOCK',
  is_featured BOOLEAN DEFAULT FALSE,
  whatsapp_enabled BOOLEAN DEFAULT TRUE,
  min_quantity TEXT DEFAULT '',
  tags JSONB DEFAULT '[]'::jsonb,
  offer_enabled BOOLEAN DEFAULT FALSE,
  offer_title TEXT DEFAULT '',
  offer_details TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Customer Wholesale Enquiries
CREATE TABLE IF NOT EXISTS public.enquiries (
  id TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL,
  business_name TEXT DEFAULT '',
  mobile_number TEXT NOT NULL,
  city_area TEXT DEFAULT '',
  product_interest TEXT DEFAULT '',
  required_quantity TEXT DEFAULT '',
  message TEXT DEFAULT '',
  status TEXT DEFAULT 'NEW',
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Official Wholesale QR Codes (Rendered on last page of PDF Catalogue)
CREATE TABLE IF NOT EXISTS public.qr_codes (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  image TEXT NOT NULL,
  category TEXT DEFAULT 'PAYMENT',
  sort_order INTEGER DEFAULT 1,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Partner Brands & Companies Showcase (Front Page Section)
CREATE TABLE IF NOT EXISTS public.partner_brands (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  logo TEXT NOT NULL,
  description TEXT DEFAULT '',
  website TEXT DEFAULT '',
  category TEXT DEFAULT '',
  sort_order INTEGER DEFAULT 1,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Admin Users (Backend-only via Secret Key)
CREATE TABLE IF NOT EXISTS public.admin_users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  secret_code_hash TEXT,
  secret_code_salt TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.admin_users
  ADD COLUMN IF NOT EXISTS secret_code_hash TEXT,
  ADD COLUMN IF NOT EXISTS secret_code_salt TEXT;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- Public users can read catalogue data and submit enquiries;
-- Admin writes & private data are restricted to your backend Secret Key.
-- ============================================================================

ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qr_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read business_settings" ON public.business_settings;
CREATE POLICY "Public read business_settings" ON public.business_settings FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read categories" ON public.categories;
CREATE POLICY "Public read categories" ON public.categories FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read products" ON public.products;
CREATE POLICY "Public read products" ON public.products FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read active qr_codes" ON public.qr_codes;
CREATE POLICY "Public read active qr_codes" ON public.qr_codes FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "Public read active partner_brands" ON public.partner_brands;
CREATE POLICY "Public read active partner_brands" ON public.partner_brands FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "Public insert enquiries" ON public.enquiries;
CREATE POLICY "Public insert enquiries" ON public.enquiries FOR INSERT WITH CHECK (true);

-- ============================================================================
-- SUPABASE STORAGE BUCKET FOR UPLOADED IMAGES (Products, QR Codes, Brand Logos)
-- ============================================================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('goyal-assets', 'goyal-assets', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public read goyal-assets" ON storage.objects;
CREATE POLICY "Public read goyal-assets"
ON storage.objects FOR SELECT
USING (bucket_id = 'goyal-assets');

-- ============================================================================
-- MIGRATION: ADD PER-PRODUCT OFFER TAG & DETAILS COLUMNS (SAFE TO RE-RUN)
-- ============================================================================

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS offer_enabled BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS offer_title TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS offer_details TEXT DEFAULT '';

