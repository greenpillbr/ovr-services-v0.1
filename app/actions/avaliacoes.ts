"use server"

import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { avaliacao } from "@/lib/db/schema"
import { and, desc, eq } from "drizzle-orm"
import { headers } from "next/headers"

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error("Unauthorized")
  return session.user.id
}

export interface SaveAvaliacaoInput {
  nomeServico: string
  descricao: string
  categoriaPrincipal: string
  scores: unknown
  assinaturaModal: unknown
  verbos: unknown
  alertaGovernanca?: string | null
  // Backend-only semantic analysis (silent, not shown to users)
  analiseSemantica?: unknown
  ambiguidadeNivel?: string | null
  requiresHumanReview?: boolean
}

export async function salvarAvaliacao(input: SaveAvaliacaoInput) {
  const userId = await getUserId()
  const id = crypto.randomUUID()
  const now = new Date()
  await db.insert(avaliacao).values({
    id,
    userId,
    nomeServico: input.nomeServico,
    descricao: input.descricao,
    categoriaPrincipal: input.categoriaPrincipal,
    scores: input.scores as never,
    assinaturaModal: input.assinaturaModal as never,
    verbos: input.verbos as never,
    alertaGovernanca: input.alertaGovernanca ?? null,
    analiseSemantica: input.analiseSemantica as never,
    ambiguidadeNivel: input.ambiguidadeNivel ?? null,
    requiresHumanReview: input.requiresHumanReview ?? false,
    createdAt: now,
    updatedAt: now,
  })
  return { id }
}

export async function getMinhasAvaliacoes() {
  const userId = await getUserId()
  return db
    .select()
    .from(avaliacao)
    .where(eq(avaliacao.userId, userId))
    .orderBy(desc(avaliacao.createdAt))
}

export async function deletarAvaliacao(id: string) {
  const userId = await getUserId()
  await db
    .delete(avaliacao)
    .where(and(eq(avaliacao.id, id), eq(avaliacao.userId, userId)))
}
