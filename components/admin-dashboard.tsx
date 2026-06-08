"use client"

import { useState, useTransition, useMemo, useRef, useEffect } from "react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { authClient } from "@/lib/auth-client"
import {
  definirRole,
  definirBanimento,
  removerUsuario,
  avaliacoesDoUsuario,
  saveLlmConfig,
  saveDocCanonica,
  marcarParaRevisao,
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
  BookOpen,
  BarChart2,
  LogOut,
  ArrowUpDown,
  Cpu,
  Save,
  RotateCcw,
  CheckCircle,
  Eye,
  MoreHorizontal,
  Upload,
  FileText,
  XCircle,
} from "lucide-react"

// ─── Types ────────────────────────────────────────────────────────────────────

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
  userId: string | null
  nomeServico: string
  descricao?: string | null
  categoriaPrincipal: string
  alertaGovernanca: string | null
  scores?: Record<string, number> | null
  assinaturaModal?: Record<string, { forte: number; fraco: number }> | null
  verbos?: VerbRow[] | null
  createdAt: Date | string
  // present in global list
  userName?: string | null
  userEmail?: string | null
}

// ─── Constants ────────────────────────────────────────────────────────────────

const CATEGORIA_COLOR: Record<string, string> = {
  "Provisão": "bg-emerald-600 text-white",
  "Suporte": "bg-sky-600 text-white",
  "Cultura": "bg-violet-600 text-white",
  "Regulação": "bg-amber-600 text-white",
}

const TIPO_COLOR: Record<string, string> = {
  deontico: "bg-amber-100 text-amber-800",
  epistemico: "bg-sky-100 text-sky-800",
  dinamico: "bg-emerald-100 text-emerald-800",
}

const TIPO_LABEL: Record<string, string> = {
  deontico: "Deôntico",
  epistemico: "Epistêmico",
  dinamico: "Dinâmico",
}

