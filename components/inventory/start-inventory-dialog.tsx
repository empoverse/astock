"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { notifyError, notifySuccess } from "@/lib/notify";
import { startInventorySession } from "@/lib/actions/inventory-sessions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function StartInventoryDialog({
  warehouses,
}: {
  warehouses: Array<{ id: string; name: string; code: string }>;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setLoading(true);
    try {
      const id = await startInventorySession(
        String(fd.get("warehouse_id")),
        String(fd.get("notes") || "") || undefined,
      );
      notifySuccess("Session d'inventaire démarrée", { description: "Vous pouvez saisir les comptages.", next: "Complétez chaque ligne puis clôturez la session." });
      setOpen(false);
      router.push(`/inventaires/${id}`);
    } catch (err) {
      notifyError(err, "Impossible de démarrer", "Choisissez un dépôt actif et réessayez.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>Nouvel inventaire</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Démarrer un inventaire</DialogTitle>
        </DialogHeader>
        <form className="space-y-4" onSubmit={onSubmit}>
          <div className="space-y-2">
            <Label htmlFor="warehouse_id">Dépôt</Label>
            <select
              id="warehouse_id"
              name="warehouse_id"
              required
              className="flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
            >
              <option value="">Sélectionner…</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.code} — {w.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" name="notes" rows={3} />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={loading}>
              {loading ? "Création…" : "Démarrer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
