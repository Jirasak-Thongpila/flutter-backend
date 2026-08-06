# 📊 Daily Accounting REST API

เอกสารคู่มือการใช้งาน **RESTful API Backend** สำหรับแอปพลิเคชันจัดการบัญชีรายรับ-รายจ่ายส่วนบุคคล (Daily Accounting) พัฒนาด้วย **Next.js 16 (App Router)**, **TypeScript**, **Bun** และ **Neon Serverless PostgreSQL** รองรับการเชื่อมต่อกับ **Flutter (Mobile / Web / Desktop)** และ Web Frontends ทุกแพลตฟอร์ม

---

## 📋 สารบัญ (Table of Contents)

- [✨ คุณสมบัติเด่น (Features)](#-คุณสมบัติเด่น-features)
- [🛠 เทคโนโลยีที่ใช้ (Tech Stack)](#-เทคโนโลยีที่ใช้-tech-stack)
- [📁 โครงสร้างโปรเจกต์ (Project Structure)](#-โครงสร้างโปรเจกต์-project-structure)
- [⚙️ ตัวแปรสภาพแวดล้อม (Environment Variables)](#️-ตัวแปรสภาพแวดล้อม-environment-variables)
- [🚀 วิธีการติดตั้งและเริ่มต้นใช้งาน (Getting Started)](#-วิธีการติดตั้งและเริ่มต้นใช้งาน-getting-started)
- [🗄 การตั้งค่าฐานข้อมูล (Database Setup)](#-การตั้งค่าฐานข้อมูล-database-setup)
- [🔑 รูปแบบ Header และโครงสร้าง Response มาตรฐาน](#-รูปแบบ-header-และโครงสร้าง-response-มาตรฐาน)
- [🔌 เอกสาร API (API Reference)](#-เอกสาร-api-api-reference)
  - [1. ระบบยืนยันตัวตน (Authentication API)](#1-ระบบยืนยันตัวตน-authentication-api)
  - [2. ระบบจัดการรายรับ-รายจ่าย (Transactions API)](#2-ระบบจัดการรายรับ-รายจ่าย-transactions-api)
  - [3. หมวดหมู่และรายงานสรุป (Categories & Analytics API)](#3-หมวดหมู่และรายงานสรุป-categories--analytics-api)
- [📱 คู่มือการนำไปใช้กับ Flutter (Flutter Integration Guide)](#-คู่มือการนำไปใช้กับ-flutter-flutter-integration-guide)
- [☁️ การ Deploy ขึ้น Vercel (Deployment)](#️-การ-deploy-ขึ้น-vercel-deployment)
- [📜 License](#-license)

---

## ✨ คุณสมบัติเด่น (Features)

- **JWT Authentication**: ยืนยันตัวตนผ่าน Bearer Token Header (`Authorization: Bearer <token>`) และรองรับ HTTP-Only Cookie
- **Token Revocation on Logout**: Token ทั้งหมดถูกเพิกถอนทันทีเมื่อออกจากระบบ (`token_version` ตรวจสอบกับฐานข้อมูล) — token เก่าใช้ต่อไม่ได้
- **Rate Limiting & Security**: จำกัด Request สำหรับ Auth Endpoints (ป้องกัน Brute Force) ด้วย Upstash Redis (fallback เป็น in-memory ใน dev) และจัดการ CORS แบบไดนามิก
- **Complete Transactions CRUD**: เพิ่ม, ดึงรายการ, แก้ไข และลบรายการรายรับ-รายจ่าย พร้อมคำนวณยอดรวมคงเหลืออัตโนมัติ
- **Multi-criteria Filtering**: คัดกรองข้อมูลตามประเภท (`income` / `expense`), หมวดหมู่, หรือช่วงวันที่ (`startDate` - `endDate`)
- **Pagination**: ดึงรายการแบบแบ่งหน้า ผ่าน query `page` และ `limit` (สูงสุด 200 ต่อหน้า)
- **Monthly Analytics**: รายงานสรุปภาพรวมการเงินและคำนวณสัดส่วนรายจ่ายแยกตามหมวดหมู่ประจำเดือน

---

## 🛠 เทคโนโลยีที่ใช้ (Tech Stack)

- **Runtime & Package Manager**: [Bun](https://bun.sh/) / Node.js (v18+)
- **Framework**: Next.js 16 (App Router, Route Handlers, Turbopack)
- **Language**: TypeScript
- **Database**: Neon (Serverless PostgreSQL)
- **Database Driver**: `@neondatabase/serverless`
- **Security & Auth**: JWT (`jsonwebtoken`), Password Hashing (`bcryptjs`)

---

## 📁 โครงสร้างโปรเจกต์ (Project Structure)

```
backend/
├── app/
│   ├── route.ts                         # GET / (API Status & Endpoint Overview)
│   ├── logs/page.tsx                    # Admin Dashboard ดู Audit Logs (ต้องใช้ Admin Key)
│   └── api/
│       ├── auth/
│       │   ├── login/route.ts           # POST /api/auth/login
│       │   ├── register/route.ts        # POST /api/auth/register
│       │   ├── logout/route.ts          # POST /api/auth/logout
│       │   └── me/route.ts              # GET /api/auth/me
│       ├── transactions/
│       │   ├── route.ts                 # GET, POST /api/transactions
│       │   └── [id]/route.ts            # PUT, DELETE /api/transactions/:id
│       ├── categories/
│       │   └── route.ts                 # GET /api/categories (prerendered static)
│       ├── logs/
│       │   └── route.ts                 # GET, POST /api/logs (Audit Logs, ต้องใช้ Admin Key)
│       └── reports/
│           └── summary/route.ts         # GET /api/reports/summary
├── lib/
│   ├── auth.ts                          # สร้าง/ตรวจสอบ JWT + ตรวจ token_version (revoke หลัง logout)
│   ├── db.ts                            # Neon Serverless client (HTTP, cached)
│   ├── logger.ts                        # บันทึก Audit Log ลงตาราง audit_logs
│   └── utils.ts                         # getClientInfo, errorResponse, validateTransactionPayload
├── proxy.ts                             # Centralized CORS, Rate Limiting (Upstash) & Preflight
├── next.config.js                       # Next.js Config
├── schema.sql                           # สคริปต์ SQL สร้างตารางใน Neon Database
├── vercel.json                          # กำหนด Region (sin1 - Singapore)
├── .env.example                         # แม่แบบตัวแปรสภาพแวดล้อม
└── package.json                         # Dependencies & Scripts
```

---

## ⚙️ ตัวแปรสภาพแวดล้อม (Environment Variables)

สร้างไฟล์ `.env` ไว้ที่ Root directory ของโปรเจกต์:

| ชื่อตัวแปร | คำอธิบาย | ตัวอย่างค่า |
| :--- | :--- | :--- |
| `DATABASE_URL` | Connection String สำหรับ Neon Postgres Database (แนะนำใช้ host แบบ pooled `-pooler` สำหรับ production) | `postgresql://user:pass@ep-xyz-pooler.neon.tech/neondb?sslmode=require` |
| `JWT_SECRET` | คีย์สำหรับสร้างและตรวจสอบความถูกต้องของ JWT Token (บังคับ — ถ้าไม่ตั้ง เซิร์ฟเวอร์จะไม่เริ่มทำงาน) | `your-super-secret-jwt-key` |
| `ADMIN_KEY` | รหัสผ่านสำหรับดู Audit Logs ที่ `/logs` และ `/api/logs` (ใช้ header `x-admin-key`) | `openssl rand -hex 16` |
| `UPSTASH_REDIS_REST_URL` | (Optional) URL ของ Upstash Redis สำหรับ Rate Limiting แบบ distributed — ถ้าไม่ตั้งจะใช้ in-memory limiter (เหมาะ dev เท่านั้น) | `https://xxx.upstash.io` |
| `UPSTASH_REDIS_REST_TOKEN` | (Optional) Token ของ Upstash Redis | `AX_xxxxx` |
| `ALLOWED_ORIGINS` | (Optional) รายชื่อ Domain ที่อนุญาตให้ทำ CORS (คั่นด้วย comma) — ถ้าไม่ตั้งจะอนุญาตทุก origin (`*`) เหมาะสำหรับ API ที่ให้เพื่อนๆ ใช้งาน | `https://myapp.com,http://localhost:3000` |

---

## 🚀 วิธีการติดตั้งและเริ่มต้นใช้งาน (Getting Started)

### 1. ติดตั้ง Dependencies
```bash
bun install
# หรือ npm install
```

### 2. ตั้งค่าไฟล์ `.env`
คัดลอกไฟล์ `.env.example` เป็น `.env` แล้วระบุค่า `DATABASE_URL` และ `JWT_SECRET`:
```bash
cp .env.example .env
```

### 3. รันเซิร์ฟเวอร์ในโหมดพัฒนา (Development Mode)
```bash
bun dev
# หรือ npm run dev
```
ระบบจะเปิดบริการที่: `http://localhost:3000`

---

## 🗄 การตั้งค่าฐานข้อมูล (Database Setup)

คัดลอกคำสั่ง SQL จากไฟล์ [`schema.sql`](./schema.sql) นำไปรันใน **Neon SQL Editor** เพื่อสร้างตาราง:
- `users`: เก็บข้อมูลผู้ใช้และรหัสผ่านที่ hash แล้ว (พร้อมคอลัมน์ `token_version` สำหรับเพิกถอน token เมื่อ logout)
- `transactions`: เก็บรายการรายรับ-รายจ่าย
- `audit_logs`: เก็บประวัติการใช้งาน (login, logout, CRUD รายการ)

สคริปต์เขียนให้รันซ้ำได้ (`IF NOT EXISTS`) — ถ้ามีข้อมูลอยู่แล้วก็รันซ้ำได้โดยไม่ลบข้อมูลเดิม เวลาเพิ่มคอลัมน์ใหม่ (เช่น `token_version`) ก็แค่รันใหม่อีกครั้ง

> **สำคัญ**: สำหรับ production บน Vercel ให้ใช้ **pooled endpoint** (host ที่มี `-pooler`) ของ Neon เพื่อรองรับ connection จำนวนมาก สลับกลับไปใช้ host ตรง (direct) เท่านั้นเมื่อทำ migration ผ่านเครื่องมือที่ต้องมี session เดียวกัน

---

## 🔑 รูปแบบ Header และโครงสร้าง Response มาตรฐาน

### Request Header มาตรฐาน
สำหรับ Endpoint ที่ต้องยืนยันตัวตน ให้แนบ Header ดังนี้:
```http
Authorization: Bearer <your_jwt_token>
Content-Type: application/json
```

### โครงสร้าง Response เมื่อเกิดข้อผิดพลาด (Error Response Format)
เมื่อเกิด error API จะตอบกลับด้วย HTTP Status Code ที่เหมาะสม (400, 401, 403, 404, 429, 500) พร้อมโครงสร้าง JSON:
```json
{
  "error": "ข้อความอธิบายสาเหตุของข้อผิดพลาด"
}
```

### HTTP Status Codes ที่พบบ่อย
- `200 OK`: ทำรายการสำเร็จ
- `201 Created`: สร้างข้อมูลใหม่สำเร็จ
- `400 Bad Request`: ข้อมูลที่ส่งมาไม่ถูกต้อง (Invalid payload)
- `401 Unauthorized`: ไม่ได้แนบ Token หรือ Token หมดอายุ
- `403 Forbidden`: ไม่มีสิทธิ์เข้าถึงข้อมูล
- `404 Not Found`: ไม่พบข้อมูลที่ต้องการ
- `429 Too Many Requests`: ส่ง Request ถี่เกินไป (Rate Limit)
- `500 Internal Server Error`: เกิดข้อผิดพลาดฝั่งเซิร์ฟเวอร์

---

## 🔌 เอกสาร API (API Reference)

### Base URL
- **Local**: `http://localhost:3000`
- **Production**: `https://flutter-backend-iota.vercel.app`

---

### 1. ระบบยืนยันตัวตน (Authentication API)

#### 1.1 สมัครสมาชิก (Register User)
สร้างบัญชีผู้ใช้ใหม่ในระบบ

- **Method / Endpoint**: `POST /api/auth/register`
- **Auth Required**: ❌ ไม่ต้องมี
- **Rate Limit**: 100 requests / minute (ต่อ IP ต่อ endpoint, คิดแบบ sliding window)

**Request Body**:
```json
{
  "fname": "สมชาย",
  "lname": "ดีใจ",
  "email": "somchai@example.com",
  "password": "password123"
}
```

**Response (201 Created)**:
```json
{
  "message": "User registered successfully",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "e3b0c442-98fc-42c2-8419-482d8c36b856",
    "fname": "สมชาย",
    "lname": "ดีใจ",
    "email": "somchai@example.com"
  }
}
```

**cURL Example**:
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "fname": "สมชาย",
    "lname": "ดีใจ",
    "email": "somchai@example.com",
    "password": "password123"
  }'
```

---

#### 1.2 เข้าสู่ระบบ (Login User)
ตรวจสอบรหัสผ่านและรับ JWT Token สำหรับใช้เข้าถึง API อื่นๆ

- **Method / Endpoint**: `POST /api/auth/login`
- **Auth Required**: ❌ ไม่ต้องมี
- **Rate Limit**: 100 requests / minute (ต่อ IP ต่อ endpoint, คิดแบบ sliding window)

**Request Body**:
```json
{
  "email": "somchai@example.com",
  "password": "password123"
}
```

**Response (200 OK)**:
```json
{
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "e3b0c442-98fc-42c2-8419-482d8c36b856",
    "fname": "สมชาย",
    "lname": "ดีใจ",
    "email": "somchai@example.com"
  }
}
```

**cURL Example**:
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "somchai@example.com",
    "password": "password123"
  }'
```

---

#### 1.3 ดึงข้อมูลผู้ใช้ปัจจุบัน (Get Profile)
เรียกดูข้อมูลโปรไฟล์ของผู้ใช้ที่ล็อกอินอยู่

- **Method / Endpoint**: `GET /api/auth/me`
- **Auth Required**: ✅ `Authorization: Bearer <token>`

**Response (200 OK)**:
```json
{
  "user": {
    "id": "e3b0c442-98fc-42c2-8419-482d8c36b856",
    "fname": "สมชาย",
    "lname": "ดีใจ",
    "email": "somchai@example.com",
    "created_at": "2026-08-05T12:00:00.000Z"
  }
}
```

**cURL Example**:
```bash
curl -X GET http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer <TOKEN>"
```

---

#### 1.4 ออกจากระบบ (Logout User)
ออกจากระบบ — เพิกถอน token ปัจจุบันทั้งหมด (บังคับให้ token เก่าใช้ไม่ได้ทันที) พร้อมล้าง Cookie

- **Method / Endpoint**: `POST /api/auth/logout`
- **Auth Required**: ❌ ไม่ต้องมี (เรียกตอนล็อกอินอยู่ก็ได้)

**Response (200 OK)**:
```json
{
  "message": "Logout successful"
}
```

**cURL Example**:
```bash
curl -X POST http://localhost:3000/api/auth/logout
```

---

### 2. ระบบจัดการรายรับ-รายจ่าย (Transactions API)

#### 2.1 ดึงรายการบัญชีและสรุปยอดรวม (List Transactions & Summary)
ดึงรายการรายรับ-รายจ่ายของผู้ใช้ พร้อมคำนวณยอดรวม `totalIncome`, `totalExpense` และ `balance`

- **Method / Endpoint**: `GET /api/transactions`
- **Auth Required**: ✅ `Authorization: Bearer <token>`
- **Query Parameters**:
  - `type` *(optional)*: `income` หรือ `expense`
  - `startDate` *(optional)*: รูปแบบ `YYYY-MM-DD`
  - `endDate` *(optional)*: รูปแบบ `YYYY-MM-DD`
  - `category` *(optional)*: ชื่อหมวดหมู่ (ค้นหาแบบ Partial match)
  - `page` *(optional)*: หน้าที่ต้องการ (เริ่ม 1)
  - `limit` *(optional)*: จำนวนต่อหน้า (ค่าเริ่มต้น 50, สูงสุด 200)

**Response (200 OK)**:
```json
{
  "summary": {
    "totalIncome": 45000.00,
    "totalExpense": 12500.50,
    "balance": 32499.50
  },
  "pagination": {
    "page": 1,
    "limit": 50,
    "totalItems": 120,
    "totalPages": 3
  },
  "transactions": [
    {
      "id": "7a9b1c2d-3e4f-5a6b-7c8d-9e0f1a2b3c4d",
      "user_id": "e3b0c442-98fc-42c2-8419-482d8c36b856",
      "type": "expense",
      "amount": "150.00",
      "category": "อาหารและเครื่องดื่ม",
      "description": "มื้อเที่ยง",
      "date": "2026-08-05",
      "created_at": "2026-08-05T12:30:00.000Z",
      "updated_at": "2026-08-05T12:30:00.000Z"
    }
  ]
}
```

> ยอดรวมใน `summary` คำนวณจากรายการทั้งหมดที่ตรงกับตัวกรอง (ไม่ใช่แค่หน้าที่แสดง)

**cURL Example**:
```bash
# ดึงรายการทั้งหมด (หน้าแรก, 50 รายการ)
curl -X GET http://localhost:3000/api/transactions \
  -H "Authorization: Bearer <TOKEN>"

# กรองเฉพาะรายจ่ายหมวดอาหาร เดือนสิงหาคม 2026 หน้า 2
curl -X GET "http://localhost:3000/api/transactions?type=expense&category=อาหาร&startDate=2026-08-01&endDate=2026-08-31&page=2&limit=50" \
  -H "Authorization: Bearer <TOKEN>"
```

---

#### 2.2 เพิ่มรายการใหม่ (Create Transaction)
บันทึกรายการรายรับหรือรายจ่ายใหม่

- **Method / Endpoint**: `POST /api/transactions`
- **Auth Required**: ✅ `Authorization: Bearer <token>`

**Request Body**:
```json
{
  "type": "expense",
  "amount": 250.00,
  "category": "อาหารและเครื่องดื่ม",
  "description": "ทานอาหารเย็นกับเพื่อน",
  "date": "2026-08-05"
}
```

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `type` | String | Yes | ต้องเป็น `"income"` หรือ `"expense"` |
| `amount` | Number | Yes | จำนวนเงิน (ต้องมากกว่า 0) |
| `category` | String | Yes | ชื่อหมวดหมู่ |
| `description` | String | No | รายละเอียดเพิ่มเติม |
| `date` | String | No | วันที่รูปแบบ `YYYY-MM-DD` (หากไม่ระบุจะใช้วันปัจจุบัน) |

**Response (201 Created)**:
```json
{
  "message": "Transaction created successfully",
  "transaction": {
    "id": "7a9b1c2d-3e4f-5a6b-7c8d-9e0f1a2b3c4d",
    "user_id": "e3b0c442-98fc-42c2-8419-482d8c36b856",
    "type": "expense",
    "amount": "250.00",
    "category": "อาหารและเครื่องดื่ม",
    "description": "ทานอาหารเย็นกับเพื่อน",
    "date": "2026-08-05",
    "created_at": "2026-08-05T18:00:00.000Z"
  }
}
```

**cURL Example**:
```bash
curl -X POST http://localhost:3000/api/transactions \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "expense",
    "amount": 250.00,
    "category": "อาหารและเครื่องดื่ม",
    "description": "ทานอาหารเย็นกับเพื่อน",
    "date": "2026-08-05"
  }'
```

---

#### 2.3 แก้ไขรายการ (Update Transaction)
แก้ไขข้อมูลรายการรายรับ-รายจ่ายตาม `id`

- **Method / Endpoint**: `PUT /api/transactions/:id`
- **Auth Required**: ✅ `Authorization: Bearer <token>`

**Request Body**:
```json
{
  "type": "expense",
  "amount": 300.00,
  "category": "อาหารและเครื่องดื่ม",
  "description": "ทานอาหารเย็น (แก้ไขยอด)",
  "date": "2026-08-05"
}
```

**Response (200 OK)**:
```json
{
  "message": "Transaction updated successfully",
  "transaction": {
    "id": "7a9b1c2d-3e4f-5a6b-7c8d-9e0f1a2b3c4d",
    "type": "expense",
    "amount": "300.00",
    "category": "อาหารและเครื่องดื่ม",
    "description": "ทานอาหารเย็น (แก้ไขยอด)",
    "date": "2026-08-05",
    "updated_at": "2026-08-05T18:30:00.000Z"
  }
}
```

**cURL Example**:
```bash
curl -X PUT http://localhost:3000/api/transactions/7a9b1c2d-3e4f-5a6b-7c8d-9e0f1a2b3c4d \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "expense",
    "amount": 300.00,
    "category": "อาหารและเครื่องดื่ม",
    "description": "ทานอาหารเย็น (แก้ไขยอด)",
    "date": "2026-08-05"
  }'
```

---

#### 2.4 ลบรายการ (Delete Transaction)
ลบรายการรายรับ-รายจ่ายตาม `id`

- **Method / Endpoint**: `DELETE /api/transactions/:id`
- **Auth Required**: ✅ `Authorization: Bearer <token>`

**Response (200 OK)**:
```json
{
  "message": "Transaction deleted successfully",
  "id": "7a9b1c2d-3e4f-5a6b-7c8d-9e0f1a2b3c4d"
}
```

**cURL Example**:
```bash
curl -X DELETE http://localhost:3000/api/transactions/7a9b1c2d-3e4f-5a6b-7c8d-9e0f1a2b3c4d \
  -H "Authorization: Bearer <TOKEN>"
```

---

### 3. หมวดหมู่และรายงานสรุป (Categories & Analytics API)

#### 3.1 ดึงรายการหมวดหมู่สำเร็จรูป (Get Categories)
ดึงชุดหมวดหมู่มาตรฐานพร้อมไอคอนสำหรับแสดงผลใน Frontend / Flutter

- **Method / Endpoint**: `GET /api/categories`
- **Auth Required**: ❌ ไม่ต้องมี

**Response (200 OK)**:
```json
{
  "income": [
    { "id": "salary", "name": "เงินเดือน", "icon": "payments" },
    { "id": "business", "name": "ธุรกิจส่วนตัว", "icon": "storefront" },
    { "id": "investment", "name": "การลงทุน", "icon": "trending_up" },
    { "id": "freelance", "name": "งานฟรีแลนซ์", "icon": "work" },
    { "id": "gift", "name": "ของขวัญ / โบนัส", "icon": "card_giftcard" },
    { "id": "other_income", "name": "รายได้อื่นๆ", "icon": "add_circle" }
  ],
  "expense": [
    { "id": "food", "name": "อาหารและเครื่องดื่ม", "icon": "restaurant" },
    { "id": "transport", "name": "การเดินทาง / น้ำมัน", "icon": "directions_car" },
    { "id": "shopping", "name": "ช้อปปิ้ง", "icon": "shopping_bag" },
    { "id": "bills", "name": "ค่าน้ำ/ค่าไฟ/เน็ต", "icon": "receipt_long" },
    { "id": "housing", "name": "ค่าบ้าน / ค่าเช่า", "icon": "home" },
    { "id": "entertainment", "name": "ความบันเทิง", "icon": "movie" },
    { "id": "health", "name": "สุขภาพ / ยา", "icon": "medical_services" },
    { "id": "education", "name": "การศึกษา", "icon": "school" },
    { "id": "other_expense", "name": "รายจ่ายอื่นๆ", "icon": "remove_circle" }
  ]
}
```

**cURL Example**:
```bash
curl -X GET http://localhost:3000/api/categories
```

---

#### 3.2 ดึงรายงานสรุปประจำเดือนและสัดส่วนหมวดหมู่ (Get Reports Summary)
สรุปยอดรวมรายรับ รายจ่าย คงเหลือ และคำนวณสัดส่วนค่าใช้จ่ายแยกตามหมวดหมู่ประจำเดือน เหมาะสำหรับนำไปวาด กราฟวงกลม (Pie Chart) หรือ แผนภูมิแท่ง (Bar Chart)

- **Method / Endpoint**: `GET /api/reports/summary`
- **Auth Required**: ✅ `Authorization: Bearer <token>`
- **Query Parameters**:
  - `month` *(optional)*: รูปแบบ `YYYY-MM` (หากไม่ระบุจะสรุปแบบทุกช่วงเวลา — response `month` จะเป็น `"all"`)

**Response (200 OK)**:
```json
{
  "month": "2026-08",
  "summary": {
    "totalIncome": 50000.00,
    "totalExpense": 15000.00,
    "balance": 35000.00
  },
  "categoryBreakdown": [
    {
      "category": "อาหารและเครื่องดื่ม",
      "type": "expense",
      "total": 4500.00,
      "count": 20
    },
    {
      "category": "การเดินทาง / น้ำมัน",
      "type": "expense",
      "total": 2500.00,
      "count": 8
    }
  ]
}
```

**cURL Example**:
```bash
curl -X GET "http://localhost:3000/api/reports/summary?month=2026-08" \
  -H "Authorization: Bearer <TOKEN>"
```

---

#### 3.3 ตรวจสอบสถานะ API (API Status Overview)
- **Method / Endpoint**: `GET /`
- **Auth Required**: ❌ ไม่ต้องมี

**Response (200 OK)**:
```json
{
  "status": "online",
  "message": "Daily Accounting REST API Server for Flutter Frontend",
  "version": "1.2.0",
  "endpoints": { ... }
}
```

---

## 📱 คู่มือการนำไปใช้กับ Flutter (Flutter Integration Guide)

ตัวอย่างการเขียน `ApiService` สำหรับแอปพลิเคชัน Flutter:

### 1. เพิ่ม Dependencies ใน `pubspec.yaml`
```yaml
dependencies:
  flutter:
    sdk: flutter
  http: ^1.2.0
  flutter_secure_storage: ^9.0.0
```

### 2. ซอร์สโค้ด `lib/services/api_service.dart`

```dart
import 'dart:convert';
import 'package:http/http.dart' as http;

/// Service สำหรับเชื่อมต่อ REST API ของ Daily Accounting Backend
class ApiService {
  // Base URL (สามารถกำหนดผ่าน --dart-define=API_BASE_URL=... ได้)
  // - Production: https://flutter-backend-iota.vercel.app/api
  // - Android Emulator: http://10.0.2.2:3000/api
  // - iOS Simulator / Web: http://localhost:3000/api
  static const String baseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'https://flutter-backend-iota.vercel.app/api',
  );

  /// Helper สำหรับสร้าง HTTP Header พร้อม Bearer Token (ถ้ามี)
  static Map<String, String> _headers([String? token]) {
    return {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      if (token != null && token.isNotEmpty) 'Authorization': 'Bearer $token',
    };
  }

  /// Helper ดึงข้อความ Error จาก Server Response
  static String _parseErrorMessage(http.Response response) {
    if (response.statusCode == 401) return 'Unauthorized: Token หมดอายุหรือไม่มีสิทธิ์เข้าถึง';
    try {
      final data = jsonDecode(response.body);
      if (data is Map && data['error'] != null) return data['error'].toString();
    } catch (_) {}
    return 'เกิดข้อผิดพลาดจากเซิร์ฟเวอร์ (${response.statusCode})';
  }

  // ---------------------------------------------------------------------------
  // 1. Authentication Endpoints
  // ---------------------------------------------------------------------------

  /// Register new user (`POST /api/auth/register`)
  static Future<Map<String, dynamic>> register({
    required String fname,
    required String lname,
    required String email,
    required String password,
  }) async {
    final response = await http.post(
      Uri.parse('$baseUrl/auth/register'),
      headers: _headers(),
      body: jsonEncode({
        'fname': fname,
        'lname': lname,
        'email': email,
        'password': password,
      }),
    );

    if (response.statusCode == 201 || response.statusCode == 200) {
      final data = jsonDecode(response.body);
      return {
        'token': data['token'],
        'user': UserModel.fromJson(data['user']),
      };
    } else {
      throw Exception(_parseErrorMessage(response));
    }
  }

  /// Login user (`POST /api/auth/login`)
  static Future<Map<String, dynamic>> login({
    required String email,
    required String password,
  }) async {
    final response = await http.post(
      Uri.parse('$baseUrl/auth/login'),
      headers: _headers(),
      body: jsonEncode({
        'email': email,
        'password': password,
      }),
    );

    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      return {
        'token': data['token'],
        'user': UserModel.fromJson(data['user']),
      };
    } else {
      throw Exception(_parseErrorMessage(response));
    }
  }

  /// Get authenticated user profile (`GET /api/auth/me`)
  static Future<UserModel> getMe(String token) async {
    final response = await http.get(
      Uri.parse('$baseUrl/auth/me'),
      headers: _headers(token),
    );

    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      return UserModel.fromJson(data['user']);
    } else {
      throw Exception(_parseErrorMessage(response));
    }
  }

  /// Server-side Logout & Token Revocation (`POST /api/auth/logout`)
  static Future<bool> logout(String token) async {
    final response = await http.post(
      Uri.parse('$baseUrl/auth/logout'),
      headers: _headers(token),
    );

    if (response.statusCode == 200) {
      return true;
    } else {
      throw Exception(_parseErrorMessage(response));
    }
  }

  // ---------------------------------------------------------------------------
  // 2. Categories & Analytics Endpoints
  // ---------------------------------------------------------------------------

  /// Get predefined standard categories (`GET /api/categories`)
  static Future<Map<String, List<CategoryModel>>> getCategories() async {
    final response = await http.get(
      Uri.parse('$baseUrl/categories'),
      headers: _headers(),
    );

    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      final List incomeJson = data['income'] ?? [];
      final List expenseJson = data['expense'] ?? [];

      return {
        'income': incomeJson.map((e) => CategoryModel.fromJson(e)).toList(),
        'expense': expenseJson.map((e) => CategoryModel.fromJson(e)).toList(),
      };
    } else {
      throw Exception(_parseErrorMessage(response));
    }
  }

  /// Get monthly summary and category breakdown (`GET /api/reports/summary`)
  static Future<Map<String, dynamic>> getReportsSummary({
    required String token,
    String? month, // Format: YYYY-MM or null/empty for all-time
  }) async {
    final queryParams = <String, String>{};
    if (month != null && month.isNotEmpty) {
      queryParams['month'] = month;
    }

    final uri = Uri.parse('$baseUrl/reports/summary').replace(
      queryParameters: queryParams.isNotEmpty ? queryParams : null,
    );

    final response = await http.get(uri, headers: _headers(token));

    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      final List breakdownJson = data['categoryBreakdown'] ?? [];

      return {
        'month': data['month'] ?? month ?? 'all',
        'summary': SummaryModel.fromJson(data['summary'] ?? {}),
        'categoryBreakdown': breakdownJson.map((e) => CategoryBreakdownModel.fromJson(e)).toList(),
      };
    } else {
      throw Exception(_parseErrorMessage(response));
    }
  }

  // ---------------------------------------------------------------------------
  // 3. Transactions CRUD Endpoints
  // ---------------------------------------------------------------------------

  /// Get list of transactions and summary (`GET /api/transactions`)
  /// Supports optional filters: type, startDate, endDate, category, page, limit
  static Future<Map<String, dynamic>> getTransactions({
    required String token,
    String? type,
    String? startDate,
    String? endDate,
    String? category,
    int? page,
    int? limit,
  }) async {
    final queryParams = <String, String>{};
    if (type != null && type.isNotEmpty) queryParams['type'] = type;
    if (startDate != null && startDate.isNotEmpty) queryParams['startDate'] = startDate;
    if (endDate != null && endDate.isNotEmpty) queryParams['endDate'] = endDate;
    if (category != null && category.isNotEmpty) queryParams['category'] = category;
    if (page != null && page > 0) queryParams['page'] = page.toString();
    if (limit != null && limit > 0) queryParams['limit'] = limit.toString();

    final uri = Uri.parse('$baseUrl/transactions').replace(
      queryParameters: queryParams.isNotEmpty ? queryParams : null,
    );

    final response = await http.get(uri, headers: _headers(token));

    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      final List listJson = data['transactions'] ?? [];

      return {
        'summary': SummaryModel.fromJson(data['summary'] ?? {}),
        'pagination': data['pagination'],
        'transactions': listJson.map((e) => TransactionModel.fromJson(e)).toList(),
      };
    } else {
      throw Exception(_parseErrorMessage(response));
    }
  }

  /// Create new transaction (`POST /api/transactions`)
  static Future<TransactionModel> createTransaction({
    required String token,
    required String type,
    required double amount,
    required String category,
    String? description,
    String? date,
  }) async {
    final response = await http.post(
      Uri.parse('$baseUrl/transactions'),
      headers: _headers(token),
      body: jsonEncode({
        'type': type,
        'amount': amount,
        'category': category,
        'description': description ?? '',
        if (date != null && date.isNotEmpty) 'date': date,
      }),
    );

    if (response.statusCode == 201 || response.statusCode == 200) {
      final data = jsonDecode(response.body);
      return TransactionModel.fromJson(data['transaction']);
    } else {
      throw Exception(_parseErrorMessage(response));
    }
  }

  /// Update existing transaction (`PUT /api/transactions/:id`)
  static Future<TransactionModel> updateTransaction({
    required String token,
    required String id,
    required String type,
    required double amount,
    required String category,
    String? description,
    String? date,
  }) async {
    final response = await http.put(
      Uri.parse('$baseUrl/transactions/$id'),
      headers: _headers(token),
      body: jsonEncode({
        'type': type,
        'amount': amount,
        'category': category,
        'description': description ?? '',
        if (date != null && date.isNotEmpty) 'date': date,
      }),
    );

    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      return TransactionModel.fromJson(data['transaction']);
    } else {
      throw Exception(_parseErrorMessage(response));
    }
  }

  /// Delete transaction (`DELETE /api/transactions/:id`)
  static Future<bool> deleteTransaction({
    required String token,
    required String id,
  }) async {
    final response = await http.delete(
      Uri.parse('$baseUrl/transactions/$id'),
      headers: _headers(token),
    );

    if (response.statusCode == 200) {
      return true;
    } else {
      throw Exception(_parseErrorMessage(response));
    }
  }
}
```

---

## ☁️ การ Deploy ขึ้น Vercel (Deployment)

โปรเจกต์นี้รองรับการ Deploy บน **Vercel** แบบ Serverless ทันที:

1. **Push โค้ดลง Git Repository**:
   ```bash
   git add .
   git commit -m "Deploy daily accounting backend"
   git push origin main
   ```
2. **Import โปรเจกต์ใน Vercel Dashboard**:
   - เชื่อมต่อกับ Repository ใน [vercel.com](https://vercel.com)
3. **ตั้งค่า Environment Variables** (Project → Settings → Environment Variables):
   - `DATABASE_URL` — ใช้ pooled endpoint (`-pooler`) สำหรับ production
   - `JWT_SECRET` — คีย์ 32+ ตัวอักษรสุ่ม
   - `ADMIN_KEY` — รหัสสำหรับดู Audit Logs (สุ่มด้วย `openssl rand -hex 16`)
   - `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` *(Optional)* — ตั้งเพื่อ Rate Limit แบบ distributed
   - `ALLOWED_ORIGINS` *(Optional)* — ระบุเฉพาะโดเมนที่ต้องการ (ถ้าให้เพื่อนใช้หลาย origin ก็ไม่ต้องตั้ง จะอนุญาตทุก origin)
4. **รัน migration** บน Neon (รัน `schema.sql` ที่ Neon SQL Editor — อย่างน้อยต้องมีคอลัมน์ `token_version` ในตาราง `users`)
5. **Deploy**: ระบบจะ Build และให้บริการผ่าน HTTPS URL ทันที

---

## 📜 License

โปรเจกต์นี้เผยแพร่ภายใต้สัญญาอนุญาต **MIT License**
