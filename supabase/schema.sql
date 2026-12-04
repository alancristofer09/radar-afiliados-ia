-- Radar Afiliados IA | esquema compatível com app.js
-- Execute no SQL Editor do Supabase. Não apaga registros existentes.

create extension if not exists pgcrypto;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  product_url text,
  affiliate_url text,
  price numeric(12,2),
  commission_percent numeric(5,2),
  category text,
  notes text,
  status text not null default 'observando',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.products add column if not exists product_url text;
alter table public.products add column if not exists affiliate_url text;
alter table public.products add column if not exists price numeric(12,2);
alter table public.products add column if not exists commission_percent numeric(5,2);
alter table public.products add column if not exists category text;
alter table public.products add column if not exists notes text;
alter table public.products add column if not exists status text not null default 'observando';
alter table public.products add column if not exists created_at timestamptz not null default now();
alter table public.products add column if not exists updated_at timestamptz not null default now();

create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  title text not null,
  hook text,
  style text,
  caption text,
  script text,
  scenes text,
  cta text,
  hashtags text,
  image_prompt text,
  video_prompt text,
  platform text,
  strategy text,
  strategy_key text,
  strategy_reason text,
  recommended_strategy text,
  alternative_strategy text,
  goal text,
  tone text,
  intensity integer,
  image_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.campaigns add column if not exists product_id uuid references public.products(id) on delete set null;
alter table public.campaigns add column if not exists hook text;
alter table public.campaigns add column if not exists style text;
alter table public.campaigns add column if not exists caption text;
alter table public.campaigns add column if not exists script text;
alter table public.campaigns add column if not exists scenes text;
alter table public.campaigns add column if not exists cta text;
alter table public.campaigns add column if not exists hashtags text;
alter table public.campaigns add column if not exists image_prompt text;
alter table public.campaigns add column if not exists video_prompt text;
alter table public.campaigns add column if not exists platform text;
alter table public.campaigns add column if not exists strategy text;
alter table public.campaigns add column if not exists strategy_key text;
alter table public.campaigns add column if not exists strategy_reason text;
alter table public.campaigns add column if not exists recommended_strategy text;
alter table public.campaigns add column if not exists alternative_strategy text;
alter table public.campaigns add column if not exists goal text;
alter table public.campaigns add column if not exists tone text;
alter table public.campaigns add column if not exists intensity integer;
alter table public.campaigns add column if not exists image_path text;
alter table public.campaigns add column if not exists created_at timestamptz not null default now();
alter table public.campaigns add column if not exists updated_at timestamptz not null default now();

create table if not exists public.radar_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  category text not null default 'Todas',
  max_price numeric(12,2),
  commission_percent numeric(5,2),
  frequency text not null default 'daily',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.radar_settings add column if not exists category text not null default 'Todas';
alter table public.radar_settings add column if not exists max_price numeric(12,2);
alter table public.radar_settings add column if not exists commission_percent numeric(5,2);
alter table public.radar_settings add column if not exists frequency text not null default 'daily';
alter table public.radar_settings add column if not exists created_at timestamptz not null default now();
alter table public.radar_settings add column if not exists updated_at timestamptz not null default now();

create index if not exists products_user_created_idx on public.products(user_id, created_at desc);
create index if not exists campaigns_user_created_idx on public.campaigns(user_id, created_at desc);

alter table public.products enable row level security;
alter table public.campaigns enable row level security;
alter table public.radar_settings enable row level security;

drop policy if exists "Users manage own products" on public.products;
create policy "Users manage own products" on public.products for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users manage own campaigns" on public.campaigns;
create policy "Users manage own campaigns" on public.campaigns for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users manage own radar settings" on public.radar_settings;
create policy "Users manage own radar settings" on public.radar_settings for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.products, public.campaigns, public.radar_settings to authenticated;
