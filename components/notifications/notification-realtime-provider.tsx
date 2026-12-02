"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { notifyInfo } from "@/lib/notify";
import type { Notification } from "@/types/database";

type NotificationRealtimeContextValue = {
  unreadCount: number;
  latest: Notification[];
  pushEnabled: boolean;
  enablePush: () => Promise<void>;
  refreshUnread: () => Promise<void>;
  markAllReadLocal: () => void;
};

const NotificationRealtimeContext =
  createContext<NotificationRealtimeContextValue | null>(null);

export function useNotificationRealtime() {
  const ctx = useContext(NotificationRealtimeContext);
  if (!ctx) {
    throw new Error(
      "useNotificationRealtime must be used within NotificationRealtimeProvider",
    );
  }
  return ctx;
}

function playSoftChime() {
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 880;
    gain.gain.value = 0.04;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
    osc.stop(ctx.currentTime + 0.26);
  } catch {
    // ignore audio failures
  }
}

async function showBrowserPush(n: Notification) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    const title = n.title;
    const options: NotificationOptions = {
      body: n.body ?? undefined,
      tag: n.id,
      data: { link: n.link },
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
    };
    if (registration?.showNotification) {
      await registration.showNotification(title, options);
    } else {
      // Fallback when no SW (still works on many mobile browsers in foreground).
      new Notification(title, options);
    }
  } catch {
    // permission / browser limits
  }
}

export function NotificationRealtimeProvider({
  userId,
  children,
}: {
  userId: string;
  children: React.ReactNode;
}) {
  const [unreadCount, setUnreadCount] = useState(0);
  const [latest, setLatest] = useState<Notification[]>([]);
  const [pushEnabled, setPushEnabled] = useState(false);
  const channelRef = useRef<RealtimeChannel | null>(null);

  const refreshUnread = useCallback(async () => {
    const supabase = createClient();
    const { count } = await supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("is_read", false);
    setUnreadCount(count ?? 0);

    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(8);
    setLatest((data as Notification[]) ?? []);
  }, [userId]);

  const enablePush = useCallback(async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const result = await Notification.requestPermission();
    setPushEnabled(result === "granted");
    if (result === "granted") {
      notifyInfo("Notifications activées", {
        description: "Les alertes stock et interventions arriveront en direct.",
      });
    }
  }, []);

  const markAllReadLocal = useCallback(() => {
    setUnreadCount(0);
    setLatest((prev) => prev.map((n) => ({ ...n, is_read: true })));
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setPushEnabled(Notification.permission === "granted");
    }
    void refreshUnread();
  }, [refreshUnread]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const row = payload.new as Notification;
          setUnreadCount((c) => c + 1);
          setLatest((prev) => [row, ...prev].slice(0, 8));
          notifyInfo(row.title, {
            description: row.body ?? undefined,
            next: row.link ? "Ouvrir depuis Notifications" : undefined,
          });
          if (typeof navigator !== "undefined" && "vibrate" in navigator) {
            navigator.vibrate([40, 30, 40]);
          }
          playSoftChime();
          void showBrowserPush(row);
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          void refreshUnread();
        },
      )
      .subscribe();

    channelRef.current = channel;
    return () => {
      void supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [userId, refreshUnread]);

  const value = useMemo(
    () => ({
      unreadCount,
      latest,
      pushEnabled,
      enablePush,
      refreshUnread,
      markAllReadLocal,
    }),
    [
      unreadCount,
      latest,
      pushEnabled,
      enablePush,
      refreshUnread,
      markAllReadLocal,
    ],
  );

  return (
    <NotificationRealtimeContext.Provider value={value}>
      {children}
    </NotificationRealtimeContext.Provider>
  );
}
