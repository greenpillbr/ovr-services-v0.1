import { redirect } from "next/navigation"
import { requireAdmin } from "@/lib/session"
import { listarUsuarios } from "@/app/actions/admin"
import { AdminDashboard } from "@/components/admin-dashboard"

export default async function AdminPage() {
  const admin = await requireAdmin()
  if (!admin) redirect("/")

  const usuarios = await listarUsuarios()

  return <AdminDashboard usuarios={usuarios} currentUserId={admin.id} />
}
