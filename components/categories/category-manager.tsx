"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Plus } from "lucide-react";
import { categorySchema, subcategorySchema } from "@/lib/validations";
import { upsertCategory, upsertSubcategory } from "@/lib/actions/catalog";
import { notifyError, notifySuccess } from "@/lib/notify";
import type { Category, Subcategory } from "@/types/database";
import { EntityActions } from "@/components/shared/entity-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

type CategoryValues = z.infer<typeof categorySchema>;
type SubcategoryValues = z.infer<typeof subcategorySchema>;
type CategoryWithSubs = Category & { subcategories: Subcategory[] };

export function CategoryManager({
  categories,
}: {
  categories: CategoryWithSubs[];
}) {
  const router = useRouter();
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(
    null,
  );
  const [subOpenFor, setSubOpenFor] = useState<string | null>(null);
  const [editingSubId, setEditingSubId] = useState<string | null>(null);

  const categoryForm = useForm<CategoryValues>({
    resolver: zodResolver(categorySchema) as Resolver<CategoryValues>,
    defaultValues: {
      code: "",
      name: "",
      description: "",
      sort_order: 0,
      is_active: true,
    },
  });

  const subForm = useForm<SubcategoryValues>({
    resolver: zodResolver(subcategorySchema) as Resolver<SubcategoryValues>,
    defaultValues: {
      category_id: "",
      code: "",
      name: "",
      description: "",
      sort_order: 0,
      is_active: true,
    },
  });

  function loadCategory(category?: Category) {
    if (category) {
      setEditingCategoryId(category.id);
      categoryForm.reset({
        code: category.code,
        name: category.name,
        description: category.description ?? "",
        sort_order: category.sort_order,
        is_active: category.is_active,
      });
    } else {
      setEditingCategoryId(null);
      categoryForm.reset({
        code: "",
        name: "",
        description: "",
        sort_order: 0,
        is_active: true,
      });
    }
  }

  function loadSubcategory(categoryId: string, sub?: Subcategory) {
    setSubOpenFor(categoryId);
    if (sub) {
      setEditingSubId(sub.id);
      subForm.reset({
        category_id: categoryId,
        code: sub.code,
        name: sub.name,
        description: sub.description ?? "",
        sort_order: sub.sort_order,
        is_active: sub.is_active,
      });
    } else {
      setEditingSubId(null);
      subForm.reset({
        category_id: categoryId,
        code: "",
        name: "",
        description: "",
        sort_order: 0,
        is_active: true,
      });
    }
  }

  async function submitCategory(values: CategoryValues) {
    try {
      await upsertCategory(values, editingCategoryId ?? undefined);
      notifySuccess(
        editingCategoryId ? "Catégorie mise à jour" : "Catégorie créée",
        {
          description: `"${values.name}" est prête à être utilisée.`,
          next: "Ajoutez des sous-catégories ou rattachez-la à un article.",
        },
      );
      loadCategory();
      setCategoryOpen(false);
      router.refresh();
    } catch (error) {
      notifyError(
        error,
        "Enregistrement impossible",
        "Vérifiez que le code est unique, puis réessayez.",
      );
    }
  }

  async function submitSubcategory(values: SubcategoryValues) {
    try {
      await upsertSubcategory(values, editingSubId ?? undefined);
      notifySuccess(
        editingSubId ? "Sous-catégorie mise à jour" : "Sous-catégorie créée",
        {
          description: `"${values.name}" a été enregistrée.`,
          next: "Elle est disponible dans le formulaire article.",
        },
      );
      setSubOpenFor(null);
      setEditingSubId(null);
      router.refresh();
    } catch (error) {
      notifyError(
        error,
        "Enregistrement impossible",
        "Vérifiez le code et la catégorie parente.",
      );
    }
  }

  return (
    <div className="space-y-4">
      <Dialog
        open={categoryOpen}
        onOpenChange={(open) => {
          setCategoryOpen(open);
          if (!open) loadCategory();
        }}
      >
        <DialogTrigger asChild>
          <Button onClick={() => loadCategory()}>
            <Plus className="size-4" />
            Nouvelle catégorie
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingCategoryId ? "Modifier la catégorie" : "Ajouter une catégorie"}
            </DialogTitle>
            <DialogDescription>
              Les catégories structurent le catalogue articles (ex. Compteurs,
              Transformateurs).
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={categoryForm.handleSubmit(submitCategory)}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="cat-code">Code</Label>
                <Input id="cat-code" {...categoryForm.register("code")} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cat-order">Ordre</Label>
                <Input
                  id="cat-order"
                  type="number"
                  {...categoryForm.register("sort_order")}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="cat-name">Nom</Label>
              <Input id="cat-name" {...categoryForm.register("name")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cat-desc">Description</Label>
              <Input id="cat-desc" {...categoryForm.register("description")} />
            </div>
            <Button type="submit">
              {editingCategoryId ? "Enregistrer les modifications" : "Créer"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {categories.length === 0 ? null : (
        <Accordion type="multiple" className="rounded-xl border px-4">
          {categories.map((category) => (
            <AccordionItem key={category.id} value={category.id}>
              <AccordionTrigger className="hover:no-underline">
                <div className="flex flex-1 items-center gap-3 text-left">
                  <span className="font-medium">{category.name}</span>
                  <span className="text-muted-foreground text-sm">
                    ({category.code})
                  </span>
                  <Badge variant={category.is_active ? "default" : "secondary"}>
                    {category.is_active ? "Actif" : "Inactif"}
                  </Badge>
                  <Badge variant="outline">
                    {category.subcategories.length} sous-cat.
                  </Badge>
                </div>
              </AccordionTrigger>
              <AccordionContent className="space-y-3 pb-4">
                {category.description ? (
                  <p className="text-sm text-muted-foreground">
                    {category.description}
                  </p>
                ) : null}
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <EntityActions
                    table="categories"
                    id={category.id}
                    isActive={category.is_active}
                    name={category.name}
                    onEdit={() => {
                      loadCategory(category);
                      setCategoryOpen(true);
                    }}
                  />
                  <Dialog
                    open={subOpenFor === category.id}
                    onOpenChange={(open) => {
                      if (!open) {
                        setSubOpenFor(null);
                        setEditingSubId(null);
                      }
                    }}
                  >
                    <DialogTrigger asChild>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => loadSubcategory(category.id)}
                      >
                        <Plus className="size-4" />
                        Sous-catégorie
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>
                          {editingSubId
                            ? "Modifier la sous-catégorie"
                            : `Sous-catégorie — ${category.name}`}
                        </DialogTitle>
                        <DialogDescription>
                          Affinez le classement pour faciliter la recherche
                          d&apos;articles.
                        </DialogDescription>
                      </DialogHeader>
                      <form
                        className="space-y-4"
                        onSubmit={subForm.handleSubmit(submitSubcategory)}
                      >
                        <input
                          type="hidden"
                          {...subForm.register("category_id")}
                        />
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div className="space-y-2">
                            <Label htmlFor="sub-code">Code</Label>
                            <Input
                              id="sub-code"
                              {...subForm.register("code")}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="sub-order">Ordre</Label>
                            <Input
                              id="sub-order"
                              type="number"
                              {...subForm.register("sort_order")}
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="sub-name">Nom</Label>
                          <Input id="sub-name" {...subForm.register("name")} />
                        </div>
                        <Button type="submit">
                          {editingSubId
                            ? "Enregistrer les modifications"
                            : "Créer"}
                        </Button>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>
                {category.subcategories.length > 0 ? (
                  <ul className="divide-y rounded-lg border">
                    {category.subcategories.map((sub) => (
                      <li
                        key={sub.id}
                        className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                      >
                        <div className="min-w-0">
                          <span className="font-medium">{sub.name}</span>
                          <span className="ml-2 text-muted-foreground">
                            ({sub.code})
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={sub.is_active ? "default" : "secondary"}
                          >
                            {sub.is_active ? "Actif" : "Inactif"}
                          </Badge>
                          <EntityActions
                            table="subcategories"
                            id={sub.id}
                            isActive={sub.is_active}
                            name={sub.name}
                            onEdit={() => loadSubcategory(category.id, sub)}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Aucune sous-catégorie. Cliquez sur « Sous-catégorie » pour
                    en ajouter une.
                  </p>
                )}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}
    </div>
  );
}
