import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { env } from '../env.ts'
import * as schema from './schema.ts'

/**
 * null when DATABASE_URL is not set, so the room can run without a database
 * during early development. Code that saves data must handle `db === null`.
 */
const client = env.DATABASE_URL ? postgres(env.DATABASE_URL, { prepare: false, max: 5 }) : null
export const db = client ? drizzle(client, { schema }) : null

/** Closes the pool so scripts and tests can exit. */
export async function closeDb(): Promise<void> {
  await client?.end()
}

export type Db = NonNullable<typeof db>
export { schema }
