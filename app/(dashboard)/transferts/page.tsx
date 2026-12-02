import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { TransferStatusBadge } from "@/components/shared/status-badge";
import { formatDateTime } from "@/lib/format";
import type { TransferStatus } from "@/types/database";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function TransfertsPage() {
  const supabase = await createClient();
  const { data: transfers, error } = await supabase
    .from("transfer_requests")
    .select(
      "id, reference, status, created_at, source_warehouse:warehouses!transfer_requests_source_warehouse_id_fkey(code, name), destination_warehouse:warehouses!transfer_requests_destination_warehouse_id_fkey(code, name)",
    )
    .order("created_at", { ascending: false })
    .limit(200);

  const rows = transfers ?? [];

  return (
    <>
      <PageHeader
        title="Transferts inter-dépôts"
        description="Demandes, approbations et réceptions entre dépôts."
        actions={
          <Button asChild>
            <Link href="/transferts/nouveau">Nouveau transfert</Link>
          </Button>
        }
      />

      {error ? (
        <p className="text-sm text-destructive">{error.message}</p>
      ) : rows.length === 0 ? (
        <EmptyState
          title="Aucun transfert"
          description="Créez une demande pour déplacer du stock."
          action={
            <Button asChild>
              <Link href="/transferts/nouveau">Nouveau transfert</Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {rows.map((row) => {
              const source = Array.isArray(row.source_warehouse)
                ? row.source_warehouse[0]
                : row.source_warehouse;
              const dest = Array.isArray(row.destination_warehouse)
                ? row.destination_warehouse[0]
                : row.destination_warehouse;
              return (
                <Link
                  key={row.id}
                  href={`/transferts/${row.id}`}
                  className="block rounded-xl border bg-card p-4 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-semibold text-primary">{row.reference}</p>
                    <TransferStatusBadge status={row.status as TransferStatus} />
                  </div>
                  <p className="mt-3 text-sm">
                    {source?.code ?? "—"} → {dest?.code ?? "—"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatDateTime(row.created_at)}
                  </p>
                </Link>
              );
            })}
          </div>

          <div className="hidden rounded-xl border md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Référence</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Destination</TableHead>
                  <TableHead>Créé le</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const source = Array.isArray(row.source_warehouse)
                    ? row.source_warehouse[0]
                    : row.source_warehouse;
                  const dest = Array.isArray(row.destination_warehouse)
                    ? row.destination_warehouse[0]
                    : row.destination_warehouse;
                  return (
                    <TableRow key={row.id}>
                      <TableCell>
                        <Link
                          href={`/transferts/${row.id}`}
                          className="font-medium text-primary hover:underline"
                        >
                          {row.reference}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <TransferStatusBadge
                          status={row.status as TransferStatus}
                        />
                      </TableCell>
                      <TableCell className="text-sm">
                        {source ? `${source.code}` : "—"}
                      </TableCell>
                      <TableCell className="text-sm">
                        {dest ? `${dest.code}` : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {formatDateTime(row.created_at)}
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