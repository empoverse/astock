"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { upsertVehicleAction } from "@/lib/actions/interventions";
import { notifyError, notifySuccess } from "@/lib/notify";
import type { Agency } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function VehicleCreateForm({ agencies }: { agencies: Agency[] }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [agencyId, setAgencyId] = useState(agencies[0]?.id ?? "");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setLoading(true);
    try {
      await upsertVehicleAction({
        plate_number: fd.get("plate_number"),
        label: fd.get("label"),
        vehicle_type: fd.get("vehicle_type") || null,
        agency_id: agencyId || null,
        is_active: true,
        notes: null,
      });
      notifySuccess("Véhicule enregistré");
      e.currentTarget.reset();
      router.refresh();
    } catch (err) {
      notifyError(err, "Enregistrement impossible");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="space-y-3 rounded-xl border bg-card p-4" onSubmit={onSubmit}>
      <p className="text-sm font-medium">Nouveau véhicule</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="plate_number">Immatriculation</Label>
          <Input id="plate_number" name="plate_number" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="label">Libellé</Label>
          <Input id="label" name="label" required placeholder="Fourgon 1" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="vehicle_type">Type</Label>
          <Input id="vehicle_type" name="vehicle_type" placeholder="Utilitaire" />
        </div>
        <div className="space-y-2">
          <Label>Agence</Label>
          <Select
            value={agencyId || "none"}
            onValueChange={(v) => setAgencyId(v === "none" ? "" : v)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">—</SelectItem>
              {agencies.map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  {a.code} — {a.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <Button type="submit" disabled={loading}>
        {loading ? "…" : "Ajouter"}
      </Button>
    </form>
  );
}
