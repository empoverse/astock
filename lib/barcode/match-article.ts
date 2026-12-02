import type { ArticleOption } from "@/components/inventory/types";

export function normalizeBarcode(code: string) {
  return code.trim();
}

/** Match a scanned code to an article by barcode, then by ref. */
export function matchArticleByCode(
  articles: ArticleOption[],
  rawCode: string,
): ArticleOption | null {
  const code = normalizeBarcode(rawCode);
  if (!code) return null;

  const lower = code.toLowerCase();

  const byBarcode = articles.find(
    (a) => a.barcode && a.barcode.trim().toLowerCase() === lower,
  );
  if (byBarcode) return byBarcode;

  const byRef = articles.find((a) => a.ref.trim().toLowerCase() === lower);
  if (byRef) return byRef;

  return null;
}
