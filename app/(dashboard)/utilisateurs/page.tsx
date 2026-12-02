import { redirect } from "next/navigation";
import { getCurrentUser, hasAnyRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ROLE_LABELS } from "@/lib/constants";
import type { AppRole } from "@/types/database";
import { CreateUserDialog } from "@/components/users/create-user-dialog";
import { UserRowActions } from "@/components/users/user-row-actions";

export const metadata = { title: "Utilisateurs" };

export default async function UtilisateursPage() {
  const user = await getCurrentUser();
  if (!user || !hasAnyRole(user, ["ADMIN"])) redirect("/tableau-de-bord");

  const supabase = await createClient();
  const [{ data: profiles }, { data: roles }, { data: agencies }, { data: warehouses }] =
    await Promise.all([
      supabase.from("profiles").select("*").order("full_name"),
      supabase.from("user_roles").select("user_id, role"),
      supabase.from("agencies").select("id, name, code").eq("is_active", true),
      supabase.from("warehouses").select("id, name, code").eq("is_active", true),
    ]);

  const rolesByUser = new Map<string, AppRole[]>();
  for (const r of roles ?? []) {
    const list = rolesByUser.get(r.user_id) ?? [];
    list.push(r.role as AppRole);
    rolesByUser.set(r.user_id, list);
  }

  return (
    <div>
      <PageHeader
        title="Utilisateurs"
        description="Gestion des comptes, rôles et accès aux dépôts."
        actions={
          <CreateUserDialog
            agencies={agencies ?? []}
            warehouses={warehouses ?? []}
          />
        }
      />

      {(profiles ?? []).length === 0 ? (
        <EmptyState
          title="Aucun utilisateur"
          description="Créez le premier compte administrateur ou opérateur."
        />
      ) : (
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nom</TableHead>
                <TableHead>E-mail</TableHead>
                <TableHead>Rôles</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="w-[72px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {(profiles ?? []).map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">
                    {p.full_name || "—"}
                  </TableCell>
                  <TableCell>{p.email}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {(rolesByUser.get(p.id) ?? []).map((role) => (
                        <Badge key={role} variant="secondary">
                          {ROLE_LABELS[role]}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={p.is_active ? "default" : "outline"}>
                      {p.is_active ? "Actif" : "Inactif"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <UserRowActions
                      userId={p.id}
                      name={p.full_name || p.email}
                      isActive={p.is_active}
                      disabled={p.id === user.id}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
