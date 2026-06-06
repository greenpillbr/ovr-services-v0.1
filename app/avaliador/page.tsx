"use client"

import dynamic from "next/dynamic"

// authClient.useSession() calls React hooks that crash during SSR.
// The entire page content is loaded client-only via ssr:false.
const AvaliadorContent = dynamic(
  () => import("@/components/avaliador-content").then((m) => m.AvaliadorContent),
  {
    ssr: false,
    loading: () => (
      <main className="min-h-screen bg-[#f0f3fa] flex items-center justify-center">
        <div className="text-[#2d5a27] text-lg">Carregando...</div>
      </main>
    ),
  }
)

export default function AvaliadorPage() {
  return <AvaliadorContent />
}
