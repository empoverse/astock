"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { notifyError, notifySuccess } from "@/lib/notify";
import { adjustStockAction } from "@/lib/actions/inventory";
import { CONDITION_LABELS } from "@/lib/constants";
import type { EquipmentCondition } from "@/types/database";
import { ArticleBarcodeScan } from "@/components/barcode/article-barcode-scan";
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
import { FormStickyActions } from "@/components/inventory/form-sticky-actions";
import type { ArticleOption, WarehouseOption } from "./types";

export function AdjustStockForm({
  warehouses,
  articles,
  defaults,
}: {
  warehouses: WarehouseOption[];
  articles: ArticleOption[];
  defaults?: {
    warehouse_id?: string;
    article_id?: string;
    condition?: EquipmentCondition;
  };
}) {
  const router = useRouter();
  const [warehouseId, setWarehouseId] = useState(
    defaults?.warehouse_id ?? warehouses[0]?.id ?? "",
  );
  const [articleId, setArticleId] = useState(defaults?.article_id ?? "");
  const [condition, setCondition] = useState<EquipmentCondition>(
    defaults?.condition ?? "NEW",
  );
  const [newQuantity, setNewQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!warehouseId || !articleId) {
      notifyError(new Error("Dépôt et article requis."), "Champs incomplets", "Sélectionnez le dépôt et l'article à corriger.");
      return;
    }
    const qty = Number(newQuantity);
    if (!Number.isFinite(qty) || qty < 0) {
      notifyError(new Error("Nouvelle quantité invalide."), "Quantité invalide", "La nouvelle quantité doit être ≥ 0.");
      return;
    }
    if (reason.trim().length < 2) {
      notifyError(new Error("Motif requis."), "Motif manquant", "Indiquez pourquoi vous corrigez le solde.");
      return;
    }

    setLoading(true);
    try {
      const movementId = await adjustStockAction({
        warehouse_id: warehouseId,
        article_id: articleId,
        condition,
        new_quantity: qty,
        reason: reason.trim(),
      });
      notifySuccess("Ajustement enregistré", { description: "Le solde a été corrigé.", next: "Le mouvement d'ajustement est consultable dans l'historique." });
      router.push(`/mouvements/${movementId}`);
      router.refresh();
    } catch (err) {
      notifyError(err, "Échec de l'ajustement", "Vérifiez le motif et vos droits gestionnaire.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="max-w-xl space-y-6 pb-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Correction de stock</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="space-y-2">
            <Label>Dépôt</Label>
            <Select value={warehouseId} onValueChange={setWarehouseId}>
              <SelectTrigger className="h-11 md:h-9">
                <SelectValue placeholder="Dépôt" />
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
            <div className="flex items-center justify-between gap-2">
              <Label>Article</Label>
              <ArticleBarcodeScan
                articles={articles}
                label="Scanner"
                onArticle={(article) => setArticleId(article.id)}
              />
            </div>
            <Select value={articleId || undefined} onValueChange={setArticleId}>
              <SelectTrigger>
                <SelectValue placeholder="Article" />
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
              value={condition}
              onValueChange={(v) => setCondition(v as EquipmentCondition)}
            >
              <SelectTrigger className="h-11 md:h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(CONDITION_LABELS) as EquipmentCondition[]).map(
                  (c) => (
                    <SelectItem key={c} value={c}>
                      {CONDITION_LABELS[c]}
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="new_quantity">Nouvelle quantité</Label>
            <Input
              id="new_quantity"
              type="number"
              min={0}
              step="any"
              inputMode="decimal"
              className="h-11 md:h-9"
              value={newQuantity}
              onChange={(e) => setNewQuantity(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="reason">Motif</Label>
            <Input
              id="reason"
              className="h-11 md:h-9"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
              placeholder="Écart inventaire, casse constatée…"
            />
          </div>
        </CardContent>
      </Card>
      <FormStickyActions
        loading={loading}
        submitLabel="Appliquer l'ajustement"
        onCancel={() => router.back()}
      />
    </form>
  );
}