import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { IssueStockForm } from "@/components/inventory/issue-stock-form";
import { getInventoryFormOptions } from "@/lib/data/inventory-options";
import { Button } from "@/components/ui/button";
import type { EquipmentCondition } from "@/types/database";

export default async function SortiePage({
  searchParams,
}: {
  searchParams: Promise<{
    warehouse_id?: string;
    article_id?: string;
    condition?: string;
  }>;
}) {
  const params = await searchParams;
  const { warehouses, articles } = await getInventoryFormOptions();

  const defaults = {
    warehouseId: params.warehouse_id,
    articleId: params.article_id,
    condition:
      params.condition === "USED_FUNCTIONAL" || params.condition === "NEW"
        ? (params.condition as "NEW" | "USED_FUNCTIONAL")
        : "NEW",
  };

  return (
    <>
      <PageHeader
        title="Sortie de stock"
        description="Livraison, consommation ou sortie exceptionnelle — diminue le solde."
        actions={
          <Button variant="outline" asChild>
            <Link href="/stock">Retour au stock</Link>
          </Button>
        }
      />
      <IssueStockForm
        warehouses={warehouses}
        articles={articles}
        defaults={defaults}
      />
    </>
  );
}
