-- Organization: agencies, warehouses, profiles, roles, warehouse access.

create table public.agencies (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  city text,
  address text,
  phone text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.warehouses (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid references public.agencies (id) on delete set null,
  code text not null unique,
  name text not null,
  warehouse_type public.warehouse_type not null,
  is_active boolean not null default true,
  address text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint warehouses_primary_no_agency check (
    (warehouse_type = 'PRIMARY' and agency_id is null)
    or (warehouse_type = 'AGENCY')
  )
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  phone text,
  is_active boolean not null default true,
  agency_id uuid references public.agencies (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index profiles_email_unique
  on public.profiles (lower(email))
  where email <> '';

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

create table public.user_warehouse_access (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  warehouse_id uuid not null references public.warehouses (id) on delete cascade,
  can_manage boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, warehouse_id)
);

create index idx_warehouses_agency on public.warehouses (agency_id);
create index idx_profiles_agency on public.profiles (agency_id);
create index idx_user_roles_user on public.user_roles (user_id);
create index idx_user_roles_role on public.user_roles (role);
create index idx_user_warehouse_access_user on public.user_warehouse_access (user_id);
create index idx_user_warehouse_access_warehouse on public.user_warehouse_access (warehouse_id);

create trigger trg_agencies_updated_at
before update on public.agencies
for each row execute function public.set_updated_at();

create trigger trg_warehouses_updated_at
before update on public.warehouses
for each row execute function public.set_updated_at();

create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, phone)
  values (
    new.id,
    coalesce(new.email, ''),
    nullif(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')), ''),
    nullif(btrim(coalesce(new.raw_user_meta_data ->> 'phone', '')), '')
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(excluded.full_name, public.profiles.full_name),
        phone = coalesce(excluded.phone, public.profiles.phone);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

revoke all on function public.handle_new_user() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'supabase_auth_admin') then
    grant usage on schema public to supabase_auth_admin;
    grant execute on function public.handle_new_user() to supabase_auth_admin;
  end if;
end;
$$;
