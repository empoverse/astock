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
import { notifyInfo, notifyError } from "@/lib/notify";
import {
  ensureServiceWorker,
  showNotificationViaSW,
  subscribeDevicePush,
} from "@/lib/push/register-client";
import type { Notification } from "@/types/database";

type ConnectionState = "connecting" | "connected" | "disconnected";

type NotificationRealtimeContextValue = {
  unreadCount: number;
  latest: Notification[];
  pushEnabled: boolean;
  connection: ConnectionState;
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
    // ignore
  }
}

async function deliverToDevice(n: Notification) {
  await showNotificationViaSW(n.title, {
    body: n.body ?? undefined,
    tag: n.id,
    data: { link: n.link || "/notifications" },
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
  });
  notifyInfo(n.title, {
    description: n.body ?? undefined,
    next: n.link ? "Touchez la notification pour ouvrir" : undefined,
  });
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    navigator.vibrate([60, 40, 60]);
  }
  playSoftChime();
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
  const [connection, setConnection] = useState<ConnectionState>("connecting");
  const [reconnectToken, setReconnectToken] = useState(0);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const seenIdsRef = useRef<Set<string>>(new Set());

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
    try {
      const result = await subscribeDevicePush();
      setPushEnabled(result.ok);
      if (result.ok) {
        void fetch("/api/push/sync-config", { method: "POST" });
        notifyInfo("Notification mobile activée", {
          description:
            result.error ||
            "Une alerte test a été envoyée. Les prochaines CRUD apparaîtront en popup.",
        });
      } else {
        notifyError(
          new Error(result.error || "Activation refusée"),
          "Push mobile impossible",
          result.error ||
            "Autorisez les notifications ou installez l’app sur l’écran d’accueil.",
        );
      }
    } catch (err) {
      notifyError(err, "Activation push impossible");
    }
  }, []);

  const markAllReadLocal = useCallback(() => {
    setUnreadCount(0);
    setLatest((prev) => prev.map((n) => ({ ...n, is_read: true })));
  }, []);

  useEffect(() => {
    void ensureServiceWorker();
    if (typeof window !== "undefined" && "Notification" in window) {
      const granted = Notification.permission === "granted";
      setPushEnabled(granted);
      // Re-bind Web Push endpoint if OS permission was already granted.
      if (granted) {
        void subscribeDevicePush().then((r) => {
          setPushEnabled(r.ok || granted);
          if (r.ok) void fetch("/api/push/sync-config", { method: "POST" });
        });
      }
    }
    void refreshUnread();
  }, [refreshUnread]);

  useEffect(() => {
    const supabase = createClient();
    setConnection("connecting");

    const channel = supabase
      .channel(`notifications-ws:${userId}:${reconnectToken}`)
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
          if (seenIdsRef.current.has(row.id)) return;
          seenIdsRef.current.add(row.id);
          if (seenIdsRef.current.size > 200) {
            seenIdsRef.current = new Set([...seenIdsRef.current].slice(-100));
          }
          setUnreadCount((c) => c + 1);
          setLatest((prev) => [row, ...prev].slice(0, 8));
          void deliverToDevice(row);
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
      .subscribe((status) => {
        if (status === "SUBSCRIBED") setConnection("connected");
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setConnection("disconnected");
        }
        if (status === "CLOSED") setConnection("disconnected");
      });

    channelRef.current = channel;

    function onVisible() {
      if (document.visibilityState === "visible") {
        void refreshUnread();
        if (channelRef.current?.state !== "joined") {
          setReconnectToken((n) => n + 1);
        }
      }
    }
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onVisible);

    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onVisible);
      void supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [userId, refreshUnread, reconnectToken]);

  useEffect(() => {
    if (connection !== "disconnected") return;
    const t = window.setTimeout(() => setReconnectToken((n) => n + 1), 3000);
    return () => window.clearTimeout(t);
  }, [connection]);

  const value = useMemo(
    () => ({
      unreadCount,
      latest,
      pushEnabled,
      connection,
      enablePush,
      refreshUnread,
      markAllReadLocal,
    }),
    [
      unreadCount,
      latest,
      pushEnabled,
      connection,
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
