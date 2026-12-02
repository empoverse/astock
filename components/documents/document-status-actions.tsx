"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { setGeneratedDocumentStatusAction } from "@/lib/actions/documents";
import { notifyError, notifySuccess } from "@/lib/notify";
import type { GeneratedDocumentStatus } from "@/types/database";
import { Button } from "@/components/ui/button";

export function DocumentStatusActions({
  id,
  status,
}: {
  id: string;
  status: GeneratedDocumentStatus;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function setStatus(next: GeneratedDocumentStatus) {
    setBusy(true);
    try {
      await setGeneratedDocumentStatusAction(id, next);
      notifySuccess("Statut document mis à jour");
      router.refresh();
    } catch (err) {
      notifyError(err, "Mise à jour impossible");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      {status !== "PENDING_APPROVAL" ? (
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => void setStatus("PENDING_APPROVAL")}
        >
          Soumettre
        </Button>
      ) : null}
      {status !== "APPROVED" ? (
        <Button
          size="sm"
          disabled={busy}
          onClick={() => void setStatus("APPROVED")}
        >
          Approuver
        </Button>
      ) : null}
      {status !== "REJECTED" ? (
        <Button
          size="sm"
          variant="destructive"
          disabled={busy}
          onClick={() => void setStatus("REJECTED")}
        >
          Rejeter
        </Button>
      ) : null}
    </div>
  );
}
