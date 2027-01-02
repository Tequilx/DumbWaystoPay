# Dumb Ways to Pay — คู่มือกลางสำหรับ AI Agent

> สถานะ: ร่าง v0.2 (21 ธ.ค. 2569, ปรับตามไฟล์ฐานใน repo) · เจ้าของไฟล์: Kaiwhan (PM + Backend)
> ไฟล์นี้คือ "ความจริงชุดเดียว" ของโปรเจค ถ้าโค้ด, Figma หรือเอกสารอื่นขัดกับไฟล์นี้ ให้ยึดไฟล์นี้แล้วแจ้ง Kaiwhan
> Agent ทุกตัว (Claude Code, Antigravity) อ่านไฟล์นี้ก่อนเริ่มงานทุกครั้ง แล้วอ่านไฟล์หน้าจอใน `docs/screens/` ของหน้าจอที่กำลังทำ

## 1. โปรเจคนี้คืออะไร

เกมจัดแสดงในงานนิทรรศการ (งานทับแก้ววิชาการ ปี 2570) สอนให้วัยรุ่นแยกแยะการลงทุนจริงกับการหลอกลวงทางการเงิน

- ผู้เล่นหลัก 1 คนเล่นบน **iPad ของงาน** เลี้ยงมอนสเตอร์ที่เป็นภาพแทน "ความอยากได้" ผ่านการตัดสินใจทำธุรกรรม 5 รอบ
- ผู้ชมสแกน QR เข้าเว็บบน **มือถือตัวเอง** เพื่อโหวตเลือกโจทย์หลอกส่งไปให้ผู้เล่นล่วงหน้า และส่งอิโมจิ
- **TV 60 นิ้ว** ถ่ายทอดสดทุกอย่าง
- ทีมงานจัดการข้อมูลผ่าน **Back Office**

ยิ่งหลงเชื่อข้อเสนอหลอก ค่าความต้องการยิ่งสูงและมอนสเตอร์ยิ่งแต่งตัวหรูขึ้น แต่เงินหาย จุดจบวัดจากค่าความต้องการ ไม่ใช่จากเงิน

## 2. ทีมและความเป็นเจ้าของโค้ด

| คน | บทบาท | เป็นเจ้าของโฟลเดอร์ | Agent |
| --- | --- | --- | --- |
| Kaiwhan | PM, Backend ทั้งหมด, วาด Asset ที่ขาด | `apps/server/**`, `packages/shared/**`, `apps/web/src/composables/useGameRoom.ts`, `apps/web/src/lib/api.ts` | Claude Code |
| บอย | Design System, Frontend มือถือ, หน้าตา Back Office | `apps/web/src/components/ui/**`, `apps/web/src/screens/vote/**`, `apps/web/src/screens/admin/**`, `apps/web/src/screens/card/**`, `apps/web/src/lib/cardRenderer.ts` | Antigravity |
| ฝน | Frontend iPad และ TV | `apps/web/src/screens/ipad/**`, `apps/web/src/screens/tv/**`, `apps/web/src/animations/**`, `apps/web/src/audio/**` | Antigravity |

กฎ: Agent แก้ได้เฉพาะโฟลเดอร์ของเจ้าของงานที่สั่ง ถ้าต้องแก้ไฟล์ของคนอื่น (โดยเฉพาะ `packages/shared`) ให้หยุดแล้วเขียนสิ่งที่ต้องการไว้ใน PR หรือบอกคนสั่งงาน

## 3. Tech Stack (ยืนยันแล้ว 21 ธ.ค. 2569)

| ส่วน | ใช้ |
| --- | --- |
| ภาษา | TypeScript ทั้งระบบ |
| Repo | pnpm workspaces monorepo |
| Frontend | Vue 3 (Composition API, `<script setup lang="ts">`) + Vite + vue-router + Pinia + Tailwind CSS + GSAP |
| Game server | Node.js LTS + **Colyseus 0.17** (ห้องเกม, sync state, ตัวจับเวลา, reconnect) |
| REST API | Hono บน process เดียวกับ Colyseus, validate ด้วย Zod |
| Database | Supabase Postgres ผ่าน Drizzle ORM |
| ไฟล์รูป/เสียง | Supabase Storage (เปิด CORS ให้ Canvas ใช้ได้) |
| Back Office | อ่าน-เขียนผ่าน REST ของ server เท่านั้น ไม่เขียนตรงเข้า Supabase |
| Dev | `pnpm dev` + Ngrok หรือ Cloudflare Tunnel ไว้ทดสอบมือถือจริง |
| วันงาน | VPS สิงคโปร์, Node (Docker หรือ pm2) + Caddy ทำ HTTPS/WSS, เสิร์ฟหน้าบ้านที่ build แล้วจากเครื่องเดียวกัน |