const SCORE_KEYS = ["provisao", "suporte", "cultura", "regulacao"] as const
const SCORE_LABEL: Record<string, string> = {
  provisao: "Provisão",
  suporte: "Suporte",
  cultura: "Cultura",
  regulacao: "Regulação",
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function fmtData(d: Date | string) {
  return new Date(d).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
}

// ─── Sub-components ───────────────────────────────────────────────────────────

/** Overflow "..." menu for a single evaluation row */
function AvaliacaoOverflowMenu({
  avaliacaoId,
  onAction,
}: {
  avaliacaoId: string
  onAction?: (id: string, action: "revisao") => void
}) {
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const ref = useRef<HTMLDivElement>(null)

  // Close on outside click
  useEffect(() => {
    if (!open) return
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [open])

  function handleMarcarRevisao() {
    setOpen(false)
    startTransition(async () => {
      await marcarParaRevisao(avaliacaoId)
      onAction?.(avaliacaoId, "revisao")
    })
  }

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        onClick={(e) => { e.stopPropagation(); setOpen((o) => !o) }}
        disabled={pending}
        aria-label="Mais ações"
        className="w-7 h-7 flex items-center justify-center rounded-full bg-[#f0f3fa] shadow-[3px_3px_6px_#d1d9e6,-3px_-3px_6px_#ffffff] text-gray-500 hover:text-gray-700 active:shadow-[inset_2px_2px_4px_#d1d9e6,inset_-2px_-2px_4px_#ffffff] transition"
      >
        <MoreHorizontal className="w-4 h-4" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: -4 }}
            transition={{ duration: 0.12 }}
            className="absolute right-0 top-8 z-50 min-w-[180px] bg-[#f0f3fa] rounded-2xl shadow-[8px_8px_20px_#d1d9e6,-8px_-8px_20px_#ffffff] py-1.5 border border-white/60"
          >
            <button
              onClick={handleMarcarRevisao}
              disabled={pending}
              className="w-full text-left px-4 py-2.5 text-sm text-gray-700 flex items-center gap-2.5 hover:bg-white/60 transition rounded-xl mx-auto"
            >
              <Eye className="w-4 h-4 text-amber-500 shrink-0" />
              Colocar em revisão
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Expandable row shared between the user-modal and global Avaliações tab */
function AvaliacaoItem({
  a,
  expanded,
  onToggle,
  showUser = false,
  onAction,
}: {
  a: AvaliacaoRow
  expanded: boolean
  onToggle: () => void
  showUser?: boolean
  onAction?: (id: string, action: "revisao") => void
}) {
  const catColor = CATEGORIA_COLOR[a.categoriaPrincipal] ?? "bg-gray-500 text-white"
  const verbos = Array.isArray(a.verbos) ? (a.verbos as VerbRow[]) : []
  const scores = a.scores as Record<string, number> | null | undefined
  const maxScore = scores ? Math.max(...Object.values(scores)) : 0

  return (
    <div className="rounded-2xl bg-[#f0f3fa] shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff] overflow-hidden">
      <div className="px-4 py-3 flex items-start gap-3">
        {/* Clickable expand area */}
        <button
          onClick={onToggle}
          className="min-w-0 flex-1 text-left"
        >
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium text-gray-800 text-sm truncate">{a.nomeServico}</span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide ${catColor}`}>
              {a.categoriaPrincipal}
            </span>
            {a.alertaGovernanca && (
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            )}
          </div>
          <p className="text-xs text-gray-400 mt-0.5">
            {fmtData(a.createdAt)}
            {showUser && a.userName ? ` · ${a.userName}` : ""}
          </p>
        </button>
        {/* Right controls */}
        <div className="flex items-center gap-1.5 shrink-0 mt-0.5">
          {onAction && (
            <AvaliacaoOverflowMenu avaliacaoId={a.id} onAction={onAction} />
          )}
          <button onClick={onToggle} className="text-gray-400 hover:text-gray-600 transition">
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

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
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Scores</p>
                  <div className="space-y-2">
                    {SCORE_KEYS.map((k) => {
                      const val = scores[k] ?? 0
                      const pct = maxScore > 0 ? (val / maxScore) * 100 : 0
                      const isMax = val === maxScore && maxScore > 0
                      return (
                        <div key={k} className="flex items-center gap-2">
                          <span className="text-xs text-gray-500 w-20 shrink-0">{SCORE_LABEL[k]}</span>
                          <div className="flex-1 h-2 rounded-full bg-[#e8ecf4] overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${isMax ? "bg-[#2d5a27]" : "bg-gray-400"}`}
                              style={{ width: `${Math.max(pct, 2)}%` }}
                            />
                          </div>
                          <span className={`text-xs w-8 text-right ${isMax ? "text-[#2d5a27] font-semibold" : "text-gray-400"}`}>
                            {val.toFixed(1)}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Verbos */}
              {verbos.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                    Verbos ({verbos.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {verbos.map((v, i) => (
                      <span
                        key={i}
                        className={`text-xs px-2 py-0.5 rounded-full font-medium ${TIPO_COLOR[v.tipo] ?? "bg-gray-100 text-gray-700"}`}
                      >
                        {v.verbo}
                        <span className="ml-1 opacity-60 text-[10px]">
                          {v.forca === "forte" ? "●" : "○"}
                        </span>
                      </span>
                    ))}
                  </div>
                  <p className="text-[10px] text-gray-400 mt-1.5">
                    ● forte &nbsp; ○ fraco &nbsp;·&nbsp;
                    <span className="text-amber-700">■</span> Deôntico &nbsp;
                    <span className="text-sky-700">■</span> Epistêmico &nbsp;
                    <span className="text-emerald-700">■</span> Dinâmico
                  </p>
                </div>
              )}

              {/* Description */}
              {a.descricao && (
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Descrição</p>
                  <p className="text-xs text-gray-600 leading-relaxed line-clamp-4">{a.descricao}</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ─── Verbos Tab ───────────────────────────────────────────────────────────────

interface VerbEntry {
  verbo: string
  infinitivo: string
  tipo: string
  forca: string
  count: number
  servicos: string[]
}

function VerbosTab({ avaliacoes }: { avaliacoes: AvaliacaoRow[] }) {
  const [search, setSearch] = useState("")
  const [sortBy, setSortBy] = useState<"count" | "verbo" | "tipo">("count")
  const [filterTipo, setFilterTipo] = useState<string>("all")

  const catalog = useMemo(() => {
    const map = new Map<string, VerbEntry>()
    for (const a of avaliacoes) {
      const verbos = Array.isArray(a.verbos) ? (a.verbos as VerbRow[]) : []
      for (const v of verbos) {
        const key = `${v.infinitivo ?? v.verbo}::${v.tipo}::${v.forca}`
        const existing = map.get(key)
        if (existing) {
          existing.count++
          if (!existing.servicos.includes(a.nomeServico)) {
            existing.servicos.push(a.nomeServico)
          }
        } else {
          map.set(key, {
            verbo: v.verbo,
            infinitivo: v.infinitivo ?? v.verbo,
            tipo: v.tipo,
            forca: v.forca,
            count: 1,
            servicos: [a.nomeServico],
          })
        }
      }
    }
    return Array.from(map.values())
  }, [avaliacoes])

  const typeCounts = useMemo(() => {
    const c: Record<string, number> = { all: catalog.length }
    for (const e of catalog) {
      c[e.tipo] = (c[e.tipo] ?? 0) + 1
    }
    return c
  }, [catalog])

  const filtered = useMemo(() => {
    let list = catalog
    if (filterTipo !== "all") list = list.filter((e) => e.tipo === filterTipo)
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(
        (e) =>
          e.verbo.toLowerCase().includes(q) ||
          e.infinitivo.toLowerCase().includes(q)
      )
    }
    return [...list].sort((a, b) => {
      if (sortBy === "count") return b.count - a.count
      if (sortBy === "verbo") return a.infinitivo.localeCompare(b.infinitivo)
      return a.tipo.localeCompare(b.tipo)
    })
  }, [catalog, search, filterTipo, sortBy])

  // Distribution totals for summary bar
  const dist = useMemo(() => ({
    deontico: catalog.filter((e) => e.tipo === "deontico").reduce((s, e) => s + e.count, 0),
    epistemico: catalog.filter((e) => e.tipo === "epistemico").reduce((s, e) => s + e.count, 0),
    dinamico: catalog.filter((e) => e.tipo === "dinamico").reduce((s, e) => s + e.count, 0),
  }), [catalog])
  const distTotal = dist.deontico + dist.epistemico + dist.dinamico

  if (catalog.length === 0) {
    return (
      <NeumorphicCard className="!p-10">
        <div className="text-center text-gray-400 text-sm">
          <BookOpen className="w-10 h-10 mx-auto mb-3 text-gray-300" />
          Nenhum verbo catalogado ainda. Avaliações precisam ser realizadas primeiro.
        </div>
      </NeumorphicCard>
    )
  }

  return (
    <div className="space-y-5">
      {/* Summary distribution */}
      <NeumorphicCard className="!p-5">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
          Distribuição — {catalog.length} tipos únicos · {distTotal} ocorrências totais
        </p>
        <div className="grid grid-cols-3 gap-3">
          {[
            { key: "deontico", label: "Deôntico", color: "bg-amber-400", textColor: "text-amber-800", count: dist.deontico },
            { key: "epistemico", label: "Epistêmico", color: "bg-sky-400", textColor: "text-sky-800", count: dist.epistemico },
            { key: "dinamico", label: "Dinâmico", color: "bg-emerald-400", textColor: "text-emerald-800", count: dist.dinamico },
          ].map(({ label, color, textColor, count, key: k }) => {
            const pct = distTotal > 0 ? (count / distTotal) * 100 : 0
            return (
              <div key={k} className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className={`font-medium ${textColor}`}>{label}</span>
                  <span className="text-gray-500">{count}</span>
                </div>
                <div className="h-2 rounded-full bg-[#e8ecf4] overflow-hidden">
                  <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
                </div>
                <p className="text-[10px] text-gray-400">{pct.toFixed(1)}%</p>
              </div>
            )
          })}
        </div>
      </NeumorphicCard>

      {/* Controls */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Buscar verbo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#f0f3fa] shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff] text-sm text-gray-700 placeholder-gray-400 outline-none focus:ring-2 focus:ring-[#2d5a27]/20"
          />
        </div>

        <div className="flex gap-2 flex-wrap items-center">
          {/* Type filter */}
          {[
            { key: "all", label: "Todos" },
            { key: "deontico", label: "Deôntico" },
            { key: "epistemico", label: "Epistêmico" },
            { key: "dinamico", label: "Dinâmico" },
          ].map((f) => (
            <button
              key={f.key}
              onClick={() => setFilterTipo(f.key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                filterTipo === f.key
                  ? "bg-[#2d5a27] text-white shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff]"
                  : "bg-[#f0f3fa] text-gray-600 shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] hover:opacity-80"
              }`}
            >
              {f.label}
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${filterTipo === f.key ? "bg-white/20" : "bg-gray-200 text-gray-600"}`}>
                {typeCounts[f.key] ?? 0}
              </span>
            </button>
          ))}

          {/* Sort */}
          <div className="ml-auto flex items-center gap-1">
            <ArrowUpDown className="w-3.5 h-3.5 text-gray-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="text-xs bg-[#f0f3fa] text-gray-600 rounded-xl shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] px-2 py-1.5 outline-none"
            >
              <option value="count">Mais usados</option>
              <option value="verbo">Alfabético</option>
              <option value="tipo">Tipo</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table header */}
      <div className="grid grid-cols-12 gap-2 px-4 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
        <span className="col-span-4">Verbo / Infinitivo</span>
        <span className="col-span-3">Tipo</span>
        <span className="col-span-2">Força</span>
        <span className="col-span-1 text-right">Usos</span>
        <span className="col-span-2 text-right">Serviços</span>
      </div>

      {/* Verb rows */}
      <div className="space-y-2">
        {filtered.length === 0 ? (
          <NeumorphicCard className="!p-6">
            <p className="text-center text-gray-400 text-sm">Nenhum verbo encontrado.</p>
          </NeumorphicCard>
        ) : (
          filtered.map((e, i) => (
            <NeumorphicCard key={i} className="!p-4">
              <div className="grid grid-cols-12 gap-2 items-center">
                <div className="col-span-4">
                  <p className="text-sm font-medium text-gray-800 truncate">{e.verbo}</p>
                  {e.infinitivo !== e.verbo && (
                    <p className="text-[10px] text-gray-400">{e.infinitivo}</p>
                  )}
                </div>
                <div className="col-span-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${TIPO_COLOR[e.tipo] ?? "bg-gray-100 text-gray-700"}`}>
                    {TIPO_LABEL[e.tipo] ?? e.tipo}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className={`text-xs ${e.forca === "forte" ? "text-gray-800 font-semibold" : "text-gray-400"}`}>
                    {e.forca === "forte" ? "Forte ●" : "Fraco ○"}
                  </span>
                </div>
                <div className="col-span-1 text-right">
                  <span className="text-sm font-bold text-[#2d5a27]">{e.count}</span>
                </div>
                <div className="col-span-2 text-right">
                  <span className="text-xs text-gray-400">{e.servicos.length}</span>
                </div>
              </div>
            </NeumorphicCard>
          ))
        )}
      </div>
    </div>
  )
}

// ─── Avaliações Tab ───────────────────────────────────────────────────────────

function AvaliacoesTab({ avaliacoes }: { avaliacoes: AvaliacaoRow[] }) {
  const [search, setSearch] = useState("")
  const [filterCat, setFilterCat] = useState("all")
  const [filterAlert, setFilterAlert] = useState(false)
  const [sortBy, setSortBy] = useState<"date" | "nome" | "cat">("date")
  const [expanded, setExpanded] = useState<string | null>(null)
  // Local set of IDs that have been flagged for review in this session
  const [flaggedIds, setFlaggedIds] = useState<Set<string>>(new Set())

  function handleAction(id: string, action: "revisao") {
    if (action === "revisao") {
      setFlaggedIds((prev) => new Set(prev).add(id))
    }
  }

  const categorias = useMemo(() => {
    const s = new Set<string>()
    for (const a of avaliacoes) s.add(a.categoriaPrincipal)
    return Array.from(s).sort()
  }, [avaliacoes])

  const filtered = useMemo(() => {
    let list = avaliacoes
    if (filterCat !== "all") list = list.filter((a) => a.categoriaPrincipal === filterCat)
    if (filterAlert) list = list.filter((a) => !!a.alertaGovernanca)
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(
        (a) =>
          a.nomeServico.toLowerCase().includes(q) ||
          (a.userName ?? "").toLowerCase().includes(q) ||
          (a.userEmail ?? "").toLowerCase().includes(q)
      )
    }
    return [...list].sort((a, b) => {
      if (sortBy === "date") return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      if (sortBy === "nome") return a.nomeServico.localeCompare(b.nomeServico)
      return a.categoriaPrincipal.localeCompare(b.categoriaPrincipal)
    })
  }, [avaliacoes, filterCat, filterAlert, search, sortBy])

  const withAlert = avaliacoes.filter((a) => !!a.alertaGovernanca).length

  if (avaliacoes.length === 0) {
    return (
      <NeumorphicCard className="!p-10">
        <div className="text-center text-gray-400 text-sm">
          <ClipboardList className="w-10 h-10 mx-auto mb-3 text-gray-300" />
          Nenhuma avaliação registrada ainda.
        </div>
      </NeumorphicCard>
    )
  }

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Buscar por serviço, usuário..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#f0f3fa] shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff] text-sm text-gray-700 placeholder-gray-400 outline-none focus:ring-2 focus:ring-[#2d5a27]/20"
          />
        </div>

        <div className="flex gap-2 flex-wrap items-center">
          {/* Category filter */}
          {["all", ...categorias].map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterCat(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                filterCat === cat
                  ? "bg-[#2d5a27] text-white shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff]"
                  : "bg-[#f0f3fa] text-gray-600 shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] hover:opacity-80"
              }`}
            >
              {cat === "all" ? `Todas (${avaliacoes.length})` : cat}
            </button>
          ))}

          {/* Alert filter */}
          {withAlert > 0 && (
            <button
              onClick={() => setFilterAlert((f) => !f)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                filterAlert
                  ? "bg-amber-500 text-white shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff]"
                  : "bg-[#f0f3fa] text-amber-600 shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] hover:opacity-80"
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Alerta ({withAlert})
            </button>
          )}

          {/* Sort */}
          <div className="ml-auto flex items-center gap-1">
            <ArrowUpDown className="w-3.5 h-3.5 text-gray-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="text-xs bg-[#f0f3fa] text-gray-600 rounded-xl shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] px-2 py-1.5 outline-none"
            >
              <option value="date">Mais recentes</option>
              <option value="nome">Nome A-Z</option>
              <option value="cat">Categoria</option>
            </select>
          </div>
        </div>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <NeumorphicCard className="!p-6">
          <p className="text-center text-gray-400 text-sm">Nenhuma avaliação encontrada.</p>
        </NeumorphicCard>
      ) : (
        <div className="space-y-2">
          {filtered.map((a) => (
            <div key={a.id} className="relative">
              <AvaliacaoItem
                a={a}
                expanded={expanded === a.id}
                onToggle={() => setExpanded(expanded === a.id ? null : a.id)}
                showUser
                onAction={handleAction}
              />
              {flaggedIds.has(a.id) && (
                <div className="absolute top-3 left-3 flex items-center gap-1 bg-amber-100 text-amber-700 text-[10px] font-semibold px-2 py-0.5 rounded-full pointer-events-none">
                  <Eye className="w-3 h-3" />
                  Em revisão
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── LLM Tab ─────────────────────────────────────────────────────────────────

interface LlmConfigData {
  id: string
  systemPrompt: string
  numVerbos: number
  updatedAt: Date | string
  updatedBy: string | null
  docCanonica?: string | null
  docCanonicaUpdatedAt?: Date | string | null
}

function LlmTab({ config }: { config: LlmConfigData }) {
  const [prompt, setPrompt] = useState(config.systemPrompt)
  const [numVerbos, setNumVerbos] = useState(String(config.numVerbos))
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [fieldError, setFieldError] = useState<{ prompt?: string; numVerbos?: string }>({})

  // Canonical documentation — file upload state
  const MAX_FILES = 8
  const MAX_SIZE_MB = 20
  const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024
  const ACCEPTED_EXTS = [".txt", ".md", ".csv", ".json"]

  interface DocFile { name: string; size: number; content: string }

  const [docFiles, setDocFiles] = useState<DocFile[]>([])
  const [docSaving, setDocSaving] = useState(false)
  const [docSaved, setDocSaved] = useState(false)
  const [docError, setDocError] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const hasExistingDoc = Boolean(config.docCanonica)

  const readFileAsText = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = (e) => resolve(e.target?.result as string)
      reader.onerror = () => reject(new Error(`Erro ao ler ${file.name}`))
      reader.readAsText(file, "utf-8")
    })

  const validateAndAddFiles = async (incoming: File[]) => {
    setDocError(null)
    const invalidExt = incoming.find(
      (f) => !ACCEPTED_EXTS.some((ext) => f.name.toLowerCase().endsWith(ext))
    )
    if (invalidExt) {
      setDocError(`Tipo não suportado: "${invalidExt.name}". Use ${ACCEPTED_EXTS.join(", ")}.`)
      return
    }
    const overSize = incoming.find((f) => f.size > MAX_SIZE_BYTES)
    if (overSize) {
      setDocError(`"${overSize.name}" excede ${MAX_SIZE_MB} MB.`)
      return
    }
    if (docFiles.length + incoming.length > MAX_FILES) {
      setDocError(`Máximo de ${MAX_FILES} arquivos. Você já tem ${docFiles.length}.`)
      return
    }
    const duplicates = incoming.filter((f) => docFiles.some((d) => d.name === f.name))
    if (duplicates.length > 0) {
      setDocError(`Arquivo duplicado: "${duplicates[0].name}".`)
      return
    }
    try {
      const read = await Promise.all(
        incoming.map(async (f) => ({ name: f.name, size: f.size, content: await readFileAsText(f) }))
      )
      setDocFiles((prev) => [...prev, ...read])
      setDocSaved(false)
    } catch (e) {
      setDocError(e instanceof Error ? e.message : "Erro ao ler arquivo.")
    }
  }

  const removeDocFile = (name: string) => {
    setDocFiles((prev) => prev.filter((f) => f.name !== name))
    setDocSaved(false)
    setDocError(null)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    validateAndAddFiles(Array.from(e.dataTransfer.files))
  }

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      validateAndAddFiles(Array.from(e.target.files))
      e.target.value = ""
    }
  }

  const buildCombinedDoc = () =>
    docFiles
      .map((f) => `## ${f.name}\n\n${f.content.trim()}`)
      .join("\n\n---\n\n")

  const handleSaveDoc = async () => {
    setDocError(null)
    if (docFiles.length === 0) {
      setDocError("Adicione ao menos um arquivo antes de salvar.")
      return
    }
    setDocSaving(true)
    try {
      await saveDocCanonica(buildCombinedDoc())
      setDocSaved(true)
      setTimeout(() => setDocSaved(false), 3000)
    } catch (e) {
      setDocError(e instanceof Error ? e.message : "Erro ao salvar.")
    } finally {
      setDocSaving(false)
    }
  }

  const handleClearDoc = async () => {
    setDocError(null)
    setDocFiles([])
    setDocSaved(false)
    try {
      await saveDocCanonica(null)
    } catch (e) {
      setDocError(e instanceof Error ? e.message : "Erro ao limpar.")
    }
  }

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const isDirty =
    prompt !== config.systemPrompt || numVerbos !== String(config.numVerbos)

  const validate = () => {
    const errors: typeof fieldError = {}
    if (!prompt || prompt.trim().length < 20) {
      errors.prompt = "O prompt deve ter ao menos 20 caracteres."
    }
    const n = Number(numVerbos)
    if (!numVerbos || isNaN(n) || !Number.isInteger(n) || n < 1 || n > 50) {
      errors.numVerbos = "Deve ser um número inteiro entre 1 e 50."
    }
    setFieldError(errors)
    return Object.keys(errors).length === 0
  }

  const handleSave = async () => {
    if (!validate()) return
    setSaving(true)
    try {
      await saveLlmConfig(prompt.trim(), Number(numVerbos))
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (e) {
      setFieldError({ prompt: e instanceof Error ? e.message : "Erro ao salvar." })
    } finally {
      setSaving(false)
    }
  }

  const handleReset = () => {
    setPrompt(config.systemPrompt)
    setNumVerbos(String(config.numVerbos))
    setFieldError({})
  }

  return (
    <div className="space-y-5">
      {/* Header row */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="font-semibold text-gray-800 text-base">Parâmetros do LLM</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            Configurações usadas pelo modelo na extração de verbos. Alterações são aplicadas imediatamente nas próximas avaliações.
          </p>
        </div>
        {config.updatedAt && (
          <p className="text-xs text-gray-400 shrink-0">
            Última atualização: {new Date(config.updatedAt).toLocaleString("pt-BR")}
          </p>
        )}
      </div>

      {/* Canonical documentation — file upload */}
      <NeumorphicCard>
        <div className="space-y-3">
          {/* Header */}
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div>
              <label className="block text-sm font-semibold text-gray-700">
                Documentação canônica
              </label>
              <p className="text-xs text-gray-400 leading-relaxed mt-0.5">
                Arquivos de referência injetados em cada chamada ao LLM. Máx. {MAX_FILES} arquivos · {MAX_SIZE_MB} MB por arquivo · {ACCEPTED_EXTS.join(", ")}
              </p>
            </div>
            {config.docCanonicaUpdatedAt && (
              <span className="text-[11px] text-gray-400 shrink-0">
                Atualizada em {new Date(config.docCanonicaUpdatedAt).toLocaleString("pt-BR")}
              </span>
            )}
          </div>

          {/* Existing doc notice */}
          {hasExistingDoc && docFiles.length === 0 && (
            <div className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-[#f0f3fa] shadow-[inset_2px_2px_5px_#d1d9e6,inset_-2px_-2px_5px_#ffffff]">
              <div className="flex items-center gap-2 text-xs text-gray-600">
                <FileText className="w-4 h-4 text-[#2d5a27] shrink-0" />
                <span>Há documentação canônica ativa. Envie novos arquivos para substituí-la.</span>
              </div>
              <button
                onClick={handleClearDoc}
                className="text-xs text-red-400 hover:text-red-600 transition shrink-0 flex items-center gap-1"
              >
                <XCircle className="w-3.5 h-3.5" />
                Remover
              </button>
            </div>
          )}

          {/* Drop zone */}
          <div
            role="button"
            tabIndex={0}
            aria-label="Área para soltar arquivos"
            onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => e.key === "Enter" && fileInputRef.current?.click()}
            className={`relative flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-8 cursor-pointer transition-all select-none
              ${dragOver
                ? "border-[#2d5a27] bg-[#2d5a27]/5 shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff]"
                : "border-gray-300 bg-[#f0f3fa] shadow-[inset_2px_2px_6px_#d1d9e6,inset_-2px_-2px_6px_#ffffff] hover:border-gray-400"
              }
              ${docFiles.length >= MAX_FILES ? "pointer-events-none opacity-50" : ""}
            `}
          >
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shadow-[4px_4px_10px_#d1d9e6,-4px_-4px_10px_#ffffff] ${dragOver ? "text-[#2d5a27]" : "text-gray-400"}`}>
              <Upload className="w-5 h-5" />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-gray-700">
                {dragOver ? "Solte os arquivos aqui" : "Arraste arquivos ou clique para selecionar"}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                {docFiles.length}/{MAX_FILES} arquivos · {ACCEPTED_EXTS.join(", ")}
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={ACCEPTED_EXTS.join(",")}
              className="sr-only"
              onChange={handleFilePick}
            />
          </div>

          {/* File list */}
          <AnimatePresence initial={false}>
            {docFiles.map((f) => (
              <motion.div
                key={f.name}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.15 }}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-[#f0f3fa] shadow-[inset_2px_2px_5px_#d1d9e6,inset_-2px_-2px_5px_#ffffff]"
              >
                <FileText className="w-4 h-4 text-[#2d5a27] shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-700 truncate font-medium">{f.name}</p>
                  <p className="text-[11px] text-gray-400">{formatBytes(f.size)}</p>
                </div>
                <button
                  onClick={() => removeDocFile(f.name)}
                  aria-label={`Remover ${f.name}`}
                  className="text-gray-400 hover:text-red-500 transition shrink-0"
                >
                  <XCircle className="w-4 h-4" />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Error */}
          {docError && (
            <p className="text-xs text-red-500 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              {docError}
            </p>
          )}

          {/* Actions */}
          <div className="flex items-center gap-3 flex-wrap pt-1">
            <NeumorphicButton
              onClick={handleSaveDoc}
              disabled={docSaving || docFiles.length === 0}
              className="flex items-center gap-2"
            >
              {docSaving ? (
                <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              ) : docSaved ? (
                <CheckCircle className="w-4 h-4" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {docSaved ? "Salvo!" : docSaving ? "Salvando..." : `Aplicar ${docFiles.length > 0 ? `(${docFiles.length} arquivo${docFiles.length > 1 ? "s" : ""})` : ""}`}
            </NeumorphicButton>
            {docFiles.length > 0 && !docSaving && (
              <NeumorphicButton
                variant="secondary"
                onClick={() => { setDocFiles([]); setDocError(null); setDocSaved(false) }}
                className="flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                Limpar seleção
              </NeumorphicButton>
            )}
            {docSaved && (
              <motion.span
                initial={{ opacity: 0, x: -4 }}
                animate={{ opacity: 1, x: 0 }}
                className="text-sm text-[#2d5a27] font-medium"
              >
                Documentação aplicada com sucesso.
              </motion.span>
            )}
          </div>
        </div>
      </NeumorphicCard>

      {/* Verb count */}
      <NeumorphicCard>
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-gray-700">
            Número máximo de verbos
          </label>
          <p className="text-xs text-gray-400 leading-relaxed">
            Quantidade ideal de verbos que o modelo deve extrair por avaliação. O prompt usa o placeholder{" "}
            <code className="bg-gray-100 text-gray-600 rounded px-1 py-0.5 text-[11px]">{"{NUM_VERBOS}"}</code> para injetar este valor.
          </p>
          <input
            type="number"
            min={1}
            max={50}
            value={numVerbos}
            onChange={(e) => {
              setNumVerbos(e.target.value)
              setFieldError((p) => ({ ...p, numVerbos: undefined }))
              setSaved(false)
            }}
            className={`w-32 px-4 py-2.5 rounded-2xl text-sm text-gray-800 bg-[#f0f3fa] shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff] outline-none focus:ring-2 ${fieldError.numVerbos ? "ring-2 ring-red-400" : "focus:ring-[#2d5a27]/20"}`}
          />
          {fieldError.numVerbos && (
            <p className="text-xs text-red-500 flex items-center gap-1">
              <AlertTriangle className="w-3 h-3 shrink-0" />
              {fieldError.numVerbos}
            </p>
          )}
        </div>
      </NeumorphicCard>

      {/* System prompt */}
      <NeumorphicCard>
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="block text-sm font-semibold text-gray-700">
              Prompt do sistema
            </label>
            <span className={`text-xs ${prompt.length < 20 ? "text-red-400" : "text-gray-400"}`}>
              {prompt.length} caracteres
            </span>
          </div>
          <p className="text-xs text-gray-400 leading-relaxed">
            Instruções enviadas ao modelo antes da descrição do serviço. Use{" "}
            <code className="bg-gray-100 text-gray-600 rounded px-1 py-0.5 text-[11px]">{"{NUM_VERBOS}"}</code>{" "}
            para injetar o número configurado acima.
          </p>
          <textarea
            value={prompt}
            onChange={(e) => {
              setPrompt(e.target.value)
              setFieldError((p) => ({ ...p, prompt: undefined }))
              setSaved(false)
            }}
            rows={18}
            className={`w-full px-4 py-3 rounded-2xl text-sm text-gray-800 font-mono bg-[#f0f3fa] shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff] outline-none resize-y focus:ring-2 leading-relaxed ${fieldError.prompt ? "ring-2 ring-red-400" : "focus:ring-[#2d5a27]/20"}`}
          />
          {fieldError.prompt && (
            <p className="text-xs text-red-500 flex items-center gap-1">
              <AlertTriangle className="w-3 h-3 shrink-0" />
              {fieldError.prompt}
            </p>
          )}
        </div>
      </NeumorphicCard>

      {/* Actions */}
      <div className="flex items-center gap-3 flex-wrap">
        <NeumorphicButton
          onClick={handleSave}
          disabled={saving || !isDirty}
          className="flex items-center gap-2"
        >
          {saving ? (
            <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
          ) : saved ? (
            <CheckCircle className="w-4 h-4" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          {saved ? "Salvo!" : saving ? "Salvando..." : "Salvar alterações"}
        </NeumorphicButton>

        {isDirty && !saving && (
          <NeumorphicButton variant="secondary" onClick={handleReset} className="flex items-center gap-2">
            <RotateCcw className="w-4 h-4" />
            Descartar
          </NeumorphicButton>
        )}

        {saved && (
          <motion.span
            initial={{ opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            className="text-sm text-[#2d5a27] font-medium"
          >
            Configuracoes aplicadas com sucesso.
          </motion.span>
        )}
      </div>
    </div>
  )
}

// ─── Review Tab ───────────────────────────────────────────────────────────────

function ReviewTab({ avaliacoes }: { avaliacoes: AvaliacaoRow[] }) {
  const [expandedId, setExpandedId] = useState<string | null>(null)

  if (avaliacoes.length === 0) {
    return (
      <NeumorphicCard>
        <div className="text-center py-12 text-gray-400">
          <Eye className="w-8 h-8 mx-auto mb-3 opacity-50" />
          <p>Nenhuma avaliação marcada para revisão.</p>
          <p className="text-xs mt-2">Avaliaçõescom ambiguidade alta serão mostradas aqui.</p>
        </div>
      </NeumorphicCard>
    )
  }

  return (
    <div className="space-y-4">
      <NeumorphicCard>
        <p className="text-sm text-gray-600 mb-4">
          {avaliacoes.length} avaliação{avaliacoes.length !== 1 ? 'ões' : ''} marcada{avaliacoes.length !== 1 ? 's' : ''} para revisão humana.
        </p>
      </NeumorphicCard>

      {avaliacoes.map((aval) => (
        <motion.div
          key={aval.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <NeumorphicCard
            className={`cursor-pointer transition-all ${
              expandedId === aval.id ? 'ring-2 ring-amber-300' : ''
            }`}
            onClick={() => setExpandedId(expandedId === aval.id ? null : aval.id)}
          >
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-gray-800 truncate">{aval.nomeServico}</h3>
                <p className="text-sm text-gray-500">{aval.userName ?? 'Anônimo'}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`px-2 py-1 rounded-full text-xs font-medium ${
                    aval.ambiguidadeNivel === 'high'
                      ? 'bg-red-100 text-red-700'
                      : aval.ambiguidadeNivel === 'medium'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-yellow-100 text-yellow-700'
                  }`}
                >
                  {aval.ambiguidadeNivel === 'high' ? 'Alta' : aval.ambiguidadeNivel === 'medium' ? 'Média' : 'Baixa'}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-gray-600 transition-transform ${expandedId === aval.id ? 'rotate-180' : ''}`}
                />
              </div>
            </div>

            {expandedId === aval.id && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-4 pt-4 border-t border-gray-200 space-y-3"
              >
                {/* Category */}
                <div>
                  <span className="text-sm font-semibold text-gray-700">Categoria Principal:</span>
                  <p className="text-sm text-gray-600">{aval.categoriaPrincipal}</p>
                </div>

                {/* Verbos */}
                {Array.isArray(aval.verbos) && aval.verbos.length > 0 && (
                  <div>
                    <span className="text-sm font-semibold text-gray-700 block mb-2">Verbos Identificados:</span>
                    <div className="flex flex-wrap gap-2">
                      {(aval.verbos as VerbRow[]).map((v, i) => (
                        <span
                          key={i}
                          className={`px-2 py-1 rounded-full text-xs ${
                            v.tipo === 'deontico'
                              ? 'bg-red-100 text-red-700'
                              : v.tipo === 'epistemico'
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-green-100 text-green-700'
                          }`}
                        >
                          {v.infinitivo} ({v.forca})
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Semantic Analysis */}
                {aval.analiseSemantica && (
                  <div className="bg-gray-50 p-3 rounded-lg text-xs text-gray-600">
                    <p className="font-medium mb-1 text-gray-700">Análise Semântica:</p>
                    <p>{(aval.analiseSemantica as any).observacoes ?? 'Detalhes de análise disponíveis.'}</p>
                  </div>
                )}

                {/* Scores */}
                {aval.scores && (
                  <div>
                    <span className="text-sm font-semibold text-gray-700 block mb-2">Scores:</span>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      {Object.entries(aval.scores as Record<string, any>).map(([cat, score]) => (
                        cat !== 'hibrido' && (
                          <div key={cat} className="flex justify-between">
                            <span className="text-gray-600">{cat}:</span>
                            <span className="font-medium text-gray-800">{typeof score === 'number' ? score.toFixed(1) : '—'}</span>
                          </div>
                        )
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </NeumorphicCard>
        </motion.div>
      ))}
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

type Tab = "usuarios" | "avaliacoes" | "verbos" | "llm" | "review"

export function AdminDashboard({
  usuarios,
  currentUserId,
  totalAvaliacoes,
  todasAvaliacoes,
  llmConfig,
  avaliacoesParaRevisao = [],
}: {
  usuarios: Usuario[]
  currentUserId: string
  totalAvaliacoes: number
  todasAvaliacoes: AvaliacaoRow[]
  llmConfig: LlmConfigData
  avaliacoesParaRevisao?: AvaliacaoRow[]
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState("")
  const [activeTab, setActiveTab] = useState<Tab>("usuarios")

  // Users tab state
  const [search, setSearch] = useState("")
  const [filterRole, setFilterRole] = useState<"all" | "admin" | "user" | "banned">("all")

  // Evaluation modal state (per-user)
  const [verAvaliacoesDe, setVerAvaliacoesDe] = useState<Usuario | null>(null)
  const [avaliacoes, setAvaliacoes] = useState<AvaliacaoRow[]>([])
  const [loadingAval, setLoadingAval] = useState(false)
  const [expandedAval, setExpandedAval] = useState<string | null>(null)

  const totalAdmins = usuarios.filter((u) => u.role === "admin").length
  const totalBanidos = usuarios.filter((u) => u.banned).length
  const totalVerbosUnicos = useMemo(() => {
    const seen = new Set<string>()
    for (const a of todasAvaliacoes) {
      const verbos = Array.isArray(a.verbos) ? (a.verbos as VerbRow[]) : []
      for (const v of verbos) seen.add(v.infinitivo ?? v.verbo)
    }
    return seen.size
  }, [todasAvaliacoes])

  const filtered = useMemo(() => {
    let list = usuarios
    if (search.trim()) {
      const q = search.toLowerCase()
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
    if (!confirm(`Remover ${u.name} (${u.email})? Esta ação é permanente e apaga as avaliações do usuário.`)) return
    run(() => removerUsuario(u.id))
  }

  const handleBanir = (u: Usuario) => {
    if (u.banned) { run(() => definirBanimento(u.id, false)); return }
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

  const filterTabs: { key: typeof filterRole; label: string; count: number }[] = [
    { key: "all", label: "Todos", count: usuarios.length },
    { key: "admin", label: "Admins", count: totalAdmins },
    { key: "user", label: "Usuários", count: usuarios.length - totalAdmins - totalBanidos },
    { key: "banned", label: "Banidos", count: totalBanidos },
  ]

  const navTabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: "usuarios", label: "Usuários", icon: <Users className="w-4 h-4" /> },
    { key: "avaliacoes", label: "Avaliações", icon: <ClipboardList className="w-4 h-4" /> },
    { key: "verbos", label: "Verbos", icon: <BookOpen className="w-4 h-4" /> },
    { key: "llm", label: "LLM", icon: <Cpu className="w-4 h-4" /> },
    { key: "review", label: "Revisar", icon: <Eye className="w-4 h-4" />, badge: avaliacoesParaRevisao.length > 0 ? avaliacoesParaRevisao.length : undefined },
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
              <LogOut className="w-4 h-4 mr-1.5 inline" />
              Sair
            </NeumorphicButton>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { icon: <Users className="w-5 h-5 text-[#2d5a27]" />, value: usuarios.length, label: "Usuários" },
            { icon: <ClipboardList className="w-5 h-5 text-[#2d5a27]" />, value: totalAvaliacoes, label: "Avaliações" },
            { icon: <BookOpen className="w-5 h-5 text-[#2d5a27]" />, value: totalVerbosUnicos, label: "Verbos únicos" },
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

        {/* Nav tabs */}
        <div className="flex gap-2">
          {navTabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-medium transition ${
                activeTab === t.key
                  ? "bg-[#2d5a27] text-white shadow-[6px_6px_12px_#d1d9e6,-6px_-6px_12px_#ffffff]"
                  : "bg-[#f0f3fa] text-gray-600 shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] hover:opacity-80"
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
          >
            {activeTab === "usuarios" && (
              <div className="space-y-4">
                {/* Search + filter */}
                <div className="space-y-3">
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
                        <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${filterRole === tab.key ? "bg-white/20" : "bg-gray-200 text-gray-600"}`}>
                          {tab.count}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* User list */}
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
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-semibold text-gray-800 truncate">{u.name}</span>
                                {isAdmin && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#2d5a27] text-white uppercase tracking-wide">Admin</span>
                                )}
                                {u.banned && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-500 text-white uppercase tracking-wide">Banido</span>
                                )}
                                {isSelf && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-200 text-gray-600 uppercase tracking-wide">Você</span>
                                )}
                              </div>
                              <p className="text-sm text-gray-500 truncate mt-0.5">{u.email}</p>
                              <p className="text-xs text-gray-400 mt-0.5">
                                {u.organizacao ? `${u.organizacao} · ` : ""}
                                Desde {fmtData(u.createdAt)}
                                {u.banned && u.banReason ? ` · ${u.banReason}` : ""}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 flex-wrap shrink-0">
                              <button onClick={() => abrirAvaliacoes(u)} disabled={isPending} className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl text-gray-600 bg-[#f0f3fa] shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] hover:opacity-80 transition disabled:opacity-50">
                                <ClipboardList className="w-4 h-4" />Avaliações
                              </button>
                              <button onClick={() => run(() => definirRole(u.id, isAdmin ? "user" : "admin"))} disabled={isPending} className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl text-[#2d5a27] bg-[#f0f3fa] shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] hover:opacity-80 transition disabled:opacity-50">
                                {isAdmin ? <><ShieldOff className="w-4 h-4" />Rebaixar</> : <><Shield className="w-4 h-4" />Promover</>}
                              </button>
                              <button onClick={() => handleBanir(u)} disabled={isPending} className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl text-amber-600 bg-[#f0f3fa] shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] hover:opacity-80 transition disabled:opacity-50">
                                {u.banned ? <><CheckCircle2 className="w-4 h-4" />Desbanir</> : <><Ban className="w-4 h-4" />Banir</>}
                              </button>
                              <button onClick={() => handleRemover(u)} disabled={isPending} className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl text-red-500 bg-[#f0f3fa] shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] hover:opacity-80 transition disabled:opacity-50">
                                <Trash2 className="w-4 h-4" />Remover
                              </button>
                            </div>
                          </div>
                        </NeumorphicCard>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {activeTab === "avaliacoes" && (
              <AvaliacoesTab avaliacoes={todasAvaliacoes} />
            )}

            {activeTab === "verbos" && (
              <VerbosTab avaliacoes={todasAvaliacoes} />
            )}

            {activeTab === "llm" && (
              <LlmTab config={llmConfig} />
            )}

            {activeTab === "review" && (
              <ReviewTab avaliacoes={avaliacoesParaRevisao} />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Per-user evaluations modal */}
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
                    {avaliacoes.map((a) => (
                      <AvaliacaoItem
                        key={a.id}
                        a={a}
                        expanded={expandedAval === a.id}
                        onToggle={() => setExpandedAval(expandedAval === a.id ? null : a.id)}
                      />
                    ))}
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
