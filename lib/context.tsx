"use client"

import React, { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import type { User, ServiceProposal, VerbAnalysis, ModalSignature, CategoryScores, EvaluationResult } from './types'
import { calcularScores, identificarCategoriaPrincipal, gerarAlertaGovernanca } from './types'

interface AuthState {
  user: User | null
  isReady: boolean
}

interface EvaluatorState {
  currentStep: number
  proposal: Partial<ServiceProposal> | null
  verbos: VerbAnalysis[]
  assinaturaModal: ModalSignature | null
  scores: CategoryScores | null
  result: EvaluationResult | null
}

interface AppContextType {
  // Auth
  auth: AuthState
  login: (email: string, senha: string) => Promise<boolean>
  register: (nome: string, email: string, senha: string, organizacao?: string) => Promise<boolean>
  logout: () => void
  
  // Evaluator
  evaluator: EvaluatorState
  setProposal: (proposal: Partial<ServiceProposal>) => void
  setVerbos: (verbos: VerbAnalysis[]) => void
  calcularAssinatura: () => void
  calcularCategoria: () => void
  nextStep: () => void
  prevStep: () => void
  resetEvaluator: () => void
}

const AppContext = createContext<AppContextType | null>(null)

// Simple hash function for demo (in production use bcrypt)
async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder()
  const data = encoder.encode(password + 'gpbrv-salt')
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}

const STORAGE_KEY = 'users_db'
const SESSION_KEY = 'app_session'

export function AppProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<AuthState>({ user: null, isReady: false })
  const [evaluator, setEvaluator] = useState<EvaluatorState>({
    currentStep: 1,
    proposal: null,
    verbos: [],
    assinaturaModal: null,
    scores: null,
    result: null
  })

  // Check for existing session on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const session = localStorage.getItem(SESSION_KEY)
      if (session) {
        try {
          const user = JSON.parse(session) as User
          setAuth({ user, isReady: true })
        } catch {
          setAuth({ user: null, isReady: true })
        }
      } else {
        setAuth({ user: null, isReady: true })
      }
    }
  }, [])

  const login = async (email: string, senha: string): Promise<boolean> => {
    const usersJson = localStorage.getItem(STORAGE_KEY)
    if (!usersJson) return false
    
    const users = JSON.parse(usersJson) as Array<{ user: User; passwordHash: string }>
    const hash = await hashPassword(senha)
    const found = users.find(u => u.user.email === email && u.passwordHash === hash)
    
    if (found) {
      setAuth({ user: found.user, isReady: true })
      localStorage.setItem(SESSION_KEY, JSON.stringify(found.user))
      return true
    }
    return false
  }

  const register = async (nome: string, email: string, senha: string, organizacao?: string): Promise<boolean> => {
    const usersJson = localStorage.getItem(STORAGE_KEY)
    const users = usersJson ? JSON.parse(usersJson) as Array<{ user: User; passwordHash: string }> : []
    
    // Check if email already exists
    if (users.some(u => u.user.email === email)) {
      return false
    }
    
    const newUser: User = {
      id: crypto.randomUUID(),
      nome,
      email,
      organizacao,
      createdAt: new Date().toISOString()
    }
    
    const passwordHash = await hashPassword(senha)
    users.push({ user: newUser, passwordHash })
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users))
    localStorage.setItem(SESSION_KEY, JSON.stringify(newUser))
    setAuth({ user: newUser, isReady: true })
    return true
  }

  const logout = () => {
    localStorage.removeItem(SESSION_KEY)
    setAuth({ user: null, isReady: true })
    resetEvaluator()
  }

  const setProposal = (proposal: Partial<ServiceProposal>) => {
    setEvaluator(prev => ({ ...prev, proposal: { ...prev.proposal, ...proposal } as ServiceProposal }))
  }

  const setVerbos = (verbos: VerbAnalysis[]) => {
    setEvaluator(prev => ({ ...prev, verbos }))
  }

  const calcularAssinatura = () => {
    const { verbos } = evaluator
    const assinatura: ModalSignature = {
      deontico: { forte: 0, fraco: 0 },
      epistemico: { forte: 0, fraco: 0 },
      dinamico: { forte: 0, fraco: 0 }
    }
    
    verbos.forEach(v => {
      assinatura[v.tipo][v.forca === 'forte' ? 'forte' : 'fraco']++
    })
    
    setEvaluator(prev => ({ ...prev, assinaturaModal: assinatura }))
  }

  const calcularCategoria = () => {
    if (!evaluator.assinaturaModal) return
    
    const scores = calcularScores(evaluator.assinaturaModal)
    const categoriaPrincipal = identificarCategoriaPrincipal(scores)
    const alertaGovernanca = gerarAlertaGovernanca(scores)
    
    const result: EvaluationResult = {
      id: crypto.randomUUID(),
      proposalId: evaluator.proposal?.id || crypto.randomUUID(),
      verbos: evaluator.verbos,
      assinaturaModal: evaluator.assinaturaModal,
      scores,
      categoriaPrincipal,
      alertaGovernanca,
      createdAt: new Date().toISOString()
    }
    
    setEvaluator(prev => ({ ...prev, scores, result }))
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
      result: null
    })
  }

  return (
    <AppContext.Provider value={{
      auth,
      login,
      register,
      logout,
      evaluator,
      setProposal,
      setVerbos,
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
