# Next task — Nbr-taxpay-v2

Sohojkor Citizen V2 — **Rev47.1 Complete: Final GitHub Merge, CI Recovery & Release Readiness** · Canonical `evidence-manifest.json` `sourceDigest`: `d068b2cfeec4d2d34ea62af6769dbc3f37445d576cfac5c360d3abbf6979f464` · Synchronized with authoritative GitHub `main` (`9ee3336aa93d5f1a94aae2ecddc9bff81dc57321`), reconciled against Taxpayer V1 (`72c68598c8ef64d8a085290d00cdeec6cf07ae66`), and resolved all CI failures from workflows `#286` (compiled smoke profile copy assertion) and `#287` (Travel Tax fixed-date fragility via injectable `todayYmd` reference date + deterministic test clock + future-date audit across all 29 suites) plus all remaining Rev43–Rev46.1 V1-parity selector drift across all 4 Playwright/Ghostscript CI verification scripts. Preserves `.github/workflows/citizen-pages.yml` and `bun.lock` (`90,227` bytes, SHA-256 `38c726ecdac0be1fd827449530b2542be07e02bcf2b7e2d4df6e310c7555369c`) untouched, `GEMINI.md` Rule 1 backend freeze, Nadia exclusion, and immutable Master v4 denominators (`1,396` total = `813` UI [incl. `60` doc subset] + `363` SQL/API + `180` Office + `40` proposal; independent human review remains `0/813 UNVERIFIED`).

## LIVE PRODUCTION & CI BASELINE AUDIT
- **Authoritative Main HEAD Reference**: `9ee3336aa93d5f1a94aae2ecddc9bff81dc57321` (remote repo; sandbox has no `.git` or git push credentials — integrate via clean-source ZIP export or authorized Git commit).
- **Local Preflight, Tests, Build & Full 4-Suite CI Verification**: Verified via `bun install --frozen-lockfile`, `npm run preflight` (`arch:check` `0` violations `<= 200` lines, token sync, `evidence-manifest.json --check` PASS, `verify-cycle-progress.mjs --no-write` PASS, `tsc --noEmit`, `eslint .` `0` errors/`0` warnings), full 4-timezone unit suite (`1,070 × 4 = 4,280/4,280` PASS across `29` test suites in `UTC`, `Asia/Dhaka`, `America/Los_Angeles`, `America/New_York`, `0` skips/dupes/plan errors, plus future-date clock `2027-06-15` audit), production Pages build (`--base=/Nbr-taxpay-v2/`, `VITE_SUPABASE_DISABLED=false`) + `scripts/pages-smoke.cjs` PASS (verified live CMS banner & logo GETs + `320px`/`375px`/`390px` mobile zero overflow), `scripts/ci-interactive-browser.cjs` PASS (`15/15` scenarios, `33/33` consumerProofs, `0` console errors), `scripts/ci-pdf-print-verification.cjs` PASS (`6/6` checks via Ghostscript + Chromium), and `scripts/ci-viewport-matrix.cjs` PASS (`14` viewports, `7/7` checks, `0` overflow, `0` console errors).
- **Live Hosted Supabase Notice State (Read-Only)**: `taxpay_cms_publication_notices` requires Office admin publication outside Citizen sandbox (`GEMINI.md` Rule 1).

