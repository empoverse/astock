/** Strip spaces / OCR noise so EAN-13 like "6 111275 360004" matches stored values. */
export function normalizeBarcode(raw: string): string {
  return raw.trim().replace(/\s+/g, "");
}
