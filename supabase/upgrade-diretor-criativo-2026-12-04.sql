-- Upgrade do Diretor Criativo e armazenamento privado das imagens.
-- Pode ser executado mais de uma vez sem duplicar colunas, bucket ou policies.

alter table public.campaigns
  add column if not exists strategy text,
  add column if not exists strategy_key text,
  add column if not exists strategy_reason text,
  add column if not exists recommended_strategy text,
  add column if not exists alternative_strategy text,
  add column if not exists goal text,
  add column if not exists tone text,
  add column if not exists intensity integer,
  add column if not exists image_path text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'campaign-assets',
  'campaign-assets',
  false,
  10485760,
  array['image/png','image/jpeg','image/webp']::text[]
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists campaign_assets_owner_select on storage.objects;
drop policy if exists campaign_assets_owner_insert on storage.objects;
drop policy if exists campaign_assets_owner_update on storage.objects;
drop policy if exists campaign_assets_owner_delete on storage.objects;

create policy campaign_assets_owner_select
on storage.objects for select to authenticated
using (bucket_id = 'campaign-assets' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy campaign_assets_owner_insert
on storage.objects for insert to authenticated
with check (bucket_id = 'campaign-assets' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy campaign_assets_owner_update
on storage.objects for update to authenticated
using (bucket_id = 'campaign-assets' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'campaign-assets' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy campaign_assets_owner_delete
on storage.objects for delete to authenticated
using (bucket_id = 'campaign-assets' and (storage.foldername(name))[1] = (select auth.uid())::text);
