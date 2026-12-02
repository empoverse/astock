import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensurePushDispatchConfig } from "@/lib/push/sync-dispatch-config";

/** Any signed-in user can refresh DB dispatch config (uses service role). */
export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await ensurePushDispatchConfig();
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.error?.includes("Set ") ? 503 : 500 },
    );
  }

  return NextResponse.json({ ok: true, dispatchUrl: result.dispatchUrl });
}
