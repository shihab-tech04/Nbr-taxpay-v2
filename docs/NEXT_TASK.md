# Next task — Nbr-taxpay-v2

Sohojkor Citizen V2 — **Rev42 Final: Workflow #277 B01 Resolution & Release Readiness (Lane U Only)** · Canonical `evidence-manifest.json` `sourceDigest`: `4d84c94009e31ed2e500d5e609e2957e60955202777de67364473d6872fd8dfc` (updated from Rev41 `5ac3c07f75185c168f96ef2e4d2e9ab1d293380012b8cdfd9cae07cb3516e9df`) · Tracked `bun.lock` exact `90227B` (`38c726ecdac0be1fd827449530b2542be07e02bcf2b7e2d4df6e310c7555369c`). Preserves all solved features (`M01–M17`, Rev40 & Rev41 fixes, PR `#18` reconciliation, `810` direct assertions, `813` mapped UI results, `4,240` 4-TZ executions, `DS01–DS25` / `FI01–FI16` / `UW01–UW16` / `T01–T25` adoption matrix, `432`-row backend handoff), `GEMINI.md` Rule 1 backend freeze, Nadia exclusion, and immutable Master v4 denominators (`1,396` total = `813` UI [incl. `60` doc subset] + `363` SQL/API + `180` Office + `40` proposal).

## LIVE PRODUCTION & WORKFLOW #277 AUDIT (`2026-12-14 UTC`)
- **Main HEAD**: `74873fa0a9d8fa322e59be44c635d3ed0288c288` (`chore(ci): reconcile PR #18 and update CI workflows`).
- **Live Pages `version.txt`**: `f186b781690b5c1737d91cae500a15970874e9b4` (`https://shihab-tech04.github.io/Nbr-taxpay-v2/`).
- **Workflow `#277` (`49192974568`, SHA `74873fa0`) Completed Result**: `recovery` **PASS** (`pre-release-8520644-recovery` `57,615,296B`); `build` Steps 1–19 **PASS** (incl. 4-TZ tests, connected Pages build/smoke, `15/15` browser, `6/6` PDF/print, `14` viewports, `citizen-acceptance-evidence` `22,024,920B`); **Step 20 (`Enforce mandatory exact-head A12 release evidence gate`) FAILED (`exit 1`)**; `deploy` skipped.
- **Root Causes Found & Fixed in B01 (`.github/workflows/citizen-pages.yml` + `src/design-system/VerificationCycleGate.test.ts`, without weakening A12)**:
  1. Replaced `curl -fsSL -H "Authorization: Bearer ${GH_TOKEN}" .../artifacts/16000400853/zip` (which leaks `Authorization` across GitHub's 302 redirect to Azure Blob SAS URLs) with `gh api "repos/${GITHUB_REPOSITORY}/actions/artifacts/16000400853/zip" > "$hist_zip"`.
  2. Fixed `$baseline_inventory` serialization: wrote plain 566-entry JSON array `JSON.stringify(historical.sourceDigestInventory, null, 2)` (matching `Array.isArray(baselineSourceFiles)` in `scripts/verify-cycle-progress.mjs:753`) instead of a wrapper object, and explicitly verified `historical.summary.executedRunMetadata.sourceSha === 'ef11268096b522700f6b161fd0fb106f15db07c3'` alongside `ciRun === '47678061795'` and length `566`.
  3. Added regression assertions in `src/design-system/VerificationCycleGate.test.ts` (preserving exact `4,240/4,240` test executions and keeping A12 strictly intact with zero `--external-publisher-verified` fabrication).
- **Live Hosted Supabase Notice State (Read-Only Verified)**: `GET /rest/v1/taxpay_cms_publication_notices?select=*` still reports `banner` revision `0` and `logo` revision `0` (no live Office publication committed yet).
- **Open PRs**: Still `7` open (`#18` reconciled locally; `#15`, `#14`, `#13`, `#10`, `#8`, `#7` superseded by `main`).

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




