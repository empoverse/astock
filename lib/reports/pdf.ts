import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { ORG_NAME, ORG_SHORT } from "@/lib/constants";

export function buildStockPdf(options: {
  title: string;
  subtitle?: string;
  columns: string[];
  rows: Array<Array<string | number>>;
  meta?: Array<[string, string]>;
}) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const margin = 14;

  doc.setFontSize(14);
  doc.text(ORG_SHORT, margin, 16);
  doc.setFontSize(10);
  doc.text(ORG_NAME, margin, 22);
  doc.setFontSize(12);
  doc.text(options.title, margin, 32);
  if (options.subtitle) {
    doc.setFontSize(10);
    doc.text(options.subtitle, margin, 38);
  }

  let startY = options.subtitle ? 44 : 38;
  if (options.meta?.length) {
    doc.setFontSize(9);
    for (const [label, value] of options.meta) {
      doc.text(`${label}: ${value}`, margin, startY);
      startY += 5;
    }
    startY += 2;
  }

  autoTable(doc, {
    startY,
    head: [options.columns],
    body: options.rows,
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [30, 41, 59] },
    margin: { left: margin, right: margin },
  });

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.text(
      `Document généré le ${new Date().toLocaleString("fr-MA")} — page ${i}/${pageCount}`,
      margin,
      doc.internal.pageSize.getHeight() - 8,
    );
    doc.text("Signature : ____________________", doc.internal.pageSize.getWidth() - 80, doc.internal.pageSize.getHeight() - 8);
  }

  return Buffer.from(doc.output("arraybuffer"));
}

export function buildTransferBonPdf(transfer: {
  reference: string;
  status: string;
  source: string;
  destination: string;
  date: string;
  items: Array<{
    ref: string;
    designation: string;
    condition: string;
    requested: number;
    dispatched: number;
    received: number;
  }>;
}) {
  return buildStockPdf({
    title: `Bon de transfert ${transfer.reference}`,
    subtitle: `Statut: ${transfer.status}`,
    meta: [
      ["Dépôt source", transfer.source],
      ["Dépôt destination", transfer.destination],
      ["Date", transfer.date],
    ],
    columns: ["Réf.", "Désignation", "État", "Demandé", "Expédié", "Reçu"],
    rows: transfer.items.map((i) => [
      i.ref,
      i.designation,
      i.condition,
      i.requested,
      i.dispatched,
      i.received,
    ]),
  });
}
