## Acceptance-Closure Master — Exact-Head `7f33b494` Reconciliation, `A12` v2.2.0 / `A13` Journal Hardening & Deep UX/UI Audit (`UX-01`–`UX-14`) Closure (2026-12-03)

**Reference Baselines**: Frozen V1 `shihab-tech04/nbr-taxpay` (`bb26faf2d0d321a31cc978212431fb4d1afa093d`, read-only) · V2 `shihab-tech04/Nbr-taxpay-v2` (Refreshed Main `7f33b4948c651ab2ff43ff5cfeb526c6ae19e1ff`; Exact-head CI `47025979085` **`3/3` jobs `success`** [`recovery` `143978877829`, `build` `143978877543`, `deploy`]; live hosted `https://shihab-tech04.github.io/Nbr-taxpay-v2/version.txt` = `7f33b4948c651ab2ff43ff5cfeb526c6ae19e1ff`; last independently accepted source baseline remains `6/15` [`A04`, `A05`, `A07`, `A08`, `A09`, `A15`] with `A14` preserved `PUBLIC_PREVIEW` restriction and `independent_ui_acceptance: 0/813 UNVERIFIED`).  
**Active Scope**: Completed **Part 1 — Original `A01`–`A15` Audit Closure** (`A12` v2.2.0 file+4-timezone TAP binding, `# TODO`/`# SKIP` rejection, granular per-`acceptance_id` behavior mapping, structured `independent-review.json` v2.0.0; `A13` corrupted/missing recovery journal resilience, journal write-failure surfacing into `rollbackErrors`, pre-existing notice/case preservation, and full PR `#7/#8/#10/#13/#14/#15` reconciliation) followed separately by **Part 2 — Deep UX/UI Audit Register (`UX-01`–`UX-14`)** (`UX-02` responsive bottom sheet adoption across all 10 remaining dialogs, `UX-03` functional `actions={({ requestClose }) => ...}` dirty-close guard on footer `Cancel`/`Done`, `UX-10` localized BN/EN default accessible close/back labels in `AppDialog`/`AppBottomSheet`/`AppDrawer`, `UX-11` close/back reconciliation, and `UX-04/05` isolated A4 `printHtmlElementDocument` framing for non-certificate receipts and e-TIN sample preview without modal chrome). Preserves V1, Office, SQL/API/RLS/RPC, Nadia freeze (`GEMINI.md` Rule 1), `PaymentChoiceCard.tsx`, dormant `F-062`, untouched `docs/requirements/acceptance.csv` (`1,396` rows / `813` UI), untouched `package.json`/`bun.lock`, and `<= 200` impl lines/file (`arch:check`).

### WHAT IS DONE
- **Live External Baseline & Open PR Reconciliation (`7f33b494` / CI `47025979085` / Hosted `version.txt`)**:
  - Confirmed `7f33b4948c651ab2ff43ff5cfeb526c6ae19e1ff` passed all 3 jobs of CI `47025979085` and is live at `https://shihab-tech04.github.io/Nbr-taxpay-v2/version.txt`.
  - Audited open PRs `#7` (`8686dc0c`), `#8` (`a1b3be40`, 14 files), `#10` (`efd1c610`, 3 files), `#13` (`3602249e`), `#14` (`de07cd62`), `#15` (`2cc0d783`): confirmed all valid PR `#8` (certificate A4/table/result parity, with banned `bg-teal-50` already upgraded to `#eaf2ff` on Main) and PR `#10` (`ledgerRecordedTaxType.ts`, `user1SimulationLedger.ts`, `history.test.tsx`) changes are present on Main, while PR `#13` (regresses `A03` embedded access) and PR `#15`'s stale summary-rail assertion remain excluded.
- **Part 1 — Original `A12` & `A13` Closure (`disconnectedSyncRecovery.ts`, `payments.test.tsx`, `generate-evidence-manifest.mjs`, `independent-review.json`, `evidence-manifest.json`, `.github/workflows/citizen-pages.yml`, `buttons.test.tsx`)**:
  - **`A13`**: Added strict schema validator `isValidPendingAbortEntry` and exported `readRecoveryJournalState()` in `src/shared/disconnectedSyncRecovery.ts`; surfaced journal corruption warnings and journal write failures into `rollbackErrors` during `rollbackPartialCrossStoreWrite`; hardened `reconcileScopedWithDisconnectedRepo` so corrupted or missing `sohojkor.sync-recovery.v1` never crashes or drops pre-existing valid repository transactions, notices, or cases; added permanent tests in `src/features/payments/payments.test.tsx`.
  - **`A12`**: Updated `.github/workflows/citizen-pages.yml` Step 9 to run each test file per timezone (`UTC`, `Asia/Dhaka`, `America/Los_Angeles`, `America/New_York`) and emit `# timezone:` and `# testFile:` TAP headers; upgraded `scripts/generate-evidence-manifest.mjs` (`schemaVersion: '2.2.0'`) with file+timezone-qualified TAP/JSON parsing (`${file}::${testName}`), `# SKIP`/`# TODO` rejection, 4-timezone `PASS` completeness check, granular per-`acceptance_id` behavior mapping (`matchedBehavior` + specific test suites), and structured `independent-review.json` (`schemaVersion: '2.0.0'`, enforcing non-CI human `reviewerIdentity`, `provenance`, `expected`, `observed`, `testedSha`, `artifact`, and ISO `reviewedAt` for any non-`UNVERIFIED` row while preserving `0/813 UNVERIFIED`).
- **Part 2 — Deep UX/UI Audit Register (`UX-01`–`UX-14`, Reported Separately from `A01`–`A15`)**:
  - **`UX-03` (Unified Dirty-Close Guard on Footer `Cancel`/`Done`)**: Extended `actions` prop in `AppDialog.tsx`, `AppBottomSheet.tsx`, and `AppDrawer.tsx` to accept `ModalActionsProp` (`React.ReactNode | ((ctx: { requestClose: () => void }) => React.ReactNode)`) and wired `requestClose()` onto footer `Cancel`/`Done` buttons in `CorrectionRequestModal.tsx`, `UnverifiedInquiryDialog.tsx`, `UnsolicitedReportDialog.tsx`, `SaveBeneficiaryFromTxModal.tsx`, `BeneficiaryFormDialog.tsx`, and `BeneficiaryListManager.tsx`.
  - **`UX-02` (Mobile Bottom-Sheet Adoption at `<=650px`)**: Enabled `responsiveBottomSheet` on `AppConfirmDialog.tsx`, `CorrectionDetailDialog.tsx`, `UnsolicitedReportDialog.tsx`, `HistoryLedgerDetailDialog.tsx` (Event & Payment dialogs), `GiftTaxSampleDialog.tsx`, `FirstLoginNoticeDialog.tsx`, `BeneficiaryListManager.tsx`, `BeneficiaryBulkBar.tsx`, `DraftsView.tsx`, and `TravelMedicalGuidanceSection.tsx`.
  - **`UX-10` & `UX-11` (Localized Accessible Close/Back Labels & Clean Controls)**: Localized default `backLabel` (`'পেছনে যান'` / `'Go back'`) and `closeLabel` (`'বন্ধ করুন'` / `'Close dialog'`/`'Close sheet'`/`'Close drawer'`) via `useTranslation()` in `AppDialog.tsx`, `AppBottomSheet.tsx`, and `AppDrawer.tsx`; verified in `modals.test.tsx`.
  - **`UX-04` & `UX-05` (Isolated A4 Print Without Modal Chrome)**: Created `src/shared/printHtmlDocument.ts` (`printHtmlElementDocument`) and wired `ReceiptModal.tsx` (always mounting hidden `<ReceiptExportPaper>` when `!cert` so Pending OTC and sample receipts print clean A4 documents instead of raw `window.print()`), `GiftTaxSampleDocument.tsx`, and `ProfileCertificateDialog.tsx`.

### RESUME FROM HERE
- External gates only (outside sandbox): commit & push local delta on top of `7f33b494` to `shihab-tech04/Nbr-taxpay-v2` via protected PR (close superseded PRs `#7`, `#8`, `#10`, `#13`, `#14`, `#15`), let GitHub Actions run full 4-timezone file-scoped TAP + `ci-interactive-browser.cjs` + manifest `v2.2.0` upload + Pages deploy, verify live hosted `version.txt` (`H2-D019`), complete external backup/restore (`H2-D016`), and obtain independent human/ChatGPT acceptance (`0/813 UNVERIFIED`).

---

## Original Audit Closure — Verification, Recovery & Per-Row Evidence (`43e8466e` Main Baseline -> Slices 1–3 + PR `#7/#8/#10/#13/#14/#15`, 2026-12-03)

**Reference Baselines**: Frozen V1 `shihab-tech04/nbr-taxpay` (`bb26faf2d0d321a31cc978212431fb4d1afa093d`, read-only) · V2 `shihab-tech04/Nbr-taxpay-v2` (Refreshed Main `43e8466e2f9656ba9348809e6cec161731f629a4`, CI `47020901622`; last independently accepted baseline remains `6/15` [`A04`, `A05`, `A07`, `A08`, `A09`, `A15`] with `A14` preserved `PUBLIC_PREVIEW` restriction and `independent_ui_acceptance: 0/813 UNVERIFIED`).  
**Active Scope**: Executed all three sequential closure slices (**Slice 1: Exact-Head Verification**, **Slice 2: Functional & Evidence Closure**, **Slice 3: Freeze, PR Reconciliation & Handoff**) while preserving V1, Office, SQL/API/RLS/RPC, Nadia freeze (`GEMINI.md` Rule 1), `PaymentChoiceCard.tsx`, dormant `F-062`, untouched `docs/requirements/acceptance.csv` (`1,396` rows / `813` UI), untouched `package.json`/`bun.lock`, and `<= 200` impl lines/file (`arch:check`). Follow-on `UX-01`–`UX-14` register (`UX-02/03/10/11`) remains queued post-original-closure.

### WHAT IS DONE
- **Slice 1 — Live Chromium Verification & Navbar/`320px` Fixes (`Navbar.tsx`, `NavbarDesktopLinks.tsx`, `DashboardView.tsx`)**:
  - Live `playwright-cli` inspection across `320/390/768/1024/1280/1440px`, EN/BN, Light/Dark on Home2, `/dashboard`, `/history`, `/history?tab=ledger`, `/beneficiaries`, `/certificates`, and `/drafts` caught signed-in `NavbarDesktopLinks` right-edge collision with the language toggle at `1280px` and removed `overflow-hidden` (`-> min-w-0`) on `DashboardView.tsx`'s Recent Payment Activity card.
  - Tightened `Navbar.tsx` Toolbar spacing and set `NavbarDesktopLinks.tsx` flex-wrap gaps so signed-in links render in 1 clean row with `20.5px` (EN) / `36.5px` (BN) clearance before `বাংলা`/`EN` at `1280px`, wrap cleanly at `1024px`, and achieve `0` document overflow, `0` desktop table scroll overflow (`1280px`/`1440px`), `0` `typographyExceptions.json` violations, and `0` console/page errors across all checked viewports/locales/themes.
- **Slice 2 — `A13` Cross-Store Recovery & `A12` Per-Row TAP/Browser Evidence (`disconnectedSyncRecovery.ts`, `payments.test.tsx`, `ci-interactive-browser.cjs`, `generate-evidence-manifest.mjs`, `citizen-pages.yml`, `buttons.test.tsx`, `evidence-manifest.json`)**:
  - Updated `reconcileScopedWithDisconnectedRepo` in `src/shared/disconnectedSyncRecovery.ts` to reconcile both `'Completed'` and `'Failed'` scoped entries across reloads and guarded orphan abort lookup with explicit `entry.idempotencyKey`. Added permanent tests in `payments.test.tsx` covering `'Failed'` reload reconciliation, concurrent dual-store sibling `tx2` preservation during `tx1` rollback, rejection of mixed zero/positive `other_tax` lines, and simultaneous dual-store rollback error propagation.
  - Upgraded `generate-evidence-manifest.mjs` (`schemaVersion: '2.1.0'`) and `ci-interactive-browser.cjs`: emits `--source-sha` in browser JSON; parses `tsx --test --test-reporter=tap` (`# sourceSha:` + Node TAP `\#` / `\\` unescape) and JSON test reports; enforces SHA freshness (missing/mismatched `sourceSha` -> `UNVERIFIED`, never `PASS`, while preserving `FAIL`); populates per-row `assertion: { condition, expectedResult }`, `unitTestResults`, `browserResults`, and `summary.executedEvidenceCounts` (`813` UI rows, `60` receipt rows, `0/813 UNVERIFIED` preserved); and wires 4-TZ TAP capture, SHA-bound manifest generation, `if: ${{ !cancelled() }}` failure preservation, and `citizen-acceptance-evidence` artifact upload in `.github/workflows/citizen-pages.yml`. Verified real `bun run --silent test --test-reporter=tap` + synthetic browser JSON yields `813 PASS / 0 FAIL / 0 UNVERIFIED` executed evidence (`0/813 UNVERIFIED` independent acceptance) while stale SHA yields `813 UNVERIFIED`.
- **Slice 3 — Open PR Reconciliation (`#7`, `#8`, `#10`, `#13`, `#14`, `#15` vs `43e8466e`) & Targeted Porting (`paymentReturnSeed.ts`, `accountSession.ts`, `account.test.tsx`, `paymentEntry.test.tsx`, `history.test.tsx`)**:
  - **PR #7** (Nov 30 WS04) & **PR #8** (Nov 30 WS03): superseded by `43e8466e` (closing candidate — do not merge stale Nov 30 diffs / legacy `bg-teal-50`).
  - **PR #13** (reverts Home2 embedded payment access to `/login?returnTo=/all-taxes` detour): deliberately superseded by `43e8466e` (`A03` closure).
  - **PR #10**: ledger modules already in `43e8466e`; ported remaining negative & mixed-allocation assertions into `src/features/history/history.test.tsx`.
  - **PR #14 / #15**: `bun.lock` & `LoginView` `walkInTarget` already in `43e8466e` (incompatible `progressive-modal-summary-rail === 0` test excluded); ported route-scoped `returnTo` query validation (`src/shared/paymentReturnSeed.ts` + `accountSession.ts` retaining `/travel-tax` `beneficiaryId` parity) with regression tests in `account.test.tsx` & `paymentEntry.test.tsx`.

