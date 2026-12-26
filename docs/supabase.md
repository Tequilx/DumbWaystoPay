# ต่อ Supabase (Backend, Kaiwhan)

ใช้ Supabase แค่ 2 อย่าง: **Postgres** (ผ่าน Drizzle จาก server) และ **Storage** (รูปและเสียง) ไม่ใช้ Supabase Realtime, Auth หรือ Data API

## 1. สร้างโปรเจกต์

1. สร้างโปรเจกต์ใหม่ เลือก Region **Southeast Asia (Singapore)** ให้ใกล้ VPS วันงาน
2. ตั้งรหัสผ่านฐานข้อมูลยาว ๆ แล้วเก็บไว้ในที่ปลอดภัย (ใส่ใน `.env` เท่านั้น)
3. ปิด **Data API** (Project Settings > Data API) เพราะ Back Office และหน้าจอทุกหน้าอ่าน-เขียนผ่าน REST ของ server เราเท่านั้น

## 2. Connection string

- เปิดปุ่ม **Connect** > เลือก **Session pooler** (port 5432, ใช้ได้กับ IPv4)
- ชื่อผู้ใช้เป็นแบบ `postgres.<project-ref>` ไม่ใช่ `postgres` เฉย ๆ
- เติม `?sslmode=require` ท้าย URL
- ใส่ใน `apps/server/.env` ช่อง `DATABASE_URL` (ดูตัวอย่างใน `.env.example`)

```
DATABASE_URL=postgresql://postgres.<project-ref>:<password>@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres?sslmode=require
```

ห้าม commit `.env` (อยู่ใน `.gitignore` แล้ว) ถ้าเผลอ push รหัสผ่านขึ้น GitHub ให้เปลี่ยนรหัสผ่านใน Supabase ทันที

## 3. เช็คว่าต่อได้

```
pnpm --filter @dwtp/server dev
curl http://localhost:2567/api/health
```

- `{"ok":true,"db":"ok"}` ต่อได้
- `{"ok":true,"db":"off"}` ยังไม่ได้ใส่ `DATABASE_URL`
- `{"ok":false,"db":"error"}` ต่อไม่ได้ ดู log ของ server (มักเป็นรหัสผ่านผิด ชื่อผู้ใช้ไม่มี `.<project-ref>` หรือลืม `sslmode`)

## 4. สร้างตาราง (รอตารางฉบับไฟนอล)

ตารางอยู่ใน `apps/server/src/db/schema.ts` และ migration ใน `apps/server/drizzle/`

```
pnpm --filter @dwtp/server db:generate   # หลังแก้ schema.ts
pnpm --filter @dwtp/server db:migrate    # สร้าง/อัปเดตตารางใน Supabase
pnpm --filter @dwtp/server db:studio     # เปิดดูข้อมูล
```

ก่อนรัน migration ครั้งแรกบน Supabase แก้ schema แล้วสร้าง migration ใหม่ทับได้ หลังรันแล้วห้ามแก้ไฟล์ migration เก่า ให้สร้างไฟล์ใหม่ต่อท้ายเสมอ

## 5. Storage

1. สร้าง bucket ชื่อ `assets` แบบ **Public** (รูปมอนสเตอร์ เครื่องแต่งกาย ไอเทม และเสียง ไม่ใช่ข้อมูลลับ)
2. Canvas ของการ์ดต้องโหลดรูปข้ามโดเมนได้ Public bucket ของ Supabase ส่ง CORS header ให้อยู่แล้ว ฝั่งหน้าบ้านต้องตั้ง `crossOrigin = 'anonymous'` ตอนโหลดรูป
3. ฐานข้อมูลเก็บแค่ URL ของไฟล์ ไม่เก็บไฟล์ในเครื่อง server
4. อัปโหลดผ่าน `POST /api/admin/upload` ของ server ซึ่งใช้ `SUPABASE_SERVICE_ROLE_KEY` key นี้อยู่ฝั่ง server เท่านั้น ห้ามใส่ใน `apps/web` หรือตัวแปรที่ขึ้นต้น `VITE_`
5. ค่าที่ต้องใส่ใน `apps/server/.env` และใน Render
   - `SUPABASE_URL`: Project Settings > Data API > Project URL (เช่น `https://<ref>.supabase.co`)
   - `SUPABASE_SERVICE_ROLE_KEY`: Project Settings > API Keys > `service_role` (หรือ secret key) กด Reveal แล้วคัดลอก
   - `SUPABASE_STORAGE_BUCKET`: `assets` (ค่าเริ่มต้น)
6. ไฟล์ที่อัปโหลดจะอยู่ที่ `assets/uploads/<uuid>.<นามสกุล>` รับเฉพาะ png, jpeg, webp, gif ไม่เกิน 5 MB

## 6. ทางเลือกตอนทดสอบ

Render แบบฟรีใช้ลองระบบได้ แต่จะหลับเมื่อไม่มีคนเข้า 15 นาที ไม่เหมาะกับวันงาน วันงานใช้ VPS ตาม AGENTS.md หัวข้อ 3
