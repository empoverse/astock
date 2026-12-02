import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime, formatQuantity } from "@/lib/format";
import { CONDITION_LABELS } from "@/lib/constants";
import type { EquipmentCondition } from "@/types/database";
import { InventoryCountForm } from "@/components/inventory/inventory-count-form";

export const metadata = { title: "Détail inventaire" };

export default async function InventaireDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: session } = await supabase
    .from("inventory_sessions")
    .select("*, warehouses(name, code)")
    .eq("id", id)
    .maybeSingle();

  if (!session) notFound();

  const { data: items } = await supabase
    .from("inventory_items")
    .select("*, articles(ref, designation, unit)")
    .eq("session_id", id)
    .order("article_id");

  const { data: discrepancies } = await supabase
    .from("inventory_discrepancies")
    .select("*")
    .eq("session_id", id);

  const wh = Array.isArray(session.warehouses)
    ? session.warehouses[0]
    : session.warehouses;

  return (
    <div className="space-y-6">
      <PageHeader
        title={session.reference}
        description={`${wh?.name ?? "Dépôt"} · démarré le ${formatDateTime(session.started_at)}`}
        actions={<Badge variant="secondary">{session.status}</Badge>}
      />

      <InventoryCountForm
        sessionId={id}
        status={session.status}
        items={(items ?? []).map((item) => {
          const article = Array.isArray(item.articles)
            ? item.articles[0]
            : item.articles;
          return {
            id: item.id,
            ref: article?.ref ?? "",
            designation: article?.designation ?? "",
            unit: article?.unit ?? "U",
            conditionLabel:
              CONDITION_LABELS[item.condition as EquipmentCondition] ??
              item.condition,
            expected: Number(item.expected_quantity),
            counted:
              item.counted_quantity === null
                ? null
                : Number(item.counted_quantity),
          };
        })}
      />

      {(discrepancies ?? []).length > 0 ? (
        <div className="rounded-xl border p-4">
          <h3 className="mb-3 font-semibold">Écarts détectés</h3>
          <ul className="space-y-2 text-sm">
            {(discrepancies ?? []).map((d) => (
              <li key={d.id}>
                Attendu {formatQuantity(Number(d.expected))} · Compté{" "}
                {formatQuantity(Number(d.counted))} · Écart{" "}
                {formatQuantity(Number(d.difference))}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
