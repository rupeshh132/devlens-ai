# PrepLens Pre-Launch Blocker Checklist

Updated on `release/2-abuse` (`2026-12-13`, feature freeze). No secrets or credentials are stored in this file.

| # | Item | Status | Notes / Verification Criteria |
|---|------|--------|-------------------------------|
| 1 | **Release 1 & Release 2 Code + H2 & PG 5433 Proof Tests** | `DONE` | Backend H2 suite passed (`146` run, `0` failures, `0` errors, `3` pre-existing skipped); real PostgreSQL `16.16` (`localhost:5433`) security/proof tests passed (`23` run, `0` failures, `0` errors, `0` skipped). |
| 2 | **Release 1 Deploy (`release/1-security`)** | `NOT STARTED` | Deploy `release/1-security` backend (Render) + frontend (Vercel). Verify `/swagger-ui` and `/v3/api-docs` return `404` in `prod`. |
| 3 | **Secret Rotation & Read-Only SQL Checks** | `NOT STARTED` | Rotate Supabase `service_role` key; run read-only `SELECT`s for `ADMIN` users, `order_mock_%` `SUCCESS` rows, and paid `learn_users` without `SUCCESS` transactions; remove old `SECURITY_JWT_SECRET_KEY` stopgap. |
| 4 | **Storage Migration (`devlens-private`)** | `NOT STARTED` | Only **after** Release 1 is stable: `pg_dump` + storage snapshot, create/verify private `devlens-private` bucket, copy paid files, verify signed URLs/PDF viewer, update DB paths to `storage://`, then delete old public copies. |
| 5 | **Release 2 on Isolated Local PostgreSQL `5433`** | `DONE` | Ran `V1..V516` on empty PG `16.16` (`localhost:5433/devlens_test`), verified Flyway idempotency, `ddl-auto=validate`, `preplens_app` least-privilege role, and `release/1-security` rollback startup (`1/1` passed with default Flyway settings). |
| 6 | **Schemathesis CLI & OpenAPI Fuzz Pass** | `UNVERIFIED` | `schemathesis` and `python` are not installed on this machine, so `schemathesis run --help` flags are unverified. Run `backend/scripts/run-schemathesis.ps1` once installed against `localhost:5433`. |
| 7 | **Cloudflare Turnstile** | `NOT STARTED` | Ship frontend Turnstile widget + `VITE_TURNSTILE_SITE_KEY` on Vercel **first**, then set `TURNSTILE_ENABLED=true` and `TURNSTILE_SECRET_KEY` on Render (`application-prod.yml` defaults `TURNSTILE_ENABLED=false`). |
| 8 | **Rate Limit Enforcement (`RATE_LIMIT_ENFORCE`)** | `NOT STARTED` | Observe `[RATE_LIMIT_SHADOW]` and `[RATE_LIMIT_SHADOW_IP]` on Render (home Wi-Fi vs mobile data vs whatismyip) before flipping `RATE_LIMIT_ENFORCE=true`. |
| 9 | **OTP Per-IP Cap Enforcement (`OTP_IP_CAP_ENFORCE`)** | `NOT STARTED` | Observe `[OTP_IP_CAP_WOULD_BLOCK]` and verify client IP resolution on Render before flipping `OTP_IP_CAP_ENFORCE=true`. |
| 10 | **Custom Domain `api.preplens.in` + Cookie `Lax` + OAuth + iOS** | `NOT STARTED` | Point `api.preplens.in`, switch refresh cookie `SameSite=Lax`, update Google/GitHub OAuth redirect URIs, and test login persistence on iOS Safari + Chrome Incognito. |
| 11 | **Razorpay `rzp_test` → `rzp_live` Verification** | `NOT STARTED` | Run end-to-end test-mode checkout + webhook verification first; then switch to live keys + live webhook secret and complete one small real payment + refund. |
| 12 | **Policy Pages (Privacy, Terms, Refund)** | `NOT STARTED` | Publish Privacy Policy (disclosing 48-hour `otp_verifications.client_ip` retention for abuse prevention), Terms of Service, and Refund Policy. |
| 13 | **Monitoring & Backups** | `NOT STARTED` | Configure Sentry (free), UptimeRobot (free), log alerts for `RECONCILIATION_REQUIRED` and `OTP_GLOBAL_CAP`, and verify `pg_dump` + restore drill. |
| 14 | **Phase 3–8 Pre-Launch Audits** | `NOT STARTED` | Phase 3 (API/Schemathesis on `localhost:5433`), Phase 4 (DB/`EXPLAIN ANALYZE`), Phase 5 (Logic/Playwright), Phase 6 (UI/UX/a11y/SEO/Lighthouse), Phase 7 (Load/k6), Phase 8 (Deployment Readiness). |

---

## What the Human Must Do

1. **Confirm Frontend Origins (`FRONTEND_URL`):** Provide the exact production/preview Vercel/custom-domain origins so `FRONTEND_URL` and `APP_OAUTH2_REDIRECT_URI` are set accurately on Render before deploying.
2. **Rotate Secrets:** Rotate the Supabase `service_role` key in the Supabase dashboard and update Render env vars.
3. **Run Read-Only SQL Checks on Shared DB:**
   - List all `ADMIN` users (`email`, `created_at`).
   - Check for `order_mock_%` orders with `SUCCESS` status in both LMS and Learn transaction tables.
   - Check for paid-plan `learn_users` with no `SUCCESS` transaction.
   - Check `flyway_schema_history` for versions `515` and `516` before merging `release/2-abuse`.
4. **Take `pg_dump` & Storage Snapshot:** Back up the Supabase database and storage buckets before any storage migration or Release 2 deploy.
5. **Create & Verify `devlens-private` Bucket:** In Supabase Storage, create the private bucket `devlens-private` (`public = false`) and run the storage migration only after Release 1 is live and stable.
6. **Run Local PostgreSQL `5433` Verification:** Install PostgreSQL 16 (port `5433`) or Docker, run `backend/scripts/bootstrap-supabase-roles.sql` and `backend/scripts/run-pg-5433-tests.ps1`, and test `release/1-security` startup against the `V516`-migrated local DB.
7. **Install `schemathesis` & Verify Flags:** Install Python + `schemathesis`, run `schemathesis run --help` to confirm `--include-path` / `--exclude-path` flags, and execute Pass 1 & Pass 2 from `backend/scripts/run-schemathesis.ps1` against `localhost:5433`.
