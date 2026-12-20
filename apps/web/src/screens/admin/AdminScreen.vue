<script setup lang="ts">
// Owner: บอย (UI) + Kaiwhan (API). Placeholder from the base setup (docs/screens/backoffice.md).
// Back Office uses REST through lib/api.ts only.
import { ref } from 'vue'
import { api } from '@/lib/api.ts'

const status = ref('')
async function reset() {
  status.value = JSON.stringify(await api.resetStage().catch((e: Error) => ({ error: e.message })))
}
</script>

<template>
  <main class="p-10">
    <h1 class="font-logo text-5xl">Back Office</h1>
    <button class="mt-6 rounded-xl border-4 border-ink bg-orange p-3 shadow-cartoon" @click="reset">
      รีเซ็ตเกม (ทดสอบ API)
    </button>
    <p class="mt-4">{{ status }}</p>
  </main>
</template>