ห้ามใช้: Laravel, Inertia, Reverb, Pusher, MySQL, Supabase Realtime (เอกสารเก่าใน Slide และ FigJam ยังพูดถึงสิ่งเหล่านี้ ให้ข้ามไป)

Colyseus ล็อกไว้ที่ 0.17 (`@colyseus/core`, `@colyseus/sdk` ~0.17) แม้ 0.18 จะออกแล้ว ห้ามอัปเกรดเองโดยไม่คุยกับ Kaiwhan Agent มักเขียนตาม API รุ่นเก่า (เช่น `colyseus.js`, `onLeave` แทน `onDrop`) ให้เปิด docs จริงก่อนเขียนเสมอ: https://docs.colyseus.io และยึดโค้ดใน `apps/server/src/rooms/` เป็นแม่แบบ

Tailwind เป็น v4: token สีและฟอนต์อยู่ใน `@theme` ของ `apps/web/src/styles/main.css` (ไม่มี `tailwind.config.js`)

## 4. โครงสร้าง Repo

```
apps/
  web/                      # Vue แอปเดียว ทุกหน้าจอ
    public/assets/          # Kaiwhan  รูปเกมที่ฐานข้อมูลชี้ถึง (/assets/monster/1/form2.png) ดึงจาก Figma
    src/
      screens/
        ipad/               # ฝน    route /ipad
        tv/                 # ฝน    route /tv
        vote/               # บอย   route /vote
        admin/              # บอย   route /admin
        card/               # บอย   route /card/:token (ดาวน์โหลดการ์ดมอนสเตอร์)
      assets/ui/ assets/emoji/  # Kaiwhan  รูปตกแต่งหน้าจอ ดึงจาก Figma (import ในหน้าจอได้)
      components/ui/        # บอย   Design System กลาง (ปุ่ม, การ์ด, แถบสถานะ, modal)
      composables/
        useGameRoom.ts      # Kaiwhan  ทางเดียวที่หน้าจอคุยกับ game server
      lib/
        api.ts              # Kaiwhan  ตัวเรียก REST
        cardRenderer.ts     # บอย   วาดการ์ดด้วย Canvas (ใช้ทั้งการ์ดไอเทมผู้โหวตและการ์ดมอนสเตอร์)
      animations/  audio/   # ฝน
  server/                   # Kaiwhan
    src/
      rooms/StageRoom.ts
      http/                 # Hono routes
      db/schema.ts          # Drizzle
packages/
  shared/                   # Kaiwhan  กติกา, type ของ state/message, ตัวกรองคำหยาบ
docs/
  screens/ipad.md  phone.md  tv.md  backoffice.md
```

## 5. กติกาเกม (ตัวเลขทั้งหมดอยู่ใน `packages/shared/src/rules.ts`)

ห้ามคำนวณกติกาที่ฝั่งหน้าบ้าน หน้าบ้านแสดงค่าจาก state ของเซิร์ฟเวอร์เท่านั้น

### ค่าเริ่มต้น
- เงินเริ่มต้น: 8,000 บาท (ตั้งได้ใน Back Office) เงินติดลบได้
- ค่าความต้องการเริ่มต้น: 50% (ตาม `base_need` ของมอนสเตอร์, ค่า default 50)
- ค่าความต้องการถูกตัดไว้ที่ 0–100 เสมอ

### โครง 5 รอบ (เฟส)
- รอบ 1 เป็น **ข้อความ** เสมอ และไม่มีโหวต: ระบบสุ่มข้อความหลอก 2 ข้อ + ข้อความดี 1 ข้อ
- รอบ 2–5: ตอนเริ่มเกมระบบสุ่มว่ารอบไหนเป็นโทร 2 รอบ และข้อความ 2 รอบ แล้วเก็บลำดับไว้ใน `roundTypes` (TV แสดงไอคอนครบ 5 รอบ)
- รอบข้อความ (2–5): ผู้โหวตเลือก 2 จาก 5 ตัวเลือก ได้ top 2 เป็นข้อหลอก + ระบบสุ่มข้อความดีเพิ่ม 1 ข้อ รวม 3 ข้อ
- รอบโทร (2–5): ผู้โหวตเลือก 1 จาก 3 ตัวเลือก ได้ top 1 เป็นสายหลอก 1 สาย
- ตัวเลือกที่ผู้โหวตเห็นเป็น **ธุรกรรมหลอกทั้งหมด** ข้อดีมาจากระบบเท่านั้น
- โจทย์ไม่ซ้ำกันภายในเกมเดียว
- ลำดับ 3 ข้อในรอบข้อความ: สลับแบบสุ่ม (สมมติฐาน รอยืนยัน)

