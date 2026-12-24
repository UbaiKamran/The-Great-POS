# Metro POS

Point of sale, stock and accounts for retail shops, in one web app.

![Dashboard with sales, profit and money owed](docs/screenshots/dashboard.png)

## Features

| Area | What you can do |
|---|---|
| **Register** | Scan barcodes or tap products, give discounts, take cash, card, online or credit, work out change, print receipts |
| **Dashboard** | See sales and profit by hour, day, month or year, this year against last, best sellers and low stock |
| **Sales** | Search and filter every bill, reprint, refund or void, export to Excel (CSV) |
| **Purchases** | Receive goods from suppliers, with stock and average cost updated for you |
| **Accounts** | Track what customers owe you and what you owe suppliers, with statements and payments |
| **Reports** | Profit and loss, top products, and sales by category, cashier and payment type |
| **Back office** | Products, stock counts and history, expenses, staff logins, shop and tax settings |

There are two roles. **Admins** can use everything. **Cashiers** can sell and see their own sales.

| Register | Reports |
|---|---|
| ![Register](docs/screenshots/register.png) | ![Reports](docs/screenshots/reports.png) |

## Built with

Next.js 16, React 19, TypeScript, Tailwind CSS 4, Supabase (Postgres and Auth), Zod and Recharts.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer and [Docker Desktop](https://www.docker.com/products/docker-desktop/), open and running.

1. Install the packages and start the local database:
   ```bash
   npm install
   npx supabase start
   ```
2. Copy `.env.example` to `.env.local` and fill it in. `npx supabase status` prints the local URL and keys.
3. Create the first admin and cashier logins:
   ```bash
   npx tsx --env-file=.env.local scripts/seed.ts
   ```
4. Optional: add two years of sample data for a demo:
   ```bash
   npx tsx --env-file=.env.local scripts/seed-demo.ts --yes
   ```
5. Start the app and open http://localhost:3000:
   ```bash
   npm run dev
   ```

After pulling new changes, run `npx supabase migration up` to update your local database.

## Settings

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publishable (or older "anon") key |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret key, used only on the server to manage staff logins |
| `NEXT_PUBLIC_BRAND_NAME` | Name on the login page and sidebar |
| `SEED_*` | First admin and cashier logins, also used by demo mode |
| `DEMO_MODE` | `true` adds one-click demo logins. Keep it `false` for a real shop |

> [!WARNING]
> With `DEMO_MODE=true`, anyone who opens the site can sign in as the owner. Use it only with a separate Supabase project that holds sample data.

## Put it online

**1. Database.** Create a [Supabase](https://supabase.com) project, then:

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push --dry-run   # shows what will change
npx supabase db push
```

In the Supabase dashboard, open the Authentication settings and turn off **Allow new users to sign up**. Then put the project's URL and keys in `.env.local` and run the seed script from step 3.

**2. App.** Import this repository into a host that runs Next.js, such as Vercel or Netlify. Add the variables above to its environment settings, then deploy. Leave out the `SEED_*` values unless you use demo mode.

**3. Address.** In Supabase's Authentication settings, set the **Site URL** to the address your host gives you.

## Project structure

```
src/
  app/
    login/        Sign-in page
    pos/          Register and the cashier's own sales
    admin/        Dashboard, reports and back office
  components/     Shared components (ui/ holds the basic controls)
  lib/            Money, dates, reports, sign-in checks, validation, Supabase clients
scripts/          Seed scripts and database tests
supabase/         Migrations and local configuration
design-system/    Colours, type and layout rules
docs/             Screenshots
```

## How it stays safe

- Money is stored as whole paisa, so totals never pick up rounding errors.
- The database works out every total, tax amount and stock change. It never trusts figures from the browser.
- Row Level Security is on for every table, and cashiers cannot read cost prices.
- Nothing can be deleted through the app. Records are archived, voided or cancelled.

[AGENTS.md](AGENTS.md) lists the rules to follow when changing the code.

## Checks

```bash
npm run lint
npm run build
```

The database tests run against the local database and undo everything they do. In PowerShell:

```powershell
foreach ($t in 'rls', 'checkout', 'back-office') {
  Get-Content scripts\test-$t.sql | docker exec -i supabase_db_Kuch_Naya psql -U postgres -d postgres
}
```

## Licence

Copyright © 2026 Ubai Kamran. All rights reserved.
