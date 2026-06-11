# EduSuite ERP - Educational Management System

EduSuite ERP is a modern, high-fidelity school management software. This repository contains the complete codebase ready to build, run, and deploy immediately.

## Tech Stack Overview
- **Backend:** Node.js + Express API + TypeScript + PostgreSQL Pool Client
- **Frontend:** React + Vite + TypeScript + Lucide Icons + Recharts Analytics
- **Database:** PostgreSQL (automatic setup and pre-seeding)
- **Deployment:** Docker Multi-Container Compose

---

## ⚡ Option 1: Quick Run via Docker (Recommended)

Make sure you have [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running.

1. **Start all services:**
   Navigate to the project root directory and run:
   ```bash
   docker compose up --build
   ```

2. **Access the application:**
   - **Frontend Dashboard:** [http://localhost:5173](http://localhost:5173)
   - **Backend API Health Check:** [http://localhost:5000/health](http://localhost:5000/health)

*Docker automatically spins up a PostgreSQL container, seeds database tables and high-fidelity mock data from `db/schema.sql`, boots the TypeScript backend server, and runs the hot-reloading Vite frontend container.*

---

## 🛠️ Option 2: Manual Local Execution (For Development)

If you prefer to run services on your host machine without Docker:

### 1. Database Setup
1. Open your PostgreSQL server (e.g. pgAdmin or CLI client).
2. Create a new database named `educational_erp`.
3. Execute the SQL queries inside [db/schema.sql](file:///C:/Users/abusi/.gemini/antigravity/scratch/educational-erp/db/schema.sql) to initialize tables and load seed registers.

### 2. Run the Express Backend API
1. Navigate to `/backend`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. (Optional) Create a `.env` file at the root of `/backend`. Defaults are configured:
   ```env
   PORT=5000
   PGHOST=localhost
   PGPORT=5432
   PGUSER=postgres
   PGPASSWORD=postgres
   PGDATABASE=educational_erp
   ```
4. Start the live-reloading dev server:
   ```bash
   npm run dev
   ```
   *The server starts listening at `http://localhost:5000`.*

### 3. Run the Vite Frontend Client
1. Navigate to `/frontend`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
   *Open [http://localhost:5173](http://localhost:5173) in your browser.*

---

## 🔑 Features Built-in

### 1. Student Directory
- Enroll new students, update profiles, and manage parent/guardian coordinates.
- Registering a new student automatically generates a mock tuition invoice for instant visual tracking.

### 2. eSSL Biometric Integration
- We support biometric check-in log pushes via the `/api/attendance/essl-push` API.
- Use the **Biometric Device Simulator** inside the **Attendance** tab to trigger mock device punches. Check-ins after `09:00:00` are auto-marked as "Late", while earlier check-ins are recorded as "Present".

### 3. Comprehensive Gradebook
- Record both internal (midterm quizzes, class homework) and external (final boards) marks.
- The UI automatically flags scores below 40% as a "Fail" badge for warning alerts.

### 4. Billing Ledger
- Track invoicing statuses (Paid, Unpaid, and Partial payment).
- Collect incremental transactions, printing receipt dates automatically.

### 5. P&L Analytics Sheets
- Aggregates collected tuition fees as core Revenue.
- Allows recording of operational vouchers (Staff Salaries, Building Lease, Utility Bills) as Expenses.
- Plots interactive trend lines of Revenue vs Expenses and visual bar graphs of expense categories.
