"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  completeInventorySession,
  updateInventoryCount,
} from "@/lib/actions/inventory-sessions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatQuantity } from "@/lib/format";

type Item = {
  id: string;
  ref: string;
  designation: string;
  unit: string;
  conditionLabel: string;
  expected: number;
  counted: number | null;
};

export function InventoryCountForm({
  sessionId,
  status,
  items,
}: {
  sessionId: string;
  status: string;
  items: Item[];
}) {
  const router = useRouter();
  const [saving, setSaving] = useState<string | null>(null);
  const editable = status === "IN_PROGRESS" || status === "DRAFT";

  async function saveCount(itemId: string, value: string) {
    const qty = Number(value);
    if (Number.isNaN(qty) || qty < 0) {
      toast.error("Quantité invalide");
      return;
    }
    setSaving(itemId);
    try {
      await updateInventoryCount(itemId, qty);
      toast.success("Comptage enregistré");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    } finally {
      setSaving(null);
    }
  }

  async function complete() {
    try {
      await completeInventorySession(sessionId);
      toast.success("Inventaire clôturé");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    }
  }

  return (
    <div className="space-y-4">
      {editable ? (
        <div className="flex justify-end">
          <Button onClick={complete}>Clôturer l&apos;inventaire</Button>
        </div>
      ) : null}
      <div className="rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Réf.</TableHead>
              <TableHead>Désignation</TableHead>
              <TableHead>État</TableHead>
              <TableHead>Attendu</TableHead>
              <TableHead>Compté</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-mono text-xs">{item.ref}</TableCell>
                <TableCell>{item.designation}</TableCell>
                <TableCell>{item.conditionLabel}</TableCell>
                <TableCell>{formatQuantity(item.expected, item.unit)}</TableCell>
                <TableCell>
                  {editable ? (
                    <Input
                      type="number"
                      min={0}
                      step="0.001"
                      className="w-28"
                      defaultValue={item.counted ?? ""}
                      disabled={saving === item.id}
                      onBlur={(e) => {
                        if (e.target.value !== "") {
                          void saveCount(item.id, e.target.value);
                        }
                      }}
                    />
                  ) : (
                    formatQuantity(item.counted, item.unit)
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
