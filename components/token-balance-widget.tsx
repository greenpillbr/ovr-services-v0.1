"use client"

import { useAccount, useReadContracts, useDisconnect } from "wagmi"
import { formatUnits } from "viem"
import { TOKENS, ERC20_ABI, celo } from "@/lib/web3"
import { Wallet, ExternalLink, LogOut, RefreshCw } from "lucide-react"
import { useState } from "react"

function shortAddress(addr: string) {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`
}

function formatBalance(raw: bigint | undefined, decimals: number): string {
  if (raw === undefined) return "—"
  const value = parseFloat(formatUnits(raw, decimals))
  return value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 4 })
}

export function TokenBalanceWidget() {
  const { address, isConnected, chain } = useAccount()
  const { disconnect } = useDisconnect()
  const [refreshKey, setRefreshKey] = useState(0)

  const { data, isLoading, isError, refetch } = useReadContracts({
    contracts: [
      {
        address: TOKENS.GPBR.address,
        abi: ERC20_ABI,
        functionName: "balanceOf",
        args: [address ?? "0x0000000000000000000000000000000000000000"],
        chainId: celo.id,
      },
      {
        address: TOKENS.GPBRV.address,
        abi: ERC20_ABI,
        functionName: "balanceOf",
        args: [address ?? "0x0000000000000000000000000000000000000000"],
        chainId: celo.id,
      },
    ],
    query: { enabled: isConnected && !!address },
  })

  const gpbrBalance = data?.[0]?.result as bigint | undefined
  const gpbrvBalance = data?.[1]?.result as bigint | undefined

  const wrongChain = isConnected && chain && chain.id !== celo.id

  if (!isConnected || !address) return null

  return (
    <div className="bg-[#f0f3fa] rounded-3xl p-5 shadow-[8px_8px_20px_#d1d9e6,-8px_-8px_20px_#ffffff]">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-[#f0f3fa] flex items-center justify-center shadow-[3px_3px_8px_#c8d0e7,-3px_-3px_8px_#ffffff]">
            <Wallet className="w-4 h-4 text-[#5b7fa6]" />
          </div>
          <div>
            <p className="text-xs text-[#8a98b8] font-medium leading-none mb-0.5">Carteira conectada</p>
            <a
              href={`https://celoscan.io/address/${address}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-sm font-semibold text-[#4a6585] hover:text-[#2d5a27] transition-colors"
            >
              {shortAddress(address)}
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => { refetch(); setRefreshKey(k => k + 1) }}
            className="w-8 h-8 rounded-xl bg-[#f0f3fa] flex items-center justify-center shadow-[3px_3px_8px_#c8d0e7,-3px_-3px_8px_#ffffff] hover:shadow-[2px_2px_5px_#c8d0e7,-2px_-2px_5px_#ffffff] transition-all"
            title="Atualizar saldo"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#8a98b8] ${isLoading ? "animate-spin" : ""}`} />
          </button>
          <button
            onClick={() => disconnect()}
            className="w-8 h-8 rounded-xl bg-[#f0f3fa] flex items-center justify-center shadow-[3px_3px_8px_#c8d0e7,-3px_-3px_8px_#ffffff] hover:shadow-[2px_2px_5px_#c8d0e7,-2px_-2px_5px_#ffffff] transition-all"
            title="Desconectar carteira"
          >
            <LogOut className="w-3.5 h-3.5 text-[#8a98b8]" />
          </button>
        </div>
      </div>

      {wrongChain && (
        <div className="mb-3 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200">
          <p className="text-xs text-amber-700 font-medium">
            Troque a rede para <strong>CELO (42220)</strong> na sua carteira para ver os saldos.
          </p>
        </div>
      )}

      {/* Token balances */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { symbol: "GPBR", balance: gpbrBalance, decimals: TOKENS.GPBR.decimals },
          { symbol: "GPBRV", balance: gpbrvBalance, decimals: TOKENS.GPBRV.decimals },
        ].map(({ symbol, balance, decimals }) => (
          <div
            key={symbol}
            className="bg-[#f0f3fa] rounded-2xl p-3.5 shadow-[inset_3px_3px_8px_#d1d9e6,inset_-3px_-3px_8px_#ffffff]"
          >
            <p className="text-xs text-[#8a98b8] font-semibold uppercase tracking-wider mb-1">
              {symbol}
            </p>
            {isLoading ? (
              <div className="h-5 w-20 rounded bg-[#dde3f0] animate-pulse" />
            ) : isError || wrongChain ? (
              <p className="text-sm font-bold text-[#8a98b8]">—</p>
            ) : (
              <p className="text-lg font-bold text-[#2d5a27] leading-tight">
                {formatBalance(balance, decimals)}
              </p>
            )}
          </div>
        ))}
      </div>

      <p className="text-center text-[10px] text-[#aab4cc] mt-3">
        Rede CELO · Mainnet
      </p>
    </div>
  )
}
