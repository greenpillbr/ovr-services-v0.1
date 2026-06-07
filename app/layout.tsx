import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { AppProvider } from '@/lib/context'
import { Web3Provider } from '@/components/web3-provider'
import './globals.css'

const _geist = Geist({ subsets: ["latin"] });
const _geistMono = Geist_Mono({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: 'Avaliador de Serviços GPBRV',
  description: 'Sistema de avaliação de propostas de serviços comunitários baseado em análise modal',
  generator: 'v0.app',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="pt-BR" className="bg-[#f0f3fa]">
      <body className="font-sans antialiased min-h-screen bg-[#f0f3fa]">
        <Web3Provider>
          <AppProvider>
            {children}
          </AppProvider>
        </Web3Provider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
