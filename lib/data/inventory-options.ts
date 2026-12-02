import { createClient } from "@/lib/supabase/server";
import type {
  ArticleOption,
  SupplierOption,
  WarehouseOption,
} from "@/components/inventory/types";

export async function getInventoryFormOptions() {
  const supabase = await createClient();
  const [warehouses, articles, suppliers] = await Promise.all([
    supabase
      .from("warehouses")
      .select("id, code, name")
      .eq("is_active", true)
      .order("code"),
    supabase
      .from("articles")
      .select("id, ref, designation, unit, tracking_mode, barcode")
      .eq("is_active", true)
      .order("ref"),
    supabase
      .from("suppliers")
      .select("id, code, name")
      .eq("is_active", true)
      .order("code"),
  ]);

  return {
    warehouses: (warehouses.data ?? []) as WarehouseOption[],
    articles: (articles.data ?? []) as ArticleOption[],
    suppliers: (suppliers.data ?? []) as SupplierOption[],
  };
}