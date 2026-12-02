"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { adjustStockAction } from "@/lib/actions/inventory";
import { CONDITION_LABELS } from "@/lib/constants";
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
      toast.error("Dépôt et article requis.");
      return;
    }
    const qty = Number(newQuantity);
    if (!Number.isFinite(qty) || qty < 0) {
      toast.error("Nouvelle quantité invalide.");
      return;
    }
    if (reason.trim().length < 2) {
      toast.error("Motif requis.");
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
      toast.success("Ajustement enregistré.");
      router.push(`/mouvements/${movementId}`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec de l'ajustement.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="max-w-xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Correction de stock</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="space-y-2">
            <Label>Dépôt</Label>
            <Select value={warehouseId} onValueChange={setWarehouseId}>
              <SelectTrigger>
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
            <Label>Article</Label>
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
              <SelectTrigger>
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
              value={newQuantity}
              onChange={(e) => setNewQuantity(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="reason">Motif</Label>
            <Input
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
              placeholder="Écart inventaire, casse constatée…"
            />
          </div>
        </CardContent>
      </Card>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Annuler
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? "Enregistrement…" : "Appliquer l'ajustement"}
        </Button>
      </div>
    </form>
  );
}