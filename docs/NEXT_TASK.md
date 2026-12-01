# Next task — Nbr-taxpay-v2

Sohojkor Citizen V2 — **Final Master Implementation: Design System, Legacy Migration and 100% Sandbox Acceptance** (Audited V2 `30e480f5b1554e4f819d94387aa83e9295f0317a`, Audited V1 `ec5dd90157898a2db485549315b5557c2120675d`, latest V1 Main `c439dffc4f243e2260fd132004561b5afeb1701a`) is implemented and verified co-cleanly in the sandbox.

- **WHAT IS DONE (Phases A–H / Audit Defects A01–A15)**:
  - **Phase A (Unified V1 Design System — A01, A06, A10, A15)**: Unified primary brand palette onto V1 citizen blue (`#2C5EAD` / `#2F55A4`, hover `#1C3D70` / `#1E4484`), removed duplicate font `@import` in `src/index.css`, added `'Noto Sans Bengali'` to `.home2-import-root`, and enforced `>= 14px` (`0.875rem`) minimum typography across design-system tokens and `.public-help-panel`.
  - **Phase B (Unified Application Shell & Route Contract — A02, A09)**: Replaced legacy green `"সহ"` box and dark-slate footer in `Navbar.tsx` / `Footer.tsx` with official NBR + Sohojkor dual-logo identity and citizen surface; enforced `ELIGIBLE_RETURN_PATHS` allowlist in `sanitizeReturnPath` (rejecting unknown routes and excluded `/office`, `/admin`, `/nadia`).
  - **Phase C (Shared Modal & Payment Entry Architecture — A03, A04, A05)**: Migrated `HomeDialogShell` onto canonical `AppDialog` (`headerVariant="v1"`, `responsiveBottomSheet`), restored `OtherTaxDialog` Back button and V1 service accent icons (`#087992` Travel, `#8251b4` Gift), migrated `TravelTaxView` and `SharedPayTaxProgressiveModal` / `SharedPaymentChannelStep` / `SharedPaymentResultStep` to canonical V1 presentation, and migrated `LoginView` to `AppDialog` (`id="citizen-login-modal"`).
  - **Phase D–F (Tables, V1 `#1172`/`#1164` & Dead-Code Cleanup — A07, A08, A11, A13)**: Wired mobile `<AppTablePagination>` into `UnifiedPaymentTable`, added `?activityView=received` support in `HistoryView`, masked `SAVED_TIN:` external recipient TINs in `maskTinForDisplay` / `collectMaskedTransactionTaxpayers`, deleted obsolete `PaymentSuccessCard.tsx`, and removed unused screenshot PNGs under `public/assets/aistudio/`.
  - **Phase G–H (Verification & Honest Reporting — A12, A14)**: `npm run arch:check` (`425` TS files, `406/406` production-reachable, `0` violations), `npm run typecheck`, `compile_applet`, `lint_applet`, 4-timezone `npm test` (`132/132` × 4 = `528/528` PASS), `/Nbr-taxpay-v2/` Pages smoke test, and `scripts/ci-interactive-browser.cjs` all verified.

- **RESUME FROM HERE (External release workflow)**:
  - Sync verified repository state into external git-connected repository (`shihab-tech04/Nbr-taxpay-v2`, Audited Main `30e480f5b1554e4f819d94387aa83e9295f0317a`), push and merge via protected PR workflow, verify GitHub Actions Pages publishing (`version.txt` + `/Nbr-taxpay-v2/` assets), and complete independent ChatGPT review (`independent_ui_acceptance` remains `UNVERIFIED` until individually confirmed).