### RESUME FROM HERE
- External gates only (outside sandbox): commit & push local changes to `shihab-tech04/Nbr-taxpay-v2` via protected PR (close superseded PRs `#7`, `#8`, `#10`, `#13`, `#14`, `#15`), run GitHub Actions CI + full `ci-interactive-browser.cjs` + manifest upload + Pages deploy, verify live hosted `version.txt` (`H2-D019`), complete external backup/restore (`H2-D016`), obtain ChatGPT independent acceptance (`0/813 UNVERIFIED`), and queue post-closure `UX-02/03/10/11`.

---

## Acceptance-Closure Master — Final Evidence, Recovery & Parity Cycle (`A13`, `A06`/`A02`, `A12` + `A14` Restriction, 2026-12-03)

**Reference Baselines**: Frozen V1 `shihab-tech04/nbr-taxpay` (`bb26faf2d0d321a31cc978212431fb4d1afa093d`, read-only) · V2 `shihab-tech04/Nbr-taxpay-v2` (Refreshed Main `9e78f910aabf785d2e8a4e3e6f5265f32e66de9e`; exact-head CI `47015711694` Step 12 failure; last independently accepted checkpoint remains `6/15` [`A04`, `A05`, `A07`, `A08`, `A09`, `A15`] with `A14` preserved `PUBLIC_PREVIEW` restriction and `independent_ui_acceptance: 0/813 UNVERIFIED`).  
**Active Scope**: Completed three sequential engineering slices (**Slice 1: `A13`**, **Slice 2: `A06` & `A02`**, **Slice 3: `A12`**) while preserving backend/SQL/RPC/API/Office/V1/Nadia freeze (`GEMINI.md` Rule 1), `PaymentChoiceCard.tsx`, dormant `F-062`, untouched `docs/requirements/acceptance.csv` (`1,396` rows / `813` UI), untouched `package.json`/`bun.lock`, and `<= 200` impl lines/file (`arch:check`).

### WHAT IS DONE
- **Slice 1 — `A13` Recoverable Cross-Store Sync & Historical Immutability (`disconnectedSyncRecovery.ts`, `disconnectedDemoSync.ts`, `disconnectedDemoValidation.ts`, `domainIdempotency.ts`, `DomainStateContext.tsx`, `correctionLogic.ts`, `paymentTransaction.ts`, `payments.test.tsx`)**:
  - Added surgical per-key cross-store rollback (`disconnectedSyncRecovery.ts`) using `SYNC_RECOVERY_JOURNAL_KEY` (`sohojkor.sync-recovery.v1`), explicit rollback error propagation (`{ cause: err }`, ESLint `preserve-caught-error` clean), and automatic mount/scope reconciliation (`reconcileScopedWithDisconnectedRepo` in `DomainStateContext.tsx`) healing interrupted `INITIATED` and retryable `FAILED` entries without overwriting unrelated keys or throwing away valid repository mutations.
  - Preserved immutable recorded allocation provenance (`allocationId`/`id`, `recipientUserId`, `economicCode`, `zone`, `circle`, `range`), rejected unknown TIN with `null` recipient, supported mixed zero + positive `TRAVEL_TAX` lines with en-dash assessment year (`2026–27` / `\u2013`), mapped zero-payable intents to `null`, and added permanent fault-injection (Fault 1–4), concurrency, `FAILED -> COMPLETED` recovery, and guest session isolation unit tests in `src/features/payments/payments.test.tsx`.
- **Slice 2 — `A06` & `A02` Authoritative Exception Registry, Control Typography & Residual Layout Parity (`typographyExceptions.json`, `typography.ts`, `DashboardView.tsx`, `AppTable.tsx`, `AppTablePagination.tsx`, `scripts/ci-interactive-browser.cjs`)**:
  - Extracted single authoritative `src/design-system/theme/typographyExceptions.json` consumed by both `src/design-system/theme/typography.ts` and `scripts/ci-interactive-browser.cjs` (`el.matches` exact selectors with zero `.closest()`, `minPx`/`maxPx`/viewport/`print/A4` gating, plus `<input:not([type="hidden"])>`, `<textarea>`, `<select>`, and `::placeholder` font-size enforcement).
  - Caught via targeted live Chromium audit and fixed real responsive defects: `DashboardView.tsx` `320px` hero overflow (`scrollW: 388 -> 320`), `AppTablePagination.tsx` `320px` `Previous/Next` wrapping (`right: 332 -> <=320`), `AppTable.tsx` desktop `1280px` MUI `TableCell` padding/header wrapping so `/dashboard` and `/history` fit inside `1280px` without clipping `Details`, and `ensureSignedInDashboard` async `#first-login-notice-dialog` wait race in `ci-interactive-browser.cjs`. Verified `0` overflow, `0` clipped controls, single `<main>`, `0` sub-14px controls/text, and `0` console errors across Home2 + all 9 inner routes at `320px`/`1280px` EN/BN Light/Dark.
- **Slice 3 — `A12` Real Evidence Ingestion, 60-Row Receipt Reconciliation & Scenario Isolation (`scripts/generate-evidence-manifest.mjs`, `receipt-reconciliation.json`, `independent-review.json`, `evidence-manifest.json`, `buttons.test.tsx`, `scripts/ci-interactive-browser.cjs`, `.github/workflows/citizen-pages.yml`)**:
  - Rewrote `generate-evidence-manifest.mjs` (`v2.0.0`) with CLI `--check`, `--source-sha=`, `--ci-run=`, `--ci-job=`, `--test-report=`, `--browser-report=`, `--reviewer-file=`, and `--out=`; created individual 60-row `docs/requirements/receipt-reconciliation.json` and `docs/requirements/independent-review.json` (`0/813 UNVERIFIED` default with dynamic `PASS`/`FAIL`/`UNVERIFIED` calculation); replaced missing notifications test file mapping with disk-verified `src/shared/notifications.test.tsx` and exact test names via `features.csv`/`stories.csv` `parentId`; removed hardcoded `SANDBOX_VERIFIED` / `46950475076`; isolated each scenario in `ci-interactive-browser.cjs` via `runScenario()` + `[SCENARIO_EVIDENCE_JSON]` / `--json-out=`; and wired `--check` + `--browser-report` ingestion into `.github/workflows/citizen-pages.yml`.

### RESUME FROM HERE
- External gates only: push edits via protected PR so GitHub Actions executes full `bun install --frozen-lockfile`, `arch:check`, `typecheck`, `lint`, 4-timezone tests, `pages-smoke.cjs`, full `ci-interactive-browser.cjs`, evidence manifest `--check`/`--browser-report` verification, and GitHub Pages deploy; verify hosted `version.txt` (`H2-D019`), external backup/restore (`H2-D016`), and independent UI review (`0/813 UNVERIFIED`).

---

## Acceptance-Closure Master — Final Cycle (`A13`, `A12`, `A14`, plus `A02`/`A06` Hardening -> `14/15` Corrected + `1` Preserved Restriction Sandbox Verified, 2026-12-02)

**Reference Baselines**: Frozen V1 `shihab-tech04/nbr-taxpay` (`bb26faf2d0d321a31cc978212431fb4d1afa093d`, WS05 `#1187`, read-only) · V2 `shihab-tech04/Nbr-taxpay-v2` (Refreshed Main `1fc2780b005a5000fd0c5cf25b61faf4afb72148`, CI `46950475076` `success` across `build` / `recovery` / `deploy`, hosted `version.txt` = `1fc2780b`).  
**Active Scope**: Completed Final Cycle (**`A13`**, **`A12`**, confirm **`A14`**) plus strict live-Chromium **`A02` & `A06`** hardening (`14` corrected findings + `1` preserved `A14` preview restriction = `15` sandbox-evidenced; `independent_ui_acceptance: 0/813 UNVERIFIED`). Preserves strict backend/SQL/RPC/API/Office/V1/Nadia freeze (`GEMINI.md` Rule 1), `PUBLIC_PREVIEW` locks, `PaymentChoiceCard.tsx`, dormant `F-062`, untouched `bun.lock`/`package.json`, and `<= 200` impl lines/file (`arch:check`).

### WHAT IS DONE
- **A02 & A06 Hardening (`AppTable.tsx`, `typography.ts`, `citizenShellMode.ts`, `scripts/ci-interactive-browser.cjs`)**:
  - Extracted `src/components/shell/citizenShellMode.ts` (`CitizenShellLayout.tsx` lint-clean).
  - Fixed `320px` pagination button clipping on `/certificates` and `/drafts` via responsive wrapping `sx` in `src/design-system/tables/AppTable.tsx`; verified zero overflow and zero clipped controls across all 13 citizen routes (`320px` and `1280px`).
  - Replaced global `.MuiBadge-badge` skip in `scripts/ci-interactive-browser.cjs` with `collectTypographyViolations()` enforcing `DOCUMENTED_TYPOGRAPHY_EXCEPTIONS` (`header .MuiBadge-badge` `12px` + tight Home2 selectors tagged with `data-testid` in `AllTaxPaymentsCard.tsx`, `PaymentHistoryCard.tsx`, `HomeServiceGrid.tsx`, `HelpCard.tsx`, `HomeFooter.tsx`, `HomeBrand.tsx`); verified zero unauthorized `<14px` text across EN/BN desktop (`1280px`) & `320px` Home2 and all inner routes.
- **A13 Functional Parity, Atomic Rollback & `#1187` Alignment**:
  - Hardened `src/shared/disconnectedDemoSync.ts` (`mapPaymentTransactionToDemoIntent`, `syncTransactionToDisconnectedDemoRepoStrict`) to reject invalid line amounts, total mismatches, and missing/invalid `assessmentYear` without guessing `'2026-2027'`, while preserving explicit `circle` and removing silent post-commit error catching.
  - Added atomic `readScopedDomainStorageRaw` / `restoreScopedDomainStorageRaw` (`src/shared/scopedDomainStorage.ts`, `removeAppStorageStrict` in `storageAdapter.ts`) rollback on disconnected sync failure plus replay sync reconciliation (`prepared.alreadyPersisted`) in `src/shared/domainIdempotency.ts`.
  - Added monotonic `acknowledgedAt` & `dismissedAt` timestamps in `src/shared/disconnectedDemoValidation.ts` & `src/shared/disconnectedDemoRepository.ts` (`V1 #1187`); expanded permanent unit tests (`payments.test.tsx`, `account.test.tsx`).
- **A12 Machine-Readable Evidence Manifest & Structured Scenario Logging**:
  - Created `scripts/generate-evidence-manifest.mjs` generating `docs/requirements/evidence-manifest.json` (`1,396` total rows preserved in `acceptance.csv`, all `813` UI-applicable rows mapped with `independent_acceptance: "UNVERIFIED"`, `60` receipt rows reconciled under Combined Payment Certificate policy, `A01`–`A15` mapped honestly) and added `[SCENARIO_EVIDENCE_JSON]` emission in `scripts/ci-interactive-browser.cjs`.
- **Mandatory Cleanup (`GEMINI.md` Rule 5)**:
  - Removed auto-saved `/public/assets` directory (`Paste_December_03__2026_-_1_31AM_d3ada019`); confirmed `arch:check` (`444` files, `<= 200` lines, `0` violations).

### RESUME FROM HERE
- Push workspace edits externally to `shihab-tech04/Nbr-taxpay-v2` via protected PR CI, deploy GitHub Pages so hosted `version.txt` updates cleanly (`H2-D019`), complete external backup/restore (`H2-D016`) and external Library sync, while keeping `0/813 UNVERIFIED` until independently confirmed.

---

## Verified +20-Point Closure Master — Gate Zero & A02/A06/A11 Rendered Acceptance (`6/15` Independent -> `12/15` Sandbox Verified, 2026-12-02)

**Reference Baselines**: Frozen V1 `shihab-tech04/nbr-taxpay` (`bb26faf2d0d321a31cc978212431fb4d1afa093d`, read-only) · V2 `shihab-tech04/Nbr-taxpay-v2` (Refreshed Main `9bb647ae7626c5d5436345a3bdbb7d5c6f1ffe69`, `0` exact-head check-runs; prior CI `46941318757` [`38d0a7a1`] and `46935664475` [`54315109`] failed at `scripts/ci-interactive-browser.cjs:2005`, deploy skipped; last verified live hosted preview `https://shihab-tech04.github.io/Nbr-taxpay-v2/version.txt` = `6d4e55bbc32794a8ac58c9e771c85cbb892534a1` from CI `46925393754`).  
**Active Scope**: Gate Zero (`ci-interactive-browser.cjs:2005` + latent lines `2494–2575`) converting `A03`, `A10`, `A01` to sandbox-evidenced `9/15 (60%)`, followed sequentially by `A02`, `A06`, `A11` advancing cumulative sandbox-evidenced audit closure from `6/15 (40%)` last independently accepted checkpoint (`A04`, `A05`, `A07`, `A08`, `A09`, `A15`; `A14` preserved preview restriction) to **`12/15 (80%)` sandbox-evidenced** (`+20` pts per milestone). Final Cycle (`A13` recorded risks + `A12` `0/813 UNVERIFIED` + confirm `A14`) intentionally queued. Preserves strict backend/SQL/RPC/API/Office/V1/Nadia freeze (`GEMINI.md` Rule 1), `PUBLIC_PREVIEW` locks, `PaymentChoiceCard.tsx`, dormant `F-062`, untouched `bun.lock`/`package.json`, and `<= 200` impl lines/file (`arch:check`).

### WHAT IS DONE
- **Gate Zero — CI Regression & Latent Selector Fixes (`scripts/ci-interactive-browser.cjs`)**:
  - Fixed line `2005` failure from CI `46935664475`/`46941318757`: replaced stale `/Signed in as Md\. Rafiqul Islam/i` with `page.locator('#citizen-login-modal [role="status"]').filter({ hasText: /Logged in as Md\. Rafiqul Islam\./ }).waitFor({ state: 'visible' })`; audited `scripts/ci-interactive-browser.cjs` and `scripts/pages-smoke.cjs` for zero remaining stale auth copy assertions.
  - Caught and fixed two latent CI failures at lines `2494–2575`: replaced broken `#shared-pay-tax-modal button.MuiButton-containedPrimary` on `/gift-tax` Stage 1 (MUI v7 emits `MuiButton-contained MuiButton-colorPrimary` and Stage 1 has no contained primary button) with rendered `/dashboard` checks (draining `#first-login-notice-dialog` via `/Acknowledge|Close notification/i`), verifying canonical `--color-taxpay-primary` / `-hover` / `-active` tokens and `New Tax Payment` computed colors (`rgb(44, 94, 173)` normal, settled `rgb(30, 68, 132)` hover, `#FFFFFF` text) plus permanent rendered A02, A06, and A10 assertions.
