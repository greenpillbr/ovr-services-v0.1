"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useConnect, useAccount, useDisconnect, useSignMessage } from "wagmi"
import { createSiweMessage } from "viem/siwe"
import { Wallet, ChevronDown, Loader2 } from "lucide-react"
import { authClient } from "@/lib/auth-client"
import { CELO_CHAIN_ID } from "@/lib/web3"

export function WalletLoginButton() {
  const router = useRouter()
  const { connectors, connectAsync } = useConnect()
  const { isConnected, address } = useAccount()
  const { disconnectAsync } = useDisconnect()
  const { signMessageAsync } = useSignMessage()

  const [showOptions, setShowOptions] = useState(false)
  const [loading, setLoading] = useState(false)
  const [connectError, setConnectError] = useState<string | null>(null)

  // Full Sign-In With Ethereum flow: nonce -> message -> sign -> verify -> session.
  async function runSiwe(walletAddress: `0x${string}`) {
    const nonceRes = await authClient.siwe.nonce({
      walletAddress,
      chainId: CELO_CHAIN_ID,
    })
    if (nonceRes.error || !nonceRes.data?.nonce) {
      throw new Error(nonceRes.error?.message ?? "Falha ao obter nonce")
    }

    const message = createSiweMessage({
      address: walletAddress,
      chainId: CELO_CHAIN_ID,
      domain: window.location.host,
      uri: window.location.origin,
      nonce: nonceRes.data.nonce,
      statement: "Entrar no OVR Services com sua carteira.",
      version: "1",
    })

    const signature = await signMessageAsync({ message })

    const verifyRes = await authClient.siwe.verify({
      message,
      signature,
      walletAddress,
      chainId: CELO_CHAIN_ID,
    })
    if (verifyRes.error) {
      throw new Error(verifyRes.error.message ?? "Falha na verificação")
    }

    router.push("/dashboard")
    router.refresh()
  }

  async function handleConnect(connectorId: string) {
    setConnectError(null)
    setShowOptions(false)
    setLoading(true)
    try {
      let walletAddress = address as `0x${string}` | undefined

      if (!isConnected || !walletAddress) {
        const connector = connectors.find((c) => c.id === connectorId)
        if (!connector) throw new Error("Conector não encontrado")
        const result = await connectAsync({ connector })
        walletAddress = result.accounts[0]
      }

      if (!walletAddress) throw new Error("Nenhuma conta retornada pela carteira")

      await runSiwe(walletAddress)
    } catch (err) {
      console.log("[v0] Wallet SIWE error:", err)
      const msg = err instanceof Error ? err.message : "Erro ao conectar carteira"
      setConnectError(
        /reject|denied|user/i.test(msg)
          ? "Assinatura cancelada na carteira."
          : msg.slice(0, 90)
      )
      // Reset wagmi connection so a stale state doesn't block a retry.
      try {
        await disconnectAsync()
      } catch {}
    } finally {
      setLoading(false)
    }
  }

  const walletOptions = [
    { id: "injected", label: "MetaMask / Browser Wallet" },
    { id: "coinbaseWallet", label: "Coinbase Wallet" },
    { id: "walletConnect", label: "WalletConnect" },
  ]

  return (
    <div className="w-full">
      {/* Divider */}
      <div className="flex items-center gap-3 my-4">
        <div className="flex-1 h-px bg-[#c8d0e7]" />
        <span className="text-xs text-[#8a98b8] font-medium uppercase tracking-wide">ou</span>
        <div className="flex-1 h-px bg-[#c8d0e7]" />
      </div>

      {/* Main wallet button */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setShowOptions((v) => !v)}
          disabled={loading}
          className="
            w-full flex items-center justify-center gap-2.5 px-5 py-3.5
            rounded-2xl text-sm font-semibold text-[#5b7fa6]
            bg-[#f0f3fa]
            shadow-[4px_4px_10px_#c8d0e7,-4px_-4px_10px_#ffffff]
            hover:shadow-[2px_2px_6px_#c8d0e7,-2px_-2px_6px_#ffffff]
            active:shadow-[inset_2px_2px_5px_#c8d0e7,inset_-2px_-2px_5px_#ffffff]
            transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed
          "
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wallet className="w-4 h-4" />}
          {loading ? "Autenticando..." : "Entrar com Carteira Web3"}
          {!loading && (
            <ChevronDown className={`w-4 h-4 transition-transform ${showOptions ? "rotate-180" : ""}`} />
          )}
        </button>

        {/* Wallet options dropdown */}
        {showOptions && !loading && (
          <div className="
            absolute top-full left-0 right-0 mt-2 z-50
            bg-[#f0f3fa] rounded-2xl overflow-hidden
            shadow-[6px_6px_16px_#c8d0e7,-4px_-4px_12px_#ffffff]
          ">
            {walletOptions.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => handleConnect(option.id)}
                className="
                  w-full flex items-center gap-3 px-5 py-3.5
                  text-sm text-[#4a5568] font-medium text-left
                  hover:bg-[#e8ecf5] transition-colors duration-100
                  border-b border-[#dde3f0] last:border-0
                "
              >
                <Wallet className="w-4 h-4 text-[#5b7fa6] shrink-0" />
                {option.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {connectError && (
        <p className="mt-2 text-xs text-red-500 text-center" role="alert">{connectError}</p>
      )}

      <p className="mt-2 text-xs text-[#8a98b8] text-center">
        Rede CELO · Assinatura confirma sua identidade
      </p>
    </div>
  )
}
