"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

export function MarkNotificationsReadButton() {
  const router = useRouter();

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
      toast.error(error.message);
      return;
    }
    toast.success("Notifications marquées comme lues");
    router.refresh();
  }

  return (
    <Button variant="outline" onClick={markAll}>
      Tout marquer comme lu
    </Button>
  );
}
