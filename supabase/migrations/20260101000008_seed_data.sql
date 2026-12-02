-- French reference data for SRM-TTA: primary depot, three agencies, catalog.

insert into public.warehouses (code, name, warehouse_type, address)
values (
  'DEP-PRINCIPAL',
  'Stock Principal',
  'PRIMARY',
  'Dépôt central SRM-TTA, Tanger'
);

insert into public.agencies (code, name, city, address, phone) values
  ('AGT-TNG', 'Agence Tanger', 'Tanger', 'Agence SRM-TTA, Tanger', '+212539000001'),
  ('AGT-TET', 'Agence Tétouan', 'Tétouan', 'Agence SRM-TTA, Tétouan', '+212539000002'),
  ('AGT-HOC', 'Agence Al Hoceïma', 'Al Hoceïma', 'Agence SRM-TTA, Al Hoceïma', '+212539000003');

insert into public.warehouses (agency_id, code, name, warehouse_type, address)
select a.id, 'DEP-TNG', 'Dépôt Tanger', 'AGENCY'::public.warehouse_type, a.address
from public.agencies a
where a.code = 'AGT-TNG'
union all
select a.id, 'DEP-TET', 'Dépôt Tétouan', 'AGENCY'::public.warehouse_type, a.address
from public.agencies a
where a.code = 'AGT-TET'
union all
select a.id, 'DEP-HOC', 'Dépôt Al Hoceïma', 'AGENCY'::public.warehouse_type, a.address
from public.agencies a
where a.code = 'AGT-HOC';

insert into public.categories (code, name, description, sort_order) values
  ('CPT', 'Compteurs électriques', 'Compteurs et dispositifs de comptage', 1),
  ('MEL', 'Matériel électrique', 'Appareillage et accessoires électriques', 2),
  ('EQT', 'Équipements techniques', 'Machines, mesures, outillage et protection', 3),
  ('CON', 'Consommables', 'Consommables et petites fournitures', 4);

insert into public.subcategories (category_id, code, name, sort_order)
select c.id, x.code, x.name, x.sort_order
from public.categories c
join (
  values
    ('CPT', 'CPT-MONO', 'Compteurs monophasés', 1),
    ('CPT', 'CPT-TRI', 'Compteurs triphasés', 2),
    ('CPT', 'CPT-2F', 'Compteurs 2 fils', 3),
    ('CPT', 'CPT-4F', 'Compteurs 4 fils', 4),
    ('CPT', 'CPT-AUT', 'Autres compteurs', 5),
    ('MEL', 'MEL-DISJ', 'Disjoncteurs', 1),
    ('MEL', 'MEL-FUS', 'Fusibles', 2),
    ('MEL', 'MEL-CAB', 'Câbles électriques', 3),
    ('MEL', 'MEL-CONN', 'Connecteurs', 4),
    ('MEL', 'MEL-BOR', 'Borniers', 5),
    ('MEL', 'MEL-ACC', 'Accessoires électriques', 6),
    ('MEL', 'MEL-AUT', 'Autres matériels électriques', 7),
    ('EQT', 'EQT-MAC', 'Machines', 1),
    ('EQT', 'EQT-MES', 'Appareils de mesure', 2),
    ('EQT', 'EQT-OUT', 'Outillage', 3),
    ('EQT', 'EQT-INT', 'Matériel d''intervention', 4),
    ('EQT', 'EQT-PROT', 'Équipements de protection', 5),
    ('CON', 'CON-A4', 'Papier A4', 1),
    ('CON', 'CON-ACC', 'Accessoires', 2),
    ('CON', 'CON-TEC', 'Consommables techniques', 3),
    ('CON', 'CON-AUT', 'Autres consommables', 4)
) as x(cat_code, code, name, sort_order)
  on c.code = x.cat_code;

insert into public.article_attribute_definitions (
  category_id, key, label, data_type, options, is_required, sort_order
)
select c.id, a.key, a.label, a.data_type, a.options::jsonb, a.is_required, a.sort_order
from public.categories c
join (
  values
    ('CPT', 'type_fils', 'Type de fils', 'select', '["2 fils","4 fils"]', true, 1),
    ('CPT', 'phase', 'Phase', 'select', '["Monophasé","Triphasé"]', true, 2),
    ('CPT', 'manufacturing_date', 'Date de fabrication', 'date', null::text, false, 3)
) as a(cat_code, key, label, data_type, options, is_required, sort_order)
  on c.code = a.cat_code;

insert into public.suppliers (code, name, contact_name, phone, address, is_active, notes)
values (
  'FRN-001',
  'Fournisseur général électrique',
  'Service commercial',
  '+212500000000',
  'Tanger',
  true,
  'Fournisseur exemple pour les réceptions d''achat.'
);
