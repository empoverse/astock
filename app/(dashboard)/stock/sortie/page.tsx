import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { IssueStockForm } from "@/components/inventory/issue-stock-form";
import { getInventoryFormOptions } from "@/lib/data/inventory-options";
import { Button } from "@/components/ui/button";

export default async function SortiePage() {
  const { warehouses, articles } = await getInventoryFormOptions();

  return (
    <>
      <PageHeader
        title="Sortie de stock"
        description="Livraison, consommation ou sortie exceptionnelle."
        actions={
          <Button variant="outline" asChild>
            <Link href="/stock">Retour au stock</Link>
          </Button>
        }
      />
      <IssueStockForm warehouses={warehouses} articles={articles} />
    </>
  );
}