# รายงานความคืบหน้าฝั่ง บอย (Design System · Phone `/vote` · Back Office `/admin`)

> อัปเดตล่าสุด: 2 ม.ค. 2570 · เจ้าของงาน: **บอย** · Branch: `Baboi-Phone-Backoffice`  
> อ้างอิงหลัก: `AGENTS.md`, `README.md`, `docs/screens/phone.md`, `docs/screens/backoffice.md`, `docs/assets.md`, `docs/design-tokens.md`

---

## 1. สรุปภาพรวมความคืบหน้า (Executive Summary)

| ขอบเขตงานของบอย (`AGENTS.md` ข้อ 2) | สถานะ | รายละเอียดสั้นๆ |
| --- | --- | --- |
| **Design System & Tokens** (`styles/**`, `components/ui/**`, `assets/icons/**`, `/dev/ui`) | เสร็จสมบูรณ์ | Tokens ครบทั้ง CSS/TS/JSON, Component กลางครบ, ไอคอน SVG จริงจาก Figma ครบทุกสถานะ |
| **หน้ามือถือผู้โหวต `/vote`** (`screens/vote/**`, `lib/cardRenderer.ts`) | เสร็จครบทั้ง Flow (9 หน้า) | ตรง Figma `1411:12529` ครบตั้งแต่ HOME → วิธีโหวต → ตั้งชื่อ → โหวต/พัก → ผลโหวตสูงสุด → วงล้อสุ่ม → การ์ดไอเทม PNG |
| **หน้าหลังบ้าน `/login` & `/admin`** (`screens/admin/**`) | เสร็จครบทั้ง 8 เมนู | ตรง Figma `1323:2028`, ต่อ API จริงแล้วในส่วน Auth, Events CRUD, Upload, Reset Stage; เมนูที่เหลือรอ REST endpoint จาก Backend |
| **หน้าการ์ดมอนสเตอร์ `/card/:token`** (`screens/card/CardScreen.vue`) | เตรียม `cardRenderer.ts` แล้ว (รอเชื่อมหน้า) | มีฟังก์ชัน `renderMonsterCard()` พร้อมใช้แล้ว เหลือเชื่อม `GET /api/card/:token` ใน `CardScreen.vue` |

---

## 2. เช็กลิสต์ส่งงานนัดรวมไฟล์ครั้งที่ 1 (วันที่ 5 ม.ค. 2570)

อ้างอิงตาม `AGENTS.md` หัวข้อ 12 (เป้าหมายนัดรวมไฟล์เพื่อให้ Frontend ทุกจอต่อกับ Backend จริง):

| รายการที่ต้องส่งวันที่ 5 ม.ค. | สถานะ | สิ่งที่ทำเสร็จแล้ว |
| --- | --- | --- |
| **Design System** *(เป้า 25 ธ.ค. 2569)*: Token สี/ฟอนต์/เงาใน `@theme` + component ใน `components/ui` | ✅ เสร็จแล้ว | มี `tokens.css/ts/json`, `UiButton`, `UiIconButton`, `UiIcon`, `UiCard`, `UiBadge`, `UiProgressBar`, ไอคอน SVG จริงจาก Figma ครบทุกตัว และหน้า `/dev/ui` |
| **Phone (`/vote`)**: ตั้งแต่เริ่มเกม ใส่ชื่อ กดโหวต จนถึงหน้าโหวตสำเร็จ | ✅ เสร็จแล้ว *(ทำเกินเป้าครบทั้ง Flow)* | ครบทุกหน้าตามเป้า (`VoteHome` → `VoteTutorial` → `VoteName` → `VoteActive` / `VoteSwipeCall` → `VoteSuccess` / `VoteWaiting` + `VoteEmojiBar`) **และทำหน้าจบเกมเพิ่มครบแล้ว** (`VoteResult` → `VoteSpin` → `VoteRewardCard` + `cardRenderer.ts`) |
| **Back Office (`/admin`)**: หน้าภาพรวมระบบ | ✅ เสร็จแล้ว *(ทำเกินเป้าครบ 8 เมนู)* | มีหน้าภาพรวมระบบ (`AdminOverview.vue`) + หน้า Login (`/login`) + ครบทุกเมนูย่อย 8 หน้าตาม Figma `1323:2028`, ต่อ API จริงแล้วในส่วน Auth, Events CRUD, Upload และ Reset Stage |

