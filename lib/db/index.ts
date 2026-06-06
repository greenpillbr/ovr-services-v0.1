import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"
import * as schema from "./schema"

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  // Fail loudly instead of silently falling back to localhost:5432
  console.error(
    "[v0] DATABASE_URL is not set. The pg Pool would otherwise default to 127.0.0.1:5432 and every query would fail with ECONNREFUSED.",
  )
}

export const pool = new Pool({ connectionString })
export const db = drizzle(pool, { schema })