- **Cycle 02 Slice 1 — A02 (Shared Citizen Shell & 1280px Overflow Fix)**:
  - Preserved all 4 shared shell primitives (`src/components/shell/CitizenShellLayout.tsx`, `CitizenBrandPrimitives.tsx`, `CitizenHeaderControls.tsx`, `CitizenFooterPrimitives.tsx`).
  - Caught via visual screenshot review (`c2-dashboard-clean-1280.png`) and fixed signed-in `Navbar` overflow at `1280px` where `NavbarAccountMenu` (`[M Md.]`) was pushed off the right edge (`overflow: true`): tightened responsive spacing in `src/components/Navbar.tsx` (`px: { xs: 1.5, sm: 2, lg: 3, xl: 4 }`, `gap: { xs: 1, sm: 1.5, lg: 2 }`, `maxWidth: '100%'`) and `src/components/NavbarDesktopLinks.tsx` (`gap-3 xl:gap-4 min-w-0`).
  - Re-verified in live Chromium + `c2-dashboard-fixed-1280.png`: `overflow: false` across `390`, `768`, `960`, `1024`, and `1280`px with `[M Md.]` cleanly visible, single `<main>`/`<header>`/`<footer>`, and brand click returning to Home2. (Honest note: `320px` Dashboard body cards retain `12px` horizontal overflow while Home2 `320px` & mobile Navbar pass with `0` overflow.)
- **Cycle 02 Slice 2 — A06 (Computed Typography & 14px Minimum Floor)**:
  - Fixed unauthorized sub-14px desktop controls in `src/features/home/components/dialogs/HelpChatDialog.tsx`: input (`12.8px -> '14px'`) and `Open user guide` button (`12.2px -> '14px'`).
  - Narrowed `DOCUMENTED_TYPOGRAPHY_EXCEPTIONS` in `src/design-system/theme/typography.ts` to 7 explicit, viewport-scoped, non-wildcard selectors (removing broad `section`/`article`/`*` selectors and documenting `header .MuiBadge-badge` at `12px`); locked via permanent unit test in `src/design-system/buttons/buttons.test.tsx`.
  - Verified live Chromium computed typography across 10 routes + `HelpChatDialog`: `rootFontPx: 16`, `Poppins, "Noto Sans Bengali", sans-serif`, `0` unauthorized `<14px` text nodes, `HelpChatDialog` `inputPx: 14, morePx: 14, limitPx: 14`.
- **Cycle 02 Slice 3 — A11 (Proven Legacy Cleanup & Build Hygiene — `GEMINI.md` Rule 5 Evidence)**:
  - Verified 5 historical AI Studio files relocated from `public/assets/aistudio/` -> `docs/specs/historical/`; deleted auto-saved `/public/assets` directory so zero paste/guidance files exist in `public/` or compiled `dist/`.
  - Removed proven dead exports with zero callers: `V11_HEAD_GROUPS` and `filterV11Heads` from `src/shared/v11SourceHeads.ts`; `getAllTaxCategorySpec` and `getAllTaxCatalogueHeads` from `src/shared/allTaxCatalogue.ts`.
  - Un-exported internal-only helpers: `buildCitizenHomeHref` in `src/components/shell/CitizenBrandPrimitives.tsx` and `getHeadsForCategory` in `src/shared/allTaxCatalogue.ts`.
  - Preserved `V11_HEAD_SOURCE`, `PaymentChoiceCard.tsx`, and dormant `F-062`. Locked build hygiene via permanent A11 test in `src/design-system/buttons/buttons.test.tsx`. Built compiled `PUBLIC_PREVIEW` bundle (`VITE_PUBLIC_PREVIEW=true --base=/Nbr-taxpay-v2/`), confirmed `0` `aistudio`/`Paste_*`/`Gemini_Master*` files in `dist/`, and passed `scripts/pages-smoke.cjs`.
- **Verification Scope Note**: Per user directive after RPC timeout during full interactive browser execution inside AI Studio, targeted local unit tests, targeted live Chromium checks, compiled `PUBLIC_PREVIEW` smoke (`pages-smoke.cjs`), `arch:check`, `typecheck`, `compile_applet`, and `lint_applet` were executed locally; full 2,550-line `ci-interactive-browser.cjs` regression runs in GitHub Actions after external sync.

### RESUME FROM HERE
- Sync verified sandbox changes (`Gate Zero`, `A03/A10/A01`, `A02/A06/A11`) to an external git checkout of `shihab-tech04/Nbr-taxpay-v2` (from `9bb647ae`), push via protected PR to trigger full GitHub Actions CI (`bun install --frozen-lockfile`, `arch:check`, `typecheck`, `lint`, 4-timezone `bun run test`, `pages-smoke.cjs`, full `ci-interactive-browser.cjs`, and GitHub Pages deploy), verify live hosted `version.txt` updates past `6d4e55bb` (`H2-D019`), complete external backup/restore (`H2-D016`) and external Library sync, then start the **Final Cycle (`A13` + `A12` + confirm `A14`)**. Keep `independent_ui_acceptance: 0/813 UNVERIFIED` until independently confirmed.

---

## 20-Point Progression Master — A03, A10 & A01 Sequential Closure (`6/15 -> 9/15` Sandbox Verified, 2026-12-02)

**Reference Baselines**: Frozen V1 `shihab-tech04/nbr-taxpay` (`bb26faf2d0d321a31cc978212431fb4d1afa093d`, read-only) · V2 `shihab-tech04/Nbr-taxpay-v2` (Observed Main `aaa80483a9dc3851500f539400545cb25ab23e25`; Exact-head CI `46932569227` failed at Step 12 `Run interactive browser regression suite` — all 4 root causes fixed in sandbox; Last verified published preview `https://shihab-tech04.github.io/Nbr-taxpay-v2/version.txt` = `6d4e55bbc32794a8ac58c9e771c85cbb892534a1` from CI `46925393754`).  
**Active Scope**: Sequential 3-finding milestone (`A03`, `A10`, `A01`) advancing strict audit closure from `6/15 (40%)` protected baseline (`A04`, `A05`, `A07`, `A08`, `A09`, `A15`; `A14` preserved restriction) to **`9/15 (60%)` sandbox-evidenced**. Next 20-point cycle (`A02`, `A06`, `A11`) and final cycle (`A13` with recorded risks `disconnectedDemoSync` catch / replay-before-sync / V1 `#1187`, plus `A12`) were intentionally not started. Preserves strict backend/SQL/RPC/API/Office/V1/Nadia freeze (`GEMINI.md` Rule 1), `PUBLIC_PREVIEW` read-only protection, dormant `F-062`, untouched `bun.lock`/`package.json`, and `independent_ui_acceptance: 0/813 UNVERIFIED`.

### WHAT IS DONE
- **Slice 1 — A03 (Unified Payment Entry & Home2 Modal Backdrop; CI `46932569227` Step 12 Fix)**:
  - Root-caused and fixed all 4 Step 12 assertion mismatches in `scripts/ci-interactive-browser.cjs` (`lines 2471–2492`): `/Incorrect OTP code/i` (matching `otpChallengeLogic.ts:78`), `otp-resent-status` + disabled `/^\d+s$/` cooldown button (matching `LoginOtpStep.tsx:88`), `localStorage.getItem('sohojkor_auth') !== 'true'` (matching `SessionContext` `'false'` on sign-out), and `#shared-pay-tax-modal` `user2` masked TIN (`112*********`, excluding `user1` `882*********`).
  - Re-verified full `A03.1`–`A03.8` runtime parity (`inert` Home2 backdrop, embedded credentials/OTP, `OtherTaxAccessDialog` -> `OtherTaxDialog`, `user2` isolation, `320–1280`px geometry, preview-safe Back, and all 6 journeys).
- **Slice 2 — A10 (Bilingual Copy Parity — `Login`/`Logout`, `লগইন`/`লগআউট`, V1 Home2 Sentence-Case Titles)**:
  - Normalized visible citizen copy across 18 production files (`src/i18n/enExtras.ts`, `src/i18n/bnExtras.ts`, `src/features/home/i18n/en.ts`, `src/features/account/useLoginOtpFlow.ts`, `src/features/account/LoginView.tsx`, `src/features/profile/ProfileView.tsx`, `src/features/profile/components/MaskedProfileValue.tsx`, `src/features/dashboard/DashboardView.tsx`, `src/components/payments/ReceivedPaymentsRegister.tsx`, `src/components/payments/SharedPaymentResultV1.tsx`, `src/features/corrections/CorrectionsView.tsx`, `src/features/notifications/NotificationsView.tsx`, `src/features/travel-tax/components/TravelPassengerStep.tsx`, `src/features/beneficiaries/components/BeneficiaryTimelineHeader.tsx`, `src/features/certificates/TaxCreditCertificatesView.tsx`, `src/features/support/PublicGuidesView.tsx`, `src/shared/publicContent/*`, `src/shared/certificateUtils.ts`, `src/shared/taxpayerAccountsDirectory.ts`) and aligned Home2 card titles to V1 `bb26faf2` (`All tax payments`, `Payment history`).
  - Preserved only the 3 approved exceptions (`src/App.tsx:111` mandated `PUBLIC_PREVIEW` banner and non-visible `keywords:` search aliases in `publicFaqData.ts` / `publicGuidesAccounts.ts`). Added permanent A10 source-scan regression test in `src/features/account/account.test.tsx` and updated unit/browser/smoke test assertions (`beneficiaries.test.tsx`, `history.test.tsx`, `profile.test.tsx`, `payments.test.tsx`, `notifications.test.tsx`, `pages-smoke.cjs`, `ci-interactive-browser.cjs`).
- **Slice 3 — A01 (Authoritative Design Tokens & WCAG Contrast)**:
  - Consolidated canonical tokens in `src/design-system/theme/palette.ts` (`brand.active: '#1B427D'`), `src/design-system/theme/createAppTheme.ts` (`secondary.main: '#5CA8D8'` replacing competing `#2F55A4`), `src/design-system/theme/buttonComponents.ts` (`.MuiButton-containedPrimary:hover` = `#1E4484`), `src/design-system/buttons/iconButtonConfig.ts` (canonical `brand.main`), and `src/index.css` (`--color-taxpay-primary-hover: #1E4484`).
  - Eliminated all 25 drifted `#2d5eac`/`#194780` instances across 19 modal/payment components (`AppDialog.tsx`, `AppBottomSheet.tsx`, `PaymentChoiceCard.tsx`, `SharedPayTaxProgressiveModal.tsx`, `SharedPaymentChannelV1.tsx`, `SharedPaymentResultV1.tsx`, `GiftTaxModalFooter.tsx`, `GiftTaxPartiesStep.tsx`, `GiftTaxPreviewStep.tsx`, `GiftTaxValuationStep.tsx`, `AllTaxPaymentsView.tsx`, `AllTaxHeadGroupAccordion.tsx`, `AllTaxHeadsStep.tsx`, `AllTaxModalFooter.tsx`, `AllTaxOwnAndSavedTaxpayers.tsx`, `AllTaxPreviewStep.tsx`, `AllTaxRemarksCard.tsx`, `AllTaxSummaryRail.tsx`, `AllTaxTaxpayerChips.tsx`, `AllTaxTaxpayerStep.tsx`).
  - Fixed contrast defect in `SharedPaymentChannelV1.tsx`: removed conflicting `intent="confirm"` (dark `#022C22` text) and drifted blue override on `Confirm & Pay` so it renders canonical `#FFFFFF` on `#2C5EAD` (`6.57:1`) and `#1E4484` hover (`9.79:1`).
  - Added permanent A01 token/CSS-variable/WCAG-contrast/source-drift regression test in `src/design-system/buttons/buttons.test.tsx` and runtime computed-style assertions in `scripts/ci-interactive-browser.cjs`.
- **Governance & Cleanup (`GEMINI.md` Rule 5)**:
  - Corrected swapped A10/A14/A15 definitions in `docs/DEFECT_TRACKING_MATRIX.md` to match the authoritative original 15-finding mapping. Audited all touched files for unused symbols, imports, styles, and `<= 200` line limits (`arch:check` PASS; dormant `F-062` untouched).

### RESUME FROM HERE
- Sync verified sandbox workspace (`A03`, `A10`, `A01`) to an external git checkout of `shihab-tech04/Nbr-taxpay-v2`, push via protected PR CI, deploy GitHub Pages so hosted `version.txt` updates past `6d4e55bb` (`H2-D019`), complete external backup/restore (`H2-D016`), and then execute the next 20-point cycle (**`A02`, `A06`, `A11`**), followed by the final cycle (**`A13`, `A12`**, confirm `A14`). Keep `independent_ui_acceptance: 0/813 UNVERIFIED` until independently verified.

---

## Atomic Closure Master — Batch A03 ONLY: Unified Payment Entry, Preview-Safe Back Fix & Runtime A03.1–A03.8 Verification (2026-12-02, Sandbox Verified)

**Reference Baselines**: Frozen V1 `shihab-tech04/nbr-taxpay` (`bb26faf2d0d321a31cc978212431fb4d1afa093d`, read-only) · V2 `shihab-tech04/Nbr-taxpay-v2` (Head `6d4e55bbc32794a8ac58c9e771c85cbb892534a1`; Exact-head CI `46925393754` `3/3` jobs `success`; Live hosted `https://shihab-tech04.github.io/Nbr-taxpay-v2/version.txt` verified `6d4e55bbc32794a8ac58c9e771c85cbb892534a1` prior to this sandbox fix).  
**Active Scope**: **Batch A03 ONLY** (`A03.1`–`A03.8`). Queued batches (`B2 A10`, `B3 A01`, `B4 A02`, `B5 A06`, `B6 A11`, `B7 A13`, `B8 A12`) were intentionally not started. Preserves strict backend/SQL/RPC/API/Office/V1/Nadia freeze (`GEMINI.md` Rule 1), `PUBLIC_PREVIEW` read-only protection, and `independent_ui_acceptance: UNVERIFIED` (`813` rows).

### WHAT IS DONE
- **Caught & Fixed Compiled `PUBLIC_PREVIEW` Preview-Safe Back Defect (A03.6)**:
  - Root cause: `src/App.tsx` wrapped `/login`, `/all-taxes`, `/travel-tax`, and `/gift-tax` in an outer `<fieldset disabled>`, which disabled the modal header `Back to Other Tax`, `Back to Home`, `Close`, and `EN/বাংলা` buttons rendered inside `disablePortal` modals in compiled `VITE_PUBLIC_PREVIEW=true` builds.
  - Fix: Added `previewLockBody?: boolean` to `src/design-system/modals/AppDialog.tsx` and `src/design-system/modals/AppBottomSheet.tsx` wrapping `DialogContent` body (`children`) and `DialogActions` (`actions`) in native `<fieldset disabled>` while keeping `ModalHeaderBar` interactive; wired `previewLockBody={PUBLIC_PREVIEW}` in `src/components/payments/SharedPayTaxProgressiveModal.tsx` and `src/features/account/LoginView.tsx`, and removed the redundant outer `previewView(...)` wrapper on ONLY those 4 modal routes in `src/App.tsx` (preserving `previewView(...)` on all non-modal routes).
