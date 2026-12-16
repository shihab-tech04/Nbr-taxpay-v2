# Next task — Nbr-taxpay-v2

Sohojkor Citizen V2 — **Rev46.2 Complete: GitHub Push Hygiene & Full CI Verification Closure** · Canonical `evidence-manifest.json` `sourceDigest`: `3d5550e0b3cc020b5c0bac3e0655840a8873755c3aea88a111e2f1f70859c201` · Reconciled against Taxpayer V1 Main (`01e6d8a7e3118757636f34359b0487c441748ef6` / `971da213abf78e0cebfd5d0582261b2f4b959dde`) and resolved all GitHub push/CI blockers from runs `#279–#283` (`.gitignore` excludes `.aistudio/` & `.aistudio-verify/`, `public/assets/aistudio/` removed, `evidence-manifest.json` `bun.lock` parity fixed to `90227` bytes / `38c726ecd...`, `320px` Home header & `901px`/`1024px` History table overflow fixed, `/drafts` route restored directly to `DraftsView`, and all 4 CI Playwright/Ghostscript verification scripts aligned with Rev43–Rev46.1 V1 parity and verified passing locally). Preserves `.github/workflows/citizen-pages.yml` and `bun.lock` untouched, `GEMINI.md` Rule 1 backend freeze, Nadia exclusion, and immutable Master v4 denominators (`1,396` total = `813` UI [incl. `60` doc subset] + `363` SQL/API + `180` Office + `40` proposal; independent human review remains `0/813 UNVERIFIED`).

## LIVE PRODUCTION & CI BASELINE AUDIT
- **Main HEAD Reference**: `2192ecf2` / `74873fa0a9d8fa322e59be44c635d3ed0288c288` (remote repo; sandbox has no `.git` or git push credentials — push via AI Studio GitHub Push).
- **Local Preflight, Tests, Build & Full 4-Suite CI Verification**: Verified via `npm run preflight` (`arch:check` `0` violations `<= 200` lines, token sync, `evidence-manifest.json --check` PASS, `tsc --noEmit`, `eslint .` `0` errors/`0` warnings), full `npm run test` (`1,069/1,069` PASS across `29` test suites), production Pages build (`--base=/Nbr-taxpay-v2/`, `VITE_SUPABASE_DISABLED=false`) + `scripts/pages-smoke.cjs` PASS (verified live CMS banner & logo GETs + 320px/390px mobile zero overflow), `scripts/ci-interactive-browser.cjs` PASS (`15/15` scenarios, `33/33` consumerProofs), `scripts/ci-pdf-print-verification.cjs` PASS (`6/6` checks via Ghostscript + Chromium), and `scripts/ci-viewport-matrix.cjs` PASS (`14` viewports, `7/7` checks, `0` overflow, `0` console errors).
- **Live Hosted Supabase Notice State (Read-Only)**: `taxpay_cms_publication_notices` requires Office admin publication outside Citizen sandbox (`GEMINI.md` Rule 1).

## FULL LOCKED SUITE G VERIFICATION (`sourceDigest`: `4d84c94009e31ed2e500d5e609e2957e60955202777de67364473d6872fd8dfc`)
- `npm run preflight`: PASS (`0` violations across `531` TS / `502` impl files `<= 200` lines, `0` type/lint errors).
- `reports/ci-verify/unit-test-evidence.tap` (`e3e8317ae80c2fa734f34e0e40c0aad00bbdaf57d77ab86b4e67b8d70511c2e6`): `4,240/4,240` PASS across 4 TZs (`1,060 × 4`).
- `reports/ci-verify/browser-evidence.json` (`5719a6f4bdd06b8de0db0f261467d6b51d0c614781ffabd7cfd20a2e9771ca44`): `15/15` PASS, `33/33` `consumerProofs` PASS, `0` console errors.
- `reports/ci-verify/pdf-print-evidence.json` (`12ce4208b1320cae67ce242bad3b855bcd309bdb550b86888d6d39e80816a77b`): `6/6` PASS.
- `reports/ci-verify/viewport-matrix-evidence.json` (`3f91f4ba7e1affc54876d2afcbb1f52fcee359491fe000531dedce756a473ee6`): `14` viewports, `7/7` PASS.
- `reports/ci-verify/evidence-manifest-run.json` (`4af69968f01a1685f9533b1ec98280947dc1530f04bf356868841b1a5b216caa`): `RELEASE_EVIDENCE_GATE: PASS` (`813/813` mapped UI, `810/810` direct, `0/813 UNVERIFIED` independent review).
- `reports/ci-verify/reconciliation-813-run.json` (`f86f0a1b2a22c23237fe5ec27579b6cd945046ad54897721c82e3b062dca741b`): `810 FRONTEND_PASS`, `0 FRONTEND_OPEN`, `3 EXTERNAL_ONLY`, `69` composite external, `60/60` doc subset, `c04RawBypasses: 0`.
- `reports/ci-verify/cycle-gate-report.json` (`f7f8e344a88b2f39d780248d5eea8bf77690aad997906b4e352c855a29443f8b`): `candidateEngineeringChecksPassed: true`, `perConsumerProofsPassed: true`, `20/21` `C0`, `["M15","M16","M17"]` closed, honest external blockers preserved.
- `reports/ci-verify/evidence-SHA256SUMS` (`a97b1330172ef3c93e6be58675c3a2da8cc9ae5ec62708a3121985ddd87da6ca`): `sha256sum -c` `7/7 OK`.
- Connected production Pages build (`--base=/Nbr-taxpay-v2/`, `VITE_SUPABASE_DISABLED=false`, `VITE_CMS_REALTIME_ENABLED=true`) + `pages-smoke.cjs` + clean source ZIP restore test: PASS (`dist/` cleaned).

## GENUINE EXTERNAL CONSTRAINTS BLOCKING B02–B07 (OUTSIDE SANDBOX CREDENTIALS / BACKEND FREEZE)
1. **B02 — M18 `6/6` Live Office -> Supabase -> Citizen Publication (`C0-M18-06`, also required by A12 for 4th closed milestone group)**: No Office/Supabase admin credentials (`SUPABASE_ACCESS_TOKEN`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DB_URL` unset) and backend/Office mutations are frozen (`GEMINI.md` Rule 1). Note: even after B01 fixes `#233` retrieval & `baseline-inventory.json`, A12 (`verify-cycle-progress.mjs --require-executed`) will intentionally remain at `UNVERIFIED_EXTERNAL_PUBLISHER` (`3/4` groups) until genuine Office publication evidence closes `C0-M18-06`.
2. **B03 — M19 Canonical `UC01–UC125` Catalogue & PO `T02` Sign-Off**: No Google Drive access in sandbox; both V2 & V1 repos contain `0/125` `UC01–UC125` definitions.
3. **B04 — Connected SQL/API (`363` + `69` Composite + `3` `F-003-T01..03`)**: Frozen under `GEMINI.md` Rule 1; no `supabase`/`psql` CLI or database credentials in sandbox.
4. **B05 — Independent Human Functional Acceptance (`0/813 UNVERIFIED`)**: Must be certified by an independent human reviewer, not self-certified.
5. **B06 & B07 — Off-GitHub Google Drive Git Backup, Closing 7 PRs, Pushing `main`, Live Pages Deploy & Verified `version.txt`**: No `.git` repo, no `GH_TOKEN`/`GITHUB_TOKEN`, and no Google Drive/`rclone` credentials in sandbox.




