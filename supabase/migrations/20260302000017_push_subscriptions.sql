-- Web Push subscriptions (one row per device) + optional HTTP dispatch hook.

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_push_subscriptions_user
  on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;

drop policy if exists push_subscriptions_select on public.push_subscriptions;
create policy push_subscriptions_select on public.push_subscriptions
for select to authenticated
using (user_id = public.current_user_id() or public.is_admin());

drop policy if exists push_subscriptions_insert on public.push_subscriptions;
create policy push_subscriptions_insert on public.push_subscriptions
for insert to authenticated
with check (user_id = public.current_user_id());

drop policy if exists push_subscriptions_update on public.push_subscriptions;
create policy push_subscriptions_update on public.push_subscriptions
for update to authenticated
using (user_id = public.current_user_id())
with check (user_id = public.current_user_id());

drop policy if exists push_subscriptions_delete on public.push_subscriptions;
create policy push_subscriptions_delete on public.push_subscriptions
for delete to authenticated
using (user_id = public.current_user_id() or public.is_admin());

create table if not exists public.app_config (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

alter table public.app_config enable row level security;

drop policy if exists app_config_admin on public.app_config;
create policy app_config_admin on public.app_config
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- After a notification is inserted, try to HTTP-dispatch web push (pg_net).
create or replace function private.dispatch_notification_push()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_url text;
  v_secret text;
begin
  select value into v_url from public.app_config where key = 'push_dispatch_url';
  select value into v_secret from public.app_config where key = 'push_dispatch_secret';

  if v_url is null or length(trim(v_url)) = 0 then
    return new;
  end if;

  begin
    perform net.http_post(
      url := v_url,
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || coalesce(v_secret, '')
      ),
      body := jsonb_build_object(
        'id', new.id,
        'user_id', new.user_id,
        'title', new.title,
        'body', new.body,
        'link', new.link,
        'kind', new.kind
      )
    );
  exception
    when undefined_function then
      null;
    when undefined_object then
      null;
    when others then
      null;
  end;

  return new;
end;
$$;

drop trigger if exists trg_notifications_dispatch_push on public.notifications;
create trigger trg_notifications_dispatch_push
after insert on public.notifications
for each row execute function private.dispatch_notification_push();

-- Keep realtime publication
do $$
begin
  alter publication supabase_realtime add table public.notifications;
exception
  when duplicate_object then null;
  when undefined_object then null;
end;
$$;
