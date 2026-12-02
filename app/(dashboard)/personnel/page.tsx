import { PageHeader } from "@/components/layout/page-header";
import {
  EmployeeCreateForm,
  EmployeeExcelImportForm,
} from "@/components/documents/employee-forms";
import { createClient } from "@/lib/supabase/server";
import type { Agency } from "@/types/database";

export const metadata = { title: "Personnel & équipes" };

export default async function PersonnelPage() {
  const supabase = await createClient();
  const [{ data: employees }, { data: agencies }] = await Promise.all([
    supabase
      .from("employees")
      .select("id, matricule, full_name, job_title, is_active, phone")
      .order("full_name")
      .limit(200),
    supabase.from("agencies").select("*").eq("is_active", true).order("code"),
  ]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Personnel & équipes"
        description="Annuaire des agents terrain pour les interventions — distinct du catalogue stock."
      />
      <EmployeeCreateForm agencies={(agencies ?? []) as Agency[]} />
      <EmployeeExcelImportForm />
      <ul className="divide-y rounded-xl border">
        {(employees ?? []).length === 0 ? (
          <li className="px-3 py-8 text-center text-sm text-muted-foreground">
            Aucun agent. Ajoutez le personnel ici avant de créer des
            interventions.
          </li>
        ) : (
          (employees ?? []).map((e) => (
            <li key={e.id} className="px-3 py-2.5 text-sm">
              <span className="font-medium">{e.full_name}</span>
              <span className="text-muted-foreground">
                {" "}
                · {e.matricule}
                {e.job_title ? ` · ${e.job_title}` : ""}
                {e.phone ? ` · ${e.phone}` : ""}
                {!e.is_active ? " · inactif" : ""}
              </span>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
