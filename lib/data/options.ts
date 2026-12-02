import { createClient } from "@/lib/supabase/server";

export async function getCatalogOptions() {
  const supabase = await createClient();
  const [{ data: warehouses }, { data: articles }, { data: suppliers }] =
    await Promise.all([
      supabase
        .from("warehouses")
        .select("id, code, name")
        .eq("is_active", true)
        .order("name"),
      supabase
        .from("articles")
        .select("id, ref, designation, unit, tracking_mode, barcode")
        .eq("is_active", true)
        .order("ref"),
      supabase
        .from("suppliers")
        .select("id, code, name")
        .eq("is_active", true)
        .order("name"),
    ]);

  return {
    warehouses: warehouses ?? [],
    articles: articles ?? [],
    suppliers: suppliers ?? [],
  };
}