## FULL LOCKED SUITE G VERIFICATION (`sourceDigest`: `d068b2cfeec4d2d34ea62af6769dbc3f37445d576cfac5c360d3abbf6979f464`)
- `npm run preflight`: PASS (`0` `arch:check` violations `<= 200` lines, `0` type/lint errors or warnings).
- `reports/ci-verify/unit-test-evidence.tap` (`1179ecdb4839cf2305f7de8481ff1164f16d5f77d0b8f7b055fd60286c13ca7e`): `4,280/4,280` PASS across 4 TZs (`1,070 × 4`).
- `reports/ci-verify/browser-evidence.json` (`430c5e39ef94b90fd12787225f90865be9cd73b6942271919dea9eda0561d44e`): `15/15` PASS, `33/33` `consumerProofs` PASS, `0` console errors.
- `reports/ci-verify/pdf-print-evidence.json` (`0da47e384eee025837e98674a701c5f2542fa9566aa0eff990c615e8a7a741e0`): `6/6` PASS.
- `reports/ci-verify/viewport-matrix-evidence.json` (`1141354c6b88d127db204205c6b5d668cd836e768f0980060b67416ae01f478f`): `14` viewports, `7/7` PASS.
- `reports/ci-verify/evidence-manifest-run.json` (`d0a7ea65568790080f48eba5dda70fe3bbe96177aea552d233d3eded8abbaf26`): `RELEASE_EVIDENCE_GATE: PASS` (`813/813` mapped UI, `810/810` direct, `0/813 UNVERIFIED` independent review).
- `reports/ci-verify/reconciliation-813-run.json` (`77a6595b0e3829c340dc2070a49444a6b71241f478db41aff5b0d9f8efa3ba02`): `810 FRONTEND_PASS`, `0 FRONTEND_OPEN`, `3 EXTERNAL_ONLY`, `69` composite external, `60/60` doc subset, `c04RawBypasses: 0`.
- `reports/ci-verify/cycle-gate-report.json` (`da96c7a4d4b802ff8175126674dda83238c4a7817d02ec291499a0b762c12f52`): `candidateEngineeringChecksPassed: true`, `perConsumerProofsPassed: true`, `20/21` `C0`, `["M15","M16","M17"]` closed, honest external blockers preserved.
- `reports/ci-verify/evidence-SHA256SUMS` (`41e3bd36a68c4f81aafa5e4e59148d8cac5f6efa8b70935a2f5c6827a32fb973`): `sha256sum -c` `7/7 OK`.
- Connected production Pages build (`--base=/Nbr-taxpay-v2/`, `VITE_SUPABASE_DISABLED=false`, `VITE_CMS_REALTIME_ENABLED=true`) + `scripts/pages-smoke.cjs` + clean-source ZIP export (`scripts/export-clean-source-zip.mjs`): PASS (`0` junk leaks, `bun.lock` exact match).

## GENUINE EXTERNAL CONSTRAINTS BLOCKING B02–B07 (OUTSIDE SANDBOX CREDENTIALS / BACKEND FREEZE)
1. **B02 — M18 `6/6` Live Office -> Supabase -> Citizen Publication (`C0-M18-06`, also required by A12 for 4th closed milestone group)**: No Office/Supabase admin credentials (`SUPABASE_ACCESS_TOKEN`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DB_URL` unset) and backend/Office mutations are frozen (`GEMINI.md` Rule 1). Note: even after B01 fixes `#233` retrieval & `baseline-inventory.json`, A12 (`verify-cycle-progress.mjs --require-executed`) will intentionally remain at `UNVERIFIED_EXTERNAL_PUBLISHER` (`3/4` groups) until genuine Office publication evidence closes `C0-M18-06`.
2. **B03 — M19 Canonical `UC01–UC125` Catalogue & PO `T02` Sign-Off**: No Google Drive access in sandbox; both V2 & V1 repos contain `0/125` `UC01–UC125` definitions.
3. **B04 — Connected SQL/API (`363` + `69` Composite + `3` `F-003-T01..03`)**: Frozen under `GEMINI.md` Rule 1; no `supabase`/`psql` CLI or database credentials in sandbox.
4. **B05 — Independent Human Functional Acceptance (`0/813 UNVERIFIED`)**: Must be certified by an independent human reviewer, not self-certified.
5. **B06 & B07 — Off-GitHub Google Drive Git Backup, Closing 7 PRs, Pushing `main`, Live Pages Deploy & Verified `version.txt`**: No `.git` repo, no `GH_TOKEN`/`GITHUB_TOKEN`, and no Google Drive/`rclone` credentials in sandbox.




