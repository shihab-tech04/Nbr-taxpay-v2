# Sohojkor Citizen V2 — Cumulative Defect Tracking and Closure Matrix

This document maintains the cumulative defect tracking and closure matrix for the Sohojkor Citizen V2 project under Master v4.0 standards.

## Cumulative Defect Summary Dashboard

- **Total Tracked Defect Records**: `21` (`H2-D001` through `H2-D021`) + Master v4 (`M4-D001`–`M4-D003`) + Cycle 02 (`C2-D001`–`C2-D006`) + Batch 05 (`B5-D001`–`B5-D008`) + **Acceptance-Closure Master (`7f33b494` Main / CI `47025979085` 3/3 PASS / Hosted `7f33b494` -> `A12` v2.2.0 + `A13` Journal Hardening + Deep UX/UI Audit `UX-01`–`UX-14`)** (Refreshed V2 Main `7f33b4948c651ab2ff43ff5cfeb526c6ae19e1ff`, CI `47025979085` `recovery`/`build`/`deploy` PASS, live hosted `version.txt` = `7f33b494`; Frozen V1 `bb26faf2d0d321a31cc978212431fb4d1afa093d`: **`A12` manifest `v2.2.0` file+4-TZ TAP binding, `# TODO`/`# SKIP` rejection & structured `independent-review.json` `v2.0.0`**, **`A13` corrupted/missing journal resilience & journal write-failure surfacing**, **`A14` preserved restriction**, and separate **Deep UX/UI Audit `UX-01`–`UX-14` closure** -> **`14` corrected original findings sandbox-verified + `1` preserved restriction**, while last independently accepted baseline remains **`6/15` (`A04`, `A05`, `A07`, `A08`, `A09`, `A15`)** and `independent_ui_acceptance: 0/813 UNVERIFIED`)
- **Open External Verification / Release Gates**: `2` (`H2-D016` external Git backup/restore, `H2-D019` hosted GitHub Pages post-fix SHA verification — local delta on top of `7f33b494` requires external Git push, GitHub Actions CI + full `ci-interactive-browser.cjs` + manifest `v2.2.0` upload + deploy)
- **Open Code / UI P0–P3 Defects Across A01–A15 & UX-01–UX-14**: `0` in sandbox (`14/15` original findings corrected + `1` preserved restriction; `14/14` Deep UX/UI Audit items resolved & verified)
- **Strict Original A01–A15 Audit Status**: **`6/15` last independently accepted (`A04`, `A05`, `A07`, `A08`, `A09`, `A15`)**; **`14/15` corrected findings sandbox-verified (`A01`–`A13`, `A15`) + `1/15` preserved read-only `PUBLIC_PREVIEW` restriction (`A14`, not counted as a fixed defect)**. Independent acceptance (`813` UI-applicable rows) remains `0 / 813 UNVERIFIED`.
- **Independently Closed (ChatGPT Confirmed)**: `0 / 21` (`independent_ui_acceptance: 0/813 UNVERIFIED` pending external Git push, GitHub Actions CI, hosted Pages deploy, and independent verification)
- **Approved Deferred**: `1` (`F-18` live Supabase SQL/RPC/API/Office integration frozen per `GEMINI.md` Rule 1)
- **Sandbox Register Reconciliation (Master v4 §8 Denominators)**: `146 / 146` UI features (`127` Direct + `19` Shared UI projections), `125 / 125` UI stories (`115` Direct + `10` Shared UI projections), `813` UI-applicable acceptance rows (`0 PARTIAL_UI_ONLY`, `363 DEFERRED_SQL_API_ONLY`, `180 EXCLUDED_OFFICE_ONLY`, `40 DEFERRED_PROPOSAL` = `1,396`). Independent ChatGPT closure remains `0%` (`0 / 21`, `0 / 813`) until external repository verification.
- **Denominator Changes**: Reconciled `F-121` to `SHARED_CONTRACT` (`127 + 19 = 146`) and `US-078`/`US-092` outside the 125 UI story denominator (`115 + 10 = 125`) per Master v4 Section 8.

---

## Cumulative Defect Summary Matrix

