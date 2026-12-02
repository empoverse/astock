import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { AgencyWarehouseManager } from "@/components/agences/agency-warehouse-manager";
import type { Agency, Warehouse } from "@/types/database";

export const metadata: Metadata = {
  title: "Agences et dépôts",
};

type WarehouseRow = Warehouse & {
  agencies: Pick<Agency, "name"> | Pick<Agency, "name">[] | null;
};

function normalizeAgencyJoin(
  agencies: WarehouseRow["agencies"],
): Agency | null {
  if (!agencies) return null;
  if (Array.isArray(agencies)) {
    const row = agencies[0];
    return row ? ({ name: row.name } as Agency) : null;
  }
  return { name: agencies.name } as Agency;
}

export default async function AgencesPage() {
  const supabase = await createClient();

  const [{ data: agencies }, { data: warehouses }] = await Promise.all([
    supabase.from("agencies").select("*").order("name", { ascending: true }),
    supabase
      .from("warehouses")
      .select("*, agencies(name)")
      .order("name", { ascending: true }),
  ]);

  const agencyRows = (agencies ?? []) as Agency[];
  const warehouseRows = ((warehouses ?? []) as WarehouseRow[]).map((w) => ({
    ...w,
    agencies: normalizeAgencyJoin(w.agencies),
  }));

  const isEmpty = agencyRows.length === 0 && warehouseRows.length === 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Agences et dépôts"
        description="Gestion des agences SRM-TTA et des entrepôts associés."
      />

      {isEmpty ? (
        <EmptyState
          title="Aucune agence ni dépôt"
          description="Créez une agence ou un dépôt pour commencer."
        />
      ) : null}

      <AgencyWarehouseManager
        agencies={agencyRows}
        warehouses={warehouseRows}
      />
    </div>
  );
}