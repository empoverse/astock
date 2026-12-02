import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import {
  ConditionBadge,
  TransferStatusBadge,
} from "@/components/shared/status-badge";
import { TransferWorkflow } from "@/components/inventory/transfer-workflow";
import { formatDateTime, formatQuantity } from "@/lib/format";
import type {
  EquipmentCondition,
  TransferItem,
  TransferStatus,
} from "@/types/database";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type PageParams = Promise<{ id: string }>;

export default async function TransfertDetailPage({
  params,
}: {
  params: PageParams;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: transfer, error } = await supabase
    .from("transfer_requests")
    .select(
      "*, source_warehouse:warehouses!transfer_requests_source_warehouse_id_fkey(code, name), destination_warehouse:warehouses!transfer_requests_destination_warehouse_id_fkey(code, name), transfer_items(*, articles(ref, designation, unit))",
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !transfer) notFound();

  const source = Array.isArray(transfer.source_warehouse)
    ? transfer.source_warehouse[0]
    : transfer.source_warehouse;
  const dest = Array.isArray(transfer.destination_warehouse)
    ? transfer.destination_warehouse[0]
    : transfer.destination_warehouse;
  const items = (transfer.transfer_items ?? []) as TransferItem[];

  return (
    <>
      <PageHeader
        title={`Transfert ${transfer.reference}`}
        description={`Créé le ${formatDateTime(transfer.created_at)}`}
        actions={
          <>
            <TransferWorkflow
              transferId={transfer.id}
              status={transfer.status as TransferStatus}
              items={items}
            />
            <Button variant="outline" asChild>
              <Link href="/transferts">Retour</Link>
            </Button>
          </>
        }
      />

      <dl className="mb-6 grid gap-4 rounded-xl border p-4 sm:grid-cols-2">
        <div>
          <dt className="text-xs text-muted-foreground">Statut</dt>
          <dd className="mt-1">
            <TransferStatusBadge status={transfer.status as TransferStatus} />
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Source</dt>
          <dd className="mt-1 text-sm font-medium">
            {source ? `${source.code} — ${source.name}` : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Destination</dt>
          <dd className="mt-1 text-sm font-medium">
            {dest ? `${dest.code} — ${dest.name}` : "—"}
          </dd>
        </div>
        {transfer.rejection_reason ? (
          <div className="sm:col-span-2">
            <dt className="text-xs text-muted-foreground">Motif de rejet</dt>
            <dd className="mt-1 text-sm text-destructive">
              {transfer.rejection_reason}
            </dd>
          </div>
        ) : null}
        {transfer.notes ? (
          <div className="sm:col-span-2">
            <dt className="text-xs text-muted-foreground">Notes</dt>
            <dd className="mt-1 text-sm">{transfer.notes}</dd>
          </div>
        ) : null}
      </dl>

      <div className="rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Article</TableHead>
              <TableHead>État</TableHead>
              <TableHead className="text-right">Demandée</TableHead>
              <TableHead className="text-right">Approuvée</TableHead>
              <TableHead className="text-right">Expédiée</TableHead>
              <TableHead className="text-right">Reçue</TableHead>
              <TableHead className="text-right">Endommagée</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => {
              const article = Array.isArray(item.articles)
                ? item.articles[0]
                : item.articles;
              return (
                <TableRow key={item.id}>
                  <TableCell>
                    <span className="font-medium">{article?.ref}</span>
                    <span className="block text-sm text-muted-foreground">
                      {article?.designation}
                    </span>
                  </TableCell>
                  <TableCell>
                    <ConditionBadge condition={item.condition as EquipmentCondition} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatQuantity(Number(item.quantity_requested), article?.unit)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatQuantity(Number(item.quantity_approved), article?.unit)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatQuantity(Number(item.quantity_dispatched), article?.unit)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatQuantity(Number(item.quantity_received), article?.unit)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatQuantity(Number(item.quantity_damaged), article?.unit)}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </>
  );
}