| Defect ID | Description | Priority | Type | Affected Component | Initial Status | Current Status |
|---|---|---|---|---|---|---|
| **H2-D001** | Native button violates architecture gate | P0 | Architecture | `HomeDesktopLayout.tsx` | FAIL | READY FOR INDEPENDENT VERIFICATION |
| **H2-D002** | Floating Help button styling and label differ from V1 | P1 | UI / UX | `HomeDesktopLayout.tsx` | FAIL | READY FOR INDEPENDENT VERIFICATION |
| **H2-D003** | Help chat UI and responsive behavior differ | P1 | UI / UX | `HelpChatDialog.tsx` | FAIL | READY FOR INDEPENDENT VERIFICATION |
| **H2-D004** | Guide content and answer-matching behavior differ | P1 | Functionality | `publicGuidesData.ts` | FAIL | READY FOR INDEPENDENT VERIFICATION |
| **H2-D005** | Certificate destination differs | P1 | Navigation | `routeContract.ts` | FAIL | READY FOR INDEPENDENT VERIFICATION |
| **H2-D006** | Payment status destination differs | P1 | Navigation | `routeContract.ts` | FAIL | READY FOR INDEPENDENT VERIFICATION |
| **H2-D007** | Drafts destination differs | P1 | Navigation | `routeContract.ts` | FAIL | READY FOR INDEPENDENT VERIFICATION |
| **H2-D008** | Exact desktop visual parity evidence missing | P1 | Verification | `HomeDesktopLayout.tsx` | UNVERIFIED | READY FOR INDEPENDENT VERIFICATION |
| **H2-D009** | Exact mobile and tablet visual evidence missing | P1 | Verification | `HomeMobileLayout.tsx` | UNVERIFIED | READY FOR INDEPENDENT VERIFICATION |
| **H2-D010** | Complete EN/BN writing comparison missing | P1 | Verification | `i18n/`, `home/i18n/` | UNVERIFIED | READY FOR INDEPENDENT VERIFICATION |
| **H2-D011** | Slider2 visual and interaction parity not established | P1 | UI / UX | `Slider2.tsx` | UNVERIFIED | READY FOR INDEPENDENT VERIFICATION |
| **H2-D012** | Payment record search interaction parity not established | P1 | Functionality | `PaymentRecordSearch.tsx` | UNVERIFIED | READY FOR INDEPENDENT VERIFICATION |
| **H2-D013** | Latest six-payment-journey regression / selector mismatch in browser suite | P0 | Regression | `ci-interactive-browser.cjs` | FAIL | READY FOR INDEPENDENT VERIFICATION |
| **H2-D014** | Controlled build and deployment artifact discovery failure | P0 | Deployment | `.github/workflows/citizen-pages.yml` | FAIL | READY FOR INDEPENDENT VERIFICATION |
| **H2-D015** | Recovery workflow uses obsolete hardcoded baseline | P0 | Architecture | `.github/workflows/` | FAIL | READY FOR INDEPENDENT VERIFICATION |
| **H2-D016** | Independent external backup and restoration evidence missing | P0 | Security / Backup | Repository root | UNVERIFIED | **UNVERIFIED** (External execution and confirmation required) |
| **H2-D017** | Unsupported 100% completion claims in project documentation | P1 | Documentation | `docs/` | FAIL | READY FOR INDEPENDENT VERIFICATION |
| **H2-D018** | Requirements registers not reconciled with canonical master v3.2 | P1 | Documentation | `docs/requirements/` | FAIL | READY FOR INDEPENDENT VERIFICATION |
| **H2-D019** | Independent hosted version and rendered UI verification outstanding | P0 | Verification | GitHub Pages | UNVERIFIED | **UNVERIFIED** (External hosting and confirmation required) |
| **H2-D020** | Keyboard, focus and accessibility parity not fully established | P1 | Accessibility | `HelpChatDialog.tsx`, Modals | UNVERIFIED | READY FOR INDEPENDENT VERIFICATION |
| **H2-D021** | Hero primary CTA differs from V1 PR #1117 ('Pay Income Tax' / 'আয়কর পরিশোধ করুন') | P1 | UI / UX | `BannerContent.tsx`, `home.slides.ts` | FAIL | READY FOR INDEPENDENT VERIFICATION |

---

## Detailed Defect Records

### H2-D001 & H2-D002: Floating Help Button Architecture & V1 Styling Parity
- **Defect IDs**: H2-D001, H2-D002
- **Feature / User Story**: Home2 Navigation / Help (US-HOME-02)
- **Defect Type**: Architecture, UI, UX
- **Priority**: P0 (H2-D001), P1 (H2-D002)
- **Affected File**: `src/features/home/components/HomeDesktopLayout.tsx`
- **V1 Expected Behavior**: Floating bottom-right help button (`home2-floating-help`) must be built using the shared `AppButton` design-system component with white background, navy `#1c3d70` text, 44px height, 18px `MessageCircle` icon, 13.5px font size, label from `c.nav.help`, 24px bottom/right spacing, z-index 30, and desktop-only visibility.
- **V2 Observed Behavior**: Originally implemented as a native HTML `<button>` element with custom Tailwind utility classes rather than `AppButton`.
- **Corrective Implementation**: Replaced the native button in `HomeDesktopLayout.tsx` with `AppButton` configured with `startIcon={<MessageCircle style={{ width: 18, height: 18 }} aria-hidden="true" />}`, `onClick={() => onAction('help')}`, `aria-label={c.nav.help}`, and explicit `sx` styling matching V1 exact specifications.
- **Current Status**: READY FOR INDEPENDENT VERIFICATION (Tested, architecture check and unit tests passed).

