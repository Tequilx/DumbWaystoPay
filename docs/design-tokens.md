# Design Tokens & Base UI Guide

> เจ้าของ: **บอย** · อ้างอิง Figma Section `DesignSystem-Component` (`1635:1758`)
> ดูตัวอย่างสด + กดปุ่ม Copy class / โค้ด Vue ได้ที่ **`http://localhost:5173/dev/ui`**

---

## 1. โครงสร้างไฟล์สำหรับ Dev

| ไฟล์ | ใช้ทำอะไร |
| --- | --- |
| `apps/web/src/styles/tokens.css` | Tailwind v4 `@theme` + `@utility` (สี, ฟอนต์, ตัวอักษร, ขอบ, เงา, มุมโค้ง) โหลดอัตโนมัติผ่าน `main.css` |
| `apps/web/src/styles/tokens.ts` | ค่า token แบบ TypeScript (`COLORS`, `FONTS`, `BORDERS`, `SHADOWS`, `RADII`, `TYPOGRAPHY`) สำหรับ Canvas / GSAP |
| `apps/web/src/styles/tokens.json` | ไฟล์ JSON มาตรฐานของ token ทั้งหมด เผื่อนำไปใช้กับ script หรือเครื่องมืออื่น |
| `apps/web/src/assets/icons/*.svg` | ไอคอน SVG จริงที่ดึงมาจาก Figma (9 ตัว) |
| `apps/web/src/components/ui/` | Component กลาง: `UiButton`, `UiIconButton`, `UiIcon`, `UiCard`, `UiBadge`, `UiProgressBar` |

---

## 2. สรุป Tailwind Class ที่ใช้บ่อย

### สี (Colors)
ใช้เป็น `bg-*`, `text-*`, `border-*` ได้ทันที:
- **หลัก**: `primary` (`#5AD3E3`), `bg` / `surface` / `secondary` (`#FFFDF6`), `ink` / `border` (`#323232`)
- **Palette / สถานะ**: `yellow` (`#FFC94B`), `orange` / `warning` (`#F98B3E`), `deepblue` (`#2B26FF`), `pink` (`#FF6FAD`), `green` / `success` (`#43D04B`)
- **States**: เติม `-hover`, `-pressed` และ `disabled:bg-disabled-bg disabled:text-disabled-text disabled:border-disabled-border`

### ตัวอักษร (Typography — Font `Mali`, ตั้ง `line-height` ปลอดภัยสำหรับสระไทยแล้ว)
- **Mobile**: `type-mobile-hero`, `type-mobile-h1`..`h3`, `type-mobile-body`, `type-mobile-subtext`, `type-mobile-caption`, `type-mobile-btn-lg`, `type-mobile-btn-md`
- **iPad**: `type-ipad-hero`, `type-ipad-h1`..`h3`, `type-ipad-body`, `type-ipad-subtext`, `type-ipad-caption`, `type-ipad-btn-lg`, `type-ipad-btn-md`
- **Desktop (TV / Back Office)**: `type-desktop-hero`, `type-desktop-h1`..`h3`, `type-desktop-body`, `type-desktop-subtext`, `type-desktop-caption`
- **โลโก้**: `font-logo` (`Fredoka`)

> **ข้อควรระวังภาษาไทย**: หลีกเลี่ยง `truncate` (`overflow-hidden`) บนหัวข้อภาษาไทยที่ใช้ฟอนต์ Mali เพราะอาจตัดสระบน/วรรณยุกต์ได้ ให้ใช้ `break-words` แทน

### เส้นขอบ, เงา และมุมโค้ง
- **ขอบตามอุปกรณ์** (สี `#323232` อัตโนมัติ): `border-mobile` (2px), `border-mobile-media` (3px), `border-ipad` (3px), `border-ipad-media` (4px), `border-tv` (4px), `border-admin` (2px)
- **เงา**: `shadow-cartoon` (4px), `shadow-cartoon-md` (6px — ปุ่ม CTA หลัก), `shadow-cartoon-lg` (8px), `shadow-card` (เงาการ์ดนุ่ม)
- **มุมโค้ง**: `rounded-pill`, `rounded-card` (39px — การ์ด iPad), `rounded-card-sm` (24px)

