"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser, hasAnyRole } from "@/lib/auth";
import {
  documentTemplateMetaSchema,
  generateMissionOrdersSchema,
} from "@/lib/validations";
import { extractDocxPlaceholders, renderDocxTemplate } from "@/lib/documents/docx-merge";
import {
  applyFieldMapping,
  buildMergePayload,
} from "@/lib/documents/merge-fields";
import { buildMissionOrderPdf } from "@/lib/documents/pdf-summary";
import type { Employee, GeneratedDocumentStatus, Intervention } from "@/types/database";

async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new Error("Non authentifié");
  return user;
}

function unwrap<T>(value: T | T[] | null | undefined): T | null {
  if (value == null) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export async function uploadDocumentTemplateAction(formData: FormData) {
  const user = await requireUser();
  if (!hasAnyRole(user, ["ADMIN", "STOCK_MANAGER", "AGENCY_MANAGER"])) {
    throw new Error("Permission refusée");
  }

  const meta = documentTemplateMetaSchema.parse({
    code: formData.get("code"),
    name: formData.get("name"),
    kind: formData.get("kind") || "MISSION_ORDER",
    description: formData.get("description") || null,
    field_mapping: JSON.parse(String(formData.get("field_mapping") || "{}")),
    is_active: formData.get("is_active") !== "false",
  });

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("Fichier Word (.docx) requis");
  }
  if (
    !file.name.toLowerCase().endsWith(".docx") &&
    file.type !==
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    throw new Error("Seuls les modèles .docx sont acceptés");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const placeholders = extractDocxPlaceholders(buffer);
  const storagePath = `templates/${meta.code}-${Date.now()}.docx`;

  const admin = createAdminClient();
  const { error: uploadError } = await admin.storage
    .from("documents")
    .upload(storagePath, buffer, {
      contentType:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      upsert: false,
    });
  if (uploadError) throw new Error(uploadError.message);

  const supabase = await createClient();
  const { error } = await supabase.from("document_templates").insert({
    code: meta.code,
    name: meta.name,
    kind: meta.kind,
    description: meta.description,
    storage_path: storagePath,
    file_name: file.name,
    placeholders,
    field_mapping: meta.field_mapping,
    is_active: meta.is_active,
    created_by: user.id,
  });
  if (error) {
    await admin.storage.from("documents").remove([storagePath]);
    throw new Error(error.message);
  }

  revalidatePath("/documents");
}

export async function updateTemplateMappingAction(
  templateId: string,
  fieldMapping: Record<string, string>,
) {
  const user = await requireUser();
  if (!hasAnyRole(user, ["ADMIN", "STOCK_MANAGER", "AGENCY_MANAGER"])) {
    throw new Error("Permission refusée");
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("document_templates")
    .update({ field_mapping: fieldMapping })
    .eq("id", templateId);
  if (error) throw new Error(error.message);
  revalidatePath("/documents");
}

export async function generateMissionOrdersAction(input: unknown) {
  const user = await requireUser();
  const data = generateMissionOrdersSchema.parse(input);
  const supabase = await createClient();
  const admin = createAdminClient();

  const [{ data: intervention, error: iErr }, { data: template, error: tErr }] =
    await Promise.all([
      supabase
        .from("interventions")
        .select(
          "*, agencies(code, name, city), vehicles(*), intervention_employees(employee_id, employees(*))",
        )
        .eq("id", data.intervention_id)
        .single(),
      supabase.from("document_templates").select("*").eq("id", data.template_id).single(),
    ]);
  if (iErr || !intervention) throw new Error(iErr?.message ?? "Intervention introuvable");
  if (tErr || !template) throw new Error(tErr?.message ?? "Modèle introuvable");
  if (!template.is_active) throw new Error("Ce modèle est inactif");

  const teamLinks = intervention.intervention_employees ?? [];
  const team: Employee[] = teamLinks
    .map((link: { employees?: Employee | Employee[] | null }) => unwrap(link.employees))
    .filter((e: Employee | null): e is Employee => Boolean(e));

  let targets = team;
  if (data.employee_ids && data.employee_ids.length > 0) {
    targets = team.filter((e) => data.employee_ids!.includes(e.id));
  }
  if (targets.length === 0) {
    throw new Error(
      "Aucun agent sélectionné. Ajoutez des agents à l'intervention avant de générer les ordres.",
    );
  }

  let supervisor: Employee | null = null;
  if (intervention.supervisor_employee_id) {
    const { data: sup } = await supabase
      .from("employees")
      .select("*")
      .eq("id", intervention.supervisor_employee_id)
      .maybeSingle();
    supervisor = (sup as Employee | null) ?? null;
  }

  const { data: fileData, error: downloadError } = await admin.storage
    .from("documents")
    .download(template.storage_path);
  if (downloadError || !fileData) {
    throw new Error(downloadError?.message ?? "Impossible de télécharger le modèle");
  }
  const templateBuffer = Buffer.from(await fileData.arrayBuffer());

  const createdIds: string[] = [];
  for (const employee of targets) {
    const { data: docRef, error: refError } = await supabase.rpc(
      "generate_document_reference",
      { p_prefix: "OM" },
    );
    if (refError) throw new Error(refError.message);

    const basePayload = buildMergePayload({
      intervention: intervention as Intervention,
      employee,
      supervisor,
      team,
      documentReference: docRef as string,
    });
    const mapped = applyFieldMapping(
      basePayload,
      (template.field_mapping ?? {}) as Record<string, string>,
    );

    const docxBuffer = renderDocxTemplate(templateBuffer, mapped);
    const pdfBuffer = buildMissionOrderPdf(mapped);

    const stamp = Date.now();
    const docxPath = `generated/${intervention.id}/${employee.id}-${stamp}.docx`;
    const pdfPath = `generated/${intervention.id}/${employee.id}-${stamp}.pdf`;

    const { error: upDocx } = await admin.storage.from("documents").upload(docxPath, docxBuffer, {
      contentType:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      upsert: false,
    });
    if (upDocx) throw new Error(upDocx.message);

    const { error: upPdf } = await admin.storage.from("documents").upload(pdfPath, pdfBuffer, {
      contentType: "application/pdf",
      upsert: false,
    });
    if (upPdf) throw new Error(upPdf.message);

    const { data: created, error: insertError } = await supabase
      .from("generated_documents")
      .insert({
        reference: docRef,
        template_id: template.id,
        intervention_id: intervention.id,
        employee_id: employee.id,
        title: `Ordre de mission — ${employee.full_name}`,
        status: "DRAFT",
        merge_payload: mapped,
        docx_storage_path: docxPath,
        pdf_storage_path: pdfPath,
        created_by: user.id,
      })
      .select("id")
      .single();
    if (insertError) throw new Error(insertError.message);
    createdIds.push(created.id);
  }

  revalidatePath("/documents");
  revalidatePath(`/interventions/${data.intervention_id}`);
  return createdIds;
}

export async function setGeneratedDocumentStatusAction(
  id: string,
  status: GeneratedDocumentStatus,
) {
  const user = await requireUser();
  const supabase = await createClient();
  const patch: Record<string, unknown> = { status };
  if (status === "APPROVED") {
    patch.approved_by = user.id;
    patch.approved_at = new Date().toISOString();
  }
  if (status === "DRAFT" || status === "REJECTED") {
    patch.approved_by = null;
    patch.approved_at = null;
  }
  const { error } = await supabase
    .from("generated_documents")
    .update(patch)
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/documents");
}

export async function getDocumentSignedUrlAction(
  path: string,
  expiresIn = 60 * 10,
) {
  await requireUser();
  const admin = createAdminClient();
  const { data, error } = await admin.storage
    .from("documents")
    .createSignedUrl(path, expiresIn);
  if (error || !data?.signedUrl) {
    throw new Error(error?.message ?? "URL indisponible");
  }
  return data.signedUrl;
}

/** Optional Excel bulk import for employees (not required for mission orders). */
export async function importEmployeesFromExcelAction(formData: FormData) {
  const user = await requireUser();
  if (!hasAnyRole(user, ["ADMIN", "STOCK_MANAGER", "AGENCY_MANAGER"])) {
    throw new Error("Permission refusée");
  }
  const file = formData.get("file");
  if (!(file instanceof File)) throw new Error("Fichier Excel requis");

  const ExcelJS = (await import("exceljs")).default;
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await file.arrayBuffer());
  const sheet = workbook.worksheets[0];
  if (!sheet) throw new Error("Feuille Excel vide");

  const supabase = await createClient();
  const rows: Record<string, unknown>[] = [];
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const matricule = String(row.getCell(1).text || "").trim();
    const full_name = String(row.getCell(2).text || "").trim();
    if (!matricule || !full_name) return;
    rows.push({
      matricule,
      full_name,
      job_title: String(row.getCell(3).text || "").trim() || null,
      phone: String(row.getCell(4).text || "").trim() || null,
      email: String(row.getCell(5).text || "").trim() || null,
      is_active: true,
    });
  });

  if (rows.length === 0) throw new Error("Aucune ligne valide (colonnes: matricule, nom, fonction, téléphone, email)");

  const { error } = await supabase.from("employees").upsert(rows, {
    onConflict: "matricule",
  });
  if (error) throw new Error(error.message);
  revalidatePath("/documents");
  revalidatePath("/interventions");
  return rows.length;
}
