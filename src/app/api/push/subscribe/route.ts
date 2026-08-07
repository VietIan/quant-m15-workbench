import { NextResponse } from "next/server"
import {
  saveSubscription,
  removeSubscription,
  type StoredPushSubscription,
} from "@/lib/push/subscription-store"

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { subscription, action } = body

    if (!subscription?.endpoint) {
      return NextResponse.json(
        { error: "Invalid subscription object" },
        { status: 400 }
      )
    }

    if (action === "unsubscribe") {
      removeSubscription(subscription.endpoint)
      return NextResponse.json({ success: true, message: "Unsubscribed" })
    }

    const storedSub: StoredPushSubscription = {
      endpoint: subscription.endpoint,
      keys: subscription.keys,
      createdAt: Date.now(),
    }

    saveSubscription(storedSub)

    return NextResponse.json({
      success: true,
      message: "Push subscription saved successfully",
    })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal Error" },
      { status: 500 }
    )
  }
}

export async function GET() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  return NextResponse.json({ publicKey })
}
