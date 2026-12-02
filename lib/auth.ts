import { createClient } from "@/lib/supabase/server";
import type { AppRole, CurrentUser, Profile, UserWarehouseAccess } from "@/types/database";

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const [{ data: profile }, { data: roles }, { data: warehouseAccess }] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", user.id),
      supabase
        .from("user_warehouse_access")
        .select("*, warehouses(*)")
        .eq("user_id", user.id),
    ]);

  return {
    id: user.id,
    email: user.email ?? profile?.email ?? "",
    profile: (profile as Profile | null) ?? null,
    roles: (roles ?? []).map((r) => r.role as AppRole),
    warehouseAccess: (warehouseAccess as UserWarehouseAccess[]) ?? [],
  };
}

export function hasAnyRole(user: CurrentUser, allowed: AppRole[]): boolean {
  if (user.roles.includes("ADMIN")) return true;
  return user.roles.some((role) => allowed.includes(role));
}

export function canAccessWarehouse(
  user: CurrentUser,
  warehouseId: string,
): boolean {
  if (user.roles.includes("ADMIN") || user.roles.includes("STOCK_MANAGER")) {
    return true;
  }
  return user.warehouseAccess.some((a) => a.warehouse_id === warehouseId);
}
