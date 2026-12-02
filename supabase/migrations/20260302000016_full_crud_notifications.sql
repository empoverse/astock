-- Full CRUD notifications for articles + catalog + stock movements + interventions.

alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications
  add constraint notifications_kind_check
  check (kind in (
    'INFO', 'CREATE', 'UPDATE', 'DELETE',
    'LOW_STOCK', 'TRANSFER', 'INTERVENTION', 'MOVEMENT'
  ));

-- Shared stock audience
create or replace function private.stock_notify_roles()
returns public.app_role[]
language sql
immutable
as $$
  select array[
    'ADMIN',
    'STOCK_MANAGER',
    'AGENCY_MANAGER',
    'STOCK_OPERATOR'
  ]::public.app_role[];
$$;

create or replace function private.intervention_notify_roles()
returns public.app_role[]
language sql
immutable
as $$
  select array[
    'ADMIN',
    'AGENCY_MANAGER',
    'INTERVENTION_MANAGER',
    'FIELD_AGENT'
  ]::public.app_role[];
$$;

-- ========== ARTICLES (full CRUD) ==========
create or replace function private.trg_notify_article_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform private.notify_roles(
    private.stock_notify_roles(),
    'Nouvel article',
    format('%s — %s', new.ref, new.designation),
    '/articles/' || new.id::text,
    false,
    'CREATE'
  );
  return new;
end;
$$;

create or replace function private.trg_notify_article_updated()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (
    old.ref is not distinct from new.ref
    and old.designation is not distinct from new.designation
    and old.category_id is not distinct from new.category_id
    and old.subcategory_id is not distinct from new.subcategory_id
    and old.marque_id is not distinct from new.marque_id
    and old.unit is not distinct from new.unit
    and old.barcode is not distinct from new.barcode
    and old.tracking_mode is not distinct from new.tracking_mode
    and old.min_stock_level is not distinct from new.min_stock_level
    and old.is_active is not distinct from new.is_active
    and old.brand is not distinct from new.brand
    and old.manufacturer is not distinct from new.manufacturer
    and old.model is not distinct from new.model
  ) then
    return new;
  end if;

  perform private.notify_roles(
    private.stock_notify_roles(),
    'Article mis à jour',
    format('%s — %s', new.ref, new.designation),
    '/articles/' || new.id::text,
    false,
    'UPDATE'
  );
  return new;
end;
$$;

create or replace function private.trg_notify_article_deleted()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform private.notify_roles(
    private.stock_notify_roles(),
    'Article supprimé',
    format('%s — %s', old.ref, old.designation),
    '/articles',
    false,
    'DELETE'
  );
  return old;
end;
$$;

drop trigger if exists trg_articles_notify_create on public.articles;
create trigger trg_articles_notify_create
after insert on public.articles
for each row execute function private.trg_notify_article_created();

drop trigger if exists trg_articles_notify_update on public.articles;
create trigger trg_articles_notify_update
after update on public.articles
for each row execute function private.trg_notify_article_updated();

drop trigger if exists trg_articles_notify_delete on public.articles;
create trigger trg_articles_notify_delete
after delete on public.articles
for each row execute function private.trg_notify_article_deleted();

-- ========== CATEGORIES ==========
create or replace function private.trg_notify_category_crud()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    perform private.notify_roles(
      private.stock_notify_roles(),
      'Nouvelle catégorie',
      format('%s — %s', new.code, new.name),
      '/categories',
      false,
      'CREATE'
    );
    return new;
  elsif tg_op = 'UPDATE' then
    if old.code is not distinct from new.code
      and old.name is not distinct from new.name
      and old.is_active is not distinct from new.is_active
      and old.sort_order is not distinct from new.sort_order
    then
      return new;
    end if;
    perform private.notify_roles(
      private.stock_notify_roles(),
      'Catégorie mise à jour',
      format('%s — %s', new.code, new.name),
      '/categories',
      false,
      'UPDATE'
    );
    return new;
  else
    perform private.notify_roles(
      private.stock_notify_roles(),
      'Catégorie supprimée',
      format('%s — %s', old.code, old.name),
      '/categories',
      false,
      'DELETE'
    );
    return old;
  end if;
end;
$$;

drop trigger if exists trg_categories_notify_crud on public.categories;
create trigger trg_categories_notify_crud
after insert or update or delete on public.categories
for each row execute function private.trg_notify_category_crud();

-- ========== MARQUES ==========
create or replace function private.trg_notify_marque_crud()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    perform private.notify_roles(
      private.stock_notify_roles(),
      'Nouvelle marque',
      format('%s — %s', new.code, new.name),
      '/marques',
      false,
      'CREATE'
    );
    return new;
  elsif tg_op = 'UPDATE' then
    if old.code is not distinct from new.code
      and old.name is not distinct from new.name
      and old.is_active is not distinct from new.is_active
      and old.sort_order is not distinct from new.sort_order
    then
      return new;
    end if;
    perform private.notify_roles(
      private.stock_notify_roles(),
      'Marque mise à jour',
      format('%s — %s', new.code, new.name),
      '/marques',
      false,
      'UPDATE'
    );
    return new;
  else
    perform private.notify_roles(
      private.stock_notify_roles(),
      'Marque supprimée',
      format('%s — %s', old.code, old.name),
      '/marques',
      false,
      'DELETE'
    );
    return old;
  end if;
