// pnpm --filter @dwtp/server admin:create <email> <password>
// Creates a Back Office account, or resets the password if the email already exists.
import { hashPassword } from '../auth/password.ts'
import { db } from './client.ts'
import { admins } from './schema.ts'

const [email, password] = process.argv.slice(2)
if (!email || !password) {
  console.error('usage: pnpm --filter @dwtp/server admin:create <email> <password>')
  process.exit(1)
}
if (password.length < 8) {
  console.error('[admin] password must be at least 8 characters')
  process.exit(1)
}
if (!db) {
  console.error('[admin] DATABASE_URL is empty in apps/server/.env')
  process.exit(1)
}

const passwordHash = await hashPassword(password)
await db
  .insert(admins)
  .values({ email: email.toLowerCase(), passwordHash })
  .onConflictDoUpdate({ target: admins.email, set: { passwordHash, updatedAt: new Date() } })
console.log(`[admin] ${email.toLowerCase()} is ready`)
process.exit(0)
