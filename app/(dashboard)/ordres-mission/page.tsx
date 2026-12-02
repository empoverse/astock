import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { DocumentDownloadButtons } from "@/components/documents/document-download-buttons";
import { DocumentStatusActions } from "@/components/documents/document-status-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GENERATED_DOCUMENT_STATUS_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { GeneratedDocumentStatus } from "@/types/database";

export const metadata = { title: "Ordres de mission" };

function unwrapName(
  value:
    | { full_name?: string; name?: string; reference?: string; title?: string }
    | {
        full_name?: string;
        name?: string;
        reference?: string;
        title?: string;
      }[]
    | null,
) {
  if (!value) return null;
  const row = Array.isArray(value) ? value[0] : value;
  return row?.full_name ?? row?.name ?? row?.reference ?? row?.title ?? null;
}

export default async function OrdresMissionPage() {
  const supabase = await createClient();
  const { data: generated } = await supabase
    .from("generated_documents")
    .select(
      "*, employees(full_name), interventions(reference, title), document_templates(name, kind)",
    )
    .order("created_at", { ascending: false })
    .limit(80);

  const missionOrders = (generated ?? []).filter((doc) => {
    const tpl = Array.isArray(doc.document_templates)
      ? doc.document_templates[0]
      : doc.document_templates;
    return !tpl?.kind || tpl.kind === "MISSION_ORDER";
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Ordres de mission"
        description="Génération, validation et historique — séparé de la gestion de stock."
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/documents?tab=templates">Modèles Word</Link>
            </Button>
            <Button asChild>
              <Link href="/interventions">Depuis une intervention</Link>
            </Button>
          </>
        }
      />

      <ul className="divide-y rounded-xl border">
        {missionOrders.length === 0 ? (
          <li className="px-3 py-8 text-center text-sm text-muted-foreground">
            Aucun ordre de mission. Ouvrez une intervention, assignez l&apos;équipe,
            puis générez les documents.
          </li>
        ) : (
          missionOrders.map((doc) => (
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
    </div>
  );
}
