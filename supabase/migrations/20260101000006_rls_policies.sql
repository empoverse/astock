-- Row Level Security.
-- Stock movements are immutable for every authenticated role, including admin.
-- Transfer workflow rows and equipment/balances are changed through SECURITY DEFINER RPCs.
-- Admin keeps full access to organization, catalog, inventory sessions, notifications, and attachments.

alter table public.agencies enable row level security;
alter table public.warehouses enable row level security;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.user_warehouse_access enable row level security;
alter table public.categories enable row level security;
alter table public.subcategories enable row level security;
alter table public.article_attribute_definitions enable row level security;
alter table public.articles enable row level security;
alter table public.equipment_units enable row level security;
alter table public.suppliers enable row level security;
alter table public.stock_balances enable row level security;
alter table public.stock_movements enable row level security;
alter table public.stock_movement_items enable row level security;
alter table public.transfer_requests enable row level security;
alter table public.transfer_items enable row level security;
alter table public.inventory_sessions enable row level security;
alter table public.inventory_items enable row level security;
alter table public.inventory_discrepancies enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;
alter table public.attachments enable row level security;
alter table public.document_sequences enable row level security;

-- Profiles: own row, admin, and stock managers (they read the whole directory).
create policy profiles_select on public.profiles
for select to authenticated
using (
  id = public.current_user_id()
  or public.is_admin()
  or public.has_role('STOCK_MANAGER')
);

create policy profiles_update on public.profiles
for update to authenticated
using (id = public.current_user_id() or public.is_admin())
with check (id = public.current_user_id() or public.is_admin());

create policy profiles_insert_admin on public.profiles
for insert to authenticated
with check (public.is_admin());

create policy profiles_delete_admin on public.profiles
for delete to authenticated
using (public.is_admin());

-- Roles and warehouse assignment
create policy user_roles_select on public.user_roles
for select to authenticated
using (user_id = public.current_user_id() or public.is_admin());

create policy user_roles_admin_write on public.user_roles
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy uwa_select on public.user_warehouse_access
for select to authenticated
using (user_id = public.current_user_id() or public.is_admin());

create policy uwa_admin_write on public.user_warehouse_access
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Directory and catalog. Warehouse names are readable by every signed-in user
-- so a transfer can target a depot the requester does not operate.
create policy agencies_select on public.agencies
for select to authenticated
using (true);

create policy agencies_write on public.agencies
for all to authenticated
using (public.is_admin() or public.has_role('STOCK_MANAGER'))
with check (public.is_admin() or public.has_role('STOCK_MANAGER'));

create policy warehouses_select on public.warehouses
for select to authenticated
using (true);

create policy warehouses_write on public.warehouses
for all to authenticated
using (public.is_admin() or public.has_role('STOCK_MANAGER'))
with check (public.is_admin() or public.has_role('STOCK_MANAGER'));

create policy categories_select on public.categories
for select to authenticated
using (true);

create policy categories_write on public.categories
for all to authenticated
using (public.is_admin() or public.has_role('STOCK_MANAGER'))
with check (public.is_admin() or public.has_role('STOCK_MANAGER'));

create policy subcategories_select on public.subcategories
for select to authenticated
using (true);

create policy subcategories_write on public.subcategories
for all to authenticated
using (public.is_admin() or public.has_role('STOCK_MANAGER'))
with check (public.is_admin() or public.has_role('STOCK_MANAGER'));

create policy attrs_select on public.article_attribute_definitions
for select to authenticated
using (true);

create policy attrs_write on public.article_attribute_definitions
for all to authenticated
using (public.is_admin() or public.has_role('STOCK_MANAGER'))
with check (public.is_admin() or public.has_role('STOCK_MANAGER'));

create policy articles_select on public.articles
for select to authenticated
using (true);

create policy articles_write on public.articles
for all to authenticated
using (public.is_admin() or public.has_role('STOCK_MANAGER'))
with check (public.is_admin() or public.has_role('STOCK_MANAGER'));

create policy suppliers_select on public.suppliers
for select to authenticated
using (true);

create policy suppliers_write on public.suppliers
for all to authenticated
using (public.is_admin() or public.has_role('STOCK_MANAGER'))
with check (public.is_admin() or public.has_role('STOCK_MANAGER'));

-- Equipment and balances: read by warehouse access. Writes go through RPCs.
create policy equipment_select on public.equipment_units
for select to authenticated
using (
  (warehouse_id is not null and public.has_warehouse_access(warehouse_id))
  or (
    warehouse_id is null
    and (public.is_admin() or public.has_role('STOCK_MANAGER'))
  )
);

