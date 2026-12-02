"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { notifyError, notifySuccess } from "@/lib/notify";
import { Plus, Trash2 } from "lucide-react";
import { receivePurchaseAction } from "@/lib/actions/inventory";
import { CONDITION_LABELS, TRACKING_MODE_LABELS } from "@/lib/constants";
import type { EquipmentCondition } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { FormStickyActions } from "@/components/inventory/form-sticky-actions";
import type { ArticleOption, SupplierOption, WarehouseOption } from "./types";

type LineState = {
  key: string;
  article_id: string;
  condition: EquipmentCondition;
  quantity: string;
  serial_numbers: string;
};

function newLine(): LineState {
  return {
    key: crypto.randomUUID(),
    article_id: "",
    condition: "NEW",
    quantity: "1",
    serial_numbers: "",
  };
}

export function ReceivePurchaseForm({
  warehouses,
  suppliers,
  articles,
  defaults,
}: {
  warehouses: WarehouseOption[];
  suppliers: SupplierOption[];
  articles: ArticleOption[];
  defaults?: {
    warehouseId?: string;
    articleId?: string;
    condition?: EquipmentCondition;
  };
}) {
  const router = useRouter();
  const [warehouseId, setWarehouseId] = useState(
    defaults?.warehouseId && warehouses.some((w) => w.id === defaults.warehouseId)
      ? defaults.warehouseId
      : (warehouses[0]?.id ?? ""),
  );
  const [supplierId, setSupplierId] = useState<string>("none");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<LineState[]>(() => {
    if (defaults?.articleId) {
      return [
        {
          key: crypto.randomUUID(),
          article_id: defaults.articleId,
          condition: defaults.condition ?? "NEW",
          quantity: "1",
          serial_numbers: "",
        },
      ];
    }
    return [newLine()];
  });
  const [loading, setLoading] = useState(false);

  const articleMap = useMemo(
    () => new Map(articles.map((a) => [a.id, a])),
    [articles],
  );

  function updateLine(key: string, patch: Partial<LineState>) {
    setLines((prev) =>
      prev.map((line) => (line.key === key ? { ...line, ...patch } : line)),
    );
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!warehouseId) {
      notifyError(new Error("Sélectionnez un dépôt."), "Dépôt manquant", "Choisissez le dépôt qui reçoit la marchandise.");
      return;
    }

    const items = [];
    for (const line of lines) {
      if (!line.article_id) {
        notifyError(new Error("Chaque ligne doit avoir un article."), "Article manquant", "Sélectionnez un article sur chaque ligne.");
        return;
      }
      const qty = Number(line.quantity);
      if (!Number.isFinite(qty) || qty <= 0) {
        notifyError(new Error("Quantité invalide."), "Quantité invalide", "Saisissez une quantité strictement positive.");
        return;
      }
      const article = articleMap.get(line.article_id);
      const serials = line.serial_numbers
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
      if (article?.tracking_mode === "SERIALIZED") {
        if (serials.length !== qty) {
          notifyError(
            new Error(
              `L'article ${article.ref} requiert ${qty} numéro(s) de série (un par ligne).`,
            ),
            "N° de série incomplets",
            "Saisissez un numéro par ligne, autant que la quantité.",
          );
          return;
        }
      }
      items.push({
        article_id: line.article_id,
        condition: line.condition,
        quantity: qty,
        ...(serials.length > 0 ? { serial_numbers: serials } : {}),
      });
    }

    if (items.length === 0) {
      notifyError(new Error("Ajoutez au moins un article."), "Lignes vides", "Ajoutez au moins une ligne avant d'enregistrer.");
      return;
    }

    setLoading(true);
    try {
      const movementId = await receivePurchaseAction({
        warehouse_id: warehouseId,
        supplier_id: supplierId === "none" ? null : supplierId,
        notes: notes.trim() || null,
        items,
      });
      notifySuccess("Entrée enregistrée", {
        description: "Le stock a été augmenté dans le dépôt choisi.",
        next: "Consultez le mouvement créé pour le détail.",
      });
      router.push(`/mouvements/${movementId}`);
      router.refresh();
    } catch (err) {
      notifyError(err, "Échec de la réception", "Vérifiez le stock, les n° de série et vos droits.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6 pb-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Informations générales</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>Dépôt de réception</Label>
            <Select value={warehouseId} onValueChange={setWarehouseId}>
              <SelectTrigger className="h-11 md:h-9">
                <SelectValue placeholder="Choisir un dépôt" />
              </SelectTrigger>
              <SelectContent>
                {warehouses.map((w) => (
                  <SelectItem key={w.id} value={w.id}>
                    {w.code} — {w.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Fournisseur (optionnel)</Label>
            <Select value={supplierId} onValueChange={setSupplierId}>
              <SelectTrigger className="h-11 md:h-9">
                <SelectValue placeholder="Sans fournisseur" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                {suppliers.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Bon de livraison, commentaires…"
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">Lignes d&apos;articles</span>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-10"
          onClick={() => setLines((prev) => [...prev, newLine()])}
        >
          <Plus />
          Ajouter
        </Button>
      </div>

      <div className="space-y-4">
        {lines.map((line, index) => {
          const article = line.article_id
            ? articleMap.get(line.article_id)
            : undefined;
          const serialized = article?.tracking_mode === "SERIALIZED";
          return (
            <Card key={line.key}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Ligne {index + 1}
                  {article ? (
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                      {TRACKING_MODE_LABELS[article.tracking_mode]}
                    </span>
                  ) : null}
                </CardTitle>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="touch-target"
                  onClick={() =>
                    setLines((prev) =>
                      prev.length > 1 ? prev.filter((l) => l.key !== line.key) : prev,
                    )
                  }
                  disabled={lines.length === 1}
                  aria-label="Supprimer la ligne"
                >
                  <Trash2 className="size-4" />
                </Button>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2 md:col-span-2">
                  <Label>Article</Label>
                  <Select
                    value={line.article_id || undefined}
                    onValueChange={(v) => updateLine(line.key, { article_id: v })}
                  >
                    <SelectTrigger className="h-11 md:h-9">
                      <SelectValue placeholder="Sélectionner un article" />
                    </SelectTrigger>
                    <SelectContent>
                      {articles.map((a) => (
                        <SelectItem key={a.id} value={a.id}>
                          {a.ref} — {a.designation}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>État</Label>
                  <Select
                    value={line.condition}
                    onValueChange={(v) =>
                      updateLine(line.key, {
                        condition: v as EquipmentCondition,
                      })
                    }
                  >
                    <SelectTrigger className="h-11 md:h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(
                        Object.keys(CONDITION_LABELS) as EquipmentCondition[]
                      ).map((c) => (
                        <SelectItem key={c} value={c}>
                          {CONDITION_LABELS[c]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`qty-${line.key}`}>Quantité</Label>
                  <Input
                    id={`qty-${line.key}`}
                    type="number"
                    min={0.001}
                    step="any"
                    inputMode="decimal"
                    className="h-11 md:h-9"
                    value={line.quantity}
                    onChange={(e) =>
                      updateLine(line.key, { quantity: e.target.value })
                    }
                  />
                </div>
                {serialized ? (
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor={`serial-${line.key}`}>
                      Numéros de série (un par ligne)
                    </Label>
                    <Textarea
                      id={`serial-${line.key}`}
                      value={line.serial_numbers}
                      onChange={(e) =>
                        updateLine(line.key, { serial_numbers: e.target.value })
                      }
                      rows={4}
                      placeholder={"SN-001\nSN-002"}
                    />
                  </div>
                ) : null}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <FormStickyActions
        loading={loading}
        submitLabel="Enregistrer l'entrée"
        onCancel={() => router.back()}
      />
    </form>
  );
}