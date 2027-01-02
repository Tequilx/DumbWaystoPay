<script setup lang="ts">
// Owner: บอย. Live gallery of Design Tokens, Figma SVG Icons, and components/ui in every state.
// Reference: Figma "DesignSystem-Component" (1635:1758).
import { ref } from 'vue'
import {
  UI_ICON_NAMES,
  UiBadge,
  UiButton,
  UiCard,
  UiIcon,
  UiIconButton,
  UiProgressBar,
  type UiIconName,
} from '@/components/ui'

const copied = ref('')
function copy(text: string, label?: string) {
  navigator.clipboard?.writeText(text).catch(() => undefined)
  copied.value = label ?? text
  setTimeout(() => {
    if (copied.value === (label ?? text)) copied.value = ''
  }, 1800)
}

const colorGroups = [
  {
    title: 'Brand & Surface',
    items: [
      { label: 'Primary', token: 'primary', hex: '#5AD3E3' },
      { label: 'Secondary / Bg', token: 'bg', hex: '#FFFDF6' },
      { label: 'Surface', token: 'surface', hex: '#FFFDF6' },
      { label: 'Ink / Border', token: 'ink', hex: '#323232' },
    ],
  },
  {
    title: 'Palette & Status',
    items: [
      { label: 'Accent-Yellow', token: 'yellow', hex: '#FFC94B' },
      { label: 'Accent-Orange / Warning', token: 'orange', hex: '#F98B3E' },
      { label: 'Accent-DeepBlue', token: 'deepblue', hex: '#2B26FF' },
      { label: 'Accent-Pink', token: 'pink', hex: '#FF6FAD' },
      { label: 'Accent-Green / Success', token: 'green', hex: '#43D04B' },
    ],
  },
  {
    title: 'Interactive States (Hover / Pressed / Disabled)',
    items: [
      { label: 'Primary Hover', token: 'primary-hover', hex: '#36C4D6' },
      { label: 'Primary Pressed', token: 'primary-pressed', hex: '#10B4CA' },
      { label: 'Yellow Hover', token: 'yellow-hover', hex: '#F3B930' },
      { label: 'Yellow Pressed', token: 'yellow-pressed', hex: '#E0A315' },
      { label: 'Orange Hover', token: 'orange-hover', hex: '#EC7829' },
      { label: 'Orange Pressed', token: 'orange-pressed', hex: '#DC6613' },
      { label: 'DeepBlue Hover', token: 'deepblue-hover', hex: '#1F1AE0' },
      { label: 'DeepBlue Pressed', token: 'deepblue-pressed', hex: '#1511B8' },
      { label: 'Surface Hover', token: 'surface-hover', hex: '#EEEEEE' },
      { label: 'Surface Pressed', token: 'surface-pressed', hex: '#E4E4E4' },
      { label: 'Disabled Bg', token: 'disabled-bg', hex: '#E4E4E4' },
      { label: 'Disabled Text', token: 'disabled-text', hex: '#A8A8A8' },
      { label: 'Disabled Border', token: 'disabled-border', hex: '#D0D0D0' },
    ],
  },
] as const

type TypeTab = 'mobile' | 'ipad' | 'desktop'
const typeTab = ref<TypeTab>('mobile')

const typographyScales: Record<
  TypeTab,
  { name: string; cls: string; spec: string; sample: string }[]
