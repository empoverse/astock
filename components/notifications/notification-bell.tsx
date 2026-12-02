"use client";

import Link from "next/link";
import { Bell, BellRing } from "lucide-react";
import { useNotificationRealtime } from "@/components/notifications/notification-realtime-provider";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";

export function NotificationBell() {
  const { unreadCount, latest, pushEnabled, enablePush } =
    useNotificationRealtime();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="touch-target relative"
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
            <span
              className={cn(
                "absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground",
              )}
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          ) : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="flex items-center justify-between gap-2">
          <span>Notifications</span>
          {!pushEnabled ? (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="h-7 text-xs"
              onClick={() => void enablePush()}
            >
              Activer push
            </Button>
          ) : (
            <span className="text-[10px] font-normal text-muted-foreground">
              Temps réel ON
            </span>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {latest.length === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-muted-foreground">
            Aucune alerte pour le moment.
          </p>
        ) : (
          latest.map((n) => (
            <DropdownMenuItem key={n.id} asChild className="items-start gap-2">
              <Link href={n.link || "/notifications"}>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p
                    className={cn(
                      "truncate text-sm",
                      !n.is_read && "font-semibold",
                    )}
                  >
                    {n.title}
                  </p>
                  {n.body ? (
                    <p className="line-clamp-2 text-xs text-muted-foreground">
                      {n.body}
                    </p>
                  ) : null}
                  <p className="text-[10px] text-muted-foreground">
                    {formatRelative(n.created_at)}
                  </p>
                </div>
              </Link>
            </DropdownMenuItem>
          ))
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/notifications" className="justify-center font-medium">
            Voir tout
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
