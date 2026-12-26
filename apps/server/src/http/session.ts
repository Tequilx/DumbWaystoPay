// Back Office login session: a signed JWT in an httpOnly cookie.
import type { Context, MiddlewareHandler } from 'hono'
import { deleteCookie, setCookie } from 'hono/cookie'
import { sign, verify } from 'hono/jwt'
import { env } from '../env.ts'

export const SESSION_COOKIE = 'dwtp_admin'
const SESSION_HOURS = 8

export type AdminRole = 'admin' | 'staff'

export interface AdminSession {
  adminId: string
  email: string
  role: AdminRole
}

export async function startSession(c: Context, admin: AdminSession): Promise<void> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_HOURS * 3600
  // Drop the pre-role cookie (path /api): the browser would send it first and hide this one.
  deleteCookie(c, SESSION_COOKIE, { path: '/api' })
  const token = await sign(
    { sub: admin.adminId, email: admin.email, role: admin.role, exp },
    env.SESSION_SECRET,
  )
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'Lax',
    path: '/',
    maxAge: SESSION_HOURS * 3600,
  })
}

export function endSession(c: Context): void {
  deleteCookie(c, SESSION_COOKIE, { path: '/' })
  // Cookies from before the role change lived under /api.
  deleteCookie(c, SESSION_COOKIE, { path: '/api' })
}

/** All values of the session cookie: an old /api cookie and the new / cookie can both be sent. */
function sessionTokens(c: Context): string[] {
  const header = c.req.header('cookie') ?? ''
  return header
    .split(';')
    .map((part) => part.trim())
    .filter((part) => part.startsWith(`${SESSION_COOKIE}=`))
    .map((part) => part.slice(SESSION_COOKIE.length + 1))
}

/** The first valid session among the cookies sent, or null. */
export async function readSession(c: Context): Promise<AdminSession | null> {
  for (const token of sessionTokens(c)) {
    try {
      const payload = await verify(token, env.SESSION_SECRET, 'HS256')
      const { sub, email, role } = payload
      if (typeof sub !== 'string' || typeof email !== 'string') continue
      // Tokens from before roles existed have no role: treat as logged out.
      if (role !== 'admin' && role !== 'staff') continue
      return { adminId: sub, email, role }
    } catch {
      // expired or not ours: try the next one
    }
  }
  return null
}

/** 401 unless a staff member is logged in. Sets c.get('admin'). */
export const requireAdmin: MiddlewareHandler<{ Variables: { admin: AdminSession } }> = async (
  c,
  next,
) => {
  const admin = await readSession(c)
  if (!admin) return c.json({ error: 'unauthorized' }, 401)
  c.set('admin', admin)
  await next()
}
