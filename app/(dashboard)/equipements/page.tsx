import Link from "next/link";
import { ScanLine } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import {
  ConditionBadge,
  EquipmentStatusBadge,
} from "@/components/shared/status-badge";
import type { EquipmentCondition, EquipmentStatus } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type SearchParams = Promise<{ q?: string }>;

export default async function EquipementsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { q } = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("equipment_units")
    .select(
      "id, serial_number, barcode, condition, status, articles(ref, designation), warehouses(code, name)",
    )
    .order("serial_number")
    .limit(200);

  const term = q?.trim();
  if (term) {
    query = query.or(
      `serial_number.ilike.%${term}%,barcode.ilike.%${term}%`,
    );
  }

  const { data: units, error } = await query;
  const rows = units ?? [];

  return (
    <>
      <PageHeader
        title="Équipements unitaires"
        description="Suivi par numéro de série et code-barres."
        actions={
          <Button variant="outline" asChild>
            <Link href="/scan">
              <ScanLine />
              Scanner
            </Link>
          </Button>
        }
      />

      <form
        action="/equipements"
        method="get"
        className="mb-4 flex flex-wrap items-end gap-3 rounded-lg border bg-card p-4"
      >
        <div className="grid flex-1 gap-1.5">
          <Label htmlFor="q">Recherche</Label>
          <Input
            id="q"
            name="q"
            defaultValue={term ?? ""}
            placeholder="N° de série ou code-barres…"
          />
        </div>
        <Button type="submit" variant="secondary">
          Rechercher
        </Button>
        {term ? (
          <Button variant="ghost" asChild>
            <Link href="/equipements">Effacer</Link>
          </Button>
        ) : null}
      </form>

      {error ? (
        <p className="text-sm text-destructive">{error.message}</p>
      ) : rows.length === 0 ? (
        <EmptyState
          title="Aucun équipement"
          description="Les unités sérialisées apparaîtront ici après réception."
        />
      ) : (
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>N° de série</TableHead>
                <TableHead>Code-barres</TableHead>
                <TableHead>Article</TableHead>
                <TableHead>État</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead>Dépôt</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const article = Array.isArray(row.articles)
                  ? row.articles[0]
                  : row.articles;
                const warehouse = Array.isArray(row.warehouses)
                  ? row.warehouses[0]
                  : row.warehouses;
                return (
                  <TableRow key={row.id}>
                    <TableCell>
                      <Link
                        href={`/equipements/${row.id}`}
                        className="font-medium text-primary hover:underline"
                      >
                        {row.serial_number}
                      </Link>
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {row.barcode ?? "—"}
                    </TableCell>
                    <TableCell>
                      <span className="font-medium">{article?.ref}</span>
                      <span className="block text-sm text-muted-foreground">
                        {article?.designation}
                      </span>
                    </TableCell>
                    <TableCell>
                      <ConditionBadge condition={row.condition as EquipmentCondition} />
                    </TableCell>
                    <TableCell>
                      <EquipmentStatusBadge status={row.status as EquipmentStatus} />
                    </TableCell>
                    <TableCell className="text-sm">
                      {warehouse ? warehouse.code : "—"}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}