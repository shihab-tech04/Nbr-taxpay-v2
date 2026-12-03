# Sohojkor Citizen V2 — Cumulative Defect Tracking and Closure Matrix

This document maintains the cumulative defect tracking and closure matrix for the Sohojkor Citizen V2 project under Master v4.0 standards.

## Cumulative Defect Summary Dashboard

- **Total Tracked Defect Records**: `21` (`H2-D001` through `H2-D021`) + Master v4 (`M4-D001`–`M4-D003`) + Cycle 02 (`C2-D001`–`C2-D006`) + Batch 05 (`B5-D001`–`B5-D008`) + **Original Audit Closure (`43e8466e` Main Baseline -> Slices 1–3 + PR `#7/#8/#10/#13/#14/#15`)** (Refreshed V2 Main `43e8466e2f9656ba9348809e6cec161731f629a4`, CI `47020901622`; Frozen V1 `bb26faf2d0d321a31cc978212431fb4d1afa093d`: **1280px Navbar gap & 320px Dashboard card fix**, **`A13` `'Failed'` recovery + concurrency/dual-rollback tests**, **`A12` manifest `v2.1.0` per-row TAP/browser SHA freshness & CI artifact upload**, **`A14` preserved restriction**, and PR `#7/#8/#10/#13/#14/#15` reconciliation verified locally -> **`14` corrected findings sandbox-verified + `1` preserved restriction**, while last independently accepted baseline remains **`6/15` (`A04`, `A05`, `A07`, `A08`, `A09`, `A15`)** and `independent_ui_acceptance: 0/813 UNVERIFIED`)
- **Open External Verification / Release Gates**: `2` (`H2-D016` external Git backup/restore, `H2-D019` hosted GitHub Pages post-fix SHA verification — local delta on top of `43e8466e` requires external Git push, GitHub Actions CI + full `ci-interactive-browser.cjs` + manifest upload + deploy, and post-closure `UX-02/03/10/11` follow-on)
- **Open Code / UI P0–P3 Defects Across A01–A15**: `0` in sandbox (`1280px` signed-in Navbar clearance `20.5px` EN / `36.5px` BN, `1024px` clean wrap, `320px` Dashboard `min-w-0`, and `0` horizontal document overflow / `0` typography violations verified in Chromium across `320/1024/1280px` EN/BN Light/Dark)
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
| **A12** | Requirement acceptance evidence & independent UI verification (`813` UI-applicable acceptance rows, external CI/Pages sign-off). | `docs/requirements/evidence-manifest.json`, `receipt-reconciliation.json`, `independent-review.json`, `scripts/generate-evidence-manifest.mjs`, `buttons.test.tsx`, `scripts/ci-interactive-browser.cjs`, `.github/workflows/citizen-pages.yml` | FAIL | FAIL | **PASS (Manifest Ingestion v2.1.0 Verified — `0/813 UNVERIFIED` Preserved)** — Emits `--source-sha` in browser JSON, parses `tsx` TAP (`# sourceSha:` + `\#` unescape) & JSON reports, gates SHA freshness (`UNVERIFIED` on stale/missing SHA while preserving `FAIL`), enriches all `813` UI rows with exact `assertion` + `unitTestResults` + `browserResults` + `executedEvidenceCounts` (`60` receipt rows), and uploads CI `citizen-acceptance-evidence` even on failure. |
| **A13** | Functional parity against frozen V1 `bb26faf2` (cross-store sync rollback, recovery journal, historical immutability, Travel Tax mixed lines, and `#1187` delta reconciliation). | `disconnectedSyncRecovery.ts`, `disconnectedDemoValidation.ts`, `disconnectedDemoRepository.ts`, `disconnectedDemoSync.ts`, `domainIdempotency.ts`, `DomainStateContext.tsx`, `correctionLogic.ts`, `paymentTransaction.ts`, `payments.test.tsx` | FAIL | PARTIAL | **PASS (Sandbox Verified — Pending External CI)** — Reconciles both `'Completed'` and `'Failed'` scoped transactions across reloads, guards orphan abort `idempotencyKey`, preserves concurrent dual-store `tx2` during `tx1` rollback, rejects mixed zero/positive `other_tax`, propagates simultaneous dual-rollback errors, and locks via `payments.test.tsx` tests. |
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



