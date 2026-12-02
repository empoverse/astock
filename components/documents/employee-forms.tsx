"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { upsertEmployeeAction } from "@/lib/actions/interventions";
import { importEmployeesFromExcelAction } from "@/lib/actions/documents";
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

export function EmployeeCreateForm({ agencies }: { agencies: Agency[] }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [agencyId, setAgencyId] = useState(agencies[0]?.id ?? "");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setLoading(true);
    try {
      await upsertEmployeeAction({
        matricule: fd.get("matricule"),
        full_name: fd.get("full_name"),
        job_title: fd.get("job_title") || null,
        phone: fd.get("phone") || null,
        email: fd.get("email") || null,
        agency_id: agencyId || null,
        is_active: true,
        notes: null,
      });
      notifySuccess("Agent enregistré");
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
      <p className="text-sm font-medium">Nouvel agent (saisie directe)</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="matricule">Matricule</Label>
          <Input id="matricule" name="matricule" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="full_name">Nom complet</Label>
          <Input id="full_name" name="full_name" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="job_title">Fonction</Label>
          <Input id="job_title" name="job_title" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Téléphone</Label>
          <Input id="phone" name="phone" inputMode="tel" />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="email">E-mail</Label>
          <Input id="email" name="email" type="email" />
        </div>
        <div className="space-y-2 sm:col-span-2">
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

export function EmployeeExcelImportForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setLoading(true);
    try {
      const count = await importEmployeesFromExcelAction(fd);
      notifySuccess("Import Excel terminé", {
        description: `${count} agent(s) importé(s) / mis à jour.`,
        next: "L'Excel n'est pas requis pour générer les ordres de mission.",
      });
      e.currentTarget.reset();
      router.refresh();
    } catch (err) {
      notifyError(err, "Import impossible");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      className="space-y-3 rounded-xl border border-dashed p-4"
      onSubmit={onSubmit}
    >
      <p className="text-sm font-medium">Import Excel optionnel</p>
      <p className="text-xs text-muted-foreground">
        Colonnes : matricule | nom | fonction | téléphone | email. Utile pour
        migrer d&apos;anciens fichiers — pas nécessaire pour le publipostage.
      </p>
      <Input
        name="file"
        type="file"
        accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        required
      />
      <Button type="submit" variant="secondary" disabled={loading}>
        {loading ? "Import…" : "Importer"}
      </Button>
    </form>
  );
}
