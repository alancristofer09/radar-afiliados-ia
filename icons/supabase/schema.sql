-- Radar Afiliados IA: esquema inicial
-- Execute no SQL Editor do Supabase.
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
  status text not null default 'observando' check (status in ('observando','promissor','descartado','divulgando')),
  created_at timestamptz not null default now()
);

create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  title text not null,
  hook text,
  style text,
  caption text,
  status text not null default 'rascunho',
  created_at timestamptz not null default now()
);

create table if not exists public.radar_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  category text not null default 'Todas',
  max_price numeric(12,2),
  commission_percent numeric(5,2),
  frequency text not null default 'daily' check (frequency in ('daily','weekly')),
  updated_at timestamptz not null default now()
);

alter table public.products enable row level security;
alter table public.campaigns enable row level security;
alter table public.radar_settings enable row level security;

drop policy if exists "Users manage own products" on public.products;
create policy "Users manage own products" on public.products
for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own campaigns" on public.campaigns;
create policy "Users manage own campaigns" on public.campaigns
for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own radar settings" on public.radar_settings;
create policy "Users manage own radar settings" on public.radar_settings
for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Opcional: para uso estritamente pessoal, desative "Allow new users to sign up"
-- depois de criar e confirmar sua própria conta em Authentication > Settings.
