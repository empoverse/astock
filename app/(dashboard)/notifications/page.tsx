import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { formatRelative } from "@/lib/format";
import { MarkNotificationsReadButton } from "@/components/notifications/mark-read-button";
import Link from "next/link";

export const metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const user = await getCurrentUser();
  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", user!.id)
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Alertes WebSocket en direct sur tous les appareils connectés. Sur mobile, activez Push dans la cloche et (iPhone) ajoutez l’app à l’écran d’accueil."
        actions={<MarkNotificationsReadButton />}
      />

      {(data ?? []).length === 0 ? (
        <EmptyState title="Aucune notification" />
      ) : (
        <div className="space-y-2">
          {(data ?? []).map((n) => (
            <div
              key={n.id}
              className="flex items-start justify-between gap-4 rounded-xl border p-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-medium">{n.title}</p>
                  {!n.is_read ? <Badge>Nouveau</Badge> : null}
                </div>
                {n.body ? (
                  <p className="mt-1 text-sm text-muted-foreground">{n.body}</p>
                ) : null}
                <p className="mt-2 text-xs text-muted-foreground">
                  {formatRelative(n.created_at)}
                </p>
              </div>
              {n.link ? (
                <Link
                  href={n.link}
                  className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                  Ouvrir
                </Link>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
