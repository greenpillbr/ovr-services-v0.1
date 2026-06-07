import { requireAdmin } from "@/lib/session"
import { listarUsuarios, contarAvaliacoes, listarTodasAvaliacoes, getLlmConfig } from "@/app/actions/admin"
import { AdminDashboard } from "@/components/admin-dashboard"

export default async function AdminPage() {
  const admin = await requireAdmin()

  const [usuarios, totalAvaliacoes, todasAvaliacoes, llmConfig] = await Promise.all([
    listarUsuarios(),
    contarAvaliacoes(),
    listarTodasAvaliacoes(),
    getLlmConfig(),
  ])

  return (
    <AdminDashboard
      usuarios={usuarios}
      currentUserId={admin.id}
      totalAvaliacoes={totalAvaliacoes}
      todasAvaliacoes={todasAvaliacoes}
      llmConfig={llmConfig}
    />
  )
}
