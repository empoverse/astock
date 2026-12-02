"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";

export async function startInventorySession(warehouseId: string, notes?: string) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Non authentifié");
  const supabase = await createClient();

  const { data: refData, error: refError } = await supabase.rpc(
    "generate_document_reference",
    { p_prefix: "INV" },
  );
  if (refError) throw new Error(refError.message);

  const { data: session, error } = await supabase
    .from("inventory_sessions")
    .insert({
      warehouse_id: warehouseId,
      reference: refData as string,
      status: "IN_PROGRESS",
      started_by: user.id,
      notes: notes ?? null,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  const { data: balances } = await supabase
    .from("stock_balances")
    .select("article_id, condition, quantity")
    .eq("warehouse_id", warehouseId);

  if (balances?.length) {
    await supabase.from("inventory_items").insert(
      balances.map((b) => ({
        session_id: session.id,
        article_id: b.article_id,
        condition: b.condition,
        expected_quantity: b.quantity,
        counted_quantity: null,
      })),
    );
  }

  revalidatePath("/inventaires");
  return session.id as string;
}

export async function updateInventoryCount(
  itemId: string,
  countedQuantity: number,
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("inventory_items")
    .update({ counted_quantity: countedQuantity })
    .eq("id", itemId);
  if (error) throw new Error(error.message);
  revalidatePath("/inventaires");
}

export async function completeInventorySession(sessionId: string) {
  const supabase = await createClient();
  const { data: items, error } = await supabase
    .from("inventory_items")
    .select("*")
    .eq("session_id", sessionId);
  if (error) throw new Error(error.message);

  const discrepancies = (items ?? [])
    .filter(
      (i) =>
        i.counted_quantity !== null &&
        Number(i.counted_quantity) !== Number(i.expected_quantity),
    )
    .map((i) => ({
      session_id: sessionId,
      inventory_item_id: i.id,
      expected: Number(i.expected_quantity),
      counted: Number(i.counted_quantity),
      difference: Number(i.counted_quantity) - Number(i.expected_quantity),
    }));

  if (discrepancies.length) {
    await supabase.from("inventory_discrepancies").insert(discrepancies);
  }

  const { error: updError } = await supabase
    .from("inventory_sessions")
    .update({ status: "COMPLETED", completed_at: new Date().toISOString() })
    .eq("id", sessionId);
  if (updError) throw new Error(updError.message);

  revalidatePath("/inventaires");
}
