import { PageHeader } from "@/components/layout/page-header";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata = { title: "Documents" };

export default function DocumentsPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        title="Documents"
        description="Modèles, imports Excel et documents générés."
      />
      <ComingSoon
        title="Bientôt disponible"
        description="Import Excel, modèles Word, ordres de mission et partage de PDF seront disponibles ici."
      />
    </div>
  );
}
