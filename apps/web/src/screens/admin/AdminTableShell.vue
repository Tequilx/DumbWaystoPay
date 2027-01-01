<script setup lang="ts">
// Shared Figma-styled Back Office table shell (yellow header, 2px ink border, grey pagination bar).
// Owner: บอย.
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    title: string
    search?: string
    searchPlaceholder?: string
    total: number
    page: number
    perPage?: number
    loading?: boolean
    showSearch?: boolean
  }>(),
  {
    search: '',
    searchPlaceholder: 'ค้นหา...',
    perPage: 10,
    loading: false,
    showSearch: true,
  },
)

const emit = defineEmits<{
  'update:search': [value: string]
  'update:page': [page: number]
}>()

const lastPage = computed(() => Math.max(1, Math.ceil(props.total / props.perPage)))
const firstRow = computed(() => (props.total === 0 ? 0 : (props.page - 1) * props.perPage + 1))
const lastRow = computed(() => Math.min(props.page * props.perPage, props.total))

const visiblePages = computed(() => {
  const max = lastPage.value
  if (max <= 7) return Array.from({ length: max }, (_, i) => i + 1)
  const start = Math.max(1, Math.min(props.page - 2, max - 4))
  return Array.from({ length: 5 }, (_, i) => start + i)
})

function goTo(p: number) {
  const next = Math.min(Math.max(1, p), lastPage.value)
  if (next !== props.page) emit('update:page', next)
}
</script>

<template>
  <section class="flex flex-col gap-5">
    <!-- Top toolbar matching Figma 1323:2028 -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h2 class="type-desktop-h3 font-semibold text-ink">{{ title }}</h2>

      <div class="flex flex-wrap items-center gap-3">
        <div
          v-if="showSearch"
          class="flex h-11 w-64 items-center gap-2 rounded-xl border-admin-surface bg-white px-3.5 focus-within:border-deepblue"
        >
          <i class="pi pi-search text-ink/60" />
          <input
            :value="search"
            type="search"
            :placeholder="searchPlaceholder"
            class="w-full bg-transparent type-mobile-subtext text-ink outline-none placeholder:text-disabled-text"
            @input="emit('update:search', ($event.target as HTMLInputElement).value)"
          />
        </div>
        <slot name="filters" />
        <slot name="action" />
      </div>
    </div>

    <slot name="banner" />

    <!-- Main bordered table card -->
    <div class="overflow-hidden rounded-2xl border-admin-surface bg-white">
      <div class="overflow-x-auto">
        <table class="w-full border-collapse text-left">
          <thead>
            <tr
              class="border-b-[1.5px] border-ink bg-yellow type-mobile-subtext font-semibold text-ink"
            >
              <slot name="head" />
            </tr>
          </thead>
          <tbody
            class="divide-y divide-disabled-border type-mobile-subtext text-ink transition-opacity"
            :class="{ 'opacity-50': loading }"
          >
            <slot name="body" />
          </tbody>
        </table>
      </div>

      <!-- Bottom pagination bar matching Figma -->
      <div
        class="flex flex-wrap items-center justify-between gap-3 border-t-[1.5px] border-ink bg-disabled-bg/80 px-5 py-3 type-mobile-subtext text-ink"
      >
        <span>
          แสดงข้อมูล {{ firstRow }} ถึง {{ lastRow }} จากทั้งหมด
          {{ total.toLocaleString('th-TH') }} รายการ
        </span>

        <div class="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            :disabled="page <= 1 || loading"
            class="cursor-pointer rounded-xl border-admin-surface bg-surface px-3 py-1 type-mobile-caption font-semibold text-ink hover:bg-surface-hover disabled:cursor-not-allowed disabled:border-disabled-border disabled:bg-disabled-bg disabled:text-disabled-text"
            @click="goTo(page - 1)"
          >
            ย้อนกลับ
          </button>

          <button
            v-for="p in visiblePages"
            :key="p"
            type="button"
            :disabled="loading"
            class="flex size-8 cursor-pointer items-center justify-center rounded-lg border-admin-surface type-mobile-caption font-bold transition-colors"
            :class="p === page ? 'bg-yellow text-ink' : 'bg-white text-ink hover:bg-surface-hover'"
            @click="goTo(p)"
          >
            {{ p }}
          </button>

          <button
            type="button"
            :disabled="page >= lastPage || loading"
            class="cursor-pointer rounded-xl border-admin-surface bg-yellow px-3 py-1 type-mobile-caption font-semibold text-ink hover:bg-yellow-hover disabled:cursor-not-allowed disabled:border-disabled-border disabled:bg-disabled-bg disabled:text-disabled-text"
            @click="goTo(page + 1)"
          >
            ถัดไป
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
