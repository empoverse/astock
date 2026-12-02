"use client";

import Link from "next/link";
import { Bell, BellRing } from "lucide-react";
import { useNotificationRealtime } from "@/components/notifications/notification-realtime-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Opens the full-page notifications inbox (no dropdown). */
export function NotificationBell() {
  const { unreadCount, connection } = useNotificationRealtime();

  return (
    <Button
      variant="ghost"
      size="icon"
      className="touch-target relative"
      asChild
    >
      <Link
        href="/notifications"
        aria-label={
          unreadCount > 0
            ? `${unreadCount} notification(s) non lue(s)`
            : "Notifications"
        }
      >
        {unreadCount > 0 ? (
          <BellRing className="size-4" />
        ) : (
          <Bell className="size-4" />
        )}
        {unreadCount > 0 ? (
          <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
        <span
          className={cn(
            "absolute bottom-1 right-1 size-1.5 rounded-full",
            connection === "connected"
              ? "bg-emerald-500"
              : connection === "connecting"
                ? "bg-amber-400"
                : "bg-destructive",
          )}
          title={
            connection === "connected"
              ? "WebSocket connecté"
              : connection === "connecting"
                ? "Connexion…"
                : "WebSocket déconnecté"
          }
        />
      </Link>
    </Button>
  );
}
