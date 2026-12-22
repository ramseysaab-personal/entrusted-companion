/* Entrusted Companion: notifications only (Ramsey, Dec 21 2026).
   This worker shows a reminder the server sends (the daily summary, a prayer time) and opens the app when it is tapped.
   It keeps no copy of the app and answers no page requests, so it cannot hold an old version of the app in place. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : "" }; }
  const jobs = [self.registration.showNotification(d.title || "Entrusted", { body: d.body || "", icon: "/icon-192.png", badge: "/icon-192.png", tag: d.tag || "entrusted", renotify: !!d.tag, data: { url: d.url || "/" } })];
  if (self.navigator && self.navigator.setAppBadge) jobs.push(self.navigator.setAppBadge(1).catch(() => {}));
  e.waitUntil(Promise.all(jobs));
});
self.addEventListener("notificationclick", e => {
  e.notification.close(); const url = (e.notification.data || {}).url || "/";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => {
    for (const c of cs) if ("focus" in c) { if (c.navigate) c.navigate(url).catch(() => {}); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
