import { redirect } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentUser, hasAnyRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { APP_NAME, ORG_NAME, ROLE_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata = { title: "Paramètres" };

export default async function ParametresPage() {
  const user = await getCurrentUser();
  if (!user || !hasAnyRole(user, ["ADMIN"])) redirect("/tableau-de-bord");

  const supabase = await createClient();
  const { data: logs } = await supabase
    .from("audit_logs")
    .select("*, profiles(full_name, email)")
    .order("created_at", { ascending: false })
    .limit(30);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Paramètres"
        description="Configuration système et journal d'audit."
      />

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Organisation</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>
              <span className="text-muted-foreground">Application :</span>{" "}
              {APP_NAME}
            </p>
            <p>
              <span className="text-muted-foreground">Organisme :</span>{" "}
              {ORG_NAME}
            </p>
            <p>
              <span className="text-muted-foreground">Langue :</span> Français
              (architecture prête pour AR/EN + RTL)
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Votre compte</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>{user.profile?.full_name ?? user.email}</p>
            <p className="text-muted-foreground">{user.email}</p>
            <p>
              Rôles :{" "}
              {user.roles.map((r) => ROLE_LABELS[r]).join(", ") || "Aucun"}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Journal d&apos;audit récent</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Acteur</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Entité</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(logs ?? []).map((log) => {
                const profile = Array.isArray(log.profiles)
                  ? log.profiles[0]
                  : log.profiles;
                return (
                  <TableRow key={log.id}>
                    <TableCell>{formatDateTime(log.created_at)}</TableCell>
                    <TableCell>
                      {profile?.full_name || profile?.email || "Système"}
                    </TableCell>
                    <TableCell>{log.action}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {log.entity_type}
                      {log.entity_id ? ` · ${log.entity_id.slice(0, 8)}` : ""}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
