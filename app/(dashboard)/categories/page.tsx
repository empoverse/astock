import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { CategoryManager } from "@/components/categories/category-manager";
import type { Category, Subcategory } from "@/types/database";

export const metadata: Metadata = {
  title: "Catégories",
};

export default async function CategoriesPage() {
  const supabase = await createClient();

  const [{ data: categories }, { data: subcategories }] = await Promise.all([
    supabase
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true }),
    supabase
      .from("subcategories")
      .select("*")
      .order("sort_order", { ascending: true }),
  ]);

  const subs = (subcategories ?? []) as Subcategory[];
  const grouped = ((categories ?? []) as Category[]).map((category) => ({
    ...category,
    subcategories: subs.filter((s) => s.category_id === category.id),
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Catégories"
        description="Créez, modifiez ou supprimez les catégories et sous-catégories du catalogue."
      />

      {grouped.length === 0 ? (
        <EmptyState
          title="Aucune catégorie"
          description="Commencez par créer une catégorie principale."
        />
      ) : null}

      <CategoryManager categories={grouped} />
    </div>
  );
}