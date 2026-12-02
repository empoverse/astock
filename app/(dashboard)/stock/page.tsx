import Link from "next/link";
import { ScanLine } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ConditionBadge } from "@/components/shared/status-badge";
import { StockFilters } from "@/components/inventory/stock-filters";
import { getInventoryFormOptions } from "@/lib/data/inventory-options";
import { formatQuantity } from "@/lib/format";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { EquipmentCondition } from "@/types/database";

type SearchParams = Promise<{
  warehouse_id?: string;
  condition?: string;
  article_id?: string;
}>;

export default async function StockPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const warehouseId =
    params.warehouse_id && params.warehouse_id !== "all"
      ? params.warehouse_id
      : undefined;
  const condition =
    params.condition && params.condition !== "all"
      ? (params.condition as EquipmentCondition)
      : undefined;
  const articleId =
    params.article_id && params.article_id !== "all"
      ? params.article_id
      : undefined;

  const supabase = await createClient();
  let query = supabase
    .from("stock_balances")
    .select(
      "id, quantity, reserved_quantity, condition, warehouse_id, article_id, articles(ref, designation, unit), warehouses(code, name)",
    )
    .order("updated_at", { ascending: false });

  if (warehouseId) query = query.eq("warehouse_id", warehouseId);
  if (condition) query = query.eq("condition", condition);
  if (articleId) query = query.eq("article_id", articleId);

  const [{ warehouses, articles }, { data: balances, error }] = await Promise.all([
    getInventoryFormOptions(),
    query,
  ]);

  const rows = balances ?? [];

  return (
    <>
    <PageHeader
      title="Gestion du stock"
      description="Soldes par dépôt, état et article. Réceptions, sorties et ajustements."
      actions={
        <>
          <Button variant="outline" asChild>
            <Link href="/scan">
              <ScanLine />
              Scanner
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/stock/reception">Réception</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/stock/sortie">Sortie</Link>
          </Button>
          <Button asChild>
            <Link href="/stock/ajustement">Ajustement</Link>
          </Button>
        </>
      }
    />

    <StockFilters
      warehouses={warehouses}
      articles={articles}
      warehouseId={warehouseId}
      condition={condition}
      articleId={articleId}
    />

    {error ? (
      <p className="text-sm text-destructive">
        Impossible de charger les soldes : {error.message}
      </p>
    ) : rows.length === 0 ? (
      <EmptyState
        title="Aucun solde"
        description="Ajustez les filtres ou enregistrez une réception."
        action={
          <Button asChild>
            <Link href="/stock/reception">Nouvelle réception</Link>
          </Button>
        }
      />
    ) : (
      <div className="rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Dépôt</TableHead>
              <TableHead>Article</TableHead>
              <TableHead>État</TableHead>
              <TableHead className="text-right">Quantité</TableHead>
              <TableHead className="text-right">Réservée</TableHead>
              <TableHead className="w-[120px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => {
              const article = Array.isArray(row.articles)
                ? row.articles[0]
                : row.articles;
              const warehouse = Array.isArray(row.warehouses)
                ? row.warehouses[0]
                : row.warehouses;
              const adjustHref = `/stock/ajustement?warehouse_id=${row.warehouse_id}&article_id=${row.article_id}&condition=${row.condition}`;
              return (
                <TableRow key={row.id}>
                  <TableCell>
                    <span className="font-medium">{warehouse?.code}</span>
                    <span className="block text-xs text-muted-foreground">
                      {warehouse?.name}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="font-medium">{article?.ref}</span>
                    <span className="block text-sm text-muted-foreground">
                      {article?.designation}
                    </span>
                  </TableCell>
                  <TableCell>
                    <ConditionBadge condition={row.condition} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatQuantity(Number(row.quantity), article?.unit)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">
                    {formatQuantity(Number(row.reserved_quantity), article?.unit)}
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={adjustHref}>Ajuster</Link>
                    </Button>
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