---

## 3. ไอคอนจริงจาก Figma (`<UiIcon />`)

```vue
<UiIcon name="message" size="sm" />
```

รายชื่อ `name` ทั้งหมด (9 ตัว, มี autocomplete ใน IDE):
`cancel` · `ok` · `home` · `dice` · `download` · `call` · `emoji` · `message` · `phone-ring`

ขนาด `size`: `sm` (20px), `md` (28px), `lg` (40px), `xl` (56px)

---

## 4. Copy-Paste Recipes แยกตามหน้าจอ

### สำหรับ **ฝน** — หน้า iPad (`/ipad`)
```vue
<script setup lang="ts">
import { UiBadge, UiButton, UiCard, UiIcon, UiProgressBar } from '@/components/ui'
</script>

<template>
  <!-- แถบสถานะ -->
  <UiProgressBar :value="state.player.need" color="orange" size="lg" />

  <!-- การ์ดข้อความรอบเล่น -->
  <UiCard accent="orange" device="ipad" elevation="card">
    <div class="flex items-center justify-between text-disabled-text type-ipad-caption">
      <span class="inline-flex items-center gap-1.5">
        <UiIcon name="message" size="sm" /> ข้อความ
      </span>
      <span>ตอนนี้</span>
    </div>
    <p class="mt-2 type-ipad-h3">{{ state.currentEvent?.title }}</p>
    <UiBadge class="mt-3" variant="yellow">+ ค่าความต้องการ 10%</UiBadge>
    <div class="mt-5 flex gap-4">
      <UiButton variant="surface" device="ipad" size="ipad-md" block>ไม่เป็นไร</UiButton>
      <UiButton variant="primary" device="ipad" size="ipad-md" block>ยืนยัน</UiButton>
    </div>
  </UiCard>
</template>
```

### สำหรับ **ฝน** — หน้า TV (`/tv`)
```vue
<script setup lang="ts">
import { UiBadge, UiCard, UiProgressBar } from '@/components/ui'
</script>

<template>
  <UiCard device="tv" elevation="cartoon">
    <p class="type-desktop-h2">ค่าความต้องการ {{ state.player.need }}%</p>
    <UiProgressBar class="mt-3" :value="state.player.need" color="orange" size="lg" />
    <UiBadge class="mt-4" variant="surface">
      ผู้ชมกำลังโหวต {{ state.voting.votedCount }}/{{ state.viewers.voters }} คน
    </UiBadge>
  </UiCard>
</template>
```

### สำหรับ **บอย** — หน้า Phone (`/vote`) และ Card (`/card/:token`)
```vue
<script setup lang="ts">
import { UiButton, UiIcon } from '@/components/ui'
</script>

<template>
  <UiButton variant="yellow" device="mobile" size="lg" block>เริ่มโหวต</UiButton>
  <UiButton variant="surface" device="mobile" size="md" block>
    <UiIcon name="dice" size="sm" />
    สุ่มรับการ์ดไอเทม
  </UiButton>
  <UiButton variant="surface" device="mobile" size="md" block>
    <UiIcon name="download" size="sm" />
    ดาวน์โหลดการ์ด
  </UiButton>
</template>
```

### สำหรับ **Canvas (`cardRenderer.ts`) และ GSAP (`animations/`)**
```ts
import { COLORS, FONTS, BORDERS, RADII } from '@/styles/tokens'

ctx.fillStyle = COLORS.bg
ctx.strokeStyle = COLORS.ink
ctx.lineWidth = BORDERS.ipad.button
ctx.font = `600 32px ${FONTS.body}`
```
