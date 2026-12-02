import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentUser, hasAnyRole } from "@/lib/auth";

/** Admin: write dispatch URL/secret into app_config so DB triggers can call this app. */
export async function POST() {
  const user = await getCurrentUser();
  if (!user || !hasAnyRole(user, ["ADMIN"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    process.env.VERCEL_URL;
  const secret = process.env.PUSH_DISPATCH_SECRET;
  if (!appUrl || !secret) {
    return NextResponse.json(
      {
        error:
          "Set NEXT_PUBLIC_APP_URL (https) and PUSH_DISPATCH_SECRET in env",
      },
      { status: 503 },
    );
  }

  const base = appUrl.startsWith("http") ? appUrl : `https://${appUrl}`;
  const dispatchUrl = `${base.replace(/\/$/, "")}/api/push/dispatch`;

  const admin = createAdminClient();
  const rows = [
    { key: "push_dispatch_url", value: dispatchUrl },
    { key: "push_dispatch_secret", value: secret },
  ];
  for (const row of rows) {
    const { error } = await admin.from("app_config").upsert({
      ...row,
      updated_at: new Date().toISOString(),
    });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  return NextResponse.json({ ok: true, dispatchUrl });
}
