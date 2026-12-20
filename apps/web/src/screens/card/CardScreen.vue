<script setup lang="ts">
// Owner: บอย. Placeholder: download page for the monster card, /card/:token.
import { useRoute } from 'vue-router'
const route = useRoute()
</script>

<template>
  <main class="p-6">
    <h1 class="font-logo text-4xl">การ์ดมอนสเตอร์</h1>
    <p>token: {{ route.params.token }}</p>
  </main>
</template>
