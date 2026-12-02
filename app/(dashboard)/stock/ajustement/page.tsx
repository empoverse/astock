import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { AdjustStockForm } from "@/components/inventory/adjust-stock-form";
import { getInventoryFormOptions } from "@/lib/data/inventory-options";
import type { EquipmentCondition } from "@/types/database";
import { Button } from "@/components/ui/button";

type SearchParams = Promise<{
  warehouse_id?: string;
  article_id?: string;
  condition?: string;
}>;

export default async function AjustementPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const { warehouses, articles } = await getInventoryFormOptions();

  const defaults = {
    warehouse_id: params.warehouse_id,
    article_id: params.article_id,
    condition: params.condition as EquipmentCondition | undefined,
  };

  return (
    <>
      <PageHeader
        title="Ajustement de stock"
        description="Corriger une quantité après inventaire ou constat d'écart."
        actions={
          <Button variant="outline" asChild>
            <Link href="/stock">Retour au stock</Link>
          </Button>
        }
      />
      <AdjustStockForm
        warehouses={warehouses}
        articles={articles}
        defaults={defaults}
      />
    </>
  );
}