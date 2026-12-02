"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { notifyError, notifySuccess } from "@/lib/notify";
import {
  approveTransferAction,
  confirmReceptionAction,
  dispatchTransferAction,
  rejectTransferAction,
  submitTransferAction,
} from "@/lib/actions/inventory";
import { formatQuantity } from "@/lib/format";
import type { TransferItem, TransferStatus } from "@/types/database";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type ReceptionLine = {
  transfer_item_id: string;
  quantity_received: string;
  quantity_damaged: string;
  notes: string;
  label: string;
  max: number;
};

export function TransferWorkflow({
  transferId,
  status,
  items,
}: {
  transferId: string;
  status: TransferStatus;
  items: TransferItem[];
}) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [receptionOpen, setReceptionOpen] = useState(false);
  const [receptionLines, setReceptionLines] = useState<ReceptionLine[]>(() =>
    items.map((item) => {
      const article = Array.isArray(item.articles)
        ? item.articles[0]
        : item.articles;
      const pending = Math.max(
        0,
        Number(item.quantity_dispatched) - Number(item.quantity_received),
      );
      return {
        transfer_item_id: item.id,
        quantity_received: String(pending || item.quantity_dispatched),
        quantity_damaged: "0",
        notes: "",
        label: article
          ? `${article.ref} — ${article.designation}`
          : item.article_id,
        max: pending || Number(item.quantity_dispatched),
      };
    }),
  );

  async function run(
    action: () => Promise<void>,
    key: string,
    success: string,
    next = "Actualisez la fiche pour voir le nouvel état.",
  ) {
    setLoading(key);
    try {
      await action();
      notifySuccess(success, { next });
      router.refresh();
    } catch (err) {
      notifyError(err, "Action impossible", "Vérifiez le statut du transfert et vos droits.");
    } finally {
      setLoading(null);
    }
  }

  async function confirmReception() {
    const payload: Array<{
      transfer_item_id: string;
      quantity_received: number;
      quantity_damaged: number;
      notes?: string;
    }> = [];
    for (const line of receptionLines) {
      const recv = Number(line.quantity_received);
      const dmg = Number(line.quantity_damaged);
      if (!Number.isFinite(recv) || recv < 0 || !Number.isFinite(dmg) || dmg < 0) {
        notifyError(new Error("Quantités de réception invalides."), "Quantités invalides", "Saisissez des nombres ≥ 0 pour reçu et endommagé.");
        return;
      }
      if (recv + dmg <= 0) continue;
      payload.push({
        transfer_item_id: line.transfer_item_id,
        quantity_received: recv,
        quantity_damaged: dmg,
        notes: line.notes.trim() || undefined,
      });
    }
    if (payload.length === 0) {
      notifyError(new Error("Indiquez au moins une quantité reçue."), "Aucune quantité", "Renseignez au moins une ligne avant de confirmer.");
      return;
    }
    await run(
      () => confirmReceptionAction(transferId, payload),
      "reception",
      "Réception confirmée.",
    );
    setReceptionOpen(false);
  }

  return (
  <div className="flex flex-wrap gap-2">
    {status === "DRAFT" ? (
      <Button
        disabled={!!loading}
        onClick={() =>
          run(
            () => submitTransferAction(transferId),
            "submit",
            "Transfert soumis pour approbation.",
          )
        }
      >
        {loading === "submit" ? "Envoi…" : "Soumettre"}
      </Button>
    ) : null}

    {status === "PENDING_APPROVAL" ? (
      <>
        <Button
          disabled={!!loading}
          onClick={() =>
            run(
              () => approveTransferAction(transferId),
              "approve",
              "Transfert approuvé.",
            )
          }
        >
          {loading === "approve" ? "Approbation…" : "Approuver"}
        </Button>
        <Button
          variant="destructive"
          disabled={!!loading}
          onClick={() => setRejectOpen(true)}
        >
          Rejeter
        </Button>
      </>
    ) : null}

    {status === "APPROVED" ? (
      <Button
        disabled={!!loading}
        onClick={() =>
          run(
            () => dispatchTransferAction(transferId),
            "dispatch",
            "Transfert expédié.",
          )
        }
      >
        {loading === "dispatch" ? "Expédition…" : "Expédier"}
      </Button>
    ) : null}

    {status === "IN_TRANSIT" || status === "PARTIALLY_RECEIVED" ? (
      <Button disabled={!!loading} onClick={() => setReceptionOpen(true)}>
        Confirmer réception
      </Button>
    ) : null}

    <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rejeter le transfert</DialogTitle>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="reject_reason">Motif</Label>
          <Textarea
            id="reject_reason"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            rows={3}
            placeholder="Motif du rejet…"
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setRejectOpen(false)}>
            Annuler
          </Button>
          <Button
            variant="destructive"
            disabled={rejectReason.trim().length < 2 || !!loading}
            onClick={() =>
              run(
                async () => {
                  await rejectTransferAction(transferId, rejectReason.trim());
                  setRejectOpen(false);
                  setRejectReason("");
                },
                "reject",
                "Transfert rejeté.",
              )
            }
          >
            Confirmer le rejet
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog open={receptionOpen} onOpenChange={setReceptionOpen}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Confirmer la réception</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {receptionLines.map((line, index) => (
            <div key={line.transfer_item_id} className="rounded-lg border p-3">
              <p className="text-sm font-medium">{line.label}</p>
              <p className="text-xs text-muted-foreground">
                Reste à recevoir : {formatQuantity(line.max)}
              </p>
              <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label>Qté reçue</Label>
                  <Input
                    type="number"
                    min={0}
                    step="any"
                    value={line.quantity_received}
                    onChange={(e) =>
                      setReceptionLines((prev) =>
                        prev.map((l, i) =>
                          i === index
                            ? { ...l, quantity_received: e.target.value }
                            : l,
                        ),
                      )
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label>Qté endommagée</Label>
                  <Input
                    type="number"
                    min={0}
                    step="any"
                    value={line.quantity_damaged}
                    onChange={(e) =>
                      setReceptionLines((prev) =>
                        prev.map((l, i) =>
                          i === index
                            ? { ...l, quantity_damaged: e.target.value }
                            : l,
                        ),
                      )
                    }
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setReceptionOpen(false)}>
            Annuler
          </Button>
          <Button disabled={loading === "reception"} onClick={confirmReception}>
            {loading === "reception" ? "Enregistrement…" : "Valider"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
  );
}