create policy balances_select on public.stock_balances
for select to authenticated
using (public.has_warehouse_access(warehouse_id));

-- Immutable ledger. No INSERT / UPDATE / DELETE policy for authenticated.
create policy movements_select on public.stock_movements
for select to authenticated
using (
  public.has_warehouse_access(warehouse_id)
  or (
    destination_warehouse_id is not null
    and public.has_warehouse_access(destination_warehouse_id)
  )
);

create policy movement_items_select on public.stock_movement_items
for select to authenticated
using (
  exists (
    select 1
    from public.stock_movements m
    where m.id = movement_id
      and (
        public.has_warehouse_access(m.warehouse_id)
        or (
          m.destination_warehouse_id is not null
          and public.has_warehouse_access(m.destination_warehouse_id)
        )
      )
  )
);

-- Transfers: visible to both ends. Status changes go through RPCs.
create policy transfers_select on public.transfer_requests
for select to authenticated
using (
  public.has_warehouse_access(source_warehouse_id)
  or public.has_warehouse_access(destination_warehouse_id)
);

create policy transfer_items_select on public.transfer_items
for select to authenticated
using (
  exists (
    select 1
    from public.transfer_requests t
    where t.id = transfer_id
      and (
        public.has_warehouse_access(t.source_warehouse_id)
        or public.has_warehouse_access(t.destination_warehouse_id)
      )
  )
);

-- Physical inventory. Operators read assigned depots; managers record counts.
create policy inv_sessions_select on public.inventory_sessions
for select to authenticated
using (public.has_warehouse_access(warehouse_id));

create policy inv_sessions_write on public.inventory_sessions
for all to authenticated
using (public.can_manage_warehouse(warehouse_id))
with check (public.can_manage_warehouse(warehouse_id));

create policy inv_items_select on public.inventory_items
for select to authenticated
using (
  exists (
    select 1
    from public.inventory_sessions s
    where s.id = session_id
      and public.has_warehouse_access(s.warehouse_id)
  )
);

create policy inv_items_write on public.inventory_items
for all to authenticated
using (
  exists (
    select 1
    from public.inventory_sessions s
    where s.id = session_id
      and public.can_manage_warehouse(s.warehouse_id)
  )
)
with check (
  exists (
    select 1
    from public.inventory_sessions s
    where s.id = session_id
      and public.can_manage_warehouse(s.warehouse_id)
  )
);

create policy inv_disc_select on public.inventory_discrepancies
for select to authenticated
using (
  exists (
    select 1
    from public.inventory_sessions s
    where s.id = session_id
      and public.has_warehouse_access(s.warehouse_id)
  )
);

create policy inv_disc_write on public.inventory_discrepancies
for all to authenticated
using (
  exists (
    select 1
    from public.inventory_sessions s
    where s.id = session_id
      and public.can_manage_warehouse(s.warehouse_id)
  )
)
with check (
  exists (
    select 1
    from public.inventory_sessions s
    where s.id = session_id
      and public.can_manage_warehouse(s.warehouse_id)
  )
);

-- Notifications: each user reads and marks their own. Inserts are done by RPCs.
create policy notifications_select on public.notifications
for select to authenticated
using (user_id = public.current_user_id() or public.is_admin());

create policy notifications_update on public.notifications
for update to authenticated
using (user_id = public.current_user_id() or public.is_admin())
with check (user_id = public.current_user_id() or public.is_admin());

create policy notifications_admin_write on public.notifications
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Audit trail: managers can read it. Clients may append their own row.
-- Updates and deletes are not granted.
create policy audit_select on public.audit_logs
for select to authenticated
using (public.is_admin() or public.has_role('STOCK_MANAGER'));

create policy audit_insert on public.audit_logs
for insert to authenticated
with check (actor_id is not distinct from public.current_user_id());

create policy attachments_select on public.attachments
for select to authenticated
using (true);

create policy attachments_insert on public.attachments
for insert to authenticated
with check (uploaded_by = public.current_user_id() or public.is_admin());

create policy attachments_update on public.attachments
for update to authenticated
using (uploaded_by = public.current_user_id() or public.is_admin())
with check (uploaded_by = public.current_user_id() or public.is_admin());

create policy attachments_delete on public.attachments
for delete to authenticated
using (uploaded_by = public.current_user_id() or public.is_admin());

-- Sequence counters are only moved by generate_document_reference.
create policy sequences_admin_read on public.document_sequences
for select to authenticated
using (public.is_admin());

revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant usage on schema public to authenticated, service_role;
