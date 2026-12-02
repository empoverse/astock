import { createAdminClient } from "@/lib/supabase/admin";

/** Persist dispatch URL/secret (+ optional Vercel bypass) for pg_net triggers. */
export async function ensurePushDispatchConfig(): Promise<{
  ok: boolean;
  dispatchUrl?: string;
  error?: string;
}> {
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    process.env.VERCEL_URL;
  const secret = process.env.PUSH_DISPATCH_SECRET;
  if (!appUrl || !secret) {
    return {
      ok: false,
      error: "Set NEXT_PUBLIC_APP_URL (https) and PUSH_DISPATCH_SECRET in env",
    };
  }

  const base = appUrl.startsWith("http") ? appUrl : `https://${appUrl}`;
  const dispatchUrl = `${base.replace(/\/$/, "")}/api/push/dispatch`;
  const bypass =
    process.env.VERCEL_AUTOMATION_BYPASS_SECRET ||
    process.env.PUSH_VERCEL_BYPASS_SECRET ||
    "";

  const admin = createAdminClient();
  const rows = [
    { key: "push_dispatch_url", value: dispatchUrl },
    { key: "push_dispatch_secret", value: secret },
    { key: "push_vercel_bypass", value: bypass },
  ];
  for (const row of rows) {
    const { error } = await admin.from("app_config").upsert({
      ...row,
      updated_at: new Date().toISOString(),
    });
    if (error) {
      return { ok: false, error: error.message };
    }
  }

  return { ok: true, dispatchUrl };
}
