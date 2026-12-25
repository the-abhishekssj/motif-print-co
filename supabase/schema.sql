-- Motif Print Co. Supabase Schema & Starter Seed (Free Tier Compatible)
-- Run this in your Supabase Dashboard -> SQL Editor. Safe to re-run anytime.

create extension if not exists "pgcrypto";

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  subtitle text not null default '',
  description text not null default '',
  category text not null check (category in ('prints-frames', 'drinkware', 'apparel-carry', 'desk-objects')),
  product_type text not null default '',
  has_subtype boolean not null default false,
  product_subtype text not null default '',
  model_type text not null check (model_type in ('framed-print', 'mug', 'mason-jar', 'bottle', 'tote-bag', 't-shirt', 'keychain')),
  model_url text not null default '',
  model_print_aspect numeric,
  is_3d_enabled boolean not null default true,
  has_variants boolean not null default false,
  variant_type text not null default '',
  variants jsonb not null default '[]'::jsonb,
  starting_price_inr integer not null default 0,
  dimensions text not null default '',
  material_spec text not null default '',
  finishes text[] not null default '{}',
  orientation text not null default 'object' check (orientation in ('portrait', 'landscape', 'square', 'object')),
  tone text not null default 'architectural' check (tone in ('warm', 'monochrome', 'architectural', 'vibrant')),
  image_url text not null,
  gallery_urls text[] not null default '{}',
  is_featured boolean not null default false,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_events (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  session_id text not null,
  event_type text not null check (event_type in ('view', 'linger', 'whatsapp_click', 'call_click', 'inquiry_submit')),
  duration_seconds integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_events_product_id on public.product_events(product_id);
create index if not exists idx_product_events_created_at on public.product_events(created_at desc);

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  product_title text,
  customer_name text not null,
  customer_contact text not null,
  preferred_finish text,
  message text not null default '',
  status text not null default 'new' check (status in ('new', 'contacted', 'archived')),
  created_at timestamptz not null default now()
);

create table if not exists public.studio_settings (
  id text primary key default 'default',
  studio_name text not null default 'Motif Print Co.',
  tagline text not null default 'Architectural Photo Printing, Custom Framing & Object Craft.',
  phone text not null default '+91 8308597933',
  whatsapp_number text not null default '918308597933',
  email text not null default 'enquiries@motifprintco.com',
  address text not null default 'Shop 07, Building 05, M.G Road, Nashik - 422001',
  hours text not null default 'Mon – Sat · 10:00 AM – 9:30 PM',
  maps_url text not null default 'https://maps.app.goo.gl/pnZMFzGGx7rxVsMWA',
  instagram_url text not null default 'https://instagram.com/motifprint.co',
  instagram_handle text not null default '@motifprint.co',
  updated_at timestamptz not null default now()
);

alter table public.studio_settings
  add column if not exists instagram_url text not null default 'https://instagram.com/motifprint.co';
alter table public.studio_settings
  add column if not exists instagram_handle text not null default '@motifprint.co';

-- Idempotent product schema upgrades for segregated product types, sub-types, 3D toggle, and variants
alter table public.products
  add column if not exists product_type text not null default '';
alter table public.products
  add column if not exists has_subtype boolean not null default false;
alter table public.products
  add column if not exists product_subtype text not null default '';
alter table public.products
  add column if not exists is_3d_enabled boolean not null default true;
alter table public.products
  add column if not exists model_url text not null default '';
alter table public.products
  add column if not exists model_print_aspect numeric;
alter table public.products
  add column if not exists has_variants boolean not null default false;
alter table public.products
  add column if not exists variant_type text not null default '';
alter table public.products
  add column if not exists variants jsonb not null default '[]'::jsonb;

drop index if exists idx_products_parent_product_id;
alter table public.products drop column if exists parent_product_id;
alter table public.products drop column if exists variant_label;
alter table public.products drop column if exists show_in_catalog;

create index if not exists idx_products_product_type on public.products(product_type);
create index if not exists idx_products_subtype on public.products(product_subtype);

update public.products
set product_type = case
  when model_type = 'mug' then 'Mugs'
  when model_type = 'mason-jar' then 'Mason Jars'
  when model_type = 'bottle' then 'Flasks & Bottles'
  when model_type = 'tote-bag' then 'Tote Bags'
  when model_type = 't-shirt' then 'T-Shirts'
  when model_type = 'keychain' then 'Acrylic Keychains'
  when model_type = 'framed-print' and slug like '%canvas%' then 'Textured Canvas'
  else 'Framed Prints'
end
where product_type = '';

-- Enable Row Level Security
alter table public.products enable row level security;
alter table public.product_events enable row level security;
alter table public.inquiries enable row level security;
alter table public.studio_settings enable row level security;

-- Public storefront policies (idempotent)
drop policy if exists "Public can read published products" on public.products;
create policy "Public can read published products"
  on public.products for select
  using (is_published = true);

drop policy if exists "Public can read studio settings" on public.studio_settings;
create policy "Public can read studio settings"
  on public.studio_settings for select
  using (true);

