# 📊 Daily Accounting REST API (ระบบ Backend สำหรับ Flutter)

ระบบ **RESTful API Backend** สำหรับแอปพลิเคชันบัญชีรายรับ-รายจ่ายส่วนบุคคล พัฒนาด้วย **Next.js 16 (App Router / Turbopack)**, **TypeScript** และ **Neon (Serverless Postgres)** ออกแบบมาสำหรับการเชื่อมต่อใช้งานร่วมกับ **Flutter (iOS, Android, Web, Desktop)** โดยเฉพาะ

---

## 📋 สารบัญ
- [✨ คุณสมบัติเด่น (Features)](#-คุณสมบัติเด่น-features)
- [🛠 เทคโนโลยีที่ใช้ (Tech Stack)](#-เทคโนโลยีที่ใช้-tech-stack)
- [📁 โครงสร้างโปรเจกต์ (Project Structure)](#-โครงสร้างโปรเจกต์-project-structure)
- [🚀 วิธีการติดตั้งและเริ่มต้นใช้งาน (Getting Started)](#-วิธีการติดตั้งและเริ่มต้นใช้งาน-getting-started)
- [🗄 การตั้งค่าฐานข้อมูล (Database Setup - Neon Postgres)](#-การตั้งค่าฐานข้อมูล-database-setup---neon-postgres)
- [🔌 เอกสารและการใช้งาน API (API Documentation)](#-เอกสารและการใช้งาน-api-api-documentation)
  - [1. ระบบยืนยันตัวตน (Authentication API)](#1-ระบบยืนยันตัวตน-authentication-api)
  - [2. ระบบจัดการรายรับ-รายจ่าย (Transactions API)](#2-ระบบจัดการรายรับ-รายจ่าย-transactions-api)
  - [3. หมวดหมู่และรายงานสรุป (Categories & Analytics API)](#3-หมวดหมู่และรายงานสรุป-categories--analytics-api)
  - [4. ระบบบันทึกประวัติการใช้งาน (System Logs API)](#4-ระบบบันทึกประวัติการใช้งาน-system-logs-api)
- [📱 คู่มือการนำไปใช้กับ Flutter (Flutter Integration Guide)](#-คู่มือการนำไปใช้กับ-flutter-flutter-integration-guide)

---

## ✨ คุณสมบัติเด่น (Features)

- **ระบบ ยืนยันตัวตนด้วย JWT**: รองรับ `Authorization: Bearer <token>` Header (เหมาะสำหรับ Flutter) และ HTTP-Only Cookie
- **การจัดการข้อมูลบัญชีครบวงจร (CRUD)**: เพิ่ม, เรียกดู, แก้ไข และลบรายการรายรับ-รายจ่าย
- **ระบบคัดกรองข้อมูลระดับสูง**: กรองรายการตามประเภท (`income`/`expense`), หมวดหมู่ หรือช่วงวันที่ (`startDate` ถึง `endDate`)
- **รายงานวิเคราะห์การเงิน**: สรุปยอดรวมและสัดส่วนรายจ่ายแยกตามหมวดหมู่รายเดือน เหมาะสำหรับทำกราฟ/แผนภูมิใน Flutter
- **ชุดหมวดหมู่สำเร็จรูป**: มี Endpoint ดึงข้อมูลหมวดหมู่มาตรฐานพร้อมรหัส Icon นำไปใส่ใน Dropdown / Picker ใน Flutter ได้ทันที
- **รองรับ CORS**: กำหนดค่า Cross-Origin Resource Sharing (CORS) และ `OPTIONS` Preflight สำหรับ Flutter Web, Mobile และ Desktop

---

## 🛠 เทคโนโลยีที่ใช้ (Tech Stack)

- **Runtime & Package Manager**: Bun / Node.js
- **Framework**: Next.js 16 (App Router, Route Handlers, Turbopack)
- **Language**: TypeScript
- **Database**: Neon (Serverless PostgreSQL)
- **Database Client**: `@neondatabase/serverless`
- **Authentication**: JWT (`jsonwebtoken`) & Password Hashing (`bcryptjs`)

---

## 📁 โครงสร้างโปรเจกต์ (Project Structure)

```
backend/
├── app/
│   ├── route.ts                         # GET / (ตรวจสอบสถานะ API และสารบัญ Endpoint)
│   ├── api/
│   │   ├── auth/
│   │   │   ├── login/route.ts           # POST /api/auth/login
│   │   │   ├── register/route.ts        # POST /api/auth/register
│   │   │   ├── logout/route.ts          # POST /api/auth/logout
│   │   │   └── me/route.ts              # GET /api/auth/me
│   │   ├── transactions/
│   │   │   ├── route.ts                 # GET, POST /api/transactions
│   │   │   └── [id]/route.ts            # PUT, DELETE /api/transactions/:id
│   │   ├── categories/
│   │   │   └── route.ts                 # GET /api/categories
│   │   └── reports/
│   │       └── summary/route.ts         # GET /api/reports/summary
├── lib/
│   ├── auth.ts                          # ระบบสร้าง/ตรวจสอบ JWT Token
│   └── db.ts                            # ระบบเชื่อมต่อ Neon Serverless Postgres Pool
├── proxy.ts                             # Centralized CORS & Rate Limiting Proxy Middleware
├── .env                                 # ไฟล์เก็บตัวแปรสภาพแวดล้อม (DATABASE_URL, JWT_SECRET)
├── .gitignore                           # ละเว้นไฟล์ความลับและโฟลเดอร์ที่ไม่ต้องการ commit
├── schema.sql                           # สคริปต์สร้างตารางฐานข้อมูล SQL
├── next.config.js                       # ตั้งค่า Next.js และ CORS Headers
├── tsconfig.json                        # ตั้งค่า TypeScript
└── package.json                         # รายการ Packages และ Dependencies
```

---

## 🚀 วิธีการติดตั้งและเริ่มต้นใช้งาน (Getting Started)

### 1. สิ่งที่ต้องเตรียมก่อนเริ่มต้น (Prerequisites)
- [Bun](https://bun.sh/) (แนะนำ) หรือ Node.js v18+ขึ้นไป
- บัญชีฐานข้อมูล [Neon Postgres](https://neon.tech/)

### 2. การติดตั้งโปรเจกต์
เปิด Terminal ในโฟลเดอร์โปรเจกต์และรันคำสั่งติดตั้ง Dependencies:

```bash
bun install
```

### 3. การตั้งค่าตัวแปรสภาพแวดล้อม (Environment Variables)
สร้างไฟล์ `.env` ไว้ที่ Root ของโปรเจกต์ (อ้างอิงจาก `.env.example`):

```env
# URL เชื่อมต่อ Neon Postgres Database
DATABASE_URL="postgresql://user:password@ep-sample-123456.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"

# รหัสลับสำหรับสร้าง JWT Token
JWT_SECRET="your-super-secret-jwt-key"
```

### 4. รันระบบสำหรับพัฒนา (Development Mode)

```bash
bun dev
```
เซิร์ฟเวอร์จะเริ่มทำงานที่: `http://localhost:3000`

### 5. คำสั่งการสร้าง Production Build

```bash
# คอมไพล์โปรเจกต์
bun run build

# รันระบบในโหมด Production
bun start
```

---

## 🗄 การตั้งค่าฐานข้อมูล (Database Setup - Neon Postgres)

คัดลอกคำสั่ง SQL จากไฟล์ [schema.sql](file:///media/jirasak/สร้างไดรฟ์ข้อมูล/JWS/project/backend/schema.sql) ไปวางและรันใน **Neon Console (SQL Editor)** เพื่อสร้างตารางและดรรชนีที่จำเป็น:

```sql
-- สร้างตารางผู้ใช้งาน (users) และตารางรายการบัญชี (transactions)
-- พร้อมระบบอัปเดต timestamp อัตโนมัติ
```

---

## 🔌 เอกสารและการใช้งาน API (API Documentation)

### Header มาตรฐานสำหรับเรียกใช้งาน API ที่ต้องยืนยันตัวตน
```http
Authorization: Bearer <your_jwt_token>
Content-Type: application/json
```

---

### 1. ระบบยืนยันตัวตน (Authentication API)

#### 🔹 1.1 สมัครสมาชิก (Register User)
- **Endpoint**: `POST /api/auth/register`
- **Request Body**:
```json
{
  "fname": "สมชาย",
  "lname": "ดีใจ",
  "email": "somchai@example.com",
  "password": "password123"
}
```
- **Response (201 Created)**:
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

#### 🔹 1.2 เข้าสู่ระบบ (Login User)
- **Endpoint**: `POST /api/auth/login`
- **Request Body**:
```json
{
  "email": "somchai@example.com",
  "password": "password123"
}
```
- **Response (200 OK)**:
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

#### 🔹 1.3 ดึงข้อมูลผู้ใช้ปัจจุบัน (Get Profile)
- **Endpoint**: `GET /api/auth/me`
- **Header**: `Authorization: Bearer <token>`
- **Response (200 OK)**:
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

#### 🔹 1.4 ออกจากระบบ (Logout User)
- **Endpoint**: `POST /api/auth/logout`
- **Response (200 OK)**:
```json
{
  "message": "Logout successful"
}
```

---

### 2. ระบบจัดการรายรับ-รายจ่าย (Transactions API)

#### 🔹 2.1 ดึงรายการบัญชีและสรุปยอด (List Transactions & Summary)
- **Endpoint**: `GET /api/transactions`
- **Header**: `Authorization: Bearer <token>`
- **Query Parameters (ตัวเลือกเสริม)**:
  - `type`: `income` (รายรับ) | `expense` (รายจ่าย)
  - `startDate`: `YYYY-MM-DD` (วันที่เริ่มต้น)
  - `endDate`: `YYYY-MM-DD` (วันที่สิ้นสุด)
  - `category`: `ชื่อหมวดหมู่`
- **Response (200 OK)**:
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
      "created_at": "2026-08-05T12:30:00.000Z"
    }
  ]
}
```

#### 🔹 2.2 เพิ่มรายการรายรับ/รายจ่ายใหม่ (Create Transaction)
- **Endpoint**: `POST /api/transactions`
- **Header**: `Authorization: Bearer <token>`
- **Request Body**:
```json
{
  "type": "expense",
  "amount": 250.00,
  "category": "อาหารและเครื่องดื่ม",
  "description": "ทานอาหารเย็นกับเพื่อน",
  "date": "2026-08-05"
}
```
- **Response (201 Created)**:
```json
{
  "message": "Transaction created successfully",
  "transaction": {
    "id": "7a9b1c2d-3e4f-5a6b-7c8d-9e0f1a2b3c4d",
    "type": "expense",
    "amount": "250.00",
    "category": "อาหารและเครื่องดื่ม",
    "description": "ทานอาหารเย็นกับเพื่อน",
    "date": "2026-08-05"
  }
}
```

#### 🔹 2.3 แก้ไขรายการ (Update Transaction)
- **Endpoint**: `PUT /api/transactions/:id`
- **Header**: `Authorization: Bearer <token>`
- **Request Body**:
```json
{
  "type": "expense",
  "amount": 300.00,
  "category": "อาหารและเครื่องดื่ม",
  "description": "ทานอาหารเย็น (แก้ไขยอด)",
  "date": "2026-08-05"
}
```
- **Response (200 OK)**:
```json
{
  "message": "Transaction updated successfully",
  "transaction": { ... }
}
```

#### 🔹 2.4 ลบรายการ (Delete Transaction)
- **Endpoint**: `DELETE /api/transactions/:id`
- **Header**: `Authorization: Bearer <token>`
- **Response (200 OK)**:
```json
{
  "message": "Transaction deleted successfully",
  "id": "7a9b1c2d-3e4f-5a6b-7c8d-9e0f1a2b3c4d"
}
```

---

### 3. หมวดหมู่และรายงานสรุป (Categories & Analytics API)

#### 🔹 3.1 ดึงรายการหมวดหมู่สำเร็จรูป (Get Preset Categories)
- **Endpoint**: `GET /api/categories`
- **Response (200 OK)**:
```json
{
  "income": [
    { "id": "salary", "name": "เงินเดือน", "icon": "payments" },
    { "id": "business", "name": "ธุรกิจส่วนตัว", "icon": "storefront" }
  ],
  "expense": [
    { "id": "food", "name": "อาหารและเครื่องดื่ม", "icon": "restaurant" },
    { "id": "transport", "name": "การเดินทาง / น้ำมัน", "icon": "directions_car" }
  ]
}
```

#### 🔹 3.2 ดึงรายงานสรุปและสัดส่วนรายหมวดหมู่ (Get Reports Summary)
- **Endpoint**: `GET /api/reports/summary`
- **Header**: `Authorization: Bearer <token>`
- **Query Parameter**: `month=YYYY-MM` (เช่น `2026-08`)
- **Response (200 OK)**:
```json
{
  "month": "2026-08",
  "summary": {
    "totalIncome": 50000.00,
    "totalExpense": 15000.00,
    "balance": 35000.00
  },
  "categoryBreakdown": [
    { "category": "อาหารและเครื่องดื่ม", "type": "expense", "total": 4500.00, "count": 20 },
    { "category": "การเดินทาง / น้ำมัน", "type": "expense", "total": 2500.00, "count": 8 }
  ]
}
```

#### 🔹 3.3 ดึงข้อมูล API Status และ Endpoint Overview
- **Endpoint**: `GET /`
- **Response (200 OK)**:
```json
{
  "status": "online",
  "message": "Daily Accounting REST API Server for Flutter Frontend",
  "version": "1.2.0",
  "endpoints": { ... }
}
```

---

### 4. ระบบบันทึกประวัติการใช้งาน (System Logs API)

#### 🔹 4.1 ดึงข้อมูล Audit Logs (Get Audit Logs - Admin Only)
- **Endpoint**: `GET /api/logs`
- **Header**: `x-admin-key: <ADMIN_KEY>`
- **Query Parameters (ตัวเลือกเสริม)**:
  - `limit`: จำนวนรายการที่ต้องการดึง (default: `50`, max: `200`)
  - `action`: กรองตามประเภท Action (เช่น `AUTH_LOGIN`, `TRANSACTION_CREATE`)
- **Response (200 OK)**:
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

#### 🔹 4.2 บันทึก Log เหตุการณ์ (Submit Audit Log)
- **Endpoint**: `POST /api/logs`
- **Header**: `Authorization: Bearer <token>` หรือ `x-admin-key: <ADMIN_KEY>`
- **Request Body**:
```json
{
  "action": "APP_EVENT",
  "details": { "info": "ข้อมูลเพิ่มเติม" }
}
```
- **Response (201 Created)**:
```json
{
  "message": "Log recorded successfully"
}
```

---

## 📱 คู่มือการนำไปใช้กับ Flutter (Flutter Integration Guide)

ตัวอย่างการเขียน Class เซอร์วิสสำหรับยิง API ในโปรเจกต์ **Flutter**:

### 1. ติดตั้ง Package ใน `pubspec.yaml`
```yaml
dependencies:
  flutter:
    sdk: flutter
  http: ^1.2.0
  flutter_secure_storage: ^9.0.0
```

### 2. โค้ดตัวอย่าง `api_service.dart`

```dart
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class ApiService {
  // กำหนด URL ของ Backend (หากรันบน Emulator ใช้ http://10.0.2.2:3000 หรือ IP ของเครื่อง)
  static const String baseUrl = 'http://localhost:3000/api';
  static const storage = FlutterSecureStorage();

  // 1. ฟังก์ชันเข้าสู่ระบบ (Login)
  static Future<bool> login(String email, String password) async {
    final response = await http.post(
      Uri.parse('$baseUrl/auth/login'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'email': email, 'password': password}),
    );

    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      String token = data['token'];
      // บันทึก Token ลงใน Secure Storage
      await storage.write(key: 'jwt_token', value: token);
      return true;
    }
    return false;
  }

  // 2. ฟังก์ชันดึงรายการบัญชี (Get Transactions)
  static Future<Map<String, dynamic>?> getTransactions() async {
    String? token = await storage.read(key: 'jwt_token');
    if (token == null) return null;

    final response = await http.get(
      Uri.parse('$baseUrl/transactions'),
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

  // 3. ฟังก์ชันเพิ่มรายการใหม่ (Create Transaction)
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
}
```

---

## ☁️ การ Deploy ขึ้น Vercel (Vercel Deployment)

โปรเจกต์นี้พร้อมสำหรับการ Deploy ขึ้น **Vercel** ทันที 100%:

### ขั้นตอนการ Deploy ผ่าน GitHub (แนะนำ):
1. **Push โค้ดขึ้น GitHub**:
   ```bash
   git add .
   git commit -m "Initial commit for API backend"
   git remote add origin <your-github-repo-url>
   git push -u origin main
   ```
2. **นำเข้าโปรเจกต์บน Vercel**:
   - ไปที่ [vercel.com](https://vercel.com) แล้วเลือก **"Add New Project"**
   - เลือก Repository จาก GitHub
3. **ตั้งค่า Environment Variables**:
   - ในหน้าการตั้งค่าบน Vercel ให้เพิ่มตัวแปร 2 ตัว:
     - `DATABASE_URL`: `postgresql://neondb_owner:...@ep-...neon.tech/neondb?sslmode=require`
     - `JWT_SECRET`: `your-super-secret-jwt-key`
4. **กด Deploy**: Vercel จะทำการ Build และสร้าง HTTPS URL ให้ทันที (เช่น `https://your-api-name.vercel.app`)

---

## 📜 การอนุญาตใช้งาน (License)

โปรเจกต์นี้เผยแพร่ภายใต้ **MIT License**

