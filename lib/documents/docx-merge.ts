import Docxtemplater from "docxtemplater";
import PizZip from "pizzip";

/** Detect `{placeholder}` tags in a .docx binary (best-effort). */
export function extractDocxPlaceholders(buffer: Buffer | ArrayBuffer): string[] {
  const zip = new PizZip(buffer);
  const xmlFiles = Object.keys(zip.files).filter(
    (name) => name.startsWith("word/") && name.endsWith(".xml"),
  );
  const found = new Set<string>();
  const re = /\{([a-zA-Z0-9_.-]+)\}/g;
  for (const name of xmlFiles) {
    const text = zip.file(name)?.asText() ?? "";
    let match: RegExpExecArray | null;
    while ((match = re.exec(text))) {
      found.add(match[1]);
    }
  }
  return [...found].sort();
}

/** Fill a .docx template with data; returns DOCX bytes. */
export function renderDocxTemplate(
  templateBuffer: Buffer | ArrayBuffer,
  data: Record<string, unknown>,
): Buffer {
  const zip = new PizZip(templateBuffer);
  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
    delimiters: { start: "{", end: "}" },
  });
  doc.render(data);
  const out = doc.getZip().generate({
    type: "nodebuffer",
    compression: "DEFLATE",
  });
  return Buffer.from(out);
}
