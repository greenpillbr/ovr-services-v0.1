"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { authClient } from "@/lib/auth-client"

/**
 * Handles session-based redirect to /dashboard after login.
 * Must be loaded with `ssr: false` via next/dynamic — better-auth's
 * useSession calls useRef internally which crashes during Next.js SSR.
 */
export function SessionRedirect() {
  const router = useRouter()
  const { data: session, isPending } = authClient.useSession()

  useEffect(() => {
    if (!isPending && session?.user) {
      router.push("/dashboard")
    }
  }, [isPending, session, router])

  return null
}
