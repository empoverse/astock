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
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { InterventionPriority, InterventionStatus } from "@/types/database";

export const metadata = { title: "Planning interventions" };

export default async function PlanningPage() {
  const supabase = await createClient();
  const today = new Date();
  const start = new Date(today);
  start.setDate(today.getDate() - 7);
  const end = new Date(today);
  end.setDate(today.getDate() + 21);

  const { data: rows } = await supabase
    .from("interventions")
    .select("id, reference, title, intervention_date, status, priority")
    .gte("intervention_date", start.toISOString().slice(0, 10))
    .lte("intervention_date", end.toISOString().slice(0, 10))
    .order("intervention_date", { ascending: true })
    .limit(100);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Planning"
        description="Interventions sur les 4 prochaines semaines (module Interventions uniquement)."
        actions={
          <Button asChild>
            <Link href="/interventions/nouveau">
              <Plus />
              Planifier
            </Link>
          </Button>
        }
      />

      {!rows || rows.length === 0 ? (
        <EmptyState
          title="Aucune intervention planifiée"
          description="Créez une intervention pour la voir apparaître sur le planning."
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
                className="flex flex-col gap-1 px-3 py-3 touch-manipulation active:bg-muted/40 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(row.intervention_date)}
                  </p>
                  <p className="font-medium">{row.title}</p>
                  <p className="font-mono text-xs text-muted-foreground">
                    {row.reference}
                  </p>
                </div>
                <div className="flex gap-2">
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
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
