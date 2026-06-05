"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { useApp } from "@/lib/context"
import { NeumorphicCard } from "@/components/neumorphic-card"
import { NeumorphicButton } from "@/components/neumorphic-button"
import { Leaf, ClipboardList, User, LogOut } from "lucide-react"

export default function DashboardPage() {
  const router = useRouter()
  const { auth, logout, resetEvaluator } = useApp()
  const [isChecking, setIsChecking] = useState(true)

  useEffect(() => {
    if (auth.isReady) {
      if (!auth.user) {
        router.push("/")
      } else {
        setIsChecking(false)
      }
    }
  }, [auth.isReady, auth.user, router])

  if (isChecking) {
    return (
      <div className="min-h-screen bg-[#f0f3fa] flex items-center justify-center">
        <div className="animate-pulse text-[#2d5a27] text-xl">Carregando...</div>
      </div>
    )
  }

  const handleNovaAvaliacao = () => {
    resetEvaluator()
    router.push("/avaliador")
  }

  const handleLogout = () => {
    logout()
    router.push("/")
  }

  return (
    <main className="min-h-screen bg-[#f0f3fa] p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-8"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-[#f0f3fa] rounded-full flex items-center justify-center shadow-[6px_6px_12px_#d1d9e6,-6px_-6px_12px_#ffffff]">
              <Leaf className="w-6 h-6 text-[#2d5a27]" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-800">GPBRV Commons</h1>
              <p className="text-sm text-gray-500">Avaliador de Serviços</p>
            </div>
          </div>
          
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-gray-500 hover:text-red-500 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            <span className="hidden sm:inline">Sair</span>
          </button>
        </motion.div>

        {/* Welcome Card */}
        <NeumorphicCard className="mb-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-[#f0f3fa] rounded-full flex items-center justify-center shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff]">
              <User className="w-8 h-8 text-[#2d5a27]" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-800">
                Olá, {auth.user?.nome?.split(' ')[0]}!
              </h2>
              {auth.user?.organizacao && (
                <p className="text-gray-500">{auth.user.organizacao}</p>
              )}
            </div>
          </div>
        </NeumorphicCard>

        {/* Main Action */}
        <NeumorphicCard>
          <div className="text-center py-8">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", delay: 0.2 }}
              className="w-24 h-24 bg-[#f0f3fa] rounded-full flex items-center justify-center shadow-[8px_8px_16px_#d1d9e6,-8px_-8px_16px_#ffffff] mx-auto mb-6"
            >
              <ClipboardList className="w-12 h-12 text-[#2d5a27]" />
            </motion.div>
            
            <h3 className="text-xl font-semibold text-gray-800 mb-2">
              Avaliador de Propostas
            </h3>
            <p className="text-gray-500 mb-6 max-w-md mx-auto">
              Analise propostas de serviços comunitários usando a metodologia de assinatura modal do GPBRV Commons.
            </p>
            
            <NeumorphicButton onClick={handleNovaAvaliacao} className="px-8">
              Nova Avaliação
            </NeumorphicButton>
          </div>
        </NeumorphicCard>

        {/* Info Cards */}
        <div className="grid md:grid-cols-2 gap-6 mt-6">
          <NeumorphicCard>
            <h4 className="font-semibold text-gray-800 mb-2">Como funciona?</h4>
            <ol className="text-sm text-gray-600 space-y-2">
              <li>1. Descreva o serviço proposto</li>
              <li>2. Identifique os verbos modais</li>
              <li>3. Analise a assinatura modal</li>
              <li>4. Veja as categorias funcionais</li>
              <li>5. Receba o resumo da avaliação</li>
            </ol>
          </NeumorphicCard>
          
          <NeumorphicCard>
            <h4 className="font-semibold text-gray-800 mb-2">Categorias Funcionais</h4>
            <ul className="text-sm text-gray-600 space-y-2">
              <li><span className="text-[#2d5a27] font-medium">Provisão:</span> Entrega direta de bens/serviços</li>
              <li><span className="text-[#2d5a27] font-medium">Suporte:</span> Capacitação e assistência</li>
              <li><span className="text-[#2d5a27] font-medium">Cultura:</span> Mudança de comportamento</li>
              <li><span className="text-[#2d5a27] font-medium">Regulação:</span> Normas e fiscalização</li>
            </ul>
          </NeumorphicCard>
        </div>
      </div>
    </main>
  )
}