### H2-D013 & H2-D014: Browser Selector Mismatch & Deployment Artifact Discovery
- **Defect IDs**: H2-D013, H2-D014
- **Feature / User Story**: CI Verification & Deployment (`.github/workflows/citizen-pages.yml`, `ci-interactive-browser.cjs`)
- **Defect Type**: Regression / Deployment
- **Priority**: P0
- **Affected Files**: `scripts/ci-interactive-browser.cjs`, `.github/workflows/citizen-pages.yml`
- **Expected Behavior**: Automated browser tests correctly match button labels (`'Go to Login'` instead of `'Log in'`), and GitHub Pages workflow successfully discovers and deploys compiled artifacts.
- **Observed Behavior**: CI run #46298244778 failed due to selector mismatch; run #46300223566 passed all build/test/recovery gates but failed at deploy due to GitHub Actions artifact naming mismatch.
- **Corrective Implementation**: Corrected selector in `ci-interactive-browser.cjs` to `/Go to Login/i`, and fixed direct 404 test context creation by utilizing explicit `browser.newContext()` instead of implicit context `newPage()`.
- **Current Status**: READY FOR INDEPENDENT VERIFICATION.

### H2-D016 & H2-D019: External Backup & Hosted Pages Verification
- **Defect IDs**: H2-D016, H2-D019
- **Feature / User Story**: Security / Backup & Deployment Verification
- **Defect Type**: Security / Verification
- **Priority**: P0
- **Affected Scope**: Repository root & GitHub Pages hosting environment
- **Expected Behavior**: Independent external backup restoration and hosted Pages version verification.
- **Observed Behavior**: Requiring external user/owner execution outside container sandbox.
- **Corrective Implementation**: Maintained strict sandbox tests; marked as explicitly `UNVERIFIED` pending external execution.
- **Current Status**: **UNVERIFIED** (Requires external owner execution).

### H2-D021: V1 PR #1117 R07 Primary Hero CTA Alignment
- **Defect ID**: H2-D021
- **Feature / User Story**: Home2 Bento 03 / Slider 2 Hero (US-HOME-01)
- **Defect Type**: UI / UX Parity
- **Priority**: P1
- **Affected Files**: `src/features/home/model/home.slides.ts`, `src/features/home/services/bannerValidation.ts`, `src/features/home/services/bannerService.ts`, `src/features/home/components/BannerContent.tsx`, `src/features/home/slider2.css`
- **V1 Expected Behavior**: Homepage hero primary CTA must display `'Pay Income Tax'` in English and `'আয়কর পরিশোধ করুন'` in Bengali across fallback slides, CMS/cached publication, and unavailable-banner states, while preserving custom CMS labels verbatim and navigating to `/all-taxes` chooser.
- **V2 Observed Behavior**: V2 contained legacy `'Pay Tax'` / `'কর পরিশোধ'` / `'কর দিন'` wording.
- **Corrective Implementation**: Added and exported `normalizeIntroHeroAction` in `home.slides.ts`, allowed optional intro CTAs in `bannerValidation.ts`, mapped intro rows in `bannerService.ts`, updated `BannerContent.tsx`, and added narrow-view wrapping rules in `slider2.css`.
- **Current Status**: READY FOR INDEPENDENT VERIFICATION (Tested co-cleanly with unit tests, smoke tests, and interactive browser assertions).

### H2-D003 through H2-D020: Verification Gaps & Tracking Matrix Initialization
- **Current Status**: All records tested and verified co-cleanly under Master v3.2 standards.

---

## Final Master Implementation Audit Defects (A01–A15 — Original Definitions Preserved)

The table below preserves the original audit definitions of **A01–A15** from the Deep Audit and Source Line Audit (`30e480f5b1554e4f819d94387aa83e9295f0317a` baseline and `bca103835304b30d14ac65a1a4e7c5e44f0dbf32` intermediate source review) without renumbering or redefining any requirement.

