import { createConfig, http } from "wagmi"
import { injected } from "@wagmi/connectors/injected"
import { walletConnect } from "@wagmi/connectors/walletConnect"
import { coinbaseWallet } from "@wagmi/connectors/coinbaseWallet"
import { defineChain } from "viem"

// CELO Mainnet — chain id 42220
export const celo = defineChain({
  id: 42220,
  name: "Celo",
  nativeCurrency: { name: "CELO", symbol: "CELO", decimals: 18 },
  rpcUrls: {
    default: { http: ["https://forno.celo.org"] },
    public: { http: ["https://forno.celo.org"] },
  },
  blockExplorers: {
    default: { name: "Celoscan", url: "https://celoscan.io" },
  },
})

// ERC-20 token addresses on CELO
export const TOKENS = {
  GPBR: {
    address: "0xd832B2F117db51021Ad0387c17182796DBEB69df" as `0x${string}`,
    symbol: "GPBR",
    decimals: 18,
  },
  GPBRV: {
    address: "0x6EC3D6e693526108990C6d5cbD2195e051321D32" as `0x${string}`,
    symbol: "GPBRV",
    decimals: 18,
  },
} as const

// Minimal ERC-20 ABI — only balanceOf and decimals needed
export const ERC20_ABI = [
  {
    name: "balanceOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "decimals",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint8" }],
  },
  {
    name: "symbol",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "string" }],
  },
] as const

// WalletConnect project ID — public test ID; replace with your own at cloud.walletconnect.com
const WC_PROJECT_ID = process.env.NEXT_PUBLIC_WC_PROJECT_ID ?? "9be0393e7dc5e15ac1e7a4a3e3b27fba"

export const wagmiConfig = createConfig({
  chains: [celo],
  connectors: [
    injected({ target: "metaMask" }),
    injected(),
    coinbaseWallet({ appName: "OVR Services" }),
    walletConnect({ projectId: WC_PROJECT_ID }),
  ],
  transports: {
    [celo.id]: http("https://forno.celo.org"),
  },
  ssr: true,
})
