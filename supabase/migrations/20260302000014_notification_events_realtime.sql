-- Event notifications (create / low stock) + Realtime websocket delivery.

alter table public.notifications
  add column if not exists kind text not null default 'INFO'
    check (kind in ('INFO', 'CREATE', 'UPDATE', 'LOW_STOCK', 'TRANSFER', 'INTERVENTION'));

-- Allow excluding actor optionally (system events notify everyone with the role).
create or replace function private.notify_roles(
  p_roles public.app_role[],
  p_title text,
  p_body text,
  p_link text,
  p_exclude_actor boolean default true,
  p_kind text default 'INFO'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.notifications (user_id, title, body, link, kind)
  select distinct ur.user_id, p_title, p_body, p_link, coalesce(p_kind, 'INFO')
  from public.user_roles ur
  join public.profiles p on p.id = ur.user_id
  where ur.role = any (p_roles)
    and p.is_active
    and (
      not p_exclude_actor
      or ur.user_id is distinct from auth.uid()
    );
end;
$$;

-- New article → stock roles (include actor so solo admins still see the alert)
create or replace function private.trg_notify_article_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform private.notify_roles(
    array['ADMIN', 'STOCK_MANAGER', 'AGENCY_MANAGER', 'STOCK_OPERATOR']::public.app_role[],
    'Nouvel article',
    format('%s — %s', new.ref, new.designation),
    '/articles/' || new.id::text,
    false,
    'CREATE'
  );
  return new;
end;
$$;

drop trigger if exists trg_articles_notify_create on public.articles;
create trigger trg_articles_notify_create
after insert on public.articles
for each row execute function private.trg_notify_article_created();

-- New intervention → field roles
create or replace function private.trg_notify_intervention_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform private.notify_roles(
    array[
      'ADMIN',
      'AGENCY_MANAGER',
      'INTERVENTION_MANAGER',
      'FIELD_AGENT'
    ]::public.app_role[],
    'Nouvelle intervention',
    format('%s — %s', new.reference, new.title),
    '/interventions/' || new.id::text,
    false,
    'INTERVENTION'
  );
  return new;
end;
$$;

drop trigger if exists trg_interventions_notify_create on public.interventions;
create trigger trg_interventions_notify_create
after insert on public.interventions
for each row execute function private.trg_notify_intervention_created();

-- Low stock when quantity crosses below min_stock_level
create or replace function private.trg_notify_low_stock()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ref text;
  v_designation text;
  v_min numeric;
  v_wh text;
  v_old numeric;
  v_new numeric;
begin
  select a.ref, a.designation, a.min_stock_level
    into v_ref, v_designation, v_min
  from public.articles a
  where a.id = new.article_id;

  if v_min is null or v_min <= 0 then
    return new;
  end if;

  v_new := coalesce(new.quantity, 0);
  v_old := case when tg_op = 'UPDATE' then coalesce(old.quantity, 0) else null end;

  -- Notify only when crossing the threshold (or insert already under).
  if v_new > v_min then
    return new;
  end if;
  if tg_op = 'UPDATE' and v_old is not null and v_old <= v_min then
    return new;
  end if;

  select w.code into v_wh from public.warehouses w where w.id = new.warehouse_id;

  perform private.notify_roles(
    array['ADMIN', 'STOCK_MANAGER', 'AGENCY_MANAGER', 'STOCK_OPERATOR']::public.app_role[],
    'Stock bas',
    format(
      '%s (%s) : %s restant(s) ≤ seuil %s — dépôt %s',
      coalesce(v_designation, 'Article'),
      coalesce(v_ref, '?'),
      trim(to_char(v_new, '999999999990.###')),
      trim(to_char(v_min, '999999999990.###')),
      coalesce(v_wh, '?')
    ),
    '/stock?article_id=' || new.article_id::text ||
      '&warehouse_id=' || new.warehouse_id::text,
    false,
    'LOW_STOCK'
  );
  return new;
end;
$$;

drop trigger if exists trg_stock_balances_low_stock on public.stock_balances;
create trigger trg_stock_balances_low_stock
after insert or update of quantity on public.stock_balances
for each row execute function private.trg_notify_low_stock();

-- Realtime: push new notification rows over websocket
do $$
begin
  alter publication supabase_realtime add table public.notifications;
exception
  when duplicate_object then null;
  when undefined_object then null;
end;
$$;
