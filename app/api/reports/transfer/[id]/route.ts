import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { buildTransferBonPdf } from "@/lib/reports/pdf";
import { CONDITION_LABELS, TRANSFER_STATUS_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import type { EquipmentCondition, TransferStatus } from "@/types/database";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transfer_requests")
    .select(
      `*, source:warehouses!transfer_requests_source_warehouse_id_fkey(name),
       destination:warehouses!transfer_requests_destination_warehouse_id_fkey(name),
       transfer_items(*, articles(ref, designation))`,
    )
    .eq("id", id)
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? "Not found" }, { status: 404 });
  }

  const pdf = buildTransferBonPdf({
    reference: data.reference,
    status: TRANSFER_STATUS_LABELS[data.status as TransferStatus] ?? data.status,
    source: data.source?.name ?? "",
    destination: data.destination?.name ?? "",
    date: formatDateTime(data.created_at),
    items: (data.transfer_items ?? []).map(
      (item: {
        condition: EquipmentCondition;
        quantity_requested: number;
        quantity_dispatched: number;
        quantity_received: number;
        articles?: { ref: string; designation: string } | { ref: string; designation: string }[] | null;
      }) => {
        const article = Array.isArray(item.articles) ? item.articles[0] : item.articles;
        return {
          ref: article?.ref ?? "",
          designation: article?.designation ?? "",
          condition: CONDITION_LABELS[item.condition],
          requested: Number(item.quantity_requested),
          dispatched: Number(item.quantity_dispatched),
          received: Number(item.quantity_received),
        };
      },
    ),
  });

  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="bon-transfert-${data.reference}.pdf"`,
    },
  });
}
