"use client"

import { useEffect } from "react"
import { motion } from "framer-motion"
import { useApp } from "@/lib/context"
import { NeumorphicCard } from "@/components/neumorphic-card"
import { NeumorphicButton } from "@/components/neumorphic-button"
import { AlertTriangle } from "lucide-react"

export function Step4Categorias() {
  const { evaluator, calcularCategoria, nextStep } = useApp()

  // Calculate categories on mount
  useEffect(() => {
    if (!evaluator.scores && evaluator.assinaturaModal) {
      calcularCategoria()
    }
  }, [evaluator.scores, evaluator.assinaturaModal, calcularCategoria])

  const scores = evaluator.scores
  const result = evaluator.result

  const getCategoryDescription = (category: string) => {
    switch (category) {
      case 'Provisão':
        return 'Serviços que entregam diretamente bens ou serviços tangíveis à comunidade.'
      case 'Suporte':
        return 'Serviços focados em capacitação, assistência técnica e fortalecimento de capacidades.'
      case 'Cultura':
        return 'Serviços voltados para mudança de comportamento, conscientização e educação.'
      case 'Regulação':
        return 'Serviços que estabelecem normas, fiscalização e mecanismos de controle.'
      default:
        return ''
    }
  }

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Provisão': return 'bg-emerald-500'
      case 'Suporte': return 'bg-sky-500'
      case 'Cultura': return 'bg-violet-500'
      case 'Regulação': return 'bg-amber-500'
      default: return 'bg-gray-500'
    }
  }

  const maxScore = scores ? Math.max(
    scores.provisao,
    scores.suporte,
    scores.cultura,
    scores.regulacao,
    1
  ) : 1

  const renderCategoryBar = (name: string, score: number, color: string, isMain: boolean) => {
    const percentage = (score / maxScore) * 100
    return (
      <div className={`p-4 rounded-xl ${isMain ? 'bg-gray-100 ring-2 ring-[#2d5a27]' : 'bg-gray-50'}`}>
        <div className="flex justify-between items-center mb-2">
          <span className={`font-semibold ${isMain ? 'text-[#2d5a27]' : 'text-gray-700'}`}>
            {name}
            {isMain && <span className="ml-2 text-xs bg-[#2d5a27] text-white px-2 py-0.5 rounded-full">Principal</span>}
          </span>
          <span className="font-bold">{score.toFixed(1)}</span>
        </div>
        <div className="h-4 bg-gray-200 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${percentage}%` }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className={`h-full ${color} rounded-full`}
          />
        </div>
        <p className="text-xs text-gray-500 mt-2">{getCategoryDescription(name)}</p>
      </div>
    )
  }

  return (
    <NeumorphicCard>
      <h2 className="text-xl font-bold text-gray-800 mb-2">
        Passo 4: Classificação Funcional
      </h2>
      <p className="text-gray-500 mb-6">
        Com base na assinatura modal, calculamos os scores para cada categoria funcional.
      </p>

      {!scores ? (
        <div className="text-center py-8 text-gray-500">
          Calculando categorias...
        </div>
      ) : (
        <>
          {/* Category Scores */}
          <div className="space-y-4 mb-6">
            {renderCategoryBar('Provisão', scores.provisao, getCategoryColor('Provisão'), result?.categoriaPrincipal === 'Provisão')}
            {renderCategoryBar('Suporte', scores.suporte, getCategoryColor('Suporte'), result?.categoriaPrincipal === 'Suporte')}
            {renderCategoryBar('Cultura', scores.cultura, getCategoryColor('Cultura'), result?.categoriaPrincipal === 'Cultura')}
            {renderCategoryBar('Regulação', scores.regulacao, getCategoryColor('Regulação'), result?.categoriaPrincipal === 'Regulação')}
          </div>

          {/* Hybrid Warning */}
          {scores.hibrido.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-6 h-6 text-amber-500 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-amber-800">Alerta de Governança</h4>
                  <p className="text-sm text-amber-700 mt-1">
                    {result?.alertaGovernanca}
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {/* Formula Explanation */}
          <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
            <h4 className="font-medium text-gray-700 mb-2">Como os scores são calculados</h4>
            <div className="text-xs text-gray-600 space-y-1 font-mono">
              <p>Provisão = (Din_forte × 3) + (Din_fraco × 1) - (Deo_forte × 0.5)</p>
              <p>Suporte = (Epi_forte × 2) + (Epi_fraco × 1) + (Din_fraco × 0.5)</p>
              <p>Cultura = (Epi_forte × 2) + (Epi_fraco × 1.5) + (Deo_fraco × 0.5)</p>
              <p>Regulação = (Deo_forte × 3) + (Deo_fraco × 1) + (Epi_forte × 0.5)</p>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Categorias com diferença menor que 10 pontos do máximo são marcadas como híbridas.
            </p>
          </div>
        </>
      )}

      <div className="flex justify-end mt-6">
        <NeumorphicButton onClick={nextStep} disabled={!scores}>
          Ver Resumo
        </NeumorphicButton>
      </div>
    </NeumorphicCard>
  )
}
