-- Store design: the template, colour and page sections a merchant picks in
-- "Design your shop" (/merchant/design). Run once in the Supabase SQL editor.
-- Stores with no design keep the classic storefront layout.

alter table public.stores
  add column if not exists design jsonb;

comment on column public.stores.design is
  'Shop design from /merchant/design: { template, accent, sections[] }. Null = classic layout.';
