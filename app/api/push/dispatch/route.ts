import { NextResponse } from "next/server";
import { sendWebPushToUser } from "@/lib/push/web-push-server";

/**
 * Called by DB trigger (pg_net) or Supabase Database Webhook.
 * Auth: Authorization: Bearer <PUSH_DISPATCH_SECRET>
 */
export async function POST(request: Request) {
  const secret = process.env.PUSH_DISPATCH_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "PUSH_DISPATCH_SECRET not configured" },
      { status: 503 },
    );
  }

  const auth = request.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (token !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const payload = await request.json();
  if (!payload?.user_id || !payload?.title) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  try {
    const result = await sendWebPushToUser({
      id: payload.id,
      user_id: payload.user_id,
      title: payload.title,
      body: payload.body,
      link: payload.link,
      kind: payload.kind,
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Push failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
