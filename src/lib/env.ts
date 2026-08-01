import "server-only"

import { z } from "zod"

const serverEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  SUPABASE_SECRET_KEY: z.string().min(1),
  TWELVE_DATA_API_KEY: z.string().min(1),
})

const result = serverEnvSchema.safeParse({
  NEXT_PUBLIC_SUPABASE_URL:
    process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_SECRET_KEY:
    process.env.SUPABASE_SECRET_KEY,
  TWELVE_DATA_API_KEY:
    process.env.TWELVE_DATA_API_KEY,
})

if (!result.success) {
  const fields = result.error.issues
    .map((issue) => issue.path.join("."))
    .join(", ")

  throw new Error(`Biến môi trường thiếu hoặc không hợp lệ: ${fields}`)
}

export const serverEnv = result.data