> **สิ่งที่เหลือหลังวันที่ 5 (เฟสถัดไป):** เชื่อม `CardScreen.vue` (`/card/:token`) เข้ากับ `GET /api/card/:token` + `renderMonsterCard()`, เปลี่ยนรูปรางวัลบนวงล้อเมื่อมี `public/assets/reward/*.png`, และเชื่อม REST endpoint ที่เหลือของ Back Office (เช่น `stats`, `monsters`, `cosmetics`, `settings`, `games`) เมื่อ Backend พร้อม

---

## 3. รายละเอียดสิ่งที่ทำเสร็จแล้ว (File Map สำหรับ Dev & AI Agent)

### 3.1 Design System (`apps/web/src/styles/`, `components/ui/`, `assets/icons/`)
- **Design Tokens**: `styles/tokens.css`, `styles/tokens.ts` (สำหรับ Canvas/GSAP), `styles/tokens.json`, `docs/design-tokens.md`
  - มาตรฐานขอบ: `border-mobile` (`2px`), `border-admin-surface` (`1.5px` สำหรับการ์ด/ตาราง/อินพุตใน Back Office), `border-admin` (`2px` สำหรับปุ่ม CTA)
  - ฟอนต์ไทย `Mali` ปรับ `line-height: 1.45–1.6` และเลี่ยง `truncate` เพื่อไม่ให้สระบน/ล่างตกขอบ
- **UI Components**: `UiButton.vue`, `UiIconButton.vue`, `UiIcon.vue`, `UiCard.vue`, `UiBadge.vue`, `UiProgressBar.vue`
- **SVG Icons จริงจาก Figma (`src/assets/icons/`)**:
  - `cancel.svg`, `ok.svg`, `home.svg`, `download.svg`, `call.svg`, `message.svg`, `phone-ring.svg`
  - `dice.svg` (อัปเดตเป็น `fad:random-2dice` ที่มีจุดครบทั้ง 2 ลูกแล้ว)
  - `emoji.svg` (สีเหลืองสถานะปิด) + `emoji-active.svg` (สีครีมอ่อนสถานะเปิดแผง)
  - `arrow-big-right.svg` (ลูกศรหน้าวิธีการโหวต), `call-white.svg`, `message-white.svg` (ป้ายวงกลมสีฟ้าหน้าผลโหวตสูงสุด)
- **Component Gallery**: `screens/dev/DevUi.vue` (`/dev/ui`)

### 3.2 หน้ามือถือผู้โหวต `/vote` (`apps/web/src/screens/vote/` + `src/lib/cardRenderer.ts`)
คุยกับ Game Server ผ่าน `useGameRoom()` เท่านั้น (ไม่ import `@colyseus/sdk` โดยตรงตาม `AGENTS.md` ข้อ 6) และใช้พื้นหลัง 3 ชั้น (`bg-surface` + radial gradient + `src/assets/ui/phone-bg.png` ที่ `opacity-16` ตาม `docs/assets.md`)

