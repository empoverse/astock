import {
  INTERVENTION_PRIORITY_LABELS,
  INTERVENTION_STATUS_LABELS,
  ORG_NAME,
  ORG_SHORT,
} from "@/lib/constants";
import type { Employee, Intervention, Vehicle } from "@/types/database";

type AgencyLite = {
  code?: string | null;
  name?: string | null;
  city?: string | null;
} | null;

export type MergeContext = {
  intervention: Intervention & {
    agencies?: AgencyLite;
    vehicles?: Vehicle | null;
  };
  employee: Employee;
  supervisor?: Employee | null;
  team: Employee[];
  documentReference: string;
  generatedAt?: Date;
};

function unwrapAgency(value: AgencyLite | AgencyLite[] | undefined): AgencyLite {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export function buildMergePayload(ctx: MergeContext): Record<string, string> {
  const agency = unwrapAgency(ctx.intervention.agencies);
  const vehicle = ctx.intervention.vehicles ?? null;
  const date = ctx.generatedAt ?? new Date();
  const interventionDate = ctx.intervention.intervention_date
    ? new Intl.DateTimeFormat("fr-FR").format(
        new Date(ctx.intervention.intervention_date),
      )
    : "";

  return {
    reference_document: ctx.documentReference,
    date_generation: new Intl.DateTimeFormat("fr-FR").format(date),
    intervention_reference: ctx.intervention.reference,
    intervention_title: ctx.intervention.title,
    intervention_date: interventionDate,
    intervention_priority:
      INTERVENTION_PRIORITY_LABELS[ctx.intervention.priority] ??
      ctx.intervention.priority,
    intervention_status:
      INTERVENTION_STATUS_LABELS[ctx.intervention.status] ??
      ctx.intervention.status,
    destination: ctx.intervention.destination ?? "",
    objective: ctx.intervention.objective ?? "",
    description: ctx.intervention.description ?? "",
    notes: ctx.intervention.notes ?? "",
    agency_code: agency?.code ?? "",
    agency_name: agency?.name ?? "",
    agency_city: agency?.city ?? "",
    employee_matricule: ctx.employee.matricule,
    employee_full_name: ctx.employee.full_name,
    employee_job_title: ctx.employee.job_title ?? "",
    employee_phone: ctx.employee.phone ?? "",
    employee_email: ctx.employee.email ?? "",
    supervisor_full_name: ctx.supervisor?.full_name ?? "",
    supervisor_matricule: ctx.supervisor?.matricule ?? "",
    team_names: ctx.team.map((e) => e.full_name).join(", "),
    team_matricules: ctx.team.map((e) => e.matricule).join(", "),
    vehicle_plate: vehicle?.plate_number ?? "",
    vehicle_label: vehicle?.label ?? "",
    org_name: ORG_NAME,
    org_short: ORG_SHORT,
  };
}

/** Apply template field_mapping: templatePlaceholder → catalog key. */
export function applyFieldMapping(
  payload: Record<string, string>,
  mapping: Record<string, string>,
): Record<string, string> {
  if (!mapping || Object.keys(mapping).length === 0) return payload;
  const out: Record<string, string> = { ...payload };
  for (const [placeholder, catalogKey] of Object.entries(mapping)) {
    if (catalogKey in payload) {
      out[placeholder] = payload[catalogKey] ?? "";
    }
  }
  return out;
}
