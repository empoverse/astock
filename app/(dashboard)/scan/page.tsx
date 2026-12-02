import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { BarcodeScanner } from "@/components/barcode/barcode-scanner";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Scan code-barres" };

export default function ScanPage() {
  return (
    <>
      <PageHeader
        title="Scanner"
        description="Lecture code-barres ou saisie manuelle pour identifier un article ou un équipement."
        actions={
          <Button variant="outline" asChild>
            <Link href="/stock">Retour au stock</Link>
          </Button>
        }
      />
      <BarcodeScanner />
    </>
  );
}
