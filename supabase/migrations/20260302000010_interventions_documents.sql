-- Interventions, field staff directory, vehicles, Word templates, generated documents.
-- Replaces Excel → Word mail-merge: data lives in-app; Excel import remains optional.

create type public.intervention_priority as enum (
  'LOW',
  'NORMAL',
  'HIGH',
  'URGENT'
);

create type public.intervention_status as enum (
  'DRAFT',
  'PLANNED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED'
);

create type public.document_template_kind as enum (
  'MISSION_ORDER',
  'INTERVENTION_REPORT',
  'OTHER'
);

create type public.generated_document_status as enum (
  'DRAFT',
  'PENDING_APPROVAL',
  'APPROVED',
  'REJECTED'
);

-- Field staff (may or may not be app login users)
create table public.employees (
  id uuid primary key default gen_random_uuid(),
  matricule text not null unique,
  full_name text not null,
  job_title text,
  phone text,
  email text,
  agency_id uuid references public.agencies (id) on delete set null,
  profile_id uuid references public.profiles (id) on delete set null,
  is_active boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  plate_number text not null unique,
  label text not null,
  vehicle_type text,
  agency_id uuid references public.agencies (id) on delete set null,
  is_active boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.interventions (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  title text not null,
  intervention_date date not null default current_date,
  agency_id uuid references public.agencies (id) on delete set null,
  priority public.intervention_priority not null default 'NORMAL',
  status public.intervention_status not null default 'DRAFT',
  destination text,
  objective text,
  description text,
  notes text,
  supervisor_employee_id uuid references public.employees (id) on delete set null,
  vehicle_id uuid references public.vehicles (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.intervention_employees (
  id uuid primary key default gen_random_uuid(),
  intervention_id uuid not null references public.interventions (id) on delete cascade,
  employee_id uuid not null references public.employees (id) on delete cascade,
  role_label text,
  created_at timestamptz not null default now(),
  unique (intervention_id, employee_id)
);

create table public.document_templates (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  kind public.document_template_kind not null default 'MISSION_ORDER',
  description text,
  storage_path text not null,
  file_name text not null,
  placeholders jsonb not null default '[]'::jsonb,
  field_mapping jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.generated_documents (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  template_id uuid not null references public.document_templates (id) on delete restrict,
  intervention_id uuid references public.interventions (id) on delete set null,
  employee_id uuid references public.employees (id) on delete set null,
  title text not null,
  status public.generated_document_status not null default 'DRAFT',
  merge_payload jsonb not null default '{}'::jsonb,
  docx_storage_path text,
  pdf_storage_path text,
  approved_by uuid references public.profiles (id) on delete set null,
  approved_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_employees_agency on public.employees (agency_id);
create index idx_employees_active on public.employees (is_active);
create index idx_vehicles_agency on public.vehicles (agency_id);
create index idx_interventions_date on public.interventions (intervention_date desc);
create index idx_interventions_status on public.interventions (status);
create index idx_interventions_agency on public.interventions (agency_id);
create index idx_intervention_employees_intervention on public.intervention_employees (intervention_id);
create index idx_intervention_employees_employee on public.intervention_employees (employee_id);
create index idx_generated_documents_intervention on public.generated_documents (intervention_id);
create index idx_generated_documents_template on public.generated_documents (template_id);
create index idx_generated_documents_created on public.generated_documents (created_at desc);

create trigger trg_employees_updated_at
before update on public.employees
for each row execute function public.set_updated_at();

create trigger trg_vehicles_updated_at
before update on public.vehicles
for each row execute function public.set_updated_at();

create trigger trg_interventions_updated_at
before update on public.interventions
for each row execute function public.set_updated_at();

create trigger trg_document_templates_updated_at
before update on public.document_templates
for each row execute function public.set_updated_at();

create trigger trg_generated_documents_updated_at
before update on public.generated_documents
for each row execute function public.set_updated_at();

alter table public.employees enable row level security;
alter table public.vehicles enable row level security;
alter table public.interventions enable row level security;
alter table public.intervention_employees enable row level security;
alter table public.document_templates enable row level security;
alter table public.generated_documents enable row level security;

-- Authenticated users can read operational directories; managers/admin write.
create policy employees_select on public.employees
for select to authenticated using (true);

create policy employees_write on public.employees
for all to authenticated
using (public.is_admin() or public.has_role('STOCK_MANAGER') or public.has_role('AGENCY_MANAGER'))
with check (public.is_admin() or public.has_role('STOCK_MANAGER') or public.has_role('AGENCY_MANAGER'));

create policy vehicles_select on public.vehicles
for select to authenticated using (true);

create policy vehicles_write on public.vehicles
for all to authenticated
using (public.is_admin() or public.has_role('STOCK_MANAGER') or public.has_role('AGENCY_MANAGER'))
with check (public.is_admin() or public.has_role('STOCK_MANAGER') or public.has_role('AGENCY_MANAGER'));

create policy interventions_select on public.interventions
for select to authenticated using (true);

create policy interventions_insert on public.interventions
for insert to authenticated
with check (true);

create policy interventions_update on public.interventions
for update to authenticated
using (true)
with check (true);

create policy interventions_delete on public.interventions
for delete to authenticated
using (public.is_admin() or public.has_role('STOCK_MANAGER') or public.has_role('AGENCY_MANAGER'));

create policy intervention_employees_select on public.intervention_employees
for select to authenticated using (true);

create policy intervention_employees_write on public.intervention_employees
for all to authenticated
using (true)
with check (true);

create policy document_templates_select on public.document_templates
for select to authenticated using (true);

create policy document_templates_write on public.document_templates
for all to authenticated
using (public.is_admin() or public.has_role('STOCK_MANAGER') or public.has_role('AGENCY_MANAGER'))
with check (public.is_admin() or public.has_role('STOCK_MANAGER') or public.has_role('AGENCY_MANAGER'));

create policy generated_documents_select on public.generated_documents
for select to authenticated using (true);

create policy generated_documents_insert on public.generated_documents
for insert to authenticated
with check (true);

create policy generated_documents_update on public.generated_documents
for update to authenticated
using (true)
with check (true);

create policy generated_documents_delete on public.generated_documents
for delete to authenticated
using (public.is_admin() or public.has_role('STOCK_MANAGER') or public.has_role('AGENCY_MANAGER'));

-- Allow Word templates in documents bucket
update storage.buckets
set allowed_mime_types = array[
  'application/pdf',
  'image/jpeg',
  'image/png',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword'
]::text[]
where id = 'documents';
