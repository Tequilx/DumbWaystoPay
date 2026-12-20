<script setup lang="ts">
// Owner: บอย. Gallery of components/ui in every state.
const colors = [
  'primary',
  'bg',
  'ink',
  'deepblue',
  'orange',
  'yellow',
  'pink',
  'green',
  'disabled-bg',
] as const
</script>

<template>
  <main class="p-10">
    <h1 class="font-logo text-5xl">Design System</h1>
    <div class="mt-6 flex flex-wrap gap-4">
      <div v-for="c in colors" :key="c" class="flex flex-col items-center gap-2">
        <div
          class="size-20 rounded-xl border-4 border-ink shadow-cartoon"
          :style="{ background: `var(--color-${c})` }"
        />
        <code>{{ c }}</code>
      </div>
    </div>
  </main>
</template>
