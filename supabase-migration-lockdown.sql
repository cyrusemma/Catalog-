-- Lockdown: stop users from granting themselves things only an admin should grant.
-- Run once in the Supabase SQL editor. Safe to re-run.
--
-- Row-level security decides WHICH rows someone may edit, not WHICH COLUMNS.
-- The existing policies let a store owner update their whole store row, a
-- merchant update their whole product rows, and a user update their whole
-- profile. From the browser console that means a merchant could approve their
-- own store or push their own products into the main marketplace, and anyone
-- could top up their own store credit. These triggers pin those columns for
-- everyone except platform admins.
--
-- Requests that don't come through the API (SQL editor, service role, other
-- triggers) are not restricted.

create or replace function public.is_api_non_admin()
returns boolean
language sql
stable
as $$
  select coalesce(auth.role(), '') in ('authenticated', 'anon') and not public.is_admin()
$$;

-- ── Stores: only admins approve ─────────────────────────────────────────────
create or replace function public.guard_store_columns()
returns trigger
language plpgsql
as $$
begin
  if public.is_api_non_admin() then
    if tg_op = 'INSERT' then
      new.approval_status := 'pending';
    else
      new.approval_status := old.approval_status;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_store_columns on public.stores;
create trigger guard_store_columns
  before insert or update on public.stores
  for each row execute function public.guard_store_columns();

-- ── Products: only admins approve for the marketplace or set its price ──────
create or replace function public.guard_product_columns()
returns trigger
language plpgsql
as $$
begin
  if public.is_api_non_admin() then
    if tg_op = 'INSERT' then
      new.approval_status := 'pending';
      new.is_approved_for_marketplace := false;
      new.marketplace_price := null;
    else
      new.approval_status := old.approval_status;
      new.is_approved_for_marketplace := old.is_approved_for_marketplace;
      new.marketplace_price := old.marketplace_price;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_product_columns on public.products;
create trigger guard_product_columns
  before insert or update on public.products
  for each row execute function public.guard_product_columns();

-- ── Profiles: store credit is granted, not self-served ──────────────────────
create or replace function public.guard_profile_columns()
returns trigger
language plpgsql
as $$
begin
  if public.is_api_non_admin() then
    new.store_credit := old.store_credit;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_profile_columns on public.profiles;
create trigger guard_profile_columns
  before update on public.profiles
  for each row execute function public.guard_profile_columns();

-- ── Orders: you can't file an order under someone else's account ───────────
drop policy if exists "Public insert orders" on public.orders;
create policy "Public insert orders" on public.orders
  for insert
  with check (customer_id is null or customer_id = auth.uid());
