"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  adjustStockSchema,
  issueStockSchema,
  receivePurchaseSchema,
  transferRequestSchema,
} from "@/lib/validations";

export async function receivePurchaseAction(input: unknown) {
  const data = receivePurchaseSchema.parse(input);
  const supabase = await createClient();
  const { data: movementId, error } = await supabase.rpc("receive_purchase", {
    p_warehouse_id: data.warehouse_id,
    p_supplier_id: data.supplier_id ?? null,
    p_items: data.items,
    p_notes: data.notes ?? null,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/stock");
  revalidatePath("/mouvements");
  return movementId as string;
}

export async function issueStockAction(input: unknown) {
  const data = issueStockSchema.parse(input);
  const supabase = await createClient();
  const { data: movementId, error } = await supabase.rpc("issue_stock", {
    p_warehouse_id: data.warehouse_id,
    p_items: data.items,
    p_reason: data.reason,
    p_notes: data.notes ?? null,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/stock");
  revalidatePath("/mouvements");
  return movementId as string;
}

export async function createTransferAction(input: unknown) {
  const data = transferRequestSchema.parse(input);
  const supabase = await createClient();
  const { data: transferId, error } = await supabase.rpc("create_transfer_request", {
    p_source_id: data.source_warehouse_id,
    p_dest_id: data.destination_warehouse_id,
    p_items: data.items,
    p_notes: data.notes ?? null,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/transferts");
  return transferId as string;
}

export async function submitTransferAction(transferId: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_transfer_request", {
    p_transfer_id: transferId,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/transferts");
}

export async function approveTransferAction(transferId: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("approve_transfer", {
    p_transfer_id: transferId,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/transferts");
}

export async function rejectTransferAction(transferId: string, reason: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("reject_transfer", {
    p_transfer_id: transferId,
    p_reason: reason,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/transferts");
}

export async function dispatchTransferAction(transferId: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("dispatch_transfer", {
    p_transfer_id: transferId,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/transferts");
  revalidatePath("/stock");
}

export async function confirmReceptionAction(
  transferId: string,
  items: Array<{
    transfer_item_id: string;
    quantity_received: number;
    quantity_damaged: number;
    notes?: string;
  }>,
) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("confirm_transfer_reception", {
    p_transfer_id: transferId,
    p_items: items,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/transferts");
  revalidatePath("/stock");
}

export async function adjustStockAction(input: unknown) {
  const data = adjustStockSchema.parse(input);
  const supabase = await createClient();
  const { data: movementId, error } = await supabase.rpc("adjust_stock", {
    p_warehouse_id: data.warehouse_id,
    p_article_id: data.article_id,
    p_condition: data.condition,
    p_new_quantity: data.new_quantity,
    p_reason: data.reason,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/stock");
  revalidatePath("/mouvements");
  return movementId as string;
}

export async function changeConditionAction(
  equipmentUnitId: string,
  newCondition: "NEW" | "USED_FUNCTIONAL" | "USED_DAMAGED",
  reason: string,
) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("change_equipment_condition", {
    p_equipment_unit_id: equipmentUnitId,
    p_new_condition: newCondition,
    p_reason: reason,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/equipements");
  revalidatePath("/stock");
}
