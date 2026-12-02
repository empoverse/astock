-- Include Vercel automation bypass header so pg_net can reach protected deployments.

create or replace function private.dispatch_notification_push()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_url text;
  v_secret text;
  v_bypass text;
  v_headers jsonb;
begin
  select value into v_url from public.app_config where key = 'push_dispatch_url';
  select value into v_secret from public.app_config where key = 'push_dispatch_secret';
  select value into v_bypass from public.app_config where key = 'push_vercel_bypass';

  if v_url is null or length(trim(v_url)) = 0 then
    return new;
  end if;

  v_headers := jsonb_build_object(
    'Content-Type', 'application/json',
    'Authorization', 'Bearer ' || coalesce(v_secret, '')
  );

  if v_bypass is not null and length(trim(v_bypass)) > 0 then
    v_headers := v_headers || jsonb_build_object(
      'x-vercel-protection-bypass', v_bypass
    );
  end if;

  begin
    perform net.http_post(
      url := v_url,
      headers := v_headers,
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