> = {
  mobile: [
    { name: 'Hero', cls: 'type-mobile-hero', spec: '40px Bold', sample: 'เริ่มโหวตที่คุ้มที่สุด!' },
    { name: 'Heading 1', cls: 'type-mobile-h1', spec: '30px SemiBold', sample: 'ตั้งชื่อผู้โหวต' },
    { name: 'Heading 2', cls: 'type-mobile-h2', spec: '26px Medium', sample: 'เลือก 2 ข้อที่ต้องการ' },
    { name: 'Heading 3', cls: 'type-mobile-h3', spec: '24px Regular', sample: 'รอบที่ 2/5' },
    {
      name: 'Body',
      cls: 'type-mobile-body',
      spec: '16px Regular',
      sample: 'คุณสนใจลงทุนเพื่อผลกำไร 300% หรือไม่?',
    },
    {
      name: 'Subtext',
      cls: 'type-mobile-subtext',
      spec: '14px Regular',
      sample: 'ปัดขวาเพื่อยืนยันคำตอบของคุณ',
    },
    {
      name: 'Caption',
      cls: 'type-mobile-caption',
      spec: '12px Medium',
      sample: 'ส่งอิโมจิได้ทุก 1 วินาที',
    },
    { name: 'Button-lg', cls: 'type-mobile-btn-lg', spec: '20px SemiBold', sample: 'เริ่มโหวต' },
    { name: 'Button-md', cls: 'type-mobile-btn-md', spec: '16px SemiBold', sample: 'ยืนยัน' },
  ],
  ipad: [
    { name: 'Hero', cls: 'type-ipad-hero', spec: '48px Bold', sample: 'เริ่มเล่นเกมที่คุ้มที่สุด!' },
    { name: 'Heading 1', cls: 'type-ipad-h1', spec: '40px SemiBold', sample: 'เลือกของที่อยากได้' },
    { name: 'Heading 2', cls: 'type-ipad-h2', spec: '32px SemiBold', sample: 'สรุปผลการทำธุรกรรม' },
    {
      name: 'Heading 3',
      cls: 'type-ipad-h3',
      spec: '30px SemiBold',
      sample: 'คุณสนใจลงทุนเพื่อผลกำไร 300%?',
    },
    { name: 'Body', cls: 'type-ipad-body', spec: '26px Medium', sample: 'ประวัติการทำธุรกรรมในรอบนี้' },
    {
      name: 'Subtext',
      cls: 'type-ipad-subtext',
      spec: '18px Regular',
      sample: '+ ค่าความต้องการ 10%',
    },
    { name: 'Caption', cls: 'type-ipad-caption', spec: '14px Regular', sample: 'ข้อความ · ตอนนี้' },
    { name: 'Button-lg', cls: 'type-ipad-btn-lg', spec: '38px SemiBold', sample: 'เริ่มเล่น' },
    { name: 'Button-md', cls: 'type-ipad-btn-md', spec: '22px SemiBold', sample: 'ไม่เป็นไร' },
  ],
  desktop: [
    { name: 'Hero', cls: 'type-desktop-hero', spec: '90px SemiBold', sample: '50% ที่สุด' },
    { name: 'Heading 1', cls: 'type-desktop-h1', spec: '56px Bold', sample: '8,000 บาท' },
    { name: 'Heading 2', cls: 'type-desktop-h2', spec: '48px Regular', sample: 'รอบที่ 1/5' },
    {
      name: 'Heading 3',
      cls: 'type-desktop-h3',
      spec: '36px Regular',
      sample: 'แชทสดผู้ชมที่กำลังโหวต',
    },
    { name: 'Body', cls: 'type-desktop-body', spec: '24px Regular', sample: 'ผู้ชมกำลังโหวต 3/12 คน' },
    {
      name: 'Subtext',
      cls: 'type-desktop-subtext',
      spec: '20px Regular',
      sample: 'รอบ 3 : -2,000 บาท',
    },
    {
      name: 'Caption',
      cls: 'type-desktop-caption',
      spec: '18px Medium',
      sample: 'กำลังมีคนโหวตอยู่...',
    },
  ],
}

const borders = [
  {
    device: 'iPad',
    btn: 'border-ipad (3px)',
    media: 'border-ipad-media (4px)',
    cls: 'border-ipad',
  },
  {
    device: 'Mobile',
    btn: 'border-mobile (2px)',
    media: 'border-mobile-media (3px)',
    cls: 'border-mobile',
  },
  { device: 'TV', btn: 'border-tv (4px)', media: 'border-tv (4px)', cls: 'border-tv' },
  {
    device: 'BackOffice',
    btn: 'border-admin (2px)',
    media: 'border-admin (2px)',
    cls: 'border-admin',
  },
] as const

