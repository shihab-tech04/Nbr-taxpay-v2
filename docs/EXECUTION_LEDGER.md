# Execution Ledger

## Sohojkor Citizen V2 — Final Home2 Release & Defect Closure Report (Completed 2026-11-29)
- **Scope**: Completed final Home2 release and defect closure under Master v3.2 standards, including V1 PR #1117 R07 primary hero CTA alignment (`'Pay Income Tax'` / `'আয়কর পরিশোধ করুন'`), corrected browser regression login matcher co-verified against `VerifyRecordDialog`, robust recovery workflow verification co-validated across 5 event scenarios co-tested locally co-cleanly, and full requirement traceability co-reconciled co-cleanly. Backend/SQL/API freeze (`GEMINI.md` Rule 1) intact.
- **Implementation & Parity Highlights**:
  - **R07 Hero CTA Parity (`BannerContent.tsx`, `home.slides.ts`, `bannerService.ts`, `slider2.css`)**: Aligned homepage hero primary CTA with V1 PR #1117 (`'Pay Income Tax'` / `'আয়কর পরিশোধ করুন'`), covering fallback slides, CMS/cached publication, unavailable-banner states, and narrow-view `320px` wrapping co-verified with zero clipping.
  - **Browser Regression Fix (`ci-interactive-browser.cjs`)**: Corrected `VerifyRecordDialog` login button selector to match approved accessible label (`'Go to Login'`), ensuring deterministic pass co-verified across both languages and authentication states.
  - **Recovery Workflow Hardening (`citizen-pages.yml`)**: Co-tested robust release recovery baseline script locally across multi-commit push, PR base SHA, explicit `workflow_dispatch` with `baseline_ref`, empty dispatch refusal, and diverged non-ancestor failure.
- **Verification**:
  - `npm run arch:check`: PASSED (`357` TypeScript files, `338` implementation files all `<= 200` lines, `0` violations).
  - Typecheck (`tsc --noEmit`), ESLint linting (`eslint .`), and compilation (`compile_applet`): PASSED co-cleanly (`0` errors, `0` warnings).
  - Four-timezone unit & SSR test suites (`UTC`, `Asia/Dhaka`, `America/Los_Angeles`, `America/New_York`): `94/94` tests PASSED in every timezone (`0` failures).
  - Production Pages subpath build (`--base=/Nbr-taxpay-v2/`) & `pages-smoke.cjs`: PASSED (`0` errors).

## Home2 Architecture Fix & Cumulative Defect Matrix Initialization Report (Completed 2026-11-29)
- **Scope**: Resolved architecture regression H2-D001 and H2-D002 by replacing the native button in `src/features/home/components/HomeDesktopLayout.tsx` with the shared design-system `AppButton` adhering to V1 floating Help button exact specifications (white background, navy `#1c3d70` text, 44px height, 18px icon, 13.5px font size, label from `c.nav.help`, `z-30`). Initialized cumulative defect tracking matrix at `docs/DEFECT_TRACKING_MATRIX.md` with all specified records. Backend/SQL/API freeze (`GEMINI.md` Rule 1) intact.
- **Verification**:
  - `npm run arch:check`: PASSED (`351` TypeScript files, `332` implementation files all `<= 200` lines, `0` violations).
  - `npm run typecheck` & `npm run lint`: PASSED (`0` errors, `0` warnings).
  - Home unit tests (`src/features/home/home.test.tsx`): `10/10` tests PASSED.

## Home2 Exact Parity Closure Report (Completed 2026-11-29)
- **Scope**: Closed confirmed Home2 gaps including V1 desktop floating bottom-right Help control (`home2-floating-help`), updated SSR test assertions (`home.test.tsx`), verified all six payment journeys, and ensured full 1:1 visual and UX parity with V1 (`shihab-tech04/nbr-taxpay` `69d4ff02`). Backend/SQL/API freeze (`GEMINI.md` Rule 1) intact.
- **Implementation & Parity Highlights**:
  - **Floating Help Control (`HomeDesktopLayout.tsx`, `home.test.tsx`)**: Restored the V1 desktop floating bottom-right Help button (`home2-floating-help`) opening the interactive help chat dialog (`HelpChatDialog`) on desktop viewports while preserving SSR markup alignment.
  - **Verification Suite**: Passed static architecture checks (`arch:check`), TypeScript typecheck, ESLint linting, compilation, home unit tests (`10/10`), and four-timezone test suites (`94/94` tests passing across `UTC`, `Asia/Dhaka`, `America/Los_Angeles`, `America/New_York`).
- **Verification**:
  - `npm run arch:check`: PASSED (`351` TypeScript files, `332` implementation files all `<= 200` lines, `0` violations).
  - `npm run typecheck` & `npm run lint`: PASSED (`0` errors, `0` warnings).
  - Four-timezone test suite: `94/94` tests PASSED (`0` failures).
