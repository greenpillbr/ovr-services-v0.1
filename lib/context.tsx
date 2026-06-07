"use client"

import React, { createContext, useContext, useState, type ReactNode } from 'react'
import type { ServiceProposal, VerbAnalysis, ModalSignature, CategoryScores, EvaluationResult, AnaliseSemantica } from './types'
import { calcularScores, identificarCategoriaPrincipal, gerarAlertaGovernanca } from './types'

interface EvaluatorState {
  currentStep: number
  proposal: Partial<ServiceProposal> | null
  verbos: VerbAnalysis[]
  assinaturaModal: ModalSignature | null
  scores: CategoryScores | null
  result: EvaluationResult | null
  // Backend-only semantic analysis (silent, never shown to user)
  analiseSemantica: AnaliseSemantica | null
  ambiguidadeNivel: 'low' | 'medium' | 'high' | null
  requiresHumanReview: boolean
}

interface AppContextType {
  // Evaluator
  evaluator: EvaluatorState
  setProposal: (proposal: Partial<ServiceProposal>) => void
  setVerbos: (verbos: VerbAnalysis[]) => void
  setAnaliseSemantica: (analise: AnaliseSemantica | null, ambiguidadeNivel: 'low' | 'medium' | 'high' | null, requiresHumanReview: boolean) => void
  calcularAssinatura: () => void
  calcularCategoria: () => void
  nextStep: () => void
  prevStep: () => void
  resetEvaluator: () => void
}

const AppContext = createContext<AppContextType | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [evaluator, setEvaluator] = useState<EvaluatorState>({
    currentStep: 1,
    proposal: null,
    verbos: [],
    assinaturaModal: null,
    scores: null,
    result: null,
    analiseSemantica: null,
    ambiguidadeNivel: null,
    requiresHumanReview: false,
  })

  const setProposal = (proposal: Partial<ServiceProposal>) => {
    setEvaluator(prev => ({ ...prev, proposal: { ...prev.proposal, ...proposal } as ServiceProposal }))
  }

  const setVerbos = (verbos: VerbAnalysis[]) => {
    setEvaluator(prev => ({ ...prev, verbos }))
  }

  const setAnaliseSemantica = (analise: AnaliseSemantica | null, ambiguidadeNivel: 'low' | 'medium' | 'high' | null, requiresHumanReview: boolean) => {
    setEvaluator(prev => ({ ...prev, analiseSemantica: analise, ambiguidadeNivel, requiresHumanReview }))
  }

  const calcularAssinatura = () => {
    setEvaluator(prev => {
      const assinatura: ModalSignature = {
        deontico: { forte: 0, fraco: 0 },
        epistemico: { forte: 0, fraco: 0 },
        dinamico: { forte: 0, fraco: 0 },
      }
      prev.verbos.forEach(v => {
        assinatura[v.tipo][v.forca === 'forte' ? 'forte' : 'fraco']++
      })
      return { ...prev, assinaturaModal: assinatura }
    })
  }

  const calcularCategoria = () => {
    setEvaluator(prev => {
      if (!prev.assinaturaModal) return prev

      const scores = calcularScores(prev.assinaturaModal)
      const categoriaPrincipal = identificarCategoriaPrincipal(scores)
      const alertaGovernanca = gerarAlertaGovernanca(scores)

      const result: EvaluationResult = {
        id: crypto.randomUUID(),
        proposalId: prev.proposal?.id || crypto.randomUUID(),
        verbos: prev.verbos,
        assinaturaModal: prev.assinaturaModal,
        scores,
        categoriaPrincipal,
        alertaGovernanca,
        createdAt: new Date().toISOString(),
      }

      return { ...prev, scores, result }
    })
  }

  const nextStep = () => {
    setEvaluator(prev => ({ ...prev, currentStep: Math.min(prev.currentStep + 1, 5) }))
  }

  const prevStep = () => {
    setEvaluator(prev => ({ ...prev, currentStep: Math.max(prev.currentStep - 1, 1) }))
  }

  const resetEvaluator = () => {
    setEvaluator({
      currentStep: 1,
      proposal: null,
      verbos: [],
      assinaturaModal: null,
      scores: null,
      result: null,
      analiseSemantica: null,
      ambiguidadeNivel: null,
      requiresHumanReview: false,
    })
  }

  return (
    <AppContext.Provider value={{
      evaluator,
      setProposal,
      setVerbos,
      setAnaliseSemantica,
      calcularAssinatura,
      calcularCategoria,
      nextStep,
      prevStep,
      resetEvaluator
    }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useApp must be used within AppProvider')
  }
  return context
}
