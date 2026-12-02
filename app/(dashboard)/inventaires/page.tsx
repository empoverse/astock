import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/format";
import { StartInventoryDialog } from "@/components/inventory/start-inventory-dialog";

export const metadata = { title: "Inventaires" };

export default async function InventairesPage() {
  const supabase = await createClient();
  const [{ data: sessions }, { data: warehouses }] = await Promise.all([
    supabase
      .from("inventory_sessions")
      .select("*, warehouses(name, code)")
      .order("started_at", { ascending: false }),
    supabase.from("warehouses").select("id, name, code").eq("is_active", true),
  ]);

  return (
    <div>
      <PageHeader
        title="Inventaires"
        description="Sessions de recensement et écarts de stock."
        actions={<StartInventoryDialog warehouses={warehouses ?? []} />}
      />

      {(sessions ?? []).length === 0 ? (
        <EmptyState
          title="Aucune session d'inventaire"
          description="Démarrez un inventaire sur un dépôt pour comparer le stock théorique et le stock réel."
        />
      ) : (
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Référence</TableHead>
                <TableHead>Dépôt</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead>Début</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(sessions ?? []).map((s) => {
                const wh = Array.isArray(s.warehouses) ? s.warehouses[0] : s.warehouses;
                return (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.reference}</TableCell>
                    <TableCell>{wh?.name ?? "—"}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{s.status}</Badge>
                    </TableCell>
                    <TableCell>{formatDateTime(s.started_at)}</TableCell>
                    <TableCell>
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/inventaires/${s.id}`}>Ouvrir</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
