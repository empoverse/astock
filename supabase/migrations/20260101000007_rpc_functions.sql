-- Stock RPCs. Internal helpers live in schema private so they are not exposed by the API.
-- Every mutation locks stock_balances (advisory lock + FOR UPDATE) before equipment rows.

create schema if not exists private;

revoke all on schema private from public, anon, authenticated;
grant usage on schema private to postgres, service_role;

create or replace function private.require_auth()
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_active boolean;
begin
  if v_uid is null then
    raise exception 'Authentification requise';
  end if;

  select is_active into v_active
  from public.profiles
  where id = v_uid;

  if not found then
    raise exception 'Profil utilisateur introuvable';
  end if;

  if not coalesce(v_active, false) then
    raise exception 'Compte désactivé';
  end if;

  return v_uid;
end;
$$;

create or replace function private.parse_quantity(p_text text, p_allow_zero boolean default false)
returns numeric
language plpgsql
immutable
as $$
declare
  v_qty numeric;
begin
  if p_text is null or btrim(p_text) = '' then
    raise exception 'Quantité manquante';
  end if;

  begin
    v_qty := round(btrim(p_text)::numeric, 3);
  exception
    when others then
      raise exception 'Quantité invalide';
  end;

  if v_qty < 0 or (v_qty = 0 and not p_allow_zero) then
    raise exception 'Quantité invalide';
  end if;

  return v_qty;
end;
$$;

create or replace function private.parse_condition(p_text text)
returns public.equipment_condition
language plpgsql
immutable
as $$
begin
  if p_text is null or p_text not in ('NEW', 'USED_FUNCTIONAL', 'USED_DAMAGED') then
    raise exception 'État d''équipement invalide';
  end if;

  return p_text::public.equipment_condition;
end;
$$;

create or replace function private.assert_whole(p_qty numeric)
returns integer
language plpgsql
immutable
as $$
begin
  if p_qty is null or p_qty <> trunc(p_qty) or p_qty < 0 or p_qty > 100000 then
    raise exception 'La quantité d''un article sérialisé doit être un entier positif';
  end if;

  return p_qty::integer;
end;
$$;

create or replace function private.json_uuid_array(p_value jsonb)
returns uuid[]
language plpgsql
immutable
as $$
declare
  v_text text;
  v_id uuid;
  v_result uuid[] := array[]::uuid[];
begin
  if p_value is null or jsonb_typeof(p_value) = 'null' then
    return null;
  end if;

  if jsonb_typeof(p_value) <> 'array' then
    raise exception 'Liste d''identifiants invalide';
  end if;

  for v_text in
    select jsonb_array_elements_text(p_value)
  loop
    begin
      v_id := v_text::uuid;
    exception
      when invalid_text_representation then
        raise exception 'Identifiant d''équipement invalide';
    end;
    v_result := v_result || v_id;
  end loop;

  return v_result;
end;
$$;

create or replace function private.require_items(p_items jsonb)
returns void
language plpgsql
immutable
as $$
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'La liste des articles est vide';
  end if;
end;
$$;