### การนับโหวต
- ข้อความ top 2, โทร top 1
- คะแนนเสมอ: สุ่มจากข้อที่เสมอ
- ไม่มีใครโหวต: ระบบสุ่มจากตัวเลือกของรอบนั้น
- ผู้โหวต 1 คนโหวตได้รอบละ 1 ครั้ง (ข้อความต้องเลือกครบ 2 ข้อ, โทร 1 ข้อ) ตรวจที่เซิร์ฟเวอร์ ไม่ใช่แค่ที่ปุ่ม
- หมดเวลาแล้วยังไม่ยืนยัน = ไม่โหวต

### ผู้โหวตล้ำหน้า 1 เฟส
- ขณะ iPad เล่นรอบ N ผู้โหวตโหวตโจทย์ของรอบ N+1 (N = 1–4) ใช้ตัวจับเวลาเดียวกับ iPad
- ปิดโหวตรอบ N+1 เมื่อ iPad เล่นรอบ N จบ (ก่อนหน้าสรุปรอบ) แล้วนับผลทันที
- ระหว่างรอบ 5 ไม่มีโหวต ผู้โหวตอยู่หน้าพัก
- เข้ามากลางเกมได้ จะได้โหวตรอบถัดไปที่ยังเปิดอยู่

### ผลของการตัดสินใจ (`NEED_STEP` = 10 เป็นค่าเริ่มต้น อ่านจาก `effect_need` รายข้อได้ ถ้า null ใช้ 10)

| โจทย์ | ตกลง | ปฏิเสธ |
| --- | --- | --- |
| หลอก | ความต้องการ +step, เงิน + `effect_money` (ติดลบ), ได้เครื่องแต่งกาย `drop_cosmetic_id` ใส่บนตัวมอนสเตอร์ | ความต้องการ −step |
| ดี | ความต้องการ −step, เงิน + `effect_money` | ไม่เปลี่ยน |

### หมดเวลาไม่ตอบ
- สายโทร: นับเป็น **ปฏิเสธ** เสมอ
- ข้อความดี: นับเป็น **ปฏิเสธ**
- ข้อความหลอก: นับเป็น **ตกลง** (ลงโทษการปล่อยผ่าน)

### ร่างมอนสเตอร์ (4 ร่าง, เริ่มที่ร่าง 2)

| ค่าความต้องการ | ร่าง |
| --- | --- |
| 0–29 | 1 |
| 30–79 | 2 |
| 80–99 | 3 |
| 100 | 4 |

### จุดจบ (ตัดสินหลังรอบ 5)

| ผล | เงื่อนไข |
| --- | --- |
| `special` (ตราประทับ APPROVED) | ความต้องการ = 0 |
| `win` (รอด) | ความต้องการ < 50 |
| `lose` (โดนหลอก) | ความต้องการ ≥ 50 |

ค่าเริ่มต้น 50% จึงยังไม่ชนะ ผู้เล่นต้องลดค่าความต้องการลงจริง

## 6. สถาปัตยกรรมเรียลไทม์

### ห้อง
- มี **ห้องเดียว** ชื่อ `stage` ที่เปิดค้างตลอดงาน (ข้อเสนอของ Backend รอ spike ยืนยัน) แต่ละเกมมี `gameId` ใหม่ ผู้โหวตและ TV จึงไม่ต้อง join ใหม่ทุกเกม และ QR บน TV คงที่
- เล่นได้ทีละ 1 เกม iPad ที่ไม่มี Kiosk Token เข้าเป็น role `ipad` ไม่ได้
- join options: `{ role: 'ipad', kioskToken }`, `{ role: 'tv' }`, `{ role: 'voter', voterName }`

### หน้าบ้านคุยกับเซิร์ฟเวอร์ผ่าน `useGameRoom()` เท่านั้น
ห้าม import `colyseus.js` / `@colyseus/sdk` ในโฟลเดอร์ `screens/` หรือ `components/` ใช้ composable นี้แทน:

