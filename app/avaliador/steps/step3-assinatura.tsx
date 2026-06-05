"use client"

import { useEffect } from "react"
import { motion } from "framer-motion"
import { useApp } from "@/lib/context"
import { NeumorphicCard } from "@/components/neumorphic-card"
import { NeumorphicButton } from "@/components/neumorphic-button"

export function Step3Assinatura() {
  const { evaluator, calcularAssinatura, nextStep } = useApp()

  // Calculate modal signature on mount
  useEffect(() => {
    if (!evaluator.assinaturaModal && evaluator.verbos.length > 0) {
      calcularAssinatura()
    }
  }, [evaluator.assinaturaModal, evaluator.verbos.length, calcularAssinatura])

  const assinatura = evaluator.assinaturaModal

  const renderBar = (value: number, max: number, color: string) => {
    const percentage = max > 0 ? (value / max) * 100 : 0
    return (
      <div className="h-6 bg-gray-200 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className={`h-full ${color} rounded-full`}
        />
      </div>
    )
  }

  const totalVerbos = evaluator.verbos.length
  const maxCount = assinatura ? Math.max(
    assinatura.deontico.forte + assinatura.deontico.fraco,
    assinatura.epistemico.forte + assinatura.epistemico.fraco,
    assinatura.dinamico.forte + assinatura.dinamico.fraco,
    1
  ) : 1

  return (
    <NeumorphicCard>
      <h2 className="text-xl font-bold text-gray-800 mb-2">
        Passo 3: Assinatura Modal
      </h2>
      <p className="text-gray-500 mb-6">
        A assinatura modal mostra a distribuição dos verbos identificados por tipo e força.
      </p>

      {!assinatura ? (
        <div className="text-center py-8 text-gray-500">
          Calculando assinatura modal...
        </div>
      ) : (
        <>
          {/* Summary Stats */}
          <div className="grid grid-cols-3 gap-4 mb-8">
            <div className="text-center p-4 bg-red-50 rounded-xl">
              <div className="text-3xl font-bold text-red-600">
                {assinatura.deontico.forte + assinatura.deontico.fraco}
              </div>
              <div className="text-sm text-red-700">Deônticos</div>
            </div>
            <div className="text-center p-4 bg-blue-50 rounded-xl">
              <div className="text-3xl font-bold text-blue-600">
                {assinatura.epistemico.forte + assinatura.epistemico.fraco}
              </div>
              <div className="text-sm text-blue-700">Epistêmicos</div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-xl">
              <div className="text-3xl font-bold text-green-600">
                {assinatura.dinamico.forte + assinatura.dinamico.fraco}
              </div>
              <div className="text-sm text-green-700">Dinâmicos</div>
            </div>
          </div>

          {/* Detailed Breakdown */}
          <div className="space-y-6">
            {/* Deôntico */}
            <div>
              <h3 className="font-semibold text-red-700 mb-2">Verbos Deônticos</h3>
              <div className="space-y-2">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Forte (obrigação)</span>
                    <span>{assinatura.deontico.forte}</span>
                  </div>
                  {renderBar(assinatura.deontico.forte, maxCount, "bg-red-500")}
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Fraco (permissão)</span>
                    <span>{assinatura.deontico.fraco}</span>
                  </div>
                  {renderBar(assinatura.deontico.fraco, maxCount, "bg-red-300")}
                </div>
              </div>
            </div>

            {/* Epistêmico */}
            <div>
              <h3 className="font-semibold text-blue-700 mb-2">Verbos Epistêmicos</h3>
              <div className="space-y-2">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Forte (certeza)</span>
                    <span>{assinatura.epistemico.forte}</span>
                  </div>
                  {renderBar(assinatura.epistemico.forte, maxCount, "bg-blue-500")}
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Fraco (suposição)</span>
                    <span>{assinatura.epistemico.fraco}</span>
                  </div>
                  {renderBar(assinatura.epistemico.fraco, maxCount, "bg-blue-300")}
                </div>
              </div>
            </div>

            {/* Dinâmico */}
            <div>
              <h3 className="font-semibold text-green-700 mb-2">Verbos Dinâmicos</h3>
              <div className="space-y-2">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Forte (ação concreta)</span>
                    <span>{assinatura.dinamico.forte}</span>
                  </div>
                  {renderBar(assinatura.dinamico.forte, maxCount, "bg-green-500")}
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Fraco (intenção)</span>
                    <span>{assinatura.dinamico.fraco}</span>
                  </div>
                  {renderBar(assinatura.dinamico.fraco, maxCount, "bg-green-300")}
                </div>
              </div>
            </div>
          </div>

          {/* Total */}
          <div className="mt-6 pt-4 border-t border-gray-200">
            <div className="flex justify-between text-lg font-semibold">
              <span>Total de Verbos Modais</span>
              <span>{totalVerbos}</span>
            </div>
          </div>
        </>
      )}

      <div className="flex justify-end mt-6">
        <NeumorphicButton onClick={nextStep} disabled={!assinatura}>
          Continuar
        </NeumorphicButton>
      </div>
    </NeumorphicCard>
  )
}
