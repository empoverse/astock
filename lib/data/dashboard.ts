import { createClient } from "@/lib/supabase/server";
import type {
  EquipmentCondition,
  MovementType,
  TransferStatus,
  WarehouseType,
} from "@/types/database";

type BalanceJoinRow = {
  quantity: number | null;
  condition: EquipmentCondition;
  warehouse_id: string;
  article_id: string;
  articles:
    | {
        category_id: string | null;
        designation: string;
        min_stock_level: number | null;
      }
  | {
        category_id: string | null;
        designation: string;
        min_stock_level: number | null;
      }[]
    | null;
  warehouses:
    | { warehouse_type: WarehouseType; name: string }
    | { warehouse_type: WarehouseType; name: string }[]
    | null;
};

type MovementJoinRow = {
  id: string;
  reference: string;
  movement_type: MovementType;
  movement_date: string;
  reason: string | null;
  warehouses:
    | { name: string }
    | { name: string }[]
    | null;
};

type TransferRow = {
  id: string;
  status: TransferStatus;
  reference: string;
  created_at: string;
};

function unwrapJoin<T>(value: T | T[] | null | undefined): T | null {
  if (value == null) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export type DashboardStats = Awaited<ReturnType<typeof getDashboardStats>>;

export async function getDashboardStats() {
  const supabase = await createClient();

  const [articles, warehouses, balances, transfers, movements, equipment] =
    await Promise.all([
      supabase
        .from("articles")
        .select("id", { count: "exact", head: true })
        .eq("is_active", true),
      supabase
        .from("warehouses")
        .select("id, warehouse_type, code, name")
        .eq("is_active", true),
      supabase
        .from("stock_balances")
        .select(
          "quantity, condition, warehouse_id, article_id, articles(category_id, designation, min_stock_level), warehouses(warehouse_type, name)",
        ),
      supabase
        .from("transfer_requests")
        .select("id, status, reference, created_at")
        .in("status", [
          "PENDING_APPROVAL",
          "APPROVED",
          "IN_TRANSIT",
          "PARTIALLY_RECEIVED",
        ])
        .order("created_at", { ascending: false })
        .limit(10),
      supabase
        .from("stock_movements")
        .select(
          "id, reference, movement_type, movement_date, reason, warehouses!stock_movements_warehouse_id_fkey(name)",
        )
        .order("movement_date", { ascending: false })
        .limit(10),
      supabase
        .from("equipment_units")
        .select("id", { count: "exact", head: true }),
    ]);

  const balanceRows = (balances.data ?? []) as BalanceJoinRow[];
  const warehouseRows = warehouses.data ?? [];

  const totalQty = balanceRows.reduce(
    (sum, b) => sum + Number(b.quantity ?? 0),
    0,
  );
  const byCondition = {
    NEW: 0,
    USED_FUNCTIONAL: 0,
    USED_DAMAGED: 0,
  } as Record<EquipmentCondition, number>;
  const byWarehouseType = { PRIMARY: 0, AGENCY: 0 } as Record<
    WarehouseType,
    number
  >;
  const byWarehouse: Record<string, number> = {};
  const lowStock: Array<{ designation: string; quantity: number; min: number }> =
    [];

  for (const b of balanceRows) {
    const qty = Number(b.quantity ?? 0);
    byCondition[b.condition] = (byCondition[b.condition] ?? 0) + qty;
    const wh = unwrapJoin(b.warehouses);
    const article = unwrapJoin(b.articles);
    if (wh?.warehouse_type) {
      byWarehouseType[wh.warehouse_type] =
        (byWarehouseType[wh.warehouse_type] ?? 0) + qty;
      byWarehouse[wh.name] = (byWarehouse[wh.name] ?? 0) + qty;
    }
    if (
      article?.min_stock_level != null &&
      qty <= Number(article.min_stock_level)
    ) {
      lowStock.push({
        designation: article.designation,
        quantity: qty,
        min: Number(article.min_stock_level),
      });
    }
  }

  const categories = await supabase.from("categories").select("id, name");
  const categoryMap = new Map((categories.data ?? []).map((c) => [c.id, c.name]));
  const byCategory: Record<string, number> = {};
  for (const b of balanceRows) {
    const article = unwrapJoin(b.articles);
    const name = article?.category_id
      ? (categoryMap.get(article.category_id) ?? "Autres")
      : "Autres";
    byCategory[name] = (byCategory[name] ?? 0) + Number(b.quantity ?? 0);
  }

  const movementRows = (movements.data ?? []) as MovementJoinRow[];
  const recentMovements = movementRows.map((m) => ({
    id: m.id,
    reference: m.reference,
    movement_type: m.movement_type,
    movement_date: m.movement_date,
    reason: m.reason,
    warehouse_name: unwrapJoin(m.warehouses)?.name ?? "—",
  }));

  const pendingTransfers = (transfers.data ?? []) as TransferRow[];

  return {
    totalArticles: articles.count ?? 0,
    totalEquipmentUnits: equipment.count ?? 0,
    warehouseCount: warehouseRows.length,
    totalQuantity: totalQty,
    primaryStock: byWarehouseType.PRIMARY ?? 0,
    agencyStock: byWarehouseType.AGENCY ?? 0,
    byCondition,
    byCategory,
    byWarehouse,
    pendingTransferCount: pendingTransfers.filter((t) =>
      ["PENDING_APPROVAL", "APPROVED", "IN_TRANSIT", "PARTIALLY_RECEIVED"].includes(
        t.status,
      ),
    ).length,
    pendingTransfers,
    recentMovements,
    lowStock: lowStock.slice(0, 8),
    lowStockAlertCount: lowStock.length,
  };
}