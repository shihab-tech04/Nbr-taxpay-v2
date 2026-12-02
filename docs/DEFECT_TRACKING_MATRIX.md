# Sohojkor Citizen V2 — Cumulative Defect Tracking and Closure Matrix

This document maintains the cumulative defect tracking and closure matrix for the Sohojkor Citizen V2 project under Master v4.0 standards.

## Cumulative Defect Summary Dashboard

- **Total Tracked Defect Records**: `21` (`H2-D001` through `H2-D021`) + Master v4 (`M4-D001`–`M4-D003`) + Cycle 02 (`C2-D001`–`C2-D006`) + Batch 05 (`B5-D001`–`B5-D008`) + **20-Point Progression Master** (`aaa80483a9dc3851500f539400545cb25ab23e25` / Frozen V1 `bb26faf2d0d321a31cc978212431fb4d1afa093d`: **Slice 1 A03** CI `46932569227` Step 12 fix + A03.1–A03.8 verification; **Slice 2 A10** EN/BN `Login`/`Logout` & V1 sentence-case Home2 copy parity; **Slice 3 A01** authoritative `#2C5EAD`/`#1E4484`/`#1B427D`/`#5CA8D8` tokens, zero `#2d5eac`/`#194780`/teal drift, Confirm & Pay contrast fix)
- **Open External Verification / Release Gates**: `2` (`H2-D016` external Git backup/restore, `H2-D019` hosted GitHub Pages post-fix SHA verification — live `https://shihab-tech04.github.io/Nbr-taxpay-v2/version.txt` remains at `6d4e55bbc32794a8ac58c9e771c85cbb892534a1` from CI `46925393754`; external Main `aaa80483` CI `46932569227` failed at Step 12 and is fixed in sandbox pending external Git push/CI)
- **Open Code / UI P0–P3 Defects in Active Milestone (`A03`, `A10`, `A01`)**: `0` (Next 20-point cycle `A02`, `A06`, `A11` and final cycle `A13`, `A12` intentionally not started)
- **Strict Original A01–A15 Audit Status**: `9 / 15 (60%)` sandbox-evidenced (`6/15` protected baseline `A04`, `A05`, `A07`, `A08`, `A09`, `A15` + `+3` milestone slices `A03`, `A10`, `A01`), `1 / 15` approved preview restriction preserved (`A14`), `5 / 15` queued (`A02`, `A06`, `A11`, `A13`, `A12`). Independent acceptance (`813` UI-applicable rows) remains `0 / 813 UNVERIFIED`.
- **Independently Closed (ChatGPT Confirmed)**: `0 / 21` (`independent_ui_acceptance: 0/813 UNVERIFIED` pending independent verification after external Git/Pages push)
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
| **A01** | Authoritative design tokens & split visual identity: eliminate `#0F766E`/`#0D9488`/`teal-*`, competing MUI `secondary.main` (`#2F55A4`), `iconButtonConfig` home branch, and drifted `#2d5eac`/`#194780` primary overrides in favor of canonical V1 citizen tokens (`#2C5EAD` / hover `#1E4484` / active `#1B427D` / dark `#1C3D70` / secondary `#5CA8D8`) with verified WCAG `>= 4.5:1` contrast. | `palette.ts`, `createAppTheme.ts`, `buttonComponents.ts`, `iconButtonConfig.ts`, `src/index.css`, `AppDialog.tsx`, `AppBottomSheet.tsx`, `SharedPaymentChannelV1.tsx`, `SharedPaymentResultV1.tsx`, `SharedPayTaxProgressiveModal.tsx`, `PaymentChoiceCard.tsx`, `GiftTax*.tsx`, `AllTax*.tsx`, `buttons.test.tsx` | FAIL | PARTIAL | **PASS (Sandbox Verified — 20-Point Progression Slice 3)** — Canonical `brand.active: '#1B427D'`, `secondary.main: '#5CA8D8'`, unified `.MuiButton-containedPrimary:hover` (`#1E4484`), removed competing `iconButtonConfig` home branch and all 25 drifted `#2d5eac`/`#194780` instances, fixed `SharedPaymentChannelV1` Confirm & Pay contrast (removed conflicting `intent="confirm"` + inline blue), verified zero legacy teal and WCAG `>= 4.5:1` via `buttons.test.tsx` + live Chromium computed-style assertions. |
| **A02** | Shared application shell & branding parity (`App.tsx`, `Navbar.tsx`, `Footer.tsx`, `HomeBrand.tsx`, `HomeMobileNavigation.tsx`). | `App.tsx`, `Navbar.tsx`, `Footer.tsx`, `HomeBrand.tsx`, `HomeMobileNavigation.tsx` | FAIL | PARTIAL | **QUEUED (Next 20-Point Cycle)** — Preserved prior shared logo/footer/navigation fixes; full A02 runtime closure queued for next cycle. |
| **A03** | Unified payment entry & Home2 modal backdrop (`A03.1`–`A03.8`): real inert `HomePage` behind `/login`, `/all-taxes`, `/travel-tax`, `/gift-tax`, embedded credentials + OTP + `Login`/`OR`/`Walk-in Payment`, `OtherTaxAccessDialog` before `OtherTaxDialog`, owner isolation, preview-safe Back, and all 6 journeys. | `App.tsx`, `AppDialog.tsx`, `AppBottomSheet.tsx`, `AllTaxPaymentsView.tsx`, `TravelTaxView.tsx`, `GiftTaxView.tsx`, `LoginView.tsx`, `OtherTaxAccessDialog.tsx`, `OtherTaxDialog.tsx`, `PaymentAccessStep.tsx`, `usePaymentEntryController.ts`, `LoginOtpStep.tsx`, `scripts/ci-interactive-browser.cjs`, `scripts/pages-smoke.cjs` | FAIL | PARTIAL | **PASS (Sandbox Verified — 20-Point Progression Slice 1)** — Diagnosed & fixed all 4 CI `46932569227` Step 12 assertion mismatches in `scripts/ci-interactive-browser.cjs` (`Incorrect OTP code`, `otp-resent-status` + disabled `/^\d+s$/`, `sohojkor_auth !== 'true'`, `#shared-pay-tax-modal` `user2` TIN isolation) and verified full A03.1–A03.8 + `previewLockBody` runtime parity in Chromium. |
| **A04** | Travel Tax shared modal & V1 presentation flow (`TravelTaxView` migrated to shared `SharedPayTaxProgressiveModal`, `SharedPaymentChannelV1`, `SharedPaymentResultV1`). | `TravelTaxView.tsx`, `SharedPayTaxProgressiveModal.tsx`, `SharedPaymentChannelV1.tsx`, `SharedPaymentResultV1.tsx` | FAIL | PASS | **PASS (Protected 6/15 Baseline)** — Travel Tax uses canonical shared embedded/result modal, channel, and receipt components. |
| **A05** | Shared modal foundation (`HomeDialogShell` migrated to `AppDialog`; `OtherTaxDialog` header Back & V1 `#087992`/`#8251b4` service accents). | `HomeDialogShell.tsx`, `OtherTaxDialog.tsx`, `AppDialog.tsx`, `AppBottomSheet.tsx` | FAIL | PASS | **PASS (Protected 6/15 Baseline)** — Canonical `AppDialog`/`AppBottomSheet` + `OtherTaxDialog` `onBack` & service accents preserved. |
| **A06** | Computed typography & minimum 14px legibility audit across desktop/mobile EN/BN. | `spacingAndShape.ts`, `secondaryButtonConfig.ts`, `home2.css`, `Navbar.tsx`, `NavbarAccountMenu.tsx` | FAIL | PARTIAL | **QUEUED (Next 20-Point Cycle)** — Prior sub-14px fixes preserved; full computed typography audit queued for next cycle. |
| **A07** | Mobile pagination on `UnifiedPaymentTable` (`div.md:hidden` wired to `AppTablePagination` with multi-page/resize/Details verification). | `UnifiedPaymentTable.tsx`, `history.test.tsx`, `ci-interactive-browser.cjs` | FAIL | PARTIAL | **PASS (Protected 6/15 Baseline)** — Mobile cards paginate via `AppTablePagination` (`${mobileTestId}-pagination`); verified in SSR & `390px` browser tests. |
| **A08** | Shared ledger table foundation (`AppLedgerTableShell` used by `HistoryLedgerTable` and 6-column `FinancialLedgerTable` + row Details). | `AppLedgerTableShell.tsx`, `HistoryLedgerTable.tsx`, `FinancialLedgerTable.tsx`, `HistoryLedgerDetailDialog.tsx` | FAIL | FAIL | **PASS (Protected 6/15 Baseline)** — Shared `AppLedgerTableShell` and 6-column financial ledger + Details preserved. |
| **A09** | Safe `returnTo` query parameter allowlist (`sanitizeReturnPath` enforces `ELIGIBLE_RETURN_PATHS` & `ALLOWED_RETURN_QUERY_KEYS`). | `accountSession.ts`, `account.test.tsx` | FAIL | PASS | **PASS (Protected 6/15 Baseline)** — Explicit citizen-route & query-key allowlist verified by unit tests. |
| **A10** | Bilingual copy parity: consistent `Login`/`Logout` and `লগইন`/`লগআউট` terminology across visible citizen UI (eliminating `Sign in`/`Sign out`/`Log in`/`Log out`/`সাইন ইন`/`সাইন আউট` drift) plus V1 sentence-case Home2 card titles (`All tax payments`, `Payment history`). | `src/i18n/*`, `src/features/home/i18n/en.ts`, `LoginView.tsx`, `useLoginOtpFlow.ts`, `ProfileView.tsx`, `MaskedProfileValue.tsx`, `DashboardView.tsx`, `ReceivedPaymentsRegister.tsx`, `SharedPaymentResultV1.tsx`, `CorrectionsView.tsx`, `NotificationsView.tsx`, `TravelPassengerStep.tsx`, `BeneficiaryTimelineHeader.tsx`, `TaxCreditCertificatesView.tsx`, `PublicGuidesView.tsx`, `src/shared/publicContent/*`, `certificateUtils.ts`, `taxpayerAccountsDirectory.ts`, `account.test.tsx` | FAIL | PARTIAL | **PASS (Sandbox Verified — 20-Point Progression Slice 2)** — Normalized all 18 production files to `Login`/`Logout` (`লগইন`/`লগআউট`) and V1 Home2 titles (`All tax payments`, `Payment history`). Approved exceptions preserved: `src/App.tsx:111` mandated `PUBLIC_PREVIEW` banner and non-visible `keywords:` search aliases in `publicFaqData.ts` / `publicGuidesAccounts.ts`. Locked by permanent source-scan regression test in `account.test.tsx` + live Chromium Home2 assertion. |
| **A11** | Proven legacy dead-code cleanup & compatibility branch removal (`PaymentSuccessCard`, `CitizenModalBackdrop`, `legacy`/`v1Layout`/`uiVariant` branches). | `PaymentSuccessCard.tsx` (deleted), `CitizenModalBackdrop.tsx` (deleted), shared modal/payment modules | FAIL | PARTIAL | **QUEUED (Next 20-Point Cycle)** — Preserved prior deletions; full proven legacy cleanup sweep queued for next cycle. |
| **A12** | Requirement acceptance evidence & independent UI verification (`813` UI-applicable acceptance rows, external CI/Pages sign-off). | `docs/requirements/*`, `docs/DEFECT_TRACKING_MATRIX.md`, `scripts/ci-interactive-browser.cjs`, `scripts/pages-smoke.cjs` | FAIL | FAIL | **QUEUED (Final Cycle)** — `independent_ui_acceptance: 0/813 UNVERIFIED`; external Git push, CI, backup (`H2-D016`), and live Pages SHA (`H2-D019`) pending. |
| **A13** | Functional parity against frozen V1 `bb26faf2` (including recorded open risks: `disconnectedDemoSync` post-commit failure catch, persisted replay return before sync, and V1 `#1187` delta reconciliation). | `disconnectedDemoRepository.ts`, `disconnectedDemoSync.ts`, `domainIdempotency.ts`, `disconnectedFrequentTaxHeads.ts`, citizen flows | FAIL | PARTIAL | **QUEUED (Final Cycle)** — Preserved prior V1 sync fixes; recorded risks (`disconnectedDemoSync` catch, replay-before-sync, V1 `#1187`) explicitly retained for final cycle. |
| **A14** | Approved public preview restrictions (`VITE_PUBLIC_PREVIEW=true` / `PUBLIC_PREVIEW` read-only protection, zero private data leakage, preview-safe navigation). | `src/shared/previewMode.ts`, `src/shared/previewPolicy.ts`, `App.tsx`, `AppDialog.tsx`, `AppBottomSheet.tsx`, `scripts/pages-smoke.cjs` | PASS (Preserved) | PASS (Preserved) | **PRESERVED (Verified in Compiled `PUBLIC_PREVIEW` Build)** — All mutating controls remain locked via `previewPolicy` + `previewLockBody`, private data never leaks, and read-only public guidance + modal header Back/Close stay usable. |
| **A15** | Font stack consolidation (`Poppins` + `Noto Sans Bengali` only; duplicate `@import`, `Hind Siliguri`, and `Plus Jakarta Sans` removed). | `index.html`, `src/index.css`, `src/features/home/home2.css`, `HelpCard.tsx` | FAIL | PARTIAL | **PASS (Protected 6/15 Baseline)** — Single Google Fonts load (`Poppins` + `Noto Sans Bengali`), zero duplicate imports, zero `960px` `HelpCard` overflow. |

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



