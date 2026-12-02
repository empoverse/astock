"use client";

import { useState } from "react";
import { Download, FileText } from "lucide-react";
import { getDocumentSignedUrlAction } from "@/lib/actions/documents";
import { notifyError } from "@/lib/notify";
import { Button } from "@/components/ui/button";

export function DocumentDownloadButtons({
  docxPath,
  pdfPath,
}: {
  docxPath: string | null;
  pdfPath: string | null;
}) {
  const [busy, setBusy] = useState<"docx" | "pdf" | null>(null);

  async function open(path: string | null, kind: "docx" | "pdf") {
    if (!path) return;
    setBusy(kind);
    try {
      const url = await getDocumentSignedUrlAction(path);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      notifyError(err, "Téléchargement impossible");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        size="sm"
        variant="outline"
        disabled={!docxPath || busy !== null}
        onClick={() => void open(docxPath, "docx")}
      >
        <FileText className="size-3.5" />
        {busy === "docx" ? "…" : "Word"}
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={!pdfPath || busy !== null}
        onClick={() => void open(pdfPath, "pdf")}
      >
        <Download className="size-3.5" />
        {busy === "pdf" ? "…" : "PDF"}
      </Button>
    </div>
  );
}
