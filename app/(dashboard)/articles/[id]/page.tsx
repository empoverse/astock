import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { ArticleForm } from "@/components/articles/article-form";
import { Badge } from "@/components/ui/badge";
import type { Article, Category, Marque, Subcategory } from "@/types/database";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("articles")
    .select("ref, designation")
    .eq("id", id)
    .maybeSingle();

  return {
    title: data ? `${data.ref} — Article` : "Article",
    description: data?.designation,
  };
}

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [
    { data: article },
    { data: categories },
    { data: subcategories },
    { data: marques },
  ] = await Promise.all([
    supabase.from("articles").select("*").eq("id", id).maybeSingle(),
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
    supabase
      .from("marques")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
  ]);

  if (!article) notFound();

  const typedArticle = article as Article;

  return (
    <div className="space-y-6">
      <PageHeader
        title={typedArticle.designation}
        description={`Référence ${typedArticle.ref}`}
        actions={
          <Badge variant={typedArticle.is_active ? "default" : "secondary"}>
            {typedArticle.is_active ? "Actif" : "Inactif"}
          </Badge>
        }
      />
      <ArticleForm
        article={typedArticle}
        categories={(categories ?? []) as Category[]}
        subcategories={(subcategories ?? []) as Subcategory[]}
        marques={(marques ?? []) as Marque[]}
      />
    </div>
  );
}