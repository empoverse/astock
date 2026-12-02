"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  agencySchema,
  articleSchema,
  categorySchema,
  marqueSchema,
  subcategorySchema,
  supplierSchema,
  warehouseSchema,
} from "@/lib/validations";
import { getCurrentUser, hasAnyRole } from "@/lib/auth";

async function requireManager() {
  const user = await getCurrentUser();
  if (!user || !hasAnyRole(user, ["ADMIN", "STOCK_MANAGER"])) {
    throw new Error("Permission refusée");
  }
  return user;
}

export async function upsertAgency(input: unknown, id?: string) {
  await requireManager();
  const data = agencySchema.parse(input);
  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("agencies").update(data).eq("id", id)
    : await supabase.from("agencies").insert(data);
  if (error) throw new Error(error.message);
  revalidatePath("/agences");
}

export async function upsertWarehouse(input: unknown, id?: string) {
  await requireManager();
  const data = warehouseSchema.parse(input);
  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("warehouses").update(data).eq("id", id)
    : await supabase.from("warehouses").insert(data);
  if (error) throw new Error(error.message);
  revalidatePath("/agences");
}

export async function upsertCategory(input: unknown, id?: string) {
  await requireManager();
  const data = categorySchema.parse(input);
  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("categories").update(data).eq("id", id)
    : await supabase.from("categories").insert(data);
  if (error) throw new Error(error.message);
  revalidatePath("/categories");
}

export async function upsertSubcategory(input: unknown, id?: string) {
  await requireManager();
  const data = subcategorySchema.parse(input);
  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("subcategories").update(data).eq("id", id)
    : await supabase.from("subcategories").insert(data);
  if (error) throw new Error(error.message);
  revalidatePath("/categories");
}

export async function upsertMarque(input: unknown, id?: string) {
  await requireManager();
  const data = marqueSchema.parse(input);
  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("marques").update(data).eq("id", id)
    : await supabase.from("marques").insert(data);
  if (error) throw new Error(error.message);
  revalidatePath("/marques");
  revalidatePath("/articles");
}

export async function upsertArticle(input: unknown, id?: string) {
  const user = await requireManager();
  const data = articleSchema.parse(input);
  const supabase = await createClient();
  const base = {
    ...data,
    barcode: data.barcode || null,
  };
  const { error } = id
    ? await supabase.from("articles").update(base).eq("id", id)
    : await supabase.from("articles").insert({ ...base, created_by: user.id });
  if (error) throw new Error(error.message);
  revalidatePath("/articles");
  if (id) revalidatePath(`/articles/${id}`);
}

export async function upsertSupplier(input: unknown, id?: string) {
  await requireManager();
  const data = supplierSchema.parse(input);
  const supabase = await createClient();
  const base = { ...data, email: data.email || null };
  const { error } = id
    ? await supabase.from("suppliers").update(base).eq("id", id)
    : await supabase.from("suppliers").insert(base);
  if (error) throw new Error(error.message);
  revalidatePath("/fournisseurs");
}

const ENTITY_PATHS: Record<
  | "articles"
  | "categories"
  | "subcategories"
  | "marques"
  | "agencies"
  | "warehouses"
  | "suppliers",
  string[]
> = {
  articles: ["/articles"],
  categories: ["/categories", "/articles"],
  subcategories: ["/categories", "/articles"],
  marques: ["/marques", "/articles"],
  agencies: ["/agences"],
  warehouses: ["/agences", "/stock"],
  suppliers: ["/fournisseurs", "/stock"],
};

export async function setEntityActive(
  table:
    | "articles"
    | "categories"
    | "subcategories"
    | "marques"
    | "agencies"
    | "warehouses"
    | "suppliers",
  id: string,
  is_active: boolean,
) {
  await requireManager();
  const supabase = await createClient();
  const { error } = await supabase.from(table).update({ is_active }).eq("id", id);
  if (error) throw new Error(error.message);
  for (const path of ENTITY_PATHS[table]) {
    revalidatePath(path);
  }
  if (table === "articles") revalidatePath(`/articles/${id}`);
}

export async function deleteEntity(
  table:
    | "articles"
    | "categories"
    | "subcategories"
    | "marques"
    | "agencies"
    | "warehouses"
    | "suppliers",
  id: string,
) {
  await requireManager();
  const supabase = await createClient();
  const { error } = await supabase.from(table).delete().eq("id", id);
  if (error) {
    if (
      error.code === "23503" ||
      error.message.toLowerCase().includes("foreign key") ||
      error.message.toLowerCase().includes("violates foreign key")
    ) {
      throw new Error(
        "Suppression impossible : cet élément est encore lié à d'autres données (articles, stock, mouvements…). Désactivez-le plutôt.",
      );
    }
    throw new Error(error.message);
  }
  for (const path of ENTITY_PATHS[table]) {
    revalidatePath(path);
  }
}
