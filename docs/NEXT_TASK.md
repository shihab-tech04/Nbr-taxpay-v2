# Next task — Nbr-taxpay-v2

Sohojkor Citizen V2 — Cycle 1 Final All Tax Payments Acceptance is implemented and verified on Citizen frontend while preserving Gift Tax, Travel Tax, Office, V1, and `GEMINI.md` Rule 1 backend/SQL freeze.

- **Completed (Cycle 1 — Final All Tax Payments Acceptance)**:
  - Restored `modal-dirty-guard` (`Save Draft` / `Discard` / `Cancel`) across Escape, Back, and Close actions without modifying `ci-interactive-browser.cjs:550` assertions.
  - Replaced per-head remarks with ONE optional parent-level `Payment Remarks / Invoice Reference` field (`<= 4,000` Unicode chars / `<= 16,000` UTF-8 bytes) preserving exact whitespace, Bengali, and multiline content across Stage 2, Stage 3 preview, drafts, receipt, and certificate, and fixed editable multiline outlined borders (`formComponents.ts`).
  - Kept NBR notice/reference optional for ordinary `MAKE_PAYMENT` (including `assessed_demand`) with regex validation on supplied non-empty values; verified exact 7-group order across all 170 V1 records (including disabled blocked heads `#5` and `#150`), restored `Select All`, `Select All Matching`, `Clear selection`, `/ 256` cap indicator, quick suggested chips, expandable `Calculations`, and `Pay Again` amount preservation (`25000`).
  - Verified `>= 14px` Stage 1–3 typography (`smallCount: 0`), `AppDialog` responsive mobile header & remarks label fit, and zero horizontal overflow at `1440px`, `390px`, and `320px` across signed-out and signed-in journeys (`playwright-cli` on `:3000`).
- **Verification**: Ran and passed `npm run arch:check`, `npm run typecheck`, `lint_applet`, `compile_applet`, Vite production Pages build (`--base=/Nbr-taxpay-v2/`), and all 19 unit/SSR test suites across 4 timezones (`UTC`, `Asia/Dhaka`, `America/Los_Angeles`, `America/New_York`).

Next steps:
1. Run V1 SHA `69d4ff02` side-by-side comparison and full Playwright CI workflow (`ci-interactive-browser.cjs` + `pages-smoke.cjs`) in the git-connected repository environment, then commit and push verified changes to `main`.
2. Keep `F-18` SQL/RPC/API/Office sync (`23` `SHARED_CONTRACT` rows) deferred until a separate backend milestone.
