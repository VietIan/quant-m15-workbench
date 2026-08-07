import webpush from "web-push"

export type PushSubscriptionKeys = {
  p256dh: string
  auth: string
}

export type StoredPushSubscription = {
  endpoint: string
  keys: PushSubscriptionKeys
  createdAt: number
}

// Global in-memory set of subscriptions
const globalSubscriptions = new Map<string, StoredPushSubscription>()

export function saveSubscription(sub: StoredPushSubscription) {
  if (!sub.endpoint || !sub.keys?.p256dh || !sub.keys?.auth) return
  globalSubscriptions.set(sub.endpoint, sub)
}

export function removeSubscription(endpoint: string) {
  globalSubscriptions.delete(endpoint)
}

export function getAllSubscriptions(): StoredPushSubscription[] {
  return Array.from(globalSubscriptions.values())
}

function initWebPush() {
  const publicKey = process.env.VAPID_PUBLIC_KEY
  const privateKey = process.env.VAPID_PRIVATE_KEY
  const subject = process.env.VAPID_SUBJECT || "mailto:admin@quantm15.local"

  if (!publicKey || !privateKey) {
    throw new Error("Missing VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY")
  }

  webpush.setVapidDetails(subject, publicKey, privateKey)
}

export async function sendWebPushNotification(
  subscription: { endpoint: string; keys: PushSubscriptionKeys },
  payload: { title: string; body: string; url?: string; tag?: string }
) {
  initWebPush()

  return webpush.sendNotification(
    subscription,
    JSON.stringify({
      title: payload.title,
      body: payload.body,
      url: payload.url || "/",
      tag: payload.tag || "market-alert",
      sentAt: new Date().toISOString(),
    }),
    {
      TTL: 60,
      urgency: "high",
    }
  )
}
