import ExcelJS from "exceljs";
import { ORG_NAME, ORG_SHORT } from "@/lib/constants";

export async function buildStockExcel(
  rows: Array<Record<string, string | number | null>>,
  sheetName = "Stock",
) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = ORG_SHORT;
  workbook.created = new Date();
  const sheet = workbook.addWorksheet(sheetName);

  sheet.addRow([ORG_NAME]);
  sheet.addRow([`Export ${sheetName} — ${new Date().toLocaleString("fr-MA")}`]);
  sheet.addRow([]);

  if (rows.length === 0) {
    sheet.addRow(["Aucune donnée"]);
  } else {
    const headers = Object.keys(rows[0]);
    sheet.addRow(headers);
    const headerRow = sheet.getRow(4);
    headerRow.font = { bold: true };
    for (const row of rows) {
      sheet.addRow(headers.map((h) => row[h] ?? ""));
    }
    sheet.columns.forEach((col) => {
      col.width = 18;
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
