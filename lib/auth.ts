import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { siwe } from "better-auth/plugins"
import { generateSiweNonce } from "viem/siwe"
import { createPublicClient, http } from "viem"
import { celo } from "viem/chains"
import { db } from "@/lib/db"
import * as schema from "@/lib/db/schema"
import { ADMIN_EMAIL } from "@/lib/constants"

// Read-only client used to verify SIWE signatures against CELO.
const celoPublicClient = createPublicClient({
  chain: celo,
  transport: http("https://forno.celo.org"),
})

function getBaseURL() {
  if (process.env.BETTER_AUTH_URL) return process.env.BETTER_AUTH_URL
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL)
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`
  return process.env.V0_RUNTIME_URL ?? "http://localhost:3000"
}

function getTrustedOrigins() {
  const origins = new Set<string>()
  if (process.env.V0_RUNTIME_URL) origins.add(process.env.V0_RUNTIME_URL)
  if (process.env.VERCEL_URL) origins.add(`https://${process.env.VERCEL_URL}`)
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL)
    origins.add(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`)
  if (process.env.BETTER_AUTH_URL) origins.add(process.env.BETTER_AUTH_URL)
  origins.add("http://localhost:3000")
  return Array.from(origins)
}

// SIWE messages embed the domain (host without protocol). It must match the
// host the browser signs from, so derive it from the resolved base URL.
function getDomain() {
  try {
    return new URL(getBaseURL()).host
  } catch {
    return "localhost:3000"
  }
}

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
      walletAddress: schema.walletAddress,
    },
  }),
  baseURL: getBaseURL(),
  trustedOrigins: getTrustedOrigins(),
  secret: process.env.BETTER_AUTH_SECRET,
  emailAndPassword: {
    enabled: true,
  },
  user: {
    additionalFields: {
      organizacao: {
        type: "string",
        required: false,
        input: true,
      },
      role: {
        type: "string",
        required: false,
        input: false,
      },
      banned: {
        type: "boolean",
        required: false,
        input: false,
      },
      banReason: {
        type: "string",
        required: false,
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (userData) => {
          const isAdmin =
            userData.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()
          return {
            data: {
              ...userData,
              role: isAdmin ? "admin" : "user",
            },
          }
        },
      },
    },
  },
  plugins: [
    siwe({
      domain: getDomain(),
      // Allow wallet-only sign-in without requiring an email.
      anonymous: true,
      getNonce: async () => generateSiweNonce(),
      verifyMessage: async ({ message, signature, address }) => {
        try {
          return await celoPublicClient.verifySiweMessage({
            message,
            signature: signature as `0x${string}`,
            address: address as `0x${string}`,
          })
        } catch (err) {
          console.log("[v0] SIWE verifyMessage failed:", err)
          return false
        }
      },
    }),
  ],
  // In development the app runs over HTTP (no TLS), so cookies must use
  // sameSite:"lax" without the secure flag — otherwise browsers silently
  // drop them and every session check returns unauthenticated.
  // On Vercel preview/production the app is always HTTPS so the default
  // better-auth cookie attributes (sameSite:"lax", secure:true) apply.
  ...(process.env.NODE_ENV === "development"
    ? {
        advanced: {
          defaultCookieAttributes: {
            sameSite: "lax" as const,
            secure: false,
          },
        },
      }
    : {}),
})
