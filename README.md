# Workforce Verification Platform

Nigeria-first workforce verification web app, built from the concept paper.
Working brand name: **StaffCheck** (not cleared, change it in `apps/web/src/lib/brand.ts` and `index.html`).

```
apps/web   React + TypeScript + Vite + Tailwind   → Vercel
apps/api   Node.js + Express + TypeScript         → Render
supabase   SQL migrations (Postgres + Auth)       → Supabase
```

The browser uses Supabase **only for sign-in**. All data goes through the API with the
service-role key, and every table has RLS enabled with no policies (deny by default).

## What version 1 does

- Public site: home, how it works, Trust Centre, "see/correct/dispute my information" form
- Employer accounts: sign up, create organisation, **admin approval** before any check
- New verification: candidate details, lawful basis + notice confirmation, previous employers
- Reference links: unguessable one-time links (only a hash is stored) for employers to confirm role and dates
- Report: what was verified, sources and dates, limitations ("no result" is never "clean")
- Admin console: approve organisations, record identity-check outcomes, handle disputes
- Append-only audit log of creates, views, report opens, reviews

Deliberately **not** included yet (the paper says these need legal sign-off first): facial matching,
photo storage, adverse-record database, automated decisions.

## Database

`supabase/migrations/0001_init.sql` is the complete v1 schema (31 tables). Run it **once** on a fresh project.
It was tested on Postgres 16 and keeps every column the API already uses.

| Area | Tables |
|---|---|
| Accounts & tenancy | `profiles`, `organizations`, `org_members`, `org_invitations`, `platform_admins`, `org_sanctions` |
| People | `persons`, `person_names`, `person_identifiers` (hashes only), `person_photos` (record only, no face templates) |
| Verification | `verification_requests`, `verification_batches`, `verification_checks`, `check_events`, `reference_requests`, `consent_records`, `documents` |
| History & records | `employment_records`, plus dormant `person_records`, `record_evidence`, `record_disclosures` (need legal sign-off) |
| Candidate rights | `disputes`, `dispute_messages` |
| Money | `check_packages`, `plans`, `subscriptions`, `payments`, `webhook_events` |
| Operations | `notifications_outbox`, `api_keys`, `audit_logs` (append-only, monthly partitions) |

Security: RLS is on for every table with no policies, and `anon`/`authenticated` have no privileges, so only the API
(service-role key) can touch data. Optional `pg_cron` jobs are listed at the bottom of the SQL file.

## Test the API with Postman

Import `postman/Workforce-Verification.postman_collection.json` and `postman/local.postman_environment.json`,
fill in the environment values, then run folder **0 · Supabase Auth → Sign in** first. Each request has tests and saves
the IDs the next one needs.

## Run it locally

1. Create a Supabase project. In the SQL editor run `supabase/migrations/0001_init.sql`.
2. Supabase → Authentication → Providers: keep Email on. For quick testing you can turn off "Confirm email".
3. API:
   ```bash
   cd apps/api && cp .env.example .env     # fill in SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
   cd ../.. && npm install && npm run dev:api
   ```
4. Web:
   ```bash
   cd apps/web && cp .env.example .env.local   # fill in the three VITE_ values
   cd ../.. && npm run dev:web                 # http://localhost:5173
   ```
5. Sign up in the app, then make yourself platform admin (SQL editor):
   ```sql
   insert into platform_admins (user_id)
   select id from auth.users where email = 'you@example.com';
   ```
   Create an organisation, then open **Admin** and approve it.

## Deploy

**Render (API)**: New → Blueprint, point at this repo (uses `render.yaml`), or create a Web Service manually:
build `npm install && npm run build -w apps/api`, start `npm run start -w apps/api`.
Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CORS_ORIGINS` and `APP_URL` to your Vercel URL.

**Vercel (web)**: Import the repo, set Root Directory to `apps/web`, framework Vite.
Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_URL` (your Render URL).
`vercel.json` already handles SPA routing.

Free Render services sleep when idle, so the first request after a pause is slow.

## Still to decide or build

- **Identity provider** (BVN/NIN etc.): identity checks are recorded by a human reviewer in Admin until one is chosen.
- **Email/SMS** to referees: links are copied manually for now. Add a provider (e.g. Resend, Termii).
- **Payments** (Paystack/Flutterwave) and pricing: the paper's prices are unvalidated.
- **Legal**: privacy policy, retention periods, NDPC registration and a DPIA before launch.
- **Brand**: name clearance (CAC, trademark, domain), then logo and final copy.
- Team members/invites per organisation (the schema supports roles, the UI does not yet).
