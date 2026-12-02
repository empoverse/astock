"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FileOutput } from "lucide-react";
import { generateMissionOrdersAction } from "@/lib/actions/documents";
import { notifyError, notifySuccess } from "@/lib/notify";
import type { DocumentTemplate } from "@/types/database";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function GenerateOrdersButton({
  interventionId,
  templates,
  employeeCount,
}: {
  interventionId: string;
  templates: DocumentTemplate[];
  employeeCount: number;
}) {
  const router = useRouter();
  const active = templates.filter(
    (t) => t.is_active && t.kind === "MISSION_ORDER",
  );
  const [open, setOpen] = useState(false);
  const [templateId, setTemplateId] = useState(active[0]?.id ?? "");
  const [loading, setLoading] = useState(false);

  async function generate() {
    if (!templateId) {
      notifyError(new Error("Choisissez un modèle Word"), "Modèle manquant");
      return;
    }
    setLoading(true);
    try {
      const ids = await generateMissionOrdersAction({
        intervention_id: interventionId,
        template_id: templateId,
      });
      notifySuccess("Ordres de mission générés", {
        description: `${ids.length} document(s) Word + PDF créés.`,
        next: "Retrouvez-les dans Documents ou téléchargez-les ci-dessous après actualisation.",
      });
      setOpen(false);
      router.refresh();
      router.push("/documents?tab=generated");
    } catch (err) {
      notifyError(err, "Génération impossible");
    } finally {
      setLoading(false);
    }
  }

  if (active.length === 0) {
    return (
      <Button variant="outline" asChild>
        <a href="/documents">Déposer un modèle Word</a>
      </Button>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button disabled={employeeCount === 0}>
          <FileOutput />
          Générer ordres de mission
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Génération des ordres</DialogTitle>
          <DialogDescription>
            Un fichier Word (mise en page du modèle) et un PDF sont créés pour
            chaque agent — sans Excel.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Select value={templateId} onValueChange={setTemplateId}>
            <SelectTrigger>
              <SelectValue placeholder="Modèle" />
            </SelectTrigger>
            <SelectContent>
              {active.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            {employeeCount} agent{employeeCount > 1 ? "s" : ""} → {employeeCount}{" "}
            document{employeeCount > 1 ? "s" : ""}
          </p>
          <Button
            className="w-full"
            disabled={loading || !templateId}
            onClick={() => void generate()}
          >
            {loading ? "Génération…" : "Lancer la génération"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
