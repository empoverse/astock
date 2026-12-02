import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  INTERVENTION_PRIORITY_LABELS,
  INTERVENTION_STATUS_LABELS,
} from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/format";
import type { InterventionPriority, InterventionStatus } from "@/types/database";

export const metadata = { title: "Interventions" };

function unwrapName(
  value: { name?: string; code?: string } | { name?: string; code?: string }[] | null,
) {
  if (!value) return null;
  const row = Array.isArray(value) ? value[0] : value;
  if (!row) return null;
  return row.code ? `${row.code} — ${row.name}` : row.name;
}

export default async function InterventionsPage() {
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("interventions")
    .select("*, agencies(code, name)")
    .order("intervention_date", { ascending: false })
    .limit(100);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Interventions"
        description="Module Interventions — missions terrain, distinct de la gestion du stock."
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/planning">Planning</Link>
            </Button>
            <Button asChild>
              <Link href="/interventions/nouveau">
                <Plus />
                Nouvelle intervention
              </Link>
            </Button>
          </>
        }
      />

      {!rows || rows.length === 0 ? (
        <EmptyState
          title="Aucune intervention"
          description="Créez une intervention en 5 étapes, puis générez les ordres de mission Word/PDF."
          action={
            <Button asChild>
              <Link href="/interventions/nouveau">Créer</Link>
            </Button>
          }
        />
      ) : (
        <ul className="divide-y rounded-xl border">
          {rows.map((row) => (
            <li key={row.id}>
              <Link
                href={`/interventions/${row.id}`}
                className="flex flex-col gap-2 px-3 py-3 touch-manipulation active:bg-muted/40 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-muted-foreground">
                      {row.reference}
                    </span>
                    <Badge variant="secondary">
                      {
                        INTERVENTION_STATUS_LABELS[
                          row.status as InterventionStatus
                        ]
                      }
                    </Badge>
                    <Badge variant="outline">
                      {
                        INTERVENTION_PRIORITY_LABELS[
                          row.priority as InterventionPriority
                        ]
                      }
                    </Badge>
                  </div>
                  <p className="truncate font-medium">{row.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(row.intervention_date)}
                    {row.destination ? ` · ${row.destination}` : ""}
                    {unwrapName(row.agencies)
                      ? ` · ${unwrapName(row.agencies)}`
                      : ""}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