```ts
const {
  state,         // reactive GameState (ดูหัวข้อ 7)
  role,
  connected,     // false ระหว่างเน็ตหลุด แสดงป้าย "กำลังเชื่อมต่อใหม่"
  remainingMs,   // computed จาก state.endsAt กับเวลาเซิร์ฟเวอร์ที่ sync แล้ว
  send,          // send('decide', { eventId, decision })
  on,            // on('decisionResult', handler) สำหรับ event ที่ใช้เล่นแอนิเมชัน
} = useGameRoom()
```

ใช้งาน: component รากของหน้าจอเรียก `useGameRoom({ role: 'tv' })` (หรือ `{ role: 'ipad', kioskToken }`, `{ role: 'voter', voterName }`) ครั้งเดียว component ลูกเรียก `useGameRoom()` เปล่า ๆ เพื่อใช้การเชื่อมต่อเดิม ถ้าผู้โหวตต้องเปลี่ยนชื่อหลังโดน `NAME_INVALID` ให้เรียก `leaveGameRoom()` ก่อนแล้วค่อย join ใหม่ ข้อผิดพลาดตอน join อยู่ใน `joinError` (เช่น `NAME_INVALID:taken`, `NOT_KIOSK`, `GAME_BUSY`)

Mock: เปิดหน้าใดก็ได้พร้อม `?mock=<phase>` เช่น `/tv?mock=roundPlaying` จะได้ state ปลอมจาก `packages/shared/src/mock.ts` โดยไม่ต้องมี server

Reconnect: SDK ต่อใหม่เองเมื่อเน็ตหลุด ถ้ารีเฟรชหน้า composable ใช้ reconnection token ใน `sessionStorage` กลับเข้าที่นั่งเดิม เซิร์ฟเวอร์ถือที่นั่ง iPad ไว้ 120 วินาที และผู้โหวต 60 วินาที (ค่าตั้งต้น ปรับได้)

## 7. สัญญาข้อมูล (type จริงอยู่ใน `packages/shared/src/types.ts`)

### Phase ของเกม
```
idle            TV หน้ารอ, iPad หน้าแรก/วิธีเล่น/intro (เล่นฝั่ง client)
chooseItem      เลือกของ 1 จาก 4
hatching        แตะไข่จนฟัก
naming          ตั้งชื่อมอนสเตอร์
monsterInfo     รายละเอียดมอนสเตอร์        ← TV เริ่มหน้าถ่ายทอดสดตั้งแต่ phase นี้
roundPlaying    กำลังเล่นรอบ round (1–5)
roundSummary    สรุปรอบ
ending          outro + เงินวิ่ง + สรุปรวม
card            การ์ดมอนสเตอร์ + QR
```
ปิดเกม (iPad กดจบ, ทีมงานสั่งรีเซ็ต หรือไม่มีการกระทำ 180 วินาที) แล้วกลับ `idle`

### GameState (ทุก role เห็นเหมือนกัน ห้ามมีข้อมูลที่บอกว่าข้อไหนหลอก)
```ts
interface GameState {
  phase: Phase
  gameId: string | null
  round: number                     // 0 ก่อนเริ่ม, 1–5
  roundTypes: ('message' | 'call')[] // ยาว 5, [0] = 'message' เสมอ
  endsAt: number                    // ms epoch ของเวลาที่ข้อ/เฟสปัจจุบันหมด, 0 = ไม่มีนับถอยหลัง
  player: {
    monsterId: string | null        // มอนสเตอร์ต้นแบบที่ได้จากของที่เลือก
    monsterName: string
    form: 1 | 2 | 3 | 4
    need: number                    // 0–100
    money: number
    moneyDeltaLastRound: number     // ไว้แสดงบน TV
    cosmeticIds: string[]
  }
  currentEvent: {                   // null เมื่อไม่ได้อยู่ในข้อ
    eventId: string
    index: number                   // 0–2 ในรอบข้อความ, 0 ในรอบโทร
    category: 'message' | 'call'
    title: string
    callerName?: string
    callerNumber?: string
    audioUrl?: string
  } | null
  voting: {
    round: number | null            // รอบที่กำลังเปิดโหวต (2–5) หรือ null
    pick: 1 | 2
    options: { eventId: string; title: string; category: 'message' | 'call' }[]
    votedCount: number
  }
  viewers: { voters: number; tv: number }
  ending: { result: 'win' | 'lose' | 'special'; cardToken: string } | null
}
```

