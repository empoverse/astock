import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { MarqueManager } from "@/components/marques/marque-manager";
import type { Marque } from "@/types/database";

export const metadata: Metadata = {
  title: "Marques",
};

export default async function MarquesPage() {
  const supabase = await createClient();
  const { data: marques } = await supabase
    .from("marques")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Marques"
        description="Référentiel des marques liées aux articles (comme les catégories)."
      />
      <MarqueManager marques={(marques ?? []) as Marque[]} />
    </div>
  );
}
