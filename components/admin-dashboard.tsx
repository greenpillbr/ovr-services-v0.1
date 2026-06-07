"use client"

import { useState, useTransition, useMemo } from "react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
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
  Search,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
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

interface VerbRow {
  verbo: string
  infinitivo?: string
  tipo: "deontico" | "epistemico" | "dinamico"
  forca: "forte" | "fraco"
}

interface AvaliacaoRow {
  id: string
  nomeServico: string
  descricao?: string
  categoriaPrincipal: string
  alertaGovernanca: string | null
  scores?: Record<string, number>
  assinaturaModal?: Record<string, { forte: number; fraco: number }>
  verbos?: VerbRow[]
  createdAt: Date | string
}

const CATEGORIA_COLOR: Record<string, string> = {
  Provisão: "bg-emerald-600 text-white",
  Suporte: "bg-sky-600 text-white",
  Cultura: "bg-violet-600 text-white",
  Regulação: "bg-amber-600 text-white",
}

const TIPO_LABEL: Record<string, string> = {
  deontico: "Deôntico",
  epistemico: "Epistêmico",
  dinamico: "Dinâmico",
}

const TIPO_COLOR: Record<string, string> = {
  deontico: "bg-amber-100 text-amber-800",
  epistemico: "bg-sky-100 text-sky-800",
  dinamico: "bg-emerald-100 text-emerald-800",
}

