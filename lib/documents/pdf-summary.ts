import { jsPDF } from "jspdf";

/**
 * Lightweight PDF summary for mobile download/print.
 * The official mail-merge output remains the DOCX (template formatting preserved).
 */
export function buildMissionOrderPdf(payload: Record<string, string>): Buffer {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const margin = 48;
  let y = margin;

  const line = (label: string, value?: string) => {
    if (!value) return;
    if (y > 760) {
      doc.addPage();
      y = margin;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(label, margin, y);
    doc.setFont("helvetica", "normal");
    const lines = doc.splitTextToSize(value, 500);
    doc.text(lines, margin + 140, y);
    y += Math.max(16, lines.length * 14);
  };

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("Ordre de mission", margin, y);
  y += 28;
  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  doc.text(payload.org_name || "SRM-TTA", margin, y);
  y += 24;

  line("Réf. document", payload.reference_document);
  line("Date", payload.date_generation);
  line("Intervention", payload.intervention_reference);
  line("Titre", payload.intervention_title);
  line("Date mission", payload.intervention_date);
  line("Priorité", payload.intervention_priority);
  line("Destination", payload.destination);
  line("Agence", [payload.agency_code, payload.agency_name].filter(Boolean).join(" — "));
  line("Agent", `${payload.employee_full_name} (${payload.employee_matricule})`);
  line("Fonction", payload.employee_job_title);
  line("Responsable", payload.supervisor_full_name);
  line("Équipe", payload.team_names);
  line("Véhicule", [payload.vehicle_label, payload.vehicle_plate].filter(Boolean).join(" — "));
  line("Objectif", payload.objective);
  line("Description", payload.description);
  line("Notes", payload.notes);

  y += 24;
  doc.setFont("helvetica", "italic");
  doc.setFontSize(9);
  doc.text(
    "Document généré par SRM Pilot. Le fichier Word conserve la mise en page du modèle officiel.",
    margin,
    y,
  );

  const arrayBuffer = doc.output("arraybuffer");
  return Buffer.from(arrayBuffer);
}
