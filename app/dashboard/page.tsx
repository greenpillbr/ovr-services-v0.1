"use client"

import dynamic from "next/dynamic"

// The entire dashboard content uses authClient.useSession() which calls React
// hooks (useRef, useSyncExternalStore) that crash during Next.js SSR.
// Loading with ssr:false ensures it only renders in the browser.
const DashboardContent = dynamic(
  () => import("@/components/dashboard-content").then((m) => m.DashboardContent),
  {
    ssr: false,
    loading: () => (
      <main className="min-h-screen bg-[#f0f3fa] flex items-center justify-center">
        <div className="text-[#2d5a27] text-lg">Carregando...</div>
      </main>
    ),
  }
)

export default function DashboardPage() {
  return <DashboardContent />
}
