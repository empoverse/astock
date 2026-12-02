"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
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
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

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

  const flatSubs = categories.flatMap((c) =>
    c.subcategories.map((s) => ({ ...s, categoryName: c.name })),
  );

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold tracking-tight">Catégories</h3>
          <Dialog
            open={categoryOpen}
            onOpenChange={(open) => {
              setCategoryOpen(open);
              if (!open) loadCategory();
            }}
          >
            <DialogTrigger asChild>
              <Button
                onClick={() => {
                  loadCategory();
                  setCategoryOpen(true);
                }}
              >
                <Plus className="size-4" />
                Nouvelle catégorie
              </Button>
            </DialogTrigger>
            <DialogContent>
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
                  <Input
                    id="cat-desc"
                    {...categoryForm.register("description")}
                  />
                </div>
                <Button type="submit">
                  {editingCategoryId ? "Enregistrer" : "Créer"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Nom</TableHead>
                <TableHead>Sous-cat.</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="w-[180px] text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground">
                    Aucune catégorie. Créez-en une pour commencer.
                  </TableCell>
                </TableRow>
              ) : (
                categories.map((category) => (
                  <TableRow key={category.id}>
                    <TableCell className="font-medium">{category.code}</TableCell>
                    <TableCell>
                      <div>
                        <p>{category.name}</p>
                        {category.description ? (
                          <p className="text-xs text-muted-foreground">
                            {category.description}
                          </p>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell>{category.subcategories.length}</TableCell>
                    <TableCell>
                      <Badge
                        variant={category.is_active ? "default" : "secondary"}
                      >
                        {category.is_active ? "Actif" : "Inactif"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            loadCategory(category);
                            setCategoryOpen(true);
                          }}
                        >
                          <Pencil className="size-3.5" />
                          Modifier
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() =>
                            setDeleteTarget({
                              table: "categories",
                              id: category.id,
                              name: category.name,
                            })
                          }
                        >
                          <Trash2 className="size-3.5" />
                          Supprimer
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold tracking-tight">
            Sous-catégories
          </h3>
          <Dialog
            open={subOpen}
            onOpenChange={(open) => {
              setSubOpen(open);
              if (!open) setEditingSubId(null);
            }}
          >
            <DialogTrigger asChild>
              <Button
                variant="outline"
                disabled={categories.length === 0}
                onClick={() => {
                  loadSubcategory();
                  setSubOpen(true);
                }}
              >
                <Plus className="size-4" />
                Nouvelle sous-catégorie
              </Button>
            </DialogTrigger>
            <DialogContent>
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
                  <select
                    id="sub-cat"
                    className="border-input bg-background h-9 w-full rounded-md border px-3 text-sm"
                    value={subForm.watch("category_id")}
                    onChange={(e) =>
                      subForm.setValue("category_id", e.target.value)
                    }
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="sub-code">Code</Label>
                    <Input id="sub-code" {...subForm.register("code")} />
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
                  {editingSubId ? "Enregistrer" : "Créer"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Nom</TableHead>
                <TableHead>Catégorie</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="w-[180px] text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {flatSubs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground">
                    Aucune sous-catégorie pour le moment.
                  </TableCell>
                </TableRow>
              ) : (
                flatSubs.map((sub) => (
                  <TableRow key={sub.id}>
                    <TableCell className="font-medium">{sub.code}</TableCell>
                    <TableCell>{sub.name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {sub.categoryName}
                    </TableCell>
                    <TableCell>
                      <Badge variant={sub.is_active ? "default" : "secondary"}>
                        {sub.is_active ? "Actif" : "Inactif"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button
                          size="sm"
                          variant="outline"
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
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </section>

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
