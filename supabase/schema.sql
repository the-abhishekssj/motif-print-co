-- Motif Print Co. Supabase Schema (Free Tier Compatible)
-- Run this in your Supabase Dashboard -> SQL Editor when switching from Local Mode to Cloud Mode.

create extension if not exists "pgcrypto";

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  subtitle text not null default '',
  description text not null default '',
  category text not null check (category in ('prints-frames', 'drinkware', 'apparel-carry', 'desk-objects')),
  model_type text not null check (model_type in ('framed-print', 'mug', 'mason-jar', 'bottle', 'tote-bag', 't-shirt', 'keychain')),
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
  phone text not null default '+91 98200 00000',
  whatsapp_number text not null default '919820000000',
  email text not null default 'studio@motifprint.co',
  address text not null default 'Studio 04, Kala Ghoda Design Precinct, Mumbai 400001',
  hours text not null default 'Tue – Sun · 11:00 AM – 8:00 PM',
  maps_url text not null default 'https://maps.google.com/?q=Kala+Ghoda+Mumbai',
  instagram_url text not null default 'https://instagram.com/motifprint.co',
  instagram_handle text not null default '@motifprint.co',
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table public.products enable row level security;
alter table public.product_events enable row level security;
alter table public.inquiries enable row level security;
alter table public.studio_settings enable row level security;

-- Public read policies for storefront
create policy "Public can read published products"
  on public.products for select
  using (is_published = true);

create policy "Public can read studio settings"
  on public.studio_settings for select
  using (true);

create policy "Public can log product telemetry"
  on public.product_events for insert
  with check (true);

create policy "Public can submit inquiries"
  on public.inquiries for insert
  with check (true);

-- Storage bucket for CMS artwork & product images
insert into storage.buckets (id, name, public)
values ('motif-assets', 'motif-assets', true)
on conflict (id) do nothing;

create policy "Public read access for motif-assets"
  on storage.objects for select
  using (bucket_id = 'motif-assets');