end;
$$;

drop trigger if exists trg_marques_notify_crud on public.marques;
create trigger trg_marques_notify_crud
after insert or update or delete on public.marques
for each row execute function private.trg_notify_marque_crud();

-- ========== SUPPLIERS ==========
create or replace function private.trg_notify_supplier_crud()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    perform private.notify_roles(
      private.stock_notify_roles(),
      'Nouveau fournisseur',
      format('%s — %s', new.code, new.name),
      '/fournisseurs',
      false,
      'CREATE'
    );
    return new;
  elsif tg_op = 'UPDATE' then
    if old.code is not distinct from new.code
      and old.name is not distinct from new.name
      and old.is_active is not distinct from new.is_active
    then
      return new;
    end if;
    perform private.notify_roles(
      private.stock_notify_roles(),
      'Fournisseur mis à jour',
      format('%s — %s', new.code, new.name),
      '/fournisseurs',
      false,
      'UPDATE'
    );
    return new;
  else
    perform private.notify_roles(
      private.stock_notify_roles(),
      'Fournisseur supprimé',
      format('%s — %s', old.code, old.name),
      '/fournisseurs',
      false,
      'DELETE'
    );
    return old;
  end if;
end;
$$;

drop trigger if exists trg_suppliers_notify_crud on public.suppliers;
create trigger trg_suppliers_notify_crud
after insert or update or delete on public.suppliers
for each row execute function private.trg_notify_supplier_crud();

-- ========== STOCK MOVEMENTS (entrée / sortie / ajustement / etc.) ==========
create or replace function private.trg_notify_stock_movement_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_label text;
begin
  v_label := case new.movement_type
    when 'PURCHASE_RECEIPT' then 'Entrée stock'
    when 'ISSUE' then 'Sortie stock'
    when 'ADJUSTMENT' then 'Ajustement stock'
    when 'RETURN' then 'Retour stock'
    when 'TRANSFER_OUT' then 'Transfert sortant'
    when 'TRANSFER_IN' then 'Transfert entrant'
    when 'INVENTORY_CORRECTION' then 'Correction inventaire'
    else 'Mouvement stock'
  end;

  perform private.notify_roles(
    private.stock_notify_roles(),
    v_label,
    format('Réf. %s', new.reference),
    '/mouvements/' || new.id::text,
    false,
    'MOVEMENT'
  );
  return new;
end;
$$;

drop trigger if exists trg_stock_movements_notify_create on public.stock_movements;
create trigger trg_stock_movements_notify_create
after insert on public.stock_movements
for each row execute function private.trg_notify_stock_movement_created();

-- ========== INTERVENTIONS (full CRUD) ==========
create or replace function private.trg_notify_intervention_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform private.notify_roles(
    private.intervention_notify_roles(),
    'Nouvelle intervention',
    format('%s — %s', new.reference, new.title),
    '/interventions/' || new.id::text,
    false,
    'INTERVENTION'
  );
  return new;
end;
$$;

create or replace function private.trg_notify_intervention_updated()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (
    old.title is not distinct from new.title
    and old.status is not distinct from new.status
    and old.priority is not distinct from new.priority
    and old.intervention_date is not distinct from new.intervention_date
    and old.destination is not distinct from new.destination
    and old.vehicle_id is not distinct from new.vehicle_id
    and old.supervisor_employee_id is not distinct from new.supervisor_employee_id
  ) then
    return new;
  end if;

  perform private.notify_roles(
    private.intervention_notify_roles(),
    'Intervention mise à jour',
    format('%s — %s (%s)', new.reference, new.title, new.status),
    '/interventions/' || new.id::text,
    false,
    'UPDATE'
  );
  return new;
end;
$$;

create or replace function private.trg_notify_intervention_deleted()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform private.notify_roles(
    private.intervention_notify_roles(),
    'Intervention supprimée',
    format('%s — %s', old.reference, old.title),
    '/interventions',
    false,
    'DELETE'
  );
  return old;
end;
$$;

drop trigger if exists trg_interventions_notify_create on public.interventions;
create trigger trg_interventions_notify_create
after insert on public.interventions
for each row execute function private.trg_notify_intervention_created();

drop trigger if exists trg_interventions_notify_update on public.interventions;
create trigger trg_interventions_notify_update
after update on public.interventions
for each row execute function private.trg_notify_intervention_updated();

drop trigger if exists trg_interventions_notify_delete on public.interventions;
create trigger trg_interventions_notify_delete
after delete on public.interventions
for each row execute function private.trg_notify_intervention_deleted();
