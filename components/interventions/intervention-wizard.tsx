"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createInterventionAction } from "@/lib/actions/interventions";
import { notifyError, notifySuccess } from "@/lib/notify";
import {
  INTERVENTION_PRIORITY_LABELS,
  INTERVENTION_STATUS_LABELS,
} from "@/lib/constants";
import type { Agency, Employee, Vehicle } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { clearFormDraft, useFormDraft } from "@/hooks/use-form-draft";

const STEPS = [
  "Informations",
  "Équipe",
  "Ressources",
  "Mission",
  "Confirmation",
] as const;

const DRAFT_KEY = "astock:draft:intervention";

type Draft = {
  step: number;
  title: string;
  intervention_date: string;
  agency_id: string;
  priority: keyof typeof INTERVENTION_PRIORITY_LABELS;
  destination: string;
  supervisor_employee_id: string;
  employee_ids: string[];
  vehicle_id: string;
  objective: string;
  description: string;
  notes: string;
  status: keyof typeof INTERVENTION_STATUS_LABELS;
};

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function InterventionWizard({
  agencies,
  employees,
  vehicles,
}: {
  agencies: Agency[];
  employees: Employee[];
  vehicles: Vehicle[];
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState("");
  const [interventionDate, setInterventionDate] = useState(todayIso());
  const [agencyId, setAgencyId] = useState(agencies[0]?.id ?? "");
  const [priority, setPriority] =
    useState<keyof typeof INTERVENTION_PRIORITY_LABELS>("NORMAL");
  const [destination, setDestination] = useState("");
  const [supervisorId, setSupervisorId] = useState("");
  const [employeeIds, setEmployeeIds] = useState<string[]>([]);
  const [vehicleId, setVehicleId] = useState("");
  const [objective, setObjective] = useState("");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] =
    useState<keyof typeof INTERVENTION_STATUS_LABELS>("PLANNED");

  const draft: Draft = {
    step,
    title,
    intervention_date: interventionDate,
    agency_id: agencyId,
    priority,
    destination,
    supervisor_employee_id: supervisorId,
    employee_ids: employeeIds,
    vehicle_id: vehicleId,
    objective,
    description,
    notes,
    status,
  };

  useFormDraft(DRAFT_KEY, draft, (d) => {
    setStep(d.step ?? 0);
    setTitle(d.title ?? "");
    setInterventionDate(d.intervention_date || todayIso());
    setAgencyId(d.agency_id ?? agencies[0]?.id ?? "");
    setPriority(d.priority ?? "NORMAL");
    setDestination(d.destination ?? "");
    setSupervisorId(d.supervisor_employee_id ?? "");
    setEmployeeIds(d.employee_ids ?? []);
    setVehicleId(d.vehicle_id ?? "");
    setObjective(d.objective ?? "");
    setDescription(d.description ?? "");
    setNotes(d.notes ?? "");
    setStatus(d.status ?? "PLANNED");
  });

  const selectedEmployees = useMemo(
    () => employees.filter((e) => employeeIds.includes(e.id)),
    [employees, employeeIds],
  );

  function toggleEmployee(id: string) {
    setEmployeeIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function validateStep(current: number) {
    if (current === 0) {
      if (title.trim().length < 2) {
        notifyError(new Error("Titre requis"), "Informations incomplètes");
        return false;
      }
      if (!interventionDate) {
        notifyError(new Error("Date requise"), "Informations incomplètes");
        return false;
      }
    }
    if (current === 1 && employeeIds.length === 0) {
      notifyError(
        new Error("Ajoutez au moins un agent"),
        "Équipe incomplète",
        "Les ordres de mission sont générés par agent.",
      );
      return false;
    }
    return true;
  }

  async function submit() {
    setLoading(true);
    try {
      const id = await createInterventionAction({
        title: title.trim(),
        intervention_date: interventionDate,
        agency_id: agencyId || null,
        priority,
        destination: destination.trim() || null,
        supervisor_employee_id: supervisorId || null,
        employee_ids: employeeIds,
        vehicle_id: vehicleId || null,
        objective: objective.trim() || null,
        description: description.trim() || null,
        notes: notes.trim() || null,
        status,
      });
      clearFormDraft(DRAFT_KEY);
      notifySuccess("Intervention créée", {
        description: "Vous pouvez générer les ordres de mission depuis la fiche.",
      });
      router.push(`/interventions/${id}`);
      router.refresh();
    } catch (err) {
      notifyError(err, "Création impossible");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4 pb-4">
      <ol className="flex gap-1 overflow-x-auto pb-1">
        {STEPS.map((label, index) => (
          <li key={label} className="min-w-0 flex-1">
            <button
              type="button"
              className={`w-full rounded-lg px-2 py-2 text-center text-[11px] font-medium touch-manipulation ${
                index === step
                  ? "bg-primary text-primary-foreground"
                  : index < step
                    ? "bg-muted text-foreground"
                    : "bg-muted/50 text-muted-foreground"
              }`}
              onClick={() => {
                if (index < step) setStep(index);
              }}
            >
              {index + 1}. {label}
            </button>
          </li>
        ))}
      </ol>

      <div className="space-y-4 rounded-xl border bg-card p-4">
        {step === 0 ? (
          <>
            <div className="space-y-2">
              <Label htmlFor="title">Titre</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Pose compteurs — quartier …"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="date">Date</Label>
                <Input
                  id="date"
                  type="date"
                  value={interventionDate}
                  onChange={(e) => setInterventionDate(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Priorité</Label>
                <Select
                  value={priority}
                  onValueChange={(v) =>
                    setPriority(v as keyof typeof INTERVENTION_PRIORITY_LABELS)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(
                      Object.keys(
                        INTERVENTION_PRIORITY_LABELS,
                      ) as (keyof typeof INTERVENTION_PRIORITY_LABELS)[]
                    ).map((key) => (
                      <SelectItem key={key} value={key}>
                        {INTERVENTION_PRIORITY_LABELS[key]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Agence</Label>
              <Select
                value={agencyId || "none"}
                onValueChange={(v) => setAgencyId(v === "none" ? "" : v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Agence" />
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
            <div className="space-y-2">
              <Label htmlFor="destination">Destination</Label>
              <Input
                id="destination"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="Lieu / chantier"
              />
            </div>
          </>
        ) : null}

        {step === 1 ? (
          <>
            <div className="space-y-2">
              <Label>Responsable</Label>
              <Select
                value={supervisorId || "none"}
                onValueChange={(v) => setSupervisorId(v === "none" ? "" : v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choisir" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">—</SelectItem>
                  {employees.map((e) => (
                    <SelectItem key={e.id} value={e.id}>
                      {e.full_name} ({e.matricule})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Agents ({employeeIds.length})</Label>
              <ul className="max-h-72 divide-y overflow-y-auto rounded-xl border">
                {employees.length === 0 ? (
                  <li className="px-3 py-4 text-sm text-muted-foreground">
                    Aucun agent. Ajoutez-en depuis Documents → Agents (saisie
                    manuelle ou import Excel optionnel).
                  </li>
                ) : (
                  employees.map((e) => {
                    const checked = employeeIds.includes(e.id);
                    return (
                      <li key={e.id}>
                        <label className="flex cursor-pointer items-center gap-3 px-3 py-3 touch-manipulation">
                          <input
                            type="checkbox"
                            className="size-5"
                            checked={checked}
                            onChange={() => toggleEmployee(e.id)}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-medium">
                              {e.full_name}
                            </span>
                            <span className="block text-xs text-muted-foreground">
                              {e.matricule}
                              {e.job_title ? ` · ${e.job_title}` : ""}
                            </span>
                          </span>
                        </label>
                      </li>
                    );
                  })
                )}
              </ul>
            </div>
          </>
        ) : null}

        {step === 2 ? (
          <div className="space-y-2">
            <Label>Véhicule</Label>
            <Select
              value={vehicleId || "none"}
              onValueChange={(v) => setVehicleId(v === "none" ? "" : v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Optionnel" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Aucun</SelectItem>
                {vehicles.map((v) => (
                  <SelectItem key={v.id} value={v.id}>
                    {v.label} — {v.plate_number}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}

        {step === 3 ? (
          <>
            <div className="space-y-2">
              <Label htmlFor="objective">Objectif</Label>
              <Textarea
                id="objective"
                rows={3}
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </>
        ) : null}

        {step === 4 ? (
          <div className="space-y-3 text-sm">
            <div className="space-y-2">
              <Label>Statut initial</Label>
              <Select
                value={status}
                onValueChange={(v) =>
                  setStatus(v as keyof typeof INTERVENTION_STATUS_LABELS)
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(
                    Object.keys(
                      INTERVENTION_STATUS_LABELS,
                    ) as (keyof typeof INTERVENTION_STATUS_LABELS)[]
                  )
                    .filter((k) => k !== "CANCELLED")
                    .map((key) => (
                      <SelectItem key={key} value={key}>
                        {INTERVENTION_STATUS_LABELS[key]}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <dl className="space-y-2 rounded-xl bg-muted/40 p-3">
              <div>
                <dt className="text-xs text-muted-foreground">Titre</dt>
                <dd className="font-medium">{title || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Date</dt>
                <dd>{interventionDate}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Destination</dt>
                <dd>{destination || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Équipe</dt>
                <dd>
                  {selectedEmployees.map((e) => e.full_name).join(", ") || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Objectif</dt>
                <dd className="whitespace-pre-wrap">{objective || "—"}</dd>
              </div>
            </dl>
            <p className="text-xs text-muted-foreground">
              Après création, générez les ordres de mission Word/PDF depuis la
              fiche — sans passer par Excel.
            </p>
          </div>
        ) : null}
      </div>

      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          className="flex-1"
          disabled={step === 0 || loading}
          onClick={() => setStep((s) => Math.max(0, s - 1))}
        >
          Précédent
        </Button>
        {step < STEPS.length - 1 ? (
          <Button
            type="button"
            className="flex-1"
            onClick={() => {
              if (!validateStep(step)) return;
              setStep((s) => Math.min(STEPS.length - 1, s + 1));
            }}
          >
            Suivant
          </Button>
        ) : (
          <Button
            type="button"
            className="flex-1"
            disabled={loading}
            onClick={() => void submit()}
          >
            {loading ? "Création…" : "Créer l'intervention"}
          </Button>
        )}
      </div>
    </div>
  );
}
