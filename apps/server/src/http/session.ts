// Back Office login session: a signed JWT in an httpOnly cookie.
import type { Context, MiddlewareHandler } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { sign, verify } from 'hono/jwt'
import { env } from '../env.ts'

export const SESSION_COOKIE = 'dwtp_admin'
const SESSION_HOURS = 8

export interface AdminSession {
  adminId: string
  email: string
}

export async function startSession(c: Context, admin: AdminSession): Promise<void> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_HOURS * 3600
  const token = await sign({ sub: admin.adminId, email: admin.email, exp }, env.SESSION_SECRET)
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'Lax',
    path: '/api',
    maxAge: SESSION_HOURS * 3600,
  })
}

export function endSession(c: Context): void {
  deleteCookie(c, SESSION_COOKIE, { path: '/api' })
}

export async function readSession(c: Context): Promise<AdminSession | null> {
  const token = getCookie(c, SESSION_COOKIE)
  if (!token) return null
  try {
    const payload = await verify(token, env.SESSION_SECRET, 'HS256')
    if (typeof payload.sub !== 'string' || typeof payload.email !== 'string') return null
    return { adminId: payload.sub, email: payload.email }
  } catch {
    return null
  }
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
