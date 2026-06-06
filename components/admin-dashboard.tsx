"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { authClient } from "@/lib/auth-client"
import {
  definirRole,
  definirBanimento,
  removerUsuario,
  avaliacoesDoUsuario,
} from "@/app/actions/admin"
import { NeumorphicCard } from "@/components/neumorphic-card"
import { NeumorphicButton } from "@/components/neumorphic-button"
import {
  Shield,
  ShieldOff,
  Ban,
  CheckCircle2,
  Trash2,
  ArrowLeft,
  Users,
  ClipboardList,
  X,
} from "lucide-react"

interface Usuario {
  id: string
  name: string
  email: string
  organizacao: string | null
  role: string
  banned: boolean
  banReason: string | null
  createdAt: Date | string
}

interface AvaliacaoRow {
  id: string
  nomeServico: string
  categoriaPrincipal: string
  alertaGovernanca: string | null
  createdAt: Date | string
}

export function AdminDashboard({
  usuarios,
  currentUserId,
}: {
  usuarios: Usuario[]
  currentUserId: string
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState("")
  const [verAvaliacoesDe, setVerAvaliacoesDe] = useState<Usuario | null>(null)
  const [avaliacoes, setAvaliacoes] = useState<AvaliacaoRow[]>([])
  const [loadingAval, setLoadingAval] = useState(false)

  const totalAdmins = usuarios.filter((u) => u.role === "admin").length
  const totalBanidos = usuarios.filter((u) => u.banned).length

  const run = (fn: () => Promise<unknown>) => {
    setError("")
    startTransition(async () => {
      try {
        await fn()
        router.refresh()
      } catch (e) {
        setError(e instanceof Error ? e.message : "Ocorreu um erro")
      }
    })
  }

  const handleRemover = (u: Usuario) => {
    if (
      !confirm(
        `Remover ${u.name} (${u.email})? Esta ação é permanente e apaga as avaliações do usuário.`
      )
    )
      return
    run(() => removerUsuario(u.id))
  }

  const handleBanir = (u: Usuario) => {
    if (u.banned) {
      run(() => definirBanimento(u.id, false))
      return
    }
    const reason = prompt("Motivo do banimento (opcional):") ?? undefined
    run(() => definirBanimento(u.id, true, reason))
  }

  const abrirAvaliacoes = async (u: Usuario) => {
    setVerAvaliacoesDe(u)
    setLoadingAval(true)
    setAvaliacoes([])
    try {
      const data = await avaliacoesDoUsuario(u.id)
      setAvaliacoes(data as AvaliacaoRow[])
    } catch {
      setError("Não foi possível carregar as avaliações.")
    } finally {
      setLoadingAval(false)
    }
  }

  const handleLogout = async () => {
    await authClient.signOut()
    router.push("/")
    router.refresh()
  }

  const fmtData = (d: Date | string) =>
    new Date(d).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    })

  return (
    <main className="min-h-screen bg-[#f0f3fa] p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-[#f0f3fa] rounded-full flex items-center justify-center shadow-[6px_6px_12px_#d1d9e6,-6px_-6px_12px_#ffffff]">
              <Shield className="w-6 h-6 text-[#2d5a27]" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-800">Administração</h1>
              <p className="text-sm text-gray-500">Gerenciamento de usuários</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <NeumorphicButton variant="secondary" onClick={() => router.push("/dashboard")}>
              <ArrowLeft className="w-4 h-4 mr-2 inline" />
              Voltar
            </NeumorphicButton>
            <NeumorphicButton variant="secondary" onClick={handleLogout}>
              Sair
            </NeumorphicButton>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 md:gap-6 mb-6">
          <NeumorphicCard className="p-5 md:p-6">
            <div className="flex items-center gap-3">
              <Users className="w-7 h-7 text-[#2d5a27]" />
              <div>
                <div className="text-2xl font-bold text-gray-800">{usuarios.length}</div>
                <div className="text-xs text-gray-500">Usuários</div>
              </div>
            </div>
          </NeumorphicCard>
          <NeumorphicCard className="p-5 md:p-6">
            <div className="flex items-center gap-3">
              <Shield className="w-7 h-7 text-[#2d5a27]" />
              <div>
                <div className="text-2xl font-bold text-gray-800">{totalAdmins}</div>
                <div className="text-xs text-gray-500">Admins</div>
              </div>
            </div>
          </NeumorphicCard>
          <NeumorphicCard className="p-5 md:p-6">
            <div className="flex items-center gap-3">
              <Ban className="w-7 h-7 text-red-500" />
              <div>
                <div className="text-2xl font-bold text-gray-800">{totalBanidos}</div>
                <div className="text-xs text-gray-500">Banidos</div>
              </div>
            </div>
          </NeumorphicCard>
        </div>

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 px-4 py-3 rounded-2xl bg-red-50 text-red-600 text-sm shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff]"
          >
            {error}
          </motion.div>
        )}

        {/* Users list */}
        <div className="space-y-4">
          {usuarios.map((u) => {
            const isSelf = u.id === currentUserId
            const isAdmin = u.role === "admin"
            return (
              <NeumorphicCard key={u.id} className="p-5 md:p-6">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-gray-800 truncate">{u.name}</h3>
                      {isAdmin && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-[#2d5a27] text-white">
                          Admin
                        </span>
                      )}
                      {u.banned && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-red-500 text-white">
                          Banido
                        </span>
                      )}
                      {isSelf && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-gray-200 text-gray-600">
                          Você
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 truncate">{u.email}</p>
                    <p className="text-xs text-gray-400">
                      {u.organizacao ? `${u.organizacao} · ` : ""}Desde {fmtData(u.createdAt)}
                      {u.banned && u.banReason ? ` · Motivo: ${u.banReason}` : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      onClick={() => abrirAvaliacoes(u)}
                      disabled={isPending}
                      title="Ver avaliações"
                      className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl text-gray-600 bg-[#f0f3fa] shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] hover:opacity-80 transition disabled:opacity-50"
                    >
                      <ClipboardList className="w-4 h-4" />
                      Avaliações
                    </button>

                    <button
                      onClick={() =>
                        run(() => definirRole(u.id, isAdmin ? "user" : "admin"))
                      }
                      disabled={isPending}
                      title={isAdmin ? "Rebaixar para usuário" : "Promover a admin"}
                      className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl text-[#2d5a27] bg-[#f0f3fa] shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] hover:opacity-80 transition disabled:opacity-50"
                    >
                      {isAdmin ? (
                        <>
                          <ShieldOff className="w-4 h-4" />
                          Rebaixar
                        </>
                      ) : (
                        <>
                          <Shield className="w-4 h-4" />
                          Promover
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => handleBanir(u)}
                      disabled={isPending}
                      title={u.banned ? "Desbanir" : "Banir"}
                      className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl text-amber-600 bg-[#f0f3fa] shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] hover:opacity-80 transition disabled:opacity-50"
                    >
                      {u.banned ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          Desbanir
                        </>
                      ) : (
                        <>
                          <Ban className="w-4 h-4" />
                          Banir
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => handleRemover(u)}
                      disabled={isPending}
                      title="Remover usuário"
                      className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl text-red-500 bg-[#f0f3fa] shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] hover:opacity-80 transition disabled:opacity-50"
                    >
                      <Trash2 className="w-4 h-4" />
                      Remover
                    </button>
                  </div>
                </div>
              </NeumorphicCard>
            )
          })}
        </div>
      </div>

      {/* Avaliacoes modal */}
      {verAvaliacoesDe && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-lg max-h-[80vh] overflow-y-auto bg-[#f0f3fa] rounded-3xl p-6 shadow-[20px_20px_40px_#d1d9e6,-20px_-20px_40px_#ffffff]"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-gray-800">Avaliações</h3>
                <p className="text-sm text-gray-500">{verAvaliacoesDe.name}</p>
              </div>
              <button
                onClick={() => setVerAvaliacoesDe(null)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-gray-500 bg-[#f0f3fa] shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] hover:opacity-80 transition"
                aria-label="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {loadingAval ? (
              <p className="text-sm text-gray-400 py-6 text-center">Carregando...</p>
            ) : avaliacoes.length === 0 ? (
              <p className="text-sm text-gray-400 py-6 text-center">
                Este usuário ainda não tem avaliações.
              </p>
            ) : (
              <div className="space-y-3">
                {avaliacoes.map((a) => (
                  <div
                    key={a.id}
                    className="p-4 rounded-2xl bg-[#f0f3fa] shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-medium text-gray-800 truncate">{a.nomeServico}</h4>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-[#2d5a27] text-white whitespace-nowrap">
                        {a.categoriaPrincipal}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 mt-1">{fmtData(a.createdAt)}</p>
                    {a.alertaGovernanca && (
                      <p className="text-xs text-amber-600 mt-2">{a.alertaGovernanca}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </main>
  )
}