create or replace function private.assert_active_warehouse(p_warehouse_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_active boolean;
begin
  select is_active into v_active
  from public.warehouses
  where id = p_warehouse_id;

  if not found then
    raise exception 'Dépôt introuvable';
  end if;

  if not v_active then
    raise exception 'Dépôt inactif';
  end if;
end;
$$;

create or replace function private.apply_stock_delta(
  p_warehouse_id uuid,
  p_article_id uuid,
  p_condition public.equipment_condition,
  p_quantity_delta numeric,
  p_reserved_delta numeric default 0
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_qty numeric(18, 3);
  v_res numeric(18, 3);
  v_new_qty numeric(18, 3);
  v_new_res numeric(18, 3);
begin
  p_quantity_delta := round(coalesce(p_quantity_delta, 0), 3);
  p_reserved_delta := round(coalesce(p_reserved_delta, 0), 3);

  if p_quantity_delta = 0 and p_reserved_delta = 0 then
    return;
  end if;

  perform pg_advisory_xact_lock(
    hashtext('stock:' || p_warehouse_id::text),
    hashtext(p_article_id::text || ':' || p_condition::text)
  );

  select id, quantity, reserved_quantity
    into v_id, v_qty, v_res
  from public.stock_balances
  where warehouse_id = p_warehouse_id
    and article_id = p_article_id
    and condition = p_condition
  for update;

  if not found then
    v_qty := 0;
    v_res := 0;
  end if;

  v_new_qty := round(v_qty + p_quantity_delta, 3);
  v_new_res := round(v_res + p_reserved_delta, 3);

  if v_new_qty < 0 then
    raise exception 'Stock insuffisant (en stock: %, demandé: %)',
      v_qty, abs(p_quantity_delta);
  end if;

  if v_new_res < 0 then
    raise exception 'Réservation de stock invalide';
  end if;

  if v_new_res > v_new_qty then
    raise exception 'Stock disponible insuffisant (disponible: %, demandé: %)',
      (v_qty - v_res),
      greatest(abs(least(p_quantity_delta, 0)), greatest(p_reserved_delta, 0));
  end if;

  if v_id is null then
    insert into public.stock_balances (
      warehouse_id, article_id, condition, quantity, reserved_quantity
    ) values (
      p_warehouse_id, p_article_id, p_condition, v_new_qty, v_new_res
    );
  else
    update public.stock_balances
    set quantity = v_new_qty,
        reserved_quantity = v_new_res
    where id = v_id;
  end if;
end;
$$;

create or replace function private.notify_roles(
  p_roles public.app_role[],
  p_title text,
  p_body text,
  p_link text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.notifications (user_id, title, body, link)
  select distinct ur.user_id, p_title, p_body, p_link
  from public.user_roles ur
  join public.profiles p on p.id = ur.user_id
  where ur.role = any (p_roles)
    and p.is_active
    and ur.user_id is distinct from auth.uid();
end;
$$;

create or replace function private.claim_in_stock_units(
  p_article_id uuid,
  p_warehouse_id uuid,
  p_condition public.equipment_condition,
  p_quantity integer,
  p_explicit_ids uuid[] default null,
  p_new_status public.equipment_status default 'ISSUED'
)
returns uuid[]
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ids uuid[] := array[]::uuid[];
  v_unit_id uuid;
begin
  if p_quantity <= 0 then
    return array[]::uuid[];
  end if;

  if p_explicit_ids is not null then
    if cardinality(p_explicit_ids) <> p_quantity
       or (select count(distinct x) from unnest(p_explicit_ids) as x) <> p_quantity then
      raise exception 'Le nombre d''équipements doit être égal à la quantité, sans doublon';
    end if;

    v_ids := array[]::uuid[];
    for v_unit_id in
      select eu.id
      from public.equipment_units eu
      where eu.id = any (p_explicit_ids)
      order by eu.id
      for update
    loop
      v_ids := v_ids || v_unit_id;
    end loop;

    if cardinality(v_ids) <> p_quantity then
      raise exception 'Un ou plusieurs équipements sont introuvables';
    end if;

    if exists (
      select 1
      from public.equipment_units eu
      where eu.id = any (v_ids)
        and (
          eu.article_id <> p_article_id
          or eu.warehouse_id is distinct from p_warehouse_id
          or eu.condition <> p_condition
          or eu.status <> 'IN_STOCK'
        )
    ) then
      raise exception 'Équipement indisponible dans ce dépôt pour cet état';
    end if;
  else
    select coalesce(array_agg(picked.id order by picked.id), array[]::uuid[])
      into v_ids
    from (
      select eu.id
      from public.equipment_units eu
      where eu.article_id = p_article_id
        and eu.warehouse_id = p_warehouse_id
        and eu.condition = p_condition
        and eu.status = 'IN_STOCK'
      order by eu.id
      limit p_quantity
      for update of eu
    ) as picked;

    if coalesce(cardinality(v_ids), 0) <> p_quantity then
      raise exception 'Équipements sérialisés insuffisants (disponibles: %, demandés: %)',
        coalesce(cardinality(v_ids), 0), p_quantity;
    end if;
  end if;

  update public.equipment_units
  set status = p_new_status
  where id = any (v_ids);

  return v_ids;
end;
$$;

create or replace function private.claim_transit_units(
  p_transfer_id uuid,
  p_article_id uuid,
  p_condition public.equipment_condition,
  p_quantity integer
)
returns uuid[]
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ids uuid[];
begin
  if p_quantity <= 0 then
    return array[]::uuid[];
  end if;

  select coalesce(array_agg(picked.id order by picked.created_at, picked.id), array[]::uuid[])
    into v_ids
  from (
    select eu.id, eu.created_at
    from public.equipment_units eu
    where eu.article_id = p_article_id
      and eu.condition = p_condition
      and eu.status = 'IN_TRANSIT'
      and exists (
        select 1
        from public.stock_movement_items smi
        join public.stock_movements sm on sm.id = smi.movement_id
        where smi.equipment_unit_id = eu.id
          and sm.transfer_request_id = p_transfer_id
          and sm.movement_type = 'TRANSFER_OUT'
      )
    order by eu.id
    limit p_quantity
    for update of eu
  ) as picked;

  if coalesce(cardinality(v_ids), 0) <> p_quantity then
    raise exception 'Équipements en transit introuvables pour cette réception (disponibles: %, attendus: %)',
      coalesce(cardinality(v_ids), 0), p_quantity;
  end if;

  return v_ids;
end;
$$;

-- 1. Purchase receipt
create or replace function public.receive_purchase(
  p_warehouse_id uuid,
  p_supplier_id uuid,
  p_items jsonb,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := private.require_auth();
  v_movement_id uuid;
  v_ref text;
  v_item jsonb;
  v_article_id uuid;
  v_condition public.equipment_condition;
  v_qty numeric;
  v_tracking public.tracking_mode;
  v_brand text;
  v_model text;
  v_active boolean;
  v_serial text;
  v_barcode text;
  v_unit_id uuid;
  v_index integer;
  v_serial_count integer;
begin
  perform private.assert_active_warehouse(p_warehouse_id);

  if not public.can_operate_warehouse(p_warehouse_id) then
    raise exception 'Permission refusée pour ce dépôt';
  end if;

  perform private.require_items(p_items);

  if p_supplier_id is not null and not exists (
    select 1 from public.suppliers s where s.id = p_supplier_id and s.is_active
  ) then
    raise exception 'Fournisseur introuvable ou inactif';
  end if;

  v_ref := public.generate_document_reference('BR');

  insert into public.stock_movements (
    reference, movement_type, warehouse_id, supplier_id, notes, created_by, reason
  ) values (
    v_ref, 'PURCHASE_RECEIPT', p_warehouse_id, p_supplier_id, nullif(btrim(coalesce(p_notes, '')), ''),
    v_uid, 'Réception fournisseur'
  )
  returning id into v_movement_id;

  for v_item in
    select elem.value
    from jsonb_array_elements(p_items) as elem(value)
    order by elem.value ->> 'article_id', elem.value ->> 'condition'
  loop
    v_article_id := (v_item ->> 'article_id')::uuid;
    v_condition := private.parse_condition(v_item ->> 'condition');
    v_qty := private.parse_quantity(v_item ->> 'quantity', false);

    select a.tracking_mode, a.is_active, a.brand, a.model
      into v_tracking, v_active, v_brand, v_model
    from public.articles a
    where a.id = v_article_id;

    if not found or not coalesce(v_active, false) then
      raise exception 'Article introuvable ou inactif';
    end if;

    if v_tracking = 'SERIALIZED' then
      v_serial_count := private.assert_whole(v_qty);

      if v_item -> 'serial_numbers' is null
         or jsonb_typeof(v_item -> 'serial_numbers') <> 'array'
         or jsonb_array_length(v_item -> 'serial_numbers') <> v_serial_count then
        raise exception 'Le nombre de numéros de série doit être égal à la quantité';
      end if;

      if v_item -> 'barcodes' is not null
         and jsonb_typeof(v_item -> 'barcodes') = 'array'
         and jsonb_array_length(v_item -> 'barcodes') not in (0, v_serial_count) then
        raise exception 'Le nombre de codes-barres doit être égal à la quantité';
      end if;

      for v_index in 0 .. v_serial_count - 1 loop
        v_serial := btrim(coalesce(v_item -> 'serial_numbers' ->> v_index, ''));
        if v_serial = '' then
          raise exception 'Numéro de série vide';
        end if;

        v_barcode := null;
        if v_item -> 'barcodes' is not null and jsonb_typeof(v_item -> 'barcodes') = 'array' then
          v_barcode := nullif(btrim(coalesce(v_item -> 'barcodes' ->> v_index, '')), '');
        end if;

        begin
          insert into public.equipment_units (
            article_id, serial_number, barcode, condition, status, warehouse_id,
            acquisition_date, brand, model
          ) values (
            v_article_id, v_serial, v_barcode, v_condition, 'IN_STOCK', p_warehouse_id,
            current_date, v_brand, v_model
          )
          returning id into v_unit_id;
        exception
          when unique_violation then
            raise exception 'Numéro de série ou code-barres déjà utilisé : %', v_serial;
        end;

        insert into public.stock_movement_items (
          movement_id, article_id, equipment_unit_id, condition, quantity
        ) values (
          v_movement_id, v_article_id, v_unit_id, v_condition, 1
        );
      end loop;
    else
      insert into public.stock_movement_items (
        movement_id, article_id, condition, quantity, notes
      ) values (
        v_movement_id, v_article_id, v_condition, v_qty, nullif(v_item ->> 'notes', '')
      );
    end if;

    perform private.apply_stock_delta(p_warehouse_id, v_article_id, v_condition, v_qty, 0);
  end loop;

  perform public.write_audit_log(
    'RECEIVE_PURCHASE',
    'stock_movements',
    v_movement_id,
    jsonb_build_object('reference', v_ref, 'warehouse_id', p_warehouse_id, 'supplier_id', p_supplier_id)
  );

  return v_movement_id;
end;
$$;

-- 2. Issue stock. USED_DAMAGED cannot be issued.
create or replace function public.issue_stock(
  p_warehouse_id uuid,
  p_items jsonb,
  p_reason text,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := private.require_auth();
  v_movement_id uuid;
  v_ref text;
  v_item jsonb;
  v_article_id uuid;
  v_condition public.equipment_condition;
  v_qty numeric;
  v_tracking public.tracking_mode;
  v_ids uuid[];
  v_unit_id uuid;
begin
  perform private.assert_active_warehouse(p_warehouse_id);

  if not public.can_operate_warehouse(p_warehouse_id) then
    raise exception 'Permission refusée pour ce dépôt';
  end if;

  if p_reason is null or length(btrim(p_reason)) < 2 then
    raise exception 'Motif obligatoire';
  end if;

  perform private.require_items(p_items);

  v_ref := public.generate_document_reference('BS');

  insert into public.stock_movements (
    reference, movement_type, warehouse_id, reason, notes, created_by
  ) values (
    v_ref, 'ISSUE', p_warehouse_id, btrim(p_reason), nullif(btrim(coalesce(p_notes, '')), ''), v_uid
  )
  returning id into v_movement_id;

  for v_item in
    select elem.value
    from jsonb_array_elements(p_items) as elem(value)
    order by elem.value ->> 'article_id', elem.value ->> 'condition'
  loop
    v_article_id := (v_item ->> 'article_id')::uuid;
    v_condition := private.parse_condition(v_item ->> 'condition');
    v_qty := private.parse_quantity(v_item ->> 'quantity', false);

    if v_condition = 'USED_DAMAGED' then
      raise exception 'Le matériel endommagé ne peut pas être sorti';
    end if;

    select a.tracking_mode into v_tracking
    from public.articles a
    where a.id = v_article_id;

    if not found then
      raise exception 'Article introuvable';
    end if;

    if v_tracking = 'SERIALIZED' then
      perform private.assert_whole(v_qty);
    elsif private.json_uuid_array(v_item -> 'equipment_unit_ids') is not null then
      raise exception 'Un article suivi en quantité ne prend pas d''équipement individuel';
    end if;

    perform private.apply_stock_delta(p_warehouse_id, v_article_id, v_condition, -v_qty, 0);

    if v_tracking = 'SERIALIZED' then
      v_ids := private.claim_in_stock_units(
        v_article_id,
        p_warehouse_id,
        v_condition,
        private.assert_whole(v_qty),
        private.json_uuid_array(v_item -> 'equipment_unit_ids'),
        'ISSUED'
      );

      foreach v_unit_id in array v_ids loop
        insert into public.stock_movement_items (
          movement_id, article_id, equipment_unit_id, condition, quantity
        ) values (
          v_movement_id, v_article_id, v_unit_id, v_condition, 1
        );
      end loop;
    else
      insert into public.stock_movement_items (
        movement_id, article_id, condition, quantity, notes
      ) values (
        v_movement_id, v_article_id, v_condition, v_qty, nullif(v_item ->> 'notes', '')
      );
    end if;
  end loop;

  perform public.write_audit_log(
    'ISSUE_STOCK',
    'stock_movements',
    v_movement_id,
    jsonb_build_object('reference', v_ref, 'warehouse_id', p_warehouse_id, 'reason', btrim(p_reason))
  );

  return v_movement_id;
end;
$$;

-- 3. Create a draft transfer
create or replace function public.create_transfer_request(
  p_source_id uuid,
  p_dest_id uuid,
  p_items jsonb,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := private.require_auth();
  v_id uuid;
  v_ref text;
  v_item jsonb;
  v_article_id uuid;
  v_condition public.equipment_condition;
  v_qty numeric;
  v_tracking public.tracking_mode;
begin
  if p_source_id = p_dest_id then
    raise exception 'Les dépôts source et destination doivent être différents';
  end if;

  perform private.assert_active_warehouse(p_source_id);
  perform private.assert_active_warehouse(p_dest_id);

  if not public.can_operate_warehouse(p_source_id) then
    raise exception 'Permission refusée pour le dépôt source';
  end if;

  perform private.require_items(p_items);

  if exists (
    select 1
    from jsonb_array_elements(p_items) as elem(value)
    group by elem.value ->> 'article_id', elem.value ->> 'condition'
    having count(*) > 1
  ) then
    raise exception 'Article en double dans la demande de transfert';
  end if;

  v_ref := public.generate_document_reference('BT');

  insert into public.transfer_requests (
    reference, source_warehouse_id, destination_warehouse_id, status, requested_by, notes
  ) values (
    v_ref, p_source_id, p_dest_id, 'DRAFT', v_uid, nullif(btrim(coalesce(p_notes, '')), '')
  )
  returning id into v_id;

  for v_item in
    select elem.value
    from jsonb_array_elements(p_items) as elem(value)
    order by elem.value ->> 'article_id', elem.value ->> 'condition'
  loop
    v_article_id := (v_item ->> 'article_id')::uuid;
    v_condition := private.parse_condition(v_item ->> 'condition');
    v_qty := private.parse_quantity(v_item ->> 'quantity', false);

    select a.tracking_mode into v_tracking
    from public.articles a
    where a.id = v_article_id and a.is_active;

    if not found then
      raise exception 'Article introuvable ou inactif';
    end if;

    if v_tracking = 'SERIALIZED' then
      perform private.assert_whole(v_qty);
    end if;

    insert into public.transfer_items (
      transfer_id, article_id, condition, quantity_requested, notes
    ) values (
      v_id, v_article_id, v_condition, v_qty, nullif(v_item ->> 'notes', '')
    );
  end loop;

  perform public.write_audit_log(
    'CREATE_TRANSFER',
    'transfer_requests',
    v_id,
    jsonb_build_object('reference', v_ref, 'source_warehouse_id', p_source_id, 'destination_warehouse_id', p_dest_id)
  );

  return v_id;
end;
$$;

-- 4. Submit draft for approval and notify stock managers
create or replace function public.submit_transfer_request(p_transfer_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := private.require_auth();
  v_transfer public.transfer_requests%rowtype;
  v_source_name text;
  v_dest_name text;
begin
  select * into v_transfer
  from public.transfer_requests
  where id = p_transfer_id
  for update;

  if not found then
    raise exception 'Transfert introuvable';
  end if;

  if v_transfer.status <> 'DRAFT' then
    raise exception 'Seul un brouillon peut être soumis';
  end if;

  if v_transfer.requested_by is distinct from v_uid
     and not public.is_admin()
     and not public.has_role('STOCK_MANAGER')
     and not public.can_operate_warehouse(v_transfer.source_warehouse_id) then
    raise exception 'Permission refusée';
  end if;

  if not exists (
    select 1 from public.transfer_items ti where ti.transfer_id = p_transfer_id
  ) then
    raise exception 'Le transfert ne contient aucune ligne';
  end if;

  update public.transfer_requests
  set status = 'PENDING_APPROVAL'
  where id = p_transfer_id;

  select s.name, d.name into v_source_name, v_dest_name
  from public.warehouses s
  join public.warehouses d on d.id = v_transfer.destination_warehouse_id
  where s.id = v_transfer.source_warehouse_id;

  perform private.notify_roles(
    array['STOCK_MANAGER']::public.app_role[],
    'Demande de transfert à approuver',
    format('Référence %s : %s → %s', v_transfer.reference, v_source_name, v_dest_name),
    '/transferts/' || p_transfer_id::text
  );

  perform public.write_audit_log(
    'SUBMIT_TRANSFER',
    'transfer_requests',
    p_transfer_id,
    jsonb_build_object('reference', v_transfer.reference)
  );
end;
$$;

-- 5. Approve and reserve source stock
create or replace function public.approve_transfer(
  p_transfer_id uuid,
  p_items jsonb default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := private.require_auth();
  v_transfer public.transfer_requests%rowtype;
  v_ti public.transfer_items%rowtype;
  v_override jsonb;
  v_approved numeric;
  v_tracking public.tracking_mode;
  v_total numeric := 0;
begin
  if not (public.is_admin() or public.has_role('STOCK_MANAGER')) then
    raise exception 'Seuls les gestionnaires de stock peuvent approuver';
  end if;

  if p_items is not null and jsonb_typeof(p_items) <> 'array' then
    raise exception 'Liste d''approbation invalide';
  end if;

  if p_items is not null and exists (
    select 1
    from jsonb_array_elements(p_items) as elem(value)
    group by elem.value ->> 'transfer_item_id'
    having count(*) > 1
  ) then
    raise exception 'Ligne de transfert en double';
  end if;

  select * into v_transfer
  from public.transfer_requests
  where id = p_transfer_id
  for update;

  if not found then
    raise exception 'Transfert introuvable';
  end if;

  if v_transfer.status <> 'PENDING_APPROVAL' then
    raise exception 'Statut invalide pour approbation';
  end if;

  perform private.assert_active_warehouse(v_transfer.source_warehouse_id);

  if p_items is not null and exists (
    select 1
    from jsonb_array_elements(p_items) as elem(value)
    where not exists (
      select 1
      from public.transfer_items ti
      where ti.transfer_id = p_transfer_id
        and ti.id = (elem.value ->> 'transfer_item_id')::uuid
    )
  ) then
    raise exception 'Ligne de transfert introuvable';
  end if;

  for v_ti in
    select *
    from public.transfer_items
    where transfer_id = p_transfer_id
    order by article_id, condition
    for update
  loop
    v_approved := v_ti.quantity_requested;
    v_override := null;

    if p_items is not null then
      select elem.value into v_override
      from jsonb_array_elements(p_items) as elem(value)
      where elem.value ->> 'transfer_item_id' = v_ti.id::text
      limit 1;

      if found then
        v_approved := private.parse_quantity(v_override ->> 'quantity_approved', true);
      end if;
    end if;

    if v_approved > v_ti.quantity_requested then
      raise exception 'La quantité approuvée dépasse la quantité demandée';
    end if;

    select a.tracking_mode into v_tracking
    from public.articles a
    where a.id = v_ti.article_id;

    if v_tracking = 'SERIALIZED' and v_approved > 0 then
      perform private.assert_whole(v_approved);
    end if;

    update public.transfer_items
    set quantity_approved = v_approved
    where id = v_ti.id;

    if v_approved > 0 then
      perform private.apply_stock_delta(
        v_transfer.source_warehouse_id,
        v_ti.article_id,
        v_ti.condition,
        0,
        v_approved
      );
    end if;

    v_total := v_total + v_approved;
  end loop;

  if v_total <= 0 then
    raise exception 'Aucune quantité approuvée';
  end if;

  update public.transfer_requests
  set status = 'APPROVED',
      reviewed_by = v_uid,
      reviewed_at = now()
  where id = p_transfer_id;

  perform public.write_audit_log(
    'APPROVE_TRANSFER',
    'transfer_requests',
    p_transfer_id,
    jsonb_build_object('reference', v_transfer.reference, 'quantity_approved', v_total)
  );
end;
$$;

-- 6. Reject a pending transfer
create or replace function public.reject_transfer(p_transfer_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := private.require_auth();
  v_transfer public.transfer_requests%rowtype;
begin
  if not (public.is_admin() or public.has_role('STOCK_MANAGER')) then
    raise exception 'Permission refusée';
  end if;

  if p_reason is null or length(btrim(p_reason)) < 2 then
    raise exception 'Motif de rejet obligatoire';
  end if;

  select * into v_transfer
  from public.transfer_requests
  where id = p_transfer_id
  for update;

  if not found or v_transfer.status <> 'PENDING_APPROVAL' then
    raise exception 'Transfert non rejetable';
  end if;

  update public.transfer_requests
  set status = 'REJECTED',
      reviewed_by = v_uid,
      reviewed_at = now(),
      rejection_reason = btrim(p_reason)
  where id = p_transfer_id;

  perform public.write_audit_log(
    'REJECT_TRANSFER',
    'transfer_requests',
    p_transfer_id,
    jsonb_build_object('reference', v_transfer.reference, 'reason', btrim(p_reason))
  );
end;
$$;

-- 7. Dispatch: decrement source only, reserve is released, units go IN_TRANSIT
create or replace function public.dispatch_transfer(
  p_transfer_id uuid,
  p_items jsonb default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := private.require_auth();
  v_transfer public.transfer_requests%rowtype;
  v_ti public.transfer_items%rowtype;
  v_override jsonb;
  v_dispatch numeric;
  v_tracking public.tracking_mode;
  v_movement_id uuid;
  v_ref text;
  v_ids uuid[];
  v_unit_id uuid;
begin
  if p_items is not null and jsonb_typeof(p_items) <> 'array' then
    raise exception 'Liste d''expédition invalide';
  end if;

  select * into v_transfer
  from public.transfer_requests
  where id = p_transfer_id
  for update;

  if not found then
    raise exception 'Transfert introuvable';
  end if;

  if v_transfer.status <> 'APPROVED' then
    raise exception 'Le transfert doit être approuvé avant expédition';
  end if;

  perform private.assert_active_warehouse(v_transfer.source_warehouse_id);
  perform private.assert_active_warehouse(v_transfer.destination_warehouse_id);

  if not public.can_operate_warehouse(v_transfer.source_warehouse_id) then
    raise exception 'Permission refusée pour le dépôt source';
  end if;

  if p_items is not null and exists (
    select 1
    from jsonb_array_elements(p_items) as elem(value)
    group by elem.value ->> 'transfer_item_id'
    having count(*) > 1
  ) then
    raise exception 'Ligne de transfert en double';
  end if;

  for v_ti in
    select *
    from public.transfer_items
    where transfer_id = p_transfer_id
    order by article_id, condition
    for update
  loop
    v_dispatch := v_ti.quantity_approved;
    v_override := null;

    if p_items is not null then
      select elem.value into v_override
      from jsonb_array_elements(p_items) as elem(value)
      where elem.value ->> 'transfer_item_id' = v_ti.id::text
      limit 1;

      if found then
        v_dispatch := private.parse_quantity(
          coalesce(v_override ->> 'quantity', v_override ->> 'quantity_dispatched'),
          true
        );
      end if;
    end if;

    if v_dispatch > v_ti.quantity_approved then
      raise exception 'La quantité expédiée dépasse la quantité approuvée';
    end if;

    select a.tracking_mode into v_tracking
    from public.articles a
    where a.id = v_ti.article_id;

    if v_tracking = 'SERIALIZED' and v_dispatch > 0 then
      perform private.assert_whole(v_dispatch);
    end if;

    update public.transfer_items
    set quantity_dispatched = v_dispatch
    where id = v_ti.id;
  end loop;

  if not exists (
    select 1
    from public.transfer_items ti
    where ti.transfer_id = p_transfer_id
      and ti.quantity_dispatched > 0
  ) then
    raise exception 'Aucune quantité à expédier';
  end if;

  v_ref := public.generate_document_reference('BT-OUT');

  insert into public.stock_movements (
    reference, movement_type, warehouse_id, destination_warehouse_id,
    transfer_request_id, reason, created_by
  ) values (
    v_ref, 'TRANSFER_OUT', v_transfer.source_warehouse_id, v_transfer.destination_warehouse_id,
    p_transfer_id, 'Expédition transfert', v_uid
  )
  returning id into v_movement_id;

  for v_ti in
    select *
    from public.transfer_items
    where transfer_id = p_transfer_id
    order by article_id, condition
  loop
    perform private.apply_stock_delta(
      v_transfer.source_warehouse_id,
      v_ti.article_id,
      v_ti.condition,
      -v_ti.quantity_dispatched,
      -v_ti.quantity_approved
    );

    if v_ti.quantity_dispatched <= 0 then
      continue;
    end if;

    select a.tracking_mode into v_tracking
    from public.articles a
    where a.id = v_ti.article_id;

    v_override := null;
    if p_items is not null then
      select elem.value into v_override
      from jsonb_array_elements(p_items) as elem(value)
      where elem.value ->> 'transfer_item_id' = v_ti.id::text
      limit 1;
    end if;

    if v_tracking = 'SERIALIZED' then
      v_ids := private.claim_in_stock_units(
        v_ti.article_id,
        v_transfer.source_warehouse_id,
        v_ti.condition,
        private.assert_whole(v_ti.quantity_dispatched),
        case when v_override is null then null else private.json_uuid_array(v_override -> 'equipment_unit_ids') end,
        'IN_TRANSIT'
      );

      foreach v_unit_id in array v_ids loop
        insert into public.stock_movement_items (
          movement_id, article_id, equipment_unit_id, condition, quantity
        ) values (
          v_movement_id, v_ti.article_id, v_unit_id, v_ti.condition, 1
        );
      end loop;
    else
      insert into public.stock_movement_items (
        movement_id, article_id, condition, quantity
      ) values (
        v_movement_id, v_ti.article_id, v_ti.condition, v_ti.quantity_dispatched
      );
    end if;
  end loop;

  update public.transfer_requests
  set status = 'IN_TRANSIT',
      dispatched_by = v_uid,
      dispatched_at = now()
  where id = p_transfer_id;

  perform public.write_audit_log(
    'DISPATCH_TRANSFER',
    'transfer_requests',
    p_transfer_id,
    jsonb_build_object('reference', v_transfer.reference, 'movement', v_ref)
  );
end;
$$;

-- 8. Reception: increment destination, partial or complete. Damaged qty lands as USED_DAMAGED.
create or replace function public.confirm_transfer_reception(
  p_transfer_id uuid,
  p_items jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := private.require_auth();
  v_transfer public.transfer_requests%rowtype;
  v_ti public.transfer_items%rowtype;
  v_item jsonb;
  v_recv numeric;
  v_dmg numeric;
  v_tracking public.tracking_mode;
  v_movement_id uuid;
  v_ref text;
  v_ids uuid[];
  v_good uuid[];
  v_bad uuid[];
  v_unit_id uuid;
  v_recv_count integer := 0;
  v_dmg_count integer := 0;
  v_any boolean := false;
  v_complete boolean;
begin
  perform private.require_items(p_items);

  if exists (
    select 1
    from jsonb_array_elements(p_items) as elem(value)
    group by elem.value ->> 'transfer_item_id'
    having count(*) > 1
  ) then
    raise exception 'Ligne de transfert en double';
  end if;

  select * into v_transfer
  from public.transfer_requests
  where id = p_transfer_id
  for update;

  if not found then
    raise exception 'Transfert introuvable';
  end if;

  if v_transfer.status not in ('IN_TRANSIT', 'PARTIALLY_RECEIVED') then
    raise exception 'Réception impossible pour ce statut';
  end if;

  perform private.assert_active_warehouse(v_transfer.destination_warehouse_id);

  if not public.can_operate_warehouse(v_transfer.destination_warehouse_id) then
    raise exception 'Permission refusée pour le dépôt de destination';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_items) as elem(value)
    where not exists (
      select 1
      from public.transfer_items ti
      where ti.transfer_id = p_transfer_id
        and ti.id = (elem.value ->> 'transfer_item_id')::uuid
    )
  ) then
    raise exception 'Ligne de transfert introuvable';
  end if;

  v_ref := public.generate_document_reference('BT-IN');

  insert into public.stock_movements (
    reference, movement_type, warehouse_id, destination_warehouse_id,
    transfer_request_id, reason, created_by
  ) values (
    v_ref, 'TRANSFER_IN', v_transfer.destination_warehouse_id, v_transfer.source_warehouse_id,
    p_transfer_id, 'Réception transfert', v_uid
  )
  returning id into v_movement_id;

  for v_item in
    select elem.value
    from jsonb_array_elements(p_items) as elem(value)
    join public.transfer_items ti
      on ti.id = (elem.value ->> 'transfer_item_id')::uuid
     and ti.transfer_id = p_transfer_id
    order by ti.article_id, ti.condition
  loop
    select * into v_ti
    from public.transfer_items
    where id = (v_item ->> 'transfer_item_id')::uuid
      and transfer_id = p_transfer_id
    for update;

    v_recv := private.parse_quantity(coalesce(v_item ->> 'quantity_received', '0'), true);
    v_dmg := private.parse_quantity(coalesce(v_item ->> 'quantity_damaged', '0'), true);

    if v_recv = 0 and v_dmg = 0 then
      continue;
    end if;

    if v_ti.quantity_received + v_ti.quantity_damaged + v_recv + v_dmg > v_ti.quantity_dispatched then
      raise exception 'Quantité reçue supérieure à la quantité expédiée';
    end if;

    select a.tracking_mode into v_tracking
    from public.articles a
    where a.id = v_ti.article_id;

    if v_tracking = 'SERIALIZED' then
      v_recv_count := private.assert_whole(v_recv);
      v_dmg_count := private.assert_whole(v_dmg);
    end if;

    update public.transfer_items
    set quantity_received = quantity_received + v_recv,
        quantity_damaged = quantity_damaged + v_dmg,
        notes = case
          when nullif(v_item ->> 'notes', '') is not null then v_item ->> 'notes'
          else notes
        end
    where id = v_ti.id;

    if v_ti.condition::text <= 'USED_DAMAGED' then
      if v_recv > 0 then
        perform private.apply_stock_delta(
          v_transfer.destination_warehouse_id, v_ti.article_id, v_ti.condition, v_recv, 0
        );
      end if;
      if v_dmg > 0 then
        perform private.apply_stock_delta(
          v_transfer.destination_warehouse_id, v_ti.article_id, 'USED_DAMAGED', v_dmg, 0
        );
      end if;
    else
      if v_dmg > 0 then
        perform private.apply_stock_delta(
          v_transfer.destination_warehouse_id, v_ti.article_id, 'USED_DAMAGED', v_dmg, 0
        );
      end if;
      if v_recv > 0 then
        perform private.apply_stock_delta(
          v_transfer.destination_warehouse_id, v_ti.article_id, v_ti.condition, v_recv, 0
        );
      end if;
    end if;

    if v_tracking = 'SERIALIZED' then
      v_ids := private.claim_transit_units(
        p_transfer_id, v_ti.article_id, v_ti.condition, v_recv_count + v_dmg_count
      );
      v_good := coalesce(v_ids[1:v_recv_count], array[]::uuid[]);
      v_bad := coalesce(v_ids[v_recv_count + 1:v_recv_count + v_dmg_count], array[]::uuid[]);

      if coalesce(cardinality(v_good), 0) > 0 then
        update public.equipment_units
        set status = 'IN_STOCK',
            warehouse_id = v_transfer.destination_warehouse_id
        where id = any (v_good);
      end if;

      if coalesce(cardinality(v_bad), 0) > 0 then
        update public.equipment_units
        set status = 'DAMAGED',
            condition = 'USED_DAMAGED',
            warehouse_id = v_transfer.destination_warehouse_id
        where id = any (v_bad);
      end if;

      foreach v_unit_id in array coalesce(v_good, array[]::uuid[]) loop
        insert into public.stock_movement_items (
          movement_id, article_id, equipment_unit_id, condition, quantity
        ) values (
          v_movement_id, v_ti.article_id, v_unit_id, v_ti.condition, 1
        );
      end loop;

      foreach v_unit_id in array coalesce(v_bad, array[]::uuid[]) loop
        insert into public.stock_movement_items (
          movement_id, article_id, equipment_unit_id, condition, quantity, notes
        ) values (
          v_movement_id, v_ti.article_id, v_unit_id, 'USED_DAMAGED', 1, 'Endommagé à la réception'
        );
      end loop;
    else
      if v_recv > 0 then
        insert into public.stock_movement_items (
          movement_id, article_id, condition, quantity, notes
        ) values (
          v_movement_id, v_ti.article_id, v_ti.condition, v_recv, nullif(v_item ->> 'notes', '')
        );
      end if;

      if v_dmg > 0 then
        insert into public.stock_movement_items (
          movement_id, article_id, condition, quantity, notes
        ) values (
          v_movement_id, v_ti.article_id, 'USED_DAMAGED', v_dmg, 'Endommagé à la réception'
        );
      end if;
    end if;

    v_any := true;
  end loop;

  if not v_any then
    raise exception 'Indiquez au moins une quantité reçue';
  end if;

  select coalesce(bool_and(ti.quantity_received + ti.quantity_damaged >= ti.quantity_dispatched), false)
    into v_complete
  from public.transfer_items ti
  where ti.transfer_id = p_transfer_id
    and ti.quantity_dispatched > 0;

  update public.transfer_requests
  set status = case
        when v_complete then 'RECEIVED'::public.transfer_status
        else 'PARTIALLY_RECEIVED'::public.transfer_status
      end,
      received_by = v_uid,
      received_at = now()
  where id = p_transfer_id;

  perform public.write_audit_log(
    'CONFIRM_RECEPTION',
    'transfer_requests',
    p_transfer_id,
    jsonb_build_object('reference', v_transfer.reference, 'movement', v_ref, 'complete', v_complete)
  );
end;
$$;

-- 9. Set an on-hand quantity. Reserved stock cannot be crossed.
create or replace function public.adjust_stock(
  p_warehouse_id uuid,
  p_article_id uuid,
  p_condition public.equipment_condition,
  p_new_quantity numeric,
  p_reason text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := private.require_auth();
  v_tracking public.tracking_mode;
  v_old numeric(18, 3) := 0;
  v_reserved numeric(18, 3) := 0;
  v_delta numeric(18, 3);
  v_movement_id uuid;
  v_ref text;
begin
  perform private.assert_active_warehouse(p_warehouse_id);

  if not public.can_operate_warehouse(p_warehouse_id) then
    raise exception 'Permission refusée pour ce dépôt';
  end if;

  if p_reason is null or length(btrim(p_reason)) < 2 then
    raise exception 'Motif obligatoire';
  end if;

  if p_new_quantity is null or p_new_quantity < 0 then
    raise exception 'La quantité ne peut pas être négative';
  end if;

  p_new_quantity := round(p_new_quantity, 3);

  select a.tracking_mode into v_tracking
  from public.articles a
  where a.id = p_article_id;

  if not found then
    raise exception 'Article introuvable';
  end if;

  if v_tracking = 'SERIALIZED' then
    raise exception 'Ajustez les équipements sérialisés un par un, pas par quantité globale';
  end if;

  perform pg_advisory_xact_lock(
    hashtext('stock:' || p_warehouse_id::text),
    hashtext(p_article_id::text || ':' || p_condition::text)
  );

  select quantity, reserved_quantity
    into v_old, v_reserved
  from public.stock_balances
  where warehouse_id = p_warehouse_id
    and article_id = p_article_id
    and condition = p_condition
  for update;

  if not found then
    v_old := 0;
    v_reserved := 0;
  end if;

  if p_new_quantity < v_reserved then
    raise exception 'La nouvelle quantité est inférieure au stock réservé (%)', v_reserved;
  end if;

  v_delta := round(p_new_quantity - v_old, 3);

  if v_delta = 0 then
    raise exception 'Aucun changement de quantité';
  end if;

  perform private.apply_stock_delta(
    p_warehouse_id, p_article_id, p_condition, v_delta, 0
  );

  v_ref := public.generate_document_reference('AJ');

  insert into public.stock_movements (
    reference, movement_type, warehouse_id, reason, created_by
  ) values (
    v_ref, 'ADJUSTMENT', p_warehouse_id, btrim(p_reason), v_uid
  )
  returning id into v_movement_id;

  insert into public.stock_movement_items (
    movement_id, article_id, condition, quantity, notes
  ) values (
    v_movement_id,
    p_article_id,
    p_condition,
    abs(v_delta),
    case when v_delta > 0 then 'Augmentation' else 'Diminution' end
  );

  perform public.write_audit_log(
    'ADJUST_STOCK',
    'stock_movements',
    v_movement_id,
    jsonb_build_object(
      'reference', v_ref,
      'delta', v_delta,
      'new_quantity', p_new_quantity,
      'reason', btrim(p_reason)
    )
  );

  return v_movement_id;
end;
$$;

-- 10. Move one serialized unit between condition buckets and record DAMAGE / REPAIR / ADJUSTMENT
create or replace function public.change_equipment_condition(
  p_equipment_unit_id uuid,
  p_new_condition public.equipment_condition,
  p_reason text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := private.require_auth();
  v_unit public.equipment_units%rowtype;
  v_old public.equipment_condition;
  v_status public.equipment_status;
  v_warehouse uuid;
  v_movement_type public.movement_type;
  v_prefix text;
  v_ref text;
  v_movement_id uuid;
begin
  if p_reason is null or length(btrim(p_reason)) < 2 then
    raise exception 'Motif obligatoire';
  end if;

  select * into v_unit
  from public.equipment_units
  where id = p_equipment_unit_id;

  if not found then
    raise exception 'Équipement introuvable';
  end if;

  if v_unit.warehouse_id is null or v_unit.status not in ('IN_STOCK', 'DAMAGED') then
    raise exception 'Seul un équipement présent au dépôt peut changer d''état';
  end if;

  if not public.can_operate_warehouse(v_unit.warehouse_id) then
    raise exception 'Permission refusée pour ce dépôt';
  end if;

  if v_unit.condition = p_new_condition then
    raise exception 'L''équipement est déjà dans cet état';
  end if;

  v_old := v_unit.condition;
  v_status := v_unit.status;
  v_warehouse := v_unit.warehouse_id;

  if v_old::text <= p_new_condition::text then
    perform private.apply_stock_delta(v_warehouse, v_unit.article_id, v_old, -1, 0);
    perform private.apply_stock_delta(v_warehouse, v_unit.article_id, p_new_condition, 1, 0);
  else
    perform private.apply_stock_delta(v_warehouse, v_unit.article_id, p_new_condition, 1, 0);
    perform private.apply_stock_delta(v_warehouse, v_unit.article_id, v_old, -1, 0);
  end if;

  select * into v_unit
  from public.equipment_units
  where id = p_equipment_unit_id
  for update;

  if v_unit.condition is distinct from v_old
     or v_unit.status is distinct from v_status
     or v_unit.warehouse_id is distinct from v_warehouse then
    raise exception 'Équipement modifié simultanément';
  end if;

  update public.equipment_units
  set condition = p_new_condition,
      status = case
        when p_new_condition = 'USED_DAMAGED' then 'DAMAGED'::public.equipment_status
        when v_status = 'DAMAGED' then 'IN_STOCK'::public.equipment_status
        else status
      end,
      notes = concat_ws(
        E'\n',
        notes,
        format('[%s] %s → %s : %s', current_date, v_old, p_new_condition, btrim(p_reason))
      )
  where id = p_equipment_unit_id;

  if p_new_condition = 'USED_DAMAGED' then
    v_movement_type := 'DAMAGE';
    v_prefix := 'DMG';
  elsif v_old = 'USED_DAMAGED' then
    v_movement_type := 'REPAIR';
    v_prefix := 'REP';
  else
    v_movement_type := 'ADJUSTMENT';
    v_prefix := 'AJ';
  end if;

  v_ref := public.generate_document_reference(v_prefix);

  insert into public.stock_movements (
    reference, movement_type, warehouse_id, reason, created_by
  ) values (
    v_ref, v_movement_type, v_warehouse, btrim(p_reason), v_uid
  )
  returning id into v_movement_id;

  insert into public.stock_movement_items (
    movement_id, article_id, equipment_unit_id, condition, quantity, notes
  ) values (
    v_movement_id, v_unit.article_id, p_equipment_unit_id, p_new_condition, 1,
    format('%s → %s', v_old, p_new_condition)
  );

  perform public.write_audit_log(
    'CHANGE_CONDITION',
    'equipment_units',
    p_equipment_unit_id,
    jsonb_build_object(
      'from', v_old,
      'to', p_new_condition,
      'reason', btrim(p_reason),
      'movement', v_ref,
      'actor', v_uid
    )
  );
end;
$$;

-- 11. Return stock into a depot
create or replace function public.return_stock(
  p_warehouse_id uuid,
  p_items jsonb,
  p_reason text,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := private.require_auth();
  v_movement_id uuid;
  v_ref text;
  v_item jsonb;
  v_article_id uuid;
  v_condition public.equipment_condition;
  v_qty numeric;
  v_tracking public.tracking_mode;
  v_ids uuid[];
  v_unit_id uuid;
  v_count integer;
  v_locked integer;
  v_updated integer;
begin
  perform private.assert_active_warehouse(p_warehouse_id);

  if not public.can_operate_warehouse(p_warehouse_id) then
    raise exception 'Permission refusée pour ce dépôt';
  end if;

  if p_reason is null or length(btrim(p_reason)) < 2 then
    raise exception 'Motif obligatoire';
  end if;

  perform private.require_items(p_items);

  v_ref := public.generate_document_reference('RT');

  insert into public.stock_movements (
    reference, movement_type, warehouse_id, reason, notes, created_by
  ) values (
    v_ref, 'RETURN', p_warehouse_id, btrim(p_reason), nullif(btrim(coalesce(p_notes, '')), ''), v_uid
  )
  returning id into v_movement_id;

  for v_item in
    select elem.value
    from jsonb_array_elements(p_items) as elem(value)
    order by elem.value ->> 'article_id', elem.value ->> 'condition'
  loop
    v_article_id := (v_item ->> 'article_id')::uuid;
    v_condition := private.parse_condition(coalesce(v_item ->> 'condition', 'USED_FUNCTIONAL'));
    v_qty := private.parse_quantity(v_item ->> 'quantity', false);
    v_ids := private.json_uuid_array(v_item -> 'equipment_unit_ids');

    select a.tracking_mode into v_tracking
    from public.articles a
    where a.id = v_article_id;

    if not found then
      raise exception 'Article introuvable';
    end if;

    perform private.apply_stock_delta(p_warehouse_id, v_article_id, v_condition, v_qty, 0);

    if v_tracking = 'SERIALIZED' then
      v_count := private.assert_whole(v_qty);

      if v_ids is null or cardinality(v_ids) <> v_count
         or (select count(distinct x) from unnest(v_ids) as x) <> v_count then
        raise exception 'Indiquez les équipements à retourner (equipment_unit_ids)';
      end if;

      v_locked := 0;
      for v_unit_id in
        select eu.id
        from public.equipment_units eu
        where eu.id = any (v_ids)
        order by eu.id
        for update
      loop
        v_locked := v_locked + 1;
      end loop;

      if v_locked <> v_count then
        raise exception 'Un ou plusieurs équipements sont introuvables';
      end if;

      update public.equipment_units eu
      set status = 'IN_STOCK',
          warehouse_id = p_warehouse_id,
          condition = v_condition
      where eu.id = any (v_ids)
        and eu.article_id = v_article_id
        and eu.status = 'ISSUED';

      get diagnostics v_updated = row_count;
      if v_updated <> v_count then
        raise exception 'Les équipements à retourner doivent être sortis et correspondre à l''article';
      end if;

      foreach v_unit_id in array v_ids loop
        insert into public.stock_movement_items (
          movement_id, article_id, equipment_unit_id, condition, quantity
        ) values (
          v_movement_id, v_article_id, v_unit_id, v_condition, 1
        );
      end loop;
    else
      if v_ids is not null then
        raise exception 'Un article suivi en quantité ne prend pas d''équipement individuel';
      end if;

      insert into public.stock_movement_items (
        movement_id, article_id, condition, quantity, notes
      ) values (
        v_movement_id, v_article_id, v_condition, v_qty, nullif(v_item ->> 'notes', '')
      );
    end if;
  end loop;

  perform public.write_audit_log(
    'RETURN_STOCK',
    'stock_movements',
    v_movement_id,
    jsonb_build_object('reference', v_ref, 'warehouse_id', p_warehouse_id, 'reason', btrim(p_reason))
  );

  return v_movement_id;
end;
$$;

comment on function public.receive_purchase(uuid, uuid, jsonb, text) is
  'Réceptionne un achat. items: [{article_id, condition, quantity, serial_numbers?, barcodes?}]';
comment on function public.issue_stock(uuid, jsonb, text, text) is
  'Sort du stock. USED_DAMAGED refusé. items: [{article_id, condition, quantity, equipment_unit_ids?}]';
comment on function public.create_transfer_request(uuid, uuid, jsonb, text) is
  'Crée un transfert brouillon. items: [{article_id, condition, quantity, notes?}]';
comment on function public.submit_transfer_request(uuid) is
  'Passe un brouillon en attente d''approbation et notifie les gestionnaires de stock.';
comment on function public.approve_transfer(uuid, jsonb) is
  'Approuve et réserve le stock source. items optionnel: [{transfer_item_id, quantity_approved}]';
comment on function public.reject_transfer(uuid, text) is
  'Rejette une demande en attente.';
comment on function public.dispatch_transfer(uuid, jsonb) is
  'Expédie: décrémente la source et passe les unités en transit.';
comment on function public.confirm_transfer_reception(uuid, jsonb) is
  'Réceptionne tout ou partie. items: [{transfer_item_id, quantity_received, quantity_damaged, notes?}]';
comment on function public.adjust_stock(uuid, uuid, public.equipment_condition, numeric, text) is
  'Fixe la quantité d''un article non sérialisé sans passer sous le réservé.';
comment on function public.change_equipment_condition(uuid, public.equipment_condition, text) is
  'Change l''état d''un équipement et déplace la quantité entre conditions.';
comment on function public.return_stock(uuid, jsonb, text, text) is
  'Retourne du stock. Sérialisé: equipment_unit_ids obligatoires.';

revoke all on all functions in schema private from public, anon, authenticated;

revoke all on function public.receive_purchase(uuid, uuid, jsonb, text) from public, anon;
revoke all on function public.issue_stock(uuid, jsonb, text, text) from public, anon;
revoke all on function public.create_transfer_request(uuid, uuid, jsonb, text) from public, anon;
revoke all on function public.submit_transfer_request(uuid) from public, anon;
revoke all on function public.approve_transfer(uuid, jsonb) from public, anon;
revoke all on function public.reject_transfer(uuid, text) from public, anon;
revoke all on function public.dispatch_transfer(uuid, jsonb) from public, anon;
revoke all on function public.confirm_transfer_reception(uuid, jsonb) from public, anon;
revoke all on function public.adjust_stock(uuid, uuid, public.equipment_condition, numeric, text) from public, anon;
revoke all on function public.change_equipment_condition(uuid, public.equipment_condition, text) from public, anon;
revoke all on function public.return_stock(uuid, jsonb, text, text) from public, anon;

grant execute on function public.receive_purchase(uuid, uuid, jsonb, text) to authenticated, service_role;
grant execute on function public.issue_stock(uuid, jsonb, text, text) to authenticated, service_role;
grant execute on function public.create_transfer_request(uuid, uuid, jsonb, text) to authenticated, service_role;
grant execute on function public.submit_transfer_request(uuid) to authenticated, service_role;
grant execute on function public.approve_transfer(uuid, jsonb) to authenticated, service_role;
grant execute on function public.reject_transfer(uuid, text) to authenticated, service_role;
grant execute on function public.dispatch_transfer(uuid, jsonb) to authenticated, service_role;
grant execute on function public.confirm_transfer_reception(uuid, jsonb) to authenticated, service_role;
grant execute on function public.adjust_stock(uuid, uuid, public.equipment_condition, numeric, text) to authenticated, service_role;
grant execute on function public.change_equipment_condition(uuid, public.equipment_condition, text) to authenticated, service_role;
grant execute on function public.return_stock(uuid, jsonb, text, text) to authenticated, service_role;
