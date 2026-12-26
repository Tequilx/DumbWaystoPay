<script setup lang="ts">
// /login: Back Office and /docs/api sign-in. After login go to ?next= (same-site paths only).
import { useRoute } from 'vue-router'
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
  <main class="min-h-screen bg-bg p-6 font-body text-ink md:p-10">
    <h1 class="text-center font-logo text-4xl md:text-5xl">Back Office</h1>
    <AdminLogin @logged-in="done" />
  </main>
</template>
