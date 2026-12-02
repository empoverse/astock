import type { ArticleOption } from "@/components/inventory/types";
import { normalizeBarcode } from "@/lib/barcode/normalize";

export { normalizeBarcode };

/** Match a scanned code to an article by barcode, then by ref. */
export function matchArticleByCode(
  articles: ArticleOption[],
  rawCode: string,
): ArticleOption | null {
  const code = normalizeBarcode(rawCode);
  if (!code) return null;

  const lower = code.toLowerCase();

  const byBarcode = articles.find(
    (a) => a.barcode && normalizeBarcode(a.barcode).toLowerCase() === lower,
  );
  if (byBarcode) return byBarcode;

  const byRef = articles.find(
    (a) => normalizeBarcode(a.ref).toLowerCase() === lower,
  );
  if (byRef) return byRef;

  return null;
}