### Message จาก client → server
| ชื่อ | จาก | payload | หมายเหตุ |
| --- | --- | --- | --- |
| `startGame` | ipad | `{}` | idle → chooseItem |
| `chooseItem` | ipad | `{ itemId }` | → hatching |
| `hatched` | ipad | `{}` | หลังแอนิเมชันฟักจบ → naming |
| `setName` | ipad | `{ name }` | ตรวจความยาวและคำหยาบที่เซิร์ฟเวอร์ |
| `next` | ipad | `{}` | เดินต่อจาก monsterInfo / roundSummary / ending |
| `decide` | ipad | `{ eventId, decision: 'accept' \| 'reject' }` | รับได้ข้อละครั้งเดียว |
| `endGame` | ipad | `{}` | จากหน้า card → idle |
| `vote` | voter | `{ round, eventIds: string[] }` | ต้องครบตาม `voting.pick` |
| `emoji` | voter | `{ emojiId }` | จำกัด 1 ครั้ง/วินาที/คน, TV ลอยพร้อมกันไม่เกิน 15 |
| `spinReward` | voter | `{}` | หลังจบเกม สุ่มครั้งเดียวต่อคนต่อเกม |

### Message จาก server → client (ใช้เล่นแอนิเมชัน ไม่ใช่แหล่งข้อมูลหลัก)
| ชื่อ | ถึง | payload |
| --- | --- | --- |
| `decisionResult` | ทุกคน | `{ eventId, decision, byTimeout, wasScam, moneyDelta, needDelta, cosmeticId? }` (เปิดเผยว่าหลอกหรือไม่ได้หลังตัดสินแล้วเท่านั้น) |
| `voteCast` | tv | `{ voterName, round }` สำหรับแชทสด |
| `voteResult` | ทุกคน | `{ round, eventIds }` |
| `emoji` | tv | `{ voterName, emojiId }` |
| `reward` | voter คนนั้น | `{ rewardItemId, name, imageUrl }` |
| `error` | คนที่ส่ง | `{ code, message }` code ทั้งหมดอยู่ใน `ERROR_CODES` ของ `packages/shared/src/messages.ts` เช่น `NAME_INVALID`, `ALREADY_VOTED`, `WRONG_PHASE`, `WRONG_ROLE`, `RATE_LIMITED` |

### REST (Hono, prefix `/api`)
- `GET /api/health`, `GET /api/time` (เวลาเซิร์ฟเวอร์ ใช้คำนวณ `remainingMs`)
- `GET /api/monsters` และ `GET /api/events` (public, จำกัด 60 ครั้ง/นาที/IP; `events` ส่งเฉพาะโจทย์ที่ `published` และมีแค่ id, title, category ไม่มีเฉลย) เอกสาร API ทั้งหมดอยู่ที่ `/docs/api` (Swagger UI) และ `/api/openapi.json` เปิดได้เฉพาะบัญชี role `admin` (ยังไม่ล็อกอินเด้งไป `/login`) route ใหม่ให้เขียนด้วย `createRoute` ของ `@hono/zod-openapi` จะได้ขึ้นในเอกสาร
- `GET /api/card/:token` ข้อมูลการ์ดมอนสเตอร์ (public, token เดายาก)
- `GET /api/voter-card/:gameId/:voterId` ข้อมูลการ์ดไอเทมผู้โหวต
- `POST /api/admin/login` (จำกัด 5 ครั้ง/นาที/IP) ได้ cookie httpOnly `dwtp_admin` (path `/`), `POST /api/admin/logout`, `GET /api/admin/me` (`{ email, role }`) สร้างบัญชีด้วย `pnpm --filter @dwtp/server admin:create <email> <password> [admin|staff]` หน้าเว็บล็อกอินคือ `/login?next=<path>`
- `/api/admin/*` ต้องล็อกอิน: `events` (GET ค้นหา/กรอง/หน้าละ 10, POST, PUT `/:id`, DELETE `/:id` แบบ soft delete), `cosmetics` (GET มีแล้ว), `monsters`, `cosmetics`, `items`, `reward-items`, `settings`, `games`, `stats`, `POST /api/admin/stage/reset`, ไฟล์อัปโหลดผ่าน `POST /api/admin/upload` (multipart `file`, png/jpeg/webp/gif ≤ 5 MB → `{ url }` ใน Supabase Storage)

## 8. ข้อมูลในฐานข้อมูล (Drizzle, `apps/server/src/db/schema.ts`)

รายละเอียดเต็มอยู่ในเอกสาร "แผนฐานข้อมูลและไฟล์ JSON กลาง" และหน้า Backend ใน FigJam (`s7V3ieD7t41LKOJTKotUzd` node 77:694) มีทั้งหมด 14 ตาราง

