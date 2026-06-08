"use server"

import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { user as userTable, avaliacao, llmConfig } from "@/lib/db/schema"
import { count, desc, eq } from "drizzle-orm"
import { headers } from "next/headers"
import { revalidatePath } from "next/cache"
import { ADMIN_EMAIL } from "@/lib/constants"

async function requireAdminUser() {
  const session = await auth.api.getSession({ headers: await headers() })
  const current = session?.user as { id: string; role?: string } | undefined
  if (!current || current.role !== "admin") {
    throw new Error("Unauthorized")
  }
  return current
}

export async function listarUsuarios() {
  await requireAdminUser()
  return db
    .select({
      id: userTable.id,
      name: userTable.name,
      email: userTable.email,
      organizacao: userTable.organizacao,
      role: userTable.role,
      banned: userTable.banned,
      banReason: userTable.banReason,
      createdAt: userTable.createdAt,
    })
    .from(userTable)
    .orderBy(desc(userTable.createdAt))
}

export async function definirRole(userId: string, role: "admin" | "user") {
  const current = await requireAdminUser()
  const [target] = await db
    .select()
    .from(userTable)
    .where(eq(userTable.id, userId))
    .limit(1)
  if (!target) throw new Error("Usuário não encontrado")
  // Protect the primary admin from being demoted
  if (target.email.toLowerCase() === ADMIN_EMAIL.toLowerCase() && role !== "admin") {
    throw new Error("Não é possível rebaixar o administrador principal")
  }
  if (target.id === current.id && role !== "admin") {
    throw new Error("Você não pode rebaixar a si mesmo")
  }
  await db
    .update(userTable)
    .set({ role, updatedAt: new Date() })
    .where(eq(userTable.id, userId))
  revalidatePath("/admin")
}

export async function definirBanimento(
  userId: string,
  banned: boolean,
  banReason?: string
) {
  const current = await requireAdminUser()
  const [target] = await db
    .select()
    .from(userTable)
    .where(eq(userTable.id, userId))
    .limit(1)
  if (!target) throw new Error("Usuário não encontrado")
  if (target.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
    throw new Error("Não é possível banir o administrador principal")
  }
  if (target.id === current.id) {
    throw new Error("Você não pode banir a si mesmo")
  }
  await db
    .update(userTable)
    .set({
      banned,
      banReason: banned ? banReason ?? "Banido por um administrador" : null,
      updatedAt: new Date(),
    })
    .where(eq(userTable.id, userId))
  revalidatePath("/admin")
}

export async function removerUsuario(userId: string) {
  const current = await requireAdminUser()
  const [target] = await db
    .select()
    .from(userTable)
    .where(eq(userTable.id, userId))
    .limit(1)
  if (!target) throw new Error("Usuário não encontrado")
  if (target.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
    throw new Error("Não é possível remover o administrador principal")
  }
  if (target.id === current.id) {
    throw new Error("Você não pode remover a si mesmo")
  }
  // avaliacao rows are removed automatically by the FK ON DELETE CASCADE.
  // session and account rows also cascade from better-auth's own schema.
  await db.delete(userTable).where(eq(userTable.id, userId))
  revalidatePath("/admin")
}

export async function avaliacoesDoUsuario(userId: string) {
  await requireAdminUser()
  return db
    .select()
    .from(avaliacao)
    .where(eq(avaliacao.userId, userId))
    .orderBy(desc(avaliacao.createdAt))
}

export async function contarAvaliacoes() {
  await requireAdminUser()
  const [row] = await db.select({ total: count() }).from(avaliacao)
  return row?.total ?? 0
}

// ── LLM Config ───────────────────────────────────────────────────────────────

const DEFAULT_SYSTEM_PROMPT = `Você é um especialista em análise linguística modal e em avaliação de serviços comunitários da GPBRV.

Sua tarefa é analisar a descrição de um serviço e mapear TODAS as AÇÕES e VERBOS relevantes, classificando cada um segundo a teoria da modalidade:

1. DEÔNTICO (obrigação, permissão, dever): ações que impõem, obrigam, autorizam ou permitem.
   - Forte: dever, obrigar, exigir, impor, determinar, ordenar, garantir, assegurar.
   - Fraco: poder, permitir, autorizar, facultar, deixar, consentir.

2. EPISTÊMICO (conhecimento, crença, avaliação): ações ligadas a saber, compreender, avaliar, ensinar conhecimento.
   - Forte: saber, conhecer, compreender, ensinar, capacitar, formar, demonstrar.
   - Fraco: acreditar, supor, imaginar, estimar, introduzir, apresentar, sensibilizar.

3. DINÂMICO (capacidade, ação concreta): ações de realização, produção, execução prática.
   - Forte: realizar, executar, implementar, construir, criar, produzir, oferecer, desenvolver.
   - Fraco: tentar, buscar, procurar, apoiar, auxiliar, participar, colaborar.

REGRAS IMPORTANTES:
- Extraia verbos EXPLÍCITOS (já presentes no texto) E IMPLÍCITOS (a ação descrita, mesmo que escrita como substantivo).
- Sempre converta para o infinitivo, em minúsculas.
- Não repita verbos.
- Mapeie o máximo de ações relevantes possível (idealmente 4 a {NUM_VERBOS} verbos).
- Classifique o tipo e a força conforme o SENTIDO da ação no contexto do serviço.`