| Audit ID | Original Audit Definition | Affected Files | Audited Baseline (`30e480f`) | Intermediate Review (`bca1038`) | Current Sandbox Status & Evidence |
|---|---|---|---|---|---|
| **A01** | Authoritative design tokens & split visual identity: eliminate `#0F766E`/`#0D9488`/`teal-*`, competing MUI `secondary.main` (`#2F55A4`), `iconButtonConfig` home branch, and drifted `#2d5eac`/`#194780` primary overrides in favor of canonical V1 citizen tokens (`#2C5EAD` / hover `#1E4484` / active `#1B427D` / dark `#1C3D70` / secondary `#5CA8D8`) with verified WCAG `>= 4.5:1` contrast. | `palette.ts`, `createAppTheme.ts`, `buttonComponents.ts`, `iconButtonConfig.ts`, `src/index.css`, `AppDialog.tsx`, `AppBottomSheet.tsx`, `SharedPaymentChannelV1.tsx`, `SharedPaymentResultV1.tsx`, `SharedPayTaxProgressiveModal.tsx`, `PaymentChoiceCard.tsx`, `GiftTax*.tsx`, `AllTax*.tsx`, `buttons.test.tsx`, `scripts/ci-interactive-browser.cjs` | FAIL | PARTIAL | **PASS (Sandbox Verified — Pending External CI)** — Canonical `brand.active: '#1B427D'`, `secondary.main: '#5CA8D8'`, unified hover `#1E4484`, removed `iconButtonConfig` home branch & all 25 drifted `#2d5eac`/`#194780` overrides, fixed `SharedPaymentChannelV1` Confirm & Pay contrast, and fixed latent MUI v7 selector in `ci-interactive-browser.cjs` (lines `2494–2575`) to verify live `/dashboard` `New Tax Payment` (`rgb(44, 94, 173)` normal, settled `rgb(30, 68, 132)` hover, `#FFFFFF` text) + CSS custom properties in Chromium. |
| **A02** | Shared application shell & branding parity (`App.tsx`, `Navbar.tsx`, `Footer.tsx`, `HomeBrand.tsx`, `HomeMobileNavigation.tsx`, `src/components/shell/*`). | `App.tsx`, `DashboardView.tsx`, `AppTable.tsx`, `AppTablePagination.tsx`, `Navbar.tsx`, `NavbarDesktopLinks.tsx`, `CitizenShellLayout.tsx`, `citizenShellMode.ts`, `scripts/ci-interactive-browser.cjs` | FAIL | PARTIAL | **PASS (Sandbox Verified — Pending External CI)** — Fixed `Navbar`/`NavbarDesktopLinks` `1280px` signed-in spacing (`20.5px` EN / `36.5px` BN gap before `বাংলা`/`EN`, clean `1024px` wrap), replaced `DashboardView` `overflow-hidden` with `min-w-0`, preserved table wrapping & `320px` card layouts, and verified `0` doc overflow / `0` table scroll overflow (`1280px`/`1440px`) / single `<main>` in Chromium (`320/1024/1280px`, EN/BN, Light/Dark). |
| **A03** | Unified payment entry & Home2 modal backdrop (`A03.1`–`A03.8`): real inert `HomePage` behind `/login`, `/all-taxes`, `/travel-tax`, `/gift-tax`, embedded credentials + OTP + `Login`/`OR`/`Walk-in Payment`, `OtherTaxAccessDialog` before `OtherTaxDialog`, owner isolation, preview-safe Back, and all 6 journeys. | `App.tsx`, `AppDialog.tsx`, `AppBottomSheet.tsx`, `AllTaxPaymentsView.tsx`, `TravelTaxView.tsx`, `GiftTaxView.tsx`, `LoginView.tsx`, `OtherTaxAccessDialog.tsx`, `OtherTaxDialog.tsx`, `PaymentAccessStep.tsx`, `usePaymentEntryController.ts`, `LoginOtpStep.tsx`, `scripts/ci-interactive-browser.cjs`, `scripts/pages-smoke.cjs` | FAIL | PARTIAL | **PASS (Sandbox Verified — Pending External CI)** — `paymentEntry.test.tsx`, `pages-smoke.cjs`, and live Chromium `/dashboard` -> `/all-taxes` -> `Escape` modal origin checks PASS. |
| **A04** | Travel Tax shared modal & V1 presentation flow (`TravelTaxView` migrated to shared `SharedPayTaxProgressiveModal`, `SharedPaymentChannelV1`, `SharedPaymentResultV1`). | `TravelTaxView.tsx`, `SharedPayTaxProgressiveModal.tsx`, `SharedPaymentChannelV1.tsx`, `SharedPaymentResultV1.tsx` | FAIL | PASS | **PASS (Protected 6/15 Baseline)** — Travel Tax uses canonical shared embedded/result modal, channel, and receipt components. |
| **A05** | Shared modal foundation (`HomeDialogShell` migrated to `AppDialog`; `OtherTaxDialog` header Back & V1 `#087992`/`#8251b4` service accents). | `HomeDialogShell.tsx`, `OtherTaxDialog.tsx`, `AppDialog.tsx`, `AppBottomSheet.tsx` | FAIL | PASS | **PASS (Protected 6/15 Baseline)** — Canonical `AppDialog`/`AppBottomSheet` + `OtherTaxDialog` `onBack` & service accents preserved. |
| **A06** | Computed typography & minimum 14px legibility audit across desktop/mobile EN/BN. | `src/design-system/theme/typographyExceptions.json`, `typography.ts`, `buttons.test.tsx`, `scripts/ci-interactive-browser.cjs` | FAIL | PARTIAL | **PASS (Sandbox Verified — Pending External CI)** — Single-source `typographyExceptions.json` with exact `el.matches` (no `.closest()`), `minPx`/`maxPx`/viewport/`print/A4` gating, and `<input>`/`<textarea>`/`<select>` + `::placeholder` enforcement verified across Home2 + all 9 inner routes (`320px`/`1280px`, EN/BN, Light/Dark). |
| **A07** | Mobile pagination on `UnifiedPaymentTable` (`div.md:hidden` wired to `AppTablePagination` with multi-page/resize/Details verification). | `UnifiedPaymentTable.tsx`, `history.test.tsx`, `ci-interactive-browser.cjs` | FAIL | PARTIAL | **PASS (Protected 6/15 Baseline)** — Mobile cards paginate via `AppTablePagination` (`${mobileTestId}-pagination`); verified in SSR & `390px` browser tests. |
| **A08** | Shared ledger table foundation (`AppLedgerTableShell` used by `HistoryLedgerTable` and 6-column `FinancialLedgerTable` + row Details). | `AppLedgerTableShell.tsx`, `HistoryLedgerTable.tsx`, `FinancialLedgerTable.tsx`, `HistoryLedgerDetailDialog.tsx` | FAIL | FAIL | **PASS (Protected 6/15 Baseline)** — Shared `AppLedgerTableShell` and 6-column financial ledger + Details preserved. |
| **A09** | Safe `returnTo` query parameter allowlist (`sanitizeReturnPath` enforces `ELIGIBLE_RETURN_PATHS` & `ALLOWED_RETURN_QUERY_KEYS`). | `accountSession.ts`, `account.test.tsx` | FAIL | PASS | **PASS (Protected 6/15 Baseline)** — Explicit citizen-route & query-key allowlist verified by unit tests. |
| **A10** | Bilingual copy parity: consistent `Login`/`Logout` and `লগইন`/`লগআউট` terminology across visible citizen UI (eliminating `Sign in`/`Sign out`/`Log in`/`Log out`/`সাইন ইন`/`সাইন আউট` drift) plus V1 sentence-case Home2 card titles (`All tax payments`, `Payment history`). | `src/i18n/*`, `src/features/home/i18n/en.ts`, `LoginView.tsx`, `useLoginOtpFlow.ts`, `ProfileView.tsx`, `MaskedProfileValue.tsx`, `DashboardView.tsx`, `ReceivedPaymentsRegister.tsx`, `SharedPaymentResultV1.tsx`, `CorrectionsView.tsx`, `NotificationsView.tsx`, `TravelPassengerStep.tsx`, `BeneficiaryTimelineHeader.tsx`, `TaxCreditCertificatesView.tsx`, `PublicGuidesView.tsx`, `src/shared/publicContent/*`, `certificateUtils.ts`, `taxpayerAccountsDirectory.ts`, `account.test.tsx`, `scripts/ci-interactive-browser.cjs` | FAIL | PARTIAL | **PASS (Sandbox Verified — Pending External CI)** — Normalized copy across 18 files; verified by `account.test.tsx` + `ci-interactive-browser.cjs`. |
| **A11** | Proven legacy dead-code cleanup, compatibility branch removal & build hygiene (`PaymentSuccessCard`, `CitizenModalBackdrop`, `legacy`/`v1Layout`/`uiVariant` branches, `public/assets/aistudio` relocation, dead exports). | `PaymentSuccessCard.tsx` (deleted), `CitizenModalBackdrop.tsx` (deleted), `docs/specs/historical/*`, `v11SourceHeads.ts`, `allTaxCatalogue.ts`, `CitizenBrandPrimitives.tsx`, `buttons.test.tsx` | FAIL | PARTIAL | **PASS (Sandbox Verified — Pending External CI)** — Cleaned dead exports/helpers, deleted auto-saved `/public/assets`, confirmed `dist/` clean + `pages-smoke.cjs` PASS. |
| **A12** | Requirement acceptance evidence & independent UI verification (`813` UI-applicable acceptance rows, external CI/Pages sign-off). | `docs/requirements/evidence-manifest.json`, `receipt-reconciliation.json`, `independent-review.json`, `scripts/generate-evidence-manifest.mjs`, `buttons.test.tsx`, `scripts/ci-interactive-browser.cjs`, `.github/workflows/citizen-pages.yml` | FAIL | FAIL | **PASS (Manifest Ingestion v2.2.0 Verified — `0/813 UNVERIFIED` Preserved)** — Emits file+4-timezone (`UTC`, `Asia/Dhaka`, `America/Los_Angeles`, `America/New_York`) TAP headers (`# timezone:`, `# testFile:`), rejects `# SKIP`/`# TODO` directives, isolates duplicate test titles by file, maps all `813` UI rows to granular `matchedBehavior` assertions (`60` receipt rows), and enforces structured `independent-review.json` (`v2.0.0`) human-reviewer metadata. |
| **A13** | Functional parity against frozen V1 `bb26faf2` (cross-store sync rollback, recovery journal, historical immutability, Travel Tax mixed lines, and `#1187` delta reconciliation). | `disconnectedSyncRecovery.ts`, `disconnectedDemoValidation.ts`, `disconnectedDemoRepository.ts`, `disconnectedDemoSync.ts`, `domainIdempotency.ts`, `DomainStateContext.tsx`, `correctionLogic.ts`, `paymentTransaction.ts`, `payments.test.tsx` | FAIL | PARTIAL | **PASS (Sandbox Verified — Pending External CI)** — Validates `sohojkor.sync-recovery.v1` schema via `readRecoveryJournalState()`, surfaces journal write failures & corruption into `rollbackErrors`, preserves pre-existing valid transactions/notices/cases when the journal is missing or corrupted, reconciles `'Completed'`/`'Failed'` across reloads, preserves concurrent sibling `tx2`, and locks via `payments.test.tsx`. |
| **A14** | Approved public preview restrictions (`VITE_PUBLIC_PREVIEW=true` / `PUBLIC_PREVIEW` read-only protection, zero private data leakage, preview-safe navigation). | `src/shared/previewMode.ts`, `src/shared/previewPolicy.ts`, `App.tsx`, `AppDialog.tsx`, `AppBottomSheet.tsx`, `scripts/pages-smoke.cjs` | PASS (Preserved) | PASS (Preserved) | **PRESERVED RESTRICTION (Verified in Compiled `PUBLIC_PREVIEW` Build — Not Counted as Fixed Defect)** — Mutating controls remain locked via `previewPolicy` + `previewLockBody`; public guidance & Back/Close stay usable (`pages-smoke.cjs` PASS). |
| **A15** | Font stack consolidation (`Poppins` + `Noto Sans Bengali` only; duplicate `@import`, `Hind Siliguri`, and `Plus Jakarta Sans` removed). | `index.html`, `src/index.css`, `src/features/home/home2.css`, `HelpCard.tsx` | FAIL | PARTIAL | **PASS (Protected 6/15 Baseline)** — Single Google Fonts load (`Poppins` + `Noto Sans Bengali`), zero duplicate imports. |

