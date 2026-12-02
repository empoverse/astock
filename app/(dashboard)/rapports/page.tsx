import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { ensureRequestTime } from "@/lib/request";
import { ReportDownloadForm } from "@/components/reports/report-download-form";

export const metadata = { title: "Rapports" };

export default async function RapportsPage() {
  await ensureRequestTime();
  const supabase = await createClient();
  const { data: warehouses } = await supabase
    .from("warehouses")
    .select("id, name, code")
    .eq("is_active", true)
    .order("name");

  const reports = [
    {
      title: "État général du stock",
      description: "Quantités par dépôt, article et état.",
      href: "/api/reports/stock",
    },
    {
      title: "État du matériel neuf",
      description: "Stock filtré sur la condition Neuf.",
      href: "/api/reports/stock?condition=NEW",
    },
    {
      title: "État du matériel d'occasion fonctionnel",
      description: "Stock filtré sur Occasion fonctionnel.",
      href: "/api/reports/stock?condition=USED_FUNCTIONAL",
    },
    {
      title: "État du matériel endommagé",
      description: "Stock filtré sur Occasion endommagé.",
      href: "/api/reports/stock?condition=USED_DAMAGED",
    },
  ];

  return (
    <div>
      <PageHeader
        title="Rapports"
        description="Exports PDF et Excel pour le suivi du stock SRM-TTA."
      />

      <div className="mb-8">
        <ReportDownloadForm warehouses={warehouses ?? []} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {reports.map((report) => (
          <Card key={report.href}>
            <CardHeader>
              <CardTitle className="text-base">{report.title}</CardTitle>
              <CardDescription>{report.description}</CardDescription>
            </CardHeader>
            <CardContent className="flex gap-2">
              <Button asChild variant="default" size="sm">
                <a href={`${report.href}${report.href.includes("?") ? "&" : "?"}format=xlsx`}>
                  Excel
                </a>
              </Button>
              <Button asChild variant="outline" size="sm">
                <a href={`${report.href}${report.href.includes("?") ? "&" : "?"}format=pdf`}>
                  PDF
                </a>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="text-base">Bons de transfert</CardTitle>
          <CardDescription>
            Ouvrez un transfert puis téléchargez le bon PDF depuis sa fiche détail.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline">
            <Link href="/transferts">Voir les transferts</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
