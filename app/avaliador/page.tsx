"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useApp } from "@/lib/context"
import { NeumorphicCard } from "@/components/neumorphic-card"
import { NeumorphicButton } from "@/components/neumorphic-button"
import { StepIndicator } from "@/components/step-indicator"
import { ArrowLeft, Home } from "lucide-react"

// Step components
import { Step1Descricao } from "./steps/step1-descricao"
import { Step2Verbos } from "./steps/step2-verbos"
import { Step3Assinatura } from "./steps/step3-assinatura"
import { Step4Categorias } from "./steps/step4-categorias"
import { Step5Resumo } from "./steps/step5-resumo"

export default function AvaliadorPage() {
  const router = useRouter()
  const { auth, evaluator, prevStep, resetEvaluator } = useApp()
  const [isChecking, setIsChecking] = useState(true)

  // Check auth state
  useEffect(() => {
    // Wait for auth to be ready
    if (auth.isReady) {
      if (!auth.user) {
        router.push("/")
      } else {
        setIsChecking(false)
      }
    }
  }, [auth.isReady, auth.user, router])

  // Show loading while checking auth
  if (isChecking) {
    return (
      <main className="min-h-screen bg-[#f0f3fa] flex items-center justify-center">
        <div className="animate-pulse text-[#2d5a27] text-lg">Carregando...</div>
      </main>
    )
  }

  const handleVoltar = () => {
    if (evaluator.currentStep === 1) {
      router.push("/dashboard")
    } else {
      prevStep()
    }
  }

  const handleSair = () => {
    resetEvaluator()
    router.push("/dashboard")
  }

  const renderStep = () => {
    switch (evaluator.currentStep) {
      case 1:
        return <Step1Descricao />
      case 2:
        return <Step2Verbos />
      case 3:
        return <Step3Assinatura />
      case 4:
        return <Step4Categorias />
      case 5:
        return <Step5Resumo />
      default:
        return <Step1Descricao />
    }
  }

  return (
    <main className="min-h-screen bg-[#f0f3fa] p-4 md:p-8">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <NeumorphicButton variant="secondary" onClick={handleVoltar}>
            <ArrowLeft className="w-4 h-4 mr-2 inline" />
            Voltar
          </NeumorphicButton>
          
          <h1 className="text-lg font-semibold text-gray-800">
            Avaliador de Serviços
          </h1>
          
          <NeumorphicButton variant="secondary" onClick={handleSair}>
            <Home className="w-4 h-4 mr-2 inline" />
            Início
          </NeumorphicButton>
        </div>

        {/* Step Indicator */}
        <NeumorphicCard className="mb-6">
          <StepIndicator currentStep={evaluator.currentStep} totalSteps={5} />
        </NeumorphicCard>

        {/* Current Step Content */}
        {renderStep()}
      </div>
    </main>
  )
}
