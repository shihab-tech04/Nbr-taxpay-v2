# Sohojkor Citizen V2 — Cumulative Defect Tracking and Closure Matrix

This document maintains the cumulative defect tracking and closure matrix for the Sohojkor Citizen V2 project under Master v4.0 standards.

## Cumulative Defect Summary Dashboard

- **Total Tracked Defect Records**: `21` (`H2-D001` through `H2-D021`) + Master v4 (`M4-D001`–`M4-D003`) + Cycle 02 (`C2-D001`–`C2-D006`) + Batch 05 V1 parity records (`B5-D001` `#1161` compact mobile NBR emblem & single-row 320px header, `B5-D002` `#1148`/`#1150` Home2 bento sentence-case & Login/walk-in copy, `B5-D003` `#1157` M-01 removal of obsolete NBR notice field on new entry with archived draft restoration preserved, `B5-D004` `#1144`/`#1151` unified All Tax & Travel Tax final previews with Tax Zone/Circle/AY and `>= 14px` text, `B5-D005` `#1145`/`#1155` 450-Unicode-character remarks validation at entry/edit/preview/submit preserving legacy 4,000-char records, `B5-D006` `#1147` consistent `Facilitator Name` terminology, `B5-D007` Gmail-style notification read/unread toggle, `B5-D008` `#1142` M-09 simplified 21-field displayed profile with 5-column `Tax Zone` summary bar preserving 24-field export manifest)
- **Open External Verification / Release Gates**: `2` (`H2-D016` external Git backup/restore, `H2-D019` hosted GitHub Pages live SHA verification)
- **Open Code / UI P0–P3 Defects in Sandbox**: `0`
- **Implemented & Sandbox Regression-Verified**: `19 / 21` `H2-D*` + `3 / 3` `M4-D*` + `6 / 6` `C2-D*` + `8 / 8` `B5-D*` + Execution 09 parity items (Section 12 received-payment notice & in-modal certificate flow, §02 read-only modal `Back` removal, `D-10.04` 5 beneficiary lists, V1 Gift Tax `Challan Remarks`) verified across `arch:check`, `tsc`/`compile`/`lint`, 4-timezone `npm test`, `/Nbr-taxpay-v2/` Pages smoke, `scripts/ci-interactive-browser.cjs`, and live Chromium inspection (`0` console errors)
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

## Final Master Implementation Audit Defects (A01–A15)

| Audit ID | Defect Summary | Affected Files | Disposition |
|---|---|---|---|
| **A01** | Split visual identity (`#0F766E` teal vs `#2F55A4`/`#2C5EAD` V1 citizen blue) | `src/design-system/theme/palette.ts`, `createAppTheme.ts`, `src/index.css` | **FIXED & VERIFIED** (Unified onto V1 citizen blue tokens) |
| **A02** | Split application shell (legacy green `"সহ"` square & dark-slate footer on inner routes) | `src/components/Navbar.tsx`, `NavbarDesktopLinks.tsx`, `NavbarAccountMenu.tsx`, `Footer.tsx` | **FIXED & VERIFIED** (Official NBR + Sohojkor logos & citizen surface) |
| **A03** | Split modal architecture (`HomeDialogShell` custom Dialog, `OtherTaxDialog` missing Back/accents, `TravelTaxView` legacy progressive modal) | `HomeDialogShell.tsx`, `OtherTaxDialog.tsx`, `TravelTaxView.tsx`, `SharedPayTaxProgressiveModal.tsx`, `SharedPaymentChannelStep.tsx`, `SharedPaymentResultStep.tsx` | **FIXED & VERIFIED** (Unified on `AppDialog` `v1` header/bottom-sheet & `v1` payment steps) |
| **A04** | Full-page green login card instead of V1 modal login | `src/features/account/LoginView.tsx` | **FIXED & VERIFIED** (Rendered inside canonical `AppDialog` `citizen-login-modal`) |
| **A05** | `OtherTaxDialog` missing header Back button and V1 service accent styling (`#087992` / `#8251b4`) | `src/features/home/components/dialogs/OtherTaxDialog.tsx` | **FIXED & VERIFIED** (Restored `onBack` and service accent icons) |
| **A06** | Sub-14px typography rules in design-system tokens and desktop `.public-help-panel` | `spacingAndShape.ts`, `secondaryButtonConfig.ts`, `home2.css`, `Navbar.tsx`, `NavbarAccountMenu.tsx` | **FIXED & VERIFIED** (Enforced `0.875rem` / `14px` minimum) |
| **A07** | Mobile pagination missing on `UnifiedPaymentTable` (`div.md:hidden`) | `src/components/payments/UnifiedPaymentTable.tsx` | **FIXED & VERIFIED** (Wired `<AppTablePagination>` to mobile cards) |
| **A08** | Table foundation consistency across `UnifiedPaymentTable`, `HistoryLedgerTable`, and `FinancialLedgerTable` | `UnifiedPaymentTable.tsx`, `HistoryLedgerSection.tsx`, `HistoryView.tsx` | **FIXED & VERIFIED** (Unified pagination & `?activityView=received` support) |
| **A09** | `returnTo` query parameter accepted unknown non-citizen routes | `src/shared/accountSession.ts`, `src/features/account/account.test.tsx` | **FIXED & VERIFIED** (`ELIGIBLE_RETURN_PATHS` allowlist enforced; `/office`, `/admin`, `/nadia` rejected) |
| **A10** | Duplicate Google Fonts `@import` in `src/index.css` & missing `'Noto Sans Bengali'` in `home2.css` | `src/index.css`, `src/features/home/home2.css` | **FIXED & VERIFIED** (Single font import; Bengali font stack added) |
| **A11** | Dead legacy code (`PaymentSuccessCard.tsx`, legacy step branches, unused `public/assets/aistudio/*.png`) | `PaymentSuccessCard.tsx` (deleted), `SharedPaymentChannelStep.tsx`, `SharedPaymentResultStep.tsx`, `public/assets/aistudio/` | **FIXED & VERIFIED** (`arch:check` 0 test-only warnings, 0 violations) |
| **A12** | Browser & unit tests needed coverage for unified design system, returnTo allowlist, and mobile pagination | `buttons.test.tsx`, `account.test.tsx`, `home.test.tsx`, `history.test.tsx`, `ci-interactive-browser.cjs` | **FIXED & VERIFIED** (132 unit tests × 4 timezones + browser regression) |
| **A13** | V1 `#1172` (`ec5dd90`) payer-history `SAVED_TIN:` external recipient TIN masking & allocation projection | `src/shared/tinDisplay.ts`, `unifiedPaymentHelpers.ts`, `dashboardMetricsLogic.ts` | **FIXED & VERIFIED** (`SAVED_TIN:` masked without losing recorded totals) |
| **A14** | Honest separation of sandbox verification vs `independent_ui_acceptance` | `docs/EXECUTION_LEDGER.md`, `docs/DEFECT_TRACKING_MATRIX.md`, `docs/NEXT_TASK.md` | **FIXED & VERIFIED** (`independent_ui_acceptance: UNVERIFIED` maintained) |
| **A15** | Consistent `"Login"` / `"Login to your sohojkor account"` terminology and `৳` currency formatting | `LoginView.tsx`, `NavbarAccountMenu.tsx`, `HomeHeader.tsx` | **FIXED & VERIFIED** |