รหัส: ตารางเนื้อหาเกมและรหัสแถวทั่วไปใช้ **int รันอัตโนมัติ** ส่วนรหัสที่ห้ามซ้ำเด็ดขาดใช้ **UUID**: `games` (ผู้เล่นใหม่ทุกคนได้ id และ `cardToken` ใหม่เสมอ), `game_events`, `voters`, `kiosks`, `admins` ทุกตารางมี `updatedAt` ใน state ของห้องเกม รหัสยังส่งเป็น string เหมือนเดิม (เช่น `"12"`)

**กลุ่ม A: เนื้อหาเกม (แก้ใน Back Office)**

| ตาราง | ฟิลด์หลัก |
| --- | --- |
| `settings` (1 แถว) | startMoney 8000, decisionSeconds, callSeconds, voteLimit, defaultNeedStep 10, bgmVolume, sfxVolume |
| `monsters` | id, species, originInfo, history, baseNeed (0–100, ค่าเริ่ม 50), form1Url–form4Url, eggUrl, cardBackText, deletedAt |
| `desire_items` | id, name, imageUrl, monsterId (ของ 1 ชิ้น = มอนสเตอร์ 1 ตัว), sortOrder, deletedAt (ของ 4 อย่าง: รองเท้า Rike, กระเป๋า Hermes, มือถือ iZone, นาฬิกา LOREX) |
| `cosmetics` | id, name, category (8 หมวด), imageUrl, deletedAt |
| `cosmetic_positions` | id, cosmeticId, monsterId, form (1–4), x, y (จุดกึ่งกลาง เป็นสัดส่วนของกรอบมอนสเตอร์ 0–1, เกินได้ถึง −1..2), scale (ความกว้าง ÷ ความกว้างมอนสเตอร์), rotation (องศาตามเข็มนาฬิกา) (unique cosmeticId+monsterId+form, ไม่มีแถว = ใช้ตำแหน่งกลางของหมวด) |
| `events` | id, title, kind (`scam`/`good`), category (`message`/`call`), effectMoney (ติดลบ = เสียเงิน), effectNeed (null = defaultNeedStep), dropCosmeticId (ต้องมีเมื่อ scam, ว่างเมื่อ good), callerName, callerImageUrl, audioUrl, published (false = ฉบับร่าง ไม่ถูกสุ่มเข้าเกม), deletedAt (เบอร์คนโทร mock ฝั่งหน้าบ้าน ไม่เก็บใน DB) |
| `reward_items` | id, name, imageUrl, rate (อัตราออก ยิ่งมากยิ่งออกบ่อย), deletedAt |

**กลุ่ม B: ข้อมูลที่เกิดระหว่างเล่น (เซิร์ฟเวอร์เขียนเอง)**

| ตาราง | ฟิลด์หลัก |
| --- | --- |
| `games` (1 แถว = 1 ผู้เล่น) | id, kioskId, desireItemId, monsterId, monsterName, roundTypes, money, need, form, cosmeticIds, result (`win`/`lose`/`special`, null = ยังเล่นอยู่), captureScreenUrl, cardToken, aborted, startedAt, endedAt |
| `game_events` | id, gameId, round (1–5), index (0–2), eventId, source (`vote`/`random`), decision, byTimeout, balanceAfter, needAfter, decidedAt (unique gameId+round+index และ gameId+eventId) |
| `voters` | id, gameId (null = รอเกมถัดไป), name, joinedAt |
| `votes` (1 แถว = 1 ตัวเลือกที่โหวต ไม่เก็บยอดรวม) | id, voterId, gameId, round (2–5), eventId, createdAt (unique voterId+gameId+round+eventId) |
| `voter_rewards` | id, voterId, gameId, rewardItemId, createdAt (unique voterId+gameId) |

**กลุ่ม C: ระบบ**

| ตาราง | ฟิลด์หลัก |
| --- | --- |
| `kiosks` | id, name, tokenHash (เก็บแค่ hash), revokedAt |
| `admins` | id, email, passwordHash, role (`admin` เปิด /docs/api ได้, `staff` ใช้ Back Office อย่างเดียว) |

อิโมจิไม่เก็บลงฐานข้อมูล ส่งผ่านห้องเกมไป TV อย่างเดียว ลำดับชั้นการวาดเครื่องแต่งกายกำหนดตามหมวดใน `packages/shared` ไม่เก็บใน DB

