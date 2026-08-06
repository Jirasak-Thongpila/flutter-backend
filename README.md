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
  - [4. ระบบบันทึกประวัติการใช้งาน (System Audit Logs API)](#4-ระบบบันทึกประวัติการใช้งาน-system-audit-logs-api)
- [💻 Web Dashboard สำหรับดู Logs](#-web-dashboard-สำหรับดู-logs)
- [📱 คู่มือการนำไปใช้กับ Flutter (Flutter Integration Guide)](#-คู่มือการนำไปใช้กับ-flutter-flutter-integration-guide)
- [☁️ การ Deploy ขึ้น Vercel (Deployment)](#️-การ-deploy-ขึ้น-vercel-deployment)
- [📜 License](#-license)

---

## ✨ คุณสมบัติเด่น (Features)

- **JWT Authentication**: ยืนยันตัวตนผ่าน Bearer Token Header (`Authorization: Bearer <token>`) และรองรับ HTTP-Only Cookie
- **Rate Limiting & Security**: ระบบจำกัดจำนวน Request สำหรับ Auth Endpoints (ป้องกัน Brute Force) และจัดการ CORS แบบไดนามิก
- **Complete Transactions CRUD**: เพิ่ม, ดึงรายการ, แก้ไข และลบรายการรายรับ-รายจ่าย พร้อมคำนวณยอดรวมคงเหลืออัตโนมัติ
- **Multi-criteria Filtering**: คัดกรองข้อมูลตามประเภท (`income` / `expense`), หมวดหมู่, หรือช่วงวันที่ (`startDate` - `endDate`)
- **Monthly Analytics**: รายงานสรุปภาพรวมการเงินและคำนวณสัดส่วนรายจ่ายแยกตามหมวดหมู่ประจำเดือน
- **Audit Logging System**: ระบบบันทึก Log การใช้งานและ Admin Dashboard ดูประวัติย้อนหลัง (`/logs`)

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
│   ├── logs/
│   │   └── page.tsx                     # Web Admin Dashboard สำหรับดู Audit Logs (/logs)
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
│       │   └── route.ts                 # GET /api/categories
│       ├── reports/
│       │   └── summary/route.ts         # GET /api/reports/summary
│       └── logs/
│           └── route.ts                 # GET, POST /api/logs
├── lib/
│   ├── auth.ts                          # ช่วยสร้างและตรวจสอบ JWT Token
│   ├── db.ts                            # การเชื่อมต่อ Neon Postgres Pool
│   ├── logger.ts                        # ระบบบันทึก Audit Log ลงฐานข้อมูล
│   └── utils.ts                         # Helper functions สำหรับ CORS, IP extraction & error handling
├── proxy.ts                             # Centralized CORS & Rate Limiting Proxy Middleware
├── schema.sql                           # สคริปต์ SQL สร้างตารางใน Neon Database
├── .env.example                         # แม่แบบตัวแปรสภาพแวดล้อม
└── package.json                         # Dependencies & Scripts
```

---

## ⚙️ ตัวแปรสภาพแวดล้อม (Environment Variables)

สร้างไฟล์ `.env` ไว้ที่ Root directory ของโปรเจกต์:

| ชื่อตัวแปร | คำอธิบาย | ตัวอย่างค่า |
| :--- | :--- | :--- |
| `DATABASE_URL` | Connection String สำหรับ Neon Postgres Database | `postgresql://user:pass@ep-xyz.neon.tech/neondb?sslmode=require` |
| `JWT_SECRET` | คีย์สำหรับสร้างและตรวจสอบความถูกต้องของ JWT Token | `your-super-secret-jwt-key` |
| `ADMIN_KEY` | (Optional) คีย์สำหรับเข้าถึง Admin Log API และ Web Viewer | `admin1234` |
| `ALLOWED_ORIGINS` | (Optional) รายชื่อ Domain ที่อนุญาตให้ทำ CORS (คั่นด้วย comma) | `https://myapp.com,http://localhost:3000` |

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
- `users`: เก็บข้อมูลผู้ใช้และรหัสผ่านที่ hash แล้ว
- `transactions`: เก็บรายการรายรับ-รายจ่าย
- `audit_logs`: เก็บประวัติการใช้งานและเหตุการณ์สำคัญในระบบ

---

## 🔑 รูปแบบ Header และโครงสร้าง Response มาตรฐาน

### Request Header มาตรฐาน
สำหรับ Endpoint ที่ต้องยืนยันตัวตน ให้แนบ Header ดังนี้:
```http
Authorization: Bearer <your_jwt_token>
Content-Type: application/json
```

### Admin Request Header (เฉพาะ Admin Logs API)
```http
x-admin-key: <your_admin_key>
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
- **Production**: `https://your-domain.vercel.app`

---

### 1. ระบบยืนยันตัวตน (Authentication API)

#### 1.1 สมัครสมาชิก (Register User)
สร้างบัญชีผู้ใช้ใหม่ในระบบ

- **Method / Endpoint**: `POST /api/auth/register`
- **Auth Required**: ❌ ไม่ต้องมี
- **Rate Limit**: 30 requests / minute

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
- **Rate Limit**: 30 requests / minute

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
ล้างสถานะ Session / Cookie

- **Method / Endpoint**: `POST /api/auth/logout`
- **Auth Required**: ❌ ไม่ต้องมี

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

**Response (200 OK)**:
```json
{
  "summary": {
    "totalIncome": 45000.00,
    "totalExpense": 12500.50,
    "balance": 32499.50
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

**cURL Example**:
```bash
# ดึงรายการทั้งหมด
curl -X GET http://localhost:3000/api/transactions \
  -H "Authorization: Bearer <TOKEN>"

# กรองเฉพาะรายจ่ายหมวดอาหาร เดือนสิงหาคม 2026
curl -X GET "http://localhost:3000/api/transactions?type=expense&category=อาหาร&startDate=2026-08-01&endDate=2026-08-31" \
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
    { "id": "other_income", "name": "รายรับอื่นๆ", "icon": "account_balance_wallet" }
  ],
  "expense": [
    { "id": "food", "name": "อาหารและเครื่องดื่ม", "icon": "restaurant" },
    { "id": "transport", "name": "การเดินทาง / น้ำมัน", "icon": "directions_car" },
    { "id": "utilities", "name": "ค่าน้ำ / ค่าไฟ / เน็ต", "icon": "home" },
    { "id": "shopping", "name": "ช้อปปิ้ง", "icon": "shopping_cart" },
    { "id": "entertainment", "name": "บันเทิง / ท่องเที่ยว", "icon": "movie" },
    { "id": "health", "name": "สุขภาพ / รักษาพยาบาล", "icon": "local_hospital" },
    { "id": "education", "name": "การศึกษา", "icon": "school" },
    { "id": "other_expense", "name": "รายจ่ายอื่นๆ", "icon": "more_horiz" }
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
  - `month` *(optional)*: รูปแบบ `YYYY-MM` (หากไม่ระบุจะใช้เดือนปัจจุบัน)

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

### 4. ระบบบันทึกประวัติการใช้งาน (System Audit Logs API)

#### 4.1 ดึงประวัติ Audit Logs (Admin Only)
ดึงรายการบันทึกเหตุการณ์ในระบบ

- **Method / Endpoint**: `GET /api/logs`
- **Auth Required**: ✅ `x-admin-key: <ADMIN_KEY>` (หรือระบุผ่าน Header)
- **Query Parameters**:
  - `limit` *(optional)*: จำนวนรายการ (default: 50, max: 200)
  - `action` *(optional)*: กรองตามประเภทเหตุการณ์ เช่น `AUTH_LOGIN`, `TRANSACTION_CREATE`

**Response (200 OK)**:
```json
{
  "total": 1,
  "logs": [
    {
      "id": "1",
      "user_id": "e3b0c442-98fc-42c2-8419-482d8c36b856",
      "user_email": "somchai@example.com",
      "action": "AUTH_LOGIN",
      "details": { "ip": "127.0.0.1" },
      "ip_address": "127.0.0.1",
      "user_agent": "Mozilla/5.0...",
      "created_at": "2026-08-05T12:00:00.000Z"
    }
  ]
}
```

**cURL Example**:
```bash
curl -X GET "http://localhost:3000/api/logs?limit=50&action=AUTH_LOGIN" \
  -H "x-admin-key: admin1234"
```

---

#### 4.2 บันทึก Audit Log ใหม่ (Submit Audit Log)
- **Method / Endpoint**: `POST /api/logs`
- **Auth Required**: ✅ `Authorization: Bearer <token>` หรือ `x-admin-key: <ADMIN_KEY>`

**Request Body**:
```json
{
  "action": "APP_EVENT",
  "details": {
    "event": "user_clicked_export",
    "format": "csv"
  }
}
```

**Response (201 Created)**:
```json
{
  "message": "Log recorded successfully"
}
```

---

## 💻 Web Dashboard สำหรับดู Logs

ระบบมีหน้าจอ Web Dashboard สำหรับผู้ดูแลระบบ (Admin) เพื่อดูและค้นหา Audit Logs แบบเรียลไทม์ผ่านเว็บเบราว์เซอร์:

- **URL**: `http://localhost:3000/logs`
- **การเข้าใช้งาน**: กรอก **Admin Key** (ตามที่ตั้งไว้ในไฟล์ `.env` เช่น `admin1234`) เพื่อดูประวัติการเข้าสู่ระบบ, การสร้าง/แก้ไข/ลบรายการ และเหตุการณ์สำคัญต่างๆ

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
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class ApiService {
  // สำหรับ Android Emulator ให้ใช้ http://10.0.2.2:3000
  // สำหรับ iOS Simulator / Web ให้ใช้ http://localhost:3000
  // สำหรับ เครื่องจริง ให้ใช้ IP ของคอมพิวเตอร์ เช่น http://192.168.1.50:3000
  static const String baseUrl = 'http://10.0.2.2:3000/api';
  static const storage = FlutterSecureStorage();

  // 1. เข้าสู่ระบบ (Login)
  static Future<Map<String, dynamic>> login(String email, String password) async {
    final response = await http.post(
      Uri.parse('$baseUrl/auth/login'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'email': email, 'password': password}),
    );

    final data = jsonDecode(response.body);

    if (response.statusCode == 200) {
      await storage.write(key: 'jwt_token', value: data['token']);
      return {'success': true, 'user': data['user']};
    } else {
      return {'success': false, 'error': data['error'] ?? 'Login failed'};
    }
  }

  // 2. ดึงรายการบัญชีและสรุปยอด (Get Transactions)
  static Future<Map<String, dynamic>?> getTransactions({
    String? type,
    String? startDate,
    String? endDate,
    String? category,
  }) async {
    String? token = await storage.read(key: 'jwt_token');
    if (token == null) return null;

    Map<String, String> queryParams = {};
    if (type != null) queryParams['type'] = type;
    if (startDate != null) queryParams['startDate'] = startDate;
    if (endDate != null) queryParams['endDate'] = endDate;
    if (category != null) queryParams['category'] = category;

    final uri = Uri.parse('$baseUrl/transactions').replace(queryParameters: queryParams);

    final response = await http.get(
      uri,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer $token',
      },
    );

    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    }
    return null;
  }

  // 3. เพิ่มรายการใหม่ (Create Transaction)
  static Future<bool> createTransaction({
    required String type,
    required double amount,
    required String category,
    required String description,
    required String date,
  }) async {
    String? token = await storage.read(key: 'jwt_token');
    if (token == null) return false;

    final response = await http.post(
      Uri.parse('$baseUrl/transactions'),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer $token',
      },
      body: jsonEncode({
        'type': type,
        'amount': amount,
        'category': category,
        'description': description,
        'date': date,
      }),
    );

    return response.statusCode == 201;
  }

  // 4. ออกจากระบบ (Logout)
  static Future<void> logout() async {
    await storage.delete(key: 'jwt_token');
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
3. **ตั้งค่า Environment Variables**:
   - เพิ่ม `DATABASE_URL` (Neon Postgres Connection String)
   - เพิ่ม `JWT_SECRET`
   - เพิ่ม `ADMIN_KEY` (Optional)
4. **Deploy**: ระบบจะ Build และให้บริการผ่าน HTTPS URL ทันที

---

## 📜 License

โปรเจกต์นี้เผยแพร่ภายใต้สัญญาอนุญาต **MIT License**
