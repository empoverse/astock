"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
import { categorySchema, subcategorySchema } from "@/lib/validations";
import {
  deleteEntity,
  upsertCategory,
  upsertSubcategory,
} from "@/lib/actions/catalog";
import { notifyError, notifySuccess } from "@/lib/notify";
import type { Category, Subcategory } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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
  const [subOpen, setSubOpen] = useState(false);
  const [editingSubId, setEditingSubId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    table: "categories" | "subcategories";
    id: string;
    name: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(categories.map((c) => [c.id, true])),
  );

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
      category_id: categories[0]?.id ?? "",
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

  function loadSubcategory(sub?: Subcategory, categoryId?: string) {
    if (sub) {
      setEditingSubId(sub.id);
      subForm.reset({
        category_id: sub.category_id,
        code: sub.code,
        name: sub.name,
        description: sub.description ?? "",
        sort_order: sub.sort_order,
        is_active: sub.is_active,
      });
    } else {
      setEditingSubId(null);
      subForm.reset({
        category_id: categoryId ?? categories[0]?.id ?? "",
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
          description: `"${values.name}" est prête.`,
          next: "Ajoutez des sous-catégories ou rattachez des articles.",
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
      setSubOpen(false);
      setEditingSubId(null);
      setExpanded((prev) => ({ ...prev, [values.category_id]: true }));
      router.refresh();
    } catch (error) {
      notifyError(
        error,
        "Enregistrement impossible",
        "Vérifiez le code et la catégorie parente.",
      );
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteEntity(deleteTarget.table, deleteTarget.id);
      notifySuccess(
        deleteTarget.table === "categories"
          ? "Catégorie supprimée"
          : "Sous-catégorie supprimée",
        {
          description: `"${deleteTarget.name}" a été retirée.`,
          next: "La liste a été actualisée.",
        },
      );
      setDeleteTarget(null);
      router.refresh();
    } catch (error) {
      notifyError(
        error,
        "Suppression impossible",
        "Désactivez l'élément s'il est encore utilisé.",
      );
    } finally {
      setDeleting(false);
    }
  }

  function toggleExpanded(id: string) {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          {categories.length} catégorie
          {categories.length > 1 ? "s" : ""} ·{" "}
          {categories.reduce((n, c) => n + c.subcategories.length, 0)}{" "}
          sous-catégorie
          {categories.reduce((n, c) => n + c.subcategories.length, 0) > 1
            ? "s"
            : ""}
        </p>
        <Dialog
          open={categoryOpen}
          onOpenChange={(open) => {
            setCategoryOpen(open);
            if (!open) loadCategory();
          }}
        >
          <DialogTrigger asChild>
            <Button
              className="h-11 w-full sm:h-8 sm:w-auto"
              onClick={() => {
                loadCategory();
                setCategoryOpen(true);
              }}
            >
              <Plus className="size-4" />
              Nouvelle catégorie
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingCategoryId
                  ? "Modifier la catégorie"
                  : "Ajouter une catégorie"}
              </DialogTitle>
              <DialogDescription>
                Code unique + nom affiché dans le catalogue.
              </DialogDescription>
            </DialogHeader>
            <form
              className="space-y-4"
              onSubmit={categoryForm.handleSubmit(submitCategory)}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="cat-code">Code</Label>
                  <Input
                    id="cat-code"
                    autoComplete="off"
                    enterKeyHint="next"
                    {...categoryForm.register("code")}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cat-order">Ordre</Label>
                  <Input
                    id="cat-order"
                    type="number"
                    inputMode="numeric"
                    {...categoryForm.register("sort_order")}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="cat-name">Nom</Label>
                <Input
                  id="cat-name"
                  autoComplete="off"
                  enterKeyHint="next"
                  {...categoryForm.register("name")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cat-desc">Description</Label>
                <Input
                  id="cat-desc"
                  autoComplete="off"
                  enterKeyHint="done"
                  {...categoryForm.register("description")}
                />
              </div>
              <DialogFooter className="mx-0 mb-0 rounded-none border-0 bg-transparent p-0">
                <Button type="submit" className="h-11 w-full sm:h-8 sm:w-auto">
                  {editingCategoryId ? "Enregistrer" : "Créer"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Dialog
        open={subOpen}
        onOpenChange={(open) => {
          setSubOpen(open);
          if (!open) setEditingSubId(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingSubId
                ? "Modifier la sous-catégorie"
                : "Ajouter une sous-catégorie"}
            </DialogTitle>
            <DialogDescription>
              Rattachez-la à une catégorie parente.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={subForm.handleSubmit(submitSubcategory)}
          >
            <div className="space-y-2">
              <Label htmlFor="sub-cat">Catégorie</Label>
              <Select
                value={subForm.watch("category_id")}
                onValueChange={(value) =>
                  subForm.setValue("category_id", value, {
                    shouldValidate: true,
                  })
                }
              >
                <SelectTrigger id="sub-cat" className="w-full">
                  <SelectValue placeholder="Choisir une catégorie" />
                </SelectTrigger>
                <SelectContent position="popper">
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="sub-code">Code</Label>
                <Input
                  id="sub-code"
                  autoComplete="off"
                  enterKeyHint="next"
                  {...subForm.register("code")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sub-order">Ordre</Label>
                <Input
                  id="sub-order"
                  type="number"
                  inputMode="numeric"
                  {...subForm.register("sort_order")}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="sub-name">Nom</Label>
              <Input
                id="sub-name"
                autoComplete="off"
                enterKeyHint="done"
                {...subForm.register("name")}
              />
            </div>
            <DialogFooter className="mx-0 mb-0 rounded-none border-0 bg-transparent p-0">
              <Button type="submit" className="h-11 w-full sm:h-8 sm:w-auto">
                {editingSubId ? "Enregistrer" : "Créer"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {categories.length === 0 ? (
        <div className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
          Aucune catégorie. Créez-en une pour commencer.
        </div>
      ) : (
        <div className="space-y-3">
          {categories.map((category) => {
            const isOpen = expanded[category.id] ?? true;
            const subCount = category.subcategories.length;

            return (
              <section
                key={category.id}
                className="overflow-hidden rounded-xl border bg-card"
              >
                <div className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-4">
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 items-start gap-2 text-left"
                    onClick={() => toggleExpanded(category.id)}
                    aria-expanded={isOpen}
                  >
                    <ChevronRight
                      className={`mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform ${
                        isOpen ? "rotate-90" : ""
                      }`}
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs font-medium">
                          {category.code}
                        </span>
                        <span className="truncate font-medium">
                          {category.name}
                        </span>
                        <Badge
                          variant={
                            category.is_active ? "default" : "secondary"
                          }
                        >
                          {category.is_active ? "Actif" : "Inactif"}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {subCount} sous-catégorie
                        {subCount > 1 ? "s" : ""}
                        {category.description
                          ? ` · ${category.description}`
                          : ""}
                      </p>
                    </div>
                  </button>

                  <div className="grid grid-cols-3 gap-2 sm:flex sm:shrink-0 sm:flex-wrap sm:justify-end">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-11 touch-manipulation sm:h-8"
                      onClick={() => {
                        loadSubcategory(undefined, category.id);
                        setSubOpen(true);
                      }}
                    >
                      <Plus className="size-3.5" />
                      <span className="truncate">Sous-cat.</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-11 touch-manipulation sm:h-8"
                      onClick={() => {
                        loadCategory(category);
                        setCategoryOpen(true);
                      }}
                    >
                      <Pencil className="size-3.5" />
                      <span className="sr-only sm:not-sr-only">Modifier</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      className="h-11 touch-manipulation sm:h-8"
                      onClick={() =>
                        setDeleteTarget({
                          table: "categories",
                          id: category.id,
                          name: category.name,
                        })
                      }
                    >
                      <Trash2 className="size-3.5" />
                      <span className="sr-only sm:not-sr-only">Supprimer</span>
                    </Button>
                  </div>
                </div>

                {isOpen ? (
                  <div className="border-t bg-muted/20">
                    {subCount === 0 ? (
                      <div className="px-4 py-4 text-sm text-muted-foreground sm:pl-11">
                        Aucune sous-catégorie.{" "}
                        <button
                          type="button"
                          className="font-medium text-foreground underline-offset-4 hover:underline"
                          onClick={() => {
                            loadSubcategory(undefined, category.id);
                            setSubOpen(true);
                          }}
                        >
                          En ajouter une
                        </button>
                      </div>
                    ) : (
                      <ul className="divide-y">
                        {category.subcategories.map((sub) => (
                          <li
                            key={sub.id}
                            className="flex flex-col gap-3 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-4 sm:pl-11"
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded-md bg-background px-1.5 py-0.5 font-mono text-xs font-medium ring-1 ring-border">
                                  {sub.code}
                                </span>
                                <span className="truncate text-sm font-medium">
                                  {sub.name}
                                </span>
                                <Badge
                                  variant={
                                    sub.is_active ? "default" : "secondary"
                                  }
                                >
                                  {sub.is_active ? "Actif" : "Inactif"}
                                </Badge>
                              </div>
                              {sub.description ? (
                                <p className="text-xs text-muted-foreground">
                                  {sub.description}
                                </p>
                              ) : null}
                            </div>
                            <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-11 touch-manipulation sm:h-8"
                                onClick={() => {
                                  loadSubcategory(sub);
                                  setSubOpen(true);
                                }}
                              >
                                <Pencil className="size-3.5" />
                                Modifier
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                className="h-11 touch-manipulation sm:h-8"
                                onClick={() =>
                                  setDeleteTarget({
                                    table: "subcategories",
                                    id: sub.id,
                                    name: sub.name,
                                  })
                                }
                              >
                                <Trash2 className="size-3.5" />
                                Supprimer
                              </Button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : null}
              </section>
            );
          })}
        </div>
      )}

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
            <AlertDialogDescription>
              « {deleteTarget?.name} » sera définitivement supprimé
              {deleteTarget?.table === "categories"
                ? " (ses sous-catégories aussi)."
                : "."}{" "}
              Si des articles y sont liés, la catégorie sera simplement
              détachée.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Annuler</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleting}
              onClick={(e) => {
                e.preventDefault();
                void confirmDelete();
              }}
            >
              {deleting ? "Suppression…" : "Supprimer"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