const iconLabels: Record<UiIconName, string> = {
  cancel: 'Cancel (✕)',
  ok: 'Ok (✓)',
  home: 'Home',
  dice: 'Dice / Roll',
  download: 'Download',
  call: 'Call',
  emoji: 'Emoji Chat',
  'emoji-active': 'Emoji Chat (Active)',
  message: 'Message',
  'phone-ring': 'Incoming Call',
}

const scriptClose = '</' + 'script>'

const snippets = {
  buttons: `<script setup lang="ts">
import { UiButton, UiIcon } from '@/components/ui'
${scriptClose}

<template>
  <UiButton variant="yellow" device="ipad" size="ipad-md">เริ่มเล่น</UiButton>
  <UiButton variant="primary" device="ipad" size="ipad-md">ยืนยัน</UiButton>
  <UiButton variant="surface" device="mobile" size="md">
    <UiIcon name="dice" size="sm" />
    สุ่มรับการ์ดไอเทม
  </UiButton>
</template>`,
  card: `<script setup lang="ts">
import { UiBadge, UiButton, UiCard, UiIcon } from '@/components/ui'
${scriptClose}

<template>
  <UiCard accent="orange" device="ipad" elevation="card">
    <div class="flex items-center justify-between text-sm text-disabled-text">
      <span class="inline-flex items-center gap-1.5">
        <UiIcon name="message" size="sm" /> ข้อความ
      </span>
      <span>ตอนนี้</span>
    </div>
    <p class="mt-2 type-ipad-h3">คุณสนใจลงทุนเพื่อผลกำไร 300% หรือไม่?</p>
    <UiBadge class="mt-3" variant="yellow">+ ค่าความต้องการ 10%</UiBadge>
    <div class="mt-5 flex gap-3">
      <UiButton variant="surface" device="ipad" size="ipad-md" block>ไม่เป็นไร</UiButton>
      <UiButton variant="primary" device="ipad" size="ipad-md" block>ยืนยัน</UiButton>
    </div>
  </UiCard>
</template>`,
  progress: `<script setup lang="ts">
import { UiBadge, UiCard, UiProgressBar } from '@/components/ui'
${scriptClose}

<template>
  <UiCard accent="yellow" device="mobile" elevation="cartoon">
    <div class="flex items-center justify-between">
      <span class="type-mobile-h3 font-semibold">ค่าความต้องการ</span>
      <span class="type-mobile-h2 font-bold">60%</span>
    </div>
    <UiProgressBar class="mt-3" :value="60" color="orange" size="lg" />
    <UiBadge class="mt-4" variant="surface">ผู้ชมกำลังโหวต 3/12 คน</UiBadge>
  </UiCard>
</template>`,
}

const needDemo = ref(60)
</script>

