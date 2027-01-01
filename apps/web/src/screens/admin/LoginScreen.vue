<script setup lang="ts">
// /login: Back Office and /docs/api sign-in (Figma 1171:5819).
// After login go to ?next= (same-site paths only). Owner: บอย.
import { useRoute } from 'vue-router'
import logoLogin from '@/assets/images/logo-backoffice-login.png'
import AdminLogin from './AdminLogin.vue'

const route = useRoute()

function safeNext(): string {
  const next = typeof route.query.next === 'string' ? route.query.next : ''
  // Only paths on this site ("/admin", "/docs/api"): not "//evil.com", "/\\evil.com" or "https://...".
  if (!next.startsWith('/')) return '/admin'
  const url = new URL(next, location.origin)
  return url.origin === location.origin ? url.pathname + url.search + url.hash : '/admin'
}

function done() {
  // Full page load so server pages such as /docs/api see the new cookie.
  location.assign(safeNext())
}
</script>

<template>
  <main
    class="flex min-h-screen flex-col items-center justify-center gap-6 bg-bg p-6 font-body text-ink"
  >
    <!-- Official Back Office logo (Figma 1171:5819) -->
    <img
      :src="logoLogin"
      alt="Dumb Ways to Pay — ระบบจัดการหลังบ้าน"
      draggable="false"
      class="h-auto w-72 select-none"
    />

    <AdminLogin @logged-in="done" />
  </main>
</template>
