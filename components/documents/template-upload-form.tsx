"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { uploadDocumentTemplateAction } from "@/lib/actions/documents";
import { DOCUMENT_TEMPLATE_KIND_LABELS, MERGE_FIELD_CATALOG } from "@/lib/constants";
import { notifyError, notifySuccess } from "@/lib/notify";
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

export function TemplateUploadForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [kind, setKind] = useState<keyof typeof DOCUMENT_TEMPLATE_KIND_LABELS>(
    "MISSION_ORDER",
  );

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    fd.set("kind", kind);
    fd.set("field_mapping", "{}");
    setLoading(true);
    try {
      await uploadDocumentTemplateAction(fd);
      notifySuccess("Modèle Word enregistré", {
        description: "Les placeholders {champ} ont été détectés automatiquement.",
        next: "Créez une intervention puis générez les ordres.",
      });
      form.reset();
      router.refresh();
    } catch (err) {
      notifyError(err, "Upload impossible");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="space-y-4 rounded-xl border bg-card p-4" onSubmit={onSubmit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="code">Code</Label>
          <Input id="code" name="code" required placeholder="OM-STANDARD" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="name">Nom</Label>
          <Input id="name" name="name" required placeholder="Ordre de mission SRM" />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Type</Label>
        <Select
          value={kind}
          onValueChange={(v) =>
            setKind(v as keyof typeof DOCUMENT_TEMPLATE_KIND_LABELS)
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(
              Object.keys(
                DOCUMENT_TEMPLATE_KIND_LABELS,
              ) as (keyof typeof DOCUMENT_TEMPLATE_KIND_LABELS)[]
            ).map((key) => (
              <SelectItem key={key} value={key}>
                {DOCUMENT_TEMPLATE_KIND_LABELS[key]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" name="description" rows={2} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="file">Fichier Word (.docx)</Label>
        <Input
          id="file"
          name="file"
          type="file"
          accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          required
        />
        <p className="text-xs text-muted-foreground">
          Utilisez des balises {"{employee_full_name}"}, {"{destination}"}, etc.
          dans le modèle officiel.
        </p>
      </div>
      <details className="rounded-lg border bg-muted/30 p-3 text-xs">
        <summary className="cursor-pointer font-medium">
          Champs disponibles ({MERGE_FIELD_CATALOG.length})
        </summary>
        <ul className="mt-2 columns-1 gap-2 sm:columns-2">
          {MERGE_FIELD_CATALOG.map((field) => (
            <li key={field.key} className="break-inside-avoid py-0.5">
              <code className="rounded bg-background px-1">
                {"{"}
                {field.key}
                {"}"}
              </code>{" "}
              — {field.label}
            </li>
          ))}
        </ul>
      </details>
      <Button type="submit" disabled={loading} className="w-full sm:w-auto">
        {loading ? "Envoi…" : "Déposer le modèle"}
      </Button>
    </form>
  );
}
