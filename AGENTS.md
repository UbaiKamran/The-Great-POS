# POS System Rules
1. Money: store as integer paisa, never float.
2. RLS: enabled on every table.
3. Roles: enforce in RLS and server code, never UI only.
4. Deletion: no hard deletes (use is_active/status).
5. Integrity: never trust client totals; recalculate on server.
6. Timestamps: timestamptz in DB, display in Asia/Karachi.
7. Migrations: all schema changes via supabase migrations.
8. Secrets: strictly in .env.local, never commit.
9. Validation: validate all input with Zod schemas.
10. Code Style: keep files modular, focused, and small.

## Project Structure
- `src/app`: Next.js routes and page-specific components
- `src/components`: Shared components (`ui/` for shadcn UI)
- `src/lib`: Supabase clients, money math, validations, utils
- `scripts`: Database seed script and SQL verification tests
- `supabase`: Database migrations, config, and schema
- `design-system`: Design specs and brand documentation
- `docs`: README screenshots
