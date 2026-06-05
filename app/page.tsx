"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { useApp } from "@/lib/context"
import { NeumorphicCard } from "@/components/neumorphic-card"
import { NeumorphicButton } from "@/components/neumorphic-button"
import { NeumorphicInput } from "@/components/neumorphic-input"
import { Leaf } from "lucide-react"

export default function HomePage() {
  const router = useRouter()
  const { auth, login, register } = useApp()
  const [isLogin, setIsLogin] = useState(true)
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  
  // Form fields
  const [email, setEmail] = useState("")
  const [senha, setSenha] = useState("")
  const [nome, setNome] = useState("")
  const [organizacao, setOrganizacao] = useState("")

  // Redirect if already logged in
  if (auth.user && !auth.isLoading) {
    router.push("/dashboard")
    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      if (isLogin) {
        const success = await login(email, senha)
        if (success) {
          router.push("/dashboard")
        } else {
          setError("Email ou senha incorretos")
        }
      } else {
        if (!nome || !email || !senha) {
          setError("Preencha todos os campos obrigatórios")
          setIsLoading(false)
          return
        }
        const success = await register(nome, email, senha, organizacao)
        if (success) {
          router.push("/dashboard")
        } else {
          setError("Este email já está cadastrado")
        }
      }
    } catch {
      setError("Ocorreu um erro. Tente novamente.")
    }
    
    setIsLoading(false)
  }

  if (auth.isLoading) {
    return (
      <div className="min-h-screen bg-[#f0f3fa] flex items-center justify-center">
        <div className="animate-pulse text-[#2d5a27] text-xl">Carregando...</div>
      </div>
    )
  }

  return (
    <main className="min-h-screen bg-[#f0f3fa] flex items-center justify-center p-4">
      <NeumorphicCard className="w-full max-w-md">
        {/* Logo */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", duration: 0.6 }}
          className="flex flex-col items-center mb-8"
        >
          <div className="w-20 h-20 bg-[#f0f3fa] rounded-full flex items-center justify-center shadow-[8px_8px_16px_#d1d9e6,-8px_-8px_16px_#ffffff] mb-4">
            <Leaf className="w-10 h-10 text-[#2d5a27]" />
          </div>
          <h1 className="text-2xl font-bold text-gray-800 text-center">
            Avaliador de Serviços
          </h1>
          <p className="text-sm text-gray-500 mt-1">GPBRV Commons</p>
        </motion.div>

        {/* Toggle */}
        <div className="flex mb-6 bg-[#f0f3fa] rounded-2xl p-1 shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff]">
          <button
            onClick={() => { setIsLogin(true); setError("") }}
            className={`flex-1 py-2 rounded-xl font-medium transition-all ${
              isLogin 
                ? "bg-[#f0f3fa] shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] text-[#2d5a27]" 
                : "text-gray-500"
            }`}
          >
            Entrar
          </button>
          <button
            onClick={() => { setIsLogin(false); setError("") }}
            className={`flex-1 py-2 rounded-xl font-medium transition-all ${
              !isLogin 
                ? "bg-[#f0f3fa] shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] text-[#2d5a27]" 
                : "text-gray-500"
            }`}
          >
            Cadastrar
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <>
              <NeumorphicInput
                placeholder="Seu nome completo"
                label="Nome"
                value={nome}
                onChange={setNome}
                required
              />
              <NeumorphicInput
                placeholder="Organização (opcional)"
                label="Organização"
                value={organizacao}
                onChange={setOrganizacao}
              />
            </>
          )}
          
          <NeumorphicInput
            type="email"
            placeholder="seu@email.com"
            label="Email"
            value={email}
            onChange={setEmail}
            required
          />
          
          <NeumorphicInput
            placeholder="••••••••"
            label="Senha"
            value={senha}
            onChange={setSenha}
            showPasswordToggle
            required
          />

          {error && (
            <motion.p
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-red-500 text-sm mb-4 text-center"
            >
              {error}
            </motion.p>
          )}

          <NeumorphicButton 
            type="submit" 
            className="w-full mt-4"
            disabled={isLoading}
          >
            {isLoading ? "Aguarde..." : isLogin ? "Entrar" : "Criar Conta"}
          </NeumorphicButton>
        </form>

        {/* Footer */}
        <p className="text-center text-xs text-gray-400 mt-6">
          Sistema de avaliação de propostas de serviços comunitários
        </p>
      </NeumorphicCard>
    </main>
  )
}
