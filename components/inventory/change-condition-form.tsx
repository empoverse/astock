"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { changeConditionAction } from "@/lib/actions/inventory";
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

export function ChangeConditionForm({
  equipmentUnitId,
  currentCondition,
}: {
  equipmentUnitId: string;
  currentCondition: EquipmentCondition;
}) {
  const router = useRouter();
  const [condition, setCondition] = useState<EquipmentCondition>(currentCondition);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (condition === currentCondition) {
      toast.error("Choisissez un nouvel état.");
      return;
    }
    if (reason.trim().length < 2) {
      toast.error("Motif requis.");
      return;
    }
    setLoading(true);
    try {
      await changeConditionAction(equipmentUnitId, condition, reason.trim());
      toast.success("État mis à jour.");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec du changement.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Changer l&apos;état</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="grid gap-4">
          <div className="space-y-2">
            <Label>Nouvel état</Label>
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
            <Label htmlFor="reason">Motif</Label>
            <Input
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
              placeholder="Contrôle qualité, dommage constaté…"
            />
          </div>
          <Button type="submit" disabled={loading}>
            {loading ? "Enregistrement…" : "Enregistrer"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}