import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { ArticleForm } from "@/components/articles/article-form";
import type { Category, Subcategory } from "@/types/database";

export const metadata: Metadata = {
  title: "Nouvel article",
};

export default async function NouvelArticlePage({
  searchParams,
}: {
  searchParams: Promise<{ barcode?: string }>;
}) {
  const supabase = await createClient();
  const params = await searchParams;
  const initialBarcode = params.barcode?.trim() || null;

  const [{ data: categories }, { data: subcategories }] = await Promise.all([
    supabase
      .from("categories")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("subcategories")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Nouvel article"
        description="Créer une référence dans le catalogue stock."
      />
      <ArticleForm
        categories={(categories ?? []) as Category[]}
        subcategories={(subcategories ?? []) as Subcategory[]}
        initialBarcode={initialBarcode}
      />
    </div>
  );
}