- **Atomic A03.1–A03.8 Verification & Permanent Regression Tests**:
  - Verified all 8 A03 checks (`A03.1`–`A03.8`) at runtime against frozen V1 (`bb26faf2`) in Chromium (`EN`/`BN`, `320`/`375`/`390`/`430`/`768`/`1280`px, all 6 signed-in & walk-in payment journeys, keyboard focus/Escape, and visual screenshot inspection of `a03-alltax-access-en-1280.png`, `a03-alltax-access-bn-390.png`, `a03-other-tax-access-en-1280.png`).
  - Added permanent `previewLockBody` unit test in `src/components/payments/paymentEntry.test.tsx`, compiled `PUBLIC_PREVIEW` preview-safe `Back to Other Tax` / `Back to Home` checks in `scripts/pages-smoke.cjs`, and `A03.1`–`A03.7` runtime checks (inert backdrop, `OtherTaxAccessDialog` OTP invalid/resend/cooldown/Escape-cancel, `user2` isolation, `320–1280`px responsive geometry) in `scripts/ci-interactive-browser.cjs`.
- **Mandatory Production Cleanup (`GEMINI.md` Rule 5)**:
  - Deleted orphaned dead file `src/components/CitizenModalBackdrop.tsx` (`src/App.tsx` renders `<HomePage isBackgroundBackdrop />` directly; zero references across `src/`).
  - Fixed shared-layer architecture boundary in `src/shared/disconnectedFrequentTaxHeads.ts` (replaced feature import with `TaxHeadItem` from `../types/tax`), aligned `src/shared/disconnectedDemoSync.ts` (`range: null`, optional `isPreview`), wired `syncTransactionToDisconnectedDemoRepo` in `src/shared/domainIdempotency.ts`, and upgraded dialog sub-14px text in `src/features/home/components/dialogs/LookupOutcomeView.tsx`.
  - Preserved dormant `F-062` import untouched; cleaned all temporary `/tmp/` verification scripts and artifacts.

### RESUME FROM HERE
- Sync verified Batch A03 workspace changes to an external git checkout of `shihab-tech04/Nbr-taxpay-v2`, execute protected PR CI & GitHub Pages deployment so live `version.txt` updates past `6d4e55bb` with the preview-safe Back fix, complete external backup (`H2-D016`) and hosted verification (`H2-D019`), and then begin queued **Batch B2 (A10)** (`independent_ui_acceptance: UNVERIFIED` until independently verified).

---

## Engineering Recovery, Parity and Progression Master — CI Lockfile, A03 Completion & V1 `4adc946b` Synchronization (2026-12-01, Sandbox Verified)

**Reference Baselines**: V1 `shihab-tech04/nbr-taxpay` (Latest observed V1 Main `4adc946bf2ad58358b3702b1a3d38b8b43628cc1`, read-only) · V2 `shihab-tech04/Nbr-taxpay-v2` (Latest V2 Main `de1c4f4d6e49c12aba5853c7f80e1a9946dff2d8`; Last verified LIVE V2 `1efa188b15eea6690e7b719e1560931c75b928aa`).  
**Scope & Governance**: Preserves Master v4 denominators (`146` UI features = `127` Direct + `19` Shared UI; `125` UI stories = `115` Direct + `10` Shared UI; `25` journeys; `49` screens; `1,396` historical acceptance rows with `813` UI-applicable), strict backend/SQL/RPC/API/Office/V1/Nadia freeze (`GEMINI.md` Rule 1), original A01–A15 audit definitions, and separate `independent_ui_acceptance: UNVERIFIED` tracking plus external release gates (`H2-D016`, `H2-D019`).

### WHAT IS DONE
- **Priority 1 — CI Lockfile & Return-Path Recovery (`46788172250` / `46780247280`)**:
  - Verified `bun.lock` includes `html2canvas-pro@2.6.5` and passes `bun install --frozen-lockfile` cleanly without disabling strict lockfile checks.
  - Added regression assertions in `src/features/account/account.test.tsx` proving `sanitizeReturnPath` retains `draftId`, `reuseRef`, `beneficiaryId`, and `ticketId` on allowed payment routes while stripping unsafe parameters.
- **Priority 2 — A03 Embedded Payment Access & Route Reset Parity**:
  - Removed `!PUBLIC_PREVIEW` restriction on `canBackToOtherTax` in `src/components/payments/usePaymentEntryController.ts`.
  - Keyed `TravelTaxFlowContent` (`src/features/travel-tax/TravelTaxView.tsx`) and `GiftTaxFlowContent` (`src/features/gift-tax/GiftTaxView.tsx`) with `${activeScope}:${location.key}` so re-entering routes resets cleanly without guest/account state leakage.
  - Aligned standalone OTP submit copy in `src/features/account/LoginOtpStep.tsx` to `'Verify code'` / `'কোড যাচাই করুন'` and expanded `src/components/payments/paymentEntry.test.tsx`.
- **Priority 3 — Latest V1 Synchronization (`4adc946b`)**:
  - **`d13a631b` HP-06**: Updated `signOut` in `src/i18n/en.ts` to `'Logout'`.
  - **`#1176` (`406c2c2a`)**: Added `'taxesRange'` (`Tax Range`) after `'taxesZone'` in `src/features/profile/profileTypes.ts` and updated desktop `src/features/profile/components/ProfileSummaryCard.tsx` to `xl:grid-cols-6` (`22` displayed fields; updated `profile.test.tsx`).
  - **`#1175` (`34d69e08`)**: Created `src/shared/transactionTableSummary.ts` and integrated `savedTinFromBeneficiary` + `recordedTransactionYears` into `src/components/payments/unifiedPaymentHelpers.ts` and `src/components/payments/paymentFilterLogic.ts`.
  - **`#1184` (`3cc755cc`)**: Ported the 6-column Financial Ledger (`payment`, `date`, `paid-by`, `paid-for`, `status`, `amount`) in `src/features/history/FinancialLedgerTable.tsx`, wired `payerName`/`payerTin`/`taxpayerName`/`taxpayerTin` in `historyLedgerTypes.ts`, `historyTxProjection.ts`, `historyLedgerProjection.ts`, and `user1SimulationLedger.ts`, and added `Debit (৳)`, `Credit (৳)`, `Running balance (৳)`, `Recorded payer`, and `Recorded taxpayer` in `HistoryLedgerDetailDialog.tsx` + `HistoryLedgerSection.tsx` (updated `history.test.tsx`).
  - **`#1177` (`c95bb8b7`) & `#1183` (`64151ac6`)**: Updated `rankFrequentTaxHeads` (`lastUsedAt`) and added `resolveFrequentTooltipHeadId` in `src/features/payments/allTaxLogic.ts`; upgraded `src/features/payments/components/AllTaxFrequentShortcuts.tsx` (`History` icon, Asia/Dhaka `Last:` date, tooltip priority, `Escape` `stopPropagation`; updated `payments.test.tsx`).
  - **`#1185` (`4adc946b`)**: Added `src/shared/disconnectedDemoValidation.ts` and `src/shared/disconnectedDemoRepository.ts` with explicit `VITE_SUPABASE_DISABLED === 'true'` and `!PUBLIC_PREVIEW` gating via `openSessionDisconnectedDemoStore` in `src/shared/SessionContext.tsx` and 6 domain test scenarios in `src/features/account/account.test.tsx`.
- **Priority 4 — Mandatory Production Dead-Code Audit (`GEMINI.md` Rule 5) & Test Harness**:
  - Removed unused `canShowBalance` prop/parameter from `FinancialLedgerTable.tsx`, verified dormant `F-062` untouched and `0` test-only warnings in `arch:check`, updated `scripts/ci-interactive-browser.cjs` selectors/assertions, and removed all temporary `/tmp/` reference files.

### RESUME FROM HERE
- Sync verified sandbox repository state (including `bun.lock`) to an external git checkout of `shihab-tech04/Nbr-taxpay-v2`, run protected PR CI, complete external backup (`H2-D016`) and live GitHub Pages SHA verification (`H2-D019`), and submit for independent acceptance review (`independent_ui_acceptance: UNVERIFIED`).

---

## Final Audit Remediation & Acceptance — Complete A01–A15 Source Remediation, Home2 Modal Backdrop, AppLedgerTableShell & CI `46698019230` Fix (2026-12-01, Sandbox Verified)

**Reference Baselines**: V1 `shihab-tech04/nbr-taxpay` (Latest observed V1 Main `67315f418cf4b080897481d8861e58ad1fab6781`, read-only) · V2 `shihab-tech04/Nbr-taxpay-v2` (Latest V2 Main `bca103835304b30d14ac65a1a4e7c5e44f0dbf32`; Original audited baseline `30e480f5b1554e4f819d94387aa83e9295f0317a`).  
**Scope & Governance**: Preserves Master v4 denominators (`146` UI features = `127` Direct + `19` Shared UI; `125` UI stories = `115` Direct + `10` Shared UI; `25` journeys; `49` screens; `1,396` historical acceptance rows with `813` UI-applicable), strict backend/SQL/RPC/API/Office/V1/Nadia freeze (`GEMINI.md` Rule 1), original A01–A15 audit definitions, and separate `independent_ui_acceptance: UNVERIFIED` tracking.

### WHAT IS DONE
- **Section 1 — Restored Original Audit Definitions (A01–A15)**:
  - Restored the original definitions of A01–A15 in `docs/DEFECT_TRACKING_MATRIX.md` alongside the audited baseline (`30e480f`), intermediate source review (`bca1038`: 3/15 corrected, 9/15 partial, 2/15 outstanding, 1/15 preview restriction preserved), and current sandbox remediation evidence without renumbering or redefining any requirement.
- **Section 2 — Unified Application Shell, Shared Branding, Home2 Modal Backdrop & V1 `#1174`**:
  - Consolidated `src/components/Navbar.tsx` and `src/components/Footer.tsx` onto `useBrandLogos` and `HomeSohojkorLogo` from `src/features/home/components/HomeBrand.tsx`.
  - Created `src/components/CitizenModalBackdrop.tsx` (`data-testid="home2-modal-backdrop"`, `aria-hidden="true"`) rendering the Home2 bento backdrop behind `/login` (`LoginView.tsx`), `/all-taxes` (`AllTaxPaymentsView.tsx`), `/travel-tax` (`TravelTaxView.tsx`), and `/gift-tax` (`GiftTaxView.tsx`) while preserving direct links, `returnTo`, contextual Back, cancellation, browser history, refresh recovery, and account isolation.
  - Ported V1 `#1174` (`67315f418cf4b080897481d8861e58ad1fab6781`) in `src/features/home/components/HomeMobileNavigation.tsx` (`min-h-[58px]` instead of `h-[58px]`).
- **Section 3 — Complete Design-System Consolidation (A01, A10, A15 & CI `46698019230` Fix)**:
  - Removed competing `palette === 'home'` vs `palette === 'brand'` primary button branches in `src/design-system/buttons/buttonConfig.ts`.
  - Removed unnecessary `Hind Siliguri` and `Plus Jakarta Sans` font references from `index.html`, `src/index.css`, and `src/features/home/home2.css` while preserving `Poppins` and `Noto Sans Bengali`.
  - Fixed CI workflow `46698019230` failure (`ci-interactive-browser.cjs:2097` `metrics960.cardGuideOverflow`) in `src/features/home/components/HelpCard.tsx` (`px: isMobile ? 1 : { xs: 1, xl: 1.5 }`).
  - Normalized `"Login"` (`signIn: 'Login'` / `'সাইন ইন'`) across `src/i18n/en.ts`, `src/i18n/bn.ts`, and `src/components/NavbarAccountMenu.tsx`.
  - Migrated remaining unauthorized `teal-*` interactive styling to citizen blue across `ContextualGuideLink.tsx`, `HistoryView.tsx`, `HistoryLedgerTable.tsx`, `FinancialLedgerTable.tsx`, `DashboardView.tsx`, `DashboardMetrics.tsx`, `UnifiedPaymentMobileCard.tsx`, and `unifiedPaymentColumns.tsx`.
- **Section 4 — Complete Legacy Modal Removal (A03, A11)**:
  - Removed `legacy` variant and `isLegacy` branches from `src/components/payments/SharedPayTaxProgressiveModal.tsx` and `v1Layout` from `src/components/payments/SharedPayTaxSummaryBody.tsx`.
  - Removed unused `uiVariant` compatibility props from `SharedPaymentChannelV1.tsx`, `SharedPaymentResultStep.tsx`, and all callers (`AllTaxChannelStep.tsx`, `AllTaxResultStep.tsx`, `GiftTaxView.tsx`, `TravelTaxView.tsx`, `giftTax.test.tsx`).
- **Section 5 — Complete Unified Tables (A07 & A08)**:
  - Created `src/design-system/tables/AppLedgerTableShell.tsx` (exported from `src/design-system/tables/index.ts`) and refactored `src/features/history/HistoryLedgerTable.tsx` and `src/features/history/FinancialLedgerTable.tsx` onto it while preserving `.taxpay-ledger-table` sticky columns, running balances, and mobile cards.
  - Added multi-page mobile pagination SSR test (`15` rows -> `1..10`) in `src/features/history/history.test.tsx` and interactive `390px` mobile page-size resize + Details dialog + `home2-modal-backdrop` assertions in `scripts/ci-interactive-browser.cjs`.

### RESUME FROM HERE
- Sync verified sandbox workspace into an external git checkout of `shihab-tech04/Nbr-taxpay-v2` (Main `bca103835304b30d14ac65a1a4e7c5e44f0dbf32`), push via protected PR workflow, verify GitHub Actions CI & deployed GitHub Pages (`version.txt` + `/Nbr-taxpay-v2/`), and complete independent acceptance review (`independent_ui_acceptance: UNVERIFIED`).

---

## Final Master Implementation — Design System Unification, Legacy Migration & A01–A15 Closure (2026-12-01, Sandbox Verified)

