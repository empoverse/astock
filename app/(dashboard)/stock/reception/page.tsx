import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { ReceivePurchaseForm } from "@/components/inventory/receive-purchase-form";
import { getInventoryFormOptions } from "@/lib/data/inventory-options";
import { Button } from "@/components/ui/button";

export default async function ReceptionPage() {
  const { warehouses, articles, suppliers } = await getInventoryFormOptions();

  return (
    <>
      <PageHeader
        title="Réception d'achat"
        description="Enregistrer une entrée en stock (achat ou approvisionnement)."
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
      />
    </>
  );
}