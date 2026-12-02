import { createAdminClient } from "@/lib/supabase/admin";

// CJS module — avoid default-import for Turbopack.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const webpush = require("web-push") as {
  setVapidDetails: (subject: string, publicKey: string, privateKey: string) => void;
  sendNotification: (
    subscription: {
      endpoint: string;
      keys: { p256dh: string; auth: string };
    },
    payload: string,
    options?: { TTL?: number },
  ) => Promise<unknown>;
};

export type PushPayload = {
  id?: string;
  user_id: string;
  title: string;
  body?: string | null;
  link?: string | null;
  kind?: string | null;
};

function configureWebPush() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject =
    process.env.VAPID_SUBJECT || "mailto:admin@srm-tta.ma";
  if (!publicKey || !privateKey) {
    throw new Error(
      "VAPID keys missing (NEXT_PUBLIC_VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY)",
    );
  }
  webpush.setVapidDetails(subject, publicKey, privateKey);
}

export async function sendWebPushToUser(payload: PushPayload) {
  configureWebPush();
  const admin = createAdminClient();
  const { data: subs, error } = await admin
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .eq("user_id", payload.user_id);

  if (error) throw new Error(error.message);
  if (!subs || subs.length === 0) {
    return { sent: 0, failed: 0 };
  }

  const body = JSON.stringify({
    id: payload.id,
    title: payload.title,
    body: payload.body ?? "",
    link: payload.link || "/notifications",
    tag: payload.id || payload.kind || "srm-pilot",
  });

  let sent = 0;
  let failed = 0;

  for (const sub of subs) {
    try {
      await webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth },
        },
        body,
        { TTL: 60 * 60 },
      );
      sent += 1;
    } catch (err) {
      failed += 1;
      const status = (err as { statusCode?: number })?.statusCode;
      if (status === 404 || status === 410) {
        await admin.from("push_subscriptions").delete().eq("id", sub.id);
      }
    }
  }

  return { sent, failed };
}
