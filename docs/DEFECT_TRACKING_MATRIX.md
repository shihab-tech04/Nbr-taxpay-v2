# Sohojkor Citizen V2 — Cumulative Defect Tracking and Closure Matrix

This document maintains the cumulative defect tracking and closure matrix for the Sohojkor Citizen V2 project under Master v4.0 standards.

## Cumulative Defect Summary Dashboard

- **Total Tracked Defect Records**: `21` (`H2-D001` through `H2-D021`) + Master v4 (`M4-D001`–`M4-D003`) + Cycle 02 (`C2-D001`–`C2-D006`) + Batch 05 (`B5-D001`–`B5-D008`) + Atomic Closure Master Batch A03 (`6d4e55bbc32794a8ac58c9e771c85cbb892534a1` / Frozen V1 `bb26faf2d0d321a31cc978212431fb4d1afa093d`: A03.1–A03.8 runtime verification, `previewLockBody` preview-safe Back fix on `/login`, `/all-taxes`, `/travel-tax`, `/gift-tax`, deleted orphaned `src/components/CitizenModalBackdrop.tsx`)
- **Open External Verification / Release Gates**: `2` (`H2-D016` external Git backup/restore, `H2-D019` hosted GitHub Pages post-fix SHA verification — pre-fix CI run `46925393754` deployed `6d4e55bbc32794a8ac58c9e771c85cbb892534a1` to `https://shihab-tech04.github.io/Nbr-taxpay-v2/version.txt`; sandbox A03 preview-safe Back fix requires external Git push/CI)
- **Open Code / UI P0–P3 Defects in Active Batch (A03)**: `0` (Queued atomic batches `B2 A10`, `B3 A01`, `B4 A02`, `B5 A06`, `B6 A11`, `B7 A13`, `B8 A12` intentionally not started in this invocation)
- **Strict Original A01–A15 Audit Baseline**: `6 / 15` corrected at audit baseline; Batch **A03 (A03.1–A03.8)** now runtime-verified PASS in sandbox. Independent acceptance (`813` UI-applicable rows) remains `UNVERIFIED`.
- **Independently Closed (ChatGPT Confirmed)**: `0 / 21` (`independent_ui_acceptance: UNVERIFIED` pending independent verification after external Git/Pages push)
- **Approved Deferred**: `1` (`F-18` live Supabase SQL/RPC/API/Office integration frozen per `GEMINI.md` Rule 1)
- **Sandbox Register Reconciliation (Master v4 §8 Denominators)**: `146 / 146` UI features (`127` Direct + `19` Shared UI projections), `125 / 125` UI stories (`115` Direct + `10` Shared UI projections), `813` UI-applicable acceptance rows (`0 PARTIAL_UI_ONLY`, `363 DEFERRED_SQL_API_ONLY`, `180 EXCLUDED_OFFICE_ONLY`, `40 DEFERRED_PROPOSAL` = `1,396`). Independent ChatGPT closure remains `0%` (`0 / 21`) until external repository verification.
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
| **A01** | Split visual identity: V2 used `#0F766E` / `#0D9488` teal theme, competing `home` vs `brand` primary button branches in `buttonConfig.ts`, and leftover `teal-*` interactive styling across inner views instead of V1 citizen blue (`#2F55A4` / `#2C5EAD`, hover `#1E4484` / `#1C3D70`). | `palette.ts`, `createAppTheme.ts`, `buttonConfig.ts`, `src/index.css`, `ContextualGuideLink.tsx`, `HistoryView.tsx`, `DashboardView.tsx`, `DashboardMetrics.tsx`, `UnifiedPaymentMobileCard.tsx`, `unifiedPaymentColumns.tsx` | FAIL | PARTIAL (`palette.ts` updated; `buttonConfig.ts` & inner `teal-*` remained) | **PASS (Sandbox Verified)** — Unified `palette.ts`, `createAppTheme.ts`, `buttonConfig.ts`, and inner interactive views onto V1 citizen blue while preserving semantic confirm green (`#10B981`) and service accents (`#087992`, `#8251b4`). |
| **A02** | Split application shell: `App.tsx`, `Navbar.tsx`, and `Footer.tsx` maintained separate branding implementations from `HomePage`/`HomeBrand.tsx` instead of sharing common citizen branding (`useBrandLogos`, `HomeSohojkorLogo`) and V1 `#1174` (`67315f41`) mobile Home2 navigation wrapping. | `App.tsx`, `Navbar.tsx`, `Footer.tsx`, `HomeBrand.tsx`, `HomeMobileNavigation.tsx` | FAIL | PARTIAL (`Navbar`/`Footer` recolored but duplicated logo markup; `#1174` `h-[58px]` unported) | **PASS (Sandbox Verified)** — `Navbar.tsx` and `Footer.tsx` share `useBrandLogos` + `HomeSohojkorLogo` from `HomeBrand.tsx`; `HomeMobileNavigation.tsx` updated to `min-h-[58px]` matching V1 `#1174`. |
| **A03** | Split modal & payment entry architecture: `/all-taxes`, `/travel-tax`, and `/gift-tax` rendered on bare slate pages without the V1 Home2 modal backdrop, and `SharedPayTaxProgressiveModal` / `SharedPayTaxSummaryBody` / `SharedPaymentChannelV1` / `SharedPaymentResultStep` retained `legacy` / `v1Layout` / `uiVariant` branches. | `App.tsx`, `AppDialog.tsx`, `AppBottomSheet.tsx`, `AllTaxPaymentsView.tsx`, `TravelTaxView.tsx`, `GiftTaxView.tsx`, `LoginView.tsx`, `OtherTaxAccessDialog.tsx`, `OtherTaxDialog.tsx`, `PaymentAccessStep.tsx`, `usePaymentEntryController.ts`, `LoginOtpStep.tsx`, `HomeDialogShell.tsx`, `SharedPayTaxProgressiveModal.tsx` | FAIL | PARTIAL (`HomeDialogShell` & `TravelTaxView` migrated; Home2 backdrop & `legacy`/`uiVariant` branches remained) | **PASS (Sandbox Runtime Verified — Atomic A03.1–A03.8)** — Real `HomePage` inert backdrop behind `/login`, `/all-taxes`, `/travel-tax`, `/gift-tax`; embedded credentials + OTP + `Login`/`OR`/`Walk-in Payment` footer; `OtherTaxAccessDialog` before `OtherTaxDialog`; route/owner remount + isolation; `previewLockBody` keeps form body/actions disabled in `PUBLIC_PREVIEW` while keeping header `Back to Other Tax`/`Back to Home`/`Close`/`EN-BN` interactive; deleted dead `CitizenModalBackdrop.tsx`. |
| **A04** | Full-page login card instead of V1 modal login over the Home2 shell with consistent `"Login"` terminology across EN/BN and `returnTo` recovery. | `LoginView.tsx`, `App.tsx`, `NavbarAccountMenu.tsx`, `src/i18n/en.ts`, `src/i18n/bn.ts` | FAIL | PARTIAL (`LoginView` wrapped in `AppDialog`, but lacked Home2 backdrop and `signIn` still read `'Sign In'`) | **PASS (Audit Baseline Corrected + Sandbox Verified)** — `LoginView` renders `AppDialog` (`id="citizen-login-modal"`) over real inert `<HomePage isBackgroundBackdrop />`; normalized `signIn: 'Login'` / `'সাইন ইন'` and `signOut: 'Logout'`. |
| **A05** | `OtherTaxDialog` missing header Back button (`Back to payment access`) and V1 service accent styling (`#087992` Travel Tax, `#8251b4` Gift Tax). | `src/features/home/components/dialogs/OtherTaxDialog.tsx` | FAIL | PASS | **PASS (Audit Baseline Corrected + Sandbox Verified)** — Restored `onBack` header control and V1 service accent icons (`#087992` / `#8251b4`). |
| **A06** | Sub-14px typography rules in design-system tokens (`BUTTON_TOKENS.fontSizeSmall`, `SELECTION_TOKENS`, `secondaryButtonConfig.ts`) and desktop `.public-help-panel`. | `spacingAndShape.ts`, `secondaryButtonConfig.ts`, `home2.css`, `Navbar.tsx`, `NavbarAccountMenu.tsx` | FAIL | PASS | **QUEUED (Batch B5 — Audit Partial)** — Preserved prior fixes; dedicated atomic verification queued in Batch B5. |
| **A07** | Mobile pagination missing on `UnifiedPaymentTable` (`div.md:hidden` rendered unpaginated cards or lacked interactive mobile pagination verification for page 2+, resize, and Details). | `src/components/payments/UnifiedPaymentTable.tsx`, `src/features/history/history.test.tsx`, `scripts/ci-interactive-browser.cjs` | FAIL | PARTIAL (`AppTablePagination` wired to `div.md:hidden`, but multi-page/resize mobile test coverage incomplete) | **PASS (Audit Baseline Corrected + Sandbox Verified)** — Mobile cards paginate via `<AppTablePagination dataTestId="${mobileTestId}-pagination">`; verified by multi-page SSR test and interactive `390px` browser pagination/details check. |
| **A08** | Table foundation fragmentation: `HistoryLedgerTable.tsx` and `FinancialLedgerTable.tsx` duplicated raw `<table>` and `<ul className="taxpay-mobile-table-cards">` markup outside `src/design-system/tables/`. | `src/design-system/tables/AppLedgerTableShell.tsx`, `src/design-system/tables/index.ts`, `HistoryLedgerTable.tsx`, `FinancialLedgerTable.tsx` | FAIL | FAIL (`HistoryLedgerTable` & `FinancialLedgerTable` did not import from `src/design-system/tables/`) | **PASS (Audit Baseline Corrected + Sandbox Verified)** — Shared `AppLedgerTableShell` extracted and 6-column `FinancialLedgerTable.tsx` + 5 detail fields active. |
| **A09** | `returnTo` query parameter validation in `sanitizeReturnPath` did not enforce an explicit citizen-route allowlist. | `src/shared/accountSession.ts`, `src/features/account/account.test.tsx` | FAIL | PASS | **PASS (Audit Baseline Corrected + Sandbox Verified)** — `ELIGIBLE_RETURN_PATHS` and `ALLOWED_RETURN_QUERY_KEYS` retain `draftId`, `reuseRef`, `beneficiaryId`, `ticketId` on allowed routes and strip unsafe params. |
| **A10** | Font stack fragmentation: duplicate Google Fonts load in `index.html` and `src/index.css`, unused `Hind Siliguri` and `Plus Jakarta Sans` loaded alongside `Poppins` and `Noto Sans Bengali`, causing `960px` `HelpCard` button overflow in CI `46698019230`. | `index.html`, `src/index.css`, `src/features/home/home2.css`, `src/features/home/components/HelpCard.tsx` | FAIL | PARTIAL (Duplicate `@import` removed, but `Hind Siliguri` / `Plus Jakarta Sans` remained and `HelpCard.tsx` overflowed at `960px` in CI `46698019230`) | **QUEUED NEXT (Batch B2 — Audit Partial)** — Not started in Batch A03; scheduled as next atomic batch. |
| **A11** | Dead legacy code and compatibility branches (`PaymentSuccessCard.tsx`, `SharedPayTaxProgressiveModal` `legacy` variant, `SharedPayTaxSummaryBody` `v1Layout`, `SharedPaymentChannelV1`/`SharedPaymentResultStep` `uiVariant`, unused `public/assets/aistudio/*.png`). | `PaymentSuccessCard.tsx` (deleted), `CitizenModalBackdrop.tsx` (deleted), `FinancialLedgerTable.tsx`, `SharedPayTaxProgressiveModal.tsx`, `SharedPayTaxSummaryBody.tsx` | FAIL | PARTIAL (`PaymentSuccessCard.tsx` deleted, but `legacy`, `v1Layout`, and `uiVariant` props remained) | **QUEUED (Batch B6 — Audit Partial)** — Deleted orphaned `CitizenModalBackdrop.tsx` during A03 cleanup; full A11 sweep queued in Batch B6. |
| **A12** | Automated test & CI regression coverage for unified design system, modal backdrop, mobile pagination, and 4-timezone determinism (`CI 46698019230` / `46788172250`). | `bun.lock`, `account.test.tsx`, `paymentEntry.test.tsx`, `payments.test.tsx`, `history.test.tsx`, `profile.test.tsx`, `scripts/ci-interactive-browser.cjs`, `scripts/pages-smoke.cjs` | FAIL | FAIL | **QUEUED (Batch B8 — Audit Outstanding)** — Added permanent A03.1–A03.8 + `previewLockBody` unit/browser/pages-smoke tests; full A12 closure queued in Batch B8. |
| **A13** | Latest V1 synchronization (`ec5dd90`..`bb26faf2`: `#1164`, `#1172`, `#1174`, `d13a631b` HP-06, `#1175`, `#1176`, `#1177`, `#1183`, `#1184`, `#1185`, `#1186`). | `en.ts`, `transactionTableSummary.ts`, `profileTypes.ts`, `ProfileSummaryCard.tsx`, `FinancialLedgerTable.tsx`, `HistoryLedgerDetailDialog.tsx`, `AllTaxFrequentShortcuts.tsx`, `disconnectedDemoRepository.ts`, `disconnectedDemoSync.ts`, `disconnectedFrequentTaxHeads.ts` | FAIL | PARTIAL | **QUEUED (Batch B7 — Audit Partial)** — Preserved prior fixes and `#1186` sync/frequent-head unit coverage; full A13 closure against frozen V1 `bb26faf2` queued in Batch B7. |
| **A14** | Honest reporting & traceability: preserve original A01–A15 audit definitions without redefinition and maintain strict separation between sandbox engineering verification and `independent_ui_acceptance: UNVERIFIED` + external Git/Pages gates (`H2-D016`, `H2-D019`). | `docs/DEFECT_TRACKING_MATRIX.md`, `docs/EXECUTION_LEDGER.md`, `docs/NEXT_TASK.md` | FAIL | FAIL | **ACTIVE GOVERNANCE (Preserved)** — Original A01–A15 definitions preserved; `independent_ui_acceptance` (`813` rows), `H2-D016`, and post-fix `H2-D019` remain explicitly `UNVERIFIED`. |
| **A15** | Public preview restriction (`VITE_PUBLIC_PREVIEW=true` / `PUBLIC_PREVIEW`) and bilingual `"Login"` / `৳` currency consistency. | `src/shared/previewMode.ts`, `src/i18n/en.ts`, `src/i18n/bn.ts`, `NavbarAccountMenu.tsx`, `LoginView.tsx` | PASS (Preview restriction) / PARTIAL (`signIn` copy) | PARTIAL (`signIn` copy still `'Sign In'` in `src/i18n/en.ts`) | **PASS (Approved Preview Restriction Preserved + Sandbox Verified)** — `PUBLIC_PREVIEW` locks all modal form inputs/actions via native `<fieldset disabled>` (`previewLockBody`) while allowing preview-safe modal header navigation (`Back to Other Tax`, `Back to Home`, `Close`, `EN/বাংলা`). |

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



