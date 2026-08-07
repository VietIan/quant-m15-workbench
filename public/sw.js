/// <reference lib="webworker" />

// ─── Quant M15 PWA Service Worker ───
// Direct network for APIs, push notification handler

const CACHE_NAME = "quant-m15-v2"
const STATIC_ASSETS = ["/icons/icon-192x192.png", "/icons/icon-512x512.png"]

// ── Install: pre-cache icons ──
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  )
  self.skipWaiting()
})

// ── Activate: clean old caches ──
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  )
  self.clients.claim()
})

// ── Push notification handler ──
self.addEventListener("push", (event) => {
  let data = { title: "Quant M15", body: "Có biến động thị trường!", icon: "/icons/icon-192x192.png" }

  if (event.data) {
    try {
      const payload = event.data.json()
      data = { ...data, ...payload }
    } catch {
      data.body = event.data.text()
    }
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: data.icon || "/icons/icon-192x192.png",
      badge: "/icons/icon-192x192.png",
      vibrate: [200, 100, 200],
      tag: data.tag || "market-alert",
      renotify: true,
      data: data.url || "/",
    })
  )
})

// ── Notification click: open app ──
self.addEventListener("notificationclick", (event) => {
  event.notification.close()

  const targetUrl = event.notification.data || "/"

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        // Focus existing window if available
        for (const client of clients) {
          if (client.url.includes(self.location.origin)) {
            client.focus()
            client.navigate(targetUrl)
            return
          }
        }
        // Otherwise open new window
        return self.clients.openWindow(targetUrl)
      })
  )
})
