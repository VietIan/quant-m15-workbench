import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // Expose Vercel Git metadata để hiển thị build identifier.
  // Đây là metadata công khai từ Vercel, không phải secret.
  env: {
    NEXT_PUBLIC_BUILD_SHA:
      process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local",
    NEXT_PUBLIC_BUILD_ENV:
      process.env.VERCEL_ENV ?? "development",
  },
}

export default nextConfig