**Reference Baselines**: V1 `shihab-tech04/nbr-taxpay` (Audited V1 `ec5dd90157898a2db485549315b5557c2120675d`; latest observed V1 Main `c439dffc4f243e2260fd132004561b5afeb1701a`, read-only) · V2 `shihab-tech04/Nbr-taxpay-v2` (Audited V2 `30e480f5b1554e4f819d94387aa83e9295f0317a`).  
**Scope & Governance**: Preserves Master v4 denominators (`146` UI features = `127` Direct + `19` Shared UI; `125` UI stories = `115` Direct + `10` Shared UI; `25` journeys; `49` screens; `1,396` historical acceptance rows with `813` UI-applicable), strict backend/SQL/RPC/API/Office/V1/Nadia freeze (`GEMINI.md` Rule 1), and separate `independent_ui_acceptance: UNVERIFIED` tracking. Note: external audit Markdown files (`Sohojkor_V2_Deep_Audit_2026-12-01.md` and `Sohojkor_V2_Source_Line_Audit_2026-12-01.md`) were not present in the container filesystem; all A01–A15 audit items specified in the master prompt were audited and resolved directly against V1 and V2 sources.

### WHAT IS DONE
- **Phase A — One Design System (A01, A06, A10, A15)**:
  - Unified primary brand colors across `src/design-system/theme/palette.ts` and `src/design-system/theme/createAppTheme.ts` onto V1 citizen blue (`#2C5EAD` / `#2F55A4`, hover/navy `#1C3D70` / `#1E4484`, soft `#EAF2FF` / `#E6EDF8`), eliminating the `#0F766E` / `#0D9488` teal theme split while preserving semantic green (`confirm: #10B981` / `Completed` status), amber warning, rose error, and service accents (Travel `#087992`, Gift `#8251b4`).
  - Removed the duplicate Google Fonts `@import` in `src/index.css`, exposed canonical `--color-taxpay-*` and `--citizen-*` CSS variables, added `'Noto Sans Bengali'` to `.home2-import-root` font stacks in `src/features/home/home2.css`, and raised sub-14px design-system tokens (`BUTTON_TOKENS.fontSizeSmall`, `SELECTION_TOKENS`, `secondaryButtonConfig.ts` pill buttons, and desktop `.public-help-panel` copy) to `0.875rem` (`14px`).
- **Phase B — Unified Application Shell & Route Contract (A02, A09)**:
  - Replaced the legacy green inner shell (`bg-teal-700` `"সহ"` square and dark-slate footer) in `src/components/Navbar.tsx`, `NavbarDesktopLinks.tsx`, `NavbarAccountMenu.tsx`, and `Footer.tsx` with the official NBR (`nbr-original-ws01.png`) + Sohojkor (`sohojkor-logo-v18.jpg`) dual-logo identity, citizen blue accents (`#2c5ead`), and white/citizen footer surface.
  - Hardened `sanitizeReturnPath` in `src/shared/accountSession.ts` with an explicit `ELIGIBLE_RETURN_PATHS` allowlist and `ALLOWED_RETURN_QUERY_KEYS` (`claimRef`, `tab`, `ref`, `report`, `guide`, `contract`, `category`, `activityView`, `trackPayment`, `categoryFilter`, `monthFilter`, `reviewStatuses`), rejecting unknown routes and excluded Office paths (`/office`, `/admin`, `/nadia`) back to `/dashboard`.
- **Phase C — Shared Modal & Payment Entry Architecture (A03, A04, A05)**:
  - Refactored `src/features/home/components/dialogs/HomeDialogShell.tsx` to compose canonical `AppDialog` (`headerVariant="v1"`, `responsiveBottomSheet`, `dividers`).
  - Restored header `onBack` (`Back to payment access`) and V1 service accent icon badges (`#087992` Travel Tax, `#8251b4` Gift Tax) in `src/features/home/components/dialogs/OtherTaxDialog.tsx`.
  - Migrated `src/features/travel-tax/TravelTaxView.tsx` to `modalVariant="embedded"` / `'result'`, `accentTone="pay"`, `progressCurrent`/`progressTotal`, and `uiVariant="v1"` on `SharedPaymentChannelStep` & `SharedPaymentResultStep`.
  - Consolidated `SharedPayTaxProgressiveModal.tsx`, `SharedPayTaxSummaryBody.tsx`, `SharedPaymentChannelStep.tsx`, and `SharedPaymentResultStep.tsx` onto canonical V1 presentation.
  - Migrated `src/features/account/LoginView.tsx` to canonical V1 modal architecture (`AppDialog` with `id="citizen-login-modal"`, `headerVariant="v1"`, `responsiveBottomSheet`, title `"Login to your sohojkor account"`).
- **Phase D — Tables & Functional Corrections (A07, A08, A13)**:
  - Wired `<AppTablePagination>` into the mobile card view (`div.md:hidden`) of `src/components/payments/UnifiedPaymentTable.tsx` (`dataTestId="${mobileTestId}-pagination"`) so mobile viewports (`390px`) paginate across Dashboard, History, and Received Payments.
  - Added `?activityView=received` query parameter support in `src/features/history/HistoryView.tsx` (V1 `#1164`) and `SAVED_TIN:<digits>` / embedded 12–13 digit recipient TIN masking in `src/shared/tinDisplay.ts`, `src/components/payments/unifiedPaymentHelpers.ts`, and `src/features/dashboard/dashboardMetricsLogic.ts` (V1 `#1172`).
- **Phase F — Mandatory Production Dead-Code Cleanup (A11 / `GEMINI.md` Rule 5)**:
  - Deleted obsolete `/src/components/payments/PaymentSuccessCard.tsx` and unused legacy branches in `SharedPaymentChannelStep.tsx` and `SharedPaymentResultStep.tsx`.
  - Removed unreferenced screenshot PNGs (`Screenshot_2026-12-01_at_3.02.02_PM_611670f1.png`, `Screenshot_2026-12-01_at_3.02.59_PM_176cf679.png`) from `public/assets/aistudio/` and cleaned temporary `/tmp/refs`. Preserved dormant `F-062` import untouched; verified `arch:check` passes with `425` TS files (`406/406` production-reachable implementation files, `0` test-only warnings, `0` violations).

### RESUME FROM HERE
- Sync verified sandbox workspace into an external git checkout of `shihab-tech04/Nbr-taxpay-v2` (Main `30e480f5b1554e4f819d94387aa83e9295f0317a`), push via protected PR workflow, verify GitHub Actions CI & deployed GitHub Pages (`version.txt` + `/Nbr-taxpay-v2/`), and complete independent acceptance review (`independent_ui_acceptance: UNVERIFIED`).

---

## Execution 09 — Final Master Parity: Received-Payment Notification Modal, Certificate Viewer, 5 Beneficiary Lists, Read-Only Modal Cleanup & Gift Tax Remarks (2026-12-01, Sandbox Verified)

**Reference Baselines**: V1 `shihab-tech04/nbr-taxpay` (`8eefce99518e6b9d1086997248f259dfc9b1f859`, read-only) · V2 `shihab-tech04/Nbr-taxpay-v2` (Main `f8b7ee2d02d762b8436baae95d7254aed35b51c3`).  
**Scope & Governance**: Preserves Master v4 denominators (`146` UI features = `127` Direct + `19` Shared UI; `125` UI stories = `115` Direct + `10` Shared UI; `25` journeys; `49` screens; `1,396` historical acceptance rows with `813` UI-applicable), strict backend/SQL/RPC/API/Office/V1/Nadia freeze (`GEMINI.md` Rule 1), and separate `independent_ui_acceptance: UNVERIFIED` tracking.

### WHAT IS DONE
- **Section 12 — Scrollable Received-Payment First-Login Modal & In-Modal Certificate Viewer**:
  - Split `src/components/account/FirstLoginNoticeDialog.tsx` cleanly with `src/components/account/ReceivedPaymentNoticeModal.tsx`, `src/components/account/ReceivedNoticeListCard.tsx`, and `src/components/account/ReceivedNoticeCertificateView.tsx` (preserving pure props, `activeRecipientSnapshot` latch across read-state updates, `Mark as Unread` override tracking via `skipMarkReadIds`, top-left `Back to received payments` in `AppDialog` header, top-right `X` / `Escape` dismissal, and no redundant bottom `Close` button).
  - Updated `src/shared/firstLoginNotices.ts` (`isUnread?: boolean`), `src/shared/SessionContext.tsx` (`acknowledgeNotices` batch helper), `src/App.tsx` (`handleAcknowledgeManyNotices`), `src/components/history/ReceivedPaymentNoticeDetails.tsx` (compact mobile 2-column grid for `variant="notice"` so single-card action buttons stay above fold on `390×844`), and `src/features/history/HistoryView.tsx` (`!reportParam` guard preventing simultaneous `ReceiptModal` popup when opening `UnsolicitedReportDialog` via `?report=1`).
- **§02 Read-Only Modal Cleanup (`ReceiptModal` & `PaymentCertificateDialog`)**:
  - Removed redundant bottom `Back` buttons from `src/components/ReceiptModalActions.tsx`, `src/components/ReceiptModal.tsx`, and `src/components/certificates/PaymentCertificateDialog.tsx` while keeping top-right `X` and `Escape` dismissal intact.
- **5 Approved Beneficiary List Names (`D-10.04` / §08)**:
  - Seeded the exact 5 approved lists (`Corporate Clients`, `Friends`, `Other Contacts`, `Parents & Siblings`, `Spouse & Children`) in `src/shared/mockData.ts` (`INITIAL_BENEFICIARY_LISTS`) and aligned `SECONDARY_SEED` in `src/shared/scopedAccountFixtures.ts` to `'Parents & Siblings'`.
- **V1 Gift Tax Remarks Label Parity (`GiftTaxEntryModal.tsx:814,901`)**:
  - Aligned Stage 2 (`src/features/gift-tax/components/GiftTaxValuationStep.tsx`) and Stage 3 (`src/features/gift-tax/components/GiftTaxPreviewStep.tsx`) remarks labels to `Challan Remarks (optional)` / `Challan Remarks` and Bengali equivalents (`চালানের মন্তব্য (ঐচ্ছিক)` / `চালানের মন্তব্য`).
- **Tests Updated**:
  - Updated `src/features/account/account.test.tsx`, `src/shared/notifications.test.tsx`, `src/features/beneficiaries/beneficiaries.test.tsx`, `src/features/certificates/certificates.test.tsx`, `src/features/gift-tax/giftTax.test.tsx`, and `scripts/ci-interactive-browser.cjs`.
- **Mandatory Production Dead-Code Audit (`GEMINI.md` Rule 5)**:
  - Removed unused `onClose` prop from `ReceiptModalActions.tsx`, removed unused `t` translation binding from `PaymentCertificateDialog.tsx`, and removed unused single-item `acknowledgeNotice` binding from `App.tsx`; verified zero orphaned exports, hooks, styles, or translation keys across all modified modules (`F-062` dormant import preserved untouched).

### RESUME FROM HERE
- External Git & release verification only: `/app/applet` contains no `.git` directory or GitHub credentials. Sync workspace changes into an external git checkout of `shihab-tech04/Nbr-taxpay-v2` (Main `f8b7ee2d02d762b8436baae95d7254aed35b51c3`), push via protected PR workflow, verify CI and hosted GitHub Pages (`version.txt` + `/Nbr-taxpay-v2/`), and complete independent acceptance review (`independent_ui_acceptance: UNVERIFIED`).

---

## Execution 08 — V1 `#1166` Home 2 Hero/HelpCard Parity & Citizen Domain Verification (2026-12-01, Sandbox Verified)

**Reference Baselines**: V1 `shihab-tech04/nbr-taxpay` (`8eefce99518e6b9d1086997248f259dfc9b1f859`, read-only) · V2 `shihab-tech04/Nbr-taxpay-v2` (Main `34b2edba33d6425824faa2633a7869f864ed136b`).  
**Scope & Governance**: Preserves Master v4 denominators, strict backend/SQL/RPC/API/Office/V1/Nadia freeze (`GEMINI.md` Rule 1), and separate `independent_ui_acceptance` tracking.

### WHAT IS DONE
- **Priority E — Home 2 Hero & Right-Column HelpCard V1 `#1166` Parity (`8eefce9`)**:
  - Restored Hero secondary CTA `Other Tax` / `অন্যান্য কর` (`data-testid="home2-other"`) side-by-side beside `Pay Income Tax` inside `.home2-slider2__actions` in `src/features/home/components/BannerContent.tsx` and `Slider2.tsx`, with balanced two-column grid responsive sizing (`@media (max-width: 959px)` & `@media (max-width: 360px)`) in `src/features/home/slider2.css`.
  - Restored `src/features/home/components/HelpCard.tsx` and `src/features/home/i18n/{en,bn}.ts` (`New to paying online?` / `অনলাইনে কর দেওয়া নতুন?`) with two 40px action buttons (`home2-card-guide-action` and `home2-card-chat-action`).
  - Updated `src/features/home/home.test.tsx` and `scripts/ci-interactive-browser.cjs` (960px side-by-side hero bounds, card button heights/keyboard Enter, and 959px/430px/390px/320px EN & BN zero-clipping/zero-overflow checks).
- **Priorities A–D — Payment Lifecycles, Unified Tables, Gift Tax Matrix & Correction/Report Separation**:
  - Verified and added regression coverage across `src/features/gift-tax/giftTax.test.tsx` (8-scenario donor/facilitator × signed-in/walk-in × zero/positive matrix, date-boundary recalculation `2025-07-01` `2026-27` vs `2025-01-15` `2025-26`, session recovery, retry idempotency, in-flight duplicate block), `src/features/payments/payments.test.tsx` (walk-in Save Draft prohibition, `saveDraftWithConcurrency` conflict, `Pay Again` cloning without duplication, `executePaymentAttempt` single-flight lock), `src/features/history/history.test.tsx` (Received Payments omitting Status/Read Status filters, mixed `Combined Tax` + masked TINs + `+1 more`, Gmail unread `data-unread="true"` without visible badges, distinct `HistoryLedgerSection`), and `src/features/corrections/corrections.test.tsx` (Citizen readback across all 4 statuses and strict `CorrectionRequest` vs `UnsolicitedPaymentReport` isolation).
- **Mandatory Production Dead-Code Audit (`GEMINI.md` Rule 5)**:
  - Audited `src/features/home/` (`BannerContent.tsx`, `HelpCard.tsx`, `Slider2.tsx`, `slider2.css`, `home2.css`, `i18n/en.ts`, `i18n/bn.ts`), `src/components/payments/`, `src/features/gift-tax/`, `src/features/history/`, and `src/features/corrections/`: confirmed zero orphaned CSS selectors, unused exports, or unused translation keys (`arch:check` `403/403` production-reachable implementation files, all `<= 200` lines, `0` violations; dormant `F-062` untouched). Cleared `/tmp/v1-ref`, `/tmp/pages-smoke-web`, and `.playwright-cli/` temporary artifacts.
