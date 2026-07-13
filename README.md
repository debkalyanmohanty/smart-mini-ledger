# Smart-Flow Ledger: End-to-End Documentation

Smart-Flow is a lightweight, full-stack financial ledger application designed for the Bytex Challenge. It allows users to track income and expenses, auto-categorize transactions using smart rules, predict recurring subscriptions, and dispatch real-time budget alerts.

This document provides a comprehensive overview of the application's architecture, features, and technical implementations.

---

## Architecture & Tech Stack

The application is built using modern, industry-standard patterns with a clear separation of concerns.

### Frontend (React + TypeScript + Vite)
- **Framework**: React.js bundled with Vite for ultra-fast HMR and optimized production builds.
- **Language**: TypeScript for strict type-checking and interface definitions.
- **Styling**: Vanilla CSS (`index.css`) featuring a dynamic, glassmorphism-inspired "premium" dark mode UI.
- **Structure**: Modularized into specialized directories:
  - `/components`: Reusable UI elements (`layout`, `dashboard`, `transactions`, `rules`).
  - `/hooks`: Custom React hooks (`useLedger`, `useSSE`, `useToast`) to isolate state management and business logic from the UI.
  - `/services`: Centralized API routing (`api.ts`).
  - `/types`: Shared TypeScript interfaces.

### Backend (Go + Gin)
- **Language/Framework**: Go (Golang) using the Gin HTTP web framework for high-performance routing.
- **Structure**: Follows standard Go layout conventions:
  - `/cmd/server`: The minimal entry point to initialize dependencies and start the server.
  - `/internal`: Encapsulated packages (`database`, `handlers`, `models`, `router`) to prevent external imports and enforce clean architecture.
- **Database ORM**: GORM for robust object-relational mapping and automated migrations.

### Database Layer
- **Primary**: PostgreSQL (Containerized via Docker).
- **Fallback**: CGO-free SQLite for fast, local native development without Docker.

### Deployment
- **Containerization**: Docker & Docker Compose (`docker-compose.yml`) handle orchestrating the PostgreSQL database, the Go backend API, and the statically served React frontend via Nginx.

---

## Core Features Explained

### 1. Dashboard & Cashflow Analytics
**What it does:** Provides a high-level summary of your financial health.
- **Metrics**: Calculates Net Capital Balance, Total Inflow (Income), and Total Outflow (Expenses) dynamically by aggregating transaction data.
- **Visualizations**: 
  - A custom-built SVG **Cashflow Chart** plots monthly income vs. expenses.
  - A **Category Breakdown** displays how much was spent per category, including progress bars that turn red if a budget threshold is exceeded.

### 2. Transaction Ledger (Offline-First)
**What it does:** The core CRUD system for tracking money.
- **Functionality**: Users can add, view, and delete transactions. The table includes robust filtering (by category or type) and substring search.
- **Offline Mode**: If the user's internet drops, transactions are saved locally via `localStorage` and placed in a queue. A banner alerts the user. Once the network is restored, the `useLedger` hook automatically syncs the cached queue to the Go backend.

### 3. Smart Rules (Auto-Categorization)
**What it does:** Automates the tedious process of categorizing transactions.
- **Implementation**: Users define string patterns (e.g., "Starbucks") and map them to a category (e.g., "Food & Dining").
- **Backend Flow**: When a new transaction is logged, the Go backend scans active rules. If a match is found (using case-insensitive substring/regex matching), it overrides the default category and flags the transaction with `rule_applied_id`.
- **Re-apply Engine**: Users can click "Re-apply" to retroactively scan older, uncategorized transactions against newly created rules.

### 4. Recurring Subscriptions Predictor
**What it does:** Acts as a basic heuristic algorithm to detect hidden recurring bills.
- **Algorithm**: The Go backend fetches all expenses and groups them by description/merchant. It calculates the standard deviation of time intervals between payments and the variance in transaction amounts.
- **Result**: If it spots 3+ transactions with identical amounts occurring at regular intervals (e.g., exactly every ~30 days), it flags it as a "Monthly Subscription" and predicts the exact date of the next charge.

### 5. Budget Notifications & Alerts
**What it does:** Warns users when they are spending too much in a specific category.
- **Configuration**: Users can set a hard dollar limit (threshold) on specific categories (e.g., "Food: $150/month").
- **Dispatch Channels**:
  - **Browser Toast (SSE)**: Uses Server-Sent Events to push real-time alerts from the Go backend directly to the React frontend if a threshold is breached during a session.
  - **Mock Email**: Simulates logging an email dispatch.
  - **Webhook**: Capable of sending a JSON payload to a Discord or Slack Webhook URL to ping the user externally.
- **Logs**: A dedicated Feed UI displays a history of all successful and failed alert dispatches.

---

## Running the Project

### Using Docker (Recommended)
The easiest way to run the entire stack (Database, API, Frontend):
```bash
docker-compose up --build -d
```
- **Frontend UI**: http://localhost
- **Backend API**: http://localhost:8080

### Local Native Development
If you prefer to run the components individually without Docker:

1. **Backend**:
   ```bash
   cd backend
   go mod tidy
   go run ./cmd/server/main.go
   ```
   *(Will automatically use a local SQLite file if PostgreSQL is not detected)*

2. **Frontend**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
