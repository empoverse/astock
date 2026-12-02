-- RLS: allow intervention / document module roles without granting stock write.

drop policy if exists employees_write on public.employees;
create policy employees_write on public.employees
for all to authenticated
using (
  public.is_admin()
  or public.has_role('AGENCY_MANAGER')
  or public.has_role('INTERVENTION_MANAGER')
)
with check (
  public.is_admin()
  or public.has_role('AGENCY_MANAGER')
  or public.has_role('INTERVENTION_MANAGER')
);

drop policy if exists vehicles_write on public.vehicles;
create policy vehicles_write on public.vehicles
for all to authenticated
using (
  public.is_admin()
  or public.has_role('AGENCY_MANAGER')
  or public.has_role('INTERVENTION_MANAGER')
)
with check (
  public.is_admin()
  or public.has_role('AGENCY_MANAGER')
  or public.has_role('INTERVENTION_MANAGER')
);

drop policy if exists interventions_delete on public.interventions;
create policy interventions_delete on public.interventions
for delete to authenticated
using (
  public.is_admin()
  or public.has_role('AGENCY_MANAGER')
  or public.has_role('INTERVENTION_MANAGER')
);

drop policy if exists document_templates_write on public.document_templates;
create policy document_templates_write on public.document_templates
for all to authenticated
using (
  public.is_admin()
  or public.has_role('AGENCY_MANAGER')
  or public.has_role('INTERVENTION_MANAGER')
  or public.has_role('DOCUMENT_MANAGER')
)
with check (
  public.is_admin()
  or public.has_role('AGENCY_MANAGER')
  or public.has_role('INTERVENTION_MANAGER')
  or public.has_role('DOCUMENT_MANAGER')
);

drop policy if exists generated_documents_delete on public.generated_documents;
create policy generated_documents_delete on public.generated_documents
for delete to authenticated
using (
  public.is_admin()
  or public.has_role('AGENCY_MANAGER')
  or public.has_role('INTERVENTION_MANAGER')
  or public.has_role('DOCUMENT_MANAGER')
);
