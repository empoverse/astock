import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { MovementTypeBadge } from "@/components/shared/status-badge";
import { formatDateTime } from "@/lib/format";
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
        description="Réceptions, sorties, transferts et ajustements enregistrés."
      />

      {error ? (
        <p className="text-sm text-destructive">{error.message}</p>
      ) : rows.length === 0 ? (
        <EmptyState
          title="Aucun mouvement"
          description="Les opérations de stock apparaîtront ici."
        />
      ) : (
        <div className="rounded-xl border">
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
                      <MovementTypeBadge type={row.movement_type as MovementType} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDateTime(row.movement_date)}
                    </TableCell>
                    <TableCell>
                      {warehouse ? `${warehouse.code} — ${warehouse.name}` : "—"}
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
      )}
    </>
  );
}