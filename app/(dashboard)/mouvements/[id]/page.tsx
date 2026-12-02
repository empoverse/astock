import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import {
  ConditionBadge,
  MovementTypeBadge,
} from "@/components/shared/status-badge";
import { formatDateTime, formatQuantity } from "@/lib/format";
import type {
  EquipmentCondition,
  MovementType,
  StockMovementItem,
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

export default async function MouvementDetailPage({
  params,
}: {
  params: PageParams;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: movement, error } = await supabase
    .from("stock_movements")
    .select(
      `*,
       warehouses!stock_movements_warehouse_id_fkey(code, name),
       destination_warehouse:warehouses!stock_movements_destination_warehouse_id_fkey(code, name),
       stock_movement_items(id, quantity, condition, notes, articles(ref, designation, unit))`,
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !movement) notFound();

  const warehouse = Array.isArray(movement.warehouses)
    ? movement.warehouses[0]
    : movement.warehouses;

  const destinationRaw = (
    movement as {
      destination_warehouse?:
        | { code: string; name: string }
        | { code: string; name: string }[]
        | null;
    }
  ).destination_warehouse;
  const destination = Array.isArray(destinationRaw)
    ? destinationRaw[0] ?? null
    : destinationRaw ?? null;
  const items = (movement.stock_movement_items ?? []) as StockMovementItem[];

  return (
    <>
      <PageHeader
        title={`Mouvement ${movement.reference}`}
        description={formatDateTime(movement.movement_date)}
        actions={
          <Button variant="outline" asChild>
            <Link href="/mouvements">Retour</Link>
          </Button>
        }
      />

      <dl className="mb-6 grid gap-4 rounded-xl border p-4 sm:grid-cols-2">
        <div>
          <dt className="text-xs text-muted-foreground">Type</dt>
          <dd className="mt-1">
            <MovementTypeBadge type={movement.movement_type as MovementType} />
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Dépôt</dt>
          <dd className="mt-1 text-sm font-medium">
            {warehouse ? `${warehouse.code} — ${warehouse.name}` : "—"}
          </dd>
        </div>
        {destination ? (
          <div>
            <dt className="text-xs text-muted-foreground">Dépôt destination</dt>
            <dd className="mt-1 text-sm">
              {destination.code} — {destination.name}
            </dd>
          </div>
        ) : null}
        <div>
          <dt className="text-xs text-muted-foreground">Motif</dt>
          <dd className="mt-1 text-sm">{movement.reason ?? "—"}</dd>
        </div>
        {movement.notes ? (
          <div className="sm:col-span-2">
            <dt className="text-xs text-muted-foreground">Notes</dt>
            <dd className="mt-1 text-sm">{movement.notes}</dd>
          </div>
        ) : null}
      </dl>

      <div className="rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Article</TableHead>
              <TableHead>État</TableHead>
              <TableHead className="text-right">Quantité</TableHead>
              <TableHead>Notes</TableHead>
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
                    {formatQuantity(Number(item.quantity), article?.unit)}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {item.notes ?? "—"}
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