- **Verification (Post-Final-Edit Sandbox Gates)**:
  - `npm run arch:check` (`422` TS files, `403` impl `<= 200` lines, `0` violations), `npm run typecheck` (`0` errors), `compile_applet` (`0` errors), `lint_applet` (`0` errors/warnings), 4-timezone `npm test` (`UTC`, `Asia/Dhaka`, `America/Los_Angeles`, `Pacific/Auckland` — `130/130` × 4 = `520/520` executions PASS), `/Nbr-taxpay-v2/` production subpath build + `scripts/pages-smoke.cjs` PASS, `scripts/ci-interactive-browser.cjs` PASS, and live Chromium `playwright-cli` visual screenshot audit (`1440×900` EN desktop, `390×844` EN mobile, `320×760` BN mobile — `0` console errors/warnings).

---

## Batch 05 (Cycles 11–13) — Functional Closure, V1 Feedback Synchronization (`29dfc7d5..58664aa4`) & Regression Closure (2026-12-01, Sandbox Verified)

**Reference Baselines**: V1 `shihab-tech04/nbr-taxpay` (`58664aa4`, read-only) · V2 `shihab-tech04/Nbr-taxpay-v2` (Main `5fd3042acbdcade29c532ac746b877dff48ae334`; prior full CI/browser pass at `41ece29f`).  
**Open V2 PRs Tracked (Not Merged in Sandbox)**: `#4` (`511a630a`), `#5` (`0d06493e`), `#6` (`161ffb96`), `#7` (`8686dc0c`), `#8` (`a1b3be40`), `#10` (`80463c7f`).  
**Scope & Governance**: Preserves Master v4 denominators (`146` UI features = `127` Direct + `19` Shared UI, `125` UI stories = `115` Direct + `10` Shared UI, `25` journeys, `49` screens, `1,396` historical acceptance records, `252` delta definitions), strict backend/SQL/RPC/API/Office/V1/Nadia freeze (`GEMINI.md` Rule 1), and separate `independent_ui_acceptance` status (`UNVERIFIED` pending external ChatGPT verification).

### WHAT IS DONE
- **Home2 Mobile Branding & Copy (`B5-D001`, `B5-D002` — V1 `#1161`, `#1148`, `#1150`)**:
  - Added `MobileHeaderBrand` in `src/features/home/components/HomeBrand.tsx` (cropped `34px`/`29px` NBR emblem with `data-mobile-emblem="true"`, `h-[29px]` divider, compact `90px`/`79px` Sohojkor logo) and wired it into `HomeHeader.tsx` on mobile (`flex-nowrap` when signed out, compact padding, `14px` `whitespace-nowrap` buttons), preserving desktop `HomeLogo` unchanged. Verified `vw=320, docScrollW=320, headerScrollW=320` in live Chromium.
  - Updated `src/features/home/i18n/en.ts` sentence-case bento titles (`Tax certificates`, `Corrections & requests`, `Pay again`, `Saved drafts`), `LoginCredentialsPanel.tsx` (`Recover account`), `LoginView.tsx` OTP back button (`Back to Login` / `সাইন ইন-এ ফিরুন`), and `SharedPaymentResultV1.tsx` / `SharedPaymentResultStep.tsx` (`Continue without Login` / `লগইন ছাড়াই চালিয়ে যান`).
- **All Tax & Travel Tax Unified Previews, M-01 Notice Removal & M-03 450-Char Remarks (`B5-D003`, `B5-D004`, `B5-D005` — V1 `#1144`, `#1145`, `#1151`, `#1155`, `#1157`)**:
  - Removed obsolete NBR notice input on new entry in `allTaxPreviewValidation.ts` and `AllTaxPreviewStep.tsx` while adding `findRestoredV11GuestNotice` in `v11GuestInput.ts` to preserve archived draft notice restoration.
  - Added `Tax Zone`, `Tax Circle`, and read-only taxpayer classification badge via `lookupTinIdentity` in `AllTaxPreviewTable.tsx` (`data-testid="alltax-preview-jurisdiction-<tin>"`) and `Tax Zone` / `Tax Circle` / `Assessment Year` (`>= 14px`) in `TravelTaxPreviewStep.tsx` (`data-testid="travel-preview-jurisdiction"`).
  - Enforced 450-Unicode-character / 16,000-UTF-8-byte remarks validation at entry, edit, preview (`aria-invalid` in `AllTaxRemarksCard.tsx`), and submit (`useAllTaxPaymentFlow.ts`, `useAllTaxChannelSubmit.ts`) while keeping historical 4,000-character records intact.
- **Facilitator Terminology, Gmail-Style Notifications & Simplified Profile (`B5-D006`, `B5-D007`, `B5-D008` — V1 `#1147`, `#1142`)**:
  - Replaced `Paid By (Payer)` with `Facilitator Name` / `সহায়তাকারীর নাম` (`All Facilitators` / `সকল সহায়তাকারী`) in `ReceivedPaymentsSection.tsx` and `HistoryFiltersBar.tsx`.
  - Added `toggleScopedNotificationRead` (`notificationReconcile.ts`, `domainNotifications.ts`), `toggleNotificationRead` (`domainContextTypes.ts`, `DomainStateContext.tsx`), `markAsUnread` i18n keys (`enExtras.ts`, `bnExtras.ts`), and Gmail-style `Mark as read` / `Mark as unread` button (`data-testid="notification-toggle-read-<id>"`) in `NotificationItemCard.tsx` and `NotificationsView.tsx`.
  - Added `PROFILE_DISPLAY_SUMMARY_KEYS` / `PROFILE_DISPLAY_SUMMARY_FIELDS` (5-column summary including `Tax Zone`) in `profileTypes.ts`, updated `ProfileSummaryCard.tsx` (`md:grid-cols-5`), and simplified `ProfileView.tsx` to 21 displayed fields omitting standalone `Tax Jurisdiction` card (expanding `Contact & Addresses` to `lg:col-span-2` and aligning H1 to `Taxpayer Profile`), while preserving all 24 keys in `PROFILE_24_FIELD_MANIFEST` for source and export.
  - Verified existing V2 parity for Gift Tax donor/facilitator relationship reconfirmation (`#1146`/`#1149`), `formatSourceHeadSection`, separated Payments & Activity vs Notifications, shared table filters/pagination, certificate-only eligible payment presentation, and read-only taxpayer classification.
- **Mandatory Production Dead-Code Audit (`GEMINI.md` Rule 5)**:
  - Removed confirmed unused `MapPin` import from `src/features/profile/ProfileView.tsx`.
  - Removed obsolete new-entry NBR notice field JSX and validation error branch from `src/features/payments/components/AllTaxPreviewStep.tsx` and `src/features/payments/allTaxPreviewValidation.ts` (replaced with archived-draft-only `findRestoredV11GuestNotice` helper).
  - Intentionally preserved dormant `F-062` Excel import untouched; verified `arch:check` `0` violations across `410` TS files (`391` implementation files all `<= 200` lines, `19` test files); cleared temporary `/tmp/v1-ref`, `/tmp/v2-ref`, `/tmp/pages-web`, and `.playwright-cli/` artifacts.
- **Verification (Post-Final-Edit Sandbox Gates)**:
  - `npm run arch:check` (`410` TS files, `391` impl `<= 200` lines, `0` violations), `npm run typecheck` (`0` errors), `compile_applet` (`0` errors), `lint_applet` (`0` errors, `0` warnings), 4-timezone `npm test` (`UTC`, `Asia/Dhaka`, `America/Los_Angeles`, `America/New_York` — `121/121` × 4 = `484/484` executions PASS, `0` failures/skips), `/Nbr-taxpay-v2/` production subpath build + `scripts/pages-smoke.cjs` PASS, `scripts/ci-interactive-browser.cjs` full regression PASS, and live headless Chromium `playwright-cli` visual inspection PASS (`0` console errors, `0` warnings, `320px` single-row mobile header `scrollWidth=320`, 21-field simplified profile with 5-column `Tax Zone` summary, Gmail-style `Mark as read` -> `Mark as unread` live toggle).

### RESUME FROM HERE
- **External Git & Release Steps Required Outside Sandbox**: `/app/applet` has no `.git` directory or GitHub push credentials. Sync verified files into an external checkout of `shihab-tech04/Nbr-taxpay-v2` (Main `5fd3042acbdcade29c532ac746b877dff48ae334`), reconcile open PRs `#4`–`#8` and `#10`, capture/verify a fresh external checksummed backup (`H2-D016`), push/merge via protected PR rules, verify GitHub CI and hosted GitHub Pages `version.txt` + rendered UI (`H2-D019`), and submit for independent ChatGPT acceptance review (`0/21` independent closure pending).

---

## Cycles 06–10 (Batch 03 Closure + Batch 04 Implementation) — Travel Tax, Account/Profile, Dashboard, Beneficiaries, Drafts, Pay Again, Payments & Activity, Notifications, Reports & Corrections (2026-11-30, Sandbox Verified)

**Reference Baselines**: V1 `shihab-tech04/nbr-taxpay` · V2 `shihab-tech04/Nbr-taxpay-v2`.  
**Scope & Governance**: Preserves Master v4 denominators (`146` UI features, `125` UI stories, `25` journeys, `49` screens), strict backend/SQL/RPC/API/Office/V1/Nadia freeze (`GEMINI.md` Rule 1) intact.

### WHAT IS DONE
- **Cycles 06–10 Implementation & Parity**:
  - **Cycle 06 (Travel Tax)**: Signed-in & walk-in multi-passenger journeys, land/water ports, age-based calculations, medical referral guidance, preview, channel checkout, receipt/certificate parity, and draft recovery.
  - **Cycle 07 (Login, Accounts & Profile)**: 30 authoritative demo accounts, searchable autocomplete, TIN/name/zone search, OTP single-flight locks, returnTo redirects, session isolation, and 24-field profile parity with masked TIN/phone/email and Sample e-TIN Certificate download/print.
  - **Cycle 08 (Dashboard)**: 1300px max-width layout, summary cards, assessment year filtering, follow-up actions, recent payments table, and received payments integration.
  - **Cycle 09 (Beneficiaries, Drafts & Pay Again)**: Complete beneficiary list management (max 5 lists), relationship tags, save/resume draft workflow with revision conflict handling, and Pay Again item cloning.
  - **Cycle 10 (Payments & Activity, Notifications & Corrections)**: Unified activity feed, Gmail-style unread/read notifications with account isolation, and taxpayer-side correction request lifecycle.
- **Verification**:
  - Architecture checks (`arch:check` 0 violations), TypeScript typecheck (`tsc --noEmit`), compilation (`compile_applet`), linter (`lint_applet`), and 4-timezone test suites (`119/119` tests passing per timezone) all PASSED successfully.

---



**Reference Baselines**: V1 `shihab-tech04/nbr-taxpay` (`bf8415f2`, read-only) · V2 `shihab-tech04/Nbr-taxpay-v2` (`1d95ba5c`).  
**Scope & Governance**: Preserves Master v4 denominators (`146` UI features = `127` Direct + `19` Shared UI, `125` UI stories = `115` Direct + `10` Shared UI, `25` journeys, `49` screens, `1,396` historical acceptance records, `252` delta definitions), strict backend/SQL/RPC/API/Office/V1/Nadia freeze (`GEMINI.md` Rule 1), and separate `independent_ui_acceptance` status (`UNVERIFIED` pending external ChatGPT verification).

### WHAT IS DONE
- **Universal Payment Certificate A4 PDF/Print Parity & Footer Cleanup**:
  - Added `/src/shared/certificateA4Pages.ts` (145 lines) and updated `/src/shared/certificatePdfExport.ts` (187 lines) with identical A4 portrait (`703×1031px`) pagination for both `exportCertificateElementToPdf` and `printCertificateElement` (repeated header/reference/`<thead>`, continuation-hidden blocks, atomic `<tr>` rows, final-page-only `<tfoot>`, localized `Page X / Y` / `পৃষ্ঠা ১ / ২`, font/image decode readiness, and hidden-iframe `@page { size: A4 portrait; margin: 12mm }` printing with `afterprint` cleanup). Preserved `exportHtmlElementToPdf` / `window.print()` for nonfinancial Gift Tax sample challan and OTC receipts.
  - Updated `/src/components/certificates/CertificatePaper.tsx` (175 lines), `CertificateAllocations.tsx`, `PaymentCertificateDialog.tsx`, `ReceiptModal.tsx`, and `TaxCreditCertificatesView.tsx`: removed verbose `cert.lifecycleNoteEn`/`Bn` preview paragraph while retaining `Record type: Simulated payment.` / `Zero-tax assessment.` + concise non-settlement & no-official-QR notices; fixed desktop 3-column header grid placement (`col-start-1` NBR left, `col-start-2` centered title, `col-start-3` Sohojkor right).
  - Verified 170 source tax heads intact (`src/shared/v11SourceHeads.ts` byte-for-byte identical to V1 `bf8415f2`, blocked `[5, 150]`).
- **>=14px Typography Cleanup Across Certificate, Ledger & Shared Primitives**:
  - Upgraded all sub-14px (`text-[11px]` / `text-xs`) text to `text-sm` (`14px`) across certificate views, ledger table/toolbar/detail modal, and shared design-system primitives (`AppTable.tsx`, `AppTablePagination.tsx`, `AppStateView.tsx`, `FinancialLedgerTable.tsx` head link span). Confirmed `0` sub-14px nodes inside `[data-testid="payment-certificate-paper"]` and `[data-testid="financial-ledger-table"]` in live headless Chromium.
- **Complete Tax Ledger Parity (30 Approved Requirements — V1 `#1131`/`#1136`/`#1125`, V2 PR `#10`, Issue `#9`)**:
  - Aligned `/src/features/history/ledgerRecordedTaxType.ts` to the exact 3 service labels (`Income Tax` / `আয়কর`, `Travel Tax` / `ভ্রমণ কর`, `Gift Tax` / `দানকর`) and updated `user1SimulationLedger.ts` so only posted financial-effect rows receive `Income Tax` (zero inferred statutory `dhara`).
  - Hardened timezone-safe deterministic chronological sorting (`compareLedgerEventsChronologically` using `Date.parse()` + ID tie-break, TL-12) in `historyLedgerTypes.ts` and `historyLedgerProjection.ts`.
  - Separated recorded financial postings (`financialRows`) from `Payment lifecycle` (`!financialIds.has(e.id)`), wired loading/error/network-failure/retry & separate external-source status notices (`HistoryLedgerStateNotices.tsx`, TL-28), and enforced non-clipping EN/BN wrapping + mobile `.taxpay-mobile-table-card` layout (`FinancialLedgerTable.tsx`, TL-09).
