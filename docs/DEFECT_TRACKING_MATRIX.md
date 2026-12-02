# Sohojkor Citizen V2 — Cumulative Defect Tracking and Closure Matrix

This document maintains the cumulative defect tracking and closure matrix for the Sohojkor Citizen V2 project under Master v4.0 standards.

## Cumulative Defect Summary Dashboard

- **Total Tracked Defect Records**: `21` (`H2-D001` through `H2-D021`) + Master v4 (`M4-D001`–`M4-D003`) + Cycle 02 (`C2-D001`–`C2-D006`) + Batch 05 V1 parity records (`B5-D001`–`B5-D008`) + Recovery & Parity Master (`de1c4f4d` / V1 `4adc946b`: CI `bun.lock` `html2canvas-pro` reconciliation, `sanitizeReturnPath` query retention, A03 route-keyed payment reset + preview-safe `Back to Other Tax` + `'Verify code'`, `d13a631b` `'Logout'`, `#1175` `transactionTableSummary`, `#1176` 22-field 6-col Profile with `Tax Range`, `#1177`/`#1183` frequent shortcut `Last:` + tooltip priority, `#1184` 6-col Financial Ledger + 5 detail modal fields, `#1185` Disconnected Demo Repository)
- **Open External Verification / Release Gates**: `2` (`H2-D016` external Git backup/restore, `H2-D019` hosted GitHub Pages live SHA verification — last verified LIVE V2 `1efa188b15eea6690e7b719e1560931c75b928aa` requires PR sync of `bun.lock` + changes)
- **Open Code / UI P0–P3 Defects in Sandbox**: `0`
- **Implemented & Sandbox Regression-Verified**: `19 / 21` `H2-D*` + `3 / 3` `M4-D*` + `6 / 6` `C2-D*` + `8 / 8` `B5-D*` + Execution 09 & Recovery/Parity Master (`de1c4f4d` / V1 `4adc946b`) verified across `bun install --frozen-lockfile`, `arch:check`, `tsc`/`compile`/`lint`, 4-timezone `bun run test`, `/Nbr-taxpay-v2/` Pages smoke, `scripts/ci-interactive-browser.cjs`, and live Chromium inspection (`0` console errors)
- **Independently Closed (ChatGPT Confirmed)**: `0 / 21` (Pending independent ChatGPT verification after external Git/Pages push)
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
| **A03** | Split modal & payment entry architecture: `/all-taxes`, `/travel-tax`, and `/gift-tax` rendered on bare slate pages without the V1 Home2 modal backdrop, and `SharedPayTaxProgressiveModal` / `SharedPayTaxSummaryBody` / `SharedPaymentChannelV1` / `SharedPaymentResultStep` retained `legacy` / `v1Layout` / `uiVariant` branches. | `CitizenModalBackdrop.tsx`, `AllTaxPaymentsView.tsx`, `TravelTaxView.tsx`, `GiftTaxView.tsx`, `usePaymentEntryController.ts`, `LoginOtpStep.tsx`, `HomeDialogShell.tsx`, `SharedPayTaxProgressiveModal.tsx`, `SharedPayTaxSummaryBody.tsx`, `SharedPaymentChannelV1.tsx`, `SharedPaymentResultStep.tsx` | FAIL | PARTIAL (`HomeDialogShell` & `TravelTaxView` migrated; Home2 backdrop & `legacy`/`uiVariant` branches remained) | **PASS (Sandbox Verified)** — Home2 backdrop active behind `/all-taxes`, `/travel-tax`, `/gift-tax`, `/login`; route-keyed Travel/Gift flow state reset prevents walk-in/account leakage; `canBackToOtherTax` works in public preview; OTP submit button aligned to `'Verify code'` / `'কোড যাচাই করুন'`; `legacy`/`uiVariant` removed. |
| **A04** | Full-page login card instead of V1 modal login over the Home2 shell with consistent `"Login"` terminology across EN/BN and `returnTo` recovery. | `LoginView.tsx`, `CitizenModalBackdrop.tsx`, `NavbarAccountMenu.tsx`, `src/i18n/en.ts`, `src/i18n/bn.ts` | FAIL | PARTIAL (`LoginView` wrapped in `AppDialog`, but lacked Home2 backdrop and `signIn` still read `'Sign In'`) | **PASS (Sandbox Verified)** — `LoginView` renders `AppDialog` (`id="citizen-login-modal"`) over `<CitizenModalBackdrop>`; normalized `signIn: 'Login'` / `'সাইন ইন'` and `signOut: 'Logout'` (`d13a631b` HP-06). |
| **A05** | `OtherTaxDialog` missing header Back button (`Back to payment access`) and V1 service accent styling (`#087992` Travel Tax, `#8251b4` Gift Tax). | `src/features/home/components/dialogs/OtherTaxDialog.tsx` | FAIL | PASS | **PASS (Sandbox Verified)** — Restored `onBack` header control and V1 service accent icons (`#087992` / `#8251b4`). |
| **A06** | Sub-14px typography rules in design-system tokens (`BUTTON_TOKENS.fontSizeSmall`, `SELECTION_TOKENS`, `secondaryButtonConfig.ts`) and desktop `.public-help-panel`. | `spacingAndShape.ts`, `secondaryButtonConfig.ts`, `home2.css`, `Navbar.tsx`, `NavbarAccountMenu.tsx` | FAIL | PASS | **PASS (Sandbox Verified)** — Enforced `0.875rem` (`14px`) minimum across design-system tokens, `.public-help-panel`, `FinancialLedgerTable.tsx`, and `AllTaxFrequentShortcuts.tsx`. |
| **A07** | Mobile pagination missing on `UnifiedPaymentTable` (`div.md:hidden` rendered unpaginated cards or lacked interactive mobile pagination verification for page 2+, resize, and Details). | `src/components/payments/UnifiedPaymentTable.tsx`, `src/features/history/history.test.tsx`, `scripts/ci-interactive-browser.cjs` | FAIL | PARTIAL (`AppTablePagination` wired to `div.md:hidden`, but multi-page/resize mobile test coverage incomplete) | **PASS (Sandbox Verified)** — Mobile cards paginate via `<AppTablePagination dataTestId="${mobileTestId}-pagination">`; verified by multi-page SSR test (`15` rows -> `1..10`) and interactive `390px` browser pagination/details check. |
| **A08** | Table foundation fragmentation: `HistoryLedgerTable.tsx` and `FinancialLedgerTable.tsx` duplicated raw `<table>` and `<ul className="taxpay-mobile-table-cards">` markup outside `src/design-system/tables/`. | `src/design-system/tables/AppLedgerTableShell.tsx`, `src/design-system/tables/index.ts`, `HistoryLedgerTable.tsx`, `FinancialLedgerTable.tsx` | FAIL | FAIL (`HistoryLedgerTable` & `FinancialLedgerTable` did not import from `src/design-system/tables/`) | **PASS (Sandbox Verified)** — Extracted shared `AppLedgerTableShell` and ported V1 `#1184` 6-column `FinancialLedgerTable.tsx` + 5 detail fields (`Debit (৳)`, `Credit (৳)`, `Running balance (৳)`, `Recorded payer`, `Recorded taxpayer`). |
| **A09** | `returnTo` query parameter validation in `sanitizeReturnPath` did not enforce an explicit citizen-route allowlist. | `src/shared/accountSession.ts`, `src/features/account/account.test.tsx` | FAIL | PASS | **PASS (Sandbox Verified)** — `ELIGIBLE_RETURN_PATHS` and `ALLOWED_RETURN_QUERY_KEYS` retain `draftId`, `reuseRef`, `beneficiaryId`, `ticketId` on allowed routes and strip unsafe params (`46780247280` root cause verified). |
| **A10** | Font stack fragmentation: duplicate Google Fonts load in `index.html` and `src/index.css`, unused `Hind Siliguri` and `Plus Jakarta Sans` loaded alongside `Poppins` and `Noto Sans Bengali`, causing `960px` `HelpCard` button overflow in CI `46698019230`. | `index.html`, `src/index.css`, `src/features/home/home2.css`, `src/features/home/components/HelpCard.tsx` | FAIL | PARTIAL (Duplicate `@import` removed, but `Hind Siliguri` / `Plus Jakarta Sans` remained and `HelpCard.tsx` overflowed at `960px` in CI `46698019230`) | **PASS (Sandbox Verified)** — Standardized strictly on `Poppins` + `Noto Sans Bengali`; fixed `HelpCard.tsx` responsive horizontal padding (`cardGuideOverflow === false` at `960px`). |
| **A11** | Dead legacy code and compatibility branches (`PaymentSuccessCard.tsx`, `SharedPayTaxProgressiveModal` `legacy` variant, `SharedPayTaxSummaryBody` `v1Layout`, `SharedPaymentChannelV1`/`SharedPaymentResultStep` `uiVariant`, unused `public/assets/aistudio/*.png`). | `PaymentSuccessCard.tsx` (deleted), `FinancialLedgerTable.tsx`, `SharedPayTaxProgressiveModal.tsx`, `SharedPayTaxSummaryBody.tsx` | FAIL | PARTIAL (`PaymentSuccessCard.tsx` deleted, but `legacy`, `v1Layout`, and `uiVariant` props remained) | **PASS (Sandbox Verified)** — Removed unused props/branches (`legacy`, `v1Layout`, `uiVariant`, unused `canShowBalance` in `FinancialLedgerTable`), verified `bun install --frozen-lockfile` + `arch:check` (`0` violations, `0` test-only warnings; dormant `F-062` preserved). |
| **A12** | Automated test & CI regression coverage for unified design system, modal backdrop, mobile pagination, and 4-timezone determinism (`CI 46698019230` / `46788172250`). | `bun.lock`, `account.test.tsx`, `paymentEntry.test.tsx`, `payments.test.tsx`, `history.test.tsx`, `profile.test.tsx`, `scripts/ci-interactive-browser.cjs` | FAIL | FAIL | **PASS (Sandbox Verified)** — Verified `bun install --frozen-lockfile` (`html2canvas-pro`), 4-timezone `bun run test`, `pages-smoke.cjs`, and updated `ci-interactive-browser.cjs` (`Logout`, `Verify code`, `22` profile fields w/ `Tax Range`, 6-col ledger + 5 detail fields). |
| **A13** | Latest V1 synchronization (`ec5dd90`..`4adc946b`: `#1164`, `#1172`, `#1174`, `d13a631b` HP-06, `#1175`, `#1176`, `#1177`, `#1183`, `#1184`, `#1185`). | `en.ts`, `transactionTableSummary.ts`, `profileTypes.ts`, `ProfileSummaryCard.tsx`, `FinancialLedgerTable.tsx`, `HistoryLedgerDetailDialog.tsx`, `AllTaxFrequentShortcuts.tsx`, `disconnectedDemoRepository.ts` | FAIL | PARTIAL | **PASS (Sandbox Verified)** — Synchronized through V1 `4adc946b`: `#1175` `transactionTableSummary`, `#1176` `taxesRange` (22 fields / 6-col summary bar), `#1177`/`#1183` frequent shortcuts, `#1184` 6-col Financial Ledger & modal fields, `#1185` Disconnected Demo Repository, `d13a631b` `'Logout'`. |
| **A14** | Honest reporting & traceability: preserve original A01–A15 audit definitions without redefinition and maintain strict separation between sandbox engineering verification and `independent_ui_acceptance: UNVERIFIED` + external Git/Pages gates (`H2-D016`, `H2-D019`). | `docs/DEFECT_TRACKING_MATRIX.md`, `docs/EXECUTION_LEDGER.md`, `docs/NEXT_TASK.md` | FAIL | FAIL | **PASS (Sandbox Verified)** — Original A01–A15 definitions and baselines preserved; `independent_ui_acceptance`, `H2-D016`, and `H2-D019` remain explicitly `UNVERIFIED`. |
| **A15** | Public preview restriction (`VITE_PUBLIC_PREVIEW=true` / `PUBLIC_PREVIEW`) and bilingual `"Login"` / `৳` currency consistency. | `src/shared/previewMode.ts`, `src/i18n/en.ts`, `src/i18n/bn.ts`, `NavbarAccountMenu.tsx`, `LoginView.tsx` | PASS (Preview restriction) / PARTIAL (`signIn` copy) | PARTIAL (`signIn` copy still `'Sign In'` in `src/i18n/en.ts`) | **PASS (Sandbox Verified)** — Approved preview restriction preserved; `"Login"` / `'সাইন ইন'` and `৳` formatting unified across EN/BN. |


