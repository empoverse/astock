-- SRM-TTA electrical inventory
-- Enums, document sequences, and SECURITY DEFINER helpers.
-- Table-reading helpers are plpgsql so this migration can run before later tables exist.

do $$
begin
  create extension if not exists pgcrypto;
exception
  when others then
    -- PostgreSQL 13+ provides gen_random_uuid() in core. Supabase ships pgcrypto;
    -- local engines without the extension file can continue when the core function exists.
    if sqlerrm ilike '%pgcrypto%' and exists (
      select 1
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'pg_catalog'
        and p.proname = 'gen_random_uuid'
    ) then
      null;
    else
      raise;
    end if;
end;
$$;

create type public.app_role as enum (
  'ADMIN',
  'STOCK_MANAGER',
  'AGENCY_MANAGER',
  'STOCK_OPERATOR'
);

create type public.warehouse_type as enum ('PRIMARY', 'AGENCY');

create type public.equipment_condition as enum (
  'NEW',
  'USED_FUNCTIONAL',
  'USED_DAMAGED'
);

create type public.tracking_mode as enum ('QUANTITY', 'SERIALIZED');

create type public.movement_type as enum (
  'INITIAL_STOCK',
  'PURCHASE_RECEIPT',
  'TRANSFER_OUT',
  'TRANSFER_IN',
  'ISSUE',
  'RETURN',
  'DAMAGE',
  'REPAIR',
  'ADJUSTMENT',
  'INVENTORY_CORRECTION'
);

create type public.transfer_status as enum (
  'DRAFT',
  'PENDING_APPROVAL',
  'APPROVED',
  'IN_TRANSIT',
  'PARTIALLY_RECEIVED',
  'RECEIVED',
  'REJECTED',
  'CANCELLED'
);

create type public.equipment_status as enum (
  'IN_STOCK',
  'RESERVED',
  'IN_TRANSIT',
  'ISSUED',
  'DAMAGED',
  'DECOMMISSIONED'
);

create table public.document_sequences (
  prefix text primary key,
  last_value bigint not null default 0,
  last_date date not null default current_date
);

comment on table public.document_sequences is
  'Daily counters used by generate_document_reference (PREFIX-YYYYMMDD-0001).';

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.current_user_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid();
$$;

create or replace function public.has_role(check_role public.app_role)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or check_role is null then
    return false;
  end if;

  return exists (
    select 1
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id
    where ur.user_id = auth.uid()
      and ur.role = check_role
      and p.is_active
  );
end;
$$;

create or replace function public.is_admin()
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  return public.has_role('ADMIN'::public.app_role);
end;
$$;

create or replace function public.has_warehouse_access(wid uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or wid is null then
    return false;
  end if;

  if public.is_admin() or public.has_role('STOCK_MANAGER'::public.app_role) then
    return true;
  end if;

  return exists (
    select 1
    from public.user_warehouse_access uwa
    join public.profiles p on p.id = uwa.user_id
    where uwa.user_id = auth.uid()
      and uwa.warehouse_id = wid
      and p.is_active
  );
end;
$$;

-- Structural control: admin, stock manager on the primary depot, or an access row with can_manage.
create or replace function public.can_manage_warehouse(wid uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_type public.warehouse_type;
begin
  if auth.uid() is null or wid is null then
    return false;
  end if;

  if public.is_admin() then
    return true;
  end if;

  select w.warehouse_type
    into v_type
  from public.warehouses w
  where w.id = wid;

  if not found then
    return false;
  end if;

  if public.has_role('STOCK_MANAGER'::public.app_role) and v_type = 'PRIMARY' then
    return true;
  end if;

  return exists (
    select 1
    from public.user_warehouse_access uwa
    join public.profiles p on p.id = uwa.user_id
    where uwa.user_id = auth.uid()
      and uwa.warehouse_id = wid
      and uwa.can_manage
      and p.is_active
  );
end;
$$;

-- Stock operations: admin, stock manager on the primary depot, or any assigned warehouse.
create or replace function public.can_operate_warehouse(wid uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_type public.warehouse_type;
begin
  if auth.uid() is null or wid is null then
    return false;
  end if;

  if public.is_admin() then
    return true;
  end if;

  select w.warehouse_type
    into v_type
  from public.warehouses w
  where w.id = wid;

  if not found then
    return false;
  end if;

  if public.has_role('STOCK_MANAGER'::public.app_role) and v_type = 'PRIMARY' then
    return true;
  end if;

  return exists (
    select 1
    from public.user_warehouse_access uwa
    join public.profiles p on p.id = uwa.user_id
    where uwa.user_id = auth.uid()
      and uwa.warehouse_id = wid
      and p.is_active
  );
end;
$$;

create or replace function public.generate_document_reference(p_prefix text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prefix text := upper(btrim(coalesce(p_prefix, '')));
  v_date date := current_date;
  v_next bigint;
begin
  if v_prefix !~ '^[A-Z0-9][A-Z0-9-]{0,19}$' then
    raise exception 'Préfixe de document invalide';
  end if;

  insert into public.document_sequences as ds (prefix, last_value, last_date)
  values (v_prefix, 1, v_date)
  on conflict (prefix) do update
    set last_value = case
          when ds.last_date = excluded.last_date then ds.last_value + 1
          else 1
        end,
        last_date = excluded.last_date
  returning last_value into v_next;

  return v_prefix || '-' || to_char(v_date, 'YYYYMMDD') || '-' || lpad(v_next::text, 4, '0');
end;
$$;

revoke all on function public.set_updated_at() from public, anon;
revoke all on function public.current_user_id() from public, anon;
revoke all on function public.has_role(public.app_role) from public, anon;
revoke all on function public.is_admin() from public, anon;
revoke all on function public.has_warehouse_access(uuid) from public, anon;
revoke all on function public.can_manage_warehouse(uuid) from public, anon;
revoke all on function public.can_operate_warehouse(uuid) from public, anon;
revoke all on function public.generate_document_reference(text) from public, anon;

grant execute on function public.set_updated_at() to authenticated, service_role;
grant execute on function public.current_user_id() to authenticated, service_role;
grant execute on function public.has_role(public.app_role) to authenticated, service_role;
grant execute on function public.is_admin() to authenticated, service_role;
grant execute on function public.has_warehouse_access(uuid) to authenticated, service_role;
grant execute on function public.can_manage_warehouse(uuid) to authenticated, service_role;
grant execute on function public.can_operate_warehouse(uuid) to authenticated, service_role;
grant execute on function public.generate_document_reference(text) to authenticated, service_role;