export function AdminDashboard({
  usuarios,
  currentUserId,
  totalAvaliacoes,
}: {
  usuarios: Usuario[]
  currentUserId: string
  totalAvaliacoes: number
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState("")
  const [search, setSearch] = useState("")
  const [filterRole, setFilterRole] = useState<"all" | "admin" | "user" | "banned">("all")
  const [verAvaliacoesDe, setVerAvaliacoesDe] = useState<Usuario | null>(null)
  const [avaliacoes, setAvaliacoes] = useState<AvaliacaoRow[]>([])
  const [loadingAval, setLoadingAval] = useState(false)
  const [expandedAval, setExpandedAval] = useState<string | null>(null)

  const totalAdmins = usuarios.filter((u) => u.role === "admin").length
  const totalBanidos = usuarios.filter((u) => u.banned).length

  const filtered = useMemo(() => {
    let list = usuarios
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      list = list.filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          (u.organizacao ?? "").toLowerCase().includes(q)
      )
    }
    if (filterRole === "admin") list = list.filter((u) => u.role === "admin")
    else if (filterRole === "user") list = list.filter((u) => u.role !== "admin" && !u.banned)
    else if (filterRole === "banned") list = list.filter((u) => u.banned)
    return list
  }, [usuarios, search, filterRole])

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
    setExpandedAval(null)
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

  const filterTabs: { key: typeof filterRole; label: string; count: number }[] = [
    { key: "all", label: "Todos", count: usuarios.length },
    { key: "admin", label: "Admins", count: totalAdmins },
    { key: "user", label: "Usuários", count: usuarios.length - totalAdmins - totalBanidos },
    { key: "banned", label: "Banidos", count: totalBanidos },
  ]

  return (
    <main className="min-h-screen bg-[#f0f3fa] p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-[#f0f3fa] rounded-full flex items-center justify-center shadow-[6px_6px_12px_#d1d9e6,-6px_-6px_12px_#ffffff] shrink-0">
              <Shield className="w-6 h-6 text-[#2d5a27]" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-800 leading-tight">Central de Controle</h1>
              <p className="text-sm text-gray-500">Administração do sistema</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <NeumorphicButton variant="secondary" onClick={() => router.push("/dashboard")}>
              <ArrowLeft className="w-4 h-4 mr-1.5 inline" />
              Dashboard
            </NeumorphicButton>
            <NeumorphicButton variant="secondary" onClick={handleLogout}>
              Sair
            </NeumorphicButton>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { icon: <Users className="w-5 h-5 text-[#2d5a27]" />, value: usuarios.length, label: "Usuários" },
            { icon: <Shield className="w-5 h-5 text-[#2d5a27]" />, value: totalAdmins, label: "Admins" },
            { icon: <ClipboardList className="w-5 h-5 text-[#2d5a27]" />, value: totalAvaliacoes, label: "Avaliações" },
            { icon: <Ban className="w-5 h-5 text-red-500" />, value: totalBanidos, label: "Banidos" },
          ].map(({ icon, value, label }) => (
            <NeumorphicCard key={label} className="!p-5">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-[#f0f3fa] rounded-full flex items-center justify-center shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] shrink-0">
                  {icon}
                </div>
                <div>
                  <div className="text-2xl font-bold text-gray-800 leading-none">{value}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{label}</div>
                </div>
              </div>
            </NeumorphicCard>
          ))}
        </div>

        {/* Error */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="px-4 py-3 rounded-2xl bg-red-50 text-red-600 text-sm shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff] flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Search + Filter tabs */}
        <div className="space-y-3">
          {/* Search bar */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Buscar por nome, e-mail ou organização..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#f0f3fa] shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff] text-sm text-gray-700 placeholder-gray-400 outline-none focus:ring-2 focus:ring-[#2d5a27]/20"
            />
          </div>

          {/* Filter tabs */}
          <div className="flex gap-2 flex-wrap">
            {filterTabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setFilterRole(tab.key)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                  filterRole === tab.key
                    ? "bg-[#2d5a27] text-white shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff]"
                    : "bg-[#f0f3fa] text-gray-600 shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] hover:opacity-80"
                }`}
              >
                {tab.label}
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  filterRole === tab.key ? "bg-white/20" : "bg-gray-200 text-gray-600"
                }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Users list */}
        {filtered.length === 0 ? (
          <NeumorphicCard className="!p-8">
            <div className="text-center text-gray-400 text-sm">
              {search ? "Nenhum usuário encontrado para esta busca." : "Nenhum usuário nesta categoria."}
            </div>
          </NeumorphicCard>
        ) : (
          <div className="space-y-3">
            {filtered.map((u) => {
              const isSelf = u.id === currentUserId
              const isAdmin = u.role === "admin"
              return (
                <NeumorphicCard key={u.id} className="!p-5">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    {/* User info */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-gray-800 truncate">{u.name}</span>
                        {isAdmin && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#2d5a27] text-white uppercase tracking-wide">
                            Admin
                          </span>
                        )}
                        {u.banned && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-500 text-white uppercase tracking-wide">
                            Banido
                          </span>
                        )}
                        {isSelf && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-200 text-gray-600 uppercase tracking-wide">
                            Você
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500 truncate mt-0.5">{u.email}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {u.organizacao ? `${u.organizacao} · ` : ""}
                        Desde {fmtData(u.createdAt)}
                        {u.banned && u.banReason ? ` · ${u.banReason}` : ""}
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 flex-wrap shrink-0">
                      <button
                        onClick={() => abrirAvaliacoes(u)}
                        disabled={isPending}
                        className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl text-gray-600 bg-[#f0f3fa] shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] hover:opacity-80 transition disabled:opacity-50"
                      >
                        <ClipboardList className="w-4 h-4" />
                        Avaliações
                      </button>

                      <button
                        onClick={() => run(() => definirRole(u.id, isAdmin ? "user" : "admin"))}
                        disabled={isPending}
                        className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl text-[#2d5a27] bg-[#f0f3fa] shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] hover:opacity-80 transition disabled:opacity-50"
                      >
                        {isAdmin ? <><ShieldOff className="w-4 h-4" />Rebaixar</> : <><Shield className="w-4 h-4" />Promover</>}
                      </button>

                      <button
                        onClick={() => handleBanir(u)}
                        disabled={isPending}
                        className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl text-amber-600 bg-[#f0f3fa] shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] hover:opacity-80 transition disabled:opacity-50"
                      >
                        {u.banned ? <><CheckCircle2 className="w-4 h-4" />Desbanir</> : <><Ban className="w-4 h-4" />Banir</>}
                      </button>

                      <button
                        onClick={() => handleRemover(u)}
                        disabled={isPending}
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
        )}
      </div>

      {/* Evaluations modal */}
      <AnimatePresence>
        {verAvaliacoesDe && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className="w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-[#f0f3fa] rounded-3xl shadow-[20px_20px_40px_#d1d9e6,-20px_-20px_40px_#ffffff]"
            >
              {/* Modal header */}
              <div className="sticky top-0 bg-[#f0f3fa] rounded-t-3xl px-6 pt-6 pb-4 flex items-start justify-between gap-4 border-b border-gray-200/60 z-10">
                <div>
                  <h3 className="font-bold text-gray-800 text-base">Avaliações</h3>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {verAvaliacoesDe.name}
                    {!loadingAval && (
                      <span className="ml-2 text-xs text-gray-400">
                        ({avaliacoes.length} {avaliacoes.length === 1 ? "registro" : "registros"})
                      </span>
                    )}
                  </p>
                </div>
                <button
                  onClick={() => setVerAvaliacoesDe(null)}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-gray-500 bg-[#f0f3fa] shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] hover:opacity-80 transition shrink-0"
                  aria-label="Fechar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal body */}
              <div className="px-6 py-4">
                {loadingAval ? (
                  <p className="text-sm text-gray-400 py-8 text-center">Carregando...</p>
                ) : avaliacoes.length === 0 ? (
                  <div className="py-10 text-center">
                    <ClipboardList className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                    <p className="text-sm text-gray-400">Este usuário ainda não tem avaliações.</p>
                  </div>
                ) : (
                  <div className="space-y-3 pb-2">
                    {avaliacoes.map((a) => {
                      const expanded = expandedAval === a.id
                      const catColor = CATEGORIA_COLOR[a.categoriaPrincipal] ?? "bg-gray-500 text-white"
                      const verbos = Array.isArray(a.verbos) ? (a.verbos as VerbRow[]) : []
                      const scores = a.scores as Record<string, number> | undefined

                      return (
                        <div
                          key={a.id}
                          className="rounded-2xl bg-[#f0f3fa] shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff] overflow-hidden"
                        >
                          {/* Row header */}
                          <button
                            onClick={() => setExpandedAval(expanded ? null : a.id)}
                            className="w-full text-left px-4 py-3 flex items-start justify-between gap-3"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-medium text-gray-800 text-sm truncate">{a.nomeServico}</span>
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide ${catColor}`}>
                                  {a.categoriaPrincipal}
                                </span>
                                {a.alertaGovernanca && (
                                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                )}
                              </div>
                              <p className="text-xs text-gray-400 mt-0.5">{fmtData(a.createdAt)}</p>
                            </div>
                            <div className="shrink-0 text-gray-400 mt-1">
                              {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            </div>
                          </button>

                          {/* Expanded detail */}
                          <AnimatePresence>
                            {expanded && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.18 }}
                                className="overflow-hidden"
                              >
                                <div className="px-4 pb-4 space-y-4 border-t border-gray-200/60 pt-3">

                                  {/* Governance alert */}
                                  {a.alertaGovernanca && (
                                    <div className="flex gap-2 text-xs text-amber-700 bg-amber-50 rounded-xl px-3 py-2">
                                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                      {a.alertaGovernanca}
                                    </div>
                                  )}

                                  {/* Category scores */}
                                  {scores && (
                                    <div>
                                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Scores</p>
                                      <div className="grid grid-cols-2 gap-2">
                                        {(["provisao", "suporte", "cultura", "regulacao"] as const).map((cat) => {
                                          const val = scores[cat] ?? 0
                                          const catName = { provisao: "Provisão", suporte: "Suporte", cultura: "Cultura", regulacao: "Regulação" }[cat]
                                          const allVals = Object.values(scores).filter((v) => typeof v === "number") as number[]
                                          const max = Math.max(...allVals, 1)
                                          const pct = Math.round((val / max) * 100)
                                          const isTop = val === max
                                          return (
                                            <div key={cat} className="space-y-1">
                                              <div className="flex justify-between items-center">
                                                <span className="text-xs text-gray-600">{catName}</span>
                                                <span className={`text-xs font-bold ${isTop ? "text-[#2d5a27]" : "text-gray-500"}`}>{val}</span>
                                              </div>
                                              <div className="h-1.5 rounded-full bg-[#e4e8f0] overflow-hidden">
                                                <div
                                                  className={`h-full rounded-full transition-all ${isTop ? "bg-[#2d5a27]" : "bg-gray-300"}`}
                                                  style={{ width: `${pct}%` }}
                                                />
                                              </div>
                                            </div>
                                          )
                                        })}
                                      </div>
                                    </div>
                                  )}

                                  {/* Verbos */}
                                  {verbos.length > 0 && (
                                    <div>
                                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                                        Verbos modais ({verbos.length})
                                      </p>
                                      <div className="flex flex-wrap gap-1.5">
                                        {verbos.map((v, i) => (
                                          <span
                                            key={i}
                                            className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-medium ${TIPO_COLOR[v.tipo] ?? "bg-gray-100 text-gray-700"}`}
                                            title={`${TIPO_LABEL[v.tipo] ?? v.tipo} · ${v.forca}`}
                                          >
                                            {v.infinitivo ?? v.verbo}
                                            <span className="opacity-60 text-[9px]">{v.forca === "forte" ? "●" : "○"}</span>
                                          </span>
                                        ))}
                                      </div>
                                      <div className="flex flex-wrap gap-3 mt-2">
                                        {Object.entries(TIPO_LABEL).map(([key, label]) => (
                                          <span key={key} className="flex items-center gap-1 text-[10px] text-gray-400">
                                            <span className={`w-2 h-2 rounded-full ${TIPO_COLOR[key]?.split(" ")[0] ?? "bg-gray-200"}`} />
                                            {label}
                                          </span>
                                        ))}
                                        <span className="text-[10px] text-gray-400">● forte · ○ fraco</span>
                                      </div>
                                    </div>
                                  )}

                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </main>
  )
}
