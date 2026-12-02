import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { InterventionWizard } from "@/components/interventions/intervention-wizard";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import type { Agency, Employee, Vehicle } from "@/types/database";

export const metadata = { title: "Nouvelle intervention" };

export default async function NouvelleInterventionPage() {
  const supabase = await createClient();
  const [{ data: agencies }, { data: employees }, { data: vehicles }] =
    await Promise.all([
      supabase
        .from("agencies")
        .select("*")
        .eq("is_active", true)
        .order("code"),
      supabase
        .from("employees")
        .select("*")
        .eq("is_active", true)
        .order("full_name"),
      supabase
        .from("vehicles")
        .select("*")
        .eq("is_active", true)
        .order("label"),
    ]);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageHeader
        title="Nouvelle intervention"
        description="Wizard mobile en 5 étapes. Les données saisies alimentent directement le publipostage Word."
        actions={
          <Button variant="outline" asChild>
            <Link href="/interventions">Retour</Link>
          </Button>
        }
      />
      <InterventionWizard
        agencies={(agencies ?? []) as Agency[]}
        employees={(employees ?? []) as Employee[]}
        vehicles={(vehicles ?? []) as Vehicle[]}
      />
    </div>
  );
}
