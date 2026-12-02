import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { ReceivePurchaseForm } from "@/components/inventory/receive-purchase-form";
import { getInventoryFormOptions } from "@/lib/data/inventory-options";
import { Button } from "@/components/ui/button";
import type { EquipmentCondition } from "@/types/database";

export default async function ReceptionPage({
  searchParams,
}: {
  searchParams: Promise<{
    warehouse_id?: string;
    article_id?: string;
    condition?: string;
  }>;
}) {
  const params = await searchParams;
  const { warehouses, articles, suppliers } = await getInventoryFormOptions();

  const defaults = {
    warehouseId: params.warehouse_id,
    articleId: params.article_id,
    condition: (params.condition as EquipmentCondition | undefined) ?? "NEW",
  };

  return (
    <>
      <PageHeader
        title="Entrée de stock"
        description="Réception d'achat ou approvisionnement — augmente le solde du dépôt."
        actions={
          <Button variant="outline" asChild>
            <Link href="/stock">Retour au stock</Link>
          </Button>
        }
      />
      <ReceivePurchaseForm
        warehouses={warehouses}
        suppliers={suppliers}
        articles={articles}
        defaults={defaults}
      />
    </>
  );
}