export async function getLlmConfig() {
  await requireAdminUser()
  const [row] = await db
    .select()
    .from(llmConfig)
    .where(eq(llmConfig.id, "default"))
    .limit(1)
  return row ?? {
    id: "default",
    systemPrompt: DEFAULT_SYSTEM_PROMPT,
    numVerbos: 12,
    updatedAt: new Date(),
    updatedBy: null,
    docCanonica: null,
    docCanonicaUpdatedAt: null,
  }
}

export async function saveDocCanonica(doc: string | null) {
  const current = await requireAdminUser()

  const trimmed = doc?.trim() ?? null
  if (trimmed && trimmed.length < 10) {
    throw new Error("A documentação deve ter ao menos 10 caracteres.")
  }

  const existing = await db
    .select({ id: llmConfig.id })
    .from(llmConfig)
    .where(eq(llmConfig.id, "default"))
    .limit(1)

  const now = new Date()

  if (existing.length > 0) {
    await db
      .update(llmConfig)
      .set({ docCanonica: trimmed, docCanonicaUpdatedAt: now, updatedBy: current.id })
      .where(eq(llmConfig.id, "default"))
  } else {
    // Row doesn't exist yet — create with defaults for the other fields
    await db.insert(llmConfig).values({
      id: "default",
      systemPrompt: DEFAULT_SYSTEM_PROMPT,
      numVerbos: 12,
      updatedAt: now,
      updatedBy: current.id,
      docCanonica: trimmed,
      docCanonicaUpdatedAt: now,
    })
  }
  revalidatePath("/admin")
}

export async function saveLlmConfig(systemPrompt: string, numVerbos: number) {
  const current = await requireAdminUser()

  if (!systemPrompt || systemPrompt.trim().length < 20) {
    throw new Error("O prompt deve ter ao menos 20 caracteres.")
  }
  if (!Number.isInteger(numVerbos) || numVerbos < 1 || numVerbos > 50) {
    throw new Error("Número de verbos deve ser um inteiro entre 1 e 50.")
  }

  const existing = await db
    .select({ id: llmConfig.id })
    .from(llmConfig)
    .where(eq(llmConfig.id, "default"))
    .limit(1)

  if (existing.length > 0) {
    await db
      .update(llmConfig)
      .set({ systemPrompt: systemPrompt.trim(), numVerbos, updatedAt: new Date(), updatedBy: current.id })
      .where(eq(llmConfig.id, "default"))
  } else {
    await db.insert(llmConfig).values({
      id: "default",
      systemPrompt: systemPrompt.trim(),
      numVerbos,
      updatedAt: new Date(),
      updatedBy: current.id,
    })
  }
  revalidatePath("/admin")
}

// Fetch all evaluations across all users for the admin corpus view.
// Joins with user to show who submitted each one.
export async function listarTodasAvaliacoes() {
  await requireAdminUser()
  const rows = await db
    .select({
      id: avaliacao.id,
      userId: avaliacao.userId,
      nomeServico: avaliacao.nomeServico,
      descricao: avaliacao.descricao,
      categoriaPrincipal: avaliacao.categoriaPrincipal,
      alertaGovernanca: avaliacao.alertaGovernanca,
      scores: avaliacao.scores,
      assinaturaModal: avaliacao.assinaturaModal,
      verbos: avaliacao.verbos,
      createdAt: avaliacao.createdAt,
      userName: userTable.name,
      userEmail: userTable.email,
    })
    .from(avaliacao)
    .leftJoin(userTable, eq(avaliacao.userId, userTable.id))
    .orderBy(desc(avaliacao.createdAt))
  return rows
}

// Flag a single evaluation for human review from the admin panel
export async function marcarParaRevisao(avaliacaoId: string) {
  await requireAdminUser()
  await db
    .update(avaliacao)
    .set({ requiresHumanReview: true, ambiguidadeNivel: "high" })
    .where(eq(avaliacao.id, avaliacaoId))
  revalidatePath("/admin")
}

// Fetch evaluations flagged for human review due to semantic ambiguity
export async function listarAvaliacoesParaRevisao() {
  await requireAdminUser()
  const rows = await db
    .select({
      id: avaliacao.id,
      userId: avaliacao.userId,
      nomeServico: avaliacao.nomeServico,
      descricao: avaliacao.descricao,
      categoriaPrincipal: avaliacao.categoriaPrincipal,
      alertaGovernanca: avaliacao.alertaGovernanca,
      scores: avaliacao.scores,
      assinaturaModal: avaliacao.assinaturaModal,
      verbos: avaliacao.verbos,
      ambiguidadeNivel: avaliacao.ambiguidadeNivel,
      analiseSemantica: avaliacao.analiseSemantica,
      createdAt: avaliacao.createdAt,
      userName: userTable.name,
      userEmail: userTable.email,
    })
    .from(avaliacao)
    .leftJoin(userTable, eq(avaliacao.userId, userTable.id))
    .where(eq(avaliacao.requiresHumanReview, true))
    .orderBy(desc(avaliacao.ambiguidadeNivel), desc(avaliacao.createdAt))
  return rows
}
