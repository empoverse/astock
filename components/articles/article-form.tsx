"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { articleSchema } from "@/lib/validations";
import { upsertArticle } from "@/lib/actions/catalog";
import { notifyError, notifySuccess } from "@/lib/notify";
import { TRACKING_MODE_LABELS } from "@/lib/constants";
import type { Article, Category, Marque, Subcategory } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CameraBarcodeDialog } from "@/components/barcode/camera-barcode-dialog";
import { ScanBarcode } from "lucide-react";

type ArticleFormValues = z.infer<typeof articleSchema>;

function ArticleFormBarcodeScan({ onCode }: { onCode: (code: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => setOpen(true)}
      >
        <ScanBarcode className="size-3.5" />
        Scanner
      </Button>
      <CameraBarcodeDialog
        open={open}
        onOpenChange={setOpen}
        title="Lire le code-barres"
        description="Le code scanné sera collé dans le champ code-barres de l'article."
        onDetected={(code) => {
          onCode(code);
          notifySuccess("Code-barres renseigné", { description: code });
        }}
      />
    </>
  );
}

export function ArticleForm({
  article,
  categories,
  subcategories,
  marques,
  initialBarcode,
}: {
  article?: Article | null;
  categories: Category[];
  subcategories: Subcategory[];
  marques: Marque[];
  /** Prefill barcode (e.g. from camera scan → create flow). */
  initialBarcode?: string | null;
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  const defaultValues: ArticleFormValues = {
    ref: article?.ref ?? "",
    designation: article?.designation ?? "",
    designation_detail: article?.designation_detail ?? "",
    category_id: article?.category_id ?? null,
    subcategory_id: article?.subcategory_id ?? null,
    marque_id: article?.marque_id ?? null,
    description: article?.description ?? "",
    unit: article?.unit ?? "U",
    brand: article?.brand ?? "",
    manufacturer: article?.manufacturer ?? "",
    model: article?.model ?? "",
    barcode: article?.barcode ?? initialBarcode ?? "",
    tracking_mode: article?.tracking_mode ?? "QUANTITY",
    technical_specs: article?.technical_specs ?? {},
    notes: article?.notes ?? "",
    min_stock_level: article?.min_stock_level ?? 0,
    is_active: article?.is_active ?? true,
  };

  const form = useForm<ArticleFormValues>({
    resolver: zodResolver(articleSchema) as Resolver<ArticleFormValues>,
    defaultValues,
  });

  const categoryId = form.watch("category_id");

  const filteredSubcategories = useMemo(
    () =>
      categoryId
        ? subcategories.filter((s) => s.category_id === categoryId)
        : [],
    [categoryId, subcategories],
  );

  useEffect(() => {
    const current = form.getValues("subcategory_id");
    if (
      current &&
      !filteredSubcategories.some((s) => s.id === current)
    ) {
      form.setValue("subcategory_id", null);
    }
  }, [filteredSubcategories, form]);

  async function onSubmit(values: ArticleFormValues) {
    setSubmitting(true);
    try {
      await upsertArticle(values, article?.id);
      notifySuccess(
        article ? "Article mis à jour" : "Article créé avec succès",
        {
          description: `"${values.ref}" — ${values.designation}`,
          next: article
            ? "Les changements s'appliquent aux prochains mouvements."
            : "Ajoutez du stock via Réception ou Ajustement.",
        },
      );
      router.push(article ? `/articles/${article.id}` : "/articles");
      router.refresh();
    } catch (error) {
      notifyError(
        error,
        "Enregistrement impossible",
        "Vérifiez la référence unique et les champs obligatoires.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const fieldError = (name: keyof ArticleFormValues) =>
    form.formState.errors[name]?.message as string | undefined;

  return (
    <form
      className="space-y-6 rounded-xl border p-4 sm:p-6"
      onSubmit={form.handleSubmit(onSubmit)}
    >
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="ref">Référence *</Label>
          <Input id="ref" {...form.register("ref")} />
          {fieldError("ref") ? (
            <p className="text-xs text-destructive">{fieldError("ref")}</p>
          ) : null}
        </div>
        <div className="space-y-2">
          <Label htmlFor="unit">Unité *</Label>
          <Input id="unit" {...form.register("unit")} placeholder="U" />
          {fieldError("unit") ? (
            <p className="text-xs text-destructive">{fieldError("unit")}</p>
          ) : null}
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="designation">Désignation *</Label>
          <Input id="designation" {...form.register("designation")} />
          {fieldError("designation") ? (
            <p className="text-xs text-destructive">
              {fieldError("designation")}
            </p>
          ) : null}
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="designation_detail">Désignation détaillée</Label>
          <Input
            id="designation_detail"
            {...form.register("designation_detail")}
          />
        </div>
        <div className="space-y-2">
          <Label>Catégorie</Label>
          <Select
            value={form.watch("category_id") ?? "none"}
            onValueChange={(value) =>
              form.setValue("category_id", value === "none" ? null : value)
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Choisir une catégorie" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">— Aucune —</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Marque</Label>
          <Select
            value={form.watch("marque_id") ?? "none"}
            onValueChange={(value) =>
              form.setValue("marque_id", value === "none" ? null : value)
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Choisir une marque" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">— Aucune —</SelectItem>
              {marques.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Sous-catégorie</Label>
          <Select
            value={form.watch("subcategory_id") ?? "none"}
            onValueChange={(value) =>
              form.setValue("subcategory_id", value === "none" ? null : value)
            }
            disabled={!categoryId || filteredSubcategories.length === 0}
          >
            <SelectTrigger>
              <SelectValue placeholder="Choisir une sous-catégorie" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">— Aucune —</SelectItem>
              {filteredSubcategories.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Mode de suivi</Label>
          <Select
            value={form.watch("tracking_mode")}
            onValueChange={(value) =>
              form.setValue(
                "tracking_mode",
                value as ArticleFormValues["tracking_mode"],
              )
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(TRACKING_MODE_LABELS).map(([key, label]) => (
                <SelectItem key={key} value={key}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="min_stock_level">Seuil stock minimum</Label>
          <Input
            id="min_stock_level"
            type="number"
            min={0}
            step="1"
            {...form.register("min_stock_level")}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="brand">Affectation</Label>
          <Input id="brand" {...form.register("brand")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="manufacturer">Fabricant</Label>
          <Input id="manufacturer" {...form.register("manufacturer")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="model">Modèle</Label>
          <Input id="model" {...form.register("model")} />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="barcode">Code-barres</Label>
            <ArticleFormBarcodeScan
              onCode={(code) =>
                form.setValue("barcode", code, { shouldDirty: true })
              }
            />
          </div>
          <Input id="barcode" {...form.register("barcode")} />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="description">Description</Label>
          <Textarea id="description" rows={3} {...form.register("description")} />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="notes">Notes</Label>
          <Textarea id="notes" rows={2} {...form.register("notes")} />
        </div>
        <div className="flex items-center gap-3 md:col-span-2">
          <Switch
            id="is_active"
            checked={form.watch("is_active")}
            onCheckedChange={(checked) => form.setValue("is_active", checked)}
          />
          <Label htmlFor="is_active">Article actif</Label>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={submitting}>
          {submitting
            ? "Enregistrement…"
            : article
              ? "Mettre à jour"
              : "Créer l'article"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
          disabled={submitting}
        >
          Annuler
        </Button>
      </div>
    </form>
  );
}