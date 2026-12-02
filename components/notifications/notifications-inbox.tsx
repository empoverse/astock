"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  BellOff,
  BellRing,
  ChevronRight,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useNotificationRealtime } from "@/components/notifications/notification-realtime-provider";
import { MarkNotificationsReadButton } from "@/components/notifications/mark-read-button";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";
import { createClient } from "@/lib/supabase/client";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Notification } from "@/types/database";

export function NotificationsInbox({
  initialItems,
}: {
  initialItems: Notification[];
}) {
  const { latest, unreadCount, pushEnabled, connection, enablePush } =
    useNotificationRealtime();
  const [items, setItems] = useState<Notification[]>(initialItems);

  useEffect(() => {
    // Merge live websocket inserts on top of the server list.
    setItems((prev) => {
      const map = new Map<string, Notification>();
      for (const n of [...latest, ...prev]) map.set(n.id, n);
      return [...map.values()].sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      );
    });
  }, [latest]);

  useEffect(() => {
    // Keep full inbox fresh when landing on the page.
    let cancelled = false;
    async function load() {
      const supabase = createClient();
      const { data } = await supabase
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      if (!cancelled && data) setItems(data as Notification[]);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const unread = useMemo(
    () => items.filter((n) => !n.is_read).length || unreadCount,
    [items, unreadCount],
  );

  return (
    <div className="flex min-h-[calc(100dvh-8rem)] flex-col md:min-h-[calc(100dvh-6rem)]">
      <div className="sticky top-12 z-10 -mx-3 border-b bg-background/95 px-3 py-3 backdrop-blur sm:-mx-4 sm:px-4 md:top-14 md:mx-0 md:rounded-2xl md:border md:px-5 md:py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
                Notifications
              </h2>
              {unread > 0 ? (
                <Badge variant="destructive">{unread} non lue(s)</Badge>
              ) : (
                <Badge variant="secondary">À jour</Badge>
              )}
            </div>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              {connection === "connected" ? (
                <Wifi className="size-3.5 text-emerald-500" />
              ) : (
                <WifiOff className="size-3.5 text-destructive" />
              )}
              {connection === "connected"
                ? "Temps réel actif"
                : connection === "connecting"
                  ? "Connexion…"
                  : "Hors ligne — reconnexion…"}
            </p>
          </div>
          <MarkNotificationsReadButton />
        </div>

        <div className="mt-3">
          {!pushEnabled ? (
            <Button
              type="button"
              className="h-11 w-full touch-manipulation"
              onClick={() => void enablePush()}
            >
              <BellRing className="size-4" />
              Activer les popups système
            </Button>
          ) : (
            <p className="rounded-xl bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
              Push activé — les alertes apparaissent aussi en notification
              mobile.
            </p>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-1 items-center justify-center py-16">
          <EmptyState
            title="Aucune notification"
            description="Les créations, mouvements et alertes stock apparaîtront ici en plein écran."
            icon={BellOff}
          />
        </div>
      ) : (
        <ul className="-mx-3 mt-1 divide-y border-b sm:-mx-4 md:mx-0 md:mt-4 md:overflow-hidden md:rounded-2xl md:border">
          {items.map((n) => {
            const href = n.link || "/notifications";
            return (
              <li key={n.id}>
                <Link
                  href={href}
                  className={cn(
                    "flex min-h-16 items-start gap-3 px-3 py-4 transition-colors active:bg-muted/70 sm:px-4 md:px-5",
                    !n.is_read ? "bg-primary/5" : "bg-background",
                  )}
                >
                  <span
                    className={cn(
                      "mt-1.5 size-2.5 shrink-0 rounded-full",
                      !n.is_read ? "bg-primary" : "bg-transparent",
                    )}
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={cn(
                          "text-[15px] leading-snug",
                          !n.is_read && "font-semibold",
                        )}
                      >
                        {n.title}
                      </p>
                      <span className="shrink-0 text-[11px] text-muted-foreground">
                        {formatRelative(n.created_at)}
                      </span>
                    </div>
                    {n.body ? (
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {n.body}
                      </p>
                    ) : null}
                    <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                      {n.kind}
                    </p>
                  </div>
                  <ChevronRight className="mt-1 size-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