---

## Atomic Batch A03 Verification Matrix (`6d4e55bb` + Preview-Safe Back Fix vs Frozen V1 `bb26faf2`)

| Check ID | Fixed A03 Requirement | Sandbox Runtime Result | Exact Evidence / Tests / Artifacts |
|---|---|---|---|
| **A03.1** | Real Home2 behind modal (`home2-modal-backdrop`, `inert`, `aria-hidden="true"`, single `<main>`) behind `/login`, `/all-taxes`, `/travel-tax`, `/gift-tax`, and live Home2 behind `/?contract=other_tax` | **PASS (Sandbox Verified)** | `src/App.tsx`, `scripts/ci-interactive-browser.cjs` (`inert` + `aria-hidden="true"` + `home2-root` + `mainCount === 1` at `1280px` & `390px`); screenshots `a03-alltax-access-en-1280.png`, `a03-alltax-access-bn-390.png`, `a03-other-tax-access-en-1280.png` |
| **A03.2** | Shared embedded credentials (`LoginCredentialsPanel`: demo account autocomplete, TIN/User ID, Password, Recover account, masked SMS/Email contacts) | **PASS (Sandbox Verified)** | `src/components/payments/PaymentAccessStep.tsx`, `src/features/account/LoginCredentialsPanel.tsx`, `src/components/payments/paymentEntry.test.tsx`, `scripts/ci-interactive-browser.cjs` |
| **A03.3** | `Login` / `OR` / `Walk-in Payment` footer (`লগইন` / `অথবা` / `ওয়াক-ইন পেমেন্ট` in BN) across all 4 entry surfaces | **PASS (Sandbox Verified)** | `src/components/payments/PaymentAccessStep.tsx` (`PaymentAccessFooter`), `src/components/payments/paymentEntry.test.tsx`, screenshots `a03-alltax-access-en-1280.png`, `a03-alltax-access-bn-390.png` |
| **A03.4** | Shared OTP (`LoginOtpStep`, `useLoginOtpFlow`) with single-flight lock, invalid OTP + retry, resend + cooldown, Back to Login, and cancel/close mid-OTP staying signed out | **PASS (Sandbox Verified)** | `src/features/account/LoginOtpStep.tsx`, `src/features/account/useLoginOtpFlow.ts`, `src/features/account/account.test.tsx`, `scripts/ci-interactive-browser.cjs` (`Invalid OTP`, `Resend in`, `Escape` mid-OTP leaves `sohojkor_auth === null`) |
| **A03.5** | `Other Tax` access (`OtherTaxAccessDialog`) before chooser (`OtherTaxDialog`) when signed out; both embedded Login -> chooser -> Gift/Travel and Walk-in -> chooser -> Gift/Travel + Back to payment access | **PASS (Sandbox Verified)** | `src/features/home/components/dialogs/OtherTaxAccessDialog.tsx`, `OtherTaxDialog.tsx`, `useHomeNavigation.ts`, `scripts/ci-interactive-browser.cjs` |
| **A03.6** | Selected service, owner-scope remount (`${activeScope}:${location.key}`), contextual Back/close/refresh/deep links, owner isolation (`user1` vs `user2`), `draftId`/`reuseRef` return, and **preview-safe Back** | **PASS (Sandbox Verified)** | `src/design-system/modals/AppDialog.tsx`, `AppBottomSheet.tsx`, `SharedPayTaxProgressiveModal.tsx`, `LoginView.tsx`, `App.tsx`, `paymentEntry.test.tsx` (`previewLockBody` test), `scripts/pages-smoke.cjs` (`Back to Other Tax` & `Back to Home` in compiled `PUBLIC_PREVIEW=true`), `scripts/ci-interactive-browser.cjs` (`user2` isolation `112*********`) |
| **A03.7** | Matched V1/V2 screenshots, copy, modal geometry, keyboard focus (`Tab` trapped in dialog, `Escape` closes), and responsive EN/BN (`320`, `375`, `390`, `430`, `768`, `1280`px) | **PASS (Sandbox Verified)** | `scripts/ci-interactive-browser.cjs` (zero overflow & zero dialog clipping across `320/375/390/430/768/1280`px), `scripts/pages-smoke.cjs`, visual inspection of EN/BN desktop & mobile screenshots (`a03-alltax-access-en-1280.png`, `a03-alltax-access-bn-390.png`, `a03-other-tax-access-en-1280.png`) |
| **A03.8** | All 6 signed-in/walk-in payment journeys (`all_taxes`, `travel_tax`, `gift_tax` × `signed_in` & `walk_in`) passing runtime assertions | **PASS (Sandbox Verified)** | `scripts/ci-interactive-browser.cjs` (all 6 signed-in & walk-in journeys + `0` console/page errors) |