drop policy if exists "Public can log product telemetry" on public.product_events;
create policy "Public can log product telemetry"
  on public.product_events for insert
  with check (true);

drop policy if exists "Public can submit inquiries" on public.inquiries;
create policy "Public can submit inquiries"
  on public.inquiries for insert
  with check (true);

-- Storage bucket for CMS artwork & product images
insert into storage.buckets (id, name, public)
values ('motif-assets', 'motif-assets', true)
on conflict (id) do nothing;

drop policy if exists "Public read access for motif-assets" on storage.objects;
create policy "Public read access for motif-assets"
  on storage.objects for select
  using (bucket_id = 'motif-assets');

-- Default Studio Settings Seed
insert into public.studio_settings (
  id, studio_name, tagline, phone, whatsapp_number, email, address, hours, maps_url, instagram_url, instagram_handle
) values (
  'default',
  'Motif Print Co.',
  'Architectural Photo Printing, Custom Framing & Object Craft.',
  '+91 8308597933',
  '918308597933',
  'enquiries@motifprintco.com',
  'Shop 07, Building 05, M.G Road, Nashik - 422001',
  'Mon – Sat · 10:00 AM – 9:30 PM',
  'https://maps.app.goo.gl/pnZMFzGGx7rxVsMWA',
  'https://instagram.com/motifprint.co',
  '@motifprint.co'
)
on conflict (id) do nothing;

