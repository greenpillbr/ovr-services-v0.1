import { auth } from "@/lib/auth"
import { headers } from "next/headers"
import { redirect } from "next/navigation"

export async function getSession() {
  return auth.api.getSession({ headers: await headers() })
}

export async function getCurrentUser() {
  const session = await getSession()
  return session?.user ?? null
}

/**
 * Returns the current user or redirects to "/" if not authenticated.
 * Use in Server Components / Server Actions that require a logged-in user.
 */
export async function requireUser() {
  const user = await getCurrentUser()
  if (!user) redirect("/")
  return user
}

/**
 * Returns the current user or redirects to "/" if the user is not an admin.
 * Use in Server Components / Server Actions that require admin access.
 */
export async function requireAdmin() {
  const user = await getCurrentUser()
  if (!user || (user as { role?: string }).role !== "admin") redirect("/")
  return user
}
