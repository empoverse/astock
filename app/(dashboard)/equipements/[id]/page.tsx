import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { ChangeConditionForm } from "@/components/inventory/change-condition-form";
import {
  ConditionBadge,
  EquipmentStatusBadge,
} from "@/components/shared/status-badge";
import { formatDate, formatDateTime } from "@/lib/format";
import type { EquipmentCondition, EquipmentStatus } from "@/types/database";
import { Button } from "@/components/ui/button";

type PageParams = Promise<{ id: string }>;

export default async function EquipementDetailPage({
  params,
}: {
  params: PageParams;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: unit, error } = await supabase
    .from("equipment_units")
    .select(
      "*, articles(ref, designation, unit), warehouses(code, name)",
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !unit) notFound();

  const article = Array.isArray(unit.articles) ? unit.articles[0] : unit.articles;
  const warehouse = Array.isArray(unit.warehouses)
    ? unit.warehouses[0]
    : unit.warehouses;

  return (
    <>
      <PageHeader
        title={unit.serial_number}
        description={article ? `${article.ref} — ${article.designation}` : undefined}
        actions={
          <Button variant="outline" asChild>
            <Link href="/equipements">Retour</Link>
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <dl className="grid gap-4 rounded-xl border p-4">
          <div>
            <dt className="text-xs text-muted-foreground">Code-barres</dt>
            <dd className="mt-1 font-mono text-sm">{unit.barcode ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">État</dt>
            <dd className="mt-1">
              <ConditionBadge condition={unit.condition as EquipmentCondition} />
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Statut</dt>
            <dd className="mt-1">
              <EquipmentStatusBadge status={unit.status as EquipmentStatus} />
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Dépôt</dt>
            <dd className="mt-1 text-sm">
              {warehouse ? `${warehouse.code} — ${warehouse.name}` : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Acquisition</dt>
            <dd className="mt-1 text-sm">{formatDate(unit.acquisition_date)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Dernière mise à jour</dt>
            <dd className="mt-1 text-sm">{formatDateTime(unit.updated_at)}</dd>
          </div>
          {unit.notes ? (
            <div>
              <dt className="text-xs text-muted-foreground">Notes</dt>
              <dd className="mt-1 text-sm">{unit.notes}</dd>
            </div>
          ) : null}
        </dl>

        <ChangeConditionForm
          equipmentUnitId={unit.id}
          currentCondition={unit.condition as EquipmentCondition}
        />
      </div>
    </>
  );
}