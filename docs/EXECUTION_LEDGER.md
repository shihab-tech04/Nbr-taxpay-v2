# Execution Ledger & Cumulative Progress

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
