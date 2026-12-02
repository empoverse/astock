"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { notifyError, notifySuccess } from "@/lib/notify";
import { Plus, Trash2 } from "lucide-react";
import { issueStockAction } from "@/lib/actions/inventory";
import { CONDITION_LABELS } from "@/lib/constants";
import type { EquipmentCondition } from "@/types/database";
import { ArticleBarcodeScan } from "@/components/barcode/article-barcode-scan";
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
import { clearFormDraft, useFormDraft } from "@/hooks/use-form-draft";
import type { ArticleOption, WarehouseOption } from "./types";

const DRAFT_KEY = "astock:draft:issue-stock";

const ISSUE_CONDITIONS: EquipmentCondition[] = ["NEW", "USED_FUNCTIONAL"];

type LineState = {
  key: string;
  article_id: string;
  condition: "NEW" | "USED_FUNCTIONAL";
  quantity: string;
};

function newLine(key = crypto.randomUUID()): LineState {
  return {
    key,
    article_id: "",
    condition: "NEW",
    quantity: "1",
  };
}

export function IssueStockForm({
  warehouses,
  articles,
  defaults,
}: {
  warehouses: WarehouseOption[];
  articles: ArticleOption[];
  defaults?: {
    warehouseId?: string;
    articleId?: string;
    condition?: "NEW" | "USED_FUNCTIONAL";
  };
}) {
  const router = useRouter();
  const [warehouseId, setWarehouseId] = useState(
    defaults?.warehouseId && warehouses.some((w) => w.id === defaults.warehouseId)
      ? defaults.warehouseId
      : (warehouses[0]?.id ?? ""),
  );
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  // Stable key on first paint so SSR and client HTML match.
  const [lines, setLines] = useState<LineState[]>(() => {
    if (defaults?.articleId) {
      return [
        {
          key: "line-0",
          article_id: defaults.articleId,
          condition: defaults.condition ?? "NEW",
          quantity: "1",
        },
      ];
    }
    return [newLine("line-0")];
  });
  const [loading, setLoading] = useState(false);

  useFormDraft(
    DRAFT_KEY,
    { warehouseId, reason, notes, lines },
    (draft) => {
      if (defaults?.articleId) return;
      if (draft.warehouseId) setWarehouseId(draft.warehouseId);
      if (typeof draft.reason === "string") setReason(draft.reason);
      if (typeof draft.notes === "string") setNotes(draft.notes);
      if (Array.isArray(draft.lines) && draft.lines.length > 0) {
        setLines(draft.lines);
      }
    },
  );

  function applyScannedArticle(article: ArticleOption) {
    setLines((prev) => {
      const empty = prev.find((line) => !line.article_id);
      if (empty) {
        return prev.map((line) =>
          line.key === empty.key
            ? { ...line, article_id: article.id }
            : line,
        );
      }
      return [...prev, { ...newLine(), article_id: article.id }];
    });
    return true;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!warehouseId) {
      notifyError(new Error("Sélectionnez un dépôt."), "Dépôt manquant", "Choisissez le dépôt source de la sortie.");
      return;
    }
    if (reason.trim().length < 2) {
      notifyError(new Error("Indiquez un motif de sortie."), "Motif manquant", "Précisez pourquoi le stock sort (livraison, panne, etc.).");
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
      clearFormDraft(DRAFT_KEY);
      notifySuccess("Sortie enregistrée", { description: "Le stock a diminué dans le dépôt choisi.", next: "Vérifiez le mouvement créé si besoin." });
      router.push(`/mouvements/${movementId}`);
      router.refresh();
    } catch (err) {
      notifyError(err, "Échec de la sortie", "Vérifiez les quantités disponibles et vos droits.");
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
        <CardContent className="grid grid-cols-1 gap-4">
          <div className="space-y-2">
            <Label>Dépôt</Label>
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
            <Label htmlFor="reason">Motif de sortie</Label>
            <Input
              id="reason"
              className="h-11 md:h-9"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Livraison agence, pose chantier…"
              required
            />
          </div>
          <div className="space-y-2">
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

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium">Articles à sortir</span>
        <div className="flex flex-wrap gap-2">
          <ArticleBarcodeScan
            articles={articles}
            continuous
            label="Scanner"
            onArticle={(article) => applyScannedArticle(article)}
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setLines((prev) => [...prev, newLine()])}
          >
            <Plus />
            Ajouter
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        {lines.map((line, index) => (
          <Card key={line.key}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Ligne {index + 1}</CardTitle>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="touch-target"
                disabled={lines.length === 1}
                onClick={() =>
                  setLines((prev) => prev.filter((l) => l.key !== line.key))
                }
              >
                <Trash2 className="size-4" />
              </Button>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2 md:col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <Label>Article</Label>
                  <ArticleBarcodeScan
                    articles={articles}
                    label="Scanner"
                    onArticle={(article) =>
                      setLines((prev) =>
                        prev.map((l) =>
                          l.key === line.key
                            ? { ...l, article_id: article.id }
                            : l,
                        ),
                      )
                    }
                  />
                </div>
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
                  <SelectTrigger className="h-11 md:h-9">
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
              <div className="space-y-2">
                <Label>Quantité</Label>
                <Input
                  type="number"
                  min={0.001}
                  step="any"
                  inputMode="decimal"
                  className="h-11 md:h-9"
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

      <FormStickyActions
        loading={loading}
        submitLabel="Valider la sortie"
        onCancel={() => router.back()}
      />
    </form>
  );
}