-- Starter Product Showcase Seed
insert into public.products (
  id, slug, title, subtitle, description, category, product_type, has_subtype, product_subtype, model_type,
  is_3d_enabled, has_variants, variant_type, variants, starting_price_inr,
  dimensions, material_spec, finishes, orientation, tone, image_url, gallery_urls, is_featured, is_published
) values
(
  '11111111-1111-4111-8111-000000000001',
  'brutalist-concrete-framed-print',
  'Archival Framed Print & Textured Canvas',
  'Museum Cotton Rag 310gsm · Hand-Milled Frame',
  'Your photographs printed in ultra-high archival pigment resolution on museum-grade cotton rag or gallery-wrapped textured canvas. Inspect frame depth, mat proportions, and wall scale live before reaching out for custom sizing.',
  'prints-frames', 'Framed Prints', false, '', 'framed-print', true, false, '', '[]'::jsonb, 2490,
  'A3 (30 × 42 cm) to A1 (60 × 84 cm) · Custom sizes',
  'Hahnemuhle 310gsm Photo Rag · Anodized Aluminum / Raw Brass / Ash',
  ARRAY['Raw Brushed Brass', 'Matte Slate Aluminum', 'Natural Ash Wood', 'Gallery Wrapped Canvas'],
  'portrait', 'architectural',
  '/placeholders/brutalist-courtyard.png',
  ARRAY['/placeholders/brutalist-courtyard.png', '/placeholders/copper-dunes.png', '/placeholders/monochrome-botanical.jpg', '/placeholders/bauhaus-geometry.png'],
  true, true
),
(
  '11111111-1111-4111-8111-000000000002',
  'monolith-ceramic-photo-mug',
  'Monolith 360° Ceramic Photo Mug',
  'Kiln-Fused Sublimation · 330ml Stoneware',
  'Heavy-walled stoneware mug engineered for seamless edge-to-edge photographic wrapping. Dishwasher-safe kiln coating keeps rich shadows and warm highlights sharp without fading.',
  'drinkware', 'Mugs', false, '', 'mug', true, false, '', '[]'::jsonb, 649,
  '9.5 cm Height × 8.2 cm Diameter · 330 ml',
  'High-Density Glazed Ceramic · Glossy Kiln Finish',
  ARRAY[]::text[],
  'object', 'warm',
  '/placeholders/copper-dunes.png',
  ARRAY['/placeholders/copper-dunes.png', '/placeholders/brutalist-courtyard.png', '/placeholders/bauhaus-geometry.png'],
  true, true
),
(
  '11111111-1111-4111-8111-000000000003',
  'atelier-mason-jar-mug',
  'Studio Frosted Mason Jar Mug',
  'Tempered Glass Vessel · Brushed Metal Lid',
  'Handled glass mason jar mug featuring crisp translucent or frosted photo transfer. Ideal for studio desks, cold brews, and bespoke event gifting.',
  'drinkware', 'Mason Jars', false, '', 'mason-jar', true, false, '', '[]'::jsonb, 799,
  '13.2 cm Height × 7.8 cm Diameter · 450 ml',
  'Frosted Borosilicate Glass · Brushed Copper / Steel Screw Lid',
  ARRAY['Frosted Matte Glass', 'Clear Gloss Glass'],
  'object', 'vibrant',
  '/placeholders/bauhaus-geometry.png',
  ARRAY['/placeholders/bauhaus-geometry.png', '/placeholders/monochrome-botanical.jpg', '/placeholders/copper-dunes.png'],
  true, true
),
(
  '11111111-1111-4111-8111-000000000004',
  'anodized-horizon-flask',
  'Precision Insulated Print Flask',
  'Double-Wall Stainless Steel · 600ml Wrap',
  'Architectural vacuum-insulated flask with full radial artwork printing and leak-proof brushed metal cap. Built for crisp photography, geometric patterns, or studio branding.',
  'drinkware', 'Flasks & Bottles', false, '', 'bottle', true, false, '', '[]'::jsonb, 1190,
  '24 cm Height × 7.2 cm Diameter · 600 ml',
  '304 Food-Grade Steel · Matte Powder Polymer Sublimation Coat',
  ARRAY['Brushed Steel Cap', 'Copper Anodized Cap', 'Matte Slate Cap'],
  'object', 'architectural',
  '/placeholders/brutalist-courtyard.png',
  ARRAY['/placeholders/brutalist-courtyard.png', '/placeholders/bauhaus-geometry.png', '/placeholders/copper-dunes.png'],
  false, true
),
(
  '11111111-1111-4111-8111-000000000005',
  'atelier-heavy-canvas-tote',
  'Atelier Heavyweight Canvas Tote',
  '420gsm Organic Duck Canvas · Fine Art Print',
  'Structured architectural tote bag with deep gusset and reinforced webbing straps. Printed using breathable pigment inks that preserve fine tonal detail in textile grain.',
  'apparel-carry', 'Tote Bags', false, '', 'tote-bag', true, false, '', '[]'::jsonb, 890,
  '38 cm × 42 cm × 10 cm Gusset',
  '420gsm Unbleached Cotton Canvas · Direct-to-Garment Pigment',
  ARRAY['Natural Raw Canvas', 'Charcoal Slate Canvas'],
  'square', 'monochrome',
  '/placeholders/monochrome-botanical.jpg',
  ARRAY['/placeholders/monochrome-botanical.jpg', '/placeholders/bauhaus-geometry.png', '/placeholders/brutalist-courtyard.png'],
  true, true
),
(
  '11111111-1111-4111-8111-000000000006',
  'architectural-heavyweight-tee',
  'Gallery Heavyweight Print T-Shirt',
  '260gsm Combed Cotton · High-Density DTG',
  'Boxy contemporary silhouette crafted from 260gsm combed cotton jersey. Large-format chest photo print with crisp edge fidelity and soft-hand pigment absorption.',
  'apparel-carry', 'T-Shirts', false, '', 't-shirt', true, false, '', '[]'::jsonb, 1290,
  'Unisex XS – XXL · 28 × 36 cm Front Print Area',
  '100% Combed Ring-Spun Cotton 260gsm · Ribbed Crew Collar',
  ARRAY['Deep Slate Navy', 'Warm Paper Cream', 'Obsidian Charcoal'],
  'object', 'monochrome',
  '/placeholders/monochrome-botanical.jpg',
  ARRAY['/placeholders/monochrome-botanical.jpg', '/placeholders/brutalist-courtyard.png', '/placeholders/copper-dunes.png'],
  false, true
),
(
  '11111111-1111-4111-8111-000000000007',
  'sublimation-acrylic-keychain',
  'Sublimation Optical Acrylic Keychain',
  '5mm Cast Acrylic Slab · Brushed Brass Clasp',
  'Jewel-clear cast acrylic slab with high-gloss reverse sublimation so your photograph or artwork shines through 5mm of polished crystal depth with zero surface scratching.',
  'desk-objects', 'Acrylic Keychains', false, '', 'keychain', true, false, '', '[]'::jsonb, 349,
  '5.5 cm × 7.5 cm × 5 mm Thickness',
  'Optical-Grade Cast Acrylic · Brushed Brass / Steel Split Ring',
  ARRAY['Brushed Brass Clasp', 'Stainless Steel Clasp'],
  'object', 'vibrant',
  '/placeholders/bauhaus-geometry.png',
  ARRAY['/placeholders/bauhaus-geometry.png', '/placeholders/copper-dunes.png', '/placeholders/brutalist-courtyard.png'],
  true, true
),
(
  '11111111-1111-4111-8111-000000000008',
  'warm-horizon-gallery-canvas',
  'Stretched Gallery Textured Canvas',
  '40mm Kiln-Dried Pine Stretcher · Archival Varnish',
  'Museum-stretched poly-cotton textured canvas with wrapped mirror edges and satin UV protective coat. Tactile linen weave highlights warm landscapes and portraiture.',
  'prints-frames', 'Textured Canvas', false, '', 'framed-print', true, false, '', '[]'::jsonb, 3200,
  '40 × 30 cm up to 120 × 90 cm',
  '410gsm Fine-Weave Cotton Canvas · 40mm Pine Profile',
  ARRAY['Gallery Wrapped Canvas', 'Floating Brass Frame', 'Floating Slate Frame'],
  'landscape', 'warm',
  '/placeholders/copper-dunes.png',
  ARRAY['/placeholders/copper-dunes.png', '/placeholders/brutalist-courtyard.png', '/placeholders/monochrome-botanical.jpg'],
  false, true
)
on conflict (slug) do nothing;

-- Refresh PostgREST schema cache immediately
notify pgrst, 'reload schema';
