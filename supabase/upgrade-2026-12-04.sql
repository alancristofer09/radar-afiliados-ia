-- Atualização aplicada ao projeto Supabase do Radar nesta sessão.
-- Registro do que foi executado; o projeto já está atualizado.
-- scenes já existia como TEXT no banco, por isso permanece TEXT.

alter table public.campaigns
  add column if not exists script text,
  add column if not exists cta text,
  add column if not exists hashtags text,
  add column if not exists image_prompt text,
  add column if not exists video_prompt text,
  add column if not exists platform text,
  add column if not exists updated_at timestamptz not null default now();

create table if not exists public.campaign_metrics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  views integer check (views is null or views >= 0),
  clicks integer check (clicks is null or clicks >= 0),
  sales integer check (sales is null or sales >= 0),
  notes text,
  recorded_at date not null default current_date,
  created_at timestamptz not null default now()
);

create index if not exists campaign_metrics_user_date_idx on public.campaign_metrics(user_id, recorded_at desc);
create index if not exists campaign_metrics_campaign_idx on public.campaign_metrics(campaign_id, recorded_at desc);
create index if not exists campaign_metrics_owner_fk_idx on public.campaign_metrics(campaign_id, user_id);
create index if not exists campaigns_user_fk_idx on public.campaigns(user_id);
create index if not exists campaigns_product_fk_idx on public.campaigns(product_id);
create index if not exists products_user_fk_idx on public.products(user_id);
create unique index if not exists campaigns_id_user_id_uidx on public.campaigns(id, user_id);

alter table public.campaign_metrics enable row level security;
drop policy if exists "Users manage own campaign metrics" on public.campaign_metrics;
create policy "Users manage own campaign metrics" on public.campaign_metrics
for all to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.campaign_metrics to authenticated;

-- Impede que um usuário vincule métricas a uma campanha de outra conta.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'campaign_metrics_campaign_owner_fkey') then
    alter table public.campaign_metrics add constraint campaign_metrics_campaign_owner_fkey
      foreign key (campaign_id, user_id) references public.campaigns(id, user_id) on delete cascade;
  end if;
end $$;

-- Otimiza a avaliação de auth.uid() nas políticas existentes, sem alterar o isolamento.
drop policy if exists "Users manage own products" on public.products;
create policy "Users manage own products" on public.products for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Users manage own campaigns" on public.campaigns;
create policy "Users manage own campaigns" on public.campaigns for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Users manage own radar settings" on public.radar_settings;
create policy "Users manage own radar settings" on public.radar_settings for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