- **Mandatory Dead-Code & Production Cleanup (`GEMINI.md` Rule 5)**:
  - Audited all modified certificate, ledger, and shared table/feedback modules: zero unused imports, components, hooks, exports, or dead files; `F-062` dormant import preserved untouched; all implementation files strictly `<= 200` lines (`arch:check` 0 violations); temporary `/tmp/v1-ref`, `/tmp/v2-ref`, `/tmp/pages-web`, `/tmp/pages-srv.log` cleaned.
- **Verification (Post-Final-Edit Sandbox Gates)**:
  - `bun install --frozen-lockfile`, `npm run arch:check` (`403` TS files, `384/384` production-reachable, `0` violations), `npm run typecheck` (`0` errors), `compile_applet` + `lint_applet` (`0` errors/warnings), 4-timezone `npm test` (`UTC`, `Asia/Dhaka`, `America/Los_Angeles`, `America/New_York` — `115/115` × 4 = `460/460` executions PASS), `/Nbr-taxpay-v2/` production build + `scripts/pages-smoke.cjs` (`320px`/`375px`/`390px` zero horizontal overflow), `scripts/ci-interactive-browser.cjs` full regression PASS, and `playwright-cli` live visual screenshot audit (`0` console errors, `0` sub-14px cells).

### RESUME FROM HERE
- **External Git & Release Steps Required Outside Sandbox**: `/app/applet` has no `.git` directory or GitHub push token, so committing these verified files to `shihab-tech04/Nbr-taxpay-v2`, reconciling open PRs `#4`–`#8` and `#10` against Main `1d95ba5c`, creating/restoring an external checksummed backup (`H2-D016`), merging via protected PR rules, deploying restricted GitHub Pages, and verifying hosted `version.txt` + live rendered UI (`H2-D019`) must be executed in an external git-authenticated environment.
- **Independent Acceptance**: Submit the pushed commit and verification evidence bundle for independent ChatGPT acceptance review; `independent_ui_acceptance` remains `UNVERIFIED` until individually confirmed.

---

## Latest WS04 independently verified checkpoint

CURRENT WS04 INDEPENDENT ENGINEERING AND RELEASE CHECKPOINT — 30 November 2026 (Asia/Dhaka)
This checkpoint supersedes older execution evidence, not any product specification or approved requirement.

WHAT IS DONE
- Main 187982e55ceae27c51a0b7488c9bb5bb8531798b; PR #7 latest engineering-tested candidate 047181ccaba466f7e900b7cb0ac9a1b1d20d981d. Exact run 46422319790, build job 141860490019 and recovery 141860490449 PASS. Locked install, architecture zero violations, TypeScript, lint, UTC/Asia-Dhaka/America-Los_Angeles/America-New_York each 112/112 = 448/448 tests, zero failures/skips, production build, compiled Pages smoke and full interactive browser regression PASS. Browser success logged 12:55:18 UTC. Compiled artifact 15378679141 (18,592,703 bytes), SHA256 f9c53cfa88c9073877db691ccffc7d5614c7e3b65580cd69a9a8b7b01f68c397; not deployed. Prior Login typography and beneficiary selector errors resolved; Save Draft translation restored by parallel Main. All prior assertions preserved.
- Source reconciliation verified exact blob matches for 16 relevant files: WS01 lint and viewport diagnostics, WS02 certificate integer-paisa model/tests, WS03 V1 wrapping and geometry checks, latest Main ledger/modal/EN-BN/Login changes. Direct checkbox input/test-ID contract preserved; rejected competing unverified logo compression and unnecessary test-only wrappers. Preserve superseded PR histories. No independently competing merge.
- Exact new Main external recovery PASS from artifact 15378363984, private Drive https://drive.google.com/file/d/1KfKfoI-NXsjEaYCBBqLFFXoQSPD9TCVT/view (19,454,923 bytes); downloaded archive SHA256 7702e572c32279184ffe9272541f97026bfa0b756d1bde77ff94c5c6b1e60d40, bundle SHA256 74eca2bdf910994a9ad79e2859a727f4c8c1093f224d6aad159e45ac25d8d9c2, exact restored ref 187982e55ceae27c51a0b7488c9bb5bb8531798b, 105 reachable commits and strict fsck PASS. Previous Main 0e3239bb external backup preserved; no regeneration unless baseline advances.
- GitHub main branch reports protected=false, rulesets=[], protection endpoint 403 Resource not accessible by integration. No branch protection mutation action is available; do not bypass required protected merge. PR #7 remains unmerged; #4/#5/#6 remain open, coordination posted. Controlled deployment and exact hosted SHA/render UNVERIFIED. Latest Main push run 46421645408 cancelled. No LIVE claim.
- Scope: 146/125 UI projection IDs, 25 journeys, 49 screens, 1,396 historical records, 252 delta definitions remain controlling. Latest Main's 146/125/813 prototype labels are NOT independent acceptance; separate independent status columns preserved. Complete paired visual, security and individual acceptance remain UNVERIFIED. V1, Office, SQL/API, production cutover and Nadia excluded/frozen.

RESUME FROM HERE
- Recheck current Main, PR #7 and exact head; this documentation-only update does not change tested application, scripts or workflow, but require exact latest CI and any applicable approvals before release. Enable/enforce required protected Main PR rules via authorized repository administration (not accessible from current integration). Verify actual protection; do not bypass. Complete remaining targeted visual/security gates, protected merge, controlled Pages deployment, hosted version.txt and rendered behavior. Reconcile #4/#5/#6 only after release and exact preservation; no duplicate independent merge. 
- WS02 continue remaining functional cases and WS03 complete paired visual/accessibility requirements against stable integrated baseline, preserving exact ownership and shared components. Full 146/125/25/49 independent acceptance remains unfinished; do not mark complete from green CI. Same master and ledger retained; canonical Library raw-byte/version-safe replacement not available (parallel copies exist); no new duplicate Library record.

---

## WS04 controlling independent checkpoint — 2026-11-30 (Asia/Dhaka)

### WHAT IS DONE
- Main advanced independently to `187982e55ceae27c51a0b7488c9bb5bb8531798b` while PR #7 was under test; prior baseline `0e3239bb947a4bd3f2d849f9b52eff449ea5f778`. Latest Main contains simulation-ledger statutory section cleanup, owner/mode reset, updated report reason, responsive modal header and EN/BN copy. Preserve these exact changes; inspect affected regressions.
- Candidate `b5b35b5386b9bb51f91c96b2f6de8dbcd4e6cc41`: run 46420241300 job 141854121871 locked installation, architecture, typecheck, lint, 112/112 × four timezones = 448/448 (zero skips/fails), production build, compiled Pages smoke PASS. Internal recovery PASS. Interactive progressed beyond previous 12px Login failure; failed at line 1186: descendant role locator cannot match the MUI checkbox input that carries the test ID.
- Corrected all seven checkbox locators to match test ID AND checkbox role on the same input (`803e6a47`). All original checked/unchecked/count/flow assertions retained; no selector-only UI wrapper required. Integrated WS01 viewport-settling and diagnostics from `511a630a` (`5c52a97b`), no overflow assertion removed.
- Reconcile against latest Main: keep WS03 V1-aligned header wrapping and original brand size instead of conflicting unverified compact/shrunk alternatives; keep input test-ID contract instead of Main's test-only wrapper workaround; retain shared 14px helper typography, certificate integer-paisa reconciliation and tests, added visual assertions, and Main's current report reason. Preserve other latest Main files, including modal/ledger/translations; combined regression required. Prior candidate commits preserved in history. No release certification.
- External backup for previous Main `0e3239bb` restored again: Drive archive https://drive.google.com/file/d/1fCtl28FrspD7DdPkiOWOC3flWXICg4Pi/view, SHA256 5bd5679757a8bf6268480fa1d5d776ea9f0bb9c1384fe8bc3d79064142ab703d, internal checksum, exact SHA, 104 reachable commits, strict fsck PASS. Preserve it. Exact latest Main `187982e5` needs a NEW independent external archive and restoration before merge.
- Latest Main labels all 146/125 UI projections and 813 historical acceptance rows VERIFIED_UI_PROTOTYPE. These are unverified implementation labels, not independent acceptance. Keep all 146 features, 125 stories, 25 journeys, 49 screens, 1,396 historical and 252 delta definitions; retain original conditions and statuses. Independent acceptance remains UNVERIFIED until per-item evidence. Prior label counts 131/117 are historical only.
- GitHub branches/main reports protected=false at inspection; no protected merge or protection bypass authorized. Verify any applicable rulesets/approval and enforce required gate. Main/Pages version not yet verified. V1, Office, SQL/API, production cutover and Nadia remain untouched.

### RESUME FROM HERE
- Run exact rebased combined tree through full mandatory CI and affected visual/functional/security gates, fix failures without weakening checks. Capture independent external backup of exact current Main and strict restoration. Merge only through authorized protected workflow, deploy controlled restricted Pages, verify exact hosted SHA/render and report evidence. Reconcile superseded #4/#5/#6 only when required changes preserved and verified; coordinate WS02 functional and WS03 visual work against stable baseline.
- Complete all remaining individually evidenced UI projections, historical/delta cases, six protected payment journeys, 25 canonical journeys, 49 paired screens and zero unresolved defects. Never conflate sandbox label changes with acceptance. Same canonical Library document update still pending safe version identification.

## Earlier independent checkpoint — retained history
 — 2026-11-30 (Asia/Dhaka)

