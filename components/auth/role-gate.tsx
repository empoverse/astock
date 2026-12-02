import { redirect } from "next/navigation";
import { getCurrentUser, hasAnyRole } from "@/lib/auth";
import type { AppRole } from "@/types/database";

export async function requireRoles(roles: AppRole[]) {
  const user = await getCurrentUser();
  if (!user || !hasAnyRole(user, roles)) {
    redirect("/tableau-de-bord");
  }
  return user;
}