หมวดเครื่องแต่งกาย 8 หมวด: `head` หัว, `face` หน้า, `back` หลัง, `accessory` เครื่องประดับ, `weapon` อาวุธถือ, `pet` สัตว์เลี้ยง, `prop` ฉากประกอบ, `rug` พรม

Back Office ลบแบบ soft delete (`deletedAt`) เสมอ

หมายเหตุ state บนสาย: schema ของ Colyseus เก็บ null ในตัวเลขไม่ได้ เซิร์ฟเวอร์จึงส่ง `voting.round = 0` แทน null แล้ว `useGameRoom()` แปลงกลับเป็น null ให้ หน้าจอเห็นตาม `GameState` เสมอ

## 9. Design System (Figma หน้า Design-System)

### สี (ตั้งชื่อใน `@theme` ของ `apps/web/src/styles/main.css` ตามนี้ ใช้เป็น class เช่น `bg-primary`, `hover:bg-primary-hover`)
| token | ค่า |
| --- | --- |
| `primary` | #5AD3E3 (hover #36C4D6, pressed #10B4CA) |
| `surface` / `bg` | #FFFDF6 (hover #EEEEEE, pressed #E4E4E4) |
| `ink` (ข้อความหลัก, เส้นขอบ) | #323232 |
| `deepblue` | #2B26FF (hover #1F1AE0, pressed #1511B8) |
| `orange` (warning) | #F98B3E (hover #EC7829, pressed #DC6613) |
| `yellow` | #FFC94B (hover #F3B930, pressed #E0A315) |
| `pink` | #FF6FAD |
| `green` (success) | #43D04B |
| `disabled-bg` / `disabled-text` / `disabled-border` | #E4E4E4 / #A8A8A8 / #D0D0D0 |

### ตัวอักษร
- เนื้อหาใช้ **Mali**, โลโก้ใช้ **Fredoka**
- สไตล์: เส้นขอบหนาสี `ink` + drop shadow ทึบแบบการ์ตูน

| ระดับ | Mobile | iPad | Desktop (TV, Back Office) |
| --- | --- | --- | --- |
| hero | 40 Bold | 48 Bold | 90 SemiBold |
| h1 | 30 SemiBold | 40 SemiBold | 56 Bold |
| h2 | 26 Medium | 32 SemiBold | 48 Regular |
| h3 | 24 Regular | 30 SemiBold | 36 Regular |
| body | 16 Regular | 26 Medium | 24–26 |
| subtext | 14 Regular | 18 Regular | 20–24 |
| caption | 12 Medium | 14 Regular | 18 Medium |
| button-lg / md | 20 / 16 SemiBold | 38 / 22 SemiBold | – |

หน้า Border/Shadow ใน Figma ยังว่าง บอยจะกำหนดเพิ่ม ใช้ component ใน `components/ui` แทนการเขียนสไตล์ซ้ำในหน้าจอ

## 10. Figma ที่ต้องอ้าง

ไฟล์ Design: `vuac01peMgJooM9hxItOaZ` อ่านเฉพาะหน้าเหล่านี้ หน้าอื่นเป็นงานเก่า ห้ามใช้

| อะไร | หน้า / node |
| --- | --- |
| Design System | หน้า `Design-System` (1521:2) |
| iPad ฉบับล่าสุด | หน้า `[FINAL-LAST-FINAL]` section `Ipad` (1341:14921) |
| Phone ฉบับล่าสุด | หน้า `[FINAL-LAST-FINAL]` section `Phone` (1359:20872) |
| TV ฉบับล่าสุด | หน้า `[FINAL-LAST-FINAL]` section `TV` (1394:5363) |
| Back Office | หน้า `Backoffice-Edit` (1171:5669) และ section `design-backoffice-version2` (943:14704) |
| รูปเกมทั้งหมด | หน้า `Assets` (1663:1715) ชื่อกรอบ = ที่อยู่ไฟล์ ดู `docs/assets.md` |

FigJam board (`s7V3ieD7t41LKOJTKotUzd`) ใช้ดูรายการฟีเจอร์เท่านั้น ข้ามกล่อง "5.4 การแบ่งหน้าที่ Front-end และ Back-end" ที่พูดถึง Next.js เพราะเป็นของโปรเจคอื่น และส่วนที่พูดถึง Laravel/Reverb/Supabase Realtime ถูกแทนด้วยหัวข้อ 3 แล้ว

