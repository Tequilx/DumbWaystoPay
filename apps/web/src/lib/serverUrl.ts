/**
 * Base URL of the game server (REST + Colyseus).
 * - VITE_SERVER_URL set: use it (tunnel or a separate host).
 * - Dev without it: same host as the page, port 2567 (works on LAN IPs too).
 * - Production build: same origin (the server also serves the web app).
 */
export function serverUrl(): string {
  const configured = import.meta.env.VITE_SERVER_URL as string | undefined
  if (configured) return configured.replace(/\/$/, '')
  if (import.meta.env.DEV) return `${location.protocol}//${location.hostname}:2567`
  return location.origin
}
