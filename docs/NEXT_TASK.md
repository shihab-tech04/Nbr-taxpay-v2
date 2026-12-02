# Next task — Nbr-taxpay-v2

Sohojkor Citizen V2 — **Engineering Recovery, Parity and Progression Master** (Latest V2 Main `de1c4f4d6e49c12aba5853c7f80e1a9946dff2d8`, Latest V1 Main `4adc946bf2ad58358b3702b1a3d38b8b43628cc1`, Last verified LIVE V2 `1efa188b15eea6690e7b719e1560931c75b928aa`) is implemented and verified co-cleanly in the sandbox.

- **WHAT IS DONE (Priorities 1–4)**:
  - **Priority 1 — CI Lockfile & Return Path (`46788172250` / `46780247280`)**: Reconciled `bun.lock` (`html2canvas-pro@2.6.5` verified cleanly with `bun install --frozen-lockfile`) and expanded `account.test.tsx` assertions verifying `sanitizeReturnPath` preserves `draftId`, `reuseRef`, `beneficiaryId`, and `ticketId` on allowed routes while stripping unsafe parameters.
  - **Priority 2 — A03 Embedded Payment Access Parity**: Enabled `canBackToOtherTax` in preview mode (`usePaymentEntryController.ts`), keyed `TravelTaxView.tsx` and `GiftTaxView.tsx` flow wrappers by `${activeScope}:${location.key}` so route re-entry resets walk-in/account state cleanly, and standardized standalone OTP submission copy to `'Verify code'` / `'কোড যাচাই করুন'` (`LoginOtpStep.tsx`, `paymentEntry.test.tsx`).
  - **Priority 3 — Latest V1 Parity (`A13` through `4adc946b`)**:
    - `d13a631b` HP-06: Updated `src/i18n/en.ts` `signOut` to `'Logout'`.
    - `#1176` (`406c2c2a`): Added `'taxesRange'` (`Tax Range`) to `PROFILE_DISPLAY_SUMMARY_KEYS` (`profileTypes.ts`) and expanded desktop `ProfileSummaryCard.tsx` to `xl:grid-cols-6` (`22` displayed profile fields).
    - `#1175` (`34d69e08`): Added `src/shared/transactionTableSummary.ts` and wired `savedTinFromBeneficiary` + `recordedTransactionYears` into `unifiedPaymentHelpers.ts` and `paymentFilterLogic.ts`.
    - `#1184` (`3cc755cc`): Ported the 6-column Financial Ledger (`payment`, `date`, `paid-by`, `paid-for`, `status`, `amount`) in `FinancialLedgerTable.tsx`, populated recorded payer/taxpayer fields across ledger projections, and added the 5 new `tax-event-details` modal facts (`Debit (৳)`, `Credit (৳)`, `Running balance (৳)`, `Recorded payer`, `Recorded taxpayer`) in `HistoryLedgerDetailDialog.tsx`.
    - `#1177` (`c95bb8b7`) & `#1183` (`64151ac6`): Updated `rankFrequentTaxHeads` (`lastUsedAt`), added `resolveFrequentTooltipHeadId` (`allTaxLogic.ts`), and upgraded `AllTaxFrequentShortcuts.tsx` (`History` icon, Asia/Dhaka `Last:` date, hover/focus tooltip priority, `Escape` `stopPropagation`).
    - `#1185` (`4adc946b`): Ported `src/shared/disconnectedDemoValidation.ts` and `src/shared/disconnectedDemoRepository.ts` with explicit non-preview opt-in wiring in `SessionContext.tsx` and full domain tests in `account.test.tsx`.
  - **Priority 4 — Dead Code Audit & CI Harness Alignment**: Removed unused `canShowBalance` prop from `FinancialLedgerTable.tsx` (preserving dormant `F-062` untouched) and updated `scripts/ci-interactive-browser.cjs` selectors and assertions.

- **RESUME FROM HERE (External Release Workflow)**:
  - Sync verified workspace state (`bun.lock` + `src/` + `scripts/` + `docs/`) into an external git checkout of `shihab-tech04/Nbr-taxpay-v2`, execute protected PR CI (confirming `bun install --frozen-lockfile`, 4-timezone unit tests, build smoke, and `ci-interactive-browser.cjs` PASS), verify external backup/restore (`H2-D016`) and live GitHub Pages SHA (`H2-D019`), and complete independent acceptance review (`independent_ui_acceptance` remains `UNVERIFIED` until individually confirmed).
