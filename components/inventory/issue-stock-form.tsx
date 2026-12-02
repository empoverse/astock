"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { issueStockAction } from "@/lib/actions/inventory";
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
import { Textarea } from "@/components/ui/textarea";
import type { ArticleOption, WarehouseOption } from "./types";

const ISSUE_CONDITIONS: EquipmentCondition[] = ["NEW", "USED_FUNCTIONAL"];

type LineState = {
  key: string;
  article_id: string;
  condition: "NEW" | "USED_FUNCTIONAL";
  quantity: string;
};

function newLine(): LineState {
  return {
    key: crypto.randomUUID(),
    article_id: "",
    condition: "NEW",
    quantity: "1",
  };
}

export function IssueStockForm({
  warehouses,
  articles,
}: {
  warehouses: WarehouseOption[];
  articles: ArticleOption[];
}) {
  const router = useRouter();
  const [warehouseId, setWarehouseId] = useState(warehouses[0]?.id ?? "");
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<LineState[]>([newLine()]);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!warehouseId) {
      toast.error("Sélectionnez un dépôt.");
      return;
    }
    if (reason.trim().length < 2) {
      toast.error("Indiquez un motif de sortie.");
      return;
    }

    const items = [];
    for (const line of lines) {
      if (!line.article_id) {
        toast.error("Chaque ligne doit avoir un article.");
        return;
      }
      const qty = Number(line.quantity);
      if (!Number.isFinite(qty) || qty <= 0) {
        toast.error("Quantité invalide.");
        return;
      }
      items.push({
        article_id: line.article_id,
        condition: line.condition,
        quantity: qty,
      });
    }

    setLoading(true);
    try {
      const movementId = await issueStockAction({
        warehouse_id: warehouseId,
        reason: reason.trim(),
        notes: notes.trim() || null,
        items,
      });
      toast.success("Sortie enregistrée.");
      router.push(`/mouvements/${movementId}`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec de la sortie.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Informations générales</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label>Dépôt</Label>
            <Select value={warehouseId} onValueChange={setWarehouseId}>
              <SelectTrigger>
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
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="reason">Motif de sortie</Label>
            <Input
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Livraison agence, pose chantier…"
              required
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">Articles à sortir</span>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setLines((prev) => [...prev, newLine()])}
        >
          <Plus />
          Ajouter une ligne
        </Button>
      </div>

      <div className="space-y-4">
        {lines.map((line, index) => (
          <Card key={line.key}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Ligne {index + 1}</CardTitle>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={lines.length === 1}
                onClick={() =>
                  setLines((prev) => prev.filter((l) => l.key !== line.key))
                }
              >
                <Trash2 className="size-4" />
              </Button>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2 sm:col-span-3">
                <Label>Article</Label>
                <Select
                  value={line.article_id || undefined}
                  onValueChange={(v) =>
                    setLines((prev) =>
                      prev.map((l) =>
                        l.key === line.key ? { ...l, article_id: v } : l,
                      ),
                    )
                  }
                >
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
                  value={line.condition}
                  onValueChange={(v) =>
                    setLines((prev) =>
                      prev.map((l) =>
                        l.key === line.key
                          ? { ...l, condition: v as LineState["condition"] }
                          : l,
                      ),
                    )
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ISSUE_CONDITIONS.map((c) => (
                      <SelectItem key={c} value={c}>
                        {CONDITION_LABELS[c]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Quantité</Label>
                <Input
                  type="number"
                  min={0.001}
                  step="any"
                  value={line.quantity}
                  onChange={(e) =>
                    setLines((prev) =>
                      prev.map((l) =>
                        l.key === line.key
                          ? { ...l, quantity: e.target.value }
                          : l,
                      ),
                    )
                  }
                />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Annuler
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? "Enregistrement…" : "Valider la sortie"}
        </Button>
      </div>
    </form>
  );
}