<template>
  <main class="mx-auto flex max-w-6xl flex-col gap-12 p-6 md:p-10">
    <!-- Toast -->
    <div
      v-if="copied"
      class="fixed right-6 bottom-6 z-50 rounded-pill border-2 border-ink bg-green px-5 py-2 type-mobile-subtext font-semibold shadow-cartoon"
    >
      คัดลอกแล้ว: {{ copied }}
    </div>

    <!-- Header -->
    <header class="flex flex-wrap items-center justify-between gap-4 border-b-4 border-ink pb-6">
      <div>
        <h1 class="font-logo text-5xl">Design System</h1>
        <p class="mt-1 type-mobile-body text-disabled-text">
          Tokens, Figma SVG Icons &amp; Base UI Components — อ้างอิง Figma
          <code>DesignSystem-Component</code> (1635:1758)
        </p>
      </div>
      <UiBadge variant="yellow">คลิกที่ token หรือปุ่ม Copy เพื่อนำไปใช้ได้เลย</UiBadge>
    </header>

    <!-- 1. Colors -->
    <section class="flex flex-col gap-6">
      <h2 class="font-logo text-3xl">
        1. Colors
        <span class="font-body text-base text-disabled-text">(คลิกเพื่อคัดลอก Tailwind class)</span>
      </h2>
      <div v-for="group in colorGroups" :key="group.title" class="flex flex-col gap-3">
        <h3 class="type-mobile-h3 font-semibold">{{ group.title }}</h3>
        <div class="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
          <button
            v-for="c in group.items"
            :key="c.token"
            type="button"
            class="flex cursor-pointer flex-col items-start gap-2 rounded-2xl border-2 border-ink bg-white p-3 text-left transition-transform hover:-translate-y-0.5"
            @click="copy(`bg-${c.token}`)"
          >
            <div
              class="h-14 w-full rounded-xl border-2 border-ink"
              :style="{ background: `var(--color-${c.token})` }"
            />
            <span class="type-mobile-subtext font-semibold">{{ c.label }}</span>
            <code class="text-xs text-disabled-text">bg-{{ c.token }} · {{ c.hex }}</code>
          </button>
        </div>
      </div>
    </section>

    <!-- 2. Typography -->
    <section class="flex flex-col gap-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="font-logo text-3xl">
          2. Typography
          <span class="font-body text-base text-disabled-text">(Font: Mali / Logo: Fredoka)</span>
        </h2>
        <div class="flex gap-2">
          <UiButton
            v-for="tab in ['mobile', 'ipad', 'desktop'] as const"
            :key="tab"
            :variant="typeTab === tab ? 'primary' : 'surface'"
            size="sm"
            @click="typeTab = tab"
          >
            {{ tab.toUpperCase() }}
          </UiButton>
        </div>
      </div>

      <UiCard device="admin" elevation="cartoon">
        <div class="divide-y-2 divide-disabled-border">
          <div
            v-for="row in typographyScales[typeTab]"
            :key="row.cls"
            class="flex flex-col gap-2 py-4 first:pt-0 last:pb-0 md:flex-row md:items-center md:justify-between"
          >
            <div class="flex shrink-0 items-center gap-3 md:w-72">
              <button
                type="button"
                class="cursor-pointer rounded-lg border-2 border-ink bg-bg px-2.5 py-1 text-xs hover:bg-surface-hover"
                @click="copy(row.cls)"
              >
                .{{ row.cls }}
              </button>
              <span class="text-xs text-disabled-text">{{ row.spec }}</span>
            </div>
            <p :class="row.cls" class="flex-1 py-1 break-words">{{ row.sample }}</p>
          </div>
        </div>
      </UiCard>
    </section>

    <!-- 3. Borders & Shadows -->
    <section class="grid gap-8 md:grid-cols-2">
      <div class="flex flex-col gap-4">
        <h2 class="font-logo text-3xl">3. Borders</h2>
        <div class="grid grid-cols-2 gap-4">
          <button
            v-for="b in borders"
            :key="b.device"
            type="button"
            class="flex cursor-pointer flex-col gap-2 rounded-2xl bg-white p-4 text-left transition-transform hover:-translate-y-0.5"
            :class="b.cls"
            @click="copy(b.cls)"
          >
            <span class="type-mobile-body font-semibold">{{ b.device }}</span>
            <code class="text-xs">{{ b.btn }}</code>
            <code class="text-xs text-disabled-text">media: {{ b.media }}</code>
          </button>
        </div>
      </div>

      <div class="flex flex-col gap-4">
        <h2 class="font-logo text-3xl">4. Shadows &amp; Radius</h2>
        <div class="grid grid-cols-2 gap-4">
          <button
            type="button"
            class="cursor-pointer rounded-card-sm border-mobile bg-surface p-4 text-left shadow-cartoon"
            @click="copy('shadow-cartoon')"
          >
            <code>shadow-cartoon</code>
            <p class="mt-1 text-xs text-disabled-text">0 4px 0 #323232</p>
          </button>
          <button
            type="button"
            class="cursor-pointer rounded-card-sm border-ipad bg-surface p-4 text-left shadow-cartoon-md"
            @click="copy('shadow-cartoon-md')"
          >
            <code>shadow-cartoon-md</code>
            <p class="mt-1 text-xs text-disabled-text">0 6px 0 #323232</p>
          </button>
          <button
            type="button"
            class="cursor-pointer rounded-card-sm border-ipad bg-surface p-4 text-left shadow-cartoon-lg"
            @click="copy('shadow-cartoon-lg')"
          >
            <code>shadow-cartoon-lg</code>
            <p class="mt-1 text-xs text-disabled-text">0 8px 0 #323232</p>
          </button>
          <button
            type="button"
            class="cursor-pointer rounded-card border-ipad bg-surface p-4 text-left shadow-card"
            @click="copy('rounded-card shadow-card')"
          >
            <code>shadow-card</code>
            <p class="mt-1 text-xs text-disabled-text">rounded-card (39px)</p>
          </button>
        </div>
      </div>
    </section>

    <!-- 5. Figma SVG Icons -->
    <section class="flex flex-col gap-4">
      <h2 class="font-logo text-3xl">
        5. Icons (Figma SVG)
        <span class="font-body text-base text-disabled-text">
          (คลิกเพื่อคัดลอก <code>&lt;UiIcon /&gt;</code>)
        </span>
      </h2>
      <div class="grid grid-cols-3 gap-4 sm:grid-cols-5 md:grid-cols-9">
        <button
          v-for="name in UI_ICON_NAMES"
          :key="name"
          type="button"
          class="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-ink bg-white p-4 transition-transform hover:-translate-y-0.5 hover:bg-surface-hover"
          @click="copy(`<UiIcon name=&quot;${name}&quot; />`)"
        >
          <UiIcon :name="name" size="lg" />
          <span class="text-center text-xs font-semibold">{{ iconLabels[name] }}</span>
          <code class="text-[11px] text-disabled-text">{{ name }}</code>
        </button>
      </div>
    </section>

    <!-- 6. Base UI Components -->
    <section class="flex flex-col gap-6">
      <h2 class="font-logo text-3xl">6. Base Components (<code>@/components/ui</code>)</h2>

      <!-- Buttons -->
      <UiCard device="admin" elevation="cartoon">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 class="type-mobile-h3 font-semibold">UiButton &amp; UiIconButton</h3>
          <UiButton
            size="sm"
            variant="surface"
            @click="copy(snippets.buttons, 'Vue code: UiButton')"
          >
            Copy Vue
          </UiButton>
        </div>

        <div class="flex flex-wrap items-center gap-4">
          <UiButton variant="yellow" device="ipad" size="ipad-md">เริ่มเล่น</UiButton>
          <UiButton variant="primary" device="ipad" size="ipad-md">ยืนยัน</UiButton>
          <UiButton variant="surface" device="ipad" size="ipad-md">ไม่เป็นไร</UiButton>
          <UiButton variant="surface" device="mobile" size="md">
            <UiIcon name="dice" size="sm" />
            สุ่มรับการ์ดไอเทม
          </UiButton>
          <UiButton variant="surface" device="mobile" size="md">
            <UiIcon name="download" size="sm" />
            ดาวน์โหลดการ์ด
          </UiButton>
          <UiButton variant="orange" size="md">รีเซ็ตเกม</UiButton>
          <UiButton variant="deepblue" size="md">ดูเพิ่มเติม</UiButton>
          <UiButton variant="yellow" size="md" disabled>ปิดใช้งาน</UiButton>
        </div>

        <div class="mt-6 flex flex-wrap items-center gap-4">
          <button
            type="button"
            aria-label="ยกเลิก"
            class="cursor-pointer transition-transform active:translate-y-0.5"
            @click="copy('<UiIcon name=&quot;cancel&quot; size=&quot;xl&quot; />')"
          >
            <UiIcon name="cancel" size="xl" />
          </button>
          <button
            type="button"
            aria-label="ตกลง"
            class="cursor-pointer transition-transform active:translate-y-0.5"
            @click="copy('<UiIcon name=&quot;ok&quot; size=&quot;xl&quot; />')"
          >
            <UiIcon name="ok" size="xl" />
          </button>
          <UiIconButton variant="surface" device="ipad" size="md" label="หน้าแรก">
            <UiIcon name="home" size="md" />
          </UiIconButton>
          <button
            type="button"
            aria-label="โทร"
            class="cursor-pointer transition-transform active:translate-y-0.5"
            @click="copy('<UiIcon name=&quot;call&quot; size=&quot;xl&quot; />')"
          >
            <UiIcon name="call" size="xl" />
          </button>
          <button
            type="button"
            aria-label="ส่งอิโมจิ"
            class="cursor-pointer transition-transform active:translate-y-0.5"
            @click="copy('<UiIcon name=&quot;emoji&quot; size=&quot;lg&quot; />')"
          >
            <UiIcon name="emoji" size="lg" />
          </button>
          <UiIconButton variant="surface" device="mobile" size="sm" label="ปิดใช้งาน" disabled>
            <UiIcon name="phone-ring" size="sm" />
          </UiIconButton>
        </div>
      </UiCard>

      <!-- Cards + Badges + Progress -->
      <div class="grid gap-6 md:grid-cols-2">
        <UiCard accent="orange" device="ipad" elevation="card">
          <div class="flex items-center justify-between text-sm text-disabled-text">
            <span class="inline-flex items-center gap-1.5">
              <UiIcon name="message" size="sm" />
              ข้อความ
            </span>
            <div class="flex items-center gap-3">
              <span>ตอนนี้</span>
              <button
                type="button"
                class="cursor-pointer rounded-lg border-2 border-ink bg-bg px-2.5 py-0.5 text-xs text-ink hover:bg-surface-hover"
                @click="copy(snippets.card, 'Vue code: UiCard Message')"
              >
                Copy Vue
              </button>
            </div>
          </div>
          <p class="mt-2 type-mobile-h2 font-semibold">คุณสนใจลงทุนเพื่อผลกำไร 300% หรือไม่?</p>
          <div class="mt-3 flex flex-wrap gap-2">
            <UiBadge variant="yellow">+ ค่าความต้องการ 10%</UiBadge>
            <UiBadge variant="pink" size="sm">หลอก</UiBadge>
            <UiBadge variant="green" size="sm">ดี</UiBadge>
          </div>
          <div class="mt-5 flex gap-3">
            <UiButton variant="surface" size="md" block>ไม่เป็นไร</UiButton>
            <UiButton variant="primary" size="md" block>ยืนยัน</UiButton>
          </div>
        </UiCard>

        <UiCard accent="yellow" device="mobile" elevation="cartoon">
          <div class="flex items-center justify-between gap-2">
            <span class="type-mobile-h3 font-semibold">ค่าความต้องการ</span>
            <div class="flex items-center gap-3">
              <span class="type-mobile-h2 font-bold">{{ needDemo }}%</span>
              <button
                type="button"
                class="cursor-pointer rounded-lg border-2 border-ink bg-bg px-2.5 py-0.5 text-xs text-ink hover:bg-surface-hover"
                @click="copy(snippets.progress, 'Vue code: UiProgressBar')"
              >
                Copy Vue
              </button>
            </div>
          </div>
          <UiProgressBar class="mt-3" :value="needDemo" color="orange" size="lg" />
          <div class="mt-4 flex flex-wrap items-center gap-3">
            <UiButton size="sm" variant="surface" @click="needDemo = Math.max(0, needDemo - 10)">
              -10%
            </UiButton>
            <UiButton size="sm" variant="primary" @click="needDemo = Math.min(100, needDemo + 10)">
              +10%
            </UiButton>
            <UiBadge variant="surface">ผู้ชมกำลังโหวต 3/12 คน</UiBadge>
          </div>
        </UiCard>
      </div>
    </section>
  </main>
</template>
