-- Marques (brands) catalog, linked to articles like categories.

create table public.marques (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.articles
  add column if not exists marque_id uuid references public.marques (id) on delete set null;

create index if not exists idx_articles_marque on public.articles (marque_id);

alter table public.marques enable row level security;

create policy marques_select on public.marques
for select to authenticated
using (true);

create policy marques_write on public.marques
for all to authenticated
using (public.is_admin() or public.has_role('STOCK_MANAGER'))
with check (public.is_admin() or public.has_role('STOCK_MANAGER'));

-- Promote existing free-text brand values into marques when present.
insert into public.marques (code, name, sort_order)
select
  upper(left(regexp_replace(trim(a.brand), '[^a-zA-Z0-9]+', '-', 'g'), 20)),
  trim(a.brand),
  row_number() over (order by trim(a.brand))
from (
  select distinct brand
  from public.articles
  where brand is not null and trim(brand) <> ''
) a
on conflict (code) do nothing;

update public.articles art
set marque_id = m.id
from public.marques m
where art.brand is not null
  and trim(art.brand) <> ''
  and lower(trim(art.brand)) = lower(m.name)
  and art.marque_id is null;