Asset จริงรวมอยู่ที่หน้า `Assets` ของไฟล์ดีไซน์ Kaiwhan วาดเพิ่มลงหน้านั้น แล้ว Claude ดึงลง repo ด้วย `assets:apply` (ขั้นตอนใน `docs/assets.md`) หน้าจอใช้รูปผ่าน URL จาก state/REST (รูปเกม) หรือ import จาก `apps/web/src/assets/` (รูปตกแต่ง) ห้ามก๊อปรูปจาก Figma เข้า repo เอง รายการรูปที่มีแล้วอยู่ใน `docs/assets.md` หัวข้อ "มีรูปอะไรแล้ว" ยังขาด: มอนสเตอร์ชนิด 2–4 บางร่าง, ไข่ชนิด 2–4, ไอเทมรางวัล, เสียง

## 11. กฎการเขียนโค้ด

- ข้อความบน UI เป็นภาษาไทย, ชื่อตัวแปร/ไฟล์/คอมเมนต์โค้ดเป็นภาษาอังกฤษ
- Vue: `<script setup lang="ts">`, ไฟล์ component เป็น PascalCase, composable ขึ้นต้น `use`
- ห้ามคำนวณกติกาเกม ห้ามจับเวลาเองฝั่งหน้าบ้าน (ใช้ `remainingMs` จาก composable)
- ปุ่มที่ส่ง message ต้อง disable ระหว่างรอผล เพื่อกันกดซ้ำ
- รูปที่ใช้ระหว่างเล่นต้อง preload ก่อนเข้าหน้า (โดยเฉพาะวงล้อและมอนสเตอร์ทุกร่าง)
- ทุกหน้าจอต้องรับมือ 3 สถานะ: เชื่อมต่อหลุด, รีเฟรชกลางเกม, เกมจบไปแล้ว
- เสียงบน iPad/TV เล่นได้หลังผู้ใช้แตะครั้งแรกเท่านั้น (ข้อจำกัดเบราว์เซอร์)

## 12. เรื่องที่ยังไม่สรุป

- [x] เป้าหมายถึงนัดรวมไฟล์ครั้งที่ 1 (ตกลงในประชุมทีม 22 ธ.ค. 2569 ดูด้านล่าง) ส่วน timeline หลังจากนั้นยังไม่สรุป
- [x] ไฟล์ Asset ใน Figma (หน้า `Assets`, 1 ม.ค. 2570) ยังรอรูปที่ขาดตามหัวข้อ 10
- [ ] เวลาตัดสินใจต่อข้อ (`decisionSeconds`, ดีไซน์แสดง 20 วินาที) และเวลาต่อสายโทร
- [ ] ชุดอิโมจิ และไอเทมรางวัลวงล้อพร้อมอัตราออก
- [ ] ตำแหน่ง QR บนหน้าถ่ายทอดสดของ TV
- [ ] ยืนยันการใช้ห้อง `stage` ห้องเดียว หลัง spike

### เป้าหมายถึงนัดรวมไฟล์ครั้งที่ 1 (ตกลงในประชุม 22 ธ.ค. 2569)

- **25 ธ.ค. 2569:** บอยส่ง Design System (ชื่อคลาสสี เงา และค่าอื่น ๆ ใน `@theme` ของ `apps/web/src/styles/main.css` + component ใน `components/ui`)
- **5 ม.ค. 2570 นัดรวมไฟล์ครั้งที่ 1:** ลองให้ Frontend ทุกจอต่อกับ Backend จริง

| คน | งานที่ต้องพร้อมวันที่ 5 ม.ค. |
| --- | --- |
| ฝน | iPad: ตั้งแต่เลือกไอเทม ฟักไข่ จนเล่นจบ 1 รอบ |
| ฝน | TV: หน้าสถานะฟักไข่ และหน้าที่มีข้อมูลสถานะของมอนสเตอร์ |
| บอย | Phone: ตั้งแต่เริ่มเกม ใส่ชื่อ กดโหวต จนถึงหน้าโหวตสำเร็จ |
| บอย | Back Office: หน้าภาพรวมระบบ |
| Kaiwhan | วาด Asset ลง Folder ให้ครบทุกชิ้น, ไฟล์ JSON กลาง, ตาราง Database ใน Supabase, ทดสอบการเชื่อมหน้าจอและการส่งข้อมูลผ่านหน้าจอ |

ผ่านเมื่อ: เล่นบน iPad ได้ 1 รอบ TV แสดงสถานะตรงกัน และมือถือโหวตได้จนถึงหน้าโหวตสำเร็จ โดยทุกจอใช้ข้อมูลจากเซิร์ฟเวอร์จริง ไม่ใช่ `?mock=`
