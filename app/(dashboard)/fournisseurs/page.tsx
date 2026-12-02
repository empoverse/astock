import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { SupplierManager } from "@/components/fournisseurs/supplier-manager";
import type { Supplier } from "@/types/database";

export const metadata: Metadata = {
  title: "Fournisseurs",
};

export default async function FournisseursPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("suppliers")
    .select("*")
    .order("name", { ascending: true });

  const suppliers = (data ?? []) as Supplier[];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fournisseurs"
        description="Référentiel des fournisseurs pour les réceptions d'achat."
      />

      {suppliers.length === 0 ? (
        <EmptyState
          title="Aucun fournisseur"
          description="Ajoutez votre premier fournisseur pour suivre les achats."
        />
      ) : null}

      <SupplierManager suppliers={suppliers} />
    </div>
  );
}