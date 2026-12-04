# Roadmap: from working prototype to production

Rule we are following: **finish the backend first, then build the frontends.**

## Where we are

| Done | What |
|---|---|
| ✅ | Full database schema (31 tables), tested on Postgres 16 |
| ✅ | API for accounts, organisations, verifications, referee links, reports, candidate disputes, admin |
| ✅ | **B1: speed and hardening** (this release, see below) |
| ✅ | Postman collection for every endpoint |
| ⚠️ | Frontend is a working prototype. It will be rebuilt from your designs after the backend is finished |

### B1, shipped in this release
- Tokens verified locally (no call to Supabase per request). Org membership cached. `/api/me` makes **0 database calls** on a cache hit.
- Audit log writes no longer slow responses (staff actions still wait for their record).
- Structured request logs with a request id on every response, tokens never logged.
- `/health` (is it up) and `/ready` (can it reach the database, with timing).
- Graceful shutdown and correct keep-alive for Render.
- **Admin is isolated at the API:** separate allowed origins, optional mandatory 2-factor.
- 15 automated tests (`npm test -w apps/api`).

## Backend: remaining, in order

**B2. Admin API (so the admin app has everything it needs)**
Dashboard stats; searchable organisation list and detail; audit-log viewer with filters; review queue for checks; assign and message on disputes (thread); suspend/sanction organisations; invite and remove other platform admins.

**B3. Customer API completion**
Team members and invitations; pagination, search and filters on verifications; cancel a verification; link candidates to a person record (alias and duplicate detection); update organisation profile; downloadable PDF report; usage summary.

**B4. Notifications**
Worker that sends the queued messages: referee requests, reminders, candidate notices, dispute replies. Needs an email provider (Resend, Brevo or similar) and an SMS provider (Termii or similar).

**B5. Identity and documents**
Integrate a licensed BVN/NIN verification provider. Private document upload with short-lived signed links. Hash identifiers with a server secret.

**B6. Payments**
Paystack or Flutterwave checkout, idempotent webhook handler, enforce plan limits and credits.

**B7. Compliance**
Data-retention job, erasure workflow, consent notice texts, privacy policy and terms. NDPC registration and a data-protection impact assessment (needs a Nigerian data-protection lawyer).

**B8. Quality and operations**
CI that runs typecheck and tests on every push; integration tests against a test database; error tracking (Sentry); OpenAPI documentation; load test; backups and point-in-time recovery; separate staging and production projects.

**B9. Deployment**
Render in the same region as Supabase, paid plan, custom domains, production environment variables, MFA on for admins.

## Frontend: after the backend is done

**F1. Customer app** built from your designs: landing page, onboarding, dashboard, new check, report, team.
**F2. Admin app, a separate project** (`apps/admin`): its own domain, its own login, 2-factor required, no link to or from the customer app. The admin screens leave the customer app entirely.
**F3. Polish:** loading and error states, accessibility, mobile, performance, analytics.

## Production checklist (before real users)
- [ ] Supabase and Render in the same region, Render on a paid plan
- [ ] `ADMIN_REQUIRE_MFA=true` and admin app on its own domain
- [ ] Email confirmation ON with your own SMTP provider
- [ ] Secret key only on the server, never in the frontend or in git
- [ ] Backups / point-in-time recovery enabled
- [ ] Privacy policy, terms and acceptable-use policy reviewed by a lawyer
- [ ] Brand name cleared (CAC, trademark, domain)
