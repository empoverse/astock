"use client";

import { useRouter } from "next/navigation";
import { useNotificationRealtime } from "@/components/notifications/notification-realtime-provider";
import { notifyError, notifySuccess } from "@/lib/notify";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

export function MarkNotificationsReadButton() {
  const router = useRouter();
  const { markAllReadLocal } = useNotificationRealtime();

  async function markAll() {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", user.id)
      .eq("is_read", false);
    if (error) {
      notifyError(error, "Impossible de marquer comme lu", "Rechargez la page puis réessayez.");
      return;
    }
    markAllReadLocal();
    notifySuccess("Notifications marquées comme lues", {
      next: "Les nouvelles alertes apparaîtront ici.",
    });
    router.refresh();
  }

  return (
    <Button
      variant="outline"
      size="sm"
      className="shrink-0 touch-manipulation"
      onClick={markAll}
    >
      Tout lire
    </Button>
  );
}
