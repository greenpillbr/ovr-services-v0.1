"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import dynamic from "next/dynamic"
import { motion } from "framer-motion"
import { authClient } from "@/lib/auth-client"
import { NeumorphicCard } from "@/components/neumorphic-card"
import { NeumorphicButton } from "@/components/neumorphic-button"
import { NeumorphicInput } from "@/components/neumorphic-input"
import { Leaf } from "lucide-react"

/**
 * `better-auth`'s `useSession` calls `useRef` internally and crashes when
 * Next.js tries to SSR it. Load this component only on the client so the
 * hook never runs during server rendering.
 */
const SessionRedirect = dynamic(
  () =>
    import("@/components/session-redirect").then((m) => m.SessionRedirect),
  { ssr: false }
)

const WalletLoginButton = dynamic(
  () =>
    import("@/components/wallet-login-button").then((m) => m.WalletLoginButton),
  { ssr: false }
)

export default function HomePage() {
  const router = useRouter()
  const [isLogin, setIsLogin] = useState(true)
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [email, setEmail] = useState("")
  const [senha, setSenha] = useState("")
  const [nome, setNome] = useState("")
  const [organizacao, setOrganizacao] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      if (isLogin) {
        const { error: signInError } = await authClient.signIn.email({
          email,
          password: senha,
        })
        if (signInError) {
          setError("Email ou senha incorretos")
          setIsLoading(false)
          return
        }
        router.push("/dashboard")
        router.refresh()
      } else {
        if (!nome || !email || !senha) {
          setError("Preencha todos os campos obrigatórios")
          setIsLoading(false)
          return
        }
        if (senha.length < 8) {
          setError("A senha deve ter pelo menos 8 caracteres")
          setIsLoading(false)
          return
        }
        const { error: signUpError } = await authClient.signUp.email({
          email,
          password: senha,
          name: nome,
          // additional field configured in lib/auth.ts
          organizacao: organizacao || undefined,
        } as Parameters<typeof authClient.signUp.email>[0])
        if (signUpError) {
          setError(
            signUpError.message?.toLowerCase().includes("exist")
              ? "Este email já está cadastrado"
              : "Não foi possível criar a conta. Tente novamente."
          )
          setIsLoading(false)
          return
        }
        router.push("/dashboard")
        router.refresh()
      }
    } catch {
      setError("Ocorreu um erro. Tente novamente.")
      setIsLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#f0f3fa] flex items-center justify-center p-4">
      <SessionRedirect />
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
            type="button"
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
            type="button"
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

        <WalletLoginButton />

        <p className="text-center text-xs text-gray-400 mt-6">
          Sistema de avaliação de propostas de serviços comunitários
        </p>
      </NeumorphicCard>
    </main>
  )
}
