# รีวิวโค้ด — Daily Accounting Backend

> วันที่: 2026-08-05 | สาขา: `main` | Commit ล่าสุด: `bab51a8`

## 🔴 ปัญหาความปลอดภัย (สำคัญ)

| # | ปัญหา | ตำแหน่ง | คำแนะนำ |
|---|-------|---------|----------|
| 1 | Fallback JWT secret แบบ hardcoded | `lib/auth.ts:4` | ถ้าไม่มี `JWT_SECRET` ใน production ควร throw ทันที ไม่ใช่ใช้ค่า fallback |
| 2 | Admin key fallback + โชว์ใน UI | `app/api/logs/route.ts:14`, `app/logs/page.tsx:147` | ค่า default `admin1234` ถูกแสดงไว้ในหน้าเว็บ — ใครเห็นก็รู้คีย์ ควรลบ hint ออกจาก UI และบังคับตั้งค่า `ADMIN_KEY` |
| 3 | `/api/logs` POST ไม่ต้อง auth | `app/api/logs/route.ts:77-102` | ใครก็ spam เข้า `audit_logs` ได้ ไม่มี rate limit ควรกำหนดสิทธิ์ (ต้อง login หรือมี admin key) |
| 4 | Error message leak | login:94, register:107, transactions:81/163/107/159, logs:67/100, reports:66 | คืน `error.message` ไปให้ client ตรงๆ เสี่ยงเผยโครงสร้าง DB ควร log ไว้ฝั่ง server แล้วคืนข้อความ generic |
| 5 | CORS `*` ทุก route | ทุกไฟล์ OPTIONS handler | ร่วมกับ Bearer token ใน header ทำให้ site อื่นส่ง request ได้ ควรจำกัด origin ให้เฉพาะที่รู้จัก |
| 6 | ไม่มี rate limit บน login/register | `app/api/auth/login/route.ts`, `register/route.ts` | เสี่ยง brute force / account enumeration ควรเพิ่ม rate limit |
| 7 | เปรียบเทียบ admin key ด้วย `!==` | `app/api/logs/route.ts:16` | เสี่ยง timing attack ควรใช้ `crypto.timingSafeEqual` |

## 🟡 ปัญหาปานกลาง

| # | ปัญหา | ตำแหน่ง | คำแนะนำ |
|---|-------|---------|----------|
| 8 | JWT ยัง valid หลัง logout | `app/api/auth/logout/route.ts` | แค่ล้าง cookie — token ยังใช้ได้ 7 วัน ควรมี token blacklist/version หรือ TTL สั้นลง |
| 9 | `/api/auth/me` ตก DB แต่คืน 200 | `app/api/auth/me/route.ts:32-37` | catch block คืน `{ user: authUser }` จาก JWT แทน ทำให้ client คิดว่าได้ข้อมูลล่าสุด ทั้งที่จริงคือ token เก่า ควรคืน 500 |
| 10 | Summary ไม่สนใจ filter | `app/api/transactions/route.ts:54-61` | ยอดรวมคำนวณแบบ all-time ไม่ว่ากรอง type/date/category อาจทำให้ client สับสน |
| 11 | `limit` ไม่มี upper bound + ไม่มี pagination | `app/api/logs/route.ts:24`, `transactions/route.ts` | ส่ง `limit=999999999` ได้ เสี่ยง DoS ควร cap (เช่น 200) และเพิ่ม pagination |
| 12 | ตัดวันด้วย UTC | transactions POST/PUT: `new Date().toISOString().split('T')[0]` | หลังเที่ยงคืนบ้านเรา (UTC+7) จะได้วันผิด ควรใช้ local date หรือรับจาก client |
| 13 | Logout log ใช้ getAuthUser แต่ log เองไม่ auth | `logout/route.ts:6` | ขาด consistency: login ต้อง auth ทุกครั้ง แต่ POST /api/logs ไม่ต้อง |

## 🟢 ปัญหาเล็กน้อย

| # | ปัญหา | ตำแหน่ง |
|---|-------|---------|
| 14 | Duplicate OPTIONS/CORS handler 7 จุด | ทุก route ยกเว้น `me` — ควรย้ายเป็น middleware |
| 15 | IP/UserAgent extraction ซ้ำ 5 จุด | login, register, logout, transactions ×2, logs — ควรแยก helper |
| 16 | Validation transactions POST/PUT ซ้ำกัน | `transactions/route.ts` + `[id]/route.ts` — extract เป็น function ร่วม |
| 17 | `catch (error: any)` + `params?: any[]` | ทั่วทั้งโปรเจกต์ ขาด typing |
| 18 | JWT ฝัง fname/lname | `lib/auth.ts:9-10` — token stale เมื่อแก้โปรไฟล์ ควรเก็บแค่ userId แล้ว query ใหม่ |
| 19 | ไม่มี email verification / password reset | ทั้งระบบ |
| 20 | `POST /api/logs` ไม่มี size limit บน details | `app/api/logs/route.ts:81` |

## สิ่งที่ทำได้ดี

- SQL parameterized ทุกจุด — ปลอดภัยจาก SQL injection
- แยก connection pool สำหรับ serverless + dev hot-reload อย่างถูกวิธี (`lib/db.ts`)
- bcrypt ใช้ salt rounds 10 + ตรวจสอบ user ว่าเป็นของตัวเอง (user_id) ทุก operation
- Schema มี index, FK constraint, CHECK constraint ครบ
- `logEvent` catch error ไว้ไม่บล็อก API หลัก

## ลำดับแนะนำการแก้ไข

1. ลบ fallback secrets + บังคับ env ใน production
2. เอา admin key default ออกจาก UI
3. ไม่คืน `error.message` ให้ client
4. เพิ่ม auth + rate limit ให้ `/api/logs` POST
5. CORS middleware + helper ที่ใช้ร่วมกัน
