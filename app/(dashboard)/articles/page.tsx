import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TRACKING_MODE_LABELS } from "@/lib/constants";
import type { Article, Category, TrackingMode } from "@/types/database";

export const metadata: Metadata = {
  title: "Articles",
};

type ArticleRow = Article & {
  categories: Pick<Category, "name"> | Pick<Category, "name">[] | null;
};

function unwrapName(
  categories: ArticleRow["categories"],
): string | null {
  if (!categories) return null;
  if (Array.isArray(categories)) return categories[0]?.name ?? null;
  return categories.name;
}

export default async function ArticlesPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    categorie?: string;
    suivi?: string;
    actif?: string;
  }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("articles")
    .select(
      "id, ref, designation, unit, tracking_mode, is_active, categories(name)",
    )
    .order("ref", { ascending: true });

  const q = params.q?.trim();
  if (q) {
    query = query.or(`ref.ilike.%${q}%,designation.ilike.%${q}%`);
  }
  if (params.categorie && params.categorie !== "all") {
    query = query.eq("category_id", params.categorie);
  }
  if (params.suivi === "QUANTITY" || params.suivi === "SERIALIZED") {
    query = query.eq("tracking_mode", params.suivi);
  }
  if (params.actif === "true") {
    query = query.eq("is_active", true);
  } else if (params.actif === "false") {
    query = query.eq("is_active", false);
  }

  const [{ data: articles }, { data: categories }] = await Promise.all([
    query,
    supabase
      .from("categories")
      .select("id, name")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
  ]);

  const rows = (articles ?? []) as ArticleRow[];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Articles"
        description="Catalogue des références stockées et suivies par l'entrepôt."
        actions={
          <Button asChild>
            <Link href="/articles/nouveau">
              <Plus className="size-4" />
              Nouvel article
            </Link>
          </Button>
        }
      />

      <form
        method="get"
        className="flex flex-col gap-3 rounded-xl border p-4 md:flex-row md:items-end"
      >
        <div className="flex-1 space-y-2">
          <label htmlFor="q" className="text-sm font-medium">
            Recherche
          </label>
          <Input
            id="q"
            name="q"
            defaultValue={params.q ?? ""}
            placeholder="Référence ou désignation…"
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="categorie" className="text-sm font-medium">
            Catégorie
          </label>
          <select
            id="categorie"
            name="categorie"
            defaultValue={params.categorie ?? "all"}
            className="border-input bg-background h-9 w-[200px] rounded-md border px-3 text-sm shadow-xs"
          >
            <option value="all">Toutes</option>
            {(categories ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <label htmlFor="suivi" className="text-sm font-medium">
            Mode suivi
          </label>
          <select
            id="suivi"
            name="suivi"
            defaultValue={params.suivi ?? "all"}
            className="border-input bg-background h-9 w-[220px] rounded-md border px-3 text-sm shadow-xs"
          >
            <option value="all">Tous</option>
            {(Object.keys(TRACKING_MODE_LABELS) as TrackingMode[]).map(
              (key) => (
                <option key={key} value={key}>
                  {TRACKING_MODE_LABELS[key]}
                </option>
              ),
            )}
          </select>
        </div>
        <div className="space-y-2">
          <label htmlFor="actif" className="text-sm font-medium">
            Actif
          </label>
          <select
            id="actif"
            name="actif"
            defaultValue={params.actif ?? "all"}
            className="border-input bg-background h-9 w-[140px] rounded-md border px-3 text-sm shadow-xs"
          >
            <option value="all">Tous</option>
            <option value="true">Actifs</option>
            <option value="false">Inactifs</option>
          </select>
        </div>
        <Button type="submit" variant="secondary">
          Filtrer
        </Button>
      </form>

      {rows.length === 0 ? (
        <EmptyState
          title="Aucun article"
          description="Aucun article ne correspond à vos critères."
          action={
            <Button asChild variant="outline">
              <Link href="/articles/nouveau">Créer un article</Link>
            </Button>
          }
        />
      ) : (
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Réf.</TableHead>
                <TableHead>Désignation</TableHead>
                <TableHead>Catégorie</TableHead>
                <TableHead>Unité</TableHead>
                <TableHead>Mode suivi</TableHead>
                <TableHead>Actif</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <Link
                      href={`/articles/${row.id}`}
                      className="font-medium hover:underline"
                    >
                      {row.ref}
                    </Link>
                  </TableCell>
                  <TableCell>{row.designation}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {unwrapName(row.categories) ?? "—"}
                  </TableCell>
                  <TableCell>{row.unit}</TableCell>
                  <TableCell className="text-sm">
                    {TRACKING_MODE_LABELS[row.tracking_mode]}
                  </TableCell>
                  <TableCell>
                    <Badge variant={row.is_active ? "default" : "secondary"}>
                      {row.is_active ? "Oui" : "Non"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}