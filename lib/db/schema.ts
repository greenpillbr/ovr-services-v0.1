import { pgTable, text, timestamp, boolean, jsonb, integer } from "drizzle-orm/pg-core"

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("emailVerified")
    .$defaultFn(() => false)
    .notNull(),
  image: text("image"),
  organizacao: text("organizacao"),
  role: text("role").default("user").notNull(),
  banned: boolean("banned").default(false).notNull(),
  banReason: text("banReason"),
  createdAt: timestamp("createdAt")
    .$defaultFn(() => new Date())
    .notNull(),
  updatedAt: timestamp("updatedAt")
    .$defaultFn(() => new Date())
    .notNull(),
})

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expiresAt").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("createdAt").notNull(),
  updatedAt: timestamp("updatedAt").notNull(),
  ipAddress: text("ipAddress"),
  userAgent: text("userAgent"),
  userId: text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
})

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("accountId").notNull(),
  providerId: text("providerId").notNull(),
  userId: text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("accessToken"),
  refreshToken: text("refreshToken"),
  idToken: text("idToken"),
  accessTokenExpiresAt: timestamp("accessTokenExpiresAt"),
  refreshTokenExpiresAt: timestamp("refreshTokenExpiresAt"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("createdAt").notNull(),
  updatedAt: timestamp("updatedAt").notNull(),
})

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  createdAt: timestamp("createdAt").$defaultFn(() => new Date()),
  updatedAt: timestamp("updatedAt").$defaultFn(() => new Date()),
})

// SIWE (Sign-In With Ethereum) wallet addresses linked to users
export const walletAddress = pgTable("walletAddress", {
  id: text("id").primaryKey(),
  userId: text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  address: text("address").notNull(),
  chainId: integer("chainId").notNull(),
  isPrimary: boolean("isPrimary").default(false),
  createdAt: timestamp("createdAt").notNull(),
})

// Singleton row (id = 'default') storing editable LLM parameters for the admin panel.
export const llmConfig = pgTable("llmConfig", {
  id: text("id").primaryKey().default("default"),
  systemPrompt: text("systemPrompt").notNull(),
  numVerbos: integer("numVerbos").notNull().default(12),
  updatedAt: timestamp("updatedAt")
    .$defaultFn(() => new Date())
    .notNull(),
  updatedBy: text("updatedBy"),
  // Canonical documentation injected into every LLM call
  docCanonica: text("docCanonica"),
  docCanonicaUpdatedAt: timestamp("docCanonicaUpdatedAt"),
})

export const avaliacao = pgTable("avaliacao", {
  id: text("id").primaryKey(),
  userId: text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  nomeServico: text("nomeServico").notNull(),
  descricao: text("descricao").notNull(),
  categoriaPrincipal: text("categoriaPrincipal").notNull(),
  scores: jsonb("scores"),
  assinaturaModal: jsonb("assinaturaModal"),
  verbos: jsonb("verbos"),
  alertaGovernanca: text("alertaGovernanca"),
  // Semantic analysis (backend only, invisible to users)
  analiseSemantica: jsonb("analiseSemantica"),
  ambiguidadeNivel: text("ambiguidadeNivel"), // 'low' | 'medium' | 'high'
  requiresHumanReview: boolean("requiresHumanReview").default(false),
  createdAt: timestamp("createdAt")
    .$defaultFn(() => new Date())
    .notNull(),
  updatedAt: timestamp("updatedAt")
    .$defaultFn(() => new Date())
    .notNull(),
})
