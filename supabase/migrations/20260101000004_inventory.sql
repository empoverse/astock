-- Stock balances, immutable movements, and transfer workflow.

create table public.stock_balances (
  id uuid primary key default gen_random_uuid(),
  warehouse_id uuid not null references public.warehouses (id) on delete restrict,
  article_id uuid not null references public.articles (id) on delete restrict,
  condition public.equipment_condition not null,
  quantity numeric(18, 3) not null default 0 check (quantity >= 0),
  reserved_quantity numeric(18, 3) not null default 0 check (reserved_quantity >= 0),
  updated_at timestamptz not null default now(),
  unique (warehouse_id, article_id, condition),
  constraint stock_balances_reserved_lte_qty check (reserved_quantity <= quantity)
);

create table public.transfer_requests (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  source_warehouse_id uuid not null references public.warehouses (id),
  destination_warehouse_id uuid not null references public.warehouses (id),
  status public.transfer_status not null default 'DRAFT',
  requested_by uuid references public.profiles (id) on delete set null,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  dispatched_by uuid references public.profiles (id) on delete set null,
  dispatched_at timestamptz,
  received_by uuid references public.profiles (id) on delete set null,
  received_at timestamptz,
  rejection_reason text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint transfer_different_warehouses check (source_warehouse_id <> destination_warehouse_id)
);

create table public.transfer_items (
  id uuid primary key default gen_random_uuid(),
  transfer_id uuid not null references public.transfer_requests (id) on delete cascade,
  article_id uuid not null references public.articles (id),
  condition public.equipment_condition not null,
  quantity_requested numeric(18, 3) not null check (quantity_requested > 0),
  quantity_approved numeric(18, 3) not null default 0 check (quantity_approved >= 0),
  quantity_dispatched numeric(18, 3) not null default 0 check (quantity_dispatched >= 0),
  quantity_received numeric(18, 3) not null default 0 check (quantity_received >= 0),
  quantity_damaged numeric(18, 3) not null default 0 check (quantity_damaged >= 0),
  notes text,
  unique (transfer_id, article_id, condition),
  constraint transfer_items_approved_lte_requested check (quantity_approved <= quantity_requested),
  constraint transfer_items_dispatched_lte_approved check (quantity_dispatched <= quantity_approved),
  constraint transfer_items_closed_lte_dispatched check (
    quantity_received + quantity_damaged <= quantity_dispatched
  )
);

create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  movement_type public.movement_type not null,
  warehouse_id uuid not null references public.warehouses (id),
  destination_warehouse_id uuid references public.warehouses (id),
  supplier_id uuid references public.suppliers (id) on delete set null,
  transfer_request_id uuid references public.transfer_requests (id) on delete set null,
  movement_date timestamptz not null default now(),
  reason text,
  notes text,
  document_path text,
  created_by uuid references public.profiles (id) on delete set null,
  is_reversed boolean not null default false,
  reverses_movement_id uuid references public.stock_movements (id),
  created_at timestamptz not null default now()
);

create table public.stock_movement_items (
  id uuid primary key default gen_random_uuid(),
  movement_id uuid not null references public.stock_movements (id) on delete cascade,
  article_id uuid not null references public.articles (id),
  equipment_unit_id uuid references public.equipment_units (id) on delete set null,
  condition public.equipment_condition not null,
  quantity numeric(18, 3) not null check (quantity > 0),
  notes text
);

create index idx_stock_balances_warehouse on public.stock_balances (warehouse_id);
create index idx_stock_balances_article on public.stock_balances (article_id);
create index idx_stock_movements_warehouse on public.stock_movements (warehouse_id);
create index idx_stock_movements_destination on public.stock_movements (destination_warehouse_id);
create index idx_stock_movements_transfer on public.stock_movements (transfer_request_id);
create index idx_stock_movements_supplier on public.stock_movements (supplier_id);
create index idx_stock_movements_created_by on public.stock_movements (created_by);
create index idx_stock_movements_date on public.stock_movements (movement_date desc);
create index idx_stock_movements_type on public.stock_movements (movement_type);
create index idx_stock_movement_items_movement on public.stock_movement_items (movement_id);
create index idx_stock_movement_items_article on public.stock_movement_items (article_id);
create index idx_stock_movement_items_unit on public.stock_movement_items (equipment_unit_id);
create index idx_transfer_requests_status on public.transfer_requests (status);
create index idx_transfer_requests_source on public.transfer_requests (source_warehouse_id);
create index idx_transfer_requests_dest on public.transfer_requests (destination_warehouse_id);
create index idx_transfer_requests_requested_by on public.transfer_requests (requested_by);
create index idx_transfer_items_transfer on public.transfer_items (transfer_id);
create index idx_transfer_items_article on public.transfer_items (article_id);

create trigger trg_stock_balances_updated_at
before update on public.stock_balances
for each row execute function public.set_updated_at();

create trigger trg_transfer_requests_updated_at
before update on public.transfer_requests
for each row execute function public.set_updated_at();
