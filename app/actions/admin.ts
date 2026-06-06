"use server"

import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { user as userTable, avaliacao } from "@/lib/db/schema"
import { desc, eq } from "drizzle-orm"
import { headers } from "next/headers"
import { revalidatePath } from "next/cache"

const ADMIN_EMAIL = "caue.mtomaz@gmail.com"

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
  // Remove avaliacoes do usuário, depois o usuário (sessions/accounts caem via cascade)
  await db.delete(avaliacao).where(eq(avaliacao.userId, userId))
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
