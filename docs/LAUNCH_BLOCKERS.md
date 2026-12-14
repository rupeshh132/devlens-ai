# PrepLens Pre-Launch Blocker Checklist

Updated on `release/3-pyq-api` (`2026-12-14`). No secrets or credentials are stored in this file.

| # | Item | Status | Notes / Verification Criteria |
|---|------|--------|-------------------------------|
| 1 | **Release 1, Release 2 & Release 3 Backend + H2 & PG 5433 Proof Tests** | `DONE` | Backend H2 full suite passed (`151` run, `0` failures, `0` errors, `3` pre-existing skipped); real PostgreSQL `16.16` (`localhost:5433`) proof tests passed (`23` security/proof + `5` `PyqAnswerCheckAndSearchProofTest`, `0` skipped). |
| 2 | **Release 3 Paid PYQ-to-API & Bundle Security Guard** | `DONE` | Added `POST /api/v1/learn/pyq/questions/{questionId}/check`, metadata-only `?search=`, `backend/scripts/import-pyq-seeds.mjs` (`416` papers / `15,202` questions idempotently imported on `localhost:5433`), switched `PyqHubPage` & `GlobalSearchModal` to API, and wired `npm run check:security` (`110` chunks scanned, `0` PYQ seed chunks/literals). |
| 3 | **Release 1 Deploy (`release/1-security`)** | `NOT STARTED` | Deploy `release/1-security` backend (Render) + frontend (Vercel). Verify `/swagger-ui` and `/api-docs` return `404` in `prod`. |
| 4 | **Secret Rotation & Read-Only SQL Checks** | `NOT STARTED` | Rotate Supabase `service_role` key; run read-only `SELECT`s for `ADMIN` users, `order_mock_%` `SUCCESS` rows, and paid `learn_users` without `SUCCESS` transactions; remove old `SECURITY_JWT_SECRET_KEY` stopgap. |
| 5 | **Storage Migration (`devlens-private`)** | `NOT STARTED` | Only **after** Release 1 is stable: `pg_dump` + storage snapshot, create/verify private `devlens-private` bucket, copy paid files, verify signed URLs/PDF viewer, update DB paths to `storage://`, then delete old public copies. |
| 6 | **Release 2 on Isolated Local PostgreSQL `5433`** | `DONE` | Ran `V1..V516` on empty PG `16.16` (`localhost:5433/devlens_test`), verified Flyway idempotency, `ddl-auto=validate`, `preplens_app` least-privilege role, and `release/1-security` rollback startup (`1/1` passed with default Flyway settings). |
| 7 | **Phase 3 API Fuzzing & Status Codes** | `PARTIAL` | Live `@Profile("fuzz")` OpenAPI probe (`494` requests, `218` paths on `localhost:8081` -> `5433`) passed with `0` stack/SQL leaks; fixed `GlobalExceptionHandler` (`400`/`404`/`405`) & `ResourceNotFoundException` (`404`). Full `schemathesis` CLI pass remains `UNVERIFIED` (Python/Docker not installed on this machine). |
| 8 | **Phase 4 DB Audit (`EXPLAIN ANALYZE` & Integrity on PG `5433`)** | `DONE` | Verified `idx_learn_pyq_papers_class_subject` Index Scan (`2.939 ms`), `idx_learn_pyq_questions_paper_id` Bitmap Index Scan (`1.269 ms`), `0` orphan rows in `learn_pyq_questions`, and `application-prod.yml` HikariCP `maximum-pool-size: 5`. Prod backup/restore drill remains `NOT STARTED`. |
| 9 | **Cloudflare Turnstile** | `NOT STARTED` | Ship frontend Turnstile widget + `VITE_TURNSTILE_SITE_KEY` on Vercel **first**, then set `TURNSTILE_ENABLED=true` and `TURNSTILE_SECRET_KEY` on Render (`application-prod.yml` defaults `TURNSTILE_ENABLED=false`). |
| 10 | **Rate Limit Enforcement (`RATE_LIMIT_ENFORCE`)** | `NOT STARTED` | Observe `[RATE_LIMIT_SHADOW]` and `[RATE_LIMIT_SHADOW_IP]` on Render (home Wi-Fi vs mobile data vs whatismyip) before flipping `RATE_LIMIT_ENFORCE=true`. |
| 11 | **OTP Per-IP Cap Enforcement (`OTP_IP_CAP_ENFORCE`)** | `NOT STARTED` | Observe `[OTP_IP_CAP_WOULD_BLOCK]` and verify client IP resolution on Render before flipping `OTP_IP_CAP_ENFORCE=true`. |
| 12 | **Custom Domain `api.preplens.in` + Cookie `Lax` + OAuth + iOS** | `NOT STARTED` | Point `api.preplens.in`, switch refresh cookie `SameSite=Lax`, update Google/GitHub OAuth redirect URIs, and test login persistence on iOS Safari + Chrome Incognito. |
| 13 | **Razorpay `rzp_test` → `rzp_live` Verification** | `NOT STARTED` | Run end-to-end test-mode checkout + webhook verification first; then switch to live keys + live webhook secret and complete one small real payment + refund. |
| 14 | **Policy Pages (Privacy, Terms, Refund)** | `NOT STARTED` | Publish Privacy Policy (disclosing 48-hour `otp_verifications.client_ip` retention for abuse prevention), Terms of Service, and Refund Policy. |
| 15 | **Monitoring, Backups & Remaining Phases (5, 7, 8)** | `NOT STARTED` | Configure Sentry (free), UptimeRobot (free), log alerts (`RECONCILIATION_REQUIRED`, `OTP_GLOBAL_CAP`), verify `pg_dump` + restore drill, run Phase 5 (Logic/Playwright), Phase 7 (Load/k6), and Phase 8 (Deployment Readiness) on staging. |

---

## What the Human Must Do

1. **Confirm Frontend Origins (`FRONTEND_URL`):** Provide the exact production/preview Vercel/custom-domain origins so `FRONTEND_URL` and `APP_OAUTH2_REDIRECT_URI` are set accurately on Render before deploying.
2. **Rotate Secrets:** Rotate the Supabase `service_role` key in the Supabase dashboard and update Render env vars.
3. **Run Read-Only SQL Checks on Shared DB:**
   - List all `ADMIN` users (`email`, `created_at`).
   - Check for `order_mock_%` orders with `SUCCESS` status in both LMS and Learn transaction tables.
   - Check for paid-plan `learn_users` with no `SUCCESS` transaction.
   - Check `flyway_schema_history` for versions `515` and `516` before merging `release/2-abuse`.
4. **Take `pg_dump` & Storage Snapshot:** Back up the Supabase database and storage buckets before any storage migration, Release 2 deploy, or Release 3 PYQ seed import.
5. **Create & Verify `devlens-private` Bucket:** In Supabase Storage, create the private bucket `devlens-private` (`public = false`) and run the storage migration only after Release 1 is live and stable.
6. **Production PYQ Import (Release 3):** After `pg_dump`, run `node backend/scripts/import-pyq-seeds.mjs --sql pyq_prod.sql` and apply against prod DB; only after verifying prod PYQ pages work, delete old Vercel deployments and optionally purge `frontend/src/data/pyqs/**` from git history.
7. **Optional Full Schemathesis CLI Pass:** Install Python + `schemathesis`, run `schemathesis run --help` to confirm flags, and execute `backend/scripts/run-schemathesis.ps1` against `localhost:5433`.
