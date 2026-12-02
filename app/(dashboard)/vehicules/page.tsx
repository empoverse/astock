import { PageHeader } from "@/components/layout/page-header";
import { VehicleCreateForm } from "@/components/interventions/vehicle-form";
import { createClient } from "@/lib/supabase/server";
import type { Agency } from "@/types/database";

export const metadata = { title: "Véhicules" };

export default async function VehiculesPage() {
  const supabase = await createClient();
  const [{ data: vehicles }, { data: agencies }] = await Promise.all([
    supabase
      .from("vehicles")
      .select("id, plate_number, label, vehicle_type, is_active")
      .order("label")
      .limit(200),
    supabase.from("agencies").select("*").eq("is_active", true).order("code"),
  ]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Véhicules"
        description="Parc roulant pour les interventions terrain."
      />
      <VehicleCreateForm agencies={(agencies ?? []) as Agency[]} />
      <ul className="divide-y rounded-xl border">
        {(vehicles ?? []).length === 0 ? (
          <li className="px-3 py-8 text-center text-sm text-muted-foreground">
            Aucun véhicule enregistré.
          </li>
        ) : (
          (vehicles ?? []).map((v) => (
            <li key={v.id} className="px-3 py-2.5 text-sm">
              <span className="font-medium">{v.label}</span>
              <span className="text-muted-foreground">
                {" "}
                · {v.plate_number}
                {v.vehicle_type ? ` · ${v.vehicle_type}` : ""}
                {!v.is_active ? " · inactif" : ""}
              </span>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
