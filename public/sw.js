/* SRM Pilot service worker — mobile push + notification clicks */
self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data) return;
  if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
    return;
  }
  if (data.type !== "SHOW_NOTIFICATION") return;
  const { title, options } = data.payload || {};
  if (!title) return;
  event.waitUntil(
    self.registration.showNotification(title, {
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      vibrate: [80, 40, 80],
      ...options,
    }),
  );
});

self.addEventListener("push", (event) => {
  let payload = {
    title: "SRM Pilot",
    body: "Nouvelle alerte",
    link: "/notifications",
    tag: "srm-pilot",
  };
  try {
    if (event.data) {
      payload = { ...payload, ...event.data.json() };
    }
  } catch {
    try {
      payload.body = event.data?.text() || payload.body;
    } catch {
      // ignore
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      tag: payload.tag || payload.id || "srm-pilot",
      data: { link: payload.link || "/notifications" },
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      vibrate: [80, 40, 80],
      requireInteraction: false,
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const link =
    (event.notification.data && event.notification.data.link) ||
    "/notifications";
  const url = new URL(link, self.location.origin).href;

  event.waitUntil(
    (async () => {
      const all = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      for (const client of all) {
        if ("focus" in client) {
          await client.focus();
          if ("navigate" in client) {
            await client.navigate(url);
          } else {
            client.postMessage({ type: "NAVIGATE", url });
          }
          return;
        }
      }
      await self.clients.openWindow(url);
    })(),
  );
});
