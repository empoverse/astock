"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { updateInterventionStatusAction } from "@/lib/actions/interventions";
import { INTERVENTION_STATUS_LABELS } from "@/lib/constants";
import { notifyError, notifySuccess } from "@/lib/notify";
import type { InterventionStatus } from "@/types/database";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function InterventionStatusUpdater({
  id,
  status,
}: {
  id: string;
  status: InterventionStatus;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  return (
    <Select
      value={status}
      disabled={busy}
      onValueChange={(value) => {
        setBusy(true);
        void updateInterventionStatusAction(id, value as InterventionStatus)
          .then(() => {
            notifySuccess("Statut mis à jour");
            router.refresh();
          })
          .catch((err) => notifyError(err, "Mise à jour impossible"))
          .finally(() => setBusy(false));
      }}
    >
      <SelectTrigger className="w-full sm:w-48">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {(Object.keys(INTERVENTION_STATUS_LABELS) as InterventionStatus[]).map(
          (key) => (
            <SelectItem key={key} value={key}>
              {INTERVENTION_STATUS_LABELS[key]}
            </SelectItem>
          ),
        )}
      </SelectContent>
    </Select>
  );
}
