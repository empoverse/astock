import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { GenerateOrdersButton } from "@/components/interventions/generate-orders-button";
import { InterventionStatusUpdater } from "@/components/interventions/status-updater";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  GENERATED_DOCUMENT_STATUS_LABELS,
  INTERVENTION_PRIORITY_LABELS,
} from "@/lib/constants";
import { formatDate, formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type {
  DocumentTemplate,
  Employee,
  InterventionPriority,
  InterventionStatus,
} from "@/types/database";

export const metadata = { title: "Intervention" };

function unwrap<T>(value: T | T[] | null | undefined): T | null {
  if (value == null) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export default async function InterventionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: row }, { data: templates }, { data: docs }] = await Promise.all([
    supabase
      .from("interventions")
      .select(
        "*, agencies(code, name, city), vehicles(*), intervention_employees(id, employee_id, employees(*))",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("document_templates")
      .select("*")
      .eq("is_active", true)
      .order("name"),
    supabase
      .from("generated_documents")
      .select("id, reference, title, status, created_at, employees(full_name)")
      .eq("intervention_id", id)
      .order("created_at", { ascending: false }),
  ]);

  if (!row) notFound();

  const agency = unwrap(row.agencies);
  const vehicle = unwrap(row.vehicles);
  const team = (row.intervention_employees ?? [])
    .map((link: { employees?: Employee | Employee[] | null }) =>
      unwrap(link.employees),
    )
    .filter(Boolean) as Employee[];

  let supervisor: Employee | null = null;
  if (row.supervisor_employee_id) {
    const { data } = await supabase
      .from("employees")
      .select("*")
      .eq("id", row.supervisor_employee_id)
      .maybeSingle();
    supervisor = data as Employee | null;
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={row.title}
        description={`${row.reference} · ${formatDate(row.intervention_date)}`}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/interventions">Liste</Link>
            </Button>
            <GenerateOrdersButton
              interventionId={row.id}
              templates={(templates ?? []) as DocumentTemplate[]}
              employeeCount={team.length}
            />
          </>
        }
      />

      <section className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2">
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Statut</p>
          <InterventionStatusUpdater
            id={row.id}
            status={row.status as InterventionStatus}
          />
        </div>
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Priorité</p>
          <Badge>
            {
              INTERVENTION_PRIORITY_LABELS[
                row.priority as InterventionPriority
              ]
            }
          </Badge>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Destination</p>
          <p className="text-sm font-medium">{row.destination || "—"}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Agence</p>
          <p className="text-sm font-medium">
            {agency ? `${agency.code} — ${agency.name}` : "—"}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Responsable</p>
          <p className="text-sm font-medium">
            {supervisor?.full_name ?? "—"}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Véhicule</p>
          <p className="text-sm font-medium">
            {vehicle
              ? `${vehicle.label} (${vehicle.plate_number})`
              : "—"}
          </p>
        </div>
        <div className="sm:col-span-2">
          <p className="text-xs text-muted-foreground">Objectif</p>
          <p className="whitespace-pre-wrap text-sm">{row.objective || "—"}</p>
        </div>
        <div className="sm:col-span-2">
          <p className="text-xs text-muted-foreground">Description</p>
          <p className="whitespace-pre-wrap text-sm">
            {row.description || "—"}
          </p>
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">Équipe ({team.length})</h3>
        <ul className="divide-y rounded-xl border">
          {team.map((e) => (
            <li key={e.id} className="px-3 py-2.5 text-sm">
              <span className="font-medium">{e.full_name}</span>
              <span className="text-muted-foreground">
                {" "}
                · {e.matricule}
                {e.job_title ? ` · ${e.job_title}` : ""}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">Documents générés</h3>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/documents">Tous les documents</Link>
          </Button>
        </div>
        {!docs || docs.length === 0 ? (
          <p className="rounded-xl border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
            Aucun ordre généré. Utilisez « Générer ordres de mission ».
          </p>
        ) : (
          <ul className="divide-y rounded-xl border">
            {docs.map((doc) => {
              const emp = unwrap(doc.employees);
              return (
                <li key={doc.id} className="px-3 py-2.5 text-sm">
                  <p className="font-medium">{doc.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {doc.reference}
                    {emp?.full_name ? ` · ${emp.full_name}` : ""} ·{" "}
                    {(GENERATED_DOCUMENT_STATUS_LABELS as Record<string, string>)[
                      doc.status
                    ] ?? doc.status}{" "}
                    · {formatDateTime(doc.created_at)}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
