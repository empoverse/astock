import Link from "next/link";
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  ClipboardList,
  ScanLine,
  SlidersHorizontal,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ConditionBadge } from "@/components/shared/status-badge";
import { StockFilters } from "@/components/inventory/stock-filters";
import { StockRowActions } from "@/components/inventory/stock-row-actions";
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
      "id, quantity, reserved_quantity, condition, warehouse_id, article_id, articles(ref, designation, unit, barcode), warehouses(code, name)",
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
      description="Soldes par dépôt. Enregistrez une entrée (réception) ou une sortie, ou ajustez un solde."
      actions={
        <>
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
          <Button variant="outline" asChild>
            <Link href="/transferts/nouveau">
              <ArrowLeftRight />
              Transfert
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/stock/ajustement">
              <SlidersHorizontal />
              Ajustement
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/inventaires">
              <ClipboardList />
              Inventaire
            </Link>
          </Button>
          <Button variant="secondary" asChild>
            <Link href="/scan">
              <ScanLine />
              Scanner
            </Link>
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
        description="Enregistrez une entrée de stock pour créer le premier solde."
        action={
          <Button asChild>
            <Link href="/stock/reception">Nouvelle entrée</Link>
          </Button>
        }
      />
    ) : (
      <>
        <div className="space-y-3 md:hidden">
          {rows.map((row) => {
            const article = Array.isArray(row.articles)
              ? row.articles[0]
              : row.articles;
            const warehouse = Array.isArray(row.warehouses)
              ? row.warehouses[0]
              : row.warehouses;
            return (
              <div
                key={row.id}
                className="rounded-xl border bg-card p-4 shadow-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{article?.designation}</p>
                    <p className="text-sm text-muted-foreground">
                      {article?.ref}
                      {(article as { barcode?: string | null } | null)?.barcode
                        ? ` · ${(article as { barcode?: string | null }).barcode}`
                        : ""}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {warehouse?.code} — {warehouse?.name}
                    </p>
                  </div>
                  <ConditionBadge condition={row.condition} />
                </div>
                <div className="mt-3 flex items-end justify-between gap-3 border-t pt-3">
                  <div>
                    <p className="text-xs text-muted-foreground">Quantité</p>
                    <p className="text-lg font-semibold tabular-nums">
                      {formatQuantity(Number(row.quantity), article?.unit)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Réservée{" "}
                      {formatQuantity(
                        Number(row.reserved_quantity),
                        article?.unit,
                      )}
                    </p>
                  </div>
                  <StockRowActions
                    warehouseId={row.warehouse_id}
                    articleId={row.article_id}
                    condition={row.condition}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="hidden rounded-xl border md:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Dépôt</TableHead>
                <TableHead>Article</TableHead>
                <TableHead>État</TableHead>
                <TableHead className="text-right">Quantité</TableHead>
                <TableHead className="text-right">Réservée</TableHead>
                <TableHead className="w-[220px] text-right">
                  Transactions
                </TableHead>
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
                      {formatQuantity(
                        Number(row.reserved_quantity),
                        article?.unit,
                      )}
                    </TableCell>
                    <TableCell>
                      <StockRowActions
                        warehouseId={row.warehouse_id}
                        articleId={row.article_id}
                        condition={row.condition}
                      />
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