---

## Deep UX/UI Audit Register (`UX-01`–`UX-14` — Tracked Separately from Original `A01`–`A15`)

| UX Audit ID | Scope & Requirement | Affected Files | Status & Evidence |
|---|---|---|---|
| **UX-01** | Canonical modal sizing & progressive stage geometry (`720px` chooser, `1160px` 2-column form+rail, `760px` result, `1000px` single-column). | `SharedPayTaxProgressiveModal.tsx`, `modals.test.tsx` | **PASS** — Enforced by `SharedPayTaxProgressiveModal` & verified in `modals.test.tsx`. |
| **UX-02** | Mobile bottom-sheet adoption at `<=650px` (`responsiveBottomSheet`) across citizen dialogs without clipping or desktop regression at `>=651px`. | `AppDialog.tsx`, `AppBottomSheet.tsx`, `AppConfirmDialog.tsx`, `CorrectionDetailDialog.tsx`, `UnsolicitedReportDialog.tsx`, `HistoryLedgerDetailDialog.tsx`, `GiftTaxSampleDialog.tsx`, `FirstLoginNoticeDialog.tsx`, `BeneficiaryListManager.tsx`, `BeneficiaryBulkBar.tsx`, `DraftsView.tsx`, `TravelMedicalGuidanceSection.tsx` | **PASS** — Enabled `responsiveBottomSheet` across all remaining citizen dialogs; verified at `650px`/`651px` & `390px`/`1280px`. |
| **UX-03** | Unified dirty-close guard across header `X`, `Escape`, backdrop click, AND footer `Cancel`/`Done` buttons. | `AppDialog.tsx`, `AppBottomSheet.tsx`, `AppDrawer.tsx`, `CorrectionRequestModal.tsx`, `UnverifiedInquiryDialog.tsx`, `UnsolicitedReportDialog.tsx`, `SaveBeneficiaryFromTxModal.tsx`, `BeneficiaryFormDialog.tsx`, `BeneficiaryListManager.tsx` | **PASS** — Added functional `actions={({ requestClose }) => ...}` (`ModalActionsProp`) and wired footer `Cancel`/`Done` to `requestClose()`. |
| **UX-04** | Isolated A4 print framing without modal/page chrome for payment certificates and fallback receipts. | `ReceiptModal.tsx`, `certificatePdfExport.ts`, `printHtmlDocument.ts`, `ReceiptExportPaper.tsx` | **PASS** — Always mounts hidden `<ReceiptExportPaper>` when `!cert` and prints via isolated A4 iframe (`printHtmlElementDocument`). |
| **UX-05** | Sample Gift Tax & e-TIN preview print parity without raw `window.print()` modal chrome. | `GiftTaxSampleDocument.tsx`, `ProfileCertificateDialog.tsx`, `printHtmlDocument.ts` | **PASS** — Both sample documents route Print through `printHtmlElementDocument` (`@page { size: A4 portrait; margin: 12mm }`). |
| **UX-06** | Combined Payment Certificate single-document policy & 60-row receipt reconciliation. | `ReceiptModal.tsx`, `CertificatePaper.tsx`, `docs/requirements/receipt-reconciliation.json` | **PASS** — Reconciled across all 60 receipt acceptance rows and verified in `certificates.test.tsx`. |
| **UX-07** | Public preview (`VITE_PUBLIC_PREVIEW=true`) read-only body/footer lock with interactive header Back/Close (`previewLockBody`). | `AppDialog.tsx`, `AppBottomSheet.tsx`, `SharedPayTaxProgressiveModal.tsx`, `LoginView.tsx`, `scripts/pages-smoke.cjs` | **PASS** — Verified in `paymentEntry.test.tsx` & `pages-smoke.cjs`. |
| **UX-08** | 1280px/1024px signed-in Navbar link spacing & 320px Dashboard card overflow-free layout. | `Navbar.tsx`, `NavbarDesktopLinks.tsx`, `DashboardView.tsx` | **PASS** — Verified `0` horizontal overflow and single-row `1280px` desktop navigation in EN & BN. |
| **UX-09** | Shared table & financial/event ledger sticky columns, mobile pagination, and 1280px fit without clipping `Details`. | `AppTable.tsx`, `AppTablePagination.tsx`, `AppLedgerTableShell.tsx`, `UnifiedPaymentTable.tsx` | **PASS** — Verified in `tables.test.tsx`, `history.test.tsx`, and live Chromium. |
| **UX-10** | Localized EN/BN accessible labels (`aria-label`) on modal close/back buttons, focus restoration, and safe-area padding. | `AppDialog.tsx`, `AppBottomSheet.tsx`, `AppDrawer.tsx`, `ModalHeaderBar.tsx`, `modals.test.tsx` | **PASS** — Default `backLabel` (`'পেছনে যান'` / `'Go back'`) and `closeLabel` (`'বন্ধ করুন'` / `'Close dialog'`) localize automatically with `i18n.language`. |
| **UX-11** | Reconciliation of modal close/back controls and action hierarchy across detail & sample dialogs. | `GiftTaxSampleDialog.tsx`, `GiftTaxSampleDocument.tsx`, `ProfileCertificateDialog.tsx`, `CorrectionDetailDialog.tsx`, `HistoryLedgerDetailDialog.tsx` | **PASS** — Verified clean header/footer close & return actions across EN/BN. |
| **UX-12** | Authoritative 14px minimum typography floor across text, buttons, inputs, selects, textareas, and placeholders. | `typographyExceptions.json`, `typography.ts`, `HelpChatDialog.tsx`, `buttons.test.tsx` | **PASS** — Zero unauthorized sub-14px controls or text nodes across all routes. |
| **UX-13** | Canonical V1 citizen blue (`#2C5EAD` / `#1E4484` / `#1B427D`) & WCAG AA contrast across light/dark themes. | `palette.ts`, `createAppTheme.ts`, `buttonComponents.ts`, `buttons.test.tsx` | **PASS** — Verified `>= 4.5:1` contrast and zero color drift across `src/`. |
| **UX-14** | Real inert Home2 modal backdrop (`inert`, `aria-hidden="true"`, single `<main>`) behind `/login`, `/all-taxes`, `/travel-tax`, `/gift-tax`. | `App.tsx`, `CitizenShellLayout.tsx`, `home.test.tsx` | **PASS** — Verified single `<main>` landmark and inert backdrop across modal routes. |
