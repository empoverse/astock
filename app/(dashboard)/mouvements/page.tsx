import Link from "next/link";
import { ArrowDownToLine, ArrowUpFromLine } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { MovementsScanAction } from "@/components/barcode/page-scan-actions";
import { MovementTypeBadge } from "@/components/shared/status-badge";
import { formatDateTime } from "@/lib/format";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { MovementType } from "@/types/database";

export default async function MouvementsPage() {
  const supabase = await createClient();
  const { data: movements, error } = await supabase
    .from("stock_movements")
    .select(
      "id, reference, movement_type, movement_date, reason, warehouses!stock_movements_warehouse_id_fkey(code, name)",
    )
    .order("movement_date", { ascending: false })
    .limit(200);

  const rows = movements ?? [];

  return (
    <>
      <PageHeader
        title="Historique des mouvements"
        description="Consultation seule. Pour créer une opération, utilisez Entrée ou Sortie."
        actions={
          <>
            <MovementsScanAction />
            <Button asChild>
              <Link href="/stock/reception">
                <ArrowDownToLine />
                Entrée
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/stock/sortie">
                <ArrowUpFromLine />
                Sortie
              </Link>
            </Button>
          </>
        }
      />

      {error ? (
        <p className="text-sm text-destructive">{error.message}</p>
      ) : rows.length === 0 ? (
        <EmptyState
          title="Aucun mouvement"
          description="Créez une entrée ou une sortie depuis Gestion du stock — elles apparaîtront ici."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button asChild>
                <Link href="/stock/reception">Nouvelle entrée</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/stock/sortie">Nouvelle sortie</Link>
              </Button>
            </div>
          }
        />
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {rows.map((row) => {
              const warehouse = Array.isArray(row.warehouses)
                ? row.warehouses[0]
                : row.warehouses;
              return (
                <Link
                  key={row.id}
                  href={`/mouvements/${row.id}`}
                  className="block rounded-xl border bg-card p-4 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-primary">{row.reference}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {formatDateTime(row.movement_date)}
                      </p>
                    </div>
                    <MovementTypeBadge
                      type={row.movement_type as MovementType}
                    />
                  </div>
                  <p className="mt-3 text-sm">
                    {warehouse
                      ? `${warehouse.code} — ${warehouse.name}`
                      : "—"}
                  </p>
                  {row.reason ? (
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                      {row.reason}
                    </p>
                  ) : null}
                </Link>
              );
            })}
          </div>

          <div className="hidden rounded-xl border md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Référence</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Dépôt</TableHead>
                  <TableHead>Motif</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const warehouse = Array.isArray(row.warehouses)
                    ? row.warehouses[0]
                    : row.warehouses;
                  return (
                    <TableRow key={row.id} className="cursor-pointer">
                      <TableCell>
                        <Link
                          href={`/mouvements/${row.id}`}
                          className="font-medium text-primary hover:underline"
                        >
                          {row.reference}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <MovementTypeBadge
                          type={row.movement_type as MovementType}
                        />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {formatDateTime(row.movement_date)}
                      </TableCell>
                      <TableCell>
                        {warehouse
                          ? `${warehouse.code} — ${warehouse.name}`
                          : "—"}
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate text-muted-foreground">
                        {row.reason ?? "—"}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </>
  );
}