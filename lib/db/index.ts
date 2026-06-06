import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"
import * as schema from "./schema"

// Limit pool size to avoid exhausting Neon's connection limit.
// idleTimeoutMillis releases idle connections back to the pool quickly,
// which is important in serverless / short-lived request environments.
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
})

export const db = drizzle(pool, { schema })
