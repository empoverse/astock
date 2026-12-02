#!/usr/bin/env node
/**
 * Create default ADMIN user for SRM-TTA Stock.
 * Usage:
 *   node scripts/create-admin.mjs [email] [fullName] [password]
 * Defaults:
 *   aypub@srm-tta.ma / Aypub / (required password arg or ADMIN_PASSWORD env)
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

function loadEnvLocal() {
  const path = resolve(process.cwd(), ".env.local");
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const i = trimmed.indexOf("=");
    const key = trimmed.slice(0, i);
    let val = trimmed.slice(i + 1);
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.argv[2] || "aypub@srm-tta.ma";
const fullName = process.argv[3] || "Aypub";
const password =
  process.argv[4] || process.env.ADMIN_PASSWORD || "Aypub@SRM2026";

if (!url || !serviceKey || url.includes("YOUR_PROJECT") || url === "placeholder") {
  console.error(
    "Supabase n'est pas configuré. Renseignez NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY dans .env.local",
  );
  process.exit(1);
}

const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data: created, error } = await admin.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: { full_name: fullName },
});

if (error) {
  console.error("Création Auth échouée:", error.message);
  process.exit(1);
}

const userId = created.user.id;

await admin
  .from("profiles")
  .update({ full_name: fullName, email, is_active: true })
  .eq("id", userId);

const { error: roleError } = await admin.from("user_roles").upsert(
  { user_id: userId, role: "ADMIN" },
  { onConflict: "user_id,role" },
);

if (roleError) {
  console.error("Attribution du rôle ADMIN échouée:", roleError.message);
  process.exit(1);
}

const { data: warehouses } = await admin.from("warehouses").select("id");
if (warehouses?.length) {
  await admin.from("user_warehouse_access").upsert(
    warehouses.map((w) => ({
      user_id: userId,
      warehouse_id: w.id,
      can_manage: true,
    })),
    { onConflict: "user_id,warehouse_id" },
  );
}

console.log("Admin créé:");
console.log(`  Nom   : ${fullName}`);
console.log(`  Email : ${email}`);
console.log(`  Rôle  : ADMIN`);
console.log(`  Id    : ${userId}`);
console.log("Connectez-vous sur /connexion avec cet e-mail et le mot de passe défini.");
