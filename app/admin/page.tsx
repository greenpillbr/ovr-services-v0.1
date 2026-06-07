import { requireAdmin } from "@/lib/session"
import { listarUsuarios, contarAvaliacoes } from "@/app/actions/admin"
import { AdminDashboard } from "@/components/admin-dashboard"

export default async function AdminPage() {
  const admin = await requireAdmin()

  const [usuarios, totalAvaliacoes] = await Promise.all([
    listarUsuarios(),
    contarAvaliacoes(),
  ])

  return (
    <AdminDashboard
      usuarios={usuarios}
      currentUserId={admin.id}
      totalAvaliacoes={totalAvaliacoes}
    />
  )
}
