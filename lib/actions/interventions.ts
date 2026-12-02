"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser, hasAnyRole } from "@/lib/auth";
import { INTERVENTION_WRITE_ROLES } from "@/lib/modules";
import { employeeSchema, interventionSchema, vehicleSchema } from "@/lib/validations";
import type { InterventionStatus } from "@/types/database";

async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new Error("Non authentifié");
  return user;
}

export async function upsertEmployeeAction(input: unknown, id?: string) {
  const user = await requireUser();
  if (!hasAnyRole(user, INTERVENTION_WRITE_ROLES)) {
    throw new Error("Permission refusée");
  }
  const data = employeeSchema.parse(input);
  const supabase = await createClient();
  const payload = {
    ...data,
    email: data.email || null,
  };
  if (id) {
    const { error } = await supabase.from("employees").update(payload).eq("id", id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from("employees").insert(payload);
    if (error) throw new Error(error.message);
  }
  revalidatePath("/personnel");
  revalidatePath("/documents");
  revalidatePath("/interventions");
}

export async function upsertVehicleAction(input: unknown, id?: string) {
  const user = await requireUser();
  if (!hasAnyRole(user, INTERVENTION_WRITE_ROLES)) {
    throw new Error("Permission refusée");
  }
  const data = vehicleSchema.parse(input);
  const supabase = await createClient();
  if (id) {
    const { error } = await supabase.from("vehicles").update(data).eq("id", id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from("vehicles").insert(data);
    if (error) throw new Error(error.message);
  }
  revalidatePath("/vehicules");
  revalidatePath("/interventions");
  revalidatePath("/documents");
}

export async function createInterventionAction(input: unknown) {
  const user = await requireUser();
  const data = interventionSchema.parse(input);
  const supabase = await createClient();

  const { data: reference, error: refError } = await supabase.rpc(
    "generate_document_reference",
    { p_prefix: "INT" },
  );
  if (refError) throw new Error(refError.message);

  const { data: row, error } = await supabase
    .from("interventions")
    .insert({
      reference,
      title: data.title,
      intervention_date: data.intervention_date,
      agency_id: data.agency_id || null,
      priority: data.priority,
      status: data.status,
      destination: data.destination || null,
      objective: data.objective || null,
      description: data.description || null,
      notes: data.notes || null,
      supervisor_employee_id: data.supervisor_employee_id || null,
      vehicle_id: data.vehicle_id || null,
      created_by: user.id,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  if (data.employee_ids.length > 0) {
    const { error: linkError } = await supabase.from("intervention_employees").insert(
      data.employee_ids.map((employee_id) => ({
        intervention_id: row.id,
        employee_id,
      })),
    );
    if (linkError) throw new Error(linkError.message);
  }

  revalidatePath("/interventions");
  revalidatePath("/tableau-de-bord");
  return row.id as string;
}

export async function updateInterventionAction(id: string, input: unknown) {
  await requireUser();
  const data = interventionSchema.parse(input);
  const supabase = await createClient();

  const { error } = await supabase
    .from("interventions")
    .update({
      title: data.title,
      intervention_date: data.intervention_date,
      agency_id: data.agency_id || null,
      priority: data.priority,
      status: data.status,
      destination: data.destination || null,
      objective: data.objective || null,
      description: data.description || null,
      notes: data.notes || null,
      supervisor_employee_id: data.supervisor_employee_id || null,
      vehicle_id: data.vehicle_id || null,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);

  await supabase.from("intervention_employees").delete().eq("intervention_id", id);
  if (data.employee_ids.length > 0) {
    const { error: linkError } = await supabase.from("intervention_employees").insert(
      data.employee_ids.map((employee_id) => ({
        intervention_id: id,
        employee_id,
      })),
    );
    if (linkError) throw new Error(linkError.message);
  }

  revalidatePath("/interventions");
  revalidatePath(`/interventions/${id}`);
}

export async function updateInterventionStatusAction(
  id: string,
  status: InterventionStatus,
) {
  await requireUser();
  const supabase = await createClient();
  const { error } = await supabase
    .from("interventions")
    .update({ status })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/interventions");
  revalidatePath(`/interventions/${id}`);
}
