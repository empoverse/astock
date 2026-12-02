-- Physical inventory, notifications, audit trail, and attachments.

create table public.inventory_sessions (
  id uuid primary key default gen_random_uuid(),
  warehouse_id uuid not null references public.warehouses (id),
  reference text not null unique,
  status text not null default 'DRAFT'
    check (status in ('DRAFT', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
  started_by uuid references public.profiles (id) on delete set null,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  notes text
);

create table public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.inventory_sessions (id) on delete cascade,
  article_id uuid not null references public.articles (id),
  condition public.equipment_condition not null,
  expected_quantity numeric(18, 3) not null default 0,
  counted_quantity numeric(18, 3),
  equipment_unit_id uuid references public.equipment_units (id) on delete set null,
  notes text
);

create table public.inventory_discrepancies (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.inventory_sessions (id) on delete cascade,
  inventory_item_id uuid not null references public.inventory_items (id) on delete cascade,
  expected numeric(18, 3) not null,
  counted numeric(18, 3) not null,
  difference numeric(18, 3) not null,
  resolved boolean not null default false,
  resolution_movement_id uuid references public.stock_movements (id) on delete set null,
  notes text,
  constraint inventory_discrepancies_difference_check check (difference = counted - expected)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  body text,
  link text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id uuid not null,
  file_path text not null,
  file_name text not null,
  mime_type text,
  uploaded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index idx_inventory_sessions_warehouse on public.inventory_sessions (warehouse_id);
create index idx_inventory_sessions_status on public.inventory_sessions (status);
create index idx_inventory_items_session on public.inventory_items (session_id);
create index idx_inventory_items_article on public.inventory_items (article_id);
create index idx_inventory_discrepancies_session on public.inventory_discrepancies (session_id);
create index idx_inventory_discrepancies_item on public.inventory_discrepancies (inventory_item_id);
create index idx_notifications_user on public.notifications (user_id, is_read, created_at desc);
create index idx_audit_logs_created on public.audit_logs (created_at desc);
create index idx_audit_logs_actor on public.audit_logs (actor_id);
create index idx_audit_logs_entity on public.audit_logs (entity_type, entity_id);
create index idx_attachments_entity on public.attachments (entity_type, entity_id);
create index idx_attachments_uploaded_by on public.attachments (uploaded_by);

create or replace function public.write_audit_log(
  p_action text,
  p_entity_type text,
  p_entity_id uuid,
  p_metadata jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (
    auth.uid(),
    p_action,
    p_entity_type,
    p_entity_id,
    coalesce(p_metadata, '{}'::jsonb)
  );
end;
$$;

revoke all on function public.write_audit_log(text, text, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.write_audit_log(text, text, uuid, jsonb) to service_role;
