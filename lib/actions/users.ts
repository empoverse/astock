"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser, hasAnyRole } from "@/lib/auth";
import { userCreateSchema } from "@/lib/validations";

export async function createUserAction(input: unknown) {
  const current = await getCurrentUser();
  if (!current || !hasAnyRole(current, ["ADMIN"])) {
    throw new Error("Permission refusée");
  }

  const data = userCreateSchema.parse(input);
  const admin = createAdminClient();

  const { data: created, error } = await admin.auth.admin.createUser({
    email: data.email,
    password: data.password,
    email_confirm: true,
    user_metadata: {
      full_name: data.full_name,
      phone: data.phone,
    },
  });
  if (error || !created.user) throw new Error(error?.message ?? "Création échouée");

  const supabase = await createClient();
  await supabase
    .from("profiles")
    .update({
      full_name: data.full_name,
      phone: data.phone ?? null,
      agency_id: data.agency_id ?? null,
      is_active: true,
    })
    .eq("id", created.user.id);

  await supabase.from("user_roles").insert(
    data.roles.map((role) => ({ user_id: created.user!.id, role })),
  );

  if (data.warehouse_ids.length) {
    await supabase.from("user_warehouse_access").insert(
      data.warehouse_ids.map((warehouse_id) => ({
        user_id: created.user!.id,
        warehouse_id,
        can_manage: data.roles.includes("AGENCY_MANAGER"),
      })),
    );
  }

  revalidatePath("/utilisateurs");
  return created.user.id;
}

export async function toggleUserActiveAction(userId: string, isActive: boolean) {
  const current = await getCurrentUser();
  if (!current || !hasAnyRole(current, ["ADMIN"])) {
    throw new Error("Permission refusée");
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ is_active: isActive })
    .eq("id", userId);
  if (error) throw new Error(error.message);
  revalidatePath("/utilisateurs");
}
