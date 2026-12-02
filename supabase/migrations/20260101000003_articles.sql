-- Catalog: categories, articles, serialized equipment, suppliers.

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.subcategories (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete cascade,
  code text not null,
  name text not null,
  description text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (category_id, code)
);

create table public.article_attribute_definitions (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories (id) on delete cascade,
  subcategory_id uuid references public.subcategories (id) on delete cascade,
  key text not null,
  label text not null,
  data_type text not null check (data_type in ('text', 'number', 'boolean', 'date', 'select')),
  options jsonb,
  is_required boolean not null default false,
  sort_order integer not null default 0,
  constraint article_attribute_has_scope check (
    category_id is not null or subcategory_id is not null
  )
);

create unique index article_attribute_definitions_category_key_uidx
  on public.article_attribute_definitions (category_id, key)
  where category_id is not null and subcategory_id is null;

create unique index article_attribute_definitions_subcategory_key_uidx
  on public.article_attribute_definitions (subcategory_id, key)
  where subcategory_id is not null;

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,
  designation text not null,
  designation_detail text,
  category_id uuid references public.categories (id) on delete set null,
  subcategory_id uuid references public.subcategories (id) on delete set null,
  description text,
  unit text not null default 'U',
  brand text,
  manufacturer text,
  model text,
  barcode text unique,
  image_path text,
  tracking_mode public.tracking_mode not null default 'QUANTITY',
  technical_specs jsonb not null default '{}'::jsonb,
  notes text,
  min_stock_level numeric(18, 3) not null default 0 check (min_stock_level >= 0),
  is_active boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.equipment_units (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles (id) on delete restrict,
  serial_number text not null unique,
  barcode text unique,
  condition public.equipment_condition not null default 'NEW',
  status public.equipment_status not null default 'IN_STOCK',
  warehouse_id uuid references public.warehouses (id) on delete set null,
  manufacturing_date date,
  acquisition_date date,
  brand text,
  model text,
  technical_attributes jsonb not null default '{}'::jsonb,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  contact_name text,
  email text,
  phone text,
  address text,
  is_active boolean not null default true,
  notes text,
  created_at timestamptz not null default now()
);

create index idx_subcategories_category on public.subcategories (category_id);
create index idx_attribute_defs_category on public.article_attribute_definitions (category_id);
create index idx_attribute_defs_subcategory on public.article_attribute_definitions (subcategory_id);
create index idx_articles_category on public.articles (category_id);
create index idx_articles_subcategory on public.articles (subcategory_id);
create index idx_articles_active on public.articles (is_active);
create index idx_equipment_units_article on public.equipment_units (article_id);
create index idx_equipment_units_warehouse on public.equipment_units (warehouse_id);
create index idx_equipment_units_status on public.equipment_units (status);
create index idx_equipment_units_pick
  on public.equipment_units (warehouse_id, article_id, condition, status);

create or replace function public.enforce_article_taxonomy()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.subcategory_id is not null then
    if new.category_id is null then
      raise exception 'La catégorie est requise lorsque une sous-catégorie est définie';
    end if;

    if not exists (
      select 1
      from public.subcategories s
      where s.id = new.subcategory_id
        and s.category_id = new.category_id
    ) then
      raise exception 'La sous-catégorie n''appartient pas à la catégorie sélectionnée';
    end if;
  end if;

  return new;
end;
$$;

create trigger trg_articles_taxonomy
before insert or update of category_id, subcategory_id on public.articles
for each row execute function public.enforce_article_taxonomy();

create trigger trg_articles_updated_at
before update on public.articles
for each row execute function public.set_updated_at();

create trigger trg_equipment_units_updated_at
before update on public.equipment_units
for each row execute function public.set_updated_at();

revoke all on function public.enforce_article_taxonomy() from public, anon;
grant execute on function public.enforce_article_taxonomy() to authenticated, service_role;
