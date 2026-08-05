# Daily Accounting Web Application

A modern, full-stack personal finance and accounting web application built with **Next.js (App Router)** and **Neon (Serverless Postgres)**, styled with custom CSS for a premium dark glassmorphism design.

---

## 📋 Table of Contents
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Database Schema (Neon Postgres)](#-database-schema-neon-postgres)
- [API Endpoints Documentation](#-api-endpoints-documentation)
  - [Authentication API](#authentication-api)
  - [Transactions (Income & Expense) API](#transactions-income--expense-api)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [Deployment on Vercel](#-deployment-on-vercel)

---

## ✨ Features
- **User Authentication**: Secure registration, login, and logout using hashed passwords (bcrypt) and HttpOnly JWT cookies.
- **Daily Income & Expense Tracking**: Record daily income and expenses categorized clearly.
- **Financial Analytics & Dashboard**: Visual summary of total income, total expenses, net balance, and breakdown.
- **Full CRUD Operations**: Create, read (with date/type filtering), update, and delete financial records.
- **Responsive Premium Design**: Sleek dark mode, glassmorphism visual effects, interactive animations, and responsive UI for mobile & desktop.

---

## 🛠 Tech Stack
- **Framework**: Next.js 14+ (App Router)
- **Database**: Neon (Serverless PostgreSQL)
- **Authentication**: JWT stored in `HttpOnly` Cookies / bcryptjs for password hashing
- **Styling**: Modern Vanilla CSS Modules / CSS Custom Properties
- **Deployment**: Vercel Ready

---

## 🗄 Database Schema (Neon Postgres)

Execute the following SQL statements in your **Neon Console** (SQL Editor) to create the required database structure:

```sql
-- Enable UUID extension if not enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    fname VARCHAR(100) NOT NULL,
    lname VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index for fast user lookup by email
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- 2. Transactions Table (Income & Expense Records)
CREATE TABLE IF NOT EXISTS transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(10) NOT NULL CHECK (type IN ('income', 'expense')),
    amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    category VARCHAR(100) NOT NULL,
    description TEXT,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for fast querying and filtering
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);

-- Trigger to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_transactions_updated_at BEFORE UPDATE ON transactions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

---

## 🔌 API Endpoints Documentation

### Authentication API

#### 1. Register User
- **HTTP Method**: `POST`
- **Endpoint**: `/api/auth/register`
- **Access**: Public
- **Request Body**:
  ```json
  {
    "fname": "John",
    "lname": "Doe",
    "email": "john.doe@example.com",
    "password": "SecurePassword123!"
  }
  ```
- **Response Success (`201 Created`)**:
  ```json
  {
    "message": "User registered successfully",
    "user": {
      "id": "c1f7b8a2-7d34-4e12-890a-112233445566",
      "fname": "John",
      "lname": "Doe",
      "email": "john.doe@example.com"
    }
  }
  ```
- **Response Error (`400 Bad Request / 409 Conflict`)**:
  ```json
  {
    "error": "Email is already registered"
  }
  ```

---

#### 2. Login User
- **HTTP Method**: `POST`
- **Endpoint**: `/api/auth/login`
- **Access**: Public
- **Request Body**:
  ```json
  {
    "email": "john.doe@example.com",
    "password": "SecurePassword123!"
  }
  ```
- **Response Success (`200 OK`)**:
  - *Sets HTTP-Only Cookie*: `token=<JWT_TOKEN>; HttpOnly; Path=/; SameSite=Strict; Secure`
  ```json
  {
    "message": "Login successful",
    "user": {
      "id": "c1f7b8a2-7d34-4e12-890a-112233445566",
      "fname": "John",
      "lname": "Doe",
      "email": "john.doe@example.com"
    }
  }
  ```
- **Response Error (`401 Unauthorized`)**:
  ```json
  {
    "error": "Invalid email or password"
  }
  ```

---

#### 3. Logout User
- **HTTP Method**: `POST`
- **Endpoint**: `/api/auth/logout`
- **Access**: Private (Authenticated)
- **Request Body**: None
- **Response Success (`200 OK`)**:
  - *Clears Cookie*: `token=; Max-Age=0; Path=/`
  ```json
  {
    "message": "Logout successful"
  }
  ```

---

#### 4. Get Current User Session
- **HTTP Method**: `GET`
- **Endpoint**: `/api/auth/me`
- **Access**: Private (Authenticated)
- **Response Success (`200 OK`)**:
  ```json
  {
    "user": {
      "id": "c1f7b8a2-7d34-4e12-890a-112233445566",
      "fname": "John",
      "lname": "Doe",
      "email": "john.doe@example.com"
    }
  }
  ```

---

### Transactions (Income & Expense) API

#### 1. Fetch All Transactions (Read)
- **HTTP Method**: `GET`
- **Endpoint**: `/api/transactions`
- **Access**: Private (Authenticated)
- **Query Parameters (Optional)**:
  - `type`: `income` | `expense`
  - `startDate`: `YYYY-MM-DD`
  - `endDate`: `YYYY-MM-DD`
  - `category`: string
- **Response Success (`200 OK`)**:
  ```json
  {
    "summary": {
      "totalIncome": 5000.00,
      "totalExpense": 1250.50,
      "balance": 3749.50
    },
    "transactions": [
      {
        "id": "a9e8d7c6-5b4a-3f2e-1d0c-998877665544",
        "user_id": "c1f7b8a2-7d34-4e12-890a-112233445566",
        "type": "income",
        "amount": "5000.00",
        "category": "Salary",
        "description": "Monthly Salary",
        "date": "2026-08-01",
        "created_at": "2026-08-01T08:00:00.000Z"
      },
      {
        "id": "b1e2d3c4-5f6a-7b8c-9d0e-112233445566",
        "user_id": "c1f7b8a2-7d34-4e12-890a-112233445566",
        "type": "expense",
        "amount": "1250.50",
        "category": "Groceries",
        "description": "Weekly supermarket shopping",
        "date": "2026-08-02",
        "created_at": "2026-08-02T14:30:00.000Z"
      }
    ]
  }
  ```

---

#### 2. Create Transaction (Create)
- **HTTP Method**: `POST`
- **Endpoint**: `/api/transactions`
- **Access**: Private (Authenticated)
- **Request Body**:
  ```json
  {
    "type": "expense",
    "amount": 45.00,
    "category": "Food & Dining",
    "description": "Dinner with colleagues",
    "date": "2026-08-05"
  }
  ```
- **Response Success (`210 Created` or `201 Created`)**:
  ```json
  {
    "message": "Transaction created successfully",
    "transaction": {
      "id": "f8e7d6c5-4b3a-2f1e-0d9c-887766554433",
      "user_id": "c1f7b8a2-7d34-4e12-890a-112233445566",
      "type": "expense",
      "amount": "45.00",
      "category": "Food & Dining",
      "description": "Dinner with colleagues",
      "date": "2026-08-05",
      "created_at": "2026-08-05T12:00:00.000Z"
    }
  }
  ```

---

#### 3. Update Transaction (Update)
- **HTTP Method**: `PUT`
- **Endpoint**: `/api/transactions/[id]`
- **Access**: Private (Authenticated)
- **Path Parameter**: `id` (UUID of the transaction)
- **Request Body**:
  ```json
  {
    "type": "expense",
    "amount": 55.00,
    "category": "Food & Dining",
    "description": "Dinner with colleagues (updated total)",
    "date": "2026-08-05"
  }
  ```
- **Response Success (`200 OK`)**:
  ```json
  {
    "message": "Transaction updated successfully",
    "transaction": {
      "id": "f8e7d6c5-4b3a-2f1e-0d9c-887766554433",
      "user_id": "c1f7b8a2-7d34-4e12-890a-112233445566",
      "type": "expense",
      "amount": "55.00",
      "category": "Food & Dining",
      "description": "Dinner with colleagues (updated total)",
      "date": "2026-08-05",
      "updated_at": "2026-08-05T12:15:00.000Z"
    }
  }
  ```

---

#### 4. Delete Transaction (Delete)
- **HTTP Method**: `DELETE`
- **Endpoint**: `/api/transactions/[id]`
- **Access**: Private (Authenticated)
- **Path Parameter**: `id` (UUID of the transaction)
- **Response Success (`200 OK`)**:
  ```json
  {
    "message": "Transaction deleted successfully"
  }
  ```

---

## ⚙️ Environment Variables

Create a `.env.local` file in the root directory:

```env
# Neon Serverless Postgres Connection String
DATABASE_URL="postgres://user:password@ep-cool-name-123456.us-east-2.aws.neon.tech/neondb?sslmode=require"

# JWT Secret Key for Session Tokens
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"
```

---

## 🚀 Getting Started

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Run Database Migrations / SQL**:
   Copy the SQL statements from the [Database Schema](#-database-schema-neon-postgres) section and execute them in your Neon SQL Editor.

3. **Run Development Server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## ☁️ Deployment on Vercel

1. Push your code to a GitHub/GitLab repository.
2. Import the project in the [Vercel Dashboard](https://vercel.com).
3. Set the environment variables in Vercel:
   - `DATABASE_URL`: Your Neon PostgreSQL connection string.
   - `JWT_SECRET`: A long random string.
4. Click **Deploy**. Vercel will automatically build and deploy your Next.js application!
