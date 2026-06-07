"use client"

import { useConnect, useAccount } from "wagmi"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { injected, coinbaseWallet } from "wagmi/connectors"
import { Wallet, ChevronDown } from "lucide-react"
import { NeumorphicButton } from "@/components/neumorphic-button"

export function WalletLoginButton() {
  const router = useRouter()
  const { connect, connectors, isPending, error } = useConnect()
  const { isConnected, address } = useAccount()
  const [showOptions, setShowOptions] = useState(false)
  const [connectError, setConnectError] = useState<string | null>(null)

  // Redirect to dashboard once connected
  useEffect(() => {
    if (isConnected && address) {
      router.push("/dashboard")
    }
  }, [isConnected, address, router])

  useEffect(() => {
    if (error) {
      setConnectError(error.message.slice(0, 80))
      const t = setTimeout(() => setConnectError(null), 4000)
      return () => clearTimeout(t)
    }
  }, [error])

  const handleConnect = (connectorId: string) => {
    setConnectError(null)
    setShowOptions(false)
    const connector = connectors.find((c) => c.id === connectorId)
    if (connector) {
      connect({ connector })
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
          disabled={isPending}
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
          <Wallet className="w-4 h-4" />
          {isPending ? "Conectando..." : "Entrar com Carteira Web3"}
          <ChevronDown className={`w-4 h-4 transition-transform ${showOptions ? "rotate-180" : ""}`} />
        </button>

        {/* Wallet options dropdown */}
        {showOptions && (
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
        <p className="mt-2 text-xs text-red-500 text-center">{connectError}</p>
      )}

      <p className="mt-2 text-xs text-[#8a98b8] text-center">
        Rede CELO · Endereço usado como identidade
      </p>
    </div>
  )
}
