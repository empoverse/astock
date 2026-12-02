import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { buildStockExcel } from "@/lib/reports/excel";
import { buildStockPdf } from "@/lib/reports/pdf";
import { CONDITION_LABELS } from "@/lib/constants";
import type { EquipmentCondition } from "@/types/database";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format") ?? "xlsx";
  const warehouseId = searchParams.get("warehouse_id");
  const condition = searchParams.get("condition");

  const supabase = await createClient();
  let query = supabase
    .from("stock_balances")
    .select(
      "quantity, reserved_quantity, condition, articles(ref, designation, unit), warehouses(code, name)",
    )
    .order("quantity", { ascending: false });

  if (warehouseId) query = query.eq("warehouse_id", warehouseId);
  if (condition) query = query.eq("condition", condition);

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const rows = (data ?? []).map((row) => {
    const article = Array.isArray(row.articles) ? row.articles[0] : row.articles;
    const warehouse = Array.isArray(row.warehouses) ? row.warehouses[0] : row.warehouses;
    return {
      Depot: warehouse?.name ?? "",
      Code_depot: warehouse?.code ?? "",
      Reference: article?.ref ?? "",
      Designation: article?.designation ?? "",
      Unite: article?.unit ?? "",
      Etat: CONDITION_LABELS[row.condition as EquipmentCondition] ?? row.condition,
      Quantite: Number(row.quantity),
      Reserve: Number(row.reserved_quantity),
    };
  });

  if (format === "pdf") {
    const pdf = buildStockPdf({
      title: "État général du stock",
      columns: ["Dépôt", "Réf.", "Désignation", "État", "Qté", "Réservé"],
      rows: rows.map((r) => [
        String(r.Depot),
        String(r.Reference),
        String(r.Designation),
        String(r.Etat),
        r.Quantite,
        r.Reserve,
      ]),
    });
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="etat-stock.pdf"',
      },
    });
  }

  const xlsx = await buildStockExcel(rows, "Etat stock");
  return new NextResponse(new Uint8Array(xlsx), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="etat-stock.xlsx"',
    },
  });
}
