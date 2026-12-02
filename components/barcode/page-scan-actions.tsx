"use client";

import { BarcodeNavScan } from "@/components/barcode/barcode-nav-scan";

/** Client wrapper so server pages can place a camera scan CTA in PageHeader actions. */
export function ArticlesScanAction() {
  return <BarcodeNavScan mode="article" label="Scanner" variant="outline" />;
}

export function MovementsScanAction() {
  return (
    <BarcodeNavScan mode="movement" label="Scanner" variant="outline" />
  );
}
