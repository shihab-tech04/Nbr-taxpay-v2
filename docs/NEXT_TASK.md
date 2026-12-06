# Next task — Nbr-taxpay-v2

Sohojkor Citizen V2 — **Phase 1 of 2 (`M01–M10`: Complete Existing Application) Verified in Local Sandbox (Audited Main `288295c4`, Workflow `#228`)** · Canonical `evidence-manifest.json` `sourceDigest`: `1548c8bf76c7701b50eaeee8dc9bba8de72ab8f2604366d1231071aba8e62b5f`. Preserves all solved features, approved UI, `DS01–DS20` foundations, `UC01–UC125` audit register, SQL/RPC/API/RLS/security/Office/Nadia freeze, separate honest counts, and Master v4 denominators:
- **Master v4 Denominators (Unchanged)**: `146` Citizen features (`127` Direct + `19` Shared UI) / `125` stories (`115` Direct + `10` Shared UI) / `49` logical screens / `25` journeys / `25` table consumers / `813` UI-applicable acceptance rows / `60` document reconciliation rows / `25` design requirements / `40` design gates / `125` proposed component families / `363` deferred SQL-API rows / `180` excluded Office rows / `40` deferred proposal rows = `1,396` total historical rows.
- **Strictly Separated Evidence Status**: `54` rows with validated explicit direct requirement assertions, `759` rows mapped to legacy regression suites (`MAPPED_REGRESSION_SUITE`, `directRequirementAssertionStatus: 'UNVERIFIED'`), **`0/813 UNVERIFIED` human independent UI acceptance** (`docs/requirements/independent-review.json` preserved), and **`0/60` independent receipt-to-certificate sign-off**.

## TWO-PHASE PLAN (SUPERSEDES OLD FOUR-PHASE ROADMAP)
1. **Phase 1 of 2 (`M01–M10` — Complete Existing Application)**: Completed & verified in local sandbox (pending external Git/CI/ZIP/Pages verification and ChatGPT backend/independent review).
2. **Phase 2 of 2 (`M11–M20` — Final Reusable-Component Catalogue Consolidation & Cumulative Acceptance)**: Deferred until Phase 1 passes remote CI and ChatGPT verification.

## WHAT IS DONE (PHASE 1 OF 2 · `M01–M10`)
- **`M01` Foundation Preserved**: `148`-line generated `src/index.css` (`--reference-focus: #5CA8D8;`, `--sobaike-control-focus: #3A7CA5;`, `sync-design-tokens --check` PASS), `1300px` layout, 5-table desktop overflow-free geometry, Frequent Heads, and `87/87` Core Payments `/all-taxes` route mappings.
- **`M02–M04` & `M09` Evidenced Gaps Fixed (`<= 200` impl lines/file)**:
  - Dispatched `notifyDashboardRefresh()` (`DASHBOARD_REFRESH_EVENT`) on payment completion & walk-in claim (`useV1DashboardRead.ts`, `DomainStateContext.tsx`).
  - Added fail-closed `seenReceived` duplicate-beneficiary guard in `v1DashboardProjection.ts`.
  - Propagated connected `selfAlias` into `dashboardMetricsLogic.ts`, `dashboardOverviewLogic.ts`, `DashboardView.tsx`, `RecentPaymentsTable.tsx`, `unifiedPaymentHelpers.ts`, `unifiedPaymentTableLogic.ts`, and `historyQueryParams.ts`.
  - Wired `useV1DashboardRead` into `HistoryView.tsx` and `TaxCreditCertificatesView.tsx` for connected readback parity with `DashboardView.tsx`.
  - Preserved `user.lastLoginAt` for non-User1 (`user2..user30`) profiles in `profileUtils.ts` without leaking User1 sample registration data.
- **Direct Multi-Taxpayer `User1–User30` & Connected Regression Coverage Added**:
  - `src/features/dashboard/dashboardShellParity.test.tsx` (`19/19` PASS) and live Chromium `B09-account-isolation-notice-deferral` proving non-User1 `user5` completing a 3-taxpayer payment (`4,000` self + `7,500` `user12` + `2,500` `user20` = `14,000`), reload readback without duplication, exact redacted recipient visibility (`user12`, `user20`), and zero leakage on `user30` / `user1`.
- **Mandatory Sandbox Gates Verified**: `npm run preflight` PASS (`arch:check` `0` violations across `521` TS files, `sync-design-tokens --check` PASS, `generate-evidence-manifest --check` PASS, `tsc --noEmit` PASS, `eslint .` `0` errors/warnings), 4-TZ `npm test` (`261/261` × `4` = `1,044/1,044` PASS), `ci-interactive-browser.cjs` (`15/15` PASS, `0` console errors), `ci-viewport-matrix.cjs` (`7/7` across `14` viewports PASS), `ci-pdf-print-verification.cjs` (`6/6` PASS), and production `--base=/Nbr-taxpay-v2/` build + `pages-smoke.cjs` PASS.

## CHATGPT BACKEND / INTEGRATION DEPENDENCIES (NO SQL/RPC/API CHANGES MADE)
1. Citizen corrections read RPC/endpoint (`correctionsStatus` currently remains `'unavailable'` in connected mode in `v1DashboardCollections.ts`).
2. Live connected payment write-through into Supabase `sim_*` tables backing `sim_my_payment_history`.
3. Official Tax Credit Certificates (`F-18`, deferred pending live NBR SQL/API records).

## RESUME FROM HERE (EXTERNAL ACTIONS & CHATGPT HANDOFF)
1. **External Commit, Remote CI, ZIP & Pages Verification (No Premature COMPLETE/LIVE Claim)**: Because `.git` is absent in the sandbox, commit and push all verified files (including canonical `docs/requirements/evidence-manifest.json` with `sourceDigest` `1548c8bf76c7701b50eaeee8dc9bba8de72ab8f2604366d1231071aba8e62b5f`) on top of `288295c4` to `shihab-tech04/Nbr-taxpay-v2`, confirm remote GitHub Actions CI passes all jobs (refreshing Workflow `#228`), and verify live GitHub Pages `version.txt`.
2. **Independent Acceptance & Phase 2 Gate**: Hand off to ChatGPT for backend/integration verification and independent review (`0/813 UNVERIFIED` preserved; `0/60` independent receipt sign-off). Hold **Phase 2 of 2 (`M11–M20`)** until Phase 1 passes remote gates.
