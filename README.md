# Metro POS System

A high-performance Point of Sale (POS) and retail management application designed for fast, accurate cashier checkout and comprehensive admin controls.

## Stack
- **Framework**: Next.js 15 (App Router, Server Actions)
- **UI & Styling**: React 19, Tailwind CSS v4, Lucide Icons, Shadcn UI
- **Database & Auth**: Supabase (PostgreSQL, Row Level Security, Supabase Auth)
- **Validation**: Zod

## Prerequisites
- [Node.js](https://nodejs.org/) (v20+ recommended)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (required for local Supabase)

## Setup
1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Start local Supabase**:
   ```bash
   npx supabase start
   ```
3. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and fill in the required values:
   ```bash
   cp .env.example .env.local
   ```
4. **Seed database**:
   ```bash
   npx tsx --env-file=.env.local scripts/seed.ts
   ```
5. **Start development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure
- `src/app`: Application routes (POS, Admin products/users, Login) and page-specific components
- `src/components`: Shared components and UI primitives (`src/components/ui`)
- `src/lib`: Supabase clients, money calculations, validation schemas, and utilities
- `scripts`: Database seed script and test SQL suites
- `supabase`: Schema migrations and configuration
- `design-system`: Visual specifications and design tokens

## Running SQL Tests
Run tests against the local Supabase PostgreSQL container:

- **RLS Policy Tests**:
  ```powershell
  Get-Content scripts\test-rls.sql | docker exec -i supabase_db_Kuch_Naya psql -U postgres -d postgres
  ```

- **POS Checkout Tests**:
  ```powershell
  Get-Content scripts\test-checkout.sql | docker exec -i supabase_db_Kuch_Naya psql -U postgres -d postgres
  ```

## Deploy
Deployment instructions and production cloud configuration placeholder.
