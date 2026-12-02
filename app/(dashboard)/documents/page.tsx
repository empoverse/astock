import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { DocumentDownloadButtons } from "@/components/documents/document-download-buttons";
import { DocumentStatusActions } from "@/components/documents/document-status-actions";
import {
  EmployeeCreateForm,
  EmployeeExcelImportForm,
} from "@/components/documents/employee-forms";
import { TemplateUploadForm } from "@/components/documents/template-upload-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DOCUMENT_TEMPLATE_KIND_LABELS,
  GENERATED_DOCUMENT_STATUS_LABELS,
} from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type {
  Agency,
  DocumentTemplateKind,
  GeneratedDocumentStatus,
} from "@/types/database";

export const metadata = { title: "Documents" };

function unwrapName(
  value: { full_name?: string; name?: string } | { full_name?: string; name?: string }[] | null,
) {
  if (!value) return null;
  const row = Array.isArray(value) ? value[0] : value;
  return row?.full_name ?? row?.name ?? null;
}

export default async function DocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const active =
    tab === "templates" || tab === "agents" || tab === "generated"
      ? tab
      : "generated";

  const supabase = await createClient();
  const [
    { data: templates },
    { data: generated },
    { data: employees },
    { data: agencies },
  ] = await Promise.all([
    supabase
      .from("document_templates")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("generated_documents")
      .select(
        "*, employees(full_name), interventions(reference, title), document_templates(name)",
      )
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("employees")
      .select("id, matricule, full_name, job_title, is_active")
      .order("full_name")
      .limit(100),
    supabase.from("agencies").select("*").eq("is_active", true).order("code"),
  ]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Documents & communication"
        description="Modèles Word, génération PDF et historique documentaire — hors module stock."
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/personnel">Personnel</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/ordres-mission">Ordres de mission</Link>
            </Button>
          </>
        }
      />

      <div className="flex gap-2 overflow-x-auto pb-1">
        {(
          [
            ["generated", "Historique"],
            ["templates", "Modèles Word"],
            ["agents", "Import agents"],
          ] as const
        ).map(([key, label]) => (
          <Button
            key={key}
            size="sm"
            variant={active === key ? "default" : "outline"}
            asChild
          >
            <Link href={`/documents?tab=${key}`}>{label}</Link>
          </Button>
        ))}
      </div>

      {active === "templates" ? (
        <div className="space-y-4">
          <TemplateUploadForm />
          <ul className="divide-y rounded-xl border">
            {(templates ?? []).length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-muted-foreground">
                Aucun modèle. Déposez un .docx SRM-TTA avec des balises{" "}
                {"{champ}"}.
              </li>
            ) : (
              (templates ?? []).map((t) => (
                <li key={t.id} className="space-y-1 px-3 py-3 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{t.name}</span>
                    <Badge variant="secondary">
                      {
                        DOCUMENT_TEMPLATE_KIND_LABELS[
                          t.kind as DocumentTemplateKind
                        ]
                      }
                    </Badge>
                    {!t.is_active ? (
                      <Badge variant="outline">Inactif</Badge>
                    ) : null}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {t.code} · {t.file_name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Placeholders :{" "}
                    {Array.isArray(t.placeholders) && t.placeholders.length > 0
                      ? (t.placeholders as string[]).join(", ")
                      : "aucun détecté"}
                  </p>
                </li>
              ))
            )}
          </ul>
        </div>
      ) : null}

      {active === "agents" ? (
        <div className="space-y-4">
          <EmployeeCreateForm agencies={(agencies ?? []) as Agency[]} />
          <EmployeeExcelImportForm />
          <ul className="divide-y rounded-xl border">
            {(employees ?? []).map((e) => (
              <li key={e.id} className="px-3 py-2.5 text-sm">
                <span className="font-medium">{e.full_name}</span>
                <span className="text-muted-foreground">
                  {" "}
                  · {e.matricule}
                  {e.job_title ? ` · ${e.job_title}` : ""}
                  {!e.is_active ? " · inactif" : ""}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {active === "generated" ? (
        <ul className="divide-y rounded-xl border">
          {(generated ?? []).length === 0 ? (
            <li className="px-3 py-8 text-center text-sm text-muted-foreground">
              Aucun document généré. Créez une intervention, assignez des
              agents, puis lancez la génération depuis la fiche.
            </li>
          ) : (
            (generated ?? []).map((doc) => (
              <li key={doc.id} className="space-y-3 px-3 py-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-muted-foreground">
                      {doc.reference}
                    </span>
                    <Badge variant="secondary">
                      {
                        GENERATED_DOCUMENT_STATUS_LABELS[
                          doc.status as GeneratedDocumentStatus
                        ]
                      }
                    </Badge>
                  </div>
                  <p className="text-sm font-medium">{doc.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {unwrapName(doc.employees)}
                    {unwrapName(doc.interventions)
                      ? ` · ${unwrapName(doc.interventions)}`
                      : ""}
                    {" · "}
                    {formatDateTime(doc.created_at)}
                  </p>
                </div>
                <DocumentDownloadButtons
                  docxPath={doc.docx_storage_path}
                  pdfPath={doc.pdf_storage_path}
                />
                <DocumentStatusActions
                  id={doc.id}
                  status={doc.status as GeneratedDocumentStatus}
                />
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}
