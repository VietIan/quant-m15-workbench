import { NextResponse } from "next/server"
import {
  sendWebPushNotification,
  getAllSubscriptions,
} from "@/lib/push/subscription-store"

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { subscription, payload, delayMs } = body

    const delay = Math.min(Math.max(Number(delayMs || 0), 0), 10000)
    if (delay > 0) {
      await sleep(delay)
    }

    const notificationPayload = {
      title: payload?.title || "Quant M15 — Cảnh báo",
      body: payload?.body || "⚡ Phát hiện biến động thị trường XAU/USD!",
      url: payload?.url || "/",
      tag: payload?.tag || "market-alert",
    }

    // If a specific subscription is passed, send to it directly
    if (subscription?.endpoint && subscription?.keys) {
      const result = await sendWebPushNotification(subscription, notificationPayload)
      return NextResponse.json({
        success: true,
        statusCode: result.statusCode,
      })
    }

    // Otherwise, broadcast to all stored subscriptions
    const allSubs = getAllSubscriptions()
    if (allSubs.length === 0) {
      return NextResponse.json(
        { success: false, message: "No active push subscriptions found" },
        { status: 404 }
      )
    }

    const results = await Promise.allSettled(
      allSubs.map((sub) => sendWebPushNotification(sub, notificationPayload))
    )

    const sentCount = results.filter((r) => r.status === "fulfilled").length

    return NextResponse.json({
      success: true,
      sentCount,
      totalCount: allSubs.length,
    })
  } catch (error) {
    console.error("[Web Push Send Error]:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Push error" },
      { status: 500 }
    )
  }
}