| ลำดับ | ไฟล์ | อ้างอิง Figma | การทำงานและกติกา (`docs/screens/phone.md`) |
| --- | --- | --- | --- |
| 1 | `VoteHome.vue` | `1411:12530` | โลโก้ + ป้ายเหลืองมุมโค้ง `6px` + ไข่และมอนสเตอร์จริง (`public/assets/monster/1/`) + ปุ่มเริ่มโหวต |
| 2 | `VoteTutorial.vue` | `1411:12556` | การ์ดวิธีโหวต 3 ขั้นในกรอบเหลืองพร้อม UI Preview จำลอง + สติกเกอร์จริง 6 ตัว |
| 3 | `VoteName.vue` | `1411:12647` | กรอกชื่อเล่น (validate ด้วย `@dwtp/shared`, สูงสุด 12 ตัวอักษร) + ปุ่มลูกเต๋าสุ่มชื่อ + join ห้อง `{ role: 'voter', voterName }` |
| 4 | `VoteActive.vue` + `VoteSwipeCall.vue` | `1411:13116`, `1411:13580` | รอบข้อความเลือก 2/5 กดยืนยัน; รอบโทรเลือก 1/3 ปัดขวาเพื่อโทร (Pointer Events + `touch-action: none`); นับถอยหลังจาก `remainingMs`; แถบความคืบหน้า 4 ช่วง (รอบ 2–5) |
| 5 | `VoteSuccess.vue` + `VoteWaiting.vue` | `1411:13355` | หน้าโหวตสำเร็จ / หน้าพักระหว่างรอบ แสดงสถานะและเลขรอบสดจาก `state.phase` / `state.round` |
| 6 | `VoteEmojiBar.vue` | `1411:13455` | ปุ่มฟองคำพูดหัวใจสลับสีเหลือง ↔ ครีมอ่อน + แผง Speech Bubble สติกเกอร์จริง 6 ตัว (`src/assets/emoji/*.png`) + cooldown 1 วินาที (`EMOJI_COOLDOWN_MS`) |
| 7 | `VoteResult.vue` | `1411:13945` | หน้า "ผลโหวตสูงสุด" รอบ 2–5 (สะสมผลจาก event `voteResult` ลง `sessionStorage` ต่อ `gameId`) |
| 8 | `VoteSpin.vue` | `1411:14394`, `1411:14429` | วงล้อ 6 ช่อง preload รูปก่อนเริ่ม, หมุนด้วย GSAP ไปหยุดที่ `reward` จากเซิร์ฟเวอร์ (`send('spinReward')`), จำผลใน `sessionStorage` รีเฟรชได้ผลเดิม |
| 9 | `VoteRewardCard.vue` + `lib/cardRenderer.ts` | `1411:14486` | วาดการ์ด PNG ด้วย Canvas (`800×1120`) ใส่ชื่อผู้โหวต + ปุ่มดาวน์โหลด + Modal `"กดค้างที่รูปเพื่อบันทึก"` สำหรับ iOS Safari |
| – | `VoteScreen.vue` | ทั้ง flow | ตัวคุม state machine, auto-reconnect จาก `sessionStorage`, ป้ายแจ้งเตือน `"กำลังเชื่อมต่อใหม่..."` ตอนเน็ตหลุด |

### 3.3 ระบบหลังบ้าน Back Office (`/login` & `/admin`, `apps/web/src/screens/admin/`)
ออกแบบตาม Figma `1323:2028` + โลโก้จริง (`logo-backoffice-login.png`, `logo-backoffice-sidebar.png` กดกลับหน้าภาพรวมได้):
- **ต่อ REST API จริงแล้ว** (`apps/web/src/lib/api.ts`):
  - `LoginScreen.vue` / `AdminLogin.vue`: `POST /api/admin/login`, `POST /api/admin/logout`, `GET /api/admin/me`
  - `AdminEvents.vue` + `AdminEventForm.vue`: ค้นหา/กรอง/แบ่งหน้า, เพิ่ม/แก้ไข/ลบ (soft delete) โจทย์ และอัปโหลดรูปผ่าน `POST /api/admin/upload`
  - `AdminScreen.vue` / `AdminOverview.vue`: ปุ่มรีเซ็ตห้อง `POST /api/admin/stage/reset`
