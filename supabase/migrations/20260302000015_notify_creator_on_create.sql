-- Include the actor on create notifications (solo admin must still receive alerts).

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
