import { requireAdmin } from "@/lib/session"
import { listarUsuarios, contarAvaliacoes, listarTodasAvaliacoes, getLlmConfig, listarAvaliacoesParaRevisao } from "@/app/actions/admin"
import { AdminDashboard } from "@/components/admin-dashboard"

export default async function AdminPage() {
  const admin = await requireAdmin()

  const [usuarios, totalAvaliacoes, todasAvaliacoes, llmConfig, avaliacoesParaRevisao] = await Promise.all([
    listarUsuarios(),
    contarAvaliacoes(),
    listarTodasAvaliacoes(),
    getLlmConfig(),
    listarAvaliacoesParaRevisao(),
  ])

  return (
    <AdminDashboard
      usuarios={usuarios}
      currentUserId={admin.id}
      totalAvaliacoes={totalAvaliacoes}
      todasAvaliacoes={todasAvaliacoes}
      llmConfig={llmConfig}
      avaliacoesParaRevisao={avaliacoesParaRevisao}
    />
  )
}
