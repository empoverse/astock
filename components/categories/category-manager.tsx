"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import type { z } from "zod";
import { Plus } from "lucide-react";
import { categorySchema, subcategorySchema } from "@/lib/validations";
import { upsertCategory, upsertSubcategory } from "@/lib/actions/catalog";
import type { Category, Subcategory } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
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
  const [subOpenFor, setSubOpenFor] = useState<string | null>(null);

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

  async function submitCategory(values: CategoryValues) {
    try {
      await upsertCategory(values);
      toast.success("Catégorie enregistrée");
      categoryForm.reset();
      setCategoryOpen(false);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur");
    }
  }

  async function submitSubcategory(values: SubcategoryValues) {
    try {
      await upsertSubcategory(values);
      toast.success("Sous-catégorie enregistrée");
      subForm.reset({
        category_id: values.category_id,
        code: "",
        name: "",
        description: "",
        sort_order: 0,
        is_active: true,
      });
      setSubOpenFor(null);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur");
    }
  }

  function openSubDialog(categoryId: string) {
    subForm.setValue("category_id", categoryId);
    setSubOpenFor(categoryId);
  }

  return (
    <div className="space-y-4">
      <Dialog open={categoryOpen} onOpenChange={setCategoryOpen}>
        <DialogTrigger asChild>
          <Button>
            <Plus className="size-4" />
            Nouvelle catégorie
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ajouter une catégorie</DialogTitle>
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
            <Button type="submit">Enregistrer</Button>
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
                <div className="flex justify-end">
                  <Dialog
                    open={subOpenFor === category.id}
                    onOpenChange={(open) =>
                      setSubOpenFor(open ? category.id : null)
                    }
                  >
                    <DialogTrigger asChild>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openSubDialog(category.id)}
                      >
                        <Plus className="size-4" />
                        Sous-catégorie
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>
                          Sous-catégorie — {category.name}
                        </DialogTitle>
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
                        <Button type="submit">Enregistrer</Button>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>
                {category.subcategories.length > 0 ? (
                  <ul className="divide-y rounded-lg border">
                    {category.subcategories.map((sub) => (
                      <li
                        key={sub.id}
                        className="flex items-center justify-between px-4 py-3 text-sm"
                      >
                        <div>
                          <span className="font-medium">{sub.name}</span>
                          <span className="text-muted-foreground ml-2">
                            ({sub.code})
                          </span>
                        </div>
                        <Badge
                          variant={sub.is_active ? "default" : "secondary"}
                        >
                          {sub.is_active ? "Actif" : "Inactif"}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Aucune sous-catégorie pour le moment.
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