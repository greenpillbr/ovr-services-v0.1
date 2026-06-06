import { auth } from "@/lib/auth"
import { headers } from "next/headers"

export async function getSession() {
  return auth.api.getSession({ headers: await headers() })
}

export async function getCurrentUser() {
  const session = await getSession()
  return session?.user ?? null
}

export async function requireUser() {
  const user = await getCurrentUser()
  if (!user) return null
  return user
}

export async function requireAdmin() {
  const user = await getCurrentUser()
  if (!user || (user as { role?: string }).role !== "admin") return null
  return user
}
