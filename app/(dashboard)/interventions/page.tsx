import { PageHeader } from "@/components/layout/page-header";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata = { title: "Interventions" };

export default function InterventionsPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        title="Interventions"
        description="Création et suivi des interventions terrain."
      />
      <ComingSoon
        title="Bientôt disponible"
        description="Le module Interventions (création en 5 étapes, équipes, véhicules) arrive dans une prochaine version de SRM Pilot."
      />
    </div>
  );
}
