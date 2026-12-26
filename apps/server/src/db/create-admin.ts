// pnpm --filter @dwtp/server admin:create <email> <password> [admin|staff]
// Creates a Back Office account, or resets the password (and role) if the email exists.
// admin (default) can also open /docs/api; staff can use the Back Office only.
import { hashPassword } from '../auth/password.ts'
import { db } from './client.ts'
import { admins } from './schema.ts'

const [email, password, role = 'admin'] = process.argv.slice(2)
if (!email || !password || (role !== 'admin' && role !== 'staff')) {
  console.error('usage: pnpm --filter @dwtp/server admin:create <email> <password> [admin|staff]')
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
  .values({ email: email.toLowerCase(), passwordHash, role })
  .onConflictDoUpdate({ target: admins.email, set: { passwordHash, role, updatedAt: new Date() } })
console.log(`[admin] ${email.toLowerCase()} (${role}) is ready`)
process.exit(0)
