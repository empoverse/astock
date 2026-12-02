"use client";

import { usePathname } from "next/navigation";
import { BellRing } from "lucide-react";
import { useNotificationRealtime } from "@/components/notifications/notification-realtime-provider";
import { Button } from "@/components/ui/button";

/** Persistent prompt until this device has system notification permission. */
export function PushEnableBanner() {
  const pathname = usePathname();
  const { pushEnabled, enablePush, connection } = useNotificationRealtime();
  // Full-page inbox already includes the enable action.
  if (pushEnabled || pathname.startsWith("/notifications")) return null;

  return (
    <div className="mb-3 flex flex-col gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-0.5">
        <p className="flex items-center gap-2 text-sm font-medium">
          <BellRing className="size-4 shrink-0" />
          Activer les popups mobile
        </p>
        <p className="text-xs text-muted-foreground">
          Sans cette étape, les alertes restent dans l’app (cloche) et ne
          sortent pas en notification système. WS: {connection}.
        </p>
      </div>
      <Button
        type="button"
        size="sm"
        className="shrink-0"
        onClick={() => void enablePush()}
      >
        Autoriser les notifications
      </Button>
    </div>
  );
}
