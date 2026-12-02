import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { CreateTransferForm } from "@/components/inventory/create-transfer-form";
import { getInventoryFormOptions } from "@/lib/data/inventory-options";
import { Button } from "@/components/ui/button";

export default async function NouveauTransfertPage() {
  const { warehouses, articles } = await getInventoryFormOptions();

  return (
    <>
      <PageHeader
        title="Nouveau transfert"
        description="Préparer une demande de transfert entre dépôts."
        actions={
          <Button variant="outline" asChild>
            <Link href="/transferts">Retour aux transferts</Link>
          </Button>
        }
      />
      <CreateTransferForm warehouses={warehouses} articles={articles} />
    </>
  );
}