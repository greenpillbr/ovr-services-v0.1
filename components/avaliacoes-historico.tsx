"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { getMinhasAvaliacoes, deletarAvaliacao } from "@/app/actions/avaliacoes"
import { NeumorphicCard } from "@/components/neumorphic-card"
import {
  ClipboardList,
  ChevronDown,
  ChevronUp,
  Trash2,
  AlertTriangle,
  RefreshCw,
} from "lucide-react"
import type { VerbAnalysis, ModalSignature, CategoryScores } from "@/lib/types"

interface AvaliacaoRow {
  id: string
  nomeServico: string
  descricao: string
  categoriaPrincipal: string
  scores: CategoryScores | null
  assinaturaModal: ModalSignature | null
  verbos: VerbAnalysis[] | null
  alertaGovernanca: string | null
  createdAt: Date | string
}

const CATEGORY_COLORS: Record<string, string> = {
  Provisao: "bg-emerald-100 text-emerald-700",
  Suporte: "bg-sky-100 text-sky-700",
  Cultura: "bg-violet-100 text-violet-700",
  Regulacao: "bg-amber-100 text-amber-700",
}

const VERB_COLORS: Record<string, string> = {
  deontico: "bg-red-100 text-red-700",
  epistemico: "bg-blue-100 text-blue-700",
  dinamico: "bg-green-100 text-green-700",
}

function fmtData(d: Date | string) {
  return new Date(d).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
}

function categoryKey(cat: string) {
  return cat
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z]/g, "")
}

function ScoreBar({ label, value, color }: { label: string; value: number; color: string }) {
  const max = 30
  const pct = Math.min(100, Math.max(0, (value / max) * 100))
  return (
    <div>
      <div className="flex justify-between text-xs text-gray-500 mb-1">
        <span>{label}</span>
        <span className="font-medium text-gray-700">{value.toFixed(1)}</span>
      </div>
      <div className="h-2 rounded-full bg-gray-200 overflow-hidden">
        <div
          className={`h-full rounded-full ${color} transition-all duration-500`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

function AvaliacaoCard({ avaliacao, onDelete }: { avaliacao: AvaliacaoRow; onDelete: () => void }) {
  const [expanded, setExpanded] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const catKey = categoryKey(avaliacao.categoriaPrincipal)
  const badgeClass = CATEGORY_COLORS[catKey] ?? "bg-gray-100 text-gray-700"
  const verbos = avaliacao.verbos ?? []
  const scores = avaliacao.scores

  const handleDelete = async () => {
    if (!confirm(`Apagar avaliação "${avaliacao.nomeServico}"?`)) return
    setDeleting(true)
    try {
      await deletarAvaliacao(avaliacao.id)
      onDelete()
    } catch {
      setDeleting(false)
    }
  }

  return (
    <NeumorphicCard className="p-0 overflow-hidden">
      {/* Header row */}
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-start justify-between gap-4 p-5 text-left"
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span
              className={`text-xs px-2 py-0.5 rounded-full font-medium ${badgeClass}`}
            >
              {avaliacao.categoriaPrincipal}
            </span>
            {avaliacao.alertaGovernanca && (
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
            )}
          </div>
          <h3 className="font-semibold text-gray-800 truncate">{avaliacao.nomeServico}</h3>
          <p className="text-xs text-gray-400 mt-0.5">{fmtData(avaliacao.createdAt)}</p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0 mt-1">
          <button
            onClick={(e) => {
              e.stopPropagation()
              handleDelete()
            }}
            disabled={deleting}
            className="p-1.5 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 transition disabled:opacity-50"
            aria-label="Apagar"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          {expanded ? (
            <ChevronUp className="w-4 h-4 text-gray-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-gray-400" />
          )}
        </div>
      </button>

      {/* Expanded detail */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 space-y-4 border-t border-gray-100">
              {/* Description */}
              <div className="pt-4">
                <p className="text-xs text-gray-500 mb-1">Descrição</p>
                <p className="text-sm text-gray-700 bg-gray-50 rounded-xl p-3 leading-relaxed">
                  {avaliacao.descricao}
                </p>
              </div>

              {/* Scores */}
              {scores && (
                <div>
                  <p className="text-xs text-gray-500 mb-2">Scores por categoria</p>
                  <div className="space-y-2">
                    <ScoreBar label="Provisão" value={scores.provisao} color="bg-emerald-500" />
                    <ScoreBar label="Suporte" value={scores.suporte} color="bg-sky-500" />
                    <ScoreBar label="Cultura" value={scores.cultura} color="bg-violet-500" />
                    <ScoreBar label="Regulação" value={scores.regulacao} color="bg-amber-500" />
                  </div>
                </div>
              )}

              {/* Verbos */}
              {verbos.length > 0 && (
                <div>
                  <p className="text-xs text-gray-500 mb-2">
                    Verbos identificados ({verbos.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {verbos.map((v, i) => (
                      <span
                        key={i}
                        className={`text-xs px-2 py-1 rounded-lg font-medium ${
                          VERB_COLORS[v.tipo] ?? "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {v.infinitivo}
                        <span className="opacity-60 ml-1">({v.forca})</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Governance alert */}
              {avaliacao.alertaGovernanca && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200">
                  <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-amber-700 leading-relaxed">
                    {avaliacao.alertaGovernanca}
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </NeumorphicCard>
  )
}

export function AvaliacoesHistorico() {
  const [avaliacoes, setAvaliacoes] = useState<AvaliacaoRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const carregar = async () => {
    setLoading(true)
    setError("")
    try {
      const data = await getMinhasAvaliacoes()
      setAvaliacoes(data as AvaliacaoRow[])
    } catch {
      setError("Não foi possível carregar as avaliações.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    carregar()
  }, [])

  return (
    <div>
      {/* Section header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <ClipboardList className="w-5 h-5 text-[#2d5a27]" />
          <h3 className="font-semibold text-gray-800">Minhas Avaliações</h3>
          {!loading && (
            <span className="text-xs text-gray-400 ml-1">({avaliacoes.length})</span>
          )}
        </div>
        <button
          onClick={carregar}
          disabled={loading}
          className="p-2 rounded-xl text-gray-400 hover:text-[#2d5a27] transition disabled:opacity-50"
          aria-label="Atualizar"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {error && (
        <p className="text-sm text-red-500 mb-4">{error}</p>
      )}

      {loading ? (
        <NeumorphicCard>
          <div className="flex justify-center py-8">
            <RefreshCw className="w-6 h-6 text-gray-300 animate-spin" />
          </div>
        </NeumorphicCard>
      ) : avaliacoes.length === 0 ? (
        <NeumorphicCard>
          <div className="text-center py-8 text-gray-400 text-sm">
            Nenhuma avaliação salva ainda.
          </div>
        </NeumorphicCard>
      ) : (
        <div className="space-y-3">
          {avaliacoes.map((a) => (
            <AvaliacaoCard
              key={a.id}
              avaliacao={a}
              onDelete={carregar}
            />
          ))}
        </div>
      )}
    </div>
  )
}