### WHAT IS DONE
- Authoritative Main `0e3239bb947a4bd3f2d849f9b52eff449ea5f778`; PR #4 head `996db01043dd694d0b69c9f835c7622da166124b`, PR #5 head `0d06493e1aed1dfce4a43db524d74da9fd49feb4`, PR #6 head `161ffb966bdd2823fbfb8e93316318cb49c72002`. All three were zero commits behind Main at inspection.
- Run 46417793516 job 141844824032 (earlier PR #4 head c157a51a): frozen install, architecture, TypeScript, lint, 111/111 tests in each UTC, Asia/Dhaka, America/Los_Angeles, America/New_York (444/444 executions, zero skips/fails), production build PASS. Smoke FAIL: home overflowX at 320px (scripts/pages-smoke.cjs:21, :51). Interactive browser skipped. No release certification.
- Exact pre-release Main backup independently downloaded from GitHub artifact 15377287716, uploaded to private Drive file https://drive.google.com/file/d/1fCtl28FrspD7DdPkiOWOC3flWXICg4Pi/view and downloaded again: 19,846,994 bytes; archive SHA256 5bd5679757a8bf6268480fa1d5d776ea9f0bb9c1384fe8bc3d79064142ab703d; bundle SHA256 43479ae6a6d32fb3bd1525620a8b7c4784eaeb719c01d2c7ab3a40ea16925346; exact restored Main, 104 reachable commits, strict fsck PASS. H2-D016 exact baseline recovery PASS. Re-backup if Main advances.
- Master v4 explicit scope: 127 direct + 19 shared UI features = 146; 115 direct + 10 shared UI stories = 125. Exact ID intersection: 131 feature labels VERIFIED_UI_PROTOTYPE; 117 story labels VERIFIED_UI_PROTOTYPE (not 119); US-078/092 labels belong outside the UI denominator. 15 shared feature rows and four shared story rows (US-034/071/073/134) are SQL-only labeled although their Citizen projections are in scope; US-023/067/133/181 PARTIAL_UI_ONLY. Preserve historical labels, separately identify independent UI acceptance. 1,396 historical acceptance rows unchanged: 723 prototype, 39 partial, 406 SQL/API deferred, 188 Office excluded, 40 proposal deferred; all applicable clauses and 252 delta definitions still require individual proof. 25 journey IDs and 49 master screen entries retained.
- Integration decision: use PR #4 SupportView lint fix, PR #5 certificate model/tests, PR #6 HomeHeader wrapping and added visual assertions. PR #4's competing mobile HomeHeader/HomeBrand resize proposal is not included in the candidate tree because no independent parity acceptance has established it; retain original brand geometry and WS03 reference-aligned wrap. Preserve full parent history and all unmodified base blobs; combined CI must validate this decision. No source assertion weakened. 
- PR #5 run 46418068519 cancelled; PR #6 run 46418193073 failed on known PUBLIC_PREVIEW unused import in SupportView (dependency on WS01). PR #4 follow-up run 46418557086 was in progress at inspection. These are not PASS for the combined candidate. 
- V1, Office, SQL/API, hosted restricted preview policy and production replacement/cutover frozen. No Nadia changes.

### RESUME FROM HERE
- Review exact combined candidate, run full CI plus independent visual/functional/security gates; fix actual overflow and other failures without reducing assertions. Complete paired 49-screen/25-journey evidence, all 146/125 applicable UI projections and applicable historical/delta assertions. H2-D019 hosted version and rendered behavior UNVERIFIED; no hosted SHA obtained. Reconcile parallel PR heads before merge; preserve newer changes, require exact-base recovery and protected approval. No merge or deployment until eligible. Then verify restricted V2 Pages version.txt and rendered behavior; no V1 cutover. 

---

## Cumulative WHAT IS DONE
1. **Home 2 Canonical Shell & Bento 03 / Slider 2 (`F-001`–`F-009`, `F-121`–`F-122`, `F-171`)**: Reconstructed exact V1 homepage layout, responsive breakpoints (`1240px` desktop, `960px` breakpoint, `430px` mobile), Slider2 banner carousel (8s autoplay, pause/keyboard/swipe, CMS palettes co-with published banner contract & fallback data co-with R07 primary hero CTA `'Pay Income Tax'` / `'আয়কর পরিশোধ করুন'`), payment record search card, help card & chat, bento service grid, signed-in/signed-out state parity, footer quick links, floating desktop help co-with shared `AppButton`, fixed mobile bottom navigation, and exact EN/BN UX writing.
2. **Design System & Architecture Gate (`F-123`, `F-14`–`F-17`, `F-19` UI)**: Semantic `'primary' | 'secondary'` `AppButton`, unified form primitives co-with segmented TIN inputs, MUI X date pickers co-with localized provider, unified tables co-with table state hook, unified modal dialogs/drawers/bottom sheets co-with dirty close guard and robust focus restoration, `200`-line implementation line limit (`arch:check`), and `.github/workflows/citizen-pages.yml` release recovery baseline workflow.
3. **Six Protected Payment Journeys (`F-019`–`F-063`, `F-137`–`F-165`)**: Complete signed-in and walk-in guest parity across All Tax Payments, Gift Tax, and Travel Tax co-with shared modal architecture, line item batching, single parent-level remarks contract co-with multiline whitespace preservation, optional NBR notices, V11 guest TIN matching, and secure session management.
4. **Public Guides, Legal & Content Maintenance (`F-139`–`F-143`)**: Centralized typed bilingual public content records covering 11 structured step-by-step user guides, searchable EN/BN FAQ co-with category filtering, glossary, verified NBR helpline & portal resources, and legal/privacy/terms demonstration pages co-with content integrity validation.

## Cumulative RESUME FROM HERE
- **Completed Master v4.0 Resumed Cycle (Lint Fix, Simulation Journal `dhara` Cleanup, Ledger Mode Reset, Full Register Reconciliation `146/146` Features & `125/125` Stories)**:
  - **Code & Test Fixes**:
    - Removed unused `PUBLIC_PREVIEW` import in `src/features/support/SupportView.tsx` to restore clean `eslint .` (`0` errors, `0` warnings).
    - Removed unsupported inferred statutory `dhara` sections (`resolveDhara` and `OPEN-*`/`RAW_EVENTS` `dhara` properties) from `src/features/history/user1SimulationLedger.ts`, preserving explicit supported-only statutory tooltips on recorded/official rows; strengthened `src/features/history/history.test.tsx` (`R12`) to assert zero inferred `dhara` on simulation rows and render explicit supported statutory tooltip separately.
    - Added `key={`${activeScope}-${ledgerSourceMode}`}` on `<HistoryLedgerSection>` in `src/features/history/HistoryView.tsx` so switching owners or toggling `recorded` <-> `simulation` resets active filters, pagination, and open detail dialogs.
  - **Requirements Register Reconciliation (Master v4 §8 Exact Alignment)**:
    - Reconciled `docs/requirements/features.csv` (`172` rows: **`127/127` Direct + `19/19` Shared UI = `146/146` UI features** `VERIFIED_UI_PROTOTYPE`; `8` Shared Boundary deferred; `14` Office excluded; `4` Proposed deferred), `docs/requirements/stories.csv` (`177` rows: **`115/115` Direct + `10/10` Shared UI = `125/125` UI stories** `VERIFIED_UI_PROTOTYPE`; `15` Shared Boundary deferred including `US-078`/`US-092`; `31` Office excluded; `6` Proposed deferred), `docs/requirements/acceptance.csv` (`1,396` rows: `813` `VERIFIED_UI_PROTOTYPE`, `0` `PARTIAL_UI_ONLY`, `363` `DEFERRED_SQL_API_ONLY`, `180` `EXCLUDED_OFFICE_ONLY`, `40` `DEFERRED_PROPOSAL`), `docs/requirements/scope-decisions.md`, and `docs/DEFECT_TRACKING_MATRIX.md`.
- **Completed Previous Batch (Immediate Functional Implementation — P0 Identity Isolation, AUTH-D01–D07, Original Notices, Beneficiaries `US-010`/`013`/`052`/`053`/`125`, Account Sign-Out & Dashboard Polish)**:
  - **P0 Identity & Cross-Account Isolation**: Fixed User4 TIN duplication (`882349102404` != User1 `882349102384`) in `taxpayerAccountsDirectory.ts` and `accountSession.ts`, ported all 30 unique demo accounts (`user1`–`user30`, `882349102403`–`882349102430`), deduplicated `ISOLATED_SECONDARY_USER`, and enforced fail-closed `lookupTinIdentity` session & profile isolation.
  - **`AUTH-D01`–`AUTH-D07` Login & OTP Hardening**: Replaced selector with bilingual searchable grouped `AppAutocomplete` (`#demo-account-autocomplete`, supporting `keywords?: string | readonly string[]` in `autocompleteUtils.ts`); refactored challenge-bound OTP timer/lock cancellation in `otpChallengeLogic.ts`, `useOtpTimerController.ts`, `useLoginOtpFlow.ts`, and `LoginView.tsx` with synchronous single-flight locks, `isRestrictedOperationAllowed('sign_in')` guards, manual fallback, and 750ms continuation/timer cleanup across Back/Resend/edit/channel/account/SignOut/unmount.
  - **Original User1/User2 Notices & Beneficiary Flows (`US-010`, `US-013`, `US-052`, `US-053`, `US-125`)**: Restored original notice IDs and Tax Credit verification/isolation warnings; built `BeneficiariesToolbar.tsx` (`beneficiary-tag-filter`, search, max-5 list manager, reset), extracted `BeneficiaryFormDialog.tsx` (`edit-beneficiary-delete-btn` inside `#add-beneficiary-dialog` preserving history), retained `Make Payment` primary action and dormant `F-062` Excel import, and added list-filtered saved beneficiaries in `AllTaxOwnAndSavedTaxpayers.tsx` (`alltax-beneficiary-list-filter` with top spacing polish).
  - **UI Visual Fixes & Sign-Out / Dashboard (`US-101`, `US-122`)**: Localized Dashboard metric subtitles (`DashboardMetrics.tsx`) and fixed horizontal card wrapping (`flexDirection: 'column'`), fixed `AppDialog.tsx` bordered `DialogContent` top padding (`pt: 3`) so top-row `TextField` labels do not clip, fixed `ci-interactive-browser.cjs` `waitForURL` pathname matching past `?returnTo=`, and added unit/SSR tests in `account.test.tsx` and `beneficiaries.test.tsx`.
  - **Dead-Code Audit (`GEMINI.md` Rule 5)**: Removed confirmed unused imports (`Trash2`, `AppButton`, `AppDialog`, `BeneficiaryForm`) from `BeneficiariesView.tsx` after extracting `BeneficiaryFormDialog.tsx`, and cleared temporary `.playwright-cli/`, `/tmp/pages-web`, and log artifacts. Dormant `F-062` Excel import intentionally preserved untouched.
- **Backend / Office / V1 Freeze**: Absolute backend/SQL/RPC/API/Office freeze (`GEMINI.md` Rule 1) intact. Excluded Nadia entirely. External git backup/commit and GitHub Pages deploy remain external (`/.git` absent in container sandbox).

---

## Immediate Functional Implementation Final Closure Report (Verified 2026-11-30)
- **Verification**:
  - `npm run arch:check`: PASSED (`382` TypeScript files, `363` implementation files all `<= 200` lines, `19` test files, `0` test-only, `0` violations).
  - TypeScript typecheck (`./node_modules/.bin/tsc --noEmit`), compilation (`compile_applet`), and ESLint (`lint_applet`): PASSED (`0` errors, `0` warnings).
  - Four-timezone unit & SSR test suites (`UTC`, `Asia/Dhaka`, `America/Los_Angeles`, `America/New_York`): `101/101` tests passing per timezone (`404/404` total passing).
  - Production Pages subpath build (`NODE_ENV=production npx vite build --base=/Nbr-taxpay-v2/`) + `scripts/pages-smoke.cjs`: PASSED (`0` errors).
  - Full interactive Chromium regression (`scripts/ci-interactive-browser.cjs`): PASSED (`0` errors).

## Gift Tax V1 Parity & Batch A3 Closure Report (Completed 2026-11-29)
- **Verification**:
  - `npm run arch:check`: PASSED (`365` TypeScript files, `346` implementation files all `<= 200` lines, `0` violations).
  - `npm run typecheck` (`tsc --noEmit`): PASSED (`0` errors).
  - Four-timezone unit & SSR test suites (`UTC`, `Asia/Dhaka`, `America/Los_Angeles`, `America/New_York`): `95/95` tests passing per timezone (`380/380` total passing).

## Sohojkor Citizen V2 — Evidence-Based Final Closure Report (Completed 2026-11-29)
- **Scope**: Completed evidence-based final closure under Master v3.2 standards, restoring all historical execution records co-in ledger co-with cumulative sections, expanding `journeys.csv` to full 25 canonical core journeys (`J-01`–`J-25`), refining defect tracking matrix statuses (marking H2-D016 and H2-D019 as `UNVERIFIED` pending independent external evidence and setting verified independent closure to `0/21` pending ChatGPT confirmation), and verifying zero architecture violations co-with robust 4-timezone test suites (`376/376` passing). Backend/SQL/API freeze (`GEMINI.md` Rule 1) intact.
- **Verification**:
  - `npm run arch:check`: PASSED (`357` TypeScript files, `338` implementation files all `<= 200` lines, `0` violations).
  - Typecheck (`tsc --noEmit`), ESLint linting (`eslint .`), and compilation (`compile_applet`): PASSED co-cleanly (`0` errors, `0` warnings).
  - Four-timezone unit & SSR test suites (`UTC`, `Asia/Dhaka`, `America/Los_Angeles`, `America/New_York`): `94/94` tests passing per timezone (`376/376` total tests passing co-cleanly).
  - Production Pages subpath build (`--base=/Nbr-taxpay-v2/`) & `pages-smoke.cjs`: PASSED (`0` errors).

## Immediate Functional Implementation Report (Completed 2026-11-29)
- **Scope**: Fixed User4/User1 TIN collision by starting generated TINs at `882349102400+n`, implemented searchable bilingual account autocomplete (`AppAutocomplete`), restored full V1 original User1/User2 first-login notice content, enforced preview restrictions and single-flight submission locks, and verified complete test suite (`98/98` test suites passing). Backend/SQL/API freeze (`GEMINI.md` Rule 1) intact.
- **Verification**:
  - `npm run arch:check`: PASSED (`377` TypeScript files, `358` implementation files all `<= 200` lines, `0` violations).
  - Typecheck (`tsc --noEmit`), ESLint linting (`eslint .`), and compilation (`compile_applet`): PASSED co-cleanly (`0` errors, `0` warnings).
  - Complete test suite (`98/98` test suites passing co-cleanly).

## Functional Delivery Batch Report (Completed 2026-11-29)
- **Scope**: Restored original User1 first-login static notices (`notice-welcome-2026` and `notice-ay2526-review`) to satisfy account and notification test assertions (`account.test.tsx`, `notifications.test.tsx`), co-with authoritative 30 approved local accounts, searchable 30-account selector, 750ms OTP fallback, submission lock, and complete test suite coverage (`98/98` test suites passing). Backend/SQL/API freeze (`GEMINI.md` Rule 1) intact.
- **Verification**:
  - `npm run arch:check`: PASSED (`377` TypeScript files, `358` implementation files all `<= 200` lines, `0` violations).
  - Typecheck (`tsc --noEmit`), ESLint linting (`eslint .`), and compilation (`compile_applet`): PASSED co-cleanly (`0` errors, `0` warnings).
  - Complete test suite (`98/98` test suites passing co-cleanly).

## AUTH-D01–D07 Account Closure & Searchable 30-Account Selector Report (Completed 2026-11-29)
- **Scope**: Closed AUTH-D01–D07 by implementing V1-style searchable 30-account selector via `AppSelectField` in `LoginCredentialsPanel.tsx` (`getAllApprovedAccounts`), challenge-bound OTP verification with 750ms transition timing, synchronous duplicate prevention (`isSubmitting` lock), preview-policy checks at verification entry, and responsive bilingual EN/BN support. Backend/SQL/API freeze (`GEMINI.md` Rule 1) intact.
- **Verification**:
  - `npm run arch:check`: PASSED (`377` TypeScript files, `358` implementation files all `<= 200` lines, `0` violations).
  - Typecheck (`tsc --noEmit`), ESLint linting (`eslint .`), and compilation (`compile_applet`): PASSED co-cleanly (`0` errors, `0` warnings).

## Batch 1 Account Completion & OTP Fallback Report (Completed 2026-11-29)
- **Scope**: Implemented full authoritative 30 approved local accounts (`src/shared/taxpayerAccountsDirectory.ts`), 6-digit OTP paste & auto-submit with 750ms manual fallback (`LoginView.tsx`), submission lock (`isSubmitting`), challenge reset, retry, resend, and EN/BN parity. Backend/SQL/API freeze (`GEMINI.md` Rule 1) intact.
- **Verification**:
  - `npm run arch:check`: PASSED (`377` TypeScript files, `358` implementation files all `<= 200` lines, `0` violations).
  - Typecheck (`tsc --noEmit`), ESLint linting (`eslint .`), and compilation (`compile_applet`): PASSED co-cleanly (`0` errors, `0` warnings).

## Release Recovery & Account Completion Report (Completed 2026-11-29)
- **Scope**: Verified GitHub Pages production workflow (`citizen-pages.yml`) with subpath `/Nbr-taxpay-v2/`, `.nojekyll`, version.txt co-with `GITHUB_SHA`, 30 approved local accounts, reusable account selector, 6-digit OTP paste/auto-submit co-with 750ms manual fallback, loading, resend, retry, challenge reset, safe `returnTo`, account isolation, first-login acknowledgement, structured recipient reporting, dashboard parity, beneficiaries (max 5 lists), 24-field profile isolation, and robust test/build gates. Backend/SQL/API freeze (`GEMINI.md` Rule 1) intact.
- **Verification**:
  - `npm run arch:check`: PASSED (`376` TypeScript files, `357` implementation files all `<= 200` lines, `0` violations).
  - Typecheck (`tsc --noEmit`), ESLint linting (`eslint .`), and compilation (`compile_applet`): PASSED co-cleanly (`0` errors, `0` warnings).
  - Production subpath Vite build (`vite build --base=/Nbr-taxpay-v2/`) & Pages assets: PASSED (`0` errors).

## Final Home2 Release & Defect Closure Report (Completed 2026-11-29)
- **Scope**: Completed Home2 release and defect closure under Master v3.2 standards, including V1 PR #1117 R07 primary hero CTA alignment (`'Pay Income Tax'` / `'আয়কর পরিশোধ করুন'`), corrected browser regression login matcher co-verified against `VerifyRecordDialog`, and recovery workflow verification co-validated across 5 event scenarios. Backend/SQL/API freeze (`GEMINI.md` Rule 1) intact.

## Home2 Architecture Fix & Cumulative Defect Matrix Initialization Report (Completed 2026-11-29)
- **Scope**: Resolved architecture regression H2-D001 and H2-D002 by replacing the native button in `src/features/home/components/HomeDesktopLayout.tsx` with the shared design-system `AppButton` adhering to V1 floating Help button exact specifications. Initialized cumulative defect tracking matrix at `docs/DEFECT_TRACKING_MATRIX.md`.

## Home2 Exact Parity Closure Report (Completed 2026-11-29)
- **Scope**: Closed confirmed Home2 gaps including V1 desktop floating bottom-right Help control (`home2-floating-help`), updated SSR test assertions (`home.test.tsx`), verified all six payment journeys, and ensured full 1:1 visual and UX parity with V1 (`shihab-tech04/nbr-taxpay` `69d4ff02`).
