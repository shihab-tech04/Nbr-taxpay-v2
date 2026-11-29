# Next task — Nbr-taxpay-v2

Sohojkor Citizen V2 — Cycle 1 Final Source Fidelity (V1 `69d4ff02` parity) is implemented and verified on Citizen frontend while preserving Gift Tax, Travel Tax, Office, V1, and `GEMINI.md` Rule 1 backend/SQL freeze.

- **Completed (Cycle 1 — Final Source Fidelity)**:
  - Replaced invented generic amount chips with exact V1 `USER1_PAYMENT_AMOUNT_EXAMPLES` (`U1-AMT-01`..`07`) and `SuggestedAmountInfo` `(i)` `role="note"` popover scoped exclusively to eligible signed-in User1 (`882349102384`) own-account rows matching head + assessment year, while preserving `Pay Again` amounts (`25000`) and excluding walk-in guests, `user2`, and beneficiaries.
  - Matched V1 `OtherTaxBatchComposer.tsx` atomic allocation-cap behavior (`<= 256` combined rows), rejecting oversized batch additions wholesale without partial additions.
  - Kept optional NBR notice reference without invented regex and added `V11_GUEST_TINS` (6 TINs) + `V11_GUEST_NOTICES` taxpayer/category matching (`Check the taxpayer TIN and payment reference.`) for walk-in payments.
  - Removed `normalizeChallanRemarks` and preserved exact parent-level remarks (spaces and line breaks) under raw `<= 4,000` Unicode chars / `<= 16,000` UTF-8 bytes validation across Stage 2, preview, drafts, receipt, and certificate.
- **Verification**:
  - Passed `npm run arch:check` (`334` files, `315` implementation files all `<= 200` lines, `0` violations), `npm run typecheck`, `compile_applet`, `lint_applet`, `91/91` unit/SSR tests across all 4 timezones (`UTC`, `Asia/Dhaka`, `America/Los_Angeles`, `America/New_York`), `scripts/ci-interactive-browser.cjs`, `scripts/pages-smoke.cjs` on compiled `--base=/Nbr-taxpay-v2/` preview, and `playwright-cli` desktop/mobile visual captures (`0` console errors).

Next steps:
1. From a git-connected clone of `shihab-tech04/Nbr-taxpay-v2` (since `.git` is absent inside `/app/applet`), commit and push the verified Cycle 1 changes to `main`.
2. Keep `F-18` SQL/RPC/API/Office sync (`23` `SHARED_CONTRACT` rows) deferred until a separate backend milestone.
