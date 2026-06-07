"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { useApp } from "@/lib/context"
import { salvarAvaliacao } from "@/app/actions/avaliacoes"
import { NeumorphicCard } from "@/components/neumorphic-card"
import { NeumorphicButton } from "@/components/neumorphic-button"
import { CheckCircle, AlertTriangle, FileText, RefreshCw } from "lucide-react"

export function Step5Resumo() {
  const router = useRouter()
  const { evaluator, resetEvaluator } = useApp()
  const { proposal, result, verbos, assinaturaModal, scores, analiseSemantica, ambiguidadeNivel, requiresHumanReview } = evaluator
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle")
  const savedRef = useRef(false)

  useEffect(() => {
    if (savedRef.current) return
    if (!result || !proposal || !scores || !assinaturaModal) return
    savedRef.current = true
    setSaveState("saving")
    salvarAvaliacao({
      nomeServico: proposal.nome ?? "Sem nome",
      descricao: proposal.descricao ?? "",
      categoriaPrincipal: result.categoriaPrincipal,
      scores,
      assinaturaModal,
      verbos,
      alertaGovernanca: result.alertaGovernanca ?? null,
      // Backend-only semantic analysis
      analiseSemantica: analiseSemantica ?? null,
      ambiguidadeNivel: ambiguidadeNivel ?? null,
      requiresHumanReview: requiresHumanReview ?? false,
    })
      .then(() => setSaveState("saved"))
      .catch(() => setSaveState("error"))
  }, [result, proposal, scores, assinaturaModal, verbos, analiseSemantica, ambiguidadeNivel, requiresHumanReview])

  const handleNovaAvaliacao = () => {
    resetEvaluator()
    router.push("/avaliador")
  }

  const handleVoltar = () => {
    router.push("/dashboard")
  }

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'Provisão': return '🏗️'
      case 'Suporte': return '🤝'
      case 'Cultura': return '📚'
      case 'Regulação': return '⚖️'
      default: return '📋'
    }
  }

  if (!result || !proposal || !scores || !assinaturaModal) {
    return (
      <NeumorphicCard>
        <div className="text-center py-8 text-gray-500">
          Dados incompletos. Por favor, reinicie a avaliação.
        </div>
      </NeumorphicCard>
    )
  }

  return (
    <div className="space-y-6">
      {/* Success Header */}
      <NeumorphicCard>
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", duration: 0.5 }}
          className="text-center"
        >
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            Avaliação Concluída
          </h2>
          <p className="text-gray-500">
            Veja abaixo o resumo completo da análise da proposta.
          </p>
          <p className="text-xs mt-3">
            {saveState === "saving" && <span className="text-gray-400">Salvando avaliação...</span>}
            {saveState === "saved" && <span className="text-[#2d5a27]">Avaliação salva no seu histórico.</span>}
            {saveState === "error" && <span className="text-red-500">Não foi possível salvar a avaliação.</span>}
          </p>
        </motion.div>
      </NeumorphicCard>

      {/* Proposal Summary */}
      <NeumorphicCard>
        <div className="flex items-start gap-3 mb-4">
          <FileText className="w-6 h-6 text-[#2d5a27]" />
          <h3 className="text-lg font-semibold text-gray-800">Proposta Avaliada</h3>
        </div>
        <div className="space-y-3">
          <div>
            <span className="text-sm text-gray-500">Nome do Serviço</span>
            <p className="font-medium text-gray-800">{proposal.nome}</p>
          </div>
          <div>
            <span className="text-sm text-gray-500">Público-Alvo</span>
            <p className="font-medium text-gray-800">{proposal.publicoAlvo}</p>
          </div>
          <div>
            <span className="text-sm text-gray-500">Descrição</span>
            <p className="text-gray-700 text-sm bg-gray-50 p-3 rounded-lg">{proposal.descricao}</p>
          </div>
        </div>
      </NeumorphicCard>

      {/* Main Result */}
      <NeumorphicCard className="bg-gradient-to-br from-[#f0f3fa] to-[#e8ecf5]">
        <div className="text-center">
          <div className="text-6xl mb-4">{getCategoryIcon(result.categoriaPrincipal)}</div>
          <h3 className="text-2xl font-bold text-[#2d5a27] mb-2">
            {result.categoriaPrincipal}
          </h3>
          <p className="text-gray-600 max-w-md mx-auto">
            {result.categoriaPrincipal === 'Provisão' && 'Esta proposta foca na entrega direta de bens ou serviços tangíveis à comunidade.'}
            {result.categoriaPrincipal === 'Suporte' && 'Esta proposta foca em capacitação, assistência técnica e fortalecimento de capacidades.'}
            {result.categoriaPrincipal === 'Cultura' && 'Esta proposta foca em mudança de comportamento, conscientização e educação.'}
            {result.categoriaPrincipal === 'Regulação' && 'Esta proposta foca em normas, fiscalização e mecanismos de controle.'}
          </p>
        </div>
      </NeumorphicCard>

      {/* Governance Alert */}
      {result.alertaGovernanca && (
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <NeumorphicCard className="border-l-4 border-amber-500">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-amber-500 flex-shrink-0" />
              <div>
                <h4 className="font-semibold text-amber-800 mb-1">Alerta de Governança</h4>
                <p className="text-amber-700 text-sm">{result.alertaGovernanca}</p>
              </div>
            </div>
          </NeumorphicCard>
        </motion.div>
      )}

      {/* Scores Summary */}
      <NeumorphicCard>
        <h3 className="font-semibold text-gray-800 mb-4">Scores por Categoria</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-3 bg-emerald-50 rounded-xl">
            <div className="text-2xl font-bold text-emerald-600">{scores.provisao.toFixed(1)}</div>
            <div className="text-xs text-emerald-700">Provisão</div>
          </div>
          <div className="text-center p-3 bg-sky-50 rounded-xl">
            <div className="text-2xl font-bold text-sky-600">{scores.suporte.toFixed(1)}</div>
            <div className="text-xs text-sky-700">Suporte</div>
          </div>
          <div className="text-center p-3 bg-violet-50 rounded-xl">
            <div className="text-2xl font-bold text-violet-600">{scores.cultura.toFixed(1)}</div>
            <div className="text-xs text-violet-700">Cultura</div>
          </div>
          <div className="text-center p-3 bg-amber-50 rounded-xl">
            <div className="text-2xl font-bold text-amber-600">{scores.regulacao.toFixed(1)}</div>
            <div className="text-xs text-amber-700">Regulação</div>
          </div>
        </div>
      </NeumorphicCard>

      {/* Modal Signature Summary */}
      <NeumorphicCard>
        <h3 className="font-semibold text-gray-800 mb-4">Assinatura Modal</h3>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-xl font-bold text-red-600">
              {assinaturaModal.deontico.forte + assinaturaModal.deontico.fraco}
            </div>
            <div className="text-xs text-gray-500">Deônticos</div>
            <div className="text-xs text-gray-400">
              ({assinaturaModal.deontico.forte} fortes, {assinaturaModal.deontico.fraco} fracos)
            </div>
          </div>
          <div>
            <div className="text-xl font-bold text-blue-600">
              {assinaturaModal.epistemico.forte + assinaturaModal.epistemico.fraco}
            </div>
            <div className="text-xs text-gray-500">Epistêmicos</div>
            <div className="text-xs text-gray-400">
              ({assinaturaModal.epistemico.forte} fortes, {assinaturaModal.epistemico.fraco} fracos)
            </div>
          </div>
          <div>
            <div className="text-xl font-bold text-green-600">
              {assinaturaModal.dinamico.forte + assinaturaModal.dinamico.fraco}
            </div>
            <div className="text-xs text-gray-500">Dinâmicos</div>
            <div className="text-xs text-gray-400">
              ({assinaturaModal.dinamico.forte} fortes, {assinaturaModal.dinamico.fraco} fracos)
            </div>
          </div>
        </div>
      </NeumorphicCard>

      {/* Verbs List */}
      <NeumorphicCard>
        <h3 className="font-semibold text-gray-800 mb-4">
          Verbos Identificados ({verbos.length})
        </h3>
        <div className="flex flex-wrap gap-2">
          {verbos.map((v, i) => (
            <span
              key={i}
              className={`px-3 py-1 rounded-full text-sm ${
                v.tipo === 'deontico' ? 'bg-red-100 text-red-700' :
                v.tipo === 'epistemico' ? 'bg-blue-100 text-blue-700' :
                'bg-green-100 text-green-700'
              }`}
            >
              {v.infinitivo}
            </span>
          ))}
        </div>
      </NeumorphicCard>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <NeumorphicButton variant="secondary" onClick={handleVoltar}>
          Voltar ao Início
        </NeumorphicButton>
        <NeumorphicButton onClick={handleNovaAvaliacao}>
          <RefreshCw className="w-4 h-4 mr-2 inline" />
          Nova Avaliação
        </NeumorphicButton>
      </div>
    </div>
  )
}