- **มี UI ครบ 8 เมนู (รอ Backend เพิ่ม endpoint)**:
  - `AdminOverview.vue` (ต่อ `GET /api/admin/stats`), `AdminMonsters.vue`, `AdminCosmetics.vue`, `AdminPlayers.vue`, `AdminVotes.vue`, `AdminSettings.vue`, `AdminTableShell.vue`

---

## 4. สิ่งที่ยังเหลือ & จุดที่ต้องประสานงานกับ Backend / Assets

1. **หน้าการ์ดมอนสเตอร์ (`apps/web/src/screens/card/CardScreen.vue`)**:
   - `lib/cardRenderer.ts` มี `renderMonsterCard()` รอไว้แล้ว เหลือเชื่อม `GET /api/card/:token` ใน `CardScreen.vue`
2. **รูปไอเทมรางวัลวงล้อ (`apps/web/public/assets/reward/*.png`)**:
   - ใน repo ยังไม่มีโฟลเดอร์ `public/assets/reward/` ตอนนี้ `VoteSpin.vue` ใช้รูปจาก `public/assets/cosmetic/` (เช่น `/assets/cosmetic/weapon/42.png`) เป็นรูป fallback บนวงล้อ — เมื่อเซิร์ฟเวอร์ส่ง `reward.imageUrl` จริงมาจะแสดงรูปจริงให้อัตโนมัติ
3. **API ที่รอ Backend (Kaiwhan)**:
   - CRUD ของ `/api/admin/monsters`, `/api/admin/cosmetics`, `/api/admin/settings`, `/api/admin/games` (ตอนนี้หน้า admin แสดงข้อมูลตัวอย่าง fallback ไว้ก่อน)
   - (ทางเลือก) หากต้องการให้หน้า `VoteName.vue` แสดงเลขรอบจริงก่อนกดเข้าห้อง ต้องมี public REST เช่น `GET /api/stage/status`

---

## 5. วิธีการรันและเทสต์ทั้งหมด (Testing Guide)

### 5.1 เตรียมเครื่องและรันเซิร์ฟเวอร์
1. ตรวจสอบว่ามีไฟล์ `.env` แล้ว (ไม่ commit ลง git):
   - `apps/server/.env` (มี `DATABASE_URL`, `SUPABASE_URL`, `KIOSK_TOKENS=dev-kiosk`, `CORS_ORIGINS=http://localhost:5173`, `SESSION_SECRET`)
   - `apps/web/.env` (`VITE_DEV_KIOSK_TOKEN=dev-kiosk`)
2. รันทั้ง Web (`:5173`) และ Server (`:2567`) พร้อมกันจาก root ของโปรเจค:
   ```bash
   pnpm dev
   ```
   *(สำหรับเทสต์บนมือถือจริงใน Wi-Fi เดียวกัน เปิดด้วย IP เครื่อง เช่น `http://<LAN-IP>:5173/vote`)*

### 5.2 ลิงก์เทสต์ทั้งหมด

