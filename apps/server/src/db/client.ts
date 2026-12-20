import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { env } from '../env.ts'
import * as schema from './schema.ts'

/**
 * null when DATABASE_URL is not set, so the room can run without a database
 * during early development. Code that saves data must handle `db === null`.
 */
export const db = env.DATABASE_URL
  ? drizzle(postgres(env.DATABASE_URL, { prepare: false, max: 5 }), { schema })
  : null

export type Db = NonNullable<typeof db>
export { schema }