| หมวด | URL | ใช้เทสต์อะไร |
| --- | --- | --- |
| **Phone Flow จริง** | `http://localhost:5173/vote` | ไล่ตั้งแต่หน้าแรก → วิธีโหวต → ตั้งชื่อเล่น → ต่อห้องจริง |
| **Phone: หน้ารอ + แผงอิโมจิ (Mock)** | `http://localhost:5173/vote?mock=idle` | เทสต์หน้า Idle, ปุ่มอิโมจิสลับสีเหลือง↔ครีม, Speech Bubble 6 ตัว, cooldown 1 วิ |
| **Phone: หน้าโหวต (Mock)** | `http://localhost:5173/vote?mock=roundPlaying` | เทสต์เลือกตัวเลือก, นับถอยหลัง, ปุ่มยืนยัน/ปัดขวา, และหน้าโหวตสำเร็จ |
| **Phone: สรุปรอบ (Mock)** | `http://localhost:5173/vote?mock=roundSummary` | เทสต์หน้าพักระหว่างสรุปรอบ |
| **Phone: จบเกมครบ 3 หน้า (Mock)** | `http://localhost:5173/vote?mock=ending` | เทสต์ `ผลโหวตสูงสุด` → `วงล้อสุ่ม (GSAP)` → `การ์ดไอเทม PNG + ดาวน์โหลด` |
| **Back Office Login** | `http://localhost:5173/login` | ล็อกอินด้วยบัญชี admin (`admin@example.com` / `admin1234` ใน dev) |
| **Back Office Dashboard** | `http://localhost:5173/admin` | เทสต์ครบทั้ง 8 เมนู, Events CRUD, Reset Stage, โลโก้กดกลับหน้าภาพรวม |
| **Design System Gallery** | `http://localhost:5173/dev/ui` | ตรวจ Tokens, Components, และไอคอน SVG ทั้งหมด (รวม `dice`, `emoji-active`) |
| **Monster Card (Placeholder)** | `http://localhost:5173/card/test-token` | หน้าการ์ดมอนสเตอร์ (รอเชื่อม `CardScreen.vue`) |
| **Spike จำลอง iPad/Room** | `http://localhost:5173/dev/spike` | เครื่องมือของ Kaiwhan สำหรับกดสั่งเริ่มเกม/เดินรอบจริง เพื่อเทสต์คู่กับ `/vote` |
| **Server Health & API Docs** | `http://localhost:2567/api/health` · `http://localhost:2567/docs/api` | เช็กสถานะเซิร์ฟเวอร์และ Swagger UI (ต้องล็อกอิน role `admin` ก่อน) |

### 5.3 Checklist การเทสต์ด้วยมือ (Manual QA)
- **Mobile Viewport (`402×874` / iPhone 15 Pro)**:
  1. เปิด `/vote` → ตรวจพื้นหลัง `phone-bg.png` 3 ชั้น, กดผ่าน `HOME` → `วิธีการโหวต` → `ตั้งชื่อเล่น`
  2. กดปุ่มลูกเต๋าสุ่มชื่อ + ลองกรอกชื่อเกิน 12 ตัวอักษร (ต้องขึ้นข้อความเตือนและไม่ส่ง)
  3. เปิด `/vote?mock=roundPlaying` → เลือกตัวเลือกไม่ครบปุ่มต้องกดไม่ได้; เลือกครบแล้วกดยืนยัน → เปลี่ยนเป็นหน้า `"โหวตสำเร็จ"`
  4. กดปุ่ม `"ส่งอิโมจิสนับสนุน"` → ปุ่มเปลี่ยนจากสีเหลืองเป็นสีครีมอ่อน + แสดง Speech Bubble 6 สติกเกอร์, กดส่งแล้วติด cooldown 1 วินาที
  5. เปิด `/vote?mock=ending` → ตรวจหน้า `"ผลโหวตสูงสุด"` (4 รอบ) → กด `"สุ่มรับการ์ดไอเทม"` → แตะวงล้อให้หมุนหยุดที่ `"ดาบอัศวิน"` → กด `"รับการ์ดไอเทม"` → กด `"ดาวน์โหลดการ์ด"` (บน iOS Safari ต้องขึ้น Modal `"กดค้างที่รูปเพื่อบันทึก"`)
- **Back Office (`/admin`)**:
  1. ล็อกอินที่ `/login` → ตรวจ sidebar ครบ 8 เมนู + กดโลโก้ด้านบนซ้ายต้องกลับหน้าภาพรวม
  2. เข้าเมนูจัดการโจทย์ → ลองค้นหา, กรอง, เพิ่ม/แก้ไขโจทย์ และเช็กว่าข้อมูลบันทึกลง DB จริง

### 5.4 คำสั่งตรวจโค้ดอัตโนมัติ (ก่อน Commit / Push)
```bash
pnpm typecheck && pnpm lint && pnpm format:check && pnpm build
```
*(ทุกคำสั่งด้านบนผ่าน 0 error ณ เวลาที่สร้างรายงานนี้)*
